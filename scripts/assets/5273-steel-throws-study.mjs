// Study board for #5273, Paragon slice, Spear Mastery board B: the throws
// and their riders. Twelve attacks: Wild Throw, Stunning Strike (elite),
// Harrier's Toss, Spear of Lightning, Blazing Spear, Mighty Throw,
// Unblockable Throw, Wearying Spear, Disrupting Throw, Swift Javelin, Spear
// of Redemption and Holy Spear. Nothing here is in the game yet
// (`signatures/paragon.ts` is an empty table); the board stacks on board A
// (`5273-steel-spears-study.mjs`, the wounds) and adds no new land.
//
// The one idea: THE RIDER RIDES A'S BITE. A fixed the flight, the land and
// the standing spear. Each rider here is a payoff on the bite, or a change
// to the flight, drawn only when the frame really says it happened:
//   the element head (Lightning, Blazing: the blade tinted, the gold spine
//     kept) and its land (the entry spark; the brand),
//   the borrowed payoffs (Ranger B's daze and pin, Warrior E's breaker,
//     Ranger C's call),
//   the holy splash (a spoke to each splashed foe, the holy feet under it),
//   and nothing at all where the frame has nothing (Harrier's, Unblockable,
//     Wearying's price, Redemption's miss, Swift's cause).
//
// Rows: 0 the family; 1-12 the twelve; 13 the twelve at game zoom;
// 14 floors; 15 reduced motion.
//
// `node scripts/assets/5273-steel-throws-study.mjs` writes
// docs/art/5273-steel-throws-study.png and prints the band measurements.

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import { airVocab } from "./air-study-vocab.mjs";
import {
  C,
  body,
  f,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { steelThrowVocab } from "./steel-throw-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelThrowVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const P = steelThrowVocab(S);
const P1 = steelThrowVocab(1); // game zoom
const AIR = airVocab(S); // the Air family, for the read apart only
const { BODY, STEEL, PARAGON, ELEMENT, HOLY, TRAIN, HALL, WET_SAND, HEAVENLY, dir } = P;
const RAD = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
const rnd = prng(5744);

// ---- the body as the renderer draws it ---------------------------------------
/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string,
 *   bar?: boolean, health?: number, fade?: number }} Actor
 */
/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body, the marks over it, the bar on top.
 * @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.85))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.fade !== undefined) return `<g opacity="${f(o.fade)}">${s}</g>`;
  return s;
};
/** A panel scene: ground art, bodies back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure(a, o.Z ?? S);
  s += o.air ?? "";
  return s;
};

// ---- positions ---------------------------------------------------------------------
// The pair 77 u apart (the spear reaches 325 u; the panel holds 125), the foe higher.
const ME = /** @type {Pt} */ ([52, 154]);
const FOE = /** @type {Pt} */ ([196, 98]);

/**
 * The Paragon at `c` facing `t`: the renderer's upright spear in the hand
 * unless it is away (`thrown`), `mark` over the body. @param {Pt} c @param {Pt} t
 * @param {Partial<Actor> & { thrown?: boolean }} [more]
 */
const paragon = (c, t, more = {}, V = P) => {
  const { thrown = false, ...rest } = more;
  return /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ...rest,
    over: (thrown ? "" : V.heldSpear(c, t)) + (rest.over ?? ""),
  });
};
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle">${s}</text>`;
/** A small note on a panel, the study's stand-in for a state the client holds; wraps inside the panel. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  wrapCaption(s, PW - 16, 8)
    .map((l, i) => text(Math.max(6, Math.min(x, PW - 6 - l.length * 4.6)), y + i * 9, l, 8, C.ink))
    .join("");
/** A centred label, clamped inside the panel. */
const ctext = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {string} */ s,
  size = 9,
  fill = C.inkDim,
) => {
  const hw = (s.length * size * 0.55) / 2;
  const cx = Math.max(6 + hw, Math.min(PW - 6 - hw, x));
  return `<text x="${f(cx)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${f(size)}" fill="${fill}" text-anchor="middle">${s}</text>`;
};
/** A zoom-row label, broken at the space nearest its middle when long. */
const zoomLabel = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) => {
  if (s.length <= 13) return ctext(x, y, s, 8);
  /** @type {number[]} */
  const sp = [];
  for (let i = 0; i < s.length; i++) if (s.charAt(i) === " ") sp.push(i);
  const cut = sp.reduce(
    (b, i) => (Math.abs(i - s.length / 2) < Math.abs(b - s.length / 2) ? i : b),
    -1,
  );
  if (cut < 0) return ctext(x, y, s, 8);
  return ctext(x, y, s.slice(0, cut), 8) + ctext(x, y + 9, s.slice(cut + 1), 8);
};
/** Every body's r+8 line, dashed, across its column: the band the clamp and the clip test against. @param {Pt[]} bodies */
const bandLines = (bodies, Z = S) =>
  bodies
    .map((b) => {
      const y = b[1] - (BODY + 8) * Z;
      const hw = (BODY + 8) * Z;
      return `<line x1="${f(b[0] - hw)}" y1="${f(y)}" x2="${f(b[0] + hw)}" y2="${f(y)}" stroke="${FLOAT_INFO}" stroke-width="1" stroke-dasharray="3 3" stroke-opacity="0.8"/>`;
    })
    .join("");

// ---- the looks ---------------------------------------------------------------------
/** The javelin mid-flight, `k` of the way, with its smear and the renderer's ground line. @param {Pt} c @param {Pt} t */
const flight = (
  c,
  t,
  k = 0.55,
  o = /** @type {{ elite?: boolean, plain?: boolean, element?: "lightning" | "fire", mighty?: boolean, bodies?: Pt[] }} */ ({}),
  V = P,
) => {
  const p = V.flightAt(c, t, k);
  const d = dir(c, t);
  // The band clip is shown at study zoom only: A's clip ids count per kit instance.
  const bodies = V === P ? (o.bodies ?? [c, t]) : undefined;
  if (o.plain) return V.groundLine(p, d) + V.javelin(p, d, { plain: true });
  if (o.element) return V.groundLine(p, d) + V.elementShot(p, d, o.element, { bodies });
  if (o.mighty) return V.groundLine(p, d) + V.mightyShot(p, d, c, t, { bodies });
  return V.groundLine(p, d) + V.shot(p, d, { elite: o.elite, bodies });
};
/** The whole flight scene: the Paragon has thrown, the javelin is in the air. */
const flightScene = (
  o = /** @type {{ k?: number, elite?: boolean, plain?: boolean, element?: "lightning" | "fire", mighty?: boolean, air?: string, me?: Partial<Actor>, foe?: Partial<Actor> }} */ ({}),
) =>
  scene({
    actors: [paragon(ME, FOE, { thrown: true, ...(o.me ?? {}) }), foe(FOE, o.foe ?? {})],
    air:
      flight(ME, FOE, o.k ?? 0.55, {
        elite: o.elite,
        plain: o.plain,
        element: o.element,
        mighty: o.mighty,
      }) + (o.air ?? ""),
  });
