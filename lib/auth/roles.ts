/*
 * Review team roles (profiles.roles). A person may hold several roles, and
 * permissions add up: a lead can do everything a reviewer can. Roles are always
 * read on the server, from the database; the browser never decides access.
 */

export const TEAM_ROLES = ["lead", "reviewer"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];

/** The team roles among a person's roles, in a fixed order. Unknown values are ignored. */
export function teamRoles(roles: readonly string[] | null | undefined): TeamRole[] {
  const held = new Set(roles ?? []);
  return TEAM_ROLES.filter((role) => held.has(role));
}

export function isLead(roles: readonly TeamRole[]): boolean {
  return roles.includes("lead");
}

/** The one word shown for someone on the team: their highest role. */
export function teamRoleLabel(roles: readonly TeamRole[]): "Lead" | "Reviewer" {
  return isLead(roles) ? "Lead" : "Reviewer";
}

/** Initials for the account button: "Akash Singhal" -> "AS", "akash@example.com" -> "A". */
export function initials(name: string | null, email: string | null): string {
  const words = (name ?? "").trim().split(/\s+/u).filter(Boolean);
  if (words.length > 0) {
    const first = words[0]!.charAt(0);
    const last = words.length > 1 ? words[words.length - 1]!.charAt(0) : "";
    return (first + last).toUpperCase();
  }
  return (email ?? "?").charAt(0).toUpperCase();
}
