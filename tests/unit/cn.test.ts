import { describe, expect, it } from "vitest";

import { cn } from "@/lib/utils";

describe("cn", () => {
  it("keeps a custom text size alongside a text colour", () => {
    expect(cn("text-h1", "text-ink")).toBe("text-h1 text-ink");
  });

  it("lets a later custom text size win", () => {
    expect(cn("text-body", "text-small")).toBe("text-small");
  });

  it("merges palette colours", () => {
    expect(cn("bg-paper", "bg-cream")).toBe("bg-cream");
  });

  it("merges custom container widths", () => {
    expect(cn("max-w-content", "max-w-text")).toBe("max-w-text");
  });

  it("drops falsy values", () => {
    expect(cn("px-4", false && "px-6", undefined)).toBe("px-4");
  });
});
