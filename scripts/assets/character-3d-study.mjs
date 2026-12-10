#!/usr/bin/env node
// `node scripts/assets/character-3d-study.mjs [<out-dir>] [--frames]` (#4921):
// the PoC Dervish as low-poly 3D, built from its own CharacterDefinition
// (character-3d-study/rig.mjs), rendered offline by a software rasteriser
// (raster.mjs) through the game's camera and sun, as the frames the atlas
// bakes: 16 headings, stand, walk pair and cast, 62×88 at 21 px per body
// radius, ally and foe. Writes, by default to docs/art/character-2/3d-study/:
//
//   sheet.png       headings h0..h15 (rows, two blocks) by ally stand, walk-a,
//                   cast and foe stand, walk-a, cast (columns), at game size
//   four.png        front, three-quarter, side and back at 3×, ally and foe
//   silhouette.png  the same four, flat black, ally
//   floors.png      ally and foe, standing, walking, casting, on a light and
//                   a dark floor at 2× and at game size
//   compare.png     the vector PoC's four.png beside this one (ImageMagick)
//   frames/         with --frames, every atlas frame as its own PNG
//   study.json      the numbers: triangles, frames, bake ms per look
//
// Not part of CI, a study: nothing here is imported by apps/ or packages/.
// It needs no dependency: the TypeScript definition is loaded through the
// repo's own resolve hook (scripts/assets/ts-resolve.mjs), as the materials
// sheet is.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// First: a static import of the definition would be linked before the hook is registered.
import "./ts-resolve.mjs";

/** @typedef {import("./character-3d-study/raster.mjs").Raster} Raster */
/** @typedef {import("./character-3d-study/raster.mjs").Frame} Frame */
/** @typedef {import("./character-3d-study/raster.mjs").ShadingRule} ShadingRule */

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const args = process.argv.slice(2);
const out = resolve(
  args.find((a) => !a.startsWith("--")) ?? join(root, "docs/art/character-2/3d-study"),
);

const { RIG_POSES } =
  /** @type {typeof import("../../apps/web/src/render/character/components/rig.ts")} */ (
    await import("../../apps/web/src/render/character/components/rig.ts")
  );
const { DERVISH, DERVISH_TONES } =
  /** @type {typeof import("../../apps/web/src/render/character/definitions/dervish.ts")} */ (
    await import("../../apps/web/src/render/character/definitions/dervish.ts")
  );
/** The PoC's frame: feet where the atlas puts them (#4918). */
const POC_FRAME = DERVISH.bounds;
const { MATERIALS } =
  /** @type {typeof import("../../apps/web/src/render/character/materials/library.ts")} */ (
    await import("../../apps/web/src/render/character/materials/library.ts")
  );
const { FRIEND_COLOUR, FOE_COLOUR } =
  /** @type {typeof import("../../apps/web/src/render/colour-wheel.ts")} */ (
    await import("../../apps/web/src/render/colour-wheel.ts")
  );
const { buildDervish, materialTable } = await import("./character-3d-study/rig.mjs");
const { render } = await import("./character-3d-study/raster.mjs");
const { encodePng } = await import("./character-3d-study/png.mjs");

const SCALE = 21; // px per body radius, the PoC bake's
const HEADINGS = 16;
/** @type {Readonly<Record<string, number>>} */
const TEAMS = { ally: FRIEND_COLOUR, foe: FOE_COLOUR };
const TEAM_IDS = Object.keys(TEAMS);
/** @param {number} n */
const hex = (n) => `#${n.toString(16).padStart(6, "0")}`;
const materials = materialTable(DERVISH);
/** @type {Readonly<Record<string, ShadingRule>>} */
const SHADING = MATERIALS;
/** @type {Readonly<Record<string, ShadingRule>>} */
const FLAT_SHADING = Object.fromEntries(
  Object.keys(MATERIALS).map((k) => [k, { lit: 1, dark: 1 }]),
);

/** The stacker's heading bucket `k` faces `k × 22.5°`; the definition's heading 0 faces the camera. @param {number} bucket */
const headingOf = (bucket) => 90 - (360 / HEADINGS) * bucket;

