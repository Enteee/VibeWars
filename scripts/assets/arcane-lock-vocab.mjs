// The Arcane marks of a skill taken away: Mesmer slice 3 of #5273, the
// Domination Magic interrupts, disables, signets, Chaos Storm and Hex
// Breaker, built on the Arcane vocabulary of `arcane-study-vocab.mjs`
// (#5350's pane, thread, snap, shards, motes, seal, echo) and the hex board's
// `arcane-status-vocab.mjs` (the pane hung at the hex slot, the flash).
//
// The hex board hangs a pane beside the head, on the body's right: a shard
// of mirror in the mind. This board puts glass over the hand, on the body's
// left: a skill the body cannot use.
//   the lock      a disabled skill: a square grey pane at the hand slot with
//                 the snap frozen pink on it (the interrupt that put it
//                 there). Square and upright, never leaning: a lean is a hex.
//                 One lock per skill; a fan of smaller locks behind it is the
//                 skill's whole attribute (Power Block).
//   the shutter   every skill: one wide grey pane across the hand slot
//                 (Blackout on both bodies, Psychic Distraction's own bar,
//                 with a gold notch for the elite it leaves free).
//   ticks         plum notches on a lock's top edge, one per signet on the
//                 caster's bar (Signet of Distraction's duration).
//   the borrowed  a stolen skill: a clear pane with the foe's team dot at the
//                 caster's hand slot. It travels there on the thread: a pane
//                 moving toward the caster is a skill received, as motes
//                 moving toward the caster are energy received.
//   the band      Hex Breaker, the first stance any board draws: a glass hoop
//                 over the shoulders in the stance band r+0.5..r+2. The hex
//                 that meets it shatters outward (a trigger shatters inward)
//                 and the hex's caster takes the spark.
//   the storm     Chaos Storm, the first Arcane ground: a lilac ellipse the
//                 size of adjacent with six small panes standing in the air
//                 over it; a pulse flashes them, sparks every foe inside and
//                 lifts one mote off each head.
// Grey is the colour of a skill that is gone, as Unnatural Signet's seal
// already is; the pink on a lock is the only pink that stays. A lock ends by
// clearing: the grey thins to glass and a glint goes, no shards, no dust: it
// was never a hex, nothing was on the foe.
import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { arcaneStatusVocab } from "./arcane-status-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {{ k?: number, a?: number, t?: number, fan?: number, ticks?: number, elite?: boolean, lit?: boolean, plain?: boolean, rnd?: Rnd }} LockOpts */