/** The land scene: the ridden bite on the foe, the Paragon's spear away. */
const landScene = (
  o = /** @type {{ bite?: Parameters<Vocab["riddenBite"]>[2], air?: string, foe?: Partial<Actor>, me?: Partial<Actor>, c?: Pt, t?: Pt, under?: string, noBite?: boolean }} */ ({}),
) => {
  const c = o.c ?? ME;
  const t = o.t ?? FOE;
  return scene({
    ground: o.under ?? "",
    actors: [paragon(c, t, { thrown: true, ...(o.me ?? {}) }), foe(t, o.foe ?? {})],
    air: (o.noBite ? "" : P.riddenBite(t, c, o.bite ?? {})) + (o.air ?? ""),
  });
};
/** Three pairs at game zoom, 1 px/u, a look on each. */
const zoomRow = (
  /** @type {Array<(c: Pt, t: Pt) => string>} */ looks,
  labels = /** @type {string[]} */ ([]),
  y = 110,
) =>
  scene({
    Z: 1,
    actors: looks.flatMap((_, i) => {
      const c = /** @type {Pt} */ ([24 + i * 74, y]);
      const t = /** @type {Pt} */ ([c[0] + 46, y - 12]);
      return [paragon(c, t, { thrown: true }, P1), foe(t)];
    }),
    air:
      looks
        .map((look, i) => {
          const c = /** @type {Pt} */ ([24 + i * 74, y]);
          const t = /** @type {Pt} */ ([c[0] + 46, y - 12]);
          return look(c, t);
        })
        .join("") + labels.map((l, i) => zoomLabel(47 + i * 74, y + 44, l)).join(""),
  });
/** The look at 1 px/u: the ridden bite with options. */
const zoomBite =
  (o = /** @type {Parameters<Vocab["riddenBite"]>[2]} */ ({})) =>
  (/** @type {Pt} */ c, /** @type {Pt} */ t) =>
    P1.riddenBite(t, c, o);
/** A flight at 1 px/u. */
const zoomFlight =
  (o = /** @type {Parameters<typeof flight>[3]} */ ({})) =>
  (/** @type {Pt} */ c, /** @type {Pt} */ t) =>
    flight(c, t, 0.5, o, P1);

// ---- the holy splash scene --------------------------------------------------------------
// The Paragon low left, the summoned target mid panel, three foes near it:
// one east, one west and low, one due north (#5549, the hard facing for the spoke).
const H_ME = /** @type {Pt} */ ([44, 184]);
const H_T = /** @type {Pt} */ ([150, 118]);
const H_N = /** @type {Pt} */ ([150, 58]);
const H_E = /** @type {Pt} */ ([212, 150]);
const H_W = /** @type {Pt} */ ([92, 160]);
const H_ALL = [H_ME, H_T, H_N, H_E, H_W];
/** @param {{ others?: Pt[], k?: number, after?: boolean, bands?: boolean, air?: string }} [o] */
const holyScene = (o = {}) => {
  const others = o.others ?? [H_N, H_E, H_W];
  const after = o.after ?? false;
  return scene({
    actors: [
      paragon(H_ME, H_T, { thrown: true }),
      foe(H_T, { health: 0.6 }),
      ...others.map((q) => foe(q, after ? { over: P.burningCue(q) } : {})),
    ],
    air:
      (after
        ? `<g opacity="0.35">${P.bite(H_T, H_ME, { bodies: H_ALL })}</g>` +
          `<g opacity="0.3">${P.holySplash(H_T, others, { bodies: H_ALL, k: 1 })}</g>`
        : P.bite(H_T, H_ME, { bodies: H_ALL }) +
          P.holySplash(H_T, others, { bodies: H_ALL, k: o.k ?? 1 })) +
      (o.bands ? bandLines(H_ALL) : "") +
      (o.air ?? ""),
  });
};

// ---- the band measurements ------------------------------------------------------------
// The spear pin's standing spear over 360 facings, at 77 u and at 40 u: how
// often all 22 u show out of the hand, how often a band shortens it, how
// often it is cut (under 10 u). The pin's hand is on the foe's near side,
// so it clears more often than A's chest entry.
const measure = (/** @type {number} */ far) => {
  const steps = 360;
  let full = 0,
    shortened = 0,
    cut = 0;
  const c = /** @type {Pt} */ ([0, 0]);
  for (let i = 0; i < steps; i++) {
    const a = -Math.PI / 2 + (i / steps) * 2 * Math.PI; // from due north, clockwise
    const t = /** @type {Pt} */ ([Math.cos(a) * far * S, Math.sin(a) * far * S]);
    const h = P.pinAt(t, c);
    const n = P.standLength(h, dir(c, h), [c, t]);
    if (n === P.SHOWING) full++;
    else if (n > 0) shortened++;
    else cut++;
  }
  return { full, shortened, cut };
};
const M77 = measure(77);
const M40 = measure(40);
console.log(
  `spear pin's standing spear over 360 facings: at 77 u whole on ${String(M77.full)}, shortened on ${String(M77.shortened)}, cut on ${String(M77.cut)}; at 40 u whole on ${String(M40.full)}, shortened on ${String(M40.shortened)}, cut on ${String(M40.cut)}`,
);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
rows.push({
  name: "Steel, the thrown spear's riders: A's bite under every one; the payoff rides it only when the frame says so",
  beats: [
    landScene({
      air: note(8, 196, "A's land, unchanged: the star, two chips, the entry, the standing spear"),
    }),
    flightScene({
      element: "lightning",
      air: note(8, 196, "the one change in the air: the blade tinted, the gold spine kept"),
    }),
    (() => {
      const y = 128;
      const ts = [
        /** @type {Pt} */ ([48, y]),
        /** @type {Pt} */ ([125, y]),
        /** @type {Pt} */ ([202, y]),
      ];
      const cs = ts.map((t) => /** @type {Pt} */ ([t[0] - 70, t[1] + 44]));
      return scene({
        actors: ts.map((t) => foe(t)),
        air:
          P.riddenBite(ts[0], cs[0], { rider: "stun", elite: true, bodies: ts }) +
          P.spearPin(ts[1], cs[1], { bodies: ts }) +
          P.riddenBite(ts[2], cs[2], { rider: "breaker", bodies: ts }) +
          ctext(48, 196, "the daze", 7.5) +
          ctext(125, 196, "the pin", 7.5) +
          ctext(202, 196, "the breaker", 7.5),
      });
    })(),
    zoomRow(
      [zoomBite(), zoomBite({ rider: "spark" }), zoomFlight({ element: "fire" })],
      ["A's bite", "the spark", "the fire head"],
    ),
  ],
  captions: [
    "THE BITE IS A'S. Every board-B skill throws A's javelin and lands A's bite: the renderer's gold star, two heavy chips, the 2 u iron dot and the 22 u standing spear, clamped under every r+8 as A set it. B adds no new land. Four of the twelve add nothing at all.",
    "THE ELEMENT HEAD. Spear of Lightning and Blazing Spear tint the blade, waist to tip, in the element's own colour and run the smear's two edges in it. The gold spine stays: the element is on the blade, the gold on the spine (A's decision 1). At the land the head is in the body and both are gone.",
    "THE BORROWED PAYOFFS. Ranger B's daze (three pale stars, entry to head) for `dazed`; Ranger B's pin with A's standing spear through the hand for `interrupted`; Warrior E's breaker, the foe's pale ring in pieces, for `removedIds` holding a stance. Each keyed on a real field, each drawn as its source drew it.",
    "At game zoom the family read is still A's shaft, standing or in flight. A rider is a tint on the head (1 px of violet or orange beside 1 px of gold), a spark cluster or a star cluster at body scale. The bar names the skill; no rider promises a per-skill shape at 1 px/u.",
  ],
});

