-- Phase 4C: a quotation and the enquiry it belongs to must have the same
-- customer, whichever of the two is changed.
--
-- The customer portal shows a customer every quotation that carries their
-- customer_id. Without this rule an admin slip could link a quotation to one
-- customer's enquiry while filing it under another customer (or move an
-- enquiry to another customer after quotations were made for it), and a
-- customer could then see a quotation for someone else's request.
--
-- Two checks, both run at the end of the transaction (DEFERRABLE INITIALLY
-- DEFERRED), so a deliberate move of an enquiry together with all of its
-- quotations, in one transaction, is still possible:
--   1. quotations: on insert, or when customer_id or enquiry_id changes, the
--      linked enquiry (if any) must belong to the quotation's customer;
--   2. enquiries: when customer_id changes, every quotation linked to the
--      enquiry must belong to the new customer.
-- Each website request is its own transaction, so single changes are checked
-- as soon as they are saved. Existing rows are not changed. Safe to run again.

create or replace function check_quotation_owner()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.enquiry_id is not null and not exists (
       select 1 from enquiries e
       where e.id = new.enquiry_id and e.customer_id = new.customer_id) then
    raise exception 'Quotation % belongs to a different customer from its enquiry', new.number
      using errcode = '23514';
  end if;
  return null;
end $$;

create or replace function check_enquiry_owner()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.customer_id is distinct from old.customer_id and exists (
       select 1 from quotations q
       where q.enquiry_id = new.id and q.customer_id <> new.customer_id) then
    raise exception 'Enquiry % has quotations for its current customer; move them in the same change',
      new.reference
      using errcode = '23514';
  end if;
  return null;
end $$;

revoke all on function check_quotation_owner() from public, anon, authenticated;
revoke all on function check_enquiry_owner() from public, anon, authenticated;

drop trigger if exists quotations_owner_check on quotations;
create constraint trigger quotations_owner_check
  after insert or update of customer_id, enquiry_id on quotations
  deferrable initially deferred
  for each row execute function check_quotation_owner();

drop trigger if exists enquiries_owner_check on enquiries;
create constraint trigger enquiries_owner_check
  after update of customer_id on enquiries
  deferrable initially deferred
  for each row execute function check_enquiry_owner();
