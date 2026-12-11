-- Local development data only. `supabase db reset` loads this; it is never pushed
-- to a hosted project. Nothing here is a real person, cohort or fact.

-- A local admin. Sign in at /sign-in with admin@rasta.test and open the magic
-- link in the local mail catcher (http://127.0.0.1:54324).
insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  recovery_token,
  email_change_token_new,
  email_change
)
values (
  '00000000-0000-0000-0000-000000000000',
  'a0000000-0000-4000-8000-000000000001',
  'authenticated',
  'authenticated',
  'admin@rasta.test',
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{"full_name": "Local Admin"}',
  now(),
  now(),
  '',
  '',
  '',
  ''
);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at)
values (
  gen_random_uuid(),
  'a0000000-0000-4000-8000-000000000001',
  'a0000000-0000-4000-8000-000000000001',
  '{"sub": "a0000000-0000-4000-8000-000000000001", "email": "admin@rasta.test", "email_verified": true}',
  'email',
  now(),
  now()
);

update public.profiles
set roles = array['admin']::public.app_role[]
where id = 'a0000000-0000-4000-8000-000000000001';

-- An open residency cohort so the residency form has something to choose.
insert into public.cohorts (slug, name, programme, status)
values ('local-test-cohort', 'Local test cohort', 'residency', 'open');
