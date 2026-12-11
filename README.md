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

CI runs all of them on every pull request.
