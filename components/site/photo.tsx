import Image from "next/image";

import { Tbc } from "@/components/site/fact";
import { tbc } from "@/content/facts";
import { cn } from "@/lib/utils";

type PhotoProps = {
  /** What the photo shows. Used as alt text once a real photo is added. */
  subject: string;
  /** A consented photo in /public/photos. Until then a labelled placeholder renders. */
  src?: string;
  /** Who took or supplied the photo, shown under it (plan section J: credit photographers). */
  credit?: string;
  /** Focal point for cropping, as a CSS object-position such as "50% 60%". */
  position?: string;
  aspect?: "4/3" | "3/2" | "1/1" | "16/9" | "3/4";
  /** Layout classes for the outer element (grid span, margins). */
  className?: string;
  /** Classes for the image frame itself (for example rounded-none inside a card). */
  frameClassName?: string;
  sizes?: string;
  priority?: boolean;
  /** 60 keeps photos light for the mobile LCP budget; allowed values are in next.config.ts. */
  quality?: 60 | 75;
};

const aspectClass: Record<NonNullable<PhotoProps["aspect"]>, string> = {
  "4/3": "aspect-[4/3]",
  "3/2": "aspect-[3/2]",
  "1/1": "aspect-square",
  "16/9": "aspect-video",
  "3/4": "aspect-[3/4]",
};

/**
 * Real photography only (CLAUDE.md). Without a src this renders a placeholder whose
 * [TBC: photo ...] label blocks production until a consented photo is added.
 */
export function Photo({
  subject,
  src,
  credit,
  position,
  aspect = "4/3",
  className,
  frameClassName,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  priority,
  quality = 60,
}: PhotoProps) {
  const frame = cn(
    "relative overflow-hidden rounded-lg bg-cream",
    aspectClass[aspect],
    frameClassName,
  );

  if (src) {
    const image = (
      <div className={frame}>
        <Image
          src={src}
          alt={subject}
          fill
          sizes={sizes}
          priority={priority}
          quality={quality}
          className="object-cover"
          style={position ? { objectPosition: position } : undefined}
        />
      </div>
    );
    if (!credit) return <div className={className}>{image}</div>;
    return (
      <figure className={className}>
        {image}
        <figcaption className="mt-2 text-small text-ink-soft">{credit}</figcaption>
      </figure>
    );
  }

  const label = tbc(`photo of ${subject}`);
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(frame, "flex items-end border border-line p-4", className)}
    >
      <span aria-hidden>
        <Tbc>{label}</Tbc>
      </span>
    </div>
  );
}
