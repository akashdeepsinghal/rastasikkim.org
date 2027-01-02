# RASTA admin: build handoff for Claude Code (v2)

Build the `/admin` review dashboard for rastasikkim.org. Stack: Next.js, Tailwind, Supabase, Vercel.

- **Design:** https://claude.ai/artifact/4m47EpbS8qPaGuNscwTir2
- **Test data:** `applications.sample.json` (24 invented applications, same shape as the real export)
- **Replaces:** the first version of this handoff

## How to use this

1. Open Claude Code in the website repo.
2. Copy this file to `docs/admin-handoff.md` and the test data to `fixtures/applications.sample.json`.
3. Export the screens from the design (Share, then Export) and put them in `docs/admin-design/`, in case Claude Code can't open the link.
4. Run the six prompts below, one at a time. Review and commit after each.

**Never add the real applications export to the repo or paste it into a prompt.** It holds founders' phone numbers and emails.

## Prompts

**1. Look first, no code**

> Read docs/admin-handoff.md and the screens in docs/admin-design. Then read our Supabase schema and migrations, auth setup, application form config, and the /apply and /apply/status code. Don't write code yet. Tell me: what already exists that we can reuse, where the handoff conflicts with our code, and your plan for the migrations. Also find out how a submitted application could end up with a blank "About you" section (see "Fix first").

**2. Access**

> Build admin access from the handoff: team members and roles, email code sign-in at /admin, the blocked screen, and row level security. Write tests proving that a signed-in applicant can't read any admin page, API response or row.

**3. Applications list**

> Build the applications list from the handoff and design: tabs, search, filters, help-area buttons, checks, unfinished applications, bulk actions and the phone layout. Seed local data from fixtures/applications.sample.json. Put the checks in one tested module.

**4. Application page**

> Build the application page with every field in the field map, using labels from our form config. Include the checks box, comparing two applications from the same founder, long answers, and the phone layout.

**5. Reviews and decisions**

> Build scoring, independent reviews, decisions and the audit log. Test that a reviewer can't get a teammate's score before submitting their own, including through the API and list sorting.

**6. Release results**

> Build the release flow. Use a fake email sender in tests and prove that retrying sends no duplicates. Don't send any real email. Then go through "Done when" and show me evidence for each line.

## Fix first: blank contact details

One submitted application (ID starts `05a739a2`) has an empty name, email, phone and place. The form requires all four.

- Its `updated_at` is 22 seconds after `submitted_at`, so a later save may have overwritten the answers. This is not confirmed.
- Two other submitted applications were also changed after sending (`608d89e7`, `ac59d296`).
- Find the cause. Then validate on the server at submit, and stop autosave from changing a submitted application.
- To contact this founder, look up the sign-in email through `applicant_id`. Don't change their answers by hand.

## What the real data showed

Based on 24 applications exported on 18 December 2026: 22 submitted and 2 drafts, all `local`.

| Pattern | Count | What the design does |
|---|---|---|
| Blank contact details | 1 | "No contact details" check, "Not given" in each field |
| Same founder applied twice | 1 founder, 2 applications | "Applied twice" check, compare, "Keep this one" |
| Unsure about hours or sessions | 5 | Check in the list and on the page |
| An answer over 110 words (longest 243) | 3 | First 70 words, then "Read all 243 words" |
| Very short answers (under 25 words in total) | 2 | "Very short answers" check |
| Business name over 44 characters (longest 110) | 4 | Two lines in the list, smaller title on the page |
| Selected all five help areas | 8 | Shown as "All five areas" |
| No LinkedIn | 15 | "Not given" |
| No website or social link | 11 | "Not given" |
| Says not started, but stage isn't "idea" | 1 | "Stage and start disagree" check |
| Unfinished | 2 | Own tab with a reminder button |

Help needed: Market and sales 18, Funding readiness 16, People and leadership 15, Operations 14, Finance and compliance 13.

## Field map: local founders

Every field below must appear on the application page. `answers` is a string of JSON in the export. Check whether the column is `jsonb` before parsing.

