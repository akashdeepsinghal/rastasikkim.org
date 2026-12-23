import { Suspense } from "react";

import { AdminLoading, AdminShell, NoAccess } from "@/components/admin/admin-shell";
import { TeamManager } from "@/components/admin/team-manager";
import { loadTeam } from "@/lib/admin/team";
import { getAdminAccess } from "@/lib/auth/team";

export const metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Team />
    </Suspense>
  );
}

async function Team() {
  // Decide access before reading anything else.
  const access = await getAdminAccess();
  if (access.status !== "team") return <NoAccess access={access} />;
  const { member } = access;

  if (!member.isLead) {
    return (
      <AdminShell member={member} current="team">
        <h1 className="font-heading text-[40px] leading-[1.1] font-medium tracking-[-0.01em]">
          Team
        </h1>
        <p className="text-ink-soft">
          Only RASTA leads manage the team. Ask a lead to add someone.
        </p>
      </AdminShell>
    );
  }

  const rows = await loadTeam();
  return (
    <AdminShell member={member} current="team">
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-[40px] leading-[1.1] font-medium tracking-[-0.01em]">
          Team
        </h1>
        <p className="max-w-[680px] text-[16px] text-ink-soft">
          Who can sign in to RASTA Admin, and what each person can do. Changes take effect on their
          next click.
        </p>
      </div>
      <TeamManager rows={rows} selfId={member.id} />
    </AdminShell>
  );
}
