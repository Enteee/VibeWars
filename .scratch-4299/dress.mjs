// #4299 driver (not committed): dresses one map with its family's gothic pieces
// through the scatter tool, keeping §6 clearances the tool does not check.
//   node .scratch-4299/dress.mjs <map> <family> <ground> <wall> <lit> --seed <n>
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const dist = (p) => resolve(root, "packages/game-maps/dist", p);
const { scatterDecor } = await import(dist("tools/decor-scatter.js"));
const { mapDataSchema } = await import(dist("schema.js"));
const { createRng } = await import(resolve(root, "packages/game-core/dist/index.js"));

const FAMILY = {
  stone: {
    ground: ["floor-crack", "bone-scatter", "skull", "rubble-heap", "fallen-masonry", "grave-slab",
      "rune-circle", "ash-drift", "broken-sword", "chain-pile", "broken-urn"],
    wall: ["banner-torn", "torch-bracket-unlit", "hanging-chain", "wall-crack", "iron-grating",
      "carved-relief", "cobweb", "shield-plaque"],
  },
  sand: {
    ground: ["floor-crack", "bone-scatter", "skull", "rubble-heap", "fallen-masonry", "rune-circle",
      "ash-drift", "broken-sword", "chain-pile", "broken-urn"],
    wall: ["banner-torn", "torch-bracket-unlit", "hanging-chain", "wall-crack", "iron-grating",
      "carved-relief", "cobweb", "shield-plaque"],
  },
  coast: {
    ground: ["floor-crack", "bone-scatter", "skull", "rubble-heap", "fallen-masonry", "puddle",
      "broken-sword", "chain-pile", "broken-urn"],
    wall: ["banner-torn", "torch-bracket-unlit", "hanging-chain", "wall-crack", "iron-grating",
      "cobweb", "shield-plaque"],
  },
  frozen: {
    ground: ["floor-crack", "bone-scatter", "skull", "rubble-heap", "grave-slab", "rune-circle",
      "ash-drift", "broken-sword"],
    wall: ["banner-torn", "torch-bracket-unlit", "wall-crack", "carved-relief", "shield-plaque"],
  },
};

const [mapId, family, groundN, wallN, litN] = process.argv.slice(2);
const seed = Number(process.argv[process.argv.indexOf("--seed") + 1]);
const file = resolve(root, "packages/game-maps/maps", mapId, "map.json");
const raw = JSON.parse(readFileSync(file, "utf8"));
let map = mapDataSchema.parse(raw);
const rng = createRng(seed);
const pick = (list) => list[Math.floor(rng.nextFloat() * list.length)];

// --- clearances (§6) ---
const verts = (s) =>
  s.kind === "rect"
    ? [{ x: s.x, y: s.y }, { x: s.x + s.width, y: s.y }, { x: s.x + s.width, y: s.y + s.height }, { x: s.x, y: s.y + s.height }]
    : s.points;
