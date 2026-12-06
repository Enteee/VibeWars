// The animation half of #4891: five Pixellab pixminimax animations of the
// A2 Dervish (south-west) placed on the game's frame, as a sheet and a loop.
//
//   node scripts/assets/4891-pixellab-dervish-anim.mjs
//
// Reads docs/art/4891-pixellab-dervish/anim/<name>/0..8.png (112 px canvas,
// frame 0 the reference) and A2/south-west.png. Every frame is scaled by the
// factor that makes the reference figure 56 px tall (as the sheet script does),
// anchored on the reference's feet at (22, 63) of a 44x75 frame; ally is as
// generated, foe is re-hued as in the sheet script. Prints, per animation, how
// far its figure reaches past the 44 px frame. Writes
// docs/art/4891-pixellab-dervish-anim.png and .webp. Needs imagemagick.

import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const art = join(root, "docs", "art");
const dir = join(art, "4891-pixellab-dervish");
const W = 44;
const H = 75;
const FEET_Y = 63;
const FIG_H = 56;
const FRAMES = 9;
/** name, label, team */
/** @type {[string, string, string][]} */
const ANIMS = [
  ["W1", "W1 wield", "ally"],
  ["W2", "W2 sweep", "foe"],
  ["S1", "S1 twister", "ally"],
  ["S2", "S2 sand", "foe"],
  ["S3", "S3 avatar", "foe"],
];

const s = (/** @type {number} */ n) => String(n);
const magick = (/** @type {string[]} */ ...a) => execFileSync("magick", a, { maxBuffer: 1 << 26 });
/** @param {string} file @param {string} fmt */
const info = (file, fmt) => magick(file, "-trim", "-format", fmt, "info:").toString();

/** Blue-dominant coloured pixels get hue 4 deg (foe). @param {Buffer} d */
function foe(d) {
  const o = Buffer.from(d);
  for (let i = 0; i < o.length; i += 4) {
    if (o[i + 3] === 0) continue;
    const [r, g, b] = [o[i] / 255, o[i + 1] / 255, o[i + 2] / 255];
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const c = mx - mn;
    if (c < 0.12 || mx !== b) continue;
    const l = (mx + mn) / 2;
    const sat = c / (1 - Math.abs(2 * l - 1));
    const k = (/** @type {number} */ n) => (n + 4 / 30) % 12;
    const a = sat * Math.min(l, 1 - l);
    const f = (/** @type {number} */ n) =>
      l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    o[i] = Math.round(f(0) * 255);
    o[i + 1] = Math.round(f(8) * 255);
    o[i + 2] = Math.round(f(4) * 255);
  }
  return o;
}

// The scale: the A2 rotation's figure to FIG_H; the animation canvas is its
// own pixels (the character plus room to move), so the same factor applies.
const ref = join(dir, "A2", "south-west.png");
const factor = FIG_H / Number(info(ref, "%h"));
const pct = `${String(Math.round(factor * 10000) / 100)}%`;

const rows = [];
for (const [name, label, team] of ANIMS) {
  const f0 = join(dir, "anim", name, "0.png");
  const [fw, fh, fx, fy] = info(f0, "%w %h %X %Y").split(" ");
  const fwN = Number(fw);
  const feetX = Number(fx.replace("+", "")) + fwN / 2;
  const feetY = Number(fy.replace("+", "")) + Number(fh);
  /** @type {string[]} */
  const placed = [];
  let reach = 0;
  for (let i = 0; i < FRAMES; i += 1) {
    const src = join(dir, "anim", name, `${s(i)}.png`);
    const scaled = join(dir, `_a${name}${s(i)}.png`);
    magick(src, "-filter", "point", "-resize", pct, "PNG32:" + scaled);
    if (team === "foe") {
      const wh = magick(scaled, "-format", "%w %h", "info:").toString().split(" ");
      const raw = magick(scaled, "-depth", "8", "rgba:-");
      execFileSync(
        "magick",
        ["-size", `${wh[0] ?? "0"}x${wh[1] ?? "0"}`, "-depth", "8", "rgba:-", scaled],
        {
          input: foe(raw),
        },
      );
    }
    const ox = Math.round(W / 2 - feetX * factor);
    const oy = Math.round(FEET_Y - feetY * factor);
    const out = join(dir, `_p${name}${s(i)}.png`);
    magick(
      "-size",
      `${s(W)}x${s(H)}`,
      "xc:none",
      "(",
      scaled,
      "-background",
      "none",
      ")",
      "-geometry",
      `${ox >= 0 ? "+" : ""}${s(ox)}${oy >= 0 ? "+" : ""}${s(oy)}`,
      "-composite",
      "PNG32:" + out,
    );
    // how far the unclipped figure reaches outside the frame, left and right
    const trim = info(scaled, "%w %X").split(" ");
    const x0 = ox + Number(trim[1]);
    reach = Math.max(reach, -x0, x0 + Number(trim[0]) - W);
    placed.push(out);
  }
  console.log(`${name}: reaches ${s(reach)} px past the ${s(W)} px frame`);
  rows.push({ name, label, placed });
}

// Sheet, one row per animation, 2x so 9 frames and a label stay under 800 px.
const rowFiles = rows.map(({ name, label, placed }) => {
  const r = join(dir, `_row${name}.png`);
  magick(
    "-size",
    "74x150",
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
    label.replace(" ", "\n"),
    "(",
    ...placed,
    "+append",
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
magick(...rowFiles, "-append", "+repage", "PNG32:" + join(art, "4891-pixellab-dervish-anim.png"));

// Loop: the five side by side on a map floor, 2x, 8 fps, looping.
const floor = join(dir, "_afloor.png");
magick(
  join(art, "texture-pack-maps-z1.png"),
  "-crop",
  `${s(W * 5)}x${s(H)}+700+300`,
  "+repage",
  floor,
);
const loopFrames = [];
for (let i = 0; i < FRAMES; i += 1) {
  const f = join(dir, `_l${s(i)}.png`);
  magick(
    floor,
    ...rows.flatMap(({ placed }, n) => [placed[i], "-geometry", `+${s(n * W)}+0`, "-composite"]),
    "-filter",
    "point",
    "-resize",
    "200%",
    "PNG32:" + f,
  );
  loopFrames.push(f);
}
magick(
  "-delay",
  "12",
  "-loop",
  "0",
  ...loopFrames,
  "-define",
  "webp:lossless=true",
  join(art, "4891-pixellab-dervish-anim.webp"),
);
