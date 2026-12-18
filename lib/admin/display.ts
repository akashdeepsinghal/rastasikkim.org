/*
 * How the application page shows founders' answers (docs/admin-handoff.md,
 * "Display rules"). Never rewrite a founder's words: trim spaces, keep spelling,
 * capitals and line breaks. React escapes all text.
 */

/** WhatsApp link digits: 10 digits, or 11 starting with 0, become 91 plus the last ten. */
export function whatsappNumber(phone: string): string | null {
  const compact = phone.trim().replace(/[\s-]/g, "");
  if (/^\d{10}$/.test(compact)) return `91${compact}`;
  if (/^0\d{10}$/.test(compact)) return `91${compact.slice(1)}`;
  // Already international: +91..., +977...
  if (/^\+\d{11,15}$/.test(compact)) return compact.slice(1);
  return null;
}

const TRACKING = /^(utm_\w+|fbclid|gclid|igsh|igshid|si|ref|ref_src|mc_cid|mc_eid)$/i;

/**
 * A link the page can open safely: https:// added if missing, http and https only.
 * `text` is short and leaves out tracking parameters; `href` keeps the address as given.
 */
export function safeLink(value: string): { href: string; text: string } | null {
  const raw = value.trim();
  if (raw === "") return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (!url.hostname.includes(".")) return null;
  const kept = [...url.searchParams.entries()].filter(([key]) => !TRACKING.test(key));
  const query = kept.length ? `?${new URLSearchParams(kept).toString()}` : "";
  const host = url.hostname.replace(/^www\./, "");
  const path = url.pathname.replace(/\/$/, "");
  return { href: url.toString(), text: `${host}${path}${query}` };
}

export const LONG_ANSWER_WORDS = 110;
export const PREVIEW_WORDS = 70;

/**
 * Long answers: over 110 words, show the first 70 (as typed, line breaks kept)
 * and a "Read all N words" button.
 */
export function longAnswer(text: string): { words: number; preview: string | null } {
  const trimmed = text.trim();
  const matches = [...trimmed.matchAll(/\S+/g)];
  const words = matches.length;
  if (words <= LONG_ANSWER_WORDS) return { words, preview: null };
  const last = matches[PREVIEW_WORDS - 1]!;
  return { words, preview: `${trimmed.slice(0, last.index + last[0].length)}…` };
}

/** Over 44 characters, the page title drops from 40px to 28px. */
export function isLongTitle(name: string): boolean {
  return name.trim().length > 44;
}
