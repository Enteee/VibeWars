#!/usr/bin/env node
/* eslint-disable @typescript-eslint/restrict-template-expressions -- an SVG generator: numbers go into strings everywhere. */
// Design previews for #4912 (epic #4910 Phase 1): the PoC Dervish of
// `apps/web/src/render/character/definitions/dervish.ts`, drawn by a reference
// vector renderer (SVG) under the game's light, at design size and at
// actual game size. The images are the design review's evidence until
// the character-sheet tool (#4911) shoots the figure from the game's own
// renderer, which is the developer's half of the card.
//
// Usage: node scripts/assets/4912-dervish-design.mjs [<out-dir>]
//   <out-dir>  default docs/art/character-2/poc/design
// Needs inkscape (svg -> png) and imagemagick (magnify, squeeze). ~10 s.
import "./ts-resolve.mjs";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const geometry = await import("../../apps/web/src/render/character/geometry.ts");
const { LIGHT_AZIMUTH_DEG, assertClosed, groupsBounds } = geometry;
const { MATERIALS } = await import("../../apps/web/src/render/character/materials/library.ts");
const { pathBounds } = await import("../../apps/web/src/render/vector/path.ts");
const { VIEW_SQUASH } = await import("../../apps/web/src/render/camera.ts");
const { RIG_POSES, RIG_VIEWS } =
  await import("../../apps/web/src/render/character/components/rig.ts");
const { DERVISH, DERVISH_TONES } =
  await import("../../apps/web/src/render/character/definitions/dervish.ts");
const { assemble } = await import("../../apps/web/src/render/character/assemble.ts");
/**
 * @param {import("../../apps/web/src/render/character/components/rig.ts").RigViewId} view
 * @param {import("../../apps/web/src/render/character/components/rig.ts").RigPoseId} pose
 */
const pocGroups = (view, pose) => assemble(DERVISH, view, pose);

const out = process.argv[2] ?? "docs/art/character-2/poc/design";
mkdirSync(out, { recursive: true });

/** Px per body radius at the bake (`STACK_BAKE_RADIUS` 14 × `STACK_BAKE_SCALE` 1.5). */
const BAKE_PX = 21;
/** Px per body radius on screen at the default zoom: the bake drawn at 1/1.5. */
const GAME_PX = 14;
/** The stacker's frame, px at the bake, and where the feet stand in it. */
const FRAME = { w: 44, h: 75, feetY: 63 };
/** Team colours (visual-style.md §1). */
const TEAM = { ally: "#59c2ff", foe: "#ff7b72" };
/** Floors for the game-size check: snow lit by the sun, and Hollow Deep's dark stone. */
const FLOOR = { light: "#9aa4a8", dark: "#262a2e" };

