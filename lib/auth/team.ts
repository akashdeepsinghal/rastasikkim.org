import "server-only";

import { cache } from "react";

import { getUser } from "@/lib/auth/session";
import { isLead, teamRoles, type TeamRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

export type TeamMember = {
  id: string;
  email: string | null;
  name: string | null;
  roles: TeamRole[];
  isLead: boolean;
};

/** Who is asking for an admin page, decided on the server from the database. */
export type AdminAccess =
  | { status: "signed-out" }
  /** Signed in, but not on the review team (an applicant, say). */
  | { status: "blocked"; email: string | null; isAnonymous: boolean }
  | { status: "team"; member: TeamMember };

/**
 * Reads the signed-in person's roles from their profile on every request, so
 * taking someone off the team ends their access at once. Cached per request.
 * Call it inside <Suspense>, a server action or a route handler.
 */
export const getAdminAccess = cache(async (): Promise<AdminAccess> => {
  const user = await getUser();
  if (!user) return { status: "signed-out" };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("full_name, email, roles")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw error;

  const roles = teamRoles(data?.roles);
  if (roles.length === 0) {
    return { status: "blocked", email: user.email, isAnonymous: user.isAnonymous };
  }
  return {
    status: "team",
    member: {
      id: user.id,
      email: data?.email ?? user.email,
      name: data?.full_name ?? null,
      roles,
      isLead: isLead(roles),
    },
  };
});

/** Thrown by server actions and route handlers when the caller is not allowed. */
export class AdminAccessError extends Error {
  constructor(message = "This is for the RASTA review team.") {
    super(message);
    this.name = "AdminAccessError";
  }
}

/**
 * For every admin server action and route handler: the caller must be on the team.
 * Pages render the sign-in or blocked screen instead (see getAdminAccess).
 */
export async function requireTeamMember(): Promise<TeamMember> {
  const access = await getAdminAccess();
  if (access.status !== "team") throw new AdminAccessError();
  return access.member;
}

/** As requireTeamMember, for lead-only actions (assign, decide, remind, release). */
export async function requireLead(): Promise<TeamMember> {
  const member = await requireTeamMember();
  if (!member.isLead) throw new AdminAccessError("This is for RASTA leads.");
  return member;
}
