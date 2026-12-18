/*
 * Email-code sign-in for the review team (/admin). Shared by the server actions
 * and the sign-in screen, so it must stay free of server-only code.
 *
 * Supabase sends the code with signInWithOtp (shouldCreateUser: false, so only
 * existing accounts get one) and checks it with verifyOtp (type "email").
 */

import { safeNextPath } from "@/lib/auth/next-path";

export const CODE_LENGTH = 6;

/** Where the email's sign-in button returns to: an admin page, or /admin. */
export function adminReturnPath(value: unknown): string {
  const path = safeNextPath(value, "/admin");
  return path === "/admin" || path.startsWith("/admin/") || path.startsWith("/admin?")
    ? path
    : "/admin";
}

/** Seconds before someone may ask for another code. */
export const RESEND_AFTER_SECONDS = 60;

/** Keeps the digits of whatever was typed or pasted ("482 913" -> "482913"), at most six. */
export function codeDigits(value: string): string {
  return value.replace(/\D/g, "").slice(0, CODE_LENGTH);
}

export function isCompleteCode(value: string): boolean {
  return new RegExp(`^\\d{${CODE_LENGTH}}$`).test(value);
}

type AuthErrorLike = { status?: number; code?: string } | null | undefined;

/**
 * Whether a failed "send a code" is one we expect and keep quiet about. Every
 * outcome shows the same "Check your email" screen, so the page never tells anyone
 * whether an email is on the team, or has an account at all. Only unexpected
 * failures are logged (without the email address).
 */
export function isExpectedSendError(error: AuthErrorLike): boolean {
  if (!error) return true;
  // No account for this email: shouldCreateUser is false, so Supabase refuses.
  if (error.code === "otp_disabled" || error.code === "signup_disabled") return true;
  if (error.code === "user_not_found") return true;
  // Asked again too soon, or too many emails this hour. An earlier code still works.
  if (error.status === 429 || error.code?.startsWith("over_")) return true;
  return error.status === 400 || error.status === 422;
}

export type VerifyFailure = "wrong-or-expired" | "too-many" | "error";

/** Supabase answers a wrong code and an expired one with the same error, so we do too. */
export function verifyFailure(error: AuthErrorLike): VerifyFailure {
  if (error?.status === 429 || error?.code?.startsWith("over_")) return "too-many";
  if (error?.status && error.status >= 500) return "error";
  return "wrong-or-expired";
}

export const verifyMessages: Record<VerifyFailure | "invalid", string> = {
  "wrong-or-expired":
    "That code doesn't match, or it has expired. Check the latest email, or ask for a new code.",
  "too-many": "Too many tries. Wait a few minutes, then try again.",
  error: "We could not check the code. Try again in a moment.",
  invalid: "Enter the 6-digit code from the email.",
};

/** "0:59" style countdown for the resend button. */
export function countdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
