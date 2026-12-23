-- Leads manage the review team in /admin/team.
--
-- Until now team roles were set only by a database owner (`pnpm team`). Leads can
-- now see the team and give or take the team roles (lead, reviewer), through two
-- functions. profiles.roles stays closed to direct writes: nobody may update it
-- through the API, so these functions are the only way in from the app.
--
--   admin_team_members()      leads only: everyone holding a team role, with their
--                             last sign-in and how many assigned reviews are open
--   admin_set_team_roles()    leads only: sets someone's team roles. Other roles
--                             (later phases, such as mentor) are kept as they are.
--
-- Rules, enforced here and not only in the app:
--   - A lead cannot change their own roles: another lead does it. So the team
--     always keeps at least one lead, even with two leads acting at once.
--   - Someone taken off the team loses access on their next request, and their
--     open assignments (no submitted review, results not released) are removed,
--     so the list shows those applications as needing a reviewer again.
--   - Every change goes in audit_log ('team.roles'), roles only: no emails.
--
-- New accounts (people who have never signed in) are created by the server action
-- with the secret key, as `pnpm team add` does; it then calls admin_set_team_roles.

comment on column public.profiles.roles is
  'Roles. Team roles (lead, reviewer) are set by leads in /admin/team (admin_set_team_roles) or by a database owner (pnpm team). Users cannot change their own. Several may be held at once.';

-- ---------------------------------------------------------------------------
-- admin_team_members
-- ---------------------------------------------------------------------------

create function public.admin_team_members()
returns table (
  id uuid,
  email text,
  full_name text,
  roles public.app_role[],
  last_sign_in_at timestamptz,
  open_reviews integer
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
    p.id,
    p.email,
    p.full_name,
    p.roles,
    u.last_sign_in_at,
    (
      select count(*)::integer
      from public.review_assignments ra
      left join public.application_decisions d on d.application_id = ra.application_id
      where ra.reviewer_id = p.id
        and ra.stepped_aside_at is null
        and d.released_at is null
        and not exists (
          select 1 from public.application_reviews r
          where r.application_id = ra.application_id
            and r.reviewer_id = p.id
            and r.submitted_at is not null
        )
    ) as open_reviews
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.roles && array['lead', 'reviewer']::public.app_role[]
  order by ('lead' = any (p.roles)) desc, lower(coalesce(nullif(p.full_name, ''), p.email));
end;
$$;

comment on function public.admin_team_members() is
  'Leads only: the review team, with last sign-in and open assigned reviews.';

revoke all on function public.admin_team_members() from public, anon;
grant execute on function public.admin_team_members() to authenticated;

-- ---------------------------------------------------------------------------
-- admin_set_team_roles
--
-- p_roles: the team roles this person should hold from now on: {lead}, {reviewer},
--          or {} to take them off the team. Returns all their roles afterwards.
-- ---------------------------------------------------------------------------

create function public.admin_set_team_roles(p_profile_id uuid, p_roles public.app_role[])
returns public.app_role[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  team constant public.app_role[] := array['lead', 'reviewer']::public.app_role[];
  wanted public.app_role[];
  old_roles public.app_role[];
  new_roles public.app_role[];
begin
  if not private.is_lead() then
    raise exception 'This is for RASTA leads.' using errcode = '42501';
  end if;
  -- Hold every lead's row, so two leads acting at once take turns, then ask again:
  -- the second one sees the first one's change (it may have taken their lead role).
  perform 1 from public.profiles p where 'lead' = any (p.roles) for update;
  if not private.is_lead() then
    raise exception 'This is for RASTA leads.' using errcode = '42501';
  end if;
  if p_profile_id = (select auth.uid()) then
    raise exception 'Ask another lead to change your own roles.' using errcode = '42501';
  end if;
  if p_roles is null or not (p_roles <@ team) then
    raise exception 'Team roles are lead and reviewer.' using errcode = '22023';
  end if;

  select p.roles into old_roles
  from public.profiles p
  where p.id = p_profile_id
  for update;
  if not found then
    raise exception 'No account has that id.' using errcode = 'P0002';
  end if;

  select coalesce(array_agg(distinct r order by r), '{}') into wanted from unnest(p_roles) r;
  select coalesce(array_agg(r order by r), '{}') into new_roles
  from (
    select r from unnest(old_roles) r where not (r = any (team))
    union
    select r from unnest(wanted) r
  ) kept;

  if new_roles is not distinct from (select coalesce(array_agg(r order by r), '{}') from unnest(old_roles) r) then
    return old_roles;
  end if;

  update public.profiles set roles = new_roles where id = p_profile_id;

  -- Off the team: hand their unfinished assignments back to the leads.
  if not (new_roles && team) then
    delete from public.review_assignments ra
    where ra.reviewer_id = p_profile_id
      and ra.stepped_aside_at is null
      and not exists (
        select 1 from public.application_decisions d
        where d.application_id = ra.application_id and d.released_at is not null
      )
      and not exists (
        select 1 from public.application_reviews r
        where r.application_id = ra.application_id
          and r.reviewer_id = p_profile_id
          and r.submitted_at is not null
      );
  end if;

  insert into public.audit_log (actor_id, application_id, action, before, after)
  values (
    (select auth.uid()),
    null,
    'team.roles',
    jsonb_build_object('profile_id', p_profile_id, 'roles', to_jsonb(old_roles)),
    jsonb_build_object('profile_id', p_profile_id, 'roles', to_jsonb(new_roles))
  );

  return new_roles;
end;
$$;

comment on function public.admin_set_team_roles(uuid, public.app_role[]) is
  'Leads only: sets someone''s team roles (never their own) and records it in audit_log.';

revoke all on function public.admin_set_team_roles(uuid, public.app_role[]) from public, anon;
grant execute on function public.admin_set_team_roles(uuid, public.app_role[]) to authenticated;
