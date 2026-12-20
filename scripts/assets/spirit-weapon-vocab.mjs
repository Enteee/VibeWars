// The Spirit weapon-spell vocabulary for the signature studies (#5273):
// Communing board B (#5514) on top of board A's kit (`spirit-study-vocab.mjs`).
// Board A bound a spirit to the ground; this board binds a spirit's power to
// a LIVING body: to an ally's weapon (the six weapon spells), to a foe's feet
// or blade (the two hexes), to the caster's own shoulders (Armor of
// Unfeeling), to the caster's hand (the held ashes of Mighty Was Vorizun) and
// to a summoned creature (Signet of Ghostly Might). Spirit still condenses
// inward and settles, and iron still binds: here the chain is laid from the
// caster's hand to the body, not to the ground, and it ends in a CUFF, two
// iron links shut around the hand (or the hem, or the shoulders), with a 5
// unit iron TAG hanging off it that names the skill, as board A's chest mark
// names the spirit. The ash settles as a BAND on the blade, and leaves as ash
// does: it drifts off, the cuff springs open and the links drop.
//
// Restoration board C, Channeling board F and Spawning board I take the cuff,
// the band and the tag as they are for their weapon spells; Restoration D and
// Channeling H take the held urn for their "Was" items. Nothing here recolours
// board A: it imports the kit and adds to it. The weapon in the hand is the
// Steel kit's, as weapon-pose.ts poses it, so the ally's blade is the one the
// renderer already draws.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { spiritVocab } from "./spirit-study-vocab.mjs";
import { steelVocab } from "./steel-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"brutal" | "ghostly" | "guided" | "sundering" | "vital" | "quickening" | "chains" | "dulled" | "unfeeling" | "vorizun" | "might"} Tag */
/** @typedef {"cuff" | "feet" | "blade" | "shoulders" | "hand" | "collar"} Seat */

/** The eleven, where each sits on the body and the tag it hangs. */
export const TAGS = /** @type {Record<Tag, { seat: Seat, mark: string }>} */ ({
  brutal: { seat: "cuff", mark: "the weight" },
  ghostly: { seat: "cuff", mark: "the hollow" },
  guided: { seat: "cuff", mark: "the point" },
  sundering: { seat: "cuff", mark: "the cleft" },
  vital: { seat: "cuff", mark: "the full ring" },
  quickening: { seat: "cuff", mark: "the wheel" },
  chains: { seat: "feet", mark: "the shackle" },
  dulled: { seat: "blade", mark: "the blunt" },
  unfeeling: { seat: "shoulders", mark: "the shell" },
  vorizun: { seat: "hand", mark: "the lidded urn" },
  might: { seat: "collar", mark: "the crown" },
});

