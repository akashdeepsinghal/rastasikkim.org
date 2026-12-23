#!/usr/bin/env node
/**
 * Adds and removes members of the review team (profiles.roles: lead, reviewer).
 * Leads can do the same in /admin/team. This script runs with the Supabase secret
 * key, on your machine, never in the browser: use it for the first lead, or when
 * nobody can sign in.
 *
 * Usage:
 *   pnpm team list
 *   pnpm team add <email> <lead|reviewer> [--name "Full name"]
 *   pnpm team remove <email> [lead|reviewer]     (no role: removes both)
 *
 * It acts on NEXT_PUBLIC_SUPABASE_URL with SUPABASE_SECRET_KEY, read from the
 * environment or .env.local (the local stack after `pnpm db:env`). For the hosted
 * project, pass its URL and secret key in the environment and add --yes:
 *   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SECRET_KEY=... pnpm team add a@b.c lead --yes
 *
 * Adding someone who has never signed in creates their account (email confirmed),
 * because the admin sign-in only sends codes to existing accounts. Removing a role
 * keeps the account and everything they wrote; their access ends on their next request.
 */
import { createClient } from "@supabase/supabase-js";

const TEAM_ROLES = ["lead", "reviewer"];

function fail(message) {
  console.error(message);
  process.exit(1);
}

function parseArgs(argv) {
  const positional = [];
  const flags = { yes: false, name: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--yes") flags.yes = true;
    else if (arg === "--name") flags.name = argv[++i] ?? fail("--name needs a value.");
    else if (arg.startsWith("--name=")) flags.name = arg.slice("--name=".length);
    else if (arg.startsWith("--")) fail(`Unknown option ${arg}.`);
    else positional.push(arg);
  }
  return { command: positional[0], email: positional[1], role: positional[2], flags };
}

const usage = `Usage:
  pnpm team list
  pnpm team add <email> <lead|reviewer> [--name "Full name"]
  pnpm team remove <email> [lead|reviewer]`;

const { command, email: rawEmail, role, flags } = parseArgs(process.argv.slice(2));
if (!["list", "add", "remove"].includes(command)) fail(usage);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key)
  fail("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (pnpm db:env for the local stack).");

const isLocal = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/.test(url);
console.log(`Project: ${new URL(url).host}${isLocal ? " (local)" : ""}`);
if (!isLocal && command !== "list" && !flags.yes) {
  fail("This is not the local stack. Check the project above, then run again with --yes.");
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function findProfile(email) {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, roles")
    .eq("email", email)
    .maybeSingle();
  if (error) fail(`Could not look up ${email}: ${error.message}`);
  return data;
}

async function setRoles(id, roles, extra = {}) {
  const { error } = await supabase
    .from("profiles")
    .update({ roles, ...extra })
    .eq("id", id);
  if (error) fail(`Could not update roles: ${error.message}`);
}

if (command === "list") {
  const { data, error } = await supabase
    .from("profiles")
    .select("email, full_name, roles")
    .overlaps("roles", TEAM_ROLES)
    .order("email");
  if (error) fail(`Could not list the team: ${error.message}`);
  if (data.length === 0) console.log("Nobody is on the review team yet.");
  for (const p of data) {
    const team = p.roles.filter((r) => TEAM_ROLES.includes(r)).join(", ");
    console.log(`${p.email}  ${team}${p.full_name ? `  (${p.full_name})` : ""}`);
  }
  process.exit(0);
}

const email = rawEmail?.trim().toLowerCase();
if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) fail(usage);

if (command === "add") {
  if (!TEAM_ROLES.includes(role)) fail(`Role must be lead or reviewer.\n\n${usage}`);
  let profile = await findProfile(email);
  if (!profile) {
    const { error } = await supabase.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: flags.name ? { full_name: flags.name } : {},
    });
    if (error) fail(`Could not create an account for ${email}: ${error.message}`);
    profile = await findProfile(email);
    if (!profile) fail(`The account for ${email} was created, but its profile is missing.`);
    console.log(`Created an account for ${email}.`);
  }
  const roles = [...new Set([...profile.roles, role])];
  await setRoles(profile.id, roles, flags.name ? { full_name: flags.name } : {});
  console.log(`${email} is now: ${roles.join(", ")}.`);
}

if (command === "remove") {
  if (role !== undefined && !TEAM_ROLES.includes(role))
    fail(`Role must be lead or reviewer.\n\n${usage}`);
  const profile = await findProfile(email);
  if (!profile) fail(`No account for ${email}.`);
  const removing = role ? [role] : TEAM_ROLES;
  const roles = profile.roles.filter((r) => !removing.includes(r));
  await setRoles(profile.id, roles);
  console.log(
    roles.length ? `${email} is now: ${roles.join(", ")}.` : `${email} is no longer on the team.`,
  );
}
