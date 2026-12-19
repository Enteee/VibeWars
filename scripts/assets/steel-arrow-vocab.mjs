// The Steel arrows vocabulary: the Ranger's shapes for the #5273 study
// boards, first drawn for Marksmanship board A (#5464, the arrows). It
// stacks on the Warrior's `steel-study-vocab.mjs`: the same steel, iron and
// edge, the same gold star kept under every skill hit, the same stamp on the
// floor for weight. What the Warrior's steel never does, the Ranger's does:
// it travels. The arrow is the edge stretched over the distance, and the
// family's beats are the four a shot has: the draw, the flight, the land and
// the payoff.
//
// The Ranger's accent, which the epic table left open, is fletching green:
// the renderer's Ranger profession colour (profession-colours.ts) on the
// vanes of every skill arrow, where the plain arrow sprite has none. Paragon
// has gold and Dervish sand; the Ranger has the feather.
//
// The shapes:
//   the point   the draw: on the nocked arrow the renderer already poses,
//               the arrowhead lit and a steel four-point star growing at it
//               through the draw, the green vanes at the nock. The one tell
//               before the arrow flies.
//   the smear   the flight: the epic's motion blur. A tapered steel streak
//               trailing the arrowhead, lit along its spine, iron-hairlined
//               under it for pale floors, as long as the arrow is fast. A
//               plain arrow has no smear.
//   the strike  the land: the renderer's gold star where the arrow meets the
//               body, four lit sparks thrown back along the flight, and the
//               shaft left standing in the body with its green vanes for half
//               a second. The arrow version of the Warrior's bite.
//   the push    the weight: the Warrior's stamp, lighter (0.8), behind a foe
//               a damage shot drove back. The condition shots have none.
//   the pierce  the strike with the arrowhead out the far side of the body:
//               the armor-piercing shots, which always pierce.
//   the barb    crippled: the strike low, at the legs, two iron barbs on the
//               shaft and dust puffed at the feet in the renderer's dust
//               colour, 400 ms, then the renderer's crippled cue.
//   the cut     bleeding: three drops off the entry in the renderer's drop
//               colour, 400 ms, then the renderer's bleeding cue.
//   the brand   burning: the shaft's end hot and three flame tongues at the
//               entry in the renderer's flame colour, 400 ms, then its flames.
//   the drain   Energy lost: a blue four-point star at the entry and two blue
//               motes rising off the foe's head (Arcane's loss, in Steel's
//               one blue).
//   the shriek  Screaming Shot's extra speed lines beside the smear.
// The dust, the drops and the flames are also drawn plain, as the renderer's
// own cues, so a panel can show the handover.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelVocab } from "./steel-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */

