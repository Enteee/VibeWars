#!/usr/bin/env node
// The Map 2.0 material swatch sheet (#4927, epic #4915 §8.1), drawn from the
// library itself so it can never drift from the code:
//
//   node scripts/assets/4927-materials-sheet.mjs            # docs/art/map-2/materials-sheet.png
//   node scripts/assets/4927-materials-sheet.mjs --table    # the doc's tables, as markdown, on stdout
//
// One swatch per material, grouped by family: its body dealt in its
// secondary shades with the lit north-west and shaded south-east edge, its
// seam, its face below, then its tones in a strip, then its luminance
// spread. Then one row per biome and per Ascent act: what each is built of.
//
// Needs inkscape (svg -> png) and imagemagick (colour squeeze). Loads the
// TypeScript library straight into Node (type stripping), through
// ts-resolve.mjs, which maps the sources' `./x.js` imports onto `./x.ts`.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

// First: a static import of the library would be linked before the hook is registered.
import "./ts-resolve.mjs";

/** @typedef {import("../../apps/web/src/render/environment/materials/material.ts").Material} Material */
/** @typedef {import("../../apps/web/src/render/environment/materials/biomes.ts").BiomeDefinition} BiomeDefinition */
/** @typedef {import("../../apps/web/src/render/environment/materials/library.ts").MaterialId} MaterialId */

const { MATERIALS } =
  /** @type {typeof import("../../apps/web/src/render/environment/materials/library.ts")} */ (
    await import("../../apps/web/src/render/environment/materials/library.ts")
  );
const { BIOME_DEFINITIONS, ACT_DEFINITIONS } =
  /** @type {typeof import("../../apps/web/src/render/environment/materials/biomes.ts")} */ (
    await import("../../apps/web/src/render/environment/materials/biomes.ts")
  );

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

const { values: opts } = parseArgs({
  options: {
    out: { type: "string", default: join(ROOT, "docs", "art", "map-2") },
    table: { type: "boolean", default: false },
  },
});

const FAMILIES = ["stone", "dirt", "grass", "water", "lava", "wood", "snow"];
/** The biome's slots the sheet shows, and the look each is read from. */
/** @type {ReadonlyArray<[string, (b: Partial<BiomeDefinition>) => MaterialId | undefined]>} */
const SLOTS = [
  ["ground", (b) => b.ground],
  ["wall", (b) => b.wall],
  ["deck", (b) => b.deck?.platform],
  ["stairs", (b) => b.stair?.stairs],
  ["dirt paving", (b) => b.paving?.dirt],
  ["plank", (b) => b.deck?.["bridge-plank"]],
  ["log", (b) => b.deck?.["bridge-log"]],
  ["drift", (b) => b.deck?.drift],
];

// ---------------------------------------------------------------- tones

/** @param {number} tone */
const hex = (tone) => `#${tone.toString(16).padStart(6, "0")}`;
/** Rec. 709 luma of an sRGB tone, 0..1: the sheet's luminance. */
const luma = (tone) =>
  (0.2126 * ((tone >> 16) & 0xff) + 0.7152 * ((tone >> 8) & 0xff) + 0.0722 * (tone & 0xff)) / 255;
/**
 * Joins a template with its values, numbers included: this file writes SVG
 * and markdown, never code.
 * @param {TemplateStringsArray} s
 * @param {...(string | number)} v
 */
const T = (s, ...v) =>
  s.reduce((acc, str, i) => acc + str + (i < v.length ? String(v[i]) : ""), "");
/** @param {number} n */
const f = (n) => (Math.round(n * 100) / 100).toString();

/**
 * The luminance spread of what lies under a character: a material's body
 * tones, base and secondary. Highlight, shadow and seam are marks, never
 * areas, and are reported apart.
 * @param {Material} m
 */
const spread = (m) => {
  const body = [m.base, ...m.secondary].map(luma);
  return Math.max(...body) - Math.min(...body);
};

// ---------------------------------------------------------------- the swatch

const CARD_W = 104;
const CARD_H = 124;
const SWATCH = 72;

/**
 * One material: its body as pieces in its dealt shades, the north-west edge
 * lit and the south-east shaded by its edge shares, seams between, its face
 * under the body, then its tone strip and its numbers.
 * @param {string} id
 * @param {Material} m
 * @param {number} x
 * @param {number} y
 */
