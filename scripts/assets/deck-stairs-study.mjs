/* eslint-disable @typescript-eslint/restrict-template-expressions -- an SVG generator: numbers go into strings everywhere. */
// Study for #4713: the five deck materials that draw flat today (plank, log,
// roof tile, packed earth, snow) on three biomes, a stone and a wood stair, and
// the descending-stair mouth beside a stone deck and a pit.
// Usage: node scripts/assets/deck-stairs-study.mjs <out-dir>   (needs inkscape)
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] ?? "docs/art";
mkdirSync(out, { recursive: true });

/** Tones from apps/web/src/render/arena-palette.ts BIOME_TONES. */
const BIOMES = {
  coast: { ground: 0x7d7358, stone: 0xa49c88, wood: 0x7a6a56, earth: 0x5e5644 },
  desert: { ground: 0x3b3226, stone: 0xc2b296, wood: 0x8a6a46, earth: 0x6e5a40 },
  snow: { ground: 0x7d8a8e, stone: 0x9ea4ab, wood: 0x7a6248, earth: 0x6a6050 },
};

/** @type {(a: number, b: number, t: number) => number} */
const mix = (a, b, t) => {
  const c = (/** @type {number} */ s) =>
    Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (c(16) << 16) | (c(8) << 8) | c(0);
};
/** @type {(c: number) => string} */
const hex = (c) => `#${c.toString(16).padStart(6, "0")}`;
const lit = (/** @type {number} */ c, t = 0.25) => mix(c, 0xffffff, t);
const shade = (/** @type {number} */ c, t = 0.3) => mix(c, 0x000000, t);
/** @type {(seed: number) => () => number} */
const rng = (seed) => {
  let r = seed;
  return () => (r = (r * 9301 + 49297) % 233280) / 233280;
};
const f = (/** @type {number} */ v) => v.toFixed(1);

const W = 88,
  H = 60; // a deck patch, world units (1 unit = 1 px at play zoom)

/** The deck body fill for a material: always lighter than the ground (walkable reads at a glance). */
const luma = (/** @type {number} */ c) =>
  0.299 * ((c >> 16) & 255) + 0.587 * ((c >> 8) & 255) + 0.114 * (c & 255);
/** Lift `c` toward white until it is at least `delta` lighter than `ground`. */
function floorOver(/** @type {number} */ c, /** @type {number} */ ground, delta = 40) {
  let out = c;
  for (let t = 0.05; luma(out) < luma(ground) + delta && t <= 1; t += 0.05) {
    out = mix(c, 0xffffff, t);
  }
  return out;
}

function body(/** @type {string} */ mat, /** @type {typeof BIOMES.coast} */ b) {
  return floorOver(rawBody(mat, b), b.ground);
}

function rawBody(/** @type {string} */ mat, /** @type {typeof BIOMES.coast} */ b) {
  switch (mat) {
    case "stone":
      return lit(b.stone, 0.05);
    case "plank":
      return lit(mix(b.wood, b.stone, 0.2), 0.18);
    case "log":
      return mix(b.wood, b.earth, 0.3);
    case "roof tile":
      return mix(mix(b.earth, b.stone, 0.45), 0x8a5a3a, 0.25);
    case "packed earth":
      return lit(mix(b.earth, b.stone, 0.3), 0.12);
    default:
      return mix(mix(b.ground, 0xeaf0f4, 0.88), b.stone, 0.04);
  }
}

