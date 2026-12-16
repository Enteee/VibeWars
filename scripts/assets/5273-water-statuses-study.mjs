// #5305 Water Magic hexes and enchantments: the signature study board for
// the onBody hook. Ten skills (Ice Prison, Teinai's Prison, Winter's
// Embrace, Icy Shackles, Blurred Vision, Armor of Mist, Armor of Frost,
// Frigid Armor, Mist Form, Swirling Aura), four beats each: applied or
// cast, the still, later or moving, the end. Then the twelve Water slows
// side by side (five from #5296, three from #5299, four here), the bands
// at 3x with two three-status stacks and a crowd, a light-floor row and a
// dark-floor row. The ice is the #5296 vocabulary (water-study-vocab.mjs):
// white with a teal shadow, shards, mist with a rim, frost at the feet.
//
// A status look is a small signature mark that lives in its own band and
// lasts: one shape a player learns, never a cloud. The four slows here are
// feet marks like every Water slow, each with its own crystal shape; the
// one head hex sits across the eyes; the five enchantments sit on the body
// skin or just outside it and never over the head, where hex marks live.
// Blue marks friends, so there is no saturated blue beyond a glint stroke.
//
// Everything is at 1.4 px per unit, near the 1080p game zoom, on bodies of
// ACTOR_RADIUS 14 that also wear what the renderer already draws: the brass
// enchantment ring, the violet hex halo, the health bar and the cast bar.
// The marks are built from a vocabulary at a scale (`kit`), so the 3x and
// 2.4x stacks draw the same shapes through a bigger vocabulary.
//
// Run: node scripts/assets/5273-water-statuses-study.mjs
import {
  C,
  body,
  disc,
  f,
  line,
  panel,
  poly,
  prng,
  render,
  text,
} from "./skill-signature-study-lib.mjs";
import { waterVocab } from "./water-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {{ fill: string, dark: string, light: string }} Floor */
/** @typedef {ReturnType<typeof waterVocab>} Vocab */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = waterVocab(S);
const {
  WATER,
  TRAIN,
  HALL,
  RIVER_ICE,
  WET_SAND,
  BODY,
  TAU,
  u,
  feetAt,
  shatter,
  glitter,
  mist,
  curl,
  flake,
  frostBand,
  iceBlock,
  frostRime,
  droplets,
  wetMark,
  splash,
  hand,
  feet,
  roundedRime,
  needles,
  glassPanes,
} = V;

const BRASS = "#e8c27a";
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const R = u(BODY);

// ---- the body as the renderer draws it ---------------------------------------
//
// Bands above the centre, past the radius r (body-rings.ts, cast-badge.ts):
// stance band r+0.5..r+2, enchantment ring r+2.5..r+4, the bodies' outer
// limit r+6, health bar r+8..r+12, hex halo floor r+13, cast bar r+15..r+19.

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under it,
 * the body, over-body marks, then ring, bar, halo and cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
  let s = o.under ?? "";
  s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.enchanted) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 3.25 * Z)}" fill="none" stroke="${BRASS}" stroke-width="${f(1.5 * Z)}"/>`;
  }
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.hexed) {
    const cy = y - r - 13 * Z - 0.3 * r,
      pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + TAU / 12;
      pts.push([x + Math.cos(a) * r, cy + Math.sin(a) * 0.3 * r]);
    }
    s += line(pts.slice(0, 5), VIOLET, 2 * Z, 0.9);
  }
  if (o.cast !== undefined) {
    const top = y - r - 19 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * o.cast)}" height="${f(h)}" fill="${CAST_FILL}"/>`;
  }
  return s;
};

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number }} Actor */

/** A panel scene: ground art, bodies (each with its marks) back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure({ ...a, S: o.Z ?? S });
  s += o.air ?? "";
  return s;
};

/** A mark placed on an actor: its under and over strings merged in. @param {Actor} a @param {Mark[]} marks */
const wear = (a, ...marks) => ({
  ...a,
  under: (a.under ?? "") + marks.map((m) => m.under).join(""),
  over: (a.over ?? "") + marks.map((m) => m.over).join(""),
});

/** An over-only mark. */
const over = (/** @type {string} */ s) => ({ under: "", over: s });

/** A stroked ellipse. */
const ell = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ rx,
  /** @type {number} */ ry,
  /** @type {string} */ col,
  /** @type {number} */ w,
  a = 1,
  dash = "",
) =>
  `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"${dash}/>`;

/** A filled ellipse. */
const ellFill = (
  /** @type {number} */ cx,
  /** @type {number} */ cy,
  /** @type {number} */ rx,
  /** @type {number} */ ry,
  /** @type {string} */ col,
  a = 1,
) =>
  `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${col}" fill-opacity="${f(a)}"/>`;

// ---- the ten marks, through a vocabulary at a scale -----------------------------

