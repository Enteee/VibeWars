#!/usr/bin/env node
/* eslint-disable @typescript-eslint/restrict-template-expressions -- an SVG generator: numbers go into strings everywhere. */
// The Character 2.0 material swatch sheet (#4914, epic #4910 Phase 3), the
// asset-designer's half of the card. The values here are the spec that
// `character/materials/library.ts` copies; the sheet shows what they look
// like under the game's light, at 3x and at game zoom, on a light and on a
// dark floor, next to both team colours.
//
//   node scripts/assets/4914-character-materials-sheet.mjs           # docs/art/character-2/materials/swatches.png
//   node scripts/assets/4914-character-materials-sheet.mjs --table   # the doc's tables, as markdown, on stdout
//
// Needs inkscape (svg -> png) and imagemagick (squeeze). ~5 s.
import "./ts-resolve.mjs";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { LIGHT_AZIMUTH_DEG } =
  /** @type {typeof import("../../apps/web/src/render/character/geometry.ts")} */ (
    await import("../../apps/web/src/render/character/geometry.ts")
  );
const { tint } =
  /** @type {typeof import("../../apps/web/src/render/character/vector-render.ts")} */ (
    await import("../../apps/web/src/render/character/vector-render.ts")
  );

// ------------------------------------------------------------------ the spec

/**
 * @typedef {object} Highlight
 * @property {number} at     where the specular band peaks along the light run, 0 lit contour .. 1 shadow contour
 * @property {number} width  the band's full width, as a fraction of the run
 * @property {number} gain   lightness added at the peak (a multiplier, so 0.5 = +50 %)
 */
/**
 * @typedef {object} MaterialShading
 * @property {number} lit       lightness multiplier at the lit contour
 * @property {number} dark      lightness multiplier at the shadow contour
 * @property {Highlight | null} highlight
 * @property {number} rim       alpha of the `light` rim stroke inside the outline on the lit contour, 0 = none
 * @property {number} emissive  0..1, how much of the shade is ignored (flattened to the tone) and how strong the glow is
 */
/** @typedef {"cloth" | "leather" | "metal" | "skin" | "wood" | "flat" | "gold" | "bone" | "magic"} MaterialKind */

/**
 * The values. Every number is a lightness multiplier in `tint`'s terms: below
 * 1 scales the channels, above 1 mixes toward white by k - 1.
 * @type {Readonly<Record<MaterialKind, MaterialShading>>}
 */
export const MATERIALS = {
  cloth: { lit: 1.14, dark: 0.78, highlight: null, rim: 0.1, emissive: 0 },
  leather: {
    lit: 1.12,
    dark: 0.7,
    highlight: { at: 0.2, width: 0.18, gain: 0.12 },
    rim: 0.1,
    emissive: 0,
  },
  metal: {
    lit: 1.4,
    dark: 0.55,
    highlight: { at: 0.22, width: 0.16, gain: 0.5 },
    rim: 0.3,
    emissive: 0,
  },
  skin: {
    lit: 1.1,
    dark: 0.84,
    highlight: { at: 0.32, width: 0.3, gain: 0.06 },
    rim: 0.04,
    emissive: 0,
  },
  wood: { lit: 1.1, dark: 0.72, highlight: null, rim: 0.08, emissive: 0 },
  flat: { lit: 1, dark: 1, highlight: null, rim: 0, emissive: 0 },
  gold: {
    lit: 1.35,
    dark: 0.62,
    highlight: { at: 0.26, width: 0.2, gain: 0.45 },
    rim: 0.35,
    emissive: 0,
  },
  bone: {
    lit: 1.12,
    dark: 0.72,
    highlight: { at: 0.3, width: 0.26, gain: 0.18 },
    rim: 0.2,
    emissive: 0,
  },
  magic: {
    lit: 1.2,
    dark: 0.9,
    highlight: { at: 0.5, width: 0.5, gain: 0.25 },
    rim: 0.4,
    emissive: 0.7,
  },
};

