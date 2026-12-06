// #4905, second round: three Dervishes drawn from scratch, code only, that do not
// look like the stacked figure. Each is an SVG drawing parametrised by the facing,
// so one function gives all 16 headings; the study renders the 9 baked ones.
//
//   node scripts/assets/4905-dervish-rethink.mjs [preview]
//
//   A  "ink"     a true top-down figure, rotated per heading, cel-shaded, 2 px ink
//   B  "lantern" a chibi three-quarter figure, big hooded head, soft shading
//   C  "gothic"  a tall, pointed, tattered silhouette, a large scythe held high
//
// Writes docs/art/4905-dervish-rethink-sheet.png (per option: an ally row and a
// foe row, 9 headings), -big.png (headings 4, 6, 8, 12 at 4x), -match.png (on a
// map floor at 3x, next to the current Warrior and Dervish). `preview` writes only
// /tmp/4905-preview.png at 4x.

import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

import "./ts-resolve.mjs";

const { STACK_BAKED_HEADINGS, bucketFacing } =
  await import("../../apps/web/src/render/sprite-stack.ts");

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const art = join(root, "docs", "art");
const dir = join(art, "4905-dervish-code");
mkdirSync(dir, { recursive: true });

/** @typedef {"ally" | "foe"} Team */
/** @typedef {"ink" | "lantern" | "gothic"} Option */
/** @typedef {{ x: number, y: number }} Pt */

const W = 56;
const H = 88;
const FEET_Y = 78;
const CX = W / 2;
const INK = "#08080a";
/** @type {Record<Team, string>} */
const TEAM = { ally: "#59c2ff", foe: "#ff7b72" };
/** @type {Record<Team, string>} */
const TEAM_DARK = { ally: "#1f5f8a", foe: "#8a3a36" };
/** @type {Record<Team, string>} */
const TEAM_LIGHT = { ally: "#a8e2ff", foe: "#ffb8b0" };
const CLOTH = "#5a3a22";
const CLOTH_LIGHT = "#8a5a34";
const CLOTH_DARK = "#2e1c10";
const SKIN = "#c9a88c";
const STEEL = "#aab2bc";
const STEEL_LIGHT = "#e6ecf2";
const STEEL_DARK = "#4a525c";
const WOOD = "#4a3020";
const WOOD_LIGHT = "#7a5438";
const GOLD = "#d9b24e";
const BONE = "#d8d0b8";

const f2 = (/** @type {number} */ n) => n.toFixed(2);
const s = (/** @type {number} */ n) => String(n);

/**
 * A closed path through `pts`.
 * @param {readonly Pt[]} pts
 */
const poly = (pts) => `M${pts.map((p) => `${f2(p.x)} ${f2(p.y)}`).join("L")}Z`;

/**
 * A smooth closed curve through `pts` (Catmull-Rom as cubic Béziers).
 * @param {readonly Pt[]} pts
 */
