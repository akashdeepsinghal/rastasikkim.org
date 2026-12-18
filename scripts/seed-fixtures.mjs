#!/usr/bin/env node
/**
 * Loads fixtures/applications.sample.json (24 invented applications, in the shape
 * of the real export) into the LOCAL database, with an anonymous account for each
 * applicant, as most real applicants have.
 *
 * Usage: pnpm db:seed-fixtures   (after pnpm db:start, and again after pnpm db:reset)
 *
 * Local only: it runs psql inside the local stack's database container
 * (supabase_db_<project_id>). Safe to run twice: rows that already exist are left alone.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const config = readFileSync("supabase/config.jsonc", "utf8");
const projectId = config.match(/"project_id"\s*:\s*"([^"]+)"/)?.[1];
if (!projectId) throw new Error("No project_id in supabase/config.jsonc.");
const container = `supabase_db_${projectId}`;

const rows = JSON.parse(readFileSync("fixtures/applications.sample.json", "utf8"));
const sql = (value) =>
  value === null || value === undefined ? "null" : `'${String(value).replace(/'/g, "''")}'`;

const statements = [];
for (const r of rows) {
  statements.push(
    `insert into auth.users (instance_id, id, aud, role, is_anonymous, created_at, updated_at)
     values ('00000000-0000-0000-0000-000000000000', ${sql(r.applicant_id)}, 'authenticated',
             'authenticated', true, ${sql(r.created_at)}, ${sql(r.created_at)})
     on conflict (id) do nothing;`,
  );
}
for (const r of rows) {
  const answers = typeof r.answers === "string" ? r.answers : JSON.stringify(r.answers);
  statements.push(
    `insert into public.applications (id, applicant_id, type, status, cohort_id, answers,
       applicant_name, organisation_name, phone, consented_at, submitted_at, status_changed_at,
       created_at, updated_at, answers_updated_at)
     values (${sql(r.id)}, ${sql(r.applicant_id)}, ${sql(r.type)}, ${sql(r.status)}, ${sql(r.cohort_id)},
       ${sql(answers)}::jsonb, ${sql(r.applicant_name)}, ${sql(r.organisation_name)}, ${sql(r.phone)},
       ${sql(r.consented_at)}, ${sql(r.submitted_at)}, ${sql(r.status_changed_at)},
       ${sql(r.created_at)}, ${sql(r.updated_at)}, ${sql(r.updated_at)})
     on conflict (id) do nothing;`,
  );
}

// The local database container only: there is no way to reach a hosted project from here.
execFileSync(
  "docker",
  ["exec", "-i", container, "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-q"],
  {
    input: ["begin;", ...statements, "commit;"].join("\n"),
    stdio: ["pipe", "ignore", "inherit"],
  },
);
const sent = rows.filter((r) => r.status !== "draft").length;
console.log(
  `Loaded ${rows.length} sample applications (${sent} sent, ${rows.length - sent} unfinished) into the local database.`,
);
