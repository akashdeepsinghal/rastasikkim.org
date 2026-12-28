import { factText } from "@/content/facts";
import { applicationsClosed, applicationsCloseAt } from "@/lib/admin/deadline";
import { indiaDay, withoutYear } from "@/lib/format";

/** "28 December 2026" -> "28th December" */
function spokenDay(date: string): string {
  return withoutYear(date).replace(/^\d{1,2}/, (digits) => {
    const day = Number(digits);
    const teen = day >= 11 && day <= 13;
    const suffix = teen ? "th" : (["th", "st", "nd", "rd"][day % 10] ?? "th");
    return `${day}${suffix}`;
  });
}

/**
 * The message WhatsApp opens with when a lead writes to a founder who has not sent
 * their application, in the lead's own name. The lead can change it before sending.
 * Null once applications close (or while the deadline is not confirmed): the chat
 * then opens empty.
 */
export function draftWhatsappText(
  senderName: string | null,
  now = new Date(),
  deadline = factText("applicationDeadline"),
): string | null {
  const closeAt = applicationsCloseAt(deadline);
  if (!closeAt || applicationsClosed(now, closeAt)) return null;

  const name = senderName?.trim();
  const day = spokenDay(deadline);
  const lastDay = indiaDay(now) === indiaDay(closeAt);
  return [
    `Hello, I am ${name ? `${name}, ` : ""}reaching out to you on behalf of the DC Office under Project RASTA.`,
    `This is to inform you that your application is still pending. ${
      lastDay
        ? `Today, ${day}, is the final deadline for submission.`
        : `The final deadline for submission is ${day}.`
    } Kindly complete and submit your application at the earliest, using the same email ID you used for your previous application.`,
    "Thank you.",
  ].join("\n\n");
}

/** Opens a WhatsApp chat, with the message typed in if there is one. */
export function whatsappLink(number: string, text: string | null): string {
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
