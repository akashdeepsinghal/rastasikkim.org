import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { analyticsEnabled } from "@/lib/analytics/config";
import { track, trackClick } from "@/lib/analytics/track";

describe("track", () => {
  beforeEach(() => vi.stubGlobal("window", {}));
  afterEach(() => vi.unstubAllGlobals());

  it("pushes a GTM custom event with its params", () => {
    track("application_start", { form_type: "local" });
    expect(window.dataLayer).toEqual([{ event: "application_start", form_type: "local" }]);
  });

  it("maps standard events to Meta and the rest to custom events", () => {
    const fbq = vi.fn();
    window.fbq = fbq;
    track("application_submit", { form_type: "residency" });
    track("cta_click", { cta: "Apply", location: "apply_band", destination: "/apply" });
    expect(fbq).toHaveBeenNthCalledWith(1, "track", "SubmitApplication", {
      form_type: "residency",
    });
    expect(fbq.mock.calls[1]?.slice(0, 2)).toEqual(["trackCustom", "cta_click"]);
  });

  it("never throws when a tag fails", () => {
    window.fbq = () => {
      throw new Error("blocked");
    };
    expect(() => track("contact_click", { method: "email" })).not.toThrow();
    expect(window.dataLayer).toHaveLength(1);
  });
});

describe("trackClick", () => {
  it("encodes the event as data attributes", () => {
    expect(trackClick("contact_click", { method: "phone" })).toEqual({
      "data-track": "contact_click",
      "data-track-params": '{"method":"phone"}',
    });
  });
});

describe("analyticsEnabled", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is on in production only, unless forced", () => {
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS", "");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(analyticsEnabled()).toBe(false);
    vi.stubEnv("VERCEL_ENV", "production");
    expect(analyticsEnabled()).toBe(true);
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS", "off");
    expect(analyticsEnabled()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_ANALYTICS", "on");
    vi.stubEnv("VERCEL_ENV", "");
    expect(analyticsEnabled()).toBe(true);
  });
});
