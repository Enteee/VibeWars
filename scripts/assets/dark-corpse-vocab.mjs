// Death Magic, the corpse and the price: the kit for board B of the fourth
// Necromancer slice (#5273), on top of the risen kit (`dark-risen-vocab.mjs`),
// which carries the wells, rot, casting, curse, status and Blood kits.
//
// What this adds: the two Death hearts (Suffering's drips, the Profane's
// sunk brass), the corpse feed (Soul Feast's thread from a fallen body),
// the step (a shadow step: the afterimage at the start, the smoke that
// lets go at the landing), the corpse burst (Putrid Explosion), the eye
// (a minion owned by Verata's word), the gaze that puts it there, the
// aura beads riding the master's brass ring, the knuckle (Malign
// Intervention's horror waiting under the pool), the charge (Death Nova's
// green swelling at the ribs) and its nova, the bile at the mouth (Putrid
// Bile) and the sheath (Dark Aura) with its flare.
//
// Every mark on a body stays inside r+6, in a place no other Dark mark uses:
// the knuckle behind the heels on the pool, the bile at the mouth corners,
// the charge at the ribs, the sheath between the rim and the brass ring,
// the aura beads on the ring itself, the eye on a minion's skull.

import { darkRisenVocab, CUE, BONE, BONE_SHADE, KINDS } from "./dark-risen-vocab.mjs";

export { CUE, BONE, FLESH, KINDS } from "./dark-risen-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./dark-risen-vocab.mjs").Kind} Kind */
/** @typedef {"suffering" | "profane"} DeathWell */

/** The bile: a putrid deep green, the one tint on this board that is not the Dark palette's, taken from the rot kit's green. */
export const BILE = "#3a4a1e";
/** The pale violet of the eye and the aura beads, the Dark pulse colour. */
export const PALE = "#b9a0d8";

