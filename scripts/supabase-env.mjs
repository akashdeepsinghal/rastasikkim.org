#!/usr/bin/env node
/**
 * Writes the local Supabase URL and keys into .env.local, keeping any other
 * lines already there. Local keys only: never point this at a hosted project.
 *
 * Usage: pnpm db:env   (after pnpm db:start)
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const status = JSON.parse(
  execFileSync("pnpm", ["exec", "supabase", "status", "-o", "json"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }),
);

const values = {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.PUBLISHABLE_KEY,
  SUPABASE_SECRET_KEY: status.SECRET_KEY,
  // Tests read sign-in emails from the local mail catcher.
  MAILPIT_URL: status.MAILPIT_URL,
};

for (const [key, value] of Object.entries(values)) {
  if (!value) throw new Error(`supabase status did not return ${key}. Is the stack running?`);
}

const path = ".env.local";
const lines = existsSync(path) ? readFileSync(path, "utf8").split("\n") : [];
const kept = lines.filter((line) => {
  const key = line.split("=")[0]?.trim();
  return line.trim() !== "" && !(key && key in values);
});
const keepSiteUrl = lines.find((line) => line.startsWith("NEXT_PUBLIC_SITE_URL="));
const written = Object.entries(values).map(([key, value]) =>
  key === "NEXT_PUBLIC_SITE_URL" && keepSiteUrl ? keepSiteUrl : `${key}=${value}`,
);

writeFileSync(path, [...kept, ...written].join("\n") + "\n");
console.log(`Wrote local Supabase settings to ${path}: ${Object.keys(values).join(", ")}`);
