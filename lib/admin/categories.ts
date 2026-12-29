/*
 * What each business does (sectors) and who it sells to (segments), sorted by the team
 * because the application never asks. Pure, shared by the server and the browser.
 */
import type { Option } from "@/lib/forms/engine";
import { sectorOptions } from "@/lib/forms/options";

/** The residency form's list, without "Other": the team leaves it empty until it knows. */
export const SECTORS: readonly Option[] = sectorOptions.filter((o) => o.value !== "other");

export const SEGMENTS: readonly Option[] = [
  { value: "b2c", label: "B2C: services or others' products, to people", short: "B2C" },
  { value: "d2c", label: "D2C: its own product, straight to customers", short: "D2C" },
  { value: "b2b", label: "B2B: to businesses, shops, hotels or farmers", short: "B2B" },
  { value: "marketplace", label: "Marketplace: connects buyers and sellers", short: "Marketplace" },
];

/** One is best. The database holds the same limit (application_categories). */
export const MAX_SECTORS = 3;

export type Categories = { sectors: string[]; segments: string[] };
export const noCategories: Categories = { sectors: [], segments: [] };

/** Known values only, once each, in the order of the options. */
export function tidy(options: readonly Option[], values: readonly string[]): string[] {
  return options.map((o) => o.value).filter((v) => values.includes(v));
}

function names(options: readonly Option[], values: readonly string[]): string {
  return options
    .filter((o) => values.includes(o.value))
    .map((o) => o.short ?? o.label)
    .join(", ");
}

/** "Food and drink · D2C, B2B", or null when nothing is set. */
export function categoryLine(c: Categories): string | null {
  return (
    [names(SECTORS, c.sectors), names(SEGMENTS, c.segments)].filter(Boolean).join(" · ") || null
  );
}
