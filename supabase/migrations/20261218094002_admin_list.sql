-- The applications list (docs/admin-handoff.md: "Applications list", "Scoring",
-- "Decisions and results", "Data").
--
--   application_reviews   reshaped: three scores (1 to 4), a recommendation and a note;
--                         drafts save as you go, submitted_at marks a review as sent
--   review_assignments    who reviews what; stepping aside keeps the row, so the same
--                         person cannot be assigned again
--   application_decisions the team's decision, kept apart from applications.status
--                         (which /apply/status shows); locked once results are released
--   application_reminders one reminder per unfinished application per India day
--   audit_log             who changed what, and when; written by triggers only
--
-- Two functions feed the admin list. Scores are hidden in the database, not the
-- browser: a team member sees an application's score only after submitting their
-- own review of it, or as a lead who is not reviewing it. Unfinished applications
-- give leads only name, email, phone, last step and last saved: those founders
-- have not consented to review, so their other answers never leave the database.

-- ---------------------------------------------------------------------------
-- Reviews
-- ---------------------------------------------------------------------------

create type public.review_recommendation as enum ('accept', 'interview', 'decline');

alter table public.application_reviews
  drop column score,
  add column founder smallint check (founder between 1 and 4),
  add column business smallint check (business between 1 and 4),
  add column fit smallint check (fit between 1 and 4),
  add column recommendation public.review_recommendation,
  add column submitted_at timestamptz,
  add constraint application_reviews_complete_when_submitted check (
    submitted_at is null
    or (
      founder is not null
      and business is not null
      and fit is not null
      and recommendation is not null
      and nullif(btrim(notes), '') is not null
    )
  );

comment on column public.application_reviews.submitted_at is
  'Set when the reviewer submits; until then the review is a draft that saves as they go.';

-- ---------------------------------------------------------------------------
-- Assignments
-- ---------------------------------------------------------------------------

create table public.review_assignments (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  assigned_by uuid default auth.uid() references public.profiles (id) on delete set null,
  assigned_at timestamptz not null default now(),
  stepped_aside_at timestamptz,
  stepped_aside_reason text check (char_length(stepped_aside_reason) <= 500),
  constraint review_assignments_once unique (application_id, reviewer_id)
);

comment on table public.review_assignments is
  'Who reviews which application. A reviewer who steps aside keeps their row, so they cannot be assigned to it again.';

create index review_assignments_reviewer_idx on public.review_assignments (reviewer_id);

alter table public.review_assignments enable row level security;
revoke all on public.review_assignments from anon, authenticated;
grant select, insert, delete on public.review_assignments to authenticated;

create policy "assignments: team reads"
on public.review_assignments for select to authenticated
using ((select private.is_team()));

create policy "assignments: leads assign team members to sent applications"
on public.review_assignments for insert to authenticated
with check (
  (select private.is_lead())
  and stepped_aside_at is null
  and exists (
    select 1 from public.applications a
    where a.id = application_id and a.status <> 'draft'
  )
  and exists (
    select 1 from public.profiles p
    where p.id = reviewer_id and p.roles && array['lead', 'reviewer']::public.app_role[]
  )
);

create policy "assignments: leads remove assignments"
on public.review_assignments for delete to authenticated
using ((select private.is_lead()) and stepped_aside_at is null);

-- ---------------------------------------------------------------------------
-- Decisions
-- ---------------------------------------------------------------------------

create type public.decision_status as enum (
  'in_review',
  'interview',
  'accepted',
  'waitlisted',
  'declined',
  'duplicate'
);

create table public.application_decisions (
  application_id uuid primary key references public.applications (id) on delete cascade,
  status public.decision_status not null default 'in_review',
  duplicate_of uuid references public.applications (id) on delete set null,
  decided_by uuid default auth.uid() references public.profiles (id) on delete set null,
  decided_at timestamptz not null default now(),
  released_at timestamptz,
  constraint decisions_duplicate_names_the_original check ((status = 'duplicate') = (duplicate_of is not null)),
  constraint decisions_not_a_duplicate_of_itself check (duplicate_of is distinct from application_id)
);

comment on table public.application_decisions is
  'The team''s decision. No row means In review. Kept apart from applications.status, which applicants see; released_at locks it.';

create function private.guard_decision()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and old.released_at is not null
    and current_user in ('anon', 'authenticated') then
    raise exception 'Results have been released, so this decision is locked.'
      using errcode = '42501';
  end if;
  if current_user in ('anon', 'authenticated') then
    new.decided_by := (select auth.uid());
    new.decided_at := now();
    if tg_op = 'INSERT' then
      new.released_at := null;
    else
      new.released_at := old.released_at;
    end if;
  end if;
  return new;
