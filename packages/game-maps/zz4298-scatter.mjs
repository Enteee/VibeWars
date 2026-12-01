// #4298 scatter: themed clusters by ground-layer wall corners, wall pieces per quadrant,
// then a 24 u readability clearance from zones, water, gates, levers, objectives, stairs.
import { readFileSync, writeFileSync } from "node:fs";
import { createRng, seedFromString } from "@vibewars/game-core";
import { scatterDecor } from "./dist/tools/decor-scatter.js";
import { mapDataSchema } from "./dist/schema.js";

const THEMES = [
  ["rubble-heap", "fallen-masonry", "floor-crack", "broken-urn"],
  ["bone-scatter", "skull", "broken-sword", "chain-pile"],
  ["grave-slab", "rune-circle", "floor-crack", "skull"],
  ["moss-patch", "roots", "puddle", "floor-crack"],
  ["fallen-masonry", "rubble-heap", "chain-pile", "ash-drift"],
];
const WALL_KINDS = [
  "banner-torn", "creeping-vines", "wall-crack", "iron-grating", "cobweb",
  "carved-relief", "shield-plaque", "hanging-chain", "moss-run", "torch-bracket-unlit",
];
const CLEAR = 24;

const poly = (s) =>
  s.kind === "rect"
    ? [{ x: s.x, y: s.y }, { x: s.x + s.width, y: s.y }, { x: s.x + s.width, y: s.y + s.height }, { x: s.x, y: s.y + s.height }]
    : s.points;
function inside(p, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
function segDist(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
  const t = l === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
function shapeDist(p, s) {
  const pts = poly(s);
  if (inside(p, pts)) return 0;
  let d = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) d = Math.min(d, segDist(p, pts[i], pts[j]));
  return d;
}

function features(map) {
  const shapes = [], points = [], wet = [];
  for (const z of map.zones) { shapes.push([z.area, z.layer]); if (z.kind === "spring" || z.kind === "foul-water") wet.push(z.area); }
  for (const w of map.water) { shapes.push([w.area, w.layer]); wet.push(w.area); }
  for (const g of map.gates) shapes.push([g.wall, g.wall.layer]);
  for (const b of map.breakables) shapes.push([b.wall, b.wall.layer]);
  for (const t of map.transitions ?? []) if (t.footprint) shapes.push([t.footprint, undefined]);
  for (const s of map.switches) points.push([s.position, s.layer]);
  for (const o of map.objectives) if (o.position) points.push([o.position, o.layer]); else if (o.area) shapes.push([o.area, o.layer]);
  return { shapes, points, wet };
}
function readable(prop, f) {
  // A feature without a layer (a stair) guards every layer.
  for (const [s, layer] of f.shapes) if ((layer === undefined || layer === prop.layer) && shapeDist(prop.at, s) < CLEAR) return false;
  // Pickups, levers and stands: their own body plus the clearance.
  for (const [p, layer] of f.points) if (layer === prop.layer && Math.hypot(p.x - prop.at.x, p.y - prop.at.y) < CLEAR + 60) return false;
  if (prop.kind === "puddle" && f.wet.some((s) => shapeDist(prop.at, s) < 200)) return false;
  return true;
}

function run(mapId, groundGoal, wallGoal) {
  const file = `packages/game-maps/maps/${mapId}/map.json`;
  const raw = JSON.parse(readFileSync(file, "utf8"));
  let map = mapDataSchema.parse(raw);
  const before = map.decor.length;
  const seed0 = seedFromString(`4298-${mapId}`);
  const rng = createRng(seed0);
  const L = map.groundLayer;
  const hoh = ["hall-of-heroes-capture", "hall-of-heroes-king", "hall-of-heroes-relic"];
  // One arena, three modes: readable around every mode's objectives.
  const f = hoh.includes(mapId)
    ? hoh.map((id) => features(mapDataSchema.parse(JSON.parse(readFileSync(`packages/game-maps/maps/${id}/map.json`, "utf8"))))).reduce((a, b) => ({ shapes: [...a.shapes, ...b.shapes], points: [...a.points, ...b.points], wet: [...a.wet, ...b.wet] }))
    : features(map);
  let call = 0;
  const scatter = (kind, area, count, layer) => {
    const out = scatterDecor(map, { kind, area, count, layer, seed: seed0 + ++call });
    const fresh = out.decor.slice(map.decor.length).filter((p) => readable(p, f));
    map = { ...map, decor: [...map.decor, ...fresh] };
    return fresh.length;
  };
  // Cluster anchors: wall corners on the ground layer, spread by farthest-point picks.
  const corners = map.walls.filter((w) => w.layer === L).flatMap((w) => poly(w));
  const anchors = [corners[Math.floor(rng.nextFloat() * corners.length)]];
  while (anchors.length < 14 && anchors.length < corners.length) {
    let best, far = -1;
    for (const c of corners) {
      const d = Math.min(...anchors.map((a) => Math.hypot(a.x - c.x, a.y - c.y)));
      if (d > far) { far = d; best = c; }
    }
    anchors.push(best);
  }
  let ground = 0;
  for (let round = 0; ground < groundGoal && round < 4; round++) {
    anchors.forEach((a, i) => {
      if (ground >= groundGoal) return;
      const theme = THEMES[(i + round) % THEMES.length];
      const area = { kind: "rect", x: a.x - 150, y: a.y - 150, width: 300, height: 300 };
      for (const kind of theme) if (ground < groundGoal) ground += scatter(kind, area, 1, L);
    });
  }
  // Upper floors (wall-walks, decks): a little rubble and bone on each.
  for (const deck of map.decks) {
    const pts = poly(deck.footprint);
    if (pts.length === 0 || ground >= 30) continue;
    ground += scatter(["rubble-heap", "bone-scatter", "floor-crack"][call % 3], deck.footprint, 1, deck.layer);
  }
  // Wall pieces: each quadrant, kinds in turn, on the ground layer's walls.
  const { width: W, height: H } = map;
  const quads = [[0, 0], [W / 2, 0], [0, H / 2], [W / 2, H / 2]].map(([x, y]) => ({ kind: "rect", x, y, width: W / 2, height: H / 2 }));
  let walls = 0;
  for (let k = 0; walls < wallGoal && k < WALL_KINDS.length * 2; k++) {
    walls += scatter(WALL_KINDS[(k + (seed0 % WALL_KINDS.length)) % WALL_KINDS.length], quads[k % 4], 1, L);
  }
  writeFileSync(file, `${JSON.stringify({ ...raw, decor: map.decor }, null, 2)}\n`);
  const added = map.decor.slice(before);
  const kinds = (ws) => new Set(added.filter((p) => ws === WALL_KINDS.includes(p.kind)).map((p) => p.kind)).size;
  console.log(`${mapId}: +${ground} ground (${kinds(false)} kinds), +${walls} wall (${kinds(true)} kinds), total ${map.decor.length}, seed "4298-${mapId}"`);
}

const [mapId, g, w] = process.argv.slice(2);
run(mapId, Number(g), Number(w));
