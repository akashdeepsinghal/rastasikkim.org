import { localFounders as page } from "@/content/pages";
import { copyText } from "@/lib/copy";
import { ogContentType, ogSize, ogTitle, renderOg } from "@/lib/seo/og";

const title = ogTitle(copyText(page.heading));

export const alt = `RASTA: ${title}`;
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return renderOg({ eyebrow: "Founders from Sikkim", title });
}
