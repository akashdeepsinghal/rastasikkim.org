const dateFormat = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "2026-12-11" -> "11 Dec 2026" */
export function formatDate(isoDate: string): string {
  return dateFormat.format(new Date(`${isoDate}T00:00:00Z`));
}

const months = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

function iso(day: string, month: string, year: string): string | null {
  const m = months.indexOf(month.toLowerCase());
  const d = Number(day);
  if (m < 0 || d < 1 || d > 31) return null;
  return `${year}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

/**
 * "4 January 2027" -> { start: "2027-01-04", end: "2027-01-04" }
 * "4 January to 15 March 2027" -> { start: "2027-01-04", end: "2027-03-15" }
 * Anything else (including a TBC marker) -> null.
 */
export function parseDateSpan(text: string): { start: string; end: string } | null {
  const single = text.match(/^(\d{1,2}) ([A-Za-z]+) (\d{4})$/);
  if (single) {
    const date = iso(single[1]!, single[2]!, single[3]!);
    return date ? { start: date, end: date } : null;
  }
  const range = text.match(/^(\d{1,2}) ([A-Za-z]+)(?: (\d{4}))? to (\d{1,2}) ([A-Za-z]+) (\d{4})$/);
  if (range) {
    const endYear = range[6]!;
    const start = iso(range[1]!, range[2]!, range[3] ?? endYear);
    const end = iso(range[4]!, range[5]!, endYear);
    return start && end && start <= end ? { start, end } : null;
  }
  return null;
}

/**
 * "March 2027" -> { start: "2027-03-01", end: "2027-03-31" }
 * "January to March 2027" -> { start: "2027-01-01", end: "2027-03-31" }
 * Anything else -> null. Kept apart from parseDateSpan so deadlines always need an exact day.
 */
export function parseMonthSpan(text: string): { start: string; end: string } | null {
  const match = text.match(/^(?:([A-Za-z]+) to )?([A-Za-z]+) (\d{4})$/);
  if (!match) return null;
  const year = match[3]!;
  const last = months.indexOf(match[2]!.toLowerCase());
  if (last < 0) return null;
  const lastDay = new Date(Date.UTC(Number(year), last + 1, 0)).getUTCDate();
  const start = iso("1", match[1] ?? match[2]!, year);
  const end = iso(String(lastDay), match[2]!, year);
  return start && end && start <= end ? { start, end } : null;
}

/** "2026-12-28", 1 -> "2026-12-29" */
export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const indiaDateTime = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

/** A stored UTC timestamp in India time: "2026-12-14T06:23:00Z" -> "14 Dec 2026, 11:53 am" */
export function formatIndiaDateTime(timestamp: string | Date): string {
  return indiaDateTime.format(typeof timestamp === "string" ? new Date(timestamp) : timestamp);
}

const indiaDayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" });

/** The date in India, as Postgres writes it: "2026-12-14" */
export function indiaDay(date: Date): string {
  return indiaDayFormat.format(date);
}

/** "28 December 2026" -> "28 December". Leaves anything else (a TBC marker) as it is. */
export function withoutYear(date: string): string {
  return date.replace(/^(\d{1,2} [A-Za-z]+) \d{4}$/, "$1");
}
