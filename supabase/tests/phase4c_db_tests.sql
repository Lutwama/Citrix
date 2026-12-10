-- Phase 4C database tests: quotation and enquiry must keep the same customer
-- (migration 0006), in both directions.
--
-- Run ONLY on the test project (or a local copy), never on production. It all
-- happens inside a transaction that is rolled back at the end. It uses
-- dbtest.* emails so it never collides with the browser-test accounts.
-- Each check prints "PASS <name>"; any failure stops with an error.

begin;

do $$
declare
  r record;
  v_a uuid; v_b uuid;          -- customers
  e_a uuid; e_a2 uuid; e_b uuid; -- enquiries
  q1 uuid; q2 uuid; q3 uuid;   -- quotations
  n integer;
  base jsonb := jsonb_build_object(
    'business_name', '', 'phone', '+256 700 000 091', 'country', 'Uganda', 'preferred_channel', 'email',
    'service', 'print', 'description', 'TEST enquiry for Phase 4C ownership checks.', 'details', '{}'::jsonb);
  quote jsonb := jsonb_build_object('currency', 'UGX', 'items',
    jsonb_build_array(jsonb_build_object('description', 'Test line', 'quantity', 1, 'unit_price', 1000)));
begin
  set constraints all deferred;

  select * into r from submit_enquiry(base || jsonb_build_object('submission_key', gen_random_uuid(),
    'full_name', 'DB Test Owner A', 'email', 'dbtest.owner.a@example.com'));
  v_a := r.customer_id; e_a := r.enquiry_id;
  select * into r from submit_enquiry(base || jsonb_build_object('submission_key', gen_random_uuid(),
    'full_name', 'DB Test Owner A', 'email', 'dbtest.owner.a@example.com'));
  e_a2 := r.enquiry_id;
  select * into r from submit_enquiry(base || jsonb_build_object('submission_key', gen_random_uuid(),
    'full_name', 'DB Test Owner B', 'email', 'dbtest.owner.b@example.com'));
  v_b := r.customer_id; e_b := r.enquiry_id;
  assert v_a <> v_b, 'two customers';

  -- O-1: a quotation for the enquiry's own customer is accepted.
  q1 := save_quotation(quote || jsonb_build_object('customer_id', v_a, 'enquiry_id', e_a));
  set constraints all immediate;
  set constraints all deferred;
  raise notice 'PASS O-1 a quotation for the enquiry''s own customer is accepted';

  -- O-2: a new quotation filed under B but linked to A's enquiry is refused.
  begin
    perform save_quotation(quote || jsonb_build_object('customer_id', v_b, 'enquiry_id', e_a));
    set constraints all immediate;
    raise exception 'O-2: cross-customer quotation was accepted';
  exception when check_violation then null;
  end;
  set constraints all deferred;
  select count(*) into n from quotations where enquiry_id = e_a;
  assert n = 1, 'O-2 left no extra quotation';
  raise notice 'PASS O-2 a new quotation for another customer''s enquiry is refused';

  -- O-3: moving an existing quotation to another customer is refused.
  begin
    update quotations set customer_id = v_b where id = q1;
    set constraints all immediate;
    raise exception 'O-3: quotation moved to another customer';
  exception when check_violation then null;
  end;
  set constraints all deferred;
  assert (select customer_id from quotations where id = q1) = v_a, 'O-3 quotation unchanged';
  raise notice 'PASS O-3 a quotation cannot be moved to another customer on its own';

  -- O-4: relinking a quotation to another customer's enquiry is refused.
  begin
    update quotations set enquiry_id = e_b where id = q1;
    set constraints all immediate;
    raise exception 'O-4: quotation relinked to another customer''s enquiry';
  exception when check_violation then null;
  end;
  set constraints all deferred;
  raise notice 'PASS O-4 a quotation cannot be relinked to another customer''s enquiry';

  -- O-5: relinking to another enquiry of the SAME customer is accepted.
  update quotations set enquiry_id = e_a2 where id = q1;
  set constraints all immediate;
  set constraints all deferred;
  update quotations set enquiry_id = e_a where id = q1;
  set constraints all immediate;
  set constraints all deferred;
  raise notice 'PASS O-5 a quotation can move between enquiries of the same customer';

  -- A second quotation on the same enquiry.
  q2 := save_quotation(quote || jsonb_build_object('customer_id', v_a, 'enquiry_id', e_a));
  set constraints all immediate;
  set constraints all deferred;

  -- O-6: moving an enquiry with quotations to another customer, alone, is refused.
  begin
    update enquiries set customer_id = v_b where id = e_a;
    set constraints all immediate;
    raise exception 'O-6: enquiry with quotations moved to another customer';
  exception when check_violation then null;
  end;
  set constraints all deferred;
  assert (select customer_id from enquiries where id = e_a) = v_a, 'O-6 enquiry unchanged';
  raise notice 'PASS O-6 an enquiry with quotations cannot be moved to another customer on its own';

  -- O-7: moving it while only one of its two quotations follows is refused.
  begin
    update enquiries set customer_id = v_b where id = e_a;
    update quotations set customer_id = v_b where id = q1;
    set constraints all immediate;
    raise exception 'O-7: enquiry moved with only some of its quotations';
  exception when check_violation then null;
  end;
  set constraints all deferred;
  raise notice 'PASS O-7 an enquiry cannot be moved unless all its quotations move too';

  -- O-8: moving the enquiry and ALL its quotations together is accepted.
  update enquiries set customer_id = v_b where id = e_a;
  update quotations set customer_id = v_b where enquiry_id = e_a;
  set constraints all immediate;
  set constraints all deferred;
  assert (select count(*) from quotations where enquiry_id = e_a and customer_id = v_b) = 2, 'O-8 both moved';
  raise notice 'PASS O-8 an enquiry and all its quotations can be moved together in one change';

  -- O-9: an enquiry without quotations can change customer; a quotation
  -- without an enquiry can belong to any customer.
  update enquiries set customer_id = v_b where id = e_a2;
  q3 := save_quotation(quote || jsonb_build_object('customer_id', v_a));
  set constraints all immediate;
  set constraints all deferred;
  raise notice 'PASS O-9 enquiries without quotations and quotations without enquiries are unaffected';

  -- O-10: the check functions cannot be run by the public roles.
  assert not has_function_privilege('anon', 'check_quotation_owner()', 'execute')
     and not has_function_privilege('authenticated', 'check_quotation_owner()', 'execute')
     and not has_function_privilege('anon', 'check_enquiry_owner()', 'execute')
     and not has_function_privilege('authenticated', 'check_enquiry_owner()', 'execute'), 'O-10 public roles';
  raise notice 'PASS O-10 the check functions cannot be called by the public roles';
end $$;

rollback;
