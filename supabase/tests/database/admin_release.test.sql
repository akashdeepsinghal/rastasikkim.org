-- Releasing results (migration 20261218135741_admin_release.sql). Run with `pnpm db:test`.
--
-- Release is blocked while anything is In review, Interview or Shortlisted; it locks decisions,
-- updates what applicants see and queues one email per founder, never two, however
-- often it runs. Uses the `host` type so the local sample data does not block it.
begin;

create extension if not exists pgtap with schema extensions;

select plan(36);

-- Start from no homestay applications (rolled back at the end).
delete from public.applications where type = 'host';

-- A1 to A4: applicants (A4 has no email anywhere). R: reviewer. L: lead.
insert into auth.users (instance_id, id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-000000000000', 'ea000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'a1@release-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ea000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'a2@release-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ea000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', null, '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ea000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'r@release-test.local', '{}'),
  ('00000000-0000-0000-0000-000000000000', 'ea000000-0000-4000-8000-000000000006', 'authenticated', 'authenticated', 'l@release-test.local', '{}');

update public.profiles set roles = array['reviewer']::public.app_role[]
where id = 'ea000000-0000-4000-8000-000000000005';
update public.profiles set roles = array['lead']::public.app_role[]
where id = 'ea000000-0000-4000-8000-000000000006';

-- H1: A1, email in the form. H2: A2, email only from sign-in. H3: A1 again (a
-- duplicate of H1). H4: A4, no email at all.
insert into public.applications (id, applicant_id, type, status, answers, consented_at, submitted_at)
values
  ('eb000000-0000-4000-8000-000000000001', 'ea000000-0000-4000-8000-000000000001', 'host', 'submitted',
   '{"you": {"fullName": "Asha One", "email": "asha@release-test.local"}, "business": {"businessName": "One Stay"}}', now(), now()),
  ('eb000000-0000-4000-8000-000000000002', 'ea000000-0000-4000-8000-000000000002', 'host', 'submitted',
   '{"you": {"fullName": "Bina Two"}}', now(), now()),
  ('eb000000-0000-4000-8000-000000000003', 'ea000000-0000-4000-8000-000000000001', 'host', 'submitted',
   '{"you": {"fullName": "Asha One", "email": "asha@release-test.local"}}', now(), now()),
  ('eb000000-0000-4000-8000-000000000004', 'ea000000-0000-4000-8000-000000000004', 'host', 'submitted',
   '{"you": {"fullName": "Chetan Four"}}', now(), now());

create function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

create function pg_temp.act_as_owner() returns void language sql as $$
  select set_config('role', 'postgres', true),
         set_config('request.jwt.claims', '', true);
$$;

create function pg_temp.emails() returns int language sql as $$
  select count(*)::int from public.result_emails e
  join public.applications a on a.id = e.application_id where a.type = 'host';
$$;

create function pg_temp.claim(retry boolean default false) returns int language sql as $$
  select count(*)::int from public.admin_claim_result_emails(
    (select id from public.result_batches where programme = 'host'), 10, retry);
$$;

create function pg_temp.email_id(app uuid) returns uuid language sql as $$
  select id from public.result_emails where application_id = app;
$$;

-- Who may release ---------------------------------------------------------------------

select pg_temp.act_as('ea000000-0000-4000-8000-000000000005');
select throws_ok($$ select public.admin_release_results('host') $$, '42501', null,
  'a reviewer cannot release results');
select throws_ok(
  $$ select * from public.admin_claim_result_emails(gen_random_uuid(), 10, false) $$, '42501', null,
  'a reviewer cannot take result emails to send');

select pg_temp.act_as('ea000000-0000-4000-8000-000000000001');
select throws_ok($$ select public.admin_release_results('host') $$, '42501', null,
  'an applicant cannot release results');

select pg_temp.act_as_owner();
set local role anon;
select throws_ok($$ select public.admin_release_results('host') $$, '42501', null,
  'a signed-out visitor cannot release results');
reset role;

-- Blocked while anything is undecided ------------------------------------------------

select pg_temp.act_as('ea000000-0000-4000-8000-000000000006');
insert into public.application_decisions (application_id, status)
values ('eb000000-0000-4000-8000-000000000001', 'accepted'),
       ('eb000000-0000-4000-8000-000000000004', 'waitlisted');
insert into public.application_decisions (application_id, status, duplicate_of)
values ('eb000000-0000-4000-8000-000000000003', 'duplicate', 'eb000000-0000-4000-8000-000000000001');

select throws_ok($$ select public.admin_release_results('host') $$, 'P0001',
  '1 application still needs a decision.', 'release is blocked while an application has no decision');

insert into public.application_decisions (application_id, status)
values ('eb000000-0000-4000-8000-000000000002', 'interview');
select throws_ok($$ select public.admin_release_results('host') $$, 'P0001',
  '1 application still needs a decision.', 'release is blocked while an application is at Interview');

update public.application_decisions set status = 'shortlisted'
where application_id = 'eb000000-0000-4000-8000-000000000002';
select throws_ok($$ select public.admin_release_results('host') $$, 'P0001',
  '1 application still needs a decision.', 'release is blocked while an application is Shortlisted');

