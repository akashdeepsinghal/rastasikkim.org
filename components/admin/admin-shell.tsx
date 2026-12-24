import Link from "next/link";

import { AccountMenu } from "@/components/admin/account-menu";
import { SignInScreen } from "@/components/admin/sign-in-screen";
import { TopSearch } from "@/components/admin/top-search";
import { RastaLogo } from "@/components/site/wordmark";
import { SkipLink } from "@/components/site/skip-link";
import { initials, teamRoleLabel } from "@/lib/auth/roles";
import type { AdminAccess, TeamMember } from "@/lib/auth/team";

/** Header and page frame for the review team. */
export function AdminShell({
  member,
  current = "applications",
  programme = "local",
  children,
}: {
  member: TeamMember;
  /** The section this page belongs to, marked in the leads' navigation. */
  current?: "applications" | "team";
  /** The programme the top bar searches. */
  programme?: "local" | "residency";
  children: React.ReactNode;
}) {
  const firstName = member.name?.trim().split(/\s+/u)[0];
  const sections = [
    { key: "applications", href: "/admin", label: "Applications" },
    { key: "team", href: "/admin/team", label: "Team" },
  ] as const;
  return (
    <>
      <SkipLink />
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-6 gap-y-3 px-[clamp(16px,3vw,40px)] py-3">
          <Link
            href="/admin"
            aria-label="RASTA admin, all applications"
            className="flex min-h-11 items-center gap-3"
          >
            <RastaLogo className="h-8" eager />
            <span className="font-medium text-ink-soft">Admin</span>
          </Link>
          {member.isLead ? (
            <nav aria-label="Admin" className="flex items-center gap-1">
              {sections.map((s) => (
                <Link
                  key={s.key}
                  href={s.href}
                  aria-current={current === s.key ? "page" : undefined}
                  className="flex min-h-11 items-center rounded-button px-3 font-medium text-ink-soft transition-colors duration-150 hover:bg-cream hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-wine aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
                >
                  {s.label}
                </Link>
              ))}
            </nav>
          ) : null}
          <TopSearch programme={programme} />
          <div className="ml-auto">
            <AccountMenu
              shortName={firstName || member.email || "Account"}
              email={member.email}
              role={teamRoleLabel(member.roles)}
              initials={initials(member.name, member.email)}
            />
          </div>
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-7 px-[clamp(16px,3vw,40px)] pt-9 pb-16 focus:outline-none"
      >
        {children}
      </main>
    </>
  );
}

/**
 * The screen for anyone who may not see an admin page: the sign-in (signed out)
 * or the blocked step (signed in, not on the team). Nothing about applications
 * is read before this decision is made.
 */
export function NoAccess({ access }: { access: Exclude<AdminAccess, { status: "team" }> }) {
  return (
    <SignInScreen
      blocked={
        access.status === "blocked"
          ? { email: access.email, isAnonymous: access.isAnonymous }
          : null
      }
    />
  );
}

export function AdminLoading() {
  return (
    <p
      role="status"
      className="mx-auto w-full max-w-[1360px] px-[clamp(16px,3vw,40px)] py-10 text-ink-soft"
    >
      Loading…
    </p>
  );
}