// ---------------------------------------------------------------- colours
/** @type {(c: string) => [number, number, number]} */
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** @type {(v: number[]) => string} */
const hex = (v) =>
  `#${v
    .map((n) =>
      Math.max(0, Math.min(255, Math.round(n)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
/**
 * Lightness multiply: below 1 towards black, above 1 towards white.
 * @type {(c: string, k: number) => string}
 */
const tint = (c, k) =>
  hex(rgb(c).map((n) => (k <= 1 ? n * k : n + (255 - n) * Math.min(1, k - 1))));

/** @type {(team: string) => Record<string, string>} */
const palette = (team) => ({ ...DERVISH_TONES, team });

// ------------------------------------------------------------------- SVG
/** @type {(n: number) => string} */
const f = (n) => n.toFixed(4).replace(/\.?0+$/, "");
/** @param {readonly import("../../apps/web/src/render/vector/path.ts").PathCommand[]} p */
function svgPath(p) {
  return p
    .map((c) => {
      switch (c.op) {
        case "move":
          return `M${f(c.x)} ${f(c.y)}`;
        case "line":
          return `L${f(c.x)} ${f(c.y)}`;
        case "quad":
          return `Q${f(c.cx)} ${f(c.cy)} ${f(c.x)} ${f(c.y)}`;
        case "cubic":
          return `C${f(c.c1x)} ${f(c.c1y)} ${f(c.c2x)} ${f(c.c2y)} ${f(c.x)} ${f(c.y)}`;
        case "close":
          return "Z";
      }
    })
    .join("");
}

/** Light direction in character coordinates (y up): 315° on screen is up-left. */
const lightDir = (() => {
  const a = ((LIGHT_AZIMUTH_DEG - 90) * Math.PI) / 180;
  // Screen angle, clockwise from north; convert to a (right, up) vector pointing *at* the light.
  return { x: Math.cos(a), y: -Math.sin(a) };
})();

let gradientId = 0;
/**
 * One figure as SVG markup, in character units (caller scales). `mode`
 * "lit" shades, "silhouette" is flat black.
 * @param {import("../../apps/web/src/render/character/geometry.ts").ShapeGroup[]} groups
 * @param {Record<string, string>} tones
 * @param {number} px px per unit, for the outline's width
 */
function figure(groups, tones, px, mode = "lit") {
  assertClosed(groups);
  const defs = [];
  const parts = [];
  // Ground shadow: the renderer's, not the definition's.
  if (mode === "lit") {
    parts.push(
      `<ellipse cx="0" cy="0" rx="1" ry="${VIEW_SQUASH}" fill="${tones.ink}" fill-opacity="0.28"/>`,
    );
  }
  // One outline round the whole silhouette: every outlined path stroked 2 device px wide, under the fills.
  const outline = groups
    .filter((g) => g.outlined !== false)
    .flatMap((g) =>
      g.shapes.filter((s) => s.fill && s.fill.material !== "flat").map((s) => svgPath(s.path)),
    )
    .join("");
  parts.push(
    `<path d="${outline}" fill="${tones.ink}" stroke="${tones.ink}" stroke-width="${f(2 / px)}" stroke-linejoin="round"/>`,
  );
  if (mode === "silhouette") return { defs: "", body: parts.join("") };
  for (const g of groups) {
    for (const s of [...g.shapes].sort((a, b) => a.depth - b.depth)) {
      if (!s.fill) continue;
      const base = tint(tones[s.fill.tone], s.fill.shade ?? 1);
      const rule = MATERIALS[s.fill.material];
      const alpha = s.fill.alpha ?? 1;
      let fill = base;
      if (rule.lit !== 1 || rule.dark !== 1) {
        const b = pathBounds(s.path);
        const cx = (b.minX + b.maxX) / 2;
        const cy = (b.minY + b.maxY) / 2;
        const r = Math.hypot(b.maxX - b.minX, b.maxY - b.minY) / 2;
        const id = `g${gradientId++}`;
        const stops = rule.highlight
          ? [
              [0, tint(base, rule.lit)],
              [0.3, tint(base, rule.lit)],
              [0.5, base],
              [1, tint(base, rule.dark)],
            ]
          : [
              [0, tint(base, rule.lit)],
              [0.5, base],
              [1, tint(base, rule.dark)],
            ];
        defs.push(
          `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(cx + lightDir.x * r)}" y1="${f(cy + lightDir.y * r)}" x2="${f(cx - lightDir.x * r)}" y2="${f(cy - lightDir.y * r)}">` +
            stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("") +
            `</linearGradient>`,
        );
        fill = `url(#${id})`;
      }
      // A faint seam round every solid part separates hood from torso, arm from robe.
      const seam =
        s.fill.material === "flat"
          ? ""
          : ` stroke="${tones.ink}" stroke-opacity="0.3" stroke-width="${f(0.6 / px)}" stroke-linejoin="round"`;
      parts.push(`<path d="${svgPath(s.path)}" fill="${fill}" fill-opacity="${alpha}"${seam}/>`);
    }
  }
  return { defs: defs.join(""), body: parts.join("") };
}

/**
 * @typedef {object} Cell
 * @property {import("../../apps/web/src/render/character/geometry.ts").ShapeGroup[]} groups
 * @property {Record<string, string>} tones
 * @property {string} [label]
 * @property {"lit" | "silhouette"} [mode]
 * @property {string} [floor]
 */

