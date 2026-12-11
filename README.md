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

Every table has row-level security with no access unless a policy grants it. Roles cannot be changed through the API. To make someone an admin, a database owner runs this in the SQL editor:

```sql
update public.profiles set roles = array['admin']::public.app_role[] where email = 'person@example.com';
```

The local seed creates `admin@rasta.test` (an admin) and one open test cohort. It never runs against a hosted project.

## Sign-in

People sign in with an email link or Google (`/sign-in`). Local sign-in emails land in the mail catcher at http://127.0.0.1:54324.

- Links use a token hash (`supabase/templates/magic-link.html`, verified at `/auth/confirm`), so they work when opened on another device or inside an email app. Copy this template into the hosted project's Magic Link and Confirm signup templates.
- Google is off locally. To try it, set `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` in `supabase/.env`, set `enabled` to `true` under `auth.external.google` in `supabase/config.jsonc`, and restart the stack. In production, configure it in the Supabase dashboard.
- Add every site origin (production, Vercel previews) to the hosted project's redirect allow-list.
- Server code checks the user with `lib/auth/session.ts` (`getUser`, `requireUser`, `isAdmin`, `requireAdmin`). Never check roles in the browser.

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

## Facts and `[TBC]` placeholders

Every fact the site states (numbers, dates, names, Rey facility statuses, contact details, links) lives in `content/facts.ts` with a `source`, an `asOf` date and `confirmed`. Pages render facts through `<Fact k="..." />`, which prints the value only when it is confirmed and `[TBC: label]` otherwise.

`pnpm build` reports every placeholder that reaches the prerendered pages. On a Vercel production build (`VERCEL_ENV=production`) the report becomes a failure, so the site cannot go live with an unconfirmed fact. To confirm one, set its value, source and `asOf` and flip `confirmed` to `true`.