function smooth(pts) {
  const n = pts.length;
  const at = (/** @type {number} */ i) => pts[((i % n) + n) % n] ?? { x: 0, y: 0 };
  let d = `M${f2(at(0).x)} ${f2(at(0).y)}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += `C${f2(c1.x)} ${f2(c1.y)} ${f2(c2.x)} ${f2(c2.y)} ${f2(p2.x)} ${f2(p2.y)}`;
  }
  return d + "Z";
}

/**
 * Points of r(a) round `cx`,`cy`, `n` of them.
 * @param {number} cx
 * @param {number} cy
 * @param {(a: number) => number} r
 * @param {number} [n]
 * @param {number} [ky]
 */
function polar(cx, cy, r, n = 48, ky = 1) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return { x: cx + r(a) * Math.cos(a), y: cy + r(a) * ky * Math.sin(a) };
  });
}

/**
 * A crescent: outer arc of `ro` from `a0` to `a1`, back along an inner arc
 * `thick` nearer, pointed at both ends.
 * @param {number} cx
 * @param {number} cy
 * @param {number} ro
 * @param {number} thick
 * @param {number} a0
 * @param {number} a1
 */
function crescent(cx, cy, ro, thick, a0, a1) {
  const n = 12;
  /** @type {Pt[]} */
  const pts = [];
  for (let i = 0; i <= n; i += 1) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push({ x: cx + ro * Math.cos(a), y: cy + ro * Math.sin(a) });
  }
  for (let i = 0; i <= n; i += 1) {
    const a = a1 - ((a1 - a0) * i) / n;
    const rr = ro - thick * (0.15 + 0.85 * Math.sin(Math.PI * (i / n)));
    pts.push({ x: cx + rr * Math.cos(a), y: cy + rr * Math.sin(a) });
  }
  return pts;
}

/**
 * Shared gradients for a team, `id`-prefixed so a sheet can hold many.
 * @param {string} id
 * @param {Team} team
 */
function defs(id, team) {
  const g = (/** @type {string} */ name, /** @type {string} */ body) =>
    `<${body.startsWith("r") ? "radialGradient" : "linearGradient"} id="${id}-${name}" ${body.slice(1)}>`;
  return (
    `<defs>` +
    `${g("robe", `l x1="0" y1="1" x2="0" y2="0"`)}<stop offset="0" stop-color="${TEAM_DARK[team]}"/><stop offset="0.55" stop-color="${TEAM[team]}"/><stop offset="1" stop-color="${TEAM_LIGHT[team]}"/></linearGradient>` +
    `${g("robeTop", `r cx="0.38" cy="0.3" r="0.75"`)}<stop offset="0" stop-color="${TEAM_LIGHT[team]}"/><stop offset="0.45" stop-color="${TEAM[team]}"/><stop offset="1" stop-color="${TEAM_DARK[team]}"/></radialGradient>` +
    `${g("hood", `r cx="0.35" cy="0.25" r="0.8"`)}<stop offset="0" stop-color="${CLOTH_LIGHT}"/><stop offset="0.5" stop-color="${CLOTH}"/><stop offset="1" stop-color="${CLOTH_DARK}"/></radialGradient>` +
    `${g("hoodSide", `l x1="0" y1="1" x2="0" y2="0"`)}<stop offset="0" stop-color="${CLOTH_DARK}"/><stop offset="0.6" stop-color="${CLOTH}"/><stop offset="1" stop-color="${CLOTH_LIGHT}"/></linearGradient>` +
    `${g("steel", `l x1="0" y1="0" x2="1" y2="1"`)}<stop offset="0" stop-color="${STEEL_LIGHT}"/><stop offset="0.5" stop-color="${STEEL}"/><stop offset="1" stop-color="${STEEL_DARK}"/></linearGradient>` +
    `${g("foot", `l x1="0" y1="1" x2="0" y2="0"`)}<stop offset="0" stop-color="${INK}"/><stop offset="1" stop-color="#2a2a30"/></linearGradient>` +
    `</defs>`
  );
}

/** Stroke attributes for the ink outline. */
const ink = (/** @type {number} */ w) =>
  `stroke="${INK}" stroke-width="${f2(w)}" stroke-linejoin="round" stroke-linecap="round"`;

/* ------------------------------------------------------------------ A: ink */

/**
 * A: a true top-down figure, drawn facing up, rotated to the facing.
 * The robe fans out behind, folds radiate from the shoulders, the hood is a
 * pointed oval with its dark opening at the front, the scythe lies across.
 * @param {string} id
 * @param {Team} team
 * @param {number} facing
 */
function inkFigure(id, team, facing) {
  const deg = ((facing + Math.PI / 2) * 180) / Math.PI;
  const cy = FEET_Y - 24;
  // The robe: a smooth teardrop, long behind (+y), with a gold hem line and folds.
  const robe = polar(0, 2, (a) => 13 + 9 * Math.max(0, Math.sin(a)) ** 1.5, 48, 1.1);
  const robeD = smooth(robe);
  let folds = "";
  for (const a of [1.1, 1.57, 2.04]) {
    const r = (13 + 9 * Math.sin(a) ** 1.5) * 1.1;
    folds += `<path d="M${f2(3 * Math.cos(a))} ${f2(2 + 4 * Math.sin(a))} Q${f2(r * 0.6 * Math.cos(a) * 1.3)} ${f2(2 + r * 0.6 * Math.sin(a))} ${f2(r * 0.93 * Math.cos(a))} ${f2(2 + r * 0.93 * Math.sin(a))}" stroke="${TEAM_DARK[team]}" stroke-width="1.5" stroke-opacity="0.85" fill="none" stroke-linecap="round"/>`;
  }
  // Shoulders: the lit top of the body; a sash across; sleeves and hands in front.
  const shoulders =
    `<ellipse cx="0" cy="0" rx="13" ry="8" fill="url(#${id}-robeTop)" ${ink(1.6)}/>` +
    `<path d="M-9 -4 Q0 -8.5 9 -4" stroke="${TEAM_LIGHT[team]}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-opacity="0.9"/>`;
  const sash = `<path d="${poly([
    { x: 10, y: -4 },
    { x: 13, y: 0 },
    { x: -7, y: 8 },
    { x: -11, y: 5 },
  ])}" fill="${GOLD}" ${ink(1)}/>`;
  const sleeves = `<ellipse cx="-11.5" cy="-2" rx="4.5" ry="4" fill="${TEAM_DARK[team]}" ${ink(1.3)}/><ellipse cx="11.5" cy="-3" rx="4.5" ry="4" fill="${TEAM_DARK[team]}" ${ink(1.3)}/>`;
  // Scythe: carried across the chest, in front of the body, the blade forward of the right shoulder.
  const tipL = { x: -16, y: -4 };
  const tipR = { x: 13, y: -11 };
  const shaft =
    `<line x1="${f2(tipL.x)}" y1="${f2(tipL.y)}" x2="${f2(tipR.x)}" y2="${f2(tipR.y)}" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>` +
    `<line x1="${f2(tipL.x)}" y1="${f2(tipL.y)}" x2="${f2(tipR.x)}" y2="${f2(tipR.y)}" stroke="${WOOD}" stroke-width="2.6" stroke-linecap="round"/>` +
    `<line x1="${f2(tipL.x + 0.5)}" y1="${f2(tipL.y - 0.9)}" x2="${f2(tipR.x - 0.5)}" y2="${f2(tipR.y - 0.9)}" stroke="${WOOD_LIGHT}" stroke-width="0.8" stroke-linecap="round"/>` +
    `<circle cx="${f2(tipL.x)}" cy="${f2(tipL.y)}" r="2" fill="${BONE}" ${ink(1)}/>`;
  const bladeC = { x: tipR.x + 3, y: tipR.y - 9 };
  const bladeA0 = Math.atan2(tipR.y - bladeC.y, tipR.x - bladeC.x);
  const bladePts = crescent(
    bladeC.x,
    bladeC.y,
    Math.hypot(3, 9),
    4.4,
    bladeA0,
    bladeA0 - Math.PI * 1.05,
  );
  const blade =
    `<circle cx="${f2(tipR.x)}" cy="${f2(tipR.y)}" r="2.2" fill="${GOLD}" ${ink(1)}/>` +
    `<path d="${poly(bladePts)}" fill="url(#${id}-steel)" ${ink(1.5)}/>` +
    `<path d="${bladePts
      .slice(0, 13)
      .map((p, i) => `${i ? "L" : "M"}${f2(p.x)} ${f2(p.y)}`)
      .join("")}" fill="none" stroke="${STEEL_LIGHT}" stroke-width="1" stroke-linecap="round"/>`;
  const hands =
    `<path d="M-12 -2 L-7 -4.5" stroke="${STEEL}" stroke-width="2.4" stroke-linecap="round"/><path d="M6 -7.5 L11 -9.5" stroke="${STEEL}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<circle cx="-8.5" cy="-5.5" r="2.7" fill="${SKIN}" ${ink(1.1)}/><circle cx="8" cy="-9.5" r="2.7" fill="${SKIN}" ${ink(1.1)}/>`;
  // Hood: a wide teardrop, point at the back, a seam, the dark opening at the front.
  const hood = smooth([
    { x: 0, y: -10 },
    { x: 7.5, y: -6.5 },
    { x: 8.5, y: 0.5 },
    { x: 5, y: 8 },
    { x: 0, y: 13 },
    { x: -5, y: 8 },
    { x: -8.5, y: 0.5 },
    { x: -7.5, y: -6.5 },
  ]);
  const hoodG =
    `<g transform="translate(0 -3)"><path d="${hood}" fill="url(#${id}-hood)" ${ink(1.7)}/>` +
    `<path d="M0 -9 L0 11" stroke="${CLOTH_DARK}" stroke-width="1.3" stroke-opacity="0.7" stroke-linecap="round"/>` +
    `<path d="M-5 -6.5 Q0 -12.5 5 -6.5 Q0 -8 -5 -6.5Z" fill="${INK}"/>` +
    `<path d="M-2.4 -7.4 Q0 -6.6 2.4 -7.4" stroke="${SKIN}" stroke-width="1.3" fill="none" stroke-linecap="round"/>` +
    `<path d="M-6 -3 Q0 -4.5 6 -3" stroke="${GOLD}" stroke-width="1.4" fill="none" stroke-linecap="round"/>` +
    `</g>`;
  return (
    `<g transform="translate(${s(CX)} ${s(cy)}) rotate(${f2(deg)})">` +
    `<path d="${robeD}" fill="url(#${id}-robe)" ${ink(2)}/>` +
    `<path d="${robeD}" fill="none" stroke="${GOLD}" stroke-width="1.3" stroke-opacity="0.9" transform="translate(0 2) scale(0.9) translate(0 -2)"/>` +
    folds +
    sleeves +
    shoulders +
    sash +
    shaft +
    hands +
    blade +
    hoodG +
    `</g>`
  );
}

