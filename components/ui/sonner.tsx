"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";

// Toasts are for transient notices only. Form save state is shown inline, not here.
function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="light"
      position="bottom-center"
      icons={{
        success: <CircleCheckIcon aria-hidden className="size-4 text-teal" />,
        info: <InfoIcon aria-hidden className="size-4 text-teal" />,
        warning: <TriangleAlertIcon aria-hidden className="size-4 text-wine" />,
        error: <OctagonXIcon aria-hidden className="size-4 text-wine" />,
        loading: <Loader2Icon aria-hidden className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--color-paper)",
          "--normal-text": "var(--color-ink)",
          "--normal-border": "var(--color-line)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster };
