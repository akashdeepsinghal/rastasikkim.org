-- Phase 1 schema for rastasikkim.org (CLAUDE.md, Data model).
--
-- Tables: profiles, cohorts, applications, application_cofounders,
-- application_reviews, contact_messages.
--
-- Every table has row-level security on and no access unless a policy below
-- grants it. Applicants read and edit only their own applications, and edits
-- lock once review starts. Admin checks run in the database, not the browser.
--
-- Reserved for later phases (names only; plan section I): startups,
-- memberships, participations, enterprises, activities, activity_attendees,
-- session_records, action_items, frameworks, assessments, milestones, desks,
-- desk_engagements, jobs, job_applications, resources, notifications.
-- The resident-startup and local-enterprise trackers will be separate
-- frameworks with separate assessments, sharing only the activity layer.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

create type public.app_role as enum ('admin', 'staff');
create type public.application_type as enum ('local', 'residency', 'host');
create type public.application_status as enum (
  'draft',
  'submitted',
  'in_review',
  'call_scheduled',
  'accepted',
  'waitlisted',
  'declined',
  'withdrawn'
);
create type public.cohort_programme as enum ('local', 'residency');
create type public.cohort_status as enum ('planned', 'open', 'closed', 'running', 'completed');
create type public.cofounder_invite_status as enum ('pending', 'sent', 'accepted', 'declined');
create type public.contact_kind as enum ('message', 'callback');
create type public.contact_sender as enum (
  'local_founder',
  'founder',
  'homestay_owner',
  'mentor',
  'partner',
  'press',
  'other'
);

-- ---------------------------------------------------------------------------
-- Private helpers. The private schema is not exposed through the API.
-- ---------------------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user. Private; nothing here is public.
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text check (char_length(email) <= 320),
  full_name text check (char_length(full_name) <= 200),
  phone text check (char_length(phone) <= 30),
  roles public.app_role[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'One row per auth user. Private by default: any future public field needs an explicit owner switch.';
comment on column public.profiles.roles is
  'Global roles, set by a database owner. Users cannot change their own roles.';

create trigger profiles_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

-- Role checks. Security definer so policies can call them without recursing
-- through the profiles policies.
create function private.has_role(wanted public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and wanted = any (p.roles)
  );
$$;

create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role('admin');
$$;

revoke all on function private.has_role(public.app_role) from public;
revoke all on function private.is_admin() from public;
grant execute on function private.has_role(public.app_role) to anon, authenticated, service_role;
grant execute on function private.is_admin() to anon, authenticated, service_role;

-- Create a profile for every new auth user, and keep its email in sync.
create function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    nullif(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), '')
  );
  return new;
end;
$$;

create function private.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public;
revoke all on function private.handle_user_email_change() from public;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

create trigger on_auth_user_email_changed
after update of email on auth.users
for each row
when (old.email is distinct from new.email)
execute function private.handle_user_email_change();

alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

create policy "profiles: read own"
on public.profiles for select to authenticated
using (id = (select auth.uid()));

create policy "profiles: admins read all"
on public.profiles for select to authenticated
using ((select private.is_admin()));

create policy "profiles: update own name and phone"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- cohorts
-- ---------------------------------------------------------------------------

create table public.cohorts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 1 and 120),
  programme public.cohort_programme not null,
  status public.cohort_status not null default 'planned',
  starts_on date,
  ends_on date,
  applications_close_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cohorts_dates_in_order check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

create trigger cohorts_updated_at
before update on public.cohorts
for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- applications: one row per application. Answers live in one jsonb object
-- keyed by step and validated by the form's Zod schema (lib/forms/<type>.ts).
-- Columns the admin list filters and sorts on are copied out of the answers.
-- ---------------------------------------------------------------------------

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  type public.application_type not null,
  status public.application_status not null default 'draft',
  cohort_id uuid references public.cohorts (id) on delete set null,
  answers jsonb not null default '{}'::jsonb,
  applicant_name text check (char_length(applicant_name) <= 200),
  organisation_name text check (char_length(organisation_name) <= 200),
  phone text check (char_length(phone) <= 30),
  consented_at timestamptz,
  submitted_at timestamptz,
  status_changed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint applications_answers_is_object check (jsonb_typeof(answers) = 'object'),
  constraint applications_answers_size check (pg_column_size(answers) <= 262144),
  constraint applications_sent_with_consent check (
    status = 'draft' or (submitted_at is not null and consented_at is not null)
  )
);

