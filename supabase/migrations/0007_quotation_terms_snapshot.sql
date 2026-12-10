-- Quotation terms snapshot: a quotation keeps the terms it was issued with.
--
-- Before this, a quotation without terms of its own showed the CURRENT default
-- terms from app_settings whenever it was displayed, so changing the default
-- later changed what every such issued quotation said.
--
-- From now on:
--   1. When a quotation leaves draft (is issued), its own terms, or else the
--      default terms at that instant, are written into quotations.terms, and
--      quotations.terms_saved_at records when. Same statement as the status
--      change, so a settings change cannot slip in between.
--   2. Once a quotation is no longer a draft, its terms and terms_saved_at can
--      never change, and it can never go back to draft. Accepting or declining
--      (a status change only) still works.
--   3. A draft never carries terms_saved_at.
--
-- Existing quotations are NOT changed: issued ones keep their current terms
-- and an empty terms_saved_at, which marks them as issued before this rule.
-- The application shows such quotations' stored terms only, never the default.
--
-- One transaction: it applies completely or not at all. Safe to run again.

begin;

alter table quotations add column if not exists terms_saved_at timestamptz;

comment on column quotations.terms_saved_at is
  'When the terms were saved with the quotation at issue. Empty for drafts and for quotations issued before migration 0007.';

-- Runs first (trigger name sorts first): refuses changes to issued terms.
create or replace function guard_quotation_terms()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'UPDATE' and old.status <> 'draft' then
    if new.status = 'draft' then
      raise exception 'Quotation % has been issued and cannot go back to draft', old.number
        using errcode = '23514';
    end if;
    if new.terms is distinct from old.terms or new.terms_saved_at is distinct from old.terms_saved_at then
      raise exception 'The terms of issued quotation % cannot be changed', old.number
        using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

-- Runs second: saves the effective terms when a quotation leaves draft.
create or replace function save_quotation_terms()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_default text;
begin
  if new.status = 'draft' then
    -- A draft never carries a saved time.
    new.terms_saved_at := null;
  elsif tg_op = 'INSERT' or old.status = 'draft' then
    -- Issued now (or inserted already issued): keep its own terms, otherwise
    -- take the default as it stands at this instant.
    if coalesce(btrim(new.terms), '') = '' then
      select quote_terms into v_default from app_settings where id = 1;
      new.terms := case when coalesce(btrim(v_default), '') = '' then null else v_default end;
    end if;
    new.terms_saved_at := now();
  end if;
  return new;
end $$;

revoke all on function guard_quotation_terms() from public, anon, authenticated;
revoke all on function save_quotation_terms() from public, anon, authenticated;

drop trigger if exists quotations_terms_1_guard on quotations;
create trigger quotations_terms_1_guard
  before update on quotations
  for each row execute function guard_quotation_terms();

drop trigger if exists quotations_terms_2_save on quotations;
create trigger quotations_terms_2_save
  before insert or update on quotations
  for each row execute function save_quotation_terms();

commit;