/* --------------------------------------------------------- B / C: 3/4 view */

/**
 * The three-quarter camera: a feature at azimuth `phi` (0 = forward) of a body
 * facing `facing` sits at screen x = r * dx, lower by a little of r * dy; `dy > 0` is
 * toward the viewer, in front.
 * @param {number} facing
 * @param {number} phi
 */
function view(facing, phi) {
  const a = facing + phi;
  return { dx: Math.cos(a), dy: Math.sin(a) };
}

/**
 * B "lantern": a chibi three-quarter Dervish: a bell robe with a trimmed hem,
 * a big hood with a lit face in its hollow, sleeves with bracers, an upright
 * scythe in the right hand, and a soft radial shading.
 * @param {string} id
 * @param {Team} team
 * @param {number} facing
 */
function lanternFigure(id, team, facing) {
  const fwd = view(facing, 0);
  const right = view(facing, Math.PI / 2);
  const left = view(facing, -Math.PI / 2);
  const base = FEET_Y - 2;
  const hemRx = 17;
  const hemRy = 6;
  const shoulderY = base - 30;
  const headY = base - 44;
  const headR = 11.5;

  // The robe: a bell, shoulders to hem, hem a half-ellipse toward the viewer.
  const robe = smooth([
    { x: -8, y: shoulderY },
    { x: -13, y: shoulderY + 14 },
    { x: -hemRx, y: base - 1 },
    { x: -hemRx * 0.6, y: base + hemRy * 0.9 },
    { x: 0, y: base + hemRy },
    { x: hemRx * 0.6, y: base + hemRy * 0.9 },
    { x: hemRx, y: base - 1 },
    { x: 13, y: shoulderY + 14 },
    { x: 8, y: shoulderY },
    { x: 0, y: shoulderY - 2 },
  ]);
  /** Folds on the robe's front, at azimuths -0.7, 0, 0.7, visible when in front. */
  let folds = "";
  for (const phi of [-0.75, -0.25, 0.25, 0.75]) {
    const v = view(facing, phi);
    if (v.dy < 0.15) continue;
    const xTop = v.dx * 6;
    const xBot = v.dx * 15;
    folds += `<path d="M${f2(xTop)} ${f2(shoulderY + 10)} Q${f2((xTop + xBot) / 2)} ${f2(base - 10)} ${f2(xBot)} ${f2(base + hemRy * (1 - Math.abs(v.dx)) * 0.8)}" stroke="${TEAM_DARK[team]}" stroke-width="1.3" stroke-opacity="${f2(0.4 + 0.45 * v.dy)}" fill="none" stroke-linecap="round"/>`;
  }
  // Hem trim: a band along the lower edge.
  const trim = `<path d="M${f2(-hemRx)} ${f2(base - 1)} Q${f2(-hemRx * 0.6)} ${f2(base + hemRy * 0.9)} 0 ${f2(base + hemRy)} Q${f2(hemRx * 0.6)} ${f2(base + hemRy * 0.9)} ${f2(hemRx)} ${f2(base - 1)}" stroke="${GOLD}" stroke-width="2.2" fill="none"/>`;
  // Feet peek out under the hem toward the viewer.
  const feet =
    fwd.dy > -0.3
      ? `<ellipse cx="${f2(-4 + fwd.dx * 2)}" cy="${f2(base + hemRy - 1)}" rx="3" ry="1.6" fill="url(#${id}-foot)"/><ellipse cx="${f2(4 + fwd.dx * 2)}" cy="${f2(base + hemRy - 1)}" rx="3" ry="1.6" fill="url(#${id}-foot)"/>`
      : "";
  // Sash: from the right shoulder across to the left hip, the visible part.
  const sashA = { x: right.dx * 7, y: shoulderY + 3 + right.dy * 2 };
  const sashB = { x: left.dx * 11, y: base - 8 + left.dy * 3 };
  const sashFront = (right.dy + left.dy) / 2 + fwd.dy * 0.8;
  const sash =
    sashFront > -0.1
      ? `<line x1="${f2(sashA.x)}" y1="${f2(sashA.y)}" x2="${f2(sashB.x)}" y2="${f2(sashB.y)}" stroke="${GOLD}" stroke-width="3.6" stroke-linecap="round" stroke-opacity="${f2(Math.min(1, 0.5 + sashFront))}"/><line x1="${f2(sashA.x)}" y1="${f2(sashA.y)}" x2="${f2(sashB.x)}" y2="${f2(sashB.y)}" stroke="${CLOTH_DARK}" stroke-width="0.7" stroke-opacity="0.5"/>`
      : "";
  // Arms: sleeves at the sides, hands with bracers; the right hand on the shaft.
  const arm = (/** @type {{dx: number, dy: number}} */ v, /** @type {boolean} */ holds) => {
    const x = v.dx * 13;
    const y = shoulderY + 8 + v.dy * 4;
    const hx = holds ? v.dx * 14.5 : v.dx * 14;
    const hy = holds ? y + 6 : y + 11;
    return (
      `<path d="${smooth([
        { x: x - 3.5, y: y - 4 },
        { x: x + 3.5, y: y - 4 },
        { x: hx + 3.2, y: hy - 2 },
        { x: hx - 3.2, y: hy - 2 },
      ])}" fill="url(#${id}-robe)" ${ink(1.4)}/>` +
      `<ellipse cx="${f2(hx)}" cy="${f2(hy - 2)}" rx="3.6" ry="1.9" fill="${STEEL}" ${ink(1)}/>` +
      `<circle cx="${f2(hx)}" cy="${f2(hy + 0.5)}" r="2.6" fill="${SKIN}" ${ink(1.1)}/>`
    );
  };
  const rightArm = arm(right, true);
  const leftArm = arm(left, false);
  // Scythe: upright in the right hand, leaning a little forward; the blade on top
  // curls toward the facing.
  const sx0 = right.dx * 14.5;
  const sy0 = base - 2;
  const sx1 = sx0 + fwd.dx * 4;
  const sy1 = headY - 22;
  const bladeC = { x: sx1 + fwd.dx * 10 + (fwd.dx >= 0 ? 1.5 : -1.5), y: sy1 + 5 };
  const bladeA0 = Math.atan2(sy1 - bladeC.y, sx1 - bladeC.x);
  const dirSign = fwd.dx >= 0 ? 1 : -1;
  const bladePts = crescent(
    bladeC.x,
    bladeC.y,
    11.5,
    4.8,
    bladeA0,
    bladeA0 + dirSign * Math.PI * 0.9,
  );
  const scythe =
    `<line x1="${f2(sx0)}" y1="${f2(sy0)}" x2="${f2(sx1)}" y2="${f2(sy1)}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` +
    `<line x1="${f2(sx0)}" y1="${f2(sy0)}" x2="${f2(sx1)}" y2="${f2(sy1)}" stroke="${WOOD}" stroke-width="2.2" stroke-linecap="round"/>` +
    `<line x1="${f2(sx0 - 0.6)}" y1="${f2(sy0)}" x2="${f2(sx1 - 0.6)}" y2="${f2(sy1)}" stroke="${WOOD_LIGHT}" stroke-width="0.7" stroke-linecap="round"/>` +
    `<circle cx="${f2(sx1)}" cy="${f2(sy1)}" r="2" fill="${GOLD}" ${ink(1)}/>` +
    `<path d="${poly(bladePts)}" fill="url(#${id}-steel)" ${ink(1.5)}/>` +
    `<path d="${bladePts
      .slice(0, 13)
      .map((p, i) => `${i ? "L" : "M"}${f2(p.x)} ${f2(p.y)}`)
      .join("")}" fill="none" stroke="${STEEL_LIGHT}" stroke-width="1" stroke-linecap="round"/>`;
  // Head: a big hood, peak leaning back, the hollow toward the facing with the face in it.
  const peak = { x: -fwd.dx * 7, y: headY - headR - 7 + Math.abs(fwd.dy) * 1 };
  const hood = smooth([
    { x: -headR, y: headY + 2 },
    { x: -headR * 0.95, y: headY - 5 },
    { x: peak.x - 3, y: headY - headR + 1 },
    peak,
    { x: peak.x + 3, y: headY - headR + 1 },
    { x: headR * 0.95, y: headY - 5 },
    { x: headR, y: headY + 2 },
    { x: headR * 0.8, y: headY + 9 },
    { x: 0, y: headY + 12 },
    { x: -headR * 0.8, y: headY + 9 },
  ]);
  const faceVis = fwd.dy;
  const fx = fwd.dx * 5.5;
  const fy = headY + 2.5;
  const hollowRx = 6.5 * Math.max(0.25, 1 - 0.55 * Math.abs(fwd.dx));
  const hollow =
    faceVis > -0.35
      ? `<ellipse cx="${f2(fx)}" cy="${f2(fy)}" rx="${f2(hollowRx)}" ry="7.5" fill="${INK}" opacity="${f2(Math.min(1, 0.7 + faceVis))}"/>` +
        (faceVis > 0
          ? `<path d="M${f2(fx - hollowRx * 0.8)} ${f2(fy + 1)} Q${f2(fx)} ${f2(fy + 9)} ${f2(fx + hollowRx * 0.8)} ${f2(fy + 1)} Q${f2(fx)} ${f2(fy + 5)} ${f2(fx - hollowRx * 0.8)} ${f2(fy + 1)}Z" fill="${SKIN}" opacity="${f2(Math.min(1, faceVis * 1.6))}"/>` +
            `<circle cx="${f2(fx - hollowRx * 0.38)}" cy="${f2(fy + 0.5)}" r="0.9" fill="${TEAM_LIGHT[team]}" opacity="${f2(Math.min(1, faceVis * 1.6))}"/><circle cx="${f2(fx + hollowRx * 0.38)}" cy="${f2(fy + 0.5)}" r="0.9" fill="${TEAM_LIGHT[team]}" opacity="${f2(Math.min(1, faceVis * 1.6))}"/>`
          : "")
      : "";
  const band = `<path d="M${f2(-headR * 0.97)} ${f2(headY - 2)} Q0 ${f2(headY - 2 + fwd.dy * 5)} ${f2(headR * 0.97)} ${f2(headY - 2)}" stroke="${GOLD}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
  const head = `<path d="${hood}" fill="url(#${id}-hood)" ${ink(1.7)}/>` + hollow + band;
  // Neck shadow where the hood meets the robe.
  const neck = `<ellipse cx="0" cy="${f2(shoulderY + 1)}" rx="9" ry="3" fill="${INK}" opacity="0.55"/>`;

  const rightBehind = right.dy < 0;
  const back = rightBehind ? scythe + rightArm : leftArm;
  const front = rightBehind ? leftArm : rightArm + scythe;
  return (
    `<g transform="translate(${s(CX)} 0)">` +
    back +
    `<path d="${robe}" fill="url(#${id}-robe)" ${ink(1.8)}/>` +
    folds +
    trim +
    feet +
    sash +
    neck +
    front +
    head +
    `</g>`
  );
}

/**
 * C "gothic": tall and pointed: a long hood with a black hollow, a ragged
 * mantle, a slim robe that flares into a tattered hem, long sleeves, bone
 * clasp, and a great scythe held high across the body. Darkness pools at
 * the feet; a rim light runs along the top edges.
 * @param {string} id
 * @param {Team} team
 * @param {number} facing
 */
function gothicFigure(id, team, facing) {
  const fwd = view(facing, 0);
  const right = view(facing, Math.PI / 2);
  const left = view(facing, -Math.PI / 2);
  const base = FEET_Y - 1;
  const shoulderY = base - 40;
  const headY = base - 52;
  const headR = 8.5;

  // The robe: slim to the knee, then a tattered flare of 9 points.
  /** @type {Pt[]} */
  const hem = [];
  const nPts = 11;
  for (let i = 0; i <= nPts; i += 1) {
    const t = i / nPts;
    const x = -16 + 32 * t;
    const dip = i % 2 === 0 ? 0 : -5;
    const curve = Math.sqrt(Math.max(0, 1 - (x / 16) ** 2)) * 5;
    hem.push({ x, y: base + curve + dip });
  }
  const robe = poly([
    { x: -7, y: shoulderY + 2 },
    { x: -9, y: shoulderY + 18 },
    { x: -16, y: base },
    ...hem.slice(1, -1),
    { x: 16, y: base },
    { x: 9, y: shoulderY + 18 },
    { x: 7, y: shoulderY + 2 },
  ]);
  // Folds: long vertical shadows on the front.
  let folds = "";
  for (const phi of [-0.6, 0, 0.6]) {
    const v = view(facing, phi);
    if (v.dy < 0.1) continue;
    folds += `<path d="M${f2(v.dx * 4)} ${f2(shoulderY + 14)} L${f2(v.dx * 12)} ${f2(base + 2)}" stroke="${INK}" stroke-width="1.6" stroke-opacity="${f2(0.25 + 0.35 * v.dy)}" stroke-linecap="round"/>`;
  }
  // Darkness pooling: a gradient overlay over the lower robe.
  const pool = `<path d="${poly([{ x: -16, y: base - 14 }, { x: 16, y: base - 14 }, ...hem.slice().reverse()])}" fill="url(#${id}-pool)"/>`;
  // Mantle: a ragged dark shoulder cape.
  const mantle = poly([
    { x: -15, y: shoulderY + 10 },
    { x: -12, y: shoulderY + 4 },
    { x: -14, y: shoulderY + 12 },
    { x: -8, y: shoulderY + 1 },
    { x: 0, y: shoulderY - 1 },
    { x: 8, y: shoulderY + 1 },
    { x: 14, y: shoulderY + 12 },
    { x: 12, y: shoulderY + 4 },
    { x: 15, y: shoulderY + 10 },
    { x: 10, y: shoulderY + 14 },
    { x: 0, y: shoulderY + 16 + fwd.dy * 2 },
    { x: -10, y: shoulderY + 14 },
  ]);
  // Clasp: a bone skull-like disc at the throat, forward.
  const clasp =
    fwd.dy > -0.2
      ? `<circle cx="${f2(fwd.dx * 4)}" cy="${f2(shoulderY + 7)}" r="2.4" fill="${BONE}" ${ink(1)}/>`
      : "";
  // Sleeves: long, pointed, hanging from the shoulders to below the hands.
  const sleeve = (
    /** @type {{dx: number, dy: number}} */ v,
    /** @type {number} */ handY,
    /** @type {number} */ handX,
  ) => {
    const x = v.dx * 10;
    const y = shoulderY + 6 + v.dy * 3;
    return (
      `<path d="${poly([
        { x: x - 3, y },
        { x: x + 3, y },
        { x: handX + 4.5, y: handY + 6 },
        { x: handX, y: handY + 10 },
        { x: handX - 4.5, y: handY + 6 },
      ])}" fill="url(#${id}-robe)" ${ink(1.5)}/>` +
      `<circle cx="${f2(handX)}" cy="${f2(handY)}" r="2.3" fill="${SKIN}" ${ink(1)}/>`
    );
  };
  // The scythe: held high across the body, lower right hand, upper left hand, the
  // blade over the left shoulder arching toward the facing.
  const lowX = right.dx * 11;
  const lowY = base - 20;
  const highX = left.dx * 9;
  const highY = shoulderY - 6;
  const dx = highX - lowX;
  const dy = highY - lowY;
  const len = Math.hypot(dx, dy) || 1;
  const ext = 24;
  const topX = highX + (dx / len) * ext;
  const topY = highY + (dy / len) * ext;
  const botX = lowX - (dx / len) * 6;
  const botY = lowY - (dy / len) * 6;
  const dirSign = fwd.dx >= 0 ? 1 : -1;
  const bladeC = { x: topX + fwd.dx * 8 + dirSign * 2, y: topY + 6 };
  const a0 = Math.atan2(topY - bladeC.y, topX - bladeC.x);
  const bladePts = crescent(bladeC.x, bladeC.y, 13, 5, a0, a0 + dirSign * Math.PI * 0.9);
  const shaft =
    `<line x1="${f2(botX)}" y1="${f2(botY)}" x2="${f2(topX)}" y2="${f2(topY)}" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>` +
    `<line x1="${f2(botX)}" y1="${f2(botY)}" x2="${f2(topX)}" y2="${f2(topY)}" stroke="${WOOD}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<line x1="${f2(botX + 0.5)}" y1="${f2(botY - 0.5)}" x2="${f2(topX + 0.5)}" y2="${f2(topY - 0.5)}" stroke="${WOOD_LIGHT}" stroke-width="0.7" stroke-linecap="round"/>` +
    `<circle cx="${f2(topX)}" cy="${f2(topY)}" r="2.2" fill="${BONE}" ${ink(1)}/>`;
  const blade =
    `<path d="${poly(bladePts)}" fill="url(#${id}-steel)" ${ink(1.6)}/>` +
    `<path d="${bladePts
      .slice(0, 13)
      .map((p, i) => `${i ? "L" : "M"}${f2(p.x)} ${f2(p.y)}`)
      .join("")}" fill="none" stroke="${STEEL_LIGHT}" stroke-width="1.1" stroke-linecap="round"/>`;
  const rightSleeve = sleeve(right, lowY, lowX);
  const leftSleeve = sleeve(left, highY, highX);
  // Head: a long hood, its point leaning back and up; the hollow is black, no face.
  const peak = { x: -fwd.dx * 9, y: headY - headR - 11 };
  const hood = smooth([
    { x: -headR - 1, y: headY + 3 },
    { x: -headR, y: headY - 4 },
    { x: peak.x - 2, y: headY - headR - 2 },
    peak,
    { x: peak.x + 2, y: headY - headR - 2 },
    { x: headR, y: headY - 4 },
    { x: headR + 1, y: headY + 3 },
    { x: headR * 0.9, y: headY + 9 },
    { x: 0, y: headY + 12 },
    { x: -headR * 0.9, y: headY + 9 },
  ]);
  const fx = fwd.dx * 4.5;
  const hollowRx = 5.5 * Math.max(0.2, 1 - 0.6 * Math.abs(fwd.dx));
  const hollow =
    fwd.dy > -0.3
      ? `<ellipse cx="${f2(fx)}" cy="${f2(headY + 3)}" rx="${f2(hollowRx)}" ry="7" fill="${INK}"/>` +
        (fwd.dy > 0.2
          ? `<circle cx="${f2(fx - hollowRx * 0.4)}" cy="${f2(headY + 2)}" r="0.9" fill="${TEAM_LIGHT[team]}" opacity="${f2(fwd.dy)}"/><circle cx="${f2(fx + hollowRx * 0.4)}" cy="${f2(headY + 2)}" r="0.9" fill="${TEAM_LIGHT[team]}" opacity="${f2(fwd.dy)}"/>`
          : "")
      : "";
  const rim = `<path d="M${f2(-headR)} ${f2(headY - 4)} Q${f2(peak.x - 2)} ${f2(headY - headR - 3)} ${f2(peak.x)} ${f2(peak.y + 1)}" stroke="${TEAM_LIGHT[team]}" stroke-width="1" fill="none" stroke-opacity="0.7" stroke-linecap="round"/>`;
  const head = `<path d="${hood}" fill="url(#${id}-hoodSide)" ${ink(1.7)}/>` + hollow + rim;

  const rightBehind = right.dy < 0;
  const leftBehind = left.dy < 0;
  const scytheBehind = (rightBehind && leftBehind) || (rightBehind && fwd.dy < -0.3);
  const back =
    (rightBehind ? rightSleeve : "") +
    (leftBehind ? leftSleeve : "") +
    (scytheBehind ? shaft + blade : "");
  const front =
    (rightBehind ? "" : rightSleeve) +
    (leftBehind ? "" : leftSleeve) +
    (scytheBehind ? "" : shaft + blade);
  const poolDef = `<defs><linearGradient id="${id}-pool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${INK}" stop-opacity="0"/><stop offset="1" stop-color="${INK}" stop-opacity="0.8"/></linearGradient></defs>`;
  return (
    `<g transform="translate(${s(CX)} 0)">` +
    poolDef +
    back +
    `<path d="${robe}" fill="url(#${id}-robe)" ${ink(1.8)}/>` +
    folds +
    pool +
    `<path d="${mantle}" fill="${CLOTH_DARK}" ${ink(1.5)}/>` +
    clasp +
    front +
    head +
    `</g>`
  );
}