comment on column public.applications.answers is
  'Answers keyed by step id, then field name. Validated by lib/forms/<type>.ts on every save.';

-- One open draft per person per form, so starting again resumes the draft.
create unique index applications_one_draft_per_type
on public.applications (applicant_id, type)
where status = 'draft';

create index applications_type_status_idx on public.applications (type, status, submitted_at desc);
create index applications_applicant_idx on public.applications (applicant_id);
create index applications_cohort_idx on public.applications (cohort_id);

create trigger applications_updated_at
before update on public.applications
for each row execute function private.set_updated_at();

-- Applicants may edit answers while the application is a draft or submitted,
-- and may move a draft to submitted. Everything else is for admins.
-- The database owner and the service role are trusted.
create function private.guard_application_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_at := now();
  end if;

  if current_user not in ('anon', 'authenticated') or private.is_admin() then
    if old.status = 'draft' and new.status <> 'draft' and new.submitted_at is null then
      new.submitted_at := now();
    end if;
    return new;
  end if;

  if old.status not in ('draft', 'submitted') then
    raise exception 'This application is locked because review has started.'
      using errcode = '42501';
  end if;

  if new.applicant_id is distinct from old.applicant_id
    or new.type is distinct from old.type
    or new.created_at is distinct from old.created_at
  then
    raise exception 'Applicants cannot change who an application belongs to or its type.'
      using errcode = '42501';
  end if;

  if new.status is distinct from old.status then
    if not (old.status = 'draft' and new.status = 'submitted') then
      raise exception 'Applicants can only submit a draft.' using errcode = '42501';
    end if;
    new.submitted_at := now();
  else
    new.submitted_at := old.submitted_at;
    new.status_changed_at := old.status_changed_at;
  end if;

  return new;
end;
$$;

create trigger applications_guard
before update on public.applications
for each row execute function private.guard_application_update();

alter table public.applications enable row level security;
revoke all on public.applications from anon, authenticated;
grant select, insert, update, delete on public.applications to authenticated;

create policy "applications: applicants read own"
on public.applications for select to authenticated
using (applicant_id = (select auth.uid()));

create policy "applications: admins read all"
on public.applications for select to authenticated
using ((select private.is_admin()));

create policy "applications: applicants start drafts"
on public.applications for insert to authenticated
with check (
  applicant_id = (select auth.uid())
  and status = 'draft'
  and submitted_at is null
);

create policy "applications: applicants edit until review starts"
on public.applications for update to authenticated
using (applicant_id = (select auth.uid()) and status in ('draft', 'submitted'))
with check (applicant_id = (select auth.uid()) and status in ('draft', 'submitted'));

create policy "applications: admins update"
on public.applications for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

create policy "applications: applicants delete drafts"
on public.applications for delete to authenticated
using (applicant_id = (select auth.uid()) and status = 'draft');

create policy "applications: admins delete"
on public.applications for delete to authenticated
using ((select private.is_admin()));

-- Cohorts: anyone can see open cohorts (the residency form lists them);
-- applicants can see the cohort on their own application; admins see all.
alter table public.cohorts enable row level security;
revoke all on public.cohorts from anon, authenticated;
grant select on public.cohorts to anon, authenticated;
grant insert, update, delete on public.cohorts to authenticated;

create policy "cohorts: anyone reads open cohorts"
on public.cohorts for select to anon, authenticated
using (status = 'open');

create policy "cohorts: applicants read their cohort"
on public.cohorts for select to authenticated
using (
  exists (
    select 1 from public.applications a
    where a.cohort_id = cohorts.id and a.applicant_id = (select auth.uid())
  )
);

create policy "cohorts: admins read all"
on public.cohorts for select to authenticated
using ((select private.is_admin()));

create policy "cohorts: admins manage"
on public.cohorts for all to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- application_cofounders: co-founders the lead residency applicant adds.
-- Invite emails come later; rows start as pending.
-- ---------------------------------------------------------------------------