/**
 * A sheet of cells; figures stand on the cell's baseline, centred.
 * @param {string} file
 * @param {Cell[]} cells
 * @param {{ px: number; cols: number; cellW: number; cellH: number; background?: string; labels?: string[] }} layout
 */
function sheet(file, cells, { px, cols, cellW, cellH, background, labels = [] }) {
  const rows = Math.ceil(cells.length / cols);
  const top = labels.length ? 14 : 0;
  const W = cols * cellW;
  const H = rows * cellH + top;
  const defs = [];
  const body = [];
  if (background) body.push(`<rect width="${W}" height="${H}" fill="${background}"/>`);
  labels.forEach((text, i) => {
    body.push(
      `<text x="${i * cellW + cellW / 2}" y="10" font-family="DejaVu Sans, sans-serif" font-size="9" fill="#dddddd" text-anchor="middle">${text}</text>`,
    );
  });
  cells.forEach((cell, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const ox = col * cellW + cellW / 2;
    const oy = top + row * cellH + cellH - 0.1 * cellH;
    if (cell.floor) {
      body.push(
        `<rect x="${col * cellW}" y="${top + row * cellH}" width="${cellW}" height="${cellH}" fill="${cell.floor}"/>`,
      );
    }
    const fig = figure(cell.groups, cell.tones, px, cell.mode);
    defs.push(fig.defs);
    body.push(`<g transform="translate(${ox} ${oy}) scale(${px} ${-px})">${fig.body}</g>`);
    if (cell.label) {
      body.push(
        `<text x="${ox}" y="${top + row * cellH + cellH - 3}" font-family="DejaVu Sans, sans-serif" font-size="8" fill="#bbbbbb" text-anchor="middle">${cell.label}</text>`,
      );
    }
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs.join("")}</defs>${body.join("")}</svg>`;
  const base = join(out, file);
  writeFileSync(`${base}.svg`, svg);
  execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`], { stdio: "ignore" });
  rmSync(`${base}.svg`);
  return `${base}.png`;
}

/**
 * Squeeze a png in place and return its size.
 * @param {string} file
 * @param {number} [magnify]
 */
function squeeze(file, magnify) {
  const args = [file, "-strip"];
  if (magnify) args.push("-filter", "point", "-resize", `${magnify * 100}%`);
  args.push("-define", "png:compression-level=9", file);
  execFileSync("magick", args, { stdio: "ignore" });
  return statSync(file).size;
}

// ---------------------------------------------------------------- images
const files = [];
const ally = palette(TEAM.ally);
const foe = palette(TEAM.foe);

// 1. Every authored view, stand, ally and foe, at 3× the bake.
{
  const px = BAKE_PX * 3;
  /** @type {Cell[]} */
  const cells = [];
  for (const team of [ally, foe]) {
    for (const view of RIG_VIEWS)
      cells.push({ groups: pocGroups(view, "stand"), tones: team, label: view });
  }
  files.push(
    sheet("views", cells, {
      px,
      cols: RIG_VIEWS.length,
      cellW: 150,
      cellH: 230,
      background: "#1b1d22",
      labels: [...RIG_VIEWS],
    }),
  );
}

// 2. Poses: front stand, walk-a, walk-b, cast; side walk-a, cast; rear cast.
{
  const px = BAKE_PX * 2.4;
  /** @type {Cell[]} */
  const cells = [
    ...RIG_POSES.map((p) => ({
      groups: pocGroups("h000", p),
      tones: ally,
      label: `front ${p}`,
    })),
    { groups: pocGroups("h090", "walk-a"), tones: ally, label: "side walk-a" },
    { groups: pocGroups("h090", "cast"), tones: ally, label: "side cast" },
    { groups: pocGroups("h180", "cast"), tones: ally, label: "rear cast" },
  ];
  files.push(sheet("poses", cells, { px, cols: 7, cellW: 112, cellH: 190, background: "#1b1d22" }));
}

