-- AI Score for local applications, for leads only (28 Dec 2026).
--
-- The AI Score helps leads decide whom to call first. An AI rates five things from
-- 0 to 4 and says why; the app adds the points (lib/admin/ai-score.ts), so the
-- score follows the answers and the formula. It never decides anything.
--
--   - Leads only: reviewers never read it, and nobody on the site can write it.
--     `pnpm ai-scores` loads it with the secret key.
--   - Independent scoring: a lead who is reviewing an application reads its AI
--     Score only after submitting their own review (private.can_see_scores, the
--     same rule as teammates' reviews).
--   - Sent local applications only: a draft can never have one.
--
-- Release order: push this first, then deploy the app.

create table public.application_ai_scores (
  application_id uuid primary key references public.applications (id) on delete cascade,
  proof smallint not null check (proof between 0 and 4),
  founder smallint not null check (founder between 0 and 4),
  offer smallint not null check (offer between 0 and 4),
  fit smallint not null check (fit between 0 and 4),
  growth smallint not null check (growth between 0 and 4),
  confidence text not null check (confidence in ('high', 'medium', 'low')),
  -- Why it got these ratings, what to ask first, and what to check before accepting.
  why text not null check (char_length(why) between 1 and 1000),
  ask text check (char_length(ask) between 1 and 1000),
  verify text check (char_length(verify) between 1 and 1000),
  -- applications.answers_updated_at of the answers the AI read.
  answers_version timestamptz not null,
  rated_at timestamptz not null default now()
);

comment on table public.application_ai_scores is
  'AI ratings of sent local applications, to help leads decide whom to call first. Read by leads only; written only with the secret key (pnpm ai-scores).';

alter table public.application_ai_scores enable row level security;
revoke all on public.application_ai_scores from anon, authenticated;
grant select on public.application_ai_scores to authenticated;

create policy "ai scores: leads read them, after their own review if they have one to do"
on public.application_ai_scores for select to authenticated
using ((select private.is_lead()) and private.can_see_scores(application_id));

create function private.guard_ai_score()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.applications a
    where a.id = new.application_id and a.type = 'local' and a.status <> 'draft'
  ) then
    raise exception 'Only sent local applications can have an AI Score.' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke all on function private.guard_ai_score() from public;

create trigger application_ai_scores_guard
before insert or update on public.application_ai_scores
for each row execute function private.guard_ai_score();