/* ---------------------------------------------------------------- render */

/** @type {Record<Option, (id: string, team: Team, facing: number) => string>} */
const FIGURES = { ink: inkFigure, lantern: lanternFigure, gothic: gothicFigure };

/**
 * One frame at `ox`,`oy`.
 * @param {Option} option
 * @param {Team} team
 * @param {number} bucket
 * @param {number} ox
 * @param {number} oy
 */
function frame(option, team, bucket, ox, oy) {
  const id = `${option}-${team}`;
  return `<g transform="translate(${s(ox)} ${s(oy)})">${FIGURES[option](id, team, bucketFacing(bucket))}</g>`;
}

/** @param {Team} team */
const allDefs = (team) =>
  ["ink", "lantern", "gothic"].map((o) => defs(`${o}-${team}`, team)).join("");

/**
 * @param {string} body
 * @param {number} w
 * @param {number} h
 * @param {string} file
 * @param {number} [zoom]
 */
function png(body, w, h, file, zoom = 1) {
  const t = join(dir, "_t.svg");
  writeFileSync(
    t,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${s(w)}" height="${s(h)}" viewBox="0 0 ${s(w)} ${s(h)}">${allDefs("ally")}${allDefs("foe")}${body}</svg>`,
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

/** @type {readonly Option[]} */
const OPTIONS = ["ink", "lantern", "gothic"];
/** @type {readonly Team[]} */
const TEAMS = ["ally", "foe"];
const BIG = [4, 6, 8, 12];

if (process.argv[2] === "preview") {
  let body = `<rect width="${s(W * BIG.length * 2)}" height="${s(H * OPTIONS.length)}" fill="#3a3630"/>`;
  OPTIONS.forEach((o, row) => {
    BIG.forEach((b, col) => {
      body += frame(o, "ally", b, col * W, row * H);
      body += frame(o, "foe", b, (BIG.length + col) * W, row * H);
    });
  });
  png(body, W * BIG.length * 2, H * OPTIONS.length, "/tmp/4905-preview.png", 2);
  process.exit(0);
}

// The sheet: per option an ally row and a foe row, the 9 baked headings.
const cols = STACK_BAKED_HEADINGS.length;
let sheet = `<rect width="${s(W * cols)}" height="${s(H * OPTIONS.length * 2)}" fill="#1c1a1a"/>`;
OPTIONS.forEach((o, i) => {
  TEAMS.forEach((team, t) => {
    STACK_BAKED_HEADINGS.forEach((b, col) => {
      sheet += frame(o, team, b, col * W, (i * 2 + t) * H);
    });
  });
});
png(sheet, W * cols, H * OPTIONS.length * 2, join(art, "4905-dervish-rethink-sheet.png"));

// Big: headings 4, 6, 8, 12 (toward the viewer, three-quarter, side, away) at 4x, ally and foe.
let big = `<rect width="${s(W * BIG.length * 2 + 4)}" height="${s(H * OPTIONS.length)}" fill="#1c1a1a"/>`;
OPTIONS.forEach((o, row) => {
  BIG.forEach((b, col) => {
    big += frame(o, "ally", b, col * W, row * H);
    big += frame(o, "foe", b, (BIG.length + col) * W + 4, row * H);
  });
});
png(
  big,
  W * BIG.length * 2 + 4,
  H * OPTIONS.length,
  join(art, "4905-dervish-rethink-big.png"),
  1.75,
);

// Single frames at heading 6 for the match shot.
for (const o of OPTIONS) {
  for (const team of TEAMS) {
    png(frame(o, team, 6, 0, 0), W, H, join(dir, `${o}-${team}-6.png`));
  }
}

// Match: the floor as before, 3x. Warrior, current Dervish, then A, B, C ally, and A, B, C foe.
const floor = join(dir, "_floor.png");
magick(join(art, "texture-pack-maps-z1.png"), "-crop", "420x120+640+280", "+repage", floor);
/** @type {readonly (readonly [string, number, number])[]} */
const spots = [
  ["warrior-ally-6.png", 4, 28],
  ["current-ally-6.png", 48, 28],
  ["ink-ally-6.png", 96, 16],
  ["lantern-ally-6.png", 150, 16],
  ["gothic-ally-6.png", 204, 16],
  ["ink-foe-6.png", 262, 16],
  ["lantern-foe-6.png", 316, 16],
  ["gothic-foe-6.png", 370, 16],
];
const placed = spots.flatMap(([f, x, y]) => [
  join(dir, f),
  "-geometry",
  `+${s(x)}+${s(y)}`,
  "-composite",
]);
magick(
  floor,
  ...placed,
  "-filter",
  "point",
  "-resize",
  "300%",
  "PNG32:" + join(art, "4905-dervish-rethink-match.png"),
);

for (const f of ["_t.svg", "_floor.png"]) spawnSync("rm", ["-f", join(dir, f)]);
for (const f of ["sheet", "big", "match"]) {
  const file = join(art, `4905-dervish-rethink-${f}.png`);
  magick(file, "-strip", "-dither", "None", "-colors", "255", "PNG8:" + file);
}
console.log("done");
