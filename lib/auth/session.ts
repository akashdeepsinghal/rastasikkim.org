import "server-only";

import { io } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { signInPath } from "@/lib/auth/next-path";
import { createClient } from "@/lib/supabase/server";

/**
 * `isAnonymous` is true for visitors who started an application without signing
 * in: Supabase gave them an anonymous session, kept in this browser only.
 */
export type SessionUser = { id: string; email: string | null; isAnonymous: boolean };

/**
 * The signed-in user, verified on the server from the session token, or null.
 * Cached per request. Call it inside <Suspense>, a server action or a route handler.
 */
export const getUser = cache(async (): Promise<SessionUser | null> => {
  // Supabase checks token expiry against the clock. Keep that out of prerenders
  // (including runtime prefetch prerenders), so it always runs per request.
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;
  return {
    id: claims.sub,
    email: typeof claims.email === "string" && claims.email !== "" ? claims.email : null,
    isAnonymous: claims.is_anonymous === true,
  };
});

/** True when the signed-in user has the admin role. Read from the database, never from the client. */
export const isAdmin = cache(async (): Promise<boolean> => {
  const user = await getUser();
  if (!user) return false;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("roles")
    .eq("id", user.id)
    .maybeSingle();
  if (error || !data) return false;
  return data.roles.includes("admin");
});

/** The signed-in user, or a redirect to sign in and come back to `nextPath`. */
export async function requireUser(nextPath: string): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect(signInPath(nextPath));
  return user;
}

/**
 * The signed-in admin. Anyone else is sent to sign in (if signed out) or gets a
 * 404, so the admin area does not reveal itself. Row-level security enforces the
 * same rule in the database.
 */
export async function requireAdmin(nextPath = "/admin"): Promise<SessionUser> {
  const user = await requireUser(nextPath);
  if (!(await isAdmin())) notFound();
  return user;
}
