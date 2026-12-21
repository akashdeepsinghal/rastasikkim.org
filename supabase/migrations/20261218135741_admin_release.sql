-- Releasing results (docs/admin-handoff.md, "Decisions and results").
--
-- One call, admin_release_results, by a lead:
--   - refuses while anything is In review or Interview (no decision yet counts as In review);
--   - locks every decision (released_at);
--   - updates what applicants see (applications.status: accepted, waitlisted or
--     declined, shown on /apply/status as "Decision made"); a duplicate shows the
--     outcome of the application that was kept;
--   - queues one result email per application, never for a duplicate.
-- Calling it again queues nothing twice. Emails are sent by the server, which claims
-- each one before sending and marks it after, so retrying sends only what has not
-- gone out; each email also carries an idempotency key for the provider.

create table public.result_batches (
  id uuid primary key default gen_random_uuid(),
  programme public.application_type not null,
  released_by uuid default auth.uid() references public.profiles (id) on delete set null,
  released_at timestamptz not null default now(),
  counts jsonb not null default '{}'::jsonb
);

create type public.result_email_state as enum ('pending', 'sending', 'sent', 'failed', 'no_email');

create table public.result_emails (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.result_batches (id) on delete cascade,
  application_id uuid not null unique references public.applications (id) on delete cascade,
  outcome public.decision_status not null check (outcome in ('accepted', 'waitlisted', 'declined')),
  to_email text,
  name text,
  business text,
  state public.result_email_state not null default 'pending',
  attempts integer not null default 0,
  claimed_at timestamptz,
  sent_at timestamptz,
  provider_id text,
  last_error text check (char_length(last_error) <= 500),
  created_at timestamptz not null default now()
);

comment on table public.result_emails is
  'One result email per application (never for a duplicate). The application_id is unique, so a founder is emailed once however often release runs.';

create index result_emails_batch_idx on public.result_emails (batch_id, state);

alter table public.result_batches enable row level security;
alter table public.result_emails enable row level security;
revoke all on public.result_batches from anon, authenticated;
revoke all on public.result_emails from anon, authenticated;
grant select on public.result_batches, public.result_emails to authenticated;

create policy "results: leads read batches"
on public.result_batches for select to authenticated
using ((select private.is_lead()));

create policy "results: leads read emails"
on public.result_emails for select to authenticated
using ((select private.is_lead()));

-- ---------------------------------------------------------------------------
-- Release
-- ---------------------------------------------------------------------------

create function public.admin_release_results(p_type public.application_type)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  undecided integer;
  batch uuid;
