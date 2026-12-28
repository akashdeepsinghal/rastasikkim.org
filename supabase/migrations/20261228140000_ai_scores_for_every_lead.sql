-- Leads read every AI Score at once (28 Dec 2026, at the team's request).
--
-- Until now a lead reviewing an application read its AI Score only after submitting
-- their own review. The score is for choosing whom to call first, so leads need all
-- of them from the start. Reviewers still read none, and teammates' reviews still
-- stay hidden until your own is in (private.can_see_scores is unchanged).
--
-- Release order: push this first, then deploy the app.

drop policy "ai scores: leads read them, after their own review if they have one to do"
on public.application_ai_scores;

create policy "ai scores: leads read them"
on public.application_ai_scores for select to authenticated
using ((select private.is_lead()));