/** The marks at the scale of `W`: every size in units, so a 3x stack is the same shape. @param {Vocab} W */
const kit = (W) => {
  const { u, feetAt, feetShadow, shard, glitter, mist, curl, bandLine, risingMotes, feet } = W;
  const R = u(BODY);

  /** Points along the feet ellipse from a0 to a1 at k, lifted `dy` px. @param {Pt} b */
  const bandArc = (
    b,
    /** @type {number} */ a0,
    /** @type {number} */ a1,
    k = 1,
    dy = 0,
    n = 14,
  ) => {
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const p = feetAt(b, a0 + ((a1 - a0) * i) / n, k);
      pts.push([p[0], p[1] + dy]);
    }
    return pts;
  };

  /** The cold cast hand: mist and glitter where the spell leaves. @param {Pt} h @param {Rnd} rnd */
  const coldHand = (h, rnd) => mist(h, u(6.5), 0.9, rnd) + glitter(h, 7, u(5.5), rnd, 0.95);

  /** Cold rising off the feet: mist at the feet and curls both sides. @param {Pt} b @param {Rnd} rnd */
  const coldFeet = (b, rnd, a = 1) =>
    mist(feet(b), u(9), 0.8 * a, rnd) +
    curl([b[0] + R * 1.1, b[1] + R * 0.7], u(9), a * 0.9, rnd, 1) +
    curl([b[0] - R * 1.1, b[1] + R * 0.7], u(7), a * 0.7, rnd, -1);

  /** A tapered wisp of mist from p along d for L px, w wide at its root. @param {Pt} p @param {Pt} d */
  const wisp = (p, d, /** @type {number} */ L, /** @type {number} */ w, a = 1, rimmed = false) => {
    const n = /** @type {Pt} */ ([-d[1], d[0]]);
    const tip = /** @type {Pt} */ ([p[0] + d[0] * L, p[1] + d[1] * L]);
    const mid = /** @type {Pt} */ ([p[0] + d[0] * L * 0.45, p[1] + d[1] * L * 0.45 - w * 0.3]);
    const l = /** @type {Pt} */ ([p[0] + n[0] * w * 0.5, p[1] + n[1] * w * 0.5]);
    const r = /** @type {Pt} */ ([p[0] - n[0] * w * 0.5, p[1] - n[1] * w * 0.5]);
    const ml = /** @type {Pt} */ ([mid[0] + n[0] * w * 0.3, mid[1] + n[1] * w * 0.3]);
    const mr = /** @type {Pt} */ ([mid[0] - n[0] * w * 0.3, mid[1] - n[1] * w * 0.3]);
    let s = poly([l, ml, tip, mr, r], WATER.mist, 0.5 * a);
    s += line([l, ml, tip], WATER.pale, u(0.6), 0.6 * a);
    if (rimmed) s += line([r, mr, tip], WATER.rim, u(0.6), 0.6 * a);
    return s;
  };

  /**
   * Ice Prison: a solid block of ice encasing both feet up to the shins. Low,
   * smooth, no cracks: an ice front face on the south half of the feet
   * ellipse, a pale top, the east third in teal shadow, a deep outline and a
   * glint on the top-west edge. `k` is how far it has grown (0..1).
   * @param {Pt} b @param {Rnd} rnd
   */
  const icePrison = (b, rnd, k = 1, a = 1) => {
    const h = u(9) * k;
    const a0 = TAU * 0.04,
      a1 = TAU * 0.46;
    const bot = bandArc(b, a0, a1, 1.02);
    const top = bandArc(b, a0, a1, 1.02, -h);
    const topIn = bandArc(b, a0, a1, 0.78, -h);
    let s = feetShadow(b, a0, a1, a);
    s += poly([...bot, ...[...top].reverse()], WATER.deep, 0.9 * a);
    const inset = (/** @type {Pt[]} */ pts, /** @type {number} */ dy) =>
      pts.map(([x, y]) => /** @type {Pt} */ ([x + (b[0] - x) * 0.04, y + dy]));
    const botI = inset(bot, -u(0.8)),
      topI = inset(top, u(0.8));
    s += poly([...botI, ...[...topI].reverse()], WATER.ice, 0.95 * a);
    s += poly([...top, ...[...topIn].reverse()], WATER.pale, 0.95 * a);
    // the shadow facet: the east third of the front face
    const cut = Math.round(bot.length * 0.3);
    s += poly(
      [...botI.slice(0, cut + 1), ...topI.slice(0, cut + 1).reverse()],
      WATER.teal,
      0.5 * a,
    );
    // one smooth facet seam, the glint, the top edge
    const seam = Math.round(bot.length * 0.62);
    s += line([botI[seam] ?? b, topI[seam] ?? b], WATER.pale, u(0.8), 0.7 * a);
    s += line(top.slice(seam), WATER.hi, u(0.5), 0.75 * a);
    s += line(top, WATER.core, u(0.6), 0.9 * a);
    s += curl([b[0] + R * 1.15, b[1] + R * 0.45], u(5) * k, a * 0.6, rnd, 1);
    s += curl([b[0] - R * 1.15, b[1] + R * 0.45], u(4) * k, a * 0.5, rnd, -1);
    return over(s);
  };

  /**
   * Teinai's Prison: a cage of thin vertical ice bars all round the ankles,
   * joined by a pale hoop at the top, over the deep and teal hoop at the
   * ground. Back bars go under the body, front bars over. `k` is the growth.
   * @param {Pt} b @param {Rnd} rnd
   */
  const teinaiCage = (b, rnd, k = 1, a = 1) => {
    const h = u(10) * k;
    const n = 12;
    let under = feetShadow(b, TAU * 0.5, TAU, a * 0.8);
    let ov = feetShadow(b, 0, TAU * 0.5, a);
    const back = /** @type {Pt[]} */ ([]),
      front = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + TAU / 24;
      const base = feetAt(b, ang, 1.0);
      const hh = h * (0.92 + ((i * 5) % 3) * 0.05);
      const top = /** @type {Pt} */ ([base[0], base[1] - hh]);
      const w = u(1.3);
      const bl = /** @type {Pt} */ ([base[0] - w / 2, base[1]]);
      const tl = /** @type {Pt} */ ([top[0] - w / 2, top[1]]);
      const br = /** @type {Pt} */ ([base[0] + w / 2, base[1]]);
      const tr = /** @type {Pt} */ ([top[0] + w / 2, top[1]]);
      const bar =
        poly([bl, tl, top, base], WATER.ice, 0.95 * a) +
        poly([base, top, tr, br], WATER.teal, 0.9 * a) +
        line([bl, tl], WATER.core, u(0.35), 0.9 * a) +
        (i % 4 === 0 ? line([[tl[0], tl[1] + hh * 0.3], tl], WATER.hi, u(0.5), 0.7 * a) : "");
      if (Math.sin(ang) < 0) {
        under += bar;
        back.push(top);
      } else {
        ov += bar;
        front.push(top);
      }
    }
    if (back.length > 1) under += line(back, WATER.pale, u(0.9), 0.8 * a);
    if (front.length > 1) ov += line(front, WATER.pale, u(0.9), 0.85 * a);
    ov += mist([b[0], b[1] + R * 1.2], u(5) * k, 0.5 * a, rnd);
    return { under, over: ov };
  };

  /**
   * Winter's Embrace: three frost tendrils wound round the legs along the
   * south rim band, teal under ice, with small thorn crystals. While `moving`
   * ice flecks chip off them on each step.
   * @param {Pt} b @param {Rnd} rnd @param {{ moving?: number, a?: number }} [o] moving: the direction, 1 east, -1 west
   */
  const embraceTendrils = (b, rnd, o = {}) => {
    const a = o.a ?? 1;
    let s = bandLine(b, a, 1.6);
    [0.06, 0.18, 0.3].forEach((st, t) => {
      const pts = /** @type {Pt[]} */ ([]);
      const n = 9;
      for (let i = 0; i <= n; i++) {
        const q = i / n;
        const ang = TAU * (st + 0.14 * q);
        const k = 0.95 + Math.sin(q * TAU * 1.5 + t) * 0.08;
        const p = feetAt(b, ang, k);
        pts.push([p[0], p[1] - u(6) * q - u(1)]);
      }
      s += line(pts, WATER.teal, u(3), 0.85 * a) + line(pts, WATER.ice, u(1.5), 0.95 * a);
      for (let i = 2; i < n; i += 3) {
        const p = pts[i] ?? b;
        const l = u(2.4 + rnd());
        s += shard(p, l, l * 0.6, -TAU / 4 + (rnd() - 0.5) * 0.9, a, i === 5);
      }
    });
    s += curl([b[0] + R * 1.1, b[1] + R * 0.7], u(6), a * 0.7, rnd, 1);
    if (o.moving) {
      const back = -o.moving;
      for (let i = 0; i < 6; i++) {
        const ang = TAU * (0.12 + rnd() * 0.26);
        const p = feetAt(b, ang, 1.0 + rnd() * 0.4);
        const q = /** @type {Pt} */ ([p[0] + back * u(3 + rnd() * 7), p[1] - u(rnd() * 6)]);
        const l = u(1.8 + rnd() * 1.4);
        s += shard(q, l, l * 0.6, Math.atan2(-0.4 - rnd(), back), a * 0.95, i % 2 === 0);
      }
      s += glitter([b[0] + back * u(8), b[1] + R * 0.9], 6, u(9), rnd, 0.8 * a);
    }
    return over(s);
  };

  /**
   * Icy Shackles: two ice manacles at the ankles, south-east and south-west
   * on the feet ellipse, joined by a short chain of ice links that sags, and
   * swings behind the body while `moving`.
   * @param {Pt} b @param {Rnd} rnd @param {{ moving?: number, a?: number, broken?: boolean }} [o]
   */
  const shackles = (b, rnd, o = {}) => {
    const a = o.a ?? 1;
    const pe = feetAt(b, TAU * 0.14, 0.96);
    const pw = feetAt(b, TAU * 0.36, 0.96);
    let s = feetShadow(b, TAU * 0.1, TAU * 0.4, a * 0.9);
    const manacle = (/** @type {Pt} */ p) =>
      ell(p[0], p[1], u(4.8), u(2.6), WATER.deep, u(3), 0.85 * a) +
      ellFill(p[0], p[1], u(3.6), u(1.8), WATER.pale, 0.3 * a) +
      ell(p[0], p[1], u(4.8), u(2.6), WATER.ice, u(1.5), 0.95 * a) +
      line(
        [
          [p[0] - u(4), p[1] - u(1.2)],
          [p[0] - u(1.6), p[1] - u(2.5)],
        ],
        WATER.hi,
        u(0.5),
        0.75 * a,
      );
    s += manacle(pe) + manacle(pw);
    const from = /** @type {Pt} */ ([pe[0] - u(4.2), pe[1] + u(0.6)]);
    const to = /** @type {Pt} */ ([pw[0] + u(4.2), pw[1] + u(0.6)]);
    const n = 6;
    const sway = (o.moving ?? 0) * -u(3.5);
    if (!o.broken) {
      for (let i = 0; i < n; i++) {
        const q = (i + 0.5) / n;
        const sag = Math.sin(q * Math.PI);
        const x = from[0] + (to[0] - from[0]) * q + sway * sag;
        const y = from[1] + (to[1] - from[1]) * q + u(3) * sag;
        const horiz = i % 2 === 0;
        const rx = horiz ? u(1.9) : u(1.2),
          ry = horiz ? u(1.1) : u(1.7);
        s += ell(x + u(0.4), y + u(0.4), rx, ry, WATER.teal, u(1.2), 0.8 * a);
        s += ell(x, y, rx, ry, WATER.ice, u(0.9), 0.95 * a);
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const x = b[0] + (rnd() - 0.5) * R * 1.6,
          y = b[1] + R * (1.1 + rnd() * 0.5);
        s += ell(x, y, u(1.8), u(1), WATER.ice, u(0.9), 0.8 * a);
      }
      s += line([from, [from[0] - u(2), from[1] + u(3)]], WATER.ice, u(1), 0.8 * a);
      s += line([to, [to[0] + u(2), to[1] + u(3)]], WATER.ice, u(1), 0.8 * a);
    }
    s += curl([b[0] + R * 1.15, b[1] + R * 0.6], u(4), a * 0.5, rnd, 1);
    return over(s);
  };

  /**
   * Blurred Vision: a thin wavering veil of mist across the eyes, at the top
   * of the body disc: a mist band with a pale wave on both edges, a teal
   * hairline below, three refraction glints that move with `phase`.
   * @param {Pt} b @param {Rnd} rnd @param {{ phase?: number, a?: number, k?: number, rimmed?: boolean }} [o]
   */
  const blurVeil = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      ph = o.phase ?? 0,
      k = o.k ?? 1;
    const cy = b[1] - R * 0.45;
    const hw = R * 0.78 * k,
      hh = R * 0.16;
    const n = 12;
    const topE = /** @type {Pt[]} */ ([]),
      botE = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const q = i / n;
      const x = b[0] - hw + 2 * hw * q;
      const w = Math.sin(q * TAU * 1.5 + ph) * R * 0.05;
      topE.push([x, cy - hh + w]);
      botE.push([x, cy + hh - w]);
    }
    let s = poly([...topE, ...[...botE].reverse()], WATER.mist, 0.55 * a);
    s += line(topE, WATER.pale, u(0.8), 0.85 * a);
    s += line(botE, WATER.pale, u(0.8), 0.7 * a);
    s += line(
      botE.map(([x, y]) => /** @type {Pt} */ ([x, y + u(0.9)])),
      o.rimmed ? WATER.rim : WATER.teal,
      u(0.55),
      0.8 * a,
    );
    for (let i = 0; i < 3; i++) {
      const q = ((i + 0.5) / 3 + ph * 0.08) % 1;
      const x = b[0] - hw + 2 * hw * q;
      s += line(
        [
          [x - u(0.8), cy + u(0.6)],
          [x + u(0.8), cy - u(0.6)],
        ],
        WATER.hi,
        u(0.5),
        0.75 * a,
      );
      s += disc(x, cy, u(0.5), WATER.core, 0.9 * a);
    }
    s += curl([b[0] + hw, cy - u(1)], u(3), 0.5 * a, rnd, 1);
    s += curl([b[0] - hw, cy], u(2.5), 0.4 * a, rnd, -1);
    return over(s);
  };

  /**
   * Armor of Mist: a soft mist shell hugging the body outline, puffs straddling
   * the rim inside the team ring, faint while still; while `moving` wisps
   * stream back from the trailing half. `k` is the cast's gathering.
   * @param {Pt} b @param {Rnd} rnd @param {{ moving?: number, a?: number, k?: number, rimmed?: boolean }} [o]
   */
  const mistShell = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 1,
      rim = o.rimmed ?? false;
    let s = "";
    const n = 11;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.2;
      const kk = 0.86 + rnd() * 0.12;
      const p = /** @type {Pt} */ ([b[0] + Math.cos(ang) * R * kk, b[1] + Math.sin(ang) * R * kk]);
      const rr = u(2.2 + rnd() * 1.2) * k;
      s += disc(p[0], p[1], rr, WATER.mist, 0.4 * a);
      if (rim || i % 3 === 0)
        s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(rr)}" fill="none" stroke="${rim ? WATER.rim : WATER.pale}" stroke-width="${f(u(0.6))}" stroke-opacity="${f(0.45 * a)}"/>`;
    }
    if (o.moving) {
      const back = /** @type {Pt} */ ([-o.moving, 0]);
      const trail = o.moving > 0 ? TAU * 0.5 : 0;
      for (let i = 0; i < 5; i++) {
        const ang = trail + (i - 2) * TAU * 0.09;
        const p = /** @type {Pt} */ ([
          b[0] + Math.cos(ang) * R * 0.95,
          b[1] + Math.sin(ang) * R * 0.95,
        ]);
        s += wisp(p, back, u(9 + rnd() * 7), u(3.2), a * 0.9, rim);
      }
    } else {
      s += curl([b[0] + R * 0.5, b[1] - R * 0.8], u(3.5) * k, 0.45 * a, rnd, 1);
      s += curl([b[0] - R * 0.7, b[1] - R * 0.5], u(3) * k, 0.4 * a, rnd, -1);
    }
    return over(s);
  };

  /** One angular frost plate at p, `r` across, turned by `rot`; a deep edge, an ice face, a teal facet, a glint. @param {Pt} p */
  const plate = (p, /** @type {number} */ r, /** @type {number} */ rot, a = 1, glintSide = 0) => {
    const pts = /** @type {Pt[]} */ ([]);
    const ks = [1, 0.75, 1, 0.8, 1];
    for (let i = 0; i < 5; i++) {
      const ang = rot + (i / 5) * TAU;
      const kk = ks[i] ?? 1;
      pts.push([p[0] + Math.cos(ang) * r * kk, p[1] + Math.sin(ang) * r * kk * 0.9]);
    }
    const inner = pts.map(
      ([x, y]) => /** @type {Pt} */ ([p[0] + (x - p[0]) * 0.8, p[1] + (y - p[1]) * 0.8]),
    );
    let s = poly(pts, WATER.deep, 0.9 * a);
    s += poly(inner, WATER.ice, 0.96 * a);
    // the facet away from the light (south-east)
    const se = inner.map((q) => q).sort((m, n) => n[0] + n[1] - (m[0] + m[1]));
    s += poly([se[0] ?? p, se[1] ?? p, p], WATER.teal, 0.55 * a);
    const nw = [...se].reverse();
    const g0 = nw[glintSide % nw.length] ?? p,
      g1 = nw[(glintSide + 1) % nw.length] ?? p;
    s += line([g0, g1], WATER.hi, u(0.5), 0.8 * a);
    s += line([...inner, inner[0] ?? p], WATER.core, u(0.35), 0.8 * a);
    return s;
  };

  /**
   * Armor of Frost: hard frost plates on the shoulders and the chest, three
   * angular plates inside the body disc with glints that move with `phase`.
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, phase?: number, k?: number }} [o]
   */
  const frostPlates = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      ph = o.phase ?? 0,
      k = o.k ?? 1;
    const at = /** @type {Array<[number, number, number]>} */ ([
      [TAU * 0.62, 0.6, u(5.6)],
      [TAU * 0.88, 0.6, u(5.6)],
      [TAU * 0.25, 0.42, u(4.6)],
    ]);
    let s = "";
    at.forEach(([ang, kr, r], i) => {
      const p = /** @type {Pt} */ ([b[0] + Math.cos(ang) * R * kr, b[1] + Math.sin(ang) * R * kr]);
      s += plate(p, r * k, ang + i * 0.7, a, ph + i);
    });
    if (k < 1) s += glitter(b, 8, R * 0.8, rnd, 0.9 * a);
    return over(s);
  };

  /**
   * Frigid Armor: a thin ice skin over the body, a faint frost wash with a
   * bright rim at 0.84 r and a pale rime of beads, no plates, and a few cold
   * motes rising (it cannot be set on fire).
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, motes?: number, k?: number }} [o]
   */
  const frigidSkin = (b, rnd, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 1;
    const kr = 0.84 * k;
    let s = disc(b[0], b[1], R * (kr + 0.08), WATER.ice, 0.14 * a);
    s += `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(R * kr)}" fill="none" stroke="${WATER.teal}" stroke-width="${f(u(2))}" stroke-opacity="${f(0.55 * a)}"/>`;
    s += `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(R * kr)}" fill="none" stroke="${WATER.ice}" stroke-width="${f(u(1.1))}" stroke-opacity="${f(0.9 * a)}"/>`;
    const n = 14;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + 0.2;
      const p = /** @type {Pt} */ ([b[0] + Math.cos(ang) * R * kr, b[1] + Math.sin(ang) * R * kr]);
      s += disc(p[0], p[1], u(1.3), WATER.pale, 0.95 * a);
      s += disc(p[0] - u(0.4), p[1] - u(0.4), u(0.55), WATER.core, 0.95 * a);
      if (i % 3 === 1) {
        const l = u(2);
        s += shard(p, l, l * 0.7, ang + Math.PI + (rnd() - 0.5) * 0.4, a, false);
      }
    }
    s += risingMotes(b, o.motes ?? 5, rnd, a);
    return over(s);
  };

  /**
   * Mist Form: the body's lower half dissolves into slow-swirling mist with a
   * lit edge, clipped to the body's radius. `phase` turns the swirl; `k` is
   * how high the mist has risen (the cast, 0..1).
   * @param {Pt} b @param {Rnd} rnd @param {{ phase?: number, a?: number, k?: number, id: string, rimmed?: boolean }} o
   */
  const mistForm = (b, rnd, o) => {
    const a = o.a ?? 1,
      ph = o.phase ?? 0,
      k = o.k ?? 1;
    const top = b[1] + R * (0.55 - 0.55 * k);
    let s = `<clipPath id="${o.id}"><circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(R)}"/></clipPath><g clip-path="url(#${o.id})">`;
    s += `<rect x="${f(b[0] - R)}" y="${f(top + u(2))}" width="${f(2 * R)}" height="${f(R)}" fill="${WATER.mist}" fill-opacity="${f(0.55 * a)}"/>`;
    for (let i = 0; i < 8; i++) {
      const ang = ph + (i / 8) * TAU;
      const kk = i % 2 ? 0.75 : 0.35;
      const p = /** @type {Pt} */ ([
        b[0] + Math.cos(ang) * R * kk,
        top + u(3) + Math.abs(Math.sin(ang)) * R * 0.5 + u(2),
      ]);
      const rr = u(3.4 + rnd() * 1.6);
      s += disc(p[0], p[1], rr, WATER.mist, 0.85 * a);
      s += disc(p[0] - rr * 0.25, p[1] - rr * 0.25, rr * 0.45, WATER.steam, 0.8 * a);
    }
    for (let i = 0; i < 3; i++) {
      const pts = /** @type {Pt[]} */ ([]);
      for (let j = 0; j <= 8; j++) {
        const ang = ph + i * 2.1 + (j / 8) * TAU * 0.3;
        pts.push([
          b[0] + Math.cos(ang) * R * 0.6,
          top + u(5) + Math.sin(ang) * R * 0.25 + i * u(2.5),
        ]);
      }
      s += line(pts, WATER.pale, u(0.8), 0.6 * a);
    }
    s += `</g>`;
    // the lit edge where the mist meets the air: pale along the top, the rim along the body's south edge
    const tp = /** @type {Pt[]} */ ([]);
    for (let j = 0; j <= 10; j++) {
      const x = b[0] - R * 0.95 + (R * 1.9 * j) / 10;
      tp.push([x, top + u(2) + Math.sin(j * 1.3 + ph) * u(1.4)]);
    }
    s += line(tp, WATER.pale, u(1), 0.7 * a);
    const edge = /** @type {Pt[]} */ ([]);
    for (let j = 0; j <= 12; j++) {
      const ang = TAU * 0.04 + (TAU * 0.42 * j) / 12;
      edge.push([b[0] + Math.cos(ang) * R * 0.97, b[1] + Math.sin(ang) * R * 0.97]);
    }
    s += line(edge, o.rimmed === false ? WATER.pale : WATER.rim, u(1.1), 0.75 * a);
    return over(s);
  };

  /**
   * Swirling Aura: a small ring of water droplets orbiting the waist, the
   * orbit a flat ellipse just outside the body, back half under the body and
   * front half over. `phase` turns it; `trails` draws each drop's short tail
   * (not under reduced motion).
   * @param {Pt} b @param {{ phase?: number, a?: number, trails?: boolean, k?: number }} [o]
   */
  const swirlAura = (b, o = {}) => {
    const a = o.a ?? 1,
      ph = o.phase ?? 0,
      k = o.k ?? 1;
    const rx = R + u(1),
      ry = (R + u(1)) * 0.42;
    let under = "",
      ov = "";
    const n = 7;
    for (let i = 0; i < n; i++) {
      const ang = ph + (i / n) * TAU;
      const p = /** @type {Pt} */ ([
        b[0] + Math.cos(ang) * rx,
        b[1] + Math.sin(ang) * ry * k - (1 - k) * R * 0.2,
      ]);
      let d = "";
      if (o.trails ?? true) {
        const back = ang - 0.22;
        d += line(
          [p, [b[0] + Math.cos(back) * rx, b[1] + Math.sin(back) * ry * k]],
          WATER.pale,
          u(0.9),
          0.45 * a,
        );
      }
      d += disc(p[0] + u(0.5), p[1] + u(0.5), u(1.7), WATER.teal, 0.7 * a);
      d += disc(p[0], p[1], u(1.7), WATER.pale, 0.95 * a);
      d += disc(p[0] - u(0.5), p[1] - u(0.6), u(0.6), WATER.core, 0.95 * a);
      if (Math.sin(ang) < 0) under += d;
      else ov += d;
    }
    return { under, over: ov };
  };

  return {
    coldHand,
    coldFeet,
    wisp,
    icePrison,
    teinaiCage,
    embraceTendrils,
    shackles,
    blurVeil,
    mistShell,
    frostPlates,
    frigidSkin,
    mistForm,
    swirlAura,
  };
};

