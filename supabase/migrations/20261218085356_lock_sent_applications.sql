-- Answers lock once an application is sent (docs/RASTA-admin-handoff-v2.md, "Fix first").
--
-- Why: applicants could keep editing a sent application until review started, and
-- an autosave replaces a whole step. A copy of the form that held no answers (a
-- second tab opened before the first save, or a page brought back from cache)
-- attached itself to the sent application on its first save and wrote its empty
-- "About you" over the real one. One sent application lost its name, email, phone
-- and place that way; submit had checked them, so the blanks came after.
--
-- Now:
--   - applicants update only their drafts; sending is the last change they make;
--   - save_application_step writes to drafts only;
--   - co-founders can change only while the application is a draft;
--   - answers_updated_at records when the answers last changed, so the review team
--     sees "Edited after sending" only when answers really changed.

-- ---------------------------------------------------------------------------
-- Applicants edit drafts only. The check still allows the one move a draft makes:
-- draft -> submitted (the guard trigger allows nothing else).
-- ---------------------------------------------------------------------------

drop policy "applications: applicants edit until review starts" on public.applications;

create policy "applications: applicants edit their drafts"
on public.applications for update to authenticated
using (applicant_id = (select auth.uid()) and status = 'draft')
with check (applicant_id = (select auth.uid()) and status in ('draft', 'submitted'));

drop policy "cofounders: applicants manage until review starts" on public.application_cofounders;

create policy "cofounders: applicants manage them on their drafts"
on public.application_cofounders for all to authenticated
using (
  exists (
    select 1 from public.applications a
    where a.id = application_id
      and a.applicant_id = (select auth.uid())
      and a.status = 'draft'
  )
)
with check (
  invite_status = 'pending'
  and invited_profile_id is null
  and exists (
    select 1 from public.applications a
    where a.id = application_id
      and a.applicant_id = (select auth.uid())
      and a.status = 'draft'
  )
);

-- ---------------------------------------------------------------------------
-- Autosave writes to drafts only (row-level security says the same; this says it
-- where the next reader of this function will look).
-- ---------------------------------------------------------------------------

create or replace function public.save_application_step(
  p_application_id uuid,
  p_step text,
  p_values jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  merged jsonb;
begin
  if p_step !~ '^[a-z][a-zA-Z0-9]{0,40}$' then
    raise exception 'Invalid step id.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_values) <> 'object' then
    raise exception 'Step values must be a JSON object.' using errcode = '22023';
  end if;

  update public.applications
  set answers = answers || jsonb_build_object(p_step, p_values)
  where id = p_application_id
    and status = 'draft'
  returning answers into merged;

  return merged;
end;
$$;

comment on function public.save_application_step(uuid, text, jsonb) is
  'Autosave: merges one step into a draft''s answers. Returns null when nothing changed (not yours, or already sent).';

-- ---------------------------------------------------------------------------
-- When the answers last changed.
-- ---------------------------------------------------------------------------

alter table public.applications add column answers_updated_at timestamptz;

-- Until now applicants were the only ones writing to applications, and every write
-- after the first save came from an answer change or from sending (which sets
-- updated_at and submitted_at together). So updated_at is the best record of the
-- last answer change. Copy it without firing the triggers, which would move it.
alter table public.applications disable trigger user;
update public.applications set answers_updated_at = updated_at;
alter table public.applications enable trigger user;

alter table public.applications
  alter column answers_updated_at set default now(),
  alter column answers_updated_at set not null;

comment on column public.applications.answers_updated_at is
  'When the answers last changed. "Edited after sending" means answers_updated_at > submitted_at. Set by a trigger; applicants cannot set it.';

create function private.set_answers_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- The database owner and the service role (migrations, seeds, imports) may set it.
  if current_user not in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.answers_updated_at := coalesce(new.answers_updated_at, now());
      return new;
    end if;
    if new.answers_updated_at is distinct from old.answers_updated_at then
      return new;
    end if;
  end if;

  if tg_op = 'INSERT' or new.answers is distinct from old.answers then
    new.answers_updated_at := now();
  else
    new.answers_updated_at := old.answers_updated_at;
  end if;
  return new;
end;
$$;

revoke all on function private.set_answers_updated_at() from public;

create trigger applications_answers_updated_at
before insert or update on public.applications
for each row execute function private.set_answers_updated_at();