function swatch(id, m, x, y) {
  const s = SWATCH;
  const parts = [
    T`<clipPath id="c-${id}"><rect x="${x}" y="${y}" width="${s}" height="${s}"/></clipPath><g clip-path="url(#c-${id})">`,
  ];
  let seed = 7;
  for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) >>> 0;
  let n = seed;
  const rnd = () => ((n = (n * 1103515245 + 12345) >>> 0) % 10000) / 10000;
  const soft = m.pattern === "patches" || m.pattern === "trodden" || m.pattern === "ripples";
  if (soft) {
    // A cover: its base, then soft patches of its other shades, no seam, and
    // one lit and one shaded edge along the whole swatch, as faint as its edge says.
    parts.push(T`<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${hex(m.base)}"/>`);
    for (let i = 0; i < 7; i++) {
      const tone = m.secondary[(i + 1) % m.secondary.length] ?? m.base;
      const cx = x + 6 + rnd() * (s - 12);
      const cy = y + 6 + rnd() * (s - 12);
      const rx = (8 + rnd() * 12) * m.detailScale;
      const ry = m.pattern === "ripples" ? 2 + rnd() * 2 : (6 + rnd() * 8) * m.detailScale;
      parts.push(
        T`<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${hex(tone)}" fill-opacity="0.85"/>`,
      );
    }
    const w = Math.max(1, m.edge.width * 1.5);
    parts.push(
      T`<path d="M${x} ${y + s} L${x} ${y} L${x + s} ${y} L${f(x + s - w)} ${f(y + w)} L${f(x + w)} ${f(y + w)} L${f(x + w)} ${f(y + s - w)} Z" fill="${hex(m.highlight)}" fill-opacity="${f(m.edge.lit)}"/>`,
      T`<path d="M${x + s} ${y} L${x + s} ${y + s} L${x} ${y + s} L${f(x + w)} ${f(y + s - w)} L${f(x + s - w)} ${f(y + s - w)} L${f(x + s - w)} ${f(y + w)} Z" fill="${hex(m.shadow)}" fill-opacity="${f(m.edge.shade)}"/>`,
    );
  } else {
    // Pieces: slabs, courses or logs dealt in the secondary shades, seams `width` wide between.
    parts.push(T`<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${hex(m.seam)}"/>`);
    const cols = m.pattern === "logs" ? 1 : 3;
    const rows = m.pattern === "logs" ? 4 : 3;
    const gap = m.edge.width;
    const pw = (s - gap * (cols + 1)) / cols;
    const ph = (s - gap * (rows + 1)) / rows;
    let k = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tone = m.secondary[(k * 7 + r) % m.secondary.length] ?? m.base;
        k++;
        const px = x + gap + c * (pw + gap);
        const py = y + gap + r * (ph + gap);
        parts.push(
          T`<rect x="${f(px)}" y="${f(py)}" width="${f(pw)}" height="${f(ph)}" fill="${hex(tone)}"/>`,
        );
        // Edge treatment: lit north-west, shaded south-east.
        const w = Math.max(1, m.edge.width * 1.5);
        parts.push(
          T`<path d="M${f(px)} ${f(py + ph)} L${f(px)} ${f(py)} L${f(px + pw)} ${f(py)} L${f(px + pw - w)} ${f(py + w)} L${f(px + w)} ${f(py + w)} L${f(px + w)} ${f(py + ph - w)} Z" fill="${hex(m.highlight)}" fill-opacity="${f(m.edge.lit)}"/>`,
          T`<path d="M${f(px + pw)} ${f(py)} L${f(px + pw)} ${f(py + ph)} L${f(px)} ${f(py + ph)} L${f(px + w)} ${f(py + ph - w)} L${f(px + pw - w)} ${f(py + ph - w)} L${f(px + pw - w)} ${f(py + w)} Z" fill="${hex(m.shadow)}" fill-opacity="${f(m.edge.shade)}"/>`,
        );
      }
    }
  }
  // Roughness: a few mottles, lighter and darker, sized by detailScale.
  for (let i = 0; i < 9; i++) {
    const mx = x + 4 + rnd() * (s - 8);
    const my = y + 4 + rnd() * (s - 8);
    const r = (1.5 + rnd() * 2) * m.detailScale;
    const dark = rnd() < 0.5;
    parts.push(
      T`<circle cx="${f(mx)}" cy="${f(my)}" r="${f(r)}" fill="${hex(dark ? m.shadow : m.highlight)}" fill-opacity="${f(m.roughness * 4)}"/>`,
    );
  }
  // Wear: cracks as hairlines, chips as a notch, specks as small highlights.
  for (let i = 0; i < Math.round(m.wear.cracks * 4); i++) {
    const cx = x + 8 + rnd() * (s - 16);
    const cy = y + 8 + rnd() * (s - 16);
    parts.push(
      T`<path d="M${f(cx)} ${f(cy)} l${f(rnd() * 10 - 5)} ${f(rnd() * 10 + 2)} l${f(rnd() * 8 - 4)} ${f(rnd() * 8 + 2)}" stroke="${hex(m.seam)}" stroke-width="0.8" fill="none"/>`,
    );
  }
  for (let i = 0; i < Math.round(m.wear.specks * 5); i++) {
    const cx = x + 3 + rnd() * (s - 6);
    const cy = y + 3 + rnd() * (s - 6);
    parts.push(
      T`<rect x="${f(cx)}" y="${f(cy)}" width="1.4" height="1.4" fill="${hex(m.highlight)}" fill-opacity="${f(0.4 + m.lighting.sheen * 0.6)}"/>`,
    );
  }
  if (m.wear.moss > 0) {
    for (let i = 0; i < Math.round(m.wear.moss * 4); i++) {
      const cx = x + 6 + rnd() * (s - 12);
      const cy = y + 6 + rnd() * (s - 12);
      parts.push(
        T`<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(1.5 + rnd() * 1.5)}" fill="#5c6a36" fill-opacity="0.7"/>`,
      );
    }
  }
  parts.push("</g>");
  // The face: the raised plane's side under the body, darkening to its foot.
  const faceH = m.lighting.rise > 0 ? 10 : 4;
  parts.push(
    T`<rect x="${x}" y="${y + s}" width="${s}" height="${faceH}" fill="${hex(m.face)}"/>`,
    T`<rect x="${x}" y="${y + s + faceH - 3}" width="${s}" height="3" fill="#080b10" fill-opacity="0.5"/>`,
  );
  // The tone strip: base, highlight, shadow, seam, face.
  const strip = [m.base, m.highlight, m.shadow, m.seam, m.face];
  const sw = s / strip.length;
  strip.forEach((tone, i) =>
    parts.push(
      T`<rect x="${f(x + i * sw)}" y="${y + s + 12}" width="${f(sw)}" height="8" fill="${hex(tone)}"/>`,
    ),
  );
  parts.push(
    T`<text x="${x}" y="${y + s + 31}" font-size="7.5" fill="#d8dcd0">${id}</text>`,
    T`<text x="${x}" y="${y + s + 40}" font-size="6.5" fill="#8d937f">${m.pattern} · Δ${spread(m).toFixed(2)} · r${m.roughness}</text>`,
  );
  return parts.join("");
}