const K = kit(V);
const {
  coldHand,
  coldFeet,
  wisp,
  icePrison,
  teinaiCage,
  embraceTendrils,
  shackles,
  blurVeil,
  mistShell,
  frostPlates,
  frigidSkin,
  mistForm,
  swirlAura,
} = K;

// ---- the rows -------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */

const CASTER = /** @type {Pt} */ ([52, 150]);
const FOE = /** @type {Pt} */ ([150, 112]);
const SELF = /** @type {Pt} */ ([125, 122]);

/** The study's "moving east" guide: a short line at the feet (not drawn in game). @param {Pt} b */
const eastGuide = (b) =>
  line(
    [
      [b[0] + R + u(8), b[1] + R],
      [b[0] + R + u(18), b[1] + R],
    ],
    C.inkDim,
    1,
    0.6,
  );

/** @type {Row[]} */
const rows = [];

// 1 Ice Prison ---------------------------------------------------------------------
{
  const rnd = prng(11);
  const h = hand(CASTER, FOE);
  rows.push({
    name: "Ice Prison",
    beats: [
      scene({
        actors: [
          { x: CASTER[0], y: CASTER[1], team: C.friend },
          wear({ x: FOE[0], y: FOE[1], team: C.foe, hexed: true }, icePrison(FOE, rnd, 0.45)),
        ],
        air: coldHand(h, rnd) + coldFeet(FOE, rnd) + glitter(feet(FOE), 8, u(14), rnd, 0.9),
      }),
      scene({
        actors: [
          wear({ x: SELF[0], y: SELF[1], team: C.foe, hexed: true }, icePrison(SELF, prng(12))),
        ],
      }),
      scene({
        actors: [
          wear({ x: 80, y: 122, team: C.foe, hexed: true }, icePrison([80, 122], prng(13))),
          wear(
            { x: 175, y: 122, team: C.foe, hexed: true },
            over(iceBlock([175, 122], 0.4, prng(14))),
          ),
        ],
      }),
      scene({
        actors: [{ x: SELF[0], y: SELF[1], team: C.foe }],
        ground: wetMark(feet(SELF), u(12), 0.6, prng(15)),
        air:
          shatter([SELF[0], SELF[1] + R * 0.9], 6, u(4), u(16), u(10), prng(16), 0.85) +
          mist(feet(SELF), u(11), 0.8, prng(17)) +
          glitter(feet(SELF), 10, u(16), prng(18), 0.9),
      }),
    ],
    captions: [
      "applied: cold mist at the hand; the block grows up from the feet over 300 ms, mist and glitter at the shins · hex",
      "on body: a solid low block round both feet to the shins, 9 u tall: ice front, pale top, teal east facet, deep outline, no cracks",
      "beside Shatterstone (#5296) at 40 %: the Prison is low, wide and smooth across both feet; the stone is tall, one-sided and cracking",
      "the end: the block breaks into six flat slabs with mist and glitter, a wet mark stays 1 s; the body walks free",
    ],
  });
}

