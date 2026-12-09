-- Citrix Solutions, Phase 4B: customer portal accounts, invitation links and
-- the S1 fix (public enquiries no longer overwrite customer profiles).
--
-- Run once in Supabase → SQL Editor → New query → paste → Run, AFTER 0001–0003.
-- Safe to re-run. It adds tables, columns and functions; it changes no existing
-- rows and deletes nothing.
--
-- Security model (unchanged from Phase 3): Row Level Security is on for every
-- table with no policies, and the anon/authenticated roles have no grants. Only
-- the website's server (service role) reads or writes. Customers sign in with
-- Supabase Auth, but their Supabase tokens give no database access; the server
-- checks every portal request against portal_accounts.

-- ---------------------------------------------------------------------------
-- S1: keep what each enquiry submitted, flag it for review, never overwrite
-- ---------------------------------------------------------------------------

alter table enquiries add column if not exists customer_phone text
  check (char_length(customer_phone) <= 32);
alter table enquiries add column if not exists customer_country text
  check (char_length(customer_country) <= 80);
alter table enquiries add column if not exists customer_preferred_channel text
  check (customer_preferred_channel in ('whatsapp', 'phone', 'email'));
alter table enquiries add column if not exists needs_review boolean not null default false;
alter table enquiries add column if not exists review_reason text
  check (char_length(review_reason) <= 300);
alter table enquiries add column if not exists reviewed_at timestamptz;

create index if not exists enquiries_needs_review_idx on enquiries (created_at desc) where needs_review;

-- ---------------------------------------------------------------------------
-- Portal accounts: one login per customer record
-- ---------------------------------------------------------------------------

create table if not exists portal_accounts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null unique references customers (id) on delete restrict,
  auth_user_id uuid unique references auth.users (id) on delete set null,
  email text not null check (char_length(email) between 3 and 254),
  status text not null default 'invited' check (status in ('invited', 'active', 'disabled')),
  -- Raised on sign-out, password reset and disabling: every older session stops working.
  session_version integer not null default 1 check (session_version > 0),
  invited_at timestamptz not null default now(),
  activated_at timestamptz,
  disabled_at timestamptz,
  last_sign_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists portal_accounts_email_key on portal_accounts (lower(email));

-- Invitation and password-reset links. Only a SHA-256 digest of the link's
-- secret is stored, so the database never holds a usable link.
create table if not exists portal_links (
  id uuid primary key default gen_random_uuid(),
  portal_account_id uuid not null references portal_accounts (id) on delete cascade,
  kind text not null check (kind in ('invite', 'reset')),
  token_digest text not null unique check (token_digest ~ '^[0-9a-f]{64}$'),
  status text not null default 'pending' check (status in ('pending', 'used', 'revoked')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  used_at timestamptz,
  revoked_at timestamptz,
  check (expires_at > created_at)
);
-- At most one live link per account: issuing a new one revokes the old.
create unique index if not exists portal_links_one_pending on portal_links (portal_account_id)
  where status = 'pending';

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'portal_accounts_updated_at') then
    create trigger portal_accounts_updated_at before update on portal_accounts
      for each row execute function set_updated_at();
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- submit_enquiry (S1): an existing customer's profile is never changed by a
-- public submission. The submitted details stay on the enquiry, and the
-- enquiry is flagged when they differ or the customer has a portal account.
-- ---------------------------------------------------------------------------

create or replace function submit_enquiry(p jsonb)
returns table (enquiry_id uuid, reference text, customer_id uuid, is_new boolean)
language plpgsql
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_customer uuid;
  v_enquiry uuid;
  v_reference text;
  v_key uuid := (p->>'submission_key')::uuid;
  v_existing customers%rowtype;
  v_differs text[] := '{}';
  v_portal boolean := false;
  v_reason text;
  a jsonb;
