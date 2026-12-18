import "server-only";

import {
  buildListRows,
  buildUnfinishedRows,
  type ListRow,
  type ListSource,
  type UnfinishedRow,
  type UnfinishedSource,
} from "@/lib/admin/list";
import type { TeamMember } from "@/lib/auth/team";
import type { ApplicationType } from "@/lib/forms/engine";
import { createClient } from "@/lib/supabase/server";

export type TeamOption = { id: string; name: string; isLead: boolean };

export type ApplicationList = {
  rows: ListRow[];
  /** Leads only; null for reviewers, who never receive unfinished applications. */
  unfinished: UnfinishedRow[] | null;
  team: TeamOption[];
};

/**
 * Everything the list page needs, read as the signed-in team member, so the
 * database decides what they may see (scores stay hidden until they may see them).
 */
export async function loadApplicationList(
  member: TeamMember,
  type: ApplicationType,
): Promise<ApplicationList> {
  const supabase = await createClient();
  const [list, unfinished, team] = await Promise.all([
    supabase.rpc("admin_application_list", { p_type: type }),
    member.isLead
      ? supabase.rpc("admin_unfinished_applications", { p_type: type })
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("profiles")
      .select("id, full_name, email, roles")
      .overlaps("roles", ["lead", "reviewer"])
      .order("full_name", { nullsFirst: false }),
  ]);
  if (list.error) throw list.error;
  if (unfinished.error) throw unfinished.error;
  if (team.error) throw team.error;

  return {
    rows: buildListRows(type, (list.data ?? []) as ListSource[]),
    unfinished: member.isLead
      ? buildUnfinishedRows(type, (unfinished.data ?? []) as UnfinishedSource[])
      : null,
    team: (team.data ?? []).map((p) => ({
      id: p.id,
      name: p.full_name?.trim() || p.email || "Team member",
      isLead: p.roles.includes("lead"),
    })),
  };
}
