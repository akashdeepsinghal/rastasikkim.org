-- Leads correct a sent application's answers (21 Dec 2026).
--
-- Applicants still cannot change an application once it is sent. A lead may now
-- correct an answer: a mistyped email, a phone number given by the founder on a call,
-- or a blank "About you" rebuilt from the team alert email. So the team still knows
-- exactly what the founder sent, every changed field keeps its answer as sent:
--
--   application_answer_edits  one row per field changed: before, after, who, when.
--                             The team reads them; edits to private fields (such as
--                             accessibility needs) only leads read.
--   admin_edit_answers()      the only way to write: leads only, sent applications
--                             only, and refused when the answers changed since the
--                             lead opened them (two leads editing at once).
--
-- Consent is never changed: it is the founder's own agreement. Answers stay
-- correctable after results are released (a lead fixing an email address, say);
-- decisions and reviews keep their own locks.

create table public.application_answer_edits (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications (id) on delete cascade,
  step text not null check (step ~ '^[a-z][a-zA-Z0-9]{0,40}$'),
  field text not null check (field ~ '^[a-z][a-zA-Z0-9]{0,40}$'),
  -- The answer before this change (null: the founder left it out), and after it.
  before jsonb,
  after jsonb,
  private boolean not null default false,
  edited_by uuid references public.profiles (id) on delete set null,
  edited_at timestamptz not null default now()
);

comment on table public.application_answer_edits is
  'Answers a lead changed after the application was sent. The earliest row per field holds the answer as sent. Written only by admin_edit_answers().';

create index application_answer_edits_application_idx
on public.application_answer_edits (application_id, edited_at);

alter table public.application_answer_edits enable row level security;
revoke all on public.application_answer_edits from anon, authenticated;
grant select on public.application_answer_edits to authenticated;

create policy "answer edits: team reads them, private ones for leads"
on public.application_answer_edits for select to authenticated
using (
  (select private.is_team())
  and (not private or (select private.is_lead()))
);

-- History: each change appears in the application's audit log (leads read it).
create trigger application_answer_edits_audit
after insert on public.application_answer_edits
for each row execute function private.write_audit('answer_edit');

-- ---------------------------------------------------------------------------
-- admin_edit_answers
--
-- p_expected: the answers_updated_at the lead's page was showing.
-- p_changes:  [{"step": "you", "field": "email", "value": "...", "private": false}]
--             The server action has already checked each value with the form's rules.
-- p_promoted: the copied-out columns for the new answers (applicant_name,
--             organisation_name, phone, and cohort_id when a cohort answer changed).
-- Returns the new answers_updated_at (unchanged when nothing really changed).
-- ---------------------------------------------------------------------------

create function public.admin_edit_answers(
  p_application_id uuid,
  p_expected timestamptz,
  p_changes jsonb,
  p_promoted jsonb
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  app record;
  change jsonb;
  step_id text;
  field_name text;
  old_value jsonb;
  new_value jsonb;
  merged jsonb;
  changed integer := 0;
  result timestamptz;
begin
  if not private.is_lead() then
    raise exception 'Only RASTA leads can change answers.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_changes) is distinct from 'array' or jsonb_array_length(p_changes) = 0 then
    raise exception 'Nothing to change.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_promoted) is distinct from 'object' then
    raise exception 'Promoted columns must be a JSON object.' using errcode = '22023';
  end if;

  select a.id, a.status, a.answers, a.answers_updated_at
  into app
  from public.applications a
  where a.id = p_application_id
  for update;

  -- The team never touches drafts: they belong to the founder until sent.
  if not found or app.status = 'draft' then
    raise exception 'No sent application has that id.' using errcode = 'P0002';
  end if;
  if app.answers_updated_at is distinct from p_expected then
    raise exception 'The answers changed after you opened them.' using errcode = '40001';
  end if;

  merged := app.answers;
  for change in select value from jsonb_array_elements(p_changes) loop
    step_id := change ->> 'step';
    field_name := change ->> 'field';
    if step_id is null or step_id !~ '^[a-z][a-zA-Z0-9]{0,40}$'
      or field_name is null or field_name !~ '^[a-z][a-zA-Z0-9]{0,40}$'
      or not (change ? 'value')
    then
      raise exception 'Each change needs a step, a field and a value.' using errcode = '22023';
    end if;
    if field_name = 'consent' then
      raise exception 'Consent is the founder''s own answer.' using errcode = '42501';
    end if;

    new_value := change -> 'value';
    old_value := merged #> array[step_id, field_name];
    continue when old_value is not distinct from new_value;

    insert into public.application_answer_edits
      (application_id, step, field, before, after, private, edited_by)
    values (
      app.id,
      step_id,
      field_name,
      old_value,
      new_value,
      coalesce((change ->> 'private')::boolean, false),
      (select auth.uid())
    );

    merged := merged || jsonb_build_object(
      step_id,
      case when jsonb_typeof(merged -> step_id) = 'object' then merged -> step_id else '{}'::jsonb end
        || jsonb_build_object(field_name, new_value)
    );
    changed := changed + 1;
  end loop;

  if changed = 0 then
    return app.answers_updated_at;
  end if;

  update public.applications a
  set answers = merged,
      applicant_name = case when p_promoted ? 'applicant_name'
        then left(nullif(btrim(p_promoted ->> 'applicant_name'), ''), 200)
        else a.applicant_name end,
      organisation_name = case when p_promoted ? 'organisation_name'
        then left(nullif(btrim(p_promoted ->> 'organisation_name'), ''), 200)
        else a.organisation_name end,
      phone = case when p_promoted ? 'phone'
        then left(nullif(btrim(p_promoted ->> 'phone'), ''), 30)
        else a.phone end,
      cohort_id = case when p_promoted ? 'cohort_id'
        then nullif(p_promoted ->> 'cohort_id', '')::uuid
        else a.cohort_id end
  where a.id = app.id
  returning a.answers_updated_at into result;

  return result;
end;
$$;

comment on function public.admin_edit_answers(uuid, timestamptz, jsonb, jsonb) is
  'Leads only: changes answers on a sent application and records each change in application_answer_edits.';

revoke all on function public.admin_edit_answers(uuid, timestamptz, jsonb, jsonb) from public, anon;
grant execute on function public.admin_edit_answers(uuid, timestamptz, jsonb, jsonb) to authenticated;
