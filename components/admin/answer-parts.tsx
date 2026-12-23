"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

/** An icon button that copies a value and shows a tick for a moment. 32px on wide screens, 44px on phones. */
export function CopyButton({ value, what }: { value: string; what: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={`Copy ${what}`}
        title={`Copy ${what}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            // Clipboard blocked: nothing to do, the text is on screen to select.
          }
        }}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-button border border-line text-ink-soft hover:bg-cream sm:size-8"
      >
        {copied ? (
          <Check aria-hidden className="size-4 text-teal" />
        ) : (
          <Copy aria-hidden className="size-4" />
        )}
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? `Copied ${what}` : ""}
      </span>
    </>
  );
}

/**
 * A founder's long answer, as typed (line breaks kept). Over 110 words it shows the
 * first 70 and a "Read all N words" button.
 */
export function LongAnswer({
  text,
  preview,
  words,
}: {
  text: string;
  preview: string | null;
  words: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col items-start gap-2">
      <p className="max-w-[720px] text-[18px] leading-[1.6] break-words whitespace-pre-line">
        {preview && !open ? preview : text}
      </p>
      {preview ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className={cn("min-h-11 font-medium text-teal underline-offset-4 hover:underline")}
        >
          {open ? "Show less" : `Read all ${words} words`}
        </button>
      ) : null}
    </div>
  );
}
