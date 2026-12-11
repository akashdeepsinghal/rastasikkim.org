import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

// Runs only where a session matters, so marketing pages stay static and fast.
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: ["/apply/:path*", "/admin/:path*", "/sign-in", "/auth/:path*"],
};
