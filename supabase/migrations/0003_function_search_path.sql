-- Fix the Supabase security advisor warning "Function Search Path Mutable".
-- Pinning each function's search_path means it always uses our own tables
-- and built-in functions, whatever the caller's settings. Safe to run again.

alter function public.set_updated_at() set search_path = public, pg_temp;
alter function public.check_rate_limit(text, text, integer, integer) set search_path = public, pg_temp;
alter function public.submit_enquiry(jsonb) set search_path = public, pg_temp;
alter function public.save_quotation(jsonb) set search_path = public, pg_temp;
alter function public.admin_overview() set search_path = public, pg_temp;
alter function public.admin_report(date, date, text) set search_path = public, pg_temp;
