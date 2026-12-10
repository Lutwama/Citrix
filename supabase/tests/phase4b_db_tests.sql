-- Phase 4B database tests: S1 regression, portal link rules, access grants.
--
-- Run ONLY on the test project (or a local copy), never on production:
-- everything happens inside a transaction that is rolled back at the end, but
-- it still creates fictional customers while it runs. It uses dbtest.* emails
-- so it never collides with the fictional accounts used for browser tests.
-- Each check prints "PASS <name>"; any failure stops with an error.

begin;

-- Fictional Supabase Auth users for the portal tests.
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-00000000000a', 'dbtest.customer.a@example.com'),
  ('00000000-0000-4000-8000-00000000000b', 'dbtest.customer.b@example.com');

do $$
declare
  r record;
  before customers%rowtype;
  after_ customers%rowtype;
  e enquiries%rowtype;
  v_a uuid; v_b uuid;
  acc_a uuid; link1 uuid; link2 uuid; link3 uuid;
  n integer;
  ok boolean;
  d1 text := repeat('1', 64); d2 text := repeat('2', 64); d3 text := repeat('3', 64);
  d4 text := repeat('4', 64); d5 text := repeat('5', 64); d6 text := repeat('6', 64);
  base jsonb := jsonb_build_object(
    'full_name', 'Test Customer A', 'business_name', 'Alpha Test Ltd', 'email', 'dbtest.customer.a@example.com',
    'phone', '+256 700 000 001', 'country', 'Uganda', 'preferred_channel', 'whatsapp',
    'service', 'print', 'description', 'TEST enquiry for Phase 4B database checks.', 'details', '{}'::jsonb);
