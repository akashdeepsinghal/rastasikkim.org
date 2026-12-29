"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import {
  addTeamMember,
  changeTeamRole,
  remindTeamMembers,
  type TeamResult,
} from "@/app/(admin)/admin/team-actions";
import { Button } from "@/components/ui/button";
import type { TeamRow } from "@/lib/admin/team";
import type { TeamRole } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

/*
 * /admin/team, leads only: add people to the review team, change their role, take
 * them off it, or remind those who have never signed in. Every change is checked
 * again in the database.
 */

const field =
  "h-11 w-full rounded-button border border-ink-soft bg-surface px-3 text-app text-ink focus-visible:border-teal";

const roleNames: Record<TeamRole, string> = { lead: "Lead", reviewer: "Reviewer" };

const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

/**
 * `working` lasts until the server answers; `pending` until the refreshed list is on the
 * page too. A panel that closes after saving uses `working`, so it can be opened and
 * closed again at once. A row uses `pending`, so its role never shows the old value.
 */
function useTeamAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<TeamResult | null>(null);
  const run = (work: () => Promise<TeamResult>, after?: (r: TeamResult) => void) => {
    setWorking(true);
    startTransition(async () => {
      setResult(null);
      const r = await work().finally(() => setWorking(false));
      setResult(r);
      after?.(r);
      if (r.ok) router.refresh();
    });
  };
  return { pending, working, result, run, clear: () => setResult(null) };
}

/**
 * For the button that opens a panel in its own place: it gets the focus back when the
 * panel closes. In an effect, because after a save React can take longer than a frame
 * to put the button back.
 */
function useReturnFocus(open: boolean) {
  const toggle = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open) toggle.current?.focus();
    wasOpen.current = open;
  }, [open]);
  return toggle;
}

function Outcome({ result }: { result: TeamResult | null }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {result?.ok ? <p role="status">{result.message}</p> : null}
      {result && !result.ok ? (
        <p role="alert" className="text-error">
          {result.message}
        </p>
      ) : null}
    </div>
  );
}

export function TeamManager({ rows, selfId }: { rows: TeamRow[]; selfId: string }) {
  const leads = rows.filter((r) => r.role === "lead").length;
  return (
    <div className="flex flex-col gap-8">
      <AddMember />
      <section aria-labelledby="team-list" className="flex flex-col gap-3">
        <h2 id="team-list" className="font-sans text-[18px] font-semibold">
          {plural(rows.length, "person", "people")} on the team
          <span className="font-normal text-ink-soft">
            {" "}
            ({plural(leads, "lead", "leads")},{" "}
            {plural(rows.length - leads, "reviewer", "reviewers")})
          </span>
        </h2>
        <RemindMembers people={rows.filter((r) => !r.lastSignIn && r.email && r.id !== selfId)} />
        <ul className="flex flex-col rounded-xl border border-line bg-surface">
          {rows.map((row) => (
            <MemberRow key={row.id} row={row} isSelf={row.id === selfId} />
          ))}
        </ul>
      </section>
    </div>
  );
}

