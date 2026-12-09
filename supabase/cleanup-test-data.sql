-- Removes ALL enquiries, customers, quotations, notes, follow-ups and history,
-- and restarts reference numbers at CS-YYYY-00001 / QT-YYYY-0001.
-- Use ONLY before launch, to clear test data. It cannot be undone.
-- Settings (terms and validity) are kept.
-- Attachment files are not removed here: delete the "enquiries" folder in
-- Storage -> enquiry-attachments afterwards.

begin;
truncate table activity_log, notes, follow_ups, quotation_items, quotations,
  enquiry_attachments, enquiries, customers, rate_limits restart identity;
alter sequence enquiry_ref_seq restart with 1;
alter sequence quotation_no_seq restart with 1;
commit;
