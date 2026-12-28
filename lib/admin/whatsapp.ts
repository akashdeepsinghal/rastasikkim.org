import { factText } from "@/content/facts";
import { applicationsCloseAt } from "@/lib/admin/deadline";
import { indiaDay, withoutYear } from "@/lib/format";
import { SITE_ORIGIN } from "@/lib/seo/site";

/** The time the team gives founders on the deadline day, in India. The form itself stays open. */
const LAST_CALL = { label: "10 PM", time: "22:00:00" };

/**
 * The message WhatsApp opens with when a lead writes to a founder who has not sent
 * their application, in the lead's own name. The lead can change it before sending.
 * Null from 10 PM on the deadline day (or while the deadline is not confirmed): the
 * chat then opens empty. *Asterisks* are WhatsApp's bold.
 */
export function draftWhatsappText(
  senderName: string | null,
  now = new Date(),
  deadline = factText("applicationDeadline"),
): string | null {
  const closeAt = applicationsCloseAt(deadline);
  if (!closeAt) return null;
  const lastDay = indiaDay(closeAt);
  if (now >= new Date(`${lastDay}T${LAST_CALL.time}+05:30`)) return null;

  const name = senderName?.trim();
  const today = indiaDay(now) === lastDay ? "today, " : "";
  return [
    `Hello, I’m ${name ? `${name}, ` : ""}reaching out on behalf of the DC Office under Project RASTA Sikkim.`,
    `Your application is still pending. *The final deadline is ${today}${withoutYear(deadline)}, at ${LAST_CALL.label}.*`,
    "Kindly complete and submit your application at the earliest using the same email ID as your previous application:",
    `${SITE_ORIGIN}/apply`,
    "Thank you!",
  ].join("\n\n");
}

/** Opens a WhatsApp chat, with the message typed in if there is one. */
export function whatsappLink(number: string, text: string | null): string {
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
