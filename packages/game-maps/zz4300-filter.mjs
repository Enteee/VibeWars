import { readFileSync, writeFileSync } from "node:fs";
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
  for (const z of map.zones ?? []) { shapes.push([z.area, z.layer]); if (z.kind === "spring" || z.kind === "foul-water") wet.push(z.area); }
  for (const w of map.water ?? []) { shapes.push([w.area, w.layer]); wet.push(w.area); }
  for (const g of map.gates ?? []) shapes.push([g.wall, g.wall.layer]);
  for (const b of map.breakables ?? []) shapes.push([b.wall, b.wall.layer]);
  for (const t of map.transitions ?? []) if (t.footprint) shapes.push([t.footprint, undefined]);
  for (const s of map.switches ?? []) points.push([s.position, s.layer]);
  for (const o of map.objectives ?? []) if (o.position) points.push([o.position, o.layer]); else if (o.area) shapes.push([o.area, o.layer]);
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

import { execFileSync } from "node:child_process";
// Drops this PR's new pieces that #4307's roughened shapes would crowd.
for (const mapId of process.argv.slice(2)) {
  const file = `packages/game-maps/maps/${mapId}/map.json`;
  const raw = JSON.parse(readFileSync(file, "utf8"));
  const old = JSON.parse(execFileSync("git", ["show", `HEAD:${file}`], { encoding: "utf8" })).decor.length;
  const f = features(JSON.parse(readFileSync(`/tmp/4307-${mapId}.json`, "utf8")));
  const keep = raw.decor.filter((p, i) => i < old || readable(p, f));
  console.log(mapId, "dropped", raw.decor.length - keep.length, keep.slice(old).map((p) => p.kind).join(","));
  writeFileSync(file, JSON.stringify({ ...raw, decor: keep }, null, 2));
}