export const spiritWeaponVocab = (/** @type {number} */ S) => {
  const V = spiritVocab(S);
  const W = steelVocab(S);
  const { u, SPIRIT, TAU, dir, step, perp, at, along, flake, ashDrift, chain, stake } = V;

  // ---- the weapon and its points ----------------------------------------------------

  /** The weapon hand of a body at `c` facing `t`: the Steel kit's. @param {Pt} c @param {Pt} t */
  const hand = (c, t) => W.hand(c, t);
  /** The off hand, the shield side. @param {Pt} c @param {Pt} t */
  const offHand = (c, t) => W.offHand(c, t);
  /** The resting blade's direction. @param {Pt} c @param {Pt} t */
  const restDir = (c, t) => W.rot(dir(c, t), -1.0);
  /** The resting blade's tip, the renderer's `tip` on the onBody frame. @param {Pt} c @param {Pt} t */
  const tipOf = (c, t) => W.add(hand(c, t), restDir(c, t), u(17));
  /** The weapon as the renderer poses it. @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} [pose] @param {boolean} [dim] */
  const weapon = (c, t, pose = "rest", dim = false) => W.weapon(c, t, pose, dim);

  // ---- the tag -------------------------------------------------------------------------

  /**
   * The tag: a 5 unit iron glyph on an ash disc, board A's mark grammar on
   * board B's eleven. `lit` spends the core on the one beat the payoff
   * really happened. @param {Tag} kind @param {Pt} p @param {number} [k] @param {boolean} [lit] @param {number} [a]
   */
  const tag = (kind, p, k = 1, lit = false, a = 1) => {
    const g = (/** @type {number} */ n) => n * S * k;
    const ink = lit ? SPIRIT.core : SPIRIT.iron;
    const edge = lit ? SPIRIT.core : SPIRIT.ironLit;
    const [x, y] = p;
    let s = disc(x, y, g(3.6), SPIRIT.ash, 0.9 * a);
    s += disc(x + g(0.5), y + g(0.5), g(3.2), SPIRIT.ashDark, 0.5 * a);
    const st = (/** @type {Pt[]} */ pts, w = 1.2) => line(pts, ink, g(w), a);
    switch (kind) {
      case "brutal": // the weight: a filled block, lit top
        s += poly(
          [
            [x - g(2.2), y - g(1.8)],
            [x + g(2.2), y - g(1.8)],
            [x + g(2.2), y + g(2.0)],
            [x - g(2.2), y + g(2.0)],
          ],
          ink,
          a,
        );
        s += line(
          [
            [x - g(2.2), y - g(1.8)],
            [x + g(2.2), y - g(1.8)],
          ],
          edge,
          g(0.7),
          0.9 * a,
        );
        break;
      case "ghostly": // the hollow: an open diamond
        s += `<polygon points="${f(x)},${f(y - g(2.6))} ${f(x + g(2.2))},${f(y)} ${f(x)},${f(y + g(2.6))} ${f(x - g(2.2))},${f(y)}" fill="none" stroke="${ink}" stroke-width="${f(g(1.1))}" opacity="${f(a)}"/>`;
        break;
      case "guided": // the point: a chevron up
        s += st([
          [x - g(2.4), y + g(1.6)],
          [x, y - g(2.4)],
          [x + g(2.4), y + g(1.6)],
        ]);
        s += st(
          [
            [x, y - g(2.4)],
            [x, y + g(2.4)],
          ],
          0.8,
        );
        break;
      case "sundering": // the cleft: a bar split by a notch
        s += poly(
          [
            [x - g(2.6), y - g(1.4)],
            [x - g(0.4), y - g(1.4)],
            [x - g(0.9), y + g(1.6)],
            [x - g(2.6), y + g(1.6)],
          ],
          ink,
          a,
        );
        s += poly(
          [
            [x + g(0.4), y - g(1.4)],
            [x + g(2.6), y - g(1.4)],
            [x + g(2.6), y + g(1.6)],
            [x + g(0.9), y + g(1.6)],
          ],
          ink,
          a,
        );
        break;
      case "vital": // the full ring: whole, against Disenchantment's torn one
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(g(2.2))}" fill="none" stroke="${ink}" stroke-width="${f(g(1.2))}" opacity="${f(a)}"/>`;
        break;
      case "quickening": // the wheel: a ring with three spokes
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(g(2.4))}" fill="none" stroke="${ink}" stroke-width="${f(g(0.9))}" opacity="${f(a)}"/>`;
        for (let i = 0; i < 3; i++) {
          const ang = -TAU / 4 + (i / 3) * TAU;
          s += st(
            [
              [x, y],
              [x + Math.cos(ang) * g(2.4), y + Math.sin(ang) * g(2.4)],
            ],
            0.8,
          );
        }
        break;
      case "chains": // the shackle: a U under a bar
        s += `<path d="M ${f(x - g(1.8))} ${f(y - g(0.4))} A ${f(g(1.8))} ${f(g(1.8))} 0 0 1 ${f(x + g(1.8))} ${f(y - g(0.4))}" fill="none" stroke="${ink}" stroke-width="${f(g(1.0))}" opacity="${f(a)}"/>`;
        s += poly(
          [
            [x - g(2.6), y - g(0.4)],
            [x + g(2.6), y - g(0.4)],
            [x + g(2.6), y + g(2.4)],
            [x - g(2.6), y + g(2.4)],
          ],
          ink,
          a,
        );
        break;
      case "dulled": // the blunt: a bar with its end rounded off
        s += `<path d="M ${f(x - g(1.6))} ${f(y + g(2.4))} L ${f(x - g(1.6))} ${f(y - g(0.6))} A ${f(g(1.6))} ${f(g(1.6))} 0 0 1 ${f(x + g(1.6))} ${f(y - g(0.6))} L ${f(x + g(1.6))} ${f(y + g(2.4))} Z" fill="${ink}" opacity="${f(a)}"/>`;
        break;
      case "unfeeling": // the shell: a dome over a dot
        s += `<path d="M ${f(x - g(2.6))} ${f(y + g(1.2))} A ${f(g(2.6))} ${f(g(2.6))} 0 0 1 ${f(x + g(2.6))} ${f(y + g(1.2))}" fill="none" stroke="${ink}" stroke-width="${f(g(1.2))}" opacity="${f(a)}"/>`;
        s += disc(x, y + g(1.0), g(0.9), ink, a);
        break;
      case "vorizun": // the lidded urn: the urn silhouette under a bar
        s += poly(
          [
            [x - g(1.4), y + g(2.4)],
            [x + g(1.4), y + g(2.4)],
            [x + g(2.2), y],
            [x + g(1.4), y - g(1.2)],
            [x - g(1.4), y - g(1.2)],
            [x - g(2.2), y],
          ],
          ink,
          a,
        );
        s += line(
          [
            [x - g(2.2), y - g(2.0)],
            [x + g(2.2), y - g(2.0)],
          ],
          ink,
          g(1.0),
          a,
        );
        break;
      case "might": // the crown: three spikes on a bar
        s += line(
          [
            [x - g(2.4), y + g(1.8)],
            [x + g(2.4), y + g(1.8)],
          ],
          ink,
          g(1.2),
          a,
        );
        for (const dx of [-1.7, 0, 1.7])
          s += st(
            [
              [x + g(dx), y + g(1.8)],
              [x + g(dx), y - g(dx === 0 ? 2.6 : 1.4)],
            ],
            1.0,
          );
        break;
    }
    return s;
  };

  // ---- the cuff ------------------------------------------------------------------------

  /**
   * The cuff: two iron links shut around a point, the tag hanging off it
   * outward along `d`. `open` springs it: the links part and drop by
   * `open`, the tag with them. `links` is 1 for a one-use spell (Ghostly).
   * @param {Pt} h @param {Pt} d @param {Tag} kind
   * @param {{ lit?: boolean, open?: number, a?: number, links?: number, k?: number, tagged?: boolean }} [o]
   */
  const cuff = (h, d, kind, o = {}) => {
    const a = o.a ?? 1,
      k = o.k ?? 1,
      open = o.open ?? 0,
      links = o.links ?? 2;
    const g = (/** @type {number} */ n) => n * S * k;
    const side = perp(d);
    let s = "";
    for (let i = 0; i < links; i++) {
      const off = links === 1 ? 0 : (i - 0.5) * g(2.4);
      const drop = open * g(6) * (i === 0 ? 1 : 0.6);
      const c = /** @type {Pt} */ ([
        h[0] + side[0] * off + d[0] * open * g(2) * (i === 0 ? -1 : 1),
        h[1] + side[1] * off + drop,
      ]);
      const rot = `rotate(${f((Math.atan2(d[1], d[0]) * 180) / Math.PI + (open ? (i ? 35 : -40) * open : 0))} ${f(c[0])} ${f(c[1])})`;
      s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(g(3.4))}" ry="${f(g(2.2))}" transform="${rot}" fill="none" stroke="${SPIRIT.iron}" stroke-width="${f(g(1.7))}" opacity="${f(a)}"/>`;
      s += `<ellipse cx="${f(c[0] - g(0.4))}" cy="${f(c[1] - g(0.4))}" rx="${f(g(3.4))}" ry="${f(g(2.2))}" transform="${rot}" fill="none" stroke="${o.lit ? SPIRIT.core : SPIRIT.ironLit}" stroke-width="${f(g(0.6))}" opacity="${f(0.9 * a)}"/>`;
    }
    if (o.tagged ?? true) {
      const tp = /** @type {Pt} */ ([
        h[0] + d[0] * g(7) * (1 - open * 0.5),
        h[1] + d[1] * g(7) + open * g(9),
      ]);
      s += line([step(h, d, g(3)), step(tp, d, -g(3.4))], SPIRIT.iron, g(1.0), a);
      s += tag(kind, tp, k * 0.85, o.lit ?? false, a);
    }
    return s;
  };

  // ---- the band ----------------------------------------------------------------------

  /**
   * The ash band on the blade, hand to tip, the worn look by kind:
   * Brutal's heavy and dark, Ghostly's pale and thin, Guided's reaching
   * past the tip, Sundering's split in the middle, Vital's gathered at the
   * hand, Quickening's wound round the blade. `dim` is Brutal suppressed.
   * @param {Pt} h @param {Pt} tip @param {Tag} kind @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed] @param {boolean} [dim]
   */
  const ashBand = (h, tip, kind, rnd, a = 1, rimmed = false, dim = false) => {
    const d = dir(h, tip);
    const side = perp(d);
    const from = step(h, d, u(4));
    let s = "";
    const dust = (/** @type {number} */ t0, /** @type {number} */ t1, n = 5, r = 1.6, al = a) => {
      for (let i = 0; i < n; i++) {
        const t = t0 + ((i + 0.5) / n) * (t1 - t0);
        const p = step(along(from, tip, t), side, (rnd() - 0.5) * u(2.6));
        s += flake(p, u(r + rnd() * 0.8), rnd, al, rimmed);
      }
    };
    switch (kind) {
      case "brutal":
        if (dim) {
          dust(0.1, 0.9, 3, 1.1, 0.5 * a);
        } else {
          s += line([from, tip], SPIRIT.ashDark, u(3.4), 0.85 * a);
          s += line([from, tip], SPIRIT.ash, u(1.4), 0.7 * a);
          dust(0.5, 1.05, 5, 1.8);
        }
        break;
      case "ghostly":
        s += line([from, tip], rimmed ? SPIRIT.ashPale : SPIRIT.ash, u(1.2), 0.55 * a);
        dust(0.3, 0.9, 3, 1.1, 0.8 * a);
        break;
      case "guided": {
        const reach = step(tip, d, u(9));
        s += line([from, tip], SPIRIT.ash, u(2.2), 0.8 * a);
        s += poly(
          [step(tip, side, u(1.6)), step(tip, side, -u(1.6)), reach],
          rimmed ? SPIRIT.ashPale : SPIRIT.ash,
          0.9 * a,
        );
        dust(0.2, 0.8, 4, 1.4);
        break;
      }
      case "sundering": {
        const m0 = along(from, tip, 0.42),
          m1 = along(from, tip, 0.58);
        s += line([from, m0], SPIRIT.ash, u(2.4), 0.85 * a);
        s += line([m1, tip], SPIRIT.ash, u(2.4), 0.85 * a);
        s += ashDrift(along(from, tip, 0.5), 3, [side[0] * 0.6, -0.8], 0.3, rnd, 0.9 * a, rimmed);
        break;
      }
      case "vital":
        s += line([from, along(from, tip, 0.45)], SPIRIT.ash, u(3.2), 0.9 * a);
        s += line([from, along(from, tip, 0.45)], SPIRIT.ashDark, u(1.2), 0.6 * a);
        dust(0.0, 0.45, 4, 1.8);
        break;
      case "quickening":
        s += line([from, tip], SPIRIT.ash, u(1.2), 0.6 * a);
        for (let i = 0; i < 6; i++) {
          const t = (i + 0.5) / 6;
          const p = step(along(from, tip, t), side, (i % 2 ? 1 : -1) * u(2.4));
          s += flake(p, u(1.5), rnd, a, rimmed);
        }
        break;
      default:
        dust(0.1, 0.9);
    }
    return s;
  };

  /**
   * The whole worn weapon spell on a body at `c` facing `t`: the weapon as
   * posed, the band on it, the cuff at the hand with its tag outward.
   * @param {Pt} c @param {Pt} t @param {Tag} kind @param {Rnd} rnd
   * @param {{ lit?: boolean, a?: number, rimmed?: boolean, dim?: boolean, open?: number, pose?: "wind" | "strike" | "rest", foe?: boolean }} [o]
   */
  const wornWeapon = (c, t, kind, rnd, o = {}) => {
    const pose = o.pose ?? "rest";
    const h = hand(c, t);
    const a = o.a ?? 1;
    const bd =
      pose === "wind"
        ? W.rot(dir(c, t), -2.2)
        : pose === "strike"
          ? W.rot(dir(c, t), -0.42)
          : restDir(c, t);
    const tip = W.add(h, bd, u(17));
    const out = dir(c, h);
    let s = weapon(c, t, pose, o.foe ?? false);
    s += ashBand(h, tip, kind, rnd, a * (o.dim ? 0.6 : 1), o.rimmed ?? false, o.dim ?? false);
    s += cuff(h, out, kind, {
      lit: o.lit,
      a: a * (o.dim ? 0.55 : 1),
      links: kind === "ghostly" ? 1 : 2,
      open: o.open ?? 0,
    });
    return s;
  };

  // ---- the cast, the land, the end -------------------------------------------------

  /**
   * The lay: a weapon spell's cast. From the caster's hand a chain of links
   * is laid through the air toward the bearer's hand, as many as the cast
   * has run (six at the full cast), ash rising off the caster's hand. On
   * `released` the chain is taut and the last link flashes; `stopped`
   * drops the links loose.
   * @param {Pt} from @param {Pt} to @param {number} t @param {"growing" | "released" | "stopped"} beat @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const lay = (from, to, t, beat, rnd, rimmed = false) => {
    const n = Math.max(1, Math.round(6 * Math.min(1, t)));
    const end = along(from, to, Math.min(1, t) * 0.92);
    let s = "";
    if (beat === "stopped") {
      const dropped = /** @type {Pt} */ ([end[0], end[1] + u(14)]);
      s += chain(/** @type {Pt} */ ([from[0], from[1] + u(10)]), dropped, n, u(4), 0.8);
      s += ashDrift(from, 4, [0.6, -0.8], 0.7, rnd, 0.7, rimmed);
      return s;
    }
    s += chain(from, end, n, beat === "released" ? 0 : u(4) * (1 - t * 0.5));
    s += ashDrift(from, 3, [-0.2, -1], 0.35 + t * 0.3, rnd, 0.8, rimmed);
    if (beat === "released") {
      s += disc(end[0], end[1], u(5), SPIRIT.core, 0.35);
      s += disc(end[0], end[1], u(2.4), SPIRIT.core, 0.9);
    }
    return s;
  };

  /**
   * The settle: the land on the bearer. Ash condenses from a ring onto the
   * blade's middle as `t` grows, the band laid under it; the cuff shuts at
   * `t` 1 with the core on its edge.
   * @param {Pt} c @param {Pt} t @param {Tag} kind @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const settle = (c, t, kind, k, rnd, rimmed = false) => {
    const h = hand(c, t);
    const tip = tipOf(c, t);
    const mid = along(h, tip, 0.5);
    let s = weapon(c, t, "rest");
    s += ashBand(h, tip, kind, rnd, 0.3 + 0.7 * k, rimmed);
    s += V.ashGather(/** @type {Pt} */ ([mid[0], mid[1] + u(12)]), 8, k, rnd, 1, rimmed);
    s += cuff(h, dir(c, h), kind, {
      lit: k >= 0.95,
      a: 0.4 + 0.6 * k,
      links: kind === "ghostly" ? 1 : 2,
    });
    return s;
  };

  /**
   * The shed: a weapon spell's end. The cuff springs open and its links
   * drop, the tag with them, and the band's ash drifts up off the blade;
   * `t` 0 is the last worn frame, 1 the blade bare.
   * @param {Pt} c @param {Pt} t @param {Tag} kind @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const shed = (c, t, kind, k, rnd, rimmed = false) => {
    const h = hand(c, t);
    const tip = tipOf(c, t);
    let s = weapon(c, t, "rest");
    s += ashBand(h, tip, kind, rnd, 1 - k * 0.8, rimmed);
    s += ashDrift(along(h, tip, 0.55), 5, [0.3, -1], k, rnd, 0.9, rimmed);
    s += cuff(h, dir(c, h), kind, { open: k, a: 1 - k * 0.4, links: kind === "ghostly" ? 1 : 2 });
    return s;
  };

  // ---- the hexes: the pins ----------------------------------------------------------

  /**
   * Binding Chains worn: the foe is staked, board A's three-stake stance
   * laid on a living body, chains to the hem, the shackle tag at the chest.
   * @param {Pt} b @param {number} [taut] @param {number} [a] @param {boolean} [lit]
   */
  const staked = (b, taut = 1, a = 1, lit = false) =>
    V.stanceAura(b, taut, a) + tag("chains", at(b, 0, -2), 1, lit, a);

  /**
   * Dulled Weapon worn: the foe's blade is pinned. One stake ahead of the
   * feet, a chain from it up to the weapon hand, and the ash falling off
   * the blade to the ground: the blade sheds, it never bands. The blunt
   * tag hangs off the chain at the hand.
   * @param {Pt} c @param {Pt} t @param {Rnd} rnd @param {number} [a] @param {boolean} [rimmed]
   */
  const pinnedBlade = (c, t, rnd, a = 1, rimmed = false) => {
    const h = hand(c, t);
    const tip = tipOf(c, t);
    const out = dir(c, h);
    const foot = /** @type {Pt} */ ([c[0] + out[0] * u(20), c[1] + u(14)]);
    let s = stake(foot, 1, a);
    s += chain(foot, h, 4, u(2), a);
    s += weapon(c, t, "rest", true);
    for (let i = 0; i < 4; i++) {
      const p = along(h, tip, 0.3 + i * 0.2);
      s += flake(
        /** @type {Pt} */ ([p[0] + (rnd() - 0.5) * u(2), p[1] + u(3 + i * 2.5)]),
        u(1.4),
        rnd,
        a * (0.9 - i * 0.15),
        rimmed,
      );
    }
    s += tag("dulled", step(h, out, u(6)), 0.85, false, a);
    return s;
  };

  // ---- the shell -------------------------------------------------------------------------

  /**
   * Armor of Unfeeling worn: an ash crust over the body's shoulders, two
   * arcs of ash-dark with the pale rim, the shell tag at the chest. `braced`
   * (the bearer casting a binding ritual) thickens the crust and lights its
   * rim in iron-lit, never the core: it is a state, not a payoff.
   * @param {Pt} b @param {number} r @param {boolean} [braced] @param {number} [a]
   */
  const shell = (b, r, braced = false, a = 1) => {
    const [x, y] = b;
    const arc = (
      /** @type {number} */ rr,
      /** @type {string} */ col,
      /** @type {number} */ w,
      /** @type {number} */ al,
    ) =>
      `<path d="M ${f(x - rr)} ${f(y - u(1))} A ${f(rr)} ${f(rr)} 0 0 1 ${f(x + rr)} ${f(y - u(1))}" fill="none" stroke="${col}" stroke-width="${f(w)}" opacity="${f(al)}" stroke-linecap="round"/>`;
    let s = arc(r + u(3), SPIRIT.ashDark, u(braced ? 4.6 : 3.2), 0.9 * a);
    s += arc(r + u(3), SPIRIT.ash, u(braced ? 2.4 : 1.6), 0.9 * a);
    s += arc(
      r + u(3) + u(braced ? 2.4 : 1.6),
      braced ? SPIRIT.ironLit : SPIRIT.ashPale,
      u(0.8),
      (braced ? 0.95 : 0.6) * a,
    );
    s += tag("unfeeling", at(b, 0, -4), 1, false, a);
    return s;
  };

  // ---- the held ashes --------------------------------------------------------------------

  /**
   * Mighty Was Vorizun worn: the held urn. Board A's urn at three quarters,
   * lidded, lifted to the off hand at hip height with a chain-loop handle,
   * a thread of ash rising from under the lid. The ground urn is the
   * spirit's, the held urn the Ritualist's: lidded, lifted and carried. `tip` tips it (the drop), `lit` is unused:
   * nothing happens on the drop. Board D puts its own lids and tags on the
   * same urn: `lidded` false skips the plain lid, `tagged` false the
   * Vorizun tag, and the seat stays where it is. The seat is clamped under
   * the bar line: when the facing lifts the off hand, the urn slides down its
   * loop so the top of its lid (`crown` urn units over the lid centre, 2.1
   * for Vorizun's knob) never passes r+7.5, clear of the health bar at r+8.
   * @param {Pt} c @param {Pt} t @param {Rnd} rnd @param {{ a?: number, tip?: number, rimmed?: boolean, drop?: number, lidded?: boolean, tagged?: boolean, crown?: number }} [o]
   */
  const heldUrn = (c, t, rnd, o = {}) => {
    const a = o.a ?? 1;
    const tip = o.tip ?? 0;
    const drop = o.drop ?? 0;
    const lidded = o.lidded ?? true;
    const tagged = o.tagged ?? true;
    const crown = o.crown ?? 2.1;
    const oh = offHand(c, t);
    const g = (/** @type {number} */ n) => n * S * 0.75 * 1.3;
    // the seat: hip height, clamped so the lid's top stays under r+7.5
    const seatY = Math.max(oh[1] - u(6), c[1] - u(V.BODY + 7.5) + g(4.6) + g(crown));
    const b = /** @type {Pt} */ ([oh[0], seatY + drop * u(20)]);
    let s = "";
    // the urn, lidded: the ground urn's body without its mouth, then the lid
    s += V.urn(b, tip, dir(c, t), a, 0.75);
    const lidC = /** @type {Pt} */ ([b[0] + tip * g(2), b[1] - g(4.6) + tip * g(1.5)]);
    if (lidded && tip < 0.5) {
      s += `<ellipse cx="${f(lidC[0])}" cy="${f(lidC[1])}" rx="${f(g(3.8))}" ry="${f(g(1.5))}" fill="${SPIRIT.iron}" opacity="${f(a)}"/>`;
      s += `<ellipse cx="${f(lidC[0] - g(0.3))}" cy="${f(lidC[1] - g(0.4))}" rx="${f(g(3.0))}" ry="${f(g(1.0))}" fill="none" stroke="${SPIRIT.ironLit}" stroke-width="${f(g(0.5))}" opacity="${f(0.9 * a)}"/>`;
      s += disc(lidC[0], lidC[1] - g(1.2), g(0.9), SPIRIT.iron, a);
    }
    // the handle: a loop of two links from the lid to the hand
    s += chain(
      /** @type {Pt} */ ([lidC[0], lidC[1] - g(1)]),
      /** @type {Pt} */ ([oh[0], oh[1] - u(2)]),
      2,
      0,
      a,
    );
    // the thread of ash from under the lid, more when tipped
    s += ashDrift(
      /** @type {Pt} */ ([lidC[0] + g(3), lidC[1]]),
      tip > 0.5 ? 6 : 2,
      [0.3, -1],
      tip > 0.5 ? 0.6 : 0.35,
      rnd,
      0.8 * a,
      o.rimmed ?? false,
    );
    if (tagged && tip <= 0.5)
      s += tag("vorizun", /** @type {Pt} */ ([b[0], b[1] - g(0.6)]), 0.7, false, a);
    return s;
  };

  // ---- the collar ----------------------------------------------------------------------

  /**
   * Signet of Ghostly Might worn on a summoned creature: the collar, two
   * cuff links shut around the hem, and the chains to its stake(s) drawn
   * taut, the crown tag at the chest. The ghost itself is drawn by the
   * caller a sixth taller (`k` 1.15): the creature stands up under the
   * signet, the one silhouette change the board allows a creature, never
   * a player. `lit` is the one frame of the land.
   * @param {Pt} b @param {Pt} d @param {number} [a] @param {boolean} [lit] @param {number} [open]
   */
  const collar = (b, d, a = 1, lit = false, open = 0) => {
    const hem = V.hem(b);
    let s = cuff(hem, perp(d), "might", { lit, a, open, tagged: false, k: 1.1 });
    s += tag("might", at(b, 0, -14 * 1.15), 1, lit, a);
    return s;
  };

  return {
    ...V,
    STEEL: W.STEEL,
    enchantRing: W.enchantRing,
    stanceRing: W.stanceRing,
    cracked: W.cracked,
    hand,
    offHand,
    restDir,
    tipOf,
    weapon,
    tag,
    cuff,
    ashBand,
    wornWeapon,
    lay,
    settle,
    shed,
    staked,
    pinnedBlade,
    shell,
    heldUrn,
    collar,
  };
};
