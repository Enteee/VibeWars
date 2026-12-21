// The Spirit family's STRIKE kit, Channeling board G (#5633): the Ritualist's
// own hurt. Six single-foe strikes, the rift that opens under a foe, the rage
// laid on an ally and the siphon that empties a spirit into the caster's hand
// (Ritualist slice of #5273). It chains on board F's kit
// (`spirit-channel-vocab.mjs`), and through it on E's, D's, C's, B's and A's,
// and adds:
//
//   - the RELEASE: the throw inside the strike. None of the nine has a
//     projectile, so there is no flight to draw. The cast's core point at the
//     reaching hand spends itself into a short straight streak of ash toward
//     the foe, and board F's shard is standing in the foe in the same frame.
//     The hand is what tells the Ritualist's shard from a spirit's shot;
//   - the RIFT (Spirit Rift): a lens-shaped split in the ground at the foe's
//     spot, dark ash with a faint core seam, ash rising slowly out of it, the
//     area's reach a thin ring round it. The BURST opens it: a core flash,
//     ash thrown up and board F's shard out of the lens into each foe hit.
//     Then it closes to a hairline over an ash pile;
//   - the RAGE RING (Ancestors' Rage): worn on an ally, four short shards
//     circling low round the hem, points out. The PULSE lights the ring and
//     sends a shard from it into each foe hit;
//   - the SIPHON RUN (Spirit Siphon): board D's take at the spirit's feet, and
//     ash on one straight line through the air from the spirit's chest to
//     the caster's hand, the core point forming there on the arrival.
//
// To read apart from, it also draws a Monk's ray from above, an Earth
// eruption, a Mesmer's drain and Air's blinding flash as their boards do.
//
// Nothing here recolours a board A to F look. Everything is drawn at `S`
// px per unit from the kit's own `u`.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { spiritChannelVocab } from "./spirit-channel-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

/** The rift's reach in units: `AREA_ADJACENT` (game-core `distances.ts`), the pulse's radius. */
export const RIFT_R = 40;

