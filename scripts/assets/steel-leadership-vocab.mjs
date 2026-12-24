// The Steel leadership vocabulary: Leadership board F (#5922, the Paragon's
// signets, skills, shouts and Spear Swipe) on top of board C's shouts
// (`steel-command-vocab.mjs`), Paragon A's spear (`steel-spear-vocab.mjs`)
// and the Warrior's signets (`steel-signet-vocab.mjs`). C's bark, plate and
// four shapes, A's bite and the Warrior's sliver are reused unchanged. F adds
// what a leader does without shouting:
//
// - the clasp: a signet is a word held in the spear, not spoken: an iron
//   clasp on the shaft over the hand, one gold line in it, a steel ring
//   tightening onto it over the cast.
// - the raised line: Signet of Return's land, a gold-spined steel post levered
//   up from the floor beside the body it stands up.
// - the jaws: a skill that tests its foe. Two steel arcs either side of it,
//   shut on a gold line when the test holds, left open and grey when not.
// - the temper: the Warrior's sliver with the gold spine and short iron notches.
//   The gold goes out while Natural Temper is suppressed.
// - the gathering: Lion's Comfort's strokes from all round, gold down each.
// - the wings: the guardian. Steel pinions folded behind the shoulders, a pair
//   for Angelic Bond and one low for Angelic Protection. They open once, lit,
//   on the body whose death was refused; the rest let theirs fall.
// - the hot rim: Burning Shield, a buckler's edge with a line of heat along it,
//   and the embers it throws at whoever struck it.
//
// No new hex: Steel's colours, A's Paragon gold and cream, and the renderer's
// flame through `steel-arrow-vocab.mjs`.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelArrowVocab } from "./steel-arrow-vocab.mjs";
import { plateOwner, steelCommandVocab } from "./steel-command-vocab.mjs";
import { steelSignetVocab } from "./steel-signet-vocab.mjs";
import { steelSpearVocab } from "./steel-spear-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./steel-command-vocab.mjs").CommandKind} CommandKind */

/** F's two worn shouts, sorted by status id as `worn` is, and the C shape each takes. */
export const LEADERS = /** @type {Array<[string, CommandKind]>} */ ([
  ["lead-the-way", "move"],
  ["theyre-on-fire", "guard"],
]);

/** C's owner test with F's shouts in the list: one plate a body. @param {string[]} worn */
export const leaderOwner = (worn) =>
  plateOwner(
    worn,
    LEADERS.map(([id]) => id),
  );

/** The statuses that share the sliver's place, F's and the Warrior's: the first by id wears it. */
export const SLIVERS = [
  "focused-anger",
  "natural-temper",
  "rage-of-the-ntouka",
  "warriors-cunning",
];

