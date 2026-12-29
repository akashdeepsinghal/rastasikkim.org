import { describe, expect, it } from "vitest";

import { escapeHtml, oneLine } from "@/lib/email/html";
import { newApplicationAlertEmail } from "@/lib/email/templates/new-application-alert";
import { teamReminderEmail, teamReminderKey } from "@/lib/email/templates/team-reminder";
import { teamWelcomeEmail } from "@/lib/email/templates/team-welcome";
import type { Answers } from "@/lib/forms/engine";
import { localForm } from "@/lib/forms/local";
import { formContext } from "@/lib/forms/registry";

const answers: Answers = {
  you: { fullName: "Pema Bhutia", email: "pema@example.com", phone: "+91 98765 43210" },
  business: { businessName: "Kanchen <Crafts>", started: "1-3" },
  help: { areas: ["market-and-sales"], challenge: "Line one\nLine two" },
};

function alert(overrides: Partial<Parameters<typeof newApplicationAlertEmail>[0]> = {}) {
  return newApplicationAlertEmail({
    to: "team@example.com",
    type: "local",
    form: localForm,
    ctx: formContext([]),
    answers,
    applicationId: "a0000000-0000-4000-8000-000000000001",
    name: "Pema Bhutia",
    organisation: "Kanchen <Crafts>",
    applicantEmail: "pema@example.com",
    submittedAt: new Date("2026-12-12T06:30:00Z"),
    ...overrides,
  });
}

describe("new application alert", () => {
  it("names the applicant in the subject and replies go to them", () => {
    const email = alert();
    expect(email.to).toBe("team@example.com");
    expect(email.subject).toBe("New RASTA application: Pema Bhutia, Kanchen <Crafts>");
    expect(email.replyTo).toBe("pema@example.com");
  });

  it("lists every step with labels, readable option names and the time in India", () => {
    const { text } = alert();
    expect(text).toContain("12 December 2026");
    expect(text).toContain("12:00 pm");
    for (const step of localForm.steps) expect(text).toContain(step.title.toUpperCase());
    expect(text).toContain("Your full name\nPema Bhutia");
    expect(text).toContain("Market and sales");
    expect(text).toContain("Not answered");
    expect(text).toContain("a0000000-0000-4000-8000-000000000001");
  });

  it("escapes what applicants wrote in the HTML version", () => {
    const { html } = alert();
    expect(html).toContain("Kanchen &lt;Crafts&gt;");
    expect(html).not.toContain("<Crafts>");
  });

  it("keeps the subject on one line and works without a name or email", () => {
    const email = alert({ name: "Pema\r\nBcc: x@example.com", organisation: null });
    expect(email.subject).not.toMatch(/[\r\n]/);

    const anonymous = alert({ name: null, organisation: null, applicantEmail: null });
    expect(anonymous.subject).toBe("New RASTA application: no name given");
    expect(anonymous.replyTo).toBeUndefined();
    expect(anonymous.text).toContain("did not give an email address");
  });
});

describe("welcome email to a new teammate", () => {
  const input = {
    to: "new@example.com",
    name: "Pema <b>",
    role: "reviewer",
    addedBy: "Maya Rai",
    adminUrl: "https://www.rastasikkim.org/admin",
  } as const;

  it("says who added them, as what, and how to sign in", () => {
    const { to, text, html } = teamWelcomeEmail(input);
    expect(to).toBe("new@example.com");
    expect(text).toContain("Maya Rai added you to the RASTA review team as a reviewer.");
    expect(text).toContain("enter this email address: new@example.com");
    expect(text).toContain("https://www.rastasikkim.org/admin");
    expect(html).toContain('href="https://www.rastasikkim.org/admin"');
    expect(html).toContain("Pema &lt;b&gt;");
  });

  it("reads well for a lead, and without names", () => {
    const { text } = teamWelcomeEmail({ ...input, role: "lead", name: null, addedBy: null });
    expect(text).toMatch(/^Hello,\n/);
    expect(text).toContain("You have been added to the RASTA review team as a lead.");
  });
});

describe("reminder to a teammate who has never signed in", () => {
  const input = {
    to: "new@example.com",
    name: "Pema <b>",
    adminUrl: "https://www.rastasikkim.org/admin",
  };

  it("says how to sign in, with names escaped", () => {
    const { to, text, html } = teamReminderEmail(input);
    expect(to).toBe("new@example.com");
    expect(text).toContain("have not signed in yet");
    expect(text).toContain("enter this email address: new@example.com");
    expect(html).toContain('href="https://www.rastasikkim.org/admin"');
    expect(html).toContain("Pema &lt;b&gt;");
    expect(teamReminderEmail({ ...input, name: null }).text).toMatch(/^Hello,\n/);
  });

  it("uses one key per person per day in India", () => {
    const night = new Date("2026-12-29T18:00:00Z"); // 11:30 pm in India
    const nextDay = new Date("2026-12-29T19:00:00Z"); // 12:30 am in India
    expect(teamReminderKey("a", night)).toBe("rasta-team-reminder-a-2026-12-29");
    expect(teamReminderKey("a", nextDay)).toBe("rasta-team-reminder-a-2026-12-30");
    expect(teamReminderKey("b", night)).not.toBe(teamReminderKey("a", night));
  });
});

describe("email helpers", () => {
  it("escapes HTML and flattens subjects", () => {
    expect(escapeHtml(`<a href="x">&'`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;");
    expect(oneLine("a\n  b", 140)).toBe("a b");
    expect(oneLine("x".repeat(200), 10)).toHaveLength(10);
  });
});
