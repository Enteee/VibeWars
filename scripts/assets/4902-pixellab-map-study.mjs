/**
 * #4902: Pixellab map rebuild study (arena-crossroads).
 *
 * Reads ONE file of the game, `packages/game-maps/maps/<id>/map.json`, and
 * derives from it the layout mask Pixellab is given to follow, plus the
 * cell grid and the paint operations for a Pixellab Map Workshop map.
 * No game code is imported: the map JSON is data, and the raster is a
 * point-in-polygon pass written here so the script has no dependency.
 *
 *   node scripts/assets/4902-pixellab-map-study.mjs mask [map-id] [out-dir]
 *       <out-dir>/mask.png          1 px = 4 world units (1100×750 for Crossroads)
 *       <out-dir>/mask-legend.json  class -> colour, with each class's px count
 *       <out-dir>/mask-cells.json   the mask sampled at CELL world units per cell
 *                                   (majority vote), one string per row, one
 *                                   letter per cell, for a tile map
 *   node scripts/assets/4902-pixellab-map-study.mjs ops <out-dir> <class=terrain>...
 *       <out-dir>/ops.json          edit_map rect ops: every run of cells of the
 *                                   classes named, in the order given, with
 *                                   the terrain name Pixellab knows them by
 *   node scripts/assets/4902-pixellab-map-study.mjs overlay <mask.png> <image.png> <out.png>
 *       the mask's class edges drawn over an image scaled to the mask, to count
 *       layout misses by eye
 *
 * Imagemagick (`magick`) turns the PPM this writes into PNG.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import path from "node:path";

/** World units per mask pixel. */
const UNIT = 4;
/** World units per Map Workshop cell: a body's diameter (playerRadius 14 × 2),
 *  so a 32 px tile is 1 px ≈ 0.875 units, the game's own scale at 720p. */
const CELL = 28;

/** Classes, painted in this order: a later one covers an earlier one. */
const CLASSES = [
  ["outside", "F", "#101810", "outside the outline: forest"],
  ["ground", "g", "#3b3f2a", "walkable ground, layer 1 (wilds moss/earth)"],
  ["cobbles", "c", "#6a6a60", "paving: cobbled streets"],
  ["flagstones", "f", "#8a8a80", "paving: flagstone square"],
  ["dirt", "d", "#5a4630", "paving: dirt track"],
  ["grove", "G", "#208040", "zone: grove"],
  ["spring", "S", "#40c0c0", "zone: spring (round the fountain)"],
  ["foul", "X", "#60a030", "zone: foul water (cellar, layer 0)"],
  ["pit", "p", "#202838", "pit: open hole down to the cellar (layer 0)"],
  ["water", "w", "#3060c0", "water: the fountain basin"],
  ["wall", "W", "#e0e0e0", "wall, layer 1: a building's walls or a free wall"],
  ["roof", "R", "#c08040", "deck, layer 2: a rooftop"],
  ["bridge", "B", "#a07030", "deck, layer 2: a bridge"],
  ["gatehouse", "H", "#d09060", "deck, layer 2: the gatehouse roof"],
  ["tower", "T", "#ffd060", "deck, layer 3: the belfry"],
  ["stairs", "s", "#ff40ff", "transition: stairs"],
  ["ladder", "l", "#ff80ff", "transition: ladder"],
  ["gate", "x", "#ff8000", "gate: the portcullis"],
];
const MARKS = {
  light: "#ffff00",
  switch: "#ff0000",
  spawn0: "#4080ff",
  spawn1: "#ff4040",
  decor: "#909090",
  plume: "#c0c0c0",
};
const index = new Map(CLASSES.map(([name], i) => [name, i]));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function readMap(mapId) {
  const file = path.join("packages", "game-maps", "maps", mapId, "map.json");
  return JSON.parse(readFileSync(file, "utf8"));
}

