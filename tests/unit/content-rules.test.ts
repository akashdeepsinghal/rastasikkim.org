import { existsSync, readdirSync, readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Non-negotiable content rules from CLAUDE.md and plan section B, checked over
 * every file that carries public copy.
 */

const root = process.cwd();
const copyDirs = ["content", "app/(site)", "components/site", "components/home", "lib/forms"];
const internalNotes = /^\s*(note:|\/\/|\*|\/\*)/; // comments and internal notes in facts.ts

function copyFiles(): string[] {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if ([".ts", ".tsx", ".md", ".mdx"].includes(extname(entry.name))) files.push(path);
    }
  };
  for (const dir of copyDirs) if (existsSync(join(root, dir))) walk(join(root, dir));
  return files;
}

function offendingLines(pattern: RegExp, { skipNotes = false } = {}): string[] {
  const hits: string[] = [];
  for (const file of copyFiles()) {
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, i) => {
        if (skipNotes && internalNotes.test(line)) return;
        if (pattern.test(line)) hits.push(`${relative(root, file)}:${i + 1}: ${line.trim()}`);
      });
  }
  return hits;
}

describe("content rules", () => {
  it("has copy files to check", () => {
    expect(copyFiles().length).toBeGreaterThan(0);
  });

  it("uses no em dashes", () => {
    expect(offendingLines(/—/)).toEqual([]);
  });

  it("states no money, budget or funding amounts", () => {
    expect(
      offendingLines(/₹|\bRs\.?\s?\d|\bINR\b|\blakhs?\b|\bcrores?\b|\bCSR\b/i, { skipNotes: true }),
    ).toEqual([]);
  });

  it("avoids words the plan rules out for public pages", () => {
    expect(
      offendingLines(/\b(beneficiar(y|ies)|scheme|retreat|getaway|funded by)\b/i, {
        skipNotes: true,
      }),
    ).toEqual([]);
  });
});
