import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The tokens CLAUDE.md fixes. If this test fails, the CSS drifted from the brief.
const expected = {
  paper: "#faf7f1",
  cream: "#f1ece2",
  line: "#e3dbcd",
  ink: "#1f1a17",
  "ink-soft": "#5b524c",
  wine: "#5a1e1c",
  teal: "#2f6f73",
  saffron: "#d99a2b",
  surface: "#fffdf9",
  error: "#a3231f",
  check: "#8a5200",
  "check-bg": "#f7ecd3",
} as const;

type Token = keyof typeof expected;

const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");

function readTokens(): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const match of css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) {
    const [, name, hex] = match;
    if (name && hex) tokens[name] = hex.toLowerCase();
  }
  return tokens;
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: Token, b: Token): number {
  const [hi, lo] = [luminance(expected[a]), luminance(expected[b])].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe("design tokens", () => {
  it("match the values in CLAUDE.md", () => {
    const tokens = readTokens();
    for (const [name, hex] of Object.entries(expected)) {
      expect(tokens[name], `--color-${name}`).toBe(hex);
    }
  });

  // WCAG 2.2 AA: 4.5:1 for body text.
  it.each([
    ["ink", "paper"],
    ["ink", "cream"],
    ["ink-soft", "paper"],
    ["ink-soft", "cream"],
    ["teal", "paper"],
    ["teal", "cream"],
    ["paper", "wine"],
    ["ink", "saffron"],
    ["ink", "surface"],
    ["ink-soft", "surface"],
    ["teal", "surface"],
    ["error", "paper"],
    ["error", "surface"],
    ["check", "paper"],
    ["check", "surface"],
    ["check", "check-bg"],
    ["ink", "check-bg"],
  ] as const)("%s text on %s passes AA", (fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("saffron is not readable as text on light backgrounds (so we never use it that way)", () => {
    expect(contrast("saffron", "paper")).toBeLessThan(4.5);
  });
});
