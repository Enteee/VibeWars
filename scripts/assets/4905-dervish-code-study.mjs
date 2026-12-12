// #4905: the Dervish improved with the game's own stacker, no Pixellab. A study:
// nothing under apps/ or packages/ changes. Every variant is the current figure's
// slices (stackSlices) with some replaced or added, placed by stackLayers, the
// atlas's own bake path, so each is a candidate for a later outfit change.
//
//   node scripts/assets/4905-dervish-code-study.mjs
//
// Writes docs/art/4905-dervish-code-sheet.png (rows: current, V1a, V1b, V2, V3, V4;
// columns: the 9 baked headings, ally then foe), -match.png (game size on a map
// floor, 3x), -poses.png (V4 in stand, breath, walk and cast, 2x) and -small.png
// (current and V4 at a 16 px body, 4x), plus single frames under
// docs/art/4905-dervish-code/. Prints how far each variant leaves the 44x75 frame.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

import "./ts-resolve.mjs";

const {
  STACK_OUTLINE,
  STACK_BAKED_HEADINGS,
  bucketFacing,
  ellipse,
  stackLayers,
  stackSlices,
  stackTones,
} = await import("../../apps/web/src/render/sprite-stack.ts");
const { accentOf, outfitOf } = await import("../../apps/web/src/render/profession-outfits.ts");
const { AVERAGE_BODY } = await import("../../apps/web/src/render/figure-body.ts");

/** @typedef {{ x: number, y: number }} Pt */
/** @typedef {import("../../apps/web/src/render/sprite-stack.ts").StackSlice} Slice */
/** @typedef {import("../../apps/web/src/render/sprite-stack.ts").StackTone} Tone */
/** @typedef {import("../../apps/web/src/render/sprite-stack.ts").StackPose} Pose */
/** @typedef {import("../../apps/web/src/render/sprite-stack.ts").StackLayer} Layer */
/** @typedef {"dervish" | "warrior"} ProfessionId */
/** @typedef {"current" | "v1a" | "v1b" | "v2" | "v3" | "v4"} Variant */
/** @typedef {"ally" | "foe"} Team */
/** @typedef {(parts: Pt[][], tone: Tone, light: number, lift: number) => void} Put */

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const art = join(root, "docs", "art");
const dir = join(art, "4905-dervish-code");
mkdirSync(dir, { recursive: true });

const W = 44;
const H = 75;
const FEET_Y = 63;
const R = 14 * 1.5;
/** @type {Record<Team, number>} */
const TEAMS = { ally: 0x59c2ff, foe: 0xff7b72 };
const hex = (/** @type {number} */ n) => `#${n.toString(16).padStart(6, "0")}`;
const s = (/** @type {number} */ n) => String(n);

/**
 * An ellipse whose rim rises and falls `folds` times by `depth`: a skirt's folds seen from above.
 * @param {number} cx
 * @param {number} cy
 * @param {number} rx
 * @param {number} ry
 * @param {number} folds
 * @param {number} depth
 * @returns {Pt[]}
 */
function folded(cx, cy, rx, ry, folds, depth) {
  const n = 36;
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + depth * Math.cos(folds * a);
    return { x: cx + rx * k * Math.cos(a), y: cy + ry * k * Math.sin(a) };
  });
}

/**
 * A crescent blade: an outer arc round `cx`,`cy` from `a0` to `a1`, back along an
 * inner arc `thick` nearer, thickest mid-sweep and pointed at both ends.
 * @param {number} cx
 * @param {number} cy
 * @param {number} ro
 * @param {number} thick
 * @param {number} a0
 * @param {number} a1
 * @returns {Pt[]}
 */
function crescent(cx, cy, ro, thick, a0, a1) {
  const n = 10;
  const outer = Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return { x: cx + ro * Math.cos(a), y: cy + ro * Math.sin(a) };
  });
  const inner = Array.from({ length: n + 1 }, (_, i) => {
    const a = a1 - ((a1 - a0) * i) / n;
    const rr = ro - thick * (0.25 + 0.75 * Math.sin(Math.PI * (i / n)));
    return { x: cx + rr * Math.cos(a), y: cy + rr * Math.sin(a) };
  });
  return [...outer, ...inner];
}

