// Steps 3-4 of #4891: turn Pixellab's 8 rotations into the study sheet and
// the match shot. Run 4891-pixellab-dervish-study.mjs first (the template).
//
//   node scripts/assets/4891-pixellab-dervish-sheet.mjs [route-dir]
//
// route-dir (default A2) holds south/south-west/west/north-west/north.png
// from Pixellab. Each is trimmed, scaled to the game's frame (44x75, feet at
// y=63, figure 56 px tall) and put in the game's 9 baked headings (buckets
// 4..12 = S, SW, W, NW, N in 22.5 deg steps; Pixellab has 45 deg steps, so
// the odd buckets repeat the next rotation round). Team colour: pixels
// whose hue is blue are re-hued to the foe's red (hue only; lightness and
// saturation stay), so one generation gives both teams.
//
// Writes <dir>/frames-<team>.png, docs/art/4891-pixellab-dervish-sheet.png
// and docs/art/4891-pixellab-dervish-match.png. Needs imagemagick.

import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const route = process.argv[2] ?? "A2";
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const art = join(root, "docs", "art");
const dir = join(art, "4891-pixellab-dervish");
const W = 44;
const H = 75;
const FEET_Y = 63;
const FIG_H = 56;
// buckets 5, 7, 9 and 11 sit between two rotations: take the neighbour round.
const PICK = [
  "south",
  "south-west",
  "south-west",
  "west",
  "west",
  "north-west",
  "north-west",
  "north",
  "north",
];

const magick = (/** @type {string[]} */ ...a) => execFileSync("magick", a, { maxBuffer: 1 << 26 });
const s = (/** @type {number} */ n) => String(n);

/** @param {string} file */
function rgba(file) {
  const [w, h] = magick("identify", "-format", "%w %h", file).toString().split(" ").map(Number);
  return { w, h, d: magick(file, "-depth", "8", "rgba:-") };
}
/**
 * @param {number} w
 * @param {number} h
 * @param {Buffer} d
 * @param {string} file
 */
function toPng(w, h, d, file) {
  execFileSync("magick", ["-size", `${s(w)}x${s(h)}`, "-depth", "8", "rgba:-", file], { input: d });
}
/**
 * @param {Buffer} d
 * @param {number} hue
 */
function rehue(d, hue) {
  const o = Buffer.from(d);
  for (let i = 0; i < o.length; i += 4) {
    if (o[i + 3] === 0) continue;
    const [r, g, b] = [o[i] / 255, o[i + 1] / 255, o[i + 2] / 255];
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const c = mx - mn;
    if (c < 0.12 || mx !== b) continue; // blue-dominant, coloured pixels only
    const l = (mx + mn) / 2;
    const s = c / (1 - Math.abs(2 * l - 1));
    const k = (/** @type {number} */ n) => (n + hue / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (/** @type {number} */ n) =>
      l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    o[i] = Math.round(f(0) * 255);
    o[i + 1] = Math.round(f(8) * 255);
    o[i + 2] = Math.round(f(4) * 255);
  }
  return o;
}

const TEAMS = { ally: undefined, foe: 4 };
for (const [team, hue] of Object.entries(TEAMS)) {
  const frames = [];
  for (let i = 0; i < 9; i += 1) {
    const tmp = join(dir, `_f${s(i)}.png`);
    // trim, scale to FIG_H tall (point filter keeps pixels hard)
    magick(
      join(dir, route, `${PICK[i] ?? "south"}.png`),
      "-trim",
      "+repage",
      "-filter",
      "point",
      "-resize",
      `x${s(FIG_H)}`,
      "PNG32:" + tmp,
    );
    if (hue !== undefined) {
      const { w, h, d } = rgba(tmp);
      toPng(w, h, rehue(d, hue), tmp);
    }
    const out = join(dir, `_g${s(i)}.png`);
    magick(
      "-size",
      `${s(W)}x${s(H)}`,
      "xc:none",
      tmp,
      "-gravity",
      "south",
      "-geometry",
      `+0+${s(H - FEET_Y)}`,
      "-composite",
      "PNG32:" + out,
    );
    frames.push(out);
  }
  magick(...frames, "+append", "PNG32:" + join(dir, `frames-${route}-${team}.png`));
}

// Sheet: current Dervish, then the new one, ally over foe, at 2x, labelled.
const rows = [
  ["current\nally", `template-dervish-ally.png`],
  ["current\nfoe", `template-dervish-foe.png`],
  [`pixellab ${route}\nally`, `frames-${route}-ally.png`],
  [`pixellab ${route}\nfoe`, `frames-${route}-foe.png`],
];
const rowFiles = rows.map(([label, f], i) => {
  const r = join(dir, `_row${s(i)}.png`);
  magick(
    "-size",
    "80x135",
    "xc:#14181f",
    "-font",
    "DejaVu-Sans",
    "-fill",
    "#9aa4b2",
    "-pointsize",
    "11",
    "-gravity",
    "west",
    "-annotate",
    "+4+0",
    label,
    "(",
    join(dir, f),
    "-filter",
    "point",
    "-resize",
    "180%",
    "-background",
    "#14181f",
    "-alpha",
    "remove",
    "-alpha",
    "off",
    ")",
    "+append",
    "PNG32:" + r,
  );
  return r;
});
magick(...rowFiles, "-append", "+repage", "PNG32:" + join(art, "4891-pixellab-dervish-sheet.png"));

// Match shot: true game size (44x75 frames), Default zoom floor from
// texture-pack-maps-z1.png, shown at 3x. Left to right: current Warrior ally,
// current Dervish ally, new Dervish ally, new Dervish foe, current Dervish foe.
const floor = join(dir, "_floor.png");
magick(join(art, "texture-pack-maps-z1.png"), "-crop", "260x110+700+280", "+repage", floor);
const strip = (/** @type {string} */ f, /** @type {number} */ i) => [
  "(",
  join(dir, f),
  "-crop",
  `${s(W)}x${s(H)}+${s(i * W)}+0`,
  "+repage",
  ")",
];
const spots = [
  ["template-warrior-ally.png", 6, 4],
  ["template-dervish-ally.png", 6, 56],
  [`frames-${route}-ally.png`, 6, 108],
  [`frames-${route}-foe.png`, 6, 160],
  ["template-dervish-foe.png", 6, 212],
];
const placed = spots.flatMap(([f, i, x]) => [
  ...strip(f, i),
  "-geometry",
  `+${s(x)}+20`,
  "-composite",
]);
magick(
  floor,
  ...placed,
  "-filter",
  "point",
  "-resize",
  "300%",
  "PNG32:" + join(art, "4891-pixellab-dervish-match.png"),
);
