"use server";

import { z } from "zod";

import { NOTE_MAX } from "@/lib/admin/review";
import { AdminAccessError, requireTeamMember } from "@/lib/auth/team";
import { createClient } from "@/lib/supabase/server";

/*
 * Team notes on an application: anyone on the team adds as many as they like, and
 * deletes only their own. Row-level security checks both again, and the database
 * records who wrote each note and when.
 */

export type NoteResult = { ok: true } | { ok: false; message: string };

async function denied(): Promise<NoteResult | null> {
  try {
    await requireTeamMember();
    return null;
  } catch (error) {
    if (error instanceof AdminAccessError)
      return { ok: false, message: "This is for the RASTA review team." };
    throw error;
  }
}

const noteSchema = z.object({
  applicationId: z.uuid(),
  body: z.string().trim().min(1).max(NOTE_MAX),
});

export async function addNote(input: unknown): Promise<NoteResult> {
  const no = await denied();
  if (no) return no;
  const parsed = noteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Write something first." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("application_notes")
    .insert({ application_id: parsed.data.applicationId, body: parsed.data.body });
  if (error) return { ok: false, message: "Your note was not added. Try again." };
  return { ok: true };
}

export async function deleteNote(id: unknown): Promise<NoteResult> {
  const no = await denied();
  if (no) return no;
  const failed = { ok: false, message: "That note was not deleted. Try again." } as const;
  const parsed = z.uuid().safeParse(id);
  if (!parsed.success) return failed;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("application_notes")
    .delete()
    .eq("id", parsed.data)
    .select("id");
  return error || data.length === 0 ? failed : { ok: true };
}
