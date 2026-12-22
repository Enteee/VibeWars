// The Paragon's Spear Mastery kit for the #5273 study boards: board A, the
// wounds (docs/art/5273-steel-spears-study.md). It stacks on the Warrior's
// kit through `steelSweepVocab` (A's bite, star, speed, hand and chest; D's
// opener, drop and dust; E's crit and bar line) and adds only what a thrown
// spear needs:
//
// - THE JAVELIN in flight: the renderer's sprite is a bare steel head with
//   no shaft (public/icons/projectile/spear.svg). Ours draws the shaft behind
//   it, 30 u of the figure's own wood with a bronze binding at the neck and a
//   bronze butt, and the head's spine in THE PARAGON GOLD, the figure's
//   accent `#f0c850`. The gold is here and on the smear's spine, nowhere else.
// - THE SMEAR: Ranger A's streak, heavier and shorter: 30 u (38 u times the
//   spear's 700 u/s over the longbow's 880), 4.4 u wide at the head, its
//   spine gold. It is cut where it would enter a body's bar band.
// - THE BITE: the land. The renderer's gold star first, two heavy chips
//   thrown back along the flight, a 2 u iron dot at the entry, and THE
//   STANDING SPEAR: the shaft out of the entry along the flight, 22 u of it
//   showing, heavier than the arrow's shaft and with no vanes, bronze at its
//   butt. It is shortened to stay under every body's r+8 line in its column
//   and cut when less than 10 u would show. Life 0.35 s.
// - THE TEAR: Bleeding's land, the iron dot drawn out to a 6 u slit along the
//   flight with a wound-red core, handing over to the renderer's drop.
// - THE SPEAR OPENER: Deep Wound's land, D's opener turned across the flight
//   so the standing spear goes through its middle: a spear punches in where
//   an axe cuts along.
//
// Palette: nothing new is mixed. STEEL from A for the head, the chips and
// the outlines; the figure's `PARAGON_TONES` for the wood `#5a3a22`, the
// bronze `#9c6a30`, the cream `#f1e6cc` on the shaft's lit side and the gold
// `#f0c850`; elites take A's gold hairline along the smear's top edge and
// the standing shaft's top, never on the spine.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelSweepVocab } from "./steel-sweep-vocab.mjs";

/** @typedef {[number, number]} Pt */

