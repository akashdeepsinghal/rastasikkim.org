-- The applications list (migration 20261218094002_admin_list.sql). Run with `pnpm db:test`.
--
-- Scores stay hidden until a team member has submitted their own review (or is a
-- lead not reviewing that application), in the list function itself, so no page,
-- API response or sort order can reveal them. Unfinished applications give leads
-- contact details and progress only. Assignments, decisions, reminders and the
-- audit log follow the handoff's access table.
begin;

create extension if not exists pgtap with schema extensions;

select plan(45);

-- People: applicants A (sent), B (draft), N (sent); reviewers R1, R2; leads L, L2.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', 'ca000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@list-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ca000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'b@list-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ca000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'r1@list-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ca000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'r2@list-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ca000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'l@list-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ca000000-0000-4000-8000-000000000006', 'authenticated', 'authenticated', 'l2@list-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ca000000-0000-4000-8000-000000000007', 'authenticated', 'authenticated', 'n@list-test.local', '{}');

update public.profiles set roles = array['reviewer']::public.app_role[]
where id in ('ca000000-0000-4000-8000-000000000003', 'ca000000-0000-4000-8000-000000000004');
update public.profiles set roles = array['lead']::public.app_role[]
where id in ('ca000000-0000-4000-8000-000000000005', 'ca000000-0000-4000-8000-000000000006');

insert into public.applications (id, applicant_id, type, status, answers, consented_at, submitted_at)
values
  ('cb000000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-000000000001', 'local', 'submitted',
   '{"business": {"businessName": "Sent One"}}', now(), now()),
  ('cb000000-0000-4000-8000-000000000002', 'ca000000-0000-4000-8000-000000000002', 'local', 'draft',
   '{"you": {"fullName": "Dina Draft", "email": "dina@example.com", "phone": "9000000001", "location": "Gangtok"},
     "business": {"building": "A private plan, not for the team yet"}}', null, null),
  ('cb000000-0000-4000-8000-000000000003', 'ca000000-0000-4000-8000-000000000007', 'local', 'submitted',
   '{"business": {"businessName": "Sent Three"}}', now(), now());

-- R1 and L2 review the first application; L2 has already submitted 4, 4, 4.
insert into public.review_assignments (application_id, reviewer_id)
values
  ('cb000000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-000000000003'),
  ('cb000000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-000000000006');
insert into public.application_reviews (application_id, reviewer_id, founder, business, fit, recommendation, notes, submitted_at)
values ('cb000000-0000-4000-8000-000000000001', 'ca000000-0000-4000-8000-000000000006', 4, 4, 4, 'accept', 'Strong.', now());

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

create function pg_temp.act_as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true),
         set_config('request.jwt.claims', '', true);
$$;

create function pg_temp.score(app uuid) returns numeric language sql as $$
  select score from public.admin_application_list('local') where id = app;
$$;

-- The list -------------------------------------------------------------------------

select pg_temp.act_as('ca000000-0000-4000-8000-000000000001');
select throws_ok(
  $$ select * from public.admin_application_list('local') $$,
  '42501', null, 'an applicant cannot call the list'
);

select pg_temp.act_as('ca000000-0000-4000-8000-000000000003');
select is(
  (select array_agg(id order by id) from public.admin_application_list('local') where id::text like 'cb000000-%'),
  array['cb000000-0000-4000-8000-000000000001', 'cb000000-0000-4000-8000-000000000003']::uuid[],
  'the list holds sent applications, never drafts'
);
select is(
  (select decision::text from public.admin_application_list('local') where id = 'cb000000-0000-4000-8000-000000000001'),
  'in_review', 'with no decision yet, an application is In review'
);
select is(
  (select assigned_to_me from public.admin_application_list('local') where id = 'cb000000-0000-4000-8000-000000000001'),
  true, 'the list knows what is assigned to me'
);
select is(pg_temp.score('cb000000-0000-4000-8000-000000000001'), null,
  'an assigned reviewer cannot see the score before submitting their own review');
select is(
  (select reviews_done from public.admin_application_list('local') where id = 'cb000000-0000-4000-8000-000000000001'),
  1, 'but sees how many reviews are in'
);

select pg_temp.act_as('ca000000-0000-4000-8000-000000000006');
select is(pg_temp.score('cb000000-0000-4000-8000-000000000001'), 4.0, 'a reviewer who has submitted sees the score');

select pg_temp.act_as('ca000000-0000-4000-8000-000000000005');
select is(pg_temp.score('cb000000-0000-4000-8000-000000000001'), 4.0, 'a lead who is not reviewing it sees the score');

select pg_temp.act_as('ca000000-0000-4000-8000-000000000004');
select is(pg_temp.score('cb000000-0000-4000-8000-000000000001'), null, 'an unassigned reviewer does not see the score');

