import "server-only";

import type { Assignee, TeamOption } from "@/lib/admin/list";
import type { TeamMember } from "@/lib/auth/team";
import { createClient } from "@/lib/supabase/server";

/** Everyone on the review team, by name. The whole team may read this. */
export async function loadTeamOptions(member: TeamMember): Promise<TeamOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, email, roles")
    .overlaps("roles", ["lead", "reviewer"]);
  if (error) throw error;
  return data
    .map((p) => ({
      id: p.id,
      name: p.full_name?.trim() || p.email || "Team member",
      isLead: p.roles.includes("lead"),
      me: p.id === member.id,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

/** Who is assigned to what, by application. Applications nobody is assigned to are left out. */
export async function loadAssignees(member: TeamMember): Promise<Map<string, Assignee>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("application_assignees")
    .select(
      "application_id, assignee_id, profiles!application_assignees_assignee_id_fkey(full_name, email)",
    );
  if (error) throw error;
  return new Map(
    data.map((a) => [
      a.application_id,
      {
        id: a.assignee_id,
        name: a.profiles?.full_name?.trim() || a.profiles?.email || "Team member",
        me: a.assignee_id === member.id,
      },
    ]),
  );
}
