-- Open reviews and team notes (28 Dec 2026, at the team's request).
--
-- Reviews: anyone on the review team may review any sent application. Nobody is
-- assigned first, and one review is enough; more are welcome.
--   - A reviewer still reads teammates' reviews only after submitting their own.
--   - A lead reads every review at once, since one review can now settle a decision.
--     (Before, a lead assigned to an application had to review it first.)
--   - "I know this founder" stays: whoever steps aside cannot review it, nor read
--     its reviews. No assignment is needed first.
--   - review_assignments now only records who stepped aside. Old assignments stay as
--     history and change nothing.
--
-- Notes: everyone on the team can add any number of notes to an application they can
-- open (leads: drafts too), and reads everyone's. People delete only their own.
--
-- Release order: push this first, then deploy the app. The app before this change
-- keeps working on it.

-- ---------------------------------------------------------------------------
-- Who may review
-- ---------------------------------------------------------------------------

create function private.can_review(p_application_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    private.is_team()
    and exists (
      select 1 from public.applications a
      where a.id = p_application_id and a.status <> 'draft'
    )
    and not exists (
      select 1 from public.review_assignments ra
      where ra.application_id = p_application_id
        and ra.reviewer_id = (select auth.uid())
        and ra.stepped_aside_at is not null
    );
$$;

revoke all on function private.can_review(uuid) from public;
grant execute on function private.can_review(uuid) to authenticated, service_role;

drop policy "reviews: assigned reviewers write their own" on public.application_reviews;
drop policy "reviews: edit your own while assigned" on public.application_reviews;

create policy "reviews: team writes their own on sent applications"
on public.application_reviews for insert to authenticated
with check (reviewer_id = (select auth.uid()) and private.can_review(application_id));

create policy "reviews: team edits their own"
on public.application_reviews for update to authenticated
using ((select private.is_team()) and reviewer_id = (select auth.uid()))
with check (reviewer_id = (select auth.uid()) and private.can_review(application_id));

drop function private.is_assigned(uuid);

-- ---------------------------------------------------------------------------
-- Who may read the team's reviews and score
-- ---------------------------------------------------------------------------

create or replace function private.can_see_scores(p_application_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1 from public.application_reviews r
      where r.application_id = p_application_id
        and r.reviewer_id = (select auth.uid())
        and r.submitted_at is not null
    )
    or (
      private.is_lead()
      and not exists (
        select 1 from public.review_assignments ra
        where ra.application_id = p_application_id
          and ra.reviewer_id = (select auth.uid())
          and ra.stepped_aside_at is not null
      )
    );
$$;

-- ---------------------------------------------------------------------------
-- Stepping aside, without being assigned first
-- ---------------------------------------------------------------------------

comment on table public.review_assignments is
  'Who stepped aside from an application because they know the founder. They cannot review it. Rows without stepped_aside_at are assignments from before 28 Dec 2026, kept as history.';

create policy "assignments: team members step aside"
on public.review_assignments for insert to authenticated
with check (
  reviewer_id = (select auth.uid())
  and stepped_aside_at is not null
  and private.can_review(application_id)
  and not exists (
    select 1 from public.application_reviews r
    where r.application_id = review_assignments.application_id
      and r.reviewer_id = (select auth.uid())
      and r.submitted_at is not null
  )
);

-- The time is the server's here too.
drop trigger review_assignments_step_aside on public.review_assignments;
create trigger review_assignments_step_aside
before insert or update on public.review_assignments
for each row execute function private.stamp_step_aside();

-- ---------------------------------------------------------------------------
-- Notes
-- ---------------------------------------------------------------------------

create table public.application_notes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  body text not null check (nullif(btrim(body), '') is not null and char_length(body) <= 5000),
  created_at timestamptz not null default now()
);

comment on table public.application_notes is
  'What the review team knows about an application: calls, visits, context. Read by the whole team, never by applicants.';

create index application_notes_application_idx
on public.application_notes (application_id, created_at desc);

alter table public.application_notes enable row level security;
revoke all on public.application_notes from anon, authenticated;
-- The author and the time are always the database's defaults, so nobody can set them.
grant select, delete on public.application_notes to authenticated;
grant insert (application_id, body) on public.application_notes to authenticated;

-- The applications subquery runs under the caller's own policies: reviewers reach
-- sent applications, leads reach drafts as well.
create policy "notes: team reads those on applications they can open"
on public.application_notes for select to authenticated
using (
  (select private.is_team())
  and exists (select 1 from public.applications a where a.id = application_id)
);

create policy "notes: team adds to applications they can open"
on public.application_notes for insert to authenticated
with check (
  (select private.is_team())
  and author_id = (select auth.uid())
  and exists (select 1 from public.applications a where a.id = application_id)
);

create policy "notes: delete your own"
on public.application_notes for delete to authenticated
using ((select private.is_team()) and author_id = (select auth.uid()));

-- The audit log: who added or deleted a note, and when. Never what it said, so a
-- deleted note is really gone.
create function private.write_note_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_log (actor_id, application_id, action)
    values ((select auth.uid()), new.application_id, 'note.added');
  elsif exists (select 1 from public.applications a where a.id = old.application_id) then
    -- (Not when the whole application is being deleted.)
    insert into public.audit_log (actor_id, application_id, action)
    values ((select auth.uid()), old.application_id, 'note.deleted');
  end if;
  return null;
end;
$$;

revoke all on function private.write_note_audit() from public;

create trigger application_notes_audit
after insert or delete on public.application_notes
for each row execute function private.write_note_audit();
