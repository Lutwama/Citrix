-- Citrix Solutions: enquiry management, customers, quotations and follow-ups.
--
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to re-run: every object is created only if it doesn't exist.
--
-- Security model: Row Level Security is ON for every table with NO policies,
-- and the anon/authenticated roles have no grants. The website reads and
-- writes only from the server with the service-role key, so the public can
-- never query customer records directly. The attachments bucket is private.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Sequences for human-friendly numbers (CS-2026-00001, QT-2026-0001)
-- ---------------------------------------------------------------------------
create sequence if not exists enquiry_ref_seq;
create sequence if not exists quotation_no_seq;

-- ---------------------------------------------------------------------------
-- Customers
-- ---------------------------------------------------------------------------
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 2 and 120),
  business_name text check (char_length(business_name) <= 160),
  email text not null check (char_length(email) <= 254),
  phone text not null check (char_length(phone) <= 32),
  country text not null default 'Uganda' check (char_length(country) <= 80),
  preferred_channel text not null default 'whatsapp'
    check (preferred_channel in ('whatsapp', 'phone', 'email')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One customer per email address (case-insensitive).
create unique index if not exists customers_email_key on customers (lower(email));
create index if not exists customers_name_idx on customers (lower(full_name));

-- ---------------------------------------------------------------------------
-- Enquiries
-- ---------------------------------------------------------------------------
create table if not exists enquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  customer_id uuid not null references customers (id) on delete restrict,
  service text not null check (service in (
    'print', 'graphic-design', 'branding', 'fabrication',
    'web-design', 'event-management', 'media-production', 'it-solutions')),
  status text not null default 'new' check (status in (
    'new', 'under_review', 'awaiting_info', 'quotation_prepared', 'quotation_sent',
    'approved', 'in_progress', 'completed', 'declined', 'cancelled')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  description text not null check (char_length(description) between 10 and 5000),
  budget text check (char_length(budget) <= 80),
  preferred_date date,
  details jsonb not null default '{}'::jsonb,          -- service-specific answers
  -- Copies of the customer's details at the time, for searching and history.
  customer_name text not null,
  customer_email text not null,
  business_name text,
  source text not null default 'website',
  submission_key uuid not null unique,                 -- stops double submissions
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists enquiries_created_idx on enquiries (created_at desc);
create index if not exists enquiries_status_idx on enquiries (status);
create index if not exists enquiries_service_idx on enquiries (service);
create index if not exists enquiries_customer_idx on enquiries (customer_id);

create table if not exists enquiry_attachments (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references enquiries (id) on delete cascade,
  storage_path text not null unique,
  original_name text not null,
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);
create index if not exists enquiry_attachments_enquiry_idx on enquiry_attachments (enquiry_id);

-- Private internal notes, on an enquiry and/or a customer.
create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid references enquiries (id) on delete cascade,
  customer_id uuid references customers (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now(),
  check (enquiry_id is not null or customer_id is not null)
);
create index if not exists notes_enquiry_idx on notes (enquiry_id);
create index if not exists notes_customer_idx on notes (customer_id);

create table if not exists follow_ups (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid references enquiries (id) on delete cascade,
  customer_id uuid not null references customers (id) on delete cascade,
  due_at timestamptz not null,
  note text not null check (char_length(note) between 1 and 1000),
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists follow_ups_due_idx on follow_ups (done_at, due_at);

-- ---------------------------------------------------------------------------
-- Quotations (amounts are stored in the quotation's own currency, never converted)
-- ---------------------------------------------------------------------------
create table if not exists quotations (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  enquiry_id uuid references enquiries (id) on delete set null,
  customer_id uuid not null references customers (id) on delete restrict,
  currency text not null check (currency in ('UGX', 'USD')),
  status text not null default 'draft' check (status in ('draft', 'issued', 'accepted', 'rejected')),
  title text check (char_length(title) <= 160),
  issue_date date,
  valid_until date,
  discount_type text not null default 'none' check (discount_type in ('none', 'percent', 'amount')),
  discount_value numeric(14, 2) not null default 0 check (discount_value >= 0),
  subtotal numeric(14, 2) not null default 0,
  discount_amount numeric(14, 2) not null default 0,
  total numeric(14, 2) not null default 0,
  notes text check (char_length(notes) <= 3000),
  terms text check (char_length(terms) <= 5000),
  issued_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists quotations_customer_idx on quotations (customer_id);
create index if not exists quotations_enquiry_idx on quotations (enquiry_id);
create index if not exists quotations_status_idx on quotations (status);

create table if not exists quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references quotations (id) on delete cascade,
  position integer not null,
  description text not null check (char_length(description) between 1 and 500),
  quantity numeric(12, 2) not null check (quantity > 0),
  unit_price numeric(14, 2) not null check (unit_price >= 0),
  line_total numeric(14, 2) not null
);
create index if not exists quotation_items_quotation_idx on quotation_items (quotation_id, position);

-- ---------------------------------------------------------------------------
-- Activity log, settings and rate limiting
-- ---------------------------------------------------------------------------
create table if not exists activity_log (
  id bigint generated always as identity primary key,
  enquiry_id uuid references enquiries (id) on delete cascade,
  customer_id uuid references customers (id) on delete cascade,
  quotation_id uuid references quotations (id) on delete cascade,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists activity_enquiry_idx on activity_log (enquiry_id, created_at desc);
create index if not exists activity_customer_idx on activity_log (customer_id, created_at desc);
create index if not exists activity_quotation_idx on activity_log (quotation_id, created_at desc);

create table if not exists app_settings (
  id integer primary key default 1 check (id = 1),
  quote_terms text not null default '',
  default_validity_days integer not null default 30 check (default_validity_days between 1 and 365),
  updated_at timestamptz not null default now()
);
insert into app_settings (id) values (1) on conflict (id) do nothing;

-- Hashed IP + action timestamps; old rows are pruned by check_rate_limit().
create table if not exists rate_limits (
  id bigint generated always as identity primary key,
  bucket text not null,
  key_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists rate_limits_lookup_idx on rate_limits (bucket, key_hash, created_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['customers', 'enquiries', 'quotations', 'app_settings'] loop
    if not exists (select 1 from pg_trigger where tgname = t || '_updated_at') then
      execute format('create trigger %I before update on %I for each row execute function set_updated_at()',
                     t || '_updated_at', t);
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Functions called by the website server (service role only)
-- ---------------------------------------------------------------------------

-- Returns true when the caller is over `max_hits` in the last `window_seconds`,
-- and records this attempt otherwise.
create or replace function check_rate_limit(p_bucket text, p_key_hash text, p_max integer, p_window_seconds integer)
returns boolean language plpgsql as $$
declare hits integer;
begin
  delete from rate_limits where created_at < now() - interval '1 day';
  select count(*) into hits from rate_limits
    where bucket = p_bucket and key_hash = p_key_hash
      and created_at > now() - make_interval(secs => p_window_seconds);
  if hits >= p_max then
    return true;
  end if;
  insert into rate_limits (bucket, key_hash) values (p_bucket, p_key_hash);
  return false;
end $$;

-- Saves a website enquiry in one transaction: finds or creates the customer by
-- email, creates the enquiry with a new reference, records attachments and the
-- activity log. A repeated submission_key returns the existing enquiry.
create or replace function submit_enquiry(p jsonb)
returns table (enquiry_id uuid, reference text, customer_id uuid, is_new boolean)
language plpgsql as $$
#variable_conflict use_column
declare
  v_customer uuid;
  v_enquiry uuid;
  v_reference text;
  v_key uuid := (p->>'submission_key')::uuid;
  a jsonb;
begin
  select e.id, e.reference, e.customer_id into v_enquiry, v_reference, v_customer
    from enquiries e where e.submission_key = v_key;
  if found then
    return query select v_enquiry, v_reference, v_customer, false;
    return;
  end if;

  select c.id into v_customer from customers c where lower(c.email) = lower(p->>'email');
  if v_customer is null then
    insert into customers (full_name, business_name, email, phone, country, preferred_channel)
    values (p->>'full_name', nullif(p->>'business_name', ''), lower(p->>'email'), p->>'phone',
            p->>'country', p->>'preferred_channel')
    returning id into v_customer;
    insert into activity_log (customer_id, action, details)
    values (v_customer, 'customer_created', jsonb_build_object('source', 'website'));
  else
    -- Keep the latest contact details from a returning customer.
    update customers set
      full_name = p->>'full_name',
      business_name = coalesce(nullif(p->>'business_name', ''), business_name),
      phone = p->>'phone',
      country = p->>'country',
      preferred_channel = p->>'preferred_channel'
    where id = v_customer;
  end if;

  v_reference := 'CS-' || to_char(now() at time zone 'Africa/Kampala', 'YYYY') || '-'
                 || lpad(nextval('enquiry_ref_seq')::text, 5, '0');

  insert into enquiries (reference, customer_id, service, description, budget, preferred_date, details,
                         customer_name, customer_email, business_name, submission_key)
  values (v_reference, v_customer, p->>'service', p->>'description', nullif(p->>'budget', ''),
          nullif(p->>'preferred_date', '')::date, coalesce(p->'details', '{}'::jsonb),
          p->>'full_name', lower(p->>'email'), nullif(p->>'business_name', ''), v_key)
  returning id into v_enquiry;

  for a in select * from jsonb_array_elements(coalesce(p->'attachments', '[]'::jsonb)) loop
    insert into enquiry_attachments (enquiry_id, storage_path, original_name, mime_type, size_bytes)
    values (v_enquiry, a->>'path', a->>'name', a->>'type', (a->>'size')::integer);
  end loop;

  insert into activity_log (enquiry_id, customer_id, action, details)
  values (v_enquiry, v_customer, 'enquiry_submitted',
          jsonb_build_object('reference', v_reference, 'service', p->>'service'));

  return query select v_enquiry, v_reference, v_customer, true;
end $$;

-- Saves a quotation and its lines in one transaction, recalculating totals in
-- the database so stored figures always add up. Only drafts can be changed.
create or replace function save_quotation(p jsonb)
returns uuid language plpgsql as $$
declare
  v_id uuid := nullif(p->>'id', '')::uuid;
  v_status text;
  v_sub numeric(14, 2);
  v_disc numeric(14, 2);
  v_type text := coalesce(p->>'discount_type', 'none');
  v_value numeric(14, 2) := coalesce((p->>'discount_value')::numeric, 0);
  v_currency text := p->>'currency';
  v_round integer := case when p->>'currency' = 'UGX' then 0 else 2 end;
  it jsonb;
  n integer := 0;
begin
  if v_id is null then
    insert into quotations (number, enquiry_id, customer_id, currency)
    values ('QT-' || to_char(now() at time zone 'Africa/Kampala', 'YYYY') || '-'
              || lpad(nextval('quotation_no_seq')::text, 4, '0'),
            nullif(p->>'enquiry_id', '')::uuid, (p->>'customer_id')::uuid, v_currency)
    returning id into v_id;
    insert into activity_log (quotation_id, enquiry_id, customer_id, action)
    values (v_id, nullif(p->>'enquiry_id', '')::uuid, (p->>'customer_id')::uuid, 'quotation_created');
  else
    select status into v_status from quotations where id = v_id for update;
    if v_status is null then raise exception 'Quotation not found'; end if;
    if v_status <> 'draft' then raise exception 'Only draft quotations can be edited'; end if;
  end if;

  delete from quotation_items where quotation_id = v_id;
  for it in select * from jsonb_array_elements(coalesce(p->'items', '[]'::jsonb)) loop
    n := n + 1;
    insert into quotation_items (quotation_id, position, description, quantity, unit_price, line_total)
    values (v_id, n, it->>'description', (it->>'quantity')::numeric, (it->>'unit_price')::numeric,
            round((it->>'quantity')::numeric * (it->>'unit_price')::numeric, v_round));
  end loop;

  select coalesce(sum(line_total), 0) into v_sub from quotation_items where quotation_id = v_id;
  v_disc := case v_type
              when 'percent' then round(v_sub * least(v_value, 100) / 100, v_round)
              when 'amount' then least(v_value, v_sub)
              else 0 end;

  update quotations set
    currency = v_currency,
    title = nullif(p->>'title', ''),
    valid_until = nullif(p->>'valid_until', '')::date,
    discount_type = v_type,
    discount_value = case when v_type = 'none' then 0 else v_value end,
    subtotal = v_sub,
    discount_amount = v_disc,
    total = v_sub - v_disc,
    notes = nullif(p->>'notes', ''),
    terms = nullif(p->>'terms', '')
  where id = v_id;

  return v_id;
end $$;

-- Figures for the dashboard overview.
create or replace function admin_overview()
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'total_enquiries', (select count(*) from enquiries),
    'new', (select count(*) from enquiries where status = 'new'),
    'pending', (select count(*) from enquiries where status in
                  ('under_review', 'awaiting_info', 'quotation_prepared', 'quotation_sent', 'approved')),
    'in_progress', (select count(*) from enquiries where status = 'in_progress'),
    'completed', (select count(*) from enquiries where status = 'completed'),
    'customers', (select count(*) from customers),
    'quotations_issued', (select count(*) from quotations where status in ('issued', 'accepted', 'rejected')),
    'quotations_awaiting', (select count(*) from quotations where status = 'issued'),
    'follow_ups_due', (select count(*) from follow_ups where done_at is null and due_at <= now() + interval '1 day')
  );
$$;

-- Reports for a date range (Kampala time) and optional service.
-- Money is always grouped by currency and never added across currencies.
create or replace function admin_report(p_from date, p_to date, p_service text default null)
returns jsonb language sql stable as $$
  with e as (
    select * from enquiries
    where (created_at at time zone 'Africa/Kampala')::date between p_from and p_to
      and (p_service is null or service = p_service)
  ),
  q as (
    select qt.* from quotations qt
    left join enquiries en on en.id = qt.enquiry_id
    where qt.issued_at is not null
      and (qt.issued_at at time zone 'Africa/Kampala')::date between p_from and p_to
      and (p_service is null or en.service = p_service)
  )
  select jsonb_build_object(
    'by_service', coalesce((select jsonb_object_agg(service, n) from
                    (select service, count(*) n from e group by service) s), '{}'::jsonb),
    'by_status', coalesce((select jsonb_object_agg(status, n) from
                    (select status, count(*) n from e group by status) s), '{}'::jsonb),
    'by_month', coalesce((select jsonb_agg(jsonb_build_object('month', m, 'count', n) order by m) from
                    (select to_char(created_at at time zone 'Africa/Kampala', 'YYYY-MM') m, count(*) n
                     from e group by 1) s), '[]'::jsonb),
    'completed', (select count(*) from e where status = 'completed'),
    'total', (select count(*) from e),
    'new_customers', (select count(*) from customers c
                      where (c.created_at at time zone 'Africa/Kampala')::date between p_from and p_to),
    'returning_customers', (select count(distinct customer_id) from e
                            where customer_id in (select customer_id from enquiries
                                                  group by customer_id having count(*) > 1)),
    'quotations', coalesce((select jsonb_agg(jsonb_build_object(
                      'currency', currency, 'issued', issued, 'accepted', accepted, 'rejected', rejected,
                      'issued_value', issued_value, 'accepted_value', accepted_value) order by currency) from
                    (select currency, count(*) issued,
                            count(*) filter (where status = 'accepted') accepted,
                            count(*) filter (where status = 'rejected') rejected,
                            sum(total) issued_value,
                            coalesce(sum(total) filter (where status = 'accepted'), 0) accepted_value
                     from q group by currency) s), '[]'::jsonb)
  );
$$;

-- ---------------------------------------------------------------------------
-- Lock everything down: server (service role) only
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['customers', 'enquiries', 'enquiry_attachments', 'notes', 'follow_ups',
                           'quotations', 'quotation_items', 'activity_log', 'app_settings', 'rate_limits'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on table %I from anon, authenticated', t);
  end loop;
end $$;

revoke all on sequence enquiry_ref_seq, quotation_no_seq from anon, authenticated;
revoke execute on function check_rate_limit(text, text, integer, integer) from public, anon, authenticated;
revoke execute on function submit_enquiry(jsonb) from public, anon, authenticated;
revoke execute on function save_quotation(jsonb) from public, anon, authenticated;
revoke execute on function admin_overview() from public, anon, authenticated;
revoke execute on function admin_report(date, date, text) from public, anon, authenticated;
revoke execute on function set_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Private storage bucket for customer attachments (max 4 MB per file)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('enquiry-attachments', 'enquiry-attachments', false, 4194304,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/webp',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- Server access (also in 0002_service_role_grants.sql for projects set up
-- before this was added)
-- ---------------------------------------------------------------------------
grant usage on schema public to service_role;

grant select, insert, update, delete on table
  customers, enquiries, enquiry_attachments, notes, follow_ups,
  quotations, quotation_items, activity_log, app_settings, rate_limits
to service_role;

grant usage, select on all sequences in schema public to service_role;

grant execute on function
  check_rate_limit(text, text, integer, integer),
  submit_enquiry(jsonb),
  save_quotation(jsonb),
  admin_overview(),
  admin_report(date, date, text)
to service_role;

-- Pin function search paths (security advisor; also 0003_function_search_path.sql)
alter function public.set_updated_at() set search_path = public, pg_temp;
alter function public.check_rate_limit(text, text, integer, integer) set search_path = public, pg_temp;
alter function public.submit_enquiry(jsonb) set search_path = public, pg_temp;
alter function public.save_quotation(jsonb) set search_path = public, pg_temp;
alter function public.admin_overview() set search_path = public, pg_temp;
alter function public.admin_report(date, date, text) set search_path = public, pg_temp;
