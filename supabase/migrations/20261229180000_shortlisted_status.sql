-- A Shortlisted status, between Interview and Accepted (29 Dec 2026, at the team's request).
--
-- It is a step on the way, not a result: founders never see it, and results cannot be
-- released while anyone is still Shortlisted.
--
-- Release order: push this first, then deploy the app. The app before this change
-- keeps working on it.

alter type public.decision_status add value 'shortlisted' before 'accepted';

-- As in 20261218135741_admin_release.sql; only the undecided count now includes Shortlisted.
create or replace function public.admin_release_results(p_type public.application_type)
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
    and coalesce(d.status, 'in_review') in ('in_review', 'interview', 'shortlisted');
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
