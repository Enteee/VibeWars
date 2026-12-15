// Review sheets of the committed D2 skill icons (#5257): every icon at 48 px
// and at 24 px on pages of at most 800 px, rendered by Chromium as the game
// renders them (`<img>` of the file), and the study's HUD bar in its states
// through inkscape. Prints the folder's raw and gzipped size. Writes webp
// into docs/art/skill-icon-2/d2/. A screenshot run: wrap it in
// `company heavy node scripts/assets/5257-skill-icons-d2-sheets.mjs`.

import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { chromium } from "@playwright/test";

import { barPng, iconsDir, inner, outDir, tmp } from "./skill-icon-2-study-lib.mjs";

/* global document -- in page.evaluate, which runs in the page */
const BG = "#0e1116";
const skillDir = join(iconsDir, "skill");
const out = join(outDir, "d2");
mkdirSync(out, { recursive: true });

/** Every icon file, by id, `unknown` last. */
const files = readdirSync(skillDir)
  .filter((f) => f.endsWith(".svg"))
  .sort((a, b) => (a === "unknown.svg" ? 1 : b === "unknown.svg" ? -1 : a.localeCompare(b)));

let raw = 0;
let gzipped = 0;
for (const f of files) {
  const bytes = readFileSync(join(skillDir, f));
  raw += bytes.length;
  gzipped += gzipSync(bytes, { level: 9 }).length;
}
console.log(
  `${String(files.length)} icons: ${String(raw)} B raw, ${String(gzipped)} B gzipped (sum of files)`,
);

/** @param {string} png @param {string} name */
const webp = (png, name) => {
  const file = join(out, `${name}.webp`);
  execFileSync("magick", [png, "-quality", "80", file], { stdio: "ignore" });
  console.log(file);
};

/** @param {string} f */
const dataUri = (f) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(readFileSync(join(skillDir, f), "utf8"))}`;

const browser = await chromium.launch({
  executablePath: process.env.VIBEWARS_CHROMIUM,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ deviceScaleFactor: 1 });

/**
 * Pages of `cols` × `rows` icons of `size` px with a `gap`, each page at most
 * 800 px a side.
 * @param {number} size @param {number} gap @param {number} cols @param {number} rows
 */
const pages = async (size, gap, cols, rows) => {
  const per = cols * rows;
  const w = cols * (size + gap) + gap;
  const h = rows * (size + gap) + gap;
  for (let p = 0; p * per < files.length; p++) {
    const chunk = files.slice(p * per, (p + 1) * per);
    const imgs = chunk
      .map((f) => `<img src="${dataUri(f)}" width="${String(size)}" height="${String(size)}">`)
      .join("");
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(
      `<body style="margin:0;padding:${String(gap)}px;background:${BG};display:grid;` +
        `grid-template-columns:repeat(${String(cols)},${String(size)}px);gap:${String(gap)}px;` +
        `width:${String(w - 2 * gap)}px">${imgs}</body>`,
    );
    await page.evaluate(() => Promise.all(Array.from(document.images, (img) => img.decode())));
    const png = join(tmp, `sheet-${String(size)}-${String(p + 1)}.png`);
    await page.screenshot({ path: png });
    webp(png, `sheet-${String(size)}-${String(p + 1)}`);
  }
};

await pages(48, 4, 15, 15);
await pages(24, 4, 28, 28);
await browser.close();

/**
 * A committed icon's markup with its ids made unique, so eight of them can
 * share one sheet.
 * @param {string} id @param {string} u
 */
const committed = (id, u) =>
  inner(join(skillDir, `${id}.svg`))
    .replaceAll(/ id="(\w+)"/g, (_, name) => ` id="${String(name)}${u}"`)
    .replaceAll(/url\(#(\w+)\)/g, (_, name) => `url(#${String(name)}${u})`)
    .replaceAll(/href="#(\w+)"/g, (_, name) => `href="#${String(name)}${u}"`);

webp(barPng("D2", committed, "d2-bar"), "bar");