// 3. Silhouettes: the three views standing, and the cast, flat black.
{
  const px = BAKE_PX * 2.4;
  /** @type {Cell[]} */
  const cells = [
    ...RIG_VIEWS.map((v) => ({
      groups: pocGroups(v, "stand"),
      tones: ally,
      mode: "silhouette",
      label: v,
    })),
    { groups: pocGroups("h000", "cast"), tones: ally, mode: "silhouette", label: "front cast" },
    { groups: pocGroups("h090", "walk-a"), tones: ally, mode: "silhouette", label: "side walk-a" },
  ];
  files.push(
    sheet("silhouette", cells, { px, cols: 5, cellW: 120, cellH: 190, background: "#f2f2f2" }),
  );
}

// 4. Game size: every view × stand/walk-a/cast, ally then foe, on a light and a dark floor; 1× and a 3× point copy.
{
  const px = GAME_PX;
  /** @type {Cell[]} */
  const cells = [];
  for (const floor of [FLOOR.light, FLOOR.dark]) {
    for (const team of [ally, foe]) {
      for (const view of RIG_VIEWS) {
        for (const pose of ["stand", "walk-a", "cast"])
          cells.push({ groups: pocGroups(view, pose), tones: team, floor });
      }
    }
  }
  const file = sheet("game-size", cells, {
    px,
    cols: 18,
    cellW: 40,
    cellH: 64,
    background: "#1b1d22",
  });
  files.push(file);
  execFileSync(
    "magick",
    [file, "-filter", "point", "-resize", "300%", join(out, "game-size-3x.png")],
    { stdio: "ignore" },
  );
  files.push(join(out, "game-size-3x.png"));
}

// 5. The frame check: the figure at the bake's scale over the stacker's 44×75 frame, 4× point.
{
  const px = BAKE_PX;
  /** @type {Cell[]} */
  const cells = [
    { groups: pocGroups("h000", "stand"), tones: ally },
    { groups: pocGroups("h000", "cast"), tones: ally },
    { groups: pocGroups("h090", "stand"), tones: ally },
    { groups: pocGroups("h090", "cast"), tones: ally },
  ];
  const cols = cells.length;
  const W = cols * (FRAME.w + 8);
  const H = FRAME.h + 12;
  const defs = [];
  const body = [`<rect width="${W}" height="${H}" fill="#1b1d22"/>`];
  cells.forEach((cell, i) => {
    const x0 = i * (FRAME.w + 8) + 4;
    body.push(
      `<rect x="${x0}" y="6" width="${FRAME.w}" height="${FRAME.h}" fill="#2a2e36" stroke="#ff7b72" stroke-width="1"/>`,
    );
    const fig = figure(cell.groups, cell.tones, px);
    defs.push(fig.defs);
    body.push(
      `<g transform="translate(${x0 + FRAME.w / 2} ${6 + FRAME.feetY}) scale(${px} ${-px})">${fig.body}</g>`,
    );
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs.join("")}</defs>${body.join("")}</svg>`;
  const base = join(out, "frame");
  writeFileSync(`${base}.svg`, svg);
  execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`], { stdio: "ignore" });
  rmSync(`${base}.svg`);
  squeeze(`${base}.png`, 4);
  files.push(`${base}.png`);
}

for (const file of files) {
  if (!file.endsWith("frame.png")) squeeze(file);
}

// --------------------------------------------------------------- numbers
console.log("| View | Pose | Width px | Height px | Left | Right | Top | Fits 44×75 |");
console.log("| --- | --- | --- | --- | --- | --- | --- | --- |");
for (const view of RIG_VIEWS) {
  for (const pose of RIG_POSES) {
    const b = groupsBounds(pocGroups(view, pose));
    const left = Math.floor(FRAME.w / 2 + b.minX * BAKE_PX);
    const right = Math.ceil(FRAME.w / 2 + b.maxX * BAKE_PX);
    const top = Math.floor(FRAME.feetY - b.maxY * BAKE_PX);
    const fits = left >= 0 && right <= FRAME.w && top >= 0 ? "yes" : "no";
    console.log(
      `| ${view} | ${pose} | ${right - left} | ${FRAME.feetY - top} | ${left} | ${right} | ${top} | ${fits} |`,
    );
  }
}
console.log();
for (const file of files) console.log(`${file}: ${(statSync(file).size / 1024).toFixed(1)} KB`);
