import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { cn } from "@/lib/utils";

// One primary per screen (CLAUDE.md). Secondary actions are text with an arrow.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-button font-medium whitespace-nowrap transition duration-150 select-none motion-safe:active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: "bg-wine text-paper hover:bg-wine/90",
        // For the wine band: paper button, wine text.
        "on-dark": "bg-paper text-wine hover:bg-cream",
        outline: "border border-ink-soft bg-transparent text-ink hover:bg-cream",
        ghost: "text-ink hover:bg-cream",
        link: "text-teal underline-offset-4 hover:underline",
      },
      size: {
        default: "h-12 px-6 text-body md:h-11",
        sm: "h-11 px-4 text-small md:h-9",
        icon: "size-11",
      },
    },
    // Text links do not get the press-down scale that buttons have.
    compoundVariants: [{ variant: "link", className: "h-auto px-0 motion-safe:active:scale-100" }],
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "primary",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
