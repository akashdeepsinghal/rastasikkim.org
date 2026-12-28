-- AI Scores (migrations 20261228100000 and 20261228140000). Run with `pnpm db:test`.
--
-- Leads only, never drafts. A lead's own review does not matter.
begin;

create extension if not exists pgtap with schema extensions;

select plan(17);

-- A: applicant. R: reviewer. L: lead. M: a lead who is also reviewing.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'fa000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@ai-test.local'),
  ('00000000-0000-0000-0000-000000000000', 'fa000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'r@ai-test.local'),
  ('00000000-0000-0000-0000-000000000000', 'fa000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'l@ai-test.local'),
  ('00000000-0000-0000-0000-000000000000', 'fa000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'm@ai-test.local');
update public.profiles set roles = array['reviewer']::public.app_role[]
where id = 'fa000000-0000-4000-8000-000000000002';
update public.profiles set roles = array['lead']::public.app_role[]
where id in ('fa000000-0000-4000-8000-000000000003', 'fa000000-0000-4000-8000-000000000004');

-- 1: sent. 2: a draft. 3: a sent residency application. 4: sent, M stepped aside.
insert into public.applications (id, applicant_id, type, status, answers, consented_at, submitted_at)
values
  ('fb000000-0000-4000-8000-000000000001', 'fa000000-0000-4000-8000-000000000001', 'local', 'submitted', '{}', now(), now()),
  ('fb000000-0000-4000-8000-000000000003', 'fa000000-0000-4000-8000-000000000001', 'residency', 'submitted', '{}', now(), now()),
  ('fb000000-0000-4000-8000-000000000004', 'fa000000-0000-4000-8000-000000000001', 'local', 'submitted', '{}', now(), now());
insert into public.applications (id, applicant_id, type, status, answers)
values ('fb000000-0000-4000-8000-000000000002', 'fa000000-0000-4000-8000-000000000001', 'local', 'draft', '{}');

insert into public.review_assignments (application_id, reviewer_id)
values
  ('fb000000-0000-4000-8000-000000000001', 'fa000000-0000-4000-8000-000000000002'),
  ('fb000000-0000-4000-8000-000000000001', 'fa000000-0000-4000-8000-000000000004');
insert into public.review_assignments (application_id, reviewer_id, stepped_aside_at, stepped_aside_reason)
values ('fb000000-0000-4000-8000-000000000004', 'fa000000-0000-4000-8000-000000000004', now(), 'A cousin');

create function pg_temp.rate(app uuid, points integer default 2) returns void language sql as $$
  insert into public.application_ai_scores
    (application_id, proof, founder, offer, fit, growth, confidence, why, answers_version)
  values (app, points, 2, 2, 2, 2, 'medium', 'Sells weekly.', now());
$$;
create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.act_as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;

-- Only this test's rows: the local database may hold other scores.
create view pg_temp.scores with (security_invoker = true) as
  select * from public.application_ai_scores where application_id::text like 'fb000000-%';
grant select on pg_temp.scores to authenticated;

-- What can be scored ----------------------------------------------------------------------

select lives_ok($$ select pg_temp.rate('fb000000-0000-4000-8000-000000000001') $$, 'a sent local application can be scored');
select lives_ok($$ select pg_temp.rate('fb000000-0000-4000-8000-000000000004') $$, 'and another');
select throws_ok($$ select pg_temp.rate('fb000000-0000-4000-8000-000000000002') $$, '23514', null, 'a draft cannot, even with full rights');
select throws_ok($$ select pg_temp.rate('fb000000-0000-4000-8000-000000000003') $$, '23514', null, 'nor a residency application');
select throws_ok($$ update public.application_ai_scores set proof = 5 $$, '23514', null, 'ratings stop at 4');

-- Who reads it ----------------------------------------------------------------------------

select pg_temp.act_as('fa000000-0000-4000-8000-000000000003');
select is((select count(*) from pg_temp.scores), 2::bigint, 'a lead reads the scores');
select throws_ok($$ update public.application_ai_scores set proof = 4 $$, '42501', null, 'but cannot change one');
select throws_ok($$ delete from public.application_ai_scores $$, '42501', null, 'or remove one');
select throws_ok(
  $$ insert into public.application_ai_scores (application_id, proof, founder, offer, fit, growth, confidence, why, answers_version)
     values ('fb000000-0000-4000-8000-000000000001', 1, 1, 1, 1, 1, 'low', 'x', now()) $$,
  '42501', null, 'or add one'
);

select pg_temp.act_as('fa000000-0000-4000-8000-000000000002');
select is_empty($$ select 1 from pg_temp.scores $$, 'a reviewer reads none');

select pg_temp.act_as_owner();
insert into public.application_reviews (application_id, reviewer_id, founder, business, fit, recommendation, notes, submitted_at)
values ('fb000000-0000-4000-8000-000000000001', 'fa000000-0000-4000-8000-000000000002', 3, 3, 3, 'accept', 'Good', now());
select pg_temp.act_as('fa000000-0000-4000-8000-000000000002');
select is_empty($$ select 1 from pg_temp.scores $$, 'not even after their own review');

select pg_temp.act_as('fa000000-0000-4000-8000-000000000001');
select is_empty($$ select 1 from pg_temp.scores $$, 'the applicant reads none');

select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok($$ select 1 from public.application_ai_scores $$, '42501', null, 'signed out, the table is closed');

-- Before a lead's own review --------------------------------------------------------------

select pg_temp.act_as('fa000000-0000-4000-8000-000000000004');
select is(
  (select count(*) from pg_temp.scores), 2::bigint,
  'a lead reads them with a review still to do, or after stepping aside'
);
select is_empty(
  $$ select 1 from public.application_reviews where application_id = 'fb000000-0000-4000-8000-000000000001' $$,
  'but still not a teammate''s review'
);

select pg_temp.act_as_owner();
update public.profiles set roles = '{}' where id = 'fa000000-0000-4000-8000-000000000003';
select pg_temp.act_as('fa000000-0000-4000-8000-000000000003');
select is_empty($$ select 1 from pg_temp.scores $$, 'taking the lead role away ends access at once');

select pg_temp.act_as_owner();
select is_empty(
  $$ select 1 from public.audit_log where action like 'ai%' or after::text like '%Sells weekly%' $$,
  'the history never repeats it'
);

select * from finish();
rollback;
