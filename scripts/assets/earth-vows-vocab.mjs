// The Earth vows vocabulary: Earth Prayers board D (#5985, the Dervish's
// quiet prayers, the vows, the shield, the signet and the stance). It
// stacks on board C's dust kit (`earth-dust-vocab.mjs`: the sand, the hem,
// the cast ring, the piece, the crumble) and takes the reap from Scythe
// Mastery (`steel-scythe-vocab.mjs`), the band, the streaks and the teeth
// from the Warrior's stances (`steel-stance-vocab.mjs`) and the renderer's
// guard flare from the blocks (`steel-block-vocab.mjs`), all unchanged. It
// adds, in C's material and nothing else:
//
// - seven signs, each in its own place by height: the cap on the crown
//   (Mystic Regeneration), the hem built up with a lip and three lumps
//   (Vital Boon), the brow (Conviction), the knuckle off the strong-side rim
//   (Vow of Strength, elite), four shards standing in from the hem's joints
//   (Sand Shards), the buckler off the shield-side rim (Shield of Force),
//   the sole under the feet (Fleeting Stability), and a sand tooth on the
//   stance band (Pious Concentration).
// - the swing's answers: an open arc of grains thrown along the reap (Vow of
//   Strength), shards flying from the struck foe (Sand Shards).
// - the shield's catch: the buckler's pieces to each attacker, with Earth's
//   knockdown crack and dust ring.
// - the ends that give: the build-up sinking into the hem (the heal), the
//   brow dropping (the cure), the sole broken in two (the stopped
//   knockdown), and every mark loosening as Earth's do.
// - the signet's gift: a piece of her hem to the ally, settling on it.
//
// No new hex: the scythe's grain and shade, Earth's edge, rim and glint.

import { ADJACENT, NEARBY, earthDustVocab } from "./earth-dust-vocab.mjs";
import { disc, line, poly } from "./skill-signature-study-lib.mjs";
import { steelBlockVocab } from "./steel-block-vocab.mjs";
import { steelScytheVocab } from "./steel-scythe-vocab.mjs";
import { steelStanceVocab } from "./steel-stance-vocab.mjs";

export { ADJACENT, NEARBY };

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./earth-dust-vocab.mjs").Sign} Sign */
/** @typedef {"cap" | "built" | "brow" | "knuckle" | "shards" | "buckler" | "sole"} Vow */

/** The seven worn, sorted by status id as `worn` is, and each one's sign. */
export const VOWS = /** @type {Array<[string, Vow]>} */ ([
  ["conviction", "brow"],
  ["fleeting-stability", "sole"],
  ["mystic-regeneration", "cap"],
  ["sand-shards", "shards"],
  ["shield-of-force", "buckler"],
  ["vital-boon", "built"],
  ["vow-of-strength", "knuckle"],
]);