// ---------------------------------------------------------------- the sheet

/** @param {string} text */
const esc = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

function sheet() {
  const COLS = 8;
  const PAD = 16;
  const body = [];
  let y = PAD;
  body.push(
    T`<text x="${PAD}" y="${y + 12}" font-size="13" fill="#e8e6d8" font-weight="bold">Map 2.0 materials (#4927): ${Object.keys(MATERIALS).length} materials in 7 families, and the biomes as combinations of them</text>`,
    T`<text x="${PAD}" y="${y + 26}" font-size="8" fill="#8d937f">Each swatch: body in its dealt shades, lit NW / shaded SE edge, seams, face below; tones base · highlight · shadow · seam · face; Δ is the body's luminance spread (Rec. 709), r its roughness.</text>`,
  );
  y += 40;
  for (const family of FAMILIES) {
    const ms = Object.entries(MATERIALS).filter(([, m]) => m.family === family);
    body.push(
      T`<text x="${PAD}" y="${y + 10}" font-size="11" fill="#e8e6d8" font-weight="bold">${family}</text>`,
      T`<text x="${PAD + 60}" y="${y + 10}" font-size="8" fill="#8d937f">${ms.length} · max Δ ${Math.max(...ms.map(([, m]) => spread(m))).toFixed(2)}</text>`,
    );
    y += 18;
    ms.forEach(([id, m], i) => {
      const x = PAD + (i % COLS) * CARD_W;
      const yy = y + Math.floor(i / COLS) * CARD_H;
      body.push(swatch(id, m, x, yy));
    });
    y += Math.ceil(ms.length / COLS) * CARD_H + 8;
  }
  // The biomes and acts: a row each, a slot a column.
  const ROW = 34;
  const COLW = 90;
  const LABEL = 76;
  body.push(
    T`<text x="${PAD}" y="${y + 10}" font-size="11" fill="#e8e6d8" font-weight="bold">biomes as combinations</text>`,
  );
  y += 18;
  SLOTS.forEach(([name], i) =>
    body.push(
      T`<text x="${PAD + LABEL + i * COLW}" y="${y + 8}" font-size="7.5" fill="#8d937f">${name}</text>`,
    ),
  );
  y += 12;
  const rows = [
    ...Object.entries(BIOME_DEFINITIONS).map(([id, b]) => [id, b]),
    ...Object.entries(ACT_DEFINITIONS).map(([id, a]) => [T`act: ${id}`, a]),
  ];
  for (const [id, def] of rows) {
    body.push(
      T`<text x="${PAD}" y="${y + 20}" font-size="8.5" fill="#d8dcd0" font-weight="bold">${id}</text>`,
    );
    SLOTS.forEach(([, pick], i) => {
      const mid = pick(def);
      if (!mid) return;
      const m = MATERIALS[mid];
      const x = PAD + LABEL + i * COLW;
      body.push(
        T`<rect x="${x}" y="${y + 2}" width="${COLW - 8}" height="20" fill="${hex(m.base)}"/>`,
        T`<rect x="${x}" y="${y + 2}" width="${COLW - 8}" height="2" fill="${hex(m.highlight)}" fill-opacity="${f(m.edge.lit)}"/>`,
        T`<rect x="${x}" y="${y + 20}" width="${COLW - 8}" height="2" fill="${hex(m.shadow)}" fill-opacity="${f(m.edge.shade)}"/>`,
        T`<rect x="${x}" y="${y + 22}" width="${COLW - 8}" height="4" fill="${hex(m.face)}"/>`,
        T`<text x="${x}" y="${y + 32}" font-size="6.5" fill="#8d937f">${esc(mid)}</text>`,
      );
    });
    y += ROW;
  }
  y += PAD;
  const w = PAD * 2 + COLS * CARD_W;
  return T`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${y}" viewBox="0 0 ${w} ${y}" font-family="DejaVu Sans, sans-serif"><rect width="${w}" height="${y}" fill="#10151c"/>${body.join("")}</svg>`;
}