// 1 Wild Throw --------------------------------------------------------------------------
rows.push({
  name: "Wild Throw: the foe's stance ends; E's breaker rides the bite when `removedIds` holds a stance; unblockable has no tell",
  beats: [
    landScene({
      bite: { rider: "breaker" },
      air: note(8, 196, "the land: the bite and the stance ring thrown off in pieces"),
    }),
    landScene({
      air: note(8, 196, "a foe in no stance: `removedIds` empty, A's bite alone"),
    }),
    (() => {
      // Wild Throw's breaker beside Whirling Axe's: a spear standing in the body, or an axe chop through the ring.
      const y = 126;
      const t1 = /** @type {Pt} */ ([70, y]);
      const t2 = /** @type {Pt} */ ([180, y]);
      const c1 = /** @type {Pt} */ ([t1[0] - 72, t1[1] + 44]);
      const c2 = /** @type {Pt} */ ([t2[0] - 40, t2[1] + 48]);
      return scene({
        actors: [
          foe(t1),
          foe(t2),
          /** @type {Actor} */ ({ x: c2[0], y: c2[1], team: C.friend, health: 0.9 }),
        ],
        air:
          P.riddenBite(t1, c1, { rider: "breaker", bodies: [t1, t2] }) +
          P.whirl(c2, [t2]) +
          P.unstance(t2, c2) +
          ctext(70, 16, "Wild Throw", 7.5) +
          ctext(180, 16, "Whirling Axe (E)", 7.5),
      });
    })(),
    zoomRow(
      [zoomBite({ rider: "breaker" }), zoomBite(), (c, t) => P1.unstance(t, c)],
      ["the breaker", "no stance", "pieces alone"],
    ),
  ],
  captions: [
    "`paragon.wild-throw` (:7; 7 adrenaline). The stance ends in the landing message: a `status-removed` on the struck body, read as `removedIds` whose category is `stance` (`heldStance`, `steel-sweeps.ts:221`). E's breaker: three arcs of the foe's pale ring thrown off along the flight, fainter each; the ring's fade is the renderer's.",
    "A foe in no stance: `removedIds` is empty and the bite is A's, plain. Unblockable has no tell: the frame's only fact is that a hit came where a block might have been, and a hit is a bite. The disabling of non-spear attacks is not implemented (#469) and nothing of ours pretends it is.",
    "Read apart from Warrior E's Whirling Axe, the breaker's source: the same three pieces, but here they fly off a standing spear at range and there off an axe chop at melee. The pieces are keyed on the category, never the stance's name, so a Dervish or Assassin stance breaks the same way.",
    "At game zoom the pieces are three pale arcs beside the stub: the biggest thing the land adds. Plain Wild Throw is A's stub. The pieces alone (right) are what a renderer without the bite would show: never drawn, the breaker always rides the bite.",
  ],
});

// 2 Stunning Strike --------------------------------------------------------------------
rows.push({
  name: "Stunning Strike (elite): Dazed if the foe has a condition; Ranger B's stars rise from the entry when `applied` holds `dazed`",
  beats: [
    landScene({
      bite: { rider: "stun", elite: true },
      foe: { over: P.bleedDrop(FOE) },
      air: note(8, 196, "a bleeding foe: the hairline bite and the three stars"),
    }),
    landScene({
      bite: { elite: true },
      air: note(8, 196, "a clean foe: `applied` holds no `dazed`; the hairline bite alone"),
    }),
    landScene({
      bite: { rider: "stun", elite: true },
      foe: { over: P.dazed(FOE, 1) },
      air: note(8, 196, "0.4 s on: the renderer's Dazed sparks over the head take over"),
    }),
    zoomRow(
      [
        zoomBite({ rider: "stun", elite: true }),
        zoomBite({ elite: true }),
        (c, t) => P1.arrowPin(t, c) + P1.daze(t, c),
      ],
      ["the daze", "no condition", "Ranger B's"],
    ),
  ],
  captions: [
    "`paragon.stunning-strike` (:274, elite; 8 adrenaline). +42 and Dazed 8.8 s if the foe has a condition. The test is the server's `target-has`; its only trace is `dazed` in `applied`. Ranger B's daze: three stars in `#fff3b0` from the entry up to the head, over A's elite hairline on the shaft and the smear.",
    "A foe with no condition: `applied` holds no `dazed`, nothing of the daze is drawn, and the land is A's elite bite. No look reads the foe's conditions from the snapshot; the +42 is in the one damage packet and sizes nothing.",
    "The handover: 400 ms of our stars, then the renderer's Dazed sparks over the head are the whole read. The stars reach 20 u over the centre on a 14 u body and stop under the 22 u line, as Ranger B's do.",
    "At game zoom the daze is three 3 px stars in a short column over the stub. Beside Ranger B's Concussion Shot (right): the same stars, but from a pinned hand with a vaned shaft. The elite hairline is 1 px and is not promised at this zoom (A's open point 1).",
  ],
});

