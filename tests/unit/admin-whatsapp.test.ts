import { describe, expect, it } from "vitest";

import { draftWhatsappText, whatsappLink } from "@/lib/admin/whatsapp";

const deadline = "28 December 2026";
const lastDay = new Date("2026-12-28T12:00:00+05:30");

describe("the WhatsApp message to a founder with a draft", () => {
  it("is in the sender's own name and says today is the deadline", () => {
    expect(draftWhatsappText("Akash Singhal", lastDay, deadline)).toBe(
      `Hello, I am Akash Singhal, reaching out to you on behalf of the DC Office under Project RASTA.

This is to inform you that your application is still pending. Today, 28th December, is the final deadline for submission. Kindly complete and submit your application at the earliest, using the same email ID you used for your previous application.

Thank you.`,
    );
  });

  it("still reads well when the sender has no name saved", () => {
    expect(draftWhatsappText(" ", lastDay, deadline)).toMatch(/^Hello, I am reaching out to you/);
  });

  it("says today only on the deadline day in India", () => {
    const before = new Date("2026-12-27T23:59:00+05:30");
    const justAfterMidnight = new Date("2026-12-28T00:01:00+05:30");
    expect(draftWhatsappText("A", before, deadline)).toContain(
      "The final deadline for submission is 28th December.",
    );
    expect(draftWhatsappText("A", justAfterMidnight, deadline)).toContain("Today, 28th December,");
  });

  it.each([
    ["1 January 2027", "1st January"],
    ["2 January 2027", "2nd January"],
    ["3 January 2027", "3rd January"],
    ["11 January 2027", "11th January"],
    ["22 January 2027", "22nd January"],
  ])("writes %s as %s", (date, spoken) => {
    expect(draftWhatsappText("A", lastDay, date)).toContain(`is ${spoken}.`);
  });

  it("is left out once applications close or while the date is not confirmed", () => {
    const after = new Date("2026-12-29T00:00:00+05:30");
    expect(draftWhatsappText("A", after, deadline)).toBeNull();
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
