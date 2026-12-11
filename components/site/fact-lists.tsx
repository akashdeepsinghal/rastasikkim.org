import { Tbc } from "@/components/site/fact";
import { factItems, facts, tbc, type ListFactKey } from "@/content/facts";
import { cn } from "@/lib/utils";

/** A list fact as quiet chips (e.g. the support desks), or a TBC marker. */
export function FactChips({ k, className }: { k: ListFactKey; className?: string }) {
  const items = factItems(k);
  if (!items) return <Tbc>{tbc(facts[k].label)}</Tbc>;
  return (
    <ul className={cn("flex flex-wrap gap-2", className)}>
      {items.map((item) => (
        <li
          key={item}
          className="rounded-full border border-line bg-paper px-3 py-1 text-small text-ink"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/** A list fact as a bulleted list, or a TBC marker. */
export function FactList({ k, className }: { k: ListFactKey; className?: string }) {
  const items = factItems(k);
  if (!items) return <Tbc>{tbc(facts[k].label)}</Tbc>;
  return (
    <ul className={cn("space-y-2", className)}>
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-teal" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** The growth stages as a thin stepped line (plan section E, section 3). */
export function StageLadder({ className }: { className?: string }) {
  const stages = factItems("stages");
  if (!stages) return <Tbc>{tbc(facts.stages.label)}</Tbc>;
  return (
    <ol className={cn("grid gap-2 sm:grid-cols-3 lg:grid-cols-6 lg:items-end", className)}>
      {stages.map((stage, i) => (
        <li key={stage} className="flex flex-col">
          <span className="text-small text-ink-soft">Stage {i + 1}</span>
          <span className="font-medium">{stage}</span>
          <span
            aria-hidden
            className="mt-2 hidden border-t-2 border-teal lg:block"
            style={{ marginBottom: `${i * 8}px` }}
          />
        </li>
      ))}
    </ol>
  );
}
