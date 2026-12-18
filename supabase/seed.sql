-- Local development data only. `supabase db reset` loads this; it is never pushed
-- to a hosted project. Nothing here is a real person, cohort or fact.

-- The local review team: a lead and a reviewer. Sign in at /admin with either
-- email and read the 6-digit code in the local mail catcher (http://127.0.0.1:54324).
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
values
  (
    '00000000-0000-0000-0000-000000000000',
    'a0000000-0000-4000-8000-000000000001',
    'authenticated',
    'authenticated',
    'lead@rasta.test',
    now(),
    '{"provider": "email", "providers": ["email"]}',
    '{"full_name": "Local Lead"}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a0000000-0000-4000-8000-000000000002',
    'authenticated',
    'authenticated',
    'reviewer@rasta.test',
    now(),
    '{"provider": "email", "providers": ["email"]}',
    '{"full_name": "Local Reviewer"}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

insert into auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at)
values
  (
    gen_random_uuid(),
    'a0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000001',
    '{"sub": "a0000000-0000-4000-8000-000000000001", "email": "lead@rasta.test", "email_verified": true}',
    'email',
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    'a0000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000002',
    '{"sub": "a0000000-0000-4000-8000-000000000002", "email": "reviewer@rasta.test", "email_verified": true}',
    'email',
    now(),
    now()
  );

update public.profiles
set roles = array['lead']::public.app_role[]
where id = 'a0000000-0000-4000-8000-000000000001';

update public.profiles
set roles = array['reviewer']::public.app_role[]
where id = 'a0000000-0000-4000-8000-000000000002';

-- An open residency cohort so the residency form has something to choose.
insert into public.cohorts (slug, name, programme, status)
values ('local-test-cohort', 'Local test cohort', 'residency', 'open');
