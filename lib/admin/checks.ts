/*
 * Checks: what a reviewer should look at (docs/admin-handoff.md, "Checks"). They
 * never change a score, a status or the order of the list. One module, shared by
 * the list and the application page, free of server-only code.
 */
import { ambiguousPlaces, homeDistrict, placeDistricts } from "@/content/places";
import { countWords, type Answers } from "@/lib/forms/engine";
import { localForm } from "@/lib/forms/local";

export type CheckKey =
  "contact" | "twice" | "outside" | "unclear" | "hours" | "sessions" | "short" | "stage";

/** In the order the list and the page show them. */
export const CHECK_KEYS: readonly CheckKey[] = [
  "contact",
  "twice",
  "outside",
  "unclear",
  "hours",
  "sessions",
  "short",
  "stage",
];

export type Check = {
  key: CheckKey;
  /** A few words, for the list. */
  label: string;
  /** One sentence, for the application page. */
  reason: string;
  /** For "Applied twice": the other applications. */
  others?: string[];
};

// ---------------------------------------------------------------------------
// Answers
// ---------------------------------------------------------------------------

function text(answers: Answers, step: string, field: string): string {
  const value = answers[step]?.[field];
  return typeof value === "string" ? value.trim() : "";
}

export function normaliseEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  return email.includes("@") ? email : null;
}

/** The last ten digits of a phone number, or null if it has fewer. */
export function phoneKey(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : null;
}

/**
 * The digits to look for when search text is a phone number, or part of one (four
 * digits or more, with any spaces, dashes, dots or brackets); null for other text.
 */
export function phoneQuery(text: string): string | null {
  if (!/^[\d\s()+.-]+$/.test(text)) return null;
  const digits = text.replace(/\D/g, "");
  return digits.length >= 4 ? digits : null;
}

/** Whether a phone number has these digits, with or without +91 or a leading 0 on either. */
export function phoneMatches(phone: string, query: string): boolean {
  const digits = phone.replace(/\D/g, "");
  if (digits.includes(query)) return true;
  const key = phoneKey(digits);
  if (!key) return false;
  return `91${key}`.includes(query) || `0${key}`.includes(query) || phoneKey(query) === key;
}

// ---------------------------------------------------------------------------
// Places
// ---------------------------------------------------------------------------

export type PlaceStatus = "home" | "outside" | "unclear" | "blank";
export type PlaceResult = { status: PlaceStatus; districts: string[] };

function words(value: string): string {
  return ` ${value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()} `;
}

const placeIndex: { name: string; districts: readonly string[] }[] = [
  ...Object.entries(placeDistricts).flatMap(([district, names]) =>
    names.map((name) => ({ name: words(name), districts: [district] })),
  ),
  ...Object.entries(ambiguousPlaces).map(([name, districts]) => ({ name: words(name), districts })),
];

/** Which district a typed place is in, if it names exactly one. */
export function placeDistrict(place: string): PlaceResult {
  if (place.trim() === "") return { status: "blank", districts: [] };
  const haystack = words(place);
  // District -> where it is first named, so districts read in the founder's order.
  const found = new Map<string, number>();
  for (const entry of placeIndex) {
    const at = entry.name.trim() === "" ? -1 : haystack.indexOf(entry.name);
    if (at < 0) continue;
    for (const district of entry.districts) {
      found.set(district, Math.min(found.get(district) ?? at, at));
    }
  }
  const districts = [...found.entries()].sort((a, b) => a[1] - b[1]).map(([d]) => d);
  if (districts.length !== 1) return { status: "unclear", districts };
  return { status: districts[0] === homeDistrict ? "home" : "outside", districts };
}

