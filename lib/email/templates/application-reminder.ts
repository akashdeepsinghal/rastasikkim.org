import { factText, isTbc } from "@/content/facts";
import type { Email } from "@/lib/email/send";
import { escapeHtml as escape } from "@/lib/email/html";

/**
 * The reminder a lead can send to a founder who started but has not sent their
 * application. Wording approved 21 Dec 2026; set `approved` to false to turn
 * reminders off again (the Unfinished tab then offers none and the server refuses).
 * Replies go to the team's inbox (content/facts.ts, contactEmail).
 */
export const reminderWording = { approved: true } as const;

type Input = {
  to: string;
  name: string | null;
  /** Where they continue: the form, in the browser they started in. */
  applyUrl: string;
  /** "28 December 2026" */
  deadline: string;
};

export function applicationReminderEmail({ to, name, applyUrl, deadline }: Input): Email {
  const lines = [
    name ? `Hello ${name},` : "Hello,",
    "You started an application to RASTA but have not sent it yet. Your answers are saved in the browser you used, so you can pick up where you left off.",
    `Applications close on ${deadline}.`,
    applyUrl,
    "If something is stopping you, reply to this email and the team will help.",
    "The RASTA team",
  ];
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:32px 16px;background:#faf7f1;color:#1f1a17;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:1.6"><div style="max-width:520px;margin:0 auto">
<p style="font-family:Georgia,serif;font-size:20px;font-weight:600;color:#5a1e1c;margin:0 0 24px">RASTA</p>
${lines
  .map((line) =>
    line === applyUrl
      ? `<p style="margin:0 0 16px"><a href="${escape(applyUrl)}" style="color:#2f6f73">Continue your application</a></p>`
      : `<p style="margin:0 0 16px">${escape(line)}</p>`,
  )
  .join("\n")}
</div></body></html>`;
  const replyTo = factText("contactEmail");
  return {
    to,
    subject: "Your RASTA application is not sent yet",
    text: lines.join("\n\n"),
    html,
    ...(isTbc(replyTo) || !replyTo ? {} : { replyTo }),
  };
}
