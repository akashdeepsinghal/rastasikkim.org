"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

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

/** Sends a one-time sign-in link. New emails get an account automatically. */
export async function sendMagicLink(_prev: SignInState, formData: FormData): Promise<SignInState> {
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
        ? "We have sent a few links already. Wait a minute, then try again."
        : "We could not send the link. Check the address and try again.",
    };
  }

  return { status: "sent", email };
}

export type GoogleState = { status: "idle" } | { status: "error"; message: string };

/** Starts Google sign-in and sends the browser to Google. */
export async function signInWithGoogle(
  _prev: GoogleState,
  formData: FormData,
): Promise<GoogleState> {
  const next = safeNextPath(formData.get("next"));
  const origin = await requestOrigin();
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });

  if (error || !data.url) {
    return {
      status: "error",
      message: "Google sign-in is not available right now. Use your email address instead.",
    };
  }
  redirect(data.url);
}