begin
  select e.id, e.reference, e.customer_id into v_enquiry, v_reference, v_customer
    from enquiries e where e.submission_key = v_key;
  if found then
    return query select v_enquiry, v_reference, v_customer, false;
    return;
  end if;

  select * into v_existing from customers c where lower(c.email) = lower(p->>'email');
  if v_existing.id is null then
    insert into customers (full_name, business_name, email, phone, country, preferred_channel)
    values (p->>'full_name', nullif(p->>'business_name', ''), lower(p->>'email'), p->>'phone',
            p->>'country', p->>'preferred_channel')
    returning id into v_customer;
    insert into activity_log (customer_id, action, details)
    values (v_customer, 'customer_created', jsonb_build_object('source', 'website'));
  else
    v_customer := v_existing.id;
    -- Compare only; the customer record is left exactly as it was.
    if lower(btrim(v_existing.full_name)) <> lower(btrim(p->>'full_name')) then
      v_differs := array_append(v_differs, 'name'); end if;
    if regexp_replace(v_existing.phone, '\D', '', 'g') <> regexp_replace(p->>'phone', '\D', '', 'g') then
      v_differs := array_append(v_differs, 'phone'); end if;
    if lower(btrim(v_existing.country)) <> lower(btrim(p->>'country')) then
      v_differs := array_append(v_differs, 'country'); end if;
    if v_existing.preferred_channel <> p->>'preferred_channel' then
      v_differs := array_append(v_differs, 'contact preference'); end if;
    if nullif(p->>'business_name', '') is not null
       and lower(btrim(coalesce(v_existing.business_name, ''))) <> lower(btrim(p->>'business_name')) then
      v_differs := array_append(v_differs, 'business'); end if;
    select exists (select 1 from portal_accounts pa where pa.customer_id = v_existing.id) into v_portal;

    if cardinality(v_differs) > 0 then
      v_reason := 'Submitted details differ from the customer profile: ' || array_to_string(v_differs, ', ') || '.';
    end if;
    if v_portal then
      v_reason := concat_ws(' ', v_reason, 'This customer has a portal account; the enquiry came from the public form.');
    end if;
  end if;

  v_reference := 'CS-' || to_char(now() at time zone 'Africa/Kampala', 'YYYY') || '-'
                 || lpad(nextval('enquiry_ref_seq')::text, 5, '0');

  insert into enquiries (reference, customer_id, service, description, budget, preferred_date, details,
                         customer_name, customer_email, business_name, submission_key,
                         customer_phone, customer_country, customer_preferred_channel,
                         needs_review, review_reason)
  values (v_reference, v_customer, p->>'service', p->>'description', nullif(p->>'budget', ''),
          nullif(p->>'preferred_date', '')::date, coalesce(p->'details', '{}'::jsonb),
          p->>'full_name', lower(p->>'email'), nullif(p->>'business_name', ''), v_key,
          p->>'phone', p->>'country', p->>'preferred_channel',
          v_reason is not null, v_reason)
  returning id into v_enquiry;

  for a in select * from jsonb_array_elements(coalesce(p->'attachments', '[]'::jsonb)) loop
    insert into enquiry_attachments (enquiry_id, storage_path, original_name, mime_type, size_bytes)
    values (v_enquiry, a->>'path', a->>'name', a->>'type', (a->>'size')::integer);
  end loop;

  insert into activity_log (enquiry_id, customer_id, action, details)
  values (v_enquiry, v_customer, 'enquiry_submitted',
          jsonb_build_object('reference', v_reference, 'service', p->>'service'));
  if v_reason is not null then
    insert into activity_log (enquiry_id, customer_id, action, details)
    values (v_enquiry, v_customer, 'enquiry_flagged_for_review', jsonb_build_object('reason', v_reason));
  end if;

  return query select v_enquiry, v_reference, v_customer, true;
end $$;