// 3 Harrier's Toss -----------------------------------------------------------------------
rows.push({
  name: "Harrier's Toss: +33 more if the foe is moving; nothing beyond A's bite, the float carries it",
  beats: [
    landScene({
      foe: { over: P.motion(FOE, dir(ME, FOE)) },
      air: float(FOE, "-50") + note(8, 196, "a running foe: A's bite; the float is the only tell"),
    }),
    landScene({
      air: float(FOE, "-17") + note(8, 196, "a still foe: the same bite, a smaller float"),
    }),
    scene({
      actors: [paragon(ME, FOE), foe(FOE, { over: P.motion(FOE, dir(ME, FOE)) })],
      air: note(8, 196, "the 1 s activation: the renderer's throw pose, no cast art of ours"),
    }),
    zoomRow([zoomBite(), zoomBite(), zoomFlight()], ["running", "still", "the flight"]),
  ],
  captions: [
    "`paragon.harriers-toss` (:332; 10 energy, 1 s, 10 s). +17, and +33 more if the foe is moving. \"Moving\" is the server's test and the bonus is folded into the one damage packet: no field says it fired. A's bite, plain. The float carries the number; nothing of ours is sized by it.",
    "A still foe lands the same bite. The study draws the two side by side to say plainly that they are the same: a look that guessed \"moving\" from the snapshot's positions would be a client heuristic, and none is drawn (A's lessons).",
    "The 1 s activation has no cast art: `castGlow` stays silent for attack skills and the scene stops before the signature cast (A's gaps). The renderer's throw pose is the wind-up. Cut here as A, Ranger A and Assassin A cut it.",
    "At game zoom: A's stub on either foe, A's shaft in the air. Harrier's Toss is the first of four rows on this board whose whole look is A's; the bar names the skill.",
  ],
});

// 4 Spear of Lightning -------------------------------------------------------------------
rows.push({
  name: "Spear of Lightning: the whole blow is lightning; the blade in Air's pale, the smear's edges in Air's glow, the entry spark at the land",
  beats: [
    flightScene({
      element: "lightning",
      air: note(8, 196, "the flight: the violet blade on the gold spine, the smear edged violet"),
    }),
    landScene({
      bite: { rider: "spark" },
      air: note(8, 196, "the land: five pale sparks back from the entry over A's iron dot"),
    }),
    (() => {
      // The lightning spear beside Air's javelin of light and A's plain gold spine.
      const y1 = 70,
        y2 = 130,
        y3 = 186;
      const d = /** @type {Pt} */ ([1, 0]);
      const p1 = /** @type {Pt} */ ([180, y1]);
      const p2 = /** @type {Pt} */ ([180, y2]);
      const p3 = /** @type {Pt} */ ([180, y3]);
      return scene({
        actors: [],
        air:
          P.elementShot(p1, d, "lightning") +
          P.shot(p2, d) +
          AIR.javelin(p3, d, 60 * S, rnd) +
          ctext(60, y1 - 14, "Spear of Lightning", 7.5) +
          ctext(60, y2 - 14, "A's javelin", 7.5) +
          ctext(60, y3 - 14, "Air's javelin of light", 7.5),
      });
    })(),
    zoomRow(
      [zoomFlight({ element: "lightning" }), zoomBite({ rider: "spark" }), zoomFlight()],
      ["in flight", "the spark", "A's flight"],
    ),
  ],
  captions: [
    "`paragon.spear-of-lightning` (:1662; 5 energy, 6 s). The element is the skill's constant: no `damageType` is on any frame field, so the head is tinted for the skill id. The blade, waist to tip, in Air's pale `#e9e2ff`; the smear's two edges in Air's glow `#a77bff`; the gold spine kept. The 25% penetration has no tell.",
    "THE ENTRY SPARK, the land's payoff in the element's family: five short sparks in Air's pale over Air's glow thrown back from the entry along the flight, and a 3 u pale star on A's iron dot. 400 ms, then the float. Never Air's bolt, its sky strike or its sparks at the feet: this is a spear that happens to be lightning.",
    "Read apart: the lightning spear keeps A's wood shaft, iron outline and gold spine; only the blade and the smear's edges are violet. Air's javelin of light (bottom) is all light, no wood, no gold, current rippling along it. A's plain javelin (middle) has the gold spine and a steel blade.",
    "At game zoom the violet blade is a 2 px tint beside the 1 px gold spine; the smear's violet edges are the stronger read in flight. The spark is a 4 px cluster at the entry, the one thing that says lightning after the land.",
  ],
});

// 5 Blazing Spear ---------------------------------------------------------------------------
rows.push({
  name: "Blazing Spear: Burning; the blade in the renderer's flame, Ranger A's brand at the entry, the Burning cue takes over",
  beats: [
    flightScene({
      element: "fire",
      air: note(8, 196, "the flight: the orange blade on the gold spine, the smear edged flame"),
    }),
    landScene({
      bite: { rider: "brand" },
      air: note(8, 196, "the land: Ranger A's three tongues at the entry, keyed on `burned`"),
    }),
    (() => {
      // Blazing Spear beside Burning Arrow: the brand on a spear, the brand on an arrow.
      const y = 126;
      const t1 = /** @type {Pt} */ ([70, y]);
      const t2 = /** @type {Pt} */ ([180, y]);
      const c1 = /** @type {Pt} */ ([t1[0] - 72, t1[1] + 44]);
      const c2 = /** @type {Pt} */ ([t2[0] - 72, t2[1] + 44]);
      return scene({
        actors: [foe(t1, { over: P.burningCue(t1) }), foe(t2, { over: P.burningCue(t2) })],
        air:
          `<g opacity="0.5">${P.riddenBite(t1, c1, { rider: "brand", bodies: [t1, t2] })}</g>` +
          `<g opacity="0.5">${P.arrowStrike(t2, c2, { hot: true })}${P.brand(t2, c2)}</g>` +
          ctext(70, 196, "Blazing Spear, 0.4 s on", 7.5) +
          ctext(180, 196, "Burning Arrow (Ranger A)", 7.5),
      });
    })(),
    zoomRow(
      [zoomFlight({ element: "fire" }), zoomBite({ rider: "brand" }), zoomBite()],
      ["in flight", "the brand", "A's bite"],
    ),
  ],
  captions: [
    "`paragon.blazing-spear` (:1794; 6 adrenaline). +21 and Burning 2.6 s. The frame says it: `burned` on the hit, `burning` in `applied`, `burnSeconds` on the frame (an amount; nothing is sized by it). The blade in the renderer's flame `#ffa657`, the smear's edges in its tip `#ffe890`, the gold spine kept.",
    "THE BRAND, Ranger A's land for Burning Arrow, unchanged: three tongues at the entry in the renderer's flame colours, over A's bite. Drawn only when `burned` is on the hit; an immune target gets A's bite alone. Not Fire's pool on the ground, not a scorch: the fire is on the body.",
    "The handover and the read apart: 400 ms of the brand, then the renderer's Burning cue on the body's rim is the whole read. Beside Ranger A's Burning Arrow: the same tongues, but off a heavy standing spear without vanes, not a hot-ended arrow shaft.",
    "At game zoom the orange blade is the one warm note in the air beside the gold spine; the brand is a 5 px orange cluster at the entry, warmer than the star. Blazing is the easiest rider to read at this zoom.",
  ],
});