/** @param {number} S px per game unit */
export const steelSpearVocab = (S) => {
  const V = steelSweepVocab(S);
  const { u, BODY, STEEL, dir, rot, add, on, hand, chest, star } = V;

  /** The Paragon's own colours (`character/definitions/paragon.ts`, PARAGON_TONES). */
  const PARAGON = {
    gold: "#f0c850",
    bronze: "#9c6a30",
    wood: "#5a3a22",
    cream: "#f1e6cc",
  };
  /** The shaft behind the head in flight, u. */
  const SHAFT = 30;
  /** The head, u, and its half width. */
  const HEAD = 9;
  const HEAD_HW = 2.6;
  /** The smear: 38 u times the spear's 700 u/s over the longbow's 880 u/s. */
  const SMEAR = Math.round((38 * 700) / 880);
  const SMEAR_W = 4.4;
  /** The standing spear: how much shows, its width, and the least that may show. */
  const SHOWING = 22;
  const STAND_W = 2.4;
  const SHOWING_MIN = 10;
  /** The bar band over a body, #5652's `overBand`: over r+8, within r+8 either side. */
  const BAND_LINE = BODY + 8;
  const COLUMN = BODY + 8;

  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  /** Whether `p`, grown by `hw` px, lies over body `b`'s r+8 line in its column. @param {Pt} p @param {Pt} b */
  const inBand = (p, b, hw = 0) =>
    Math.abs(p[0] - b[0]) <= u(COLUMN) + hw && p[1] - hw <= b[1] - u(BAND_LINE);
  /** @param {Pt} p @param {Pt[]} bodies */
  const inAnyBand = (p, bodies, hw = 0) => bodies.some((b) => inBand(p, b, hw));

  let clipN = 0;
  /**
   * A clip that leaves out every body's bar band: the whole panel less one
   * open-topped rect per body. Deterministic ids, so the png is too.
   * @param {Pt[]} bodies
   */
  const bandClip = (bodies) => {
    const id = `spearband${String(clipN++)}`;
    let d = "M-4000 -4000H4000V4000H-4000Z";
    for (const b of bodies) {
      const x0 = b[0] - u(COLUMN);
      const x1 = b[0] + u(COLUMN);
      const y = b[1] - u(BAND_LINE);
      d += `M${f(x0)} -4000H${f(x1)}V${f(y)}H${f(x0)}Z`;
    }
    return {
      open: `<clipPath id="${id}"><path d="${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id})">`,
      close: `</g>`,
    };
  };

  /** The throw starts at A's weapon hand: the renderer's spear is in the right hand. @param {Pt} c @param {Pt} t */
  const throwHand = (c, t) => hand(c, t);
  /** The entry: A's chest point, or 8 u lower for the legs. @param {Pt} t @param {Pt} c */
  const entryOf = (t, c, low = false) => (low ? add(chest(t, c), [0, 1], u(8)) : chest(t, c));
  /** A point `k` of the way from the hand to the entry, the spear's line. @param {Pt} c @param {Pt} t */
  const flightAt = (c, t, k, low = false) => {
    const from = throwHand(c, t);
    const to = entryOf(t, c, low);
    return /** @type {Pt} */ ([from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k]);
  };

  /**
   * The head at `p` heading `d`: a 9 u diamond in A's steel with the iron
   * outline, its spine in the Paragon gold (`plain`: the renderer's own
   * sprite, the spine in A's edge, no shaft). @param {Pt} p @param {Pt} d
   */
  const head = (p, d, plain = false) => {
    const side = rot(d, Math.PI / 2);
    const neck = add(p, d, -u(HEAD));
    const waist = add(p, d, -u(HEAD * 0.42));
    let s = poly(
      [p, add(waist, side, -u(HEAD_HW)), neck, add(waist, side, u(HEAD_HW))],
      STEEL.steel,
      1,
      `stroke="${STEEL.iron}" stroke-width="${f(u(1.2))}" stroke-linejoin="round" paint-order="stroke"`,
    );
    s += line(
      [add(neck, d, u(0.8)), add(p, d, -u(1.4))],
      plain ? STEEL.edge : PARAGON.gold,
      u(0.9),
      1,
    );
    return s;
  };

  /**
   * The shaft from `neck` back along `d` for `len` u: iron outline, the
   * figure's wood, a cream line on its upper side, a bronze binding at the
   * neck when `bind` and a bronze butt cap at its end. `elite` runs A's gold
   * hairline along its top. @param {Pt} neck @param {Pt} d @param {number} len @param {number} w
   * @param {{ bind?: boolean, elite?: boolean }} [o]
   */
  const shaft = (neck, d, len, w, o = {}) => {
    const bind = o.bind ?? true;
    const elite = o.elite ?? false;
    const side = rot(d, Math.PI / 2);
    const tail = add(neck, d, -u(len));
    let s =
      line([tail, neck], STEEL.iron, u(w + 1.4), 1) +
      line([tail, neck], PARAGON.wood, u(w), 1) +
      line(
        [add(tail, side, -u(w * 0.28)), add(neck, side, -u(w * 0.28))],
        PARAGON.cream,
        u(0.5),
        0.9,
      );
    if (bind)
      s += line([add(neck, d, -u(0.6)), add(neck, d, -u(3.6))], PARAGON.bronze, u(w + 0.8), 1);
    s += line([tail, add(tail, d, u(2.4))], PARAGON.bronze, u(w + 0.8), 1);
    if (elite)
      s += line(
        [add(tail, side, -u(w * 0.7)), add(neck, side, -u(w * 0.7))],
        STEEL.eliteGold,
        u(0.6),
        0.95,
      );
    return s;
  };

  /**
   * The javelin in flight at `p` heading `d`: the head and 30 u of shaft
   * behind it. `plain` is the renderer's sprite alone, the bare head. `a` is
   * the whole's opacity, the sprite's 0.12 s fade after a block or a miss.
   * @param {Pt} p @param {Pt} d @param {{ plain?: boolean, a?: number, elite?: boolean }} [o]
   */
  const javelin = (p, d, o = {}) => {
    let s = "";
    if (!o.plain) s += shaft(add(p, d, -u(HEAD)), d, SHAFT, 1.9, { elite: o.elite });
    s += head(p, d, o.plain);
    return o.a === undefined ? s : `<g opacity="${f(o.a)}">${s}</g>`;
  };

  /**
   * The smear: the motion blur behind the head at `p` heading `d`. A
   * tapered steel streak from behind the head back 30 u, 4.4 u wide, its
   * spine in the Paragon gold for the first two thirds and an iron hairline
   * under it so pale floors keep it. `elite` runs A's gold hairline along
   * its top edge. `bodies` cuts it where it would enter a bar band. Draw it
   * under the javelin. @param {Pt} p @param {Pt} d
   * @param {{ elite?: boolean, bodies?: Pt[] }} [o]
   */
  const smear = (p, d, o = {}) => {
    const side = rot(d, Math.PI / 2);
    const len = u(SMEAR);
    const back = add(p, d, -u(HEAD + 1));
    const end = add(back, d, -len);
    const w0 = u(SMEAR_W);
    const streak = [
      add(back, side, -w0),
      add(back, side, w0),
      add(add(back, d, -len * 0.5), side, w0 * 0.6),
      end,
      add(add(back, d, -len * 0.5), side, -w0 * 0.6),
    ];
    const spineMid = add(back, d, -len * 0.33);
    const spineEnd = add(back, d, -len * 0.66);
    let s =
      poly(streak, STEEL.steel, 0.36) +
      line([add(back, side, w0 * 0.9), add(end, side, u(0.4))], STEEL.iron, u(0.9), 0.55) +
      line([back, spineMid], PARAGON.gold, u(1.3), 0.95) +
      line([spineMid, spineEnd], PARAGON.gold, u(1), 0.45);
    if (o.elite)
      s += line(
        [add(back, side, -w0 * 0.8), add(add(back, d, -len * 0.5), side, -w0 * 0.4)],
        STEEL.eliteGold,
        u(0.7),
        0.95,
      );
    if (o.bodies && o.bodies.length > 0) {
      const clip = bandClip(o.bodies);
      s = clip.open + s + clip.close;
    }
    return s;
  };

  /** The shot in the air: the smear under the javelin. @param {Pt} p @param {Pt} d
   * @param {{ elite?: boolean, bodies?: Pt[], a?: number }} [o] */
  const shot = (p, d, o = {}) =>
    smear(p, d, { elite: o.elite, bodies: o.bodies }) + javelin(p, d, { elite: o.elite, a: o.a });

  /**
   * How much of the standing spear may show out of entry `e` along `-d`
   * before its butt (grown 1.5 u) would enter any body's bar band: 22 u in
   * the clear, less under a line, 0 when less than 10 u is left. Walked in
   * 1 u steps. @param {Pt} e @param {Pt} d @param {Pt[]} bodies
   */
  const standLength = (e, d, bodies) => {
    let len = 0;
    for (let i = 1; i <= SHOWING; i++) {
      if (inAnyBand(add(e, d, -u(i)), bodies, u(1.5))) break;
      len = i;
    }
    return len < SHOWING_MIN ? 0 : len;
  };

  /**
   * The standing spear: the shaft out of the entry `e` along the flight
   * `d`, `show` u of it, no vanes, bronze at the butt, the head inside the
   * body. `elite` runs A's hairline along its top. @param {Pt} e @param {Pt} d
   */
  const standing = (e, d, show = SHOWING, elite = false) =>
    show <= 0 ? "" : shaft(add(e, d, u(1.5)), d, show + 1.5, STAND_W, { bind: false, elite });

  /** The tear: Bleeding's entry, the dot drawn out to a 6 u slit along the flight, wound-red at its core. @param {Pt} e @param {Pt} d */
  const tear = (e, d) => {
    const a = add(e, d, -u(3.2));
    const b = add(e, d, u(2.8));
    return (
      line([a, b], STEEL.ironDark, u(2.6), 1) +
      line([add(a, d, u(0.8)), add(b, d, -u(0.8))], STEEL.wound, u(1), 1)
    );
  };

  /**
   * The bite: where the spear meets the body. The renderer's gold star
   * first (kept, as every Steel board keeps it), two heavy chips thrown back
   * along the flight (iron over steel), the entry (a 2 u iron dot, or the
   * tear), and the standing spear, shortened or cut by `bodies`' bands.
   * `low` lands it on the legs; `k` scales the star and the chips. @param {Pt} t @param {Pt} c
   * @param {{ low?: boolean, k?: number, tear?: boolean, elite?: boolean, bodies?: Pt[], noStand?: boolean }} [o]
   */
  const bite = (t, c, o = {}) => {
    const k = o.k ?? 1;
    const d = dir(c, t);
    const e = entryOf(t, c, o.low);
    const bodies = o.bodies ?? [c, t];
    let s = star(e, u(4.5) * k, STEEL.gold, 0.9);
    for (const sg of [-1, 1]) {
      const a = ang(d) + Math.PI + sg * 0.5;
      const p0 = on(e, u(3), a);
      const p1 = on(e, u(8.5) * k, a);
      s += line([p0, p1], STEEL.iron, u(3), 0.95) + line([p0, p1], STEEL.steel, u(1.4), 1);
    }
    if (!o.noStand) s += standing(e, d, standLength(e, d, bodies), o.elite);
    s += o.tear ? tear(e, d) : disc(e[0], e[1], u(2) * k, STEEL.ironDark, 1);
    return s;
  };

  /**
   * The spear opener: the Deep Wound a spear punched. D's opener's stain,
   * core and lit lips, turned across the flight so the standing spear goes
   * through its middle: a 10 u gape across the line at the entry, pried
   * apart, and three dark drops falling from its lower lip. D's is along
   * the chop; this is across the thrust. @param {Pt} t @param {Pt} c
   * @param {{ low?: boolean, hold?: number }} [o]
   */
  const spearOpener = (t, c, o = {}) => {
    const hold = o.hold ?? 1;
    const e = entryOf(t, c, o.low);
    const d = dir(c, t);
    const across = rot(d, Math.PI / 2);
    const a = add(e, across, -u(5));
    const b = add(e, across, u(5));
    const mid = add(e, d, -u(1.2));
    let s =
      line([a, mid, b], STEEL.stain, u(4.6), hold) +
      line([a, mid, b], STEEL.wound, u(2.2), hold) +
      line([add(a, d, u(2)), add(mid, d, u(2))], STEEL.edge, u(0.7), 0.9 * hold) +
      line([add(mid, d, -u(2)), add(b, d, -u(2))], STEEL.edge, u(0.7), 0.9 * hold);
    for (let i = 0; i < 3; i++) {
      const p = add(add(e, [0, 1], u(5 + i * 3.5)), [1, 0], u((i - 1) * 2));
      s += disc(p[0], p[1], u(1.4 - i * 0.3), STEEL.stain, 0.95 * hold);
    }
    return s;
  };

  /**
   * The renderer's upright spear in the figure's hand, for context: a short
   * wood line at A's hand with the head up, the figure's own. Not drawn
   * while the spear is away. @param {Pt} c @param {Pt} t
   */
  const heldSpear = (c, t) => {
    const h = throwHand(c, t);
    const top = add(h, [0, -1], u(12));
    const bot = add(h, [0, 1], u(8));
    return (
      line([bot, top], STEEL.iron, u(2.6), 1) +
      line([bot, top], PARAGON.wood, u(1.4), 1) +
      poly(
        [add(top, [0, -1], u(4)), add(top, [1, 0], u(1.6)), add(top, [-1, 0], u(1.6))],
        STEEL.steel,
        1,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.9))}" stroke-linejoin="round" paint-order="stroke"`,
      )
    );
  };

  /** The renderer's ground line under a projectile: a soft black bar on the floor under the head. @param {Pt} p @param {Pt} d */
  const groundLine = (p, d) => {
    const g = add(p, [0, 1], u(10));
    return line([add(g, d, -u(10)), add(g, d, u(10))], "#000", u(2), 0.35);
  };

  return {
    ...V,
    PARAGON,
    SHAFT,
    HEAD,
    SMEAR,
    SMEAR_W,
    SHOWING,
    SHOWING_MIN,
    STAND_W,
    ang,
    dist,
    inBand,
    inAnyBand,
    bandClip,
    throwHand,
    entryOf,
    flightAt,
    head,
    shaft,
    javelin,
    smear,
    shot,
    standLength,
    standing,
    tear,
    bite,
    spearOpener,
    heldSpear,
    groundLine,
  };
};
