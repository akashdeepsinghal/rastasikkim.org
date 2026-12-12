import "server-only";

import { headers } from "next/headers";

/**
 * The origin the visitor is on (local, preview or production), for auth
 * redirect links. Supabase only follows redirects on its allow-list, so a
 * forged header cannot send a sign-in link elsewhere.
 */
export async function requestOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (host) return `${h.get("x-forwarded-proto") ?? "https"}://${host}`;
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}
