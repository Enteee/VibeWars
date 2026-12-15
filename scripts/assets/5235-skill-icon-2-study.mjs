// Study (#5235): can the skill icons reach the Character 2.0 / Map 2.0 bar
// (code-drawn, lit from the north-west, layered) without losing what the
// composed system gives us? Four variants of the same 26 skills:
//
//   A  today's icon, the committed SVG, untouched
//   B  lit layers: the same plate, glyph and modifier, each given form under
//      the 315° sun (bevel, gradient, hard cast shadow)
//   C  2.5D glyph: the plate is a slab (lit top, bright lip, darker front
//      face) and the glyph a small extruded object on it, shadow south-east
//   D  illustrated: one richer hand-drawn look on four skills, to price it
//
//   company heavy node scripts/assets/5235-skill-icon-2-study.mjs
//
// Writes docs/art/skill-icon-2/*.png and prints the byte table study.md
// quotes. Reads icon-kit, glyph-table and skill-icon-table read-only;
// changes no shipped icon and nothing under apps/ or packages/.
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import {
  BG,
  C,
  DEUT,
  FONT,
  ILLUSTRATED,
  PROT,
  SET,
  barPng,
  icon,
  iconsDir,
  label,
  magick,
  outDir,
  place,
  publish,
  render,
  sheet,
  tmp,
  variantA,
  variantB,
  variantC,
} from "./skill-icon-2-study-lib.mjs";

const VARIANTS = /** @type {const} */ ([
  ["a", "A · today", (/** @type {string} */ id) => variantA(id)],
  ["b", "B · lit layers", variantB],
  ["c", "C · 2.5D glyph", variantC],
  [
    "d",
    "D · illustrated (4)",
    (/** @type {string} */ id, /** @type {string} */ u) => ILLUSTRATED[id]?.(u),
  ],
]);

// variants.png: the set at 48 px, two half-columns, A B C D.
{
  const half = 13;
  const cell = 48;
  const gap = 6;
  const labelW = 150;
  const colW = labelW + 4 * (cell + gap) + 8;
  const top = 22;
  const rowH = cell + gap;
  let body = "";
  SET.forEach((s, i) => {
    const col = Math.floor(i / half);
    const row = i % half;
    const x0 = 8 + col * colW;
    const y = top + row * rowH;
    body += `<text x="${String(x0)}" y="${String(y + cell / 2 + 4)}" font-size="11" ${FONT}>${label(s.id)}</text>`;
    VARIANTS.forEach(([, , draw], v) => {
      body += place(x0 + labelW + v * (cell + gap), y, cell, icon(draw, s.id));
    });
  });
  for (const col of [0, 1]) {
    VARIANTS.forEach(([k], v) => {
      body += `<text x="${String(8 + col * colW + labelW + v * (cell + gap) + cell / 2)}" y="14" text-anchor="middle" font-size="11" font-weight="bold" ${FONT}>${k.toUpperCase()}</text>`;
    });
  }
  const w = 2 * colW + 8;
  const h = top + half * rowH + 4;
  publish(render("variants", sheet(w, h, body), w), "variants.png");
}

// sizes.png: every variant at 24 px and 16 px, real size, in one row each.
{
  const labelW = 116; // 116 + 26 · 26 + 8 = 800, the sheet cap
  const pitch24 = 24 + 2;
  const pitch16 = 16 + 2;
  let y = 6;
  let body = "";
  for (const [, title, draw] of VARIANTS) {
    body += `<text x="8" y="${String(y + 17)}" font-size="11" ${FONT}>${title}</text>`;
    SET.forEach((s, i) => {
      body += place(labelW + i * pitch24, y, 24, icon(draw, s.id));
    });
    y += pitch24 + 2;
    SET.forEach((s, i) => {
      body += place(labelW + i * pitch16, y, 16, icon(draw, s.id));
    });
    y += pitch16 + 8;
  }
  const w = labelW + SET.length * pitch24 + 8;
  publish(render("sizes", sheet(w, y, body), w), "sizes.png");
}

