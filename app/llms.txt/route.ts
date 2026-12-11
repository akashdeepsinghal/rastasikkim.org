import { applyPaths } from "@/content/site";
import { about } from "@/content/pages";
import { confirmedText, ORGANIZATION_DESCRIPTION } from "@/lib/seo/schema";
import { absoluteUrl } from "@/lib/seo/site";

// /llms.txt: the "RASTA at a glance" facts for answer engines (CLAUDE.md, SEO and AEO).
// Prerendered at build; rows with an unconfirmed fact are left out.

function body(): string {
  const glance = about.glance.rows
    .map((row) => ({ label: row.label, text: confirmedText(row.value) }))
    .filter((row) => row.text)
    .map((row) => `- ${row.label}: ${row.text}`);

  const lines = [
    "# RASTA",
    "",
    `> ${ORGANIZATION_DESCRIPTION}`,
    "",
    "## At a glance",
    "",
    ...glance,
    "",
    "## Paths",
    "",
    `- [Founders from Sikkim](${absoluteUrl("/local-founders")}): support desks, mentors and market access for founders in Gangtok district, in a cohort. ${applyPaths.local.label}: ${absoluteUrl(applyPaths.local.href)}`,
    `- [Founders globally](${absoluteUrl("/residency")}): founders from across India and the world live and build in Rey, for the dates that suit them, and give time to founders from Sikkim. ${applyPaths.residency.label}: ${absoluteUrl(applyPaths.residency.href)}`,
    "",
    "## More",
    "",
    `- [Rey village](${absoluteUrl("/rey")}): every facility marked Live, Being built or Planned, with the date it was last updated`,
    `- [About RASTA](${absoluteUrl("/about")})`,
    `- [Questions](${absoluteUrl("/faq")})`,
    `- [Contact](${absoluteUrl("/contact")})`,
    "",
  ];
  return lines.join("\n");
}

export function GET() {
  return new Response(body(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
