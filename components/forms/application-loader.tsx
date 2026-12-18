import Link from "next/link";

import { ApplicationForm, type ApplicationFormProps } from "@/components/forms/application-form";
import { Review } from "@/components/forms/review";
import { factText, isTbc } from "@/content/facts";
import { getUser } from "@/lib/auth/session";
import type { Answers, ApplicationType, FormDefinition } from "@/lib/forms/engine";
import { formContext, getForm } from "@/lib/forms/registry";
import { getOrCreateApplication, openCohortOptions } from "@/lib/forms/server";

// A fixed time zone so the date matches the confirmation email.
const sentDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });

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
 * Renders the application form. Signed-out visitors get the form straight away
 * (no sign-in wall); their first save starts an anonymous session and the
 * application. Anyone with a session gets their own application, started if new.
 * A sent application opens read-only: answers lock once sent.
 * Reads the session, so it must sit inside <Suspense>.
 */
export async function ApplicationLoader({
  type,
  aside,
}: {
  type: ApplicationType;
  aside?: ApplicationFormProps["aside"];
}) {
  const form = getForm(type);
  const user = await getUser();
  const permit = factText("permitGuidance");
  const internationalNote = isTbc(permit) ? null : permit;

  if (!user) {
    return (
      <ApplicationForm
        type={type}
        applicationId={null}
        initialAnswers={{}}
        email={null}
        cohorts={await openCohortOptions(type)}
        internationalNote={internationalNote}
        aside={aside}
      />
    );
  }

  const application = await getOrCreateApplication(user, type);
  if (application.status !== "draft") {
    const contact = factText("contactEmail");
    return (
      <div className="mx-auto max-w-form px-6 py-12">
        <div role="status" className="rounded-lg border border-line bg-cream p-6">
          <h2 className="text-h3">You have sent this application</h2>
          <p className="mt-3">
            You sent this application
            {application.submittedAt
              ? ` on ${sentDate.format(new Date(application.submittedAt))}`
              : ""}
            . The team reviews your answers exactly as you sent them, so they can&rsquo;t be
            changed.
            {isTbc(contact) ? null : (
              <>
                {" "}
                To correct something, write to{" "}
                <a href={`mailto:${contact}`} className="text-teal underline underline-offset-4">
                  {contact}
                </a>
                .
              </>
            )}
          </p>
          <Link
            href="/apply/status"
            className="mt-4 inline-flex min-h-11 items-center text-teal underline underline-offset-4"
          >
            See your application status
          </Link>
        </div>
        <div className="mt-10">
          <Review
            form={form}
            ctx={formContext(await openCohortOptions(type))}
            answers={application.answers}
          />
        </div>
      </div>
    );
  }

  return (
    <ApplicationForm
      type={type}
      applicationId={application.id}
      initialAnswers={withAccountEmail(form, application.answers, user.email)}
      email={user.email}
      cohorts={await openCohortOptions(type)}
      internationalNote={internationalNote}
      aside={aside}
    />
  );
}
