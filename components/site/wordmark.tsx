import Link from "next/link";

import { cn } from "@/lib/utils";

/** Text wordmark until the logo is approved (plan section M, Brand). */
export function Wordmark({ className, ...props }: Omit<React.ComponentProps<typeof Link>, "href">) {
  return (
    <Link
      href="/"
      className={cn(
        "inline-flex min-h-11 items-center font-serif text-h4 font-semibold tracking-wide text-wine",
        className,
      )}
      {...props}
    >
      RASTA<span className="sr-only">, home</span>
    </Link>
  );
}
