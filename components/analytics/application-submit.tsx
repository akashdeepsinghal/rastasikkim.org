"use client";

import { useEffect } from "react";

import { track } from "@/lib/analytics/track";
import type { ApplicationType } from "@/lib/forms/engine";

// Sending redirects to the confirmation page from the server, so the form never sees
// the success. The form leaves this note just before sending; the confirmation page
// reads it once. Reloading or revisiting that page does not count a second time.
const KEY = "rasta:sending";

export function markApplicationSending(type: ApplicationType) {
  try {
    sessionStorage.setItem(KEY, type);
  } catch {
    // Storage blocked: the event is skipped, the application is not affected.
  }
}

export function clearApplicationSending() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
}

/** Sends `application_submit` once, on the confirmation page. */
export function ApplicationSubmitTracker({ type }: { type: ApplicationType }) {
  useEffect(() => {
    try {
      if (sessionStorage.getItem(KEY) !== type) return;
      sessionStorage.removeItem(KEY);
    } catch {
      return;
    }
    track("application_submit", { form_type: type });
  }, [type]);
  return null;
}
