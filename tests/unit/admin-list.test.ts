import { describe, expect, it } from "vitest";

import fixture from "../../fixtures/applications.sample.json";
import {
  checksFor,
  checkSummary,
  phoneKey,
  phoneMatches,
  phoneQuery,
  placeDistrict,
} from "@/lib/admin/checks";
import {
  areaCounts,
  buildDraftRows,
  buildListRows,
  categoryCounts,
  defaultFilters,
  draftProgress,
  HELP_AREA_BUTTONS,
  isUndecided,
  nextToReview,
  placesTaken,
  startingFilters,
  STATUS_OPTIONS,
  tabCounts,
  TABS,
  visibleRows,
  type ListFilters,
  type ListRow,
  type ListSource,
} from "@/lib/admin/list";
import type { Answers } from "@/lib/forms/engine";

// The sample data (fixtures/applications.sample.json): 24 invented applications in
// the shape of the real export, answers stored as a string of JSON.
type FixtureRow = (typeof fixture)[number];
const all = fixture as FixtureRow[];
const answersOf = (r: FixtureRow) => JSON.parse(r.answers) as Answers;
const sent = all.filter((r) => r.status !== "draft");
const drafts = all.filter((r) => r.status === "draft");

function source(r: FixtureRow, extra: Partial<ListSource> = {}): ListSource {
  return {
    id: r.id,
    created_at: r.created_at,
    submitted_at: r.submitted_at,
    answers: answersOf(r),
    decision: "in_review",
    duplicate_of: null,
    stepped_aside: false,
    reviews_done: 0,
    score: null,
    ...extra,
  };
}

const rows = buildListRows(
  "local",
  sent.map((r) => source(r)),
);
const byId = (prefix: string): ListRow => rows.find((r) => r.id.startsWith(prefix))!;
const others = rows.map((r) => {
  const a = answersOf(all.find((x) => x.id === r.id)!);
  return {
    id: r.id,
    email: (a.you?.email as string).toLowerCase() || null,
    phone: phoneKey(a.you?.phone as string),
  };
});
const checksOf = (prefix: string) => {
  const r = sent.find((x) => x.id.startsWith(prefix))!;
  return checksFor({ id: r.id, answers: answersOf(r) }, { others });
};
const keysOf = (prefix: string) => byId(prefix).checks.map((c) => c.key);

describe("places", () => {
  it.each([
    ["Gangtok", "home"],
    ["GANGTOK", "home"],
    ["Tadong, Gangtok", "home"],
    ["Singtam / Ranipool", "home"],
    ["Gyalshing", "outside"],
    ["Rhenock", "outside"],
    ["Pakyong Bazar", "outside"],
    ["Namchi, South Sikkim", "outside"],
    ["Siliguri", "outside"],
    ["Mangan / Gangtok", "unclear"],
    ["East Sikkim", "unclear"],
    ["w s", "unclear"],
    ["Kochi", "unclear"],
    ["", "blank"],
  ])("%s is %s", (place, status) => {
    expect(placeDistrict(place).status).toBe(status);
  });

  it("matches whole words only", () => {
    expect(placeDistrict("Gangtokville").status).toBe("unclear");
  });
});

