import "server-only";

import type { Copy, Segment } from "@/content/copy";
import { factCount, factItems, factText, facts, tbc } from "@/content/facts";

/** "a", "a and b", "a, b and c" */
export function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

export function segmentText(segment: Segment): string {
  if (typeof segment === "string") return segment;
  if ("fact" in segment) return factText(segment.fact);
  if ("count" in segment) return factCount(segment.count);
  const items = factItems(segment.list);
  return items ? joinList(items) : tbc(facts[segment.list].label);
}

/** Plain text for metadata, JSON-LD and llms.txt. Unconfirmed facts become [TBC: ...]. */
export function copyText(copy: Copy): string {
  return typeof copy === "string" ? copy : copy.map(segmentText).join("");
}
