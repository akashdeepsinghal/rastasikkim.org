-- Autosave: merge one step's answers into an application in a single statement,
-- so two saves in flight cannot overwrite each other's steps.
--
-- Security invoker: row-level security applies as usual, so it only touches the
-- caller's own application while it is a draft or submitted. Returns the merged
-- answers, or null when nothing was updated (not yours, or locked for review).
-- The server validates p_values against the form's schema before calling this.

create function public.save_application_step(
  p_application_id uuid,
  p_step text,
  p_values jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  merged jsonb;
begin
  if p_step !~ '^[a-z][a-zA-Z0-9]{0,40}$' then
    raise exception 'Invalid step id.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_values) <> 'object' then
    raise exception 'Step values must be a JSON object.' using errcode = '22023';
  end if;

  update public.applications
  set answers = answers || jsonb_build_object(p_step, p_values)
  where id = p_application_id
  returning answers into merged;

  return merged;
end;
$$;

revoke all on function public.save_application_step(uuid, text, jsonb) from public, anon;
grant execute on function public.save_application_step(uuid, text, jsonb) to authenticated;
