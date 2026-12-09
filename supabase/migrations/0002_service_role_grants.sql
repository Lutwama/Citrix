-- Newer Supabase projects no longer grant table access to API roles by
-- default. The website's server connects as service_role, so give that role
-- (and only that role) access to the enquiry system. anon and authenticated
-- stay locked out, and row-level security stays on.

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
