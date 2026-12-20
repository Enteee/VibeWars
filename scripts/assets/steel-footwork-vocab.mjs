// The Steel footwork vocabulary: Ranger slice of #5273, Expertise board F,
// the stances: Lightning Reflexes, Escape, Whirling Defense, Dodge, Zojun's
// Haste, Practiced Stance, Expert's Dexterity, Trapper's Speed, and Throw
// Dirt, the ninth. It stacks on board E's `steel-preparation-vocab.mjs` (the
// quiver fletch, and through it boards A to D) and borrows the Warrior's
// stance kit, `steel-stance-vocab.mjs` (the band, the streaks, the stride
// and the teeth, drawn here only to read apart from them).
//
// What the nine add, and where it sits: THE RANGER IS LIGHT ON ITS FEET. A
// stance is a 0 s self cast that puts one `stance` status on the Ranger,
// so the look is a mark on the renderer's stance band (r+1.25, pale steel)
// for the status's life. Where the Warrior wears steel plates on that band,
// the Ranger wears VANES: fletch-green feather vanes with a steel quill,
// standing off the band. Where a vane stands says what the stance does:
// - the fan, at the band's front: vanes spread toward `facing`, the arrows
//   turned. The block stances (five vanes); the half fan (three) is the
//   projectile-only block;
// - the wake, at the band's back: vanes streaming off along `moving` while
//   the body moves, folded to one short vane behind `facing` while it
//   stands. The speed stances. Dodge's wake steps aside (the sidestep),
//   Zojun's Haste's runs straight;
// - the whirl, all round: eight vanes canted off the band, Whirling Defense
//   alone;
// - the nock, at the front, tight: two vanes flanking `facing` with a steel
//   point between them, the arrow nocked. Expert's Dexterity;
// - the bundle, at the bow-hand flank: three spare vanes bound with a tie.
//   Practiced Stance;
// - the lashing, at the back: two vanes crossed under an iron knot.
//   Trapper's Speed.
// Elites wear a gold quill, board A's rim moved to the vane. The band's top
// is not kept free: Arcane's charms read apart by their colour and size.
//
// The beats: the take is the Warrior's 150 ms pale ring leaving the band
// (`taken`); the shed is the end that an attack earned (`endedBySwing`, or
// `spentBy` an attack skill): the vanes fly off the band along the attack
// and fade, 250 ms; run out, replaced or stripped is the plain 300 ms fade.
// Whirling Defense's splash is its own message: the vanes flung from the
// Ranger (`casterBounds`) and a cut at every adjacent foe that took a
// `damage`. Throw Dirt is not a stance: grit in the low hand over its 1 s
// cast, and a puff of grit at face height on every foe the cast's message
// `applied` blind to; the blind cue itself is the renderer's.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelPreparationVocab } from "./steel-preparation-vocab.mjs";
import { steelStanceVocab } from "./steel-stance-vocab.mjs";

/** @typedef {[number, number]} Pt */

/**
 * @param {number} S px per game unit
 */
