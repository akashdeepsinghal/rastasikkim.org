-- Review team access (migration 20261218081648_admin_access.sql). Run with `pnpm db:test`.
--
-- Proves, row by row, that a signed-in applicant (with an email or anonymous)
-- reads nothing of anyone else's and nothing the team writes; that the team reads
-- sent applications, and only leads read drafts; and that roles add up and come off at once.
-- Counts are limited to this file's own rows, so local data does not affect them.
begin;

create extension if not exists pgtap with schema extensions;

select plan(41);

-- People -----------------------------------------------------------------------

insert into auth.users (instance_id, id, aud, role, email, is_anonymous, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', 'aa000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'applicant-a@admin-test.local', false, '{"full_name": "Applicant A"}'),
  ('00000000-0000-0000-0000-000000000000', 'aa000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'applicant-b@admin-test.local', false, '{}'),
  ('00000000-0000-0000-0000-000000000000', 'aa000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'reviewer@admin-test.local', false, '{"full_name": "Rita Reviewer"}'),
  ('00000000-0000-0000-0000-000000000000', 'aa000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'lead@admin-test.local', false, '{"full_name": "Lena Lead"}'),
  ('00000000-0000-0000-0000-000000000000', 'aa000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'both@admin-test.local', false, '{}'),
  ('00000000-0000-0000-0000-000000000000', 'aa000000-0000-4000-8000-000000000006', 'authenticated', 'authenticated', null, true, '{}');

update public.profiles set roles = array['reviewer']::public.app_role[]
where id = 'aa000000-0000-4000-8000-000000000003';
update public.profiles set roles = array['lead']::public.app_role[]
where id = 'aa000000-0000-4000-8000-000000000004';
update public.profiles set roles = array['reviewer', 'lead']::public.app_role[]
where id = 'aa000000-0000-4000-8000-000000000005';

-- Rows -------------------------------------------------------------------------

insert into public.applications (id, applicant_id, type, status, answers, organisation_name, consented_at, submitted_at)
values
  ('ab000000-0000-4000-8000-000000000001', 'aa000000-0000-4000-8000-000000000001', 'local', 'submitted',
   '{"business": {"businessName": "Sent Co"}}', 'Sent Co', now(), now()),
  ('ab000000-0000-4000-8000-000000000002', 'aa000000-0000-4000-8000-000000000002', 'local', 'draft',
   '{"you": {"fullName": "Draft Person"}}', null, null, null),
  ('ab000000-0000-4000-8000-000000000003', 'aa000000-0000-4000-8000-000000000006', 'local', 'draft',
   '{"you": {"fullName": "Anonymous Draft"}}', null, null, null);

insert into public.application_cofounders (application_id, position, email)
values
  ('ab000000-0000-4000-8000-000000000001', 0, 'co-sent@admin-test.local'),
  ('ab000000-0000-4000-8000-000000000002', 0, 'co-draft@admin-test.local');

insert into public.application_reviews (id, application_id, reviewer_id, founder, notes)
values
  ('ac000000-0000-4000-8000-000000000001', 'ab000000-0000-4000-8000-000000000001', 'aa000000-0000-4000-8000-000000000003', 3, 'Reviewer note'),
  ('ac000000-0000-4000-8000-000000000002', 'ab000000-0000-4000-8000-000000000001', 'aa000000-0000-4000-8000-000000000004', 4, 'Lead note');

insert into public.cohorts (id, slug, name, programme, status)
values ('ad000000-0000-4000-8000-000000000001', 'admin-test-planned', 'Planned (admin test)', 'local', 'planned');

insert into public.contact_messages (id, name, email, message, consented_at)
values ('ae000000-0000-4000-8000-000000000001', 'Admin test', 'contact@admin-test.local', 'Hello', now());

create function pg_temp.act_as(uid uuid, anonymous boolean default false) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims',
           json_build_object('sub', uid, 'role', 'authenticated', 'is_anonymous', anonymous)::text, true);
$$;

create function pg_temp.act_as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true),
         set_config('request.jwt.claims', '', true);
$$;

create function pg_temp.visible_applications() returns uuid[] language sql as $$
  select coalesce(array_agg(id order by id), '{}') from public.applications
  where id in ('ab000000-0000-4000-8000-000000000001', 'ab000000-0000-4000-8000-000000000002', 'ab000000-0000-4000-8000-000000000003');
$$;

create function pg_temp.visible_profiles() returns int language sql as $$
  select count(*)::int from public.profiles where id::text like 'aa000000-%';
$$;

-- A signed-in applicant ----------------------------------------------------------

select pg_temp.act_as('aa000000-0000-4000-8000-000000000001');

select is(private.is_team(), false, 'an applicant is not on the team');
select is(private.is_lead(), false, 'an applicant is not a lead');
select is(
  pg_temp.visible_applications(),
  array['ab000000-0000-4000-8000-000000000001']::uuid[],
  'an applicant reads only their own application'
);
select is(pg_temp.visible_profiles(), 1, 'an applicant reads only their own profile, not the team''s');
select is(
  (select count(*)::int from public.application_reviews where id::text like 'ac000000-%'),
  0,
  'an applicant reads no reviews, not even of their own application'
);
select is(
  (select count(*)::int from public.contact_messages where id = 'ae000000-0000-4000-8000-000000000001'),
  0,
  'an applicant reads no contact messages'
);
select is(
  (select count(*)::int from public.cohorts where id = 'ad000000-0000-4000-8000-000000000001'),
  0,
  'an applicant does not see planned cohorts'
);
select is(
  (select count(*)::int from public.application_cofounders where email like '%@admin-test.local'),
  1,
  'an applicant reads only the co-founders on their own application'
);
select throws_ok(
  $$ update public.profiles set roles = array['reviewer']::public.app_role[] where id = 'aa000000-0000-4000-8000-000000000001' $$,
  '42501',
  null,
  'an applicant cannot give themselves a team role'
);
select throws_ok(
  $$ insert into public.application_reviews (application_id, founder) values ('ab000000-0000-4000-8000-000000000001', 4) $$,
  '42501',
  null,
  'an applicant cannot write a review'
);
select throws_ok(
  $$ insert into public.cohorts (slug, name, programme) values ('sneaky', 'Sneaky', 'local') $$,
  '42501',
  null,
  'an applicant cannot create a cohort'
);
update public.contact_messages set handled_at = now() where id = 'ae000000-0000-4000-8000-000000000001';
select pg_temp.act_as_owner();
select is(
  (select handled_at from public.contact_messages where id = 'ae000000-0000-4000-8000-000000000001'),
  null,
  'an applicant cannot mark contact messages handled'
);

-- An anonymous applicant (no email; started the form without signing in) --------

select pg_temp.act_as('aa000000-0000-4000-8000-000000000006', true);

select is(private.is_team(), false, 'an anonymous applicant is not on the team');
select is(
  pg_temp.visible_applications(),
  array['ab000000-0000-4000-8000-000000000003']::uuid[],
  'an anonymous applicant reads only their own draft'
);
select is(pg_temp.visible_profiles(), 1, 'an anonymous applicant reads only their own profile');

-- A reviewer -----------------------------------------------------------------------

select pg_temp.act_as('aa000000-0000-4000-8000-000000000003');

select is(private.is_team(), true, 'a reviewer is on the team');
select is(private.is_lead(), false, 'a reviewer is not a lead');
select is(
  pg_temp.visible_applications(),
  array['ab000000-0000-4000-8000-000000000001']::uuid[],
  'a reviewer reads sent applications'
);
select is(
  (select count(*)::int from public.applications where status = 'draft' and id::text like 'ab000000-%'),
  0,
  'a reviewer never reads drafts (no consent yet)'
);
select is(pg_temp.visible_profiles(), 3, 'a reviewer reads teammates'' profiles, not applicants''');
select is(
  (select array_agg(id) from public.application_reviews where id::text like 'ac000000-%'),
  array['ac000000-0000-4000-8000-000000000001']::uuid[],
  'a reviewer reads only their own review'
);
select is(
  (select count(*)::int from public.contact_messages where id = 'ae000000-0000-4000-8000-000000000001'),
  0,
  'a reviewer reads no contact messages'
);
select is(
  (select count(*)::int from public.cohorts where id = 'ad000000-0000-4000-8000-000000000001'),
  1,
  'a reviewer sees planned cohorts'
);
select is(
  (select count(*)::int from public.application_cofounders where email like '%@admin-test.local'),
  1,
  'a reviewer reads co-founders on sent applications only'
);
select throws_ok(
  $$ insert into public.application_reviews (application_id, founder) values ('ab000000-0000-4000-8000-000000000002', 4) $$,
  '42501',
  null,
  'a reviewer cannot review a draft'
);
select throws_ok(
  $$ insert into public.cohorts (slug, name, programme) values ('sneaky', 'Sneaky', 'local') $$,
  '42501',
  null,
  'a reviewer cannot create a cohort'
);
select throws_ok(
  $$ update public.profiles set roles = array['reviewer', 'lead']::public.app_role[] where id = 'aa000000-0000-4000-8000-000000000003' $$,
  '42501',
  null,
  'a reviewer cannot make themselves a lead'
);
update public.applications set status = 'accepted' where id = 'ab000000-0000-4000-8000-000000000001';
delete from public.applications where id = 'ab000000-0000-4000-8000-000000000001';
select pg_temp.act_as_owner();
select is(
  (select status::text from public.applications where id = 'ab000000-0000-4000-8000-000000000001'),
  'submitted',
  'a reviewer cannot change or delete an application'
);

-- A lead --------------------------------------------------------------------------

select pg_temp.act_as('aa000000-0000-4000-8000-000000000004');

select is(private.is_lead(), true, 'a lead is a lead');
select is(
  pg_temp.visible_applications(),
  array['ab000000-0000-4000-8000-000000000001', 'ab000000-0000-4000-8000-000000000002', 'ab000000-0000-4000-8000-000000000003']::uuid[],
  'a lead reads sent applications and drafts'
);
select is(pg_temp.visible_profiles(), 6, 'a lead reads every profile (to find an applicant''s sign-in email)');
select is(
  (select array_agg(id order by id) from public.application_reviews where id::text like 'ac000000-%'),
  array['ac000000-0000-4000-8000-000000000001', 'ac000000-0000-4000-8000-000000000002']::uuid[],
  'a lead who is not reviewing it reads every review'
);
select is(
  (select count(*)::int from public.contact_messages where id = 'ae000000-0000-4000-8000-000000000001'),
  1,
  'a lead reads contact messages'
);
select lives_ok(
  $$ update public.contact_messages set handled_at = now() where id = 'ae000000-0000-4000-8000-000000000001' $$,
  'a lead can mark a contact message handled'
);
select lives_ok(
  $$ insert into public.cohorts (slug, name, programme) values ('admin-test-new', 'New (admin test)', 'local') $$,
  'a lead can create a cohort'
);
update public.applications set status = 'accepted' where id = 'ab000000-0000-4000-8000-000000000001';
select pg_temp.act_as_owner();
select is(
  (select status::text from public.applications where id = 'ab000000-0000-4000-8000-000000000001'),
  'submitted',
  'a lead cannot change an application directly either'
);
select isnt(
  (select handled_at from public.contact_messages where id = 'ae000000-0000-4000-8000-000000000001'),
  null,
  'the lead''s "handled" mark was saved'
);

-- Several roles add up ---------------------------------------------------------------

select pg_temp.act_as('aa000000-0000-4000-8000-000000000005');

select is(private.is_team() and private.is_lead(), true, 'someone with both roles has both');
select is(pg_temp.visible_profiles(), 6, 'someone with both roles reads what a lead reads');

-- Taking someone off the team ----------------------------------------------------------

select pg_temp.act_as_owner();
update public.profiles set roles = '{}' where id = 'aa000000-0000-4000-8000-000000000003';
select pg_temp.act_as('aa000000-0000-4000-8000-000000000003');

select is(pg_temp.visible_applications(), '{}'::uuid[], 'removing the role ends access at once');
select is(
  (select count(*)::int from public.application_reviews where id::text like 'ac000000-%'),
  0,
  'and their own reviews are no longer readable through the team rules'
);

select * from finish();
rollback;
