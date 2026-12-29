"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  isApplicationSent,
  saveStep,
  startApplication,
  type SaveResult,
  type StartResult,
} from "@/app/(site)/apply/actions";
import { track } from "@/lib/analytics/track";
import type { Answers, ApplicationType, StepValues } from "@/lib/forms/engine";

export type SaveState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "saved"; at: string }
  | { status: "error"; reason: Exclude<SaveResult | StartResult, { ok: true }>["reason"] };

const DELAY_MS = 700;

/**
 * Saves a step's answers shortly after the person stops typing. Saves run one at a
 * time, in order, and only when the step changed since the last successful save.
 *
 * With no `applicationId` (a visitor who has not signed in), the first save starts
 * the application, so nothing is created until they type something.
 */
export function useAutosave(type: ApplicationType, applicationId: string | null, initial: Answers) {
  const [state, setState] = useState<SaveState>({ status: "idle" });
  const lastSaved = useRef(new Map<string, string>());
  const queue = useRef<Promise<void>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<{ stepId: string; json: string } | null>(null);
  const id = useRef(applicationId);
  const starting = useRef<Promise<StartResult> | null>(null);
  // Once the application is sent, nothing more is sent to the server.
  const locked = useRef(false);

  const markLocked = useCallback(() => {
    locked.current = true;
    setState({ status: "error", reason: "locked" });
  }, []);

  /** The application's id, starting the application first if needed. */
  const ensureApplication = useCallback(async (): Promise<StartResult> => {
    if (id.current) return { ok: true, applicationId: id.current };
    starting.current ??= startApplication(type)
      .catch((): StartResult => ({ ok: false, reason: "error" }))
      .then((result) => {
        if (result.ok) {
          id.current = result.applicationId;
          track("application_start", { form_type: type });
        } else starting.current = null; // let the next save try again
        return result;
      });
    return starting.current;
  }, [type]);

  // What is already stored counts as saved.
  useEffect(() => {
    for (const [stepId, values] of Object.entries(initial)) {
      if (!lastSaved.current.has(stepId))
        lastSaved.current.set(stepId, JSON.stringify(values ?? {}));
    }
  }, [initial]);

  const run = useCallback(
    (stepId: string, json: string) => {
      queue.current = queue.current.then(async () => {
        if (locked.current || lastSaved.current.get(stepId) === json) return;
        setState({ status: "saving" });
        try {
          const started = await ensureApplication();
          if (!started.ok) {
            if (started.reason === "locked") markLocked();
            else setState({ status: "error", reason: started.reason });
            return;
          }
          const result = await saveStep({
            applicationId: started.applicationId,
            stepId,
            values: JSON.parse(json) as StepValues,
          });
          if (result.ok) {
            lastSaved.current.set(stepId, json);
            setState({ status: "saved", at: result.savedAt });
          } else if (result.reason === "locked") {
            markLocked();
          } else {
            setState({ status: "error", reason: result.reason });
          }
        } catch {
          setState({ status: "error", reason: "error" });
        }
      });
      return queue.current;
    },
    [ensureApplication, markLocked],
  );

  /** Saves after a short pause. Call on every change. */
  const schedule = useCallback(
    (stepId: string, values: StepValues | undefined) => {
      const json = JSON.stringify(values ?? {});
      if (timer.current) clearTimeout(timer.current);
      if (lastSaved.current.get(stepId) === json) {
        pending.current = null;
        return;
      }
      pending.current = { stepId, json };
      timer.current = setTimeout(() => {
        pending.current = null;
        void run(stepId, json);
      }, DELAY_MS);
    },
    [run],
  );

  /** Saves now (before changing step or submitting) and waits for all saves to finish. */
  const flush = useCallback(
    async (stepId?: string, values?: StepValues) => {
      if (timer.current) clearTimeout(timer.current);
      const next =
        stepId !== undefined ? { stepId, json: JSON.stringify(values ?? {}) } : pending.current;
      pending.current = null;
      if (next) await run(next.stepId, next.json);
      await queue.current;
    },
    [run],
  );

  /** Retry after an error: re-send everything that differs from the last save. */
  const retry = useCallback(
    (answers: Answers) => {
      for (const [stepId, values] of Object.entries(answers))
        void run(stepId, JSON.stringify(values ?? {}));
    },
    [run],
  );

  // Already sent? Ask when the form appears (Back can bring an old, empty copy of the
  // page) and when its tab comes back into view, so it says so before anyone types.
  useEffect(() => {
    let active = true;
    const check = () => {
      if (locked.current) return;
      isApplicationSent(type)
        .then((sent) => {
          if (active && sent) markLocked();
        })
        .catch(() => {});
    };
    check();
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [type, markLocked]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (pending.current || state.status === "saving") event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [state.status]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return { state, schedule, flush, retry, ensureApplication, markLocked };
}