/** Magic's pulse: `emissive` on the two breath frames (`poc-frames.ts`), no extra frames. */
export const MAGIC_PULSE = { "breath-a": 0.45, "breath-b": 0.9 };

/** The reference tone each material is shown in: the PoC Dervish's where one exists (`DERVISH_TONES`). */
/** @type {Readonly<Record<MaterialKind, { tone: string; hex: string }>>} */
export const SWATCH = {
  cloth: { tone: "cloth", hex: "#7a4a2a" },
  leather: { tone: "leather", hex: "#3a2a20" },
  metal: { tone: "steel", hex: "#9aa0a8" },
  skin: { tone: "skin", hex: "#b89a84" },
  wood: { tone: "wood", hex: "#4a3220" },
  flat: { tone: "ink", hex: "#08080a" },
  gold: { tone: "accent", hex: "#e0a040" },
  bone: { tone: "bone", hex: "#e8dcc0" },
  magic: { tone: "magic", hex: "#a8f0c0" },
};

/** Cast shadows and occlusion (`character/shadows.ts`), in bake px (21 px per body radius). */
export const SHADOWS = {
  /** A component's soft shadow on the one beneath: flat `ink`, this alpha, clipped to the receiver. */
  castAlpha: 0.22,
  /** Offset of that shadow away from the light, bake px. */
  castOffsetPx: 1.2,
  /** Feather (blur radius) of its edge, bake px. 0 at game zoom below 0.75 (it reads as mud). */
  castFeatherPx: 1,
  /** Lightness multiplier at full occlusion (1 = none). Never below this: creases must stay the tone's hue. */
  occlusionFloor: 0.8,
  /** Magic's glow halo: radius past the shape, body radii, and its alpha at the contour, scaled by `emissive`. */
  glowRadius: 0.3,
  glowAlpha: 0.5,
};

/** Team colours (visual-style.md §1) and the floors of the game-size check (as in 4912-dervish-design.mjs). */
const TEAM = { ally: "#59c2ff", foe: "#ff7b72" };
const FLOOR = { light: "#9aa4a8", dark: "#262a2e" };
const INK = "#08080a";
const LIGHT_TONE = "#fff4e0";

// ---------------------------------------------------------------- the model

/**
 * Lightness multiplier at `t` along the light run (0 lit contour, 1 shadow
 * contour), before emissive. This is the reference `lighting.ts` reproduces.
 * @param {MaterialShading} m
 * @param {number} t
 */
export function lightness(m, t) {
  const base = t < 0.5 ? m.lit + (1 - m.lit) * (t / 0.5) : 1 + (m.dark - 1) * ((t - 0.5) / 0.5);
  let k = base;
  if (m.highlight) {
    const hat = Math.max(0, 1 - Math.abs(t - m.highlight.at) / (m.highlight.width / 2));
    k += m.highlight.gain * (0.5 - 0.5 * Math.cos(Math.PI * hat));
  }
  return k;
}

/**
 * The shade with emissive applied: an emissive surface ignores that share
 * of its shading and sits at the plain tone there.
 * @param {MaterialShading} m
 * @param {number} t
 * @param {number} [emissive]
 */
export function shade(m, t, emissive = m.emissive) {
  const k = lightness(m, t);
  return k + (1 - k) * emissive;
}

/**
 * Gradient stops for a material in a tone, as `{offset, colour}`.
 * @param {MaterialShading} m
 * @param {string} tone
 * @param {number} [emissive]
 */
function stops(m, tone, emissive = m.emissive) {
  const N = 16;
  return Array.from({ length: N + 1 }, (_, i) => {
    const t = i / N;
    return { offset: t, colour: tint(tone, shade(m, t, emissive)) };
  });
}

/** Light direction on screen (y down), unit vector pointing at the light. */
const LIGHT = (() => {
  const a = ((LIGHT_AZIMUTH_DEG - 90) * Math.PI) / 180;
  return { x: Math.cos(a), y: Math.sin(a) };
})();

