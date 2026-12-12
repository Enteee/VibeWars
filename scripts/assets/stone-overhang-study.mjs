/* eslint-disable @typescript-eslint/restrict-template-expressions -- an SVG generator: numbers go into strings everywhere. */
// Study for #4717: a stone overhang (fallen beam / lintel) on hall, volcanic and
// wilds, beside today's leafy `canopy` and a stone deck, with a body under it.
// Usage: node scripts/assets/stone-overhang-study.mjs <out-dir>   (needs inkscape)
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] ?? "docs/art";
mkdirSync(out, { recursive: true });

/** Tones from apps/web/src/render/arena-palette.ts (hall's deck top ~ heights deck #a0b2c7). */
const BIOMES = {
  "hall (hall of heroes)": { ground: 0x26303f, stone: 0xa0b2c7 },
  "volcanic (cinder sanctum)": { ground: 0x2b2421, stone: 0x8c827a },
  "wilds (scarred earth)": { ground: 0x2a3328, stone: 0xa0b2c7 },
};
const TEAM = "#4f8cff";

/** @type {(a: number, b: number, t: number) => number} */
const mix = (a, b, t) => {
  const c = (/** @type {number} */ s) =>
    Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (c(16) << 16) | (c(8) << 8) | c(0);
};
const hex = (/** @type {number} */ c) => `#${c.toString(16).padStart(6, "0")}`;
const lit = (/** @type {number} */ c, t = 0.25) => mix(c, 0xffffff, t);
const shade = (/** @type {number} */ c, t = 0.3) => mix(c, 0x000000, t);
const f = (/** @type {number} */ v) => v.toFixed(1);
/** @type {(seed: number) => () => number} */
const rng = (seed) => {
  let r = seed;
  return () => (r = (r * 9301 + 49297) % 233280) / 233280;
};

const CW = 150,
  CH = 100,
  LAB = 130,
  BW = 110,
  BH = 24;

/** The blurred shade under an overhang: two offsets, as OVERHANG_SHADE. */
const shadow = (/** @type {number} */ x, /** @type {number} */ y) =>
  [6, 14]
    .map(
      (o) =>
        `<rect x="${x + 2}" y="${y + o}" width="${BW}" height="${BH}" rx="3" fill="#080b10" opacity=".2"/>`,
    )
    .join("");

/** Today: leaves. */
function canopy(/** @type {number} */ x, /** @type {number} */ y) {
  const R = rng(5);
  let s = shadow(x, y);
  s += `<g opacity=".82">`;
  for (let i = 0; i < 26; i++) {
    const cx = x + 6 + R() * (BW - 12),
      cy = y + 4 + R() * (BH - 8);
    s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(6 + R() * 4)}" ry="${f(4 + R() * 3)}" transform="rotate(${f(R() * 180)} ${f(cx)} ${f(cy)})" fill="${hex(mix(0x4f5e3c, R() > 0.5 ? 0xffffff : 0, 0.12))}"/>`;
  }
  return `${s}</g>`;
}

/** Proposed: dressed stone beam, top in the biome's stone, a south thickness face and an underside. */
function beam(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ stone) {
  const R = rng(9);
  const top = lit(stone, 0.04);
  let s = shadow(x, y);
  // thickness face on the south side, then a darker underside strip beneath it
  s += `<rect x="${x}" y="${y + BH}" width="${BW}" height="7" fill="${hex(shade(top, 0.5))}"/><rect x="${x + 2}" y="${y + BH + 7}" width="${BW - 4}" height="2.5" fill="${hex(shade(top, 0.75))}"/>`;
  s += `<rect x="${x}" y="${y}" width="${BW}" height="${BH}" fill="${hex(top)}"/>`;
  // masonry joints and a broken end
  for (let jx = x + 24; jx < x + BW - 10; jx += 26 + R() * 8) {
    s += `<line x1="${f(jx)}" y1="${y}" x2="${f(jx + R() * 3 - 1)}" y2="${y + BH}" stroke="${hex(shade(top, 0.38))}" stroke-width=".9"/>`;
  }
  for (let i = 0; i < 10; i++) {
    s += `<circle cx="${f(x + R() * BW)}" cy="${f(y + R() * BH)}" r="${f(0.6 + R())}" fill="${hex(mix(top, R() > 0.5 ? 0xffffff : 0, 0.12))}" opacity=".7"/>`;
  }
  s += `<path d="M${x + BW} ${y} l-5 5 l3 6 l-4 6 l5 7" fill="none" stroke="${hex(shade(top, 0.5))}" stroke-width="1.2"/>`;
  s += `<rect x="${x}" y="${y}" width="${BW}" height="${BH + 7}" fill="none" stroke="#1a1d22" stroke-width="1.2"/><path d="M${x + 1} ${y + BH - 1} V${y + 1} H${x + BW - 1}" fill="none" stroke="${hex(lit(top, 0.55))}" stroke-width="1.4"/>`;
  return s;
}