// 6 Mighty Throw ------------------------------------------------------------------------------
rows.push({
  name: "Mighty Throw: the spear flies three times as fast; A's smear at x3, never past the hand, and Ranger C's call ahead to the aim",
  beats: [
    flightScene({
      mighty: true,
      k: 0.3,
      air: note(8, 196, "just thrown: the long smear cut at the hand it left"),
    }),
    flightScene({
      mighty: true,
      k: 0.75,
      air: note(8, 196, "late flight: 90 u of smear, the call's ring on the aim"),
    }),
    (() => {
      // Three flights, one under the other: A's, Mighty's, Ranger C's Called Shot.
      const d = /** @type {Pt} */ ([1, 0]);
      const c = /** @type {Pt} */ ([24, 0]);
      const rowAt = (/** @type {number} */ y, /** @type {string} */ label) =>
        ctext(60, y - 14, label, 7.5);
      const p1 = /** @type {Pt} */ ([200, 66]);
      const p2 = /** @type {Pt} */ ([200, 126]);
      const p3 = /** @type {Pt} */ ([200, 186]);
      return scene({
        actors: [],
        air:
          P.shot(p1, d) +
          P.longSmear(p2, d, [c[0], p2[1]], {}) +
          P.javelin(p2, d) +
          P.call(p2, [240, p2[1]]) +
          P.arrowShot(p3, d, { fast: 3 }) +
          P.call(p3, [240, p3[1]]) +
          rowAt(66, "A's smear, 30 u") +
          rowAt(126, "Mighty Throw, 90 u and the call") +
          rowAt(186, "Called Shot (Ranger C), x3 and the call"),
      });
    })(),
    (() => {
      // The band: an ally between the Paragon and the foe; the long smear is cut at the ally's band.
      const ally = /** @type {Pt} */ ([118, 118]);
      const bodies = [ME, ally, FOE];
      return scene({
        actors: [
          paragon(ME, FOE, { thrown: true }),
          /** @type {Actor} */ ({ x: ally[0], y: ally[1], team: C.friend, health: 0.9 }),
          foe(FOE),
        ],
        air:
          P.groundLine(P.flightAt(ME, FOE, 0.78), dir(ME, FOE)) +
          P.mightyShot(P.flightAt(ME, FOE, 0.78), dir(ME, FOE), ME, FOE, { bodies }) +
          bandLines(bodies) +
          note(8, 196, "the band: the long smear cut at the ally's r+8, every line dashed"),
      });
    })(),
  ],
  captions: [
    "`paragon.mighty-throw` (:1846; 4 adrenaline, 1 s, 1 s). +34, the spear at x3 (`flightSpeed.multiplier: 3`, applied at release, `simulation.ts:9880`). `flightSeconds` is really a third. THE LONG SMEAR: A's smear at three times its length, 90 u, keyed on the skill id; it never trails past the hand it left.",
    "Ranger C's call rides with it: a steel hairline from the head ahead to the aim point (`ProjectileFrame.to`) and a thin ring on it, so a 0.15 s flight still reads as aimed. The gold spine is A's, on the first third of the smear. The +34 is in the packet; nothing is sized by it.",
    "Read apart, three flights: A's 30 u smear; Mighty's 90 u with the call; Ranger C's Called Shot, the x3 arrow smear with the same call. The spear's is wider (4.4 u), gold-spined and behind a wood shaft; the arrow's is narrower, white-spined and vaned.",
    "THE BAND. A 90 u smear crosses more bodies than a 30 u one: where it would enter any body's bar band it is cut at the line (A's decision 6, the clip with this kit's own ids). The ally between is a body on the frame only if hit; the renderer tests the bodies it has.",
  ],
});

// 7 Unblockable Throw ----------------------------------------------------------------------------
rows.push({
  name: "Unblockable Throw: unblockable, +34; A's flight and A's bite, nothing more; the tell is that the hit came",
  beats: [
    flightScene({
      air: note(8, 196, "the flight: A's javelin and smear, the 1 s activation has no cast art"),
    }),
    landScene({ air: float(FOE, "-34") + note(8, 196, "the land: A's bite, plain") }),
    (() => {
      // Beside a blocked plain throw: the sprite and its smear stop and fade, nothing of ours.
      const p = P.flightAt(ME, FOE, 0.86);
      const d = dir(ME, FOE);
      return scene({
        actors: [paragon(ME, FOE, { thrown: true }), foe(FOE, { over: P.stanceRing(FOE) })],
        air:
          `<g opacity="0.5">${P.groundLine(p, d)}${P.shot(p, d, { bodies: [ME, FOE] })}</g>` +
          float(FOE, "Blocked", FLOAT_INFO) +
          note(
            8,
            196,
            "a blocked Barbed Spear: no hit, nothing of ours; the sprite fades in 0.12 s",
          ),
      });
    })(),
    zoomRow(
      [zoomFlight(), zoomBite(), zoomFlight({ plain: true })],
      ["the flight", "the bite", "plain throw"],
    ),
  ],
  captions: [
    '`paragon.unblockable-throw` (:1890; 6 adrenaline, 1 s, 1 s). +34, cannot be blocked. No field says "unblockable": `blocked` is set only on a body that already has a hit and never makes one (`combat-feedback.ts:488`, #5499), and this skill never produces it. A\'s flight.',
    "A's bite, plain. The honest tell for unblockable is what does not happen: the sprite never stops short and fades. That is the renderer's, and the bite that follows is A's. No mark says \"this one could not have been blocked\".",
    "The other case, for the read: a blocked plain Barbed Spear against a foe in a stance. No hit, so nothing of ours lands; the sprite and its smear stop at the foe and fade in 0.12 s (A's rule). Unblockable Throw is the throw that never shows this panel.",
    "At game zoom: A's flight, A's stub, and the renderer's bare head for a plain throw. The second of four rows whose look is A's; the bar names the skill.",
  ],
});