/** Hue in degrees of a hex colour. @param {string} hex */
function hue(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return 0;
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (((h * 60 + 360) % 360) + 360) % 360;
}
/** Shortest hue distance in degrees. @param {string} a @param {string} b */
function hueGap(a, b) {
  const d = Math.abs(hue(a) - hue(b)) % 360;
  return d > 180 ? 360 - d : d;
}

/** HSL saturation, 0..1. @param {string} hex */
function saturation(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  return max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
}
/** HSL lightness, 0..1. @param {string} hex */
function lightnessOf(hex) {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return (Math.max(...v) + Math.min(...v)) / 2;
}

/**
 * The hue-gap rule: a saturated tone under a loud material (a highlight of
 * at least `minGain`, or any emissive) keeps `minGapDeg` from both team
 * colours, or its bright patch reads as the wrong team. Greys are exempt:
 * saturation, not hue, tells them apart.
 */
export const HUE_RULE = { minSaturation: 0.25, minGain: 0.25, minGapDeg: 50 };
/** The tones allowed to break it, and the condition that makes that safe. */
const HUE_EXCEPTIONS = /** @type {Partial<Record<MaterialKind, string>>} */ ({
  gold: "trim only, never a surface wider than 2 bake px",
});
/**
 * What the rule says about a material in its swatch tone; throws on a
 * violation that is not a listed exception, so the table cannot lie.
 * @param {MaterialKind} kind
 */
function hueCheck(kind) {
  const m = MATERIALS[kind];
  const s = SWATCH[kind];
  if (lightnessOf(s.hex) < 0.1) return "n/a: ink";
  const loud = (m.highlight?.gain ?? 0) >= HUE_RULE.minGain || m.emissive > 0;
  if (!loud) return m.highlight ? "n/a: soft band" : "n/a: no band";
  if (saturation(s.hex) < HUE_RULE.minSaturation) return "n/a: grey";
  const gap = Math.min(hueGap(s.hex, TEAM.ally), hueGap(s.hex, TEAM.foe));
  if (gap >= HUE_RULE.minGapDeg) return "passes";
  const why = HUE_EXCEPTIONS[kind];
  if (why) return `exception: ${why}`;
  throw new Error(
    `${kind} (${s.hex}) is ${gap.toFixed(0)}° from a team colour under a loud material`,
  );
}

// ------------------------------------------------------------------ the SVG

let ids = 0;
/**
 * One dome (a sphere seen from the game's camera) of radius `r` at (cx, cy):
 * outline, fill, rim and, for emissive materials, the glow under it.
 * @param {MaterialShading} m
 * @param {string} tone
 * @param {number} cx
 * @param {number} cy
 * @param {number} r
 * @param {number} outlinePx
 * @param {string[]} defs
 * @param {{ emissive?: number }} [opt]
 */