/**
 * @param {string} base path without extension
 * @param {string} svg
 */
function render(base, svg) {
  writeFileSync(T`${base}.svg`, svg);
  execFileSync("inkscape", [T`${base}.svg`, "-o", T`${base}.png`], { stdio: "ignore" });
  execFileSync("magick", [
    T`${base}.png`,
    "-strip",
    "-colors",
    "255",
    "-define",
    "png:compression-level=9",
    T`${base}.png`,
  ]);
  rmSync(T`${base}.svg`);
  return statSync(T`${base}.png`).size;
}

// ---------------------------------------------------------------- the doc's tables

function tables() {
  const out = [];
  out.push("| Family | Materials | Patterns | Body Δ (max) | Roughness | Cracks | Specks |");
  out.push("| --- | --- | --- | --- | --- | --- | --- |");
  for (const family of FAMILIES) {
    const ms = Object.entries(MATERIALS).filter(([, m]) => m.family === family);
    const patterns = [...new Set(ms.map(([, m]) => m.pattern))].join(", ");
    /** @param {(m: Material) => number} pick */
    const range = (pick) => {
      const v = ms.map(([, m]) => pick(m));
      const lo = Math.min(...v);
      const hi = Math.max(...v);
      return lo === hi ? T`${lo}` : T`${lo}–${hi}`;
    };
    out.push(
      T`| ${family} | ${ms.length} | ${patterns} | ${Math.max(...ms.map(([, m]) => spread(m))).toFixed(2)} | ${range((m) => m.roughness)} | ${range((m) => m.wear.cracks)} | ${range((m) => m.wear.specks)} |`,
    );
  }
  out.push("");
  out.push(T`| Biome | ${SLOTS.map(([n]) => n).join(" | ")} |`);
  out.push(T`| --- |${SLOTS.map(() => " --- |").join("")}`);
  for (const [id, b] of Object.entries(BIOME_DEFINITIONS)) {
    out.push(T`| ${id} | ${SLOTS.map(([, pick]) => pick(b) ?? "").join(" | ")} |`);
  }
  out.push("");
  out.push("| Act | ground | wall |");
  out.push("| --- | --- | --- |");
  for (const [id, a] of Object.entries(ACT_DEFINITIONS))
    out.push(T`| ${id} | ${a.ground} | ${a.wall} |`);
  out.push("");
  const worst = Object.entries(MATERIALS)
    .map(([id, m]) => ({ id, s: spread(m) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 5);
  out.push(
    T`Widest body spreads: ${worst.map(({ id, s }) => T`${id} ${s.toFixed(3)}`).join(", ")}`,
  );
  return out.join("\n");
}

if (opts.table) {
  console.log(tables());
} else {
  mkdirSync(opts.out, { recursive: true });
  const base = join(opts.out, "materials-sheet");
  const size = render(base, sheet());
  console.log(T`${base}.png ${(size / 1024).toFixed(0)} KB`);
}
