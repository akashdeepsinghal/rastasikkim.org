-- Row-level security tests for the Phase 1 schema. Run with `pnpm db:test`.
-- Each test acts as a user by switching to the authenticated role and setting
-- the JWT claims that auth.uid() reads.
begin;

create extension if not exists pgtap with schema extensions;

select plan(46);

-- Users: an applicant, another applicant and a lead (review team; see admin_access.test.sql).
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-4111-8111-111111111111', 'authenticated', 'authenticated', 'applicant@test.local', '{"full_name": "Asha Applicant"}'),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-4222-8222-222222222222', 'authenticated', 'authenticated', 'other@test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-4333-8333-333333333333', 'authenticated', 'authenticated', 'admin@test.local', '{"name": "Arun Admin"}');

update public.profiles set roles = array['lead']::public.app_role[]
where id = '33333333-3333-4333-8333-333333333333';

insert into public.cohorts (id, slug, name, programme, status) values
  ('c0000000-0000-4000-8000-000000000001', 'open-cohort', 'Open cohort', 'residency', 'open'),
  ('c0000000-0000-4000-8000-000000000002', 'planned-cohort', 'Planned cohort', 'residency', 'planned');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

create function pg_temp.act_as_anon() returns void language sql as $$
  select set_config('role', 'anon', true),
         set_config('request.jwt.claims', '{"role": "anon"}', true);
$$;

create function pg_temp.act_as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true),
         set_config('request.jwt.claims', '', true);
$$;

-- Profiles ------------------------------------------------------------------

select is(
  (select full_name from public.profiles where id = '11111111-1111-4111-8111-111111111111'),
  'Asha Applicant',
  'a profile is created for each new user, with their name'
);
select is(
  (select full_name from public.profiles where id = '33333333-3333-4333-8333-333333333333'),
  'Arun Admin',
  'a Google-style "name" claim also fills full_name'
);

select pg_temp.act_as('11111111-1111-4111-8111-111111111111');

select is((select count(*)::int from public.profiles), 1, 'applicants see only their own profile');
select lives_ok(
  $$ update public.profiles set full_name = 'Asha A.' where id = '11111111-1111-4111-8111-111111111111' $$,
  'applicants can edit their own name'
);
select throws_ok(
  $$ update public.profiles set roles = array['lead']::public.app_role[] where id = '11111111-1111-4111-8111-111111111111' $$,
  '42501',
  null,
  'applicants cannot give themselves a role'
);

-- Applications: drafts --------------------------------------------------------

select lives_ok(
  $$ insert into public.applications (id, type, answers)
     values ('a1000000-0000-4000-8000-000000000001', 'residency', '{"founders": {"fullName": "Asha"}}') $$,
  'applicants can start a draft for themselves'
);
select is(
  (select applicant_id from public.applications where id = 'a1000000-0000-4000-8000-000000000001'),
  '11111111-1111-4111-8111-111111111111'::uuid,
  'the draft belongs to the signed-in applicant by default'
);
select throws_ok(
  $$ insert into public.applications (type) values ('residency') $$,
  '23505',
  null,
  'one open draft per person per form'
);
select throws_ok(
  $$ insert into public.applications (applicant_id, type)
     values ('22222222-2222-4222-8222-222222222222', 'local') $$,
  '42501',
  null,
  'applicants cannot start a draft for someone else'
);
select throws_ok(
  $$ insert into public.applications (type, status, submitted_at, consented_at)
     values ('host', 'submitted', now(), now()) $$,
  '42501',
  null,
  'applicants cannot insert an application that is already submitted'
);
select throws_ok(
  $$ insert into public.applications (type, answers) values ('host', '[]') $$,
  '23514',
  null,
  'answers must be a JSON object'
);

select lives_ok(
  $$ update public.applications set answers = '{"founders": {"fullName": "Asha Rai"}}'
     where id = 'a1000000-0000-4000-8000-000000000001' $$,
  'applicants can edit their draft'
);
-- Autosave function (on the draft) ---------------------------------------------------

