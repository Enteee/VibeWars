// The Spirit family's GIFT kit, Spawning Power board I (#5662): the ten
// self-enchantments, Weapon of Renewal and Empowerment (Ritualist slice of
// #5273). It chains on board H's kit (`spirit-rest-vocab.mjs`), and through
// it on G's, F's, E's, D's, C's, B's and A's, and invents nothing: board I is
// board B's shell worn ten ways, and it pays only in the message its trigger
// sends.
//
//   - the SHELL: board B's Armor of Unfeeling, ash settled over the caster's
//     own shoulders, the same ash band with the same pale rim at the same
//     seat, in three FAMILY shapes, one per kind of enchantment, each told
//     from B's unbroken arc and from the other two by where the band breaks:
//       the SPLIT shell (the three that pay when she makes a creature): the
//         arc broken at the crown, two shoulder caps;
//       the HALF shell (the four that ride her weapon spells): the arc on
//         the weapon side only, from the crown down to the shoulder, ending in
//         one iron link, board B's weapon-spell link;
//       the BEADED shell (the three that just sit on her): the arc as four
//         separate beads of ash.
//     Within a family the skills share the shell; the TAG (board B's 5 unit
//     glyph on an ash disc) names the skill, in one row on the chest under
//     the shells, and the payoff carries it at game zoom;
//   - the STACK: two shells at most on the one seat (B's at r+3, and a second
//     inside the team ring at r-4), newest outside, three tags at most in
//     the row; nothing reaches r+8;
//   - the ARMED state (Spirit's Strength, Renewing Memories): the half shell
//     runs on past its link down the weapon side toward the hand, and its rim goes
//     iron-lit, board B's braced rule: a state read from the snapshot, never
//     a payoff;
//   - the FORMING (the cast for all ten): ash rises from the ground up the
//     body's sides onto the shoulders, and the SHED (the end): the band
//     crumbles off the shoulders and falls to the ground. Both stay under the
//     bar line by construction;
//   - the COUNTED CLEANSE: board C's cleanse, flakes off the shoulders, one
//     per condition the message removed, drifting out level so it stays under
//     r+8 (board C's own lifts past it);
//   - Weapon of RENEWAL: board C's guard, the steal-backs' plain bar across
//     the blade at the hand and the one-link cuff of a one-use spell, with a
//     tag of its own, the RETURN;
//   - EMPOWERMENT: board A's aura spirit, three stakes, with a mark of its
//     own, the RAISED CHEVRONS.
//
// Everything else the board shows is an earlier board's, called as it is:
// board A's bind, arrival and wind; board B's lay; board C's mend climb;
// board F's gather and shard. Everything is drawn at `S` px per unit from the
// kit's own `u`.

import { disc, f, line } from "./skill-signature-study-lib.mjs";
import { spiritRestVocab } from "./spirit-rest-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"creation" | "rider" | "plain"} Family */
/** @typedef {"boon" | "explosive" | "gift" | "zeal" | "remedy" | "strength" | "memories" | "channeling" | "sight" | "haste"} GiftTag */

/** The three families: the shell each wears and what sets its payoff off. */
export const GIFT_FAMILIES = /** @type {Record<Family, { shell: string, pays: string }>} */ ({
  creation: {
    shell: "the split shell: the arc broken at the crown",
    pays: "when she makes a creature, on its own message",
  },
  rider: {
    shell: "the half shell: the weapon side only, ending in one link",
    pays: "when she casts a weapon spell at an ally, or never (a state)",
  },
  plain: {
    shell: "the beaded shell: four beads of ash",
    pays: "on the cast, or never",
  },
});