export const steelFootworkVocab = (S) => {
  const P = steelPreparationVocab(S);
  const K = steelStanceVocab(S);
  const { u, BODY, STEEL, ARROW, rot, add, on, star } = P;
  const { BAND, OUT } = K;
  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const unit = (/** @type {number} */ a) => /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);

  /** The vane's colours: fletch green, its dark edge, a steel quill; gold for elites. */
  const VANE = {
    fill: ARROW.fletch,
    edge: ARROW.fletchDark,
    quill: STEEL.steel,
    gold: STEEL.eliteGold,
    grit: STEEL.ironDark,
    gritLit: ARROW.dust,
    smoke: "#14141f",
    smokeEdge: "#7d7d99",
  };

  // ---- the vane ---------------------------------------------------------------------

  /**
   * One vane: a 5 u feather standing from `base` along `d`, 1.8 u wide at
   * its belly, with a quill from the base to 0.8 of its length. The quill
   * is steel, gold on an elite, and the belly is edged fletch-dark so the
   * green holds on grass.
   * @param {Pt} base @param {Pt} d unit, the way it stands
   * @param {{ len?: number, w?: number, elite?: boolean, a?: number, cant?: number }} [o]
   */
  const vane = (base, d, o = {}) => {
    const len = o.len ?? 5;
    const w = o.w ?? 1.8;
    const a = o.a ?? 1;
    const dd = o.cant ? rot(d, o.cant) : d;
    const s = rot(dd, Math.PI / 2);
    const tip = add(base, dd, u(len));
    const belly = add(base, dd, u(len * 0.45));
    const pts = [base, add(belly, s, u(w / 2)), tip, add(belly, s, -u(w / 2))];
    let out = poly(pts, VANE.fill, a);
    out += line([...pts, base], VANE.edge, u(0.45), a);
    out += line([base, add(base, dd, u(len * 0.8))], o.elite ? VANE.gold : VANE.quill, u(0.55), a);
    return out;
  };

  /**
   * A vane standing off the band at angle `a` from the body's centre `c`,
   * radial unless `cant` tilts it.
   * @param {Pt} c @param {number} a
   * @param {{ len?: number, w?: number, elite?: boolean, a?: number, cant?: number, out?: number }} [o]
   */
  const bandVane = (c, a, o = {}) => vane(on(c, u(o.out ?? OUT), a), unit(a), o);

  // ---- the marks ---------------------------------------------------------------------

  /**
   * The fan: `n` vanes spread across the band's front, centred on `v`, the
   * arrows turned. Five vanes over 2.4 rad is the all-block fan; three over
   * 1.1 rad is the half fan, the projectile-only block.
   * @param {Pt} c @param {Pt} v the facing
   * @param {{ n?: number, elite?: boolean, a?: number }} [o]
   */
  const fan = (c, v, o = {}) => {
    const n = o.n ?? 5;
    const spread = n >= 5 ? 2.4 : 1.1;
    const a0 = ang(v);
    let s = "";
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1) - 0.5;
      s += bandVane(c, a0 + t * spread, {
        elite: o.elite,
        a: o.a,
        len: 5 - Math.abs(t) * 1.2,
      });
    }
    return s;
  };

  /** The half fan: three vanes, the projectile block. @param {Pt} c @param {Pt} v */
  const halfFan = (c, v, /** @type {{ elite?: boolean, a?: number }} */ o = {}) =>
    fan(c, v, { ...o, n: 3 });

  /**
   * The wake: the speed mark. Moving, `n` long thin vanes streaming off the
   * band's back along `v`, the way the body goes, set off the centre line
   * (2.6 u either side for two; 3.6 u either side and 0 for three) so the
   * pair passes either side of a worn preparation's fletch at the quiver
   * slot; the run's middle vane crosses its tail at that one facing.
   * Standing, one short vane
   * folded flat behind `facing`. `splay` turns the outer vanes aside: the
   * sidestep.
   * @param {Pt} c @param {Pt} v the facing, or the way it moves
   * @param {{ moving?: boolean, n?: number, splay?: number, elite?: boolean, a?: number }} [o]
   */
  const wake = (c, v, o = {}) => {
    const moving = o.moving ?? true;
    const back = /** @type {Pt} */ ([-v[0], -v[1]]);
    const side = rot(back, Math.PI / 2);
    if (!moving) {
      const b = add(c, back, u(OUT));
      return vane(b, back, { len: 3, w: 1.4, elite: o.elite, a: o.a });
    }
    const n = o.n ?? 2;
    const offs = n === 2 ? [-2.6, 2.6] : [-3.6, 0, 3.6];
    let s = "";
    offs.forEach((off, i) => {
      const b = add(add(c, back, u(OUT - 0.5 + Math.abs(off) * 0.25)), side, u(off));
      const cant = (o.splay ?? 0) * Math.sign(off);
      s += vane(b, back, {
        len: n === 2 ? 6 : 6.5 - Math.abs(off) * 0.3,
        w: 1.5,
        elite: o.elite && i === 0,
        a: o.a,
        cant,
      });
    });
    return s;
  };

  /** The sidestep: Dodge's wake, the vanes turned 0.55 rad aside. @param {Pt} c @param {Pt} v */
  const sidestep = (c, v, /** @type {{ moving?: boolean, a?: number }} */ o = {}) =>
    wake(c, v, { ...o, n: 2, splay: 0.55 });

  /** The run: Zojun's Haste's wake, three straight vanes. @param {Pt} c @param {Pt} v */
  const run = (c, v, /** @type {{ moving?: boolean, a?: number }} */ o = {}) =>
    wake(c, v, { ...o, n: 3 });

  /**
   * The whirl: eight vanes all round the band, each canted 0.7 rad off the
   * radial so the ring reads as turning. Whirling Defense alone.
   * @param {Pt} c
   * @param {{ a?: number, turn?: number, out?: number }} [o]
   */
  const whirl = (c, o = {}) => {
    let s = "";
    for (let i = 0; i < 8; i++) {
      s += bandVane(c, (i / 8) * Math.PI * 2 + (o.turn ?? 0), {
        len: 4.6,
        w: 1.6,
        cant: 0.7,
        a: o.a,
        out: o.out,
      });
    }
    return s;
  };

  /**
   * The nock: two vanes flanking `facing` at 0.3 rad, close, with a steel
   * point out between them at OUT+3.4: the arrow nocked. Expert's Dexterity.
   * @param {Pt} c @param {Pt} v
   * @param {{ elite?: boolean, a?: number }} [o]
   */
  const nock = (c, v, o = {}) => {
    const a0 = ang(v);
    let s = bandVane(c, a0 - 0.3, { len: 4, w: 1.6, elite: o.elite, a: o.a });
    s += bandVane(c, a0 + 0.3, { len: 4, w: 1.6, elite: o.elite, a: o.a });
    const tip = add(c, v, u(OUT + 5.2));
    const base = add(c, v, u(OUT + 2.4));
    const side = rot(v, Math.PI / 2);
    s += poly([tip, add(base, side, u(1.2)), add(base, side, -u(1.2))], STEEL.iron, o.a ?? 1);
    s += poly(
      [
        add(tip, v, -u(0.3)),
        add(add(base, v, u(0.3)), side, u(0.7)),
        add(add(base, v, u(0.3)), side, -u(0.7)),
      ],
      STEEL.steel,
      o.a ?? 1,
    );
    return s;
  };

  /**
   * The bundle: three spare vanes bound at the band's bow-hand flank
   * (`facing` turned 1.05 rad), tied with an iron band, gold on the elite.
   * Practiced Stance. It sits at the front flank, away from the quiver slot
   * at the back shoulder, so a worn preparation's fletch never meets it.
   * @param {Pt} c @param {Pt} v
   * @param {{ elite?: boolean, a?: number }} [o]
   */
  const bundle = (c, v, o = {}) => {
    const a0 = ang(v) + 1.05;
    let s = "";
    for (const d of [-0.16, 0.16, 0]) {
      s += bandVane(c, a0 + d, { len: d === 0 ? 5.2 : 4.4, w: 1.5, a: o.a });
    }
    const b = on(c, u(OUT + 1.3), a0);
    const side = rot(unit(a0), Math.PI / 2);
    s += line(
      [add(b, side, u(1.9)), add(b, side, -u(1.9))],
      o.elite ? VANE.gold : STEEL.iron,
      u(0.9),
      o.a ?? 1,
    );
    return s;
  };

  /**
   * The lashing: two vanes crossed under an iron knot at the band's back,
   * opposite `facing`, lying along the band rather than standing off it.
   * Trapper's Speed. The cross lies flat, 3 u either side, below the
   * quiver slot's reach at every facing.
   * @param {Pt} c @param {Pt} v
   * @param {{ a?: number }} [o]
   */
  const lashing = (c, v, o = {}) => {
    const back = /** @type {Pt} */ ([-v[0], -v[1]]);
    const k = add(c, back, u(OUT + 1.2));
    let s = "";
    for (const sgn of [-1, 1]) {
      const d = rot(back, sgn * 1.05);
      const b = add(k, d, -u(2.6));
      s += vane(b, d, { len: 5.2, w: 1.4, a: o.a });
    }
    s += disc(k[0], k[1], u(1.3), STEEL.iron, o.a ?? 1);
    s += disc(k[0], k[1], u(0.55), STEEL.steel, o.a ?? 1);
    return s;
  };

  // ---- the beats ---------------------------------------------------------------------

  /** The take: the Warrior's pale ring leaving the band, 150 ms, drawn at its middle. @param {Pt} c */
  const taken = (c, k = 0.5) =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(BAND + 1 + 4 * k))}" fill="none" stroke="${STEEL.stance}" stroke-width="${f(u(1.2))}" stroke-opacity="${f(0.9 * (1 - k * 0.7))}"/>`;

  /** The plain fade: the mark at 0.4 with the band, 300 ms, drawn at its middle. @param {string} mark */
  const fading = (mark) => `<g opacity="0.4">${mark}</g>`;

  /**
   * The shed: the end an attack earned. The whole mark slides off along
   * `v`, the attack's way, 2 to 9 u, fading, and two loose vanes tumble
   * behind it. 250 ms; `k` is how far along.
   * @param {Pt} c @param {Pt} v @param {string} mark @param {number} k
   */
  const shed = (c, v, mark, k = 0.5) => {
    const d = add([0, 0], v, u(2 + 7 * k));
    let s = `<g transform="translate(${f(d[0])} ${f(d[1])})" opacity="${f(1 - k * 0.8)}">${mark}</g>`;
    const side = rot(v, Math.PI / 2);
    for (const sgn of [-1, 1]) {
      const b = add(add(c, v, u(OUT + 1 + 4 * k)), side, u(sgn * (4 + 3 * k)));
      s += vane(b, rot(v, sgn * (0.9 + 1.4 * k)), { len: 3.2, w: 1.2, a: 0.8 * (1 - k * 0.6) });
    }
    return s;
  };

  /**
   * Whirling Defense's splash at the Ranger: the eight vanes flung off the
   * band, 2 to 9 u out and turned a quarter, fading. Its own message,
   * drawn with `casterBounds`. @param {Pt} c @param {number} k
   */
  const flung = (c, k = 0.5) => whirl(c, { out: OUT + 2 + 7 * k, turn: 0.8 * k, a: 1 - k * 0.7 });

  /**
   * The cut at an adjacent foe the splash hit (`damage` in the same
   * message): two short steel strokes crossing at the body's edge toward
   * the Ranger, as a vane's edge would cut. @param {Pt} t @param {Pt} c
   */
  const cut = (t, c, k = 0.5) => {
    const toC = /** @type {Pt} */ ([c[0] - t[0], c[1] - t[1]]);
    const len = Math.hypot(toC[0], toC[1]) || 1;
    const d = /** @type {Pt} */ ([toC[0] / len, toC[1] / len]);
    const p = add(t, d, u(BODY - 1.5));
    const side = rot(d, Math.PI / 2);
    let s = "";
    for (const sgn of [-1, 1]) {
      const dd = rot(d, sgn * 0.6);
      s += line(
        [add(add(p, dd, -u(2.6)), side, 0), add(p, dd, u(2.6))],
        STEEL.edge,
        u(0.9),
        1 - k * 0.5,
      );
    }
    s += star(p, u(2.4 * (1 - k * 0.4)), VANE.fill, 1 - k * 0.5, 4);
    return s;
  };

  // ---- Throw Dirt ----------------------------------------------------------------------

  /**
   * The cast: the hand low, iron-dark grit in it, three lit motes lifting
   * as the throw winds up over `k` of the 1 s cast. @param {Pt} hand @param {number} k
   */
  const grit = (hand, k = 0.6) => {
    let s = disc(hand[0], hand[1], u(2.2), VANE.grit, 0.95);
    s += disc(hand[0] - u(0.6), hand[1] - u(0.5), u(0.8), VANE.gritLit, 0.9);
    for (let i = 0; i < 3; i++) {
      const a = -1.9 + i * 0.6;
      const p = on(hand, u(3 + 4 * k), a);
      s += disc(p[0], p[1], u(0.6), VANE.gritLit, 0.9 * (1 - k * 0.3));
    }
    return s;
  };

  /**
   * The puff at a foe the dirt `applied` blind to: a burst of grit at
   * face height, lit motes over iron-dark grains, 5 to 8 u wide, falling
   * over 300 ms; `k` is how far. @param {Pt} t
   */
  const puff = (t, k = 0.4) => {
    const face = add(t, [0, -1], u(BODY * 0.55 + 4));
    const r = u(3 + 4 * k);
    let s = disc(face[0], face[1] + u(2 * k), r, VANE.grit, 0.7 * (1 - k * 0.5));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      const p = on(face, r * (0.7 + (i % 2) * 0.35), a);
      s += disc(
        p[0],
        p[1] + u(3 * k),
        u(0.75),
        i % 2 ? VANE.gritLit : VANE.grit,
        0.95 * (1 - k * 0.4),
      );
    }
    return s;
  };

  /**
   * The renderer's blind cue, for the panels only: four smoke blobs
   * circling the head, dark with a grey leading edge. @param {Pt} t
   */
  const blindCue = (t, phase = 0) => {
    const head = add(t, [0, -1], u(BODY * 0.85));
    let s = "";
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + phase;
      const p = on(head, u(4.2), a);
      s += disc(p[0], head[1] + (p[1] - head[1]) * 0.62, u(1.5), VANE.smoke, 0.9);
      const e = on(head, u(4.2), a + 0.35);
      s += disc(e[0], head[1] + (e[1] - head[1]) * 0.62, u(0.6), VANE.smokeEdge, 0.9);
    }
    return s;
  };

  // ---- the table ------------------------------------------------------------------------

  /**
   * Each stance's worn mark, `(c, v, moving)`: `v` is the facing, or the
   * way the body moves while `moving`.
   * @type {Record<string, (c: Pt, v: Pt, moving?: boolean, a?: number) => string>}
   */
  const MARK = {
    "lightning-reflexes": (c, v, _m, a) => fan(c, v, { a }),
    escape: (c, v, m, a) =>
      fan(c, v, { elite: true, a }) + wake(c, v, { moving: m, elite: true, a }),
    "whirling-defense": (c, _v, _m, a) => whirl(c, { a }),
    dodge: (c, v, m, a) => halfFan(c, v, { a }) + sidestep(c, v, { moving: m, a }),
    "zojuns-haste": (c, v, m, a) => halfFan(c, v, { a }) + run(c, v, { moving: m, a }),
    "practiced-stance": (c, v, _m, a) => bundle(c, v, { elite: true, a }),
    "experts-dexterity": (c, v, _m, a) => nock(c, v, { elite: true, a }),
    "trappers-speed": (c, v, _m, a) => lashing(c, v, { a }),
  };

  /** The stances that end on an attack, and which. */
  const ENDS = {
    escape: "a melee attack",
    dodge: "any attack, at release",
    "zojuns-haste": "any attack, at release",
    "trappers-speed": "a hit",
  };

  return {
    ...P,
    BAND,
    OUT,
    VANE,
    band: K.band,
    streaks: K.streaks,
    stride: K.stride,
    teeth: K.teeth,
    plate: K.plate,
    vane,
    bandVane,
    fan,
    halfFan,
    wake,
    sidestep,
    run,
    whirl,
    nock,
    bundle,
    lashing,
    taken,
    fading,
    shed,
    flung,
    cut,
    grit,
    puff,
    blindCue,
    MARK,
    ENDS,
  };
};