export const darkCorpseVocab = (/** @type {number} */ S) => {
  const K = darkRisenVocab(S);
  const { D, R, disc, stroke, poly, ring, ribs } = K;
  const {
    u,
    BODY,
    DARK,
    TAU,
    dir,
    step,
    perp,
    hand,
    head,
    chest,
    tendril,
    wavePath,
    droplet,
    darkSmoke,
    smokePool,
    darkPulse,
    lifeThread,
    gazeBeam,
    ellipse,
  } = D;
  const BRASS = K.BRASS;

  /** The lie point of a corpse: the fallen body lies 6 u below its point. @param {Pt} d */
  const lie = (d) => /** @type {Pt} */ ([d[0], d[1] + u(6)]);

  /** A minion's skull top. @param {Pt} m @param {Kind} kind */
  const skull = (m, kind) => /** @type {Pt} */ ([m[0], m[1] - u(KINDS[kind].h)]);

  /**
   * A Death well's heart at the pool's centre `c`: the Curses' deep dome
   * (9 u), lit upper left, with its tell. Suffering: smoke drips running
   * down off the dome onto the pool, the rot's own mark, and a maroon seep
   * at their ends: health leaving. The Profane: a tarnished brass ring lying
   * flat round the dome, broken into three arcs and half sunk in the pool:
   * the enchantment that will not close here. `k` grows it in, `t` the phase.
   * @param {Pt} c @param {DeathWell} kind @param {{ k?: number, a?: number, r?: number, t?: number }} [o]
   */
  const deathHeart = (c, kind, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1,
      t = o.t ?? 0.3;
    const hr = u(o.r ?? 9) * k;
    const rx = hr * 1.25,
      ry = hr * 0.8;
    let s = "";
    if (kind === "profane") {
      // the sunk ring first, under the dome: three brass arcs with smoke between them
      const Rx = rx * 1.7,
        Ry = ry * 1.7;
      for (let i = 0; i < 3; i++) {
        const a0 = TAU * (i / 3 + 0.05 + t * 0.02),
          a1 = TAU * (i / 3 + 0.27 + t * 0.02);
        /** @type {Pt[]} */
        const pts = [];
        for (let j = 0; j <= 6; j++) {
          const ang = a0 + ((a1 - a0) * j) / 6;
          pts.push([c[0] + Math.cos(ang) * Rx, c[1] + Math.sin(ang) * Ry]);
        }
        s += stroke(pts, DARK.deep, u(2.2), 0.8 * a);
        s += stroke(pts, BRASS, u(1.1), 0.55 * a);
        // the gap after each arc is filled with smoke: the ring is eaten, not merely open
        const g = /** @type {Pt} */ ([
          c[0] + Math.cos(a1 + 0.3) * Rx,
          c[1] + Math.sin(a1 + 0.3) * Ry,
        ]);
        s += disc(g[0], g[1], u(1.8), DARK.smoke, 0.5 * a);
      }
    }
    s += ellipse(c, rx, ry, DARK.deep, 0.95 * a);
    s += ellipse([c[0] - rx * 0.25, c[1] - ry * 0.3], rx * 0.5, ry * 0.4, DARK.smoke, 0.75 * a);
    s += ellipse([c[0] - rx * 0.35, c[1] - ry * 0.45], rx * 0.25, ry * 0.18, DARK.rim, 0.55 * a);
    if (kind === "suffering") {
      // four drips off the dome's lower rim, each ending in a maroon seep on the pool
      for (let i = 0; i < 4; i++) {
        const ang = TAU * (0.08 + i * 0.12) + (t - 0.3) * 0.2;
        const p0 = /** @type {Pt} */ ([
          c[0] + Math.cos(ang) * rx * 0.95,
          c[1] + Math.sin(ang) * ry * 0.95,
        ]);
        const len = u(3.5 + (i % 2) * 2) * k;
        const p1 = /** @type {Pt} */ ([p0[0] + Math.cos(ang) * len * 0.6, p0[1] + len]);
        s += stroke([p0, p1], DARK.smoke, u(1.6), 0.85 * a);
        s += stroke(
          [p0, [p0[0] + (p1[0] - p0[0]) * 0.4, p0[1] + (p1[1] - p0[1]) * 0.4]],
          DARK.rim,
          u(0.6),
          0.35 * a,
        );
        s += disc(p1[0], p1[1], u(1.3), DARK.maroonLit, 0.85 * a);
      }
    }
    return s;
  };

  /**
   * Soul Feast: the life thread from a fallen body to the caster's hand.
   * The corpse goes to the exploited ink as the thread leaves it (the
   * script's), and the pulse at the hand is the thread's.
   * @param {Pt} d @param {Pt} caster @param {Rnd} rnd @param {{ k?: number, a?: number }} [o]
   */
  const corpseFeed = (d, caster, rnd, o = {}) =>
    darkPulse(lie(d), 5, (o.a ?? 1) * 0.7) + lifeThread(lie(d), hand(caster, d), rnd, o);

  /**
   * The step's start: the afterimage, a deep body-shaped shade where the
   * caster stood, fading as smoke lets go of it and rises. `k` 0..1 over
   * 300 ms. No pool: a step leaves nothing on the ground.
   * @param {Pt} from @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const stepOut = (from, rnd, k = 0.5, a = 1) => {
    let s = disc(from[0], from[1], R * (1 - k * 0.3), DARK.deep, 0.55 * (1 - k) * a);
    s += disc(from[0], from[1] - R * 0.1, R * 0.5 * (1 - k * 0.4), DARK.smoke, 0.5 * (1 - k) * a);
    s += darkSmoke(
      [from[0], from[1] - R * 0.6 * k],
      5,
      from[1] + R,
      rnd,
      1 - k * 0.5,
      false,
      a * (1 - k * 0.4),
    );
    return s;
  };

  /**
   * The step's landing: smoke that was wrapped round the body letting go
   * outward and up, thinning as `k` runs 0..1 over 300 ms; the dark pulse
   * at the feet as the body takes weight.
   * @param {Pt} to @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const stepIn = (to, rnd, k = 0.5, a = 1) => {
    let s = "";
    for (let i = 0; i < 6; i++) {
      const ang = TAU * (i / 6 + 0.08) + rnd() * 0.3;
      const rr = R * (1 + k * 1.2);
      const p = /** @type {Pt} */ ([
        to[0] + Math.cos(ang) * rr,
        to[1] + Math.sin(ang) * rr * 0.7 - R * 0.2 * k,
      ]);
      s += disc(p[0], p[1], u(3.2) * (1 - k * 0.5), DARK.smoke, 0.6 * (1 - k * 0.7) * a);
      s += disc(
        p[0] - u(0.6),
        p[1] - u(0.8),
        u(1.2) * (1 - k * 0.5),
        DARK.rim,
        0.3 * (1 - k * 0.7) * a,
      );
    }
    s += darkPulse(D.feet(to), 5, (1 - Math.abs(k - 0.3) * 1.4) * a);
    return s;
  };

  /**
   * Putrid Explosion: the corpse bursts. A dark burst on the fallen body,
   * bone splinters flung outward to `r` units, and a smoke ring running out
   * with them, `k` 0..1 over 400 ms. The corpse is left exploited.
   * @param {Pt} d @param {Rnd} rnd @param {number} [k] @param {number} [r] @param {number} [a]
   */
  const corpseBurst = (d, rnd, k = 0.6, r = 40, a = 1) => {
    const c = lie(d);
    const rr = u(r) * k;
    let s = ring(c, rr, rr * 0.6, DARK.deep, u(4.5) * (1 - k * 0.4), 0.8 * (1 - k * 0.5) * a);
    s += ring(c, rr, rr * 0.6, DARK.smoke, u(2.6) * (1 - k * 0.4), 0.9 * (1 - k * 0.5) * a);
    s += ring(c, rr * 0.94, rr * 0.56, DARK.rim, u(1), 0.5 * (1 - k * 0.5) * a);
    s += D.burst(c, u(10) * (1 - k * 0.3), rnd, a * (1 - k * 0.4));
    for (let i = 0; i < 9; i++) {
      const ang = TAU * (i / 9) + rnd() * 0.4;
      const dist = rr * (0.55 + rnd() * 0.4);
      const p = /** @type {Pt} */ ([
        c[0] + Math.cos(ang) * dist,
        c[1] + Math.sin(ang) * dist * 0.6 - u(6) * k * (1 - k),
      ]);
      const dd = /** @type {Pt} */ ([Math.cos(ang), Math.sin(ang) * 0.6]);
      const q = perp(dd);
      s += poly(
        [step(p, dd, u(3.4)), step(p, q, u(1.1)), step(p, dd, -u(2)), step(p, q, -u(1.1))],
        i % 3 === 0 ? BONE_SHADE : BONE,
        0.9 * (1 - k * 0.4) * a,
      );
    }
    return s;
  };

  /**
   * Verata's gaze: the Dark gaze beam (Blood's, violet-black with a pale
   * heart) from the caster's eyes to a minion's skull, and the eye opening
   * there as it lands. `k` 0..1 over 300 ms.
   * @param {Pt} caster @param {Pt} m @param {Kind} kind @param {number} [k] @param {number} [a]
   */
  const gaze = (caster, m, kind, k = 1, a = 1) => {
    const from = D.eyes(caster, m);
    const to = skull(m, kind);
    const mid = step(from, [to[0] - from[0], to[1] - from[1]], Math.min(1, k));
    return gazeBeam(from, mid, 2.2, a) + (k >= 1 ? eye(m, kind, 1, a) : "");
  };

  /**
   * The eye: a pale violet bead on a minion's skull with a deep socket under
   * it, worn while the minion answers to Verata's word (a gaze that took it,
   * an aura that binds it). A masterless minion has none. `k` grows it in.
   * @param {Pt} m @param {Kind} kind @param {number} [k] @param {number} [a]
   */
  const eye = (m, kind, k = 1, a = 1) => {
    const p = skull(m, kind);
    const q = /** @type {Pt} */ ([p[0], p[1] - u(1.4)]);
    return (
      disc(q[0], q[1], u(2.4) * k, DARK.deep, 0.9 * a) +
      disc(q[0], q[1], u(1.4) * k, PALE, 0.95 * a) +
      disc(q[0] - u(0.4), q[1] - u(0.4), u(0.5) * k, "#ffffff", 0.7 * a)
    );
  };

  /**
   * Verata's Aura worn on the master: pale beads riding the brass ring at
   * r+3.25, one per bound minion (`n`, drawn up to three), each with a deep
   * shadow under it, `t` their phase round the ring. Not a crown: on the
   * ring, not the rim, and moving.
   * @param {Pt} b @param {number} n @param {number} [t] @param {number} [a]
   */
  const auraBeads = (b, n, t = 0.2, a = 1) => {
    let s = "";
    const rr = R + u(3.25);
    const m = Math.min(3, n);
    for (let i = 0; i < m; i++) {
      const ang = TAU * (t + i / m) - TAU * 0.25;
      const p = /** @type {Pt} */ ([b[0] + Math.cos(ang) * rr, b[1] + Math.sin(ang) * rr]);
      s += disc(p[0], p[1] + u(0.6), u(2.2), DARK.deep, 0.8 * a);
      s += disc(p[0], p[1], u(1.5), PALE, 0.95 * a);
    }
    return s;
  };

  /**
   * Malign Intervention's knuckle: two bone points pushing up out of the
   * hex pool behind the heels, the horror waiting under the hexed body.
   * `k` grows them over the hex's life; they never clear the knee.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const knuckle = (b, k = 1, a = 1) => {
    const base = /** @type {Pt} */ ([b[0], b[1] + R * 0.78]);
    let s = "";
    for (const sx of [-1, 1]) {
      const x = base[0] + sx * u(3.6);
      const h = u(2.2 + 2.4 * k);
      s += poly(
        [
          [x - u(1.6), base[1] + u(0.6)],
          [x + sx * u(0.4), base[1] - h],
          [x + u(1.6), base[1] + u(0.6)],
        ],
        BONE_SHADE,
        0.95 * a,
      );
      s += stroke(
        [
          [x - u(1.6), base[1] + u(0.6)],
          [x + sx * u(0.4), base[1] - h],
        ],
        BONE,
        u(0.7),
        0.9 * a,
      );
    }
    s += ellipse([base[0], base[1] + u(0.9)], u(6.5), u(1.6), DARK.deep, 0.6 * a);
    return s;
  };

  /**
   * Death Nova's charge: a Poison-green swelling at the ribs (a minion) or
   * the chest (any ally), deep-rimmed, `t` its slow pulse. The only green
   * worn mark on a Dark body; it says "this one goes off".
   * @param {Pt} p @param {number} [t] @param {number} [k] @param {number} [a]
   */
  const charge = (p, t = 0.3, k = 1, a = 1) => {
    const rr = u(2.6 + 0.6 * Math.sin(t * TAU)) * k;
    return (
      disc(p[0], p[1], rr + u(1), DARK.deep, 0.85 * a) +
      disc(p[0], p[1], rr, DARK.greenDeep, 0.95 * a) +
      disc(p[0] - rr * 0.3, p[1] - rr * 0.3, rr * 0.45, CUE.poison, 0.8 * a)
    );
  };

  /**
   * The nova: the charge going off as the bearer dies. A green-tinged smoke
   * ring running out to `r` units with Poison motes riding it, `k` 0..1 over
   * 400 ms, over the vanish (the script's). Adjacent only: a small ring.
   * @param {Pt} c @param {Rnd} rnd @param {number} [k] @param {number} [r] @param {number} [a]
   */
  const nova = (c, rnd, k = 0.6, r = 24, a = 1) => {
    const rr = u(r) * k;
    let s = ring(c, rr, rr * 0.6, DARK.greenDeep, u(2.8) * (1 - k * 0.5), 0.75 * (1 - k * 0.5) * a);
    s += ring(c, rr * 0.9, rr * 0.52, CUE.poison, u(0.7), 0.5 * (1 - k * 0.5) * a);
    for (let i = 0; i < 7; i++) {
      const ang = TAU * (i / 7) + rnd() * 0.5;
      const p = /** @type {Pt} */ ([
        c[0] + Math.cos(ang) * rr * 1.05,
        c[1] + Math.sin(ang) * rr * 0.62 - u(3) * k,
      ]);
      s += disc(p[0], p[1], u(1.2), CUE.poison, 0.85 * (1 - k * 0.4) * a);
    }
    s += disc(c[0], c[1], u(5) * (1 - k * 0.6), DARK.greenDeep, 0.8 * (1 - k) * a);
    return s;
  };

  /**
   * Putrid Bile: deep green drips from the mouth's corners down the chin,
   * two each side, swelling with `k`; the rot's drips moved to the mouth.
   * On a hexed body with the halo and the leech; the drips are the tell.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const bile = (b, k = 1, a = 1) => {
    const h = head(b);
    const mouth = /** @type {Pt} */ ([h[0], h[1] + u(3.2)]);
    let s = "";
    for (const sx of [-1, 1]) {
      const x = mouth[0] + sx * u(2.2);
      const len = u(3 + 4 * k);
      s += stroke(
        [
          [x + u(0.5), mouth[1] + u(0.5)],
          [x + sx * u(0.7) + u(0.5), mouth[1] + len + u(0.5)],
        ],
        BILE,
        u(2.2),
        0.9 * a,
      );
      s += stroke(
        [
          [x, mouth[1]],
          [x + sx * u(0.7), mouth[1] + len],
        ],
        DARK.green,
        u(1.4),
        0.95 * a,
      );
      s += disc(x + sx * u(0.7), mouth[1] + len + u(0.4), u(1.5), BILE, 0.95 * a);
      s += disc(x + sx * u(0.7) - u(0.3), mouth[1] + len, u(0.9), DARK.green, 0.95 * a);
    }
    s += stroke(
      [
        [mouth[0] - u(2.8), mouth[1] + u(0.6)],
        [mouth[0] + u(2.8), mouth[1] + u(0.6)],
      ],
      BILE,
      u(1.6),
      0.9 * a,
    );
    s += stroke(
      [
        [mouth[0] - u(2.6), mouth[1]],
        [mouth[0] + u(2.6), mouth[1]],
      ],
      DARK.green,
      u(0.9),
      0.85 * a,
    );
    return s;
  };

  /**
   * Dark Aura's sheath: a smoke band hugging the body between the rim and
   * the brass ring (r+0.5 to r+2.5), lit along its upper arc, with three
   * maroon flecks in it: the blood that will be spent is already outside
   * the skin. `k` grows it in.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const sheath = (b, k = 1, a = 1) => {
    const rr = R + u(1.5);
    let s = ring(b, rr, rr, DARK.smoke, u(2) * k, 0.7 * a);
    /** @type {Pt[]} */
    const lit = [];
    for (let j = 0; j <= 8; j++) {
      const ang = -TAU * 0.42 + (TAU * 0.34 * j) / 8;
      lit.push([b[0] + Math.cos(ang) * rr, b[1] + Math.sin(ang) * rr]);
    }
    s += stroke(lit, DARK.rim, u(0.7) * k, 0.55 * a);
    for (let i = 0; i < 3; i++) {
      const ang = TAU * (0.12 + i * 0.3);
      s += disc(
        b[0] + Math.cos(ang) * rr,
        b[1] + Math.sin(ang) * rr,
        u(1) * k,
        DARK.maroonLit,
        0.9 * a,
      );
    }
    return s;
  };

  /**
   * The sheath's flare: on the bearer's sacrifice the sheath leaps out to
   * the adjacent ring (`r` units) as a dark ring with maroon droplets flung
   * with it, `k` 0..1 over 300 ms, and snaps back; the strike on each
   * adjacent foe is the renderer's number.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [r] @param {number} [a]
   */
  const sheathFlare = (b, rnd, k = 0.6, r = 24, a = 1) => {
    const rr = R + (u(r) - R) * k;
    let s = ring(b, rr, rr * 0.75, DARK.smoke, u(2.6) * (1 - k * 0.4), 0.7 * (1 - k * 0.5) * a);
    s += ring(b, rr * 0.95, rr * 0.7, DARK.rim, u(0.7), 0.4 * (1 - k * 0.5) * a);
    for (let i = 0; i < 6; i++) {
      const ang = TAU * (i / 6) + rnd() * 0.4;
      const p = /** @type {Pt} */ ([b[0] + Math.cos(ang) * rr, b[1] + Math.sin(ang) * rr * 0.75]);
      s += droplet(p, u(1.4), [Math.cos(ang), Math.sin(ang)], 0.4, 0.9 * (1 - k * 0.3) * a);
    }
    return s;
  };

  /**
   * Smoke running along the ground from a point to a foe and clinging there
   * as a Disease clot (Putrid Flesh): the risen kit's ground smoke with the
   * rot kit's clot at its end, `k` 0..1 over 400 ms.
   * @param {Pt} from @param {Pt} foe @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const diseaseRun = (from, foe, rnd, k = 1, a = 1) => {
    const flank = /** @type {Pt} */ ([foe[0] + R * 0.55, foe[1] - R * 0.15]);
    let s = K.groundSmoke(from, D.feet(foe), rnd, Math.min(1, k * 1.3), a);
    if (k > 0.5) s += K.clot(flank, CUE.disease, (k - 0.5) * 2, a);
    return s;
  };

  /**
   * The price that is not a sacrifice (Dark Aura's caster loss): one deep
   * droplet off the caster's chest, no maroon, no streak.
   * @param {Pt} b @param {number} [a]
   */
  const deepLoss = (b, a = 1) => {
    const p = chest(b);
    return droplet([p[0] + u(2), p[1] + u(3)], u(1.6), [0, 1], 0.3, 0.9 * a).replace(
      /fill="[^"]*"/g,
      `fill="${DARK.deep}"`,
    );
  };

  /** The smoke of a vanish with no pool: the step's version, for the places row. @param {Pt} p @param {Rnd} rnd */
  const puff = (p, rnd) => darkSmoke(p, 4, p[1] + R, rnd, 0.6, false, 0.7);

  return {
    ...K,
    BILE,
    PALE,
    lie,
    skull,
    deathHeart,
    corpseFeed,
    stepOut,
    stepIn,
    corpseBurst,
    gaze,
    eye,
    auraBeads,
    knuckle,
    charge,
    nova,
    bile,
    sheath,
    sheathFlare,
    diseaseRun,
    deepLoss,
    puff,
    smokePool,
    tendril,
    wavePath,
    dir,
    ribs,
    BODY,
  };
};