describe("each check, on the sample data", () => {
  it("No contact details: names the blank fields", () => {
    const [check] = checksOf("4e779d4f");
    expect(check).toEqual({
      key: "contact",
      label: "No contact details",
      reason: "Name, email, phone and place were left blank.",
    });
    const partial = checksFor(
      { id: "x", answers: { you: { fullName: "A", email: "", phone: "", location: "Gangtok" } } },
      { others: [] },
    );
    expect(partial[0]).toMatchObject({
      label: "No email and phone",
      reason: "Email and phone were left blank.",
    });
  });

  it("Applied twice: the same email (ignoring case) or the same last ten phone digits", () => {
    const first = checksOf("bab5945f").find((c) => c.key === "twice");
    const second = checksOf("e3e2c940").find((c) => c.key === "twice");
    expect(first?.others).toEqual([sent.find((r) => r.id.startsWith("e3e2c940"))!.id]);
    expect(second?.others).toEqual([sent.find((r) => r.id.startsWith("bab5945f"))!.id]);
    expect(first?.reason).toBe("Another application has the same email and phone number.");

    const byPhone = checksFor(
      { id: "x", answers: { you: { email: "new@example.com", phone: "+91 90000 00102" } } },
      { others: [{ id: "y", email: "other@example.com", phone: "9000000102" }] },
    );
    expect(byPhone.find((c) => c.key === "twice")?.reason).toBe(
      "Another application has the same phone number.",
    );
  });

  it("Outside Gangtok: a known town or district elsewhere", () => {
    expect(checksOf("bab5945f").find((c) => c.key === "outside")?.reason).toBe(
      "“Gyalshing” is in Gyalshing district.",
    );
    expect(keysOf("a90058bc")).toContain("outside");
  });

  it("Place not clear: matches nothing, or more than one district", () => {
    expect(checksOf("e3e2c940").find((c) => c.key === "unclear")?.reason).toBe(
      "“w s” doesn't match a town or district we know.",
    );
    expect(checksOf("4583e8f3").find((c) => c.key === "unclear")?.reason).toBe(
      "“Mangan / Gangtok” could be in Mangan district and Gangtok district.",
    );
  });

  it("Unsure about 4 hours, or Can't give 4 hours when the answer is No", () => {
    expect(checksOf("438c0f30").find((c) => c.key === "hours")?.label).toBe("Unsure about 4 hours");
    const no = checksFor(
      { id: "x", answers: { commitment: { hours: "no", sessions: "yes" } } },
      { others: [] },
    );
    expect(no.find((c) => c.key === "hours")?.label).toBe("Can't give 4 hours");
  });

  it("Unsure about sessions, or Can't attend sessions when the answer is No", () => {
    expect(checksOf("bab5945f").find((c) => c.key === "sessions")?.label).toBe(
      "Unsure about sessions",
    );
    const no = checksFor(
      { id: "x", answers: { commitment: { hours: "yes", sessions: "no" } } },
      { others: [] },
    );
    expect(no.find((c) => c.key === "sessions")?.label).toBe("Can't attend sessions");
  });

  it("Very short answers: the four long answers under 25 words in all", () => {
    const check = checksOf("11401006").find((c) => c.key === "short");
    expect(check?.label).toBe("Very short answers");
    expect(check?.reason).toMatch(/^The four longer answers come to \d+ words in all\.$/);
    expect(keysOf("efe9218d")).not.toContain("short");
  });

  it("Stage and start disagree: not started, but not an idea", () => {
    expect(checksOf("a90058bc").find((c) => c.key === "stage")?.reason).toBe(
      "Says they haven't started selling yet, but describes the business as “Started, but sales aren't regular yet”.",
    );
    expect(byId("a90058bc").checks.map((c) => c.key)).toEqual(["outside", "stage"]);
  });

  it("an application with nothing to check has no checks", () => {
    expect(keysOf("efe9218d")).toEqual([]);
  });

  it("the list shows the first check and how many more", () => {
    expect(byId("bab5945f").checkSummary).toBe("Applied twice, and 2 more");
    expect(byId("4e779d4f").checkSummary).toBe("No contact details");
    expect(checkSummary([])).toBeNull();
  });

  it("checks never change the order of the list", () => {
    const oldest = visibleRows(rows, defaultFilters).map((r) => r.id);
    const bySent = [...sent].sort(
      (a, b) => Date.parse(a.submitted_at!) - Date.parse(b.submitted_at!),
    );
    expect(oldest).toEqual(bySent.map((r) => r.id));
  });
});