select is(
  public.save_application_step('a1000000-0000-4000-8000-000000000001', 'vision', '{"fiveYears": "Bigger"}') -> 'vision' ->> 'fiveYears',
  'Bigger',
  'applicants can save a step of their draft through save_application_step'
);
select is(
  (select answers -> 'founders' ->> 'fullName' from public.applications where id = 'a1000000-0000-4000-8000-000000000001'),
  'Asha Rai',
  'saving one step keeps the other steps'
);
select throws_ok(
  $$ select public.save_application_step('a1000000-0000-4000-8000-000000000001', 'bad step', '{}') $$,
  '22023',
  null,
  'step ids are checked'
);

-- Co-founders (on the draft) -----------------------------------------------------------

select lives_ok(
  $$ insert into public.application_cofounders (application_id, position, email, full_name)
     values ('a1000000-0000-4000-8000-000000000001', 0, 'cofounder@test.local', 'Bina') $$,
  'applicants can add a co-founder'
);
select throws_ok(
  $$ insert into public.application_cofounders (application_id, position, email)
     values ('a1000000-0000-4000-8000-000000000001', 4, 'fifth@test.local') $$,
  '23514',
  null,
  'at most four co-founders'
);
select throws_ok(
  $$ insert into public.application_cofounders (application_id, position, email, invite_status)
     values ('a1000000-0000-4000-8000-000000000001', 1, 'x@test.local', 'accepted') $$,
  '42501',
  null,
  'applicants cannot mark an invite as accepted'
);

-- Sending -------------------------------------------------------------------------------

select throws_ok(
  $$ update public.applications set status = 'submitted'
     where id = 'a1000000-0000-4000-8000-000000000001' $$,
  '23514',
  null,
  'a draft cannot be submitted without consent'
);
select lives_ok(
  $$ update public.applications set status = 'submitted', consented_at = now()
     where id = 'a1000000-0000-4000-8000-000000000001' $$,
  'applicants can submit a draft with consent'
);
select isnt(
  (select submitted_at from public.applications where id = 'a1000000-0000-4000-8000-000000000001'),
  null,
  'submitting sets submitted_at'
);

-- Answers lock once sent ------------------------------------------------------------------

update public.applications set answers = '{"founders": {"fullName": "Asha R."}}'
where id = 'a1000000-0000-4000-8000-000000000001';
update public.applications set status = 'accepted'
where id = 'a1000000-0000-4000-8000-000000000001';
update public.applications set submitted_at = now() - interval '1 year'
where id = 'a1000000-0000-4000-8000-000000000001';
select is(
  (select submitted_at from public.applications where id = 'a1000000-0000-4000-8000-000000000001'),
  now(),
  'applicants cannot back-date submitted_at'
);
select is(
  public.save_application_step('a1000000-0000-4000-8000-000000000001', 'you', '{"fullName": "", "email": "", "phone": "", "location": ""}'),
  null,
  'autosave refuses a sent application'
);
select throws_ok(
  $$ insert into public.application_cofounders (application_id, position, email)
     values ('a1000000-0000-4000-8000-000000000001', 1, 'late@test.local') $$,
  '42501',
  null,
  'co-founders lock once sent'
);
select pg_temp.act_as_owner();
select is(
  (select answers -> 'founders' ->> 'fullName' from public.applications where id = 'a1000000-0000-4000-8000-000000000001'),
  'Asha Rai',
  'applicants cannot edit answers once sent'
);
select is(
  (select answers ? 'you' from public.applications where id = 'a1000000-0000-4000-8000-000000000001'),
  false,
  'a blank step cannot be written over a sent application'
);
select is(
  (select status::text from public.applications where id = 'a1000000-0000-4000-8000-000000000001'),
  'submitted',
  'applicants cannot change the status beyond sending'
);
select pg_temp.act_as('11111111-1111-4111-8111-111111111111');

-- Another applicant -----------------------------------------------------------------

select pg_temp.act_as('22222222-2222-4222-8222-222222222222');

