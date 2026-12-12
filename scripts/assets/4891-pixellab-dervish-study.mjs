// Step 1 of #4891: the current Dervish, standing, in the 9 baked headings,
// drawn by the game's own stackLayers (the atlas's bake path, stack-atlas.ts).
//
//   node scripts/assets/4891-pixellab-dervish-study.mjs [profession]
//
// Writes docs/art/4891-pixellab-dervish/template-<profession>-<team>-<bucket>.png (one
// 44x75 frame at scale 1.5, feet at y=63) and template-<profession>-<team>.png (the 9 in
// a row). The profession is a ProfessionId; the default is dervish.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

import "./ts-resolve.mjs";

const { STACK_OUTLINE, STACK_BAKED_HEADINGS, bucketFacing, stackLayers, stackSlices, stackTones } =
  await import("../../apps/web/src/render/sprite-stack.ts");
const { accentOf, outfitOf } = await import("../../apps/web/src/render/profession-outfits.ts");
const { AVERAGE_BODY } = await import("../../apps/web/src/render/figure-body.ts");

const profession = process.argv[2] ?? "dervish";
const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const dir = join(root, "docs", "art", "4891-pixellab-dervish");
mkdirSync(dir, { recursive: true });

const W = 44;
const H = 75;
const FEET_Y = 63;
const R = 14 * 1.5;
const TEAMS = { ally: 0x59c2ff, foe: 0xff7b72 };
const hex = (/** @type {number} */ n) => `#${n.toString(16).padStart(6, "0")}`;

const outfit = outfitOf(profession);
const accent = accentOf(undefined);

/**
 * @param {number} body
 * @param {number} bucket
 * @param {number} ox
 */
function frameSvg(body, bucket, ox) {
  const layers = stackLayers(
    stackSlices("stand", outfit, accent, AVERAGE_BODY, false, true),
    bucketFacing(bucket),
    R,
    stackTones(body, undefined, outfit, accent),
    AVERAGE_BODY.height,
  );
  const d = (/** @type {{ points: { x: number, y: number }[] }} */ l) =>
    `M${l.points.map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join("L")}Z`;
  return (
    `<g transform="translate(${String(ox + W / 2)} ${String(FEET_Y)})">` +
    `<path d="${layers.map(d).join("")}" fill="${hex(STACK_OUTLINE)}" stroke="${hex(STACK_OUTLINE)}" stroke-width="1" stroke-linejoin="round"/>` +
    layers.map((l) => `<path d="${d(l)}" fill="${hex(l.colour)}"/>`).join("") +
    `</g>`
  );
}

/**
 * @param {string} svg
 * @param {number} w
 * @param {number} h
 * @param {string} file
 * @param {number} zoom
 */
function png(svg, w, h, file, zoom) {
  const s = join(dir, "_t.svg");
  writeFileSync(
    s,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(w)}" height="${String(h)}" viewBox="0 0 ${String(w)} ${String(h)}">${svg}</svg>`,
  );
  const r = spawnSync("inkscape", [
    s,
    "-o",
    file,
    "-w",
    String(w * zoom),
    "--export-background-opacity=0",
  ]);
  if (r.status !== 0) throw new Error(String(r.stderr));
}

for (const [team, body] of Object.entries(TEAMS)) {
  STACK_BAKED_HEADINGS.forEach((/** @type {number} */ b) => {
    if (b === 4)
      png(
        frameSvg(body, b, 0),
        W,
        H,
        join(dir, `template-${profession}-${team}-${String(b)}.png`),
        1,
      );
  });
  png(
    STACK_BAKED_HEADINGS.map((/** @type {number} */ b, /** @type {number} */ i) =>
      frameSvg(body, b, i * W),
    ).join(""),
    W * STACK_BAKED_HEADINGS.length,
    H,
    join(dir, `template-${profession}-${team}.png`),
    1,
  );
}
console.log("buckets", STACK_BAKED_HEADINGS.join(","));
