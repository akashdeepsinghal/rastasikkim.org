"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import { requestAdminCode, verifyAdminCode } from "@/app/(admin)/admin/actions";
import { CodeInput } from "@/components/admin/code-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  countdown,
  isCompleteCode,
  RESEND_AFTER_SECONDS,
  verifyMessages,
} from "@/lib/auth/admin-sign-in";
import { submitOnEnter } from "@/lib/submit-on-enter";

export type BlockedAs = { email: string | null; isAnonymous: boolean };

type Step = "email" | "code" | "blocked";

const headingClass =
  "font-heading text-[40px] leading-[1.1] font-medium tracking-[-0.01em] text-balance";
const leadClass = "text-[16px] leading-[1.55] text-ink-soft text-pretty";
const textLink =
  "inline-flex min-h-11 items-center font-medium text-teal underline-offset-4 hover:underline disabled:text-ink-soft disabled:no-underline";

/**
 * The /admin sign-in: email, then a 6-digit code. Rendered at whatever admin URL
 * the person opened, so once the code is accepted that same page appears.
 * People who are signed in but not on the team start on the blocked step.
 */
export function AdminSignIn({ blocked }: { blocked: BlockedAs | null }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(blocked ? "blocked" : "email");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [wait, setWait] = useState(0);
  const [signingIn, setSigningIn] = useState(false);
  const [pending, startTransition] = useTransition();

  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const moved = useRef(false);
  // Waiting for the server. `pending` stays true a moment longer, while the page catches
  // up, and a code filled in then must still sign in by itself.
  const waiting = useRef(false);
  const ids = { email: useId(), emailError: useId(), code: useId(), codeError: useId() };

  // After moving between steps, put the cursor where the next answer goes.
  useEffect(() => {
    if (!moved.current) return;
    if (step === "email") emailRef.current?.focus();
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  // Count down to "Send a new code".
  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const go = (next: Step) => {
    moved.current = true;
    setStep(next);
  };

  const sendCode = (address: string, again = false) =>
    startTransition(async () => {
      setEmailError(null);
      waiting.current = true;
      const result = await requestAdminCode(address, window.location.pathname).finally(() => {
        waiting.current = false;
      });
      if (!result.ok) {
        setEmailError("Enter an email address like name@example.com.");
        emailRef.current?.focus();
        return;
      }
      setEmail(result.email);
      setCode("");
      setCodeError(null);
      setResent(again);
      setWait(RESEND_AFTER_SECONDS);
      go("code");
    });

  const signIn = (code: string) => {
    if (!isCompleteCode(code)) {
      setCodeError(verifyMessages.invalid);
      codeRef.current?.focus();
      return;
    }
    startTransition(async () => {
      setCodeError(null);
      waiting.current = true;
      const result = await verifyAdminCode({ email, code }).finally(() => {
        waiting.current = false;
      });
      if (!result.ok) {
        setCodeError(verifyMessages[result.reason]);
        codeRef.current?.focus();
        return;
      }
      // The session cookie re-renders this page; refresh in case it has not yet.
      setSigningIn(true);
      router.refresh();
    });
  };

  if (step === "blocked" && blocked) {
    return (
      <div className="flex flex-col gap-7">
        <div className="flex flex-col gap-3">
          <h1 className={headingClass}>This page is for the review team</h1>
          <p className={leadClass}>
            {blocked.email ? (
              <>
                You&rsquo;re signed in as{" "}
                <strong className="font-semibold text-ink">{blocked.email}</strong>, which
                doesn&rsquo;t have access.
              </>
            ) : (
              <>
                You&rsquo;re signed in on this browser as an applicant, which doesn&rsquo;t have
                access.
              </>
            )}{" "}
            If you applied to RASTA, you can check your application instead.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <Button asChild className="w-full">
            <Link href="/apply/status">See my application</Link>
          </Button>
          <Button variant="outline" className="w-full" onClick={() => go("email")}>
            Sign in with a team email
          </Button>
          {blocked.isAnonymous ? (
            <p className="text-small text-ink-soft">
              Signing in with a team email ends this browser&rsquo;s applicant session. An
              application started here without signing in won&rsquo;t open here again.
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  if (step === "code") {
    const complete = isCompleteCode(code);
    return (
      <div className="flex flex-col gap-7">
        <div className="flex flex-col gap-3">
          <h1 className={headingClass}>Check your email</h1>
          <p className={leadClass}>
            If <strong className="font-semibold text-ink">{email}</strong> is on the review team, a
            6‑digit code is on its way. It works for 1 hour.
          </p>
          {resent ? (
            <p role="status" className="text-small text-ink-soft">
              We sent a new code. Use the latest email.
            </p>
          ) : null}
        </div>
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            signIn(code);
          }}
        >
          <div className="flex flex-col gap-2">
            <label htmlFor={ids.code} className="font-medium">
              6-digit code
            </label>
            <CodeInput
              ref={codeRef}
              id={ids.code}
              value={code}
              onChange={(value) => {
                setCode(value);
                if (codeError) setCodeError(null);
              }}
              onComplete={(value) => {
                if (!waiting.current && !signingIn) signIn(value);
              }}
              invalid={Boolean(codeError)}
              describedBy={codeError ? ids.codeError : undefined}
            />
            {codeError ? (
              <p id={ids.codeError} role="alert" className="text-small font-medium text-error">
                {codeError}
              </p>
            ) : null}
          </div>
          <Button type="submit" className="w-full" disabled={!complete || pending || signingIn}>
            {pending || signingIn ? "Signing in…" : "Sign in"}
          </Button>
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
            <button
              type="button"
              className={textLink}
              onClick={() => {
                setCode("");
                setCodeError(null);
                setResent(false);
                go("email");
              }}
            >
              Use a different email
            </button>
            <button
              type="button"
              className={`${textLink} tabular-nums`}
              disabled={wait > 0 || pending}
              onClick={() => sendCode(email, true)}
            >
              {wait > 0 ? `New code in ${countdown(wait)}` : "Send a new code"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-3">
        <h1 className={headingClass}>Sign in to review applications</h1>
        <p className={leadClass}>
          Enter your RASTA team email. We&rsquo;ll send you a 6‑digit code, so there&rsquo;s no
          password to remember.
        </p>
      </div>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const value = new FormData(event.currentTarget).get("email");
          sendCode(typeof value === "string" ? value : "");
        }}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor={ids.email} className="font-medium">
            Email
          </label>
          <Input
            ref={emailRef}
            id={ids.email}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            onKeyDown={submitOnEnter}
            placeholder="you@example.com"
            defaultValue={email}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? ids.emailError : undefined}
            className="bg-surface aria-invalid:border-error"
          />
          {emailError ? (
            <p id={ids.emailError} role="alert" className="text-small font-medium text-error">
              {emailError}
            </p>
          ) : null}
        </div>
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Sending…" : "Email me a code"}
        </Button>
      </form>
    </div>
  );
}