/** Surface marks for a material inside the W x H patch. */
function surface(
  /** @type {string} */ mat,
  /** @type {number} */ base,
  /** @type {number} */ seed,
) {
  const R = rng(seed);
  let s = "";
  switch (mat) {
    case "stone": {
      for (let y = 0, row = 0; y < H; y += 15, row++) {
        let x = row % 2 ? -10 : 0;
        while (x < W) {
          const w = 18 + R() * 14;
          s += `<rect x="${f(x)}" y="${y}" width="${f(w)}" height="15" fill="${hex(mix(base, R() > 0.5 ? 0xffffff : 0, 0.07))}" stroke="${hex(shade(base, 0.35))}" stroke-width=".8"/>`;
          x += w;
        }
      }
      break;
    }
    case "plank": {
      for (let y = 0, i = 0; y < H; y += 10, i++) {
        const t = hex(mix(base, i % 2 ? 0xffffff : 0, 0.06 + R() * 0.05));
        s += `<rect x="0" y="${y}" width="${W}" height="10" fill="${t}"/><line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="${hex(shade(base, 0.45))}" stroke-width="1"/><line x1="0" y1="${y + 1}" x2="${W}" y2="${y + 1}" stroke="${hex(lit(base, 0.3))}" stroke-width=".6" opacity=".7"/>`;
        const jx = 14 + R() * (W - 28);
        s += `<line x1="${f(jx)}" y1="${y}" x2="${f(jx)}" y2="${y + 10}" stroke="${hex(shade(base, 0.4))}" stroke-width=".8"/><circle cx="${f(jx - 3)}" cy="${y + 5}" r=".8" fill="${hex(shade(base, 0.55))}"/><circle cx="${f(jx + 3)}" cy="${y + 5}" r=".8" fill="${hex(shade(base, 0.55))}"/>`;
      }
      break;
    }
    case "log": {
      for (let y = 0, i = 0; y < H; y += 12, i++) {
        const t = mix(base, 0xffffff, (i % 3) * 0.04);
        s += `<rect x="0" y="${y}" width="${W}" height="12" fill="${hex(shade(t, 0.28))}"/><rect x="0" y="${y + 1}" width="${W}" height="8" rx="4" fill="${hex(t)}"/><rect x="0" y="${y + 2}" width="${W}" height="2.4" rx="1.2" fill="${hex(lit(t, 0.35))}" opacity=".75"/>`;
      }
      s += `<ellipse cx="3" cy="${H / 2}" rx="2" ry="${H / 2}" fill="${hex(lit(base, 0.2))}" opacity=".0"/>`;
      break;
    }
    case "roof tile": {
      for (let y = 0, row = 0; y < H + 8; y += 8, row++) {
        for (let x = row % 2 ? -7 : 0; x < W; x += 14) {
          const t = mix(base, R() > 0.5 ? 0xffffff : 0, 0.06 + R() * 0.06);
          s += `<path d="M${x} ${y} h14 v4 q-7 6 -14 0z" fill="${hex(t)}" stroke="${hex(shade(base, 0.45))}" stroke-width=".8"/><path d="M${x + 1} ${y + 0.8} h12" stroke="${hex(lit(base, 0.35))}" stroke-width=".8" opacity=".8"/>`;
        }
      }
      break;
    }
    case "packed earth": {
      for (let i = 0; i < 26; i++) {
        s += `<ellipse cx="${f(R() * W)}" cy="${f(R() * H)}" rx="${f(4 + R() * 8)}" ry="${f(2 + R() * 4)}" fill="${hex(mix(base, R() > 0.5 ? 0xffffff : 0, 0.07 + R() * 0.05))}" opacity=".7"/>`;
      }
      for (let i = 0; i < 16; i++) {
        s += `<circle cx="${f(R() * W)}" cy="${f(R() * H)}" r="${f(0.7 + R() * 1.1)}" fill="${hex(shade(base, 0.35))}"/>`;
      }
      for (let i = 0; i < 3; i++) {
        s += `<path d="M${f(R() * W)} ${f(R() * H)} l5 3 l-2 4 l4 3" fill="none" stroke="${hex(shade(base, 0.4))}" stroke-width=".8"/>`;
      }
      break;
    }
    default: {
      for (let i = 0; i < 9; i++) {
        s += `<ellipse cx="${f(R() * W)}" cy="${f(R() * H)}" rx="${f(8 + R() * 12)}" ry="${f(3 + R() * 5)}" fill="#a9bccb" opacity=".35"/>`;
      }
      for (let i = 0; i < 5; i++) {
        s += `<ellipse cx="${f(R() * W)}" cy="${f(R() * H)}" rx="${f(6 + R() * 10)}" ry="${f(2 + R() * 3)}" fill="#ffffff" opacity=".55"/>`;
      }
      for (let i = 0; i < 14; i++) {
        s += `<circle cx="${f(R() * W)}" cy="${f(R() * H)}" r=".7" fill="#ffffff"/>`;
      }
    }
  }
  return s;
}

