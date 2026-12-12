import { describe, expect, it } from "vitest";

import { faqGroups, homeFaq, TO_BE_ANNOUNCED } from "@/content/faq";
import { copyText } from "@/lib/copy";

const items = faqGroups.flatMap((g) => g.items);

describe("content/faq", () => {
  it("is grouped by the two paths, then Rey, applying and international founders", () => {
    expect(faqGroups.map((g) => g.title)).toEqual([
      "Founders from Sikkim",
      "Founders globally",
      "Living in Rey",
      "Applying",
      "International founders",
    ]);
    for (const group of faqGroups) expect(group.items.length).toBeGreaterThan(0);
  });

  it("uses unique anchors across groups and questions", () => {
    const ids = [...faqGroups.map((g) => g.id), ...items.map((i) => i.id)];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("puts the twelve programme questions on the homepage, with unique anchors", () => {
    expect(homeFaq).toHaveLength(12);
    expect(new Set(homeFaq.map((i) => i.id)).size).toBe(12);
    expect(homeFaq[0]?.question).toBe("Who can apply?");
    expect(homeFaq.at(-1)?.question).toBe("What happens at the Impact Investors Summit?");
  });

  it("keeps the homepage questions about founders in Sikkim only", () => {
    for (const item of homeFaq) {
      const text = `${item.question} ${copyText(item.answer)}`;
      expect(text).not.toMatch(/residency|globally|outside India|permit|visa/i);
      expect(copyText(item.answer)).not.toContain("[TBC");
    }
  });

  it("never promises funding on the homepage", () => {
    const funding = homeFaq.find((i) => i.id === "funding")!;
    expect(copyText(funding.answer)).toMatch(/does not promise funding/);
  });

  it("answers cost and benefit questions with 'To be announced.'", () => {
    const tba = items.filter((i) => i.answer === TO_BE_ANNOUNCED).map((i) => i.question);
    for (const q of tba) expect(q).toMatch(/cost|pay|funding|stipend|equity|visa|permit/i);
  });

  it("resolves every answer to text", () => {
    for (const item of items) expect(copyText(item.answer).trim()).not.toBe("");
  });
});
