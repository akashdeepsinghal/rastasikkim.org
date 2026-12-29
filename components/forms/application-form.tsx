"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, m } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { FormProvider, useForm, useWatch, type Resolver } from "react-hook-form";

import { submitApplication } from "@/app/(site)/apply/actions";
import {
  clearApplicationSending,
  markApplicationSending,
} from "@/components/analytics/application-submit";
import { FormField } from "@/components/forms/fields";
import { Review } from "@/components/forms/review";
import { SaveStatus } from "@/components/forms/save-status";
import { useAutosave } from "@/components/forms/use-autosave";
import { duration, ease, glide } from "@/components/motion/tokens";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  formDefaults,
  isVisible,
  strictFormSchema,
  type Answers,
  type ApplicationType,
  type Option,
  type StepValues,
} from "@/lib/forms/engine";
import { INDIA } from "@/lib/forms/options";
import { track } from "@/lib/analytics/track";
import { formContext, formPath, getForm } from "@/lib/forms/registry";
import { cn } from "@/lib/utils";

export type ApplicationFormProps = {
  type: ApplicationType;
  /** Null for a visitor who has not signed in: the first save starts the application. */
  applicationId: string | null;
  initialAnswers: Answers;
  email: string | null;
  cohorts: Option[];
  /** Shown to founders outside India once the permit guidance is confirmed; null until then. */
  internationalNote: string | null;
  /** Rendered on every step, for example "Request a call instead" on the local form. */
  aside?: React.ReactNode;
};

const REVIEW = "review";

