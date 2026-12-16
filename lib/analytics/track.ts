import type { AnalyticsEventName, AnalyticsEvents, EventParams } from "./events";

declare global {
  interface Window {
    dataLayer?: unknown[];
    fbq?: (...args: unknown[]) => void;
  }
}

/**
 * Where each event goes. GTM gets every event on the dataLayer; GTM triggers then
 * decide which tags (GA4, Meta, LinkedIn...) receive it. A tag loaded directly in code
 * instead of through GTM adds a destination here.
 */
const destinations: ((name: AnalyticsEventName, params: EventParams) => void)[] = [
  // Google Tag Manager: a custom event named after the event, params alongside.
  (name, params) => {
    window.dataLayer = window.dataLayer ?? [];
    window.dataLayer.push({ event: name, ...params });
  },
  // Meta Pixel, when it is loaded in code (components/analytics/meta-pixel.tsx).
  (name, params) => {
    if (!window.fbq) return;
    const standard = metaStandardEvents[name];
    if (standard) window.fbq("track", standard, params);
    else window.fbq("trackCustom", name, params);
  },
];

/** Our events that match one of Meta's standard events, so ads can optimise for them. */
const metaStandardEvents: Partial<Record<AnalyticsEventName, string>> = {
  application_submit: "SubmitApplication",
  contact_click: "Contact",
};

/**
 * Sends an event to every loaded tag. Safe to call anywhere on the client: it does
 * nothing on the server, and a failing tag never breaks the page.
 */
export function track<N extends AnalyticsEventName>(name: N, params: AnalyticsEvents[N]): void {
  if (typeof window === "undefined") return;
  for (const send of destinations) {
    try {
      send(name, params as EventParams);
    } catch {
      // Analytics must never break the site.
    }
  }
}

/**
 * Data attributes that make any element send an event when clicked, read by
 * `ClickTracker`. Lets server components track links without becoming client
 * components: `<Link href="/apply" {...trackClick("cta_click", {...})}>`.
 */
export function trackClick<N extends AnalyticsEventName>(name: N, params: AnalyticsEvents[N]) {
  return { "data-track": name, "data-track-params": JSON.stringify(params) };
}