// 2 Teinai's Prison ---------------------------------------------------------------
{
  const rnd = prng(21);
  const h = hand(CASTER, FOE);
  rows.push({
    name: "Teinai's Prison",
    beats: [
      scene({
        actors: [
          { x: CASTER[0], y: CASTER[1], team: C.friend },
          wear({ x: FOE[0], y: FOE[1], team: C.foe, hexed: true }, teinaiCage(FOE, rnd, 0.5)),
        ],
        air: coldHand(h, rnd) + glitter(feet(FOE), 10, u(16), rnd, 0.9),
      }),
      scene({
        actors: [
          wear({ x: SELF[0], y: SELF[1], team: C.foe, hexed: true }, teinaiCage(SELF, prng(22))),
        ],
      }),
      scene({
        actors: [
          wear({ x: 80, y: 122, team: C.foe, hexed: true }, teinaiCage([80, 122], prng(23))),
          wear({ x: 175, y: 122, team: C.foe, hexed: true }, over(needles([175, 122], prng(24)))),
        ],
      }),
      scene({
        actors: [
          wear({ x: SELF[0], y: SELF[1], team: C.foe }, teinaiCage(SELF, prng(25), 0.3, 0.5)),
        ],
        air:
          glitter(feet(SELF), 14, u(18), prng(26), 0.95) +
          flake([SELF[0] + u(12), SELF[1] + u(6)], u(2.2), 0.8) +
          flake([SELF[0] - u(14), SELF[1] + u(2)], u(1.8), 0.7),
      }),
    ],
    captions: [
      "applied: cold mist at the hand; twelve bars shoot up from the ground round the ankles over 300 ms, glitter · hex",
      "on body: a cage of thin ice bars 10 u tall all round the feet ellipse, a pale hoop joins their tops; back bars under the body",
      "beside Frozen Burst's needles (#5299): the cage is evenly spaced, hooped and goes all round; the needles crowd the south rim only",
      "the end: the bars drop into glitter and two flakes, stubs fading; the degeneration with Cracked Armor is not read: one look",
    ],
  });
}