update public.application_decisions set status = 'in_review'
where application_id = 'eb000000-0000-4000-8000-000000000002';
select throws_ok($$ select public.admin_release_results('host') $$, 'P0001',
  '1 application still needs a decision.', 'release is blocked while an application is In review');

select is(
  (select count(*)::int from public.applications where type = 'host' and status <> 'submitted'),
  0, 'a blocked release changes nothing applicants see');
select is(pg_temp.emails(), 0, 'a blocked release queues no email');

-- Release ---------------------------------------------------------------------------

update public.application_decisions set status = 'declined'
where application_id = 'eb000000-0000-4000-8000-000000000002';
select isnt(public.admin_release_results('host'), null, 'once all are decided, a lead releases');

select is(pg_temp.emails(), 3, 'one email per founder: three, none for the duplicate');
select is(
  (select count(*)::int from public.result_emails where application_id = 'eb000000-0000-4000-8000-000000000003'),
  0, 'the duplicate gets no email');
select is(
  (select to_email from public.result_emails where application_id = 'eb000000-0000-4000-8000-000000000001'),
  'asha@release-test.local', 'the email goes to the address in the form');
select is(
  (select to_email from public.result_emails where application_id = 'eb000000-0000-4000-8000-000000000002'),
  'a2@release-test.local', 'without one in the form, to the sign-in address');
select is(
  (select state::text from public.result_emails where application_id = 'eb000000-0000-4000-8000-000000000004'),
  'no_email', 'a founder with no address is recorded, so the team can call');

select results_eq(
  $$ select status::text from public.applications where type = 'host' order by id $$,
  $$ values ('accepted'), ('declined'), ('accepted'), ('waitlisted') $$,
  'applicants'' status now shows their outcome; the duplicate shows the kept application''s');
select is(
  (select count(*)::int from public.application_decisions d
   join public.applications a on a.id = d.application_id
   where a.type = 'host' and d.released_at is null),
  0, 'every decision is locked');
select throws_ok(
  $$ update public.application_decisions set status = 'accepted'
     where application_id = 'eb000000-0000-4000-8000-000000000002' $$,
  '42501', null, 'a lead cannot change a released decision');

-- Retrying release ------------------------------------------------------------------

select is(public.admin_release_results('host'),
  (select id from public.result_batches where programme = 'host'),
  'releasing again hands back the same batch');
select is(pg_temp.emails(), 3, 'releasing again queues no second email');
select is((select count(*)::int from public.result_batches where programme = 'host'), 1,
  'and makes no second batch');

-- Sending: each email is handed out once ------------------------------------------

select is(pg_temp.claim(), 2, 'the sender takes the two emails with an address');
select is(pg_temp.claim(), 0, 'a second sender at the same time gets none of them');

select public.admin_mark_result_email(pg_temp.email_id('eb000000-0000-4000-8000-000000000001'), true, 'provider-1');
select public.admin_mark_result_email(pg_temp.email_id('eb000000-0000-4000-8000-000000000002'), false, null, 'Timed out');

select is(pg_temp.claim(), 0, 'a sent email is never taken again, and a failed one only on retry');
select is(pg_temp.claim(true), 1, 'retrying takes only the failed email');
select public.admin_mark_result_email(pg_temp.email_id('eb000000-0000-4000-8000-000000000002'), true, 'provider-2');
select is(pg_temp.claim(true), 0, 'once all have gone, retrying sends nothing');

select public.admin_mark_result_email(pg_temp.email_id('eb000000-0000-4000-8000-000000000001'), false, null, 'late');
select is(
  (select state::text from public.result_emails where application_id = 'eb000000-0000-4000-8000-000000000001'),
  'sent', 'a late failure report cannot turn a sent email back into one to resend');

-- A sender that stopped mid-way: its claim is taken back after ten minutes.
select pg_temp.act_as_owner();
update public.result_emails set state = 'sending', claimed_at = now() - interval '11 minutes'
where application_id = 'eb000000-0000-4000-8000-000000000002';
select pg_temp.act_as('ea000000-0000-4000-8000-000000000006');
select is(pg_temp.claim(), 1, 'an email whose sender stopped is taken back after ten minutes');
select is(
  (select attempts from public.result_emails where application_id = 'eb000000-0000-4000-8000-000000000002'),
  3, 'each attempt is counted (the provider key stops a repeat reaching the founder)');

-- History and privacy ---------------------------------------------------------------

select is(
  (select count(*)::int from public.audit_log
   where application_id = 'eb000000-0000-4000-8000-000000000001' and action = 'result_email.sent'),
  1, 'the history says when the result email went');
select is(
  (select count(*)::int from public.audit_log
   where application_id in (select id from public.applications where type = 'host')
     and (coalesce(after::text, '') like '%@%' and action like 'result_email.%')),
  0, 'the history never holds the address');

select pg_temp.act_as('ea000000-0000-4000-8000-000000000005');
select is(pg_temp.emails(), 0, 'reviewers cannot read result emails');
select is((select count(*)::int from public.result_batches), 0, 'or releases');

select pg_temp.act_as('ea000000-0000-4000-8000-000000000001');
select is(pg_temp.emails(), 0, 'applicants cannot read result emails');
select is(
  (select status::text from public.applications where id = 'eb000000-0000-4000-8000-000000000001'),
  'accepted', 'an applicant reads their own outcome (shown as "Decision made")');

select * from finish();
rollback;
