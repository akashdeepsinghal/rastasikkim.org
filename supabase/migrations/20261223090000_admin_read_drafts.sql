-- Leads read draft applications (23 Dec 2026).
--
-- Until now a draft reached leads only as contact details and progress, through
-- admin_unfinished_applications(). Leads may now open a draft like any other
-- application, so they read the row itself and that function goes.
--
-- What stays the same: reviewers read sent applications only, and nobody on the
-- team can change, assign, review or decide on a draft.
--
-- Release order: deploy the app first, then push this. The app before this change
-- calls the dropped function; the app after it shows no drafts until this runs.

create policy "applications: leads read drafts"
on public.applications for select to authenticated
using ((select private.is_lead()) and status = 'draft');

drop function public.admin_unfinished_applications(public.application_type);
