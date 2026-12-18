-- Scoring and independent reviews (docs/admin-handoff.md, "Scoring").
--
--   - Only reviewers assigned to an application (and not stepped aside) write a
--     review of it. Drafts save as they go; submitting sets submitted_at.
--   - Independent scoring: a teammate's review (scores and note) can be read only
--     once you have submitted your own review of that application, or as a lead
--     who is not reviewing it. The same rule (private.can_see_scores) already hides
--     the application score in the list, so no page, API call or sort reveals it.
--   - A submitted review stays submitted; its time is the server's. Reviews lock
--     once results are released.
--   - A reviewer can step aside from their own assignment before scoring it.
--   - The audit log records when a review is submitted, changed or removed, never
--     its scores or note: leads who review must not read a teammate's score there.

-- ---------------------------------------------------------------------------
-- Is the caller an active reviewer of this application?
-- ---------------------------------------------------------------------------

create function private.is_assigned(p_application_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.review_assignments ra
    where ra.application_id = p_application_id
      and ra.reviewer_id = (select auth.uid())
      and ra.stepped_aside_at is null
  );
$$;

revoke all on function private.is_assigned(uuid) from public;
grant execute on function private.is_assigned(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Reviews
-- ---------------------------------------------------------------------------

drop policy "reviews: team reads their own" on public.application_reviews;
drop policy "reviews: team writes their own on sent applications" on public.application_reviews;
drop policy "reviews: team edits their own" on public.application_reviews;
drop policy "reviews: team deletes their own" on public.application_reviews;

create policy "reviews: read your own"
on public.application_reviews for select to authenticated
using ((select private.is_team()) and reviewer_id = (select auth.uid()));

create policy "reviews: read the team's once you may see scores"
on public.application_reviews for select to authenticated
using ((select private.is_team()) and private.can_see_scores(application_id));

create policy "reviews: assigned reviewers write their own"
on public.application_reviews for insert to authenticated
with check (
  (select private.is_team())
  and reviewer_id = (select auth.uid())
  and private.is_assigned(application_id)
);

create policy "reviews: edit your own while assigned"
on public.application_reviews for update to authenticated
using ((select private.is_team()) and reviewer_id = (select auth.uid()))
with check (
  (select private.is_team())
  and reviewer_id = (select auth.uid())
  and private.is_assigned(application_id)
);

create policy "reviews: delete your own draft"
on public.application_reviews for delete to authenticated
using (reviewer_id = (select auth.uid()) and submitted_at is null);

create function private.guard_review()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if exists (
    select 1 from public.application_decisions d
    where d.application_id = new.application_id and d.released_at is not null
  ) then
    raise exception 'Results have been released, so reviews are locked.' using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    if new.submitted_at is not null then
      new.submitted_at := now();
    end if;
    return new;
  end if;

  -- Who and what a review is about never changes.
  new.application_id := old.application_id;
  new.reviewer_id := old.reviewer_id;
  new.created_at := old.created_at;

  if old.submitted_at is not null and new.submitted_at is null then
    -- A submitted review stays submitted.
    new.submitted_at := old.submitted_at;
  elsif new.submitted_at is not null and (
    old.submitted_at is null
    or (new.founder, new.business, new.fit, new.recommendation, new.notes)
       is distinct from (old.founder, old.business, old.fit, old.recommendation, old.notes)
  ) then
    -- Submitted, or changed after submitting: the server's time.
    new.submitted_at := now();
  else
    new.submitted_at := old.submitted_at;
  end if;
  return new;
end;
$$;

create trigger application_reviews_guard
before insert or update on public.application_reviews
for each row execute function private.guard_review();

-- The audit log: when a review is submitted, changed or removed. No scores, no note.
create function private.write_review_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  action text;
begin
  if tg_op = 'DELETE' then
    if old.submitted_at is null then return null; end if;
    action := 'review.removed';
  elsif tg_op = 'INSERT' then
    if new.submitted_at is null then return null; end if;  -- a draft
    action := 'review.submitted';
  elsif old.submitted_at is null then
    if new.submitted_at is null then return null; end if;  -- still a draft
    action := 'review.submitted';
  elsif new.submitted_at is distinct from old.submitted_at then
    action := 'review.changed';
  else
    return null;
  end if;

  insert into public.audit_log (actor_id, application_id, action, before, after)
  values (
    (select auth.uid()),
    coalesce(new.application_id, old.application_id),
    action,
    null,
    jsonb_build_object('reviewer_id', coalesce(new.reviewer_id, old.reviewer_id))
  );
  return null;
end;
$$;

revoke all on function private.write_review_audit() from public;

create trigger application_reviews_audit
after insert or update or delete on public.application_reviews
for each row execute function private.write_review_audit();

-- ---------------------------------------------------------------------------
-- Stepping aside: a reviewer who knows the founder leaves the assignment, with a
-- reason, before scoring it. The row stays, so they cannot be assigned again.
-- ---------------------------------------------------------------------------

grant update (stepped_aside_at, stepped_aside_reason) on public.review_assignments to authenticated;

create policy "assignments: reviewers step aside from their own"
on public.review_assignments for update to authenticated
using (
  reviewer_id = (select auth.uid())
  and stepped_aside_at is null
  and not exists (
    select 1 from public.application_reviews r
    where r.application_id = review_assignments.application_id
      and r.reviewer_id = (select auth.uid())
      and r.submitted_at is not null
  )
)
with check (reviewer_id = (select auth.uid()) and stepped_aside_at is not null);

create function private.stamp_step_aside()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') and new.stepped_aside_at is not null then
    new.stepped_aside_at := now();
  end if;
  return new;
end;
$$;

create trigger review_assignments_step_aside
before update on public.review_assignments
for each row execute function private.stamp_step_aside();