/**
 * Centre of a part.
 * @param {readonly Pt[]} part
 * @returns {Pt}
 */
function centre(part) {
  const n = part.length;
  return part.reduce((c, p) => ({ x: c.x + p.x / n, y: c.y + p.y / n }), { x: 0, y: 0 });
}

/**
 * The figure's lift map: the skirt's team rings, the belt, the hands and sleeves
 * (two parts each), and the head: the turban is the last 7 lifts, gold on top.
 * @param {readonly Slice[]} slices
 */
function anatomy(slices) {
  const top = Math.max(...slices.map((x) => x.lift));
  const head0 = top - 6;
  const belt = slices.find((x) => x.tone === "rope")?.lift ?? 10;
  const skirt = slices.filter((x) => x.tone === "team" && x.lift < belt).map((x) => x.lift);
  const hands = slices.filter((x) => x.tone === "skin" && x.parts.length === 2);
  const sleeves = slices.filter((x) => x.tone === "cloth" && x.parts.length === 2);
  return { top, head0, belt, skirt, hands, sleeves };
}
/** @typedef {ReturnType<typeof anatomy>} Anatomy */

/**
 * A pusher adding to `out` at an explicit lift, with the figure's `rise`.
 * @param {Slice[]} out
 * @param {number} rise
 * @returns {Put}
 */
const putter = (out, rise) => (parts, tone, light, lift) => {
  out.push({ parts, tone, light, lift, rise, alpha: 1 });
};

/**
 * V2: a deep cowl in place of the turban: draped wide at the shoulders, leaning back
 * to a peak, a dark opening with the face lit in it, a thin gold brow band.
 * @param {readonly Slice[]} slices
 * @param {Anatomy} a
 * @returns {Slice[]}
 */
function hood(slices, { head0 }) {
  const base = slices.find((x) => x.lift === head0);
  const cx = centre(base?.parts[0] ?? []).x;
  const out = slices.filter((x) => x.lift < head0);
  const put = putter(out, base?.rise ?? 0);
  const radii = [0.56, 0.52, 0.48, 0.45, 0.4, 0.3, 0.16];
  radii.forEach((r, i) => {
    const lift = head0 + i;
    const back = cx - 0.07 * i;
    put([ellipse(back, 0, r * 1.05, r)], "cloth", 0.62 + 0.065 * i, lift);
    if (i === 2 || i === 3) {
      put([ellipse(back + r * 0.6, 0, 0.24, 0.3, 12)], "visor", 1, lift);
      put([ellipse(back + r * 0.66, 0, 0.16, 0.22, 10)], "skin", 0.95, lift);
    }
    if (i === 2) {
      put([ellipse(back, 0, r * 1.1, r * 1.06)], "gold", 1, lift);
    }
  });
  return out;
}

/**
 * V3: a flared, folded robe: the skirt widens to a 1.0-radius hem with 8 folds, a
 * hem trim in the secondary accent, 8 ridge highlights per ring, and metal bracers
 * on the two lowest sleeve rings (the forearms).
 * @param {readonly Slice[]} slices
 * @param {Anatomy} a
 * @returns {Slice[]}
 */
function flared(slices, { skirt, sleeves }) {
  const lo = Math.min(...skirt);
  const hi = Math.max(...skirt);
  // Drop the skirt rings and the dark cloth under-hem; keep everything else.
  const out = slices.filter(
    (x) =>
      !(
        (x.tone === "team" || x.tone === "cloth") &&
        x.parts.length === 1 &&
        x.lift >= lo - 1 &&
        x.lift <= hi
      ),
  );
  const put = putter(out, 0);
  [1.0, 0.93, 0.85, 0.76].forEach((r, i) => {
    const lift = lo + i;
    const light = 0.58 + 0.08 * i;
    if (i === 0) {
      put([folded(0, 0, r * 0.74 * 1.07, r * 1.07, 8, 0.05)], "accent", 0.62, lift);
    }
    put([folded(0, 0, r * 0.74, r, 8, 0.05)], "team", light, lift);
    /** @type {Pt[][]} */
    const ridges = [];
    for (let k = 0; k < 8; k += 1) {
      const a = (k / 8) * Math.PI * 2;
      ridges.push(
        ellipse(
          r * 0.74 * 0.7 * Math.cos(a),
          r * 0.7 * Math.sin(a),
          0.07,
          0.26 * r,
          8,
          a + Math.PI / 2,
        ),
      );
    }
    put(ridges, "team", light + 0.09, lift);
  });
  const forearm = [...new Set(sleeves.map((x) => x.lift))].sort((p, q) => p - q).slice(0, 2);
  return out.map((x) =>
    x.tone === "cloth" && x.parts.length === 2 && forearm.includes(x.lift)
      ? {
          ...x,
          tone: /** @type {Tone} */ ("metal"),
          light: 0.95,
          parts: x.parts.map((p) => {
            const c = centre(p);
            return p.map((q) => ({ x: c.x + (q.x - c.x) * 1.2, y: c.y + (q.y - c.y) * 1.2 }));
          }),
        }
      : x,
  );
}