// 3 Winter's Embrace ----------------------------------------------------------------
{
  const rnd = prng(31);
  const h = hand(CASTER, FOE);
  rows.push({
    name: "Winter's Embrace",
    beats: [
      scene({
        actors: [
          { x: CASTER[0], y: CASTER[1], team: C.friend },
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, hexed: true },
            embraceTendrils(FOE, rnd, { a: 0.7 }),
          ),
        ],
        air: coldHand(h, rnd) + coldFeet(FOE, rnd, 0.8),
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.foe, hexed: true },
            embraceTendrils(SELF, prng(32)),
          ),
        ],
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.foe, hexed: true },
            embraceTendrils(SELF, prng(33), { moving: 1 }),
          ),
        ],
        air: eastGuide(SELF),
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.foe },
            embraceTendrils(SELF, prng(34), { a: 0.4 }),
          ),
        ],
        air:
          glitter(feet(SELF), 12, u(16), prng(35), 0.9) +
          shatter([SELF[0], SELF[1] + R * 1.1], 5, u(2), u(9), u(4), prng(36), 0.8),
      }),
    ],
    captions: [
      "applied: cold mist at the hand; three frost tendrils wind up round the legs with cold off the feet · hex",
      "on body, still: the tendrils are calm: teal under ice, 3 u, climbing 6 u along the south rim, small thorn crystals on them",
      "moving east: ice flecks chip off the trailing side on each step with glitter (the damage-while-moving read); still bodies never chip",
      "the end: the tendrils crumble into glitter and a few falling flecks, fading over 300 ms",
    ],
  });
}

// 4 Icy Shackles (elite) ------------------------------------------------------------
{
  const rnd = prng(41);
  const h = hand(CASTER, FOE);
  const pe = feetAt(FOE, TAU * 0.14, 0.96),
    pw = feetAt(FOE, TAU * 0.36, 0.96);
  rows.push({
    name: "Icy Shackles",
    elite: true,
    beats: [
      scene({
        actors: [
          { x: CASTER[0], y: CASTER[1], team: C.friend },
          wear({ x: FOE[0], y: FOE[1], team: C.foe, hexed: true }, shackles(FOE, rnd)),
        ],
        air:
          coldHand(h, rnd) +
          disc(pe[0], pe[1], u(5), WATER.core, 0.5) +
          disc(pw[0], pw[1], u(5), WATER.core, 0.5) +
          glitter(pe, 6, u(7), rnd, 0.95) +
          glitter(pw, 6, u(7), rnd, 0.95),
      }),
      scene({
        actors: [
          wear({ x: SELF[0], y: SELF[1], team: C.foe, hexed: true }, shackles(SELF, prng(42))),
        ],
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.foe, hexed: true },
            shackles(SELF, prng(43), { moving: 1 }),
          ),
        ],
        air: eastGuide(SELF),
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.foe },
            shackles(SELF, prng(44), { broken: true, a: 0.6 }),
          ),
        ],
        air:
          shatter([SELF[0], SELF[1] + R * 1.15], 6, u(2), u(10), u(4), prng(45), 0.9) +
          glitter(feet(SELF), 8, u(12), prng(46), 0.9),
      }),
    ],
    captions: [
      "applied: cold mist at the hand; two manacles snap shut at the ankles, a white flash and glitter on each · elite hex",
      "on body: two ice manacles south-east and south-west on the feet ellipse, a chain of six ice links sagging 3 u between them",
      "moving east: the chain swings 3.5 u behind the body; the 90 % slow while enchanted is not read: one look",
      "the end: the chain snaps, its links scatter under the body, the manacles fade with a small shatter and glitter",
    ],
  });
}

// 5 Blurred Vision ------------------------------------------------------------------
{
  const rnd = prng(51);
  const h = hand(CASTER, FOE);
  const headP = /** @type {Pt} */ ([FOE[0], FOE[1] - R * 0.45]);
  let blow = "";
  for (let i = 0; i < 4; i++) {
    const q = 0.3 + i * 0.2;
    blow += mist(
      [h[0] + (headP[0] - h[0]) * q, h[1] + (headP[1] - h[1]) * q],
      u(4 + i),
      0.5 + i * 0.1,
      rnd,
    );
  }
  rows.push({
    name: "Blurred Vision",
    beats: [
      scene({
        actors: [
          { x: CASTER[0], y: CASTER[1], team: C.friend },
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, hexed: true },
            blurVeil(FOE, rnd, { k: 0.6, a: 0.8 }),
          ),
        ],
        air: coldHand(h, rnd) + blow,
      }),
      scene({
        actors: [
          wear({ x: SELF[0], y: SELF[1], team: C.foe, hexed: true }, blurVeil(SELF, prng(52))),
        ],
      }),
      scene({
        actors: [
          wear(
            { x: 85, y: 118, team: C.foe, hexed: true },
            blurVeil([85, 118], prng(53), { phase: 2.2 }),
          ),
          wear(
            { x: 165, y: 138, team: C.foe, hexed: true },
            blurVeil([165, 138], prng(54), { phase: 4.1 }),
          ),
        ],
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.foe },
            blurVeil(SELF, prng(55), { a: 0.35, phase: 1 }),
          ),
        ],
        air:
          wisp([SELF[0] + R * 0.6, SELF[1] - R * 0.5], [0.9, -0.44], u(10), u(3), 0.7) +
          wisp([SELF[0] + R * 0.3, SELF[1] - R * 0.6], [0.8, -0.6], u(7), u(2.4), 0.5),
      }),
    ],
    captions: [
      "applied: cold mist at the hand blows across the target's face and settles as a veil over the eyes · hex",
      "on body: a thin wavering mist veil across the eyes, 1.5 r wide and 0.3 r tall, pale wavy edges, a teal hairline below, three glints",
      "later: the target and an adjacent foe both veiled, each wave at its own phase and the glints moved; it is not the Blind look",
      "the end: the veil thins to 0.35 and blows off to the east as two wisps",
    ],
  });
}

// 6 Armor of Mist -------------------------------------------------------------------
{
  const rnd = prng(61);
  rows.push({
    name: "Armor of Mist",
    beats: [
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, cast: 0.7 },
            mistShell(SELF, rnd, { k: 0.6, a: 0.8 }),
          ),
        ],
        air: coldFeet(SELF, rnd),
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, enchanted: true },
            mistShell(SELF, prng(62)),
          ),
        ],
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, enchanted: true },
            mistShell(SELF, prng(63), { moving: 1 }),
          ),
        ],
        air: eastGuide(SELF),
      }),
      scene({
        actors: [
          wear({ x: SELF[0], y: SELF[1], team: C.friend }, mistShell(SELF, prng(64), { a: 0.35 })),
        ],
        air:
          mist([SELF[0], SELF[1] - R * 1.3], u(9), 0.5, prng(65)) +
          wisp([SELF[0] - R * 0.5, SELF[1] - R], [-0.3, -0.95], u(9), u(3), 0.5) +
          wisp([SELF[0] + R * 0.6, SELF[1] - R * 0.9], [0.4, -0.9], u(8), u(2.6), 0.5),
      }),
    ],
    captions: [
      "cast: mist gathers from the feet up round the body; the cast bar above · self enchantment",
      "on body, still: a soft mist shell of eleven puffs straddling the body's edge inside the team ring, at 0.4: faint, never a cloud",
      "moving east: five wisps stream back west off the trailing half, 9 to 16 u (the speed read); the shell itself stays faint",
      "the end: the shell lifts off and thins into mist above the body",
    ],
  });
}

