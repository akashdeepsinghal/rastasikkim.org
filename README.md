# rastasikkim.org

The public site and application platform for RASTA, Sikkim's startup ecosystem. Read `CLAUDE.md` before contributing.

## Setup

- Node 24 (`nvm use`), pnpm 10
- `pnpm install`
- `pnpm db:start`, then `pnpm db:env` to write the local Supabase URL and keys into `.env.local`
- `pnpm dev` and open http://localhost:3000

## Database (Supabase)

Docker must be running. Schema changes only go through migrations in `supabase/migrations`.

| Command | What it does |
| --- | --- |
| `pnpm db:start` / `pnpm db:stop` | Start or stop the local stack (API, Postgres, Auth, Studio at http://127.0.0.1:54323, mail catcher at http://127.0.0.1:54324) |
| `pnpm db:reset` | Rebuild the local database from the migrations and `supabase/seed.sql` |
| `pnpm exec supabase migration new <name>` | Create a migration |
| `pnpm db:types` | Regenerate `types/database.ts` (run after every migration; CI checks it) |
| `pnpm db:test` | Row-level security tests in `supabase/tests` (pgTAP) |
| `pnpm db:lint` | Supabase schema linter |

Every table has row-level security with no access unless a policy grants it. Roles cannot be changed through the API.

If `pnpm db:start` fails to pull `postgrest:v17.1`, delete `supabase/.temp/rest-version`. Linking the hosted project copies its version there, and no local image has that tag.

### The review team

Team roles live in `profiles.roles`: `lead` (reads drafts and sent applications; assigns, decides and releases results) and `reviewer` (reads sent applications, reviews them and adds notes). A person may hold several roles; permissions add up. Leads read drafts but cannot change them; reviewers never see them. Add and remove people with the secret key, from your machine:

| Command | What it does |
| --- | --- |
| `pnpm team list` | Who is on the team |
| `pnpm team add <email> <lead\|reviewer> [--name "Full name"]` | Adds a role, creating the account if the person has never signed in |
| `pnpm team remove <email> [lead\|reviewer]` | Takes a role off (both, if none is named); access ends on their next request |

It uses `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY` from `.env.local` (the local stack). For the hosted project, pass its URL and secret key in the environment and add `--yes`.

In the app, leads do the same at `/admin/team`. "Send sign-in reminder" there emails people on the team who have never signed in, at most once a day each (the limit is an idempotency key, so the local mail catcher does not apply it).

The local seed creates `lead@rasta.test` (a lead), `reviewer@rasta.test` (a reviewer) and one open test cohort. It never runs against a hosted project.

`pnpm db:seed-fixtures` loads the 24 invented sample applications in `fixtures/applications.sample.json` (22 sent, 2 drafts) into the local database. Run it after `pnpm db:start` or `pnpm db:reset`; running it twice changes nothing.

### The applications list (/admin)

- Checks (what a reviewer should look at) live in one module, `lib/admin/checks.ts`. The towns and districts behind "Outside Gangtok" and "Place not clear" are in `content/places.ts`, for the team to correct.
- Anyone on the team can review any sent application, and one review is enough. "I know this founder" on the review form steps someone aside: they cannot review it, and leads see why.
- A lead can assign an application to one person: tick applications and choose "Assign", or use "Assigned to" on the application page. Assigning someone else replaces them. It shows who is looking after it, the list filters by it, and it does not stop anyone else reviewing. Nobody is emailed. Someone who steps aside or leaves the team stops being assigned. (`application_assignees`; `review_assignments` only records who stepped aside.)
- Anyone on the team sets a sent local application's sector (one is best, three at most) and segment (B2C, D2C, B2B, Marketplace) beside its answers. The list shows and filters by both. Founders were never asked, so the team decides; their answers stay as sent. The choices are in `lib/admin/categories.ts` and `sectorOptions` (`lib/forms/options.ts`), so changing one needs no migration, but a value already in use must be kept or moved in the database.
- Leads read every review and score. For reviewers, the database (`admin_application_list` and row-level security) hides both until they submit their own review of that application.
- Team notes (`application_notes`) are separate from reviews: anyone on the team adds as many as they like to an application they can open, and reads everyone's. People delete only their own.
- The AI Score (0 to 100) suggests whom to call first, for leads only. The database holds five ratings from 0 to 4 with the reasons; `lib/admin/ai-score.ts` adds the points for stage and time commitment and picks the next step, so a corrected answer moves the score. Leads see it on every sent application, before or after their own review.
- Nothing in the app calls an AI. Ratings are made outside it and loaded with `pnpm ai-scores <file.json>`, which says what would change and writes only with `--yes` (the file's shape is described in `scripts/ai-scores.mjs`). Applications sent later have no score until someone loads one. Keep the file outside this repository: it describes real applicants. For the hosted project, pass its URL and secret key in the environment, as for `pnpm team`.
- Drafts have their own tab, for leads only (row-level security), with the same rows and application page as sent applications. They are read-only and stay out of every count but their own.
- Reminder emails are off until the team approves their wording: set `reminderWording.approved` in `lib/email/templates/application-reminder.ts`.

## Sign-in

People sign in with an email link or Google (`/sign-in`). Local sign-in emails land in the mail catcher at http://127.0.0.1:54324.

- Links use a token hash (`supabase/templates/magic-link.html`, verified at `/auth/confirm`), so they work when opened on another device or inside an email app. Copy this template into the hosted project's Magic Link and Confirm signup templates (it carries the link for applicants and the 6-digit code for the team, `{{ .Token }}`).
- Google is off locally. To try it, set `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` in `supabase/.env`, set `enabled` to `true` under `auth.external.google` in `supabase/config.jsonc`, and restart the stack. In production, configure it in the Supabase dashboard.
- Add every site origin (production, Vercel previews) to the hosted project's redirect allow-list.
- The review team signs in at `/admin` with a 6-digit code (`signInWithOtp` with `shouldCreateUser: false`, then `verifyOtp`). Only existing accounts get a code, and the screen says the same thing for any email. The code and the applicants' link share one template, so the template shows both.
- Server code checks the user with `lib/auth/session.ts` (`getUser`, `requireUser`) and team access with `lib/auth/team.ts` (`getAdminAccess` for pages; `requireTeamMember` and `requireLead` in every admin server action and route handler). Never check roles in the browser.

## Checks

| Command | What it runs |
| --- | --- |
| `pnpm typecheck` | Route type generation, then `tsc --noEmit` |
| `pnpm lint` | ESLint (Next.js config) |
| `pnpm format:check` | Prettier |
| `pnpm test` | Vitest unit tests in `tests/unit` |
| `pnpm e2e` | Playwright, desktop and mobile Chrome (`pnpm exec playwright install chromium` once) |
| `pnpm check:tbc` | Lists `[TBC` placeholders in the last build (also runs after every `pnpm build`) |

CI runs all of them on every pull request.

## SEO and answer engines

- The canonical origin is `https://www.rastasikkim.org` (`lib/seo/site.ts`); it drives canonical URLs, `sitemap.xml`, OG images and JSON-LD. On Vercel, make `www.rastasikkim.org` the primary domain and redirect the bare `rastasikkim.org` to it. `NEXT_PUBLIC_SITE_URL` overrides the origin, for local builds only: leave it unset on Vercel.
- `robots.txt` lets search engines in only when `VERCEL_ENV=production`; previews and local builds are closed.
- Structured data (`lib/seo/schema.ts`) uses confirmed facts only: an unconfirmed value is left out, never written as a placeholder. `/llms.txt` lists the "RASTA at a glance" facts the same way.
- OG images are generated by `next/og` (`lib/seo/og.tsx`): a shared card in `app/opengraph-image.tsx`, and one per door page and Rey. Pages with their own card pass `ownOgImage: true` to `pageMetadata`.
- `tests/e2e/performance.spec.ts` holds the performance budget (LCP under 2.5s, CLS under 0.1) on a throttled mobile profile.

## Facts and `[TBC]` placeholders

Every fact the site states (numbers, dates, names, Rey facility statuses, contact details, links) lives in `content/facts.ts` with a `source`, an `asOf` date and `confirmed`. Pages render facts through `<Fact k="..." />`, which prints the value only when it is confirmed and `[TBC: label]` otherwise.

`pnpm build` reports every placeholder that reaches the prerendered pages. On a Vercel production build (`VERCEL_ENV=production`) the report becomes a failure, so the site cannot go live with an unconfirmed fact. To confirm one, set its value, source and `asOf` and flip `confirmed` to `true`.