const segDist = (p, a, b) => {
  const dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
};
const inside = (p, s) => {
  const v = verts(s);
  let c = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
    if (v[i].y > p.y !== v[j].y > p.y && p.x < ((v[j].x - v[i].x) * (p.y - v[i].y)) / (v[j].y - v[i].y) + v[i].x) c = !c;
  }
  return c;
};
const shapeDist = (p, s) => {
  if (inside(p, s)) return 0;
  const v = verts(s);
  return Math.min(...v.map((a, i) => segDist(p, a, v[(i + 1) % v.length])));
};
const CLEAR = 24;
const PICKUP_CLEAR = 60;
const PUDDLE_WATER = 160;
// Another version of the map (#4303's roughened shapes) to keep clear of as well.
const extra = process.env.CLEAR_FROM ? JSON.parse(readFileSync(process.env.CLEAR_FROM, "utf8")) : undefined;
function clear(prop) {
  const p = prop.at;
  if (extra) {
    for (const z of extra.zones ?? []) if (shapeDist(p, z.area) < CLEAR) return false;
    for (const w of extra.water ?? []) if (shapeDist(p, w.area) < (prop.kind === "puddle" ? PUDDLE_WATER : CLEAR)) return false;
    const edge = { kind: "polygon", points: extra.bounds.outline };
    if (extra.bounds.kind === "outline" && (!inside(p, edge) || -Math.min(...edge.points.map((a, i) => segDist(p, a, edge.points[(i + 1) % edge.points.length]))) > -CLEAR)) return false;
  }
  for (const z of map.zones ?? []) if (shapeDist(p, z.area) < CLEAR) return false;
  for (const w of map.water ?? []) {
    if (shapeDist(p, w.area) < (prop.kind === "puddle" ? PUDDLE_WATER : CLEAR)) return false;
  }
  for (const o of map.objectives ?? []) if (Math.hypot(o.position.x - p.x, o.position.y - p.y) < PICKUP_CLEAR) return false;
  for (const s of map.switches ?? []) if (Math.hypot(s.position.x - p.x, s.position.y - p.y) < PICKUP_CLEAR) return false;
  for (const g of map.gates ?? []) if (shapeDist(p, g.wall) < CLEAR) return false;
  for (const t of map.transitions ?? []) if (shapeDist(p, t.area) < CLEAR) return false;
  for (const pit of map.pits ?? []) if (shapeDist(p, pit.footprint) < CLEAR) return false;
  for (const d of map.dropOffs ?? []) if (d.layer === prop.layer && segDist(p, d.from, d.to) < CLEAR) return false;
  return true;
}

// One prop of `kind` in `area`, from up to 40 seeded scatter attempts.
let attempt = seed * 1000;
function one(kind, area, layer) {
  for (let k = 0; k < 40; k++) {
    const next = scatterDecor(map, { kind, area, count: 1, layer, seed: attempt++ });
    const added = next.decor[next.decor.length - 1];
    if (next.decor.length > map.decor.length && clear(added)) {
      map = next;
      return added;
    }
  }
  return undefined;
}

// --- cluster centres: wall corners on the ground floor, deck corners inset on the decks ---
const rect = (c, r) => ({ kind: "rect", x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r });
const floors = [map.groundLayer, ...new Set(map.decks.map((d) => d.layer))];
const NOT_A_FLOOR = /^(bridge-|pier|arch)/;
const quadOf = ({ c }) => (c.x < map.width / 2 ? 0 : 1) + (c.y < map.height / 2 ? 0 : 2);
function spread(list) {
  // Shuffle, then deal round the four quadrants so clusters spread over the map.
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng.nextFloat() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const byQuad = [0, 1, 2, 3].map((q) => list.filter((e) => quadOf(e) === q));
  const out = [];
  for (let i = 0; byQuad.some((q) => q.length > i); i++) for (const q of byQuad) if (q[i]) out.push(q[i]);
  return out;
}
const groundCentres = spread(
  map.walls.filter((w) => w.layer === map.groundLayer).flatMap((w) => verts(w).map((c) => ({ c, layer: w.layer }))),
);
const deckCentres = spread(
  map.decks
    .filter((d) => !NOT_A_FLOOR.test(d.look))
    .flatMap((d) => {
      const v = verts(d.footprint);
      const xs = v.map((p) => p.x), ys = v.map((p) => p.y);
      if (Math.max(...xs) - Math.min(...xs) < 200 || Math.max(...ys) - Math.min(...ys) < 200) return [];
      const mid = { x: xs.reduce((a, b) => a + b) / v.length, y: ys.reduce((a, b) => a + b) / v.length };
      const inset = (p) => {
        const len = Math.hypot(mid.x - p.x, mid.y - p.y) || 1;
        const k = Math.min(80, len / 2) / len;
        return { x: p.x + (mid.x - p.x) * k, y: p.y + (mid.y - p.y) * k };
      };
      return v.map((p) => ({ c: inset(p), layer: d.layer, deck: true }));
    }),
);