// 8 Wearying Spear ---------------------------------------------------------------------------------
rows.push({
  name: "Wearying Spear: +34 and the Paragon is Weakened; the price is the caster's and the renderer's Weakness cue is the tell",
  beats: [
    landScene({ air: note(8, 196, "the land: A's bite; `casterApplied` holds `weakness`") }),
    landScene({
      me: { over: P.weakWeapon(ME, FOE) },
      air: note(8, 196, "0.4 s on: the renderer's Weakness cue on the Paragon, nothing of ours"),
    }),
    (() => {
      const p = P.flightAt(ME, FOE, 0.86);
      const d = dir(ME, FOE);
      return scene({
        actors: [paragon(ME, FOE, { thrown: true }), foe(FOE)],
        air:
          `<g opacity="0.5">${P.groundLine(p, d)}${P.shot(p, d, { bodies: [ME, FOE] })}</g>` +
          float(FOE, "Miss", FLOAT_INFO) +
          note(8, 196, "a miss: no hit, no Weakness; `caster-gains-status` runs only on a hit"),
      });
    })(),
    zoomRow(
      [zoomBite(), (c, t) => P1.bite(t, c) + P1.weakWeapon(c, t), zoomFlight()],
      ["the bite", "the price", "the flight"],
    ),
  ],
  captions: [
    "`paragon.wearying-spear` (:1934; 3 adrenaline). +34; on a hit the Paragon is Weakened 5 s (`caster-gains-status`, :1976). The frame says it: `weakness` in `ImpactFrame.casterApplied` (`combat-feedback.ts:384`), only when the attack hit. The land is A's bite.",
    "The price is cut as a look, Warrior A's precedent for a caster price: the renderer's Weakness cue on the Paragon is already the tell and nothing of ours doubles it. A caster-only `status-applied` makes no hit, so there is no body of ours to draw at.",
    "A miss: no hit, the effects never run, no Weakness. The sprite stops and fades. Nothing of ours at either body. The 5 s and the +34 are amounts; nothing is sized by them.",
    "At game zoom: A's stub, and the Paragon wearing the renderer's cue (the study's stand-in). The third of four rows whose look is A's.",
  ],
});

// 9 Disrupting Throw -----------------------------------------------------------------------------
rows.push({
  name: "Disrupting Throw: interrupts a foe with a condition; Ranger B's pin with A's standing spear through the hand when `interrupted`",
  beats: [
    landScene({
      noBite: true,
      foe: { over: P.bleedDrop(FOE) },
      air: P.spearPin(FOE, ME) + note(8, 196, "a casting, bleeding foe: the spear pins the hand"),
    }),
    landScene({
      air: note(8, 196, "an idle foe: `interrupt-missed`, never `interrupted`; A's bite"),
    }),
    (() => {
      // The spear pin beside the arrow pin and Warrior A's parry.
      const y = 126;
      const ts = [
        /** @type {Pt} */ ([48, y]),
        /** @type {Pt} */ ([125, y]),
        /** @type {Pt} */ ([202, y]),
      ];
      const cs = ts.map((t) => /** @type {Pt} */ ([t[0] - 70, t[1] + 44]));
      return scene({
        actors: ts.map((t) => foe(t)),
        air:
          P.spearPin(ts[0], cs[0], { bodies: ts }) +
          P.arrowPin(ts[1], cs[1]) +
          P.parry(ts[2], cs[2]) +
          ctext(48, 196, "the spear pin", 7.5) +
          ctext(125, 196, "Ranger B's pin", 7.5) +
          ctext(202, 196, "Warrior A's parry", 7.5),
      });
    })(),
    zoomRow(
      [(c, t) => P1.spearPin(t, c), zoomBite(), (c, t) => P1.arrowPin(t, c)],
      ["the spear pin", "idle foe", "Ranger B's"],
    ),
  ],
  captions: [
    "`paragon.disrupting-throw` (:2031; 5 energy, 1/2 s, 10 s). Interrupts if the foe has a condition. The frame says it: `interrupted` on the hit, set only for `interrupted` and `attack-interrupted` events (`combat-feedback.ts:431`). THE SPEAR PIN: Ranger B's pin at the near hand, A's standing spear through it in place of the arrow's shaft.",
    'An idle foe, or one with no condition: the server pushes `interrupt-missed`, which never sets `interrupted` and never reaches the strike (`weapon-attack.ts:1162`). The land is A\'s bite at the chest. "Has a condition" is never read from the snapshot.',
    "Decision: the pin, not the parry (open point 2). A thrown weapon pinning a hand is nearer the truth than a blade crossing one, and the pin moves A's standing spear to the hand without colliding with it: the spear is the pin's shaft. Beside Ranger B's vaned pin and Warrior A's two crossed blades.",
    "At game zoom the pin is A's stub off the body's near edge with the spark on it, against A's stub at the chest for the idle foe: the stub's place is the read. The standing spear at the hand keeps A's clamp (footer: whole, shortened and cut over 360 facings).",
  ],
});

// 10 Swift Javelin ---------------------------------------------------------------------------------
rows.push({
  name: "Swift Javelin: x2 and unblockable while enchanted; A's flight either way, no ghost, the shorter flight is the sprite's own",
  beats: [
    flightScene({
      me: { under: P.enchantRing(ME) },
      air: note(8, 196, "enchanted: A's javelin and smear; the flight is really half as long"),
    }),
    flightScene({ air: note(8, 196, "not enchanted: the same flight at the spear's 700 u/s") }),
    (() => {
      // What is not drawn: Ranger C's ghost on Quick Shot, which promises nothing about the archer.
      const d = /** @type {Pt} */ ([1, 0]);
      const p1 = /** @type {Pt} */ ([200, 80]);
      const p2 = /** @type {Pt} */ ([200, 160]);
      return scene({
        actors: [],
        air:
          P.shot(p1, d) +
          P.arrowShot(p2, d, { fast: 2, elite: true }) +
          P.arrowShot([p2[0] - 9 * S, p2[1]], d, { a: 0.38 }) +
          ctext(60, 66, "Swift Javelin: A's flight, no ghost", 7.5) +
          ctext(60, 146, "Quick Shot (Ranger C): the x2 ghost", 7.5),
      });
    })(),
    zoomRow([zoomFlight(), zoomFlight(), zoomBite()], ["enchanted", "not", "the bite"]),
  ],
  captions: [
    "`paragon.swift-javelin` (:2137; 5 energy, 10 s). +17; while the Paragon is enchanted the spear flies x2 and cannot be blocked. The speed is real (`flightSeconds`, the `when` tested at release) but its cause is on no field. A's flight; the sprite simply arrives sooner.",
    "Not enchanted: the same flight. The study draws both to say they are the same look. Reading the Paragon's enchantments from the snapshot, or measuring speed against `from` and `to` to infer them, is a client heuristic and is not done.",
    "Decision: no ghost (open point 3). Ranger C's ghost on Quick Shot is a fixed x2 and promises nothing conditional; on Swift Javelin it would promise an enchantment the frame does not name, Forked Arrow's rule. Drawn here only to show what is not built.",
    "At game zoom the two flights are one look. A's bite at the land. The fourth row whose look is A's; the bar names the skill, and the sprite's short flight is the only honest sign of the x2.",
  ],
});

