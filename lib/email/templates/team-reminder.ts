import { factText, isTbc } from "@/content/facts";
import { escapeHtml as escape, oneLine } from "@/lib/email/html";
import type { Email } from "@/lib/email/send";
import { indiaDay } from "@/lib/format";

type Input = {
  to: string;
  name: string | null;
  /** The admin sign-in page. */
  adminUrl: string;
};

/**
 * One key per person per day in India, so two leads (or a retry) send one email. The
 * provider refuses a used key with different content, so the email must read the same
 * all day: it never says who sent it.
 */
export function teamReminderKey(profileId: string, now: Date): string {
  return `rasta-team-reminder-${profileId}-${indiaDay(now)}`;
}

/**
 * Reminds someone on the review team who has never signed in, and says how. Like the
 * welcome email it holds no code or sign-in link: they ask for a code on the page.
 */
export function teamReminderEmail({ to, name, adminUrl }: Input): Email {
  const person = name?.trim() ? oneLine(name) : null;
  const lines = [
    person ? `Hello ${person},` : "Hello,",
    "You are on the RASTA review team but have not signed in yet.",
    `To sign in, open the page below and enter this email address: ${to}. We will email you a 6-digit code. There is no password.`,
    adminUrl,
    "If you have trouble signing in, or were not expecting this, reply to this email and tell us.",
    "The RASTA team",
  ];
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:32px 16px;background:#faf7f1;color:#1f1a17;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:1.6"><div style="max-width:520px;margin:0 auto">
<p style="font-family:Georgia,serif;font-size:20px;font-weight:600;color:#5a1e1c;margin:0 0 24px">RASTA</p>
${lines
  .map((line) =>
    line === adminUrl
      ? `<p style="margin:0 0 16px"><a href="${escape(adminUrl)}" style="color:#2f6f73">Sign in to RASTA Admin</a></p>`
      : `<p style="margin:0 0 16px">${escape(line)}</p>`,
  )
  .join("\n")}
</div></body></html>`;
  const replyTo = factText("contactEmail");
  return {
    to,
    subject: "Reminder: sign in to RASTA Admin",
    text: lines.join("\n\n"),
    html,
    ...(isTbc(replyTo) || !replyTo ? {} : { replyTo }),
  };
}