export const earthVowsVocab = (/** @type {number} */ S) => {
  const D = earthDustVocab(S);
  const Y = steelScytheVocab(S);
  const T = steelStanceVocab(S);
  const J = steelBlockVocab(S);
  const { u, BODY, TAU, EARTH, SAND } = D;
  const R = u(BODY);
  const on = (/** @type {Pt} */ c, /** @type {number} */ r, /** @type {number} */ a) =>
    /** @type {Pt} */ ([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]);
  const mix = (/** @type {Pt} */ a, /** @type {Pt} */ b, /** @type {number} */ k) =>
    /** @type {Pt} */ ([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
  const angTo = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const sand = { face: SAND.grain, dark: SAND.shade, lit: EARTH.rim, edge: EARTH.edge };
  const GLINT = D.TONE.glint;
  const edged = `stroke="${sand.edge}" stroke-width="${String(u(0.6))}"`;

  // ---- the hem's geometry, as the dust kit lays it ----------------------------------------

  const HEM_FROM = 0.06;
  const HEM_TO = 0.44;
  const lobeAng = (/** @type {number} */ i) =>
    (HEM_FROM + ((i + 0.5) / 5) * (HEM_TO - HEM_FROM)) * TAU;
  const jointAng = (/** @type {number} */ i) =>
    (HEM_FROM + ((i + 1) / 5) * (HEM_TO - HEM_FROM)) * TAU;
  /** The crown's three lobes, the hem's mirror. */
  const CAP_AT = [0.625, 0.75, 0.875].map((t) => t * TAU);

  // ---- the seven signs --------------------------------------------------------------------

  /**
   * Mystic Regeneration: the cap, three lobes crusted on the crown at 0.85 r,
   * the middle first as `k` grows. @param {Pt} b @param {Rnd} rnd
   * @param {{ a?: number, k?: number }} [o]
   */
  const cap = (b, rnd, o = {}) => {
    const k = o.k ?? 1;
    let s = "";
    for (const [j, i] of [1, 0, 2].entries()) {
      const g = Math.min(1, Math.max(0, k * 1.5 - j * 0.25));
      if (g === 0) continue;
      const ang = CAP_AT[i] ?? 0;
      s += D.lump(on(b, R * 0.85, ang), ang - Math.PI / 2, u(3) * g, u(2.1) * g, rnd, { a: o.a });
    }
    return s;
  };

  /**
   * Vital Boon: the hem built up. A lip of crust along the hem's inner edge
   * at 0.66 r and three small lumps on the middle lobes' tops at 0.57 r.
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number }} [o]
   */
  const built = (b, rnd, o = {}) => {
    const a = o.a ?? 1;
    const k = o.k ?? 1;
    const pts = Array.from({ length: 13 }, (_, i) =>
      on(b, R * 0.66, (HEM_FROM + 0.015 + (i / 12) * (HEM_TO - HEM_FROM - 0.03)) * TAU),
    );
    let s = line(pts, sand.edge, u(2.6), 0.85 * a * k);
    s += line(pts, sand.dark, u(1.8), a * k) + line(pts, sand.face, u(0.9), a * k);
    for (const i of [1, 2, 3]) {
      const g = Math.min(1, k * 1.4 - Math.abs(i - 2) * 0.3);
      if (g <= 0) continue;
      const ang = lobeAng(i);
      s += D.lump(on(b, R * 0.57, ang), ang - Math.PI / 2, u(2.2) * g, u(1.5) * g, rnd, { a });
    }
    return s;
  };

  /**
   * Conviction: the brow, one lump set on the face at 0.55 r, straight up.
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number }} [o]
   */
  const brow = (b, rnd, o = {}) => {
    const k = o.k ?? 1;
    return D.lump([b[0], b[1] - R * 0.55], 0, u(2.8) * k, u(1.6) * k, rnd, { a: o.a });
  };

  /**
   * Vow of Strength (elite): the knuckle, two lumps packed off the strong-side
   * rim, r+1 to r+3.5, with the glint on each. @param {Pt} b @param {Rnd} rnd
   * @param {{ a?: number, k?: number }} [o]
   */
  const knuckle = (b, rnd, o = {}) => {
    const a = o.a ?? 1;
    const k = o.k ?? 1;
    let s = "";
    for (const t of [-0.045, 0.045]) {
      const ang = t * TAU;
      s += D.lump(on(b, R + u(2.3), ang), ang + Math.PI / 2, u(2.6) * k, u(1.9) * k, rnd, { a });
      s += disc(...on(b, R + u(2.9), ang + 0.03), u(0.5) * k, GLINT, a);
    }
    return s;
  };

  /**
   * One sharp sliver of sand from `base` to `tip`, `w` u half-wide at the base.
   * @param {Pt} base @param {Pt} tip @param {number} w @param {number} a
   */
  const sliver = (base, tip, w, a) => {
    const side = angTo(base, tip) + Math.PI / 2;
    const l = on(base, u(w), side);
    const r = on(base, -u(w), side);
    return poly([l, tip, r], sand.face, a, edged) + line([r, tip], sand.dark, u(0.6), a);
  };

  /**
   * Sand Shards: `n` shards standing in from the hem's joints, 0.72 r to
   * 0.46 r, sharp where the lobes are round. @param {Pt} b
   */
  const shards = (b, a = 1, n = 4) =>
    Array.from({ length: n }, (_, i) =>
      sliver(on(b, R * 0.72, jointAng(i)), on(b, R * 0.46, jointAng(i)), 1.1, a),
    ).join("");

  /**
   * Shield of Force: the buckler, a crust plate standing off the shield-side
   * rim, r+1.5 to r+5, 0.42 to 0.58 TAU, three studs, a lit outer edge.
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number }} [o]
   */
  const buckler = (b, rnd, o = {}) => {
    const a = o.a ?? 1;
    const k = o.k ?? 1;
    const from = 0.42 * TAU;
    const to = 0.58 * TAU;
    const outer = Array.from({ length: 9 }, (_, i) =>
      on(b, R + u(1.5 + 3.5 * k + (rnd() - 0.5) * 0.6), from + (i / 8) * (to - from)),
    );
    const inner = Array.from({ length: 9 }, (_, i) =>
      on(b, R + u(1.5), to - (i / 8) * (to - from)),
    );
    let s = poly([...outer, ...inner], sand.face, a, edged);
    s += line([...inner].reverse(), sand.dark, u(1), a);
    s += line(
      [outer[1], outer[4], outer[7]].map((p) => p ?? b),
      sand.lit,
      u(0.6),
      0.8 * a,
    );
    for (const t of [0.46, 0.5, 0.54])
      s += disc(...on(b, R + u(1.5 + 1.8 * k), t * TAU), u(0.55) * k, sand.dark, a);
    return s;
  };

  /**
   * Fleeting Stability: the sole, a flat slab of crust under the feet at
   * r+1.4 to r+3.4, 1.25 r wide, straight where the hem is round.
   * @param {Pt} b @param {Rnd} rnd @param {{ a?: number, k?: number, v?: Pt }} [o]
   */
  const sole = (b, rnd, o = {}) => {
    const a = o.a ?? 1;
    const k = o.k ?? 1;
    const y = b[1] + R + u(2.4);
    const hw = R * 0.62 * k;
    const hh = u(1);
    const pts = /** @type {Pt[]} */ ([
      [b[0] - hw, y - hh],
      [b[0] + hw, y - hh],
      [b[0] + hw * 0.9, y + hh],
      [b[0] - hw * 0.9, y + hh],
    ]);
    let s = poly(pts, sand.face, a, edged);
    s += line([pts[3] ?? b, pts[2] ?? b], sand.dark, u(0.9), a);
    s += line(
      [
        [b[0] - hw * 0.6, y - hh * 0.4],
        [b[0] + hw * 0.3, y - hh * 0.4],
      ],
      sand.lit,
      u(0.5),
      0.7 * a,
    );
    if (o.v) s += trail(b, o.v, rnd, a);
    return s;
  };

  /**
   * The sole's trail while she moves: five grains dropped behind the slab
   * along `-v`, 3.5 to 17 u back, smaller the farther. @param {Pt} b @param {Pt} v @param {Rnd} rnd
   */
  const trail = (b, v, rnd, a = 1) => {
    const y = b[1] + R + u(2.4);
    let s = "";
    for (let i = 0; i < 5; i++) {
      const d = u(3.5 + i * 3 + rnd() * 1.4);
      const p = /** @type {Pt} */ ([b[0] - v[0] * d, y - v[1] * d + u((rnd() - 0.5) * 2.4)]);
      const g = 1 - i * 0.14;
      s += disc(p[0] + u(0.3), p[1] + u(0.5), u(1.1) * g, sand.dark, 0.7 * a * g);
      s += disc(p[0], p[1], u(1) * g, sand.face, a * g);
      s += disc(p[0] - u(0.3), p[1] - u(0.3), u(0.35), sand.lit, 0.8 * a * g);
    }
    return s;
  };

  /**
   * Pious Concentration: a sand tooth on the stance band, one lump at r+2.7
   * on the band's front, 0.3 rad off the weapon hand as the steel teeth sit.
   * @param {Pt} c @param {Pt} v the way it faces @param {Rnd} rnd
   */
  const tooth = (c, v, rnd, a = 1) => {
    const a0 = Math.atan2(v[1], v[0]) - 0.3;
    return D.lump(on(c, u(BODY + 2.7), a0), a0 + Math.PI / 2, u(2.1), u(1.5), rnd, { a });
  };

  /**
   * The worn marks of a Dervish: C's `worn` (the hem by whoever is first,
   * C's signs) and D's signs. `dust` C's signs on the same body; `v` her
   * travel if moving (the sole's trail). @param {Pt} b @param {Vow[]} vows
   * @param {Rnd} rnd @param {{ k?: number, a?: number, dust?: Sign[], v?: Pt, black?: boolean }} [o]
   */
  const worn = (b, vows, rnd, o = {}) => {
    const has = (/** @type {Vow} */ x) => vows.includes(x);
    const base = D.worn(b, o.dust ?? [], rnd, { k: o.k, a: o.a });
    const g = { a: o.a, k: o.k };
    let over = base.over;
    if (has("built")) over += built(b, rnd, g);
    if (has("shards")) over += shards(b, (o.a ?? 1) * (o.k ?? 1));
    if (has("brow")) over += brow(b, rnd, g);
    if (has("cap")) over += cap(b, rnd, g);
    if (has("knuckle")) over += knuckle(b, rnd, g);
    if (has("buckler")) over += buckler(b, rnd, g);
    if (has("sole")) over += sole(b, rnd, { ...g, v: o.v });
    return { under: base.under, over };
  };

  // ---- the swing's answers ---------------------------------------------------------------

  /**
   * Vow of Strength's answer: an open arc of grains thrown along the reap,
   * from her feet out to `adjacent` (40 u) in 300 ms, centred on `v` (unit,
   * toward the swing). Open at both ends: a closed ring is a cast. Past
   * k 0.7 the arc fades, to nothing at 1; `still` is the reduced-motion
   * arc, at full reach with no run lines and no fade.
   * @param {Pt} c @param {Pt} v @param {number} k 0..1 @param {Rnd} rnd
   * @param {number} [a] @param {boolean} [still]
   */
  const sandArc = (c, v, k, rnd, a = 1, still = false) => {
    const a0 = Math.atan2(v[1], v[0]);
    const span = 0.55 * TAU;
    const r = u(BODY + (ADJACENT - BODY) * k);
    const fade = (still || k <= 0.7 ? 1 : 1 - (k - 0.7) / 0.3) * a;
    const n = Math.max(6, Math.round((span * r) / u(3.4)));
    const arc = Array.from({ length: 15 }, (_, i) => on(c, r, a0 - span / 2 + (i / 14) * span));
    let s =
      line(arc, sand.edge, u(2.6), 0.35 * fade, "", "butt") +
      line(arc, sand.dark, u(1.5), 0.8 * fade, "", "butt");
    for (let i = 0; i <= n; i++) {
      const ang = a0 - span / 2 + (i / n) * span + (rnd() - 0.5) * 0.03;
      const q = r + u((rnd() - 0.5) * 3.4);
      if (i % 2 === 0 && k < 1 && !still)
        s += line([on(c, q - u(5), ang), on(c, q, ang)], sand.dark, u(0.7), 0.7 * fade);
      s += disc(...on(c, q, ang), u(0.75 + rnd() * 0.45), sand.face, fade);
    }
    return s;
  };

  /**
   * Sand Shards' answer: a shard from the struck foe `t` straight to each
   * other adjacent foe in `targets`, `k` 0..1 of the way, over a shade tail.
   * @param {Pt} t @param {Pt[]} targets @param {number} k @param {Rnd} rnd
   */
  const shardFlight = (t, targets, k, rnd) =>
    targets
      .map((q) => {
        const ang = angTo(t, q);
        const from = on(t, R, ang);
        const to = on(q, R, ang + Math.PI);
        const p = mix(from, to, k);
        const back = mix(from, to, Math.max(0, k - 0.35));
        let s = line([back, p], sand.dark, u(1.6), 0.5) + line([back, p], sand.face, u(0.7), 0.8);
        for (let i = 0; i < 2; i++)
          s += disc(
            ...on(mix(back, p, rnd()), u(1.6) * rnd(), rnd() * TAU),
            u(0.6),
            sand.face,
            0.9,
          );
        return s + sliver(on(p, -u(2.2), ang), on(p, u(3.4), ang), 1.3, 1);
      })
      .join("");

  /**
   * A shard landed on `t`: lying across its near rim, from the side it came
   * (`v` unit from `t` toward the thrower). @param {Pt} t @param {Pt} v
   */
  const shardStuck = (t, v, a = 1) => {
    const ang = Math.atan2(v[1], v[0]);
    const p = on(t, R * 0.9, ang);
    return sliver(on(p, u(2.2), ang), on(p, -u(4.6), ang), 1.5, a);
  };

  // ---- the shield's catch -----------------------------------------------------------------

  /**
   * A piece of crust flying straight from `from` to the rim of `t`, `k` 0..1.
   * @param {Pt} from @param {Pt} t @param {number} k @param {Rnd} rnd
   */
  const fly = (from, t, k, rnd) => {
    const ang = angTo(from, t);
    const to = on(t, R, ang + Math.PI);
    const p = mix(from, to, k);
    const back = mix(from, to, Math.max(0, k - 0.4));
    let s = line([back, p], sand.dark, u(2), 0.6) + line([back, p], sand.face, u(0.8), 0.8);
    return s + D.lump(p, ang, u(3), u(2.2), rnd);
  };

  /**
   * Shield of Force's catch, `k` 0..1 over 300 ms: the buckler's pieces fly
   * to each adjacent attacker (first half), then Earth's knockdown lands on
   * each: the crack and the dust ring at its feet (second half).
   * @param {Pt} b @param {Pt[]} attackers @param {number} k @param {Rnd} rnd
   */
  const shieldBurst = (b, attackers, k, rnd) => {
    const from = on(b, R + u(3.2), 0.5 * TAU);
    let ground = "";
    let air = "";
    for (const t of attackers) {
      if (k < 0.5) air += fly(from, t, k * 2, rnd);
      else {
        const kk = (k - 0.5) * 2;
        const feet = /** @type {Pt} */ ([t[0], t[1] + u(9)]);
        ground += D.crackDecal(feet, u(26), 6, rnd, Math.min(1, kk * 2));
        ground += D.dustRing(feet, u(12 + 18 * kk), rnd, 0.85 * (1 - kk * 0.3));
      }
    }
    return { ground, air };
  };

  // ---- the ends ----------------------------------------------------------------------------

  /**
   * One lump loosening as Earth's marks do: it drops `fall` u, turns a
   * little, shrinks and fades over `k` 0..1, three grains scattering.
   * @param {Pt} p @param {number} ang @param {number} w @param {number} h @param {number} k @param {Rnd} rnd
   */
  const drop = (p, ang, w, h, k, rnd, fall = 3.5) => {
    const at = /** @type {Pt} */ ([p[0], p[1] + u(fall) * k * k]);
    const g = 1 - 0.5 * k;
    let s = D.lump(at, ang + k * 1.2, u(w) * g, u(h) * g, rnd, { a: 1 - 0.5 * k * k });
    for (let j = 0; j < 3; j++) {
      const q = on(at, u(2 + rnd() * 4) * k, rnd() * TAU);
      s += disc(q[0], q[1], u(0.65), sand.face, 0.9 * (1 - 0.5 * k));
    }
    return s;
  };

  /** Mystic Regeneration's end: the cap comes off in three pieces. @param {Pt} b @param {number} k @param {Rnd} rnd */
  const capFall = (b, k, rnd) =>
    CAP_AT.map((ang) => drop(on(b, R * 0.85, ang), ang - Math.PI / 2, 3, 2.1, k, rnd, 5)).join("");

  /**
   * Vital Boon's end, the heal: the build-up sinks into the hem and is taken
   * in. The lip fades where it lies; the three lumps slide down onto the
   * lobes and go, grains with them. Nothing flies anywhere.
   * @param {Pt} b @param {number} k @param {Rnd} rnd
   */
  const builtFall = (b, k, rnd) => {
    const pts = Array.from({ length: 13 }, (_, i) =>
      on(b, R * (0.66 + 0.1 * k), (HEM_FROM + 0.015 + (i / 12) * (HEM_TO - HEM_FROM - 0.03)) * TAU),
    );
    let s =
      line(pts, sand.dark, u(1.8) * (1 - 0.5 * k), 1 - k) + line(pts, sand.face, u(0.9), 1 - k);
    for (const i of [1, 2, 3]) {
      const ang = lobeAng(i);
      const p = on(b, R * (0.57 + 0.28 * k), ang);
      const g = 1 - 0.6 * k;
      s += D.lump(p, ang - Math.PI / 2, u(2.2) * g, u(1.5) * g, rnd, { a: 1 - 0.8 * k });
      for (let j = 0; j < 2; j++)
        s += disc(...on(p, u(1 + 3 * k) * rnd(), rnd() * TAU), u(0.6), sand.face, 0.9 * (1 - k));
    }
    return s;
  };

  /**
   * Conviction's end, the cure: the brow drops down the face 7 u and goes;
   * the condition's own cue goes with it (the renderer's).
   * @param {Pt} b @param {number} k @param {Rnd} rnd
   */
  const browFall = (b, k, rnd) => {
    const p = /** @type {Pt} */ ([b[0], b[1] - R * 0.55 + u(7) * k]);
    const g = 1 - 0.3 * k;
    let s = D.lump(p, 0.25 * k, u(2.8) * g, u(1.6) * g, rnd, { a: 1 - 0.9 * k });
    for (let j = 0; j < 3; j++)
      s += disc(...on(p, u(1 + 3 * k) * rnd(), rnd() * TAU), u(0.6), sand.face, 0.9 * (1 - k));
    return s;
  };

  /**
   * Fleeting Stability's end by a stopped knockdown: the sole breaks in two
   * under her, the halves tilt out and sink; she stays up. Not a crumble.
   * @param {Pt} b @param {number} k @param {Rnd} rnd
   */
  const soleSplit = (b, k, rnd) => {
    const y = b[1] + R + u(2.4);
    const hw = R * 0.62;
    const hh = u(1);
    let s = "";
    s += line(
      [
        [b[0], y - hh - u(1.2)],
        [b[0], y + hh + u(1.2)],
      ],
      sand.edge,
      u(1.2),
      Math.min(1, k * 3),
    );
    for (const side of [-1, 1]) {
      const tilt = side * 0.55 * k;
      const ox = b[0] + side * (hw + u(2.2) * k);
      const oy = y + u(2.8) * k;
      const q = (/** @type {number} */ x, /** @type {number} */ yy) =>
        /** @type {Pt} */ ([
          ox + Math.cos(tilt) * x - Math.sin(tilt) * yy,
          oy + Math.sin(tilt) * x + Math.cos(tilt) * yy,
        ]);
      const pts = [
        q(0, -hh),
        q(-side * hw * 0.92, -hh),
        q(-side * hw * 0.85, hh),
        q(-side * 0.08 * hw, hh),
      ];
      s +=
        poly(pts, sand.face, 1 - 0.6 * k, edged) +
        line([pts[2], pts[3]], sand.dark, u(0.9), 1 - 0.6 * k);
    }
    for (let j = 0; j < 5; j++)
      s += disc(
        b[0] + u((rnd() - 0.5) * 6) * k,
        y + u(rnd() * 3) * k,
        u(0.6),
        sand.face,
        0.9 * (1 - k),
      );
    return s;
  };

  /** Fleeting Stability run out: the sole crumbles in three. @param {Pt} b @param {number} k @param {Rnd} rnd */
  const soleCrumble = (b, k, rnd) => {
    const y = b[1] + R + u(2.4);
    return [-0.4, 0, 0.4]
      .map((t) => drop([b[0] + R * 0.62 * t * 1.5, y], 0, 3.2, 1.1, k, rnd, 2.5))
      .join("");
  };

  /** Vow of Strength's end: the knuckle comes off in two. @param {Pt} b @param {number} k @param {Rnd} rnd */
  const knuckleFall = (b, k, rnd) =>
    [-0.045, 0.045]
      .map((t) => drop(on(b, R + u(2.3), t * TAU), t * TAU + Math.PI / 2, 2.6, 1.9, k, rnd))
      .join("");

  /** Sand Shards' end, the fourth hit: the four shards come loose and drop. @param {Pt} b @param {number} k @param {Rnd} rnd */
  const shardsFall = (b, k, _rnd) =>
    Array.from({ length: 4 }, (_, i) => {
      const ang = jointAng(i);
      const p = on(b, R * (0.6 + 0.3 * k), ang);
      return sliver(on(p, u(1.6), ang + k), on(p, -u(2), ang + k), 1, 1 - 0.7 * k);
    }).join("");

  /** Shield of Force's end at the block: the buckler comes apart in three. @param {Pt} b @param {number} k @param {Rnd} rnd */
  const bucklerFall = (b, k, rnd) =>
    [0.45, 0.5, 0.55]
      .map((t) => drop(on(b, R + u(3.2), t * TAU), t * TAU + Math.PI / 2, 2.4, 2, k, rnd, 4))
      .join("");

  // ---- the signet ------------------------------------------------------------------------

  /**
   * The gift landed: a piece of her hem settling on the ally's near rim and
   * sinking in, `k` 0..1 (400 ms). @param {Pt} t @param {Pt} from @param {number} k @param {Rnd} rnd
   */
  const settle = (t, from, k, rnd) => {
    const ang = angTo(t, from);
    const p = on(t, R * (0.95 - 0.25 * k), ang);
    const g = 1 - 0.4 * k;
    return D.lump(p, ang + Math.PI / 2, u(3.2) * g, u(2.3) * g, rnd, { a: 1 - 0.7 * k });
  };

  /**
   * Signet of Pious Light's gift: a piece of her hem on its straight way to
   * the ally (`k` to 0.7), then settling on it. @param {Pt} c @param {Pt} ally @param {number} k @param {Rnd} rnd
   */
  const gift = (c, ally, k, rnd) =>
    k < 0.7 ? D.piece(c, ally, k / 0.7, rnd) : settle(ally, c, (k - 0.7) / 0.3, rnd);

  return {
    ...D,
    reap: Y.reap,
    reapBite: Y.reapBite,
    swingFlash: Y.swingFlash,
    band: T.band,
    streaks: T.streaks,
    teeth: T.teeth,
    spend: T.spend,
    STEEL: T.STEEL,
    guardFlare: J.guardFlare,
    VOWS,
    ADJACENT,
    NEARBY,
    CAP_AT,
    cap,
    built,
    brow,
    knuckle,
    sliver,
    shards,
    buckler,
    sole,
    trail,
    tooth,
    worn,
    sandArc,
    shardFlight,
    shardStuck,
    fly,
    shieldBurst,
    drop,
    capFall,
    builtFall,
    browFall,
    soleSplit,
    soleCrumble,
    knuckleFall,
    shardsFall,
    bucklerFall,
    settle,
    gift,
  };
};
