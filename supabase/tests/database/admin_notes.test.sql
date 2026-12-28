-- Team notes (migration 20261228160000_open_reviews_and_notes.sql). Run with `pnpm db:test`.
--
-- Everyone on the team adds and reads notes on applications they can open; nobody
-- else does. People delete only their own, and the log never repeats a note.
begin;

create extension if not exists pgtap with schema extensions;

select plan(22);

-- A: applicant. R1, R2: reviewers. L: lead.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'ac000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@notes-test.local'),
  ('00000000-0000-0000-0000-000000000000', 'ac000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'r1@notes-test.local'),
  ('00000000-0000-0000-0000-000000000000', 'ac000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'r2@notes-test.local'),
  ('00000000-0000-0000-0000-000000000000', 'ac000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'l@notes-test.local');
update public.profiles set roles = array['reviewer']::public.app_role[]
where id in ('ac000000-0000-4000-8000-000000000002', 'ac000000-0000-4000-8000-000000000003');
update public.profiles set roles = array['lead']::public.app_role[]
where id = 'ac000000-0000-4000-8000-000000000004';

-- 1: sent. 2: a draft.
insert into public.applications (id, applicant_id, type, status, answers, consented_at, submitted_at)
values
  ('ad000000-0000-4000-8000-000000000001', 'ac000000-0000-4000-8000-000000000001', 'local', 'submitted', '{}', now(), now()),
  ('ad000000-0000-4000-8000-000000000002', 'ac000000-0000-4000-8000-000000000001', 'local', 'draft', '{}', null, null);

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.act_as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;
create function pg_temp.notes_read() returns int language sql as $$
  select count(*)::int from public.application_notes where application_id::text like 'ad000000-%';
$$;

-- Adding ------------------------------------------------------------------------------------

select pg_temp.act_as('ac000000-0000-4000-8000-000000000002');
select lives_ok(
  $$ insert into public.application_notes (application_id, body)
     values ('ad000000-0000-4000-8000-000000000001', 'Met them at the Rey visit.') $$,
  'a reviewer adds a note without reviewing first'
);
select lives_ok(
  $$ insert into public.application_notes (application_id, body)
     values ('ad000000-0000-4000-8000-000000000001', 'They called back.') $$,
  'and another on the same application'
);
select is(
  (select count(*)::int from public.application_notes
   where author_id = 'ac000000-0000-4000-8000-000000000002' and created_at = now()),
  2, 'the database records who and when'
);
select throws_ok(
  $$ insert into public.application_notes (application_id, body, author_id)
     values ('ad000000-0000-4000-8000-000000000001', 'x', 'ac000000-0000-4000-8000-000000000003') $$,
  '42501', null, 'nobody writes a note under someone else''s name'
);
select throws_ok(
  $$ insert into public.application_notes (application_id, body)
     values ('ad000000-0000-4000-8000-000000000001', '   ') $$,
  '23514', null, 'a note says something'
);
select throws_ok(
  $$ insert into public.application_notes (application_id, body)
     values ('ad000000-0000-4000-8000-000000000002', 'x') $$,
  '42501', null, 'a reviewer cannot add one to a draft'
);
select throws_ok(
  $$ update public.application_notes set body = 'Changed' $$,
  '42501', null, 'notes are not edited'
);

-- Reading -----------------------------------------------------------------------------------

select pg_temp.act_as('ac000000-0000-4000-8000-000000000004');
select is(pg_temp.notes_read(), 2, 'a lead reads them');
select lives_ok(
  $$ insert into public.application_notes (application_id, body)
     values ('ad000000-0000-4000-8000-000000000002', 'Will finish it this weekend.') $$,
  'a lead adds one to a draft'
);
select is(pg_temp.notes_read(), 3, 'and reads it');

select pg_temp.act_as('ac000000-0000-4000-8000-000000000003');
select is(pg_temp.notes_read(), 2, 'another reviewer reads those on sent applications only');

select pg_temp.act_as('ac000000-0000-4000-8000-000000000001');
select is(pg_temp.notes_read(), 0, 'the applicant reads none, on their own applications');
select throws_ok(
  $$ insert into public.application_notes (application_id, body)
     values ('ad000000-0000-4000-8000-000000000001', 'x') $$,
  '42501', null, 'and adds none'
);

select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok($$ select 1 from public.application_notes $$, '42501', null, 'signed out, the table is closed');

-- Deleting ----------------------------------------------------------------------------------

select pg_temp.act_as('ac000000-0000-4000-8000-000000000003');
delete from public.application_notes where application_id = 'ad000000-0000-4000-8000-000000000001';
select is(pg_temp.notes_read(), 2, 'a reviewer cannot delete a teammate''s note');
select pg_temp.act_as('ac000000-0000-4000-8000-000000000004');
delete from public.application_notes where application_id = 'ad000000-0000-4000-8000-000000000001';
select is(pg_temp.notes_read(), 3, 'nor can a lead');
select pg_temp.act_as('ac000000-0000-4000-8000-000000000002');
delete from public.application_notes where body = 'They called back.';
select is(pg_temp.notes_read(), 1, 'people delete their own');

-- The log, leaving the team, and deleting an application ---------------------------------------

select pg_temp.act_as_owner();
select is(
  (select array_agg(action order by id) from public.audit_log
   where application_id = 'ad000000-0000-4000-8000-000000000001' and action like 'note.%'),
  array['note.added', 'note.added', 'note.deleted'], 'adding and deleting are logged'
);
select is(
  (select count(*)::int from public.audit_log
   where action like 'note.%' and (before is not null or after is not null)),
  0, 'but never what a note said'
);

update public.profiles set roles = '{}' where id = 'ac000000-0000-4000-8000-000000000002';
select pg_temp.act_as('ac000000-0000-4000-8000-000000000002');
select is(pg_temp.notes_read(), 0, 'someone off the team reads none, not even their own');
select pg_temp.act_as('ac000000-0000-4000-8000-000000000003');
select is(pg_temp.notes_read(), 1, 'but what they wrote stays for the team');

select pg_temp.act_as_owner();
delete from public.applications where id = 'ad000000-0000-4000-8000-000000000002';
select is(
  (select count(*)::int from public.application_notes where application_id = 'ad000000-0000-4000-8000-000000000002'),
  0, 'deleting an application deletes its notes'
);

select * from finish();
rollback;