describe("the list, with the sample data", () => {
  it("All shows 22 and Draft shows 2", () => {
    const counts = tabCounts(rows, drafts.length);
    expect(counts.all).toBe(22);
    expect(counts.draft).toBe(2);
  });

  it("the help-area buttons count 18, 15, 14, 14, 13", () => {
    const counts = areaCounts(rows, defaultFilters);
    expect(HELP_AREA_BUTTONS.map((a) => counts[a])).toEqual([18, 15, 14, 14, 13]);
  });

  it("help-area counts follow the tab and filters, and clicking one filters the list", () => {
    const outside: ListFilters = { ...defaultFilters, place: ["outside"] };
    const counts = areaCounts(rows, outside);
    const outsideRows = visibleRows(rows, outside);
    expect(counts["market-and-sales"]).toBe(
      outsideRows.filter((r) => r.areas.includes("market-and-sales")).length,
    );
    const sales = visibleRows(rows, { ...outside, area: ["market-and-sales"] });
    expect(sales).toHaveLength(counts["market-and-sales"]!);
  });

  it("shows All five areas when every area is chosen", () => {
    expect(byId("efe9218d").helpLabel).toBe("All five areas");
    expect(rows.filter((r) => r.helpLabel === "All five areas")).toHaveLength(7);
  });

  it("uses short option labels from the form config", () => {
    expect(byId("efe9218d")).toMatchObject({
      stageLabel: "Growing",
      sizeAndAge: "Just me, over 5 years",
    });
  });

  it("searches business, founder and place", () => {
    const search = (q: string) =>
      visibleRows(rows, { ...defaultFilters, q }).map((r) => r.id.slice(0, 8));
    expect(search("hillside")).toEqual(["efe9218d"]);
    expect(search("passang")).toEqual(["efe9218d"]);
    expect(search("rhenock")).toEqual(["a90058bc"]);
  });

  it("finds a phone number however it is typed, whole or in part", () => {
    const found = (typed: string, stored: string) => phoneMatches(stored, phoneQuery(typed)!);
    for (const stored of ["+91 90000 12344", "9000012344", "09000012344", "90000-12344"]) {
      for (const typed of [
        "+91 90000 12344",
        "919000012344",
        "9000012344",
        "090000 12344",
        "0091 90000 12344",
        "+91 90000 123",
        "12344",
      ])
        expect(found(typed, stored), `${typed} in ${stored}`).toBe(true);
      expect(found("90000 12345", stored)).toBe(false);
    }
  });

  it("only treats text as a phone number when it looks like one", () => {
    expect(phoneQuery("+91 90000 12344")).toBe("919000012344");
    for (const text of ["", "+91", "Hillside", "Cafe 9000012344"])
      expect(phoneQuery(text)).toBeNull();
  });

  it("adds the applications the server matched by phone, within the other filters", () => {
    const hit = byId("efe9218d");
    const ids = (f: Partial<ListFilters>) =>
      visibleRows(rows, { ...defaultFilters, q: "90000 12344", ...f }, new Set([hit.id])).map(
        (r) => r.id,
      );
    expect(ids({})).toEqual([hit.id]);
    expect(ids({ tab: "accepted" })).toEqual([]);
  });

  it("filters by stage, place, commitment and checks", () => {
    const count = (f: Partial<ListFilters>) =>
      visibleRows(rows, { ...defaultFilters, ...f }).length;
    expect(count({ stage: ["idea"] })).toBe(rows.filter((r) => r.stage === "idea").length);
    // "w s", "Mangan / Gangtok", "Dikchu, Sikkim", and the blank place.
    expect(count({ place: ["unclear"] })).toBe(4);
    expect(count({ commitment: "unsure" })).toBe(5);
    expect(count({ check: "none" }) + count({ check: "some" })).toBe(22);
  });

  it("matches any of several choices in one filter, and every filter together", () => {
    const count = (f: Partial<ListFilters>) =>
      visibleRows(rows, { ...defaultFilters, ...f }).length;
    const either = rows.filter((r) => r.stage === "selling" || r.stage === "growing");
    expect(count({ stage: ["selling", "growing"] })).toBe(either.length);
    expect(either.length).toBeGreaterThan(count({ stage: ["growing"] }));
    expect(count({ stage: ["selling", "growing"], place: ["home", "unclear"] })).toBe(
      either.filter((r) => r.placeStatus !== "outside").length,
    );
    expect(count({ place: ["home", "outside", "unclear"] })).toBe(count({}));
    expect(count({ area: ["operations", "funding-readiness"] })).toBe(
      rows.filter((r) => r.areas.includes("operations") || r.areas.includes("funding-readiness"))
        .length,
    );
  });

  it("filters by who is assigned", () => {
    const [first, second] = sent;
    const assigned = buildListRows(
      "local",
      sent.map((r) =>
        source(r, {
          assignee:
            r.id === first!.id
              ? { id: "me", name: "Me", me: true }
              : r.id === second!.id
                ? { id: "bea", name: "Bea", me: false }
                : undefined,
        }),
      ),
    );
    const shown = (...assignee: string[]) =>
      visibleRows(assigned, { ...defaultFilters, assignee }).map((r) => r.id);
    expect(shown("me")).toEqual([first!.id]);
    expect(shown("bea")).toEqual([second!.id]);
    expect(shown("none")).toHaveLength(sent.length - 2);
    expect(shown("me", "bea")).toEqual([first!.id, second!.id]);
    expect(shown("me", "none")).toHaveLength(sent.length - 1);
    expect(shown()).toHaveLength(sent.length);
  });

  it("a duplicate stops the other application showing Applied twice", () => {
    const twin = sent.find((r) => r.id.startsWith("e3e2c940"))!;
    const marked = buildListRows(
      "local",
      sent.map((r) =>
        source(r, r.id === twin.id ? { decision: "duplicate", duplicate_of: "x" } : {}),
      ),
    );
    expect(marked.find((r) => r.id.startsWith("bab5945f"))!.checks.map((c) => c.key)).not.toContain(
      "twice",
    );
  });

  it("leaves duplicates out of every tab, count and search", () => {
    const twin = sent.find((r) => r.id.startsWith("e3e2c940"))!;
    const marked = buildListRows(
      "local",
      sent.map((r) =>
        source(r, r.id === twin.id ? { decision: "duplicate", duplicate_of: "x" } : {}),
      ),
    );
    const shown = (f: Partial<ListFilters>, hits?: Set<string>) =>
      visibleRows(marked, { ...defaultFilters, ...f }, hits).map((r) => r.id);
    for (const { key } of TABS) expect(shown({ tab: key })).not.toContain(twin.id);
    expect(shown({})).toHaveLength(sent.length - 1);
    expect(tabCounts(marked, 0).all).toBe(sent.length - 1);
    expect(shown({ q: "0000" }, new Set([twin.id]))).toEqual([]);
  });

  it("never sends emails or phone numbers to the browser", () => {
    const json = JSON.stringify(rows);
    expect(json).not.toContain("@example.com");
    expect(json).not.toMatch(/9000000\d{3}/);
  });
});

