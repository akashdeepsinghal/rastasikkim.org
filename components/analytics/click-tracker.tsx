"use client";

import { useEffect } from "react";

import type { AnalyticsEventName, AnalyticsEvents } from "@/lib/analytics/events";
import { track } from "@/lib/analytics/track";

/**
 * One listener for the whole site: a click on any element carrying `trackClick(...)`
 * attributes sends that event. Capture phase, so it runs before navigation.
 */
export function ClickTracker() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const el = (event.target as Element | null)?.closest<HTMLElement>("[data-track]");
      if (!el) return;
      const name = el.dataset.track as AnalyticsEventName;
      let params: AnalyticsEvents[AnalyticsEventName];
      try {
        params = JSON.parse(el.dataset.trackParams ?? "{}") as typeof params;
      } catch {
        return;
      }
      track(name, params);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
