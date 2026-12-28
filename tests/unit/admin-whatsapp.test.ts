import { describe, expect, it } from "vitest";

import { draftWhatsappText, whatsappLink } from "@/lib/admin/whatsapp";

const deadline = "28 December 2026";
const lastDay = new Date("2026-12-28T12:00:00+05:30");

describe("the WhatsApp message to a founder with a draft", () => {
  it("is in the sender's own name and says today is the deadline", () => {
    expect(draftWhatsappText("Akash Singhal", lastDay, deadline)).toBe(
      `Hello, I’m Akash Singhal, reaching out on behalf of the DC Office under Project RASTA Sikkim.

Your application is still pending. *The final deadline is today, 28 December, at 10 PM.*

Kindly complete and submit your application at the earliest using the same email ID as your previous application:

https://www.rastasikkim.org/apply

Thank you!`,
    );
  });

  it("still reads well when the sender has no name saved", () => {
    expect(draftWhatsappText(" ", lastDay, deadline)).toMatch(/^Hello, I’m reaching out on behalf/);
  });

  it("says today only on the deadline day in India", () => {
    const before = new Date("2026-12-27T23:59:00+05:30");
    const justAfterMidnight = new Date("2026-12-28T00:01:00+05:30");
    expect(draftWhatsappText("A", before, deadline)).toContain(
      "*The final deadline is 28 December, at 10 PM.*",
    );
    expect(draftWhatsappText("A", justAfterMidnight, deadline)).toContain("is today, 28 December,");
  });

  it("is left out from 10 PM, or while the date is not confirmed", () => {
    const lastMinute = new Date("2026-12-28T21:59:59+05:30");
    const tenPm = new Date("2026-12-28T22:00:00+05:30");
    expect(draftWhatsappText("A", lastMinute, deadline)).not.toBeNull();
    expect(draftWhatsappText("A", tenPm, deadline)).toBeNull();
    expect(draftWhatsappText("A", lastDay, "[TBC: deadline]")).toBeNull();
  });
});

describe("whatsappLink", () => {
  it("types the message in, or opens an empty chat", () => {
    const link = whatsappLink("919000000101", "Hello, A & B\n\nThank you.");
    expect(new URL(link).searchParams.get("text")).toBe("Hello, A & B\n\nThank you.");
    expect(whatsappLink("919000000101", null)).toBe("https://wa.me/919000000101");
  });
});
