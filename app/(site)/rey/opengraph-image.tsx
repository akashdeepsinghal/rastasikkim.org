import { c, fact } from "@/content/copy";
import { copyText } from "@/lib/copy";
import { ogContentType, ogSize, ogTitle, renderOg } from "@/lib/seo/og";

const title = ogTitle(copyText(c`Rey, ${fact("reyTitle")}`));

export const alt = `RASTA: ${title}`;
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return renderOg({ eyebrow: "The place", title });
}
