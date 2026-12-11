import Image from "next/image";

import { Tbc } from "@/components/site/fact";
import { tbc } from "@/content/facts";
import { cn } from "@/lib/utils";

type PhotoProps = {
  /** What the photo shows. Used as alt text once a real photo is added. */
  subject: string;
  /** A consented photo in /public/photos. Until then a labelled placeholder renders. */
  src?: string;
  aspect?: "4/3" | "3/2" | "1/1" | "16/9" | "3/4";
  className?: string;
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
  aspect = "4/3",
  className,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  priority,
  quality = 60,
}: PhotoProps) {
  const frame = cn("relative overflow-hidden rounded-lg bg-cream", aspectClass[aspect], className);
  if (src) {
    return (
      <div className={frame}>
        <Image
          src={src}
          alt={subject}
          fill
          sizes={sizes}
          priority={priority}
          quality={quality}
          className="object-cover"
        />
      </div>
    );
  }
  const label = tbc(`photo of ${subject}`);
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(frame, "flex items-end border border-line p-4")}
    >
      <span aria-hidden>
        <Tbc>{label}</Tbc>
      </span>
    </div>
  );
}
