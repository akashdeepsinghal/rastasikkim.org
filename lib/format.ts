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