function list(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

// ---------------------------------------------------------------------------
// The checks
// ---------------------------------------------------------------------------

/** Another sent application, for "Applied twice". Leave out ones marked as duplicates. */
export type OtherApplication = { id: string; email: string | null; phone: string | null };

export type CheckOptions = {
  /** Every other sent application of the same type. */
  others: readonly OtherApplication[];
  /** The label of the "stage" option chosen, for the reason text. */
  stageLabel?: (value: string) => string;
};

function localStageLabel(value: string): string {
  for (const step of localForm.steps) {
    const field = step.fields.find((f) => f.name === "stage");
    if (field && "options" in field)
      return field.options.find((o) => o.value === value)?.label ?? value;
  }
  return value;
}

const LONG_ANSWERS: readonly [string, string][] = [
  ["business", "building"],
  ["help", "challenge"],
  ["help", "goal"],
  ["help", "whyRasta"],
];

const SHORT_ANSWERS_UNDER = 25;

/** Every check that applies to one local application, in list order. */
export function checksFor(
  application: { id: string; answers: Answers },
  { others, stageLabel = localStageLabel }: CheckOptions,
): Check[] {
  const { answers } = application;
  const checks: Check[] = [];

  // No contact details: name only the fields that are blank.
  const contact = {
    name: text(answers, "you", "fullName"),
    email: text(answers, "you", "email"),
    phone: text(answers, "you", "phone"),
    place: text(answers, "you", "location"),
  };
  const blank = Object.entries(contact)
    .filter(([, value]) => value === "")
    .map(([field]) => field);
  if (blank.length > 0) {
    const fields = list(blank);
    checks.push({
      key: "contact",
      label: blank.length === 4 ? "No contact details" : `No ${fields}`,
      reason: `${fields.charAt(0).toUpperCase()}${fields.slice(1)} ${blank.length === 1 ? "was" : "were"} left blank.`,
    });
  }

  // Applied twice: same email (ignoring case) or the same last ten phone digits.
  const email = normaliseEmail(contact.email);
  const phone = phoneKey(contact.phone);
  const sameEmail = email ? others.filter((o) => o.id !== application.id && o.email === email) : [];
  const samePhone = phone ? others.filter((o) => o.id !== application.id && o.phone === phone) : [];
  const twins = [...new Set([...sameEmail, ...samePhone].map((o) => o.id))];
  if (twins.length > 0) {
    const what =
      sameEmail.length > 0 && samePhone.length > 0
        ? "the same email and phone number"
        : sameEmail.length > 0
          ? "the same email"
          : "the same phone number";
    checks.push({
      key: "twice",
      label: "Applied twice",
      reason: `${twins.length === 1 ? "Another application has" : `${twins.length} other applications have`} ${what}.`,
      others: twins,
    });
  }

  // Place.
  const place = placeDistrict(contact.place);
  if (place.status === "outside") {
    const [district] = place.districts;
    checks.push({
      key: "outside",
      label: "Outside Gangtok",
      reason:
        district === "outside Sikkim"
          ? `“${contact.place}” is outside Sikkim.`
          : `“${contact.place}” is in ${district} district.`,
    });
  } else if (place.status === "unclear") {
    checks.push({
      key: "unclear",
      label: "Place not clear",
      reason:
        place.districts.length > 1
          ? `“${contact.place}” could be in ${list(place.districts.map((d) => (d === "outside Sikkim" ? d : `${d} district`)))}.`
          : `“${contact.place}” doesn't match a town or district we know.`,
    });
  }

  // Commitment.
  const hours = text(answers, "commitment", "hours");
  if (hours !== "yes") {
    checks.push(
      hours === "no"
        ? {
            key: "hours",
            label: "Can't give 4 hours",
            reason: "Answered No to giving about four hours every week.",
          }
        : {
            key: "hours",
            label: "Unsure about 4 hours",
            reason: hours
              ? "Isn't sure yet about giving about four hours every week."
              : "Didn't answer whether they can give about four hours every week.",
          },
    );
  }
  const sessions = text(answers, "commitment", "sessions");
  if (sessions !== "yes") {
    checks.push(
      sessions === "no"
        ? {
            key: "sessions",
            label: "Can't attend sessions",
            reason: "Answered No to attending programme sessions.",
          }
        : {
            key: "sessions",
            label: "Unsure about sessions",
            reason: sessions
              ? "Isn't sure yet about attending programme sessions."
              : "Didn't answer whether they can attend programme sessions.",
          },
    );
  }

  // Very short answers.
  const total = LONG_ANSWERS.reduce(
    (sum, [step, field]) => sum + countWords(text(answers, step, field)),
    0,
  );
  if (total < SHORT_ANSWERS_UNDER) {
    checks.push({
      key: "short",
      label: "Very short answers",
      reason: `The four longer answers come to ${total} ${total === 1 ? "word" : "words"} in all.`,
    });
  }

  // Stage and start disagree.
  const started = text(answers, "business", "started");
  const stage = text(answers, "business", "stage");
  if (started === "not-yet" && stage !== "" && stage !== "idea") {
    checks.push({
      key: "stage",
      label: "Stage and start disagree",
      reason: `Says they haven't started selling yet, but describes the business as “${stageLabel(stage)}”.`,
    });
  }

  return checks;
}

/** "No contact details", or "Applied twice, and 2 more". */
export function checkSummary(checks: readonly Pick<Check, "label">[]): string | null {
  const [first, ...rest] = checks;
  if (!first) return null;
  return rest.length > 0 ? `${first.label}, and ${rest.length} more` : first.label;
}
