"use client";

import { useState } from "react";
import { m, stagger, type Variants } from "motion/react";
import { Tabs } from "radix-ui";

import { RevealItem } from "@/components/motion/reveal";
import { glide, staggerFast } from "@/components/motion/tokens";
import type { Track } from "@/content/home";

/** Tab values become element ids (aria-controls), so they must not contain spaces. */
const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** A newly chosen panel's lines settle in one after another. */
const panel: Variants = {
  hidden: {},
  visible: { transition: { delayChildren: stagger(staggerFast) } },
};

/**
 * The five growth tracks as selectable cards. Every panel is rendered into the HTML
 * (forceMount) and only hidden when inactive, so search engines and no-JS readers
 * see all five. One dark highlight glides between the cards as the choice changes.
 */
export function TrackTabs({
  tracks,
  challengesLabel,
}: {
  tracks: readonly Track[];
  challengesLabel: string;
}) {
  const first = tracks[0] ? slug(tracks[0].name) : undefined;
  const [value, setValue] = useState(first);
  if (!first || !value) return null;
  return (
    <Tabs.Root
      value={value}
      onValueChange={setValue}
      orientation="vertical"
      className="grid gap-6 lg:grid-cols-12 lg:gap-12"
    >
      <Tabs.List aria-label="Growth tracks" className="grid gap-2 lg:col-span-5">
        {tracks.map((track, i) => {
          const active = slug(track.name) === value;
          return (
            <Tabs.Trigger
              key={track.name}
              value={slug(track.name)}
              // The label turns light as the highlight arrives, not before.
              className="group relative flex min-h-14 items-center gap-4 rounded-lg border border-line px-4 py-3 text-left transition-colors duration-150 hover:border-ink-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal data-[state=active]:border-ink data-[state=active]:text-paper motion-safe:data-[state=active]:delay-200"
            >
              {active ? (
                <m.span
                  aria-hidden
                  layoutId="growth-track-highlight"
                  className="absolute -inset-px rounded-lg bg-ink"
                  transition={glide}
                />
              ) : null}
              <span
                aria-hidden
                className="relative z-10 font-serif text-h4 text-teal transition-colors duration-150 group-data-[state=active]:text-saffron motion-safe:group-data-[state=active]:delay-200"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="relative z-10 font-medium">{track.name}</span>
            </Tabs.Trigger>
          );
        })}
      </Tabs.List>
      {tracks.map((track) => {
        const active = slug(track.name) === value;
        return (
          <Tabs.Content
            key={track.name}
            value={slug(track.name)}
            forceMount
            className="rounded-lg border border-line bg-cream p-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal data-[state=inactive]:hidden md:p-8 lg:col-span-7"
          >
            <m.div initial={false} animate={active ? "visible" : "hidden"} variants={panel}>
              <RevealItem>
                <h3 className="text-h3">{track.name}</h3>
                <p className="mt-3 text-body text-ink">{track.summary}</p>
              </RevealItem>
              <RevealItem>
                <h4 className="mt-8 font-sans text-small font-semibold tracking-wide text-ink-soft uppercase">
                  {challengesLabel}
                </h4>
              </RevealItem>
              <ul className="mt-3 space-y-3">
                {track.challenges.map((challenge) => (
                  <RevealItem as="li" key={challenge} className="flex gap-3">
                    <span
                      aria-hidden
                      className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-teal"
                    />
                    {challenge}
                  </RevealItem>
                ))}
              </ul>
            </m.div>
          </Tabs.Content>
        );
      })}
    </Tabs.Root>
  );
}
