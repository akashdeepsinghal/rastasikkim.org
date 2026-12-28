-- Scoring and reviews (migrations 20261218134142_admin_reviews.sql and
-- 20261228160000_open_reviews_and_notes.sql). Run with `pnpm db:test`.
--
-- Anyone on the team reviews any sent application, without being assigned. Leads
-- read every review; a reviewer cannot get a teammate's score, note or the application score before
-- submitting their own, by reading the table, the list function or its sort order.
begin;

create extension if not exists pgtap with schema extensions;

select plan(31);

-- A: applicant. R1, R2, R3: reviewers. L: lead. L2: lead with an assignment from
-- before reviews were open, which changes nothing.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', 'da000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@review-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'da000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'r1@review-test.local', '{"full_name": "Rina One"}'),
  ('00000000-0000-0000-0000-000000000000', 'da000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'r2@review-test.local', '{"full_name": "Ravi Two"}'),
  ('00000000-0000-0000-0000-000000000000', 'da000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'r3@review-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'da000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'l@review-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'da000000-0000-4000-8000-000000000006', 'authenticated', 'authenticated', 'l2@review-test.local', '{}');

update public.profiles set roles = array['reviewer']::public.app_role[]
where id in ('da000000-0000-4000-8000-000000000002', 'da000000-0000-4000-8000-000000000003', 'da000000-0000-4000-8000-000000000004');
update public.profiles set roles = array['lead']::public.app_role[]
where id in ('da000000-0000-4000-8000-000000000005', 'da000000-0000-4000-8000-000000000006');

insert into public.applications (id, applicant_id, type, status, answers, consented_at, submitted_at)
values ('db000000-0000-4000-8000-000000000001', 'da000000-0000-4000-8000-000000000001', 'local', 'submitted',
        '{"business": {"businessName": "Scored Co"}}', now(), now());
insert into public.applications (id, applicant_id, type, status, answers)
values ('db000000-0000-4000-8000-000000000002', 'da000000-0000-4000-8000-000000000001', 'local', 'draft', '{}');

insert into public.review_assignments (application_id, reviewer_id)
values ('db000000-0000-4000-8000-000000000001', 'da000000-0000-4000-8000-000000000006');

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

create function pg_temp.act_as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true),
         set_config('request.jwt.claims', '', true);
$$;

create function pg_temp.visible_reviews() returns int language sql as $$
  select count(*)::int from public.application_reviews
  where application_id = 'db000000-0000-4000-8000-000000000001';
$$;

create function pg_temp.list_score() returns numeric language sql as $$
  select score from public.admin_application_list('local')
  where id = 'db000000-0000-4000-8000-000000000001';
$$;

-- Writing reviews ------------------------------------------------------------------------

select pg_temp.act_as('da000000-0000-4000-8000-000000000001');
select throws_ok(
  $$ insert into public.application_reviews (application_id, founder) values ('db000000-0000-4000-8000-000000000001', 3) $$,
  '42501', null, 'the applicant cannot review it'
);
select pg_temp.act_as('da000000-0000-4000-8000-000000000005');
select throws_ok(
  $$ insert into public.application_reviews (application_id, founder) values ('db000000-0000-4000-8000-000000000002', 3) $$,
  '42501', null, 'nobody reviews a draft, not even a lead'
);

select pg_temp.act_as('da000000-0000-4000-8000-000000000003');
select lives_ok(
  $$ insert into public.application_reviews (application_id, founder, business, fit, recommendation, notes, submitted_at)
     values ('db000000-0000-4000-8000-000000000001', 4, 4, 4, 'accept', 'Strong team, clear buyers.', '2000-01-01') $$,
  'R2 submits a review, with no assignment'
);
select is(
  (select submitted_at from public.application_reviews where reviewer_id = 'da000000-0000-4000-8000-000000000003'),
  now(), 'the submitted time is the server''s, not the reviewer''s'
);

select pg_temp.act_as('da000000-0000-4000-8000-000000000002');
select lives_ok(
  $$ insert into public.application_reviews (application_id, founder, business)
     values ('db000000-0000-4000-8000-000000000001', 2, 3) $$,
  'R1 saves a draft'
);

-- Independent scoring ---------------------------------------------------------------------

select is(pg_temp.visible_reviews(), 1, 'before submitting, R1 reads only their own draft');
select is(
  (select count(*)::int from public.application_reviews where notes = 'Strong team, clear buyers.'),
  0, 'so not R2''s note'
);
select is(pg_temp.list_score(), null, 'nor the application score in the list');
select is(
  (select reviews_done from public.admin_application_list('local') where id = 'db000000-0000-4000-8000-000000000001'),
  1, 'only that one review is in'
);

select pg_temp.act_as('da000000-0000-4000-8000-000000000006');
select is(pg_temp.visible_reviews(), 2, 'an old assignment hides nothing from a lead');
select is(pg_temp.list_score(), 4.0, 'nor the score');

select pg_temp.act_as('da000000-0000-4000-8000-000000000004');
select is(pg_temp.visible_reviews(), 0, 'a reviewer who has not started one reads none');

select pg_temp.act_as('da000000-0000-4000-8000-000000000005');
select is(pg_temp.visible_reviews(), 2, 'a lead reads every review without writing one');
select is(pg_temp.list_score(), 4.0, 'and the score (submitted reviews only)');

