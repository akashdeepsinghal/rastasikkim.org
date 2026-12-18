"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

/** Any admin page that fails to load. Says nothing about the cause on screen. */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-[1360px] flex-col items-start gap-4 px-[clamp(16px,3vw,40px)] py-16"
    >
      <h1 className="font-heading text-[40px] leading-[1.1] font-medium tracking-[-0.01em]">
        This page didn&rsquo;t load
      </h1>
      <p className="text-[16px] text-ink-soft">
        Check your connection, then try again. If it keeps happening, tell a RASTA lead.
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
