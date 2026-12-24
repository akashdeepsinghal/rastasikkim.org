#!/usr/bin/env node
/**
 * Writes every photo in public/photos as WebP at each width in
 * lib/images/photo-widths.json, into public/photos/sized. Run `pnpm photos` after
 * adding or replacing a photo, and commit the result.
 *
 * A photo narrower than a width keeps its own size: it is never enlarged.
 */
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";

// sharp comes with Next.js, so it is found from there rather than added as a dependency.
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("next/package.json"))("sharp");

const root = fileURLToPath(new URL("..", import.meta.url));
const source = join(root, "public/photos");
const target = join(source, "sized");
const { small, large } = JSON.parse(
  readFileSync(join(root, "lib/images/photo-widths.json"), "utf8"),
);

mkdirSync(target, { recursive: true });
const photos = readdirSync(source).filter((file) => file.endsWith(".jpg"));
await Promise.all(
  photos.flatMap((file) =>
    [...small, ...large].map((width) =>
      sharp(join(source, file))
        .resize({ width, withoutEnlargement: true })
        .webp({ quality: 65, effort: 6 })
        .toFile(join(target, `${basename(file, ".jpg")}-${width}.webp`)),
    ),
  ),
);
console.log(`Resized ${photos.length} photos to ${small.length + large.length} widths.`);
