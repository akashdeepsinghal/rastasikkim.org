import { analyticsEnabled, tagIds } from "@/lib/analytics/config";

import { ClickTracker } from "./click-tracker";
import { GoogleTagManager } from "./google-tag-manager";
import { MetaPixel } from "./meta-pixel";

/**
 * Loads every configured tag. Rendered in the public site layout only, so staff and
 * member areas (/admin, /app) never send data to third parties.
 *
 * To add a tag: add its id to `lib/analytics/config.ts`, a component here, and (if
 * it takes events) a destination in `lib/analytics/track.ts`.
 */
export function AnalyticsTags() {
  if (!analyticsEnabled()) return null;
  return (
    <>
      {tagIds.gtm ? <GoogleTagManager id={tagIds.gtm} /> : null}
      {tagIds.metaPixel ? <MetaPixel id={tagIds.metaPixel} /> : null}
      <ClickTracker />
    </>
  );
}
