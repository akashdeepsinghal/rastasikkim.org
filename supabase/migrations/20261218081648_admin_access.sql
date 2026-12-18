-- Admin access (docs/RASTA-admin-handoff-v2.md, "Routes and access").
--
-- The review team lives in profiles.roles, which already holds roles that users
-- cannot change themselves. Two team roles:
--   lead      reads sent applications, assigns, decides, releases results
--   reviewer  reads sent applications and scores them
-- A person may hold several roles (later phases add others, such as mentor), and
-- permissions add up: every check asks "has this role", never "is only this role".
-- A lead can do everything a reviewer can.
--
-- What changes from the Phase 1 schema:
--   - The role values are renamed: admin -> lead, staff -> reviewer.
--   - private.is_admin() is replaced by private.is_lead() and private.is_team().
--   - The team reads sent applications only. Drafts stay with their applicant:
--     founders who have not sent an application have not consented to review.
--   - The team no longer updates or deletes applications directly. Decisions,
--     assignments and results come in later migrations, through their own tables.
--   - Reviews: for now each team member reads and writes only their own. Who may
--     see a teammate's score is decided with scoring (independent reviews).

-- ---------------------------------------------------------------------------
-- Roles
-- ---------------------------------------------------------------------------

alter type public.app_role rename value 'admin' to 'lead';
alter type public.app_role rename value 'staff' to 'reviewer';

comment on column public.profiles.roles is
  'Roles, set by a database owner (pnpm team). Team roles: lead, reviewer. Users cannot change their own. Several may be held at once.';

create function private.is_lead()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.has_role('lead');
$$;

-- On the review team: a lead or a reviewer.
create function private.is_team()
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
      and p.roles && array['lead', 'reviewer']::public.app_role[]
  );
$$;

revoke all on function private.is_lead() from public;
revoke all on function private.is_team() from public;
grant execute on function private.is_lead() to anon, authenticated, service_role;
grant execute on function private.is_team() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Drop every policy built on is_admin(), then is_admin() itself.
-- ---------------------------------------------------------------------------

drop policy "profiles: admins read all" on public.profiles;
drop policy "applications: admins read all" on public.applications;
drop policy "applications: admins update" on public.applications;
drop policy "applications: admins delete" on public.applications;
drop policy "cohorts: admins read all" on public.cohorts;
drop policy "cohorts: admins manage" on public.cohorts;
drop policy "cofounders: admins read all" on public.application_cofounders;
drop policy "cofounders: admins manage" on public.application_cofounders;
drop policy "reviews: admins read all" on public.application_reviews;
drop policy "reviews: admins write their own" on public.application_reviews;
drop policy "reviews: admins edit their own" on public.application_reviews;
drop policy "reviews: admins delete their own" on public.application_reviews;
drop policy "contact: admins read" on public.contact_messages;
drop policy "contact: admins mark handled" on public.contact_messages;

-- The applicant edit guard trusted admins; it now trusts leads. Same rules otherwise.
create or replace function private.guard_application_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_at := now();
  end if;

  if current_user not in ('anon', 'authenticated') or private.is_lead() then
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

drop function private.is_admin();

-- ---------------------------------------------------------------------------
-- Profiles: leads read everyone's (to find an applicant's sign-in email);
-- the team reads each other's (names on reviews).
-- ---------------------------------------------------------------------------

create policy "profiles: leads read all"
on public.profiles for select to authenticated
using ((select private.is_lead()));

create policy "profiles: team reads teammates"
on public.profiles for select to authenticated
using (
  (select private.is_team())
  and roles && array['lead', 'reviewer']::public.app_role[]
);

-- ---------------------------------------------------------------------------
-- Applications and co-founders: the team reads sent applications, never drafts.
-- ---------------------------------------------------------------------------

create policy "applications: team reads sent applications"
on public.applications for select to authenticated
using ((select private.is_team()) and status <> 'draft');

create policy "cofounders: team reads those on sent applications"
on public.application_cofounders for select to authenticated
using (
  (select private.is_team())
  and exists (
    select 1 from public.applications a
    where a.id = application_id and a.status <> 'draft'
  )
);

-- ---------------------------------------------------------------------------
-- Cohorts: the team reads all; leads manage them.
-- ---------------------------------------------------------------------------

create policy "cohorts: team reads all"
on public.cohorts for select to authenticated
using ((select private.is_team()));

create policy "cohorts: leads manage"
on public.cohorts for all to authenticated
using ((select private.is_lead()))
with check ((select private.is_lead()));

-- ---------------------------------------------------------------------------
-- Reviews: each team member reads and writes only their own, on sent applications.
-- ---------------------------------------------------------------------------

create policy "reviews: team reads their own"
on public.application_reviews for select to authenticated
using ((select private.is_team()) and reviewer_id = (select auth.uid()));

create policy "reviews: team writes their own on sent applications"
on public.application_reviews for insert to authenticated
with check (
  (select private.is_team())
  and reviewer_id = (select auth.uid())
  and exists (
    select 1 from public.applications a
    where a.id = application_id and a.status <> 'draft'
  )
);

create policy "reviews: team edits their own"
on public.application_reviews for update to authenticated
using ((select private.is_team()) and reviewer_id = (select auth.uid()))
with check ((select private.is_team()) and reviewer_id = (select auth.uid()));

create policy "reviews: team deletes their own"
on public.application_reviews for delete to authenticated
using ((select private.is_team()) and reviewer_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Contact messages: leads read them and mark them handled.
-- ---------------------------------------------------------------------------

create policy "contact: leads read"
on public.contact_messages for select to authenticated
using ((select private.is_lead()));

create policy "contact: leads mark handled"
on public.contact_messages for update to authenticated
using ((select private.is_lead()))
with check ((select private.is_lead()));
