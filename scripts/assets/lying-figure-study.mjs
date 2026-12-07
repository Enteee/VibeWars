/* eslint-disable @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call, @typescript-eslint/restrict-plus-operands, @typescript-eslint/restrict-template-expressions, @typescript-eslint/no-unused-vars -- an untyped SVG generator: points and slices are plain arrays and numbers go into strings. */
// Lying figure study (#4315, for #4286, epic #3974): what a knocked-down stacked
// figure's slices are. Two proposals, both computed from the REAL standing slices
// (sprite-stack.ts), drawn through the real stackLayers/stackTones:
//   A  dedicated low shapes per body region (head ellipse, torso slab, leg capsules)
//   B  "laid down": the standing figure's front-back depth becomes its height
//      off the ground; each standing polygon is a rounded bar along the body's
//      back axis, sliced every STACK_STEP like any solid (ADR-0057).
// The card's own strips (a standing slice's extent, a lift of half its depth) are
// drawn too, as the baseline that read as a picket fence.
//
// Units: body radii; x forward, y right; slice lift counts STACK_STEPs off the ground.
// Usage: node scripts/assets/lying-figure-study.mjs
//   writes docs/art/lying-figure-study.{png,md}  (needs rsvg-convert or inkscape, and magick)
import { execFileSync } from "node:child_process";
import { writeFileSync, statSync, mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import "./ts-resolve.mjs";

const sp = await import("../../apps/web/src/render/sprite-stack.ts");
const {
  STACK_STEP,
  STACK_OUTLINE,
  stackLayers,
  stackSlices,
  stackTones,
  creatureLayers,
  creatureSlices,
} = sp;
const { VIEW_SQUASH } = await import("../../apps/web/src/render/camera.ts");
const { PROFESSION_OUTFITS, WARRIOR_OUTFIT } =
  await import("../../apps/web/src/render/profession-outfits.ts");
const { HEIGHT_SCALE } = await import("../../apps/web/src/render/figure-body.ts");

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const BAKE_R = 21; // STACK_BAKE_RADIUS 14 x STACK_BAKE_SCALE 1.5
const hex = (n) => `#${n.toString(16).padStart(6, "0")}`;
const f2 = (n) => Math.round(n * 100) / 100;
const TEAM = { ally: 0x59c2ff, foe: 0xff7b72 };
const CAPE = { main: 0x4a3f66, trim: 0xc9a24a, emblem: "", palette: [] };
const OUTFIT = (id) => (id === "warrior" ? WARRIOR_OUTFIT : PROFESSION_OUTFITS[id]);
const PHYS = {
  normal: { height: "average", build: "average" },
  tall: { height: "tall", build: "average" },
  heavy: { height: "average", build: "heavy" },
  "tall+heavy": { height: "tall", build: "heavy" },
};
const MAX_Z = 0.66; // no bar lies higher than this
const PIVOT = 14; // stations from the feet to the frame's centre
const ZK = 0.85; // how thick a polygon's front-back depth lies up off the ground

// ---- the standing figure's polygons, read once -----------------------------------
const bbox = (pts) => {
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};
/** Every polygon of `slices` with its lift, tone and box. `limb`: out at the side (arm, pauldron). */
function cells(slices) {
  const out = [];
  for (const s of slices)
    for (const part of s.parts) {
      const b = bbox(part);
      out.push({
        lift: s.lift,
        tone: s.tone,
        light: s.light,
        alpha: s.alpha,
        ...b,
        limb: Math.abs((b.y0 + b.y1) / 2) > 0.5,
      });
    }
  return out;
}
const rectPoly = (x0, x1, y0, y1) => [
  { x: x0, y: y0 },
  { x: x1, y: y0 },
  { x: x1, y: y1 },
  { x: x0, y: y1 },
];
const ellPoly = (cx, cy, rx, ry, n = 14) =>
  Array.from({ length: n }, (_, i) => ({
    x: cx + rx * Math.cos((i / n) * 2 * Math.PI),
    y: cy + ry * Math.sin((i / n) * 2 * Math.PI),
  }));
/** Along-the-back position of station `k`: head toward the back (-x). */
const stationX = (k, hs) => -k * STACK_STEP * hs;

// ---- baseline: the card's strips ------------------------------------------------
export function stripsLying(slices, hs = 1) {
  const out = [];
  for (const s of slices) {
    const all = s.parts.flat();
    const b = bbox(all);
    const lift = Math.max(1, Math.round((b.x1 - b.x0) / 2 / STACK_STEP)) - 1;
    out.push({
      parts: [rectPoly(stationX(s.lift + 1, hs), stationX(s.lift, hs), b.y0, b.y1)],
      tone: s.tone,
      light: s.light,
      lift,
      rise: 0,
      alpha: s.alpha,
    });
  }
  return out;
}

// ---- A: dedicated low shapes per region -----------------------------------------
export function regionLying(slices, hs = 1) {
  const cs = cells(slices);
  const L = (k) => stationX(k, hs);
  const torsoStart = Math.min(...cs.filter((c) => c.tone === "team").map((c) => c.lift));
  const limbTop = Math.max(...cs.filter((c) => c.limb && c.lift < 18).map((c) => c.lift));
  const limbLow = Math.min(...cs.filter((c) => c.limb && c.lift < 18).map((c) => c.lift));
  const headStart = Math.min(
    ...cs.filter((c) => c.lift > limbTop && c.y1 < 0.5).map((c) => c.lift),
  );
  const out = [];
  const oval = (parts, tone, lights, lifts) => {
    for (let j = 0; j < lifts; j++) {
      const sh = (j / lifts) * 0.12;
      out.push({
        parts: parts.map(([cx, cy, rx, ry]) =>
          ellPoly(cx, cy, Math.max(0.05, rx - sh), Math.max(0.05, ry - sh)),
        ),
        tone,
        light: lights[0] + (lights[1] - lights[0]) * (j / Math.max(1, lifts - 1)),
        lift: j,
        rise: 0,
        alpha: 1,
      });
    }
  };
  // legs: one capsule each, as long as the standing legs are tall; the boots' toes up at the foot
  const legCells = cs.filter((c) => c.lift === 3 && !c.limb);
  const legTone = legCells[0]?.tone ?? "trouser";
  const legsLen = L(0) - L(torsoStart);
  oval(
    legCells.map((c) => [
      (L(1) + L(torsoStart)) / 2,
      (c.y0 + c.y1) / 2,
      Math.abs(L(1) - L(torsoStart)) / 2,
      (c.y1 - c.y0) / 2,
    ]),
    legTone,
    [0.55, 0.8],
    3,
  );
  const boots = cs.filter((c) => c.lift === 0 && c.tone === "boot");
  oval(
    boots.map((c) => [L(0.2) - 0.08, (c.y0 + c.y1) / 2, 0.24, (c.y1 - c.y0) / 2]),
    "boot",
    [0.7, 1],
    4,
  );
  // torso: slab from the waist to the shoulders in the body colour, belt band across
  const torso = cs.filter(
    (c) => c.lift >= torsoStart && c.lift <= limbTop && !c.limb && c.tone !== "cape",
  );
  const tw = Math.max(...torso.map((c) => c.y1));
  const tc = (L(torsoStart) + L(limbTop + 1)) / 2;
  const tl = Math.abs(L(torsoStart) - L(limbTop + 1)) / 2;
  const torsoTone = torso.find((c) => c.tone === "team")?.tone ?? "team";
  oval([[tc, 0, tl, tw]], torsoTone, [0.6, 1], 5);
  const belt = torso.find((c) => c.tone === "belt" || c.tone === "rope");
  if (belt)
    oval([[L(belt.lift + 0.5), 0, 0.5 * STACK_STEP * hs, belt.y1]], belt.tone, [0.8, 0.95], 5);
  // arms: capsule at each side, resting on the ground beside the torso
  const armTone = cs.find((c) => c.limb && c.lift === limbLow)?.tone ?? "skin";
  const armTop = cs.find((c) => c.limb && c.lift === limbTop)?.tone ?? armTone;
  oval(
    [-1, 1].map((sd) => [tc, sd * (tw + 0.14), tl * 0.92, 0.17]),
    armTone,
    [0.6, 0.9],
    2,
  );
  oval(
    [-1, 1].map((sd) => [tc - tl * 0.1, sd * (tw + 0.14), tl * 0.75, 0.12]),
    armTop,
    [0.85, 1.0],
    1,
  );
  // shoulders: a pauldron bar across the top of the torso when the outfit has one
  const sh = cs.filter((c) => c.lift > limbTop && c.lift < headStart && c.y1 > 0.5 && !c.limb);
  if (sh.length)
    oval(
      [[L(limbTop + 1.5), 0, 0.22 * hs, Math.max(...sh.map((c) => c.y1))]],
      sh[sh.length - 1].tone,
      [0.7, 1],
      4,
    );
  // head: an ellipsoid as deep (front-back) as the standing head, long on the axis
  const head = cs.filter((c) => c.lift >= headStart && c.tone !== "cape" && !c.limb);
  const hb = bbox(head.flatMap((c) => rectPoly(c.x0, c.x1, c.y0, c.y1)));
  const hl = (hb.x1 - hb.x0) / 2;
  const base = head.find((c) => c.lift === headStart + 3) ?? head[0];
  oval([[L(headStart) - hl * 0.9, 0, hl, (hb.y1 - hb.y0) / 2]], base.tone, [0.6, 1.05], 5);
  const visor = head.find((c) => c.tone === "visor");
  if (visor)
    out.push({
      parts: [ellPoly(L(headStart) - hl * 0.9, 0, hl * 0.55, (visor.y1 - visor.y0) / 2)],
      tone: "visor",
      light: 1,
      lift: 4,
      rise: 0,
      alpha: 1,
    });
  out.unshift(...capeSpread(cs, hs));
  return out;
}

/** The cape lies flat under the body and spreads out from the shoulders: two flat slices. */
function capeSpread(cs, hs) {
  const cape = cs.filter((c) => c.tone === "cape");
  if (cape.length === 0) return [];
  const k0 = Math.min(...cape.map((c) => c.lift));
  const k1 = Math.max(...cape.map((c) => c.lift)) + 3;
  const wmax = Math.max(...cape.map((c) => c.y1)) * 1.25;
  const pts = [];
  for (let k = k0; k <= k1 + 1; k++) {
    const t = (k - k0) / (k1 + 1 - k0);
    pts.push({ x: stationX(k, hs), y: wmax * (0.8 + 0.2 * Math.sin(t * Math.PI)) });
  }
  const poly = [...pts, ...pts.map((p) => ({ x: p.x, y: -p.y })).reverse()];
  return [
    { parts: [poly], tone: "cape", light: 0.4, lift: 0, rise: 0, alpha: 1 },
    {
      parts: [poly.map((p) => ({ x: p.x, y: p.y * 0.8 }))],
      tone: "cape",
      light: 0.5,
      lift: 0,
      rise: 0,
      alpha: 1,
    },
  ];
}

// ---- B: laid down ---------------------------------------------------------------
/**
 * Every standing polygon becomes a bar one station long along the back axis,
 * `y` wide as it was, its front-back depth lying up as height (x ZK), rounded
 * like an ellipse. A slice at height `h` is the bars taller than `h`; the dark
 * back is at the ground and the lit front on top. A bar at the side (an arm,
 * a pauldron) rests on the ground. Same tone, same `Tone` generic.
 */
export function laidLying(slices, hs = 1, { capeTone = "cape" } = {}) {
  const cs = cells(slices);
  const baseAt = new Map(); // the back plane of the torso column, per lift
  for (const c of cs)
    if (!c.limb && c.tone !== capeTone)
      baseAt.set(c.lift, Math.min(baseAt.get(c.lift) ?? Infinity, c.x0));
  const bars = [];
  for (const c of cs) {
    if (c.tone === capeTone) continue;
    const base = c.limb ? c.x0 : baseAt.get(c.lift);
    const z0 = (c.x0 - base) * ZK;
    // cloth that flares out wider than its neighbours (a skirt, a hem) falls flat
    const near = cs.filter(
      (q) => !q.limb && q.tone !== capeTone && q.lift !== c.lift && Math.abs(q.lift - c.lift) <= 2,
    );
    const flare =
      !c.limb && near.length > 0 && c.y1 > 1.3 * (near.reduce((m, q) => m + q.y1, 0) / near.length);
    const deep = flare ? STACK_STEP * 2 : Math.max(c.x1 - base, c.x0 - base + STACK_STEP) * ZK - z0;
    const z1 = z0 + Math.min(deep, MAX_Z);
    bars.push({ ...c, z0, z1, k: c.lift });
  }
  // one polygon per (height, tone): consecutive stations with the same width merge
  const maxJ = Math.max(...bars.map((b) => Math.ceil(b.z1 / STACK_STEP)));
  const out = [];
  for (let j = 0; j < maxJ; j++) {
    const h = (j + 0.5) * STACK_STEP;
    const byTone = new Map();
    for (const b of bars) {
      if (h < b.z0 || h >= b.z1) continue;
      const zc = (b.z0 + b.z1) / 2;
      const zh = (b.z1 - b.z0) / 2;
      const round = Math.sqrt(Math.max(0, 1 - ((h - zc) / zh) ** 2));
      const fall = 0.25 + 0.75 * round;
      const yc = (b.y0 + b.y1) / 2;
      const hw = ((b.y1 - b.y0) / 2) * fall;
      // lit by height within this bar: dark at the ground, bright on top
      const t = (h - b.z0) / (b.z1 - b.z0);
      const light = Math.min(1.05, (0.5 + 0.55 * t) * Math.min(1, 0.55 + b.light * 0.45) + 0.05);
      const arr = byTone.get(b.tone) ?? [];
      arr.push({ k: b.k, yc, hw, light, alpha: b.alpha, limb: b.limb });
      byTone.set(b.tone, arr);
    }
    for (const [tone, arr] of byTone) {
      const parts = [];
      let light = 0;
      for (const a of arr) light += a.light / arr.length;
      // group stations that touch, into one polygon per run and side
      const runs = [];
      for (const a of arr.sort((p, q) => p.k - q.k || p.yc - q.yc)) {
        const last = runs.find(
          (r) => r.at(-1).k + 1 >= a.k && r.at(-1).k <= a.k && Math.abs(r.at(-1).yc - a.yc) < 0.25,
        );
        if (last && last.at(-1).k !== a.k) last.push(a);
        else if (last) last.push(a);
        else runs.push([a]);
      }
      for (const r of runs) {
        const left = [];
        const right = [];
        const seen = new Set();
        for (const a of r) {
          if (seen.has(a.k)) continue;
          seen.add(a.k);
          left.push(
            { x: stationX(a.k, hs), y: a.yc - a.hw },
            { x: stationX(a.k + 1, hs), y: a.yc - a.hw },
          );
          right.push(
            { x: stationX(a.k, hs), y: a.yc + a.hw },
            { x: stationX(a.k + 1, hs), y: a.yc + a.hw },
          );
        }
        parts.push([...left, ...right.reverse()]);
      }
      out.push({ parts, tone, light, lift: j, rise: 0, alpha: arr[0].alpha });
    }
  }
  return [...capeSpread(cs, hs), ...out];
}

// ---- drawing --------------------------------------------------------------------
const d = (pts) => "M" + pts.map((p) => `${f2(p.x)},${f2(p.y)}`).join("L") + "Z";
/** `layers` (stackLayers output) at (x, y): outline 1 px under the fills, as the bake does. */
function draw(layers, x, y, px = 1, shadow) {
  let out = "";
  if (shadow) {
    const { r, facing, lying } = shadow;
    const back = lying ? 1.2 * r : 0;
    const [cx, cy] = [x - Math.cos(facing) * back, y - Math.sin(facing) * back * VIEW_SQUASH];
    out += `<ellipse transform="translate(${f2(cx)} ${f2(cy)}) scale(1 ${VIEW_SQUASH}) rotate(${f2((facing * 180) / Math.PI)})" rx="${f2((lying ? 1.5 : 0.7) * r)}" ry="${f2((lying ? 0.65 : 0.7) * r)}" fill="#000" opacity=".4"/>`;
  }
  let o = "";
  let fl = "";
  for (const l of layers) {
    const p = d(l.points.map((q) => ({ x: x + q.x * px, y: y + q.y * px })));
    o += `<path d="${p}"/>`;
    fl += `<path d="${p}" fill="${hex(l.colour)}"${l.alpha < 1 ? ` opacity="${l.alpha}"` : ""}/>`;
  }
  return (
    out +
    `<g fill="${hex(STACK_OUTLINE)}" stroke="${hex(STACK_OUTLINE)}" stroke-width="${2 * px}" stroke-linejoin="round">${o}</g>` +
    `<g shape-rendering="crispEdges">${fl}</g>`
  );
}
const txt = (x, y, t, s = 12, c = "#d7dee8", a = "start") =>
  `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" text-anchor="${a}">${t.replace(/&/g, "&amp;")}</text>`;

const FACE = { camera: Math.PI / 2, away: -Math.PI / 2, side: 0, mirror: Math.PI };
function body(id, team, phys, kind) {
  const outfit = OUTFIT(id);
  const standing = stackSlices("stand", outfit, undefined, phys);
  const tones = stackTones(TEAM[team], CAPE, outfit, undefined);
  const hs = HEIGHT_SCALE[phys.height];
  const sl = {
    standing,
    strips: stripsLying(standing, hs),
    A: regionLying(standing, hs),
    B: laidLying(standing, hs),
  }[kind];
  return (facing, r) => stackLayers(sl, facing, r, tones, phys.height);
}
const standingFig = (id, team, phys) => body(id, team, phys, "standing");
function creature(look, kind) {
  const standing = creatureSlices(look, "stand");
  const sl = { standing, B: standing && laidLying(standing, 1, { capeTone: -1 }) }[kind];
  return sl && ((facing, r) => creatureLayers(sl, facing, r));
}
const slicesOf = (id, phys, kind) => {
  const st = stackSlices("stand", OUTFIT(id), undefined, phys);
  const hs = HEIGHT_SCALE[phys.height];
  return { strips: stripsLying(st, hs), A: regionLying(st, hs), B: laidLying(st, hs) }[kind];
};

// frame size a lying figure needs: bbox over the 16 baked headings at the bake radius
function frameNeed(slices0, tones, phys) {
  // pivot at the middle of the body, not the feet: the frame then turns with it
  const mid = PIVOT * STACK_STEP * HEIGHT_SCALE[phys.height];
  const slices = slices0.map((s) => ({
    ...s,
    parts: s.parts.map((q) => q.map((pt) => ({ x: pt.x + mid, y: pt.y }))),
  }));
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  for (let h = 0; h < 16; h++) {
    const ls = stackLayers(slices, (h / 16) * 2 * Math.PI, BAKE_R, tones, phys.height);
    for (const l of ls)
      for (const p of l.points) {
        x0 = Math.min(x0, p.x);
        x1 = Math.max(x1, p.x);
        y0 = Math.min(y0, p.y);
        y1 = Math.max(y1, p.y);
      }
  }
  return { w: Math.ceil(2 * Math.max(-x0, x1)) + 2, h: Math.ceil(2 * Math.max(-y0, y1)) + 2 };
}
const countOf = (sl) => ({
  slices: sl.length,
  polys: sl.reduce((n, s) => n + s.parts.length, 0),
  lifts: Math.max(...sl.map((s) => s.lift)) + 1,
});

// ---- the sheet ------------------------------------------------------------------
const W = 1500;
let svg = "";
let y = 30;
const section = (t) => {
  svg += txt(20, y, t, 15, "#f0f3f8");
  y += 12;
};
const PR = 38; // magnified radius
const CELL = 150;

// 1. baseline vs A vs B, side + camera, one warrior and one monk, ally
section("1  Three ways to lie the same figure down (ally, heading toward the camera and side, x3)");
y += 20;
const cols1 = [
  ["standing", "standing"],
  ["strips", "card: strips"],
  ["A", "A: region shapes"],
  ["B", "B: laid down"],
];
for (const id of ["warrior", "monk", "necromancer", "ranger"]) {
  let x = 90;
  for (const [kind, label] of cols1) {
    for (const [fk, fl] of [
      ["camera", "camera"],
      ["side", "side"],
    ]) {
      const fn =
        kind === "standing"
          ? standingFig(id, "ally", PHYS.normal)
          : body(id, "ally", PHYS.normal, kind);
      svg += draw(
        fn(FACE[fk], PR),
        x + CELL / 2 - 20,
        y + 95,
        1,
        kind === "standing"
          ? { r: PR, facing: FACE[fk], lying: false }
          : { r: PR, facing: FACE[fk], lying: true },
      );
      if (id === "warrior")
        svg += txt(x + CELL / 2 - 20, y - 4, `${label} · ${fl}`, 10, "#8a95a6", "middle");
      x += CELL + 20;
    }
  }
  svg += txt(14, y + 100, id, 12, "#d7dee8");
  y += 140;
}
y += 10;

// 2. B at 4 headings + mirror, 4 professions x ally/foe
section("2  Proposal A: four headings (camera, away, side, mirrored side), ally and foe");
y += 6;
for (const id of [
  "warrior",
  "ranger",
  "monk",
  "elementalist",
  "necromancer",
  "mesmer",
  "assassin",
  "ritualist",
  "paragon",
  "dervish",
].slice(0, 6)) {
  let x = 90;
  for (const team of ["ally", "foe"])
    for (const fk of ["camera", "away", "side", "mirror"]) {
      svg += draw(body(id, team, PHYS.normal, "A")(FACE[fk], PR * 0.9), x + 60, y + 68, 1, {
        r: PR * 0.9,
        facing: FACE[fk],
        lying: true,
      });
      x += 170;
    }
  svg += txt(14, y + 70, id, 12);
  y += 100;
}
y += 10;

// 3. physiques
section(
  "3  Proposal A on the physiques: normal, tall, heavy, tall + heavy (warrior and monk, camera and side)",
);
y += 6;
for (const id of ["warrior", "monk"]) {
  let x = 90;
  for (const [pn, ph] of Object.entries(PHYS))
    for (const fk of ["camera", "side"]) {
      svg += draw(body(id, "ally", ph, "A")(FACE[fk], PR * 0.9), x + 70, y + 70, 1, {
        r: PR * 0.9,
        facing: FACE[fk],
        lying: true,
      });
      if (id === "warrior" && fk === "camera")
        svg += txt(x + 130, y - 4, pn, 10, "#8a95a6", "middle");
      x += 175;
    }
  svg += txt(14, y + 70, id, 12);
  y += 120;
}

// 4. creatures
section(
  "4  Creatures laid down by the same rule (stand left, lying right): spirit, ghost, beast, rat, guard, bone minion, horror",
);
y += 6;
{
  let x = 60;
  for (const look of [
    "spirit",
    "ghostly-hero",
    "beast",
    "rat",
    "guard",
    "bone-minion",
    "flesh-golem",
  ]) {
    const st = creature(look, "standing");
    const ly = creature(look, "B");
    if (st)
      svg += draw(st(FACE.camera, PR * 0.8), x + 30, y + 80, 1, {
        r: PR * 0.8,
        facing: FACE.camera,
        lying: false,
      });
    if (ly)
      svg += draw(ly(FACE.camera, PR * 0.8), x + 110, y + 80, 1, {
        r: PR * 0.8,
        facing: FACE.camera,
        lying: true,
      });
    svg += txt(x + 70, y + 125, look, 10, "#8a95a6", "middle");
    x += 200;
  }
  y += 150;
}

// 5. true size
section(
  "5  True size (1:1): zoom 1 (r 12 px) and zoom 2 (r 24 px), standing and lying, ally and foe, camera and side",
);
y += 20;
for (const [r, zl] of [
  [12, "zoom 1"],
  [24, "zoom 2"],
]) {
  let x = 90;
  svg += txt(14, y + 25, zl, 12);
  for (const id of ["warrior", "monk", "necromancer", "assassin"])
    for (const team of ["ally", "foe"]) {
      svg += draw(standingFig(id, team, PHYS.normal)(FACE.camera, r), x, y + 30, 1, {
        r,
        facing: FACE.camera,
        lying: false,
      });
      svg += draw(body(id, team, PHYS.normal, "A")(FACE.camera, r), x + 50, y + 38, 1, {
        r,
        facing: FACE.camera,
        lying: true,
      });
      svg += draw(body(id, team, PHYS.normal, "A")(FACE.side, r), x + 100 + r, y + 30, 1, {
        r,
        facing: FACE.side,
        lying: true,
      });
      x += 170 + r * 2;
    }
  y += r * 3 + 30;
}
const H = y + 20;
const out = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="sans-serif"><rect width="${W}" height="${H}" fill="#1b1d22"/>${svg}</svg>`;

// ---- numbers for the .md --------------------------------------------------------
const rows = [];
for (const [pn, ph] of Object.entries(PHYS)) {
  const st = stackSlices("stand", WARRIOR_OUTFIT, undefined, ph);
  const hs = HEIGHT_SCALE[ph.height];
  const tones = stackTones(TEAM.ally, CAPE, WARRIOR_OUTFIT, undefined);
  const row = { pn, standing: countOf(st) };
  for (const [k, sl] of [
    ["strips", stripsLying(st, hs)],
    ["A", regionLying(st, hs)],
    ["B", laidLying(st, hs)],
  ])
    row[k] = { ...countOf(sl), frame: frameNeed(sl, tones, ph) };
  rows.push(row);
}
const prof = Object.keys(PROFESSION_OUTFITS)
  .concat("warrior")
  .map((id) => {
    const st = stackSlices("stand", OUTFIT(id), undefined, PHYS.normal);
    const tones = stackTones(TEAM.ally, CAPE, OUTFIT(id), undefined);
    const b = laidLying(st, 1);
    return { id, standing: countOf(st), B: countOf(b), frame: frameNeed(b, tones, PHYS.normal) };
  });
const cre = [
  "spirit",
  "ghostly-hero",
  "beast",
  "rat",
  "guard",
  "priest",
  "guild-lord",
  "bone-minion",
  "bone-horror",
  "flesh-golem",
].map((look) => {
  const st = creatureSlices(look, "stand");
  if (!st) return { look };
  const b = laidLying(st, 1, { capeTone: -1 });
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  for (let h = 0; h < 16; h++)
    for (const l of creatureLayers(b, (h / 16) * 2 * Math.PI, BAKE_R))
      for (const p of l.points) {
        x0 = Math.min(x0, p.x);
        x1 = Math.max(x1, p.x);
        y0 = Math.min(y0, p.y);
        y1 = Math.max(y1, p.y);
      }
  return {
    look,
    standing: countOf(st),
    B: countOf(b),
    w: Math.ceil(2 * Math.max(-x0, x1)) + 2,
    up: Math.ceil(-y0) + 1,
    down: Math.ceil(y1) + 1,
  };
});

if (process.argv[2] === "--numbers") {
  console.log(JSON.stringify({ rows, prof, cre }, null, 1));
} else {
  const tmp = mkdtempSync(join(tmpdir(), "lying-"));
  const svgFile = join(tmp, "s.svg");
  writeFileSync(svgFile, out);
  const png = join(root, "docs", "art", "lying-figure-study.png");
  execFileSync("inkscape", [
    svgFile,
    "--export-type=png",
    `--export-filename=${join(tmp, "s.png")}`,
  ]);
  execFileSync("magick", [join(tmp, "s.png"), "-colors", "128", "-strip", "PNG8:" + png]);
  rmSync(tmp, { recursive: true });
  console.log(`png ${statSync(png).size} bytes`);
}
