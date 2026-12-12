import Image from "next/image";

import type { Logo } from "@/content/home";
import { cn } from "@/lib/utils";

/**
 * A partner logo. Served as the pre-sized file (3x its largest display size), because
 * the image optimiser's resampling softens thin line art like the Sikkim emblem.
 */
export function LogoImage({
  logo,
  className,
  eager,
}: {
  logo: Logo;
  /** Set the display height here, for example "h-20"; the width follows. */
  className?: string;
  /** Load at once when the logo is above the fold. */
  eager?: boolean;
}) {
  return (
    <Image
      src={logo.src}
      alt={logo.alt}
      width={logo.width}
      height={logo.height}
      unoptimized
      loading={eager ? "eager" : "lazy"}
      className={cn("w-auto shrink-0", className)}
    />
  );
}
