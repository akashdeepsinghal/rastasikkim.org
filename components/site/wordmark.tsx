import Image from "next/image";
import Link from "next/link";

import { rastaLogo } from "@/content/site";
import { cn } from "@/lib/utils";

/** The RASTA logo, linking home. Used in the header and the mobile menu. */
export function Wordmark({ className, ...props }: Omit<React.ComponentProps<typeof Link>, "href">) {
  return (
    <Link href="/" className={cn("inline-flex min-h-11 items-center", className)} {...props}>
      <RastaLogo className="h-8 md:h-10" eager />
      <span className="sr-only">, home</span>
    </Link>
  );
}

/**
 * The logo image. Served as the pre-sized file (3x its largest display height), not
 * through the optimiser, so the letters stay sharp. The small radius trims the
 * file's off-white corners outside the logo's rounded border.
 */
export function RastaLogo({ className, eager }: { className?: string; eager?: boolean }) {
  return (
    <Image
      src={rastaLogo.src}
      alt={rastaLogo.alt}
      width={rastaLogo.width}
      height={rastaLogo.height}
      unoptimized
      loading={eager ? "eager" : "lazy"}
      className={cn("w-auto shrink-0 rounded-[2px]", className)}
    />
  );
}