begin
  -- S1-1: a new email creates a customer with the submitted details, no review flag.
  select * into r from submit_enquiry(base || jsonb_build_object('submission_key', gen_random_uuid()));
  v_a := r.customer_id;
  select * into before from customers where id = v_a;
  select * into e from enquiries where id = r.enquiry_id;
  assert before.full_name = 'Test Customer A' and before.phone = '+256 700 000 001', 'new customer details';
  assert not e.needs_review and e.customer_phone = '+256 700 000 001', 'new customer not flagged';
  raise notice 'PASS S1-1 new customer created, not flagged';

  -- S1-2: same email with different details must NOT change the customer profile.
  select * into r from submit_enquiry(base || jsonb_build_object(
    'submission_key', gen_random_uuid(), 'full_name', 'Attacker Name', 'phone', '+256 799 999 999',
    'country', 'Kenya', 'preferred_channel', 'email', 'business_name', 'Other Co'));
  select * into after_ from customers where id = v_a;
  select * into e from enquiries where id = r.enquiry_id;
  assert r.customer_id = v_a, 'filed under the existing customer';
  assert after_.full_name = before.full_name and after_.phone = before.phone and after_.country = before.country
     and after_.preferred_channel = before.preferred_channel and after_.business_name = before.business_name
     and after_.updated_at = before.updated_at, 'customer profile unchanged';
  assert e.customer_name = 'Attacker Name' and e.customer_phone = '+256 799 999 999'
     and e.customer_country = 'Kenya' and e.customer_preferred_channel = 'email', 'submitted details kept on enquiry';
  assert e.needs_review and e.review_reason like '%name, phone, country, contact preference, business%', 'flagged with reasons';
  assert exists (select 1 from activity_log where enquiry_id = e.id and action = 'enquiry_flagged_for_review'), 'flag logged';
  raise notice 'PASS S1-2 public submission cannot overwrite an existing customer profile';

  -- S1-3: same details, different phone formatting and email case: not flagged, no duplicate customer.
  select * into r from submit_enquiry(base || jsonb_build_object(
    'submission_key', gen_random_uuid(), 'email', 'DBTEST.Customer.A@Example.com', 'phone', '256700000001',
    'full_name', ' test customer a '));
  select * into e from enquiries where id = r.enquiry_id;
  select count(*) into n from customers where lower(email) = 'dbtest.customer.a@example.com';
  assert r.customer_id = v_a and n = 1 and not e.needs_review, 'matching details not flagged';
  raise notice 'PASS S1-3 matching details are not flagged and no duplicate customer is created';

  -- Second fictional customer.
  select * into r from submit_enquiry(base || jsonb_build_object(
    'submission_key', gen_random_uuid(), 'full_name', 'Test Customer B', 'email', 'dbtest.customer.b@example.com',
    'phone', '+256 700 000 002', 'business_name', 'Beta Test Ltd'));
  v_b := r.customer_id;
  assert v_b <> v_a, 'customer B is separate';

  -- P-1: invitation creates an invited account and one pending link.
  select * into r from portal_issue_link(jsonb_build_object('customer_id', v_a,
    'auth_user_id', '00000000-0000-4000-8000-00000000000a', 'kind', 'invite', 'token_digest', d1, 'hours', 24));
  acc_a := r.portal_account_id; link1 := r.link_id;
  assert not r.resent and r.expires_at > now() + interval '23 hours', 'invite expiry about 24h';
  assert (select status from portal_accounts where id = acc_a) = 'invited', 'account invited';
  raise notice 'PASS P-1 invitation creates an invited account with a 24-hour link';

  -- P-2: resending revokes the old link; only one pending link exists.
  select * into r from portal_issue_link(jsonb_build_object('customer_id', v_a,
    'auth_user_id', '00000000-0000-4000-8000-00000000000a', 'kind', 'invite', 'token_digest', d2, 'hours', 24));
  link2 := r.link_id;
  select count(*) into n from portal_links where portal_account_id = acc_a and status = 'pending';
  assert r.resent and n = 1, 'one pending link after resend';
  assert (select state from portal_check_link(link1, d1)) = 'revoked', 'old link revoked';
  assert exists (select 1 from activity_log where customer_id = v_a and action = 'portal_invite_resent'), 'resend logged';
  raise notice 'PASS P-2 resend revokes the previous link';

  -- P-3: a wrong secret and an unknown link are both "invalid".
  assert (select state from portal_check_link(link2, d3)) = 'invalid', 'wrong digest';
  assert (select state from portal_check_link(gen_random_uuid(), d2)) = 'invalid', 'unknown link';
  assert (select state from portal_check_link(link2, d2)) = 'ok', 'right digest ok';
  raise notice 'PASS P-3 invalid links are refused without revealing why';

  -- P-4: completing activates the account, ends older sessions, and works once.
  select * into r from portal_complete_link(link2, d2);
  assert r.session_version = 2 and r.customer_id = v_a, 'session version raised';
  assert (select status from portal_accounts where id = acc_a) = 'active', 'account active';
  assert (select state from portal_check_link(link2, d2)) = 'used', 'link used';
  begin
    perform portal_complete_link(link2, d2);
    raise exception 'reuse should fail';
  exception when others then
    if sqlerrm = 'reuse should fail' then raise; end if;
  end;
  raise notice 'PASS P-4 a link activates the account once and cannot be reused';

  -- P-5: an active account cannot be invited again; a reset link works instead.
  begin
    perform portal_issue_link(jsonb_build_object('customer_id', v_a,
      'auth_user_id', '00000000-0000-4000-8000-00000000000a', 'kind', 'invite', 'token_digest', d3));
    raise exception 'invite of active should fail';
  exception when others then
    if sqlerrm = 'invite of active should fail' then raise; end if;
  end;
  select * into r from portal_issue_link(jsonb_build_object('customer_id', v_a,
    'auth_user_id', '00000000-0000-4000-8000-00000000000a', 'kind', 'reset', 'token_digest', d3, 'hours', 24));
  link3 := r.link_id;
  assert (select kind from portal_check_link(link3, d3)) = 'reset', 'reset link';
  raise notice 'PASS P-5 active accounts get reset links, not new invitations';

  -- P-6: expired links are refused.
  update portal_links set created_at = now() - interval '2 days', expires_at = now() - interval '1 minute' where id = link3;
  assert (select state from portal_check_link(link3, d3)) = 'expired', 'expired state';
  begin
    perform portal_complete_link(link3, d3);
    raise exception 'expired should fail';
  exception when others then
    if sqlerrm = 'expired should fail' then raise; end if;
  end;
  raise notice 'PASS P-6 expired links are refused';

  -- P-7: reset for an account that is not active is refused; one Auth user cannot serve two customers.
  begin
    perform portal_issue_link(jsonb_build_object('customer_id', v_b,
      'auth_user_id', '00000000-0000-4000-8000-00000000000b', 'kind', 'reset', 'token_digest', d4));
    raise exception 'reset of non-account should fail';
  exception when others then
    if sqlerrm = 'reset of non-account should fail' then raise; end if;
  end;
  begin
    perform portal_issue_link(jsonb_build_object('customer_id', v_b,
      'auth_user_id', '00000000-0000-4000-8000-00000000000a', 'kind', 'invite', 'token_digest', d4));
    raise exception 'shared auth user should fail';
  exception when others then
    if sqlerrm = 'shared auth user should fail' then raise; end if;
  end;
  raise notice 'PASS P-7 resets need an active account; a login cannot link to a second customer';

  -- P-8: disabling ends sessions, revokes links and blocks new links and completion.
  select * into r from portal_issue_link(jsonb_build_object('customer_id', v_a,
    'auth_user_id', '00000000-0000-4000-8000-00000000000a', 'kind', 'reset', 'token_digest', d5, 'hours', 24));
  link1 := r.link_id;
  select session_version into n from portal_accounts where id = acc_a;
  perform portal_set_access(acc_a, false);
  assert (select status from portal_accounts where id = acc_a) = 'disabled', 'disabled';
  assert (select session_version from portal_accounts where id = acc_a) = n + 1, 'sessions ended';
  assert (select state from portal_check_link(link1, d5)) = 'disabled', 'link shows disabled';
  assert (select status from portal_links where id = link1) = 'revoked', 'link revoked';
  begin
    perform portal_issue_link(jsonb_build_object('customer_id', v_a,
      'auth_user_id', '00000000-0000-4000-8000-00000000000a', 'kind', 'invite', 'token_digest', d6));
    raise exception 'invite of disabled should fail';
  exception when others then
    if sqlerrm = 'invite of disabled should fail' then raise; end if;
  end;
  perform portal_set_access(acc_a, true);
  assert (select status from portal_accounts where id = acc_a) = 'active', 're-enabled to active';
  raise notice 'PASS P-8 disabling ends sessions and revokes links; re-enabling restores the account';

  -- P-9: sign-out ends sessions.
  select session_version into n from portal_accounts where id = acc_a;
  perform portal_end_sessions(acc_a);
  assert (select session_version from portal_accounts where id = acc_a) = n + 1, 'sign-out raises version';
  raise notice 'PASS P-9 sign-out ends every session of the account';

  -- S1-4: a portal customer's public enquiry is flagged even when details match.
  select * into r from submit_enquiry(base || jsonb_build_object('submission_key', gen_random_uuid()));
  select * into e from enquiries where id = r.enquiry_id;
  assert e.needs_review and e.review_reason like '%portal account%', 'portal customer flagged';
  raise notice 'PASS S1-4 public enquiries for portal customers are flagged for review';

  -- C-1: constraints.
  begin
    insert into portal_accounts (customer_id, email) values (v_a, 'dbtest.dup@example.com');
    raise exception 'second account should fail';
  exception when unique_violation then null;
  end;
  begin
    insert into portal_links (portal_account_id, kind, token_digest, expires_at)
    values (acc_a, 'invite', 'not-a-digest', now() + interval '1 hour');
    raise exception 'bad digest should fail';
  exception when check_violation then null;
  end;
  raise notice 'PASS C-1 one account per customer; link digests must be SHA-256 hex';
