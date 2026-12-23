"use client";

import { Check, Copy, Download } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

/** Copies the whole application as text, or saves the same text as a file. */
export function ExportButtons({ text, fileName }: { text: string; fileName: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
      setTimeout(() => setState("idle"), 2000);
    } catch {
      setState("failed");
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    // Give the browser time to start the download before the address goes away.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={copy}>
        {state === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
        <span aria-live="polite">{state === "copied" ? "Copied" : "Copy details"}</span>
      </Button>
      <Button variant="outline" size="sm" onClick={download}>
        <Download aria-hidden />
        Download
      </Button>
      {state === "failed" ? (
        <p role="alert" className="font-medium text-error">
          Your browser blocked copying. Use Download instead.
        </p>
      ) : null}
    </>
  );
}
