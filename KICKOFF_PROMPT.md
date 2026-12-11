# Kickoff prompt for Claude Code

Paste this as your first message in an empty repo that contains CLAUDE.md.

---

Read CLAUDE.md fully. We are starting Phase 1 of rastasikkim.org.

First, before writing any code, reply with:
1. A short plan for this session, listed as steps.
2. The folder structure you propose.
3. Any question where CLAUDE.md is unclear or contradicts itself.

Then, once I confirm, do the following in small, separate commits:

1. Scaffold a Next.js app (App Router, TypeScript strict, pnpm) with Tailwind, the design tokens from CLAUDE.md, next/font for Fraunces and Inter, ESLint, Prettier, Vitest and Playwright.
2. Add shadcn/ui and set up only the components we need now: button, input, textarea, select, checkbox, radio group, accordion, dialog, progress, toast.
3. Build the layout shell: header with the nav (Local founders, Residency, Homestays, Community, FAQ, Apply button), mobile menu with the Apply button always visible, and the footer from the plan.
4. Create `content/facts.ts` with every fact the site may state, each with `value`, `source`, `asOf` and `confirmed: boolean`. Only render facts where `confirmed` is true; render `[TBC: ...]` otherwise. Add a CI check that fails a production build if any `[TBC` string ships.
5. Build the homepage as static sections with placeholder copy taken from the plan (section E), and stub pages for every Phase 1 route with the right metadata, headings and an Apply band.
6. Set up Supabase: local dev with the CLI, migrations for `profiles`, `cohorts`, `applications`, `application_cofounders`, `application_reviews` and `contact_messages`, RLS policies (deny by default, owners read and edit their own drafts, admins read all), and generated types.
7. Auth: magic link and Google, a sign-in page, and server-side helpers to get the user and check the admin role.
8. Build `/apply` (three-way choice) and the residency form first as a multi-step form with React Hook Form + Zod, field-level autosave through a server action, a progress bar, a review step, submit, a confirmation page, and a confirmation email.
9. Then `/apply/local` and `/apply/host` on the same form engine, then `/apply/status`.
10. A minimal `/admin`: list applications with filters by type and status, open one, score it, add notes, change status, export CSV.
11. SEO: sitemap, robots, canonical URLs, OG images, JSON-LD (Organization, Place, FAQPage, BreadcrumbList), and `/llms.txt`.
12. Playwright tests for each application flow (start, autosave, resume, submit) and an axe accessibility check on every public route.

Rules for this session:
- Do not build anything listed under "Do NOT build yet" in CLAUDE.md.
- Do not invent facts, benefits, prices, dates or statistics. Use `[TBC: ...]`.
- No budget or partner amounts anywhere.
- Stop and ask before adding any dependency not named in CLAUDE.md.
- After each step, run typecheck, lint and tests, and tell me in two lines what changed.