end $$;

-- G-1: the public (anon) and signed-in (authenticated) roles cannot read or call anything.
do $$
declare
  role_name text;
  stmt text;
begin
  foreach role_name in array array['anon', 'authenticated'] loop
    foreach stmt in array array[
      'select 1 from portal_accounts limit 1',
      'select 1 from portal_links limit 1',
      'select 1 from customers limit 1',
      'select 1 from enquiries limit 1',
      'select 1 from quotations limit 1',
      'select * from portal_check_link(gen_random_uuid(), repeat(''0'', 64))',
      'select portal_end_sessions(gen_random_uuid())',
      'select * from submit_enquiry(''{}''::jsonb)'
    ] loop
      begin
        execute format('set local role %I', role_name);
        execute stmt;
        reset role;
        raise exception 'role % could run: %', role_name, stmt;
      exception when insufficient_privilege then
        reset role;
      end;
    end loop;
  end loop;
  raise notice 'PASS G-1 anon and authenticated roles have no access to tables or portal functions';

  -- The website's server role can.
  set local role service_role;
  perform 1 from portal_accounts limit 1;
  perform * from portal_check_link(gen_random_uuid(), repeat('0', 64));
  reset role;
  raise notice 'PASS G-2 the server (service_role) can use the portal tables and functions';
