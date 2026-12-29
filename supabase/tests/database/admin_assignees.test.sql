-- One assigned team member per application (migration
-- 20261229100000_application_assignees.sql). Run with `pnpm db:test`.
--
-- Leads assign, move and clear; the team reads; applicants never see it. It limits
-- nobody's review. Stepping aside or leaving the team ends it.
begin;

create extension if not exists pgtap with schema extensions;

select plan(24);

-- A: applicant. R1, R2: reviewers. L: lead.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'ae000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@assignee-test.local'),
  ('00000000-0000-0000-0000-000000000000', 'ae000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'r1@assignee-test.local'),
  ('00000000-0000-0000-0000-000000000000', 'ae000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'r2@assignee-test.local'),
  ('00000000-0000-0000-0000-000000000000', 'ae000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'l@assignee-test.local');
update public.profiles set roles = array['reviewer']::public.app_role[]
where id in ('ae000000-0000-4000-8000-000000000002', 'ae000000-0000-4000-8000-000000000003');
update public.profiles set roles = array['lead']::public.app_role[]
where id = 'ae000000-0000-4000-8000-000000000004';

-- 1, 2: sent. 3: a draft.
insert into public.applications (id, applicant_id, type, status, answers, consented_at, submitted_at)
values
  ('af000000-0000-4000-8000-000000000001', 'ae000000-0000-4000-8000-000000000001', 'local', 'submitted', '{}', now(), now()),
  ('af000000-0000-4000-8000-000000000002', 'ae000000-0000-4000-8000-000000000001', 'local', 'submitted', '{}', now(), now()),
  ('af000000-0000-4000-8000-000000000003', 'ae000000-0000-4000-8000-000000000001', 'local', 'draft', '{}', null, null);

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.act_as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
create function pg_temp.assignee(app uuid) returns uuid language sql as $$
  select assignee_id from public.application_assignees where application_id = app;
$$;

-- Leads assign ------------------------------------------------------------------------------

select pg_temp.act_as('ae000000-0000-4000-8000-000000000004');
select lives_ok(
  $$ insert into public.application_assignees (application_id, assignee_id)
     values ('af000000-0000-4000-8000-000000000001', 'ae000000-0000-4000-8000-000000000002') $$,
  'a lead assigns an application to a reviewer'
);
select is(
  (select assigned_by from public.application_assignees where application_id = 'af000000-0000-4000-8000-000000000001'),
  'ae000000-0000-4000-8000-000000000004'::uuid, 'the database records who did it'
);
select throws_ok(
  $$ insert into public.application_assignees (application_id, assignee_id)
     values ('af000000-0000-4000-8000-000000000001', 'ae000000-0000-4000-8000-000000000003') $$,
  '23505', null, 'an application never has two people'
);
select lives_ok(
  $$ insert into public.application_assignees (application_id, assignee_id)
     values ('af000000-0000-4000-8000-000000000001', 'ae000000-0000-4000-8000-000000000003')
     on conflict (application_id) do update
     set application_id = excluded.application_id, assignee_id = excluded.assignee_id $$,
  'a lead moves it to someone else'
);
select is(pg_temp.assignee('af000000-0000-4000-8000-000000000001'),
  'ae000000-0000-4000-8000-000000000003'::uuid, 'who replaces the first person');
select throws_ok(
  $$ insert into public.application_assignees (application_id, assignee_id)
     values ('af000000-0000-4000-8000-000000000002', 'ae000000-0000-4000-8000-000000000001') $$,
  '42501', null, 'only someone on the team can be assigned'
);
select throws_ok(
  $$ insert into public.application_assignees (application_id, assignee_id)
     values ('af000000-0000-4000-8000-000000000003', 'ae000000-0000-4000-8000-000000000002') $$,
  '42501', null, 'drafts are not assigned'
);
select throws_ok(
  $$ insert into public.application_assignees (application_id, assignee_id, assigned_by)
     values ('af000000-0000-4000-8000-000000000002', 'ae000000-0000-4000-8000-000000000002', 'ae000000-0000-4000-8000-000000000003') $$,
  '42501', null, 'nobody assigns under someone else''s name'
);

-- Everyone else -----------------------------------------------------------------------------

select pg_temp.act_as('ae000000-0000-4000-8000-000000000002');
select is(pg_temp.assignee('af000000-0000-4000-8000-000000000001'),
  'ae000000-0000-4000-8000-000000000003'::uuid, 'a reviewer sees who is assigned');
select throws_ok(
  $$ insert into public.application_assignees (application_id, assignee_id)
     values ('af000000-0000-4000-8000-000000000002', 'ae000000-0000-4000-8000-000000000002') $$,
  '42501', null, 'but cannot assign, not even themselves'
);
update public.application_assignees set assignee_id = 'ae000000-0000-4000-8000-000000000002';
delete from public.application_assignees;
select is(pg_temp.assignee('af000000-0000-4000-8000-000000000001'),
  'ae000000-0000-4000-8000-000000000003'::uuid, 'nor move or clear one');
select lives_ok(
  $$ insert into public.application_reviews (application_id, founder, business, fit, recommendation, notes, submitted_at)
     values ('af000000-0000-4000-8000-000000000001', 3, 3, 3, 'accept', 'Good.', now()) $$,
  'a reviewer who is not assigned can still review it'
);

select pg_temp.act_as('ae000000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.application_assignees), 0, 'the applicant sees nobody');
select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok($$ select 1 from public.application_assignees $$, '42501', null, 'signed out, the table is closed');

-- Stepping aside ----------------------------------------------------------------------------

select pg_temp.act_as('ae000000-0000-4000-8000-000000000003');
select lives_ok(
  $$ insert into public.review_assignments (application_id, reviewer_id, stepped_aside_at, stepped_aside_reason)
     values ('af000000-0000-4000-8000-000000000001', 'ae000000-0000-4000-8000-000000000003', now(), 'My cousin') $$,
  'the assigned person steps aside'
);
select is(pg_temp.assignee('af000000-0000-4000-8000-000000000001'), null, 'and is no longer assigned');
select pg_temp.act_as('ae000000-0000-4000-8000-000000000004');
select throws_ok(
  $$ insert into public.application_assignees (application_id, assignee_id)
     values ('af000000-0000-4000-8000-000000000001', 'ae000000-0000-4000-8000-000000000003') $$,
  '42501', null, 'nor can they be assigned to it again'
);

-- Leaving the team --------------------------------------------------------------------------

insert into public.application_assignees (application_id, assignee_id) values
  ('af000000-0000-4000-8000-000000000001', 'ae000000-0000-4000-8000-000000000002'),
  ('af000000-0000-4000-8000-000000000002', 'ae000000-0000-4000-8000-000000000004');
select public.admin_set_team_roles('ae000000-0000-4000-8000-000000000002', array['lead']::public.app_role[]);
select is(pg_temp.assignee('af000000-0000-4000-8000-000000000001'),
  'ae000000-0000-4000-8000-000000000002'::uuid, 'a new role on the team keeps it');
select public.admin_set_team_roles('ae000000-0000-4000-8000-000000000002', '{}');
select is(pg_temp.assignee('af000000-0000-4000-8000-000000000001'), null, 'leaving the team clears it');
select is(pg_temp.assignee('af000000-0000-4000-8000-000000000002'),
  'ae000000-0000-4000-8000-000000000004'::uuid, 'and touches nobody else''s');

-- Clearing, the log, and deleting an application ---------------------------------------------

select lives_ok(
  $$ delete from public.application_assignees where application_id = 'af000000-0000-4000-8000-000000000002' $$,
  'a lead clears one'
);
select is(pg_temp.assignee('af000000-0000-4000-8000-000000000002'), null, 'so nobody is assigned');
select pg_temp.act_as_owner();
select is(
  (select array_agg(action order by id) from public.audit_log
   where application_id = 'af000000-0000-4000-8000-000000000001' and action like 'assignee.%'),
  array['assignee.set', 'assignee.set', 'assignee.removed', 'assignee.set', 'assignee.removed'],
  'every change is logged'
);
insert into public.application_assignees (application_id, assignee_id)
values ('af000000-0000-4000-8000-000000000002', 'ae000000-0000-4000-8000-000000000004');
select lives_ok(
  $$ delete from public.applications where id = 'af000000-0000-4000-8000-000000000002' $$,
  'an assigned application can still be deleted'
);

select * from finish();
rollback;