export const steelLeadershipVocab = (/** @type {number} */ S) => {
  const C3 = steelCommandVocab(S);
  const G = steelSignetVocab(S);
  const A = steelSpearVocab(S);
  const { ARROW, flameCue } = steelArrowVocab(S);
  const { u, on, add, dir, hand, star, BODY, STEEL, PARAGON, SPINE, RIM_IN, RIM_OUT, rimArc } = C3;
  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const UP = -Math.PI / 2;

  // ---- the clasp ---------------------------------------------------------------------

  /** How far over the hand the clasp sits on the upright shaft, u. */
  const CLASP_UP = 5;
  /** @param {Pt} c @param {Pt} t */
  const claspAt = (c, t) => add(hand(c, t), [0, -1], u(CLASP_UP));

  /**
   * The clasp on the spear at cast progress `k`, 0..1: a steel ring tightens
   * onto the shaft and the gold line lengthens in the iron. `lit` is the
   * frame the word is let go. @param {Pt} c @param {Pt} t @param {number} k @param {{ lit?: boolean }} [o]
   */
  const clasp = (c, t, k, o = {}) => {
    const p = claspAt(c, t);
    const h = u(3.4);
    let s = "";
    if (k < 1)
      s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(u(10 - 6 * k))}" fill="none" stroke="${STEEL.steel}" stroke-width="${f(u(1))}" stroke-opacity="${f(0.45 + 0.5 * k)}"/>`;
    s += line([add(p, [0, 1], h), add(p, [0, -1], h)], STEEL.iron, u(5), 1);
    s += line([add(p, [0, 1], h * 0.8), add(p, [0, -1], h * 0.8)], STEEL.steel, u(3), 1);
    s += line([add(p, [0, 1], h * 0.7 * k), add(p, [0, -1], h * 0.7 * k)], PARAGON.gold, u(1.4), 1);
    if (o.lit) s += star(p, u(6), STEEL.spark, 0.95, 4);
    return s;
  };

  // ---- the raised line ---------------------------------------------------------------

  /** The post's place, u left of the body's centre: past the bar's column (r+8). */
  const POST_X = BODY + 11;
  const POST = 2 * BODY + 4;

  /**
   * The raised line at `t` 0..1: a steel post with the gold spine, hinged on
   * the floor at the body's left, levered from flat to upright by 0.6, then
   * fading. @param {Pt} c @param {number} t
   */
  const raisedLine = (c, t) => {
    const up = Math.min(1, t / 0.6);
    const a = -(Math.PI / 2) * up;
    const foot = /** @type {Pt} */ ([c[0] - u(POST_X), c[1] + u(BODY)]);
    const d = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
    const at = (/** @type {number} */ q) => add(foot, d, u(POST * q));
    const s =
      line([at(0), at(1)], STEEL.iron, u(5), 1) +
      line([at(0.02), at(0.98)], STEEL.steel, u(3.4), 1) +
      line([at(0.06), at(0.94)], PARAGON.gold, u(1.3), 1) +
      disc(foot[0], foot[1], u(2.6), STEEL.iron, 1) +
      (up === 1 ? star(at(1), u(4), STEEL.spark, 0.9, 4) : "");
    return `<g opacity="${f(t <= 0.6 ? 1 : 1 - ((t - 0.6) / 0.4) * 0.85)}">${s}</g>`;
  };

  // ---- the jaws ------------------------------------------------------------------------

  const JAW_SPAN = 0.62;
  /**
   * The jaws round foe `t`: `held` shuts them on the body's edge with the
   * gold lit; else they stand open and grey, with no gold, and fade.
   * @param {Pt} t @param {boolean} held @param {number} [a]
   */
  const jaws = (t, held, a = 1) => {
    const r = BODY + (held ? 2.6 : 7);
    let s = "";
    for (const m of [0, Math.PI]) {
      const arcOf = (/** @type {number} */ q, /** @type {number} */ rr = r) =>
        rimArc(t, u(rr), m - JAW_SPAN * q, m + JAW_SPAN * q);
      s += line(arcOf(1), STEEL.iron, u(4.2), 1);
      s += line(arcOf(0.95), held ? STEEL.steel : PLAIN, u(2.6), 1);
      if (held) {
        s += line(arcOf(0.85), PARAGON.gold, u(1.2), 1);
        s += star(on(t, u(r + 1), m), u(4), STEEL.spark, 0.95, 4);
      }
    }
    return a === 1 ? s : `<g opacity="${f(a)}">${s}</g>`;
  };
  /** The grey of a thing with nothing in it: the Warrior's flick pane. */
  const PLAIN = "#8d939b";

  // ---- the leader's own ------------------------------------------------------------------

  const TEMPER_HALF = 0.5;
  /**
   * The temper: the Warrior's sliver at the sliver's place with the gold
   * spine. `elite` (Focused Anger) is the Warrior's elite sliver, its teeth and
   * hairline; `out` (Natural Temper while enchanted) has no gold and is dim.
   * @param {Pt} c @param {Pt} v @param {{ elite?: boolean, out?: boolean }} [o]
   */
  const temper = (c, v, o = {}) => {
    const a = G.frontOf(v, TEMPER_HALF);
    let s = G.sliver(c, v, { elite: o.elite });
    if (!o.out)
      s += line(
        rimArc(c, u((RIM_IN + RIM_OUT) / 2 + 0.3), a - TEMPER_HALF * 0.85, a + TEMPER_HALF * 0.85),
        PARAGON.gold,
        u(SPINE + 0.3),
        1,
      );
    return o.out ? `<g opacity="0.55">${s}</g>` : s;
  };

  /**
   * The gathering: Leader's Comfort's land, six strokes drawn in from all
   * round, gold down each, the breath's chest light under them. Always six.
   * @param {Pt} c @param {number} k 0..1
   */
  const gathering = (c, k) => {
    let s = disc(c[0], c[1], u(3 + 3 * k), STEEL.edge, 0.6 * (1 - k));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2; // none at screen-up: the bar's
      const far = on(c, u(BODY + 13 - 9 * k), a);
      const near = on(c, u(BODY + 4 - 7 * k), a);
      s +=
        line([far, near], STEEL.iron, u(3.4), 1 - k * 0.4) +
        line([far, near], STEEL.steel, u(2.2), 1 - k * 0.4) +
        line([far, near], PARAGON.gold, u(1), 1 - k * 0.4);
    }
    return s;
  };

  // ---- the wings ---------------------------------------------------------------------------

  /** Each pinion of a wing: rad from screen-up to its tip, and its reach, u; folded, open, and the low one's. */
  const FOLDED = /** @type {Pt[]} */ ([
    [1.02, BODY + 8.5],
    [1.36, BODY + 8],
    [1.7, BODY + 6],
  ]);
  const OPEN = /** @type {Pt[]} */ ([
    [1.02, BODY + 25],
    [1.36, BODY + 23],
    [1.7, BODY + 17],
  ]);
  const LOW = /** @type {Pt[]} */ ([
    [1.78, BODY + 8],
    [2.14, BODY + 8.5],
    [2.5, BODY + 7.5],
  ]);

  /** One pinion from the shoulder to `tip`, `w` u wide: a blade with a rounded back. @param {Pt} root @param {Pt} tip @param {number} w @param {boolean} gold @param {boolean} elite */
  const pinion = (root, tip, w, gold, elite) => {
    const d = dir(root, tip);
    const n = /** @type {Pt} */ ([-d[1], d[0]]);
    const len = Math.hypot(tip[0] - root[0], tip[1] - root[1]);
    const p = (/** @type {number} */ q, /** @type {number} */ y) =>
      add(add(root, d, len * q), n, u(y));
    let s = poly(
      [
        p(0, -w * 0.5),
        p(0.55, -w),
        p(0.88, -w * 0.7),
        tip,
        p(0.88, w * 0.7),
        p(0.55, w),
        p(0, w * 0.5),
      ],
      STEEL.steel,
      1,
      `stroke="${STEEL.iron}" stroke-width="${f(u(1))}" stroke-linejoin="round"`,
    );
    if (gold) s += line([p(0.1, 0), p(0.92, 0)], PARAGON.gold, u(SPINE + 0.2), 1);
    if (elite) s += line([p(0.3, -w * 0.75), p(0.85, -w * 0.6)], STEEL.eliteGold, u(0.5), 1);
    return s;
  };

  /**
   * One wing on side `s` (1 screen-right), `open` 0..1 between the folded and
   * the open places. Drawn under the body: only what passes the rim shows.
   * @param {Pt} c @param {number} s @param {number} open @param {boolean} elite
   */
  const wing = (c, s, open, elite) => {
    const root = add(c, [s * 0.5, -0.2], u(BODY));
    return FOLDED.map(([a0, r0], i) => {
      const [a1, r1] = OPEN[i] ?? [a0, r0];
      const a = a0 + (a1 - a0) * open;
      const tip = on(c, u(r0 + (r1 - r0) * open), UP + s * a);
      return pinion(root, tip, 2.6 + 1.6 * open, i === 0, elite && i === 0);
    })
      .reverse()
      .join("");
  };

  /** Angelic Bond worn: the pair, folded. Under the body. @param {Pt} c */
  const wings = (c, open = 0) => wing(c, -1, open, true) + wing(c, 1, open, true);

  /** Angelic Protection worn: one wing, screen-left and low. Under the body. @param {Pt} c */
  const lowWing = (c) => {
    const root = add(c, [-0.35, 0.35], u(BODY));
    return LOW.map(([a, r], i) => pinion(root, on(c, u(r), UP - a), 2.6, i === 1, false)).join("");
  };

  /** One loose feather at `p`, leaning `a`. @param {Pt} p @param {number} a @param {boolean} gold */
  const feather = (p, a, gold) => {
    const d = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
    return pinion(add(p, d, -u(4)), add(p, d, u(4)), 1.5, gold, false);
  };

  /** The light the opening throws, under the wings: the family's cream over gold. @param {Pt} c @param {number} a */
  const wingLight = (c, a) =>
    [
      [44, 0.1],
      [33, 0.16],
      [23, 0.3],
    ]
      .map(([r, k]) => disc(c[0], c[1], u(r ?? 0), PARAGON.gold, (k ?? 0) * a))
      .join("") + disc(c[0], c[1], u(BODY + 4), PARAGON.cream, 0.6 * a);

  /**
   * The refusal: the saved body's beat at `t` 0..1. Under the body, the light and the
   * wings thrown open by 0.15 and held to 0.55; then five feathers come
   * down. @param {Pt} c @param {number} t
   */
  const refusal = (c, t) => {
    if (t <= 0.55) {
      const open = Math.min(1, t / 0.15);
      return wingLight(c, open * (1 - Math.max(0, t - 0.3))) + wings(c, open);
    }
    const k = (t - 0.55) / 0.45;
    const from = /** @type {Pt[]} */ ([
      [-30, -10],
      [-22, 2],
      [21, -4],
      [31, -12],
      [27, 6],
    ]);
    return (
      wingLight(c, 0.4 * (1 - k)) +
      `<g opacity="${f(1 - k * 0.7)}">${from
        .map(([x, y], i) =>
          feather(
            add(add(c, [x, 0], u(1)), [0, y + 18 * k], u(1)),
            1.2 + (i % 2) * 0.8,
            i % 2 === 0,
          ),
        )
        .join("")}</g>`
    );
  };

  /** The letting go: every other bearer's wings slip down the back unlit as they fade, 300 ms. Under the body. @param {Pt} c @param {number} t */
  const lettingGo = (c, t) =>
    `<g opacity="${f(1 - t * 0.8)}">${wings(add(c, [0, 1], u(8 * t)))}</g>`;

  // ---- the hot rim ----------------------------------------------------------------------------

  /** The rim's place: the middle of the renderer's shield arc, off the facing to the shield side, and u out. */
  const SHIELD = 1.31;
  const HOT_HALF = 0.55;
  const HOT_AT = BODY + 3.4;
  /** The health bar's side, as the refrain keeps it. */
  const HOT_TOP = 0.5;
  /** @param {Pt} v */
  const hotAngle = (v) => {
    const a = ang(v) - SHIELD;
    const d = Math.atan2(Math.sin(a - UP), Math.cos(a - UP));
    const keep = HOT_TOP + HOT_HALF;
    return Math.abs(d) >= keep ? a : UP + (d < 0 ? -keep : keep);
  };

  /**
   * The hot rim worn: a steel arc on the shield side, a line of flame along
   * its outer edge, three embers standing on it. `cold` has neither.
   * @param {Pt} c @param {Pt} v @param {{ cold?: boolean }} [o]
   */
  const hotRim = (c, v, o = {}) => {
    const a = hotAngle(v);
    let s =
      line(rimArc(c, u(HOT_AT), a - HOT_HALF, a + HOT_HALF), STEEL.iron, u(4.4), 1) +
      line(rimArc(c, u(HOT_AT), a - HOT_HALF * 0.95, a + HOT_HALF * 0.95), STEEL.steel, u(2.8), 1) +
      line(
        rimArc(c, u(HOT_AT - 0.6), a - HOT_HALF * 0.8, a + HOT_HALF * 0.8),
        PARAGON.gold,
        u(0.9),
        1,
      );
    if (o.cold) return s;
    s += line(
      rimArc(c, u(HOT_AT + 1.3), a - HOT_HALF * 0.9, a + HOT_HALF * 0.9),
      ARROW.flame,
      u(1.2),
      1,
    );
    for (const q of [-0.32, 0, 0.32]) {
      const p = on(c, u(HOT_AT + 3), a + q);
      s += disc(p[0], p[1], u(1.4), ARROW.flame, 1) + disc(p[0], p[1], u(0.7), ARROW.flameTip, 1);
    }
    return s;
  };

  /** The block on the rim: A's guard spark at its middle, the rim cold under it. @param {Pt} c @param {Pt} v */
  const rimSpark = (c, v) => {
    const a = hotAngle(v);
    const d = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
    const m = on(c, u(HOT_AT), a);
    return hotRim(c, v, { cold: true }) + A.guard(add(m, d, -u(BODY + 6)), add(m, d, u(1)));
  };

  /** The answer: four embers from the rim to the striker `t`, the first nearly there. @param {Pt} c @param {Pt} v @param {Pt} t */
  const embers = (c, v, t) => {
    const from = on(c, u(HOT_AT + 2), hotAngle(v));
    let s = "";
    for (let i = 0; i < 4; i++) {
      const q = 0.8 - i * 0.2;
      const p = /** @type {Pt} */ ([
        from[0] + (t[0] - from[0]) * q,
        from[1] + (t[1] - from[1]) * q - u(5) * Math.sin(Math.PI * q),
      ]);
      const r = 2 - i * 0.3;
      s += disc(p[0], p[1], u(r), ARROW.flame, 1) + disc(p[0], p[1], u(r * 0.5), ARROW.flameTip, 1);
    }
    return s;
  };

  return {
    ...C3,
    bite: A.bite,
    guard: A.guard,
    heldSpear: A.heldSpear,
    sliver: G.sliver,
    breath: G.breath,
    held: G.held,
    flameCue,
    ARROW,
    clasp,
    raisedLine,
    jaws,
    temper,
    gathering,
    wings,
    lowWing,
    refusal,
    lettingGo,
    hotRim,
    rimSpark,
    embers,
  };
};