end $$;

-- Test-environment labels (migration 0005).
do $$
declare
  r record;
  v_cust uuid;
  v_q uuid;
  v_ref text;
  v_num text;
  had text;
  base jsonb := jsonb_build_object(
    'full_name', 'Test Label Customer', 'business_name', '', 'email', 'dbtest.label@example.com',
    'phone', '+256 700 000 009', 'country', 'Uganda', 'preferred_channel', 'email',
    'service', 'print', 'description', 'TEST enquiry for reference label checks.', 'details', '{}'::jsonb);
begin
  select reference_prefix into had from app_settings where id = 1;
  update app_settings set reference_prefix = '' where id = 1;

  -- L-1: without the setting (production), numbering is unchanged.
  select * into r from submit_enquiry(base || jsonb_build_object('submission_key', gen_random_uuid()));
  v_cust := r.customer_id;
  assert r.reference ~ '^CS-[0-9]{4}-[0-9]{5}$', 'live-style reference: ' || r.reference;
  v_q := save_quotation(jsonb_build_object('customer_id', v_cust, 'currency', 'UGX', 'items', '[]'::jsonb));
  select number into v_num from quotations where id = v_q;
  assert v_num ~ '^QT-[0-9]{4}-[0-9]{4}$', 'live-style quotation number: ' || v_num;
  raise notice 'PASS L-1 without a prefix setting: % and %', r.reference, v_num;

  -- L-2: with the setting (test database), both carry the TEST- label,
  -- and the reference returned to the website matches the stored one.
  update app_settings set reference_prefix = 'TEST-' where id = 1;
  select * into r from submit_enquiry(base || jsonb_build_object('submission_key', gen_random_uuid()));
  select reference into v_ref from enquiries where id = r.enquiry_id;
  assert r.reference ~ '^TEST-CS-[0-9]{4}-[0-9]{5}$' and v_ref = r.reference, 'test reference: ' || r.reference;
  v_q := save_quotation(jsonb_build_object('customer_id', v_cust, 'currency', 'UGX', 'items', '[]'::jsonb));
  select number into v_num from quotations where id = v_q;
  assert v_num ~ '^TEST-QT-[0-9]{4}-[0-9]{4}$', 'test quotation number: ' || v_num;
  raise notice 'PASS L-2 with prefix TEST-: % and %', r.reference, v_num;

  -- L-3: only the two allowed values can be stored, and the public roles
  -- cannot read the settings table.
  begin
    update app_settings set reference_prefix = 'LIVE-' where id = 1;
    raise exception 'an unexpected prefix was accepted';
  exception when check_violation then
    null;
  end;
  begin
    set local role anon;
    perform 1 from app_settings;
    reset role;
    raise exception 'anon could read app_settings';
  exception when insufficient_privilege then
    reset role;
  end;
  raise notice 'PASS L-3 only '''' or TEST- allowed; app_settings closed to the public roles';

  update app_settings set reference_prefix = had where id = 1;
end $$;

rollback;