/** @type {Map<string, ReturnType<typeof buildDervish>>} */
const meshes = new Map();
const t0 = performance.now();
for (const pose of RIG_POSES) meshes.set(pose, buildDervish(DERVISH, pose));
const buildMs = performance.now() - t0;
/** @param {string} pose */
const meshOf = (pose) => {
  const m = meshes.get(pose);
  if (m === undefined) throw new Error(`no mesh for ${pose}`);
  return m;
};
/** @param {string} team */
const teamTone = (team) => {
  const colour = TEAMS[team];
  if (colour === undefined) throw new Error(`no team ${team}`);
  return hex(colour);
};

/**
 * @param {string} pose
 * @param {number} bucket
 * @param {string} team
 * @param {{ scale?: number, silhouette?: boolean }} [options]
 * @returns {Raster}
 */
function frame(pose, bucket, team, { scale = SCALE, silhouette = false } = {}) {
  /** @type {Record<string, string>} */
  const tones = { ...DERVISH_TONES, team: teamTone(team) };
  if (silhouette) for (const k of Object.keys(tones)) tones[k] = "#000000";
  const drawn = render(meshOf(pose).tris, {
    heading: headingOf(bucket),
    frame: scaled(POC_FRAME, scale / SCALE),
    scale,
    materials,
    tones,
    rules: silhouette ? FLAT_SHADING : SHADING,
    ink: silhouette ? "#000000" : DERVISH_TONES.ink,
  });
  if (silhouette) {
    // A silhouette is solid: no half-covered crevice between parts.
    for (let i = 3; i < drawn.rgba.length; i += 4)
      if ((drawn.rgba[i] ?? 0) > 0) drawn.rgba[i] = 255;
  }
  return drawn;
}

/** @param {Frame} f @param {number} k @returns {Frame} */
function scaled(f, k) {
  return {
    width: Math.round(f.width * k),
    height: Math.round(f.height * k),
    feetX: Math.round(f.feetX * k),
    feetY: Math.round(f.feetY * k),
  };
}

// ---- A tiny compositor: RGBA canvases, blit with alpha, flat fills, an ellipse.
/**
 * @param {number} width
 * @param {number} height
 * @param {readonly [number, number, number] | undefined} fill
 * @returns {Raster}
 */
function canvas(width, height, fill) {
  const rgba = new Uint8ClampedArray(width * height * 4);
  if (fill) {
    const [r, g, b] = fill;
    for (let i = 0; i < width * height; i++) {
      rgba[i * 4] = r;
      rgba[i * 4 + 1] = g;
      rgba[i * 4 + 2] = b;
      rgba[i * 4 + 3] = 255;
    }
  }
  return { width, height, rgba };
}
/** @param {Raster} dst @param {Raster} src @param {number} x0 @param {number} y0 */
function blit(dst, src, x0, y0) {
  for (let y = 0; y < src.height; y++) {
    for (let x = 0; x < src.width; x++) {
      const dx = x0 + x;
      const dy = y0 + y;
      if (dx < 0 || dy < 0 || dx >= dst.width || dy >= dst.height) continue;
      const s = (y * src.width + x) * 4;
      const a = (src.rgba[s + 3] ?? 0) / 255;
      if (a === 0) continue;
      const d = (dy * dst.width + dx) * 4;
      const da = (dst.rgba[d + 3] ?? 0) / 255;
      const oa = a + da * (1 - a);
      for (let k = 0; k < 3; k++) {
        dst.rgba[d + k] =
          ((src.rgba[s + k] ?? 0) * a + (dst.rgba[d + k] ?? 0) * da * (1 - a)) / (oa || 1);
      }
      dst.rgba[d + 3] = oa * 255;
    }
  }
}
/**
 * @param {Raster} dst
 * @param {number} cx @param {number} cy @param {number} rx @param {number} ry
 * @param {readonly [number, number, number]} rgb
 * @param {number} alpha
 */
