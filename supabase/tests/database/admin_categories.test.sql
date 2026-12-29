-- Sectors and segments (migration 20261229160000_application_categories.sql).
-- Run with `pnpm db:test`.
--
-- Anyone on the team sorts sent applications; applicants never see it.
begin;

create extension if not exists pgtap with schema extensions;

select plan(15);

-- A: applicant. R: reviewer. L: lead.
insert into auth.users (instance_id, id, aud, role, email)
values
  ('00000000-0000-0000-0000-000000000000', 'ce000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a@category-test.local'),
  ('00000000-0000-0000-0000-000000000000', 'ce000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'r@category-test.local'),
  ('00000000-0000-0000-0000-000000000000', 'ce000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'l@category-test.local');
update public.profiles set roles = array['reviewer']::public.app_role[]
where id = 'ce000000-0000-4000-8000-000000000002';
update public.profiles set roles = array['lead']::public.app_role[]
where id = 'ce000000-0000-4000-8000-000000000003';

-- 1: sent. 2: a draft.
insert into public.applications (id, applicant_id, type, status, answers, consented_at, submitted_at)
values
  ('cf000000-0000-4000-8000-000000000001', 'ce000000-0000-4000-8000-000000000001', 'local', 'submitted', '{}', now(), now()),
  ('cf000000-0000-4000-8000-000000000002', 'ce000000-0000-4000-8000-000000000001', 'local', 'draft', '{}', null, null);

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.act_as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true), set_config('request.jwt.claims', '', true);
$$;

select pg_temp.act_as('ce000000-0000-4000-8000-000000000002');
select lives_ok(
  $$ insert into public.application_categories (application_id, sectors, segments)
     values ('cf000000-0000-4000-8000-000000000001', '{food}', '{d2c,b2b}') $$,
  'a reviewer sorts a sent application'
);
select is(
  (select set_by from public.application_categories where application_id = 'cf000000-0000-4000-8000-000000000001'),
  'ce000000-0000-4000-8000-000000000002'::uuid, 'the database records who did it'
);
select throws_ok(
  $$ update public.application_categories set sectors = '{food,farming,tourism,retail}' $$,
  '23514', null, 'three sectors at most'
);
select throws_ok(
  $$ update public.application_categories set segments = array[null]::text[] $$,
  '23514', null, 'no blank choices'
);
select throws_ok(
  $$ update public.application_categories set set_by = 'ce000000-0000-4000-8000-000000000003' $$,
  '42501', null, 'nobody sorts under someone else''s name'
);
select throws_ok(
  $$ delete from public.application_categories $$,
  '42501', null, 'rows are emptied, not deleted'
);

select pg_temp.act_as('ce000000-0000-4000-8000-000000000003');
select throws_ok(
  $$ insert into public.application_categories (application_id, sectors)
     values ('cf000000-0000-4000-8000-000000000002', '{food}') $$,
  '42501', null, 'drafts are not sorted, not even by a lead'
);
select lives_ok(
  $$ insert into public.application_categories (application_id, sectors, segments)
     values ('cf000000-0000-4000-8000-000000000001', '{tourism}', '{b2c}')
     on conflict (application_id) do update
     set application_id = excluded.application_id, sectors = excluded.sectors, segments = excluded.segments $$,
  'a lead changes what a reviewer chose'
);
select is(
  (select set_by from public.application_categories where application_id = 'cf000000-0000-4000-8000-000000000001'),
  'ce000000-0000-4000-8000-000000000003'::uuid, 'and is recorded instead'
);

select pg_temp.act_as('ce000000-0000-4000-8000-000000000001');
select is((select count(*)::int from public.application_categories), 0, 'the applicant sees nothing');
select throws_ok(
  $$ insert into public.application_categories (application_id, sectors)
     values ('cf000000-0000-4000-8000-000000000001', '{food}')
     on conflict (application_id) do update set sectors = excluded.sectors $$,
  '42501', null, 'and cannot sort their own'
);
select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role": "anon"}', true);
select throws_ok($$ select 1 from public.application_categories $$, '42501', null, 'signed out, the table is closed');

select pg_temp.act_as_owner();
update public.application_categories set sectors = '{tourism}';
select is(
  (select array_agg(after ->> 'sectors' order by id) from public.audit_log
   where application_id = 'cf000000-0000-4000-8000-000000000001' and action = 'categories.set'),
  array['["food"]', '["tourism"]'],
  'every change is logged, and saving the same again is not'
);
select is(
  (select before ->> 'sectors' from public.audit_log
   where application_id = 'cf000000-0000-4000-8000-000000000001' and action = 'categories.set'
   order by id desc limit 1),
  '["food"]', 'with what it was before'
);
select lives_ok(
  $$ delete from public.applications where id = 'cf000000-0000-4000-8000-000000000001' $$,
  'deleting an application takes its categories with it'
);

select * from finish();
rollback;