select pg_temp.act_as('ca000000-0000-4000-8000-000000000003');
select lives_ok(
  $$ insert into public.application_reviews (application_id, founder, business, fit, recommendation, notes, submitted_at)
     values ('cb000000-0000-4000-8000-000000000001', 2, 2, 3, 'decline', 'Not yet.', now()) $$,
  'the assigned reviewer submits their own review'
);
select is(pg_temp.score('cb000000-0000-4000-8000-000000000001'), 3.2,
  'then sees the score: each review averaged, then the reviews averaged, to one decimal');
select is(
  (select count(*)::int from public.application_reviews where application_id = 'cb000000-0000-4000-8000-000000000001'),
  2, 'and can read the teammate''s review too'
);

-- Unfinished applications --------------------------------------------------------------

select throws_ok(
  $$ select * from public.admin_unfinished_applications('local') $$,
  '42501', null, 'a reviewer cannot see unfinished applications'
);
select pg_temp.act_as('ca000000-0000-4000-8000-000000000001');
select throws_ok(
  $$ select * from public.admin_unfinished_applications('local') $$,
  '42501', null, 'nor can an applicant'
);
select pg_temp.act_as('ca000000-0000-4000-8000-000000000005');
select is(
  (select name || '|' || email || '|' || phone || '|' || last_step
   from public.admin_unfinished_applications('local') where id = 'cb000000-0000-4000-8000-000000000002'),
  'Dina Draft|dina@example.com|9000000001|2',
  'a lead sees name, email, phone and the last step reached'
);
select is(
  pg_get_function_result('public.admin_unfinished_applications(public.application_type)'::regprocedure) ~* 'answers|building',
  false, 'and never the answers'
);

-- Assignments -------------------------------------------------------------------------------

