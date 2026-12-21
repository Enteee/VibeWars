// The Spirit family's HELD-ASHES kit, Restoration board D (#5575): the ten
// item spells of Restoration Magic, Death Pact Signet and Spiritleech Aura
// (Ritualist slice of #5273). It chains on board C's kit
// (`spirit-mend-vocab.mjs`), which chains on board B's and board A's, and
// adds on top:
//
//   - the ten LIDS and the ten TAGS on board B's held urn (`heldUrn` with
//     `lidded` and `tagged` off): the dome, the cup, the spikes, the shut
//     eye, the slab, the barb, the sieve, the knot, the hinge, the bell.
//     One urn, one hue; the lid is the silhouette read, the tag the close one;
//   - the CAST (ash condenses into the off hand and the lid shuts), the
//     DROP (board B's tip, the lid slides off, the tag falls, the ash goes
//     out along the ground), and the PAYOUTS where the ash arrives: the
//     settle (a heal: ash piles at the feet and a short core stub climbs),
//     the take (a steal: ash lifted off the hem, the ground darkens), the
//     bite (Khanhei: the barb flashes on the hand that struck), the dusting
//     (Mingson: board A's ash blind with the pile), the condense (Lively:
//     the dead stand up out of gathered ash, board A's arrival on a player);
//   - the PACT (Death Pact Signet): the raise on a taut chain and the link
//     worn at the chest, its end the link parting; and the LEECH
//     (Spiritleech Aura): the hook on a spirit's shot hand, lit the shot it
//     stole, and board C's steal run to the spirit.
//
// Nothing here recolours a board A, B or C look. Everything is drawn at
// `S` px per unit from the kit's own `u`.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { spiritMendVocab } from "./spirit-mend-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"kaolai" | "tsungrai" | "xinrae" | "mingson" | "tanasen" | "khanhei" | "liming" | "xiko" | "naomei" | "sogolon"} Item */

/** The ten items: the lid each wears, and what its drop pays. */
export const ITEMS =
  /** @type {Record<Item, { name: string, lid: string, elite: boolean, pays: string }>} */ ({
    kaolai: {
      name: "Protective Was Kaolai",
      lid: "the dome",
      elite: false,
      pays: "the settle on every hurt party member",
    },
    tsungrai: {
      name: "Generous Was Tsungrai",
      lid: "the cup",
      elite: false,
      pays: "the settle on the holder",
    },
    xinrae: {
      name: "Defiant Was Xinrae",
      lid: "the spikes",
      elite: true,
      pays: "the take on each foe nearby, the settle on the holder",
    },
    mingson: {
      name: "Blind Was Mingson",
      lid: "the shut eye",
      elite: false,
      pays: "the dusting on each foe nearby",
    },
    tanasen: { name: "Tranquil Was Tanasen", lid: "the slab", elite: true, pays: "nothing" },
    khanhei: {
      name: "Vengeful Was Khanhei",
      lid: "the barb",
      elite: true,
      pays: "nothing; the bite per hit while held",
    },
    liming: {
      name: "Pure Was Li Ming",
      lid: "the sieve",
      elite: false,
      pays: "the cleanse on the holder and allies in earshot",
    },
    xiko: {
      name: "Resilient Was Xiko",
      lid: "the knot",
      elite: false,
      pays: "the cleanse on the holder",
    },
    naomei: {
      name: "Lively Was Naomei",
      lid: "the hinge",
      elite: false,
      pays: "the condense on each dead party member in the area",
    },
    sogolon: { name: "Vocal Was Sogolon", lid: "the bell", elite: false, pays: "nothing" },
  });