describe("decisions, reviews and scores", () => {
  const decided = buildListRows("local", [
    source(sent[0]!),
    source(sent[1]!, { reviews_done: 1, score: "3.2" }),
    source(sent[2]!, { decision: "interview" }),
    source(sent[3]!, { decision: "accepted", reviews_done: 2, score: 3.7 }),
    source(sent[4]!, { decision: "shortlisted" }),
  ]);

  it("the next application to review is in review, unreviewed, and not one you stepped aside from", () => {
    const at = (id: string, day: number, extra: Partial<ListSource> = {}): ListSource => ({
      ...source(sent[0]!),
      id,
      submitted_at: `2026-12-${10 + day}T10:00:00Z`,
      ...extra,
    });
    const list = [
      at("e", 5),
      at("a", 1),
      at("b", 2, { reviews_done: 1 }),
      at("c", 3, { stepped_aside: true }),
      at("d", 4, { decision: "accepted" }),
    ];
    // One review is enough, so b is skipped; then c, d; and after the last, from the start.
    expect(nextToReview(list, "a")).toBe("e");
    expect(nextToReview(list, "e")).toBe("a");
    expect(nextToReview(list, "c")).toBe("e");
    expect(nextToReview([at("a", 1), at("b", 2, { reviews_done: 1 })], "a")).toBeNull();

    // Yours first, then ones nobody has, then a teammate's.
    const mine = { assignee: { id: "me", name: "Me", me: true } };
    const theirs = { assignee: { id: "bea", name: "Bea", me: false } };
    const three = [at("a", 1), at("b", 2, theirs), at("c", 3), at("d", 4, mine)];
    expect(nextToReview(three, "a")).toBe("d");
    expect(nextToReview(three, "d")).toBe("a");
    expect(nextToReview(three.slice(0, 3), "a")).toBe("c");
    expect(nextToReview(three.slice(0, 2), "a")).toBe("b");
  });

  it("decision tabs", () => {
    expect(visibleRows(decided, { ...defaultFilters, tab: "interview" }).map((r) => r.id)).toEqual([
      sent[2]!.id,
    ]);
    expect(visibleRows(decided, { ...defaultFilters, tab: "accepted" }).map((r) => r.id)).toEqual([
      sent[3]!.id,
    ]);
    expect(
      visibleRows(decided, { ...defaultFilters, tab: "shortlisted" }).map((r) => r.id),
    ).toEqual([sent[4]!.id]);
  });

  it("shortlisted is a step before accepted: counted on its own, and not decided yet", () => {
    expect(placesTaken(decided)).toEqual({ accepted: 1, shortlisted: 1, interview: 1 });
    expect(STATUS_OPTIONS.map(([status]) => status).filter(isUndecided)).toEqual([
      "in_review",
      "interview",
      "shortlisted",
    ]);
  });

  it("filters by status in the All tab, any of several, and not in the others", () => {
    const shown = (patch: Partial<ListFilters>) =>
      visibleRows(decided, { ...defaultFilters, ...patch }).map((r) => r.decision);
    expect(new Set(shown({ status: ["in_review"] }))).toEqual(new Set(["in_review"]));
    expect(new Set(shown({ status: ["interview", "accepted"] }))).toEqual(
      new Set(["interview", "accepted"]),
    );
    expect(shown({ tab: "accepted", status: ["interview"] })).toEqual(shown({ tab: "accepted" }));
  });

  it("opens on the highest AI Score, or the oldest for those who see no AI Scores", () => {
    expect(startingFilters(true)).toEqual({ ...defaultFilters, sort: "ai" });
    expect(startingFilters(false)).toEqual({ ...defaultFilters, sort: "old" });
  });

  it("highest score first, and no score (none yet, or hidden) last", () => {
    const order = visibleRows(decided, { ...defaultFilters, sort: "score" }).map((r) => r.score);
    expect(order).toEqual([3.7, 3.2, null, null, null]);
  });
});