// 7 Armor of Frost ------------------------------------------------------------------
{
  const rnd = prng(71);
  rows.push({
    name: "Armor of Frost",
    beats: [
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, cast: 0.75 },
            frostPlates(SELF, rnd, { k: 0.7 }),
          ),
        ],
        air: disc(SELF[0], SELF[1], R * 0.9, WATER.core, 0.25) + coldFeet(SELF, rnd, 0.6),
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, enchanted: true },
            frostPlates(SELF, prng(72)),
          ),
        ],
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, enchanted: true, hexed: true },
            frostPlates(SELF, prng(73), { phase: 1 }),
            over(frostBand(SELF, "jagged", prng(74))),
          ),
        ],
      }),
      scene({
        actors: [
          wear({ x: SELF[0], y: SELF[1], team: C.friend }, frostPlates(SELF, prng(75), { a: 0.4 })),
        ],
        air:
          shatter([SELF[0] - R * 0.45, SELF[1] - R * 0.45], 5, u(2), u(9), u(4), prng(76), 0.9) +
          shatter([SELF[0] + R * 0.45, SELF[1] - R * 0.45], 5, u(2), u(9), u(4), prng(77), 0.9) +
          glitter(SELF, 10, R * 1.3, prng(78), 0.9),
      }),
    ],
    captions: [
      "cast: three plates form on the shoulders and the chest with a white flash and glitter · self enchantment",
      "on body: hard angular plates, 5.6 u on the shoulders and 4.6 u on the chest, deep edge, ice face, teal facet, a glint each",
      "later, also hexed by Shard Storm: the plates keep the body, the jagged band keeps the feet; the glints have moved to another edge",
      "the end: the plates crack off as small shards with glitter, the last of them fading",
    ],
  });
}

// 8 Frigid Armor --------------------------------------------------------------------
{
  const rnd = prng(81);
  rows.push({
    name: "Frigid Armor",
    beats: [
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, cast: 0.6 },
            frigidSkin(SELF, rnd, { k: 0.55, motes: 0 }),
          ),
        ],
        air: glitter(SELF, 10, R * 0.9, rnd, 0.9),
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, enchanted: true },
            frigidSkin(SELF, prng(82)),
          ),
        ],
      }),
      scene({
        actors: [
          wear({ x: 80, y: 122, team: C.friend, enchanted: true }, frigidSkin([80, 122], prng(83))),
          wear(
            { x: 175, y: 122, team: C.friend, enchanted: true },
            frostPlates([175, 122], prng(84)),
          ),
        ],
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend },
            frigidSkin(SELF, prng(85), { a: 0.35, motes: 0 }),
          ),
        ],
        ground: wetMark(feet(SELF), u(9), 0.5, prng(86)),
        air: droplets([SELF[0], SELF[1] + R * 0.6], 6, u(8), -u(6), prng(87), 0.9),
      }),
    ],
    captions: [
      "cast: frost creeps out from the centre of the body as a ring, glitter · self enchantment",
      "on body: a faint frost wash with a bright rim at 0.84 r, teal under ice, a pale rime of fourteen beads, five cold motes rising (fire-proof)",
      "beside Armor of Frost: Frigid Armor is a rim with no plates and motes above it; Armor of Frost is three plates and no rim",
      "the end: the skin thaws, six drops fall off the body and a wet mark stays under it",
    ],
  });
}

// 9 Mist Form (elite) ---------------------------------------------------------------
{
  const rnd = prng(91);
  rows.push({
    name: "Mist Form",
    elite: true,
    beats: [
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, cast: 0.8 },
            mistForm(SELF, rnd, { k: 0.45, id: "mf1" }),
          ),
        ],
        air: coldFeet(SELF, rnd),
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, enchanted: true },
            mistForm(SELF, prng(92), { id: "mf2" }),
          ),
        ],
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, enchanted: true },
            mistForm(SELF, prng(93), { phase: 2.4, id: "mf3" }),
          ),
        ],
        air: eastGuide(SELF),
      }),
      scene({
        actors: [{ x: SELF[0], y: SELF[1], team: C.friend }],
        air:
          mist(feet(SELF), u(10), 0.5, prng(94), true) +
          curl([SELF[0] + R, SELF[1] + R * 0.6], u(5), 0.5, prng(95), 1),
      }),
    ],
    captions: [
      "cast: mist rises from the feet and the lower body sinks into it · elite self enchantment",
      "on body: the lower half dissolved into eight puffs of slow mist clipped inside r, a pale top edge, a lit rim along the body's south edge",
      "later, moving east: the swirl has turned (three thin pale arcs), the mist stays inside the body's radius; the most visible enchantment here",
      "the end: the mist drops to the feet and thins; the body is whole",
    ],
  });
}

// 10 Swirling Aura ------------------------------------------------------------------
{
  const rnd = prng(101);
  rows.push({
    name: "Swirling Aura",
    beats: [
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, cast: 0.9 },
            swirlAura(SELF, { k: 0.5, trails: false }),
          ),
        ],
        air: splash(SELF, u(11), rnd, 0.9) + droplets(feet(SELF), 8, u(9), u(14), rnd, 0.9),
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, enchanted: true },
            swirlAura(SELF, { trails: false }),
          ),
        ],
      }),
      scene({
        actors: [
          wear(
            { x: 80, y: 122, team: C.friend, enchanted: true },
            swirlAura([80, 122], { phase: 1.3 }),
          ),
          wear(
            { x: 175, y: 122, team: C.friend, enchanted: true },
            swirlAura([175, 122], { phase: 3.9 }),
          ),
        ],
      }),
      scene({
        actors: [{ x: SELF[0], y: SELF[1], team: C.friend }],
        ground: wetMark(feet(SELF), u(10), 0.6, prng(105)),
        air:
          droplets([SELF[0], SELF[1] + R * 0.5], 7, u(12), -u(5), prng(106), 0.9) +
          splash(SELF, u(8), prng(107), 0.6),
      }),
    ],
    captions: [
      "cast: a splash at the feet, drops rise and fall into orbit · self enchantment (party if Overcast)",
      "on body: seven drops on a flat orbit at r+1 u round the waist, back half under the body, front half over; this is the reduced-motion still",
      "later: the caster and an ally who got it from an Overcast cast wear the same look, orbits turned, a short tail on each drop",
      "the end: the drops fall and splash at the feet, a wet mark stays",
    ],
  });
}

// ---- the engineering rows ---------------------------------------------------------

/** Three bodies side by side with the given marks, bars on. @param {Array<(b: Pt, rnd: Rnd) => Mark>} marks */
const three = (/** @type {number} */ seed, marks, hexed = true, enchanted = false) => {
  const at = /** @type {Pt[]} */ ([
    [48, 126],
    [125, 126],
    [202, 126],
  ]);
  return scene({
    actors: at.map((b, i) =>
      wear(
        { x: b[0], y: b[1], team: hexed ? C.foe : C.friend, hexed, enchanted },
        (marks[i] ?? (() => over("")))(b, prng(seed + i)),
      ),
    ),
  });
};

/** The slow reads from #5296, #5299 and here, by name, as feet marks. @type {Record<string, (b: Pt, rnd: Rnd) => Mark>} */
const SLOWS = {
  "Shard Storm": (b, rnd) => over(frostBand(b, "jagged", rnd)),
  "Ice Spikes": (b, rnd) => over(frostBand(b, "stubby", rnd)),
  "Freezing Gust": (b, rnd) => over(frostBand(b, "flakes", rnd)),
  Shatterstone: (b, rnd) => over(iceBlock(b, 0.3, rnd)),
  "Mind Freeze": (b, rnd) => over(frostRime(b, rnd)),
  "Deep Freeze": (b, rnd) => over(roundedRime(b, rnd)),
  "Frozen Burst": (b, rnd) => over(needles(b, rnd)),
  "Mirror of Ice": (b, rnd) => over(glassPanes(b, rnd)),
  "Ice Prison": (b, rnd) => icePrison(b, rnd),
  "Teinai's Prison": (b, rnd) => teinaiCage(b, rnd),
  "Winter's Embrace": (b, rnd) => embraceTendrils(b, rnd),
  "Icy Shackles": (b, rnd) => shackles(b, rnd),
};
const slowsOf = (/** @type {string[]} */ names) => names.map((n) => SLOWS[n] ?? (() => over("")));

