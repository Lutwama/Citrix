-- Phase 4B: test-environment labels.
--
-- Lets a database mark its own enquiry references and quotation numbers so
-- test data can never be mistaken for live data. The label is a new column on
-- the existing one-row app_settings table, set only on the test database:
--
--   update app_settings set reference_prefix = 'TEST-' where id = 1;
--
-- Then references read TEST-CS-2026-00010 and quotations TEST-QT-2026-0003.
-- On production the column stays '' and nothing changes: CS-... and QT-...
-- The admin Settings page does not touch this column. Run after 0004.
-- Safe to run again.

alter table app_settings
  add column if not exists reference_prefix text not null default ''
  constraint app_settings_reference_prefix_check check (reference_prefix in ('', 'TEST-'));

-- '' unless this database is labelled as a test database.
create or replace function reference_prefix()
returns text
language sql
stable
set search_path = public, pg_temp
as $$
  select coalesce((select reference_prefix from app_settings where id = 1), '');
$$;
revoke all on function reference_prefix() from public, anon, authenticated;
grant execute on function reference_prefix() to service_role;

-- Quotation numbers: add the prefix as each quotation is created.
create or replace function apply_quotation_prefix()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_prefix text := reference_prefix();
begin
  if v_prefix <> '' and new.number not like v_prefix || '%' then
    new.number := v_prefix || new.number;
  end if;
  return new;
end $$;
revoke all on function apply_quotation_prefix() from public, anon, authenticated;

drop trigger if exists quotations_number_prefix on quotations;
create trigger quotations_number_prefix
  before insert on quotations
  for each row execute function apply_quotation_prefix();

-- Enquiry references: the same submit_enquiry as 0004, with the prefix added.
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

  v_reference := reference_prefix() || 'CS-' || to_char(now() at time zone 'Africa/Kampala', 'YYYY') || '-'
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

revoke all on function submit_enquiry(jsonb) from public, anon, authenticated;
grant execute on function submit_enquiry(jsonb) to service_role;