/** A shape's points, {kind: "rect"|"polygon"} -> polygon. */
function points(shape) {
  if (shape.kind === "rect") {
    const { x, y, width: w, height: h } = shape;
    return [
      { x, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
    ];
  }
  return shape.kind === "outline" ? shape.outline : shape.points;
}

/** Fill `poly` (world units) into `grid` with class `cls`, even-odd. */
function fill(grid, W, H, poly, cls) {
  const ys = poly.map((p) => p.y);
  const y0 = Math.max(0, Math.floor(Math.min(...ys) / UNIT));
  const y1 = Math.min(H - 1, Math.ceil(Math.max(...ys) / UNIT));
  const n = poly.length;
  for (let py = y0; py <= y1; py++) {
    const y = (py + 0.5) * UNIT;
    const xs = [];
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const a = poly[i];
      const b = poly[j];
      if (a.y > y !== b.y > y) xs.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const x0 = Math.max(0, Math.round(xs[k] / UNIT));
      const x1 = Math.min(W, Math.round(xs[k + 1] / UNIT));
      for (let px = x0; px < x1; px++) grid[py * W + px] = cls;
    }
  }
}

function disc(rgb, W, H, cx, cy, r, colour) {
  const [cr, cg, cb] = hex(colour);
  const x = cx / UNIT;
  const y = cy / UNIT;
  for (let py = Math.floor(y - r); py <= Math.ceil(y + r); py++) {
    for (let px = Math.floor(x - r); px <= Math.ceil(x + r); px++) {
      if (px < 0 || py < 0 || px >= W || py >= H) continue;
      if ((px + 0.5 - x) ** 2 + (py + 0.5 - y) ** 2 > r * r) continue;
      const o = (py * W + px) * 3;
      rgb[o] = cr;
      rgb[o + 1] = cg;
      rgb[o + 2] = cb;
    }
  }
}

function writePng(file, W, H, rgb) {
  const ppm = file.replace(/\.png$/, ".ppm");
  writeFileSync(ppm, Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), Buffer.from(rgb)]));
  execFileSync("magick", [ppm, "-define", "png:color-type=2", file]);
  unlinkSync(ppm);
}

