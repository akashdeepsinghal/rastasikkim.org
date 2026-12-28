import { factText, isTbc } from "@/content/facts";
import type { TeamRole } from "@/lib/auth/roles";
import { escapeHtml as escape, oneLine } from "@/lib/email/html";
import type { Email } from "@/lib/email/send";

type Input = {
  to: string;
  name: string | null;
  role: TeamRole;
  /** The lead who added them, if their name is saved. */
  addedBy: string | null;
  /** The admin sign-in page. */
  adminUrl: string;
};

const roles: Record<TeamRole, { as: string; can: string }> = {
  reviewer: {
    as: "a reviewer",
    can: "You can read sent applications, review them and add notes.",
  },
  lead: {
    as: "a lead",
    can: "You can read and review applications, make decisions and manage the team.",
  },
};

/**
 * Tells someone a lead has added them to the review team, and how to sign in. It
 * holds no code or sign-in link: they ask for a code on the sign-in page.
 */
export function teamWelcomeEmail({ to, name, role, addedBy, adminUrl }: Input): Email {
  const person = name?.trim() ? oneLine(name) : null;
  const lead = addedBy?.trim() ? oneLine(addedBy) : null;
  const lines = [
    person ? `Hello ${person},` : "Hello,",
    `${lead ? `${lead} added you` : "You have been added"} to the RASTA review team as ${roles[role].as}. ${roles[role].can}`,
    `To sign in, open the page below and enter this email address: ${to}. We will email you a 6-digit code. There is no password.`,
    adminUrl,
    "If you were not expecting this, reply to this email and tell us.",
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
    subject: "You are on the RASTA review team",
    text: lines.join("\n\n"),
    html,
    ...(isTbc(replyTo) || !replyTo ? {} : { replyTo }),
  };
}