/** A deck patch at (x,y) on its biome ground: top, NW lit rim, a front face, a cast shadow. */
function deck(
  /** @type {string} */ mat,
  /** @type {typeof BIOMES.coast} */ b,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ seed,
) {
  const base = body(mat, b);
  const id = `c${seed}_${x}_${y}`;
  return `<defs><clipPath id="${id}"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath></defs>
<g transform="translate(${x} ${y})"><rect x="3" y="${H - 2}" width="${W}" height="9" fill="#000" opacity=".35"/>
<rect x="0" y="${H}" width="${W}" height="7" fill="${hex(shade(base, 0.5))}"/><line x1="0" y1="${H + 0.5}" x2="${W}" y2="${H + 0.5}" stroke="${hex(shade(base, 0.7))}"/>
<g clip-path="url(#${id})"><rect width="${W}" height="${H}" fill="${hex(base)}"/>${surface(mat, base, seed)}</g>
<rect width="${W}" height="${H}" fill="none" stroke="#1a1d22" stroke-width="1.2"/>
<path d="M1 ${H - 1} V1 H${W - 1}" fill="none" stroke="${hex(lit(base, 0.55))}" stroke-width="1.4" opacity=".9"/></g>`;
}

/** A flight of `n` treads going `dir` (down the page), `mat` stone or wood, darkening to its lower end. */
function stair(
  /** @type {string} */ mat,
  /** @type {typeof BIOMES.coast} */ b,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {boolean} */ descending,
) {
  const n = 6,
    th = 9,
    w = 40;
  const base = mat === "wood" ? lit(mix(b.wood, b.stone, 0.35), 0.15) : lit(b.stone, 0.05);
  let s = `<g transform="translate(${x} ${y})">`;
  if (descending) {
    s += `<rect x="-5" y="-5" width="${w + 10}" height="${n * th + 10}" fill="${hex(b.ground)}"/>`;
    s += `<rect x="-2" y="-2" width="${w + 4}" height="${n * th + 4}" fill="#07080b" stroke="#07080b"/>`;
  }
  for (let i = 0; i < n; i++) {
    const k = descending ? 1 - (i + 1) / (n + 1.2) : 1 - i * 0.07;
    const top = shade(base, descending ? 1 - k : 0.04 * i);
    const yy = i * th;
    const op = descending ? Math.max(0.1, k) : 1;
    s += `<g opacity="${f(op)}"><rect x="0" y="${yy + 3}" width="${w}" height="${th - 3}" fill="${hex(shade(top, 0.45))}"/><rect x="0" y="${yy}" width="${w}" height="${th - 3}" fill="${hex(top)}"/><line x1="0" y1="${yy + 0.6}" x2="${w}" y2="${yy + 0.6}" stroke="${hex(lit(top, 0.5))}" stroke-width="1"/>`;
    if (mat === "wood") {
      s += `<line x1="${w * 0.35}" y1="${yy}" x2="${w * 0.35}" y2="${yy + th - 3}" stroke="${hex(shade(top, 0.4))}" stroke-width=".7"/><line x1="${w * 0.7}" y1="${yy}" x2="${w * 0.7}" y2="${yy + th - 3}" stroke="${hex(shade(top, 0.4))}" stroke-width=".7"/>`;
    }
    s += `</g>`;
  }
  if (descending) {
    s += `<rect x="-2" y="-2" width="${w + 4}" height="${n * th + 4}" fill="none" stroke="#000" stroke-width="1.2"/><path d="M-2 ${n * th + 2} V-2 H${w + 2}" fill="none" stroke="${hex(lit(b.ground, 0.45))}" stroke-width="1.6"/><rect x="${w + 2}" y="0" width="4" height="${n * th + 2}" fill="#000" opacity=".3"/>`;
  } else {
    s += `<rect x="0" y="0" width="${w}" height="${n * th}" fill="none" stroke="#1a1d22" stroke-width="1"/>`;
  }
  return `${s}</g>`;
}

