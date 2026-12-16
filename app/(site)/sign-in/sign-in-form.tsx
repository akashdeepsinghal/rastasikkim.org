"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { track, trackClick } from "@/lib/analytics/track";

import { sendMagicLink, signInWithGoogle, type GoogleState, type SignInState } from "./actions";

const idle = { status: "idle" } as const;

function EmailForm({ next, onReset }: { next: string; onReset: () => void }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(sendMagicLink, idle);
  const emailId = useId();
  const errorId = useId();

  useEffect(() => {
    if (state.status === "sent") track("sign_in_request", { method: "email" });
  }, [state.status]);

  if (state.status === "sent") {
    return (
      <div role="status" className="rounded-lg border border-line bg-cream p-6">
        <h2 className="text-h3">Check your email</h2>
        <p className="mt-3">
          We sent a sign-in link to <strong className="font-semibold">{state.email}</strong>. Open
          it on this phone or any other device. It works once and expires in an hour.
        </p>
        <Button variant="link" className="mt-4" onClick={onReset}>
          Use a different email
        </Button>
      </div>
    );
  }

  const fieldError = state.status === "error" && state.field === "email" ? state.message : null;
  const formError = state.status === "error" && !state.field ? state.message : null;

  return (
    <form action={action} noValidate className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor={emailId} className="block font-medium">
          Email address
        </label>
        <Input
          id={emailId}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          aria-invalid={fieldError ? true : undefined}
          aria-describedby={fieldError ? errorId : undefined}
          className="mt-2"
        />
        {fieldError ? (
          <p id={errorId} className="mt-2 text-small font-medium text-wine">
            {fieldError}
          </p>
        ) : null}
      </div>
      {formError ? (
        <p role="alert" className="text-small font-medium text-wine">
          {formError}
        </p>
      ) : null}
      <Button type="submit" className="w-full sm:w-auto" disabled={pending}>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </Button>
    </form>
  );
}

function GoogleForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<GoogleState, FormData>(signInWithGoogle, idle);
  return (
    <form action={action}>
      <input type="hidden" name="next" value={next} />
      <Button
        type="submit"
        variant="outline"
        className="w-full sm:w-auto"
        disabled={pending}
        {...trackClick("sign_in_request", { method: "google" })}
      >
        {pending ? "Opening Google…" : "Continue with Google"}
      </Button>
      {state.status === "error" ? (
        <p role="alert" className="mt-3 text-small font-medium text-wine">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}

export function SignInForm({ next, notice }: { next: string; notice: string | null }) {
  // Changing the key remounts the email form, clearing its state.
  const [attempt, setAttempt] = useState(0);

  return (
    <div className="space-y-8">
      {notice ? (
        <p
          role="alert"
          className="rounded-lg border border-wine/40 bg-paper p-4 font-medium text-wine"
        >
          {notice}
        </p>
      ) : null}
      <EmailForm key={attempt} next={next} onReset={() => setAttempt((n) => n + 1)} />
      <div className="flex items-center gap-4 text-small text-ink-soft" aria-hidden>
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <GoogleForm next={next} />
      <p className="text-small text-ink-soft">
        We use your email only to sign you in and to contact you about your application. Read the{" "}
        <Link href="/privacy" className="text-teal underline underline-offset-4">
          privacy notice
        </Link>
        .
      </p>
    </div>
  );
}