/**
 * V1: a two-handed scythe. `hold` "across": the shaft runs from the right hand at
 * the belt up across the chest to over the left shoulder, the blade curling back
 * toward the right. `hold` "upright": the shaft stands at the right side from the
 * belt to over the head, the blade sweeping forward and in. Both hands move onto
 * the shaft, the right where the pose put it, the left higher up.
 * @param {readonly Slice[]} slices
 * @param {Anatomy} a
 * @param {"across" | "upright"} hold
 * @returns {Slice[]}
 */
function scythe(slices, { belt, top, hands }, hold) {
  const out = slices.filter((x) => !hands.includes(x));
  const put = putter(out, hands[0]?.rise ?? 0);
  const handLifts = hands.map((x) => x.lift);
  const hand0 = handLifts[0] ?? belt + 1;
  const across = hold === "across";
  const rightHand = centre(hands[0]?.parts.find((p) => centre(p).y > 0) ?? [{ x: 0, y: 0.66 }]);
  const lo = belt;
  const hi = top + (across ? 1 : 2);
  const a = { x: rightHand.x + 0.05, y: rightHand.y + 0.1 };
  const b = across ? { x: 0.1, y: -0.62 } : { x: rightHand.x + 0.02, y: rightHand.y + 0.14 };
  const at = (/** @type {number} */ lift) => {
    const t = (lift - lo) / (hi - lo);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, t };
  };
  for (let lift = lo; lift <= hi; lift += 1) {
    const p = at(lift);
    put([ellipse(p.x, p.y, 0.085, 0.085, 6)], "leather", 0.55 + 0.45 * p.t, lift);
  }
  const left = at(hand0 + (across ? 6 : 5));
  const leftHand = across ? left : { x: left.x - 0.3, y: left.y - 0.2 };
  for (const lift of handLifts) {
    const p = at(lift);
    put(
      [ellipse(p.x, p.y, 0.15, 0.14, 10), ellipse(leftHand.x, leftHand.y, 0.15, 0.14, 10)],
      "skin",
      0.9,
      lift,
    );
  }
  if (!across) {
    for (let i = 0; i < 2; i += 1) {
      put([ellipse(left.x - 0.15, left.y - 0.1, 0.15, 0.14, 10)], "skin", 0.9, hand0 + 5 + i);
    }
  }
  const grip = at(lo + 1);
  put([ellipse(grip.x, grip.y, 0.11, 0.11, 6)], "rope", 0.9, lo + 1);
  const tip = at(hi);
  put([ellipse(tip.x, tip.y, 0.12, 0.12, 6)], "gold", 1, hi - 1);
  const sweep = across ? 1 : -1;
  const cx = tip.x + 0.3;
  const cy = tip.y + 0.2 * sweep;
  const a0 = Math.atan2(tip.y - cy, tip.x - cx);
  const a1 = a0 + sweep * Math.PI * 0.78;
  put([crescent(cx, cy, 0.42, 0.24, a0, a1)], "metal", 0.8, hi);
  put([crescent(cx, cy, 0.42, 0.15, a0 + sweep * 0.08, a1 - sweep * 0.04)], "metal", 1.1, hi + 1);
  return out;
}

const outfit = outfitOf("dervish");
const accent = accentOf("dervish");

/**
 * The variant's slices for `pose`.
 * @param {Variant} name
 * @param {Pose} pose
 * @returns {readonly Slice[]}
 */
