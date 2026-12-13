/* eslint-disable @typescript-eslint/restrict-template-expressions -- an SVG generator: numbers go into strings everywhere. */
// Study for #4661 (redo, operator: indicators must work with the stacked 2.5D
// figures): the seven condition cues drawn as extra slices of the game's own
// stacked figure, so they turn with it, sit at a height on it, pass behind and
// in front of the head, and cast onto the ground like the figure does.
//
//   node scripts/assets/condition-cues-stack-study.mjs <out-dir>   (needs inkscape)
//
// The figures are the warrior and the monk, pale and dark team, drawn by the arena's `stackSlices`,
// `stackTones` and `stackLayers` (apps/web/src/render/sprite-stack.ts). A cue
// is more `StackSlice`s: a point is in body radii (x forward, y right), its
// `lift` counts STACK_STEPs from the ground (torso 6-17, head 18-27).
// Rows: one per cue, three moments of its loop at game size (body radius 14,
// 1 unit = 1 px) and four at 3x (two outfits, two teams, front and back), plus
// a strip of cracked armor and deep wound at the 640 camera step (radius 11).
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import "./ts-resolve.mjs";

const { STACK_OUTLINE, stackLayers, stackSlices, stackTones } =
  await import("../../apps/web/src/render/sprite-stack.ts");
const { WARRIOR_OUTFIT } = await import("../../apps/web/src/render/creature-outfits.ts");
const { AVERAGE_BODY } = await import("../../apps/web/src/render/figure-body.ts");

const out = process.argv[2] ?? "docs/art";
mkdirSync(out, { recursive: true });

const FLOOR = "#2c3442",
  CAPE = { main: 0x4a3f66, trim: 0xc9a24a, emblem: "", palette: [] };
let HEAD = 22,
  CHEST = 15;
const HAND = 9,
  TAU = Math.PI * 2;

/** Cue tones, added to the figure's tone table. */
const CUE = {
  mote: 0x8a7a2e,
  moteDark: 0x6f6a28,
  smoke: 0x14141f,
  smokeEdge: 0x7d7d99,
  weapon: 0x7a8088,
  flake: 0xaab0b8,
  glint: 0xf4f8ff,
  wound: 0x7a1018,
  woundCore: 0xc4242f,
  dust: 0xc9b48a,
  spark: 0xfff3b0,
};

/** @type {(cx: number, cy: number, rx: number, ry: number, n?: number) => {x: number, y: number}[]} */
const ell = (cx, cy, rx, ry, n = 10) =>
  Array.from({ length: n }, (_, i) => ({
    x: cx + rx * Math.cos((i / n) * TAU),
    y: cy + ry * Math.sin((i / n) * TAU),
  }));
/** @type {(tone: string, lift: number, parts: {x: number, y: number}[][], alpha?: number, rise?: number) => object} */
const sl = (tone, lift, parts, alpha = 1, rise = 0) => ({
  parts,
  tone,
  light: 1,
  lift,
  rise,
  alpha,
});
const tri = (/** @type {number} */ u) => 1 - Math.abs(2 * (u - Math.floor(u)) - 1);

/** Is a point at (x, y) in front of the figure (toward the viewer) at this heading? */
const inFront = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ facing) =>
  x * Math.sin(facing) + y * Math.cos(facing) > 0;

