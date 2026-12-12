import Link from "next/link";

import { ApplicationForm, type ApplicationFormProps } from "@/components/forms/application-form";
import { Button } from "@/components/ui/button";
import { factText, isTbc } from "@/content/facts";
import { signInPath } from "@/lib/auth/next-path";
import { getUser } from "@/lib/auth/session";
import type { Answers, ApplicationType, FormDefinition } from "@/lib/forms/engine";
import { getForm } from "@/lib/forms/registry";
import { getOrCreateApplication, openCohortOptions } from "@/lib/forms/server";

const statusLabels: Record<string, string> = {
  in_review: "in review",
  call_scheduled: "at the call stage",
  accepted: "decided",
  waitlisted: "decided",
  declined: "decided",
  withdrawn: "withdrawn",
};

/** Fills empty email questions with the address the person signed in with; they can change it. */
function withAccountEmail(form: FormDefinition, answers: Answers, email: string | null): Answers {
  if (!email) return answers;
  const filled: Answers = { ...answers };
  for (const step of form.steps) {
    for (const field of step.fields) {
      if (field.kind !== "email") continue;
      const current = filled[step.id]?.[field.name];
      if (typeof current === "string" && current.trim() !== "") continue;
      filled[step.id] = { ...filled[step.id], [field.name]: email };
    }
  }
  return filled;
}

/**
 * Loads (or starts) the signed-in person's application and renders the form.
 * Reads the session, so it must sit inside <Suspense>.
 */
export async function ApplicationLoader({
  type,
  aside,
}: {
  type: ApplicationType;
  aside?: ApplicationFormProps["aside"];
}) {
  const path = `/apply/${type}`;
  const form = getForm(type);
  const user = await getUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-form px-6 py-12">
        <div className="rounded-lg border border-line bg-cream p-6">
          <h2 className="text-h3">Sign in to start</h2>
          <p className="mt-3">
            Sign in with your email or Google first. Then every answer saves as you go, so you can
            stop and come back on any device. It takes about {form.minutes} minutes in all.
          </p>
          <Button asChild className="mt-6">
            <Link href={signInPath(path)}>Sign in to start</Link>
          </Button>
        </div>
        {aside ? <div className="mt-12 border-t border-line pt-8">{aside}</div> : null}
      </div>
    );
  }

  const application = await getOrCreateApplication(user, type);
  if (application.status !== "draft" && application.status !== "submitted") {
    return (
      <div className="mx-auto max-w-form px-6 py-12">
        <div role="status" className="rounded-lg border border-line bg-cream p-6">
          <h2 className="text-h3">
            Your application is {statusLabels[application.status] ?? "in review"}
          </h2>
          <p className="mt-3">Answers can no longer change once review starts.</p>
          <Link
            href="/apply/status"
            className="mt-4 inline-flex min-h-11 items-center text-teal underline underline-offset-4"
          >
            See your application status
          </Link>
        </div>
      </div>
    );
  }

  const permit = factText("permitGuidance");
  return (
    <ApplicationForm
      type={type}
      applicationId={application.id}
      initialAnswers={withAccountEmail(form, application.answers, user.email)}
      status={application.status}
      submittedAt={application.submittedAt}
      email={user.email}
      cohorts={await openCohortOptions(type)}
      internationalNote={isTbc(permit) ? null : permit}
      aside={aside}
    />
  );
}
