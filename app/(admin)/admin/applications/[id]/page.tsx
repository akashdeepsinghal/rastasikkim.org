import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";

import { AdminLoading, AdminShell, NoAccess } from "@/components/admin/admin-shell";
import { AiScorePanel } from "@/components/admin/ai-score";
import { AnswerEditor, EditAllButton, EditBar, FieldRow } from "@/components/admin/answer-editor";
import { CopyButton, LongAnswer } from "@/components/admin/answer-parts";
import { DraftPanel } from "@/components/admin/draft-panel";
import { ExportButtons } from "@/components/admin/export-buttons";
import { ReviewPanel, ScoreButton } from "@/components/admin/review-panel";
import { StatusChip } from "@/components/admin/status-chip";
import { TwinPanel } from "@/components/admin/twin-panel";
import { loadApplication, type ApplicationDetail, type RecordRow } from "@/lib/admin/application";
import { applicationFileName, applicationText } from "@/lib/admin/application-text";
import type { FieldView, SectionView } from "@/lib/admin/application-view";
import { remindersOff } from "@/lib/admin/deadline";
import { isLongTitle } from "@/lib/admin/display";
import { loadReviewPanel, type HistoryItem, type ReviewPanelData } from "@/lib/admin/review-panel";
import { getAdminAccess } from "@/lib/auth/team";
import { cn } from "@/lib/utils";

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
  const application = z.uuid().safeParse(id).success
    ? await loadApplication(access.member, id)
    : null;
  // Nothing to review until it is sent.
  const panel =
    application && !application.draft
      ? await loadReviewPanel(access.member, application.type, application.id, application.business)
      : null;

  return (
    <AdminShell
      member={access.member}
      programme={application?.type === "residency" ? "residency" : "local"}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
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
        {panel?.queue.position ? <QueueNav queue={panel.queue} /> : null}
      </div>
      {application ? (
        <>
          <div className="grid items-start gap-10 min-[1080px]:grid-cols-[minmax(0,1fr)_minmax(340px,400px)]">
            <Application
              application={application}
              isLead={access.member.isLead}
              history={panel?.history ?? null}
            />
            <aside
              aria-label={panel ? "Review" : "Draft"}
              className="min-[1080px]:sticky min-[1080px]:top-4 min-[1080px]:max-h-[calc(100dvh-2rem)] min-[1080px]:overflow-y-auto"
            >
              {panel ? <ReviewPanel data={panel} /> : null}
              {application.draft ? (
                <DraftPanel id={application.id} draft={application.draft} off={remindersOff()} />
              ) : null}
            </aside>
          </div>
          {panel?.assignment === "active" && !panel.mine.submitted && !panel.decision.released ? (
            <ScoreButton />
          ) : null}
        </>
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

function QueueNav({ queue }: { queue: ReviewPanelData["queue"] }) {
  const arrow =
    "flex size-11 items-center justify-center rounded-button border border-line hover:bg-cream";
  return (
    <nav aria-label="Your queue" className="flex items-center gap-2">
      <span className="text-ink-soft tabular-nums">
        {queue.position} of {queue.total} in your queue
      </span>
      {queue.previousId ? (
        <Link
          href={`/admin/applications/${queue.previousId}`}
          aria-label="Previous application"
          className={arrow}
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
            <path d="m10 3-5 5 5 5" />
          </svg>
        </Link>
      ) : null}
      {queue.nextId ? (
        <Link
          href={`/admin/applications/${queue.nextId}`}
          aria-label="Next application"
          className={arrow}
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
            <path d="m6 3 5 5-5 5" />
          </svg>
        </Link>
      ) : null}
    </nav>
  );
}

function Application({
  application: a,
  isLead,
  history,
}: {
  application: ApplicationDetail;
  isLead: boolean;
  history: HistoryItem[] | null;
}) {
  const title = a.business ?? "Business name not given";
  return (
    <AnswerEditor
      applicationId={a.id}
      answersUpdatedAt={a.answersUpdatedAt}
      canEdit={isLead && !a.draft}
    >
      <article className="flex max-w-[880px] min-w-0 flex-col gap-10">
        <header className="flex flex-col gap-3">
          <h1
            className={cn(
              "font-heading leading-[1.15] font-medium tracking-[-0.01em] text-balance break-words",
              isLongTitle(title) ? "text-[28px]" : "text-[40px] leading-[1.1]",
            )}
          >
            {title}
          </h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[16px] text-ink-soft">
            <StatusChip status={a.draft ? "draft" : a.decision} />
            <span>
              {a.founder ?? "Name not given"}
              {a.place ? `, ${a.place}` : ""}.
              {a.draft ? " Not sent yet." : a.sentLabel ? ` Sent ${a.sentLabel}.` : ""}
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <EditAllButton />
            <ExportButtons text={applicationText(a)} fileName={applicationFileName(a)} />
          </div>
        </header>

        {a.ai ? <AiScorePanel ai={a.ai} /> : null}

        {a.checks.length > 0 || a.twin ? (
          <section
            aria-labelledby="worth-checking"
            className="flex flex-col gap-3 rounded-xl bg-check-bg px-5 py-5 sm:px-6"
          >
            <h2 id="worth-checking" className="font-sans text-[18px] font-semibold">
              Worth checking
            </h2>
            {a.checks.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {a.checks.map((check) => (
                  <li key={check.key} className="flex gap-2">
                    <svg
                      aria-hidden
                      width="16"
                      height="16"
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      className="mt-[5px] shrink-0 text-check"
                    >
                      <path d="M8 2 14.5 13.5h-13Z" strokeLinejoin="round" />
                      <path d="M8 6.5v3.2M8 11.4v.4" />
                    </svg>
                    <span>
                      <strong className="font-semibold text-check">{check.label}.</strong>{" "}
                      {check.reason}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            {a.twin ? <TwinPanel currentId={a.id} twin={a.twin} isLead={isLead} /> : null}
          </section>
        ) : null}

        {a.sections.map((section) => (
          <Section key={section.id} section={section} />
        ))}

        <section aria-labelledby="record" className="flex flex-col gap-4 border-t border-line pt-8">
          <h2 id="record" className="font-sans text-[22px] font-semibold">
            Application record
          </h2>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,220px)_1fr]">
            {a.record.map((row) => (
              <RecordItem key={row.label} row={row} />
            ))}
          </dl>
          <p className="text-small text-ink-soft">Times are India time.</p>
        </section>

        {history ? (
          <section
            aria-labelledby="history"
            className="flex flex-col gap-4 border-t border-line pt-8"
          >
            <h2 id="history" className="font-sans text-[22px] font-semibold">
              History
            </h2>
            {history.length === 0 ? (
              <p className="text-ink-soft">Nothing has changed since it was sent.</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {history.map((item, i) => (
                  <li key={i} className="flex flex-wrap gap-x-3">
                    <span className="text-small text-ink-soft tabular-nums">{item.at}</span>
                    <span>{item.text}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        ) : null}
        <EditBar />
      </article>
    </AnswerEditor>
  );
}

function Section({ section }: { section: SectionView }) {
  const short = section.fields.filter((f) => f.kind !== "long");
  const long = section.fields.filter((f) => f.kind === "long");
  return (
    <section
      aria-labelledby={`section-${section.id}`}
      className="flex flex-col gap-5 border-t border-line pt-8"
    >
      <h2 id={`section-${section.id}`} className="font-sans text-[22px] font-semibold">
        {section.title}
      </h2>
      {short.length > 0 ? (
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-[minmax(0,220px)_1fr]">
          {short.map((field) => (
            <FieldRow
              key={field.name}
              step={field.step}
              name={field.name}
              label={field.label}
              layout="row"
              edit={field.edit}
              edited={field.edited}
            >
              <Value field={field} />
            </FieldRow>
          ))}
        </dl>
      ) : null}
      {long.map((field) =>
        field.kind === "long" ? (
          <FieldRow
            key={field.name}
            step={field.step}
            name={field.name}
            label={field.label}
            layout="long"
            edit={field.edit}
            edited={field.edited}
          >
            {field.value ? (
              <LongAnswer text={field.value} preview={field.preview} words={field.words} />
            ) : (
              <NotGiven />
            )}
          </FieldRow>
        ) : null,
      )}
    </section>
  );
}

function NotGiven() {
  return <span className="text-ink-soft">Not given</span>;
}

const external = { target: "_blank", rel: "noopener noreferrer" } as const;
const linkClass = "font-medium text-teal underline underline-offset-4 break-all";

function Value({ field }: { field: FieldView }) {
  switch (field.kind) {
    case "email":
      return field.value ? (
        <span className="flex flex-wrap items-center gap-2">
          <a href={`mailto:${field.value}`} className={linkClass}>
            {field.value}
          </a>
          <CopyButton value={field.value} what="email" />
        </span>
      ) : (
        <NotGiven />
      );
    case "phone":
      return field.value ? (
        <span className="flex flex-wrap items-center gap-2">
          {field.whatsapp ? (
            <a href={`tel:+${field.whatsapp}`} className={linkClass}>
              <span className="sr-only">Call </span>
              {field.value}
            </a>
          ) : (
            <span className="font-medium">{field.value}</span>
          )}
          <CopyButton value={field.value} what="phone number" />
          {field.whatsapp ? (
            <a
              href={`https://wa.me/${field.whatsapp}`}
              {...external}
              title="Open WhatsApp chat"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-button border border-line hover:bg-cream sm:size-8"
            >
              <Image src="/logos/whatsapp.png" alt="" width={18} height={18} unoptimized />
              <span className="sr-only">WhatsApp {field.value} (opens in a new tab)</span>
            </a>
          ) : null}
        </span>
      ) : (
        <NotGiven />
      );
    case "link":
      return field.href && field.text ? (
        <a href={field.href} {...external} className={linkClass}>
          {field.text}
        </a>
      ) : field.value ? (
        // Not a web address we can open safely: shown as typed.
        <span className="font-medium break-words">{field.value}</span>
      ) : (
        <NotGiven />
      );
    case "tags":
      return field.values.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {field.values.map((value) => (
            <li key={value} className="rounded-full bg-cream px-3 py-1 font-medium">
              {value}
            </li>
          ))}
        </ul>
      ) : (
        <NotGiven />
      );
    case "people":
      return field.people.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {field.people.map((person) => (
            <li key={person}>{person}</li>
          ))}
        </ul>
      ) : (
        <NotGiven />
      );
    case "text":
      return field.value ? (
        <span
          className={cn("font-medium break-words whitespace-pre-line", field.warn && "text-check")}
        >
          {field.value}
        </span>
      ) : (
        <NotGiven />
      );
    default:
      return null;
  }
}

function RecordItem({ row }: { row: RecordRow }) {
  return (
    <div className="contents">
      <dt className="text-small text-ink-soft sm:pt-0.5">{row.label}</dt>
      <dd className="flex flex-wrap items-center gap-2">
        <span className={cn("font-medium", row.warn && "text-check")}>{row.value}</span>
        {row.copy ? <CopyButton value={row.copy} what="application ID" /> : null}
      </dd>
    </div>
  );
}
