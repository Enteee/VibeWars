// The walk half of #4891: the A2 Dervish's Pixellab template walk (6 frames, 8
// headings) walked round a floor, so every heading can be seen in motion.
//
//   node scripts/assets/4891-pixellab-dervish-walk.mjs
//
// Reads docs/art/4891-pixellab-dervish/walk/<heading>/0..5.png (80x80 canvas)
// and writes docs/art/4891-pixellab-dervish-walk.webp (looping) and
// 4891-pixellab-dervish-walk-sheet.png (8 headings x 6 frames). The floor is a
// stand-in checker, not a game map: the point is the figure. Needs imagemagick
// and ffmpeg.

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const art = join(root, "docs", "art");
const walk = join(art, "4891-pixellab-dervish", "walk");
const W = 360;
const H = 270;
const Z = 2;
const FRAMES_PER_LEG = 18;
const SPEED = 2.2;
/** heading, screen direction of travel */
/** @type {[string, number, number][]} */
const HEADINGS = [
  ["south", 0, 1],
  ["south-east", 1, 0.5],
  ["east", 1, 0],
  ["north-east", 1, -0.5],
  ["north", 0, -1],
  ["north-west", -1, -0.5],
  ["west", -1, 0],
  ["south-west", -1, 0.5],
];

const s = (/** @type {number} */ n) => String(n);
const run = (/** @type {string} */ c, /** @type {string[]} */ a) =>
  execFileSync(c, a, { maxBuffer: 1 << 26 });
const tmp = mkdtempSync(join(tmpdir(), "dervish-walk-"));
const floor = join(tmp, "floor.png");
run("magick", [
  "-size",
  `${s(W)}x${s(H)}`,
  "pattern:checkerboard",
  "-scale",
  "800%",
  "-crop",
  `${s(W)}x${s(H)}+0+0`,
  "+repage",
  "-colorspace",
  "sRGB",
  "+level-colors",
  "#24242b,#2e2e37",
  floor,
]);

let n = 0;
for (const [head, dx, dy] of HEADINGS) {
  const len = Math.hypot(dx, dy);
  // start each leg so the whole leg stays centred on the screen
  let x = W / 2 - ((dx / len) * SPEED * FRAMES_PER_LEG) / 2;
  let y = H / 2 - ((dy / len) * SPEED * FRAMES_PER_LEG) / 2;
  for (let f = 0; f < FRAMES_PER_LEG; f++) {
    const sprite = join(walk, head, `${s(f % 6)}.png`);
    run("magick", [
      floor,
      "(",
      sprite,
      "-filter",
      "point",
      "-resize",
      `${s(Z * 100)}%`,
      ")",
      "-geometry",
      `+${s(Math.round(x - 40 * Z))}+${s(Math.round(y - 70 * Z))}`,
      "-composite",
      join(tmp, `f${s(n++).padStart(3, "0")}.png`),
    ]);
    x += (dx / len) * SPEED;
    y += (dy / len) * SPEED;
  }
}
run("ffmpeg", [
  "-y",
  "-v",
  "error",
  "-framerate",
  "12",
  "-i",
  join(tmp, "f%03d.png"),
  "-pix_fmt",
  "bgra",
  "-loop",
  "0",
  "-lossless",
  "1",
  join(art, "4891-pixellab-dervish-walk.webp"),
]);
const rows = HEADINGS.map(([h]) => {
  const row = join(tmp, `row-${h}.png`);
  run("magick", [
    ...[0, 1, 2, 3, 4, 5].map((i) => join(walk, h, `${s(i)}.png`)),
    "-background",
    "#2a2a32",
    "+append",
    "-filter",
    "point",
    "-resize",
    "200%",
    row,
  ]);
  return row;
});
run("magick", [
  ...rows,
  "-background",
  "#2a2a32",
  "-append",
  join(art, "4891-pixellab-dervish-walk-sheet.png"),
]);
rmSync(tmp, { recursive: true });
mkdirSync(walk, { recursive: true });