/** A pit for comparison: dark floor, a lit lip. */
function pit(
  /** @type {typeof BIOMES.coast} */ b,
  /** @type {number} */ x,
  /** @type {number} */ y,
) {
  return `<g transform="translate(${x} ${y})"><rect x="-5" y="-5" width="50" height="64" fill="${hex(b.ground)}"/><rect width="40" height="54" fill="#15181d" stroke="#000" stroke-width="1.2"/><rect x="2" y="2" width="36" height="50" fill="#1e232a" opacity=".8"/><path d="M0 54 V0 H40" fill="none" stroke="${hex(lit(b.ground, 0.45))}" stroke-width="1.6"/></g>`;
}

const MATS = ["stone", "plank", "log", "roof tile", "packed earth", "snow"];
const bnames = /** @type {(keyof typeof BIOMES)[]} */ (Object.keys(BIOMES));
const SCALE = 2;
const CW = 110,
  CH = 84,
  LAB = 120;
const decksW = LAB + bnames.length * CW;
const stairY = MATS.length * CH + 30;
let inner = "";
MATS.forEach((m, r) => {
  inner += `<text x="8" y="${r * CH + 40}" fill="#e6edf3" font-family="sans-serif" font-size="12" font-weight="bold">${m}${m === "stone" ? " (today)" : ""}</text>`;
  bnames.forEach((bn, c) => {
    const b = BIOMES[bn];
    inner += `<rect x="${LAB + c * CW}" y="${r * CH}" width="${CW}" height="${CH}" fill="${hex(b.ground)}" stroke="#161b22" stroke-width="2"/>`;
    inner += deck(m, b, LAB + c * CW + 11, r * CH + 8, r * 7 + c + 1);
  });
});
bnames.forEach((bn, c) => {
  inner += `<text x="${LAB + c * CW + 8}" y="${MATS.length * CH + 14}" fill="#8b98a8" font-family="sans-serif" font-size="11">${bn}</text>`;
});
// stairs row: per biome stone stair, wood stair, descending mouth, pit; then stone deck for scale
const rows = bnames
  .map((bn, c) => {
    const b = BIOMES[bn];
    const y0 = stairY + c * 120;
    let s = `<text x="8" y="${y0 + 40}" fill="#e6edf3" font-family="sans-serif" font-size="12" font-weight="bold">${bn}</text><text x="8" y="${y0 + 56}" fill="#8b98a8" font-family="sans-serif" font-size="9">stone, wood stair,</text><text x="8" y="${y0 + 68}" fill="#8b98a8" font-family="sans-serif" font-size="9">descending mouth, pit</text>`;
    s += `<rect x="${LAB}" y="${y0}" width="${decksW - LAB}" height="112" fill="${hex(b.ground)}"/>`;
    s += stair("stone", b, LAB + 14, y0 + 20, false);
    s += stair("wood", b, LAB + 14 + 62, y0 + 20, false);
    s += stair("stone", b, LAB + 14 + 124, y0 + 20, true);
    s += pit(b, LAB + 14 + 186, y0 + 20);
    return s;
  })
  .join("");
const totalH2 = stairY + bnames.length * 120 + 8;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${(decksW + 10) * SCALE}" height="${totalH2 * SCALE}" viewBox="0 0 ${decksW + 10} ${totalH2}"><rect width="100%" height="100%" fill="#161b22"/>${inner}${rows}</svg>`;
const base = join(out, "4713-deck-stairs");
writeFileSync(`${base}.svg`, svg);
execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`], { stdio: "ignore" });
rmSync(`${base}.svg`);
