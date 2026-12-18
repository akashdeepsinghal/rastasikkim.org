import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";

import { AdminLoading, AdminShell, NoAccess } from "@/components/admin/admin-shell";
import { getAdminAccess } from "@/lib/auth/team";
import { formatIndiaDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Application" };

export default function ApplicationPage({ params }: PageProps<"/admin/applications/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ApplicationContent params={params} />
    </Suspense>
  );
}

async function ApplicationContent({
  params,
}: {
  params: PageProps<"/admin/applications/[id]">["params"];
}) {
  // Decide access first. Signed out, the sign-in renders here, at this URL, so the
  // person lands back on this application once their code is accepted.
  const access = await getAdminAccess();
  if (access.status !== "team") return <NoAccess access={access} />;

  const { id } = await params;
  const application = z.uuid().safeParse(id).success ? await findApplication(id) : null;

  return (
    <AdminShell member={access.member}>
      <Link
        href="/admin"
        className="inline-flex min-h-11 items-center gap-2 self-start font-medium text-teal underline-offset-4 hover:underline"
      >
        <svg
          aria-hidden
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path d="M13 8H3M7 4 3 8l4 4" />
        </svg>
        All applications
      </Link>
      {application ? (
        <div className="flex flex-col gap-3">
          <h1 className="font-heading text-[40px] leading-[1.1] font-medium tracking-[-0.01em] break-words">
            {application.organisation_name?.trim() || "Business name not given"}
          </h1>
          <p className="text-[16px] text-ink-soft">
            {application.applicant_name?.trim() || "Name not given"}
            {application.submitted_at
              ? ` · Sent ${formatIndiaDateTime(application.submitted_at)}`
              : null}
          </p>
          <p className="text-ink-soft">The full application page arrives in a later update.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <h1 className="font-heading text-[40px] leading-[1.1] font-medium tracking-[-0.01em]">
            We couldn&rsquo;t find that application
          </h1>
          <p className="text-[16px] text-ink-soft">
            The link may be wrong, or the application hasn&rsquo;t been sent yet.
          </p>
        </div>
      )}
    </AdminShell>
  );
}

/** A sent application, or null. Row-level security hides drafts from the team. */
async function findApplication(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("applications")
    .select("id, organisation_name, applicant_name, submitted_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