function ellipse(dst, cx, cy, rx, ry, rgb, alpha) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (x < 0 || y < 0 || x >= dst.width || y >= dst.height) continue;
      const u = (x + 0.5 - cx) / rx;
      const v = (y + 0.5 - cy) / ry;
      if (u * u + v * v > 1) continue;
      const d = (y * dst.width + x) * 4;
      for (let k = 0; k < 3; k++)
        dst.rgba[d + k] = (dst.rgba[d + k] ?? 0) * (1 - alpha) + (rgb[k] ?? 0) * alpha;
      dst.rgba[d + 3] = Math.max(dst.rgba[d + 3] ?? 0, alpha * 255);
    }
  }
}
/** The contact shadow: the hem's own ellipse under the feet (camera.ts). @param {Raster} dst @param {number} feetX @param {number} feetY @param {number} scale */
function shadow(dst, feetX, feetY, scale) {
  ellipse(dst, feetX, feetY, 1.0 * scale, 1.0 * scale * 0.82, [8, 8, 10], 0.35);
}
/** @param {string} name @param {Raster} c */
const save = (name, c) => {
  writeFileSync(join(out, name), encodePng(c.width, c.height, c.rgba));
};
/** @type {readonly [number, number, number]} */
const BACKDROP = [0x2a, 0x2c, 0x30];

mkdirSync(out, { recursive: true });

// ---- Every atlas frame, timed: this is the "bake" of one look.
/** @type {Map<string, Raster>} */
const frames = new Map();
/** @type {Record<string, number>} */
const bake = {};
for (const team of TEAM_IDS) {
  const t1 = performance.now();
  for (const pose of RIG_POSES) {
    for (let b = 0; b < HEADINGS; b++)
      frames.set(`${team}/${pose}/${String(b)}`, frame(pose, b, team));
  }
  bake[team] = performance.now() - t1;
}
/** @param {string} team @param {string} pose @param {number} bucket */
const frameOf = (team, pose, bucket) => {
  const f = frames.get(`${team}/${pose}/${String(bucket)}`);
  if (f === undefined) throw new Error(`no frame ${team}/${pose}/${String(bucket)}`);
  return f;
};
if (args.includes("--frames")) {
  mkdirSync(join(out, "frames"), { recursive: true });
  for (const [key, f] of frames) save(`frames/${key.replaceAll("/", "-")}.png`, f);
}
// The atlas bakes nine of the sixteen headings and mirrors the rest
// (sprite-stack.ts): time that set, with and without the 4× supersample.
/** @type {[string, number][]} */
const atlasSet = [];
for (const pose of RIG_POSES) for (let b = 4; b <= 12; b++) atlasSet.push([pose, b]);
/** @param {number} supersample */
const timeAtlas = (supersample) => {
  const t = performance.now();
  for (const [pose, b] of atlasSet) {
    render(meshOf(pose).tris, {
      heading: headingOf(b),
      frame: POC_FRAME,
      scale: SCALE,
      supersample,
      materials,
      tones: { ...DERVISH_TONES, team: teamTone("ally") },
      rules: SHADING,
    });
  }
  return +(performance.now() - t).toFixed(1);
};
const atlasMs = { supersample4: timeAtlas(4), supersample1: timeAtlas(1) };

// ---- sheet.png: like character-sheet.mjs's, two blocks of eight headings.
{
  /** @type {readonly (readonly [string, string])[]} */
  const cols = [
    ["ally", "stand"],
    ["ally", "walk-a"],
    ["ally", "cast"],
    ["foe", "stand"],
    ["foe", "walk-a"],
    ["foe", "cast"],
  ];
  const blockW = cols.length * POC_FRAME.width;
  const c = canvas(blockW * 2 + 8, 8 * POC_FRAME.height + 4, BACKDROP);
  for (let b = 0; b < HEADINGS; b++) {
    const block = b < 8 ? 0 : 1;
    const row = b % 8;
    const y0 = 4 + row * POC_FRAME.height;
    const x0 = block * (blockW + 8);
    cols.forEach(([team, pose], i) => {
      const x = x0 + i * POC_FRAME.width;
      shadow(c, x + POC_FRAME.feetX, y0 + POC_FRAME.feetY, SCALE);
      blit(c, frameOf(team, pose, b), x, y0);
    });
  }
  save("sheet.png", c);
}

