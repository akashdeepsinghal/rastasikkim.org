-- Leads correct sent answers (migration 20261221103000_admin_edit_answers.sql).
-- Run with `pnpm db:test`.
--
-- Only leads change answers, only on sent applications, never consent, and never
-- over a teammate's newer change. Every change keeps the answer as sent.
begin;

create extension if not exists pgtap with schema extensions;

select plan(25);

-- A: applicant. R: reviewer. L: lead.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', 'ea000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@edit-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ea000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'r@edit-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ea000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'l@edit-test.local', '{"full_name": "Lea Lead"}');

update public.profiles set roles = array['reviewer']::public.app_role[]
where id = 'ea000000-0000-4000-8000-000000000002';
update public.profiles set roles = array['lead']::public.app_role[]
where id = 'ea000000-0000-4000-8000-000000000003';

-- S: sent, with a blank "About you" email. D: a draft.
insert into public.applications (id, applicant_id, type, status, answers, applicant_name, phone, consented_at, submitted_at)
values
  ('eb000000-0000-4000-8000-000000000001', 'ea000000-0000-4000-8000-000000000001', 'local', 'submitted',
   '{"you": {"fullName": "Sent Name", "email": "", "phone": "90000 00001"}, "business": {"businessName": "Sent Co"}, "commitment": {"consent": true}}',
   'Sent Name', '90000 00001', now(), now());
insert into public.applications (id, applicant_id, type, status, answers)
values
  ('eb000000-0000-4000-8000-000000000002', 'ea000000-0000-4000-8000-000000000001', 'local', 'draft',
   '{"you": {"fullName": "Draft Name"}}');

-- Sent a while ago, so a change visibly moves answers_updated_at.
update public.applications set answers_updated_at = '2026-12-01T10:00:00+05:30'
where id = 'eb000000-0000-4000-8000-000000000001';

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

create function pg_temp.act_as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true),
         set_config('request.jwt.claims', '', true);
$$;

create function pg_temp.version(app uuid) returns timestamptz language sql security definer as $$
  select answers_updated_at from public.applications where id = app;
$$;

create function pg_temp.answer(path text[]) returns jsonb language sql security definer as $$
  select answers #> path from public.applications where id = 'eb000000-0000-4000-8000-000000000001';
$$;

-- Who may edit ----------------------------------------------------------------------------

select pg_temp.act_as('ea000000-0000-4000-8000-000000000002');
select throws_ok(
  $$ select public.admin_edit_answers('eb000000-0000-4000-8000-000000000001',
       pg_temp.version('eb000000-0000-4000-8000-000000000001'),
       '[{"step": "you", "field": "email", "value": "r@example.com"}]', '{}') $$,
  '42501', null, 'a reviewer cannot change answers'
);

select pg_temp.act_as('ea000000-0000-4000-8000-000000000001');
select throws_ok(
  $$ select public.admin_edit_answers('eb000000-0000-4000-8000-000000000001',
       pg_temp.version('eb000000-0000-4000-8000-000000000001'),
       '[{"step": "you", "field": "email", "value": "a@example.com"}]', '{}') $$,
  '42501', null, 'nor can the applicant, once it is sent'
);
update public.applications set answers = '{"you": {"email": "a@example.com"}}'
where id = 'eb000000-0000-4000-8000-000000000001';
select is(pg_temp.answer('{you,email}'), '""'::jsonb, 'or update a sent application directly');

select pg_temp.act_as('ea000000-0000-4000-8000-000000000003');
update public.applications set answers = '{}' where id = 'eb000000-0000-4000-8000-000000000001';
select is(
  pg_temp.answer('{you,fullName}'), '"Sent Name"'::jsonb,
  'a lead cannot update applications directly either'
);
select throws_ok(
  $$ select public.admin_edit_answers('eb000000-0000-4000-8000-000000000002',
       pg_temp.version('eb000000-0000-4000-8000-000000000002'),
       '[{"step": "you", "field": "fullName", "value": "Changed"}]', '{}') $$,
  'P0002', null, 'a lead cannot change a draft'
);
select throws_ok(
  $$ select public.admin_edit_answers('eb000000-0000-4000-8000-000000000001',
       pg_temp.version('eb000000-0000-4000-8000-000000000001'),
       '[{"step": "commitment", "field": "consent", "value": true}]', '{}') $$,
  '42501', null, 'nor consent'
);
select throws_ok(
  $$ select public.admin_edit_answers('eb000000-0000-4000-8000-000000000001',
       pg_temp.version('eb000000-0000-4000-8000-000000000001'),
       '[{"step": "you", "field": "email"}]', '{}') $$,
  '22023', null, 'a change needs a value'
);
select throws_ok(
  $$ select public.admin_edit_answers('eb000000-0000-4000-8000-000000000001',
       pg_temp.version('eb000000-0000-4000-8000-000000000001'),
       '[{"step": "you", "field": "x''; drop table y", "value": "1"}]', '{}') $$,
  '22023', null, 'and a field name the forms could have'
);
select throws_ok(
  $$ select public.admin_edit_answers('eb000000-0000-4000-8000-000000000001',
       '2000-01-01', '[{"step": "you", "field": "email", "value": "l@example.com"}]', '{}') $$,
  '40001', null, 'a change made from an older version is refused'
);

