import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge the custom theme scales in app/globals.css, otherwise it
// reads text-h1 as a colour and drops it when merged with text-ink.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["h1", "h2", "h3", "h4", "body", "small", "app"],
      container: ["content", "text", "form"],
      radius: ["button"],
    },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
