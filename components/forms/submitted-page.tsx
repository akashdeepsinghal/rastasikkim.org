import Link from "next/link";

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
      <PageHeader
        title="Application sent"
        intro={`Thank you. We have your ${titles[type]}, and we will be in touch by email.`}
      />
      <Container className="py-12 md:py-16">
        <div className="max-w-form">
          <h2 className="text-h3">What happens next</h2>
          <ol className="mt-6 space-y-4">
            {steps.map((step, i) => (
              <li key={step} className="flex gap-4">
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-full border border-ink font-serif"
                >
                  {i + 1}
                </span>
                <span className="pt-1">{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-ink-soft">
            <Rich
              copy={
                type === "local"
                  ? c`Selection results will be announced on ${fact("resultsDate")}.`
                  : c`When you will hear back: ${fact("decisionTimeline")}.`
              }
            />
          </p>
          <Button asChild className="mt-8">
            <Link href="/apply/status">See your application status</Link>
          </Button>
        </div>
      </Container>
    </>
  );
}