describe("drafts", () => {
  const draft = (answers: Answers, reminded: string[] = []) => ({
    id: "d",
    created_at: "2026-12-15T04:35:00Z",
    answers,
    answers_updated_at: "2026-12-16T04:35:00Z",
    application_reminders: reminded.map((sent_on) => ({ sent_on })),
  });
  const you = { fullName: "Kunal Dutta", email: "kunal23@example.com" };
  // 1 am on 17 December in India, still the 16th in UTC.
  const now = new Date("2026-12-16T19:30:00Z");

  it("are the same rows as sent applications, with the step reached by name", () => {
    const [row] = buildDraftRows("local", [
      draft({ you, business: { businessName: "Tea Co" }, help: { areas: [], goal: "" } }),
    ]);
    expect(row).toMatchObject({
      founder: "Kunal Dutta",
      business: "Tea Co",
      checks: [],
      draft: {
        lastStep: 2,
        totalSteps: 5,
        stepName: "About your business",
        savedLabel: "16 Dec, 10:05 am",
        reminder: "ready",
      },
    });
  });

  it("show only in the Draft tab", () => {
    const draftRows = buildDraftRows("local", [draft({ you })]);
    expect(visibleRows(draftRows, { ...defaultFilters, tab: "draft" })).toHaveLength(1);
    expect(visibleRows(draftRows, defaultFilters)).toHaveLength(0);
    expect(visibleRows(rows, { ...defaultFilters, tab: "draft" })).toHaveLength(0);
  });

  it("offer one reminder per India day, and only with an email address", () => {
    const reminder = (d: ReturnType<typeof draft>) => draftProgress("local", d, now).reminder;
    expect(reminder(draft({ you }, ["2026-12-16"]))).toBe("ready");
    expect(reminder(draft({ you }, ["2026-12-17"]))).toBe("sent-today");
    expect(reminder(draft({ you: { fullName: "No Email", email: "" } }))).toBe("no-email");
    expect(draftProgress("residency", draft({}), now)).toMatchObject({
      lastStep: 0,
      stepName: null,
      reminder: null,
    });
  });
});