export function ApplicationForm({
  type,
  applicationId,
  initialAnswers,
  email,
  cohorts,
  internationalNote,
  aside,
}: ApplicationFormProps) {
  const form = getForm(type);
  const ctx = useMemo(() => formContext(cohorts), [cohorts]);
  const schema = useMemo(() => strictFormSchema(form, ctx), [form, ctx]);
  const defaults = useMemo(() => formDefaults(form, initialAnswers), [form, initialAnswers]);

  const methods = useForm<Answers>({
    defaultValues: defaults,
    resolver: zodResolver(schema) as Resolver<Answers>,
    mode: "onTouched",
    reValidateMode: "onChange",
  });
  const { control, trigger, getValues, getFieldState, setError, setFocus, subscribe } = methods;

  // A field showing an error re-checks as soon as it changes, so the message clears
  // the moment the answer is fixed (by default it would wait for the field to lose focus).
  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ name, type }) => {
          if (type !== "change" || !name) return;
          const [stepId, fieldName] = name.split(".");
          const fieldPath = stepId && fieldName ? `${stepId}.${fieldName}` : name;
          if (getFieldState(name).invalid || getFieldState(fieldPath).invalid) {
            void trigger(fieldPath);
          }
        },
      }),
    [subscribe, getFieldState, trigger],
  );

  const stepIds = useMemo(() => [...form.steps.map((s) => s.id), REVIEW], [form]);
  const searchParams = useSearchParams();
  const requested = searchParams.get("step");
  const currentId = requested && stepIds.includes(requested) ? requested : stepIds[0]!;
  const index = stepIds.indexOf(currentId);
  const step = form.steps.find((s) => s.id === currentId);

  const autosave = useAutosave(type, applicationId, defaults);
  // This form belongs to an application that has been sent (from another tab, or
  // before going Back): nothing more is saved, and it says so.
  const locked = autosave.state.status === "error" && autosave.state.reason === "locked";
  // A blank form left open past the deadline: nothing can be started now, so reload
  // the page's content, which says that applications have closed.
  const closed = autosave.state.status === "error" && autosave.state.reason === "closed";
  const router = useRouter();
  useEffect(() => {
    if (closed) router.refresh();
  }, [closed, router]);
  // Read once: signing in later in another tab should not change this page.
  const [signedOut] = useState(applicationId === null);
  const stepValues = useWatch({ control, name: step?.id ?? REVIEW }) as StepValues | undefined;
  const snapshot = JSON.stringify(stepValues ?? {});
  const { schedule, flush } = autosave;

  useEffect(() => {
    if (step) schedule(step.id, JSON.parse(snapshot) as StepValues);
  }, [step, snapshot, schedule]);

  // Move focus to the step heading after navigating, so screen readers hear where they are.
  const heading = useRef<HTMLHeadingElement>(null);
  const navigated = useRef(false);
  // Which way the last move went (1 forward, -1 back), so the next step slides in
  // from that side. 0 until the first move: the step a visitor lands on stays still.
  const [direction, setDirection] = useState(0);
  useEffect(() => {
    if (!navigated.current) return;
    heading.current?.focus();
    window.scrollTo({ top: 0 });
  }, [currentId]);

  const goTo = useCallback(
    async (id: string) => {
      if (step) await flush(step.id, getValues(step.id));
      navigated.current = true;
      setDirection(Math.sign(stepIds.indexOf(id) - stepIds.indexOf(currentId)));
      window.history.pushState(null, "", `?step=${id}`);
    },
    [flush, getValues, step, stepIds, currentId],
  );

  const visibleFieldPaths = (stepId: string) => {
    const s = form.steps.find((x) => x.id === stepId);
    if (!s) return [];
    const values = getValues(stepId);
    return s.fields.filter((f) => isVisible(f, values, ctx)).map((f) => `${stepId}.${f.name}`);
  };

  const next = async () => {
    if (!step) return;
    const ok = await trigger(visibleFieldPaths(step.id), { shouldFocus: true });
    if (!ok) return;
    track("application_step_complete", {
      form_type: type,
      step_id: step.id,
      step_number: index + 1,
    });
    await goTo(stepIds[index + 1]!);
  };

  const [submitting, startSubmit] = useTransition();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submit = () =>
    startSubmit(async () => {
      setSubmitError(null);
      await flush();
      const started = await autosave.ensureApplication();
      if (!started.ok) {
        if (started.reason === "locked") autosave.markLocked();
        else if (started.reason === "closed") router.refresh();
        else setSubmitError("We could not send your application. Try again in a moment.");
        return;
      }
      markApplicationSending(type);
      const result = await submitApplication(started.applicationId);
      // On success the action redirects to the confirmation page.
      clearApplicationSending();
      if (result.reason === "incomplete") {
        const first = result.issues[0];
        for (const issue of result.issues) {
          setError(`${issue.step}.${issue.path}`, { type: "server", message: issue.message });
        }
        if (first) {
          await goTo(first.step);
          setTimeout(() => setFocus(`${first.step}.${first.path}`), 50);
        }
        setSubmitError("Some answers need attention before you can send this application.");
      } else if (result.reason === "signed-out") {
        setSubmitError("You have been signed out. Sign in again; your answers are saved.");
      } else if (result.reason === "locked") {
        autosave.markLocked();
      } else {
        setSubmitError(
          "We could not send your application. Your answers are saved; try again in a moment.",
        );
      }
    });

  const total = stepIds.length;
  const title = step?.title ?? "Review and send";
  const country = useWatch({ control, name: "founders.country" }) as string | undefined;
  const signInHref = `/sign-in?next=${encodeURIComponent(`${formPath(type)}?step=${currentId}`)}`;

  return (
    <FormProvider {...methods}>
      <div className="sticky top-16 z-30 border-b border-line bg-paper md:top-20">
        <div className="mx-auto flex max-w-form flex-col gap-2 px-6 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-small">
            <span className="font-medium">
              Step {index + 1} of {total}: {title}
            </span>
            <SaveStatus
              state={autosave.state}
              onRetry={() => autosave.retry(getValues())}
              signInHref={signInHref}
            />
          </div>
          <Progress
            value={((index + 1) / total) * 100}
            aria-label={`Step ${index + 1} of ${total}`}
          />
        </div>
      </div>

      <div className="mx-auto max-w-form overflow-x-clip px-6 py-10 md:py-12">
        {locked ? (
          <div role="alert" className="mb-8 rounded-lg border border-wine/40 p-4">
            <p className="font-medium text-wine">This application has already been sent.</p>
            <p className="mt-2 text-small">
              Sent answers can&rsquo;t be changed, so nothing typed here is saved.{" "}
              <Link href={formPath(type)} className="text-teal underline underline-offset-4">
                See what you sent
              </Link>
            </p>
          </div>
        ) : null}

        <nav aria-label="Application steps" className="mb-8">
          <ol className="flex flex-wrap gap-2">
            {stepIds.map((id, i) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => goTo(id)}
                  aria-current={id === currentId ? "step" : undefined}
                  className={cn(
                    "relative inline-flex min-h-11 items-center rounded-full border px-3 text-small transition-colors duration-150",
                    // The label turns light as the gliding pill arrives, not before.
                    id === currentId
                      ? "border-ink text-paper motion-safe:delay-200"
                      : "border-line hover:border-ink-soft",
                  )}
                >
                  {/* One dark pill that glides to the current step. */}
                  {id === currentId ? (
                    <m.span
                      aria-hidden
                      layoutId="current-step-pill"
                      className="absolute -inset-px rounded-full bg-ink"
                      transition={glide}
                    />
                  ) : null}
                  <span className="sr-only">Step {i + 1}: </span>
                  <span className="relative z-10">
                    {form.steps.find((s) => s.id === id)?.title ?? "Review"}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <AnimatePresence initial={false}>
          {submitError ? (
            <m.p
              key="submit-error"
              role="alert"
              className="mb-8 rounded-lg border border-wine/40 p-4 font-medium text-wine"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0, transition: { duration: duration.base, ease } }}
              exit={{ opacity: 0, transition: { duration: duration.quick } }}
            >
              {submitError}
            </m.p>
          ) : null}
        </AnimatePresence>

        {/* Each step slides in from the side it was reached from: Next from the right, Back from the left. */}
        <m.div
          key={currentId}
          initial={direction === 0 ? false : { opacity: 0, x: 24 * direction }}
          animate={{ opacity: 1, x: 0, transition: { duration: duration.base, ease } }}
        >
          <h2 ref={heading} tabIndex={-1} className="text-h2 focus:outline-none">
            {title}
          </h2>

          {step ? (
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void next();
              }}
              className="mt-6"
            >
              {step.intro ? <p className="text-ink-soft">{step.intro}</p> : null}
              {index === 0 && email ? (
                <p className="mt-4 text-small text-ink-soft">
                  Signed in as <strong className="font-medium text-ink">{email}</strong>.
                </p>
              ) : null}
              {index === 0 && signedOut ? (
                <p className="mt-4 text-small text-ink-soft">
                  No sign-in needed. Your answers save as you go, in this browser. Started on
                  another device?{" "}
                  <a href={signInHref} className="text-teal underline underline-offset-4">
                    Sign in
                  </a>{" "}
                  to pick up where you left off.
                </p>
              ) : null}
              <div className="mt-8 space-y-8">
                {step.fields
                  .filter((field) => isVisible(field, stepValues, ctx))
                  .map((field) => (
                    <FormField
                      key={field.name}
                      stepId={step.id}
                      field={field}
                      ctx={ctx}
                      note={
                        field.kind === "country" &&
                        field.name === "country" &&
                        internationalNote &&
                        country &&
                        country !== INDIA ? (
                          <p className="text-small text-ink-soft">{internationalNote}</p>
                        ) : undefined
                      }
                    />
                  ))}
              </div>
              <div className="mt-10 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                {index > 0 ? (
                  <Button type="button" variant="outline" onClick={() => goTo(stepIds[index - 1]!)}>
                    Back
                  </Button>
                ) : (
                  <span />
                )}
                <Button type="submit">Next</Button>
              </div>
            </form>
          ) : (
            <div className="mt-6">
              <Review form={form} ctx={ctx} answers={getValues()} onEdit={goTo} />
              <div className="mt-10 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Button type="button" variant="outline" onClick={() => goTo(stepIds[index - 1]!)}>
                  Back
                </Button>
                <Button type="button" onClick={submit} disabled={submitting || locked}>
                  {submitting ? "Sending…" : "Send application"}
                </Button>
              </div>
            </div>
          )}
        </m.div>

        {aside ? <div className="mt-12 border-t border-line pt-8">{aside}</div> : null}
      </div>
    </FormProvider>
  );
}