/** @type {Record<string, { note: string; cue: (p: number, facing: number) => object[] }>} */
const CUES = {
  disease: {
    note: "olive motes spiral up off the whole body, from the hips to over the head, fading as they rise",
    cue: (p) =>
      [0, 1, 2, 3, 4].map((i) => {
        const u = (p + i / 5) % 1;
        const a = i * 2.4 + u * 3;
        const rad = 0.85 + u * 0.1;
        return sl(
          i % 2 ? "mote" : "moteDark",
          8 + Math.round(u * 20),
          [ell(Math.cos(a) * rad, Math.sin(a) * rad, 0.14 - u * 0.05, 0.14 - u * 0.05)],
          1 - u * 0.85,
        );
      }),
  },
  blind: {
    note: "a dark smoke wisp winds round the head: its back half goes behind the head, its front half crosses the face",
    cue: (p, facing) =>
      [0, 1, 2, 3].map((k) => {
        const a = p * TAU - k * 0.5;
        const x = Math.cos(a) * 0.62,
          y = Math.sin(a) * 0.62;
        return sl(
          k === 0 ? "smokeEdge" : "smoke",
          inFront(x, y, facing) ? HEAD + 5 : HEAD - 2,
          [ell(x, y, 0.3 - k * 0.05, 0.2 - k * 0.04)],
          0.95 - k * 0.22,
        );
      }),
  },
  weakness: {
    note: "the held weapon's glow goes dull grey; grey flakes peel off the weapon hand and fall to the ground",
    cue: (p) => [
      sl("weapon", HAND + 3, [ell(0.35, 0.95, 0.12, 0.12)], 0.9),
      ...[0, 1, 2].map((i) => {
        const u = (p + i / 3) % 1;
        return sl(
          "flake",
          Math.max(0, Math.round(HAND - u * HAND)),
          [ell(0.35 + (i - 1) * 0.12, 0.95 + i * 0.05, 0.12, 0.12, 6)],
          1 - u * 0.9,
        );
      }),
    ],
  },
  "cracked armor": {
    note: "a jagged black crack runs down the breast plate from collar to belt, always there; every ~1.5 s it flares white and two plate chips fall",
    cue: (p) => {
      const flare = p < 0.3 ? 1 - p / 0.3 : 0;
      /** @type {object[]} */
      const out = [];
      for (const side of [1, -1]) {
        for (let k = 0; k < 11; k++) {
          const y = (k % 2 ? 1 : -1) * 0.13 + (k > 6 ? 0.1 : 0);
          const lift = CHEST - 5 + k;
          if (flare > 0) {
            out.push(sl("glint", lift, [ell(0.62 * side, y, 0.3, 0.26, 8)], flare));
          }
          out.push(sl("smoke", lift, [ell(0.62 * side, y, 0.2, 0.15, 8)], 1));
        }
      }
      return [
        ...out,
        ...[0, 1].map((i) => {
          const u = (p + i / 2) % 1;
          return sl(
            "flake",
            Math.max(0, Math.round(CHEST - u * CHEST)),
            [ell(0.7 + u * 0.15, i ? 0.3 : -0.3, 0.14, 0.14, 6)],
            1 - u * 0.8,
          );
        }),
      ];
    },
  },
  "deep wound": {
    note: "a bright red gash down the chest with a dark stain around it, pulsing twice a second; blood drops fall from it to the ground",
    cue: (p) => {
      const k = tri(p * 2);
      /** @type {object[]} */
      const out = [];
      for (const side of [1, -1]) {
        for (let j = 0; j < 8; j++) {
          out.push(
            sl("wound", CHEST - 5 + j, [ell(0.6 * side, 0.02 * (j % 3), 0.4, 0.32, 8)], 0.95),
          );
        }
        for (let j = 0; j < 6; j++) {
          out.push(
            sl(
              "woundCore",
              CHEST - 2 + j,
              [ell(0.66 * side, j % 2 ? 0.07 : -0.07, 0.18, 0.15, 8)],
              0.7 + k * 0.3,
            ),
          );
        }
      }
      return [
        ...out,
        ...[0, 1].map((i) => {
          const u = (p * 1.5 + i / 2) % 1;
          return sl(
            "woundCore",
            Math.max(0, Math.round(CHEST - 6 - u * (CHEST - 6))),
            [ell(0.75 + i * 0.1, i ? 0.15 : -0.12, 0.13, 0.13, 6)],
            1 - u * 0.5,
          );
        }),
      ];
    },
  },
  crippled: {
    note: "tan dust scuffs kick up round the feet and trail behind it as it limps",
    cue: (p) =>
      [0, 1, 2].map((i) => {
        const u = (p + i / 3) % 1;
        return sl(
          "dust",
          Math.round(u * 3),
          [ell(-0.6 - u * 0.5, (i - 1) * 0.22, 0.18 + u * 0.16, 0.14 + u * 0.12)],
          0.85 - u * 0.8,
        );
      }),
  },
  dazed: {
    note: "two pale sparks circle above the head; the far one passes behind the crest, the near one in front",
    cue: (p, facing) =>
      [0, 1].map((i) => {
        const a = p * TAU + i * Math.PI;
        const x = Math.cos(a) * 0.5,
          y = Math.sin(a) * 0.5;
        const s = 0.16;
        return sl(
          "spark",
          inFront(x, y, facing) ? HEAD + 9 : HEAD + 1,
          [
            [
              { x: x + s, y },
              { x: x + s * 0.3, y: y + s * 0.3 },
              { x, y: y + s },
              { x: x - s * 0.3, y: y + s * 0.3 },
              { x: x - s, y },
              { x: x - s * 0.3, y: y - s * 0.3 },
              { x, y: y - s },
              { x: x + s * 0.3, y: y - s * 0.3 },
            ],
          ],
          0.75 + 0.25 * Math.sin(a),
        );
      }),
  },
};

const hex = (/** @type {number} */ n) => `#${n.toString(16).padStart(6, "0")}`;
const f = (/** @type {number} */ n) => (Math.round(n * 10) / 10).toString();

