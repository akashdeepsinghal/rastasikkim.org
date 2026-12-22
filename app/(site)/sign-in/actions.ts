"use server";

import { z } from "zod";

import { isCompleteCode, verifyFailure, type VerifyFailure } from "@/lib/auth/admin-sign-in";
import { safeNextPath } from "@/lib/auth/next-path";
import { requestOrigin } from "@/lib/auth/origin";
import { createClient } from "@/lib/supabase/server";

export type SignInState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; message: string; field?: "email" };

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Enter an email address like name@example.com." }).max(320));

/**
 * Emails a 6-digit sign-in code. New emails get an account automatically. The same
 * email has a button that signs in and opens `next`, for anyone who opens it on
 * another device or would rather tap than type.
 */
export async function sendSignInCode(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const parsed = emailSchema.safeParse(formData.get("email") ?? "");
  if (!parsed.success) {
    return {
      status: "error",
      field: "email",
      message: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  const email = parsed.data;
  const next = safeNextPath(formData.get("next"));
  const origin = await requestOrigin();
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: true,
      // The email template appends the token hash; see supabase/templates/magic-link.html.
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    const tooMany = error.status === 429 || /rate limit|security purposes/i.test(error.message);
    return {
      status: "error",
      message: tooMany
        ? "We have sent a few codes already. Wait a minute, then try again."
        : "We could not send the code. Check the address and try again.",
    };
  }

  return { status: "sent", email };
}

export type VerifyState =
  { ok: true; next: string } | { ok: false; reason: VerifyFailure | "invalid" };

const verifyInput = z.object({ email: emailSchema, code: z.string(), next: z.unknown() });

/** Checks the 6-digit code, starts the session and says where to go next. */
export async function verifySignInCode(input: unknown): Promise<VerifyState> {
  const parsed = verifyInput.safeParse(input);
  if (!parsed.success || !isCompleteCode(parsed.data.code)) return { ok: false, reason: "invalid" };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.code,
    type: "email",
  });
  if (error) return { ok: false, reason: verifyFailure(error) };
  return { ok: true, next: safeNextPath(parsed.data.next) };
}