select lives_ok(
  $$ insert into public.review_assignments (application_id, reviewer_id)
     values ('cb000000-0000-4000-8000-000000000003', 'ca000000-0000-4000-8000-000000000004') $$,
  'a lead assigns a reviewer'
);
select throws_ok(
  $$ insert into public.review_assignments (application_id, reviewer_id)
     values ('cb000000-0000-4000-8000-000000000003', 'ca000000-0000-4000-8000-000000000001') $$,
  '42501', null, 'only team members can be assigned'
);
select throws_ok(
  $$ insert into public.review_assignments (application_id, reviewer_id)
     values ('cb000000-0000-4000-8000-000000000002', 'ca000000-0000-4000-8000-000000000004') $$,
  '42501', null, 'drafts cannot be assigned'
);
select pg_temp.act_as('ca000000-0000-4000-8000-000000000003');
select throws_ok(
  $$ insert into public.review_assignments (application_id, reviewer_id)
     values ('cb000000-0000-4000-8000-000000000003', 'ca000000-0000-4000-8000-000000000003') $$,
  '42501', null, 'reviewers cannot assign'
);
select pg_temp.act_as_owner();
select is(
  (select assigned_by from public.review_assignments
   where application_id = 'cb000000-0000-4000-8000-000000000003' and reviewer_id = 'ca000000-0000-4000-8000-000000000004'),
  'ca000000-0000-4000-8000-000000000005'::uuid, 'the assignment records who made it'
);
update public.review_assignments set stepped_aside_at = now(), stepped_aside_reason = 'Knows the founder'
where application_id = 'cb000000-0000-4000-8000-000000000003' and reviewer_id = 'ca000000-0000-4000-8000-000000000004';
select pg_temp.act_as('ca000000-0000-4000-8000-000000000005');
select throws_ok(
  $$ insert into public.review_assignments (application_id, reviewer_id)
     values ('cb000000-0000-4000-8000-000000000003', 'ca000000-0000-4000-8000-000000000004') $$,
  '23505', null, 'someone who stepped aside cannot be assigned to it again'
);
delete from public.review_assignments
where application_id = 'cb000000-0000-4000-8000-000000000003' and reviewer_id = 'ca000000-0000-4000-8000-000000000004';
select pg_temp.act_as_owner();
select is(
  (select count(*)::int from public.review_assignments
   where application_id = 'cb000000-0000-4000-8000-000000000003' and stepped_aside_at is not null),
  1, 'and the step-aside record cannot be deleted'
);
select pg_temp.act_as('ca000000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.review_assignments), 0, 'applicants see no assignments');

-- Decisions -----------------------------------------------------------------------------------

select pg_temp.act_as('ca000000-0000-4000-8000-000000000005');
select lives_ok(
  $$ insert into public.application_decisions (application_id, status)
     values ('cb000000-0000-4000-8000-000000000001', 'interview') $$,
  'a lead moves an application to interview'
);
select lives_ok(
  $$ insert into public.application_decisions (application_id, status, decided_by)
     values ('cb000000-0000-4000-8000-000000000003', 'waitlisted', 'ca000000-0000-4000-8000-000000000003') $$,
  'a lead waitlists an application'
);
select is(
  (select decided_by from public.application_decisions where application_id = 'cb000000-0000-4000-8000-000000000003'),
  'ca000000-0000-4000-8000-000000000005'::uuid, 'a decision records who really made it'
);
select throws_ok(
  $$ update public.application_decisions set status = 'duplicate'
     where application_id = 'cb000000-0000-4000-8000-000000000003' $$,
  '23514', null, 'a duplicate must name the application it duplicates'
);

select pg_temp.act_as('ca000000-0000-4000-8000-000000000003');
select is(
  (select decision::text from public.admin_application_list('local') where id = 'cb000000-0000-4000-8000-000000000001'),
  'interview', 'the list shows the decision'
);
update public.application_decisions set status = 'accepted'
where application_id = 'cb000000-0000-4000-8000-000000000001';
select pg_temp.act_as_owner();
select is(
  (select status::text from public.application_decisions where application_id = 'cb000000-0000-4000-8000-000000000001'),
  'interview', 'reviewers cannot decide'
);
select is(
  (select status::text from public.applications where id = 'cb000000-0000-4000-8000-000000000001'),
  'submitted', 'a decision leaves the applicant''s status (and /apply/status) unchanged'
);
select pg_temp.act_as('ca000000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.application_decisions), 0, 'applicants see no decisions');

select pg_temp.act_as_owner();
update public.application_decisions set released_at = now()
where application_id = 'cb000000-0000-4000-8000-000000000001';
select pg_temp.act_as('ca000000-0000-4000-8000-000000000005');
select throws_ok(
  $$ update public.application_decisions set status = 'accepted'
     where application_id = 'cb000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'released decisions are locked'
);

-- Reminders -------------------------------------------------------------------------------------

select lives_ok(
  $$ insert into public.application_reminders (application_id) values ('cb000000-0000-4000-8000-000000000002') $$,
  'a lead reminds an unfinished application'
);
select throws_ok(
  $$ insert into public.application_reminders (application_id, sent_on)
     values ('cb000000-0000-4000-8000-000000000002', '2020-01-01') $$,
  '23505', null, 'one reminder a day, whatever date is sent'
);
select is(
  (select sent_on from public.application_reminders where application_id = 'cb000000-0000-4000-8000-000000000002'),
  (now() at time zone 'Asia/Kolkata')::date, 'the day is today in India'
);
select throws_ok(
  $$ insert into public.application_reminders (application_id) values ('cb000000-0000-4000-8000-000000000001') $$,
  '42501', null, 'sent applications get no reminders'
);
select is(
  (select reminded_today from public.admin_unfinished_applications('local') where id = 'cb000000-0000-4000-8000-000000000002'),
  true, 'the unfinished list shows today''s reminder'
);
select pg_temp.act_as('ca000000-0000-4000-8000-000000000003');
select throws_ok(
  $$ insert into public.application_reminders (application_id) values ('cb000000-0000-4000-8000-000000000002') $$,
  '42501', null, 'reviewers cannot send reminders'
);

-- Audit log -----------------------------------------------------------------------------------------

select is(
  (select count(*)::int from public.audit_log where application_id = 'cb000000-0000-4000-8000-000000000001'),
  0, 'reviewers cannot read the audit log'
);
select pg_temp.act_as('ca000000-0000-4000-8000-000000000005');
select is(
  (select count(*) > 0 from public.audit_log
   where application_id = 'cb000000-0000-4000-8000-000000000001'
     and action = 'decision.insert' and actor_id = 'ca000000-0000-4000-8000-000000000005'),
  true, 'decisions are logged with who made them, and leads can read the log'
);
select is(
  (select count(*) > 0 from public.audit_log
   where application_id = 'cb000000-0000-4000-8000-000000000002' and action = 'reminder.insert'),
  true, 'reminders are logged'
);
select is(
  (select count(*) > 0 from public.audit_log
   where application_id = 'cb000000-0000-4000-8000-000000000003' and action = 'assignment.update'),
  true, 'stepping aside is logged'
);
select throws_ok(
  $$ insert into public.audit_log (action) values ('forged') $$,
  '42501', null, 'nobody writes the audit log directly'
);

-- Reviews ------------------------------------------------------------------------------------------

select pg_temp.act_as_owner();
insert into public.review_assignments (application_id, reviewer_id)
values ('cb000000-0000-4000-8000-000000000003', 'ca000000-0000-4000-8000-000000000003');
select pg_temp.act_as('ca000000-0000-4000-8000-000000000003');
select throws_ok(
  $$ insert into public.application_reviews (application_id, founder, business, fit, recommendation, submitted_at)
     values ('cb000000-0000-4000-8000-000000000003', 3, 3, 3, 'accept', now()) $$,
  '23514', null, 'a review cannot be submitted without a note'
);

select * from finish();
rollback;
