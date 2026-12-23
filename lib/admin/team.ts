import "server-only";

import { teamRoles, type TeamRole } from "@/lib/auth/roles";
import { formatIndiaDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export type TeamRow = {
  id: string;
  name: string | null;
  email: string | null;
  role: TeamRole;
  /** India time, or null when they have never signed in. */
  lastSignIn: string | null;
  /** Assigned reviews not yet submitted (results not released). */
  openReviews: number;
};

/** Leads only (the database refuses anyone else): everyone on the review team. */
export async function loadTeam(): Promise<TeamRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_team_members");
  if (error) throw error;
  return data.map((m) => ({
    id: m.id,
    name: m.full_name?.trim() || null,
    email: m.email,
    role: teamRoles(m.roles).includes("lead") ? "lead" : "reviewer",
    lastSignIn: m.last_sign_in_at ? formatIndiaDateTime(m.last_sign_in_at) : null,
    openReviews: m.open_reviews,
  }));
}