create table public.application_cofounders (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  position smallint not null check (position between 0 and 3),
  full_name text check (char_length(full_name) <= 200),
  email text not null check (
    char_length(email) <= 320 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  ),
  linkedin_url text check (char_length(linkedin_url) <= 500),
  role text check (char_length(role) <= 120),
  background text check (char_length(background) <= 2000),
  invite_status public.cofounder_invite_status not null default 'pending',
  invited_profile_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint application_cofounders_unique_email unique (application_id, email),
  -- Positions 0 to 3: at most four co-founders per application.
  constraint application_cofounders_unique_position unique (application_id, position)
);

create trigger application_cofounders_updated_at
before update on public.application_cofounders
for each row execute function private.set_updated_at();

alter table public.application_cofounders enable row level security;
revoke all on public.application_cofounders from anon, authenticated;
grant select, insert, update, delete on public.application_cofounders to authenticated;

create policy "cofounders: applicants read own"
on public.application_cofounders for select to authenticated
using (
  exists (
    select 1 from public.applications a
    where a.id = application_id and a.applicant_id = (select auth.uid())
  )
);

create policy "cofounders: admins read all"
on public.application_cofounders for select to authenticated
using ((select private.is_admin()));

create policy "cofounders: applicants manage until review starts"
on public.application_cofounders for all to authenticated
using (
  exists (
    select 1 from public.applications a
    where a.id = application_id
      and a.applicant_id = (select auth.uid())
      and a.status in ('draft', 'submitted')
  )
)
with check (
  invite_status = 'pending'
  and invited_profile_id is null
  and exists (
    select 1 from public.applications a
    where a.id = application_id
      and a.applicant_id = (select auth.uid())
      and a.status in ('draft', 'submitted')
  )
);

create policy "cofounders: admins manage"
on public.application_cofounders for all to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- application_reviews: one score and notes per reviewer per application.
-- ---------------------------------------------------------------------------

create table public.application_reviews (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  reviewer_id uuid default auth.uid() references public.profiles (id) on delete set null,
  score smallint check (score between 1 and 5),
  notes text check (char_length(notes) <= 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint application_reviews_one_per_reviewer unique (application_id, reviewer_id)
);

create index application_reviews_application_idx on public.application_reviews (application_id);

create trigger application_reviews_updated_at
before update on public.application_reviews
for each row execute function private.set_updated_at();

alter table public.application_reviews enable row level security;
revoke all on public.application_reviews from anon, authenticated;
grant select, insert, update, delete on public.application_reviews to authenticated;

create policy "reviews: admins read all"
on public.application_reviews for select to authenticated
using ((select private.is_admin()));

create policy "reviews: admins write their own"
on public.application_reviews for insert to authenticated
with check ((select private.is_admin()) and reviewer_id = (select auth.uid()));

create policy "reviews: admins edit their own"
on public.application_reviews for update to authenticated
using ((select private.is_admin()) and reviewer_id = (select auth.uid()))
with check ((select private.is_admin()) and reviewer_id = (select auth.uid()));

create policy "reviews: admins delete their own"
on public.application_reviews for delete to authenticated
using ((select private.is_admin()) and reviewer_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- contact_messages: messages and call-back requests. The server inserts them
-- after its spam checks; there is no insert policy for site visitors.
-- ---------------------------------------------------------------------------

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  kind public.contact_kind not null default 'message',
  sender public.contact_sender,
  name text not null check (char_length(name) between 1 and 200),
  email text check (
    char_length(email) <= 320 and email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
  ),
  phone text check (char_length(phone) <= 30),
  message text check (char_length(message) <= 5000),
  best_time text check (char_length(best_time) <= 200),
  application_type public.application_type,
  profile_id uuid references public.profiles (id) on delete set null,
  consented_at timestamptz not null,
  handled_at timestamptz,
  handled_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint contact_messages_reachable check (email is not null or phone is not null),
  constraint contact_messages_callback_has_phone check (kind <> 'callback' or phone is not null),
  constraint contact_messages_message_has_body check (kind <> 'message' or message is not null)
);

create index contact_messages_created_idx on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;
grant select, update (handled_at, handled_by) on public.contact_messages to authenticated;

create policy "contact: admins read"
on public.contact_messages for select to authenticated
using ((select private.is_admin()));

create policy "contact: admins mark handled"
on public.contact_messages for update to authenticated
using ((select private.is_admin()))
with check ((select private.is_admin()));
