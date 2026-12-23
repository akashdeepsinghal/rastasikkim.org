"use client";

import { useEffect, useId, useRef, useState } from "react";

import { signOutOfAdmin } from "@/app/(admin)/admin/actions";

type AccountMenuProps = {
  /** First name, or the email when no name is on file. */
  shortName: string;
  email: string | null;
  role: string;
  initials: string;
};

/** The signed-in team member, with Sign out. A disclosure, closed by Escape or a click outside. */
export function AccountMenu({ shortName, email, role, initials }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 items-center gap-2.5 rounded-button py-0 pr-3 pl-1.5 font-medium transition-colors duration-150 hover:bg-cream"
      >
        <span
          aria-hidden
          className="flex size-8 items-center justify-center rounded-full bg-teal text-[13px] font-semibold text-white"
        >
          {initials}
        </span>
        <span className="max-w-[32ch] truncate max-sm:sr-only">{shortName}</span>
        <svg
          aria-hidden
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path d="M2.5 4.5 6 8l3.5-3.5" />
        </svg>
      </button>
      {open ? (
        <div
          id={panelId}
          className="absolute top-[50px] right-0 z-10 w-60 min-w-full rounded-[10px] border border-line bg-surface p-2 shadow-[0_8px_24px_rgba(31,26,23,0.12)]"
        >
          <div className="px-3 py-2 text-small text-ink-soft">
            <p className="break-words">{email ?? "No email on file"}</p>
            <p>Role: {role}</p>
          </div>
          <form action={signOutOfAdmin}>
            <button
              type="submit"
              className="flex min-h-11 w-full items-center rounded-md px-3 text-left font-medium transition-colors duration-150 hover:bg-cream"
            >
              Sign out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