end;
$$;

create trigger application_decisions_guard
before insert or update on public.application_decisions
for each row execute function private.guard_decision();

alter table public.application_decisions enable row level security;
revoke all on public.application_decisions from anon, authenticated;
grant select, insert, update on public.application_decisions to authenticated;

create policy "decisions: team reads"
on public.application_decisions for select to authenticated
using ((select private.is_team()));

create policy "decisions: leads decide on sent applications"
on public.application_decisions for insert to authenticated
with check (
  (select private.is_lead())
  and exists (
    select 1 from public.applications a
    where a.id = application_id and a.status <> 'draft'
  )
);

create policy "decisions: leads change decisions"
on public.application_decisions for update to authenticated
using ((select private.is_lead()))
with check ((select private.is_lead()));

-- ---------------------------------------------------------------------------
-- Reminders for unfinished applications
-- ---------------------------------------------------------------------------

create table public.application_reminders (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  sent_by uuid default auth.uid() references public.profiles (id) on delete set null,
  sent_at timestamptz not null default now(),
  sent_on date not null default (now() at time zone 'Asia/Kolkata')::date,
  constraint application_reminders_once_a_day unique (application_id, sent_on)
);

comment on table public.application_reminders is
  'One reminder per unfinished application per day (India time).';

create function private.stamp_reminder()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    new.sent_by := (select auth.uid());
    new.sent_at := now();
    new.sent_on := (now() at time zone 'Asia/Kolkata')::date;
  end if;
  return new;
end;
$$;

create trigger application_reminders_stamp
before insert on public.application_reminders
for each row execute function private.stamp_reminder();

-- Leads cannot read drafts, so the reminder rule asks this instead: only whether
-- the application is still unfinished, nothing else about it.
create function private.is_unfinished(p_application_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.applications a
    where a.id = p_application_id and a.status = 'draft'
  );
$$;

revoke all on function private.is_unfinished(uuid) from public;
grant execute on function private.is_unfinished(uuid) to authenticated, service_role;

alter table public.application_reminders enable row level security;
revoke all on public.application_reminders from anon, authenticated;
grant select, insert, delete on public.application_reminders to authenticated;

create policy "reminders: leads read"
on public.application_reminders for select to authenticated
using ((select private.is_lead()));

create policy "reminders: leads remind unfinished applications"
on public.application_reminders for insert to authenticated
with check ((select private.is_lead()) and private.is_unfinished(application_id));

-- So a reminder whose email failed can be taken back and tried again the same day.
create policy "reminders: leads take back their own reminder today"
on public.application_reminders for delete to authenticated
using (
  (select private.is_lead())
  and sent_by = (select auth.uid())
  and sent_on = (now() at time zone 'Asia/Kolkata')::date
);

-- ---------------------------------------------------------------------------
-- Audit log
-- ---------------------------------------------------------------------------

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  application_id uuid references public.applications (id) on delete cascade,
  action text not null check (char_length(action) <= 80),
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);

create index audit_log_application_idx on public.audit_log (application_id, created_at desc);

alter table public.audit_log enable row level security;
revoke all on public.audit_log from anon, authenticated;
grant select on public.audit_log to authenticated;

create policy "audit: leads read"
on public.audit_log for select to authenticated
using ((select private.is_lead()));

create function private.write_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  row_before jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  row_after jsonb := case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end;
begin
  insert into public.audit_log (actor_id, application_id, action, before, after)
  values (
    (select auth.uid()),
    coalesce(row_after ->> 'application_id', row_before ->> 'application_id')::uuid,
    tg_argv[0] || '.' || lower(tg_op),
    row_before,
    row_after
  );
  return null;
end;
$$;

revoke all on function private.write_audit() from public;

create trigger application_decisions_audit
after insert or update or delete on public.application_decisions
for each row execute function private.write_audit('decision');

create trigger review_assignments_audit
after insert or update or delete on public.review_assignments
for each row execute function private.write_audit('assignment');

create trigger application_reminders_audit
after insert or delete on public.application_reminders
for each row execute function private.write_audit('reminder');

-- ---------------------------------------------------------------------------
-- Who may see an application's score
-- ---------------------------------------------------------------------------

-- Independent scoring: a team member sees other people's scores on an application
-- only after submitting their own review of it, or as a lead who is not reviewing it.
create function private.can_see_scores(p_application_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1 from public.application_reviews r
      where r.application_id = p_application_id
        and r.reviewer_id = (select auth.uid())
        and r.submitted_at is not null
    )
    or (
      private.is_lead()
      and not exists (
        select 1 from public.review_assignments ra
        where ra.application_id = p_application_id
          and ra.reviewer_id = (select auth.uid())
      )
    );