// zoom-<v>.png: 24 px and 16 px grids rendered at 1× and blown up 4× with
// no filtering, so what is shown is the real raster.
for (const [k, title, draw] of VARIANTS) {
  const ids = k === "d" ? SET.filter((s) => ILLUSTRATED[s.id] !== undefined) : SET;
  const cols = 7;
  const grid = (/** @type {number} */ s, /** @type {number} */ pitch) => {
    const rows = Math.ceil(ids.length / cols);
    let body = "";
    ids.forEach((sk, i) => {
      body += place(1 + (i % cols) * pitch, 1 + Math.floor(i / cols) * pitch, s, icon(draw, sk.id));
    });
    const w = cols * pitch + 2;
    const h = rows * pitch + 2;
    return render(`zoom-${k}-${String(s)}`, sheet(w, h, body), w);
  };
  const g24 = grid(24, 26);
  const g16 = grid(16, 18);
  const big24 = join(tmp, `zoom-${k}-24x4.png`);
  const big16 = join(tmp, `zoom-${k}-16x4.png`);
  magick([g24, "-filter", "point", "-resize", "400%", big24]);
  magick([g16, "-filter", "point", "-resize", "400%", big16]);
  const out = join(tmp, `zoom-${k}.png`);
  magick([
    "-background",
    BG,
    "-fill",
    C.inkDim,
    "-font",
    "DejaVu-Sans",
    "-pointsize",
    "14",
    `label:${title} · 24 px at 4×`,
    big24,
    `label:${title} · 16 px at 4×`,
    big16,
    "-gravity",
    "west",
    "-append",
    out,
  ]);
  publish(out, `zoom-${k}.png`);
}

{
  const rows = VARIANTS.filter(([k]) => k !== "d").map(([k, title, draw]) =>
    barPng(title, draw, `bar-${k}`),
  );
  // D has four icons only: the bar shows them in the first four slots, A in the rest.
  rows.push(
    barPng("D · illustrated (4) + A", (id, u) => ILLUSTRATED[id]?.(u) ?? variantA(id), "bar-d"),
  );
  const out = join(tmp, "bar.png");
  magick([...rows, "-append", out]);
  publish(out, "bar.png");

  /** @type {string[]} */
  const cb = [];
  VARIANTS.filter(([k]) => k !== "d").forEach(([k, title, draw]) => {
    for (const [sim, m] of /** @type {const} */ ([
      ["deuteranopia", DEUT],
      ["protanopia", PROT],
    ])) {
      const src = barPng(`${title} · ${sim}`, draw, `cb-${k}-${sim}`);
      const dst = join(tmp, `cb-${k}-${sim}-m.png`);
      magick([src, "-color-matrix", m, dst]);
      cb.push(dst);
    }
  });
  const out2 = join(tmp, "colour-blind.png");
  magick([...cb, "-append", out2]);
  publish(out2, "colour-blind.png");
}

// ---------------------------------------------------------------------------
// Bytes: each variant's SVG for the set, raw and gzipped, extrapolated to the
// 1237 committed icons; A is the committed files themselves.
// ---------------------------------------------------------------------------
{
  const total = 1237;
  const wrap = (/** @type {string} */ body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">${body}</svg>\n`;
  console.log(
    "| Variant | set raw | set gzip | per icon raw | per icon gzip | ×1237 raw | ×1237 gzip |",
  );
  console.log("| --- | --- | --- | --- | --- | --- | --- |");
  for (const [k, title, draw] of VARIANTS) {
    const ids = k === "d" ? SET.filter((s) => ILLUSTRATED[s.id] !== undefined) : SET;
    let raw = 0;
    let gz = 0;
    for (const s of ids) {
      const svg =
        k === "a"
          ? readFileSync(join(iconsDir, "skill", `${s.id}.svg`))
          : Buffer.from(wrap(icon(draw, s.id) ?? ""));
      raw += svg.length;
      gz += gzipSync(svg, { level: 9 }).length;
    }
    const n = ids.length;
    const kb = (/** @type {number} */ b) => `${(b / 1024).toFixed(1)} KB`;
    console.log(
      `| ${title} | ${kb(raw)} | ${kb(gz)} | ${String(Math.round(raw / n))} B | ${String(Math.round(gz / n))} B | ${kb((raw / n) * total)} | ${kb((gz / n) * total)} |`,
    );
  }
}

rmSync(tmp, { recursive: true, force: true });
console.log(`wrote ${outDir}`);
