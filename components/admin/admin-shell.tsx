import Link from "next/link";

import { AccountMenu } from "@/components/admin/account-menu";
import { SignInScreen } from "@/components/admin/sign-in-screen";
import { RastaLogo } from "@/components/site/wordmark";
import { SkipLink } from "@/components/site/skip-link";
import { initials, teamRoleLabel } from "@/lib/auth/roles";
import type { AdminAccess, TeamMember } from "@/lib/auth/team";

/** Header and page frame for the review team. */
export function AdminShell({
  member,
  children,
}: {
  member: TeamMember;
  children: React.ReactNode;
}) {
  const firstName = member.name?.trim().split(/\s+/u)[0];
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