$$;

revoke all on function private.can_see_scores(uuid) from public;
grant execute on function private.can_see_scores(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- The list: every sent application of a type, for the review team.
-- ---------------------------------------------------------------------------

create function public.admin_application_list(p_type public.application_type)
returns table (
  id uuid,
  created_at timestamptz,
  submitted_at timestamptz,
  answers_updated_at timestamptz,
  answers jsonb,
  decision public.decision_status,
  duplicate_of uuid,
  reviewer_ids uuid[],
  assigned_to_me boolean,
  stepped_aside boolean,
  reviewed_by_me boolean,
  reviews_done integer,
  score numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_team() then
    raise exception 'This is for the RASTA review team.' using errcode = '42501';
  end if;

  return query
  select
    a.id,
    a.created_at,
    a.submitted_at,
    a.answers_updated_at,
    a.answers,
    coalesce(d.status, 'in_review'::public.decision_status),
    d.duplicate_of,
    coalesce(
      array(
        select ra.reviewer_id from public.review_assignments ra
        where ra.application_id = a.id and ra.stepped_aside_at is null
        order by ra.assigned_at
      ),
      '{}'::uuid[]
    ),
    exists (
      select 1 from public.review_assignments ra
      where ra.application_id = a.id
        and ra.reviewer_id = (select auth.uid())
        and ra.stepped_aside_at is null
    ),
    exists (
      select 1 from public.review_assignments ra
      where ra.application_id = a.id
        and ra.reviewer_id = (select auth.uid())
        and ra.stepped_aside_at is not null
    ),
    exists (
      select 1 from public.application_reviews r
      where r.application_id = a.id
        and r.reviewer_id = (select auth.uid())
        and r.submitted_at is not null
    ),
    (
      select count(*)::integer from public.application_reviews r
      where r.application_id = a.id and r.submitted_at is not null
    ),
    case
      when private.can_see_scores(a.id) then (
        select round(avg((r.founder + r.business + r.fit)::numeric / 3), 1)
        from public.application_reviews r
        where r.application_id = a.id and r.submitted_at is not null
      )
    end
  from public.applications a
  left join public.application_decisions d on d.application_id = a.id
  where a.type = p_type and a.status <> 'draft'
  order by a.submitted_at;
end;
$$;

revoke all on function public.admin_application_list(public.application_type) from public, anon;
grant execute on function public.admin_application_list(public.application_type) to authenticated;

-- ---------------------------------------------------------------------------
-- Unfinished applications, for leads: contact details and progress only.
-- ---------------------------------------------------------------------------

create function public.admin_unfinished_applications(p_type public.application_type)
returns table (
  id uuid,
  name text,
  email text,
  phone text,
  last_step integer,
  saved_at timestamptz,
  reminded_today boolean,
  last_reminded_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_lead() then
    raise exception 'This is for RASTA leads.' using errcode = '42501';
  end if;

  return query
  select
    a.id,
    coalesce(nullif(btrim(a.applicant_name), ''), nullif(btrim(a.answers #>> '{you,fullName}'), '')),
    nullif(btrim(a.answers #>> '{you,email}'), ''),
    coalesce(nullif(btrim(a.phone), ''), nullif(btrim(a.answers #>> '{you,phone}'), '')),
    -- The furthest step with anything saved (local form: you, business, help, commitment).
    coalesce((
      select max(s.position)::integer
      from unnest(array['you', 'business', 'help', 'commitment']) with ordinality as s (step, position)
      where jsonb_typeof(a.answers -> s.step) = 'object'
        and exists (
          select 1 from jsonb_each(a.answers -> s.step) v
          where v.value not in ('""'::jsonb, '[]'::jsonb, 'false'::jsonb, 'null'::jsonb)
        )
    ), 0),
    a.answers_updated_at,
    exists (
      select 1 from public.application_reminders r
      where r.application_id = a.id
        and r.sent_on = (now() at time zone 'Asia/Kolkata')::date
    ),
    (select max(r.sent_at) from public.application_reminders r where r.application_id = a.id)
  from public.applications a
  where a.type = p_type and a.status = 'draft'
  order by a.answers_updated_at desc;
end;
$$;

revoke all on function public.admin_unfinished_applications(public.application_type) from public, anon;
grant execute on function public.admin_unfinished_applications(public.application_type) to authenticated;