/** The ten: their family, their tag and whether they are elite. */
export const GIFTS =
  /** @type {Record<GiftTag, { name: string, family: Family, mark: string, elite: boolean }>} */ ({
    boon: { name: "Boon of Creation", family: "creation", mark: "the sprout", elite: false },
    explosive: {
      name: "Explosive Growth",
      family: "creation",
      mark: "the scatter",
      elite: false,
    },
    gift: { name: "Spirit's Gift", family: "creation", mark: "the cross", elite: false },
    zeal: { name: "Wielder's Zeal", family: "rider", mark: "the twin edges", elite: true },
    remedy: { name: "Wielder's Remedy", family: "rider", mark: "the open link", elite: false },
    strength: { name: "Spirit's Strength", family: "rider", mark: "the column", elite: true },
    memories: { name: "Renewing Memories", family: "rider", mark: "the loop", elite: false },
    channeling: {
      name: "Spirit Channeling",
      family: "plain",
      mark: "the funnel",
      elite: true,
    },
    sight: { name: "Sight Beyond Sight", family: "plain", mark: "the open eye", elite: false },
    haste: {
      name: "Ghostly Haste",
      family: "plain",
      mark: "the double chevron",
      elite: false,
    },
  });

/** Weapon of Renewal's tag on board C's cuff, and Empowerment's mark on board A's spirit. */
export const RENEWAL_TAG = "the return";
export const EMPOWER_MARK = "the raised chevrons";

/** The shells' two seats, in units off the body radius: board B's at r+3, the second inside the team ring. */
export const SHELL_SEATS = /** @type {[number, number]} */ ([3, -4]);
/** The split shell's gap at the crown, in degrees. */
export const SPLIT_GAP = 44;
/** The half shell's arc, in degrees from the crown down the weapon side. */
export const HALF_SPAN = 90;
/** The beaded shell's beads, at these angles over the shoulders (0 the weapon side). */
export const BEAD_ANGLES = [15, 65, 115, 165];
/** The armed tail toward the weapon hand, in units. */
export const ARMED_LEN = 6;
/** How many shells the seat holds, and how many tags the row holds. */
export const SHELL_CAP = 2;
export const TAG_CAP = 3;
/** Where the tag row sits under the body centre, in units, and its scale. */
export const TAG_ROW_Y = 4;
export const TAG_K = 0.8;

