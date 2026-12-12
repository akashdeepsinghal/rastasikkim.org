import type { Email } from "@/lib/email/send";

const titles = {
  residency: "residency application",
  local: "RASTA application",
  host: "homestay interest form",
} as const;

type Input = {
  to: string;
  type: keyof typeof titles;
  name: string | null;
  statusUrl: string;
  /** A confirmed "when you will hear back" line, or null while it is unconfirmed. */
  timeline: string | null;
  /** True when they applied without signing in, so the status page opens only in that browser. */
  sameBrowserOnly?: boolean;
};

const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );

/** Confirmation email after an application is sent. Plain words; no unconfirmed facts. */
export function applicationReceivedEmail({
  to,
  type,
  name,
  statusUrl,
  timeline,
  sameBrowserOnly = false,
}: Input): Email {
  const title = titles[type];
  const greeting = name ? `Hello ${name},` : "Hello,";
  const lines = [
    greeting,
    `Thank you. We have your ${title}.`,
    "What happens next: the RASTA team reads every application. Its status will move from Received to In review, and you may be invited to a short call before a decision.",
    ...(timeline ? [timeline] : []),
    sameBrowserOnly
      ? "You can still change your answers until review starts, and see the status at any time, from the browser you applied in:"
      : "You can still change your answers until review starts, and see the status at any time:",
    statusUrl,
    "If you did not send this, reply to this email and tell us.",
    "The RASTA team",
  ];

  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:32px 16px;background:#faf7f1;color:#1f1a17;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:1.6"><div style="max-width:520px;margin:0 auto">
<p style="font-family:Georgia,serif;font-size:20px;font-weight:600;color:#5a1e1c;margin:0 0 24px">RASTA</p>
${lines
  .map((line) =>
    line === statusUrl
      ? `<p style="margin:0 0 16px"><a href="${escape(statusUrl)}" style="color:#2f6f73">See your application status</a></p>`
      : `<p style="margin:0 0 16px">${escape(line)}</p>`,
  )
  .join("\n")}
</div></body></html>`;

  return { to, subject: `We have your ${title}`, text: lines.join("\n\n"), html };
}
