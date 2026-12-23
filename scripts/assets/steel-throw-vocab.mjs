// The Paragon's Spear Mastery kit for the #5273 study boards: board B, the
// throws and their riders (docs/art/5273-steel-throws-study.md). It stacks
// on board A's kit (`steelSpearVocab`: the javelin, the smear, the bite, the
// standing spear and its clamp, the band clip) and changes nothing it
// borrows. It adds only what the riders need:
//
// - THE ELEMENT HEAD: Spear of Lightning's and Blazing Spear's head with the
//   blade (waist to tip) tinted in the element's own colour and the smear's
//   two long edges in the element's edge colour. The gold spine stays, A's
//   decision 1: the element is on the blade, the gold on the spine, and the
//   gold is gone at the land as it is on every spear.
// - THE ENTRY SPARK: lightning's land, five short Air-pale sparks thrown
//   back from the entry along the flight, over A's iron dot. The Air family's
//   palette, borrowed for 400 ms, never its bolt or its javelin of light.
// - THE BRAND: Blazing's land is Ranger A's brand (`brandFlames`) at the
//   entry, handing over to the renderer's Burning cue (`flameCue`).
// - THE SPEAR PIN: Disrupting Throw's interrupt. Ranger B's pin (the spark
//   and the two ticks at the near hand, the star at the chest) with A's
//   standing spear through the hand instead of the arrow's vaned shaft, the
//   clamp against every band as A's.
// - THE LONG SMEAR: Mighty Throw's x3 flight, A's smear at three times its
//   length and never past the hand it left, with Ranger C's call ahead to the
//   aim point.
// - THE HOLY FEET and THE SPOKE: Holy Spear's splash. A steel hairline from
//   the target's chest to each splashed foe's chest, cut at every band, and
//   a low white flash at each splashed foe's feet in Holy's white with
//   Holy's warm edge, never the Paragon gold and never a ray from above.
//
// Palette: nothing new is mixed. The element tints are the Air study's pale
// and glow and the renderer's flame (Ranger A's `ARROW.flame`/`flameTip`);
// the holy feet are the Holy study's core, light and edge. Everything else
// is A's STEEL and the figure's PARAGON tones.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelArrowVocab } from "./steel-arrow-vocab.mjs";
import { steelInterruptVocab } from "./steel-interrupt-vocab.mjs";
import { steelSpearVocab } from "./steel-spear-vocab.mjs";
import { steelVolleyVocab } from "./steel-volley-vocab.mjs";

/** @typedef {[number, number]} Pt */

/** @param {number} S px per game unit */
export const steelThrowVocab = (S) => {
  const V = steelSpearVocab(S);
  /** Ranger A: the brand and the renderer's Burning cue. */
  const R = steelArrowVocab(S);
  /** Ranger B: the pin's hand point, the pin and the daze. */
  const I = steelInterruptVocab(S);
  /** Ranger C: the call. */
  const Vo = steelVolleyVocab(S);
  const {
    u,
    BODY,
    STEEL,
    PARAGON,
    HEAD,
    SMEAR,
    SMEAR_W,
    dir,
    rot,
    add,
    on,
    ang,
    dist,
    chest,
    star,
    head,
    shaft,
    entryOf,
    throwHand,
    standing,
    standLength,
    bite,
  } = V;

  /**
   * The two element tints, borrowed and never mixed: Air's pale and glow
   * (`air-study-vocab.mjs`, AIR.pale/AIR.glow) and the renderer's flame
   * (Ranger A's ARROW.flame/ARROW.flameTip, the Burning cue's own).
   */
  const ELEMENT = {
    lightning: { blade: "#e9e2ff", edge: "#a77bff" },
    fire: { blade: "#ffa657", edge: "#ffe890" },
  };
  /** Holy's white and its warm edge (`holy-study-vocab.mjs`, HOLY.core/light/edge), for the splashed feet only. */
  const HOLY = { core: "#fffaf0", light: "#ffe9b0", edge: "#a87a2a" };
  /** A's head half width, u (`steel-spear-vocab.mjs` HEAD_HW, not exported). */
  const HEAD_HW = 2.6;
  /** The long smear's multiplier: Mighty Throw's `flightSpeed.multiplier`. */
  const MIGHTY = 3;
  /** The holy feet: the flash's half width and the ticks' height, u. Well under r+8 by construction. */
  const FEET_HW = 7;
  const FEET_TICK = 7;

  const BAND_LINE = BODY + 8;
  const COLUMN = BODY + 8;
  let clipN = 0;
  /**
   * A's band clip with this kit's own ids, so a board that draws two kits
   * (study zoom and game zoom) never shares a clip id between them.
   * @param {Pt[]} bodies
   */
  const clipBands = (bodies) => {
    const id = `throwband${String(S)}x${String(clipN++)}`;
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
  /** Wrap `s` in the band clip when there are bodies. @param {string} s @param {Pt[] | undefined} bodies */
  const clipped = (s, bodies) => {
    if (!bodies || bodies.length === 0) return s;
    const c = clipBands(bodies);
    return c.open + s + c.close;
  };

  // ---- the element head ----------------------------------------------------------------

  /**
   * A's head with the blade tinted: the waist-to-tip diamond half filled in
   * the element's blade colour over A's steel, the iron outline and the gold
   * spine kept. @param {Pt} p @param {Pt} d @param {keyof typeof ELEMENT} el
   */
  const elementHead = (p, d, el) => {
    const tint = ELEMENT[el];
    const side = rot(d, Math.PI / 2);
    const waist = add(p, d, -u(HEAD * 0.42));
    const neck = add(p, d, -u(HEAD));
    let s = head(p, d);
    s += poly(
      [
        add(p, d, -u(0.6)),
        add(waist, side, -u(HEAD_HW * 0.82)),
        add(waist, side, u(HEAD_HW * 0.82)),
      ],
      tint.blade,
      0.9,
    );
    s += line([add(neck, d, u(0.8)), add(p, d, -u(1.4))], PARAGON.gold, u(0.9), 1);
    return s;
  };

  /**
   * A's smear with its two long edges run in the element's edge colour,
   * from behind the head to half way back, over A's streak. The gold spine
   * is A's. `bodies` cuts it where it would enter a bar band.
   * @param {Pt} p @param {Pt} d @param {keyof typeof ELEMENT} el
   * @param {{ bodies?: Pt[], elite?: boolean }} [o]
   */
  const elementSmear = (p, d, el, o = {}) => {
    const tint = ELEMENT[el];
    const side = rot(d, Math.PI / 2);
    const len = u(SMEAR);
    const back = add(p, d, -u(HEAD + 1));
    const w0 = u(SMEAR_W);
    let s = "";
    for (const sg of [-1, 1]) {
      const a = add(back, side, sg * w0 * 0.95);
      const b = add(add(back, d, -len * 0.5), side, sg * w0 * 0.55);
      s += line([a, b], tint.edge, u(0.8), 0.85);
    }
    return V.smear(p, d, { bodies: o.bodies, elite: o.elite }) + clipped(s, o.bodies);
  };

  /**
   * The element shot in the air: the element smear, A's shaft and the
   * element head. @param {Pt} p @param {Pt} d @param {keyof typeof ELEMENT} el
   * @param {{ bodies?: Pt[], a?: number }} [o]
   */
  const elementShot = (p, d, el, o = {}) => {
    const s =
      elementSmear(p, d, el, { bodies: o.bodies }) +
      shaft(add(p, d, -u(HEAD)), d, V.SHAFT, 1.9, {}) +
      elementHead(p, d, el);
    return o.a === undefined ? s : `<g opacity="${f(o.a)}">${s}</g>`;
  };

  // ---- the lands -------------------------------------------------------------------------

  /**
   * The entry spark: lightning's land. Five short sparks thrown back from
   * the entry along the flight in Air's pale over Air's glow, and a small
   * pale four-point star on A's iron dot. 400 ms, then the renderer's floats
   * are the read. `k` scales it. @param {Pt} t @param {Pt} c
   */
  const entrySpark = (t, c, k = 1) => {
    const d = dir(c, t);
    const e = entryOf(t, c);
    const a0 = ang(d) + Math.PI;
    let s = "";
    for (let i = 0; i < 5; i++) {
      const a = a0 + (i - 2) * 0.42;
      const p0 = on(e, u(3.2), a);
      const p1 = on(e, u(6 + (i % 2) * 2.5) * k, a);
      s +=
        line([p0, p1], ELEMENT.lightning.edge, u(1.6), 0.6) +
        line([p0, p1], ELEMENT.lightning.blade, u(0.7), 1);
    }
    s +=
      star(e, u(3) * k, ELEMENT.lightning.edge, 0.9, 4) +
      star(e, u(1.8) * k, ELEMENT.lightning.blade, 1, 4);
    return s;
  };

  /** The brand: Blazing's land, Ranger A's three tongues at the entry, unchanged. @param {Pt} t @param {Pt} c */
  const brand = (t, c) => R.brandFlames(t, c);

  /**
   * The spear pin: Disrupting Throw's interrupt. Ranger B's pin at the near
   * hand (the chest star, the two ticks, the spark) with A's standing spear
   * through the hand in place of the arrow's shaft, shortened or cut by
   * `bodies`' bands as every standing spear is. A's iron dot at the hand.
   * @param {Pt} t @param {Pt} c @param {{ k?: number, bodies?: Pt[], noStar?: boolean }} [o]
   */
  const spearPin = (t, c, o = {}) => {
    const h = I.pinAt(t, c);
    const d = dir(c, h);
    const bodies = o.bodies ?? [c, t];
    return (
      I.pin(t, c, { k: o.k, noShaft: true, noStar: o.noStar }) +
      standing(h, d, standLength(h, d, bodies)) +
      disc(h[0], h[1], u(1.6), STEEL.ironDark, 1)
    );
  };

  /** Ranger B's daze from the entry to the head: Stunning Strike's stars. @param {Pt} t @param {Pt} c */
  const stun = (t, c) => I.daze(t, c, entryOf(t, c));

  // ---- the long smear ----------------------------------------------------------------------

  /**
   * The long smear: A's smear at `mult` times its length (Mighty Throw's
   * x3), never trailing past the throw hand at `c`, the gold spine on its
   * first third and faded on the second as A's. `bodies` cuts it at bands.
   * @param {Pt} p @param {Pt} d @param {Pt} c
   * @param {{ bodies?: Pt[], mult?: number }} [o]
   */
  const longSmear = (p, d, c, o = {}) => {
    const mult = o.mult ?? MIGHTY;
    const side = rot(d, Math.PI / 2);
    const back = add(p, d, -u(HEAD + 1));
    const toHand = Math.max(u(4), dist(back, throwHand(c, p)) - u(2));
    const len = Math.min(u(SMEAR) * mult, toHand);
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
    const s =
      poly(streak, STEEL.steel, 0.36) +
      line([add(back, side, w0 * 0.9), add(end, side, u(0.4))], STEEL.iron, u(0.9), 0.55) +
      line([back, spineMid], PARAGON.gold, u(1.3), 0.95) +
      line([spineMid, spineEnd], PARAGON.gold, u(1), 0.45);
    return clipped(s, o.bodies);
  };

  /**
   * Mighty Throw in the air: the long smear, A's javelin and Ranger C's call
   * ahead to the aim point `t` (the frame's `to`). @param {Pt} p @param {Pt} d
   * @param {Pt} c @param {Pt} t @param {{ bodies?: Pt[] }} [o]
   */
  const mightyShot = (p, d, c, t, o = {}) =>
    longSmear(p, d, c, { bodies: o.bodies }) + V.javelin(p, d) + Vo.call(p, chest(t, c));

  // ---- the holy splash -----------------------------------------------------------------------

  /**
   * The spoke: a steel hairline from the target's chest to a splashed foe's
   * chest, iron under steel, an iron dot at the far end; Ranger C's call
   * without the ring. Cut at every band in `bodies`. @param {Pt} from @param {Pt} to
   * @param {Pt[]} [bodies]
   */
  const spoke = (from, to, bodies) => {
    const d = dir(from, to);
    const a = add(from, d, u(BODY * 0.5));
    const b = add(to, d, -u(BODY * 0.55));
    const s =
      line([a, b], STEEL.iron, u(1.6), 0.5) +
      line([a, b], STEEL.edge, u(0.6), 0.9) +
      disc(b[0], b[1], u(1.3), STEEL.iron, 0.95);
    return clipped(s, bodies);
  };

  /**
   * The holy feet: a low white flash at a splashed foe's feet. An ellipse
   * ring in Holy's warm edge with Holy's light inside, a white core, and
   * three short white ticks rising no higher than the body's middle. It
   * never reaches a band: it sits below the body's centre. `k` is the beat,
   * 0 just lit and 1 full. @param {Pt} t
   */
  const holyFeet = (t, k = 1) => {
    const fy = t[1] + u(BODY * 0.85);
    const hw = u(FEET_HW) * (0.6 + 0.4 * k);
    const hh = hw * 0.36;
    let s =
      `<ellipse cx="${f(t[0])}" cy="${f(fy)}" rx="${f(hw)}" ry="${f(hh)}" fill="${HOLY.light}" fill-opacity="0.55" stroke="${HOLY.edge}" stroke-width="${f(u(0.9))}"/>` +
      `<ellipse cx="${f(t[0])}" cy="${f(fy)}" rx="${f(hw * 0.45)}" ry="${f(hh * 0.45)}" fill="${HOLY.core}" fill-opacity="0.95"/>`;
    for (let i = -1; i <= 1; i++) {
      const x = t[0] + i * hw * 0.5;
      const top = fy - u(FEET_TICK) * (i === 0 ? 1 : 0.7) * k;
      s +=
        line(
          [
            [x, fy - hh * 0.3],
            [x, top],
          ],
          HOLY.edge,
          u(1.5),
          0.7,
        ) +
        line(
          [
            [x, fy - hh * 0.3],
            [x, top],
          ],
          HOLY.core,
          u(0.7),
          1,
        );
    }
    return s;
  };

  /**
   * Holy Spear's splash: a spoke from the target `t` to each splashed foe
   * and the holy feet under each. The target gets the bite and nothing of
   * this. `bodies` is every body on the frame. @param {Pt} t @param {Pt[]} others
   * @param {{ bodies?: Pt[], k?: number }} [o]
   */
  const holySplash = (t, others, o = {}) => {
    const bodies = o.bodies ?? [t, ...others];
    let s = "";
    for (const q of others) s += spoke(t, q, bodies);
    for (const q of others) s += holyFeet(q, o.k ?? 1);
    return s;
  };

  /** The renderer's Burning cue on a body, Ranger A's stand-in. @param {Pt} t */
  const burningCue = (t) => R.flameCue(t);

  /**
   * The bite with a rider: A's bite, then the payoff named by `rider`.
   * @param {Pt} t @param {Pt} c
   * @param {{ rider?: "spark" | "brand" | "stun" | "breaker" | "none", elite?: boolean, bodies?: Pt[], k?: number, low?: boolean }} [o]
   */
  const riddenBite = (t, c, o = {}) => {
    let s = bite(t, c, { elite: o.elite, bodies: o.bodies, k: o.k, low: o.low });
    switch (o.rider) {
      case "spark":
        s += entrySpark(t, c, o.k);
        break;
      case "brand":
        s += brand(t, c);
        break;
      case "stun":
        s += stun(t, c);
        break;
      case "breaker":
        s += V.unstance(t, c);
        break;
      default:
        break;
    }
    return s;
  };

  return {
    ...V,
    ELEMENT,
    HOLY,
    MIGHTY,
    FEET_HW,
    FEET_TICK,
    clipBands,
    clipped,
    elementHead,
    elementSmear,
    elementShot,
    entrySpark,
    brand,
    spearPin,
    stun,
    longSmear,
    mightyShot,
    spoke,
    holyFeet,
    holySplash,
    burningCue,
    riddenBite,
    pinAt: I.pinAt,
    pin: I.pin,
    daze: I.daze,
    call: Vo.call,
    arrowPin: I.pin,
    arrowShot: R.shot,
    arrowStrike: R.strike,
  };
};
