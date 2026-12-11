import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { findTbc, formatReport } from "../../scripts/check-tbc.mjs";

let dir: string;

function write(path: string, content: string) {
  const full = join(dir, path);
  mkdirSync(join(full, ".."), { recursive: true });
  writeFileSync(full, content);
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "check-tbc-"));
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

describe("check-tbc", () => {
  it("finds nothing in clean output", () => {
    write("index.html", "<h1>Sikkim is a place to build.</h1>");
    expect(findTbc(dir)).toEqual([]);
  });

  it("finds placeholders in HTML, RSC payloads and route bodies", () => {
    write("index.html", '<span data-tbc="">[TBC: cohort dates]</span>');
    write("faq.segments/_full.segment.rsc", '2:["$","span",null,{"children":"[TBC: costs]"}]');
    write("llms.txt.body", "Contact: [TBC: contact email]");
    expect(findTbc(dir)).toEqual([
      { route: "/", label: "cohort dates" },
      { route: "/faq", label: "costs" },
      { route: "/llms.txt", label: "contact email" },
    ]);
  });

  it("ignores server bundles, which always contain the template", () => {
    write("(site)/page.js", "const t = `[TBC: ${label}]`;");
    expect(findTbc(dir)).toEqual([]);
  });

  it("reports each placeholder once per route and decodes HTML entities", () => {
    write("rey.html", "[TBC: Rey&#x27;s community] [TBC: Rey&#x27;s community]");
    write("rey.rsc", "[TBC: Rey's community]");
    expect(findTbc(dir)).toEqual([{ route: "/rey", label: "Rey's community" }]);
  });

  it("formats a report grouped by route", () => {
    const report = formatReport([
      { route: "/", label: "a" },
      { route: "/", label: "b" },
      { route: "/faq", label: "c" },
    ]);
    expect(report).toBe(["  /", "    - a", "    - b", "  /faq", "    - c"].join("\n"));
  });
});