function dome(m, tone, cx, cy, r, outlinePx, defs, opt = {}) {
  const emissive = opt.emissive ?? m.emissive;
  const id = `g${ids++}`;
  const fx = 0.5 + 0.32 * LIGHT.x;
  const fy = 0.5 + 0.32 * LIGHT.y;
  defs.push(
    `<radialGradient id="${id}" cx="${fx}" cy="${fy}" r="0.78">${stops(m, tone, emissive)
      .map((s) => `<stop offset="${s.offset}" stop-color="${s.colour}"/>`)
      .join("")}</radialGradient>`,
  );
  const parts = [];
  if (emissive > 0) {
    const gid = `${id}h`;
    const a = (SHADOWS.glowAlpha * emissive).toFixed(3);
    defs.push(
      `<radialGradient id="${gid}"><stop offset="${(1 / (1 + SHADOWS.glowRadius)).toFixed(3)}" stop-color="${tone}" stop-opacity="${a}"/><stop offset="1" stop-color="${tone}" stop-opacity="0"/></radialGradient>`,
    );
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${r * (1 + SHADOWS.glowRadius)}" fill="url(#${gid})"/>`,
    );
  }
  if (outlinePx > 0) {
    parts.push(
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="${outlinePx * 2}"/>`,
    );
  }
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id})"/>`);
  if (m.rim > 0) {
    // A thin arc of `light` on the lit contour, inside the outline, never over it.
    const w = Math.max(0.6, r * 0.12);
    const rr = r - w / 2 - outlinePx * 0.25;
    const a0 = Math.atan2(LIGHT.y, LIGHT.x) - (55 * Math.PI) / 180;
    const a1 = Math.atan2(LIGHT.y, LIGHT.x) + (55 * Math.PI) / 180;
    const p = (/** @type {number} */ a) =>
      `${(cx + rr * Math.cos(a)).toFixed(2)} ${(cy + rr * Math.sin(a)).toFixed(2)}`;
    parts.push(
      `<path d="M ${p(a0)} A ${rr.toFixed(2)} ${rr.toFixed(2)} 0 0 1 ${p(a1)}" fill="none" stroke="${LIGHT_TONE}" stroke-opacity="${m.rim}" stroke-width="${w.toFixed(2)}" stroke-linecap="round"/>`,
    );
  }
  return parts.join("");
}

/**
 * One upright cylinder (a limb or a torso band) of radius `r`, height `h`,
 * standing on (cx, bottomY): the light runs across it, not around it.
 * @param {MaterialShading} m
 * @param {string} tone
 * @param {number} cx
 * @param {number} bottomY
 * @param {number} r
 * @param {number} h
 * @param {number} outlinePx
 * @param {string[]} defs
 */
function cylinder(m, tone, cx, bottomY, r, h, outlinePx, defs) {
  const id = `g${ids++}`;
  const x1 = 0.5 + 0.5 * LIGHT.x;
  const x2 = 0.5 - 0.5 * LIGHT.x;
  defs.push(
    `<linearGradient id="${id}" x1="${x1}" y1="0" x2="${x2}" y2="0">${stops(m, tone)
      .map((s) => `<stop offset="${s.offset}" stop-color="${s.colour}"/>`)
      .join("")}</linearGradient>`,
  );
  const top = bottomY - h;
  const capRy = r * 0.42;
  const d = `M ${cx - r} ${top} L ${cx - r} ${bottomY} A ${r} ${capRy} 0 0 0 ${cx + r} ${bottomY} L ${cx + r} ${top} A ${r} ${capRy} 0 0 0 ${cx - r} ${top} Z`;
  const parts = [];
  if (outlinePx > 0)
    parts.push(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${outlinePx * 2}"/>`);
  parts.push(`<path d="${d}" fill="url(#${id})"/>`);
  // The cap faces the sun: lit, flat, seamed.
  parts.push(
    `<ellipse cx="${cx}" cy="${top}" rx="${r}" ry="${capRy}" fill="${tint(tone, Math.min(m.lit, 1.2))}" stroke="${INK}" stroke-opacity="0.3" stroke-width="${Math.max(0.6, outlinePx * 0.3)}"/>`,
  );
  if (m.rim > 0) {
    const w = Math.max(0.6, r * 0.12);
    const x = cx + LIGHT.x * (r - w / 2 - outlinePx * 0.25);
    parts.push(
      `<line x1="${x}" y1="${top + capRy + w}" x2="${x}" y2="${bottomY - w}" stroke="${LIGHT_TONE}" stroke-opacity="${m.rim}" stroke-width="${w.toFixed(2)}" stroke-linecap="round"/>`,
    );
  }
  return parts.join("");
}

/** @type {MaterialKind[]} */
const ORDER = ["cloth", "leather", "metal", "skin", "wood", "flat", "gold", "bone", "magic"];

/** Px per body radius on screen at the default zoom, and the dome's radius in body radii. */
const GAME_PX = 14;
const DOME_R = 0.6;
const BIG = 3;

/**
 * The sheet. Rows: dome and cylinder at 3x; dome at game zoom on the light
 * and the dark floor; tone strip (dark, base, lit). Then the team row.
 * @param {string} out
 */
function sheet(out) {
  const cell = 76;
  const left = 96;
  const W = left + cell * ORDER.length + 8;
  /** @type {readonly [number, number, number, number, number]} */
  const rowH = [120, 120, 44, 44, 24];
  const top = 36;
  const teamTop = top + rowH.reduce((a, b) => a + b, 0) + 30;
  const H = teamTop + 44 * 2 + 30;
  /** @type {string[]} */
  const defs = [];
  /** @type {string[]} */
  const body = [`<rect width="${W}" height="${H}" fill="#1a1d20"/>`];
  const label = (
    /** @type {number} */ x,
    /** @type {number} */ y,
    /** @type {string} */ s,
    anchor = "middle",
    size = 10,
  ) =>
    `<text x="${x}" y="${y}" font-family="DejaVu Sans, sans-serif" font-size="${size}" fill="#c8c8c8" text-anchor="${anchor}">${s}</text>`;
  const rowY = (/** @type {number} */ i) => top + rowH.slice(0, i).reduce((a, b) => a + b, 0);
  for (const [i, name] of [
    "dome 3×",
    "cylinder 3×",
    "game, light",
    "game, dark",
    "dark · base · lit",
  ].entries()) {
    body.push(label(left - 6, rowY(i) + rowH[i] / 2 + 4, name, "end", 9));
  }
  body.push(
    label(
      left + (cell * ORDER.length) / 2,
      12,
      `light from ${LIGHT_AZIMUTH_DEG}°  ·  outline 2 bake px  ·  domes r = ${DOME_R} body radius`,
      "middle",
      9,
    ),
  );
  for (const [c, kind] of ORDER.entries()) {
    const m = MATERIALS[kind];
    const tone = SWATCH[kind].hex;
    const cx = left + cell * c + cell / 2;
    body.push(label(cx, top - 6, kind));
    // 3x rows: a game px is 3 px, the outline is 2 bake px = 1.33 game px.
    const rBig = DOME_R * GAME_PX * BIG;
    const oBig = (2 / 1.5) * BIG * 0.5;
    body.push(dome(m, tone, cx, rowY(0) + rowH[0] / 2, rBig, oBig, defs));
    body.push(cylinder(m, tone, cx, rowY(1) + rowH[1] - 14, rBig * 0.55, rowH[1] - 32, oBig, defs));
    // Game-zoom rows on the two floors.
    for (const [j, floor] of [FLOOR.light, FLOOR.dark].entries()) {
      const y = rowY(2 + j);
      body.push(
        `<rect x="${left + cell * c}" y="${y}" width="${cell}" height="${rowH[2]}" fill="${floor}"/>`,
      );
      const r = DOME_R * GAME_PX;
      body.push(dome(m, tone, cx - 16, y + rowH[2] / 2, r, (2 / 1.5) * 0.5, defs));
      body.push(
        cylinder(m, tone, cx + 14, y + rowH[2] / 2 + r, r * 0.55, r * 1.9, (2 / 1.5) * 0.5, defs),
      );
    }
    // Tone strip.
    const y = rowY(4) + 4;
    const sw = (cell - 8) / 3;
    for (const [j, k] of [m.dark, 1, m.lit].entries()) {
      body.push(
        `<rect x="${left + cell * c + 4 + sw * j}" y="${y}" width="${sw}" height="14" fill="${tint(tone, k)}"/>`,
      );
    }
  }
  // Team row: cloth in both team colours beside the four materials that could compete with them.
  body.push(
    label(
      left - 6,
      teamTop - 6,
      "team slot: ally, foe cloth · metal, gold, bone, magic (a, b pulse)",
      "start",
      9,
    ),
  );
  /** @type {Array<{ m: MaterialShading; tone: string; emissive?: number }>} */
  const teamRow = [
    { m: MATERIALS.cloth, tone: TEAM.ally },
    { m: MATERIALS.cloth, tone: TEAM.foe },
    { m: MATERIALS.metal, tone: SWATCH.metal.hex },
    { m: MATERIALS.gold, tone: SWATCH.gold.hex },
    { m: MATERIALS.bone, tone: SWATCH.bone.hex },
    { m: MATERIALS.magic, tone: SWATCH.magic.hex, emissive: MAGIC_PULSE["breath-a"] },
    { m: MATERIALS.magic, tone: SWATCH.magic.hex, emissive: MAGIC_PULSE["breath-b"] },
  ];
  for (const [j, floor] of [FLOOR.light, FLOOR.dark].entries()) {
    const y = teamTop + 44 * j;
    body.push(
      `<rect x="${left}" y="${y}" width="${cell * ORDER.length}" height="44" fill="${floor}"/>`,
    );
    for (const [i, s] of teamRow.entries()) {
      const cx = left + 40 + i * 60;
      const r = DOME_R * GAME_PX;
      body.push(dome(s.m, s.tone, cx, y + 22, r, (2 / 1.5) * 0.5, defs, { emissive: s.emissive }));
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs.join("")}</defs>${body.join("")}</svg>`;
  mkdirSync(out, { recursive: true });
  const base = join(out, "swatches");
  writeFileSync(`${base}.svg`, svg);
  execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`], { stdio: "ignore" });
  rmSync(`${base}.svg`);
  execFileSync(
    "magick",
    [`${base}.png`, "-strip", "-define", "png:compression-level=9", `${base}.png`],
    {
      stdio: "ignore",
    },
  );
  return `${base}.png`;
}

// ---------------------------------------------------------------- the table

function table() {
  const f = (/** @type {number} */ n) => String(n);
  const lines = [
    "| Material | `lit` | `dark` | `highlight` at / width / gain | `rim` | `emissive` |",
    "| -------- | ----: | -----: | ----------------------------- | ----: | ---------: |",
  ];
  for (const kind of ORDER) {
    const m = MATERIALS[kind];
    const h = m.highlight
      ? `${f(m.highlight.at)} / ${f(m.highlight.width)} / ${f(m.highlight.gain)}`
      : "none";
    lines.push(`| ${kind} | ${f(m.lit)} | ${f(m.dark)} | ${h} | ${f(m.rim)} | ${f(m.emissive)} |`);
  }
  lines.push(
    "",
    "| Material | Tone | Swatch | Dark | Lit | Sat. | Hue gap ally / foe | Rule |",
    "| -------- | ---- | ------ | ---- | --- | ---: | ------------------ | ---- |",
  );
  for (const kind of ORDER) {
    const m = MATERIALS[kind];
    const s = SWATCH[kind];
    const check = hueCheck(kind);
    const gap =
      check === "n/a: ink"
        ? "—"
        : `${hueGap(s.hex, TEAM.ally).toFixed(0)}° / ${hueGap(s.hex, TEAM.foe).toFixed(0)}°`;
    lines.push(
      `| ${kind} | \`${s.tone}\` | \`${s.hex}\` | \`${tint(s.hex, m.dark)}\` | \`${tint(s.hex, m.lit)}\` | ${saturation(s.hex).toFixed(2)} | ${gap} | ${check} |`,
    );
  }
  return lines.join("\n");
}

// --------------------------------------------------------------------- main

const { values } = parseArgs({
  options: { table: { type: "boolean", default: false } },
  allowPositionals: true,
});
if (values.table) {
  console.log(table());
} else {
  const file = sheet(process.argv[2] ?? "docs/art/character-2/materials");
  console.log(`${file}: ${(statSync(file).size / 1024).toFixed(1)} KB`);
}
