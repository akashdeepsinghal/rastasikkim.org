"use client";

import Link from "next/link";
import { CloudOffIcon, LoaderIcon } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useState } from "react";

import type { SaveState } from "@/components/forms/use-autosave";
import { DrawnCheck } from "@/components/motion/drawn-check";
import { duration, ease } from "@/components/motion/tokens";
import { Button } from "@/components/ui/button";

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function ago(iso: string, now: number): string {
  const seconds = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds} seconds ago`;
  const minutes = Math.round(seconds / 60);
  return minutes === 1 ? "a minute ago" : `${minutes} minutes ago`;
}

/** The visible "Saved" state (CLAUDE.md, Forms). Announced politely to screen readers. */
export function SaveStatus({
  state,
  onRetry,
  signInHref,
}: {
  state: SaveState;
  onRetry: () => void;
  signInHref: string;
}) {
  const now = useNow(15_000);

  let content: React.ReactNode = <span className="text-ink-soft">Your answers save as you go</span>;
  if (state.status === "saving") {
    content = (
      <span className="inline-flex items-center gap-2 text-ink-soft">
        <LoaderIcon aria-hidden className="size-4 animate-spin" /> Saving…
      </span>
    );
  } else if (state.status === "saved") {
    content = (
      <span className="inline-flex items-center gap-2 text-ink">
        <DrawnCheck className="text-teal" /> Saved {ago(state.at, now)}
      </span>
    );
  } else if (state.status === "error") {
    content =
      state.reason === "signed-out" ? (
        <span className="text-wine">
          You have been signed out.{" "}
          <Link href={signInHref} className="underline underline-offset-4">
            Sign in again
          </Link>{" "}
          to keep saving.
        </span>
      ) : state.reason === "locked" ? (
        <span className="text-wine">
          This application has been sent, so it can no longer change.
        </span>
      ) : state.reason === "closed" ? (
        <span className="text-wine">Applications closed</span>
      ) : (
        <span className="inline-flex flex-wrap items-center gap-2 text-wine">
          <CloudOffIcon aria-hidden className="size-4" /> Not saved. Check your connection.
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={onRetry}
            className="h-auto text-wine"
          >
            Try again
          </Button>
        </span>
      );
  }

  // Each change of state crossfades; "Saved 20 seconds ago" ticking over does not.
  const key = state.status === "error" ? `error-${state.reason}` : state.status;
  return (
    <p role="status" className="text-small" data-save-status={state.status}>
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={key}
          className="inline-block"
          initial={{ opacity: 0, y: 3 }}
          animate={{ opacity: 1, y: 0, transition: { duration: duration.base, ease } }}
          exit={{ opacity: 0, y: -3, transition: { duration: duration.quick } }}
        >
          {content}
        </m.span>
      </AnimatePresence>
    </p>
  );
}
