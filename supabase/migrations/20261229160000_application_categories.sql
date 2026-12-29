-- What each business does, and who it sells to (29 Dec 2026, at the team's request).
--
-- Founders were never asked, so the team sorts applications itself. The founder's
-- answers are not touched.
--
--   sectors    what it does ("food", "tourism"): one is best, three at most
--   segments   who it sells to ("d2c", "b2b"): any that apply
--
-- The choices live in the app (lib/admin/categories.ts), so renaming one or adding one
-- needs no migration. An application with no row, or an empty list, is not sorted yet.
--
-- Release order: push this first, then deploy the app. The app before this change
-- keeps working on it.

create table public.application_categories (
  application_id uuid primary key references public.applications (id) on delete cascade,
  sectors text[] not null default '{}',
  segments text[] not null default '{}',
  set_by uuid default auth.uid() references public.profiles (id) on delete set null,
  set_at timestamptz not null default now(),
  constraint application_categories_sectors_check
    check (cardinality(sectors) <= 3 and array_position(sectors, null) is null),
  constraint application_categories_segments_check
    check (cardinality(segments) <= 4 and array_position(segments, null) is null)
);

comment on table public.application_categories is
  'What each business does and who it sells to, as sorted by the team. Read and set by the review team on sent applications, never seen by applicants, and no part of any score.';

alter table public.application_categories enable row level security;
revoke all on public.application_categories from anon, authenticated;
-- Who set them, and when, are always the database's.
grant select on public.application_categories to authenticated;
grant insert (application_id, sectors, segments), update (application_id, sectors, segments)
on public.application_categories to authenticated;

create policy "categories: team reads"
on public.application_categories for select to authenticated
using ((select private.is_team()));

create policy "categories: team sorts sent applications"
on public.application_categories for insert to authenticated
with check (
  (select private.is_team())
  and exists (
    select 1 from public.applications a
    where a.id = application_id and a.status <> 'draft'
  )
);

create policy "categories: team changes them"
on public.application_categories for update to authenticated
using ((select private.is_team()))
with check (
  (select private.is_team())
  and exists (
    select 1 from public.applications a
    where a.id = application_id and a.status <> 'draft'
  )
);

create function private.stamp_categories()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.set_by := (select auth.uid());
  new.set_at := now();
  return new;
end;
$$;

revoke all on function private.stamp_categories() from public;

-- Only when the categories change, so clearing set_by (that person's account was
-- deleted) is left alone.
create trigger application_categories_stamp
before update of sectors, segments on public.application_categories
for each row execute function private.stamp_categories();

create function private.write_categories_audit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT'
    or new.sectors is distinct from old.sectors
    or new.segments is distinct from old.segments
  then
    insert into public.audit_log (actor_id, application_id, action, before, after)
    values (
      (select auth.uid()), new.application_id, 'categories.set',
      case when tg_op = 'UPDATE'
        then jsonb_build_object('sectors', old.sectors, 'segments', old.segments) end,
      jsonb_build_object('sectors', new.sectors, 'segments', new.segments)
    );
  end if;
  return null;
end;
$$;

revoke all on function private.write_categories_audit() from public;

create trigger application_categories_audit
after insert or update on public.application_categories
for each row execute function private.write_categories_audit();
