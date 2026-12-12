"use client";

import { Tabs } from "radix-ui";

import type { Track } from "@/content/home";

/** Tab values become element ids (aria-controls), so they must not contain spaces. */
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/**
 * The five growth tracks as selectable cards. Every panel is rendered into the HTML
 * (forceMount) and only hidden when inactive, so search engines and no-JS readers
 * see all five.
 */
export function TrackTabs({
  tracks,
  challengesLabel,
}: {
  tracks: readonly Track[];
  challengesLabel: string;
}) {
  const first = tracks[0] ? slug(tracks[0].name) : undefined;
  if (!first) return null;
  return (
    <Tabs.Root
      defaultValue={first}
      orientation="vertical"
      className="grid gap-6 lg:grid-cols-12 lg:gap-12"
    >
      <Tabs.List aria-label="Growth tracks" className="grid gap-2 lg:col-span-5">
        {tracks.map((track, i) => (
          <Tabs.Trigger
            key={track.name}
            value={slug(track.name)}
            className="group flex min-h-14 items-center gap-4 rounded-lg border border-line bg-paper px-4 py-3 text-left transition-colors duration-150 hover:border-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal data-[state=active]:border-ink data-[state=active]:bg-ink data-[state=active]:text-paper"
          >
            <span
              aria-hidden
              className="font-serif text-h4 text-teal group-data-[state=active]:text-saffron"
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="font-medium">{track.name}</span>
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {tracks.map((track) => (
        <Tabs.Content
          key={track.name}
          value={slug(track.name)}
          forceMount
          className="rounded-lg border border-line bg-cream p-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal data-[state=inactive]:hidden md:p-8 lg:col-span-7"
        >
          <h3 className="text-h3">{track.name}</h3>
          <p className="mt-3 text-body text-ink">{track.summary}</p>
          <h4 className="mt-8 font-sans text-small font-semibold tracking-wide text-ink-soft uppercase">
            {challengesLabel}
          </h4>
          <ul className="mt-3 space-y-3">
            {track.challenges.map((challenge) => (
              <li key={challenge} className="flex gap-3">
                <span aria-hidden className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-teal" />
                {challenge}
              </li>
            ))}
          </ul>
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
