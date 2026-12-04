/* eslint-disable @typescript-eslint/restrict-template-expressions -- an SVG generator: numbers go into strings everywhere. */
// Study for #4661: the seven condition cues that have no mark on the body
// today (disease, blind, weakness, cracked armor, deep wound, crippled, dazed).
// One row per cue, three moments of its loop, at game size (1 unit = 1 px)
// and at 3x. The body is a 14-unit team circle; nothing leaves r + 8.
// Usage: node scripts/assets/condition-cues-study.mjs <out-dir>   (needs inkscape)
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] ?? "docs/art";
mkdirSync(out, { recursive: true });

const R = 14,
  TEAM = "#4f8cff",
  FLOOR = "#2c3442",
  CELL = 64,
  LABEL = 150,
  FRAMES = 3;
const PHASES = [0.0, 0.33, 0.66];
/** @type {(v: number) => string} */
const f = (v) => v.toFixed(2);
const TAU = Math.PI * 2;

const body = `<circle r="${R}" fill="${TEAM}" stroke="#1b2a4a" stroke-width="1.5"/>`;
const tri = (/** @type {number} */ u) => 1 - Math.abs(2 * (u - Math.floor(u)) - 1);

/** @type {Record<string, { note: string; draw: (p: number) => string }>} */
const CUES = {
  disease: {
    note: "olive-brown filled motes drift off the flanks, sideways and up, fading; dull and solid, so not poison's bright hollow bubbles",
    draw: (p) =>
      [0, 1, 2, 3]
        .map((i) => {
          const u = (p + i / 4) % 1;
          const side = i % 2 === 0 ? -1 : 1;
          const x = side * (R - 2 + u * 7) + (i > 1 ? side * 1.5 : 0);
          const y = -2 - u * 11 + (i > 1 ? 7 : 0);
          return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1.9 - u * 0.7)}" fill="${i % 2 ? "#8a7a2e" : "#6f6a28"}" opacity="${f(1 - u * 0.85)}"/>`;
        })
        .join(""),
  },
  blind: {
    note: "a dark smoke wisp, pale-edged, circling at head height (the top of the body)",
    draw: (p) => {
      const a = p * TAU - Math.PI / 2;
      const seg = (/** @type {number} */ k) => {
        const aa = a - k * 0.55;
        return `<ellipse cx="${f(Math.cos(aa) * (R + 1))}" cy="${f(Math.sin(aa) * (R + 1) * 0.55 - 2)}" rx="${f(3.4 - k * 0.8)}" ry="${f(2.4 - k * 0.6)}" fill="#14141f" stroke="#7d7d99" stroke-width=".7" opacity="${f(0.95 - k * 0.28)}"/>`;
      };
      return [2, 1, 0].map(seg).join("");
    },
  },
  weakness: {
    note: "the weapon (right hand) glows dim grey instead of bright, and grey flakes fall from it",
    draw: (p) => {
      const flakes = [0, 1, 2]
        .map((i) => {
          const u = (p + i / 3) % 1;
          return `<rect x="${f(R + 3 + (i - 1) * 2.2 - 0.9)}" y="${f(-4 + u * 12)}" width="1.8" height="1.8" fill="#aab0b8" opacity="${f(1 - u * 0.9)}" transform="rotate(${f(u * 160 + i * 40)} ${f(R + 3 + (i - 1) * 2.2)} ${f(-4 + u * 12)})"/>`;
        })
        .join("");
      return `<line x1="${R + 3}" y1="-9" x2="${R + 3}" y2="-1" stroke="#5a606a" stroke-width="2.4" stroke-linecap="round"/><line x1="${R + 3}" y1="-9" x2="${R + 3}" y2="-1" stroke="#8a919b" stroke-width="1" stroke-linecap="round" opacity=".6"/>${flakes}`;
    },
  },
  "cracked armor": {
    note: "a white crack-line glint across the body, once every ~1.5 s: grows, flashes, is gone",
    draw: (p) => {
      const o = p < 0.2 ? p / 0.2 : p < 0.5 ? 1 - (p - 0.2) / 0.3 : 0;
      const len = p < 0.2 ? 0.4 + p * 3 : 1;
      const pts = [
        [-5, -7],
        [-1, -3],
        [-3, 0],
        [2, 3],
        [0, 5],
        [5, 9],
      ];
      const n = Math.max(2, Math.round(pts.length * len));
      return `<polyline points="${pts
        .slice(0, n)
        .map(([x, y]) => `${x},${y}`)
        .join(
          " ",
        )}" fill="none" stroke="#f4f8ff" stroke-width="1.5" stroke-linejoin="miter" stroke-linecap="round" opacity="${f(o)}"/>`;
    },
  },
  "deep wound": {
    note: "a dark-red pulse at the body's centre, beating about twice a second",
    draw: (p) => {
      const k = tri(p);
      return `<circle r="${f(3 + k * 5.5)}" fill="#7a1018" opacity="${f(0.35 + k * 0.55)}"/><circle r="${f(1.6 + k * 1.2)}" fill="#c4242f" opacity="${f(0.5 + k * 0.5)}"/>`;
    },
  },
  crippled: {
    note: "tan dust scuffs kicked up at the feet, trailing behind the body as it moves (here: moving right)",
    draw: (p) =>
      [0, 1, 2]
        .map((i) => {
          const u = (p + i / 3) % 1;
          return `<ellipse cx="${f(-8 - u * 9 - i * 0.5)}" cy="${f(R - 3 - u * 3)}" rx="${f(1.6 + u * 2.4)}" ry="${f(1.1 + u * 1.6)}" fill="#c9b48a" opacity="${f(0.85 - u * 0.8)}"/>`;
        })
        .join(""),
  },
  dazed: {
    note: "two small pale four-point sparks circling above the head",
    draw: (p) =>
      [0, 1]
        .map((i) => {
          const a = p * TAU + i * Math.PI;
          const x = Math.cos(a) * 8,
            y = -R - 4 + Math.sin(a) * 2.6;
          const s = 2.7,
            w = 0.7;
          return `<path d="M${f(x)},${f(y - s)} L${f(x + w)},${f(y - w)} L${f(x + s)},${f(y)} L${f(x + w)},${f(y + w)} L${f(x)},${f(y + s)} L${f(x - w)},${f(y + w)} L${f(x - s)},${f(y)} L${f(x - w)},${f(y - w)}Z" fill="#fff3b0" stroke="#b8a860" stroke-width=".4" opacity="${f(0.7 + 0.3 * Math.sin(a))}"/>`;
        })
        .join(""),
  },
};

