-- One assigned team member per application (29 Dec 2026, at the team's request).
--
-- A lead assigns an application to one person on the review team, moves it to
-- someone else, or clears it. It says who is looking after the application and
-- limits nobody: anyone on the team may still review it (open reviews, 28 Dec 2026).
--
--   application_assignees   at most one row per application (its primary key)
--   review_assignments      unchanged: who stepped aside. Its older rows, from when
--                           each application had two reviewers, stay as history and
--                           do not carry over, so every application starts unassigned.
--
-- Whoever steps aside from an application, or leaves the team, stops being assigned.
--
-- Release order: push this first, then deploy the app. The app before this change
-- keeps working on it.

create table public.application_assignees (
  application_id uuid primary key references public.applications (id) on delete cascade,
  assignee_id uuid not null references public.profiles (id) on delete cascade,
  assigned_by uuid default auth.uid() references public.profiles (id) on delete set null,
  assigned_at timestamptz not null default now()
);

comment on table public.application_assignees is
  'The one team member looking after an application. Set by leads, read by the whole team, never by applicants. It does not limit who may review.';

create index application_assignees_assignee_idx on public.application_assignees (assignee_id);

alter table public.application_assignees enable row level security;
revoke all on public.application_assignees from anon, authenticated;
-- Who assigned it, and when, are always the database's.
grant select, delete on public.application_assignees to authenticated;
grant insert (application_id, assignee_id), update (application_id, assignee_id)
on public.application_assignees to authenticated;

create policy "assignees: team reads"
on public.application_assignees for select to authenticated
using ((select private.is_team()));

create function private.can_be_assigned(p_application_id uuid, p_profile_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1 from public.applications a
      where a.id = p_application_id and a.status <> 'draft'
    )
    and exists (
      select 1 from public.profiles p
      where p.id = p_profile_id and p.roles && array['lead', 'reviewer']::public.app_role[]
    )
    and not exists (
      select 1 from public.review_assignments ra
      where ra.application_id = p_application_id
        and ra.reviewer_id = p_profile_id
        and ra.stepped_aside_at is not null
    );
$$;

revoke all on function private.can_be_assigned(uuid, uuid) from public;
grant execute on function private.can_be_assigned(uuid, uuid) to authenticated, service_role;

create policy "assignees: leads assign team members to sent applications"
on public.application_assignees for insert to authenticated
with check ((select private.is_lead()) and private.can_be_assigned(application_id, assignee_id));

create policy "assignees: leads reassign"
on public.application_assignees for update to authenticated
using ((select private.is_lead()))
with check ((select private.is_lead()) and private.can_be_assigned(application_id, assignee_id));

create policy "assignees: leads unassign"
on public.application_assignees for delete to authenticated
using ((select private.is_lead()));

create function private.stamp_assignee()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.assigned_by := (select auth.uid());
  new.assigned_at := now();
  return new;
end;
$$;

revoke all on function private.stamp_assignee() from public;

-- Only when the person changes, so clearing assigned_by (that lead's account was
-- deleted) is left alone.
create trigger application_assignees_stamp
before update of assignee_id on public.application_assignees
for each row execute function private.stamp_assignee();

-- ---------------------------------------------------------------------------
-- The audit log
-- ---------------------------------------------------------------------------

create function private.write_assignee_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    -- Not when the whole application is being deleted.
    if exists (select 1 from public.applications a where a.id = old.application_id) then
      insert into public.audit_log (actor_id, application_id, action, before)
      values (
        (select auth.uid()), old.application_id, 'assignee.removed',
        jsonb_build_object('assignee_id', old.assignee_id)
      );
    end if;
  elsif tg_op = 'INSERT' or new.assignee_id is distinct from old.assignee_id then
    insert into public.audit_log (actor_id, application_id, action, before, after)
    values (
      (select auth.uid()), new.application_id, 'assignee.set',
      case when tg_op = 'UPDATE' then jsonb_build_object('assignee_id', old.assignee_id) end,
      jsonb_build_object('assignee_id', new.assignee_id)
    );
  end if;
  return null;
end;
$$;

revoke all on function private.write_assignee_audit() from public;

create trigger application_assignees_audit
after insert or update or delete on public.application_assignees
for each row execute function private.write_assignee_audit();

-- ---------------------------------------------------------------------------
-- Stepping aside, or leaving the team, ends the assignment
-- ---------------------------------------------------------------------------

create function private.unassign_on_step_aside()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.application_assignees
  where application_id = new.application_id and assignee_id = new.reviewer_id;
  return null;
end;
$$;

revoke all on function private.unassign_on_step_aside() from public;

create trigger review_assignments_unassign
after insert or update on public.review_assignments
for each row when (new.stepped_aside_at is not null)
execute function private.unassign_on_step_aside();

-- On the profile, so it holds for /admin/team and `pnpm team` alike.
create function private.unassign_on_leaving_team()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.application_assignees where assignee_id = new.id;
  return null;
end;
$$;

revoke all on function private.unassign_on_leaving_team() from public;

create trigger profiles_unassign
after update of roles on public.profiles
for each row when (not (new.roles && array['lead', 'reviewer']::public.app_role[]))
execute function private.unassign_on_leaving_team();
