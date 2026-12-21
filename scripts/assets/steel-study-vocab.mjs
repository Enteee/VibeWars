// The Steel vocabulary: the Warrior family's shapes for the #5273 study
// boards, first drawn for Strength board A (#5441, the blows). Steel is the
// weapon meeting the body: everything happens on the line of the swing, at
// chest height, between the two bodies, and on the floor under the foe where
// the weight lands. There is no projectile and no travel; the beat before
// the blow is the wind-up the renderer already poses (weapon-pose.ts), and
// the art is the blow itself. Later Strength, Axe, Hammer, Swordsmanship and
// Tactics boards chain on this file.
//
// What Steel stays apart from: Arcane's snap is white slivers at the head
// over a glow; Steel's parry is two blades crossing at the hand. Holy strikes
// down from above onto the feet; Steel's weight is a stamp on the floor
// behind the foe, never a light from above. Fire and Earth come up out of
// the ground; the stamp is flat, two-toned and still. Stances draw in the
// renderer's pale steel ring (skill-colours.ts STEEL): Shield Bash's shield
// is a kite at the off-hand, not a ring, so a stance and a shield never
// read as one.

import { C, body, disc, f, line, poly } from "./skill-signature-study-lib.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

export const steelVocab = (/** @type {number} */ S) => {
  const u = (/** @type {number} */ n) => n * S;
  const BODY = 14;
  const TAU = Math.PI * 2;

  // The Steel palette. `edge` is the lit edge of every blade and arc,
  // `steel` the blade's body, `iron` the dark outline every shape keeps so
  // it reads on pale floors and the core of the weight stamp, `ironDark` the
  // stamp's shadow. `gold` is the renderer's attack star (body-impacts.ts),
  // kept under the bite as the "it was a skill" tick, not repainted.
  // `brass` is the Warrior's profession colour, used only for the elite's
  // hairline and the shield boss. The rest are the renderer's own cues,
  // drawn here so the family is shown sitting on top of them.
  const STEEL = {
    edge: "#eef3f9",
    steel: "#c4ccd6",
    iron: "#4a4e58",
    ironDark: "#262a31",
    gold: "#ffd23d",
    brass: "#e3b341",
    eliteGold: "#d4a72c",
    foeSteel: "#8b8f96",
    spark: "#fff6d6",
    wound: "#c4242f",
    stain: "#7a1018",
    dazed: "#fff3b0",
    energy: "#79c0ff",
    enchantBrass: "#e8c27a",
    stance: "#dfe7f1",
    cracked: "#f4f8ff",
    motion: "#9aa3ad",
  };

  // The two darkest shipped floors (#5287 board) and the three palest: the
  // snow ground, the coast's wet sand and the heavenly act tone. Pale steel on
  // snow is this family's risk; the iron outline and the two-toned stamp are
  // the answer.
  const TRAIN = { fill: "#353926", dark: "#2b3020", light: "#444c35" };
  const HALL = { fill: "#3a3834", dark: "#33312d", light: "#403e39" };
  const SNOW = { fill: "#7d8a8e", dark: "#6f7b7f", light: "#8a979b" };
  const WET_SAND = { fill: "#878472", dark: "#787564", light: "#959281" };
  const HEAVENLY = { fill: "#e8dfc8", dark: "#d8ceb4", light: "#f2ead6" };

  // ---- geometry ------------------------------------------------------------------

  /** @param {Pt} a @param {Pt} b @param {number} t */
  const lerp = (a, b, t) =>
    /** @type {Pt} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  /** The unit vector from `a` toward `b`. @param {Pt} a @param {Pt} b */
  const dir = (a, b) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.hypot(dx, dy) || 1;
    return /** @type {Pt} */ ([dx / d, dy / d]);
  };
  /** @param {Pt} v @param {number} a */
  const rot = (v, a) =>
    /** @type {Pt} */ ([
      v[0] * Math.cos(a) - v[1] * Math.sin(a),
      v[0] * Math.sin(a) + v[1] * Math.cos(a),
    ]);
  /** @param {Pt} p @param {Pt} v @param {number} k */
  const add = (p, v, k) => /** @type {Pt} */ ([p[0] + v[0] * k, p[1] + v[1] * k]);
  /** The angle of `v`. @param {Pt} v */
  const ang = (v) => Math.atan2(v[1], v[0]);
  /** A point on the circle round `c`. @param {Pt} c @param {number} r @param {number} a */
  const on = (c, r, a) => /** @type {Pt} */ ([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]);

  // ---- the body's points -------------------------------------------------------

  /** The weapon hand: on the rim, a quarter turn right of the line to `t`. @param {Pt} c @param {Pt} t */
  const hand = (c, t) => add(c, rot(dir(c, t), 0.55), u(BODY + 1));
  /** The off hand, the shield side. @param {Pt} c @param {Pt} t */
  const offHand = (c, t) => add(c, rot(dir(c, t), -0.75), u(BODY + 1));
  /** The chest point the blow lands on: the near rim, a little up. @param {Pt} t @param {Pt} c */
  const chest = (t, c) => add(add(t, dir(t, c), u(BODY - 3)), [0, -1], u(3));
  /** Head height on the body: where Arcane lives and Headbutt alone goes. @param {Pt} t */
  const head = (t) => /** @type {Pt} */ ([t[0], t[1] - u(10)]);

  // ---- the weapon ----------------------------------------------------------------

  /**
   * The weapon in the hand, as weapon-pose.ts poses it: `wind` is the
   * wind-up (held back and up), `strike` the blade out past the foe,
   * `rest` the diagonal hold. A sword: a steel line with an iron outline,
   * a cross-guard and a pommel. `dim` draws a foe's weapon in the dimmer
   * steel. @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose
   */
  const weapon = (c, t, pose, dim = false) => {
    const h = hand(c, t);
    const d = dir(c, t);
    const a = pose === "wind" ? rot(d, -2.2) : pose === "strike" ? rot(d, -0.42) : rot(d, -1.0);
    const L = u(17);
    const tip = add(h, a, L);
    const guard = add(h, a, u(3));
    const side = rot(a, Math.PI / 2);
    const blade = dim ? STEEL.foeSteel : STEEL.steel;
    return (
      line([h, tip], STEEL.iron, u(3.2), 1) +
      line([h, tip], blade, u(1.8), 1) +
      line([add(guard, side, u(2.6)), add(guard, side, -u(2.6))], STEEL.iron, u(1.6), 1) +
      (dim ? "" : line([add(guard, a, u(1)), add(tip, a, -u(2))], STEEL.edge, u(0.5), 0.9)) +
      disc(h[0], h[1], u(1.6), STEEL.iron, 1)
    );
  };

  // ---- the blow ------------------------------------------------------------------

  /**
   * The edge: the swing, drawn once at the blow. A translucent steel fan
   * from the caster's shoulder sweeping over the foe, its outer arc the
   * lit leading edge: that arc is "the edge" at game zoom, the fan is what
   * connects it to the body that swung. The heel is the hand side, the tip
   * where the blade stops. `low` squashes the fan flat at the feet, the
   * sweep that takes the legs, sloping down heel to tip (Griffon's dives)
   * or, with `rise`, up (Leviathan's rises); `short` is the quick blow;
   * `elite` runs a gold hairline just inside the edge; `stop` ends the fan
   * early, the blow caught. @param {Pt} c @param {Pt} t
   * @param {{ low?: boolean, rise?: boolean, short?: boolean, elite?: boolean, stop?: number }} [o]
   */
  const edge = (c, t, o = {}) => {
    const d = dir(c, t);
    const R1 = Math.hypot(t[0] - c[0], t[1] - c[1]) + u(BODY) * 0.7;
    const R0 = u(BODY + 2);
    const a0 = ang(d);
    const heel = a0 + (o.short ? 0.5 : 0.8);
    const tip = a0 - (o.short ? 0.25 : 0.42) * (o.stop ?? 1);
    const n = 16;
    const squash = o.low ? 0.45 : 1;
    const lift = o.low ? u(8) : 0;
    /** @param {number} r @param {number} k */
    const at = (r, k) => {
      const a = heel + (tip - heel) * k;
      const slope = o.low ? (o.rise ? -1 : 1) * u(7) * (k - 0.5) : 0;
      return /** @type {Pt} */ ([
        c[0] + Math.cos(a) * r,
        c[1] + Math.sin(a) * r * squash + lift + slope * (r / R1),
      ]);
    };
    const outer = /** @type {Pt[]} */ ([]);
    const inner = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      outer.push(at(R1, i / n));
      inner.push(at(R0, i / n));
    }
    const fan = [...inner, ...outer.slice().reverse()];
    const hair = outer.map((p) => add(p, dir(c, p), -u(2.6)));
    return (
      poly(
        fan,
        STEEL.steel,
        0.22,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}" stroke-opacity="0.7" stroke-linejoin="round"`,
      ) +
      line(outer, STEEL.iron, u(4.2), 0.95) +
      line(outer, STEEL.steel, u(2.6), 1) +
      line(outer.slice(0, n), STEEL.edge, u(1.1), 1) +
      (o.elite ? line(hair.slice(1, n), STEEL.eliteGold, u(0.7), 1) : "")
    );
  };

  /**
   * The bite: where the edge meets the body. The renderer's gold attack
   * star first (body-impacts.ts draws it on every attack-skill hit; the
   * family keeps it as the "skill" tick), then a lit chevron pointing the
   * way the blow went and an iron dot at its point. `k` scales it.
   * @param {Pt} t @param {Pt} c
   */
  const bite = (t, c, k = 1, at = chest(t, c)) => {
    const d = dir(c, t);
    const side = rot(d, Math.PI / 2);
    const tipP = add(at, d, u(2) * k);
    const l1 = add(add(tipP, d, -u(5) * k), side, u(4) * k);
    const l2 = add(add(tipP, d, -u(5) * k), side, -u(4) * k);
    return (
      star(at, u(4.5) * k, STEEL.gold, 0.9) +
      line([l1, tipP, l2], STEEL.iron, u(3.2) * k, 1) +
      line([l1, tipP, l2], STEEL.edge, u(1.5) * k, 1) +
      disc(tipP[0], tipP[1], u(1.2) * k, STEEL.ironDark, 1)
    );
  };

  /** A four-point star. @param {Pt} p @param {number} r @param {string} fill */
  const star = (p, r, fill, a = 1, points = 4) => {
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < points * 2; i++) {
      const th = (i / (points * 2)) * TAU - Math.PI / 2;
      pts.push(on(p, i % 2 ? r * 0.38 : r, th));
    }
    return poly(pts, fill, a);
  };

  /**
   * The stamp's geometry, for a later board that has to test where it lies
   * (K's clamp): its feet, the band's outline and the rim's points, exactly
   * as `stamp` draws them. @param {Pt} t @param {Pt} c
   */
  const stampShape = (t, c, k = 1) => {
    const d = dir(c, t);
    const a0 = ang(d);
    const feet = /** @type {Pt} */ ([t[0], t[1] + u(BODY) * 0.55]);
    const rx = u(BODY + 6) * (0.8 + 0.25 * k);
    const ry = rx * 0.42;
    const span = k >= 2 ? Math.PI * 2 : Math.PI * (0.55 + 0.15 * k);
    const n = 18;
    const outer = /** @type {Pt[]} */ ([]);
    const inner = /** @type {Pt[]} */ ([]);
    const w = u(3) * (0.7 + 0.3 * k);
    for (let i = 0; i <= n; i++) {
      const a = a0 - span / 2 + (span * i) / n;
      outer.push([feet[0] + Math.cos(a) * (rx + w), feet[1] + Math.sin(a) * (ry + w * 0.42)]);
      inner.push([feet[0] + Math.cos(a) * rx, feet[1] + Math.sin(a) * ry]);
    }
    const band = [...outer, ...inner.slice().reverse()];
    const rim = outer.map((p) => add(p, dir(feet, p), u(0.9)));
    return { feet, band, rim };
  };

  /**
   * The weight: the stamp on the floor where the blow drove the foe. A
   * flattened half-ring under the foe's far side, opening toward the
   * caster, an iron-dark band with a pale steel rim on its outer edge, so
   * it reads on a dark floor by the rim and on snow by the band. `k` 1 is
   * a blow, 1.4 the heavy ones, 2 the slam, which closes into a full ring.
   * @param {Pt} t @param {Pt} c
   */
  const stamp = (t, c, k = 1) => {
    const { band, rim } = stampShape(t, c, k);
    return poly(band, STEEL.ironDark, 0.95) + line(rim, STEEL.stance, u(1.6), 0.9);
  };

  /**
   * The slam: the knockdown's weight. The full stamp and three iron ticks
   * thrown off it on the far side; the body itself is the renderer's lying
   * pose (the scene's `fallen`). @param {Pt} t @param {Pt} c @param {Rnd} rnd
   */
  const slam = (t, c, rnd) => {
    const d = dir(c, t);
    const feet = /** @type {Pt} */ ([t[0], t[1] + u(BODY) * 0.55]);
    let s = stamp(t, c, 2);
    for (let i = 0; i < 3; i++) {
      const a = ang(d) + (i - 1) * 0.5 + (rnd() - 0.5) * 0.2;
      const p0 = /** @type {Pt} */ ([
        feet[0] + Math.cos(a) * u(BODY + 10),
        feet[1] + Math.sin(a) * u(BODY + 10) * 0.42,
      ]);
      const p1 = add(p0, [Math.cos(a), Math.sin(a) * 0.42], u(4 + rnd() * 3));
      s += line([p0, p1], STEEL.iron, u(1.6), 0.95);
    }
    return s;
  };

  /**
   * The gash: the Deep Wound the blow opened. The renderer's chest stain
   * (body-conditions.ts) is already there; the family adds the cut itself,
   * a long dark-red bite from the shoulder down the chest along the blow,
   * lit on its upper lip. @param {Pt} t @param {Pt} c
   */
  const gash = (t, c) => {
    const d = dir(c, t);
    const side = rot(d, Math.PI / 2);
    const top = add(add(chest(t, c), side, -u(4)), [0, -1], u(5));
    const bot = add(add(chest(t, c), side, u(5)), [0, 1], u(4));
    const mid = add(lerp(top, bot, 0.5), d, u(1.5));
    return (
      line([top, mid, bot], STEEL.stain, u(3.4), 1) +
      line([top, mid, bot], STEEL.wound, u(1.6), 1) +
      line([add(top, side, -u(0.6)), add(mid, side, -u(0.8))], STEEL.edge, u(0.6), 0.8)
    );
  };

  /** The renderer's Deep Wound cue, for context: the chest stain and its beating core. @param {Pt} t */
  const stain = (t) =>
    disc(t[0], t[1] - u(2), u(4.5), STEEL.stain, 0.95) +
    disc(t[0], t[1] - u(2), u(2), STEEL.wound, 1);
  /** The renderer's Cracked Armor cue, for context: pale flecks on the body. @param {Pt} t @param {Rnd} rnd */
  const cracked = (t, rnd) => {
    let s = "";
    for (let i = 0; i < 4; i++) {
      const a = rnd() * TAU;
      const p = on(t, u(BODY) * (0.4 + rnd() * 0.45), a);
      s += line(
        [p, add(p, [Math.cos(a + 1), Math.sin(a + 1)], u(2.5))],
        STEEL.cracked,
        u(0.9),
        0.9,
      );
    }
    return s;
  };
  /** The renderer's Dazed cue, for context: two pale sparks circling the head. @param {Pt} t */
  const dazed = (t, phase = 0) => {
    const h = head(t);
    let s = "";
    for (let i = 0; i < 2; i++) {
      const a = phase + i * Math.PI;
      const p = /** @type {Pt} */ ([h[0] + Math.cos(a) * u(9), h[1] - u(6) + Math.sin(a) * u(2.5)]);
      s += star(p, u(2.2), STEEL.dazed, 1);
    }
    return s;
  };
  /** The renderer's enchantment ring at r+3.25, brass. @param {Pt} t */
  const enchantRing = (t) =>
    `<circle cx="${f(t[0])}" cy="${f(t[1])}" r="${f(u(BODY) + u(3.25))}" fill="none" stroke="${STEEL.enchantBrass}" stroke-width="${f(u(1.5))}"/>`;
  /** The renderer's stance ring, pale steel, at r+5. @param {Pt} t */
  const stanceRing = (t) =>
    `<circle cx="${f(t[0])}" cy="${f(t[1])}" r="${f(u(BODY) + u(5))}" fill="none" stroke="${STEEL.stance}" stroke-width="${f(u(1.2))}" stroke-opacity="0.9"/>`;

  // ---- the conditional reads -------------------------------------------------------

  /**
   * Motion lines: the foe is moving. Three short trailing lines behind it,
   * the renderer's own motion cue is the body's slide; this is the study's
   * stand-in so a panel can say "moving". @param {Pt} t @param {Pt} away unit vector of travel
   */
  const motion = (t, away) => {
    let s = "";
    for (let i = -1; i <= 1; i++) {
      const p0 = add(add(t, away, -u(BODY + 3)), rot(away, Math.PI / 2), u(5) * i);
      s += line([p0, add(p0, away, -u(6 + 2 * (1 - Math.abs(i))))], STEEL.motion, u(1.2), 0.7);
    }
    return s;
  };

  /**
   * The foe's own swing: a thin grey arc from the foe toward the caster,
   * the "it was attacking" the panel needs. `stop` ends it early (a parry
   * or a shield caught it). @param {Pt} t @param {Pt} c
   */
  const foeSwing = (t, c, stop = 1) => {
    const d = dir(t, c);
    const R = Math.hypot(t[0] - c[0], t[1] - c[1]) * 0.8;
    const a0 = ang(d);
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 10; i++) {
      const a = a0 + 0.5 - (0.9 * i * stop) / 10;
      pts.push(on(t, R, a));
    }
    return line(pts, STEEL.iron, u(2.6), 0.9) + line(pts, STEEL.foeSteel, u(1.2), 0.9);
  };

  /**
   * The parry: the interrupt. The foe's blade knocked wide and the caster's
   * edge across it, two blades crossing at the foe's hand with a spark at
   * the cross. Nothing at the head: that is Arcane's snap. @param {Pt} t @param {Pt} c
   */
  const parry = (t, c) => {
    const h = hand(t, c);
    const d = dir(t, c);
    const wide = rot(d, 1.9);
    const foeBlade = add(h, wide, u(16));
    const ours = dir(c, t);
    const cross = add(h, ours, -u(2));
    const o1 = add(cross, rot(ours, 0.35), -u(9));
    const o2 = add(cross, rot(ours, 0.35), u(9));
    return (
      line([h, foeBlade], STEEL.iron, u(3), 1) +
      line([h, foeBlade], STEEL.foeSteel, u(1.6), 1) +
      line([o1, o2], STEEL.iron, u(3), 1) +
      line([o1, o2], STEEL.steel, u(1.6), 1) +
      line([lerp(o1, o2, 0.1), lerp(o1, o2, 0.9)], STEEL.edge, u(0.6), 0.9) +
      star(cross, u(5), STEEL.spark, 1, 6) +
      star(cross, u(2.2), STEEL.edge, 1, 4)
    );
  };

  /**
   * The through: the blow passing an enchantment. The brass ring stays
   * whole; where the edge crosses it, two lit notches. The edge itself is
   * drawn by `edge`. @param {Pt} t @param {Pt} c
   */
  const through = (t, c) => {
    const r = u(BODY) + u(3.25);
    const R1 = Math.hypot(t[0] - c[0], t[1] - c[1]) + u(BODY) * 0.7;
    let s = enchantRing(t);
    // Where the edge's lit arc (radius R1 round the caster) crosses the ring.
    let prev = Math.hypot(t[0] + r - c[0], t[1] - c[1]) - R1;
    for (let i = 1; i <= 180; i++) {
      const a = (i / 180) * TAU;
      const p = on(t, r, a);
      const d = Math.hypot(p[0] - c[0], p[1] - c[1]) - R1;
      if (d < 0 !== prev < 0) {
        s += line([add(p, dir(t, p), -u(2.5)), add(p, dir(t, p), u(2.5))], STEEL.edge, u(1.8), 1);
      }
      prev = d;
    }
    return s;
  };

  /**
   * The glint: the riposte's gain. A blue four-point star at the caster's
   * weapon hand and two motes going into the chest: the Energy the blow
   * took back. @param {Pt} c @param {Pt} t
   */
  const glint = (c, t) => {
    const h = hand(c, t);
    const m1 = lerp(h, c, 0.45);
    const m2 = lerp(h, c, 0.75);
    return (
      star(h, u(5), STEEL.energy, 0.95) +
      disc(m1[0], m1[1], u(1.5), STEEL.energy, 0.9) +
      disc(m2[0], m2[1], u(1.1), STEEL.energy, 0.8)
    );
  };

  /**
   * The shield: a kite at the off hand, iron with a steel rim and a brass
   * boss, its point down. `raised` is the cast and the trigger, the kite
   * lifted between the bodies and a little larger; otherwise it is worn,
   * low at the rim. @param {Pt} c @param {Pt} t
   */
  const shield = (c, t, raised = false) => {
    const at = raised ? add(c, dir(c, t), u(BODY + 2)) : offHand(c, t);
    const k = raised ? 1.25 : 1;
    const w = u(7) * k,
      h = u(11) * k;
    const pts = /** @type {Pt[]} */ ([
      [at[0], at[1] - h * 0.5],
      [at[0] + w * 0.5, at[1] - h * 0.2],
      [at[0] + w * 0.32, at[1] + h * 0.35],
      [at[0], at[1] + h * 0.55],
      [at[0] - w * 0.32, at[1] + h * 0.35],
      [at[0] - w * 0.5, at[1] - h * 0.2],
    ]);
    return (
      poly(
        pts,
        STEEL.iron,
        1,
        `stroke="${STEEL.ironDark}" stroke-width="${f(u(1.4))}" stroke-linejoin="round"`,
      ) +
      poly(
        pts,
        STEEL.steel,
        0,
        `stroke="${STEEL.steel}" stroke-width="${f(u(1))}" stroke-linejoin="round"`,
      ) +
      disc(at[0], at[1] - h * 0.05, u(1.6) * k, STEEL.brass, 1)
    );
  };

  /**
   * The guard: the foe's blow stopped on the shield. A six-point spark at
   * the shield face and three short steel splinters off it. @param {Pt} c @param {Pt} t
   */
  const guard = (c, t) => {
    const at = add(c, dir(c, t), u(BODY + 6));
    let s = star(at, u(6), STEEL.spark, 1, 6) + star(at, u(2.5), STEEL.edge, 1, 4);
    const d = dir(c, t);
    for (let i = -1; i <= 1; i++) {
      const v = rot(d, i * 0.8);
      s += line([add(at, v, u(5)), add(at, v, u(10))], STEEL.edge, u(1), 0.9);
    }
    return s;
  };

  /**
   * The brow: Headbutt's helm. A steel crescent over the caster's head,
   * leaning toward the foe; gold-rimmed, the elite's. `k` grows it as the
   * head lowers through the cast. @param {Pt} c @param {Pt} t
   */
  const brow = (c, t, k = 1) => {
    const d = dir(c, t);
    const h = add(head(c), d, u(3) * k);
    const a0 = ang(d);
    const outer = /** @type {Pt[]} */ ([]);
    const inner = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 10; i++) {
      const a = a0 - 1.1 + (2.2 * i) / 10;
      outer.push(on(h, u(9) * k, a));
      inner.push(on(h, u(6) * k, a));
    }
    const ring = [...outer, ...inner.reverse()];
    return (
      poly(
        ring,
        STEEL.iron,
        1,
        `stroke="${STEEL.iron}" stroke-width="${f(u(1.4))}" stroke-linejoin="round"`,
      ) +
      poly(ring, STEEL.steel, 1) +
      line(outer.slice(1, 10), STEEL.eliteGold, u(0.7), 1)
    );
  };

  /** Speed lines behind a quick blow: two short lit strokes trailing the edge's heel. @param {Pt} c @param {Pt} t */
  const speed = (c, t) => {
    const d = dir(c, t);
    const R = Math.hypot(t[0] - c[0], t[1] - c[1]);
    let s = "";
    for (let i = 0; i < 2; i++) {
      const a = ang(d) + 0.62 + i * 0.16;
      const p = on(c, R - u(3) + i * u(4), a);
      s += line([p, on(c, R - u(3) + i * u(4), a + 0.18)], STEEL.edge, u(1), 0.7);
    }
    return s;
  };

  /** A fallen body: the renderer's lying pose, a flat pale ellipse. @param {Pt} d @param {string} team */
  const fallen = (d, team) =>
    `<ellipse cx="${f(d[0])}" cy="${f(d[1] + u(6))}" rx="${f(u(BODY) * 1.25)}" ry="${f(u(BODY) * 0.55)}" fill="#3b3f47" fill-opacity="0.95" stroke="${team}" stroke-width="${f(u(2))}" stroke-opacity="0.7"/>`;

  /**
   * One beat: ground art, then bodies (caster, allies, foes, fallen), then
   * what is in the air. @param {{ casterAt: Pt, foes: Pt[], allies?: Pt[], down?: Pt[], ground?: string, air?: string, extra?: string }} o
   */
  const scene = (o) => {
    let s = o.ground ?? "";
    s += o.extra ?? "";
    s += body(o.casterAt[0], o.casterAt[1], S, C.friend, BODY);
    for (const al of o.allies ?? []) s += body(al[0], al[1], S, C.friend, BODY);
    for (const t of o.foes) s += body(t[0], t[1], S, C.foe, BODY);
    for (const d of o.down ?? []) s += fallen(d, C.foe);
    s += o.air ?? "";
    return s;
  };

  return {
    u,
    BODY,
    TAU,
    STEEL,
    TRAIN,
    HALL,
    SNOW,
    WET_SAND,
    HEAVENLY,
    lerp,
    dir,
    rot,
    add,
    on,
    hand,
    offHand,
    chest,
    head,
    weapon,
    edge,
    bite,
    star,
    stamp,
    stampShape,
    slam,
    gash,
    stain,
    cracked,
    dazed,
    enchantRing,
    stanceRing,
    motion,
    foeSwing,
    parry,
    through,
    glint,
    shield,
    guard,
    brow,
    speed,
    fallen,
    scene,
  };
};