/** "Add someone" opens the form; Cancel, Escape or a successful add closes it. */
function AddMember() {
  const ids = { email: useId(), name: useId(), role: useId(), heading: useId(), panel: useId() };
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<TeamRole>("reviewer");
  const { working, result, run, clear } = useTeamAction();
  const toggle = useReturnFocus(open);
  const emailInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) emailInput.current?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    setEmail("");
    setName("");
    setRole("reviewer");
  };
  const cancel = () => {
    clear();
    close();
  };

  if (!open) {
    return (
      <div className="flex flex-col gap-3">
        <div>
          <Button
            ref={toggle}
            aria-expanded={false}
            aria-controls={ids.panel}
            onClick={() => {
              clear();
              setOpen(true);
            }}
            className="max-sm:w-full"
          >
            Add someone
          </Button>
        </div>
        <Outcome result={result} />
      </div>
    );
  }

  return (
    <section
      id={ids.panel}
      aria-labelledby={ids.heading}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !working) cancel();
      }}
      className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:p-6"
    >
      <h2 id={ids.heading} className="font-sans text-[18px] font-semibold">
        Add someone
      </h2>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () => addTeamMember({ email, name: name || undefined, role }),
            (r) => {
              if (r.ok) close();
            },
          );
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.email} className="font-medium">
              Email
            </label>
            <input
              ref={emailInput}
              id={ids.email}
              type="email"
              required
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={working}
              className={field}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={ids.name} className="font-medium">
              Name <span className="font-normal text-ink-soft">(optional)</span>
            </label>
            <input
              id={ids.name}
              type="text"
              autoComplete="off"
              maxLength={200}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={working}
              className={field}
            />
          </div>
        </div>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 font-medium">Role</legend>
          {(
            [
              ["reviewer", "Reviewer", "Reads sent applications, reviews them and adds notes."],
              [
                "lead",
                "Lead",
                "Everything a reviewer does, plus assigning applications, deciding, editing answers, releasing results and managing the team.",
              ],
            ] as const
          ).map(([value, label, hint]) => (
            <label key={value} className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
              <input
                type="radio"
                name={ids.role}
                value={value}
                checked={role === value}
                onChange={() => setRole(value)}
                disabled={working}
                className="mt-0.5 size-5 shrink-0 accent-wine"
              />
              <span>
                <span className="font-medium">{label}.</span>{" "}
                <span className="text-ink-soft">{hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <p className="text-ink-soft">
          We email them that they are on the team and how to sign in: at /admin, with a 6-digit code
          sent to this email.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={working} className="max-sm:w-full">
            {working ? "Adding…" : "Add to the team"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={working}
            onClick={cancel}
            className="max-sm:w-full"
          >
            Cancel
          </Button>
        </div>
        <Outcome result={result} />
      </form>
    </section>
  );
}

/**
 * "Send sign-in reminder" lists everyone who has never signed in, all ticked, and
 * emails them once the lead confirms. Hidden when everyone has signed in.
 */
function RemindMembers({ people }: { people: TeamRow[] }) {
  const ids = { heading: useId(), text: useId() };
  const [open, setOpen] = useState(false);
  const [leftOut, setLeftOut] = useState<string[]>([]);
  const { working, result, run, clear } = useTeamAction();
  const toggle = useReturnFocus(open);
  const panel = useRef<HTMLElement>(null);
  const chosen = people.filter((p) => !leftOut.includes(p.id));

  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    setLeftOut([]);
  };
  const cancel = () => {
    clear();
    close();
  };

  if (people.length === 0) return <Outcome result={result} />;

  if (!open) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-ink-soft">
            {plural(people.length, "person has", "people have")} never signed in.
          </p>
          <Button
            ref={toggle}
            variant="outline"
            size="sm"
            onClick={() => {
              clear();
              setOpen(true);
            }}
            className="max-sm:w-full"
          >
            Send sign-in reminder
          </Button>
        </div>
        <Outcome result={result} />
      </div>
    );
  }

  return (
    <section
      ref={panel}
      tabIndex={-1}
      aria-labelledby={ids.heading}
      aria-describedby={ids.text}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !working) cancel();
      }}
      className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-5 sm:p-6"
    >
      <h3 id={ids.heading} className="font-sans font-semibold">
        Remind people who have never signed in
      </h3>
      <p id={ids.text} className="text-ink-soft">
        We email each person ticked below how to sign in. Nobody gets more than one reminder a day.
      </p>
      <ul className="flex flex-col">
        {people.map((p) => (
          <li key={p.id}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 py-1.5">
              <input
                type="checkbox"
                checked={!leftOut.includes(p.id)}
                disabled={working}
                onChange={() =>
                  setLeftOut((out) =>
                    out.includes(p.id) ? out.filter((id) => id !== p.id) : [...out, p.id],
                  )
                }
                className="size-5 shrink-0 accent-teal"
              />
              <span className="min-w-0 break-words">
                {p.name ? (
                  <>
                    {p.name} <span className="text-ink-soft">{p.email}</span>
                  </>
                ) : (
                  p.email
                )}
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={working || chosen.length === 0}
          onClick={() =>
            run(
              () => remindTeamMembers(chosen.map((p) => p.id)),
              (r) => {
                if (r.ok) close();
              },
            )
          }
          className="max-sm:w-full"
        >
          {working
            ? "Sending…"
            : chosen.length === 0
              ? "Send reminder"
              : `Send to ${plural(chosen.length, "person", "people")}`}
        </Button>
        <Button variant="outline" disabled={working} onClick={cancel} className="max-sm:w-full">
          Cancel
        </Button>
      </div>
      <Outcome result={result} />
    </section>
  );
}

function MemberRow({ row, isSelf }: { row: TeamRow; isSelf: boolean }) {
  const ids = { role: useId(), confirm: useId(), confirmText: useId() };
  const [confirming, setConfirming] = useState(false);
  const { pending, result, run } = useTeamAction();
  const who = row.name ?? row.email ?? "This person";

  return (
    <li className="flex flex-col gap-3 border-b border-line px-5 py-4 last:border-b-0 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="font-medium break-words">
            {row.name ?? row.email ?? "No name or email"}
            {isSelf ? <span className="font-normal text-ink-soft"> (you)</span> : null}
          </p>
          {row.name && row.email ? <p className="break-words text-ink-soft">{row.email}</p> : null}
          <p className="text-small text-ink-soft">
            {row.lastSignIn ? `Last signed in ${row.lastSignIn}` : "Never signed in"}
          </p>
        </div>
        {isSelf ? (
          <p className="text-ink-soft">{roleNames[row.role]}</p>
        ) : (
          <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
            <label htmlFor={ids.role} className="sr-only">
              Role for {who}
            </label>
            <select
              id={ids.role}
              value={row.role}
              disabled={pending || confirming}
              onChange={(e) =>
                run(() => changeTeamRole({ profileId: row.id, role: e.target.value as TeamRole }))
              }
              className={cn(field, "w-auto min-w-[140px] select-chevron max-sm:flex-1")}
            >
              <option value="reviewer">Reviewer</option>
              <option value="lead">Lead</option>
            </select>
            <Button
              variant="outline"
              size="sm"
              disabled={pending || confirming}
              onClick={() => setConfirming(true)}
            >
              Remove
            </Button>
          </div>
        )}
      </div>
      {confirming ? (
        <div
          role="alertdialog"
          aria-labelledby={ids.confirm}
          aria-describedby={ids.confirmText}
          className="flex flex-col gap-3 rounded-[10px] bg-cream p-4"
        >
          <h3 id={ids.confirm} className="font-sans font-semibold">
            Remove {who} from the team?
          </h3>
          <p id={ids.confirmText} className="text-ink-soft">
            They lose access to /admin at once. Their reviews and notes stay, and applications
            assigned to them go back to nobody.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={pending}
              onClick={() =>
                run(
                  () => changeTeamRole({ profileId: row.id, role: null }),
                  () => setConfirming(false),
                )
              }
            >
              {pending ? "Removing…" : "Remove"}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}
      <Outcome result={result} />
    </li>
  );
}
