// The Steel stance vocabulary: the Warrior's worn stances for the #5273
// study boards, first drawn for Strength board B (#5448, the stances). It
// chains on `steel-study-vocab.mjs` (board A, the blows) and adds the marks a
// stance wears in the renderer's stance band (body-rings.ts: a flat pale
// steel circle at r+1.25, its stroke r+0.5..r+2, one band however many
// statuses). Only one stance is worn at a time, so the marks never stack
// with each other; they stack only with the brass ring at r+2.5..r+4, the
// hex halo and the bars, and stay clear of all three.
//
// Where a mark sits says what the stance does:
// - the stride, at the band's back (behind `moving`, or behind `facing`
//   while standing): two steel spurs pointing the way the body goes. The
//   speed stances.
// - the teeth, at the band's front (toward `facing`, off the weapon hand):
//   short steel teeth standing off the band. The attack-speed stances.
// - the plate, all round: four iron plates on the band. The armour stance.
// The extras sit on those same three places: the charge (a chevron out in
// front, below the weapon hand, the hit that ends or pays the stance), the nicks (dark red cuts
// across the band at the flanks, the double damage taken), the drag (Flail's
// iron trailing behind) and the bead (Warrior's Endurance, a blue bead at
// the front). The top of the band is left free: it is Arcane's (the Mesmer
// charms sit at the hoop's top, `arcane-tempo.ts`).

import { f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelVocab } from "./steel-study-vocab.mjs";

/** @typedef {[number, number]} Pt */

