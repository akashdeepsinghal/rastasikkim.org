#!/usr/bin/env node
/**
 * Fails a production build if any "[TBC" placeholder reaches the prerendered output
 * (CLAUDE.md: placeholders for unconfirmed facts must fail a check before production).
 *
 * Runs after `next build`. It scans the HTML, RSC payloads and route handler bodies
 * that Next.js prerendered into .next/server/app. Server JS bundles are skipped:
 * they always contain the placeholder template, whether or not a page renders one.
 *
 * Strict (exit 1) when VERCEL_ENV=production, TBC_STRICT=1 or --strict is passed.
 * Otherwise it prints a report and exits 0, so preview builds still deploy.
 *
 * Usage: node scripts/check-tbc.mjs [dir] [--strict]
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCANNED_EXTENSIONS = new Set([".html", ".rsc", ".body"]);
const TBC = /\[TBC(?::\s*([^\]<"\\]{0,160}))?/g;

/** @param {string} dir @returns {string[]} */
function listFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...listFiles(path));
    else if (SCANNED_EXTENSIONS.has(extname(entry.name))) files.push(path);
  }
  return files;
}

/** Labels come from HTML, so undo the few entities React writes. */
function decodeEntities(text) {
  return text
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}

/** "index.segments/_full.segment.rsc" -> "/", "faq.html" -> "/faq" */
function routeOf(file) {
  const path = file
    .replace(/\.segments\/.*$/, "")
    .replace(/\.(html|rsc|body)$/, "")
    .replace(/(^|\/)index$/, "");
  return `/${path}`.replace(/\/+/g, "/");
}

/**
 * @param {string} dir build output directory
 * @returns {{ route: string, label: string }[]} unique placeholders per route
 */
export function findTbc(dir) {
  const seen = new Set();
  const hits = [];
  for (const file of listFiles(dir)) {
    const content = readFileSync(file, "utf8");
    for (const match of content.matchAll(TBC)) {
      const route = routeOf(relative(dir, file));
      const label = decodeEntities((match[1] ?? "").trim()) || "(no label)";
      const key = `${route}\u0000${label}`;
      if (seen.has(key)) continue;
      seen.add(key);
      hits.push({ route, label });
    }
  }
  return hits.sort((a, b) => a.route.localeCompare(b.route) || a.label.localeCompare(b.label));
}

/** @param {{ route: string, label: string }[]} hits */
export function formatReport(hits) {
  const byRoute = new Map();
  for (const { route, label } of hits) {
    byRoute.set(route, [...(byRoute.get(route) ?? []), label]);
  }
  const lines = [];
  for (const [route, labels] of byRoute) {
    lines.push(`  ${route}`);
    for (const label of labels) lines.push(`    - ${label}`);
  }
  return lines.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const strict =
    args.includes("--strict") ||
    process.env.TBC_STRICT === "1" ||
    process.env.VERCEL_ENV === "production";
  const dir = resolve(args.find((a) => !a.startsWith("--")) ?? ".next/server/app");

  if (!existsSync(dir)) {
    console.error(`check-tbc: no build output at ${dir}. Run next build first.`);
    process.exit(1);
  }

  const hits = findTbc(dir);
  if (hits.length === 0) {
    console.log("check-tbc: no [TBC placeholders in the build output.");
    return;
  }

  const labels = new Set(hits.map((h) => h.label)).size;
  const routes = new Set(hits.map((h) => h.route)).size;
  const summary = `${labels} unconfirmed fact(s) on ${routes} route(s):\n${formatReport(hits)}`;

  if (strict) {
    console.error(`check-tbc: production build blocked. ${summary}`);
    console.error(
      "Confirm these in content/facts.ts (or remove the placeholders) before deploying.",
    );
    process.exit(1);
  }
  console.warn(`check-tbc: ${summary}\n(Not blocking: this is not a production build.)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main();
}