-- A lead's change ---------------------------------------------------------------------------

select lives_ok(
  $$ select public.admin_edit_answers('eb000000-0000-4000-8000-000000000001',
       pg_temp.version('eb000000-0000-4000-8000-000000000001'),
       '[{"step": "you", "field": "email", "value": "sent@example.com"},
         {"step": "you", "field": "fullName", "value": "Corrected Name"},
         {"step": "you", "field": "phone", "value": "90000 00001"},
         {"step": "help", "field": "goal", "value": "Grow"}]',
       '{"applicant_name": "Corrected Name", "phone": "90000 00001"}') $$,
  'a lead changes answers on a sent application'
);
select is(pg_temp.answer('{you,email}'), '"sent@example.com"'::jsonb, 'the email is changed');
select is(pg_temp.answer('{you,fullName}'), '"Corrected Name"'::jsonb, 'and the name');
select is(pg_temp.answer('{help,goal}'), '"Grow"'::jsonb, 'a missing step is added');
select is(pg_temp.answer('{business,businessName}'), '"Sent Co"'::jsonb, 'other answers are kept');

select pg_temp.act_as_owner();
select is(
  (select applicant_name from public.applications where id = 'eb000000-0000-4000-8000-000000000001'),
  'Corrected Name', 'the copied-out name follows'
);
select is(
  (select array_agg(field order by field) from public.application_answer_edits
   where application_id = 'eb000000-0000-4000-8000-000000000001'),
  array['email', 'fullName', 'goal'], 'one edit per changed field (the unchanged phone is skipped)'
);
select is(
  (select before from public.application_answer_edits where application_id = 'eb000000-0000-4000-8000-000000000001' and field = 'fullName'),
  '"Sent Name"'::jsonb, 'each keeps the answer as sent'
);
select is(
  (select edited_by from public.application_answer_edits where application_id = 'eb000000-0000-4000-8000-000000000001' and field = 'fullName'),
  'ea000000-0000-4000-8000-000000000003'::uuid, 'and who changed it'
);
select is(
  (select count(*)::int from public.audit_log
   where application_id = 'eb000000-0000-4000-8000-000000000001' and action = 'answer_edit.insert'),
  3, 'each change is in the history'
);
select is(
  pg_temp.version('eb000000-0000-4000-8000-000000000001'), now(),
  'answers_updated_at moves to the change'
);

-- Who reads the edits ------------------------------------------------------------------------

insert into public.application_answer_edits (application_id, step, field, before, after, private)
values ('eb000000-0000-4000-8000-000000000001', 'you', 'access', '"Private need"', '"Changed"', true);

select pg_temp.act_as('ea000000-0000-4000-8000-000000000002');
select is(
  (select count(*)::int from public.application_answer_edits where application_id = 'eb000000-0000-4000-8000-000000000001'),
  3, 'a reviewer reads the edits, but not edits to private fields'
);
select throws_ok(
  $$ insert into public.application_answer_edits (application_id, step, field, before, after)
     values ('eb000000-0000-4000-8000-000000000001', 'you', 'email', '"x"', '"y"') $$,
  '42501', null, 'and cannot write one'
);

select pg_temp.act_as('ea000000-0000-4000-8000-000000000003');
select is(
  (select count(*)::int from public.application_answer_edits where application_id = 'eb000000-0000-4000-8000-000000000001'),
  4, 'a lead reads them all'
);
select throws_ok(
  $$ delete from public.application_answer_edits where application_id = 'eb000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'and cannot remove the record of what was sent'
);

select pg_temp.act_as('ea000000-0000-4000-8000-000000000001');
select is(
  (select count(*)::int from public.application_answer_edits where application_id = 'eb000000-0000-4000-8000-000000000001'),
  0, 'the applicant reads none'
);

select * from finish();
rollback;
