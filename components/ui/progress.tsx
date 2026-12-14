"use client";

import * as React from "react";
import { m } from "motion/react";
import { Progress as ProgressPrimitive } from "radix-ui";

import { fill } from "@/components/motion/tokens";
import { cn } from "@/lib/utils";

function Progress({
  className,
  value,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root>) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={value}
      className={cn("relative h-2 w-full overflow-hidden rounded-full bg-line", className)}
      {...props}
    >
      {/* The bar glides to each new value; it starts in place on page load. */}
      <ProgressPrimitive.Indicator data-slot="progress-indicator" asChild>
        <m.div
          className="size-full rounded-full bg-teal"
          initial={false}
          animate={{ x: `${(value ?? 0) - 100}%` }}
          transition={fill}
        />
      </ProgressPrimitive.Indicator>
    </ProgressPrimitive.Root>
  );
}

export { Progress };
