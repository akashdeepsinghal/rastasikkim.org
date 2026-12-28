import "server-only";

import type { TeamMember } from "@/lib/auth/team";
import { formatIndiaDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export type NoteView = {
  id: string;
  body: string;
  /** "You", a teammate's name, or "A former teammate". */
  author: string;
  mine: boolean;
  /** India time */
  at: string;
};

/** Everyone's notes on an application, newest first. The database decides who may read them. */
export async function loadNotes(member: TeamMember, applicationId: string): Promise<NoteView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("application_notes")
    .select("id, body, author_id, created_at")
    .eq("application_id", applicationId)
    .order("created_at", { ascending: false });
  if (error) throw error;

  const ids = [...new Set(data.map((n) => n.author_id).filter((id) => id !== null))];
  const { data: people } = ids.length
    ? await supabase.from("profiles").select("id, full_name, email").in("id", ids)
    : { data: [] };
  const names = new Map((people ?? []).map((p) => [p.id, p.full_name?.trim() || p.email]));

  return data.map((n) => ({
    id: n.id,
    body: n.body,
    author:
      n.author_id === member.id
        ? "You"
        : ((n.author_id && names.get(n.author_id)) ?? "A former teammate"),
    mine: n.author_id === member.id,
    at: formatIndiaDateTime(n.created_at),
  }));
}