export const steelArrowVocab = (/** @type {number} */ S) => {
  const V = steelVocab(S);
  const { u, BODY, TAU, STEEL, dir, rot, add, on, chest, head } = V;

  // The arrow palette: the renderer's arrow sprite (public/icons/projectile/
  // arrow.svg) is a wood shaft with a lit top and a steel head; the vanes are
  // the Ranger's green. The three cue colours are body-conditions.ts's own,
  // the colours a mark hands over to (#5378).
  const ARROW = {
    shaft: "#6a4a2a",
    shaftLit: "#e8d8b0",
    fletch: "#8fd36b",
    fletchDark: "#4f8a3a",
    dust: "#c9b48a",
    drop: "#ff7b72",
    flame: "#ffa657",
    flameTip: "#ffe890",
  };

  /** The angle of `v`. @param {Pt} v */
  const ang = (v) => Math.atan2(v[1], v[0]);
  /** @param {Pt} a @param {Pt} b */
  const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

  // ---- the bow ---------------------------------------------------------------------

  /** The bow hand: held out toward the foe, a little past the rim. @param {Pt} c @param {Pt} t */
  const grip = (c, t) => add(c, dir(c, t), u(BODY + 5));

  /**
   * Where the nocked arrow is at `draw` (0 … 1): the renderer draws the
   * longbow's nock 1.5 u behind the grip at rest and 7 u further at full
   * draw (weapon-pose.ts, drawDepth), the head 13 u ahead of the nock.
   * @param {Pt} c @param {Pt} t
   */
  const nockGeom = (c, t, draw = 1) => {
    const d = dir(c, t);
    const side = rot(d, Math.PI / 2);
    const g = grip(c, t);
    const nock = add(g, d, -u(1.5 + 7 * draw));
    const tip = add(nock, d, u(13));
    return { d, side, grip: g, nock, tip };
  };

  /**
   * The bow in the hand as the renderer poses it: two limbs bowed toward
   * the foe, the string, and while `draw` is above 0 the nocked arrow. The
   * limbs close a little under draw. `dim` is a foe's bow. @param {Pt} c @param {Pt} t
   */
  const bow = (c, t, draw = 0, dim = false) => {
    const { d, side, grip: g, nock, tip } = nockGeom(c, t, draw);
    const half = u(11);
    const belly = u(5.5) * (1 - 0.22 * draw);
    const limb = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 12; i++) {
      const y = -1 + (2 * i) / 12;
      limb.push(add(add(g, side, y * half * (1 - 0.07 * draw)), d, belly * (1 - y * y)));
    }
    const top = limb[0];
    const bottom = limb[limb.length - 1];
    if (top === undefined || bottom === undefined) return "";
    const belly2 = limb.map((p) => add(p, d, u(0.9)));
    let s =
      line(limb, STEEL.iron, u(3.4), 1) +
      line(limb, dim ? STEEL.foeSteel : ARROW.shaft, u(1.8), 1) +
      line(belly2.slice(2, 11), STEEL.edge, u(0.6), 0.85) +
      line([top, nock, bottom], STEEL.edge, u(0.8), 1);
    if (draw > 0) {
      s +=
        line([nock, add(tip, d, -u(2.2))], STEEL.iron, u(2.2), 1) +
        line([nock, add(tip, d, -u(2.2))], ARROW.shaftLit, u(0.9), 1) +
        poly(
          [tip, add(add(tip, d, -u(3)), side, -u(1.5)), add(add(tip, d, -u(3)), side, u(1.5))],
          STEEL.steel,
          1,
        );
    }
    s += disc(g[0], g[1], u(1.6), STEEL.iron, 1);
    return s;
  };

  /**
   * The point: the skill tell on the nocked arrow. The arrowhead lit, a
   * steel four-point star at it growing with `k` through the draw, and the
   * green vanes at the nock. `elite` rims the star gold. @param {Pt} c @param {Pt} t
   */
  const point = (c, t, draw = 1, k = 1, elite = false) => {
    const { d, side, nock, tip } = nockGeom(c, t, draw);
    let s = "";
    for (const sg of [-1, 1]) {
      const a = add(nock, d, u(1));
      const b = add(nock, d, u(5));
      s += poly([a, add(a, side, sg * u(2.4)), add(b, side, sg * u(1.2)), b], ARROW.fletch, 0.95);
    }
    s += line([add(tip, d, -u(3)), tip], STEEL.edge, u(0.8), 1);
    if (k <= 0) return s;
    if (elite) s += V.star(tip, u(3.6) * k, STEEL.eliteGold, 0.9);
    s += V.star(tip, u(2.8) * k, STEEL.edge, 0.95);
    return s;
  };

  // ---- the arrow in flight ---------------------------------------------------------

  /**
   * The arrow with its tip at `p` heading `d`, the renderer's sprite's
   * proportions (24 u tip to tail, an 8 u head): the wood shaft with its lit
   * top, the steel head with a lit spine, and on a skill arrow the green
   * vanes. `plain` is the renderer's own sprite, no vanes. `needle` is
   * Needling Shot's thin shaft and small head. `a` is the whole's opacity,
   * the sprite's 0.12 s fade after landing. @param {Pt} p @param {Pt} d
   * @param {{ plain?: boolean, needle?: boolean, a?: number }} [o]
   */
  const arrow = (p, d, o = {}) => {
    const side = rot(d, Math.PI / 2);
    const headL = u(o.needle ? 5 : 8);
    const tail = add(p, d, -u(24));
    const neck = add(p, d, -headL);
    const w = o.needle ? 0.9 : 1.6;
    let s =
      line([tail, neck], STEEL.iron, u(w + 1.4), 1) +
      line([tail, neck], ARROW.shaft, u(w), 1) +
      line([add(tail, side, -u(0.35)), add(neck, side, -u(0.35))], ARROW.shaftLit, u(0.45), 0.95);
    const hw = u(o.needle ? 1.3 : 2.2);
    s += poly(
      [p, add(neck, side, -hw), add(neck, side, hw)],
      STEEL.steel,
      1,
      `stroke="${STEEL.iron}" stroke-width="${f(u(1.2))}" stroke-linejoin="round" paint-order="stroke"`,
    );
    s += line([add(neck, d, u(1)), add(p, d, -u(1.2))], STEEL.edge, u(0.6), 1);
    if (!o.plain) {
      for (const sg of [-1, 1]) {
        const a = add(tail, d, u(1));
        const b = add(tail, d, u(6.5));
        s += poly(
          [a, add(a, side, sg * u(2.6)), add(b, side, sg * u(1.1)), b],
          ARROW.fletch,
          0.95,
          `stroke="${ARROW.fletchDark}" stroke-width="${f(u(0.5))}"`,
        );
      }
    }
    return o.a === undefined ? s : `<g opacity="${f(o.a)}">${s}</g>`;
  };

  /**
   * The smear: the motion blur behind the arrowhead at `p` heading `d`. A
   * tapered steel streak from just behind the head back 38 u, times `fast`
   * (Needling Shot flies at 1.5, Focused Shot at 3), lit along its spine
   * for the first two thirds, an iron hairline under it so pale floors keep
   * it. `elite` runs a gold hairline along its top. `shriek` adds Screaming
   * Shot's two outer speed lines. Draw it under the arrow. @param {Pt} p @param {Pt} d
   * @param {{ fast?: number, elite?: boolean, shriek?: boolean }} [o]
   */
  const smear = (p, d, o = {}) => {
    const side = rot(d, Math.PI / 2);
    const len = u(38 * Math.min(o.fast ?? 1, 2.2));
    const head = add(p, d, -u(4));
    const end = add(head, d, -len);
    const w0 = u(3.2);
    const streak = [
      add(head, side, -w0),
      add(head, side, w0),
      add(add(head, d, -len * 0.55), side, w0 * 0.55),
      end,
      add(add(head, d, -len * 0.55), side, -w0 * 0.55),
    ];
    const spineEnd = add(head, d, -len * 0.66);
    const spineMid = add(head, d, -len * 0.3);
    let s =
      poly(streak, STEEL.steel, 0.32) +
      line([add(head, side, w0 * 0.9), add(end, side, u(0.4))], STEEL.iron, u(0.8), 0.55) +
      line([head, spineMid], STEEL.edge, u(1.1), 0.95) +
      line([spineMid, spineEnd], STEEL.edge, u(0.9), 0.45);
    if (o.elite)
      s += line(
        [add(head, side, -w0 * 0.75), add(add(head, d, -len * 0.5), side, -w0 * 0.35)],
        STEEL.eliteGold,
        u(0.7),
        0.95,
      );
    if (o.shriek) {
      for (const sg of [-1, 1]) {
        const a = add(add(p, d, -u(10)), side, sg * u(5.5));
        s += line([a, add(a, d, -u(22))], STEEL.steel, u(0.8), 0.7);
        const b = add(add(p, d, -u(16)), side, sg * u(8.5));
        s += line([b, add(b, d, -u(14))], STEEL.steel, u(0.6), 0.5);
      }
    }
    return s;
  };

  /** The shot in the air: the smear under the arrow. @param {Pt} p @param {Pt} d
   * @param {{ fast?: number, elite?: boolean, shriek?: boolean, needle?: boolean }} [o] */
  const shot = (p, d, o = {}) => smear(p, d, o) + arrow(p, d, { needle: o.needle });

  /** A point `k` of the way from the bow's grip to the foe's chest, the arrow's line. @param {Pt} c @param {Pt} t */
  const flightAt = (c, t, k) => {
    const from = grip(c, t);
    const to = chest(t, c);
    return /** @type {Pt} */ ([from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]);
  };

  // ---- the land ----------------------------------------------------------------------

  /** The entry point: the chest, or 8 u lower for the legs. @param {Pt} t @param {Pt} c */
  const entryOf = (t, c, low = false) => (low ? add(chest(t, c), [0, 1], u(8)) : chest(t, c));

  /**
   * The shaft left standing in the body: the arrow's rear 18 u out of the
   * entry along the flight, vanes on. `hot` paints its end in the flame
   * colour (the brand); `barbs` adds two iron barbs at the entry (the
   * barb). @param {Pt} e @param {Pt} d
   */
  const stuck = (
    e,
    d,
    o = /** @type {{ hot?: boolean, barbs?: boolean, needle?: boolean }} */ ({}),
  ) => {
    const side = rot(d, Math.PI / 2);
    const tail = add(e, d, -u(18));
    const w = o.needle ? 0.9 : 1.6;
    let s =
      line([tail, e], STEEL.iron, u(w + 1.4), 1) +
      line([tail, e], o.hot ? ARROW.flame : ARROW.shaft, u(w), 1) +
      line(
        [add(tail, side, -u(0.35)), add(add(e, d, -u(3)), side, -u(0.35))],
        ARROW.shaftLit,
        u(0.45),
        0.9,
      );
    for (const sg of [-1, 1]) {
      const a = add(tail, d, u(1));
      const b = add(tail, d, u(6.5));
      s += poly(
        [a, add(a, side, sg * u(2.6)), add(b, side, sg * u(1.1)), b],
        ARROW.fletch,
        0.95,
        `stroke="${ARROW.fletchDark}" stroke-width="${f(u(0.5))}"`,
      );
    }
    if (o.barbs) {
      for (const sg of [-1, 1]) {
        const a = add(e, d, -u(4));
        s += line([a, add(add(a, d, -u(3)), side, sg * u(2.6))], STEEL.iron, u(1.6), 1);
      }
    }
    return s;
  };

  /**
   * The strike: where the arrow meets the body. The renderer's gold attack
   * star first (kept, as the Warrior's bite keeps it), four lit sparks
   * thrown back along the flight, an iron dot at the entry, and the shaft
   * standing. `low` lands it on the legs; `through` is the pierce, the head
   * out the far side; `k` scales the star and the sparks. @param {Pt} t @param {Pt} c
   * @param {{ low?: boolean, through?: boolean, k?: number, hot?: boolean, barbs?: boolean, needle?: boolean, noShaft?: boolean }} [o]
   */
  const strike = (t, c, o = {}) => {
    const k = o.k ?? 1;
    const d = dir(c, t);
    const e = entryOf(t, c, o.low);
    let s = V.star(e, u(4.5) * k, STEEL.gold, 0.9);
    for (let i = 0; i < 4; i++) {
      const a = ang(d) + Math.PI + (i - 1.5) * 0.55;
      const p0 = on(e, u(2.5), a);
      const p1 = on(e, u(7 + (i % 2) * 2.5) * k, a);
      s += line([p0, p1], STEEL.iron, u(2.2), 0.95) + line([p0, p1], STEEL.edge, u(1), 1);
    }
    if (o.through) {
      const exit = add(add(t, d, u(BODY - 2)), [0, -1], u(3) * (o.low ? -1.6 : 1));
      const tip = add(exit, d, u(7));
      const side = rot(d, Math.PI / 2);
      s +=
        line([exit, add(tip, d, -u(5))], STEEL.iron, u(3), 1) +
        line([exit, add(tip, d, -u(5))], ARROW.shaft, u(1.6), 1) +
        poly(
          [tip, add(add(tip, d, -u(6)), side, -u(2.2)), add(add(tip, d, -u(6)), side, u(2.2))],
          STEEL.steel,
          1,
          `stroke="${STEEL.iron}" stroke-width="${f(u(1.2))}" stroke-linejoin="round" paint-order="stroke"`,
        ) +
        line([add(tip, d, -u(5)), add(tip, d, -u(1))], STEEL.edge, u(0.6), 1);
    }
    if (!o.noShaft) s += stuck(e, d, { hot: o.hot, barbs: o.barbs, needle: o.needle });
    s += disc(e[0], e[1], u(1.3) * k, STEEL.ironDark, 1);
    return s;
  };

  /** The push: the Warrior's stamp, lighter, behind a foe a damage shot drove back. @param {Pt} t @param {Pt} c */
  const push = (t, c, k = 0.8) => V.stamp(t, c, k);

  // ---- the payoffs: the handover to the renderer's cues ------------------------------

  /**
   * The barb's dust: three puffs at the feet, behind the foe along the
   * flight, in the renderer's dust colour, the 400 ms before its crippled
   * cue takes over. @param {Pt} t @param {Pt} c @param {Rnd} rnd
   */
  const dustPuff = (t, c, rnd) => {
    const d = dir(c, t);
    const feet = /** @type {Pt} */ ([t[0], t[1] + u(BODY) * 0.6]);
    let s = "";
    for (let i = 0; i < 3; i++) {
      const p = add(add(feet, d, u(4 + i * 5)), rot(d, Math.PI / 2), u((rnd() - 0.5) * 8));
      s += disc(p[0], p[1], u(2 + rnd() * 1.6), ARROW.dust, 0.6 - i * 0.12);
    }
    return s;
  };

  /** The cut's drops: three off the entry, falling, in the renderer's drop colour. @param {Pt} t @param {Pt} c */
  const cutDrops = (t, c, low = false) => {
    const e = entryOf(t, c, low);
    let s = "";
    for (let i = 0; i < 3; i++) {
      const p = add(add(e, [0, 1], u(3 + i * 4.5)), [1, 0], u((i - 1) * 2.2));
      s +=
        line([add(p, [0, -1], u(1.8)), p], ARROW.drop, u(1.2), 0.9) +
        disc(p[0], p[1], u(1.4), ARROW.drop, 1);
    }
    return s;
  };

  /** The brand's tongues: three flames at the entry in the renderer's flame colour. @param {Pt} t @param {Pt} c */
  const brandFlames = (t, c) => {
    const e = entryOf(t, c);
    let s = "";
    for (let i = 0; i < 3; i++) {
      const b = add(e, [1, 0], u((i - 1) * 3.2));
      const h = u(5 + (i === 1 ? 2.5 : 0));
      s +=
        poly(
          [add(b, [1, 0], -u(1.8)), add(b, [0, -1], h), add(b, [1, 0], u(1.8))],
          ARROW.flame,
          0.95,
        ) +
        poly(
          [add(b, [1, 0], -u(0.8)), add(b, [0, -1], h * 0.55), add(b, [1, 0], u(0.8))],
          ARROW.flameTip,
          0.95,
        );
    }
    return s;
  };

  /**
   * The drain: a blue four-point star at the entry and two blue motes
   * rising off the foe's head and fading, Arcane's loss in Steel's one blue.
   * @param {Pt} t @param {Pt} c
   */
  const drain = (t, c) => {
    const e = entryOf(t, c);
    const h = head(t);
    return (
      V.star(e, u(3.8), STEEL.energy, 0.95) +
      disc(h[0] - u(2), h[1] - u(7), u(1.7), STEEL.energy, 0.95) +
      disc(h[0] + u(2.5), h[1] - u(13), u(1.4), STEEL.energy, 0.55)
    );
  };

  // ---- the renderer's cues, for context -------------------------------------------

  /** The renderer's crippled cue: dust trailing behind the feet of a moving body. @param {Pt} t @param {Pt} away */
  const dustCue = (t, away) => {
    let s = "";
    for (let i = 0; i < 3; i++) {
      const p = add(add(t, away, -u(BODY + 3 + i * 5)), [0, 1], u(BODY * 0.6 + (i % 2) * 2));
      s += disc(p[0], p[1], u(2.2 + i * 0.6), ARROW.dust, 0.55 - i * 0.15);
    }
    return s;
  };
  /** The renderer's bleeding cue: a drop falling off the body's side. @param {Pt} t */
  const dropCue = (t, phase = 0) =>
    disc(t[0] - u(3), t[1] + u(BODY + 2 + phase * 4), u(1.25), ARROW.drop, 1) +
    disc(t[0] + u(3), t[1] + u(BODY + 5 - phase * 4), u(1.25), ARROW.drop, 0.7);
  /** The renderer's burning cue: four flames on the body's upper rim. @param {Pt} t */
  const flameCue = (t) => {
    let s = "";
    const angles = [-2.4, -1.8, -1.3, -0.7];
    angles.forEach((a, i) => {
      const b = on(t, u(BODY - 1), a);
      const out = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
      const sideV = rot(out, Math.PI / 2);
      const h = u(4 + (i % 2) * 2);
      s +=
        poly([add(b, sideV, -u(1.6)), add(b, out, h), add(b, sideV, u(1.6))], ARROW.flame, 0.95) +
        poly(
          [add(b, sideV, -u(0.7)), add(b, out, h * 0.5), add(b, sideV, u(0.7))],
          ARROW.flameTip,
          0.95,
        );
    });
    return s;
  };

  return {
    ...V,
    ARROW,
    ang,
    dist,
    TAU,
    grip,
    nockGeom,
    bow,
    point,
    arrow,
    smear,
    shot,
    flightAt,
    entryOf,
    stuck,
    strike,
    push,
    dustPuff,
    cutDrops,
    brandFlames,
    drain,
    dustCue,
    dropCue,
    flameCue,
  };
};