function variant(name, pose) {
  const base = stackSlices(pose, outfit, accent, AVERAGE_BODY, false, true);
  const a = anatomy(base);
  switch (name) {
    case "current":
      return base;
    case "v1a":
      return scythe(base, a, "across");
    case "v1b":
      return scythe(base, a, "upright");
    case "v2":
      return hood(base, a);
    case "v3":
      return flared(base, a);
    case "v4": {
      const robed = flared(hood(base, a), a);
      return scythe(robed, anatomy(robed), "upright");
    }
  }
}

const pathOf = (/** @type {Layer} */ l) =>
  `M${l.points.map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join("L")}Z`;

/** How far each variant's layers leave the 44x75 box, in px, per side (any heading, any pose). */
/** @type {Partial<Record<string, { left: number, right: number, top: number }>>} */
const overflow = {};

/**
 * One frame's SVG at `ox`,`oy`: `name` for the Dervish, or another `profession` current.
 * @param {Variant} name
 * @param {Team} team
 * @param {number} bucket
 * @param {number} ox
 * @param {number} [oy]
 * @param {Pose} [pose]
 * @param {ProfessionId} [profession]
 */
function frameSvg(name, team, bucket, ox, oy = 0, pose = "stand", profession = "dervish") {
  const prof = outfitOf(profession);
  const acc = accentOf(profession);
  const slices =
    profession === "dervish"
      ? variant(name, pose)
      : stackSlices(pose, prof, acc, AVERAGE_BODY, false, true);
  const layers = stackLayers(
    slices,
    bucketFacing(bucket),
    R,
    stackTones(TEAMS[team], undefined, prof, acc),
    AVERAGE_BODY.height,
  );
  const xs = layers.flatMap((l) => l.points.map((p) => p.x));
  const ys = layers.flatMap((l) => l.points.map((p) => p.y));
  const key = profession === "dervish" ? name : profession;
  const o = overflow[key] ?? { left: 0, right: 0, top: 0 };
  overflow[key] = o;
  o.left = Math.max(o.left, -W / 2 - Math.min(...xs) + 1);
  o.right = Math.max(o.right, Math.max(...xs) - W / 2 + 1);
  o.top = Math.max(o.top, -FEET_Y - Math.min(...ys) + 1);
  return (
    `<g transform="translate(${s(ox + W / 2)} ${s(oy + FEET_Y)})">` +
    `<path d="${layers.map(pathOf).join("")}" fill="${hex(STACK_OUTLINE)}" stroke="${hex(STACK_OUTLINE)}" stroke-width="1" stroke-linejoin="round"/>` +
    layers.map((l) => `<path d="${pathOf(l)}" fill="${hex(l.colour)}"/>`).join("") +
    `</g>`
  );
}

/**
 * @param {string} svg
 * @param {number} w
 * @param {number} h
 * @param {string} file
 * @param {number} [zoom]
 */
function png(svg, w, h, file, zoom = 1) {
  const t = join(dir, "_t.svg");
  writeFileSync(
    t,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${s(w)}" height="${s(h)}" viewBox="0 0 ${s(w)} ${s(h)}">${svg}</svg>`,
  );
  const r = spawnSync("inkscape", [
    t,
    "-o",
    file,
    "-w",
    s(Math.round(w * zoom)),
    "--export-background-opacity=0",
  ]);
  if (r.status !== 0) throw new Error(String(r.stderr));
}

/** @param {string[]} args */
function magick(...args) {
  const r = spawnSync("magick", args);
  if (r.status !== 0) throw new Error(String(r.stderr));
}

/** @type {readonly Variant[]} */
const ROWS = ["current", "v1a", "v1b", "v2", "v3", "v4"];
const COLS = STACK_BAKED_HEADINGS;
/** @type {readonly Team[]} */
const TEAM_LIST = ["ally", "foe"];

// The sheet: a row per variant, the 9 headings for the ally then the foe, a gutter between.
const GUT = 4;
const sheetW = W * COLS.length * 2 + GUT;
let sheet = `<rect width="${s(sheetW)}" height="${s(H * ROWS.length)}" fill="#1c1a1a"/>`;
ROWS.forEach((name, row) => {
  TEAM_LIST.forEach((team, t) => {
    COLS.forEach((b, col) => {
      sheet += frameSvg(name, team, b, (t * COLS.length + col) * W + t * GUT, row * H);
    });
  });
});
png(sheet, sheetW, H * ROWS.length, join(art, "4905-dervish-code-sheet.png"));