/** A team colour, pale or dark: the cues must read on both. */
const TEAMS = { pale: 0xe6ecf5, dark: 0x2a3f7a };
/** A robe and hood, as the stacker's slices draw one (no player wears slices since #5183). */
/** @type {import("../../apps/web/src/render/creature-outfits.ts").Outfit} */
const ROBE = { torso: "robe", legs: "robe", shoulders: "none", head: "hood", cloth: 0xc8bfa8 };
const OUTFIT = { warrior: WARRIOR_OUTFIT, monk: ROBE };
const FRONT = Math.PI / 2,
  BACK = -Math.PI / 2;

/** The figure and cue at (x, y) (its feet), body radius r px, as one SVG group. */
function figure(
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {number} */ facing,
  /** @type {(p: number, f: number) => object[]} */ cue,
  /** @type {number} */ p,
  /** @type {"warrior" | "monk"} */ who,
  /** @type {"pale" | "dark"} */ team,
) {
  const outfit = OUTFIT[who];
  const base = stackSlices("stand", outfit, undefined, AVERAGE_BODY);
  const skin = Math.max(...base.filter((q) => q.tone === "skin").map((q) => q.lift));
  HEAD = skin + 2;
  CHEST = HEAD - 9;
  const tones = { ...stackTones(TEAMS[team], CAPE, outfit, undefined), ...CUE };
  const layers = stackLayers([...base, ...cue(p, facing)], facing, r, tones, AVERAGE_BODY.height);
  const d = (/** @type {{ points: {x: number, y: number}[] }} */ l) =>
    `M${l.points.map((q) => `${f(q.x)} ${f(q.y)}`).join("L")}Z`;
  const shadow = `<ellipse rx="${f(r * 0.75)}" ry="${f(r * 0.5)}" fill="#000" opacity="0.35"/>`;
  const outline = `<path d="${layers.map(d).join("")}" fill="${hex(STACK_OUTLINE)}" stroke="${hex(STACK_OUTLINE)}" stroke-width="1.6" stroke-linejoin="round"/>`;
  const fills = layers
    .map((l) => `<path d="${d(l)}" fill="${hex(l.colour)}" opacity="${f(l.alpha)}"/>`)
    .join("");
  return `<g transform="translate(${f(x)} ${f(y)})">${shadow}${outline}${fills}</g>`;
}

const names = Object.keys(CUES);
const PH = [0.05, 0.38, 0.7];
const SMALL = 64,
  BIG = 150,
  LAB = 130;
const ROW = BIG + 6;
const W = LAB + 3 * SMALL + 10 + 4 * BIG;
const STRIP = 80;
const H = names.length * ROW + 6 + STRIP;
let svg = `<rect width="${W}" height="${H}" fill="#161b22"/>`;
names.forEach((n, row) => {
  const y0 = 6 + row * ROW;
  svg += `<text x="8" y="${y0 + 24}" fill="#e6edf3" font-family="sans-serif" font-size="14" font-weight="bold">${n}</text>`;
  PH.forEach((p, i) => {
    const x1 = LAB + i * SMALL;
    const small = [
      ["warrior", "pale", FRONT],
      ["monk", "dark", BACK],
      ["warrior", "dark", FRONT],
    ][i];
    svg += `<rect x="${x1}" y="${y0 + BIG / 2 - SMALL / 2}" width="${SMALL}" height="${SMALL}" fill="${FLOOR}"/>`;
    svg += figure(
      x1 + SMALL / 2,
      y0 + BIG / 2 + 18,
      14,
      small[2],
      CUES[n].cue,
      p,
      small[0],
      small[1],
    );
  });
  [
    ["warrior", "pale", FRONT, PH[0]],
    ["warrior", "dark", BACK, PH[1]],
    ["monk", "pale", BACK, PH[2]],
    ["monk", "dark", FRONT, PH[1]],
  ].forEach(([who, team, heading, p], i) => {
    const x3 = LAB + 3 * SMALL + 10 + i * BIG;
    svg += `<rect x="${x3}" y="${y0}" width="${BIG}" height="${BIG}" fill="${FLOOR}"/>`;
    svg += figure(x3 + BIG / 2, y0 + BIG / 2 + 55, 42, heading, CUES[n].cue, p, who, team);
  });
});
// The Near camera step (640 world units tall) on a small window: body radius 11 px.
{
  const y0 = names.length * ROW + 6;
  const R = 11;
  svg += `<text x="8" y="${y0 + 36}" fill="#e6edf3" font-family="sans-serif" font-size="12">at 640, r=${R}px:</text>`;
  ["cracked armor", "deep wound"].forEach((n, c) => {
    [
      ["warrior", "pale", FRONT],
      ["warrior", "pale", BACK],
      ["monk", "dark", FRONT],
      ["monk", "dark", BACK],
    ].forEach(([who, team, heading], i) => {
      const x = LAB + (c * 4 + i) * 52 + 26;
      svg += `<rect x="${x - 26}" y="${y0}" width="50" height="${STRIP - 8}" fill="${FLOOR}"/>`;
      svg += figure(x, y0 + 58, R, heading, CUES[n].cue, c ? 0.3 : 0.05, who, team);
    });
  });
}
const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svg}</svg>`;
const base = join(out, "4661-condition-cues-stack");
writeFileSync(`${base}.svg`, doc);
execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`], { stdio: "ignore" });
rmSync(`${base}.svg`);

