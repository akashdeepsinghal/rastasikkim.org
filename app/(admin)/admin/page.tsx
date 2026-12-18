import { Suspense } from "react";

import { AdminLoading, AdminShell, NoAccess } from "@/components/admin/admin-shell";
import { factText } from "@/content/facts";
import { getAdminAccess } from "@/lib/auth/team";
import { withoutYear } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Applications" };

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminHome />
    </Suspense>
  );
}

async function AdminHome() {
  const access = await getAdminAccess();
  if (access.status !== "team") return <NoAccess access={access} />;
  return (
    <AdminShell member={access.member}>
      <ApplicationsOverview />
    </AdminShell>
  );
}

/** Until the list arrives: how many applications have been sent. */
async function ApplicationsOverview() {
  const supabase = await createClient();
  // Row-level security already limits the team to sent applications.
  const { count, error } = await supabase
    .from("applications")
    .select("id", { count: "exact", head: true })
    .eq("type", "local")
    .neq("status", "draft");
  if (error) throw error;
  const sent = count ?? 0;

  return (
    <>
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-[40px] leading-[1.1] font-medium tracking-[-0.01em]">
          Applications
        </h1>
        <p className="text-[16px] text-ink-soft">
          Applications close {withoutYear(factText("applicationDeadline"))}. Results go out{" "}
          {withoutYear(factText("resultsDate"))}.
        </p>
      </div>
      <section
        aria-label="Applications so far"
        className="flex flex-col gap-2 rounded-xl border border-line bg-surface px-6 py-8"
      >
        <p className="text-[18px] font-semibold">
          {sent === 1 ? "1 application sent so far" : `${sent} applications sent so far`}
        </p>
        <p className="text-ink-soft">The list, checks and reviews arrive in the next update.</p>
      </section>
    </>
  );
}