export const spiritGiftVocab = (/** @type {number} */ S) => {
  const V = spiritRestVocab(S);
  const {
    u,
    BODY,
    SPIRIT,
    dir,
    step,
    at,
    along,
    flake,
    ashDrift,
    ashGather,
    ashPile,
    hand,
    cuff,
    weapon,
    restDir,
    guardBand,
    stanceAura,
    plate,
    ghost,
    chest,
    tag,
  } = V;
  const c01 = (/** @type {number} */ x) => Math.max(0, Math.min(1, x));

  // ---- geometry ------------------------------------------------------------------------

  /**
   * Points on an arc round `c` of radius `rr` px from `a0` to `a1` degrees,
   * screen up positive (90 is the crown).
   * @param {Pt} c @param {number} rr @param {number} a0 @param {number} a1 @param {number} [n]
   */
  const arcPts = (c, rr, a0, a1, n = 0) => {
    const steps = n || Math.max(2, Math.ceil(Math.abs(a1 - a0) / 6));
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const ang = ((a0 + ((a1 - a0) * i) / steps) * Math.PI) / 180;
      pts.push([c[0] + Math.cos(ang) * rr, c[1] - Math.sin(ang) * rr]);
    }
    return pts;
  };

  /** The shells' centre: board B's, a unit over the body centre. @param {Pt} b */
  const shellC = (b) => at(b, 0, -1);
  /** A seat's offset off the body radius, in units. @param {number} layer */
  const seatU = (layer) => (layer === 0 ? SHELL_SEATS[0] : SHELL_SEATS[1]);
  /** A seat's radius in px: 0 board B's, 1 the inner. @param {number} layer */
  const seatR = (layer) => u(BODY + seatU(layer));
  /** The band's width at a seat, in units: B's 3.2 outside, 2.6 inside. @param {number} layer */
  const bandW = (layer) => (layer === 0 ? 3.2 : 2.6);
  /** The weapon side of a body at `b` facing `t`: +1 right, -1 left. @param {Pt} b @param {Pt} t */
  const weaponSide = (b, t) => Math.sign(hand(b, t)[0] - b[0]) || 1;

  // ---- the tags ------------------------------------------------------------------------

  /**
   * The tag: board B's 5 unit iron glyph on an ash disc, eleven more of
   * them: the ten enchantments and Weapon of Renewal's return. `lit` the
   * beat the payoff really happened.
   * @param {GiftTag | "renewal"} kind @param {Pt} p @param {number} [k] @param {boolean} [lit] @param {number} [a]
   */
  const giftTag = (kind, p, k = 1, lit = false, a = 1) => {
    const g = (/** @type {number} */ n) => n * S * k;
    const ink = lit ? SPIRIT.core : SPIRIT.iron;
    const [x, y] = p;
    let s = disc(x, y, g(3.6), SPIRIT.ash, 0.9 * a);
    s += disc(x + g(0.5), y + g(0.5), g(3.2), SPIRIT.ashDark, 0.5 * a);
    if (lit) s += disc(x, y, g(4.6), SPIRIT.core, 0.25 * a);
    const L = (/** @type {Array<[number, number]>} */ pts, w = 1.1) =>
      line(
        pts.map((q) => /** @type {Pt} */ ([x + g(q[0]), y + g(q[1])])),
        ink,
        g(w),
        a,
      );
    const D = (/** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ r) =>
      disc(x + g(dx), y + g(dy), g(r), ink, a);
    /** @param {number} r @param {number} a0 @param {number} a1 @param {number} [w] */
    const A = (r, a0, a1, w = 1.1) => line(arcPts([x, y], g(r), a0, a1), ink, g(w), a);
    switch (kind) {
      case "boon": // the sprout: a stem, two leaves, a bud
        s += L([
          [0, 2.4],
          [0, -0.6],
        ]);
        s += L([
          [0, 0.8],
          [-2.2, -1.0],
        ]);
        s += L([
          [0, 0.8],
          [2.2, -1.0],
        ]);
        s += D(0, -1.8, 0.9);
        break;
      case "explosive": // the scatter: a seed and four rays out
        s += D(0, 0, 1.0);
        for (const [dx, dy] of [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ])
          s += L([
            [dx * 1.2, dy * 1.2],
            [dx * 2.2, dy * 2.2],
          ]);
        break;
      case "gift": // the cross
        s += L(
          [
            [-2.3, 0],
            [2.3, 0],
          ],
          1.3,
        );
        s += L(
          [
            [0, -2.3],
            [0, 2.3],
          ],
          1.3,
        );
        break;
      case "zeal": // the twin edges: two parallel slants
        s += L([
          [-2.4, 2.0],
          [-0.6, -2.2],
        ]);
        s += L([
          [0.4, 2.2],
          [2.2, -2.0],
        ]);
        break;
      case "remedy": // the open link: a ring with a gap at the side
        s += A(2.2, 40, 320, 1.2);
        break;
      case "strength": // the column: a thick bar on a base
        s += L(
          [
            [0, -2.4],
            [0, 1.4],
          ],
          1.8,
        );
        s += L([
          [-2.2, 2.2],
          [2.2, 2.2],
        ]);
        break;
      case "memories": // the loop: a ring turned back on itself, a dot inside
        s += A(2.3, 100, 400, 1.0);
        s += L([
          [-0.4, -2.3],
          [0.6, -1.4],
        ]);
        s += D(0, 0, 0.7);
        break;
      case "channeling": // the funnel: a wide V into a stem
        s += L([
          [-2.4, -2.2],
          [0, 0.6],
          [2.4, -2.2],
        ]);
        s += L([
          [0, 0.6],
          [0, 2.4],
        ]);
        break;
      case "sight": // the open eye, against the shut eyes of boards A and D
        s += L(
          [
            [-2.6, 0],
            [-1.2, -1.5],
            [1.2, -1.5],
            [2.6, 0],
            [1.2, 1.5],
            [-1.2, 1.5],
            [-2.6, 0],
          ],
          0.9,
        );
        s += D(0, 0, 0.9);
        break;
      case "haste": // the double chevron, pointing on
        s += L([
          [-2.2, -2.0],
          [-0.4, 0],
          [-2.2, 2.0],
        ]);
        s += L([
          [0.4, -2.0],
          [2.2, 0],
          [0.4, 2.0],
        ]);
        break;
      case "renewal": {
        // the return: a ring turned round to an arrowhead
        s += A(2.1, 120, 390, 1.1);
        const e = arcPts([0, 0], 2.1, 30, 30, 1)[0];
        s += L([
          [e[0] - 1.6, e[1] - 0.2],
          [e[0], e[1]],
          [e[0] + 0.3, e[1] - 1.6],
        ]);
        break;
      }
    }
    return s;
  };

  // ---- the shells ----------------------------------------------------------------------

  /**
   * Board B's band along `pts`: ash-dark under ash, the pale rim on the
   * outside (`rimPts`). `armed` thickens it and lights the rim iron-lit,
   * board B's braced: a state, never the core.
   * @param {Pt[]} pts @param {Pt[]} rimPts @param {number} w @param {number} a @param {boolean} [armed]
   */
  const band = (pts, rimPts, w, a, armed = false) => {
    let s = line(pts, SPIRIT.ashDark, u(armed ? w + 1.4 : w), 0.9 * a);
    s += line(pts, SPIRIT.ash, u((armed ? w + 1.4 : w) / 2), 0.9 * a);
    s += line(rimPts, armed ? SPIRIT.ironLit : SPIRIT.ashPale, u(0.8), (armed ? 0.95 : 0.6) * a);
    return s;
  };

  /**
   * One family's shell on a body at `b` facing `t`, at seat `layer` (0 board
   * B's at r+3, 1 the inner at r-4). `armed` is the half shell's state:
   * the band runs on past the link down the weapon side and the rim goes
   * iron-lit. `k` < 1 while it forms (alpha) or sheds.
   * @param {Family} fam @param {Pt} b @param {Pt} t
   * @param {{ layer?: number, a?: number, armed?: boolean }} [o]
   */
  const shell = (fam, b, t, o = {}) => {
    const layer = o.layer ?? 0;
    const a = o.a ?? 1;
    const c = shellC(b);
    const rr = seatR(layer);
    const w = bandW(layer);
    const rim = rr + u(w / 2);
    let s = "";
    if (fam === "creation") {
      const h = SPLIT_GAP / 2;
      for (const [a0, a1] of [
        [0, 90 - h],
        [90 + h, 180],
      ])
        s += band(arcPts(c, rr, a0, a1), arcPts(c, rim, a0, a1), w, a);
    } else if (fam === "rider") {
      const side = weaponSide(b, t);
      const a0 = side > 0 ? 90 : 90;
      const a1 = side > 0 ? 90 - HALF_SPAN : 90 + HALF_SPAN;
      s += band(arcPts(c, rr, a0, a1), arcPts(c, rim, a0, a1), w, a, o.armed);
      const end = arcPts(c, rr, a1, a1, 1)[0];
      if (o.armed) {
        // the band runs on past its link down the weapon side, ARMED_LEN
        // units of arc, toward the hand
        const more = ((ARMED_LEN / (BODY + seatU(layer))) * 180) / Math.PI;
        const a2 = side > 0 ? a1 - more : a1 + more;
        const tail = arcPts(c, rr, a1, a2);
        s += line(tail, SPIRIT.ashDark, u(2.4), 0.85 * a);
        s += line(tail, SPIRIT.ash, u(1.2), 0.95 * a);
        const q = tail[tail.length - 1];
        s += disc(q[0], q[1], u(1.3), SPIRIT.ashPale, 0.9 * a);
      }
      s += cuff(end, [side, 0.35], "vital", {
        links: 1,
        tagged: false,
        a,
        k: layer === 0 ? 0.7 : 0.55,
      });
    } else {
      for (const ang of BEAD_ANGLES) {
        const p = arcPts(c, rr, ang, ang, 1)[0];
        const r = u(w / 2 + 0.5);
        s += disc(p[0], p[1], r + u(0.5), SPIRIT.ashPale, 0.6 * a);
        s += disc(p[0], p[1], r, SPIRIT.ashDark, 0.95 * a);
        s += disc(p[0] - r * 0.15, p[1] - r * 0.15, r * 0.6, SPIRIT.ash, 0.95 * a);
      }
    }
    return s;
  };

  /**
   * The tag row on the chest, under the shells: up to `TAG_CAP` tags,
   * newest last, centred; `lit` lights the one that paid.
   * @param {Pt} b @param {GiftTag[]} kinds @param {{ lit?: GiftTag, a?: number, y?: number }} [o]
   */
  const tagRow = (b, kinds, o = {}) => {
    const row = kinds.slice(-TAG_CAP);
    const gap = 7.8 * TAG_K;
    let s = "";
    row.forEach((k, i) => {
      const dx = (i - (row.length - 1) / 2) * gap;
      s += giftTag(k, at(b, dx, o.y ?? TAG_ROW_Y), TAG_K, o.lit === k, o.a ?? 1);
    });
    return s;
  };

  /**
   * The worn shells on a body at `b` facing `t`: the enchantments it wears,
   * oldest first. Families take the seats newest outside, two at most
   * (`SHELL_CAP`); "unfeeling" is board B's own shell, drawn by board B's
   * call. The tags of the enchantments whose family holds a seat go in the
   * row, newest three.
   * @param {Pt} b @param {Pt} t @param {Array<GiftTag | "unfeeling">} worn
   * @param {{ armed?: boolean, lit?: GiftTag, a?: number, braced?: boolean }} [o]
   */
  const wornShells = (b, t, worn, o = {}) => {
    const a = o.a ?? 1;
    /** @type {Array<Family | "unfeeling">} */
    const fams = [];
    for (const w of [...worn].reverse()) {
      const fam = w === "unfeeling" ? w : GIFTS[w].family;
      if (!fams.includes(fam)) fams.push(fam);
    }
    const seated = fams.slice(0, SHELL_CAP);
    let s = "";
    // inner first, so the outer seat draws over it
    for (let layer = seated.length - 1; layer >= 0; layer--) {
      const fam = seated[layer];
      if (fam === "unfeeling") {
        const r = u(BODY) + (layer === 0 ? 0 : u(seatU(1) - seatU(0)));
        s += V.shell(b, r, o.braced ?? false, a);
      } else s += shell(fam, b, t, { layer, a, armed: o.armed && fam === "rider" });
    }
    const tags = /** @type {GiftTag[]} */ (
      worn.filter((w) => w !== "unfeeling" && seated.includes(GIFTS[w].family))
    );
    s += tagRow(b, tags, { lit: o.lit, a });
    return s;
  };

  /**
   * The forming: the cast for all ten. Ash rises from the ground round the
   * feet, up the body's sides, onto the shoulders, where the shell condenses
   * as `k` reaches 1. Every flake stays under its target on the arc, so the
   * cast never passes r+8.
   * @param {Family} fam @param {Pt} b @param {Pt} t @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const shellForm = (fam, b, t, k, rnd, rimmed = false) => {
    const c = shellC(b);
    const rr = seatR(0);
    let s = "";
    const n = 10;
    for (let i = 0; i < n; i++) {
      const ang = 8 + (i / (n - 1)) * 164;
      const to = arcPts(c, rr, ang, ang, 1)[0];
      const side = Math.cos((ang * Math.PI) / 180) >= 0 ? 1 : -1;
      const from = at(b, side * (BODY + 6 + rnd() * 6), BODY * 0.6 + rnd() * 4);
      const q = c01(k * (0.85 + (i % 3) * 0.1));
      const p = along(from, to, q, -u(6) * Math.sin(q * Math.PI));
      s += flake(p, u(1.5 + (1 - q) * 0.8), rnd, 0.5 + 0.45 * q, rimmed);
      if (q < 0.85) s += line([p, along(p, to, 0.2)], SPIRIT.ashPale, u(0.6), 0.5 * (1 - q));
    }
    if (k > 0.6) s += shell(fam, b, t, { a: (k - 0.6) / 0.4 });
    return s;
  };

  /**
   * The settle, the land on the caster's own hit: the shell shut, the last
   * flakes arriving, the tag in the row lit for the one frame of the land.
   * @param {Family} fam @param {GiftTag} kind @param {Pt} b @param {Pt} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const shellSettle = (fam, kind, b, t, rnd, rimmed = false) =>
    shellForm(fam, b, t, 1, rnd, rimmed) + tagRow(b, [kind], { lit: kind });

  /**
   * The shed, the plain 500 ms `onBody` end: the band crumbles off the
   * shoulders and its ash falls down the sides to a sprinkle at the feet.
   * `k` 0 worn, 1 gone. Falling, never rising: it stays under r+8.
   * @param {Family} fam @param {Pt} b @param {Pt} t @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const shellShed = (fam, b, t, k, rnd, rimmed = false) => {
    const c = shellC(b);
    const rr = seatR(0);
    let s = shell(fam, b, t, { a: Math.max(0, 1 - k * 1.3) });
    for (let i = 0; i < 7; i++) {
      const ang = 10 + (i / 6) * 160;
      const p0 = arcPts(c, rr, ang, ang, 1)[0];
      const side = Math.cos((ang * Math.PI) / 180) >= 0 ? 1 : -1;
      const p = /** @type {Pt} */ ([
        p0[0] + side * u(4 + rnd() * 3) * k,
        p0[1] + u(10 + 14 * rnd()) * k,
      ]);
      s += flake(p, u(1.6), rnd, 0.9 * (1 - k * 0.4), rimmed);
    }
    s += ashPile(b, Math.round(k * 6), rnd, 0.9);
    return s;
  };

  /**
   * The counted cleanse: board C's flakes off the shoulders, one per
   * condition the message removed (`n`, a count of events, never an amount),
   * drifting out level from alternate shoulders so none passes r+8.
   * @param {Pt} b @param {number} n @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const cleanseOf = (b, n, t, rnd, rimmed = false) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const row = Math.floor(i / 2);
      const p = at(b, side * (9 + 12 * c01(t)), -11 + row * 4 - 2 * c01(t));
      s += flake(p, u(2.0), rnd, 0.95 * (1 - 0.4 * c01(t)), rimmed);
      s += line(
        [at(b, side * 6, -11 + row * 4), step(p, [-side, 0], u(2))],
        SPIRIT.ashPale,
        u(0.6),
        0.5 * (1 - c01(t) * 0.5),
      );
    }
    return s;
  };

  // ---- Weapon of Renewal: board C's guard with its own tag --------------------------------

  /**
   * The cuff: board B's one link shut round the hand (a one-use spell), the
   * return tag hanging outward. `lit` spends the core: the shut, and the shed
   * on a payoff that came. Given the bearer's centre `o.c`, the tag is held
   * under board F's `TAG_CEIL` (r+8 less half a unit and the tag's radius):
   * board C's cuff geometry lifts it past the bar line when the bearer faces
   * up and to the left.
   * @param {Pt} h @param {Pt} d @param {{ lit?: boolean, open?: number, a?: number, c?: Pt }} [o]
   */
  const renewalCuff = (h, d, o = {}) => {
    const a = o.a ?? 1,
      open = o.open ?? 0;
    const g = (/** @type {number} */ n) => n * S;
    let s = cuff(h, d, "vital", { lit: o.lit, a, open, links: 1, tagged: false });
    const raw = /** @type {Pt} */ ([
      h[0] + d[0] * g(7) * (1 - open * 0.5),
      h[1] + d[1] * g(7) + open * g(9),
    ]);
    const tp = /** @type {Pt} */ ([
      raw[0],
      o.c ? Math.max(raw[1], o.c[1] - u(V.TAG_CEIL)) : raw[1],
    ]);
    s += line([step(h, d, g(3)), step(tp, d, -g(3.4))], SPIRIT.iron, g(1.0), a);
    s += giftTag("renewal", tp, 0.85, o.lit ?? false, a);
    return s;
  };

  /**
   * Weapon of Renewal worn on a bearer at `c` facing `t`: the weapon at rest,
   * the steal-backs' plain bar across it at the hand, the one-link cuff with
   * the return. @param {Pt} c @param {Pt} t @param {Rnd} rnd
   * @param {{ lit?: boolean, a?: number, rimmed?: boolean, open?: number, pose?: "wind" | "strike" | "rest" }} [o]
   */
  const wornRenewal = (c, t, rnd, o = {}) => {
    const pose = o.pose ?? "rest";
    const h = hand(c, t);
    const a = o.a ?? 1;
    let s = weapon(c, t, pose);
    s += guardBand(h, V.bladeDir(c, t, pose), "vengeful", rnd, {
      a: a * (1 - (o.open ?? 0) * 0.8),
      rimmed: o.rimmed,
      lit: o.lit,
    });
    s += renewalCuff(h, dir(c, h), { lit: o.lit, a, open: o.open ?? 0, c });
    return s;
  };

  /**
   * The settle, board C's: ash condenses from a ring onto the hand, the bar
   * laid under it, the cuff shutting at `k` 1 with the core.
   * @param {Pt} c @param {Pt} t @param {number} k @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const settleRenewal = (c, t, k, rnd, rimmed = false) => {
    const h = hand(c, t);
    const bd = restDir(c, t);
    const mid = step(h, bd, u(5.5));
    let s = weapon(c, t, "rest");
    s += guardBand(h, bd, "vengeful", rnd, { a: 0.3 + 0.7 * k, rimmed });
    s += ashGather(/** @type {Pt} */ ([mid[0], mid[1] + u(10)]), 8, k, rnd, 1, rimmed);
    s += renewalCuff(h, dir(c, h), { lit: k >= 0.95, a: 0.4 + 0.6 * k, c });
    return s;
  };

  /**
   * The shed, board C's: the cuff springs open, the link and the tag drop,
   * the bar's ash drifts off the hand. `paid` lights the falling tag, only
   * when the bearer's own payoff message came; otherwise it falls unlit.
   * @param {Pt} c @param {Pt} t @param {number} k @param {Rnd} rnd @param {{ paid?: boolean, rimmed?: boolean }} [o]
   */
  const shedRenewal = (c, t, k, rnd, o = {}) => {
    const h = hand(c, t);
    const bd = restDir(c, t);
    let s = weapon(c, t, "rest");
    s += guardBand(h, bd, "vengeful", rnd, { a: 1 - k * 0.8, rimmed: o.rimmed });
    s += ashDrift(step(h, bd, u(5.5)), 4, [0.4, -0.6], k * 0.6, rnd, 0.9, o.rimmed ?? false);
    s += renewalCuff(h, dir(c, h), { open: k, a: 1 - k * 0.4, lit: o.paid ?? false, c });
    return s;
  };

  // ---- Empowerment: board A's aura spirit with its own mark -------------------------------

  /**
   * The raised chevrons: board A's mark grammar (a 6 by 6 glyph on a 4.2
   * unit ash disc at the chest), two chevrons stacked pointing up.
   * @param {Pt} p @param {number} [k] @param {boolean} [lit] @param {number} [a]
   */
  const empMark = (p, k = 1, lit = false, a = 1) => {
    const m = (/** @type {number} */ n) => u(n) * k;
    const col = lit ? SPIRIT.core : SPIRIT.iron;
    let s = disc(p[0], p[1], m(4.2), lit ? SPIRIT.green : SPIRIT.ash, 0.9 * a);
    if (lit) s += disc(p[0], p[1], m(5.6), SPIRIT.core, 0.25 * a);
    for (const dy of [-1.3, 1.3])
      s += line(
        [
          [p[0] - m(2.6), p[1] + m(dy + 1.1)],
          [p[0], p[1] + m(dy - 1.3)],
          [p[0] + m(2.6), p[1] + m(dy + 1.1)],
        ],
        col,
        m(1.2),
        a,
      );
    return s;
  };

  /**
   * Empowerment standing: board A's three-stake aura stance, the plate, the
   * ghost and the raised chevrons. @param {Pt} b @param {Pt} d @param {string} team
   * @param {{ a?: number, lit?: boolean, taut?: number }} [o]
   */
  const empSpirit = (b, d, team, o = {}) => {
    const a = o.a ?? 1;
    let s = stanceAura(b, o.taut ?? 1, a);
    s += plate(b, team, a);
    s += ghost(b, d, 1, a);
    s += empMark(chest(b), 1, o.lit ?? false, a);
    return s;
  };

  /**
   * The arrival, board A's: ash gathers inward, the figure condenses from
   * above onto its stance, the chains draw taut over the last third.
   * @param {Pt} b @param {Pt} d @param {string} team @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const empArrive = (b, d, team, t, rnd, rimmed = false) => {
    const kFig = Math.max(0.3, Math.min(1, 0.5 + t * 0.5));
    const lift = u(10) * (1 - t);
    const taut = c01((t - 0.65) / 0.35);
    let s = stanceAura(b, taut, Math.min(1, 0.3 + t));
    s += plate(b, team, Math.min(1, t * 1.5));
    s += `<g opacity="${f(Math.min(1, t * 1.2))}">${ghost([b[0], b[1] - lift], d, kFig, 1)}</g>`;
    if (t < 0.95) s += ashGather(b, 10, t, rnd, 0.9, rimmed);
    if (t > 0.5) {
      const c = chest(b);
      s += empMark([c[0], c[1] + lift * 0.5], 1, t > 0.9, Math.min(1, (t - 0.5) * 2));
    }
    return s;
  };

  /**
   * The wind, board A's departure: the figure thins, its ash drifts up and
   * away, the chains go slack. @param {Pt} b @param {Pt} d @param {string} team @param {number} t @param {Rnd} rnd @param {boolean} [rimmed]
   */
  const empDepart = (b, d, team, t, rnd, rimmed = false) => {
    const a = Math.max(0, 1 - t * 1.1);
    let s = stanceAura(b, 1 - t, Math.max(0.25, 1 - t * 0.8));
    s += plate(b, team, a);
    s += `<g opacity="${f(a)}">${ghost(b, d, 1 - t * 0.35, 1)}</g>`;
    s += empMark(chest(b), 1, false, a);
    s += ashDrift(at(b, 0, -14), 7, [0.35, -1], t, rnd, 0.9, rimmed);
    s += ashPile(b, Math.round(t * 10), rnd, 1);
    return s;
  };

  // ---- Explosive Growth's shard: board F's, with no origin -------------------------------

  /**
   * Board F's shard standing in a foe the message hit, upright: dropped in
   * from straight over the body, so it points at no creature, no urn and no
   * struck foe. The message does not say where the creature stood.
   * @param {Pt} p @param {Rnd} rnd @param {{ rimmed?: boolean, a?: number }} [o]
   */
  const growthShard = (p, rnd, o = {}) => V.shardIn(p, at(p, 0, -60), rnd, o);

  // ---- the others, to read apart -----------------------------------------------------

  /** A Monk enchantment as the renderer draws one: the ring, and light from above. @param {Pt} b @param {Rnd} rnd */
  const monkEnchant = (b, rnd) => V.enchantRing(b) + V.monkHeal(b, rnd);

  return {
    ...V,
    GIFT_FAMILIES,
    GIFTS,
    RENEWAL_TAG,
    EMPOWER_MARK,
    SHELL_SEATS,
    SPLIT_GAP,
    HALF_SPAN,
    BEAD_ANGLES,
    ARMED_LEN,
    SHELL_CAP,
    TAG_CAP,
    TAG_ROW_Y,
    TAG_K,
    arcPts,
    shellC,
    seatR,
    bandW,
    weaponSide,
    giftTag,
    giftShell: shell,
    tagRow,
    wornShells,
    shellForm,
    shellSettle,
    shellShed,
    cleanseOf,
    renewalCuff,
    wornRenewal,
    settleRenewal,
    shedRenewal,
    empMark,
    empSpirit,
    empArrive,
    empDepart,
    growthShard,
    monkEnchant,
    unfeelingTag: (/** @type {Pt} */ p, k = 1, lit = false, a = 1) =>
      tag("unfeeling", p, k, lit, a),
  };
};