function mask(mapId, outDir) {
  const m = readMap(mapId);
  const W = Math.round(m.width / UNIT);
  const H = Math.round(m.height / UNIT);
  const grid = new Uint8Array(W * H).fill(index.get("outside"));
  const ground = m.groundLayer;

  fill(grid, W, H, points(m.bounds), index.get("ground"));
  const pavingClass = { cobbles: "cobbles", flagstones: "flagstones", dirt: "dirt" };
  for (const p of m.paving) {
    if (p.layer === ground)
      fill(grid, W, H, points(p.area), index.get(pavingClass[p.look] ?? "cobbles"));
  }
  const zoneClass = { grove: "grove", spring: "spring", "foul-water": "foul" };
  for (const z of m.zones) {
    if (z.layer === ground && zoneClass[z.kind])
      fill(grid, W, H, points(z.area), index.get(zoneClass[z.kind]));
  }
  for (const p of m.pits) fill(grid, W, H, points(p.footprint), index.get("pit"));
  for (const w of m.water)
    if (w.layer === ground) fill(grid, W, H, points(w.area), index.get("water"));
  for (const w of m.walls) if (w.layer === ground) fill(grid, W, H, points(w), index.get("wall"));
  const deckClass = (d) =>
    d.layer >= ground + 2
      ? "tower"
      : d.look.startsWith("bridge")
        ? "bridge"
        : d.look === "gatehouse-roof"
          ? "gatehouse"
          : "roof";
  for (const d of [...m.decks].sort((a, b) => a.layer - b.layer)) {
    fill(grid, W, H, points(d.footprint), index.get(deckClass(d)));
  }
  for (const t of m.transitions) {
    if (t.to < ground) continue; // a cellar flight is under the ground
    fill(grid, W, H, points(t.area), index.get(t.look === "ladder" ? "ladder" : "stairs"));
  }
  for (const g of m.gates) fill(grid, W, H, points(g.wall), index.get("gate"));

  const rgb = new Uint8Array(W * H * 3);
  const counts = new Array(CLASSES.length).fill(0);
  const colours = CLASSES.map(([, , c]) => hex(c));
  for (let i = 0; i < grid.length; i++) {
    counts[grid[i]]++;
    const [r, g, b] = colours[grid[i]];
    rgb[i * 3] = r;
    rgb[i * 3 + 1] = g;
    rgb[i * 3 + 2] = b;
  }
  // Tunnels are roofed: the camera sees ground over them. A 1 px dotted outline
  // records where they run without pretending they are visible.
  for (const t of m.tunnels) {
    const poly = points(t.footprint);
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / UNIT);
      for (let k = 0; k <= steps; k += 2) {
        const x = Math.round((a.x + ((b.x - a.x) * k) / steps) / UNIT);
        const y = Math.round((a.y + ((b.y - a.y) * k) / steps) / UNIT);
        if (x >= 0 && y >= 0 && x < W && y < H) rgb.set(hex("#202838"), (y * W + x) * 3);
      }
    }
  }
  const marks = { light: 0, switch: 0, spawn: 0, decor: 0, plume: 0 };
  for (const d of m.decor) {
    if (d.layer !== ground) continue;
    const big = ["cairn", "rock", "roots", "grave-slab", "broken-urn"].includes(d.kind);
    disc(rgb, W, H, d.at.x, d.at.y, big ? 1.5 : 0.8, MARKS.decor);
    marks.decor++;
  }
  for (const p of m.atmosphere?.plumes ?? []) {
    disc(rgb, W, H, p.position.x, p.position.y, 2.5, MARKS.plume);
    marks.plume++;
  }
  for (const s of m.spawnPoints) {
    disc(rgb, W, H, s.position.x, s.position.y, 2.5, s.team === 0 ? MARKS.spawn0 : MARKS.spawn1);
    marks.spawn++;
  }
  for (const l of m.lighting.lights) {
    disc(rgb, W, H, l.position.x, l.position.y, 3, MARKS.light);
    marks.light++;
  }
  for (const s of m.switches) {
    disc(rgb, W, H, s.position.x, s.position.y, 3, MARKS.switch);
    marks.switch++;
  }

  mkdirSync(outDir, { recursive: true });
  writePng(path.join(outDir, "mask.png"), W, H, rgb);

  // Cells: majority class of the mask pixels under each CELL×CELL square.
  const cw = Math.ceil(m.width / CELL);
  const ch = Math.ceil(m.height / CELL);
  const rows = [];
  for (let cy = 0; cy < ch; cy++) {
    let row = "";
    for (let cx = 0; cx < cw; cx++) {
      const tally = new Array(CLASSES.length).fill(0);
      const px0 = Math.floor((cx * CELL) / UNIT);
      const py0 = Math.floor((cy * CELL) / UNIT);
      const px1 = Math.min(W, Math.ceil(((cx + 1) * CELL) / UNIT));
      const py1 = Math.min(H, Math.ceil(((cy + 1) * CELL) / UNIT));
      for (let py = py0; py < py1; py++)
        for (let px = px0; px < px1; px++) tally[grid[py * W + px]]++;
      // Thin things (stairs, gate, ladder, water rim) lose a majority vote to
      // the ground around them, so any presence of a transition or gate wins.
      let best = 0;
      for (let i = 1; i < tally.length; i++) if (tally[i] > tally[best]) best = i;
      for (const name of ["stairs", "ladder", "gate", "pit"]) {
        const i = index.get(name);
        if (tally[i] * 3 >= (px1 - px0) * (py1 - py0)) best = i;
      }
      row += CLASSES[best][1];
    }
    rows.push(row);
  }
  writeFileSync(
    path.join(outDir, "mask-cells.json"),
    JSON.stringify(
      {
        mapId,
        cell: CELL,
        width: cw,
        height: ch,
        letters: Object.fromEntries(CLASSES.map(([n, l]) => [l, n])),
        rows,
      },
      null,
      0,
    ) + "\n",
  );
  writeFileSync(
    path.join(outDir, "mask-legend.json"),
    JSON.stringify(
      {
        mapId,
        unitsPerPx: UNIT,
        size: { width: W, height: H },
        classes: CLASSES.map(([name, letter, colour, what], i) => ({
          name,
          letter,
          colour,
          what,
          px: counts[i],
        })),
        marks: { ...MARKS, counts: marks },
      },
      null,
      2,
    ) + "\n",
  );
  console.log(`mask ${W}×${H} px, cells ${cw}×${ch} at ${CELL} units`);
  for (const [i, [name]] of CLASSES.entries())
    if (counts[i]) console.log(`  ${name.padEnd(10)} ${counts[i]} px`);
  console.log("  marks", JSON.stringify(marks));
}

