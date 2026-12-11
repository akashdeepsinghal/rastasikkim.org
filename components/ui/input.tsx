import * as React from "react";

import { cn } from "@/lib/utils";

// 16px minimum on mobile so iOS does not zoom; ink-soft border keeps 3:1 contrast.
const fieldClasses =
  "w-full min-w-0 rounded-button border border-ink-soft bg-paper px-4 text-body text-ink transition-colors duration-150 placeholder:text-ink-soft/80 focus-visible:border-teal disabled:cursor-not-allowed disabled:bg-cream disabled:opacity-70 aria-invalid:border-2 aria-invalid:border-wine";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldClasses, "h-12", className)}
      {...props}
    />
  );
}

export { Input, fieldClasses };
