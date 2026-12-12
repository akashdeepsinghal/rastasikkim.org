import { ogContentType, ogSize, renderOg } from "@/lib/seo/og";

export const alt = "RASTA: Sikkim is a place to build.";
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return renderOg({
    eyebrow: "By founders, for founders",
    title: "Sikkim is a place to build.",
  });
}
