-- Database tests for migration 0007 (quotation terms snapshot).
--
-- Run ONLY on the test project (or a local copy), never on production. It all
-- happens inside a transaction that is rolled back at the end, including the
-- change to the default terms. Fictional dbtest.* customers only.
-- Each check prints "PASS <name>"; any failure stops with an error.

begin;

do $$
declare
  r record;
  v_cust uuid; v_enq uuid;
  q1 uuid; q2 uuid; q3 uuid; q4 uuid; q5 uuid;
  v_terms text; v_saved timestamptz; v_status text;
  before_sum text; after_sum text;
  refused boolean;
  base jsonb := jsonb_build_object(
    'business_name', '', 'phone', '+256 700 000 095', 'country', 'Uganda', 'preferred_channel', 'email',
    'service', 'print', 'description', 'TEST enquiry for the quotation terms snapshot tests.', 'details', '{}'::jsonb,
    'full_name', 'DB Test Terms', 'email', 'dbtest.terms@example.com');
  quote jsonb := jsonb_build_object('currency', 'UGX', 'valid_until', (current_date + 30)::text, 'items',
    jsonb_build_array(jsonb_build_object('description', 'Test line', 'quantity', 2, 'unit_price', 1500)));
begin
  -- Checksum of every quotation that existed before this test (D8).
  select md5(coalesce(string_agg(id::text || '|' || status || '|' || coalesce(terms, '<null>') || '|' ||
         coalesce(terms_saved_at::text, '<null>'), ',' order by id), '')) into before_sum from quotations;

  select * into r from submit_enquiry(base || jsonb_build_object('submission_key', gen_random_uuid()));
  v_cust := r.customer_id; v_enq := r.enquiry_id;

  update app_settings set quote_terms = 'Standard terms v1' where id = 1;

  -- D1: no own terms -> default saved at issue.
  q1 := save_quotation(quote || jsonb_build_object('customer_id', v_cust, 'enquiry_id', v_enq));
  select terms, terms_saved_at into v_terms, v_saved from quotations where id = q1;
  assert v_terms is null and v_saved is null, 'D1 draft holds no terms and no saved time';
  update quotations set status = 'issued', issue_date = current_date, issued_at = now() where id = q1;
  select terms, terms_saved_at into v_terms, v_saved from quotations where id = q1;
  assert v_terms = 'Standard terms v1' and v_saved is not null, 'D1 default saved at issue';
  raise notice 'PASS D1 issuing a draft with no own terms saves the current default terms';

  -- D2: own terms kept at issue.
  q2 := save_quotation(quote || jsonb_build_object('customer_id', v_cust, 'enquiry_id', v_enq, 'terms', 'Custom terms'));
  update quotations set status = 'issued', issue_date = current_date, issued_at = now() where id = q2;
  select terms, terms_saved_at into v_terms, v_saved from quotations where id = q2;
  assert v_terms = 'Custom terms' and v_saved is not null, 'D2 own terms saved';
  raise notice 'PASS D2 issuing a draft with its own terms keeps them';

  -- D3: no own terms and an empty default -> issued with no terms, time set.
  update app_settings set quote_terms = '' where id = 1;
  q3 := save_quotation(quote || jsonb_build_object('customer_id', v_cust));
  update quotations set status = 'issued', issue_date = current_date, issued_at = now() where id = q3;
  select terms, terms_saved_at into v_terms, v_saved from quotations where id = q3;
  assert v_terms is null and v_saved is not null, 'D3 issued without terms';
  raise notice 'PASS D3 issuing with no terms anywhere is allowed and saves no terms';

  -- D4: changing the default afterwards changes nothing that was issued.
  update app_settings set quote_terms = 'Standard terms v2' where id = 1;
  assert (select terms from quotations where id = q1) = 'Standard terms v1', 'D4 q1 unchanged';
  assert (select terms from quotations where id = q2) = 'Custom terms', 'D4 q2 unchanged';
  assert (select terms from quotations where id = q3) is null, 'D4 q3 unchanged';
  raise notice 'PASS D4 later changes to the default terms do not alter issued quotations';

  -- D5: the terms of an issued quotation cannot be changed.
  refused := false;
  begin
    update quotations set terms = 'Changed later' where id = q1;
  exception when check_violation then refused := true;
  end;
  assert refused, 'D5 terms change refused';
  refused := false;
  begin
    update quotations set terms_saved_at = now() - interval '1 day' where id = q1;
  exception when check_violation then refused := true;
  end;
  assert refused, 'D5 saved time change refused';
  refused := false;
  begin
    update quotations set terms = 'Added later' where id = q3;
  exception when check_violation then refused := true;
  end;
  assert refused, 'D5 terms cannot be added after issue';
  raise notice 'PASS D5 the terms of an issued quotation cannot be changed or added';

  -- D6: accept and decline still work and keep the terms.
  update quotations set status = 'accepted', responded_at = now() where id = q1;
  update quotations set status = 'rejected', responded_at = now() where id = q2;
  assert (select status || '|' || terms from quotations where id = q1) = 'accepted|Standard terms v1', 'D6 accepted';
  assert (select status || '|' || terms from quotations where id = q2) = 'rejected|Custom terms', 'D6 rejected';
  raise notice 'PASS D6 accepting and declining keep the saved terms';

  -- D7: an issued quotation cannot go back to draft.
  refused := false;
  begin
    update quotations set status = 'draft' where id = q3;
  exception when check_violation then refused := true;
  end;
  assert refused, 'D7 back to draft refused';
  raise notice 'PASS D7 an issued quotation cannot go back to draft';

  -- D8 (in this run): quotations that existed before are untouched.
  select md5(coalesce(string_agg(id::text || '|' || status || '|' || coalesce(terms, '<null>') || '|' ||
         coalesce(terms_saved_at::text, '<null>'), ',' order by id), '')) into after_sum
    from quotations where id not in (q1, q2, q3);
  assert before_sum = after_sum, 'D8 existing quotations unchanged';
  raise notice 'PASS D8 quotations that existed before this test are unchanged';

  -- D9 (extra): a draft can never carry a saved time; drafts stay editable.
  q4 := save_quotation(quote || jsonb_build_object('customer_id', v_cust, 'terms', 'Draft terms'));
  update quotations set terms_saved_at = now() where id = q4;
  assert (select terms_saved_at from quotations where id = q4) is null, 'D9 draft saved time cleared';
  perform save_quotation(quote || jsonb_build_object('id', q4, 'customer_id', v_cust, 'terms', 'Draft terms edited'));
  assert (select terms from quotations where id = q4) = 'Draft terms edited', 'D9 draft still editable';
  raise notice 'PASS D9 drafts stay editable and never carry a saved time';

  -- D9b (extra): a quotation inserted already issued also gets its terms saved.
  insert into quotations (number, customer_id, currency, status, issue_date, issued_at)
    values ('ZZ-TERMS-1', v_cust, 'USD', 'issued', current_date, now()) returning id into q5;
  select terms, terms_saved_at into v_terms, v_saved from quotations where id = q5;
  assert v_terms = 'Standard terms v2' and v_saved is not null, 'D9b insert issued';
  raise notice 'PASS D9b a quotation inserted as issued also saves the default terms';

  -- D10: the new functions cannot be run by the public roles.
  assert not has_function_privilege('anon', 'guard_quotation_terms()', 'execute')
     and not has_function_privilege('authenticated', 'guard_quotation_terms()', 'execute')
     and not has_function_privilege('anon', 'save_quotation_terms()', 'execute')
     and not has_function_privilege('authenticated', 'save_quotation_terms()', 'execute'), 'D10 public roles';
  raise notice 'PASS D10 the new functions cannot be called by the public roles';
end $$;

select 'QUOTATION TERMS TESTS: all checks passed' as result;

rollback;
