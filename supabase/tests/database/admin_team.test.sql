-- Leads manage the review team (migration 20261222110000_admin_team.sql).
-- Run with `pnpm db:test`.
--
-- Only leads see the team and change team roles; never their own; other roles are
-- kept; someone taken off the team loses their open assignments; every change is
-- audited.
begin;

create extension if not exists pgtap with schema extensions;

select plan(17);

-- A: applicant. R: reviewer. L: lead. M: second lead.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', 'ec000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@team-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ec000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'r@team-test.local', '{"full_name": "Ria Reviewer"}'),
  ('00000000-0000-0000-0000-000000000000', 'ec000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'l@team-test.local', '{"full_name": "Lea Lead"}'),
  ('00000000-0000-0000-0000-000000000000', 'ec000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'm@team-test.local', '{"full_name": "Mo Lead"}');

update public.profiles set roles = array['reviewer']::public.app_role[]
where id = 'ec000000-0000-4000-8000-000000000002';
update public.profiles set roles = array['lead']::public.app_role[]
where id in ('ec000000-0000-4000-8000-000000000003', 'ec000000-0000-4000-8000-000000000004');

-- Two sent applications, both assigned to R; R has submitted a review of the second.
insert into public.applications (id, applicant_id, type, status, answers, consented_at, submitted_at)
values
  ('ed000000-0000-4000-8000-000000000001', 'ec000000-0000-4000-8000-000000000001', 'local', 'submitted', '{}', now(), now()),
  ('ed000000-0000-4000-8000-000000000002', 'ec000000-0000-4000-8000-000000000001', 'local', 'submitted', '{}', now(), now());
insert into public.review_assignments (application_id, reviewer_id)
values
  ('ed000000-0000-4000-8000-000000000001', 'ec000000-0000-4000-8000-000000000002'),
  ('ed000000-0000-4000-8000-000000000002', 'ec000000-0000-4000-8000-000000000002');
insert into public.application_reviews
  (application_id, reviewer_id, founder, business, fit, recommendation, notes, submitted_at)
values
  ('ed000000-0000-4000-8000-000000000002', 'ec000000-0000-4000-8000-000000000002', 3, 3, 3, 'accept', 'Good.', now());

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

create function pg_temp.act_as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true),
         set_config('request.jwt.claims', '', true);
$$;

create function pg_temp.roles_of(uid uuid) returns public.app_role[] language sql security definer as $$
  select roles from public.profiles where id = uid;
$$;

-- Who may see the team ----------------------------------------------------------------------

select pg_temp.act_as('ec000000-0000-4000-8000-000000000002');
select throws_ok($$ select * from public.admin_team_members() $$, '42501', null,
  'a reviewer cannot list the team');

select pg_temp.act_as('ec000000-0000-4000-8000-000000000001');
select throws_ok($$ select * from public.admin_team_members() $$, '42501', null,
  'an applicant cannot list the team');

select pg_temp.act_as('ec000000-0000-4000-8000-000000000003');
select results_eq(
  $$ select email from public.admin_team_members() where email like '%@team-test.local' $$,
  $$ values ('l@team-test.local'), ('m@team-test.local'), ('r@team-test.local') $$,
  'a lead lists the team, leads first, applicants left out'
);
select is(
  (select open_reviews from public.admin_team_members() where email = 'r@team-test.local'),
  1, 'open reviews leave out the one already submitted'
);

-- Who may change roles ----------------------------------------------------------------------

select pg_temp.act_as('ec000000-0000-4000-8000-000000000002');
select throws_ok(
  $$ select public.admin_set_team_roles('ec000000-0000-4000-8000-000000000001', '{reviewer}') $$,
  '42501', null, 'a reviewer cannot add people to the team'
);
select throws_ok(
  $$ select public.admin_set_team_roles('ec000000-0000-4000-8000-000000000002', '{lead}') $$,
  '42501', null, 'a reviewer cannot make themselves a lead'
);

select pg_temp.act_as('ec000000-0000-4000-8000-000000000003');
select throws_ok(
  $$ select public.admin_set_team_roles('ec000000-0000-4000-8000-000000000003', '{reviewer}') $$,
  '42501', null, 'a lead cannot change their own roles'
);
select throws_ok(
  $$ update public.profiles set roles = '{lead}' where id = 'ec000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'roles still cannot be written directly'
);

-- Changing roles ----------------------------------------------------------------------------

select is(
  public.admin_set_team_roles('ec000000-0000-4000-8000-000000000001', '{reviewer}'),
  '{reviewer}'::public.app_role[], 'a lead adds an applicant as a reviewer'
);
select is(
  public.admin_set_team_roles('ec000000-0000-4000-8000-000000000002', '{lead}'),
  '{lead}'::public.app_role[], 'a lead makes a reviewer a lead'
);
select is(
  (select count(*)::integer from public.review_assignments
   where reviewer_id = 'ec000000-0000-4000-8000-000000000002'),
  2, 'changing roles within the team keeps assignments'
);
select is(
  public.admin_set_team_roles('ec000000-0000-4000-8000-000000000002', '{}'),
  '{}'::public.app_role[], 'a lead takes someone off the team'
);
select results_eq(
  $$ select application_id from public.review_assignments
     where reviewer_id = 'ec000000-0000-4000-8000-000000000002' $$,
  $$ values ('ed000000-0000-4000-8000-000000000002'::uuid) $$,
  'their open assignment is removed; the one they reviewed stays'
);

select is(
  (select count(*)::integer from public.audit_log
   where action = 'team.roles' and after ->> 'profile_id' like 'ec000000-%'),
  3, 'each change is in the audit log'
);
select is(
  (select after from public.audit_log
   where action = 'team.roles' and after ->> 'profile_id' = 'ec000000-0000-4000-8000-000000000001'),
  '{"profile_id": "ec000000-0000-4000-8000-000000000001", "roles": ["reviewer"]}'::jsonb,
  'the audit holds roles only'
);

-- Leads can remove each other, but never the last lead (they cannot remove themselves).
select is(
  public.admin_set_team_roles('ec000000-0000-4000-8000-000000000004', '{}'),
  '{}'::public.app_role[], 'a lead takes another lead off the team'
);
select pg_temp.act_as('ec000000-0000-4000-8000-000000000004');
select throws_ok(
  $$ select public.admin_set_team_roles('ec000000-0000-4000-8000-000000000003', '{}') $$,
  '42501', null, 'once removed, a former lead changes nothing'
);

select * from finish();
rollback;