/** Reference: a stone deck of the same width. */
function deck(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ stone) {
  const R = rng(3);
  const top = lit(stone, 0.05);
  let s = `<rect x="${x + 3}" y="${y + BH - 2}" width="${BW}" height="9" fill="#000" opacity=".35"/><rect x="${x}" y="${y + BH}" width="${BW}" height="7" fill="${hex(shade(top, 0.5))}"/><rect x="${x}" y="${y}" width="${BW}" height="${BH}" fill="${hex(top)}"/>`;
  for (let jx = x + 24; jx < x + BW - 6; jx += 26 + R() * 8) {
    s += `<line x1="${f(jx)}" y1="${y}" x2="${f(jx)}" y2="${y + BH}" stroke="${hex(shade(top, 0.35))}" stroke-width=".8"/>`;
  }
  s += `<rect x="${x}" y="${y}" width="${BW}" height="${BH}" fill="none" stroke="#1a1d22" stroke-width="1.2"/><path d="M${x + 1} ${y + BH - 1} V${y + 1} H${x + BW - 1}" fill="none" stroke="${hex(lit(top, 0.55))}" stroke-width="1.4"/>`;
  return s;
}

const bodyUnder = (/** @type {number} */ x, /** @type {number} */ y) =>
  `<circle cx="${x}" cy="${y}" r="14" fill="${TEAM}" stroke="#1b2a4a" stroke-width="1.5"/>`;

const cols = ["today: canopy", "proposed: stone", "stone deck (ref)"];
const names = /** @type {(keyof typeof BIOMES)[]} */ (Object.keys(BIOMES));
const W = LAB + cols.length * CW,
  H = 24 + names.length * CH;
let svg = "";
cols.forEach((c, i) => {
  svg += `<text x="${LAB + i * CW + 10}" y="16" fill="#8b98a8" font-family="sans-serif" font-size="11">${c}</text>`;
});
names.forEach((n, r) => {
  const b = BIOMES[n];
  const y0 = 24 + r * CH;
  svg += `<text x="8" y="${y0 + 44}" fill="#e6edf3" font-family="sans-serif" font-size="11" font-weight="bold">${n.split(" (")[0]}</text><text x="8" y="${y0 + 58}" fill="#8b98a8" font-family="sans-serif" font-size="9">${n.includes("(") ? n.split(" (")[1].replace(")", "") : ""}</text>`;
  cols.forEach((_, c) => {
    const x0 = LAB + c * CW;
    svg += `<rect x="${x0}" y="${y0}" width="${CW}" height="${CH}" fill="${hex(b.ground)}" stroke="#161b22" stroke-width="2"/>`;
    const bx = x0 + 20,
      by = y0 + 28;
    if (c < 2) {
      svg += bodyUnder(bx + 40, by + 22);
      svg += c === 0 ? canopy(bx, by) : `<g opacity=".88">${beam(bx, by, b.stone)}</g>`;
    } else {
      svg += deck(bx, by, b.stone);
    }
  });
});
const SCALE = 2;
const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * SCALE}" height="${H * SCALE}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#161b22"/>${svg}</svg>`;
const base = join(out, "4717-stone-overhang");
writeFileSync(`${base}.svg`, doc);
execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`], { stdio: "ignore" });
rmSync(`${base}.svg`);