describe("reminders stop when applications close", () => {
  it("closes at the end of the deadline day, India time", async () => {
    const { applicationsCloseAt, applicationsClosed } = await import("@/lib/admin/deadline");
    const closeAt = applicationsCloseAt("28 December 2026");
    expect(closeAt?.toISOString()).toBe("2026-12-28T18:29:59.999Z");
    expect(applicationsClosed(new Date("2026-12-28T23:00:00+05:30"), closeAt)).toBe(false);
    expect(applicationsClosed(new Date("2026-12-29T00:00:01+05:30"), closeAt)).toBe(true);
    expect(applicationsCloseAt("[TBC: application deadline]")).toBeNull();
  });
});

describe("sectors and segments", () => {
  const [a, b, c] = sent;
  const sorted = buildListRows("local", [
    source(a!, { categories: { sectors: ["food"], segments: ["d2c", "b2b"] } }),
    source(b!, { categories: { sectors: ["food", "tourism"], segments: [] } }),
    source(c!),
  ]);
  const found = (patch: Partial<ListFilters>) =>
    visibleRows(sorted, { ...defaultFilters, ...patch })
      .map((r) => r.id)
      .sort();
  const ids = (...list: (FixtureRow | undefined)[]) => list.map((r) => r!.id).sort();

  it("says them in one line, and nothing until they are set", () => {
    expect(sorted.map((r) => r.categoryLine)).toEqual([
      "Food and drink · D2C, B2B",
      "Food and drink, Tourism and hospitality",
      null,
    ]);
  });

  it("filters by any of the chosen ones, and by not set", () => {
    expect(found({ sector: ["food"] })).toEqual(ids(a, b));
    expect(found({ sector: ["tourism", "health"] })).toEqual(ids(b));
    expect(found({ sector: ["none"] })).toEqual(ids(c));
    expect(found({ segment: ["b2b"] })).toEqual(ids(a));
    expect(found({ segment: ["none"] })).toEqual(ids(b, c));
    expect(found({ sector: ["food"], segment: ["none"] })).toEqual(ids(b));
  });

  it("counts what each choice would show, within the other filters but not its own", () => {
    const counts = (key: "sector" | "segment", patch: Partial<ListFilters> = {}) =>
      categoryCounts(sorted, { ...defaultFilters, ...patch }, key);
    expect(counts("sector")).toEqual({ food: 2, tourism: 1, none: 1 });
    expect(counts("sector", { sector: ["tourism"] })).toEqual({ food: 2, tourism: 1, none: 1 });
    expect(counts("sector", { segment: ["b2b"] })).toEqual({ food: 1 });
    expect(counts("segment")).toEqual({ d2c: 1, b2b: 1, none: 2 });
  });

  it("does not hide drafts, which are not sorted", () => {
    const rowsOf = buildDraftRows(
      "local",
      drafts.map((d) => ({
        id: d.id,
        created_at: d.created_at,
        answers: answersOf(d),
        answers_updated_at: d.created_at,
        application_reminders: [],
      })),
    );
    const shown = visibleRows(rowsOf, { ...defaultFilters, tab: "draft", sector: ["food"] });
    expect(shown).toHaveLength(drafts.length);
  });
});
