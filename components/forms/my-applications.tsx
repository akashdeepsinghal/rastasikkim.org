import Link from "next/link";

import { applicationsClosed } from "@/lib/admin/deadline";
import { getUser } from "@/lib/auth/session";
import type { ApplicationType } from "@/lib/forms/engine";
import { formPath, isOpenForm } from "@/lib/forms/registry";
import { applicationsClosedPage } from "@/content/apply";
import { APPLY_HREF } from "@/content/site";
import { applicationTitles, isEditable, publicStatus } from "@/lib/forms/status";
import { createClient } from "@/lib/supabase/server";

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

/**
 * The signed-in person's applications, newest first. Renders nothing when signed out
 * or when there are none, unless `showEmpty`. Reads the session: keep it inside <Suspense>.
 */
export async function MyApplications({
  heading = "Your applications",
  showEmpty = false,
}: {
  heading?: string;
  showEmpty?: boolean;
}) {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select("id, type, status, submitted_at, updated_at")
    .eq("applicant_id", user.id)
    .order("updated_at", { ascending: false });
  const applications = data ?? [];
  if (applications.length === 0 && !showEmpty) return null;

  return (
    <section aria-labelledby="my-applications" className="space-y-4">
      <h2 id="my-applications" className="text-h3">
        {heading}
      </h2>
      {applications.length === 0 ? (
        <p className="text-ink-soft">
          You have not started an application yet.{" "}
          {applicationsClosed() ? (
            applicationsClosedPage.heading
          ) : (
            <Link href={APPLY_HREF} className="text-teal underline underline-offset-4">
              Start your application
            </Link>
          )}
          .
        </p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {applications.map((app) => {
            const type = app.type as ApplicationType;
            return (
              <li
                key={app.id}
                className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium">{applicationTitles[type]}</p>
                  <p className="text-small text-ink-soft">
                    <span data-testid="application-status">{publicStatus[app.status]}</span>
                    {" · "}
                    {app.submitted_at
                      ? `Sent ${dateFormat.format(new Date(app.submitted_at))}`
                      : `Last saved ${dateFormat.format(new Date(app.updated_at))}`}
                  </p>
                </div>
                {/* Closed forms (the residency) have no page to open; their status still shows. */}
                {isOpenForm(type) ? (
                  <Link
                    href={formPath(type)}
                    className="inline-flex min-h-11 items-center font-medium text-teal underline-offset-4 hover:underline"
                  >
                    {isEditable(app.status) ? "Continue" : "View your answers"}
                    <span className="sr-only"> ({applicationTitles[type]})</span>
                  </Link>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
