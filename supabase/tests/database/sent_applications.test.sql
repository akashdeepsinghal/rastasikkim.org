-- Sent applications (migration 20261218085356_lock_sent_applications.sql). Run with `pnpm db:test`.
--
-- The blank "About you" bug: a copy of the form with no answers wrote its empty
-- step over a sent application. These tests send an application, then try every
-- way an applicant could still change it, and check when answers_updated_at moves.
begin;

create extension if not exists pgtap with schema extensions;

select plan(12);

insert into auth.users (instance_id, id, aud, role, email, is_anonymous)
values ('00000000-0000-0000-0000-000000000000', 'ba000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', null, true);

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims',
           json_build_object('sub', uid, 'role', 'authenticated', 'is_anonymous', true)::text, true);
$$;

create function pg_temp.act_as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true),
         set_config('request.jwt.claims', '', true);
$$;

-- An anonymous applicant fills in a draft -------------------------------------------

select pg_temp.act_as('ba000000-0000-4000-8000-000000000001');

insert into public.applications (id, type)
values ('bb000000-0000-4000-8000-000000000001', 'local');

select isnt(
  (select answers_updated_at from public.applications where id = 'bb000000-0000-4000-8000-000000000001'),
  null,
  'a new draft records when its answers were last changed'
);

-- Pretend the draft was started earlier, so a change is easy to see.
select pg_temp.act_as_owner();
update public.applications
set answers_updated_at = now() - interval '1 hour'
where id = 'bb000000-0000-4000-8000-000000000001';
select pg_temp.act_as('ba000000-0000-4000-8000-000000000001');

select is(
  public.save_application_step('bb000000-0000-4000-8000-000000000001', 'you',
    '{"fullName": "Pema", "email": "pema@example.com", "phone": "9000000000", "location": "Gangtok"}') -> 'you' ->> 'fullName',
  'Pema',
  'autosave fills in the draft'
);
select is(
  (select answers_updated_at from public.applications where id = 'bb000000-0000-4000-8000-000000000001'),
  now(),
  'an answer change moves answers_updated_at'
);

update public.applications
set answers_updated_at = '2000-01-01'
where id = 'bb000000-0000-4000-8000-000000000001';
select is(
  (select answers_updated_at from public.applications where id = 'bb000000-0000-4000-8000-000000000001'),
  now(),
  'applicants cannot set answers_updated_at themselves'
);

-- Sending: a status change, not an answer change -------------------------------------

select pg_temp.act_as_owner();
update public.applications
set answers_updated_at = now() - interval '10 minutes'
where id = 'bb000000-0000-4000-8000-000000000001';
select pg_temp.act_as('ba000000-0000-4000-8000-000000000001');

update public.applications
set status = 'submitted', consented_at = now(), applicant_name = 'Pema'
where id = 'bb000000-0000-4000-8000-000000000001';
select is(
  (select status::text from public.applications where id = 'bb000000-0000-4000-8000-000000000001'),
  'submitted',
  'the applicant sends the application'
);
select is(
  (select answers_updated_at < submitted_at from public.applications where id = 'bb000000-0000-4000-8000-000000000001'),
  true,
  'sending does not count as an edit, so it is not "Edited after sending"'
);

-- The bug: a blank copy of the form saves its empty "About you" -------------------------

select is(
  public.save_application_step('bb000000-0000-4000-8000-000000000001', 'you',
    '{"fullName": "", "email": "", "phone": "", "location": "", "linkedin": ""}'),
  null,
  'a blank "About you" from another copy of the form is refused'
);
update public.applications
set answers = jsonb_set(answers, '{you,fullName}', '""'), applicant_name = null, phone = null
where id = 'bb000000-0000-4000-8000-000000000001';

select pg_temp.act_as_owner();
select is(
  (select answers -> 'you' ->> 'fullName' from public.applications where id = 'bb000000-0000-4000-8000-000000000001'),
  'Pema',
  'the sent name is still there'
);
select is(
  (select answers -> 'you' ->> 'email' from public.applications where id = 'bb000000-0000-4000-8000-000000000001'),
  'pema@example.com',
  'the sent email is still there'
);
select is(
  (select applicant_name from public.applications where id = 'bb000000-0000-4000-8000-000000000001'),
  'Pema',
  'the copied name the list searches on is still there'
);
select is(
  (select answers_updated_at < submitted_at from public.applications where id = 'bb000000-0000-4000-8000-000000000001'),
  true,
  'and the application is still not "Edited after sending"'
);

-- Seeds and imports (the service role, the database owner) may set it ------------------

insert into public.applications (id, applicant_id, type, status, consented_at, submitted_at, answers_updated_at)
values ('bb000000-0000-4000-8000-000000000002', 'ba000000-0000-4000-8000-000000000001', 'residency',
        'submitted', '2026-12-14 06:23:00+00', '2026-12-14 06:23:00+00', '2026-12-14 06:20:00+00');
select is(
  (select answers_updated_at from public.applications where id = 'bb000000-0000-4000-8000-000000000002'),
  '2026-12-14 06:20:00+00'::timestamptz,
  'the database owner can set answers_updated_at when importing'
);

select * from finish();
rollback;
