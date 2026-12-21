import { Suspense } from "react";

import { AdminLoading, AdminShell, NoAccess } from "@/components/admin/admin-shell";
import { ApplicationsList } from "@/components/admin/applications-list";
import { factText, isTbc } from "@/content/facts";
import { loadApplicationList } from "@/lib/admin/applications";
import { applicationsClosed } from "@/lib/admin/deadline";
import { getAdminAccess } from "@/lib/auth/team";
import { reminderWording } from "@/lib/email/templates/application-reminder";
import { resultEmailsAllowed } from "@/lib/email/templates/application-result";
import { getForm } from "@/lib/forms/registry";
import { withoutYear } from "@/lib/format";

export const metadata = { title: "Applications" };

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <AdminHome searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminHome({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  // Decide access before reading anything else.
  const access = await getAdminAccess();
  if (access.status !== "team") return <NoAccess access={access} />;

  const params = await searchParams;
  const programme = params.programme === "residency" ? "residency" : "local";
  const list = await loadApplicationList(access.member, programme);
  const stageField = getForm(programme)
    .steps.flatMap((s) => s.fields)
    .find((f) => f.name === "stage");
  const places = Number.parseInt(factText("localFounderCount"), 10);

  return (
    <AdminShell member={access.member}>
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-[40px] leading-[1.1] font-medium tracking-[-0.01em]">
          Applications
        </h1>
        <p className="text-[16px] text-ink-soft">
          Applications close {withoutYear(factText("applicationDeadline"))}. Results go out{" "}
          {withoutYear(factText("resultsDate"))}.
        </p>
      </div>
      <ApplicationsList
        programme={programme}
        rows={list.rows}
        unfinished={list.unfinished}
        team={list.team}
        isLead={access.member.isLead}
        places={Number.isFinite(places) && !isTbc(factText("localFounderCount")) ? places : 60}
        stageOptions={
          stageField && "options" in stageField
            ? stageField.options.map((o) => ({ value: o.value, label: o.short ?? o.label }))
            : []
        }
        reminders={{ approved: reminderWording.approved, closed: applicationsClosed() }}
        release={list.release}
        results={{ allowed: resultEmailsAllowed(), date: withoutYear(factText("resultsDate")) }}
      />
    </AdminShell>
  );
}
