"use server";

import { z } from "zod";

import { requestOrigin } from "@/lib/auth/origin";
import { AdminAccessError, requireLead } from "@/lib/auth/team";
import { sendEmail } from "@/lib/email/send";
import { teamWelcomeEmail } from "@/lib/email/templates/team-welcome";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/*
 * Leads manage the review team (/admin/team). The lead check runs here and again in
 * the database (admin_set_team_roles), which also refuses changes to your own roles
 * and records every change in the audit log.
 */

export type TeamResult = { ok: true; message: string } | { ok: false; message: string };

const roleSchema = z.enum(["lead", "reviewer"]);
const roleLabel = { lead: "a lead", reviewer: "a reviewer" } as const;

const addSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(320)),
  name: z.string().trim().max(200).optional(),
  role: roleSchema,
});

const changeSchema = z.object({
  profileId: z.uuid(),
  /** null takes them off the team. */
  role: roleSchema.nullable(),
});

async function asLead(): Promise<{ email: string | null; name: string | null } | TeamResult> {
  try {
    return await requireLead();
  } catch (error) {
    if (error instanceof AdminAccessError)
      return { ok: false, message: "Only RASTA leads can change the team." };
    throw error;
  }
}

/** The database's own refusals are written for people; anything else is not shown. */
function refusal(error: { code?: string; message: string }): TeamResult {
  if (error.code === "42501" || error.code === "P0002" || error.code === "22023")
    return { ok: false, message: error.message };
  console.error("Team: changing roles failed", { code: error.code });
  return { ok: false, message: "Not saved. Check your connection and try again." };
}

async function profileByEmail(email: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, roles")
    .eq("email", email)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Adds someone to the team, creating their account if they have never signed in, and
 * emails them how to sign in. If that email fails they are still on the team, and the
 * lead is told to let them know.
 */
export async function addTeamMember(input: unknown): Promise<TeamResult> {
  const lead = await asLead();
  if ("ok" in lead) return lead;
  const parsed = addSchema.safeParse(input);
  if (!parsed.success)
    return { ok: false, message: "Enter an email address, like name@example.com." };
  const { email, name, role } = parsed.data;
  if (email === lead.email?.toLowerCase())
    return { ok: false, message: "That is you. Ask another lead to change your own role." };

  let profile = await profileByEmail(email);
  if (profile?.roles.some((r) => r === "lead" || r === "reviewer")) {
    return {
      ok: false,
      message: `${email} is already on the team. Change their role in the list below.`,
    };
  }

  if (!profile) {
    const admin = createAdminClient();
    if (!admin) {
      console.error("Team: SUPABASE_SECRET_KEY is not set, so new accounts cannot be created");
      return {
        ok: false,
        message:
          "This email has no account yet, and the server cannot create one. Ask the developer to set SUPABASE_SECRET_KEY, or ask them to run pnpm team add.",
      };
    }
    const { error } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: name ? { full_name: name } : {},
    });
    if (error) {
      console.error("Team: creating an account failed", { status: error.status, code: error.code });
      return { ok: false, message: "Could not create an account for that email. Try again." };
    }
    profile = await profileByEmail(email);
    if (!profile)
      return { ok: false, message: "The account was created, but not found. Try again." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_team_roles", {
    p_profile_id: profile.id,
    p_roles: [role],
  });
  if (error) return refusal(error);

  const { sent } = await sendEmail(
    teamWelcomeEmail({
      to: email,
      name: name || null,
      role,
      addedBy: lead.name,
      adminUrl: `${await requestOrigin()}/admin`,
    }),
  );
  return {
    ok: true,
    message: `Added ${email} as ${roleLabel[role]}. ${
      sent
        ? "We emailed them how to sign in."
        : "The email to them did not send, so let them know: they sign in at /admin with a code sent to that email."
    }`,
  };
}

/** Makes someone a lead or a reviewer, or (role null) takes them off the team. */
export async function changeTeamRole(input: unknown): Promise<TeamResult> {
  const lead = await asLead();
  if ("ok" in lead) return lead;
  const parsed = changeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Nothing to change." };
  const { profileId, role } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_team_roles", {
    p_profile_id: profileId,
    p_roles: role ? [role] : [],
  });
  if (error) return refusal(error);
  return {
    ok: true,
    message: role ? `Now ${roleLabel[role]}.` : "Removed from the team. Their access has ended.",
  };
}
