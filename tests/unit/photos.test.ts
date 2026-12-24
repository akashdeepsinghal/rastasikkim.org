import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { photos } from "@/content/photos";
import photoLoader from "@/lib/images/photo-loader";
import widths from "@/lib/images/photo-widths.json";

describe("prepared photo sizes", () => {
  it.each(Object.values(photos).map((p) => p.src))("%s has a file at every width", (src) => {
    const missing = [...widths.small, ...widths.large]
      .map((width) => photoLoader({ src, width }))
      .filter((url) => !existsSync(join(process.cwd(), "public", url)));
    expect(missing, "run `pnpm photos` and commit the files").toEqual([]);
  });

  it("refuses an image with no prepared sizes", () => {
    expect(() => photoLoader({ src: "/logos/rasta.jpg", width: 640 })).toThrow("unoptimized");
  });
});