const names = Object.keys(CUES);
const W = LABEL + FRAMES * CELL + FRAMES * CELL * 3 + 20,
  H = names.length * (CELL * 3 + 8) + 8;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#161b22"/>`;
names.forEach((name, row) => {
  const y0 = 8 + row * (CELL * 3 + 8);
  const cue = CUES[name];
  svg += `<text x="8" y="${y0 + 24}" fill="#e6edf3" font-family="sans-serif" font-size="15" font-weight="bold">${name}</text>`;
  PHASES.forEach((p, i) => {
    const cx1 = LABEL + i * CELL + CELL / 2,
      cy1 = y0 + CELL * 1.5;
    svg += `<rect x="${cx1 - CELL / 2}" y="${cy1 - CELL / 2}" width="${CELL}" height="${CELL}" fill="${FLOOR}"/><g transform="translate(${cx1} ${cy1})">${body}${cue.draw(p)}</g>`;
    const cx3 = LABEL + FRAMES * CELL + 10 + i * CELL * 3 + CELL * 1.5;
    svg += `<rect x="${cx3 - CELL * 1.5}" y="${y0}" width="${CELL * 3}" height="${CELL * 3}" fill="${FLOOR}"/><g transform="translate(${cx3} ${y0 + CELL * 1.5}) scale(3)">${body}${cue.draw(p)}</g>`;
  });
});
svg += `</svg>`;
const base = join(out, "4661-condition-cues");
writeFileSync(`${base}.svg`, svg);
execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`]);
rmSync(`${base}.svg`);