select pg_temp.act_as('da000000-0000-4000-8000-000000000001');
select is(pg_temp.visible_reviews(), 0, 'the applicant reads no reviews');

-- R1 submits, then sees the team's reviews ------------------------------------------------------

select pg_temp.act_as('da000000-0000-4000-8000-000000000002');
select lives_ok(
  $$ update public.application_reviews
     set fit = 3, recommendation = 'interview', notes = 'Needs a call.', submitted_at = now()
     where reviewer_id = 'da000000-0000-4000-8000-000000000002' $$,
  'R1 submits their review'
);
select is(pg_temp.visible_reviews(), 2, 'now R1 reads R2''s review');
select is(pg_temp.list_score(), 3.3, 'and the score: each review averaged (2.67 and 4), then the two, to one decimal');

update public.application_reviews set submitted_at = null, reviewer_id = 'da000000-0000-4000-8000-000000000003'
where reviewer_id = 'da000000-0000-4000-8000-000000000002';
select pg_temp.act_as_owner();
select is(
  (select submitted_at is not null from public.application_reviews
   where application_id = 'db000000-0000-4000-8000-000000000001' and notes = 'Needs a call.'),
  true, 'a submitted review cannot be taken back, and stays R1''s'
);
select is(
  (select count(*)::int from public.audit_log
   where application_id = 'db000000-0000-4000-8000-000000000001' and action = 'review.submitted'),
  2, 'submitting is logged'
);
select is(
  (select count(*)::int from public.audit_log
   where application_id = 'db000000-0000-4000-8000-000000000001' and action like 'review.%'
     and (before is not null or after ?| array['founder', 'business', 'fit', 'notes', 'recommendation'])),
  0, 'but the log never holds scores or notes'
);

-- Stepping aside -------------------------------------------------------------------------------

select pg_temp.act_as('da000000-0000-4000-8000-000000000002');
select throws_ok(
  $$ insert into public.review_assignments (application_id, reviewer_id, stepped_aside_at, stepped_aside_reason)
     values ('db000000-0000-4000-8000-000000000001', 'da000000-0000-4000-8000-000000000002', now(), 'Too late') $$,
  '42501', null, 'a reviewer who has submitted cannot step aside'
);

select pg_temp.act_as('da000000-0000-4000-8000-000000000004');
select lives_ok(
  $$ insert into public.review_assignments (application_id, reviewer_id, stepped_aside_at, stepped_aside_reason)
     values ('db000000-0000-4000-8000-000000000001', 'da000000-0000-4000-8000-000000000004', '2000-01-01', 'Knows the founder') $$,
  'a reviewer steps aside, with a reason'
);
select is(
  (select stepped_aside_at from public.review_assignments where reviewer_id = 'da000000-0000-4000-8000-000000000004'),
  now(), 'at the server''s time'
);
select throws_ok(
  $$ insert into public.application_reviews (application_id, founder) values ('db000000-0000-4000-8000-000000000001', 3) $$,
  '42501', null, 'and can no longer review it'
);
update public.review_assignments set stepped_aside_at = null
where reviewer_id = 'da000000-0000-4000-8000-000000000004';
select pg_temp.act_as('da000000-0000-4000-8000-000000000003');
update public.review_assignments set stepped_aside_at = now()
where reviewer_id = 'da000000-0000-4000-8000-000000000006';
select throws_ok(
  $$ insert into public.review_assignments (application_id, reviewer_id, stepped_aside_at)
     values ('db000000-0000-4000-8000-000000000001', 'da000000-0000-4000-8000-000000000005', now()) $$,
  '42501', null, 'nobody steps aside for someone else'
);
select pg_temp.act_as_owner();
select is(
  (select count(*)::int from public.review_assignments
   where application_id = 'db000000-0000-4000-8000-000000000001' and stepped_aside_at is not null),
  1, 'stepping aside cannot be taken back, nor done to someone with an old assignment'
);
select is(
  (select stepped_aside_reason from public.review_assignments where reviewer_id = 'da000000-0000-4000-8000-000000000004'),
  'Knows the founder', 'the reason is kept'
);

-- A lead who steps aside stops reading the reviews.
select pg_temp.act_as('da000000-0000-4000-8000-000000000006');
insert into public.application_reviews (application_id, founder) values ('db000000-0000-4000-8000-000000000001', 1);
select lives_ok(
  $$ delete from public.application_reviews where reviewer_id = 'da000000-0000-4000-8000-000000000006' $$,
  'a reviewer can delete their own draft'
);
update public.review_assignments set stepped_aside_at = now(), stepped_aside_reason = 'A cousin'
where reviewer_id = 'da000000-0000-4000-8000-000000000006';
select is(pg_temp.visible_reviews(), 0, 'a lead who steps aside reads no reviews');

-- The lock after release -------------------------------------------------------------

select pg_temp.act_as_owner();
insert into public.application_decisions (application_id, status, released_at)
values ('db000000-0000-4000-8000-000000000001', 'interview', now());
select pg_temp.act_as('da000000-0000-4000-8000-000000000003');
select throws_ok(
  $$ update public.application_reviews set notes = 'Changed my mind'
     where reviewer_id = 'da000000-0000-4000-8000-000000000003' $$,
  '42501', null, 'reviews lock once results are released'
);

select * from finish();
rollback;
