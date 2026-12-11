import { factCount, factText, isTbc, type ListFactKey, type TextFactKey } from "@/content/facts";

/** A visible placeholder. Any "[TBC" in the build output blocks a production deploy. */
export function Tbc({ children }: { children: string }) {
  return (
    <span data-tbc className="rounded-sm bg-saffron/25 px-1 font-sans text-[0.9em] text-ink">
      {children}
    </span>
  );
}

/** Renders text that may contain a TBC marker, highlighting the marker. */
export function MaybeTbc({ value }: { value: string }) {
  return isTbc(value) ? <Tbc>{value}</Tbc> : <>{value}</>;
}

/** A confirmed fact as plain text, or a [TBC: ...] marker. Server component only. */
export function Fact({ k }: { k: TextFactKey }) {
  return <MaybeTbc value={factText(k)} />;
}

/** The size of a confirmed list fact ("seven"), or a [TBC: ...] marker. */
export function FactCount({ k, style }: { k: ListFactKey; style?: "word" | "digits" }) {
  return <MaybeTbc value={factCount(k, style)} />;
}