/** edit_map rect ops from the cell grid: one op per horizontal run. */
function ops(outDir, pairs) {
  const cells = JSON.parse(readFileSync(path.join(outDir, "mask-cells.json"), "utf8"));
  const byLetter = Object.fromEntries(Object.entries(cells.letters).map(([l, n]) => [n, l]));
  const out = [];
  for (const pair of pairs) {
    const [cls, name] = pair.split("=");
    const letter = byLetter[cls];
    if (!letter) throw new Error(`unknown class ${cls}`);
    // "class=*terrain": one rect over the whole grid, for the background
    // terrain the others are painted over, instead of one run per row.
    if (name.startsWith("*")) {
      out.push({
        op: "rect",
        terrain: name.slice(1),
        x: 0,
        y: 0,
        width: cells.width,
        height: cells.height,
      });
      continue;
    }
    const terrain = name;
    for (const [y, row] of cells.rows.entries()) {
      let x = 0;
      while (x < row.length) {
        if (row[x] !== letter) {
          x++;
          continue;
        }
        let x1 = x;
        while (x1 < row.length && row[x1] === letter) x1++;
        out.push({ op: "rect", terrain, x, y, width: x1 - x, height: 1 });
        x = x1;
      }
    }
  }
  // Merge vertically: equal runs on consecutive rows become one taller rect.
  const merged = [];
  for (const o of out) {
    const prev = merged.find(
      (p) =>
        p.terrain === o.terrain && p.x === o.x && p.width === o.width && p.y + p.height === o.y,
    );
    if (prev) prev.height += 1;
    else merged.push({ ...o });
  }
  writeFileSync(path.join(outDir, "ops.json"), JSON.stringify(merged) + "\n");
  console.log(`${out.length} runs -> ${merged.length} rects`);
}

/** The mask's class edges over an image, to count misses by eye. */
function overlay(maskFile, imageFile, outFile) {
  execFileSync("magick", [
    maskFile,
    "(",
    "+clone",
    "-morphology",
    "Edge",
    "Diamond:1",
    "-threshold",
    "1%",
    "-fill",
    "#ff00ff",
    "-opaque",
    "white",
    "-transparent",
    "black",
    ")",
    "-delete",
    "0",
    "-write",
    "mpr:edges",
    "+delete",
    imageFile,
    "-resize",
    `1100x750!`,
    "mpr:edges",
    "-composite",
    outFile,
  ]);
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === "mask") mask(args[0] ?? "arena-crossroads", args[1] ?? "docs/art/4902-pixellab-map");
else if (cmd === "ops") ops(args[0], args.slice(1));
else if (cmd === "overlay") overlay(args[0], args[1], args[2]);
else {
  console.error(
    "usage: mask [map-id] [out-dir] | ops <out-dir> <class=terrain>... | overlay <mask> <image> <out>",
  );
  process.exit(1);
}
