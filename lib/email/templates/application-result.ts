import { factText, isTbc } from "@/content/facts";
import { escapeHtml as escape } from "@/lib/email/html";
import type { Email } from "@/lib/email/send";
import type { ApplicationType } from "@/lib/forms/engine";

/**
 * The result emails founders get when results are released. The handoff says this
 * wording "is not written yet", so these are drafts: until the team approves them
 * and sets `approved` to true, results cannot be released on the live site.
 */
export const resultWording = { approved: false } as const;

/**
 * Whether result emails may be sent. Outside production, tests may send the drafts
 * (they go to the local mail catcher) by setting ALLOW_DRAFT_EMAILS=true.
 */
export function resultEmailsAllowed(): boolean {
  if (resultWording.approved) return true;
  return process.env.ALLOW_DRAFT_EMAILS === "true" && process.env.VERCEL_ENV !== "production";
}

export type Outcome = "accepted" | "waitlisted" | "declined";

type Input = {
  to: string;
  name: string | null;
  business: string | null;
  outcome: Outcome;
  type: ApplicationType;
  statusUrl: string;
};

function fact(key: Parameters<typeof factText>[0]): string | null {
  const value = factText(key);
  return isTbc(value) ? null : value;
}

export function applicationResultEmail({
  to,
  name,
  business,
  outcome,
  type,
  statusUrl,
}: Input): Email {
  const programme =
    type === "local" ? "the RASTA programme for founders in Sikkim" : "the RASTA residency in Rey";
  const what = business ? `with ${business}` : "";
  const dates = type === "local" ? fact("sikkimCohortDates") : null;
  const start = type === "local" ? fact("cohortStartDate") : null;

  const body: Record<Outcome, { subject: string; lines: string[] }> = {
    accepted: {
      subject: "Your RASTA application: you have a place",
      lines: [
        `Thank you for applying ${what}. We are glad to offer you a place in ${programme}${dates ? `, which runs ${dates}` : ""}.`,
        "The team will write to you soon about what happens next.",
      ],
    },
    waitlisted: {
      subject: "Your RASTA application: you are on the waitlist",
      lines: [
        `Thank you for applying ${what}. Every place in ${programme} is taken for now, so you are on the waitlist.`,
        `If a place opens${start ? ` before the programme starts on ${start}` : ""}, we will write to you straight away.`,
      ],
    },
    declined: {
      subject: "Your RASTA application",
      lines: [
        `Thank you for applying ${what}. We are not able to offer you a place in ${programme} this time.`,
        "If you would like to talk it through, reply to this email.",
      ],
    },
  };

  const { subject, lines: middle } = body[outcome];
  const lines = [
    name ? `Hello ${name},` : "Hello,",
    ...middle.map((l) => l.replace(/\s{2,}/g, " ").replace(" .", ".")),
    statusUrl,
    "The RASTA team",
  ];
  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:32px 16px;background:#faf7f1;color:#1f1a17;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:1.6"><div style="max-width:520px;margin:0 auto">
<p style="font-family:Georgia,serif;font-size:20px;font-weight:600;color:#5a1e1c;margin:0 0 24px">RASTA</p>
${lines
  .map((line) =>
    line === statusUrl
      ? `<p style="margin:0 0 16px"><a href="${escape(statusUrl)}" style="color:#2f6f73">See your application</a></p>`
      : `<p style="margin:0 0 16px">${escape(line)}</p>`,
  )
  .join("\n")}
</div></body></html>`;
  return { to, subject, text: lines.join("\n\n"), html };
}
