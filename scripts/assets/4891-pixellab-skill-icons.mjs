// The skill-icon half of #4891's amendment: three Pixellab icons (create_ui_asset,
// docs/art/4891-pixellab-dervish/A6/skill-icons.png) beside today's, with our type
// badge (and, for an elite, the gold frame) laid on, at the combat bar's 48 px and
// 2x, and all three in a bar next to five current Dervish icons.
//
//   node scripts/assets/4891-pixellab-skill-icons.mjs
//
// Writes docs/art/4891-pixellab-skill-icons.png. Needs imagemagick and inkscape.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const icons = join(root, "apps", "web", "public", "icons");
const sheet = join(root, "docs", "art", "4891-pixellab-dervish", "A6", "skill-icons.png");
const BAR = 48;
const BG = "#0e1116";
/** id, type badge, elite, the icon's box in the Pixellab sheet */
/** @type {[string, string, boolean, string][]} */
const SKILLS = [
  ["dervish.mystic-twister", "spell", false, "109x109+6+39"],
  ["dervish.sand-shards", "enchantment", false, "110x109+117+39"],
  ["dervish.avatar-of-balthazar", "form", true, "109x109+229+39"],
];
const OTHERS = [
  "dervish.arcane-zeal",
  "dervish.armor-of-sanctity",
  "dervish.attackers-insight",
  "dervish.aura-of-thorns",
  "dervish.aura-slicer",
];

const s = (/** @type {number} */ n) => String(n);
const run = (/** @type {string} */ c, /** @type {string[]} */ a) => execFileSync(c, a);
const tmp = mkdtempSync(join(tmpdir(), "skill-icons-"));

/** An svg at a pixel size. @param {string} svg @param {string} out @param {number} px */
const raster = (svg, out, px) => run("inkscape", [svg, "-w", s(px), "-h", s(px), "-o", out]);

/**
 * Badge in the bottom-right corner, gold 2 px frame for an elite.
 * @param {string} base @param {string} type @param {boolean} elite @param {number} px @param {string} out
 */
function dress(base, type, elite, px, out) {
  const badge = join(tmp, `badge-${type}-${s(px)}.png`);
  const b = Math.round(px * 0.38);
  raster(join(icons, "skill-type", `${type}.svg`), badge, b);
  const args = [base, "-resize", `${s(px)}x${s(px)}!`];
  args.push(
    "(",
    "-size",
    `${s(b)}x${s(b)}`,
    "xc:#0b0f14",
    ")",
    "-gravity",
    "southeast",
    "-composite",
    badge,
    "-gravity",
    "southeast",
    "-composite",
  );
  if (elite) {
    args.push(
      "-fill",
      "none",
      "-stroke",
      "#d4a72c",
      "-strokewidth",
      s(Math.round(px / 24)),
      "-draw",
      `rectangle 0,0 ${s(px - 1)},${s(px - 1)}`,
    );
  }
  args.push(out);
  run("magick", args);
}

/** @type {string[]} */
const rows = [];
/** @type {string[]} */
const barIcons = [];
for (const [id, type, elite, box] of SKILLS) {
  const px = join(tmp, `${id}-px.png`);
  run("magick", [sheet, "-crop", box, "+repage", px]);
  const cells = [];
  for (const [kind, src] of [
    ["today", null],
    ["pixellab", px],
  ]) {
    for (const size of [BAR, BAR * 2]) {
      const base = join(tmp, `${id}-${String(kind)}-base-${s(size)}.png`);
      if (src === null) raster(join(icons, "skill", `${id}.svg`), base, size);
      else run("magick", [src, "-filter", "box", "-resize", `${s(size)}x${s(size)}!`, base]);
      const out = join(tmp, `${id}-${String(kind)}-${s(size)}.png`);
      dress(base, type, elite, size, out);
      cells.push(out);
    }
  }
  const row = join(tmp, `row-${id}.png`);
  run("magick", [
    "-background",
    BG,
    "-gravity",
    "center",
    ...cells.flatMap((c, i) => [c, "(", "-size", i === 1 ? "28x1" : "10x1", "xc:#0e1116", ")"]),
    "+append",
    "-bordercolor",
    BG,
    "-border",
    "8",
    row,
  ]);
  rows.push(row);
  barIcons.push(join(tmp, `${id}-pixellab-${s(BAR)}.png`));
}

// the combat bar: five current icons, then the three Pixellab ones
const bar = [];
for (const id of OTHERS) {
  const base = join(tmp, `${id}.png`);
  raster(join(icons, "skill", `${id}.svg`), base, BAR);
  bar.push(base);
}
bar.push(...barIcons);
const barFile = join(tmp, "bar.png");
run("magick", [
  "-background",
  "#161b22",
  ...bar.flatMap((c) => [c, "(", "-size", "6x1", "xc:#161b22", ")"]),
  "+append",
  "-background",
  "#161b22",
  "-bordercolor",
  "#161b22",
  "-border",
  "10",
  barFile,
]);
run("magick", [
  ...rows,
  barFile,
  "-background",
  BG,
  "-gravity",
  "west",
  "-append",
  "-bordercolor",
  BG,
  "-border",
  "6",
  "-depth",
  "8",
  join(root, "docs", "art", "4891-pixellab-skill-icons.png"),
]);
rmSync(tmp, { recursive: true });
