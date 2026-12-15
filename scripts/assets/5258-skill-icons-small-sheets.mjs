// Review sheets of the committed small skill icons (#5258): every plain D
// icon at its real 16 and 20 px, and one page of them beside D2, zoomed 4×
// with hard pixels, on pages of at most 800 px. Rendered by Chromium as the
// game renders them (`<img>` of the file). Prints the folder's raw and
// gzipped size. Writes webp into docs/art/skill-icon-2/small/ through ffmpeg;
// the zoom is Chromium's own pixelated scaling. A screenshot
// run: wrap it in `company heavy node scripts/assets/5258-skill-icons-small-sheets.mjs`.

import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { chromium } from "@playwright/test";

import { iconsDir, outDir } from "./skill-icon-2-study-lib.mjs";

/* global document -- in page.evaluate, which runs in the page */
const BG = "#0e1116";
const smallDir = join(iconsDir, "skill-small");
const largeDir = join(iconsDir, "skill");
const out = join(outDir, "small");
mkdirSync(out, { recursive: true });

/** Every icon file, by id, `unknown` last. */
const files = readdirSync(smallDir)
  .filter((f) => f.endsWith(".svg"))
  .sort((a, b) => (a === "unknown.svg" ? 1 : b === "unknown.svg" ? -1 : a.localeCompare(b)));

let raw = 0;
let gzipped = 0;
for (const f of files) {
  const bytes = readFileSync(join(smallDir, f));
  raw += bytes.length;
  gzipped += gzipSync(bytes, { level: 9 }).length;
}
console.log(
  `${String(files.length)} icons: ${String(raw)} B raw, ${String(gzipped)} B gzipped (sum of files)`,
);

/** @param {string} dir @param {string} f */
const dataUri = (dir, f) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(readFileSync(join(dir, f), "utf8"))}`;

const browser = await chromium.launch({
  executablePath: process.env.VIBEWARS_CHROMIUM,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ deviceScaleFactor: 1 });

/**
 * A grid of `cols` columns of `size` px images with a `gap`, shot.
 * @param {string[]} srcs @param {number} size @param {number} gap @param {number} cols
 * @returns {Promise<Buffer>} the png
 */
const grid = async (srcs, size, gap, cols) => {
  const w = cols * (size + gap) + gap;
  const h = Math.ceil(srcs.length / cols) * (size + gap) + gap;
  const imgs = srcs
    .map((src) => `<img src="${src}" width="${String(size)}" height="${String(size)}">`)
    .join("");
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(
    `<body style="margin:0;padding:${String(gap)}px;background:${BG};display:grid;` +
      `grid-template-columns:repeat(${String(cols)},${String(size)}px);gap:${String(gap)}px;` +
      `width:${String(w - 2 * gap)}px">${imgs}</body>`,
  );
  await page.evaluate(() => Promise.all(Array.from(document.images, (img) => img.decode())));
  return page.screenshot();
};

/** @param {Buffer} png @param {string} name */
const save = (png, name) => {
  const file = join(out, `${name}.webp`);
  execFileSync(
    "ffmpeg",
    ["-loglevel", "error", "-y", "-i", "-", "-c:v", "libwebp", "-quality", "90", file],
    {
      input: png,
    },
  );
  console.log(file);
};

/**
 * `png` blown up `by` times with hard pixels.
 * @param {Buffer} png @param {number} by
 */
const zoom = async (png, by) => {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  await page.setViewportSize({ width: width * by, height: height * by });
  await page.setContent(
    `<body style="margin:0"><img src="data:image/png;base64,${png.toString("base64")}" ` +
      `width="${String(width * by)}" height="${String(height * by)}" style="image-rendering:pixelated;display:block"></body>`,
  );
  await page.evaluate(() => Promise.all(Array.from(document.images, (img) => img.decode())));
  return page.screenshot();
};

/**
 * Every small icon at its real `size`, `cols` × `rows` a page.
 * @param {number} size @param {number} cols @param {number} rows
 */
const pages = async (size, cols, rows) => {
  const per = cols * rows;
  for (let p = 0; p * per < files.length; p++) {
    const chunk = files.slice(p * per, (p + 1) * per).map((f) => dataUri(smallDir, f));
    save(await grid(chunk, size, 4, cols), `sheet-${String(size)}-${String(p + 1)}`);
  }
};

await pages(16, 39, 39);
await pages(20, 32, 32);

// One profession of each, small beside D2, at 16 and 20 px, blown up 4×
// with hard pixels: what a player's screen shows, larger.
const sample = files.filter((f, i) => i % 50 === 0).slice(0, 12);
for (const size of [16, 20]) {
  const srcs = sample.flatMap((f) => [dataUri(smallDir, f), dataUri(largeDir, f)]);
  save(await zoom(await grid(srcs, size, 2, 6), 4), `zoom-${String(size)}`);
}
await browser.close();