const kinds = FAMILY[family];
let ground = 0;
const kindOffset = Math.floor(rng.nextFloat() * kinds.ground.length);
const usedKinds = new Set();
let turn = 0;
function fill(centres, quota) {
  let placed = 0;
  for (let i = 0; placed < quota && i < centres.length * 4; i++) {
    const { c, layer, deck } = centres[i % centres.length];
    const kind = kinds.ground[(turn++ + kindOffset) % kinds.ground.length];
    const n = 1 + Math.floor(rng.nextFloat() * (deck ? 2 : 3));
    for (let k = 0; k < n && placed < quota; k++) {
      if (one(kind, rect(c, deck ? 80 : 110), layer)) {
        placed++;
        usedKinds.add(kind);
      }
    }
  }
  return placed;
}
ground += fill(deckCentres, Math.round(Number(groundN) * 0.3));
ground += fill(groundCentres, Number(groundN) - ground);

// --- wall pieces: spread over the four quadrants of each floor ---
const quads = [0, 1].flatMap((qx) => [0, 1].map((qy) => ({ kind: "rect", x: (qx * map.width) / 2, y: (qy * map.height) / 2, width: map.width / 2, height: map.height / 2 })));
let wall = 0;
const wallKinds = new Set();
for (let i = 0; wall < Number(wallN) && i < Number(wallN) * 6; i++) {
  const kind = wallKinds.size < 3 ? kinds.wall[wallKinds.size] : pick(kinds.wall);
  const layer = floors[i % floors.length];
  if (one(kind, quads[i % 4], layer)) {
    wall++;
    wallKinds.add(kind);
  }
}

// --- lit pieces: an unlit bracket's spot turned lit, its light beside it; alternate halves ---
const lights = raw.lighting.lights;
const lightsBefore = lights.length;
let lit = 0;
for (let i = 0; lit < Number(litN) && i < 40; i++) {
  const half = { kind: "rect", x: lit % 2 === 0 ? 0 : map.width / 2, y: 0, width: map.width / 2, height: map.height };
  const layer = floors[i % floors.length];
  const spot = one("torch-bracket-unlit", half, layer);
  if (!spot) continue;
  const n = lights.filter((l) => l.id.startsWith("torch-gothic-")).length + 1;
  lights.push({ id: `torch-gothic-${n}`, position: { ...spot.at }, layer, radius: 150, colour: 16756832, intensity: 0.6, flicker: 0.3 });
  const taken = new Set(map.decor.map((d) => d.id));
  let k = 1;
  while (taken.has(`torch-bracket-lit-${k}`)) k++;
  map = { ...map, decor: map.decor.map((d) => (d === spot ? { ...d, id: `torch-bracket-lit-${k}`, kind: "torch-bracket-lit" } : d)) };
  lit++;
}

// Splice only the two arrays into the file's own text, so the rest keeps its shape.
const item = (o) => `{\n${Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}`;
function splice(text, key, list, kept) {
  const start = text.indexOf(`"${key}": [`) + key.length + 4;
  let depth = 1, end = start + 1;
  for (; depth > 0; end++) { if (text[end] === "[") depth++; else if (text[end] === "]") depth--; }
  const close = end - 1;
  const added = list.slice(kept).map(item).join(",\n");
  if (added === "") return text;
  return `${text.slice(0, close).trimEnd()}${kept > 0 ? "," : ""}\n${added}\n${text.slice(close)}`;
}
let text = readFileSync(file, "utf8");
text = splice(text, "decor", map.decor, raw.decor.length);
text = splice(text, "lights", lights, lightsBefore);
writeFileSync(file, text);
console.log(`${mapId}: ground ${ground} (${usedKinds.size} kinds) wall ${wall} (${wallKinds.size} kinds) lit ${lit}; decor ${map.decor.length}, lights ${lights.length}`);
