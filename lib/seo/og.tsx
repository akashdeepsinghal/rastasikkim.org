import { readFileSync } from "node:fs";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { isTbc } from "@/content/facts";
import { rastaLogo } from "@/content/site";

// Open Graph cards (1200 x 630): paper background, the RASTA logo, the page's own line.
// Text in an image cannot be checked by the [TBC] build scan, so a title that still
// holds an unconfirmed fact falls back to the umbrella headline.

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

const FALLBACK = "Sikkim is a place to build.";

export function ogTitle(text: string): string {
  return isTbc(text) ? FALLBACK : text;
}

/** The logo as a data URL: OG images are drawn on the server, which reads it from public/. */
function logoDataUrl(): string {
  const file = readFileSync(join(process.cwd(), "public", rastaLogo.src));
  return `data:image/jpeg;base64,${file.toString("base64")}`;
}

export function renderOg({ eyebrow, title }: { eyebrow: string; title: string }) {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "#faf7f1",
        color: "#1f1a17",
        padding: "72px 80px",
        borderBottom: "24px solid #5a1e1c",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- next/og draws plain <img> */}
      <img
        src={logoDataUrl()}
        alt={rastaLogo.alt}
        width={rastaLogo.width / 2}
        height={rastaLogo.height / 2}
        style={{ borderRadius: 4 }}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div
          style={{
            display: "flex",
            fontSize: 28,
            color: "#2f6f73",
            textTransform: "uppercase",
            letterSpacing: 3,
          }}
        >
          {eyebrow}
        </div>
        <div style={{ display: "flex", fontSize: 72, lineHeight: 1.08, maxWidth: 980 }}>
          {ogTitle(title)}
        </div>
      </div>
      <div style={{ display: "flex", fontSize: 28, color: "#5b524c" }}>rastasikkim.org</div>
    </div>,
    ogSize,
  );
}
