# RASTA website (rastasikkim.org)

This file is the standing brief for anyone (human or Claude) working in this repo. Read it fully before writing code.

## What RASTA is

RASTA (Reach, Advise, Support, Train, Accelerate) is Sikkim's startup ecosystem, run by the District Administration, Gangtok, with Sarvahitey. It grew out of Nomad Sikkim: Yakten in Pakyong became India's first digital nomad village on 14 July 2025, and guests who came to work ended up mentoring local businesses. RASTA makes that exchange deliberate.

One brand, three doors:

1. **Grow in Gangtok (local founders):** about 50 local startups, businesses and entrepreneurs in Gangtok district, accelerated through 7 support desks and 5 growth tracks.
2. **Build in Rey (founders' residency):** founders from across India and the world live and build in Rey (Rey Mendu GPU, about 20 km from Gangtok), India's first startup village, and give time to local founders and youth in return.
3. **Host in Rey (homestay owners):** Rey's homestay families are trained to host founders to a world-class standard.

Umbrella headline: "Sikkim is a place to build."

The full strategy, sitemap, homepage spec, form specs, data model and roadmap live in the planning doc "RASTA website and platform plan". When this file and that doc disagree, ask.

## Stack

- Next.js (App Router, TypeScript, strict mode), React Server Components by default
- Tailwind CSS with design tokens (below); shadcn/ui on Radix primitives for accessible components
- Motion for React (`motion`, formerly Framer Motion) for animation, loaded lazily; shared pieces in `components/motion`
- Supabase: Postgres, Auth (email code, with a sign-in button in the same email), Storage, row-level security
- Vercel hosting; Vercel Analytics; PostHog (or similar) for the apply funnel
- React Hook Form + Zod; one Zod schema shared by client and server per form
- Transactional email through Resend (or similar), templates in code
- Content for marketing pages as typed MDX or TS content files in `content/` (no CMS in Phase 1)
- pnpm; ESLint + Prettier; Vitest for units; Playwright for the apply flows

## Current phase: Phase 1 only

Build: the public site, the three application forms, /apply/status, a minimal /admin for applications, SEO and AEO basics, analytics.

Do NOT build yet: member dashboard (/app), public startup/founder directories, jobs, file uploads, CMS, chat, payments. Design the data model so they fit later, but no screens.

## Routes (Phase 1)

```
/                    home (10 sections, see plan section E)
/local-founders      door 1
/residency           door 2 (#who-should-apply anchor; /who-should-apply redirects here)
/homestays           door 3
/rey                 the place, every facility tagged Live / Being built / Planned
/community
/about               includes a "RASTA at a glance" facts block
/faq                 grouped by door, FAQPage JSON-LD
/contact
/apply               local founder application (4 steps, ~10 min, mobile-first); /apply/local redirects here
/apply/submitted     confirmation after sending
/apply/residency     residency application (7 steps, ~25 min)
/apply/host          homestay owner interest form (~3 min)
/apply/status        signed-in applicant's statuses
/admin               staff only: list, read, score, set status, export CSV
/privacy  /terms
```

Reserved for later (do not create pages yet, but do not use these paths for anything else): `/app/*`, `/startups`, `/startups/[slug]`, `/founders`, `/founders/[handle]`, `/jobs`, `/jobs/[id]-[slug]`, `/jobs/[id]-[slug]/apply`, `/cohorts/[slug]`, `/stories`, `/events`.

## Data model (design all of it now, create Phase 1 tables only)

Phase 1 tables: `profiles` (1:1 with auth.users, roles), `applications` (type: local | residency | host; status; answers as typed columns or a validated jsonb per step; submitted_at), `application_cofounders` (invites), `application_reviews` (reviewer, score, notes), `application_notes` (team notes, any number), `application_assignees` (the one team member looking after an application), `application_categories` (sectors and segments, set by the team), `application_ai_scores` (AI ratings and reasons, leads only), `contact_messages`, `cohorts`.

Later (keep names reserved, see plan section I): startups, memberships (person x startup x role x dates, so a founder can belong to many startups over time), participations (startup x cohort), enterprises (local businesses), activities, activity_attendees, session_records, action_items, frameworks (versioned, data not code), assessments, milestones, desks, desk_engagements, jobs, job_applications, resources, notifications.

Rule: the resident-startup tracker and the local-enterprise tracker are separate frameworks with separate assessments. They share only the activity/session layer. Never merge their data or scores.

## Security and privacy

- RLS on every table, deny by default. Applicants read their own applications and edit only their own drafts: answers lock once an application is sent, so the team reviews exactly what was sent.
- Leads may correct a sent application's answers in /admin (pencil per field, or "Edit answers"), only through `admin_edit_answers`. Each change keeps the answer as sent in `application_answer_edits`, and the page marks the field "Edited by the team" with what the founder sent. Consent and co-founders are never edited.
- Admin checks happen on the server (route handlers, server actions, middleware), never only in the client.
- Review team roles are `lead` and `reviewer` in `profiles.roles`. Leads add, change and remove them in /admin/team (`admin_set_team_roles`, never their own roles, every change audited); `pnpm team` does the same from a terminal. A person may hold several roles and permissions add up. Pages use `getAdminAccess`; every admin action calls `requireTeamMember` or `requireLead` (`lib/auth/team.ts`). Leads read drafts (the Draft tab, and the same application page) but never change, review or decide on them; reviewers never see drafts.
- Anyone on the review team may review any sent application and one review is enough: no queue. Leads may assign an application to one team member (`application_assignees`, never two); it shows who is looking after it and limits nobody's review. Leads read every review; reviewers read teammates' only after submitting their own. Anyone may step aside from a founder they know. Anyone on the team adds any number of notes (`application_notes`) to an application they can open and deletes only their own; applicants never see them.
- Categories (`application_categories`): anyone on the review team sets what a sent local application does (sector: one is best, three at most) and who it sells to (segment: B2C, D2C, B2B, Marketplace; any that apply). The choices live in `lib/admin/categories.ts`; the sector list is shared with the residency form. Applicants never see them, and they are no part of any score.
- The AI Score (`application_ai_scores`, formula in `lib/admin/ai-score.ts`) only suggests whom to call first; people decide. Leads only: reviewers never see it, and drafts never have one. Leads see it on every sent application, before or after their own review. Never score location, gender, community, age, family, LinkedIn, or quality of English.
- Never expose the Supabase service role key to the browser.
- Private by default. Any future public profile field needs an explicit owner switch.
- Consent checkbox on every form; privacy notice written with India's Digital Personal Data Protection Act, 2023 in mind.

## Content rules (non-negotiable)

- No budget, CSR amounts, partner contributions, cost breakdowns or funding allocations anywhere on the public site.
- No claims of investment, equity, stipends, free accommodation, credits or perks unless the team confirms them in writing. Use "to be announced" in FAQ.
- Every Rey facility carries a status tag (Live, Being built, Planned) and a "last updated" date.
- No Yakten statistics until the team confirms one dated set (sources currently disagree). Keep figures in one file, `content/facts.ts`, each with a source and date, so they change in one place.
- Do not make the site look or read like tourism, a homestay booking site, a government scheme or a charity.
- No em dashes in copy. Plain, specific sentences. Each page opens with one sentence that answers what the page is about.
- Placeholders for unconfirmed facts use `[TBC: ...]` and must fail a CI check before production deploys.

## Design tokens

```
paper     #FAF7F1   page background
cream     #F1ECE2   alternate sections, cards
line      #E3DBCD   borders
ink       #1F1A17   headings, body
ink-soft  #5B524C   secondary text
wine      #5A1E1C   brand, primary buttons, one dark band per page
teal      #2F6F73   links, eyebrows, focus rings
saffron   #D99A2B   rare accent; never text on light backgrounds
surface   #FFFDF9   admin only: tables, cards, inputs
error     #A3231F   admin only: form errors
check     #8A5200   admin only: checks and unsure answers (text)
check-bg  #F7ECD3   admin only: the "Worth checking" box
```

- Fonts via next/font: Fraunces (headings, 500 to 600) and Inter (body/UI). Body 17px marketing, 15px app.
- 12-column grid, 1200px max width, 24px gutters, text max 680px, 8px spacing scale, sections 96 to 128px apart (64px mobile).
- Buttons: primary wine fill, 8px radius, 48px tall on mobile; one primary per screen. Cards only for repeating items, 1px border, no shadows.
- Motion: subtle and purposeful, built from `components/motion` (Reveal, Entrance, RevealItem, shared tokens): 16px fade-ups as content scrolls in, staggered lists, gliding shared-layout highlights, light press feedback, 150ms hovers. Never hide server-rendered content and never delay LCP: nothing above the fold animates on a full page load. Respect prefers-reduced-motion. No parallax, scroll-linked effects, looping animation, glassmorphism or animated gradients.
- Real photography only, via next/image, with alt text. No stock startup images or illustrations.

## Forms

- No sign-in wall: the form opens straight away. The first autosave starts a Supabase anonymous session (kept in that browser), so RLS works as for signed-in users. Signing in (a 6-digit email code) stays optional, for picking up on another device. Autosave every field (debounced server action) with a visible "Saved" state.
- Multi-step with a progress bar, back/next, review screen, submit, confirmation screen and email.
- Long answers show a word guide, not a hard limit. Optional means optional.
- Field specs are in the plan, section G. Keep each form's schema in `lib/forms/<type>.ts`.

## SEO and AEO

- Metadata API on every route, canonical URLs, generated sitemap.xml and robots.txt, OG images via next/og.
- JSON-LD: Organization (RASTA), Place (Rey), FAQPage, Event, BreadcrumbList. Later: Organization per startup, Person per public founder, JobPosting per job.
- Server-rendered HTML for all public pages; `/llms.txt` with the "at a glance" facts.
- Performance budget: LCP under 2.5s on mobile, CLS under 0.1. Lighthouse 95+ on public pages.

## Accessibility

WCAG 2.2 AA: contrast, keyboard paths, visible focus, labelled fields, error messages tied to fields, 44px tap targets.

## Working agreements

- Small PRs, one feature each. Typecheck, lint and tests must pass.
- Supabase schema changes only through migrations in `supabase/migrations`; generate types after each.
- Env vars documented in `.env.example`; never commit secrets.
- Ask before adding a dependency that is not in this file.
- Ask before writing any fact about RASTA, Rey, Yakten or partners that is not in `content/facts.ts`.