// 11 Spear of Redemption -----------------------------------------------------------------------
rows.push({
  name: "Spear of Redemption: lose a condition if it fails to hit; the land is A's bite and the miss has no hit",
  beats: [
    landScene({ air: note(8, 196, "a hit: A's bite, the rider never fires") }),
    (() => {
      const p = P.flightAt(ME, FOE, 0.86);
      const d = dir(ME, FOE);
      return scene({
        actors: [paragon(ME, FOE, { thrown: true }), foe(FOE, { over: P.stanceRing(FOE) })],
        air:
          `<g opacity="0.5">${P.groundLine(p, d)}${P.shot(p, d, { bodies: [ME, FOE] })}</g>` +
          float(FOE, "Blocked", FLOAT_INFO) +
          note(
            8,
            196,
            "blocked: the Paragon's drop is gone; a caster `status-removed` makes no hit",
          ),
      });
    })(),
    scene({
      actors: [paragon(ME, FOE, { over: P.bleedDrop(ME) }), foe(FOE, { over: P.stanceRing(FOE) })],
      air: note(8, 196, "before the throw: the Paragon bleeding, the foe in a stance"),
    }),
    zoomRow(
      [zoomBite(), zoomFlight({ plain: true }), zoomFlight()],
      ["the bite", "the miss", "the flight"],
    ),
  ],
  captions: [
    "`paragon.spear-of-redemption` (:2239; 3 adrenaline). +17; if it fails to hit, the Paragon loses one condition (`onFailedToHit`, `simulation.ts:9914`). A hit is A's bite, plain: the rider is the miss's.",
    "The miss: the caster's `status-removed` arrives, but a caster-only removal makes no hit and no frame field holds it (`combat-feedback.ts:476`, `removalHits` unset); with zero hits the strike plays only through `playsAtCaster`, which nothing here sets. Nothing of ours; the renderer's condition cue leaving the Paragon is the tell. Cut (open point 5).",
    "The study shows the before (the Paragon bleeding, the foe guarded) so the reader sees the whole: a throw, a block, a drop gone. Ranger C's preparation shed set the precedent: a caster with only a `status-removed` is never a hit (`5273-steel-volleys-study.md:321`).",
    "At game zoom: A's stub on a hit; on a miss the renderer's bare head fading at the foe, and nothing else. A developer who wants a mark here needs a frame change, named in § Gaps and not made.",
  ],
});

// 12 Holy Spear --------------------------------------------------------------------------------------
rows.push({
  name: "Holy Spear: on a summoned creature, all nearby foes take holy damage and burn; a spoke to each splashed foe and the holy feet under it",
  beats: [
    holyScene({
      air:
        note(124, 198, "a spirit struck, three near:") +
        note(124, 207, "the bite, spokes, the feet"),
    }),
    landScene({ air: note(8, 196, "a foe that is not summoned: no splash hits, A's bite alone") }),
    holyScene({
      after: true,
      air: note(124, 198, "0.4 s on: the Burning cue") + note(124, 207, "on each splashed foe"),
    }),
    holyScene({
      bands: true,
      air: note(124, 198, "the band: the north spoke") + note(124, 207, "cut at the target's r+8"),
    }),
  ],
  captions: [
    "`paragon.holy-spear` (:2336; 4 adrenaline). +17; if the foe is summoned, all nearby foes take 75 holy and burn 3 s (`splash`, `AREA_NEARBY`, the target left out, `effects.ts:1778`). The frame says it: each splashed foe is its own hit, `targeted` false, `damage` 1, `burned`. THE SPOKE from the target's chest to each; THE HOLY FEET under each.",
    "\"Summoned\" is the server's `target-is-summoned` and is read only through the splash hits existing: a plain foe gets A's bite and nothing else. The target is never splashed and never gets the feet. No `area` is on the message, so the splashed bodies need `hitBounds` (#5486), as Death Blossom did.",
    "Decision (open point 4): the feet are Holy's white `#fffaf0` and light `#ffe9b0` inside Holy's warm edge `#a87a2a`, never the Paragon gold and never a ray from above: a low flash at the feet with three short ticks that stop under the body's middle. The spokes are Steel. 400 ms, then the renderer's Burning cue is the read.",
    "THE BAND. A splashed foe due north of the target (#5549): the spoke would run up through the target's bar band and is cut at the line (A's clip, this kit's ids). The feet never reach a band: they sit below every body's centre by construction. The spokes and feet of the east and west foes clear.",
  ],
});

// 13 The twelve at game zoom ---------------------------------------------------------------------
rows.push({
  name: "The twelve at game zoom, 1 px/u: what a spectator can tell apart, and what the bar must name",
  beats: [
    zoomRow(
      [
        zoomFlight({ element: "lightning" }),
        zoomFlight({ element: "fire" }),
        zoomFlight({ mighty: true }),
      ],
      ["Lightning", "Blazing", "Mighty"],
    ),
    zoomRow(
      [
        zoomBite({ rider: "spark" }),
        zoomBite({ rider: "brand" }),
        zoomBite({ rider: "stun", elite: true }),
      ],
      ["the spark", "the brand", "the daze"],
    ),
    zoomRow(
      [(c, t) => P1.spearPin(t, c), zoomBite({ rider: "breaker" }), zoomBite()],
      ["the pin", "the breaker", "A's bite"],
    ),
    scene({
      Z: 1,
      actors: [
        paragon([30, 150], [110, 110], { thrown: true }, P1),
        foe([110, 110], { health: 0.6 }),
        foe([110, 70]),
        foe([160, 130]),
        foe([70, 136]),
      ],
      air:
        P1.bite([110, 110], [30, 150], {
          bodies: [
            [110, 110],
            [110, 70],
            [160, 130],
            [70, 136],
          ],
        }) +
        P1.holySplash(
          [110, 110],
          [
            [110, 70],
            [160, 130],
            [70, 136],
          ],
          {
            bodies: [
              [30, 150],
              [110, 110],
              [110, 70],
              [160, 130],
              [70, 136],
            ],
          },
        ) +
        zoomLabel(125, 196, "Holy Spear: three spokes, three feet"),
    }),
  ],
  captions: [
    "In the air, three reads: a violet-edged smear, an orange-edged smear, a smear three times longer with a hairline ahead. The gold spine is 1 px and is the second read on all three. Unblockable Throw, Harrier's Toss, Wearying Spear, Disrupting Throw, Swift Javelin and Spear of Redemption fly as A's.",
    "At the land, three riders: a pale 4 px cluster at the entry (lightning), a warm 5 px cluster (fire), three pale stars in a column over the body (the daze). All three sit on A's stub. Each keyed on a real field; each absent when the field is.",
    "The pin's read is the stub's place, off the body's near edge with the spark, against the chest; the breaker's is three pale arcs off the stub. A's plain bite (right) is what Harrier's, Unblockable, Wearying and Redemption land, and what every rider lands when its field is empty.",
    "Holy Spear is the one look on this board that is bigger than a body: three steel hairlines from the struck spirit and a white flash under each neighbour. At 1 px/u the feet are a 10 px white blot, the one white thing in Steel, and they hand to the Burning cue.",
  ],
});