| Path in `answers` | Section | Display |
|---|---|---|
| `you.fullName` | Header, About the founder | As typed, trimmed |
| `you.email` | About the founder | `mailto:` link and Copy |
| `you.phone` | About the founder | `tel:` link, Copy and a WhatsApp button (plain text and Copy if the number can't be read) |
| `you.location` | Header, About the founder | As typed |
| `you.linkedin` | About the founder | "View profile" |
| `business.businessName` | Title, About the business | As typed, trimmed |
| `business.link` | About the business | Short link |
| `business.started` | About the business | Option label from form config |
| `business.teamSize` | About the business | Option label |
| `business.stage` | About the business | Option label |
| `business.building` | About the business | Long answer |
| `help.areas` | What they need help with | Tags, in form order |
| `help.challenge` | What they need help with | Long answer |
| `help.goal` | What they need help with | Long answer |
| `help.whyRasta` | What they need help with | Long answer |
| `commitment.hours` | Commitment | Option label, amber unless "Yes" |
| `commitment.sessions` | Commitment | Option label, amber unless "Yes" |
| `commitment.consent` | Commitment | "Yes" with `consented_at` |

**Application record:** `created_at`, `submitted_at`, "Edited after sending", `type`, `cohort_id`, `id`. Show times in India time (`Asia/Kolkata`). The database stores UTC.

**Copy details and Download:** both give the same plain text: every question and answer this person can see (long answers in full, team edits with the answer as sent) and the application record. Checks, scores, the decision and history are left out.

Only show "Edited after sending" when the answers themselves changed. `updated_at` may also move for other reasons, so store an `answers_updated_at` if there isn't one.

Read answers from `answers`. Use `applicant_name`, `organisation_name` and `phone` only for list search and speed.

## Field map: Rey residency

No residency applications have arrived, so there is no separate screen for them. Use the same page and render these from the form config.

| Section | Fields |
|---|---|
| Founders | `fullName`, `city`, `country`, `linkedin`, `background`, `builtSomething`, `cofounders`, `whoBuilds` |
| Startup | `startupName`, `oneLiner`, `description`, `website`, `productLink`, `demoVideo`, `sector`, `sectorOther`, `entity`, `entityCountry` |
| Progress | `stage`, `timeOnIt`, `traction`, `funding`, `fundingAmount` |
| Vision | `whyProblem`, `fiveYears` |
| Why RASTA | `whyRey`, `wantFromCommunity`, `wantOther`, `desks`, `contribution`, `interns` |
| Logistics | `cohortId`, `when`, `weeks`, `people`, `needs` (private, leads only), `otherPrograms` |
| Final | `video`, `heardFrom`, `referredBy`, `consent` |

Hide conditional fields that the founder never saw. The funding field tells founders it is never used to turn anyone away, so don't use it in checks, filters or scores.

## Display rules

- **Never rewrite a founder's words.** Trim spaces, but keep their spelling, capitals and line breaks. Escape all text.
- **Phone:** for links only, remove spaces and dashes. Turn 10 digits, or 11 starting with 0, into `91` plus the last 10 digits. Show the number as typed if it doesn't match.
- **Links:** add `https://` if missing. Hide tracking parameters in the visible text. Allow only `http` and `https`. Open in a new tab with `rel="noopener noreferrer"`.
- **Long answers:** over 110 words, show the first 70 and a "Read all N words" button.
- **Long names:** two lines in the list, with the full name on hover. Over 44 characters, use a 28px title instead of 40px.

## Checks

Checks tell reviewers what to look at. They never change a score, a status or the order of the list.

| Check | Rule |
|---|---|
| No contact details | Name, email, phone or place is blank |
| Applied twice | Another submitted application has the same email (ignoring case) or the same last 10 phone digits |
| Outside Gangtok | Place matches a known town or district outside Gangtok district |
| Place not clear | Place is filled in, but matches nothing or more than one district |
| Unsure about 4 hours | `hours` is not `yes` |
| Unsure about sessions | `sessions` is not `yes` |
| Very short answers | The four long answers total under 25 words |
| Stage and start disagree | `started` is `not-yet` and `stage` is not `idea` |

- The list shows the first check, then "and 2 more". The page shows them all, with the reason.
- Name only the fields that are blank. The design shows the case where all four are.
- If the founder answered "No" to hours or sessions, say "Can't give 4 hours" or "Can't attend sessions".
- Keep the place list in a config file that the team can correct. When unsure, use "Place not clear". Never guess.

**Applied twice:** a lead can compare both and choose "Keep this one". The other is marked as a duplicate and doesn't need a review or decision. Keep its data and allow undo. The founder gets one result email, not two.

## Routes and access

| Route | Signed out | Signed in, not on team | On team |
|---|---|---|---|
| `/admin` | Sign-in | "This page is for the review team" | Applications list |
| `/admin/applications/[id]` | Sign-in, then return here | Same blocked screen | Application page |

- Add `noindex` to both. Keep tab, search, filters and sort in the URL. Don't log search text.
- Use Supabase `signInWithOtp` with `shouldCreateUser: false`, then `verifyOtp` with type `email`. The email template must include `{{ .Token }}`, or Supabase sends a link instead of a code. Applicants may share that template, so check before changing it.
- Show the same "Check your email" message whether or not the email is on the team.
- Applicants sign in on the same site. Check team membership on the server for every page and action, and in row level security.
- The design says codes last 10 minutes. Expiry is a project-wide setting that also affects applicants, so confirm with Akash or change the copy.
- Use one real input with `autocomplete="one-time-code"`. The six boxes are visual. Support paste. Allow a new code after 60 seconds.

| Action | Reviewer | Lead |
|---|---|---|
| Read submitted applications, score, add notes, set sector and segment | Yes | Yes |
| Assign, decide, mark duplicates, bulk actions | No | Yes |
| See unfinished applications and send reminders | No | Yes |
| Release results | No | Yes |

## Applications list

- **Tabs:** All, Interview, Shortlisted (added 29 Dec 2026), Accepted, Waitlist, Declined, Unfinished.
- **Search:** business, founder, place and phone number (all or part of it, however it is spaced, with or without +91). Phone numbers are matched on the server; only the matching IDs reach the browser. The top bar has the same search on every admin page: on the list the two boxes stay in step, and elsewhere Enter opens the list with the results.
- **Filters:** stage, place, commitment, checks. Stage, place, AI route, assigned person and the help-area buttons take several choices, and show applications matching any of them (added 29 Dec 2026). The All tab also filters by status (In review, Interview, Shortlisted, Accepted, Waitlist, Declined), several at once. A filter in use turns dark, like the help-area buttons. **Sort:** oldest, newest, highest score. For leads the list opens with the highest AI Score first (changed 29 Dec 2026); reviewers, who never see AI Scores, get the oldest first.
- **When a search or filter is on:** show "Showing 13 of 28" (28 is the tab's count) and "Clear filters", which keeps the tab and sort.
- **Help-area buttons:** show a live count for the current tab and filters. Clicking one filters the list; clicking more adds to it.
- **Places bar:** 60 places from config, showing accepted, then shortlisted, then interview, then open.
- **Bulk actions:** show an undo message after each one.
- **Below 760px:** the table becomes cards, and the help-area buttons scroll sideways.

**Draft (changed 23 Dec 2026):** called "Unfinished" below and in the design. Leads now read a draft's answers, read-only, in the same list and application page as sent applications; reviewers never see drafts. The original rule was: show only name, email, phone, last step reached and last saved time. Never send the other answers to the browser, because these founders have not given consent. Allow one reminder per founder per day, and stop reminders after applications close. The reminder wording is not written yet.

## Scoring

**Open reviews (changed 28 Dec 2026):** the team dropped "My queue", assigning reviewers and the two-reviewer rule. Anyone on the team can review any sent application, and one review is enough. Anyone can also add any number of team notes. The design still shows the queue.

**One assigned person (added 29 Dec 2026):** a lead can assign each application to one team member. The list has an "Assigned to" column (a line on phone cards), showing "-" until someone is, and can be filtered by it. It does not limit who may review, and there is still no queue.

**Sector and segment (added 29 Dec 2026):** anyone on the team sets what a business does (one sector is best, three at most) and who it sells to (B2C, D2C, B2B, Marketplace), under "About the business" on the application page. The list shows them under "What they are building" and filters by both, with a live count beside each choice for the current tab and other filters. Local applications only; drafts are not sorted.

Each review gives three scores from 1 to 4, a recommendation (Accept, Interview, Decline) and a note. All five are required. Save drafts automatically.

| Score | Founder | Business | Fit |
|---|---|---|---|
| 1 | Little effort shown so far | Unclear what is sold, or to whom | Needs something we do not offer |
| 2 | Some effort, few specifics | Clear idea, no regular buyers yet | We can help, but the goal is vague |
| 3 | Clear effort, with specifics | Clear offer with real buyers | Clear goal that our desks can support |
| 4 | Exceptional drive, proven by what they have done | Repeat buyers and room to grow | Specific goal, at exactly the right time |

Application score: average the three scores in each review, then average the reviews, to one decimal.

**Independent scoring:** a reviewer can't see other reviews or the application score until they submit their own. Leads see them all. Team notes are never hidden from the team. Enforce this in the database or API, including list sorting.

## Decisions and results

- Decision statuses: `in_review`, `interview`, `shortlisted`, `accepted`, `waitlisted`, `declined`, `duplicate`.
- **Shortlisted (added 29 Dec 2026)** sits between Interview and Accepted. It is a step, not a result: founders never see it, and it takes no place in the cohort. From Interview or Shortlisted, a lead can move on without undoing first.
- The existing `applications.status` holds `draft` and `submitted`. **Don't store decisions there.** The public `/apply/status` page may show it.
- A lead confirms each decision and can undo it until release. Log who changed what, and when.
- Release is planned for 6 January 2027 (moved from 2 January). It stays disabled while anything is In review, Interview or Shortlisted.
- On release: confirm the counts, send one email per founder, update the public status, lock decisions. Make sending safe to retry.
- The result emails are not written yet.

## Data (proposed, adapt to what exists)

```text
team_members   user_id, email, name, role (reviewer | lead), active
assignments    application_id, reviewer_id, stepped_aside_at (only who stepped aside)
assignees      application_id, assignee_id, assigned_by, assigned_at (one per application)
categories     application_id, sectors, segments, set_by, set_at (one per application)
reviews        application_id, reviewer_id, founder, business, fit,
               recommendation, note, submitted_at
notes          application_id, author_id, body, created_at
decisions      application_id, status, duplicate_of, decided_by, decided_at
reminders      application_id, sent_by, sent_at
result_batches id, programme, released_by, released_at
audit_log      actor_id, application_id, action, before, after, created_at
```

One review per reviewer per application. Turn on row level security for every table.

## Visual tokens

| Token | Value | Use |
|---|---|---|
| paper | `#faf7f1` | Page background |
| surface | `#fffdf9` | Table, cards, inputs |
| cream | `#f1ece2` | Table header, tags, In review |
| check background | `#f7ecd3` | "Worth checking" box |
| line | `#e3dbcd` | Dividers |
| ink | `#1f1a17` | Text, selected score |
| ink-soft | `#5b524c` | Labels, secondary text |
| wine | `#5a1e1c` | Main button, Accepted |
| teal | `#2f6f73` | Links, questions, focus ring |
| saffron | `#d99a2b` | Interview places |
| check text | `#8a5200` | Checks, unsure answers |
| error | `#a3231f` | Form errors |

- Fraunces 500 for page titles only. Inter for everything else. Long answers are 18px with 1.6 line height, at most 720px wide.
- Buttons and inputs have 8px corners and are at least 44px tall. Small Copy and WhatsApp buttons are icons only, with a tooltip and a screen reader name. They can be 32px, but use 44px on phones.
- The review panel stays in view on wide screens. On phones, a fixed "Score this application" button jumps to it. Hide the button once the form is visible.
- Show status and checks in words, never by colour alone.
- Use the real logo at `/logos/rasta.jpg`. The design draws a stand-in.

## Done when

- [ ] A signed-in applicant can't load any admin page, API response or row.
- [ ] All 18 local form fields appear on the application page, including blank ones.
- [ ] With the sample data: All shows 22, Unfinished shows 2, and the help-area counts are 18, 15, 14, 14, 13.
- [ ] Each check has a test, using the sample data.
- [ ] The blank contact details bug is explained and fixed, with a test.
- [ ] Unfinished applications send no answers beyond name, email and phone to the browser.
- [ ] A reviewer who hasn't scored can't get a teammate's score by any route.
- [ ] A reviewer can go from sign-in to a submitted review, then the next application, without returning to the list.
- [ ] `/apply/status` is unchanged after an internal decision.
- [ ] Release is blocked while anything is undecided, and retrying sends no duplicates.
- [ ] Everything works at 390px and with a keyboard only.
- [ ] Every screen has loading, empty, no-match and error states.
- [ ] No real founder data is in the repo, tests or logs.
