// The Dark marks of the Curses line: Necromancer slice 3 of #5273, built on
// the Dark hex of `dark-status-vocab.mjs` (the leech at the right shoulder
// slot over a pool) and the Dark vocabulary of `dark-study-vocab.mjs`.
//
// A curse WAITS. Blood's hex takes while it is worn; a curse sits on the
// limb of the deed it punishes and answers when the deed is done. Board A
// is the attack curses, so its marks sit on the striking hand (the hand
// toward the body's facing; the study's foes face left), on the shield
// hand behind, on the chest, on the rim, and on the other shoulder, where
// the spirit crouches. The leech at the slot still says "Dark hex"; the
// curse mark says which.
//
// The snap is the curse's answer, as the bite is Blood's: the mark flashes
// lit, three deep cracks drive from it INTO the body and a dark pulse runs
// inside the rim, 300 ms. Where the bite draws beads out toward the leech,
// the snap strikes inward: the deed turned on its doer. Nothing is drawn
// from the curse's caster, who may be across the map, and nothing goes past
// r+6. Marks on the body are lit along their upper edge always; the rim on
// ground shapes only on dark floors (`rimOn`).

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { darkVocab } from "./dark-study-vocab.mjs";
import { darkStatusVocab } from "./dark-status-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

export const darkCurseVocab = (/** @type {number} */ S) => {
  const D = darkVocab(S);
  const K = darkStatusVocab(S);
  const { u, BODY, TAU, DARK, ellipse, droplet, darkPulse, darkSmoke, dir, step, perp } = D;
  const { R, LIT, BRASS, rimOn, at, slot, offHand, poolAt, litLine, litDisc } = K;
  const PALE = DARK.pulse;

  // ---- places --------------------------------------------------------------------

  /** The striking hand: the hand toward the body's facing (left in the study). @param {Pt} b */
  const strikeHand = (b) => /** @type {Pt} */ ([b[0] - R * 0.95, b[1] + R * 0.1]);
  /** The shield hand: the hand behind, under the leech's flank. @param {Pt} b */
  const shieldHand = (b) => /** @type {Pt} */ ([b[0] + R * 0.95, b[1] + R * 0.1]);
  /** The other shoulder: the spirit's perch, mirror of the slot. @param {Pt} b */
  const perch = (b) => /** @type {Pt} */ ([b[0] - R * 1.05, b[1] - R * 0.95]);
  /** The chest, where a sigil is burnt. @param {Pt} b */
  const chest = (b) => /** @type {Pt} */ ([b[0], b[1] - R * 0.15]);
  /** A point `t` of the way from `a` to `b`. @param {Pt} a @param {Pt} b */
  const lerp = (a, b, /** @type {number} */ t) =>
    /** @type {Pt} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);

  /** An ellipse outline. @param {Pt} c */
  const ring = (
    c,
    /** @type {number} */ rx,
    /** @type {number} */ ry,
    /** @type {string} */ col,
    /** @type {number} */ w,
    a = 1,
  ) =>
    `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"/>`;

  /** A smoke disc on the ground: the rim only when `rimOn`. @param {Pt} p */
  const groundDisc = (p, /** @type {number} */ r, a = 1) =>
    disc(p[0], p[1], r * 1.12, DARK.deep, 0.5 * a) +
    disc(p[0], p[1], r, DARK.smoke, 0.92 * a) +
    (rimOn.value ? ring(p, r, r, LIT, u(0.8), 0.55 * a) : "");

  /** A deep sliver from `p` of length `len` along `d`, lit on one side. @param {Pt} p @param {Pt} d */
  const sliver = (p, d, /** @type {number} */ len, w = 1.2, a = 1) => {
    const n = perp(d);
    const tip = step(p, d, len);
    const pts = /** @type {Pt[]} */ ([
      [p[0] + n[0] * u(w), p[1] + n[1] * u(w)],
      tip,
      [p[0] - n[0] * u(w), p[1] - n[1] * u(w)],
    ]);
    return poly(pts, DARK.deep, 0.95 * a) + line([pts[0], tip], LIT, u(0.5), 0.7 * a);
  };

  // ---- the snap ------------------------------------------------------------------

  /**
   * The curse's answer: the mark at `p` flashes lit, three deep cracks drive
   * from it into the body toward the chest and a dark pulse runs inside the
   * rim, `k` 0..1 over 300 ms. The snap strikes inward; Blood's bite draws
   * out. @param {Pt} b @param {Pt} p
   */
  const snap = (b, p, k = 0.5, a = 1) => {
    const c = chest(b);
    const d = dir(p, c);
    const n = perp(d);
    const L = Math.hypot(c[0] - p[0], c[1] - p[1]);
    const reach = Math.min(1, k * 1.6) * L * 0.8;
    const fade = 1 - Math.max(0, k - 0.5) * 2;
    let s = disc(p[0], p[1], u(3.2) * (0.6 + k), LIT, 0.85 * fade * a);
    for (const side of [-0.28, 0, 0.28]) {
      const o = /** @type {Pt} */ ([p[0] + n[0] * side * u(7), p[1] + n[1] * side * u(7)]);
      const tip = step(o, d, reach * (side === 0 ? 1 : 0.72));
      s += line([o, tip], DARK.deep, u(1.6), 0.95 * a);
      s += line([o, tip], LIT, u(0.5), 0.7 * fade * a);
    }
    s += darkPulse(c, 4 + k * 7, (1 - k * 0.6) * a);
    return s;
  };

  // ---- the marks ------------------------------------------------------------------

  /**
   * Faintheartedness: a weight. A smoke lump hangs from the striking hand on
   * a short cord and drags it down: the hand is at the hip, the swing slow.
   * `k` grows it in, `sag` 0..1 is how far it has dragged the hand.
   * @param {Pt} b
   */
  const weight = (b, k = 1, sag = 1, a = 1) => {
    const h0 = strikeHand(b);
    const h = /** @type {Pt} */ ([h0[0] + sag * u(1), h0[1] + sag * R * 0.22]);
    const w = /** @type {Pt} */ ([h[0] - u(1.5), h[1] + R * 0.42 * k]);
    const r = u(3.4) * (0.5 + 0.5 * k);
    let s = litLine([h, [w[0], w[1] - r * 0.6]], u(1.1), a);
    s += disc(w[0], w[1] + u(0.6), r * 1.1, DARK.deep, 0.5 * a);
    s += disc(w[0], w[1], r, DARK.smoke, 0.95 * a);
    s += disc(w[0], w[1] + r * 0.25, r * 0.55, DARK.deep, 0.8 * a);
    s += line(
      [
        [w[0] - r * 0.7, w[1] - r * 0.6],
        [w[0] + r * 0.4, w[1] - r * 0.85],
      ],
      LIT,
      u(0.8),
      0.85 * a,
    );
    s += litDisc(h, u(2), a);
    return s;
  };

  /**
   * Shadow of Fear: a shadow hand. Four deep fingers come down over the
   * striking hand from above and close on it, a smoke palm behind. `k` 0..1
   * closes the grip.
   * @param {Pt} b
   */
  const shadowHand = (b, k = 1, a = 1) => {
    const h = strikeHand(b);
    const palm = /** @type {Pt} */ ([h[0] + u(0.8), h[1] - u(5.2) + k * u(1.2)]);
    let s = disc(palm[0], palm[1], u(3.8), DARK.deep, 0.55 * a);
    s += disc(palm[0], palm[1] - u(0.4), u(3.1), DARK.smoke, 0.95 * a);
    s += line(
      [
        [palm[0] - u(2.6), palm[1] - u(1.8)],
        [palm[0] + u(2.2), palm[1] - u(2.4)],
      ],
      LIT,
      u(0.8),
      0.85 * a,
    );
    for (let i = 0; i < 4; i++) {
      const t = (i - 1.5) / 1.5;
      const root = /** @type {Pt} */ ([palm[0] + t * u(2.6), palm[1] + u(1.6)]);
      const mid = /** @type {Pt} */ ([root[0] + t * u(0.6), root[1] + u(3) * (0.6 + 0.4 * k)]);
      const tip = /** @type {Pt} */ ([
        root[0] - t * u(0.9) * k,
        root[1] + u(5.6) * (0.5 + 0.5 * k),
      ]);
      s += line([root, mid, tip], DARK.deep, u(1.7), 0.95 * a);
      s += line([root, mid], LIT, u(0.5), 0.55 * a);
      s += disc(tip[0], tip[1], u(0.8), LIT, 0.8 * k * a);
    }
    return s;
  };

  /**
   * Meekness: a tether. A sagging cord from the striking hand down to a
   * stake driven into the ground before the body: the hand cannot be raised.
   * `k` grows it in, `slack` 0..1 is the sag.
   * @param {Pt} b
   */
  const tether = (b, k = 1, slack = 0.6, a = 1) => {
    const h = strikeHand(b);
    const g = /** @type {Pt} */ ([h[0] - u(2), b[1] + R * 0.82]);
    const mid = lerp(h, g, 0.5);
    mid[0] -= u(3) * slack;
    mid[1] += u(2) * slack;
    let s = "";
    if (k > 0.3) {
      s += groundDisc([g[0], g[1] + u(1)], u(2.6), a);
      s += poly(
        [
          [g[0] - u(1.6), g[1] - u(5.5) * k],
          [g[0] + u(1.6), g[1] - u(5.5) * k],
          [g[0], g[1] + u(0.5)],
        ],
        DARK.deep,
        0.98 * a,
      );
      s += line(
        [
          [g[0] - u(1.6), g[1] - u(5.5) * k],
          [g[0], g[1] + u(0.5)],
        ],
        LIT,
        u(0.6),
        0.8 * a,
      );
    }
    s += line([h, mid, [g[0], g[1] - u(4) * k]], DARK.deep, u(1.8), 0.95 * k * a);
    s += line([h, mid, [g[0], g[1] - u(4) * k]], DARK.smoke, u(1), 0.95 * k * a);
    s += line([h, [mid[0], mid[1] - u(0.5)]], LIT, u(0.5), 0.7 * k * a);
    s += litDisc(h, u(2), a);
    return s;
  };

  /**
   * Reckless Haste: a smear. Three pale ghosts of the striking hand trail it
   * along a short arc, forward and up: fast, and not where it means to be.
   * `t` 0..1 moves the ghosts along the arc.
   * @param {Pt} b
   */
  const smear = (b, t = 0.3, a = 1) => {
    const h = strikeHand(b);
    let s = "";
    for (let i = 3; i >= 1; i--) {
      const ph = ((i + t * 3) % 4) / 4;
      const p = /** @type {Pt} */ ([
        h[0] - u(1.5) - Math.sin(ph * TAU * 0.5) * u(4.5),
        h[1] - ph * u(7.5),
      ]);
      s += disc(p[0], p[1], u(2.6) * (1 - ph * 0.3), PALE, (0.42 - ph * 0.3) * a);
      s += disc(p[0], p[1] + u(0.3), u(1.1), DARK.deep, (0.7 - ph * 0.4) * a);
    }
    s += line(
      [
        [h[0] - u(0.5), h[1] + u(0.5)],
        [h[0] - u(4), h[1] - u(4)],
        [h[0] - u(2.5), h[1] - u(8)],
      ],
      LIT,
      u(0.6),
      0.55 * a,
    );
    s += litDisc(h, u(2.2), a);
    return s;
  };

  /**
   * Price of Failure: a hook. A J of smoke hangs from the forearm above the
   * striking hand, barb pointing at the hand, waiting for the miss. `k`
   * grows it, `shut` 0..1 closes it onto the hand (the snap's own motion).
   * @param {Pt} b
   */
  const hook = (b, k = 1, shut = 0, a = 1) => {
    const h = strikeHand(b);
    const top = /** @type {Pt} */ ([h[0] + u(3.5), h[1] - u(7.5) * k]);
    const bend = /** @type {Pt} */ ([
      h[0] - u(3.2) + shut * u(1.5),
      h[1] - u(5.5) * k + shut * u(3),
    ]);
    const tip = /** @type {Pt} */ ([
      h[0] - u(2.2) + shut * u(2.4),
      h[1] - u(2.2) * k + shut * u(2.2),
    ]);
    let s = line([top, bend, tip], DARK.deep, u(2.2), 0.95 * a);
    s += line([top, bend, tip], DARK.smoke, u(1.2), 0.95 * a);
    s += line([top, bend], LIT, u(0.55), 0.8 * a);
    s += sliver(tip, dir(bend, tip), u(2.6), 1.1, a);
    s += litDisc(h, u(2), a);
    if (shut > 0) s += disc(tip[0], tip[1], u(1.6), LIT, 0.9 * shut * a);
    return s;
  };

  /**
   * Insidious Parasite: a second leech, small, its head on the striking hand
   * with a maroon bead, its three segments up the forearm toward the chest,
   * on the body, lit. It feeds on every hit. `k` grows it, `pulse` is its
   * bite's flare.
   * @param {Pt} b @param {{ k?: number, pulse?: number, a?: number }} [o]
   */
  const handLeech = (b, o = {}) => {
    const k = o.k ?? 1,
      a = o.a ?? 1;
    const h = strikeHand(b);
    const c = chest(b);
    let s = "";
    for (let i = 3; i >= 1; i--) {
      const t = (i / 3) * 0.55 * k;
      const p = lerp(h, c, t);
      p[1] -= Math.sin(t * Math.PI) * u(2);
      s += litDisc(p, u(3) * (0.9 - t * 0.9), a * (1 - t * 0.3));
    }
    const hr = u(3.2) * (0.55 + 0.45 * k);
    s += litDisc(h, hr, a);
    s += droplet([h[0] + hr * 0.1, h[1] + hr * 0.15], 1.1, [0, 1], 0, a * k);
    if (o.pulse) s += darkPulse(h, 6 * o.pulse, a);
    return s;
  };

  /**
   * Spiteful Spirit: the spirit. A hunched pale wisp crouches on the other
   * shoulder, hooded in deep smoke, two maroon beads for eyes, a thin tail
   * curling down to the rim. `k` grows it, `flare` 0..1 is its spite let
   * loose. @param {Pt} b
   */
  const spirit = (b, k = 1, flare = 0, a = 1) => {
    const p = perch(b);
    const r = u(4.6) * (0.5 + 0.5 * k);
    let s = "";
    // the tail, down the outside of the left flank
    const tail = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 3; i++) {
      const an = TAU * 0.625 - (i / 3) * 0.75 * k;
      tail.push(at(b, an, 1.1));
    }
    s += line(tail, DARK.deep, u(1.8), 0.7 * a);
    s += line(tail, DARK.smoke, u(1), 0.8 * a);
    // the body: a pale teardrop under a deep hood
    s += disc(p[0], p[1] + u(1), r * 1.1, DARK.deep, 0.6 * a);
    s += disc(p[0], p[1], r, PALE, (0.55 + flare * 0.4) * a);
    s += poly(
      [
        [p[0] - r * 0.95, p[1] + r * 0.1],
        [p[0] - r * 0.3, p[1] - r * 1.15],
        [p[0] + r * 0.75, p[1] - r * 0.95],
        [p[0] + r * 0.95, p[1] + r * 0.05],
      ],
      DARK.deep,
      0.95 * a,
    );
    s += line(
      [
        [p[0] - r * 0.95, p[1] + r * 0.1],
        [p[0] - r * 0.3, p[1] - r * 1.15],
        [p[0] + r * 0.75, p[1] - r * 0.95],
      ],
      LIT,
      u(0.6),
      0.85 * a,
    );
    s += droplet([p[0] - r * 0.3, p[1] + r * 0.05], 0.9, [0, 1], 0, a);
    s += droplet([p[0] + r * 0.3, p[1] + r * 0.05], 0.9, [0, 1], 0, a);
    if (flare > 0) {
      s += disc(p[0], p[1], r * (1 + flare), LIT, 0.5 * (1 - flare * 0.7) * a);
      s += darkPulse(p, 5 + flare * 8, (1 - flare * 0.5) * a);
    }
    return s;
  };

  /**
   * A shard thrown from `from` to `to`, `t` 0..1 along the way, with a
   * smoke trail behind it: the spirit's spite, the sigil's pain, flung at
   * the adjacent. @param {Pt} from @param {Pt} to
   */
  const shard = (from, to, t = 0.5, a = 1) => {
    const d = dir(from, to);
    const p = lerp(from, to, t);
    const back = lerp(from, to, Math.max(0, t - 0.3));
    let s = line([back, p], DARK.smoke, u(1.8), 0.4 * a);
    s += line([back, p], DARK.deep, u(0.9), 0.5 * a);
    s += sliver(p, d, u(4.2), 1.4, a);
    return s;
  };

  /**
   * Mark of Pain: a sigil. A deep ring burnt on the chest with five spokes
   * out to 0.62 r, lit along their upper edges; `flare` 0..1 drives the
   * spokes out to the rim and lights them when physical damage lands.
   * @param {Pt} b
   */
  const sigil = (b, k = 1, flare = 0, a = 1) => {
    const c = chest(b);
    const r0 = u(3.2) * k;
    let s = disc(c[0], c[1], r0 * 1.3, DARK.deep, 0.6 * a);
    s += ring(c, r0, r0, DARK.smoke, u(1.8), 0.95 * a);
    s += ring(c, r0, r0, LIT, u(0.6), (0.55 + flare * 0.45) * a);
    for (let i = 0; i < 5; i++) {
      const an = -TAU / 4 + (i / 5) * TAU;
      const d = /** @type {Pt} */ ([Math.cos(an), Math.sin(an)]);
      const p = step(c, d, r0 * 1.1);
      const len = R * 0.62 * k + flare * R * 0.36 - r0 * 1.1;
      const tip = step(p, d, len);
      s += line([p, tip], DARK.deep, u(1.6), 0.95 * a);
      s += line([p, tip], LIT, u(0.5), (0.6 + flare * 0.4) * a);
      if (flare > 0) s += disc(tip[0], tip[1], u(1.3), LIT, 0.9 * flare * a);
    }
    s += disc(c[0], c[1], r0 * 0.45, DARK.deep, 0.95 * a);
    if (flare > 0) s += disc(c[0], c[1], r0 * 0.45, LIT, 0.9 * flare * a);
    return s;
  };

  /**
   * Barbs' flare: the three worn barbs light at their tips as the hit drives
   * them in, and a drop falls from each. `k` 0..1. @param {Pt} b
   */
  const barbFlare = (b, k = 1, a = 1) => {
    let s = "";
    for (const an of [-0.55, 0.3, 2.65]) {
      const tip = at(b, an, 0.68);
      s += disc(tip[0], tip[1], u(2) * (0.6 + k * 0.6), LIT, 0.85 * (1 - k * 0.5) * a);
      s += droplet([tip[0], tip[1] + u(2) + k * u(3)], 1, [0, 1], 0.4 * k, a);
    }
    return s;
  };

  /**
   * Rigor Mortis: rigor. The shield arm locked: three straight deep bars
   * across it from the shoulder to the shield hand, each lit along its top,
   * and the hand greyed stiff. Everything else in Dark curls; rigor is the
   * one straight thing. `k` grows it in. @param {Pt} b
   */
  const rigor = (b, k = 1, a = 1) => {
    const h = shieldHand(b);
    const sh = /** @type {Pt} */ ([b[0] + R * 0.62, b[1] - R * 0.62]);
    let s = "";
    for (let i = 0; i < 3; i++) {
      const t = 0.15 + (i / 2) * 0.65;
      const p = lerp(sh, h, t);
      const d = dir(sh, h);
      const n = perp(d);
      const half = u(3.6) * k * (1 - i * 0.12);
      const q0 = /** @type {Pt} */ ([p[0] + n[0] * half, p[1] + n[1] * half]);
      const q1 = /** @type {Pt} */ ([p[0] - n[0] * half, p[1] - n[1] * half]);
      s += line([q0, q1], DARK.deep, u(2.4), 0.95 * a);
      s += line([q0, q1], DARK.smoke, u(1.2), 0.95 * a);
      s += line(
        [
          [q0[0], q0[1] - u(0.7)],
          [q1[0], q1[1] - u(0.7)],
        ],
        LIT,
        u(0.6),
        0.85 * a,
      );
    }
    s += line([sh, h], DARK.deep, u(1), 0.6 * k * a);
    s += disc(h[0], h[1], u(2.6) * k, DARK.smoke, 0.95 * a);
    s += ring(h, u(2.6) * k, u(2.6) * k, LIT, u(0.7), 0.9 * a);
    return s;
  };

  /**
   * Defile Defenses: the pane. A smoke pane held up at the shield hand, deep
   * with a lit upper edge and a lit crack across it, waiting for the block.
   * `k` grows it; `shatter` 0..1 breaks it into shards that fly inward to
   * the chest (the snap goes with them). @param {Pt} b @param {Rnd} rnd
   */
  const pane = (b, rnd, k = 1, shatter = 0, a = 1) => {
    const h = shieldHand(b);
    const c = chest(b);
    const w = u(4.2) * k,
      hgt = u(9) * k;
    const top = /** @type {Pt} */ ([h[0] + u(0.5), h[1] - hgt * 0.75]);
    const bot = /** @type {Pt} */ ([h[0] - u(0.5), h[1] + hgt * 0.25]);
    let s = "";
    if (shatter < 1) {
      const fa = (1 - shatter) * a;
      const pts = /** @type {Pt[]} */ ([
        [top[0] - w * 0.8, top[1]],
        [top[0] + w, top[1] + u(0.8)],
        [bot[0] + w * 0.9, bot[1]],
        [bot[0] - w * 0.7, bot[1] - u(0.6)],
      ]);
      s += poly(pts, DARK.deep, 0.97 * fa);
      s += poly(
        pts.map((p, i) => /** @type {Pt} */ ([p[0], p[1] + (i < 2 ? u(0.9) : -u(0.9))])),
        DARK.smoke,
        0.9 * fa,
      );
      s += line([pts[0], pts[1]], LIT, u(0.8), 0.9 * fa);
      s += line(
        [
          [top[0] + w * 0.3, top[1] + u(1.2)],
          [h[0] - u(0.8), h[1] - u(1.5)],
          [h[0] + u(0.9), h[1] + u(0.5)],
          [bot[0] - w * 0.2, bot[1] - u(1)],
        ],
        LIT,
        u(0.55),
        0.7 * fa,
      );
    }
    if (shatter > 0) {
      for (let i = 0; i < 5; i++) {
        const from = /** @type {Pt} */ ([
          h[0] + (rnd() - 0.5) * w * 1.6,
          h[1] - hgt * 0.75 + rnd() * hgt,
        ]);
        const to = lerp(from, c, 0.85);
        s += shard(from, to, Math.min(1, shatter * (0.7 + rnd() * 0.5)), a);
      }
      s += snap(b, h, shatter, a);
    }
    return s;
  };

  /**
   * Order of Apostasy's token: a torn brass arc round a pale pulse, the
   * enchantment ring broken; drawn at the pennant's tip over its pulse.
   * @param {Pt} p
   */
  const apostasyToken = (p, a = 1) => {
    const r = u(3.6);
    const arc = (/** @type {number} */ a0, /** @type {number} */ a1) =>
      `<path d="M ${f(p[0] + Math.cos(a0) * r)} ${f(p[1] + Math.sin(a0) * r)} A ${f(r)} ${f(r)} 0 0 1 ${f(p[0] + Math.cos(a1) * r)} ${f(p[1] + Math.sin(a1) * r)}" fill="none" stroke="${BRASS}" stroke-width="${f(u(1.1))}" stroke-opacity="${f(0.95 * a)}" stroke-linecap="round"/>`;
    return arc(TAU * 0.08, TAU * 0.42) + arc(TAU * 0.58, TAU * 0.92);
  };

  /** The pennant of Order of Apostasy: the order's pennant with the torn brass token. @param {Pt} b */
  const apostasy = (b, k = 1, a = 1) => {
    const h = offHand(b);
    const foot = /** @type {Pt} */ ([h[0] - R * 0.1, h[1] + R * 0.78 * k + u(2.2)]);
    return K.pennant(b, "pulse", k, a) + apostasyToken(foot, a * k);
  };

  /**
   * The ring torn off a hit foe: Apostasy's beat. The brass ring parts in
   * two over the hit's pin and sinks in smoke, `k` 0..1 (Strip Enchantment's
   * tear, which this reuses). @param {Pt} b @param {number} k @param {Rnd} rnd
   */
  const unbind = (b, k, rnd) => K.hit(b) + K.tear(b, k, rnd);

  /**
   * The fuller pool a snap leaves: the pool under a snapped body grows by
   * `k` and a thin smoke curl settles on it. @param {Pt} b @param {Rnd} rnd
   */
  const settle = (b, rnd, k = 0.5, a = 1) =>
    darkSmoke(poolAt(b), 2, b[1] + R * 1.1, rnd, 0.3 + k * 0.4, rimOn.value, 0.6 * a);

  /** The halo of a Curse at 2.4x in the places row: the dashed r+6. @param {Pt} b */
  const limit = (b) =>
    `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(R + u(6))}" fill="none" stroke="#6b7280" stroke-width="1" stroke-dasharray="3 3"/>`;

  return {
    ...K,
    u,
    BODY,
    TAU,
    DARK,
    PALE,
    ellipse,
    strikeHand,
    shieldHand,
    perch,
    chest,
    lerp,
    ring,
    groundDisc,
    sliver,
    snap,
    weight,
    shadowHand,
    tether,
    smear,
    hook,
    handLeech,
    spirit,
    shard,
    sigil,
    barbFlare,
    rigor,
    pane,
    apostasyToken,
    apostasy,
    unbind,
    settle,
    limit,
    slot,
    offHand,
  };
};
