"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import {
  adminReturnPath,
  isCompleteCode,
  isExpectedSendError,
  verifyFailure,
  type VerifyFailure,
} from "@/lib/auth/admin-sign-in";
import { requestOrigin } from "@/lib/auth/origin";
import { createClient } from "@/lib/supabase/server";

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(320));

export type RequestCodeResult =
  { ok: true; email: string } | { ok: false; reason: "invalid-email" };

export type VerifyCodeResult = { ok: true } | { ok: false; reason: VerifyFailure | "invalid" };

/**
 * Emails a 6-digit sign-in code. Only existing accounts get one (team members are
 * added with `pnpm team add`), and the answer is the same either way, so this
 * never reveals who is on the team. The same email has a button that signs in and
 * opens `returnTo` (an admin page), for anyone who would rather tap than type.
 */
export async function requestAdminCode(
  email: unknown,
  returnTo?: unknown,
): Promise<RequestCodeResult> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return { ok: false, reason: "invalid-email" };

  const supabase = await createClient();
  const next = encodeURIComponent(adminReturnPath(returnTo));
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      shouldCreateUser: false,
      emailRedirectTo: `${await requestOrigin()}/auth/confirm?next=${next}`,
    },
  });
  if (!isExpectedSendError(error)) {
    // Never log the address.
    console.error("Admin sign-in: sending a code failed", {
      status: error?.status,
      code: error?.code,
    });
  }
  return { ok: true, email: parsed.data };
}

const verifyInput = z.object({ email: emailSchema, code: z.string() });

/**
 * Checks the code and starts the session. Setting the session cookie re-renders
 * the page the person is on, which then shows what they asked for, or the
 * blocked screen if the account is not on the team.
 */
export async function verifyAdminCode(input: unknown): Promise<VerifyCodeResult> {
  const parsed = verifyInput.safeParse(input);
  if (!parsed.success || !isCompleteCode(parsed.data.code)) return { ok: false, reason: "invalid" };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.code,
    type: "email",
  });
  if (error) return { ok: false, reason: verifyFailure(error) };
  return { ok: true };
}

/** Signs out and returns to the admin sign-in screen. */
export async function signOutOfAdmin(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin");
}
