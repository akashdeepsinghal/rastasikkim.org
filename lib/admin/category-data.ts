import "server-only";

import { SECTORS, SEGMENTS, tidy, type Categories } from "@/lib/admin/categories";
import { createClient } from "@/lib/supabase/server";

/** Sectors and segments by application. Ones the team has not sorted are left out. */
export async function loadCategories(applicationId?: string): Promise<Map<string, Categories>> {
  const supabase = await createClient();
  const query = supabase.from("application_categories").select("application_id, sectors, segments");
  const { data, error } = await (applicationId ? query.eq("application_id", applicationId) : query);
  if (error) throw error;
  return new Map(
    data.map((c) => [
      c.application_id,
      { sectors: tidy(SECTORS, c.sectors), segments: tidy(SEGMENTS, c.segments) },
    ]),
  );
}