-- ---------------------------------------------------------------------------
-- Portal link functions (called by the website's server only)
-- ---------------------------------------------------------------------------

-- Records a new invitation or reset link after Supabase Auth has generated it.
-- p: customer_id, auth_user_id, kind ('invite' | 'reset'), token_digest, hours
create or replace function portal_issue_link(p jsonb)
returns table (link_id uuid, portal_account_id uuid, expires_at timestamptz, resent boolean)
language plpgsql
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_customer customers%rowtype;
  v_account portal_accounts%rowtype;
  v_kind text := p->>'kind';
  v_auth uuid := (p->>'auth_user_id')::uuid;
  v_hours integer := coalesce((p->>'hours')::integer, 24);
  v_link uuid;
  v_expires timestamptz;
  v_revoked integer;
begin
  if v_kind not in ('invite', 'reset') then raise exception 'Invalid link type'; end if;
  if v_hours < 1 or v_hours > 168 then raise exception 'Invalid link lifetime'; end if;

  select * into v_customer from customers where id = (p->>'customer_id')::uuid for update;
  if v_customer.id is null then raise exception 'Customer not found'; end if;

  select * into v_account from portal_accounts where customer_id = v_customer.id for update;

  if v_kind = 'invite' then
    if v_account.id is null then
      insert into portal_accounts (customer_id, auth_user_id, email)
      values (v_customer.id, v_auth, lower(v_customer.email))
      returning * into v_account;
    elsif v_account.status = 'active' then
      raise exception 'This customer already has an active portal account';
    elsif v_account.status = 'disabled' then
      raise exception 'Portal access is disabled for this customer';
    else
      if v_account.auth_user_id is not null and v_account.auth_user_id <> v_auth then
        raise exception 'Sign-in account mismatch';
      end if;
      update portal_accounts set auth_user_id = v_auth, invited_at = now() where id = v_account.id
        returning * into v_account;
    end if;
  else
    if v_account.id is null or v_account.status <> 'active' then
      raise exception 'Password resets are only for active portal accounts';
    end if;
    if v_account.auth_user_id is distinct from v_auth then raise exception 'Sign-in account mismatch'; end if;
  end if;

  update portal_links set status = 'revoked', revoked_at = now()
    where portal_links.portal_account_id = v_account.id and status = 'pending';
  get diagnostics v_revoked = row_count;

  v_expires := now() + make_interval(hours => v_hours);
  insert into portal_links (portal_account_id, kind, token_digest, expires_at)
  values (v_account.id, v_kind, p->>'token_digest', v_expires)
  returning id into v_link;

  insert into activity_log (customer_id, action, details)
  values (v_customer.id,
          case when v_kind = 'reset' then 'portal_reset_created'
               when v_revoked > 0 then 'portal_invite_resent' else 'portal_invite_created' end,
          jsonb_build_object('expires_at', v_expires));

  return query select v_link, v_account.id, v_expires, v_revoked > 0;
end $$;

-- Read-only check of a link before the customer is shown the password form.
create or replace function portal_check_link(p_link uuid, p_digest text)
returns table (state text, kind text, portal_account_id uuid, auth_user_id uuid, email text, full_name text)
language plpgsql stable
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  l portal_links%rowtype;
  acc portal_accounts%rowtype;
  v_name text;
begin
  select * into l from portal_links where id = p_link;
  -- Unknown link and wrong secret look the same to the visitor.
  if l.id is null or l.token_digest <> p_digest then
    return query select 'invalid'::text, null::text, null::uuid, null::uuid, null::text, null::text;
    return;
  end if;
  select * into acc from portal_accounts where id = l.portal_account_id;
  select c.full_name into v_name from customers c where c.id = acc.customer_id;
  return query select
    case when acc.status = 'disabled' then 'disabled'
         when l.status = 'used' then 'used'
         when l.status = 'revoked' then 'revoked'
         when l.expires_at <= now() then 'expired'
         else 'ok' end,
    l.kind, acc.id, acc.auth_user_id, acc.email, v_name;
end $$;

-- Marks a link used after the password has been set, activates the account and
-- ends every older session.
create or replace function portal_complete_link(p_link uuid, p_digest text)
returns table (portal_account_id uuid, customer_id uuid, auth_user_id uuid, session_version integer)
language plpgsql
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  l portal_links%rowtype;
  acc portal_accounts%rowtype;
begin
  select * into l from portal_links where id = p_link for update;
  if l.id is null or l.token_digest <> p_digest then raise exception 'Invalid link'; end if;
  if l.status <> 'pending' or l.expires_at <= now() then raise exception 'Link is no longer valid'; end if;
  select * into acc from portal_accounts where id = l.portal_account_id for update;
  if acc.status = 'disabled' then raise exception 'Portal access is disabled'; end if;

  update portal_links set status = 'used', used_at = now() where id = l.id;
  update portal_accounts set
    status = 'active',
    activated_at = coalesce(activated_at, now()),
    session_version = portal_accounts.session_version + 1,
    last_sign_in_at = now()
  where id = acc.id
  returning * into acc;

  insert into activity_log (customer_id, action)
  values (acc.customer_id, case when l.kind = 'invite' then 'portal_invite_accepted' else 'portal_password_reset' end);

  return query select acc.id, acc.customer_id, acc.auth_user_id, acc.session_version;
end $$;

-- Disables or re-enables portal access. Disabling ends every session and
-- revokes any live link.
create or replace function portal_set_access(p_account uuid, p_enabled boolean)
returns table (auth_user_id uuid, status text)
language plpgsql
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  acc portal_accounts%rowtype;
begin
  select * into acc from portal_accounts where id = p_account for update;
  if acc.id is null then raise exception 'Portal account not found'; end if;

  if p_enabled then
    update portal_accounts set
      status = case when activated_at is not null then 'active' else 'invited' end,
      disabled_at = null
    where id = acc.id returning * into acc;
  else
    update portal_accounts set
      status = 'disabled', disabled_at = now(), session_version = portal_accounts.session_version + 1
    where id = acc.id returning * into acc;
    update portal_links set status = 'revoked', revoked_at = now()
      where portal_links.portal_account_id = acc.id and portal_links.status = 'pending';
  end if;

  insert into activity_log (customer_id, action)
  values (acc.customer_id, case when p_enabled then 'portal_enabled' else 'portal_disabled' end);

  return query select acc.auth_user_id, acc.status;
end $$;

-- Ends all of an account's sessions (sign-out).
create or replace function portal_end_sessions(p_account uuid)
returns void
language sql
set search_path = public, pg_temp
as $$
  update portal_accounts set session_version = session_version + 1 where id = p_account;
$$;

-- ---------------------------------------------------------------------------
-- Lock down: server (service role) only, as for every other table
-- ---------------------------------------------------------------------------

alter table portal_accounts enable row level security;
alter table portal_links enable row level security;
revoke all on table portal_accounts, portal_links from anon, authenticated;

revoke execute on function portal_issue_link(jsonb) from public, anon, authenticated;
revoke execute on function portal_check_link(uuid, text) from public, anon, authenticated;
revoke execute on function portal_complete_link(uuid, text) from public, anon, authenticated;
revoke execute on function portal_set_access(uuid, boolean) from public, anon, authenticated;
revoke execute on function portal_end_sessions(uuid) from public, anon, authenticated;
revoke execute on function submit_enquiry(jsonb) from public, anon, authenticated;

grant select, insert, update, delete on table portal_accounts, portal_links to service_role;
grant execute on function
  portal_issue_link(jsonb),
  portal_check_link(uuid, text),
  portal_complete_link(uuid, text),
  portal_set_access(uuid, boolean),
  portal_end_sessions(uuid),
  submit_enquiry(jsonb)
to service_role;