// Crippled's movement change: a limp. The walk cycle is the game's own four
// frames; the limp keeps the same frames but (1) holds the bad leg's contact
// frame (contact-a) for half the cycle, (2) shortens the good leg's stride to a
// quick step, (3) sinks the body one STACK_STEP on the bad foot (every slice
// above the boots drops a lift), (4) runs the whole cycle at about 0.6 of the
// distance rate, and (5) leans the torso toward the bad leg. Side view, 3x.
/** Per frame: [pose, seconds held at a normal walk, seconds held limping, sink in steps]. */
const WALK_SEC = 0.09;
const LIMP = [
  ["contact-a", WALK_SEC, 0.3, 1],
  ["pass-a", WALK_SEC, 0.1, 0],
  ["contact-b", WALK_SEC, 0.1, 0],
  ["pass-b", WALK_SEC, 0.1, 0],
];
const FW = 120,
  FH = 150,
  GAP = 4;
const LW = 8 + 2 * (4 * (FW + GAP)) + 40;
let ls = `<rect width="${LW}" height="${FH + 70}" fill="#161b22"/>`;
const txt = (/** @type {string} */ t, /** @type {number} */ x, /** @type {number} */ y) =>
  `<text x="${x}" y="${y}" fill="#e6edf3" font-family="sans-serif" font-size="13">${t}</text>`;
ls += txt(
  "walk: four frames, 0.09 s each (0.36 s cycle). limp: same frames, bad foot held 0.3 s, others 0.1 s (0.6 s cycle); the body sinks on the bad foot.",
  8,
  18,
);
[0, 1].forEach((limping) => {
  LIMP.forEach(([pose, , hold, sink], i) => {
    const x0 = 8 + i * (FW + GAP) + limping * (4 * (FW + GAP) + 40);
    ls += `<rect x="${x0}" y="30" width="${FW}" height="${FH}" fill="${FLOOR}"/>`;
    const outfit = WARRIOR_OUTFIT;
    let base = stackSlices(/** @type {any} */ (pose), outfit, undefined, AVERAGE_BODY);
    if (limping && sink) {
      base = base.map((q) => (q.lift >= 6 ? { ...q, lift: q.lift - 1 } : q));
    }
    if (limping) {
      // lean toward the bad leg: torso slices slide sideways with height
      base = base.map((q) =>
        q.lift >= 6
          ? {
              ...q,
              parts: q.parts.map((pt) =>
                pt.map((c) => ({ x: c.x, y: c.y - (q.lift - 6) * 0.012 })),
              ),
            }
          : q,
      );
    }
    const tones = stackTones(TEAMS.dark, CAPE, outfit, undefined);
    const layers = stackLayers(base, 0, 42, tones, AVERAGE_BODY.height);
    const d = (/** @type {{ points: {x: number, y: number}[] }} */ l) =>
      `M${l.points.map((q) => `${f(q.x)} ${f(q.y)}`).join("L")}Z`;
    const g = `<ellipse rx="31" ry="21" fill="#000" opacity="0.35"/><path d="${layers.map(d).join("")}" fill="${hex(STACK_OUTLINE)}" stroke="${hex(STACK_OUTLINE)}" stroke-width="1.6" stroke-linejoin="round"/>${layers.map((l) => `<path d="${d(l)}" fill="${hex(l.colour)}" opacity="${f(l.alpha)}"/>`).join("")}`;
    ls += `<g transform="translate(${x0 + FW / 2} ${30 + FH - 30})">${g}</g>`;
    ls += txt(`${pose}${limping ? ` ${hold}s` : " 0.09s"}`, x0 + 4, 30 + FH + 16);
  });
});
ls += txt("walk", 8, 30 + FH + 36);
ls += txt("limp", 8 + 4 * (FW + GAP) + 40, 30 + FH + 36);
const lbase = join(out, "4661-limp-walk");
writeFileSync(
  `${lbase}.svg`,
  `<svg xmlns="http://www.w3.org/2000/svg" width="${LW}" height="${FH + 70}">${ls}</svg>`,
);
execFileSync("inkscape", [`${lbase}.svg`, "-o", `${lbase}.png`], { stdio: "ignore" });
rmSync(`${lbase}.svg`);
