import Link from "next/link";

import { ApplicationSubmitTracker } from "@/components/analytics/application-submit";
import { NextSteps } from "@/components/forms/next-steps";
import { Container } from "@/components/site/container";
import { Rich } from "@/components/site/rich";
import { PageHeader } from "@/components/site/section";
import { Button } from "@/components/ui/button";
import { c, fact } from "@/content/copy";
import type { ApplicationType } from "@/lib/forms/engine";

const titles: Record<ApplicationType, string> = {
  residency: "residency application",
  local: "RASTA application",
  host: "homestay interest form",
};

/** Confirmation after an application is sent (plan section G). */
export function SubmittedPage({ type }: { type: ApplicationType }) {
  const steps = [
    "Received: the team has your answers. We have emailed you a confirmation.",
    "In review: the team reads every application. You can change your answers until this starts.",
    type === "host"
      ? "A visit: the team calls you to arrange a visit to your homestay."
      : "A call: you may be invited to a short call.",
    "Decision: we email you, and the status page shows it too.",
  ];
  return (
    <>
      <ApplicationSubmitTracker type={type} />
      <PageHeader
        title="Application sent"
        intro={`Thank you. We have your ${titles[type]}, and we will be in touch by email.`}
      />
      <Container className="py-12 md:py-16">
        <div className="max-w-form">
          <h2 className="text-h3">What happens next</h2>
          <NextSteps steps={steps} />
          {type === "local" ? (
            <p className="mt-8 text-ink-soft">
              <Rich copy={c`Selection results will be announced on ${fact("resultsDate")}.`} />
            </p>
          ) : null}
          <Button asChild className="mt-8">
            <Link href="/apply/status">See your application status</Link>
          </Button>
        </div>
      </Container>
    </>
  );
}
