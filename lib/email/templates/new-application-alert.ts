import { escapeHtml as escape, oneLine } from "@/lib/email/html";
import type { Email } from "@/lib/email/send";
import {
  displayValue,
  isVisible,
  type Answers,
  type ApplicationType,
  type FormContext,
  type FormDefinition,
} from "@/lib/forms/engine";

const kinds: Record<ApplicationType, string> = {
  local: "RASTA application",
  residency: "residency application",
  host: "homestay interest form",
};

// A fixed time zone, so the team always reads Indian time.
const sentAt = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

type Input = {
  /** The team inbox. */
  to: string;
  type: ApplicationType;
  form: FormDefinition;
  ctx: FormContext;
  answers: Answers;
  applicationId: string;
  name: string | null;
  organisation: string | null;
  /** The applicant's address; replies go there. */
  applicantEmail: string | null;
  submittedAt: Date;
};

/**
 * Tells the team a new application was sent, with every answer, so they can read
 * it from their inbox (there is no admin screen yet). Sent once, on first submit.
 */
export function newApplicationAlertEmail({
  to,
  type,
  form,
  ctx,
  answers,
  applicationId,
  name,
  organisation,
  applicantEmail,
  submittedAt,
}: Input): Email {
  const who = [name, organisation].filter(Boolean).join(", ") || "no name given";
  const subject = oneLine(`New ${kinds[type]}: ${who}`);
  const when = sentAt.format(submittedAt);

  const steps = form.steps.map((step) => ({
    title: step.title,
    rows: step.fields
      .filter((field) => isVisible(field, answers[step.id], ctx))
      .map((field) => ({
        label: field.label,
        value: displayValue(field, answers[step.id]?.[field.name], ctx),
      })),
  }));

  const intro = `A new ${kinds[type]} was sent on ${when} (India time).`;
  const replyLine = applicantEmail
    ? `Reply to this email to write to the applicant at ${applicantEmail}.`
    : "The applicant did not give an email address.";
  const footer = `Application ID: ${applicationId}. In Supabase, open Table Editor, then applications, to see it with every other application.`;

  const text = [
    intro,
    replyLine,
    ...steps.map((s) =>
      [
        s.title.toUpperCase(),
        ...s.rows.map((r) => `${r.label}\n${r.value ?? "Not answered"}`),
      ].join("\n\n"),
    ),
    footer,
  ].join("\n\n");

  const html = `<!doctype html><html lang="en"><body style="margin:0;padding:32px 16px;background:#faf7f1;color:#1f1a17;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:1.6"><div style="max-width:600px;margin:0 auto">
<p style="font-family:Georgia,serif;font-size:20px;font-weight:600;color:#5a1e1c;margin:0 0 24px">RASTA</p>
<h1 style="font-family:Georgia,serif;font-size:24px;font-weight:500;margin:0 0 8px">${escape(who)}</h1>
<p style="margin:0 0 8px">${escape(intro)}</p>
<p style="margin:0 0 24px;color:#5b524c">${escape(replyLine)}</p>
${steps
  .map(
    (
      s,
    ) => `<h2 style="font-family:Georgia,serif;font-size:18px;font-weight:600;margin:32px 0 12px;padding-top:16px;border-top:1px solid #e3dbcd">${escape(s.title)}</h2>
${s.rows
  .map(
    (r) =>
      `<p style="margin:0 0 4px;font-size:14px;color:#5b524c">${escape(r.label)}</p><p style="margin:0 0 16px;white-space:pre-line">${r.value === null ? '<em style="color:#5b524c">Not answered</em>' : escape(r.value)}</p>`,
  )
  .join("\n")}`,
  )
  .join("\n")}
<p style="margin:32px 0 0;padding-top:16px;border-top:1px solid #e3dbcd;font-size:14px;color:#5b524c">${escape(footer)}</p>
</div></body></html>`;

  return { to, subject, text, html, ...(applicantEmail ? { replyTo: applicantEmail } : {}) };
}