export const steelStanceVocab = (/** @type {number} */ S) => {
  const V = steelVocab(S);
  const { u, BODY, STEEL, add, rot, on, star } = V;
  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  /** The band's centre line, r+1.25, and its outer edge, r+2. */
  const BAND = BODY + 1.25;
  const OUT = BODY + 2;
  const ELITE_W = 0.5;

  /** The renderer's stance band, pale steel at r+1.25, 1.5 u wide. @param {Pt} c */
  const band = (c, a = 0.85) =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(BAND))}" fill="none" stroke="${STEEL.stance}" stroke-width="${f(u(1.5))}" stroke-opacity="${f(a)}"/>`;

  /**
   * The renderer's speed streaks behind any body in a stance while it moves
   * (body-rings.ts `stanceStreak`): three pale lines from r+4.25 back, the
   * middle 1.2 r long. Drawn so a panel shows the stride on top of them.
   * @param {Pt} c @param {Pt} v unit vector of travel
   */
  const streaks = (c, v) => {
    const r = u(BODY);
    let s = "";
    [0, -1, 1].forEach((side, i) => {
      const start = r + u(4.25) - Math.abs(side) * r * 0.3;
      const length = r * 1.2 * (1 - Math.abs(side) * 0.3);
      const p = rot(v, Math.PI / 2);
      const p1 = add(add(c, v, -start), p, side * r * 0.45);
      s += line([p1, add(p1, v, -length)], STEEL.stance, 1.5 * (S / 1.4), [0.7, 0.5, 0.3][i] ?? 0);
    });
    return s;
  };

  /** A shape iron-outlined, steel-filled: every stance mark's skin. @param {Pt[]} pts */
  const plateOf = (pts, fill = STEEL.steel, a = 1) =>
    poly(
      pts,
      fill,
      a,
      `stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}" stroke-linejoin="round"`,
    );

  /**
   * The stride: two spurs at the band's back pointing the way the body goes.
   * Moving, the pair stands out long, the second behind the first; standing,
   * they fold to one short spur flat on the band. `elite` adds the gold
   * hairline along the first spur's lit edge.
   * @param {Pt} c @param {Pt} v the way it moves, or faces while it stands
   * @param {{ moving?: boolean, elite?: boolean }} [o]
   */
  const stride = (c, v, o = {}) => {
    const moving = o.moving ?? true;
    const n = moving ? 2 : 1;
    const p = rot(v, Math.PI / 2);
    let s = "";
    for (let i = n - 1; i >= 0; i--) {
      const back = add(c, v, -u(OUT + 0.5 + i * 4.4));
      const tip = add(back, v, u(moving ? 3 : 1.8));
      const arm = moving ? 4.4 : 3.2;
      const tail = moving ? 3.2 : 1.8;
      const l = add(add(back, v, -u(tail)), p, u(arm));
      const r = add(add(back, v, -u(tail)), p, -u(arm));
      const inner = add(back, v, -u(tail * 0.35));
      s += plateOf([tip, l, inner, r], i === 0 ? STEEL.steel : STEEL.steel, i === 0 ? 1 : 0.8);
      s += line([l, tip, r], STEEL.edge, u(0.7), i === 0 ? 1 : 0.7);
      if (o.elite && i === 0) s += line([l, tip, r], STEEL.eliteGold, u(ELITE_W), 1);
    }
    return s;
  };

  /**
   * The teeth: `n` short teeth standing off the band's front, toward the
   * front, centred 0.3 rad off the weapon hand, spaced 0.42 rad. `kind` is the skill's own tooth: `tooth`
   * a steel point, `claw` a hooked point lit at its tip (Tiger), `heavy` an
   * iron-dark point rimmed steel (Berserker), `block` a square hammer head
   * (Dwarven), `short` a stub (Burst of Aggression).
   * @param {Pt} c @param {Pt} v the way it faces
   * @param {{ n?: number, kind?: "tooth" | "claw" | "heavy" | "block" | "short", elite?: boolean }} [o]
   */
  const teeth = (c, v, o = {}) => {
    const n = o.n ?? 3;
    const kind = o.kind ?? "tooth";
    const a0 = ang(v);
    let s = "";
    for (let i = 0; i < n; i++) {
      const a = a0 - 0.3 + (i - (n - 1) / 2) * 0.45;
      const base = BODY + 0.6;
      const len = kind === "short" ? 3.4 : kind === "block" ? 4.6 : 6;
      const w = kind === "block" ? 0.13 : kind === "heavy" ? 0.18 : 0.12;
      if (kind === "block") {
        const pts = /** @type {Pt[]} */ ([
          on(c, u(base), a - w),
          on(c, u(base + len), a - w * 1.25),
          on(c, u(base + len), a + w * 1.25),
          on(c, u(base), a + w),
        ]);
        s += plateOf(pts, STEEL.steel);
        s += line([pts[1], pts[2]], STEEL.edge, u(0.8), 1);
      } else {
        const hook = kind === "claw" ? 0.16 : 0;
        const tip = on(c, u(base + len), a + hook);
        const pts = /** @type {Pt[]} */ ([on(c, u(base), a - w), tip, on(c, u(base), a + w)]);
        s += plateOf(pts, kind === "heavy" ? STEEL.ironDark : STEEL.steel);
        s += line(
          [pts[0], tip],
          kind === "heavy" ? STEEL.steel : STEEL.edge,
          u(kind === "heavy" ? 0.8 : 0.6),
          1,
        );
        if (kind === "claw") s += star(tip, u(1.3), STEEL.spark, 0.95);
      }
      if (o.elite && i === (n - 1) / 2)
        s += line(
          [on(c, u(base + 0.6), a), on(c, u(base + len - 1), a)],
          STEEL.eliteGold,
          u(ELITE_W),
          1,
        );
    }
    return s;
  };

  /**
   * The charge: a chevron out in front of the band, pointing at the foe, the
   * hit that ends or pays the stance. It sits 0.8 rad round from the facing
   * on the weapon hand's side, r+7.6..r+11, below the blade a resting
   * Warrior holds up (`weapon` "rest") and clear of the bar at any facing.
   * Stroked like board A's bite: `enraging`
   * a thin steel chevron, `bull` a wide heavy one (the knockdown it carries),
   * `strike` a lit one (the bonus damage); both elites keep a gold hairline
   * behind the stroke.
   * @param {Pt} c @param {Pt} v the way it faces
   * @param {"enraging" | "bull" | "strike"} kind
   */
  const charge = (c, v, kind) => {
    const p = rot(v, Math.PI / 2);
    const at = add(c, rot(v, 0.8), u(OUT + 5.6));
    const wide = kind === "bull" ? 4.6 : 3.6;
    const tip = add(at, v, u(3.4));
    const l = add(at, p, u(wide)),
      r = add(at, p, -u(wide));
    const [outline, body, lit] = {
      enraging: [2.6, 1.4, 0.5],
      bull: [4.4, 2.8, 0],
      strike: [3.4, 2.2, 0.8],
    }[kind];
    let s = line([l, tip, r], STEEL.iron, u(outline), 1);
    s += line([l, tip, r], STEEL.steel, u(body), 1);
    if (lit > 0) s += line([l, tip, r], STEEL.edge, u(lit), 1);
    if (kind !== "enraging") {
      const back = (/** @type {Pt} */ q) => add(q, v, -u(outline * 0.5 + 0.4));
      s += line([back(l), back(tip), back(r)], STEEL.eliteGold, u(ELITE_W), 1);
    }
    return s;
  };

  /**
   * The nicks: two dark red cuts across the band at the flanks, the price
   * of Frenzy and Primal Rage (the bearer takes double damage). Lit on one
   * lip so they hold on the darkest floor. @param {Pt} c @param {Pt} v the way it faces
   */
  const nicks = (c, v) => {
    const a0 = ang(v);
    let s = "";
    for (const side of [-1, 1]) {
      const a = a0 + side * (Math.PI / 2 + 0.15);
      const p0 = on(c, u(BODY - 0.4), a - 0.05),
        p1 = on(c, u(OUT + 1.6), a + 0.08);
      s += line([p0, p1], STEEL.iron, u(1.9), 1);
      s += line([p0, p1], STEEL.wound, u(1.2), 1);
      s += line(
        [on(c, u(BODY + 0.2), a - 0.09), on(c, u(OUT + 1.2), a + 0.03)],
        STEEL.edge,
        u(0.35),
        0.8,
      );
    }
    return s;
  };

  /**
   * The drag: Flail's weight behind the body, three iron links trailing off
   * the band's back on the floor, the last the heaviest. Moving, they trail
   * long; standing, they lie bunched at the band. @param {Pt} c @param {Pt} v @param {boolean} moving
   */
  const drag = (c, v, moving = true) => {
    let s = "";
    const gap = moving ? 3.4 : 2.2;
    let prev = add(c, v, -u(OUT));
    for (let i = 0; i < 3; i++) {
      const at = add(c, v, -u(OUT + 1.6 + i * gap));
      s += line([prev, at], STEEL.iron, u(0.8), 0.9);
      const r = u(1.1 + i * 0.45);
      s += `<circle cx="${f(at[0])}" cy="${f(at[1])}" r="${f(r)}" fill="${STEEL.iron}" stroke="${STEEL.steel}" stroke-width="${f(u(0.45))}"/>`;
      prev = at;
    }
    return s;
  };

  /**
   * The plate: four iron plates riding on the band at the diagonals, a steel
   * rim on their outer edge, the elite hairline inside. Defy Pain.
   * @param {Pt} c
   */
  const plate = (c, elite = true) => {
    let s = "";
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      const span = 0.42;
      /** @type {Pt[]} */
      const pts = [];
      for (let i = 0; i <= 6; i++) pts.push(on(c, u(BODY - 0.2), a - span + (i / 6) * span * 2));
      /** @type {Pt[]} */
      const outer = [];
      for (let i = 6; i >= 0; i--) outer.push(on(c, u(OUT + 1.8), a - span + (i / 6) * span * 2));
      s += plateOf([...pts, ...outer], STEEL.iron);
      s += line(outer, STEEL.steel, u(0.8), 1);
      if (elite) {
        /** @type {Pt[]} */
        const mid = [];
        for (let i = 0; i <= 6; i++)
          mid.push(on(c, u(BODY + 0.9), a - span * 0.8 + (i / 6) * span * 1.6));
        s += line(mid, STEEL.eliteGold, u(ELITE_W), 1);
      }
    }
    return s;
  };

  /**
   * The bead: Warrior's Endurance, a blue diamond in a steel collar on the
   * band's front-low side, toward the weapon hand. Its hits' Energy is board
   * A's glint, from the trigger's own `energy-gain`. @param {Pt} c @param {Pt} v the way it faces
   */
  const bead = (c, v, elite = true) => {
    const a = ang(v) + 1.05;
    const at = on(c, u(BAND + 0.6), a);
    const r = u(3.2);
    const pts = /** @type {Pt[]} */ ([
      on(at, r, a),
      on(at, r * 0.7, a + Math.PI / 2),
      on(at, r, a + Math.PI),
      on(at, r * 0.7, a - Math.PI / 2),
    ]);
    let s = `<circle cx="${f(at[0])}" cy="${f(at[1])}" r="${f(r * 1.05)}" fill="${STEEL.steel}" stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}"/>`;
    s += poly(pts, STEEL.energy, 1, `stroke="${STEEL.iron}" stroke-width="${f(u(0.4))}"`);
    if (elite) s += line([pts[1], pts[0], pts[3]], STEEL.eliteGold, u(ELITE_W), 1);
    return s;
  };

  /**
   * The spend: a stance ended by a use (the skill in `spentBy`, or the swing
   * the render-only `endedBySwing` names). Its mark is thrown forward off the
   * band along `facing`, a spark at the band's front, the band left bare;
   * 250 ms. `mark` is the stance's own mark already drawn; `t` 0..1.
   * @param {Pt} c @param {Pt} v the way it faces @param {string} mark @param {number} t
   */
  const spend = (c, v, mark, t) => {
    const d = add([0, 0], v, u(2 + 6 * t));
    let s = `<g transform="translate(${f(d[0])} ${f(d[1])})" opacity="${f(1 - t * 0.85)}">${mark}</g>`;
    s += star(add(c, v, u(OUT + 1)), u(3.4 * (1 - t * 0.4)), STEEL.spark, 1 - t * 0.5, 6);
    return s;
  };

  return {
    ...V,
    BAND,
    OUT,
    band,
    streaks,
    stride,
    teeth,
    charge,
    nicks,
    drag,
    plate,
    bead,
    spend,
  };
};