const EXTRA_ROWS = 2;

// ---- the board -----------------------------------------------------------------------
const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the land, or the flight",
  "the other case",
  "the stack, or the read apart",
  "at game zoom, or the band",
];
/** @type {string[]} */
const longCaptions = [];
const checkCaption = (
  /** @type {number} */ ri,
  /** @type {number} */ bi,
  /** @type {string} */ cap,
) => {
  const n = wrapCaption(cap, PW, 11).length;
  if (n > CAPTION_LINES)
    longCaptions.push(
      `row ${String(ri)} panel ${String(bi)}: ${String(n)} lines: ${cap.slice(0, 48)}`,
    );
};
let boardBody = "";
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${row.name}`, 13, "#d8dde3");
  row.beats.forEach((art, bi) => {
    checkCaption(ri, bi, row.captions[bi]);
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, row.captions[bi], ri * 100 + bi, STUDY)}</g>`;
  });
});
/**
 * @param {number} ri @param {string} title
 * @param {Array<[string, string, { fill: string, dark: string, light: string }]>} extras
 */
const extraRow = (ri, title, extras) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${title}`, 13, "#d8dde3");
  extras.forEach(([art, cap, floor], bi) => {
    checkCaption(ri, bi, cap);
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};
/** The kit on a floor: the two element flights above, the holy splash and the brand below. */
const kitOn = () => {
  const c1 = /** @type {Pt} */ ([40, 70]);
  const t1 = /** @type {Pt} */ ([214, 48]);
  const c2 = /** @type {Pt} */ ([40, 120]);
  const t2 = /** @type {Pt} */ ([214, 98]);
  const c3 = /** @type {Pt} */ ([40, 192]);
  const t3 = /** @type {Pt} */ ([130, 170]);
  const q = /** @type {Pt} */ ([200, 188]);
  const bodies = [c1, t1, c2, t2, c3, t3, q];
  return scene({
    actors: [
      paragon(c1, t1, { thrown: true, bar: false }),
      foe(t1, { bar: false }),
      paragon(c2, t2, { thrown: true, bar: false }),
      foe(t2, { bar: false }),
      paragon(c3, t3, { thrown: true, bar: false }),
      foe(t3, { bar: false }),
      foe(q, { bar: false }),
    ],
    air:
      flight(c1, t1, 0.5, { element: "lightning", bodies }) +
      flight(c2, t2, 0.5, { element: "fire", bodies }) +
      P.riddenBite(t3, c3, { rider: "spark", bodies }) +
      P.holySplash(t3, [q], { bodies }),
  });
};
extraRow(
  rows.length,
  "Floors: the element heads, the spark and the holy feet on the palest and darkest shipped floors; white on heavenly ground is the family's risk",
  [
    [
      kitOn(),
      `${HEAVENLY.fill} heavenly ground, the pale risk: the holy feet are white on cream and hold only by Holy's warm edge; the violet blade reads by the iron outline, the orange by hue. The spokes are the darkest lines on the panel. All read; the feet are the closest call.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `${WET_SAND.fill} wet sand: the violet and the orange both sit two steps off the sand; the white feet are the brightest thing on the floor and the warm edge keeps them from floating. The gold spine holds as on A.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `${TRAIN.fill} Training Ground grass, Steel's risk floor for iron: the spark's violet is the one cool note and reads first at the land; the brand's orange is the warm one. The feet are white on dark green and read at once.`,
      TRAIN,
    ],
    [
      kitOn(),
      `${HALL.fill} the hall, the darkest floor: every tint reads brightest here; the risk turns round, the violet edge on the smear could pass for Air's. The wood shaft, the gold spine and the iron outline are what say spear.`,
      HALL,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: one frame held 300 ms, no travel of ours; the sprite's flight is the renderer's and keeps its own rule",
  [
    [
      flightScene({ element: "lightning", k: 0.55 }),
      "The element flight, held: the tinted head and the edged smear drawn as a still around the sprite wherever the renderer puts it; the long smear likewise, at its full length from the first frame. 300 ms in and out, as A's.",
      STUDY,
    ],
    [
      landScene({ bite: { rider: "spark" } }),
      "The spark, held: five sparks at full reach at once, no scatter. The brand the same: three tongues standing, no flicker. Then the renderer's cues under their own reduced-motion rule.",
      STUDY,
    ],
    [
      landScene({ noBite: true, air: P.spearPin(FOE, ME) + P.stun(FOE, ME) }),
      "The pin and the daze, held: the spark on the hand, the standing spear at its clamped length, the three stars in place with no rise. The breaker's pieces likewise, at rest where they would land.",
      STUDY,
    ],
    [
      holyScene({ k: 1 }),
      "The holy splash, held: every spoke drawn whole and every flash at full width at once, nothing racing out from the target. 300 ms, then the Burning cue.",
      STUDY,
    ],
  ],
);

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Paragon slice, board B: Spear Mastery, the throws and their riders. The rider rides A's bite",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(RAD)} px), game zoom 1 px/unit. Slice 1B: rows 1-12, one \`impact\` and one \`projectile\` per skill id, extending 1A's steel-spears.ts.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · iron ${STEEL.iron} · gold ${PARAGON.gold} (spine) · lightning ${ELEMENT.lightning.blade}/${ELEMENT.lightning.edge} (Air's) · fire ${ELEMENT.fire.blade}/${ELEMENT.fire.edge} (the flame cue's) · holy feet ${HOLY.core}/${HOLY.edge} · daze ${STEEL.dazed} · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `borrowed: A's javelin, smear, bite, standing spear and clamp · Ranger A's brand and Burning cue · Ranger B's pin and daze · Ranger C's call · Warrior E's breaker · Air and Holy as colours only`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `spear pin's standing spear over 360 facings at 77 u: whole ${String(M77.full)}, shortened ${String(M77.shortened)}, cut ${String(M77.cut)} · at 40 u: whole ${String(M40.full)}, shortened ${String(M40.shortened)}, cut ${String(M40.cut)} · long smear 90 u, cut at the hand and at every band`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
if (svg.includes("NaN")) throw new Error("NaN in the board svg");
const { out, bytes } = render("5273-steel-throws-study", svg, W);
execFileSync("magick", [
  out,
  "-alpha",
  "off",
  "-strip",
  "-define",
  "png:compression-level=9",
  "-define",
  "png:compression-filter=1",
  "-define",
  "png:compression-strategy=1",
  out,
]);
console.log(
  `${out}: ${String(Math.round(statSync(out).size / 1024))} KB, ${String(W)}x${String(H)} (svg ${String(bytes)} bytes)`,
);
