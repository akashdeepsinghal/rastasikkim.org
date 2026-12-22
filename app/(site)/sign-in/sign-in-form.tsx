"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useId, useRef, useState, useTransition } from "react";

import { CodeInput } from "@/components/admin/code-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { track } from "@/lib/analytics/track";
import {
  countdown,
  isCompleteCode,
  RESEND_AFTER_SECONDS,
  verifyMessages,
} from "@/lib/auth/admin-sign-in";
import { submitOnEnter } from "@/lib/submit-on-enter";

import { sendSignInCode, verifySignInCode, type SignInState } from "./actions";

const idle = { status: "idle" } as const;

const textLink =
  "inline-flex min-h-11 items-center font-medium text-teal underline-offset-4 hover:underline disabled:text-ink-soft disabled:no-underline";

/** Step 2: the 6-digit code from the email. */
function CodeStep({ email, next, onReset }: { email: string; next: string; onReset: () => void }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [wait, setWait] = useState(RESEND_AFTER_SECONDS);
  const [signingIn, setSigningIn] = useState(false);
  const [pending, startTransition] = useTransition();
  const codeRef = useRef<HTMLInputElement>(null);
  const codeId = useId();
  const errorId = useId();

  useEffect(() => codeRef.current?.focus(), []);

  // Count down to "Send a new code".
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const signIn = (code: string) => {
    if (!isCompleteCode(code)) {
      setError(verifyMessages.invalid);
      codeRef.current?.focus();
      return;
    }
    startTransition(async () => {
      setError(null);
      const result = await verifySignInCode({ email, code, next });
      if (!result.ok) {
        setError(verifyMessages[result.reason]);
        codeRef.current?.focus();
        return;
      }
      setSigningIn(true);
      router.replace(result.next);
      router.refresh();
    });
  };

  const resend = () =>
    startTransition(async () => {
      const data = new FormData();
      data.set("email", email);
      data.set("next", next);
      const result = await sendSignInCode(idle, data);
      if (result.status === "error") {
        setError(result.message);
        return;
      }
      setCode("");
      setError(null);
      setResent(true);
      setWait(RESEND_AFTER_SECONDS);
      codeRef.current?.focus();
    });

  const busy = pending || signingIn;

  return (
    <div className="space-y-6">
      <div role="status">
        <h2 className="text-h3">Check your email</h2>
        <p className="mt-3">
          We sent a 6-digit code to <strong className="font-semibold">{email}</strong>. Enter it
          below. It works once and expires in an hour.
        </p>
        {resent ? (
          <p className="mt-2 text-small text-ink-soft">We sent a new code. Use the latest email.</p>
        ) : null}
      </div>
      <form
        noValidate
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          signIn(code);
        }}
      >
        <div className="space-y-2">
          <label htmlFor={codeId} className="block font-medium">
            6-digit code
          </label>
          <CodeInput
            ref={codeRef}
            id={codeId}
            tone="site"
            value={code}
            onChange={(value) => {
              setCode(value);
              if (error) setError(null);
            }}
            onComplete={(value) => {
              if (!pending && !signingIn) signIn(value);
            }}
            invalid={Boolean(error)}
            describedBy={error ? errorId : undefined}
          />
          {error ? (
            <p id={errorId} role="alert" className="text-small font-medium text-wine">
              {error}
            </p>
          ) : null}
        </div>
        <Button type="submit" className="w-full sm:w-auto" disabled={!isCompleteCode(code) || busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
          <button type="button" className={textLink} onClick={onReset}>
            Use a different email
          </button>
          <button
            type="button"
            className={`${textLink} tabular-nums`}
            disabled={wait > 0 || busy}
            onClick={resend}
          >
            {wait > 0 ? `New code in ${countdown(wait)}` : "Send a new code"}
          </button>
        </div>
        <p className="text-small text-ink-soft">
          Reading the email on another device? Tap the button in it instead to sign in there.
        </p>
      </form>
    </div>
  );
}

/** Step 1: the email address. */
function EmailForm({ next, onReset }: { next: string; onReset: () => void }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(sendSignInCode, idle);
  const emailId = useId();
  const errorId = useId();

  useEffect(() => {
    if (state.status === "sent") track("sign_in_request", { method: "email" });
  }, [state.status]);

  if (state.status === "sent") {
    return <CodeStep email={state.email} next={next} onReset={onReset} />;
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
          onKeyDown={submitOnEnter}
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
        {pending ? "Sending…" : "Email me a code"}
      </Button>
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