export const arcaneLockVocab = (/** @type {number} */ S) => {
  const K = arcaneStatusVocab(S);
  const { u, BODY, TAU, ARCANE, GOLD, hand, head, feet, thread, flashAt } = K;
  const R = BODY * S;
  const GREY = ARCANE.weary;
  const GREY_EDGE = "#4a4650";
  const GREY_DEEP = "#5a5660";
  const LOCK = 4.4;
  const SHUTTER_W = 8.4;

  /** The hand slot: beside the body on its left, at hand height, inside r+6. @param {Pt} b */
  const handSlot = (b) => /** @type {Pt} */ ([b[0] - R * 0.82, b[1] + R * 0.1]);

  /** An upright rectangle round `c`. @param {Pt} c @param {number} w @param {number} h @param {number} [s] */
  const rect = (c, w, h, s = 1) =>
    /** @type {Pt[]} */ ([
      [c[0] - (w * s) / 2, c[1] - (h * s) / 2],
      [c[0] + (w * s) / 2, c[1] - (h * s) / 2],
      [c[0] + (w * s) / 2, c[1] + (h * s) / 2],
      [c[0] - (w * s) / 2, c[1] + (h * s) / 2],
    ]);

  /**
   * A grey pane `w` × `h` units at `c`: the glass of a skill that is gone.
   * `t` is the life left, 1 fresh, 0 clearing: the grey thins toward glass as
   * it runs out. `k` is the forming beat, 0 a sliver, 1 whole.
   * @param {Pt} c @param {number} w @param {number} h @param {number} [k] @param {number} [t] @param {number} [a]
   */
  const greyPane = (c, w, h, k = 1, t = 1, a = 1) => {
    const on = Math.min(k, 1);
    const sc = 0.3 + 0.7 * on;
    const W = u(w),
      H = u(h);
    const grey = 0.3 + 0.55 * t;
    let s = poly(rect(c, W, H, sc), GREY, grey * a);
    s += poly(rect(c, W, H, sc), ARCANE.pane, 0.25 * (1 - t) * a);
    s += poly(
      rect(c, W, H, sc),
      "none",
      0,
      ` stroke="${GREY_EDGE}" stroke-width="${f(u(1.6))}" stroke-opacity="${f(0.9 * a)}" stroke-linejoin="round"`,
    );
    s += poly(
      rect(c, W, H, sc * 0.78),
      "none",
      0,
      ` stroke="${GREY_DEEP}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(0.7 * a)}" stroke-linejoin="round"`,
    );
    // the highlight: a short glass bar along the upper left, dimmer than a hex pane's
    const q = rect(c, W, H, sc * 0.55);
    s += line(
      [
        [q[0][0], q[0][1] - u(0.3)],
        [q[0][0] + (q[1][0] - q[0][0]) * 0.5, q[0][1] - u(0.3)],
      ],
      ARCANE.glass,
      u(1.3),
      (0.5 + 0.4 * (1 - t)) * a,
    );
    return s;
  };

  /** The snap frozen on a lock: two pink hairlines crossed in the glass. @param {Pt} c @param {number} r @param {number} a */
  const frozenSnap = (c, r, a) => {
    let s = "";
    for (const [sx, sy] of [
      [1, 1],
      [1, -1],
    ]) {
      const p0 = /** @type {Pt} */ ([c[0] - r * sx, c[1] - r * sy]),
        p1 = /** @type {Pt} */ ([c[0] + r * sx, c[1] + r * sy]);
      s += line([p0, p1], ARCANE.plum, u(1.4), 0.8 * a);
      s += line([p0, p1], ARCANE.pink, u(0.6), 0.95 * a);
    }
    return s;
  };

  /** Gold on a rectangle's edge: the elite's first second. @param {Pt} c @param {number} w @param {number} h @param {number} s @param {number} a */
  const goldEdge = (c, w, h, s, a) =>
    poly(
      rect(c, u(w), u(h), s * 1.14),
      "none",
      0,
      ` stroke="${GOLD}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(0.8 * a)}" stroke-linejoin="round"`,
    );

  /**
   * The lock: a disabled skill, worn at the hand slot. `fan` smaller locks
   * behind it are the rest of its attribute; `ticks` are plum notches along
   * the top edge, one per signet on the caster's bar; `elite` is the gold
   * edge; `lit` is the forming flash; `plain` leaves the snap out (nothing
   * was interrupted: the thieveries).
   * @param {Pt} b @param {LockOpts} [o]
   */
  const lock = (b, o = {}) => {
    const {
      k = 1,
      a = 1,
      t = 1,
      fan = 0,
      ticks = 0,
      elite = false,
      lit = false,
      plain = false,
    } = o;
    const c = handSlot(b);
    const on = Math.min(k, 1);
    const sc = 0.3 + 0.7 * on;
    let s = lit ? flashAt(c, 3.4, 0.55 * a) : "";
    for (let i = fan; i >= 1; i--) {
      const p = /** @type {Pt} */ ([c[0] - u(1.9) * i, c[1] - u(2.1) * i]);
      s += greyPane(p, LOCK * 0.8, LOCK * 0.8, k, t, a * (0.9 - 0.15 * i));
    }
    s += greyPane(c, LOCK, LOCK, k, t, a);
    if (elite) s += goldEdge(c, LOCK, LOCK, sc, a);
    if (!plain) s += frozenSnap(c, u(LOCK) * sc * 0.3, a * on * (0.45 + 0.55 * t));
    for (let i = 0; i < ticks; i++) {
      const x = c[0] - (u(LOCK) * sc) / 2 + ((i + 0.5) / ticks) * u(LOCK) * sc;
      const y = c[1] - (u(LOCK) * sc) / 2;
      s += line(
        [
          [x, y - u(1.3)],
          [x, y + u(0.4)],
        ],
        ARCANE.plum,
        u(1.4),
        0.9 * a * on,
      );
      s += line(
        [
          [x, y - u(1.1)],
          [x, y + u(0.2)],
        ],
        ARCANE.glass,
        u(0.55),
        0.95 * a * on,
      );
    }

    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * The shutter: every skill shut, one wide grey pane across the hand slot.
   * `notch` cuts a clear gold-edged gap in it: the one skill left free.
   * @param {Pt} b @param {{ k?: number, a?: number, t?: number, notch?: boolean, lit?: boolean }} [o]
   */
  const shutter = (b, o = {}) => {
    const { k = 1, a = 1, t = 1, notch = false, lit = false } = o;
    const c = handSlot(b);
    const on = Math.min(k, 1);
    const sc = 0.3 + 0.7 * on;
    let s = lit ? flashAt(c, 4.2, 0.5 * a) : "";
    s += greyPane(c, SHUTTER_W, LOCK, k, t, a);
    // three slats: the bar's skills, all shut
    for (const dx of [-0.25, 0, 0.25]) {
      const x = c[0] + u(SHUTTER_W) * sc * dx;
      s += line(
        [
          [x, c[1] - u(LOCK) * sc * 0.3],
          [x, c[1] + u(LOCK) * sc * 0.3],
        ],
        GREY_DEEP,
        u(0.8),
        0.8 * a * on,
      );
    }
    if (notch) {
      const n = /** @type {Pt} */ ([c[0] + u(SHUTTER_W) * sc * 0.36, c[1]]);
      s += poly(rect(n, u(1.6) * sc, u(LOCK) * sc * 0.8), ARCANE.pane, 0.75 * a);
      s += poly(
        rect(n, u(1.6) * sc, u(LOCK) * sc * 0.8),
        "none",
        0,
        ` stroke="${GOLD}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(0.9 * a)}"`,
      );
    }

    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * A clear pane with a team dot: the stolen skill itself, wherever it is.
   * @param {Pt} c @param {number} k @param {number} t @param {number} a @param {string} team @param {boolean} [elite]
   */
  const clearPane = (c, k, t, a, team, elite = false) => {
    const on = Math.min(k, 1);
    const sc = 0.3 + 0.7 * on;
    const W = u(LOCK);
    let s = poly(rect(c, W, W, sc), ARCANE.pane, (0.18 + 0.17 * t) * a);
    s += poly(
      rect(c, W, W, sc),
      "none",
      0,
      ` stroke="${ARCANE.plum}" stroke-width="${f(u(1.6))}" stroke-opacity="${f(0.9 * a)}" stroke-linejoin="round"`,
    );
    s += poly(
      rect(c, W, W, sc * 0.78),
      "none",
      0,
      ` stroke="${ARCANE.violet}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(0.7 * a)}" stroke-linejoin="round"`,
    );
    const q = rect(c, W, W, sc * 0.55);
    s += line(
      [
        [q[0][0], q[0][1] - u(0.3)],
        [q[0][0] + (q[1][0] - q[0][0]) * 0.5, q[0][1] - u(0.3)],
      ],
      ARCANE.glass,
      u(1.3),
      0.9 * a,
    );
    s += disc(c[0], c[1], u(1.15) * sc, ARCANE.plum, 0.9 * a * on);
    s += disc(c[0], c[1], u(0.7) * sc, team, 0.95 * a * on);
    if (elite) s += goldEdge(c, LOCK, LOCK, sc, a);
    return s;
  };

  /**
   * The borrowed pane: a stolen skill held at the caster's hand slot, clear
   * glass with the foe's team dot in it. `t` is the life left.
   * @param {Pt} b @param {string} team @param {{ k?: number, a?: number, t?: number, elite?: boolean }} [o]
   */
  const borrowed = (b, team, o = {}) => {
    const { k = 1, a = 1, t = 1, elite = false } = o;
    const c = handSlot(b);
    return /** @type {Mark} */ ({ under: "", over: clearPane(c, k, t, a, team, elite) });
  };

  /**
   * The copy on its way: the thread from the foe's hand slot to the caster's,
   * and the clear pane `k` of the way along it, small while it travels.
   * @param {Pt} foe @param {Pt} caster @param {string} team the foe's colour
   * @param {number} [k] @param {number} [a]
   */
  const copyTravel = (foe, caster, team, k = 0.5, a = 1) => {
    const from = handSlot(foe),
      to = handSlot(caster);
    let s = thread(from, to, 0.8 * a);
    const p = /** @type {Pt} */ ([
      from[0] + (to[0] - from[0]) * k,
      from[1] + (to[1] - from[1]) * k - u(6) * Math.sin(k * Math.PI),
    ]);
    s += clearPane(p, 1, 1, a, team);
    return s;
  };

  /**
   * A lock clearing: the glass glint going out, the grey already gone. `k`
   * 0..1 is the beat. @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const clear = (b, k = 0.5, a = 1) => {
    const c = handSlot(b);
    let s = greyPane(c, LOCK, LOCK, 1, 0, a * (1 - k));
    s += flashAt(c, 3.2 * (1 + k), 0.85 * a * (1 - k));
    return s;
  };

  /**
   * The band: Hex Breaker's stance, a glass hoop over the shoulders in the
   * stance band r+0.5..r+2. `k` is the forming beat, `lit` the break's flare.
   * @param {Pt} b @param {{ k?: number, a?: number, t?: number, lit?: boolean }} [o]
   */
  const band = (b, o = {}) => {
    const { k = 1, a = 1, t = 1, lit = false } = o;
    const r = R + u(1.25);
    const span = (TAU / 3) * Math.min(k, 1); // 120 degrees over the shoulders, growing from the top
    const a0 = -TAU / 4 - span / 2,
      a1 = -TAU / 4 + span / 2;
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 14; i++) {
      const th = a0 + ((a1 - a0) * i) / 14;
      pts.push([b[0] + Math.cos(th) * r, b[1] + Math.sin(th) * r]);
    }
    let s = line(pts, ARCANE.plum, u(1.5) + u(0.7), 0.9 * a);
    s += line(pts, lit ? ARCANE.pink : ARCANE.pane, u(1.5), (0.7 + 0.3 * t) * a);
    s += line(pts.slice(3, 12), ARCANE.glass, u(0.7), (lit ? 0.6 : 0.9) * a);
    // two small beads at the ends: the hoop's clasps
    for (const p of [pts[0], pts[14]]) s += disc(p[0], p[1], u(1.0), ARCANE.plum, 0.9 * a);
    for (const p of [pts[0], pts[14]]) s += disc(p[0], p[1], u(0.55), ARCANE.glass, 0.9 * a);
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /** Shards flying out of `p`, the strikes' shape, but thrown away from the body's centre. @param {Pt} p @param {number} r @param {number} n @param {Rnd} rnd @param {number} k @param {number} a */
  const shardsFrom = (p, r, n, rnd, k, a) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const th = -TAU / 4 + (i / n - 0.5) * TAU * 0.6 + (rnd() - 0.5) * 0.4;
      const d = u(r) * (0.6 + rnd() * 0.5) * k;
      const fall = u(r) * 0.5 * Math.max(0, k - 0.6) ** 2;
      const c = /** @type {Pt} */ ([p[0] + Math.cos(th) * d, p[1] + Math.sin(th) * d + fall]);
      const len = u(3.5 + rnd() * 4) * (1.1 - 0.3 * Math.min(k, 1.5)),
        wid = len * 0.42;
      const spin = th + (rnd() - 0.5) * 1.2 + k * 0.4;
      const ax = Math.cos(spin),
        ay = Math.sin(spin);
      const tip = /** @type {Pt} */ ([c[0] + ax * len, c[1] + ay * len]);
      const l = /** @type {Pt} */ ([c[0] - ay * wid, c[1] + ax * wid]);
      const rr = /** @type {Pt} */ ([c[0] + ay * wid, c[1] - ax * wid]);
      const al = a * Math.max(0, 1.3 - k * 0.6);
      s += poly([tip, l, rr], ARCANE.plum, 0.85 * al);
      s += poly(
        [
          tip,
          [l[0] * 0.75 + c[0] * 0.25, l[1] * 0.75 + c[1] * 0.25],
          [rr[0] * 0.75 + c[0] * 0.25, rr[1] * 0.75 + c[1] * 0.25],
        ],
        ARCANE.pane,
        0.9 * al,
      );
      if (i % 3 === 0) s += line([c, tip], ARCANE.pink, u(0.5), 0.9 * al);
    }
    return s;
  };

  /**
   * The break: a hex pane forming at the slot meets the band and shatters
   * outward, away from the head; the band flares pink. `k` is the beat.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const breakOut = (b, rnd, k = 1, a = 1) => {
    const sl = K.slot(b);
    const out = /** @type {Pt} */ ([sl[0] + u(3), sl[1] - u(2)]);
    let s = flashAt(sl, 5, a * Math.max(0, 1.2 - k));
    s += K.pane(sl, 5.2, 7.2, 0.6, a * Math.max(0, 0.9 - k), 0.25, rnd);
    s += shardsFrom(out, 18, 9, rnd, k, a);
    return s;
  };

  /**
   * The storm's ground: a lilac ellipse the size of adjacent round `c`, plum
   * rim; `rim` adds the lit glass rim the dark floors need (#5289). `k` is
   * the forming beat, `a` the alpha.
   * @param {Pt} c @param {{ k?: number, a?: number, rim?: boolean, pulse?: number }} [o]
   */
  const stormGround = (c, o = {}) => {
    const { k = 1, a = 1, rim = false, pulse = 0 } = o;
    const rx = u(40) * Math.min(k, 1),
      ry = rx * 0.5;
    let s = `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${ARCANE.pane}" fill-opacity="${f(0.14 * a)}"/>`;
    s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="none" stroke="${ARCANE.plum}" stroke-width="${f(u(1.3))}" stroke-opacity="${f(0.75 * a)}"/>`;
    if (rim)
      s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx + u(1.1))}" ry="${f(ry + u(0.6))}" fill="none" stroke="${ARCANE.glass}" stroke-width="${f(u(0.9))}" stroke-opacity="${f(0.45 * a)}"/>`;
    if (pulse > 0)
      s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(rx * (0.4 + 0.6 * pulse))}" ry="${f(ry * (0.4 + 0.6 * pulse))}" fill="none" stroke="${ARCANE.pink}" stroke-width="${f(u(1.1))}" stroke-opacity="${f(0.9 * (1 - pulse) * a)}"/>`;
    return s;
  };

  /**
   * The storm's air: six small panes standing in the air over the ground
   * ellipse, drifting round it by `phase`; `pulse` 0..1 flashes them.
   * @param {Pt} c @param {Rnd} rnd @param {{ k?: number, a?: number, phase?: number, pulse?: number }} [o]
   */
  const stormAir = (c, rnd, o = {}) => {
    const { k = 1, a = 1, phase = 0, pulse = 0 } = o;
    let s = "";
    const rx = u(40) * 0.72,
      ry = rx * 0.5;
    for (let i = 0; i < 6; i++) {
      const th = (i / 6) * TAU + phase + (rnd() - 0.5) * 0.3;
      const h = u(7 + (4 * ((i * 7) % 3)) / 2) + u(2) * Math.sin(phase * 3 + i);
      const p = /** @type {Pt} */ ([c[0] + Math.cos(th) * rx, c[1] + Math.sin(th) * ry - h]);
      const depth = 0.7 + (0.3 * (Math.sin(th) + 1)) / 2; // the far ones a touch fainter
      s += K.pane(p, 3.0, 4.2, Math.min(k, 1), a * depth * 0.95, 0.3, rnd);
      if (pulse > 0) s += flashAt(p, 2.6 * (0.6 + pulse), 0.7 * (1 - pulse) * a);
    }
    return s;
  };

  /**
   * One pulse on a foe inside the storm: a pink spark at the head and one
   * mote off it. @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const stormHit = (b, rnd, k = 1, a = 1) =>
    K.spark(head(b), 3.2 * k, a) + K.motes(head(b), 1, rnd, k, 1, a);

  /** The storm's aftermath: the lilac dust settling where it stood. @param {Pt} c @param {Rnd} rnd @param {number} [a] */
  const stormDust = (c, rnd, a = 1) => K.dust(c, 24, rnd, 0.8 * a);

  /** The grey touch: Blackout's hand on the foe, a grey flash between the two bodies. @param {Pt} c @param {Pt} t @param {number} [a] */
  const touch = (c, t, a = 1) => {
    const h = hand(c, t);
    let s = disc(h[0], h[1], u(4.5), GREY, 0.45 * a);
    s += disc(h[0], h[1], u(2.4), ARCANE.glass, 0.8 * a);
    s += `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="${f(u(5.5))}" fill="none" stroke="${GREY_EDGE}" stroke-width="${f(u(0.9))}" stroke-opacity="${f(0.8 * a)}"/>`;
    return s;
  };

  /** A spark at the hex's own caster: Hex Breaker's 39 damage, drawn at the far body. @param {Pt} b @param {number} [a] */
  const punish = (b, a = 1) => K.spark(head(b), 4, a);

  return {
    u,
    BODY,
    HEAD: K.HEAD,
    TAU,
    ARCANE,
    GOLD,
    TRAIN: K.TRAIN,
    HALL: K.HALL,
    WET_SAND: K.WET_SAND,
    HEAVENLY: K.HEAVENLY,
    hand,
    head,
    slot: K.slot,
    pane: K.pane,
    mark: K.mark,
    casting: K.casting,
    snap: K.snap,
    handRing: K.handRing,
    thread,
    flashAt,
    echo: K.echo,
    eliteSigil: K.eliteSigil,
    seal: K.seal,
    swing: K.swing,
    drain: K.drain,
    motes: K.motes,
    spark: K.spark,
    dust: K.dust,
    fallen: K.fallen,
    R,
    GREY,
    GREY_EDGE,
    handSlot,
    greyPane,
    lock,
    shutter,
    borrowed,
    clearPane,
    copyTravel,
    clear,
    band,
    breakOut,
    stormGround,
    stormAir,
    stormHit,
    stormDust,
    touch,
    punish,
    feet,
  };
};
