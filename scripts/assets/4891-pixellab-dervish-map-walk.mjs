// The in-world half of #4891: the A2 Dervish's walk (8 headings) walked round the
// Crossroads plaza, composited on the real renderer's picture of that map.
//
//   VIBEWARS_CHROMIUM=$(which chromium) company heavy \
//     node scripts/assets/4891-pixellab-dervish-map-walk.mjs
//
// Shoots arena-crossroads with scripts/assets/map-shot.mjs (one still, nobody on
// it, 1280x720 at the default camera), then pastes the walk frames of
// docs/art/4891-pixellab-dervish/walk/<heading>/ on it at 1:1, a soft shadow under
// the feet, along an eight-leg loop (S, SE, E, NE, N, NW, W, SW: opposite legs
// cancel, so it closes). Not the game's own entity pipeline: the figure does not
// go behind walls or take the light. Writes docs/art/4891-pixellab-dervish-map-walk.webp
// (looping, 12 fps) and a still. Needs imagemagick and ffmpeg.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const art = join(root, "docs", "art");
const walk = join(art, "4891-pixellab-dervish", "walk");
const MAP = "arena-crossroads";
const AT = "1900,1500";
/** the plaza, in the 1280x720 shot */
const CX = 820;
const CY = 440;
const FRAMES_PER_LEG = 18;
const SPEED = 2.6;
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
const run = (/** @type {string} */ c, /** @type {string[]} */ a, env = {}) =>
  execFileSync(c, a, { maxBuffer: 1 << 26, env: { ...process.env, ...env } });
const tmp = mkdtempSync(join(tmpdir(), "dervish-map-"));

run("node", [join(root, "scripts", "assets", "map-shot.mjs"), MAP, tmp, "--at", AT]);
const bg = join(tmp, `${MAP}-at-${AT.replace(",", "-")}.png`);

// feet of the figure: bottom middle of the south frame's opaque pixels
const [tw = 0, th = 0, tx = 0, ty = 0] = run("magick", [
  join(walk, "south", "0.png"),
  "-trim",
  "-format",
  "%w %h %X %Y",
  "info:",
])
  .toString()
  .replace(/\+/g, " ")
  .trim()
  .split(/\s+/)
  .map(Number);
const FEET_X = tx + Math.round(tw / 2);
const FEET_Y = ty + th;

const pts = [];
let x = 0;
let y = 0;
for (const [head, dx, dy] of HEADINGS) {
  const len = Math.hypot(dx, dy);
  for (let f = 0; f < FRAMES_PER_LEG; f++) {
    pts.push({ head, f, x, y });
    x += (dx / len) * SPEED;
    y += (dy / len) * SPEED;
  }
}
const xs = pts.map((p) => p.x);
const ys = pts.map((p) => p.y);
const ox = CX - (Math.min(...xs) + Math.max(...xs)) / 2;
const oy = CY - (Math.min(...ys) + Math.max(...ys)) / 2;

pts.forEach((p, n) => {
  const px = Math.round(p.x + ox);
  const py = Math.round(p.y + oy);
  const frame = join(tmp, `f${s(n).padStart(3, "0")}.png`);
  run("magick", [
    bg,
    "(",
    "-size",
    "34x12",
    "xc:none",
    "-fill",
    "#00000066",
    "-draw",
    "ellipse 17,6 15,5 0,360",
    ")",
    "-geometry",
    `+${s(px - 17)}+${s(py - 6)}`,
    "-composite",
    join(walk, p.head, `${s(p.f % 6)}.png`),
    "-geometry",
    `+${s(px - FEET_X)}+${s(py - FEET_Y)}`,
    "-composite",
    "-crop",
    "640x360+500+260",
    "+repage",
    "-filter",
    "point",
    "-resize",
    "200%",
    frame,
  ]);
});
run("ffmpeg", [
  "-y",
  "-v",
  "error",
  "-framerate",
  "12",
  "-i",
  join(tmp, "f%03d.png"),
  "-pix_fmt",
  "yuv420p",
  "-loop",
  "0",
  "-quality",
  "90",
  join(art, "4891-pixellab-dervish-map-walk.webp"),
]);
run("magick", [join(tmp, "f040.png"), join(art, "4891-pixellab-dervish-map-walk.png")]);
rmSync(tmp, { recursive: true });