export const spiritAshVocab = (/** @type {number} */ S) => {
  const V = spiritMendVocab(S);
  const {
    u,
    SPIRIT,
    TAU,
    dir,
    step,
    along,
    ellipse,
    flake,
    ashDrift,
    ashGather,
    ashPile,
    chain,
    chest,
    hem,
    offHand,
    hand,
    heldUrn,
    handOf,
    clamp,
  } = V;

  /** The clamp to [0, 1]. @param {number} x */
  const c01 = (x) => clamp(x);

  // ---- the seat ------------------------------------------------------------------------

  /**
   * Where board B's held urn sits for a body at `c` facing `t`: the same
   * arithmetic as `heldUrn`, so a lid and a tag drawn from here land on the
   * urn it draws. `g` is the urn's own unit (three quarters of board A's).
   * The seat carries board B's clamp with the items' tallest crown (`CROWN`,
   * measured from the lids as drawn, below), the same for all ten so the seat
   * never shifts between items: the lid's top stays under r+7.5 at every
   * facing.
   * @param {Pt} c @param {Pt} t @param {{ tip?: number, drop?: number }} [o]
   */
  const seatOf = (c, t, o = {}) => {
    const tip = o.tip ?? 0;
    const drop = o.drop ?? 0;
    const oh = offHand(c, t);
    const g = (/** @type {number} */ n) => n * S * 0.75 * 1.3;
    const seatY = Math.max(oh[1] - u(6), c[1] - u(V.BODY + 7.5) + g(4.6) + g(CROWN));
    const b = /** @type {Pt} */ ([oh[0], seatY + drop * u(20)]);
    const lidC = /** @type {Pt} */ ([b[0] + tip * g(2), b[1] - g(4.6) + tip * g(1.5)]);
    return { oh, b, g, lidC };
  };

  // ---- the ten lids ------------------------------------------------------------------

  /**
   * The lid's base, shared by every item's lid: board B's flat iron
   * ellipse with its lit rim, without Vorizun's knob. The crown each item
   * stands on it is the lid's own; Channeling board H's three stand theirs
   * on the same base.
   * @param {Pt} lidC @param {(n: number) => number} g @param {number} [a] @param {boolean} [lit]
   */
  const lidBase = (lidC, g, a = 1, lit = false) => {
    const [x, y] = lidC;
    const edge = lit ? SPIRIT.core : SPIRIT.ironLit;
    let b = `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(g(3.8))}" ry="${f(g(1.5))}" fill="${SPIRIT.iron}" opacity="${f(a)}"/>`;
    b += `<ellipse cx="${f(x - g(0.3))}" cy="${f(y - g(0.4))}" rx="${f(g(3.0))}" ry="${f(g(1.0))}" fill="none" stroke="${edge}" stroke-width="${f(g(0.5))}" opacity="${f(0.9 * a)}"/>`;
    return b;
  };

  /**
   * A lid on the held urn, by item. Board B's plain lid (the flat iron
   * ellipse with its lit rim and knob) is Vorizun's; each item's lid keeps
   * the ellipse and swaps the knob for its own crown, a 2 to 4.3 urn unit
   * silhouette over the urn that holds at game zoom (`CROWNS`, measured).
   * `lit` spends the core on the rim the beat the item paid out.
   * @param {Item} kind @param {Pt} lidC @param {(n: number) => number} g @param {number} [a] @param {boolean} [lit]
   */
  const lid = (kind, lidC, g, a = 1, lit = false) => {
    const [x, y] = lidC;
    const edge = lit ? SPIRIT.core : SPIRIT.ironLit;
    let s = "";
    const base = () => lidBase(lidC, g, a, lit);
    /** An arc of points over the lid. @param {number} rx @param {number} h @param {number} [n] */
    const arch = (rx, h, n = 9) => {
      const pts = /** @type {Pt[]} */ ([]);
      for (let i = 0; i <= n; i++) {
        const ang = Math.PI + (i / n) * Math.PI;
        pts.push([x + Math.cos(ang) * rx, y - g(0.2) + Math.sin(ang) * h]);
      }
      return pts;
    };
    switch (kind) {
      case "kaolai": {
        // the dome: a half shell over the lid, lit along its crown
        s += base();
        const pts = arch(g(3.0), g(2.6));
        s += poly(pts, SPIRIT.iron, a);
        s += line(pts.slice(2, 8), edge, g(0.6), 0.9 * a);
        break;
      }
      case "tsungrai": {
        // the cup: the lid's middle stands up as a hollow rim, open to the sky
        s += base();
        s += poly(
          [
            [x - g(2.0), y - g(0.2)],
            [x + g(2.0), y - g(0.2)],
            [x + g(2.4), y - g(2.4)],
            [x - g(2.4), y - g(2.4)],
          ],
          SPIRIT.iron,
          a,
        );
        s += `<ellipse cx="${f(x)}" cy="${f(y - g(2.4))}" rx="${f(g(2.4))}" ry="${f(g(0.9))}" fill="${SPIRIT.ashDark}" stroke="${edge}" stroke-width="${f(g(0.5))}" opacity="${f(a)}"/>`;
        break;
      }
      case "xinrae": {
        // the spikes: three up from the lid, the middle one tallest
        s += base();
        for (const [dx, h] of [
          [-2.0, 2.2],
          [0, 3.2],
          [2.0, 2.2],
        ]) {
          s += poly(
            [
              [x + g(dx) - g(0.7), y - g(0.4)],
              [x + g(dx) + g(0.7), y - g(0.4)],
              [x + g(dx), y - g(0.4) - g(h)],
            ],
            SPIRIT.iron,
            a,
          );
          s += disc(x + g(dx), y - g(0.4) - g(h) + g(0.3), g(0.35), edge, 0.9 * a);
        }
        break;
      }
      case "mingson": {
        // the shut eye: a brim wider than the urn, pulled down over it, one dark slit across
        s += `<ellipse cx="${f(x)}" cy="${f(y - g(0.3))}" rx="${f(g(5.6))}" ry="${f(g(1.7))}" fill="${SPIRIT.iron}" opacity="${f(a)}"/>`;
        s += `<ellipse cx="${f(x - g(0.3))}" cy="${f(y - g(0.7))}" rx="${f(g(4.6))}" ry="${f(g(1.0))}" fill="none" stroke="${edge}" stroke-width="${f(g(0.45))}" opacity="${f(0.9 * a)}"/>`;
        s += line(
          [
            [x - g(3.6), y + g(0.2)],
            [x + g(3.6), y + g(0.2)],
          ],
          SPIRIT.ashDark,
          g(0.8),
          a,
        );
        break;
      }
      case "tanasen": {
        // the slab: a thick block pressed on the urn, flat top, two lugs at the sides
        s += poly(
          [
            [x - g(3.9), y + g(0.3)],
            [x + g(3.9), y + g(0.3)],
            [x + g(3.9), y - g(2.0)],
            [x - g(3.9), y - g(2.0)],
          ],
          SPIRIT.iron,
          a,
        );
        s += line(
          [
            [x - g(3.9), y - g(2.0)],
            [x + g(3.9), y - g(2.0)],
          ],
          edge,
          g(0.6),
          0.9 * a,
        );
        s += line(
          [
            [x - g(4.4), y - g(1.4)],
            [x - g(4.4), y - g(0.2)],
          ],
          SPIRIT.iron,
          g(0.9),
          a,
        );
        s += line(
          [
            [x + g(4.4), y - g(1.4)],
            [x + g(4.4), y - g(0.2)],
          ],
          SPIRIT.iron,
          g(0.9),
          a,
        );
        break;
      }
      case "khanhei": {
        // the barb: a hook rising from the lid and curling back over it
        s += base();
        const pts = /** @type {Pt[]} */ ([
          [x - g(0.4), y - g(0.2)],
          [x - g(0.4), y - g(2.6)],
          [x + g(0.6), y - g(3.4)],
          [x + g(1.9), y - g(2.6)],
          [x + g(1.5), y - g(1.4)],
        ]);
        s += line(pts, SPIRIT.iron, g(1.0), a);
        s += disc(x + g(1.5), y - g(1.4), g(0.45), edge, 0.95 * a);
        break;
      }
      case "liming": {
        // the sieve: the lid pierced, three pale holes in a row, a raised rim round them
        s += base();
        s += poly(
          [
            [x - g(3.2), y - g(0.2)],
            [x + g(3.2), y - g(0.2)],
            [x + g(0.9), y - g(3.0)],
            [x - g(0.9), y - g(3.0)],
          ],
          SPIRIT.iron,
          a,
        );
        s += line(
          [
            [x - g(0.9), y - g(3.0)],
            [x + g(0.9), y - g(3.0)],
          ],
          edge,
          g(0.5),
          0.9 * a,
        );
        for (const [dx, dy] of [
          [-1.3, -1.0],
          [0, -1.9],
          [1.3, -1.0],
        ])
          s += disc(x + g(dx), y + g(dy), g(0.42), SPIRIT.ashPale, 0.9 * a);
        break;
      }
      case "xiko": {
        // the knot: a rope ring on the lid with two tails out to the rim
        s += base();
        s += line(
          [
            [x - g(1.2), y - g(0.6)],
            [x - g(3.0), y - g(0.2)],
          ],
          SPIRIT.iron,
          g(0.8),
          a,
        );
        s += line(
          [
            [x + g(1.2), y - g(0.6)],
            [x + g(3.0), y - g(0.2)],
          ],
          SPIRIT.iron,
          g(0.8),
          a,
        );
        s += `<circle cx="${f(x)}" cy="${f(y - g(2.0))}" r="${f(g(1.7))}" fill="none" stroke="${SPIRIT.iron}" stroke-width="${f(g(1.1))}" opacity="${f(a)}"/>`;
        s += `<circle cx="${f(x)}" cy="${f(y - g(2.0))}" r="${f(g(1.7))}" fill="none" stroke="${edge}" stroke-width="${f(g(0.35))}" opacity="${f(0.9 * a)}"/>`;
        break;
      }
      case "naomei": {
        // the hinge: the lid propped open a crack on its far side, the mouth's green showing in the gap
        const hx = x - g(3.6),
          hy = y;
        const tilt = -0.42;
        const rot = (/** @type {Pt} */ p) => {
          const dx = p[0] - hx,
            dy = p[1] - hy;
          return /** @type {Pt} */ ([
            hx + dx * Math.cos(tilt) - dy * Math.sin(tilt),
            hy + dx * Math.sin(tilt) + dy * Math.cos(tilt),
          ]);
        };
        const pts = /** @type {Pt[]} */ ([]);
        for (let i = 0; i < 14; i++) {
          const ang = (i / 14) * TAU;
          pts.push(rot([x + Math.cos(ang) * g(3.8), y + Math.sin(ang) * g(1.5)]));
        }
        s += `<ellipse cx="${f(x)}" cy="${f(y + g(0.3))}" rx="${f(g(3.4))}" ry="${f(g(1.1))}" fill="${SPIRIT.green}" opacity="${f(0.45 * a)}"/>`;
        s += poly(pts, SPIRIT.iron, a);
        s += line(pts.slice(7, 12), edge, g(0.5), 0.9 * a);
        s += disc(hx, hy, g(0.6), SPIRIT.ironLit, 0.9 * a);
        break;
      }
      case "sogolon": {
        // the bell: a flared mouth up from the lid, open and dark inside
        s += base();
        s += poly(
          [
            [x - g(1.3), y - g(0.2)],
            [x + g(1.3), y - g(0.2)],
            [x + g(2.6), y - g(3.0)],
            [x - g(2.6), y - g(3.0)],
          ],
          SPIRIT.iron,
          a,
        );
        s += `<ellipse cx="${f(x)}" cy="${f(y - g(3.0))}" rx="${f(g(2.6))}" ry="${f(g(0.8))}" fill="${SPIRIT.ashDark}" stroke="${edge}" stroke-width="${f(g(0.5))}" opacity="${f(a)}"/>`;
        break;
      }
    }
    return s;
  };

  // ---- the crowns, measured ----------------------------------------------------------

  /**
   * An item's crown: the highest drawn edge of its lid, stroke included, in
   * urn units over the lid centre, read off the lid as `lid` draws it
   * (ellipses and circles by centre, radius and half stroke; polygons and
   * polylines by their points), so a change to a lid moves its crown and the
   * seat clamp with it.
   * @param {Item} kind
   */
  const crownOf = (kind) => {
    const svg = lid(kind, [0, 0], (n) => n);
    const attr = (/** @type {string} */ el, /** @type {string} */ k) => {
      const m = new RegExp(` ${k}="([^"]*)"`).exec(el);
      return m ? m[1] : undefined;
    };
    let top = 0;
    for (const el of svg.match(/<[a-z]+ [^>]*\/>/g) ?? []) {
      const half = Number(attr(el, "stroke-width") ?? 0) / 2;
      const pts = attr(el, "points");
      const y =
        pts === undefined
          ? Number(attr(el, "cy")) - Number(attr(el, "ry") ?? attr(el, "r"))
          : Math.min(...pts.split(" ").map((p) => Number(p.split(",")[1])));
      top = Math.min(top, y - half);
    }
    return -top;
  };

  /** The ten crowns, in urn units over the lid centre. */
  const CROWNS = /** @type {Record<Item, number>} */ (
    Object.fromEntries(/** @type {Item[]} */ (Object.keys(ITEMS)).map((k) => [k, crownOf(k)]))
  );

  /** The tallest crown of the ten (the knot's), the one height the seat clamp uses. */
  const CROWN = Math.max(...Object.values(CROWNS));

  // ---- the ten tags ------------------------------------------------------------------

  /**
   * The tag: board B's 5 unit iron glyph on an ash disc, ten more of them,
   * each the lid's silhouette as a glyph so the close read and the far read
   * agree. `lit` the beat the payoff really happened.
   * @param {Item} kind @param {Pt} p @param {number} [k] @param {boolean} [lit] @param {number} [a]
   */
  const ashTag = (kind, p, k = 1, lit = false, a = 1) => {
    const g = (/** @type {number} */ n) => n * S * k;
    const ink = lit ? SPIRIT.core : SPIRIT.iron;
    const [x, y] = p;
    let s = disc(x, y, g(3.6), SPIRIT.ash, 0.9 * a);
    s += disc(x + g(0.5), y + g(0.5), g(3.2), SPIRIT.ashDark, 0.5 * a);
    const st = (/** @type {Pt[]} */ pts, w = 1.1) => line(pts, ink, g(w), a);
    const bar = (dy = 1.6) =>
      st([
        [x - g(2.2), y + g(dy)],
        [x + g(2.2), y + g(dy)],
      ]);
    switch (kind) {
      case "kaolai": {
        // the dome: a half disc on a bar
        const pts = /** @type {Pt[]} */ ([]);
        for (let i = 0; i <= 8; i++) {
          const ang = Math.PI + (i / 8) * Math.PI;
          pts.push([x + Math.cos(ang) * g(2.0), y + g(0.8) + Math.sin(ang) * g(2.2)]);
        }
        s += poly(pts, ink, a);
        s += bar(1.4);
        break;
      }
      case "tsungrai": // the cup: an open U
        s += st([
          [x - g(2.0), y - g(1.8)],
          [x - g(1.5), y + g(1.4)],
          [x + g(1.5), y + g(1.4)],
          [x + g(2.0), y - g(1.8)],
        ]);
        break;
      case "xinrae": // the spikes: three ticks up from a bar
        s += bar(1.8);
        for (const [dx, h] of [
          [-1.5, 1.2],
          [0, 2.2],
          [1.5, 1.2],
        ])
          s += st(
            [
              [x + g(dx), y + g(1.8)],
              [x + g(dx), y - g(h)],
            ],
            1.0,
          );
        break;
      case "mingson": // the shut eye: a thick bar with three lashes down
        s += st(
          [
            [x - g(2.2), y - g(0.4)],
            [x + g(2.2), y - g(0.4)],
          ],
          1.4,
        );
        for (const dx of [-1.4, 0, 1.4])
          s += st(
            [
              [x + g(dx), y - g(0.4)],
              [x + g(dx), y + g(1.4)],
            ],
            0.8,
          );
        break;
      case "tanasen": // the slab: a flat bar on two legs
        s += st(
          [
            [x - g(2.3), y - g(1.2)],
            [x + g(2.3), y - g(1.2)],
          ],
          1.4,
        );
        s += st(
          [
            [x - g(1.4), y - g(1.2)],
            [x - g(1.4), y + g(1.8)],
          ],
          1.0,
        );
        s += st(
          [
            [x + g(1.4), y - g(1.2)],
            [x + g(1.4), y + g(1.8)],
          ],
          1.0,
        );
        break;
      case "khanhei": // the barb: a hook
        s += st([
          [x - g(1.0), y + g(2.0)],
          [x - g(1.0), y - g(1.2)],
          [x + g(0.4), y - g(2.2)],
          [x + g(1.8), y - g(1.2)],
          [x + g(1.2), y - g(0.1)],
        ]);
        s += disc(x + g(1.2), y - g(0.1), g(0.6), ink, a);
        break;
      case "liming": // the sieve: a ring with three holes
        s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(g(2.1))}" fill="none" stroke="${ink}" stroke-width="${f(g(0.9))}" opacity="${f(a)}"/>`;
        for (const [dx, dy] of [
          [0, -0.9],
          [-0.9, 0.7],
          [0.9, 0.7],
        ])
          s += disc(x + g(dx), y + g(dy), g(0.5), ink, a);
        break;
      case "xiko": // the knot: a ring with two tails
        s += `<circle cx="${f(x)}" cy="${f(y - g(0.5))}" r="${f(g(1.3))}" fill="none" stroke="${ink}" stroke-width="${f(g(1.0))}" opacity="${f(a)}"/>`;
        s += st(
          [
            [x - g(0.9), y + g(0.4)],
            [x - g(2.2), y + g(2.0)],
          ],
          0.9,
        );
        s += st(
          [
            [x + g(0.9), y + g(0.4)],
            [x + g(2.2), y + g(2.0)],
          ],
          0.9,
        );
        break;
      case "naomei": // the hinge: a bar, and a second lifted off it
        s += bar(1.4);
        s += st([
          [x - g(2.2), y + g(1.4)],
          [x + g(1.8), y - g(1.8)],
        ]);
        break;
      case "sogolon": // the bell: a flared trapezoid, mouth up
        s += poly(
          [
            [x - g(1.0), y + g(1.6)],
            [x + g(1.0), y + g(1.6)],
            [x + g(2.2), y - g(1.8)],
            [x - g(2.2), y - g(1.8)],
          ],
          ink,
          a,
        );
        break;
    }
    return s;
  };

  // ---- the held ashes ------------------------------------------------------------------

  /**
   * An item held: board B's urn in the off hand with its own lid and tag.
   * The tag sits at the family's size on the body side of the urn, 7 units
   * in from the seat, the far read; the lid is the close one. `tip` and
   * `drop` as `heldUrn`'s (the drop): past half the lid slides off toward
   * the tip and the tag falls as a cuff's does. `lit` lights the lid
   * rim and the tag the beat the item paid out.
   * @param {Item} kind @param {Pt} c @param {Pt} t @param {Rnd} rnd
   * @param {{ a?: number, tip?: number, rimmed?: boolean, drop?: number, lit?: boolean }} [o]
   */
  const heldAshes = (kind, c, t, rnd, o = {}) => {
    const a = o.a ?? 1;
    const tip = o.tip ?? 0;
    const lit = o.lit ?? false;
    const { b, g, lidC } = seatOf(c, t, o);
    let s = heldUrn(c, t, rnd, {
      a,
      tip,
      rimmed: o.rimmed ?? false,
      drop: o.drop ?? 0,
      lidded: false,
      tagged: false,
      crown: CROWN,
    });
    const d = dir(c, t);
    const tagP = along(b, c, 0.42);
    if (tip < 0.5) {
      s += lid(kind, lidC, g, a, lit);
      s += ashTag(kind, tagP, 1, lit, a);
    } else {
      // the lid slid off, lying past the urn's mouth; the tag on its way to the ground
      const k = (tip - 0.5) * 2;
      const off = /** @type {Pt} */ ([lidC[0] + d[0] * g(5) * k, lidC[1] + g(5) * k]);
      s += `<g opacity="${f(a * (1 - k * 0.5))}">${lid(kind, off, g, 1, false)}</g>`;
      s += ashTag(
        kind,
        /** @type {Pt} */ ([tagP[0], tagP[1] + u(9) * k]),
        1 - k * 0.3,
        false,
        a * (1 - k * 0.7),
      );
    }
    return s;
  };

  /**
   * The cast: ash gathers from round the off hand into the seat and the urn
   * condenses there, the lid shutting last. `t` 0 the start, 1 the land.
   * @param {Item} kind @param {Pt} c @param {Pt} t @param {number} tt @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const castAshes = (kind, c, t, tt, rnd, rimmed = false) =>
    ashIn(c, t, tt, rnd, rimmed) +
    (tt > 0.35 ? heldAshes(kind, c, t, rnd, { a: c01((tt - 0.35) / 0.5), rimmed }) : "");

  /**
   * The cast's ash alone: the flakes gathering from round the off hand
   * into the seat, without the urn that condenses there. Every item spell's
   * cast, this board's ten and Channeling board H's three, draws this ring
   * and then its own held urn.
   * @param {Pt} c @param {Pt} t @param {number} tt @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const ashIn = (c, t, tt, rnd, rimmed = false) => {
    const { b } = seatOf(c, t);
    let s = "";
    const R = u(16) * (1 - tt) + u(3);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + rnd() * 0.5;
      const rr = R * (0.8 + rnd() * 0.5);
      const p = /** @type {Pt} */ ([
        b[0] + Math.cos(ang) * rr,
        b[1] - u(2) + Math.sin(ang) * rr * 0.8,
      ]);
      s += flake(p, u(1.4 + rnd() * 1.2), rnd, 0.5 + tt * 0.4, rimmed);
      s += line([p, along(p, [b[0], b[1] - u(2)], 0.2)], SPIRIT.ashPale, u(0.5), 0.5 * (1 - tt));
    }
    return s;
  };

  /**
   * The drop's ash on the ground: what the tipped urn emptied runs out from
   * under it along the floor in a low fan, grey, toward `d`. The holder's
   * side of the payout; who it reaches is the message's.
   * @param {Pt} c @param {Pt} t @param {number} tt @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const ashOut = (c, t, tt, rnd, rimmed = false) => {
    const { b } = seatOf(c, t, { tip: tt, drop: tt });
    const d = dir(c, t);
    let s = "";
    const n = 7;
    for (let i = 0; i < n; i++) {
      const ang = Math.atan2(d[1], d[0]) + (i / (n - 1) - 0.5) * 1.6;
      const dd = /** @type {Pt} */ ([Math.cos(ang), Math.sin(ang) * 0.45]);
      s += ashDrift(
        /** @type {Pt} */ ([b[0], b[1] + u(3)]),
        2,
        dd,
        0.3 + tt * 0.5,
        rnd,
        0.8,
        rimmed,
      );
    }
    return s;
  };

  // ---- the payouts, at the body the message hit -------------------------------------------

  /**
   * The settle: the ash arrives at a helped body. It condenses in at the
   * feet (never from above, the Monk's; never a thread, the mend's), piles
   * at the hem, and one short stub of the core stands up from the pile to
   * the knee with a green glow round it. `t` 0 the arrival, 1 settled.
   * @param {Pt} b @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const settle = (b, t, rnd, rimmed = false) => {
    let s = "";
    const h = hem(b);
    const R = u(12) * (1 - t) + u(3);
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * TAU + rnd() * 0.6;
      const p = /** @type {Pt} */ ([h[0] + Math.cos(ang) * R, h[1] + Math.sin(ang) * R * 0.4]);
      s += flake(p, u(1.3 + rnd()), rnd, 0.5 + 0.4 * t, rimmed);
    }
    s += ashPile(b, Math.round(3 + 6 * t), rnd, 0.6 + 0.4 * t);
    if (t > 0.3) {
      const k = c01((t - 0.3) / 0.6);
      s += ellipse(h, u(6) * k, u(2) * k, SPIRIT.green, 0.45);
      s += line([h, [h[0], h[1] - u(8) * k]], SPIRIT.green, u(2.6), 0.45);
      s += line([h, [h[0], h[1] - u(8) * k]], SPIRIT.core, u(1.2), 0.9);
    }
    return s;
  };

  /**
   * The take: the ash lifts off a hurt body's hem and scatters low and out,
   * the ground under it darkening where it was taken from. No run and no
   * thread: the message has the holder only as a `heal` hit, so nothing
   * joins the two. `t` 0 the hit, 1 scattered.
   * @param {Pt} b @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const take = (b, t, rnd, rimmed = false) => {
    let s = "";
    const h = hem(b);
    s += `<ellipse cx="${f(h[0])}" cy="${f(h[1] + u(1))}" rx="${f(u(9))}" ry="${f(u(3.2))}" fill="none" stroke="${SPIRIT.ashDark}" stroke-width="${f(u(1.4))}" opacity="${f(0.75 * (0.5 + 0.5 * t))}"/>`;
    const n = 6;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU + 0.3;
      const dd = /** @type {Pt} */ ([Math.cos(ang), -0.5 + Math.sin(ang) * 0.3]);
      s += ashDrift(
        /** @type {Pt} */ ([h[0] + Math.cos(ang) * u(5), h[1]]),
        2,
        dd,
        0.2 + t * 0.6,
        rnd,
        0.9,
        rimmed,
      );
    }
    return s;
  };

  /**
   * The bite: Khanhei's per-hit steal on the attacker that struck the
   * holder. The barb flashes lit over the attacker's weapon hand and three
   * flakes lift off it. One size for every hit. `t` 0 the hit, 1 gone.
   * @param {Pt} atk @param {Pt} toward @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const bite = (atk, toward, t, rnd, rimmed = false) => {
    const hd = hand(atk, toward);
    let s = `<g opacity="${f(1 - t * 0.8)}">${ashTag("khanhei", hd, 0.8, true, 1)}</g>`;
    s += ashDrift(
      /** @type {Pt} */ ([hd[0], hd[1] - u(2)]),
      3,
      [0.2, -1],
      0.2 + t * 0.6,
      rnd,
      0.9,
      rimmed,
    );
    return s;
  };

  /**
   * The dusting: Mingson's blind on a foe. Board A's ash blind across the
   * eyes as shipped, and the pile at the feet that says an urn emptied on
   * them (Shadowsong's lands from a shot, Shadow's from a lit veil).
   * @param {Pt} b @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const dusting = (b, t, rnd, rimmed = false) =>
    V.ashBlind(b, rnd, rimmed) + ashPile(b, Math.round(3 + 5 * t), rnd, 0.9);

  /**
   * The condense: Lively's raise. The dead body stands up out of ash
   * gathering inward on its spot, board A's arrival on a player, with the
   * pile left at the feet. The body itself is the renderer's, fading in with
   * `t`; this is only the ash. `t` 0 the message, 1 standing.
   * @param {Pt} b @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const condense = (b, t, rnd, rimmed = false) =>
    ashGather(b, 10, t, rnd, 1, rimmed) + ashPile(b, Math.round(2 + 6 * t), rnd, 0.9);

  // ---- the pact ------------------------------------------------------------------------

  /**
   * The pact mark worn at a raised ally's chest: a closed iron link on the
   * tag's ash disc, a two-link chain hanging from it to the belt. It is the
   * one Spirit mark with iron hanging from it: the bond. `open` 0 shut, 1 the
   * end: the link parts in two halves and the hanging links drop.
   * @param {Pt} b @param {{ open?: number, a?: number, lit?: boolean }} [o]
   */
  const pactMark = (b, o = {}) => {
    const open = o.open ?? 0;
    const a = o.a ?? 1;
    const c = chest(b);
    const ink = o.lit ? SPIRIT.core : SPIRIT.iron;
    let s = disc(c[0], c[1], u(3.8), SPIRIT.ash, 0.9 * a);
    s += disc(c[0] + u(0.5), c[1] + u(0.5), u(3.4), SPIRIT.ashDark, 0.5 * a);
    if (open < 0.05) {
      s += `<ellipse cx="${f(c[0])}" cy="${f(c[1])}" rx="${f(u(2.4))}" ry="${f(u(1.6))}" fill="none" stroke="${ink}" stroke-width="${f(u(1.1))}" opacity="${f(a)}"/>`;
      s += `<ellipse cx="${f(c[0] - u(0.2))}" cy="${f(c[1] - u(0.3))}" rx="${f(u(1.9))}" ry="${f(u(1.1))}" fill="none" stroke="${SPIRIT.ironLit}" stroke-width="${f(u(0.35))}" opacity="${f(0.8 * a)}"/>`;
      s += chain(
        /** @type {Pt} */ ([c[0], c[1] + u(1.6)]),
        /** @type {Pt} */ ([c[0], c[1] + u(8)]),
        2,
        0.5,
        a,
      );
    } else {
      // the two halves part sideways and the hanging links fall away
      const dx = u(3) * open;
      const half = (/** @type {number} */ sgn) => {
        const pts = /** @type {Pt[]} */ ([]);
        for (let i = 0; i <= 6; i++) {
          const ang = -Math.PI / 2 + sgn * (i / 6) * Math.PI;
          pts.push([c[0] + sgn * dx + Math.cos(ang) * u(2.4), c[1] + Math.sin(ang) * u(1.6)]);
        }
        return line(pts, ink, u(1.1), a * (1 - open * 0.6));
      };
      s += half(1) + half(-1);
      s += chain(
        /** @type {Pt} */ ([c[0], c[1] + u(1.6) + u(8) * open]),
        /** @type {Pt} */ ([c[0] + u(2) * open, c[1] + u(8) + u(8) * open]),
        2,
        1.5,
        a * (1 - open),
      );
    }
    return s;
  };

  /**
   * The pact's raise: the dead ally is pulled up by a chain run taut from
   * the ground on the caster's side to its chest, iron first, ash after:
   * the link locks as it stands. The body is the renderer's, fading in with
   * `t`. Both ends of the chain are the ally's own: the chain comes out of
   * the ground beside it, never from the caster (not in the frame).
   * @param {Pt} b @param {Pt} toward @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const pactRaise = (b, toward, t, rnd, rimmed = false) => {
    const d = dir(b, toward);
    const ground = step(hem(b), d, u(14));
    const c = chest(b);
    let s = "";
    const top = along(ground, c, c01(t * 1.4));
    s += chain(ground, top, 3, (1 - t) * u(3), 1);
    s += disc(ground[0], ground[1], u(1.8), SPIRIT.iron, 0.9);
    s += disc(ground[0], ground[1] - u(0.6), u(0.8), SPIRIT.ironLit, 0.9);
    for (let i = 0; i < 5; i++) {
      const p = step(
        hem(b),
        [Math.cos(rnd() * TAU), Math.sin(rnd() * TAU) * 0.4],
        u(3 + rnd() * 6),
      );
      s += flake(p, u(1.3), rnd, 0.5 + 0.4 * t, rimmed);
    }
    if (t > 0.6) s += pactMark(b, { a: c01((t - 0.6) / 0.4), lit: t > 0.9 });
    return s;
  };

  // ---- the leech -------------------------------------------------------------------------

  /**
   * The leech's hook on a spirit: an iron barb at its shot hand, 3 units,
   * lit green the shot it stole. The same seat on an aura spirit, where it
   * never lights: those spirits do not attack.
   * @param {Pt} b @param {Pt} d @param {{ lit?: boolean, a?: number, k?: number }} [o]
   */
  const leechHook = (b, d, o = {}) => {
    const a = o.a ?? 1;
    const k = o.k ?? 1;
    const hd = handOf(b, d);
    const ink = o.lit ? SPIRIT.green : SPIRIT.iron;
    const g = (/** @type {number} */ n) => u(n) * k;
    let s = disc(hd[0], hd[1], g(2.6), SPIRIT.ash, 0.85 * a);
    s += line(
      [
        [hd[0] - g(0.8), hd[1] + g(1.6)],
        [hd[0] - g(0.8), hd[1] - g(0.8)],
        [hd[0] + g(0.3), hd[1] - g(1.7)],
        [hd[0] + g(1.4), hd[1] - g(0.8)],
        [hd[0] + g(1.0), hd[1] + g(0.1)],
      ],
      ink,
      g(0.9),
      a,
    );
    s += disc(
      hd[0] + g(1.0),
      hd[1] + g(0.1),
      g(0.5),
      o.lit ? SPIRIT.core : SPIRIT.ironLit,
      0.95 * a,
    );
    return s;
  };

  /**
   * The leech's steal: board C's steal run from the foe to the spirit that
   * shot it, as it is; the hook lights at the spirit's hand. The spirit is
   * the message's source, so the run needs `casterBounds` on a creature.
   * @param {Pt} foe @param {Pt} sp @param {Pt} d @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const leechTake = (foe, sp, d, t, rnd, rimmed = false) =>
    V.stealBack(foe, sp, t, rnd, rimmed) + leechHook(sp, d, { lit: true });

  return {
    ...V,
    ITEMS,
    CROWN,
    CROWNS,
    crownOf,
    seatOf,
    lidBase,
    lid,
    ashTag,
    heldAshes,
    castAshes,
    ashIn,
    ashOut,
    settle,
    take,
    bite,
    dusting,
    condense,
    pactMark,
    pactRaise,
    leechHook,
    leechTake,
  };
};