// Single frames at heading 6 (the match shot's) for every row and team, and a Warrior.
for (const name of ROWS) {
  for (const team of TEAM_LIST) {
    png(frameSvg(name, team, 6, 0), W, H, join(dir, `${name}-${team}-6.png`));
  }
}
png(
  frameSvg("current", "ally", 6, 0, 0, "stand", "warrior"),
  W,
  H,
  join(dir, "warrior-ally-6.png"),
);

// V4 through the pose set at headings 6 (ally) and 10 (foe): the scythe follows the hands.
/** @type {readonly Pose[]} */
const POSES = ["stand", "breath-b", "contact-a", "pass-a", "cast"];
let poses = `<rect width="${s(W * POSES.length)}" height="${s(H * 2)}" fill="#1c1a1a"/>`;
POSES.forEach((pose, i) => {
  poses += frameSvg("v4", "ally", 6, i * W, 0, pose);
  poses += frameSvg("v4", "foe", 10, i * W, H, pose);
});
png(poses, W * POSES.length, H * 2, join(art, "4905-dervish-code-poses.png"), 2);

// The match shot, as #4891's: a Default-zoom floor from texture-pack-maps-z1.png, 3x.
// Left to right: current Warrior, current Dervish, V4 ally, V4 foe, current foe,
// and Pixellab's A7 Pro Flash Dervish (#4891, 64 px at 75%) for scale.
const floor = join(dir, "_floor.png");
magick(join(art, "texture-pack-maps-z1.png"), "-crop", "300x110+700+280", "+repage", floor);
/** @type {readonly (readonly [string, number])[]} */
const spots = [
  ["warrior-ally-6.png", 4],
  ["current-ally-6.png", 56],
  ["v4-ally-6.png", 108],
  ["v4-foe-6.png", 160],
  ["current-foe-6.png", 212],
];
const placed = spots.flatMap(([f, x]) => [join(dir, f), "-geometry", `+${s(x)}+20`, "-composite"]);
magick(
  floor,
  ...placed,
  ...[
    "(",
    join(dir, "a7-south.png"),
    "-filter",
    "point",
    "-resize",
    "75%",
    ")",
    "-geometry",
    "+256+32",
    "-composite",
  ],
  ...["-filter", "point", "-resize", "300%"],
  "PNG32:" + join(art, "4905-dervish-code-match.png"),
);

// At a 16 px body (visual-style §4): the frame scaled so the 47 px body is 16 px, then 4x point.
let small = "";
/** @type {readonly (readonly [Variant, Team])[]} */
const smallCols = [
  ["current", "ally"],
  ["v4", "ally"],
  ["current", "foe"],
  ["v4", "foe"],
];
smallCols.forEach(([name, team], i) => {
  small += frameSvg(name, team, 6, i * W * 2, 0) + frameSvg(name, team, 10, i * W * 2 + W, 0);
});
png(small, W * 8, H, join(dir, "_small.png"), 16 / 47);
magick(
  join(dir, "_small.png"),
  "-filter",
  "point",
  "-resize",
  "400%",
  "PNG32:" + join(art, "4905-dervish-code-small.png"),
);

for (const f of ["_t.svg", "_floor.png", "_small.png"]) spawnSync("rm", ["-f", join(dir, f)]);
// Palette PNGs: flat-shaded art, 255 colours lose nothing visible and a third of the bytes.
for (const f of ["sheet", "match", "poses"]) {
  const file = join(art, `4905-dervish-code-${f}.png`);
  magick(file, "-strip", "-dither", "None", "-colors", "255", "PNG8:" + file);
}

console.log("overflow px (left, right, top beyond the 44x75 frame; <= 0 fits) -> frame needed:");
for (const [k, v] of Object.entries(overflow)) {
  if (v === undefined) continue;
  const side = Math.max(0, v.left, v.right);
  const need = `${s(W + 2 * Math.ceil(side))}x${s(H + Math.ceil(Math.max(0, v.top)))}`;
  console.log(` ${k}: ${v.left.toFixed(1)} ${v.right.toFixed(1)} ${v.top.toFixed(1)} -> ${need}`);
}