begin
  if not private.is_lead() then
    raise exception 'Only RASTA leads can release results.' using errcode = '42501';
  end if;

  -- One release at a time.
  perform pg_advisory_xact_lock(hashtext('admin_release_results:' || p_type::text));

  select count(*) into undecided
  from public.applications a
  left join public.application_decisions d on d.application_id = a.id
  where a.type = p_type
    and a.status <> 'draft'
    and coalesce(d.status, 'in_review') in ('in_review', 'interview');
  if undecided > 0 then
    raise exception '%', case
        when undecided = 1 then '1 application still needs a decision.'
        else undecided || ' applications still need a decision.'
      end
      using errcode = 'P0001';
  end if;

  -- Applications decided but not yet released.
  if not exists (
    select 1 from public.application_decisions d
    join public.applications a on a.id = d.application_id
    where a.type = p_type and d.released_at is null
  ) then
    -- Already released: hand back the latest batch, so emails can be retried.
    select id into batch from public.result_batches
    where programme = p_type order by released_at desc limit 1;
    return batch;
  end if;

  insert into public.result_batches (programme, released_by, counts)
  select p_type, (select auth.uid()), jsonb_object_agg(status, n)
  from (
    select d.status::text as status, count(*) as n
    from public.application_decisions d
    join public.applications a on a.id = d.application_id
    where a.type = p_type and d.released_at is null
    group by d.status
  ) c
  returning id into batch;

  -- What applicants see: their outcome; a duplicate takes the kept application's
  -- (all three read "Decision made" on /apply/status).
  update public.applications a
  set status = (
    case
      when d.status <> 'duplicate' then d.status
      when kept.status in ('accepted', 'waitlisted', 'declined') then kept.status
      else 'declined'
    end
  )::text::public.application_status
  from public.application_decisions d
  left join public.application_decisions kept on kept.application_id = d.duplicate_of
  where d.application_id = a.id and a.type = p_type and d.released_at is null;

  -- One email per application, never for a duplicate: to the address in the form,
  -- else the one they signed in with. Without either it is recorded as no_email,
  -- so the team knows to call.
  insert into public.result_emails (batch_id, application_id, outcome, to_email, name, business, state)
  select batch, x.id, x.status, x.email, x.name, x.business,
    case when x.email is null then 'no_email' else 'pending' end::public.result_email_state
  from (
    select
      a.id,
      d.status,
      coalesce(nullif(btrim(a.answers #>> '{you,email}'), ''), nullif(btrim(p.email), '')) as email,
      coalesce(
        nullif(btrim(a.answers #>> '{you,fullName}'), ''),
        nullif(btrim(a.answers #>> '{founders,fullName}'), ''),
        nullif(btrim(a.applicant_name), '')
      ) as name,
      coalesce(
        nullif(btrim(a.answers #>> '{business,businessName}'), ''),
        nullif(btrim(a.answers #>> '{startup,startupName}'), ''),
        nullif(btrim(a.organisation_name), '')
      ) as business
    from public.application_decisions d
    join public.applications a on a.id = d.application_id
    left join public.profiles p on p.id = a.applicant_id
    where a.type = p_type and d.released_at is null and d.status in ('accepted', 'waitlisted', 'declined')
  ) x
  on conflict (application_id) do nothing;

  -- Lock every decision.
  update public.application_decisions d
  set released_at = now()
  from public.applications a
  where a.id = d.application_id and a.type = p_type and d.released_at is null;

  return batch;
end;
$$;

revoke all on function public.admin_release_results(public.application_type) from public, anon;
grant execute on function public.admin_release_results(public.application_type) to authenticated;

-- ---------------------------------------------------------------------------
-- Sending: claim, then mark. A claim is taken back after ten minutes (a crash
-- mid-send), and the provider's idempotency key stops that resend landing twice.
-- ---------------------------------------------------------------------------

-- p_retry_failed: also take emails that failed before (the "Send the rest" button).
create function public.admin_claim_result_emails(
  p_batch uuid,
  p_limit integer default 50,
  p_retry_failed boolean default false
)
returns table (id uuid, application_id uuid, outcome public.decision_status, to_email text, name text, business text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_lead() then
    raise exception 'Only RASTA leads can send results.' using errcode = '42501';
  end if;

  return query
  update public.result_emails r
  set state = 'sending', attempts = r.attempts + 1, claimed_at = now()
  where r.id in (
    select e.id from public.result_emails e
    where e.batch_id = p_batch
      and (
        e.state = 'pending'
        or (p_retry_failed and e.state = 'failed')
        or (e.state = 'sending' and e.claimed_at < now() - interval '10 minutes')
      )
    order by e.created_at
    limit greatest(1, least(p_limit, 200))
    for update skip locked
  )
  returning r.id, r.application_id, r.outcome, r.to_email, r.name, r.business;
end;
$$;

create function public.admin_mark_result_email(
  p_id uuid,
  p_sent boolean,
  p_provider_id text default null,
  p_error text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_lead() then
    raise exception 'Only RASTA leads can send results.' using errcode = '42501';
  end if;

  update public.result_emails
  set state = case when p_sent then 'sent' else 'failed' end::public.result_email_state,
      sent_at = case when p_sent then now() else sent_at end,
      provider_id = coalesce(p_provider_id, provider_id),
      last_error = case when p_sent then null else left(p_error, 500) end
  where id = p_id and state = 'sending';
end;
$$;

-- History: each application's log says when its result went out, or did not.
-- Never the address.
create function private.write_result_email_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.state in ('sent', 'failed', 'no_email')
    and (tg_op = 'INSERT' or new.state is distinct from old.state) then
    insert into public.audit_log (actor_id, application_id, action, before, after)
    values (
      (select auth.uid()),
      new.application_id,
      'result_email.' || new.state::text,
      null,
      jsonb_build_object('outcome', new.outcome, 'attempts', new.attempts)
    );
  end if;
  return null;
end;
$$;

revoke all on function private.write_result_email_audit() from public;

create trigger result_emails_audit
after insert or update on public.result_emails
for each row execute function private.write_result_email_audit();

revoke all on function public.admin_claim_result_emails(uuid, integer, boolean) from public, anon;
revoke all on function public.admin_mark_result_email(uuid, boolean, text, text) from public, anon;
grant execute on function public.admin_claim_result_emails(uuid, integer, boolean) to authenticated;
grant execute on function public.admin_mark_result_email(uuid, boolean, text, text) to authenticated;
