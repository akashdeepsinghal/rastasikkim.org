import "server-only";

import { Resend } from "resend";

export type Email = {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Where replies go, when that is not the sender (for example the applicant). */
  replyTo?: string;
};

/**
 * Sends a transactional email. Production uses Resend (RESEND_API_KEY, EMAIL_FROM).
 * Locally, without a key, mail goes to the Supabase mail catcher so it can be read
 * at http://127.0.0.1:54324 and checked by tests. Never throws: a failed email must
 * not undo the action that triggered it.
 */
export async function sendEmail(email: Email): Promise<{ sent: boolean }> {
  const from = process.env.EMAIL_FROM ?? "RASTA <applications@rasta.test>";
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (apiKey) {
      const { error } = await new Resend(apiKey).emails.send({ from, ...email });
      if (error) throw new Error(error.message);
      return { sent: true };
    }

    const mailpit = process.env.MAILPIT_URL;
    // MAILPIT_URL is only ever set locally (pnpm db:env), never on Vercel.
    if (mailpit) {
      const [, name = "RASTA", address = "applications@rasta.test"] =
        from.match(/^(.*)<(.+)>$/)?.map((s) => s.trim()) ?? [];
      const response = await fetch(`${mailpit}/api/v1/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          From: { Email: address, Name: name },
          To: [{ Email: email.to }],
          ...(email.replyTo ? { ReplyTo: [{ Email: email.replyTo }] } : {}),
          Subject: email.subject,
          Text: email.text,
          HTML: email.html,
        }),
      });
      if (!response.ok) throw new Error(`Mail catcher returned ${response.status}`);
      return { sent: true };
    }

    console.warn(
      `[email] No email transport configured; not sent: "${email.subject}" to ${email.to}`,
    );
    return { sent: false };
  } catch (error) {
    console.error("[email] Sending failed", error);
    return { sent: false };
  }
}