select is((select count(*)::int from public.applications), 0, 'other applicants cannot see the application');
select is((select count(*)::int from public.application_cofounders), 0, 'other applicants cannot see its co-founders');
select is(
  public.save_application_step('a1000000-0000-4000-8000-000000000001', 'vision', '{}'),
  null,
  'other applicants cannot save into the application'
);
update public.applications set answers = '{}' where id = 'a1000000-0000-4000-8000-000000000001';
select pg_temp.act_as_owner();
select isnt(
  (select answers from public.applications where id = 'a1000000-0000-4000-8000-000000000001'),
  '{}'::jsonb,
  'other applicants cannot edit the application'
);

-- Lead --------------------------------------------------------------------------------

select pg_temp.act_as('33333333-3333-4333-8333-333333333333');

select is(
  (select count(*)::int from public.applications where applicant_id = '11111111-1111-4111-8111-111111111111'),
  1,
  'leads read other people''s sent applications'
);
select is(
  (select count(*)::int from public.profiles where email like '%@test.local'),
  3,
  'leads read all profiles'
);
update public.applications set status = 'in_review'
where id = 'a1000000-0000-4000-8000-000000000001';
select pg_temp.act_as_owner();
select is(
  (select status::text from public.applications where id = 'a1000000-0000-4000-8000-000000000001'),
  'submitted',
  'the team cannot change an application directly (decisions get their own table)'
);
-- Review starts. Until decisions have their own table, the database owner does it.
update public.applications set status = 'in_review'
where id = 'a1000000-0000-4000-8000-000000000001';
-- Only assigned reviewers write reviews.
insert into public.review_assignments (application_id, reviewer_id)
values ('a1000000-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333');

select pg_temp.act_as('33333333-3333-4333-8333-333333333333');
select lives_ok(
  $$ insert into public.application_reviews (application_id, founder, business, fit, recommendation, notes)
     values ('a1000000-0000-4000-8000-000000000001', 4, 3, 4, 'accept', 'Strong fit for the tech desk.') $$,
  'the team can score a sent application and add notes'
);
select throws_ok(
  $$ insert into public.application_reviews (application_id, reviewer_id, founder)
     values ('a1000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 3) $$,
  '42501',
  null,
  'nobody can write a review under someone else''s name'
);
select throws_ok(
  $$ update public.application_reviews set founder = 5 $$,
  '23514',
  null,
  'scores run from 1 to 4'
);
select is(
  (select count(*)::int from public.cohorts where slug in ('open-cohort', 'planned-cohort')),
  2,
  'the team sees every cohort'
);

-- Back to the applicant, after review has started ------------------------------------

select pg_temp.act_as('11111111-1111-4111-8111-111111111111');

update public.applications set answers = '{"changed": true}'
where id = 'a1000000-0000-4000-8000-000000000001';
select pg_temp.act_as_owner();
select is(
  (select answers ->> 'changed' from public.applications where id = 'a1000000-0000-4000-8000-000000000001'),
  null,
  'edits lock once review starts'
);

select pg_temp.act_as('11111111-1111-4111-8111-111111111111');
select is(
  public.save_application_step('a1000000-0000-4000-8000-000000000001', 'vision', '{}'),
  null,
  'autosave stops once review starts'
);
select is(
  (select status::text from public.applications where id = 'a1000000-0000-4000-8000-000000000001'),
  'in_review',
  'applicants can see their status'
);
select is((select count(*)::int from public.application_reviews), 0, 'applicants cannot read reviews');
select is(
  (select array_agg(slug) from public.cohorts where slug in ('open-cohort', 'planned-cohort')),
  array['open-cohort'],
  'applicants see open cohorts, not planned ones'
);

-- Anonymous visitors ----------------------------------------------------------------------

select pg_temp.act_as_anon();

select throws_ok(
  $$ select count(*) from public.applications $$,
  '42501',
  null,
  'anonymous visitors cannot read applications'
);
select is(
  (select array_agg(slug) from public.cohorts where slug in ('open-cohort', 'planned-cohort')),
  array['open-cohort'],
  'anonymous visitors see only open cohorts'
);
select throws_ok(
  $$ insert into public.contact_messages (name, email, message, consented_at)
     values ('Spam', 'spam@test.local', 'hi', now()) $$,
  '42501',
  null,
  'visitors cannot write contact messages directly; the server does'
);

select * from finish();
rollback;
