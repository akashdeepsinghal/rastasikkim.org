"use client";

import { Popover } from "radix-ui";

import { cn } from "@/lib/utils";

/** How a filter looks while it narrows the list, the same as the help-area buttons. */
export const filterInUse = "border-ink bg-ink font-medium text-paper";

/**
 * A filter that takes any number of choices: an application shows if it matches one of
 * them. Looks like the selects beside it, and says the first choice and how many more.
 */
export function MultiFilter({
  label,
  any,
  options,
  chosen,
  onChange,
  max = Infinity,
  counts,
  highlight = false,
  className,
}: {
  label: string;
  /** What it says with nothing chosen, such as "Any stage". */
  any: string;
  options: readonly (readonly [value: string, label: string])[];
  chosen: readonly string[];
  onChange: (chosen: string[]) => void;
  /** The most choices at once. The rest cannot be ticked until one is taken off. */
  max?: number;
  /** How many applications each choice has, shown after it. Missing ones say 0. */
  counts?: Readonly<Record<string, number>>;
  /** Marks it as in use while something is chosen: for filters, not for setting values. */
  highlight?: boolean;
  className?: string;
}) {
  // In the order of the options, whatever order they were ticked in.
  const names = options.filter(([value]) => chosen.includes(value)).map(([, name]) => name);
  const toggle = (value: string) =>
    onChange(
      options
        .map(([v]) => v)
        .filter((v) => (v === value ? !chosen.includes(v) : chosen.includes(v))),
    );
  return (
    <Popover.Root>
      <Popover.Trigger
        data-active={highlight && names.length > 0}
        className={cn(
          className,
          "flex select-chevron items-center gap-1.5 pr-9 text-left",
          highlight && names.length > 0 && filterInUse,
        )}
      >
        <span className="sr-only">{`${label}: ${names.join(", ") || any}`}</span>
        <span aria-hidden className="min-w-0 truncate">
          {names[0] ?? any}
        </span>
        {names.length > 1 ? (
          <span aria-hidden className="shrink-0 font-medium tabular-nums">
            +{names.length - 1}
          </span>
        ) : null}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={label}
          align="start"
          sideOffset={4}
          collisionPadding={16}
          className="z-50 flex max-h-(--radix-popover-content-available-height) max-w-[calc(100vw-2rem)] min-w-(--radix-popover-trigger-width) flex-col overflow-y-auto rounded-button border border-ink-soft/40 bg-surface p-1 text-app text-ink data-open:animate-fade-in data-closed:animate-fade-out"
        >
          {options.map(([value, name]) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[6px] px-3 hover:bg-cream has-disabled:cursor-default has-disabled:text-ink-soft has-disabled:hover:bg-transparent"
            >
              <input
                type="checkbox"
                checked={chosen.includes(value)}
                disabled={!chosen.includes(value) && chosen.length >= max}
                onChange={() => toggle(value)}
                className="size-5 shrink-0 accent-teal"
              />
              <span className="min-w-0 break-words">{name}</span>
              {counts ? (
                <span className="ml-auto shrink-0 pl-3 text-ink-soft tabular-nums">
                  {counts[value] ?? 0}
                </span>
              ) : null}
            </label>
          ))}
          {names.length > 0 ? (
            <button
              type="button"
              onClick={(e) => {
                // The button goes away, so keep the keyboard's place in the choices.
                e.currentTarget.parentElement?.querySelector("input")?.focus();
                onChange([]);
              }}
              className="min-h-11 shrink-0 border-t border-line px-3 text-left font-medium text-teal hover:underline"
            >
              {any}
            </button>
          ) : null}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