/** The bands at 3x: where each of the ten marks lives. */
const bandsPanel = () => {
  const Z = 3,
    x = 66,
    y = 140,
    r = BODY * Z;
  let s = "";
  // the feet ellipse as feetAt draws it: rx 1.15 r, ry 0.9 r, centre 0.4 r south
  s += ellFill(x, y + 0.4 * r, 1.15 * r, 0.9 * r, WATER.pale, 0.14);
  s += ell(x, y + 0.4 * r, 1.15 * r, 0.9 * r, WATER.pale, 1, 0.8, ' stroke-dasharray="4 3"');
  // the eyes band
  s += `<rect x="${f(x - 0.78 * r)}" y="${f(y - 0.61 * r)}" width="${f(1.56 * r)}" height="${f(0.32 * r)}" fill="${WATER.mist}" fill-opacity="0.2" stroke="${WATER.pale}" stroke-opacity="0.8" stroke-dasharray="4 3"/>`;
  s += figure({ x, y, S: Z, team: C.foe, enchanted: true, hexed: true, cast: 0.6 });
  // the plates' places, the skin, the shell, the orbit
  for (const [ang, kr] of /** @type {Array<[number, number]>} */ ([
    [TAU * 0.62, 0.6],
    [TAU * 0.88, 0.6],
    [TAU * 0.25, 0.42],
  ])) {
    s += `<circle cx="${f(x + Math.cos(ang) * r * kr)}" cy="${f(y + Math.sin(ang) * r * kr)}" r="${f(0.2 * r)}" fill="none" stroke="${WATER.ice}" stroke-width="1" stroke-opacity="0.8" stroke-dasharray="3 2"/>`;
  }
  s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(0.84 * r)}" fill="none" stroke="${WATER.teal}" stroke-width="1" stroke-opacity="0.9" stroke-dasharray="2 2"/>`;
  s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 0.5 * Z)}" fill="none" stroke="${WATER.mist}" stroke-width="1" stroke-opacity="0.8" stroke-dasharray="2 2"/>`;
  s += ell(x, y, r + 1 * Z, (r + 1 * Z) * 0.42, WATER.pale, 1, 0.9, ' stroke-dasharray="3 3"');
  s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 6 * Z)}" fill="none" stroke="${C.ink}" stroke-width="1" stroke-opacity="0.6" stroke-dasharray="3 3"/>`;
  const bands = /** @type {[number, string, string][]} */ ([
    [y - r - 17 * Z, "cast bar r+15..19", C.ink],
    [y - r - 13 * Z, "hex halo floor r+13", VIOLET],
    [y - r - 10 * Z, "health bar r+8..12", C.ink],
    [y - r - 6 * Z, "outer limit r+6", C.ink],
    [y - r - 3.25 * Z, "brass ring r+3.25", BRASS],
    [y - 0.45 * r, "eyes band: the veil", WATER.pale],
    [y - 0.1 * r, "shoulders, chest: plates", WATER.ice],
    [y + 0.3 * r, "skin 0.84 r / Mist Form", WATER.teal],
    [y + 0.42 * (r + Z), "waist orbit r+1: the drops", WATER.pale],
    [y + r - 0.5 * Z, "shell at the edge: the mist", WATER.mist],
    [y + 0.4 * r + 0.9 * r * 0.8, "feet ellipse: the four slows", WATER.pale],
  ]);
  const lx = x + r + 6 * Z + 14;
  bands.forEach(([by, label, col], i) => {
    const ly = 14 + i * 13;
    s += line(
      [
        [lx - 10, by],
        [lx - 4, ly - 3],
      ],
      col,
      0.8,
      0.7,
    );
    s += text(lx, ly, label, 8, col);
  });
  s += text(8, PH - 6, "no mark above the eyes band, none on the bars", 8, C.inkDim);
  return s;
};

/** A hexed, enchanted foe carrying Ice Prison, Blurred Vision and Armor of Frost, at 3x. */
const foeStack = () => {
  const Z = 3,
    b = /** @type {Pt} */ ([125, 132]);
  const K3 = kit(waterVocab(Z));
  return scene({
    Z,
    actors: [
      wear(
        { x: b[0], y: b[1], team: C.foe, hexed: true, enchanted: true, health: 0.5 },
        K3.icePrison(b, prng(901)),
        K3.blurVeil(b, prng(902)),
        K3.frostPlates(b, prng(903)),
      ),
    ],
  });
};

/** The caster with Armor of Mist (moving east), Swirling Aura and Frigid Armor, at 2.4x. */
const casterStack = () => {
  const Z = 2.4,
    b = /** @type {Pt} */ ([128, 118]);
  const K24 = kit(waterVocab(Z));
  const Rz = BODY * Z;
  return scene({
    Z,
    actors: [
      wear(
        { x: b[0], y: b[1], team: C.friend, enchanted: true },
        K24.frigidSkin(b, prng(911)),
        K24.mistShell(b, prng(912), { moving: 1 }),
        K24.swirlAura(b, { phase: 0.9 }),
      ),
    ],
    air: line(
      [
        [b[0] + Rz + 8 * Z, b[1] + Rz],
        [b[0] + Rz + 16 * Z, b[1] + Rz],
      ],
      C.inkDim,
      1,
      0.6,
    ),
  });
};

/**
 * 4v4 at game zoom, every body marked. The blues move east. `rimmed` is the
 * dark-floor rim on the mist marks.
 */
const crowdPanel = (/** @type {number} */ seed, rimmed = true) => {
  const rnd = prng(seed);
  const blue = /** @type {Pt[]} */ ([
    [44, 104],
    [102, 78],
    [70, 168],
    [128, 150],
  ]);
  const red = /** @type {Pt[]} */ ([
    [168, 92],
    [214, 66],
    [186, 170],
    [228, 136],
  ]);
  const b0 = blue[0] ?? [0, 0],
    b1 = blue[1] ?? b0,
    b2 = blue[2] ?? b0,
    b3 = blue[3] ?? b0;
  const r0 = red[0] ?? [0, 0],
    r1 = red[1] ?? r0,
    r2 = red[2] ?? r0,
    r3 = red[3] ?? r0;
  /** @type {Actor[]} */
  const actors = [
    wear(
      { x: b0[0], y: b0[1], team: C.friend, enchanted: true },
      mistShell(b0, rnd, { moving: 1, rimmed }),
    ),
    wear(
      { x: b1[0], y: b1[1], team: C.friend, enchanted: true },
      frostPlates(b1, rnd),
      swirlAura(b1, { phase: 0.7 }),
    ),
    wear(
      { x: b2[0], y: b2[1], team: C.friend, enchanted: true },
      mistForm(b2, rnd, { phase: 1.1, id: `mfc${String(seed)}`, rimmed }),
    ),
    wear(
      { x: b3[0], y: b3[1], team: C.friend, enchanted: true, hexed: true },
      frigidSkin(b3, rnd),
      over(frostBand(b3, "stubby", rnd)),
    ),
    wear({ x: r0[0], y: r0[1], team: C.foe, hexed: true, health: 0.6 }, icePrison(r0, rnd)),
    wear({ x: r1[0], y: r1[1], team: C.foe, hexed: true }, blurVeil(r1, rnd, { rimmed })),
    wear({ x: r2[0], y: r2[1], team: C.foe, hexed: true, health: 0.4 }, teinaiCage(r2, rnd)),
    wear(
      { x: r3[0], y: r3[1], team: C.foe, hexed: true },
      shackles(r3, rnd, { moving: -1 }),
      blurVeil(r3, rnd, { phase: 2, rimmed }),
    ),
  ];
  return scene({ actors });
};