// ---- four.png and silhouette.png: the four representative headings at 3×.
const FOUR = [4, 2, 0, 12]; // facing the camera, three-quarter, side, back
{
  const k = 3;
  const f = scaled(POC_FRAME, k);
  const four = canvas(FOUR.length * f.width, 2 * f.height, BACKDROP);
  const sil = canvas(FOUR.length * f.width, f.height, [0xff, 0xff, 0xff]);
  TEAM_IDS.forEach((team, row) => {
    FOUR.forEach((b, col) => {
      shadow(four, col * f.width + f.feetX, row * f.height + f.feetY, SCALE * k);
      blit(four, frame("stand", b, team, { scale: SCALE * k }), col * f.width, row * f.height);
    });
  });
  FOUR.forEach((b, col) => {
    blit(sil, frame("stand", b, "ally", { scale: SCALE * k, silhouette: true }), col * f.width, 0);
  });
  save("four.png", four);
  save("silhouette.png", sil);
}

// ---- floors.png: 2× and game size on a light and a dark floor.
{
  /** @type {readonly (readonly [number, number, number])[]} */
  const floors = [
    [0xb8, 0xb0, 0xa0],
    [0x2a, 0x2d, 0x2a],
  ];
  const poses = ["stand", "walk-a", "cast"];
  const cellW = POC_FRAME.width * 2;
  const cellH = POC_FRAME.height * 2;
  const width = cellW * poses.length * 2 + POC_FRAME.width * poses.length * 2;
  const c = canvas(width, cellH * 2, undefined);
  floors.forEach((floor, row) => {
    const strip = canvas(width, cellH, floor);
    let x = 0;
    const f2 = scaled(POC_FRAME, 2);
    for (const team of TEAM_IDS) {
      for (const pose of poses) {
        shadow(strip, x + f2.feetX, f2.feetY + 10, SCALE * 2);
        blit(strip, frame(pose, 4, team, { scale: SCALE * 2 }), x, 10);
        x += cellW;
      }
    }
    for (const team of TEAM_IDS) {
      for (const pose of poses) {
        shadow(strip, x + POC_FRAME.feetX, cellH - POC_FRAME.height + POC_FRAME.feetY, SCALE);
        blit(strip, frameOf(team, pose, 4), x, cellH - POC_FRAME.height);
        x += POC_FRAME.width;
      }
    }
    blit(c, strip, 0, row * cellH);
  });
  save("floors.png", c);
}

// ---- compare.png: the vector PoC's `four` beside this one, when
// ImageMagick is on the box (a docs step; the study does not need it).
{
  const vectorFour = join(root, "docs/art/character-2/poc/dervish-poc/four.png");
  try {
    execFileSync("magick", [
      vectorFour,
      join(out, "four.png"),
      "-background",
      "#2a2c30",
      "-gravity",
      "south",
      "+append",
      "-resize",
      "800x>",
      "-strip",
      "-define",
      "png:compression-level=9",
      "-colors",
      "255",
      join(out, "compare.png"),
    ]);
  } catch (error) {
    console.error(
      `compare.png skipped: ${error instanceof Error ? (error.message.split("\n")[0] ?? "") : String(error)}`,
    );
  }
}

// ---- The numbers.
const stand = meshOf("stand");
const numbers = {
  triangles: Object.fromEntries(RIG_POSES.map((p) => [p, meshOf(p).tris.length])),
  parts: stand.counts,
  marksDropped: stand.marksDropped,
  buildMs: +buildMs.toFixed(1),
  framesPerLook: RIG_POSES.length * HEADINGS,
  bakeMsPerLook: Object.fromEntries(Object.entries(bake).map(([k, v]) => [k, +v.toFixed(1)])),
  bakeMsPerFrame: +(
    Object.values(bake).reduce((a, b) => a + b, 0) /
    (2 * RIG_POSES.length * HEADINGS)
  ).toFixed(2),
  atlasFrames: atlasSet.length,
  atlasMsPerLook: atlasMs,
  frame: POC_FRAME,
  scale: SCALE,
};
writeFileSync(join(out, "study.json"), `${JSON.stringify(numbers, null, 2)}\n`);
console.log(JSON.stringify(numbers));
