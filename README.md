# rastasikkim.org

The public site and application platform for RASTA, Sikkim's startup ecosystem. Read `CLAUDE.md` before contributing.

## Setup

- Node 24 (`nvm use`), pnpm 10
- `pnpm install`
- `cp .env.example .env.local`
- `pnpm dev` and open http://localhost:3000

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