/** The slice's dark marks on a floor: mist, veils, shells, wet marks, dark-only or rimmed. */
const darkMarks = (
  /** @type {Rnd} */ rnd,
  /** @type {boolean} */ rimmed,
  /** @type {string} */ id,
) => {
  const p0 = /** @type {Pt} */ ([58, 72]),
    p1 = /** @type {Pt} */ ([150, 72]),
    p2 = /** @type {Pt} */ ([216, 68]),
    p3 = /** @type {Pt} */ ([56, 164]),
    p4 = /** @type {Pt} */ ([130, 164]),
    p5 = /** @type {Pt} */ ([206, 164]);
  const strip = (/** @type {string} */ t) =>
    rimmed
      ? t
      : t
          .replaceAll(WATER.rim, WATER.wet)
          .replaceAll(`stroke="${WATER.pale}"`, `stroke="${WATER.mist}"`);
  let s = strip(mistShell(p0, rnd, { moving: 1, rimmed }).over);
  s += strip(mistForm(p1, rnd, { id, rimmed }).over);
  s += strip(blurVeil(p2, rnd, { rimmed }).over);
  s +=
    strip(wetMark(feet(p3), u(11), 0.6, rnd)) +
    droplets([p3[0], p3[1] + R * 0.5], 6, u(9), -u(5), rnd, 0.9);
  s +=
    strip(mist(feet(p4), u(10), 0.6, rnd, rimmed)) +
    strip(wisp([p4[0], p4[1] - R], [0.3, -0.95], u(10), u(3), 0.6, rimmed));
  const sh = swirlAura(p5, { phase: 0.4 });
  s += sh.under + sh.over;
  for (const [x, y] of [p0, p1, p2, p3, p4, p5])
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(R)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3" stroke-opacity="0.5"/>`;
  return s;
};

// ---- the board -------------------------------------------------------------------

const LEFT = 20;
const TOP = 48;
const GAP = 12;
const ROW_H = 18 + PH + 60 + 12; // 60: four caption lines
const EXTRA_ROWS = 4;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["applied / cast", "on body (the still)", "later / moving", "the end"];

let boardBody = "";
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(
    LEFT,
    y + 12,
    `${String(ri + 1)}. ${row.name}${row.elite ? "  (elite)" : ""}`,
    13,
    "#d8dde3",
  );
  row.beats.forEach((beat, bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, beat, row.captions[bi], ri * 10 + bi + 1)}</g>`;
  });
});

/** @param {number} ri @param {string} title @param {Array<[string, string, Floor | undefined]>} extras */
const extraRow = (ri, title, extras) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, title, 13, "#d8dde3");
  extras.forEach(([art, cap, floor], bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, (ri + 1) * 100 + bi + 1, floor)}</g>`;
  });
};

extraRow(
  rows.length,
  `${String(rows.length + 1)}. The twelve Water slows side by side: five from #5296, three from #5299, four here`,
  [
    [
      three(1101, slowsOf(["Shard Storm", "Ice Spikes", "Freezing Gust"])),
      "Shard Storm's jagged band, Ice Spikes' stubby band, Freezing Gust's frost line and flakes (#5296)",
      undefined,
    ],
    [
      three(1104, slowsOf(["Shatterstone", "Mind Freeze", "Deep Freeze"])),
      "Shatterstone's tall cracking block (one side), Mind Freeze's rime at the head, Deep Freeze's rounded rime lumps (#5296, #5299)",
      undefined,
    ],
    [
      three(1107, slowsOf(["Frozen Burst", "Mirror of Ice", "Ice Prison"])),
      "Frozen Burst's needles, Mirror of Ice's glass panes, Ice Prison's low smooth block across both feet (#5299, here)",
      undefined,
    ],
    [
      three(1110, slowsOf(["Teinai's Prison", "Winter's Embrace", "Icy Shackles"])),
      "Teinai's hooped cage all round, Winter's Embrace's wound tendrils, Icy Shackles' manacles and chain: twelve shapes, no two alike",
      undefined,
    ],
  ],
);

extraRow(
  rows.length + 1,
  `${String(rows.length + 2)}. The bands, two stacks, and a crowd on the hall floor`,
  [
    [
      bandsPanel(),
      "bands at 3x: four slows on the feet ellipse, the veil in the eyes band, plates on shoulders and chest, the skin at 0.84 r, the shell at the edge, the orbit at r+1",
      undefined,
    ],
    [
      foeStack(),
      "hexed and enchanted foe at 3x: Ice Prison at the feet, Blurred Vision across the eyes, Armor of Frost's plates between them; nothing touches the bars",
      undefined,
    ],
    [
      casterStack(),
      "caster at 2.4x moving east: Armor of Mist's wisps streaming west, Swirling Aura's orbit, Frigid Armor's skin and motes",
      undefined,
    ],
    [
      crowdPanel(1203),
      "4v4 at game zoom on the hall flagstone #3a3834: all ten marks, the blues moving east, two statuses on three bodies",
      HALL,
    ],
  ],
);

{
  const a = /** @type {[string, string, Floor]} */ ([
    three(1301, slowsOf(["Ice Prison", "Teinai's Prison", "Winter's Embrace"])),
    "river ice #7d8a8e: Ice Prison, Teinai's Prison, Winter's Embrace; the deep and teal underline and the teal facets carry white ice on pale stone",
    RIVER_ICE,
  ]);
  const b = /** @type {[string, string, Floor]} */ ([
    scene({
      actors: [
        wear({ x: 48, y: 126, team: C.foe, hexed: true }, shackles([48, 126], prng(1304))),
        wear({ x: 125, y: 126, team: C.foe, hexed: true }, blurVeil([125, 126], prng(1305))),
        wear(
          { x: 202, y: 126, team: C.friend, enchanted: true },
          mistForm([202, 126], prng(1306), { id: "mfl", rimmed: false }),
        ),
      ],
    }),
    "river ice: Icy Shackles' deep-outlined manacles, Blurred Vision's teal hairline, Mist Form with a pale edge in place of the rim: all three hold",
    RIVER_ICE,
  ]);
  const c = /** @type {[string, string, Floor]} */ ([
    scene({
      actors: [
        wear(
          { x: 48, y: 126, team: C.friend, enchanted: true },
          mistShell([48, 126], prng(1307), { moving: 1 }),
        ),
        wear(
          { x: 125, y: 126, team: C.friend, enchanted: true },
          frostPlates([125, 126], prng(1308)),
        ),
        wear(
          { x: 202, y: 126, team: C.friend, enchanted: true },
          frigidSkin([202, 126], prng(1309)),
          swirlAura([202, 126], { phase: 0.5 }),
        ),
      ],
    }),
    "wet sand #878472: Armor of Mist's wisps carry a pale edge, Armor of Frost's deep plate edges, Frigid Armor's teal skin and Swirling Aura's teal-shaded drops",
    WET_SAND,
  ]);
  extraRow(
    rows.length + 2,
    `${String(rows.length + 3)}. Light floors: white ice and white mist on the snow biome's river ice and the coast's wet sand`,
    [
      a,
      b,
      c,
      [
        crowdPanel(1311, false),
        "4v4 at game zoom on wet sand: every mark keeps its teal or deep edge; the rim stroke is off here, the pale floor lights the mist itself",
        WET_SAND,
      ],
    ],
  );
}

extraRow(
  rows.length + 3,
  `${String(rows.length + 4)}. Dark floors: the slice's mist and wet marks on Training Ground grass and the hall flagstone`,
  [
    [
      darkMarks(prng(1401), false, "dm1"),
      "Training Ground #353926, dark-only: the shell's puffs, Mist Form's cloud, the veil, a wet mark, feet mist and a wisp, the orbit: the mist sinks into the grass",
      TRAIN,
    ],
    [
      darkMarks(prng(1401), true, "dm2"),
      "the same with the lit rim #9fd6d8 on every puff, wisp and wet mark and on the veil's hairline (the #5289 rule): all read; the ice needs nothing",
      TRAIN,
    ],
    [
      darkMarks(prng(1401), true, "dm3"),
      "the same on the hall flagstone #3a3834: the rim stays thin, the wet mark stays darker than the floor",
      HALL,
    ],
    [
      crowdPanel(1404, true),
      "4v4 at game zoom on Training Ground: Mist Form and the shell rimmed, Icy Shackles swinging west on a foe walking west",
      TRAIN,
    ],
  ],
);

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5305 Water Magic hexes and enchantments: onBody looks and their apply / end moments, at 1.4 px per unit (bodies r 14); the caster is blue, foes red",
    13,
    "#d8dde3",
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 40, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #ffffff · ice #eef7f8 · pale #c4e3e6 · teal shadow #3f8a94 · deep #1e4a53 · glint #5a8dff (strokes under 1 u only) · mist #dbe6e8 with rim #9fd6d8 · wet #17282c",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "slows: feet ellipse (feetAt) · veil: eyes band y -0.61..-0.29 r, x ±0.78 r · plates: shoulders 0.6 r at 0.62 and 0.88 TAU, chest 0.42 r south",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "skin 0.84 r · shell 0.86 r..r+0.5 · orbit r+1 u, ry 0.42 · bodies 14 u · the brass ring and violet halo are the renderer's · no red, no blue fill, no shake",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-water-statuses-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