export const spiritStrikeVocab = (/** @type {number} */ S) => {
  const V = spiritChannelVocab(S);
  const {
    u,
    BODY,
    BAR,
    SPIRIT,
    TAU,
    dir,
    step,
    perp,
    at,
    along,
    flake,
    ashDrift,
    ashPile,
    chest,
    castHand,
    clamp,
    shardIn,
    flight,
    take,
    CAST_CORE,
    SHARD_DROP,
  } = V;

  // ---- the release: the throw inside the strike ---------------------------------------
  /** The release's length and width at the hand, in units. */
  const RELEASE_LEN = 9;
  const RELEASE_W = 2.2;
  /** How high the release's far end may rise over the body centre: 0.5 u under r+8. */
  const RELEASE_CEIL = BAR - 0.5 - RELEASE_W / 2;

  /**
   * The far end of the release from a caster at `c` whose hand reaches toward `t`.
   * @param {Pt} c @param {Pt} t
   */
  const releaseEnd = (c, t) => {
    const h = castHand(c, dir(c, t));
    const e = step(h, dir(h, t), u(RELEASE_LEN));
    return /** @type {Pt} */ ([e[0], Math.max(e[1], c[1] - u(RELEASE_CEIL))]);
  };

  /**
   * The release at the caster's hand: the cast's core point spending itself
   * into a straight streak of ash toward the foe, two flakes off its end.
   * `k` 0 the point full and the streak whole, 1 the point gone and the
   * streak thinned to a hairline.
   * @param {Pt} c @param {Pt} t @param {number} k @param {Rnd} rnd @param {{ rimmed?: boolean, a?: number }} [o]
   */
  const release = (c, t, k, rnd, o = {}) => {
    const a = o.a ?? 1;
    const kk = clamp(k);
    const h = castHand(c, dir(c, t));
    const e = releaseEnd(c, t);
    const d = dir(h, e);
    let s = line([h, e], SPIRIT.ashDark, u(RELEASE_W + 0.8) * (1 - kk * 0.6), 0.75 * a);
    s += line([h, e], SPIRIT.ash, u(RELEASE_W) * (1 - kk * 0.6), 0.95 * a);
    s += line([h, along(h, e, 0.6)], SPIRIT.core, u(0.9) * (1 - kk), 0.95 * a);
    s += ashDrift(e, 2, [d[0] * 0.5, -1], 0.3 + kk * 0.4, rnd, 0.8 * a, o.rimmed ?? false);
    s += disc(h[0], h[1], u(CAST_CORE) * (1 - kk), SPIRIT.core, 0.45 * a);
    s += disc(h[0], h[1], u(1.5) * (1 - kk), SPIRIT.core, 0.95 * a);
    return s;
  };

  /**
   * A hand strike whole: the release at the caster's hand and board F's shard
   * standing in the foe, both in the one frame, the foe's shard pointing
   * away from the hand. `k` thins the release only; the shard stays.
   * @param {Pt} c @param {Pt} t @param {number} k @param {Rnd} rnd @param {{ rimmed?: boolean, lit?: boolean, a?: number }} [o]
   */
  const handStrike = (c, t, k, rnd, o = {}) =>
    release(c, t, k, rnd, o) +
    shardIn(t, castHand(c, dir(c, t)), rnd, { rimmed: o.rimmed, lit: o.lit, a: o.a });

  // ---- the rift ------------------------------------------------------------------------------
  /** The lens's half width and the ground's foreshortening of its height. */
  const RIFT_LENS = RIFT_R * 0.72;
  const RIFT_RY = 0.42;

  /**
   * The lens outline at `p`, `open` 0 a hairline, 1 full.
   * @param {Pt} p @param {number} open @param {number} [wk]
   */
  const lensPts = (p, open, wk = 1) => {
    /** @type {Pt[]} */
    const pts = [];
    const n = 14;
    const rx = u(RIFT_LENS) * wk;
    const ry = u(RIFT_LENS * RIFT_RY * 0.38) * open;
    for (let i = 0; i <= n; i++) {
      const x = -1 + (2 * i) / n;
      pts.push([p[0] + x * rx, p[1] - Math.sqrt(Math.max(0, 1 - x * x)) * ry]);
    }
    for (let i = n; i >= 0; i--) {
      const x = -1 + (2 * i) / n;
      pts.push([p[0] + x * rx, p[1] + Math.sqrt(Math.max(0, 1 - x * x)) * ry]);
    }
    return pts;
  };

  /**
   * The area's reach: a thin dashed ring of dark ash at `RIFT_R`, the pulse's
   * radius, foreshortened to the ground. What the renderer's ground effect
   * draws today as a plain disc.
   * @param {Pt} p @param {number} [a]
   */
  const riftReach = (p, a = 1) =>
    `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(u(RIFT_R))}" ry="${f(u(RIFT_R) * 0.5)}" fill="none" stroke="${SPIRIT.ash}" stroke-width="${f(u(1))}" stroke-dasharray="${f(u(3))} ${f(u(3))}" opacity="${f(0.45 * a)}"/>`;

  /**
   * The rift lying open at `p`: the dark lens, a faint core seam along its
   * middle, ash rising slowly out of it, the reach ring round it. `open`
   * 0 a hairline, 1 full; the ground art draws it open for its 3 s.
   * @param {Pt} p @param {number} open @param {Rnd} rnd @param {{ rimmed?: boolean, a?: number, reach?: boolean, seam?: number }} [o]
   */
  const rift = (p, open, rnd, o = {}) => {
    const a = o.a ?? 1;
    const k = clamp(open);
    let s = o.reach === false ? "" : riftReach(p, a);
    s += poly(lensPts(p, k), SPIRIT.ashDark, 0.9 * a);
    s += poly(lensPts(p, k, 0.98), "#1a1f1b", 0.85 * a * k);
    const seam = o.seam ?? 0.35;
    s += line(
      [
        [p[0] - u(RIFT_LENS) * 0.85, p[1]],
        [p[0] + u(RIFT_LENS) * 0.85, p[1]],
      ],
      SPIRIT.core,
      u(1.2) * k,
      seam * a * k,
    );
    s += line(
      [
        [p[0] - u(RIFT_LENS), p[1]],
        [p[0] + u(RIFT_LENS), p[1]],
      ],
      SPIRIT.ash,
      u(0.8),
      0.7 * a,
    );
    for (let i = 0; i < 4; i++) {
      const x = p[0] + (rnd() - 0.5) * u(RIFT_LENS) * 1.4;
      s += ashDrift([x, p[1]], 2, [0, -1], 0.4 + rnd() * 0.3, rnd, 0.8 * a * k, o.rimmed ?? false);
    }
    return s;
  };

  /**
   * The burst at the pulse: the lens flashes core, ash is thrown up off it,
   * and board F's shard flies flat out of the lens to each foe in `foes` and
   * stands in it. The burst message carries the area and its hits together,
   * so the flight needs no join. `t` 0 the flash, 1 every shard in.
   * @param {Pt} p @param {Pt[]} foes @param {number} t @param {Rnd} rnd @param {{ rimmed?: boolean }} [o]
   */
  const riftBurst = (p, foes, t, rnd, o = {}) => {
    const k = clamp(t);
    let s = rift(p, 1, rnd, { rimmed: o.rimmed, seam: 0.35 + 0.6 * (1 - k) });
    s += poly(lensPts(p, 1, 0.9), SPIRIT.core, 0.55 * (1 - k));
    s += disc(p[0], p[1], u(6) * (1 - k * 0.5), SPIRIT.core, 0.5 * (1 - k));
    for (let i = 0; i < 8; i++) {
      const x = p[0] + (i / 7 - 0.5) * u(RIFT_LENS) * 1.6;
      s += ashDrift(
        [x, p[1]],
        2,
        [(i / 7 - 0.5) * 0.6, -1],
        0.3 + k * 0.7,
        rnd,
        0.9,
        o.rimmed ?? false,
      );
    }
    for (const fo of foes) {
      const kk = clamp((k - 0.1) / 0.5);
      if (kk > 0 && kk < 1) s += flight(p, fo, kk);
      if (kk >= 1) s += shardIn(fo, p, rnd, { rimmed: o.rimmed });
    }
    return s;
  };

  /**
   * The rift closing at `p` after its burst, or after its 3.1 s with nobody
   * there: the lens narrows back to a hairline over an ash pile. `t` 0 open,
   * 1 shut.
   * @param {Pt} p @param {number} t @param {Rnd} rnd @param {{ rimmed?: boolean }} [o]
   */
  const riftClose = (p, t, rnd, o = {}) => {
    const k = clamp(t);
    return (
      ashPile(at(p, 0, 2), Math.round(4 + 5 * k), rnd, 0.9 * k) +
      rift(p, 1 - k, rnd, { rimmed: o.rimmed, a: 1 - k * 0.3, reach: k < 0.9 })
    );
  };

  // ---- the rage ring --------------------------------------------------------------------------
  /** The ring's radii round the hem, in units, and its four shards' length. */
  const RAGE_RX = 16;
  const RAGE_RY = 6.5;
  const RAGE_SHARD = 4.5;
  /** Where the ring sits under the body centre, in units: the hem. */
  const RAGE_DROP = 6;

  /**
   * The ring's `i`th point of `n` at phase `t` round a bearer at `b`.
   * @param {Pt} b @param {number} i @param {number} n @param {number} t
   */
  const ringPt = (b, i, n, t) => {
    const ang = (i / n) * TAU + t * TAU * 0.25;
    return /** @type {Pt} */ ([
      b[0] + Math.cos(ang) * u(RAGE_RX),
      b[1] + u(RAGE_DROP) + Math.sin(ang) * u(RAGE_RY),
    ]);
  };

  /**
   * Ancestors' Rage worn on an ally at `b`: four short shards circling low
   * round the hem, points out, a dark ash ring under them. `t` turns the
   * ring (the status's life, 0 to 1). `lit` spends the core on each point,
   * the pulse frame only. Nothing rises past the hem.
   * @param {Pt} b @param {number} t @param {Rnd} rnd @param {{ rimmed?: boolean, lit?: boolean, a?: number }} [o]
   */
  const rageRing = (b, t, rnd, o = {}) => {
    const a = o.a ?? 1;
    const c = at(b, 0, -RAGE_DROP);
    let s = `<ellipse cx="${f(c[0])}" cy="${f(c[1] + u(2 * RAGE_DROP))}" rx="${f(u(RAGE_RX))}" ry="${f(u(RAGE_RY))}" fill="none" stroke="${SPIRIT.ashDark}" stroke-width="${f(u(1.2))}" opacity="${f(0.7 * a)}"/>`;
    const n = 4;
    for (let i = 0; i < n; i++) {
      const p = ringPt(b, i, n, t);
      const out = dir(/** @type {Pt} */ ([b[0], b[1] + u(RAGE_DROP)]), p);
      const tip = step(p, out, u(RAGE_SHARD));
      s += line([p, tip], SPIRIT.ashDark, u(2.4), 0.8 * a);
      s += line([p, tip], SPIRIT.ash, u(1.6), 0.95 * a);
      s += line(
        [along(p, tip, 0.5), tip],
        (o.lit ?? false) ? SPIRIT.core : SPIRIT.ashPale,
        u(0.8),
        0.95 * a,
      );
      if (o.lit ?? false) s += disc(tip[0], tip[1], u(1.4), SPIRIT.core, 0.9 * a);
    }
    s += ashDrift(
      [c[0], c[1] + u(2 * RAGE_DROP)],
      2,
      [0, -1],
      0.3,
      rnd,
      0.6 * a,
      o.rimmed ?? false,
    );
    return s;
  };

  /**
   * A pulse of the rage: the ring lit on the bearer at `b`, and board F's
   * shard out of the ring's nearest point into each foe in `foes`. With
   * `joined` (the bearer found in the snapshot), the shard flies flat from
   * the ring; not joined, the land only: a shard standing upright in each
   * foe, no flight and no origin. `k` 0 the ring lit, 1 every shard in.
   * @param {Pt | undefined} b @param {Pt[]} foes @param {number} k @param {Rnd} rnd @param {{ rimmed?: boolean, phase?: number }} [o]
   */
  const ragePulse = (b, foes, k, rnd, o = {}) => {
    const kk = clamp(k);
    let s = "";
    if (b !== undefined) s += rageRing(b, o.phase ?? 0, rnd, { rimmed: o.rimmed, lit: kk < 0.8 });
    for (const fo of foes) {
      if (b === undefined) {
        s += shardIn(fo, /** @type {Pt} */ ([fo[0], fo[1] + u(60)]), rnd, { rimmed: o.rimmed });
        continue;
      }
      const from = step(/** @type {Pt} */ ([b[0], b[1] + u(RAGE_DROP)]), dir(b, fo), u(RAGE_RX));
      const f1 = clamp(kk / 0.6);
      if (f1 < 1) s += flight(from, fo, f1);
      else s += shardIn(fo, from, rnd, { rimmed: o.rimmed });
    }
    return s;
  };

  // ---- the siphon run ------------------------------------------------------------------------
  /**
   * The run of Spirit Siphon: ash on one straight line through the air from
   * the spirit's chest at `sp` to the caster's hand, the first `k` of the
   * way, flakes strung along it, the core point forming at the hand past
   * 0.7. Not board E's drain (that runs on the ground to an ally's feet) and
   * not board F's gather (a full ring, no spirit). Drawn only on `energy`.
   * @param {Pt} sp @param {Pt} c @param {number} k @param {Rnd} rnd @param {{ rimmed?: boolean, a?: number }} [o]
   */
  const siphonRun = (sp, c, k, rnd, o = {}) => {
    const a = o.a ?? 1;
    const kk = clamp(k);
    const from = chest(sp);
    const h = castHand(c, dir(c, sp));
    const head = along(from, h, kk);
    let s = line([from, head], SPIRIT.ash, u(0.8), 0.5 * a);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const t = kk - (i / n) * 0.45;
      if (t <= 0) continue;
      const p = along(from, h, t);
      s += flake(
        /** @type {Pt} */ ([p[0] + (rnd() - 0.5) * u(2), p[1] + (rnd() - 0.5) * u(2)]),
        u(1.5 + (i === 0 ? 0.5 : 0)),
        rnd,
        0.9 * a,
        o.rimmed ?? false,
      );
    }
    if (kk > 0.7) {
      const g = (kk - 0.7) / 0.3;
      s += disc(h[0], h[1], u(CAST_CORE) * g, SPIRIT.core, 0.45 * a);
      s += disc(h[0], h[1], u(1.5) * g, SPIRIT.core, 0.95 * a);
    }
    return s;
  };

  /**
   * Spirit Siphon whole: board D's take at the spirit's feet (keyed on
   * `energyLost`), and the run to the caster's hand only when `gained`
   * (keyed on `energy`). `t` 0 the hit, 1 the arrival.
   * @param {Pt} sp @param {Pt} c @param {number} t @param {Rnd} rnd @param {{ rimmed?: boolean, gained?: boolean }} [o]
   */
  const siphon = (sp, c, t, rnd, o = {}) =>
    take(sp, clamp(t / 0.6), rnd, o.rimmed ?? false) +
    ((o.gained ?? true)
      ? siphonRun(sp, c, clamp((t - 0.15) / 0.85), rnd, { rimmed: o.rimmed })
      : "");

  // ---- the others, to read apart ------------------------------------------------------------

  /** A Monk's ray as the Smiting board draws it: a white-gold shaft from above onto the foe, bright at the foot. @param {Pt} t @param {number} [k] */
  const holyRay = (t, k = 1) => {
    const steps = /** @type {Array<[number, string, number]>} */ ([
      [9, "#a87a2a", 0.5],
      [7, "#e8c060", 0.8],
      [4.5, "#ffe9b0", 0.9],
      [2, "#fffaf0", 1],
    ]);
    let s = "";
    const top = /** @type {Pt} */ ([t[0], t[1] - u(70)]);
    for (const [w, col, al] of steps) {
      s += line([top, at(t, 0, -2)], col, u(w) * (0.3 + 0.7 * k), al * 0.85);
    }
    s += `<ellipse cx="${f(t[0])}" cy="${f(t[1] + u(2))}" rx="${f(u(10))}" ry="${f(u(4))}" fill="#ffe9b0" opacity="0.6"/>`;
    s += disc(t[0], t[1] - u(2), u(3.5), "#fffaf0", 0.95);
    return s;
  };

  /** An Earth eruption as the Earth areas board draws it: granite rock and ochre dust thrown up from the ground. @param {Pt} p @param {Rnd} rnd */
  const eruption = (p, rnd) => {
    let s = `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(u(30))}" ry="${f(u(13))}" fill="#c98d3c" opacity="0.35"/>`;
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * TAU;
      const r = u(6 + rnd() * 18);
      const c = /** @type {Pt} */ ([
        p[0] + Math.cos(ang) * r,
        p[1] + Math.sin(ang) * r * 0.45 - u(4 + rnd() * 10),
      ]);
      const sz = u(2.4 + rnd() * 2.4);
      s += poly(
        [
          [c[0] - sz, c[1] + sz * 0.6],
          [c[0] - sz * 0.3, c[1] - sz],
          [c[0] + sz * 0.9, c[1] - sz * 0.4],
          [c[0] + sz * 0.6, c[1] + sz * 0.8],
        ],
        "#8e877a",
        1,
        `stroke="#1f1c18" stroke-width="${f(u(0.6))}"`,
      );
      s += disc(c[0] + sz * 0.2, c[1] + sz * 1.6, u(2.2), "#d9b27a", 0.6);
    }
    return s;
  };

  /** A Mesmer's drain as the Arcane drains board draws it: a straight double hairline of pink glass from a foe's head to the caster's hand, lilac motes on it. @param {Pt} foe @param {Pt} c @param {number} k */
  const mesmerDrain = (foe, c, k) => {
    const src = at(foe, 0, -24);
    const h = castHand(c, dir(c, foe));
    const side = perp(dir(src, h));
    let s = "";
    for (const sx of [-1, 1]) {
      const o = u(1.1) * sx;
      s += line([step(src, side, o), step(h, side, o)], "#ff8fd4", u(0.6), 0.6);
    }
    for (let i = 0; i < 4; i++) {
      const t = clamp(k - i * 0.13);
      if (t <= 0) continue;
      const p = along(src, h, t);
      s += disc(p[0], p[1], u(2.4), "#e6c8ff", 0.9);
      s += disc(p[0], p[1], u(1), "#f7ecff", 1);
    }
    return s;
  };

  /** Air's Blinding Flash as the Air statuses board draws it: a pale violet-white flash ring at the foe's eyes with a jagged spark. @param {Pt} t @param {Rnd} rnd */
  const blindingFlash = (t, rnd) => {
    const e = /** @type {Pt} */ ([t[0], t[1] - u(BODY) * 0.35]);
    let s = disc(e[0], e[1], u(9), "#a77bff", 0.3);
    s += disc(e[0], e[1], u(5), "#e9e2ff", 0.7);
    s += disc(e[0], e[1], u(2), "#ffffff", 1);
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * TAU;
      const r = u(i % 2 === 0 ? 11 : 5) * (0.8 + rnd() * 0.4);
      pts.push([e[0] + Math.cos(ang) * r, e[1] + Math.sin(ang) * r]);
    }
    s += poly(pts, "#e9e2ff", 0.6);
    return s;
  };

  /** Where the shard's tail would rise for a shard thrown from straight above a body at `t`, in units over the centre. */
  const SHARD_TAIL_RISE = BODY * 0.45 - SHARD_DROP + 9 + 1.35;

  return {
    ...V,
    RIFT_R,
    RIFT_LENS,
    RELEASE_LEN,
    RELEASE_W,
    RELEASE_CEIL,
    RAGE_RX,
    RAGE_RY,
    RAGE_SHARD,
    RAGE_DROP,
    SHARD_TAIL_RISE,
    releaseEnd,
    release,
    handStrike,
    lensPts,
    riftReach,
    rift,
    riftBurst,
    riftClose,
    ringPt,
    rageRing,
    ragePulse,
    siphonRun,
    siphon,
    holyRay,
    eruption,
    mesmerDrain,
    blindingFlash,
  };
};
