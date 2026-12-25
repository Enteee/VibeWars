// Steel tethers study, no attribute, board K (#6013, epic #5273): the seven
// steps that return or swap (Aura of Displacement, Shadow Meld, Recall, Spirit
// Walk, Swap, Shadow Walk, Wastrel's Collapse), the two strips (Lift
// Enchantment, Assault Enchantments), Mark of Instability and the two signets
// (Twilight, Malice). A shade cut in two for her who will go back, H's step
// twice for a swap, the brass ring sliced, the ground broken under a foe.
// Renders docs/art/5273-steel-tethers-study.png; no args.
//
// Shared with A and E to J: the hones, the step, the shade, the scars, the
// band and the brand, the floats, the cues, the bars. Row 0 is the family, 1
// to 12 the twelve in catalog order of the card, 13 reads apart, 14 the stack
// and the load; then the floors and reduced motion.
//
//   skill                     cost  cast    recharge  what it does
//   Aura of Displacement (E)  5e    0.25 s  20 s      steps to a foe; maintained; at its end she steps back
//   Shadow Meld (E)           5e    0.25 s  10 s      steps to an ally; maintained; at its end she steps back
//   Recall                    10e   1 s     10 s      maintained; at its end she steps to the ally, skills disabled 3 s
//   Spirit Walk               5e    0.25 s  8 s       steps to an allied spirit
//   Swap                      5e    0.25 s  10 s      trades places with an allied minion or spirit
//   Shadow Walk               5e    0 s     30 s      stance 15 s: steps to a foe; at its end she steps back
//   Wastrel's Collapse (E)    5e    0.25 s  20 s      steps to a foe; knocked down if not using a skill
//   Lift Enchantment          5e    0.25 s  10 s      touch: a knocked-down foe loses one enchantment
//   Assault Enchantments (E)  5e    0.25 s  8 s       after a dual: the foe loses all enchantments
//   Mark of Instability       10e   0.25 s  20 s      hex 20 s: her next dual to hit knocks the foe down
//   Signet of Twilight        -     1 s     20 s      the foe loses an enchantment for each hex on it
//   Signet of Malice          -     0.25 s  5 s       she loses a condition for each condition on the foe

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { arcaneDrainVocab } from "./arcane-drain-vocab.mjs";
import { darkStatusVocab } from "./dark-status-vocab.mjs";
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
import { spiritVocab } from "./spirit-study-vocab.mjs";
import { CRIT_WARDS } from "./steel-crit-ward-vocab.mjs";
import { FAULT_ORDER, steelTetherVocab } from "./steel-tether-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelTetherVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const E = steelTetherVocab(S);
const E16 = steelTetherVocab(1.6);
const E1 = steelTetherVocab(1);
const { BODY, STEEL, SHADOW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add, on } = E;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_INFO = "#dfe7f1";
const CUE = { bleeding: "#c4242f", poison: "#7bd88f", weak: "#9a86b8", cripple: "#d29922" };
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, ring?: boolean,
 *   hexed?: boolean, down?: boolean, bar?: boolean, health?: number, fade?: number }} Actor
 */
/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body (or the renderer's lying pose), the enchantment ring, the
 * marks over it, the bar, the hex halo. @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelTetherVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += V.fallen([x, y], o.team);
  else s += body(x, y, Z, o.team, BODY);
  if (o.ring && !o.down) s += V.enchantRing([x, y]);
  s += o.over ?? "";
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.85))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.hexed && !o.down) s += V.hexHalo([x, y]);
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
// A melee pair 39 u apart, as A's to E's boards; and a thrown pair 66 u apart,
// the most a 125 u panel holds with the smear and the floats in it (the real
// half range is 210 u: the flight is longer, the blade is the same).
const ME = /** @type {Pt} */ ([66, 146]);
const FOE = /** @type {Pt} */ ([142, 128]);
const FAR = /** @type {Pt} */ ([204, 84]);
/**
 * The Assassin at `c` facing `t`: the daggers at rest in each hand not in
 * use, `mark` over the body. "main" in the air or thrusting means the main
 * dagger is not at the hip. @param {Pt} c @param {Pt} t
 * @param {"main" | "off" | "both" | "none"} using @param {Partial<Actor>} [more]
 */
const her = (c, t, using = "none", more = {}, V = E) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ...more,
    over:
      (using === "main" || using === "both" ? "" : V.dagger(c, t, "main")) +
      (using === "off" || using === "both" ? "" : V.dagger(c, t, "off")) +
      (more.over ?? ""),
  });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S, dy = 0) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z + dy)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#0b0f14" stroke-width="${f(0.8 * Z)}" paint-order="stroke">${s}</text>`;
/** A condition's cue as the renderer stacks them, a small disc right of the bar. @param {Pt} t @param {string} fill */
const cue = (t, fill, Z = S, i = 0) =>
  `<circle cx="${f(t[0] + 20 * Z + i * 7 * Z)}" cy="${f(t[1] - BODY * Z - 10 * Z)}" r="${f(2.6 * Z)}" fill="${fill}" stroke="#0b0f14" stroke-width="${f(0.6 * Z)}"/>`;
/**
 * The dashed r+8 of a body and its bar band, #5652's `overBand`: the column
 * r+8 either side over the r+8 line, open upward, boxed in red. @param {Pt} c
 */
const bands = (c, Z = S) => {
  const u = (/** @type {number} */ n) => n * Z;
  const lineY = c[1] - u(BODY + 8);
  const x0 = c[0] - u(BODY + 8);
  const x1 = c[0] + u(BODY + 8);
  return (
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(BODY + 8))}" fill="none" stroke="#e6e6e6" stroke-width="0.8" stroke-dasharray="3 3" stroke-opacity="0.75"/>` +
    `<path d="M${f(x0)} ${f(lineY - u(34))} V${f(lineY)} H${f(x1)} V${f(lineY - u(34))}" fill="#ffb3b3" fill-opacity="0.07" stroke="#ffb3b3" stroke-width="0.8" stroke-opacity="0.8"/>`
  );
};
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
// ---- the renderer's pieces that stay under K -----------------------------------------------
/**
 * A game-zoom label at 8 px: over 14 characters it breaks into two lines at
 * the break nearest its middle.
 */
const zoomLabel = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) => {
  if (s.length <= 14) return ctext(x, y, s, 8);
  const mid = s.length / 2;
  let best = -1;
  for (const m of s.matchAll(/[,:]? /g)) {
    const at = m.index + m[0].length;
    if (best < 0 || Math.abs(at - mid) < Math.abs(best - mid)) best = at;
  }
  if (best < 0) return ctext(x, y, s, 8);
  return ctext(x, y, s.slice(0, best).trimEnd(), 8) + ctext(x, y + 10, s.slice(best), 8);
};
/** The pair at study zoom with something happening. `far` puts the foe 66 u off for a flight. */
const pair = (
  /** @type {{ using?: "main" | "off" | "both" | "none", me?: Partial<Actor>, them?: Partial<Actor>, air?: string, ground?: string, more?: Actor[], far?: boolean }} */ o = {},
) =>
  scene({
    ground: o.ground ?? "",
    actors: [
      her(ME, o.far ? FAR : FOE, o.using ?? "none", o.me ?? {}),
      foe(o.far ? FAR : FOE, o.them ?? {}),
      ...(o.more ?? []),
    ],
    air: o.air ?? "",
  });

/** Three small panels' worth of bodies at 1 px/unit, each with its own art and label. */
const small = (
  /** @type {Array<{ label: string, draw: (p: Pt) => { ground?: string, actors: Actor[], air?: string } }>} */ three,
) => {
  const parts = three.map((e, i) => e.draw([44 + i * 81, 104]));
  return scene({
    Z: 1,
    ground: parts.map((p) => p.ground ?? "").join(""),
    actors: parts.flatMap((p) => p.actors),
    air:
      parts.map((p) => p.air ?? "").join("") +
      three.map((e, i) => zoomLabel(44 + i * 81, 168, e.label)).join(""),
  });
};
// ---- K's pieces ----------------------------------------------------------------------------
const RIGHT = /** @type {Pt} */ ([1, 0]);
const MID = /** @type {Pt} */ ([132, 122]);
/** Where she stood before a step, and where she lands: beside `HOST`, short of touching. */
const HOME = /** @type {Pt} */ ([44, 160]);
const LAND = /** @type {Pt} */ ([138, 108]);
const HOST = /** @type {Pt} */ ([210, 78]);
const P2 = spiritVocab(S);
const P1 = spiritVocab(1);
/** One game-zoom cell of `small` holding these actors. @param {string} label @param {(p: Pt) => Actor[]} draw @param {(p: Pt) => string} [ground] */
const cell = (label, draw, ground) => ({
  label,
  draw: (/** @type {Pt} */ p) => ({ actors: draw(p), ground: ground?.(p) }),
});
/** A friend at `p`. @param {Pt} p @param {Partial<Actor>} [more] */
const ally = (p, more = {}) => foe(p, { team: C.friend, ...more });
/**
 * She has just stepped `from` to `to`: the cut on the ground, the shells on her.
 * @param {Pt} from @param {Pt} to @param {number} k @param {Actor[]} [more]
 * @param {{ me?: Partial<Actor>, worn?: string[], ground?: string, air?: string }} [o]
 */
const stepped = (from, to, k, more = [], o = {}) =>
  scene({
    ground: E.left(from, to, k) + (o.ground ?? ""),
    actors: [
      her(to, more[0] ? [more[0].x, more[0].y] : add(to, RIGHT, 60), "none", {
        ...o.me,
        over: E.tethers(to, o.worn ?? []) + (o.me?.over ?? "") + E.shut(from, to, k),
      }),
      ...more,
    ],
    air: o.air,
  });
/** She at `p` wearing shades under the brass ring. @param {Pt} p @param {readonly string[]} worn @param {{ V?: Vocab, t?: Pt, more?: Partial<Actor>, over?: string }} [o] */
const tethered = (p, worn, o = {}) => {
  const V = o.V ?? E;
  return her(
    p,
    o.t ?? add(p, RIGHT, 60),
    "none",
    { ring: true, ...o.more, over: V.tethers(p, worn, { live: true }) + (o.over ?? "") },
    V,
  );
};
/** She at `p` in Shadow Walk. @param {Pt} p @param {{ V?: Vocab, v?: Pt, run?: boolean, more?: Partial<Actor>, over?: string }} [o] */
const walking = (p, o = {}) => {
  const V = o.V ?? E;
  const v = o.v ?? RIGHT;
  return her(
    p,
    add(p, v, 60),
    "none",
    {
      ...o.more,
      under: o.run ? V.streaks(p, v) : "",
      over: V.stanceBand(p) + V.walk(p, v) + (o.over ?? ""),
    },
    V,
  );
};
/** She at game zoom, landed at `p` from down left, or gone from it. @param {Pt} p */
const from1 = (p) => add(p, [-0.8, 0.6], 90);
const landed1 = (/** @type {Pt} */ p, over = "") =>
  her(p, add(p, RIGHT, 60), "none", { over: over + E1.shut(from1(p), p, 0.35) }, E1);
/** A creature another family draws, as a scene's own art, and its bar. @param {Pt} p */
const minionAt = (p, V = P2) => V.minion(p, C.friend);
const spiritAt = (/** @type {Pt} */ p, V = P2) => V.spirit("shelter", p, [-1, 0], C.friend);
/** The signet's cast: her band closing on the dagger. @param {Pt[]} at @param {number} k @param {Partial<Actor>} them */
const signet = (at, k, them) =>
  scene({
    actors: [her(at[0], at[1], "none", { over: E.band(at[0], at[1], k) }), foe(at[1], them)],
  });
/** The four cues of a sick body, `n` of them. @param {Pt} p @param {number} n */
const sick = (p, n, Z = S) =>
  Object.values(CUE)
    .slice(0, n)
    .map((c, i) => cue(p, c, Z, i))
    .join("");

// ---- the rows ------------------------------------------------------------------------
/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

// 0. family language
const E3 = steelTetherVocab(3);
rows.push({
  name: "Family language: the shade cut in two; a step each way; the ring sliced; the ground broken",
  beats: [
    scene({
      Z: 3,
      actors: [tethered([140, 76], ["shadow-meld"], { V: E3, more: { bar: false, ring: false } })],
      air:
        E.tetherShade([92, 168], "recall") +
        body(92, 168, S, C.friend, BODY) +
        E.stanceBand([196, 168]) +
        body(196, 168, S, C.friend, BODY) +
        E.walk([196, 168], RIGHT) +
        ctext(140, 134, "returns to a place", 8) +
        ctext(92, 212, "Recall", 8) +
        ctext(196, 212, "Shadow Walk", 8),
    }),
    scene({
      ground: E.swapLeft([64, 142], [184, 82], 0.3),
      actors: [
        her([184, 82], [64, 142], "none", { bar: false, over: "" }),
        ally([64, 142], { bar: false }),
      ],
      air: E.swapShut([64, 142], [184, 82], 0.3),
    }),
    scene({
      Z: 1.6,
      actors: [
        foe([66, 66], { bar: false, ring: true, over: E16.slice([66, 66], [6, 66], 1, 0.35) }),
        foe([184, 66], { bar: false, over: E16.sliceAll([184, 66], [124, 66], 0.35) }),
        her([125, 156], [200, 156], "none", { bar: false, over: E16.parings([125, 156], 4) }, E16),
      ],
      air:
        ctext(66, 112, "one", 8) +
        ctext(184, 112, "all", 8) +
        ctext(125, 202, "her own conditions", 8),
    }),
    scene({
      ground: E.fault([84, 104], 0.4),
      actors: [
        foe([84, 104], { bar: false, down: true }),
        foe([196, 104], { bar: false, over: E.faultScar([196, 104], "mark-of-instability") }),
      ],
      air: ctext(84, 178, "the fault", 8) + ctext(196, 178, "in small, waiting", 8),
    }),
  ],
  captions: [
    "J's shade, parted down its length and slipped, steel on the seam: a shadow already cut, so she will go back. Recall has one half; its other is an outline, for that half is with the ally. A stance wears J's tie instead.",
    "Swap is H's step twice, one each way: a cut under both, shells on both. This board's flat discs cover the cut they stand on; a figure in the game, or row 5's minion, stands on it. Nothing crosses the ground between.",
    "Steel's strip: a square piece cut out of the brass ring and flung off, its ends bright. One piece for each enchantment. Turned on herself, the same knife takes parings off her own rim, one for each condition.",
    "The fault: the foe's shadow broken across and shoved out of line, on the ground out to r+7. Mark of Instability hangs the same break in small off G's cut, and it opens at the dual.",
  ],
});

// 1. Aura of Displacement
const steady = (/** @type {string} */ id, /** @type {Actor} */ host) => [
  stepped(HOME, LAND, 0.3, [host], { worn: [id], me: { ring: true } }),
  scene({ actors: [tethered(LAND, [id], { t: HOST }), host] }),
  stepped(LAND, HOME, 0.3, [host], { me: { health: 0.5 } }),
];
rows.push({
  name: "Aura of Displacement (elite, 5e, 0.25 s, 20 s): she steps to a foe; maintained; at its end she steps back",
  beats: [
    ...steady("aura-of-displacement", foe(HOST)),
    small([
      cell("worn", (p) => [tethered(p, ["aura-of-displacement"], { V: E1 })]),
      cell("facing left", (p) => [
        tethered(p, ["aura-of-displacement"], { V: E1, t: add(p, RIGHT, -60) }),
      ]),
      cell("back again", (p) => [landed1(p)]),
    ]),
  ],
  captions: [
    "H's step whole: her shadow cut in two where she stood, the shells shut on her beside the foe. The parted shade is on her with the brass ring as she lands; it has no start time to draw out from.",
    "Held as long as she pays a pip. The shade says to every foe that this Assassin has a way out. Where it leads stays unmarked: no frame field knows.",
    "She lets go, or her Energy fails, or it is stripped: the same step turned round. The cut lies where she fought, the shells shut where she began. The mark fades there, 300 ms.",
    "Game zoom: a dark lens with a bright seam along it, always at her left, whichever way she looks. The return is only the shells.",
  ],
});

// 2. Shadow Meld
rows.push({
  name: "Shadow Meld (elite, 5e, 0.25 s, 10 s): she steps to an ally; maintained; at its end she steps back",
  beats: [
    ...steady("shadow-meld", ally(HOST, { health: 0.4 })),
    small([
      cell("worn", (p) => [tethered(p, ["shadow-meld"], { V: E1 })]),
      cell("with Refuge", (p) => [tethered(p, ["shadow-meld", "shadow-refuge"], { V: E1 })]),
      cell("with Aura too", (p) => [
        tethered(p, ["aura-of-displacement", "shadow-meld"], { V: E1 }),
      ]),
    ]),
  ],
  captions: [
    "The same step, to an ally's side. Nothing lands on the ally: it does nothing for them but bring her.",
    "The same shade as Aura of Displacement. What matters to a foe is that she will go back; whom she came to was over at the landing.",
    "The return, from a Monk she guarded to her own line. She is alone again and the cut is under the Monk's feet.",
    "Game zoom: alone, over Shadow Refuge, and the two elites together, which no bar can hold: only a copied skill could.",
  ],
});

// 3. Recall
rows.push({
  name: "Recall (10e, 1 s, 10 s): maintained; at its end she steps to the ally, and her skills are disabled 3 s",
  beats: [
    scene({
      actors: [tethered(HOME, ["recall"]), ally(HOST), foe([116, 172], { bar: false })],
    }),
    stepped(HOME, LAND, 0.16, [ally(HOST)]),
    stepped(HOME, LAND, 0.5, [ally(HOST)]),
    small([
      cell("worn", (p) => [tethered(p, ["recall"], { V: E1 })]),
      cell("beside Meld's", (p) => [tethered(p, ["shadow-meld"], { V: E1 })]),
      cell("arrived", (p) => [landed1(p)]),
    ]),
  ],
  captions: [
    "The cast moves nobody. She wears half a shade, the other half an outline: it is with someone. No field on her status names the ally, so no thread and no mark is drawn on them.",
    "The end: she is cut out of the fight and shut beside the ally, wherever they now are. The message is a plain step under Recall's id, with no hit and no use; it must play all the same.",
    "The halves slip to slivers on the ground while the shells fade. The three disabled seconds are the bar's to show. If either is dead, no step and no beat.",
    "Game zoom: half a shade beside a whole one. The missing half and the missing hairline tell them apart at 8 px.",
  ],
});

// 4. Spirit Walk
rows.push({
  name: "Spirit Walk (5e, 0.25 s, 8 s): she steps to an allied spirit",
  beats: [
    stepped(HOME, LAND, 0.16, [], { air: spiritAt(HOST) }),
    stepped(HOME, LAND, 0.35, [], { air: spiritAt(HOST) }),
    stepped(HOME, LAND, 0.7, [], { air: spiritAt(HOST) }),
    small([
      cell(
        "leaving",
        () => [],
        (p) => E1.left(p, add(p, RIGHT, 60), 0.3),
      ),
      {
        label: "beside the spirit",
        draw: (p) => ({ actors: [landed1(p)], air: spiritAt([p[0] + 34, p[1] - 6], P1) }),
      },
      cell("a moment later", (p) => [her(p, add(p, RIGHT, 60), "none", {}, E1)]),
    ]),
  ],
  captions: [
    "H's step and nothing else. The cut is on the ground where she stood.",
    "The shells shut on her beside the spirit. The spirit does not answer: it is somebody else's body and nothing happened to it.",
    "The step is over in 250 ms at both ends. She keeps nothing, and wears nothing.",
    "Game zoom. It lands as a step to an ally does; the pale figure beside her is what says which skill this was.",
  ],
});

// 5. Swap
const swapped = (/** @type {number} */ k, /** @type {(p: Pt) => string} */ creature) =>
  scene({
    ground: E.swapLeft(HOME, [186, 100], k),
    actors: [her([186, 100], HOME)],
    air: creature(HOME) + E.swapShut(HOME, [186, 100], k),
  });
rows.push({
  name: "Swap (5e, 0.25 s, 10 s): she trades places with an allied minion or spirit",
  beats: [
    swapped(0.16, minionAt),
    swapped(0.45, minionAt),
    swapped(0.3, spiritAt),
    small([
      {
        label: "she arrives",
        draw: (p) => ({
          ground: E1.left(p, from1(p), 0.3),
          actors: [landed1(p)],
        }),
      },
      {
        label: "a minion arrives",
        draw: (p) => ({
          ground: E1.left(p, add(p, RIGHT, 90), 0.3),
          actors: [],
          air: minionAt(p, P1) + E1.shut(add(p, RIGHT, 90), p, 0.35),
        }),
      },
      {
        label: "a spirit arrives",
        draw: (p) => ({
          ground: E1.left(p, add(p, RIGHT, 90), 0.3),
          actors: [],
          air: spiritAt(p, P1) + E1.shut(add(p, RIGHT, 90), p, 0.35),
        }),
      },
    ]),
  ],
  captions: [
    "Two bodies jump in one instant, each to exactly where the other stood. A cut lies under both and shells shut on both. The seams lie along the line between them, which is what pairs the two ends.",
    "Going. The minion keeps its bone and its smoke; only the step's shadow is hers. A creature that died before the spell finished: no swap, so nothing at all.",
    "With a spirit, the same. The shells stand at the spirit's feet, where its body's radius is.",
    "Game zoom, one end each. The shells keep to the ground circle of whoever arrives, so a tall spirit is not covered.",
  ],
});

// 6. Shadow Walk
rows.push({
  name: "Shadow Walk (5e, stance, 30 s): she steps to a foe; for 15 s; at its end she steps back",
  beats: [
    scene({
      ground: E.left(HOME, LAND, 0.3),
      actors: [walking(LAND, { v: dir(LAND, HOST), over: E.shut(HOME, LAND, 0.3) }), foe(HOST)],
    }),
    scene({ actors: [walking(MID, { run: true })] }),
    stepped(LAND, HOME, 0.3, [foe(HOST)], { me: { health: 0.5 } }),
    small([
      cell("standing", (p) => [walking(p, { V: E1 })]),
      cell("facing down", (p) => [walking(p, { V: E1, v: [0, 1] })]),
      cell("moving", (p) => [walking(p, { V: E1, run: true })]),
    ]),
  ],
  captions: [
    "H's step, and the pale stance band as she lands with J's tie at her back: a small cut shadow, bound to a place. A stance wears no shade.",
    "Moving, she gets the renderer's streaks and no stride: Shadow Walk gives no speed. Shadow of Haste has the same tie behind two spurs. The tie keeps close, r+14.",
    "At 15 s, or when another stance replaces it: the step back. A recast keeps the first place, so the tie does not start again.",
    "Game zoom: a dark dot with a bright seam behind the band. Facing down it stands over her head, where the bar covers it in part.",
  ],
});

// 7. Wastrel's Collapse
const W_HOME = /** @type {Pt} */ ([36, 178]);
const W_LAND = /** @type {Pt} */ ([104, 132]);
const W_HOST = /** @type {Pt} */ ([184, 112]);
rows.push({
  name: "Wastrel's Collapse (elite, 5e, 0.25 s, 20 s): she steps to a foe; knocked down if not using a skill",
  beats: [
    stepped(W_HOME, W_LAND, 0.16, [foe(W_HOST, { down: true })], { ground: E.fault(W_HOST, 0.05) }),
    stepped(W_HOME, W_LAND, 0.6, [foe(W_HOST, { down: true })], { ground: E.fault(W_HOST, 0.4) }),
    stepped(W_HOME, W_LAND, 0.3, [foe(W_HOST)]),
    small([
      cell(
        "knocked down",
        (p) => [foe(p, { down: true })],
        (p) => E1.fault(p, 0.4),
      ),
      cell(
        "going",
        (p) => [foe(p, { down: true })],
        (p) => E1.fault(p, 0.88),
      ),
      cell("no payoff", (p) => [foe(p)]),
    ]),
  ],
  captions: [
    "She lands and the ground goes: one message, one instant. The fault opens under the foe in 150 ms while the shells shut on her.",
    "The two halves shoved past each other, steel on the broken edge, held to 560 ms and gone by 800. The lying pose is the renderer's and covers the middle; the broken edge shows at both ends of it.",
    "A foe using a skill stays up: her step alone, and no fault. The missing break is the whole of the message.",
    "Game zoom: open, going, and the step that paid nothing. The fault is wider than the lying body, so it is seen past it.",
  ],
});

// 8. Lift Enchantment
rows.push({
  name: "Lift Enchantment (5e, 0.25 s, 10 s): touch; a knocked-down foe loses one enchantment",
  beats: [
    pair({ them: { down: true }, air: E.slice(FOE, ME, 1, 0.12) }),
    pair({ them: { down: true }, air: E.slice(FOE, ME, 1, 0.7) }),
    pair({ them: { ring: true } }),
    small([
      cell("lifted", (p) => [
        foe(p, { down: true, over: E1.slice(p, add(p, RIGHT, -40), 1, 0.4) }),
      ]),
      cell("standing up since", (p) => [
        foe(p, { ring: true, over: E1.slice(p, add(p, RIGHT, -40), 1, 0.4) }),
      ]),
      cell("no payoff", (p) => [foe(p, { ring: true })]),
    ]),
  ],
  captions: [
    "One square piece cut out of the brass ring, on the side away from her: bright ends, a dark notch where it was.",
    "It is flung straight out, 3 u, and gone by 300 ms. No smoke, no glass, nothing drawn toward her: she does not keep it.",
    "The foe was on their feet, or wore no enchantment: nothing lands. H's rule for a skill that pays nothing.",
    "Game zoom: the piece over the lying pose, over a ring that has more on it, and no payoff.",
  ],
});

// 9. Assault Enchantments
rows.push({
  name: "Assault Enchantments (elite, 5e, 0.25 s, 8 s): after a dual attack the foe loses all enchantments",
  beats: [
    pair({
      them: { over: E.dualGhost(FOE, ME) },
      air: E.sliceAll(FOE, ME, 0.12),
    }),
    pair({ them: { over: E.dualGhost(FOE, ME, { a: 0.6 }) }, air: E.sliceAll(FOE, ME, 0.65) }),
    pair({ them: { ring: true } }),
    small([
      cell("all of them", (p) => [foe(p, { over: E1.sliceAll(p, add(p, RIGHT, -40), 0.3) })]),
      cell("going", (p) => [foe(p, { over: E1.sliceAll(p, add(p, RIGHT, -40), 0.65) })]),
      cell("Lift, beside it", (p) => [
        foe(p, { ring: true, over: E1.slice(p, add(p, RIGHT, -40), 1, 0.3) }),
      ]),
    ]),
  ],
  captions: [
    "Two crossed cuts through the foe, the elite hairline along one, and the whole ring falls in four quarters. Under it F's ghost of the dual, which this skill read.",
    "The quarters fly out along the cuts, 300 ms. The same four whether one enchantment went or six: all is all.",
    "No dual before it, or nothing to take: nothing lands and the ring stays.",
    "Game zoom: the cross is as wide as the ring and is the largest strike on this board. Lift's single piece beside it.",
  ],
});

// 10. Mark of Instability
rows.push({
  name: "Mark of Instability (hex, 10e, 0.25 s, 20 s): for 20 s her next dual attack to hit knocks the foe down",
  beats: [
    pair({ them: { hexed: true, over: E.faultScar(FOE, "mark-of-instability") } }),
    pair({
      using: "both",
      ground: E.fault(FOE, 0.08),
      them: { down: true },
      air: E.thrust(ME, FOE) + float(FOE, "-72"),
    }),
    pair({ ground: E.fault(FOE, 0.45), them: { down: true } }),
    small([
      cell("worn", (p) => [foe(p, { hexed: true, over: E1.faultScar(p, "mark-of-instability") })]),
      cell(
        "opened",
        (p) => [foe(p, { down: true })],
        (p) => E1.fault(p, 0.3),
      ),
      cell("ran out", (p) => [
        foe(p, { over: E1.faultScar(p, "mark-of-instability", { a: 0.4 }) }),
      ]),
    ]),
  ],
  captions: [
    "G's cut under the foe, drawn out in 300 ms, with a small broken disc hung off it: the ground that will give. The halo is the renderer's.",
    "The dual hits: the small break opens under the whole foe, the same fault as Wastrel's Collapse. The dual's own art and number are in the same instant, over it.",
    "The fault holds while the foe lies there, to 560 ms, then fades. The scar is gone with the hex.",
    "Game zoom: worn, opened, run out. A lead attack or an off-hand does not open it, and nothing pretends it might.",
  ],
});

// 11. Signet of Twilight
rows.push({
  name: "Signet of Twilight (signet, 1 s, 20 s): the foe loses one enchantment for each hex on it",
  beats: [
    signet([ME, FOE], 0.5, { ring: true, hexed: true, over: E.faultScars(FOE, ["dark-prison"]) }),
    pair({
      them: { ring: true, hexed: true, over: E.faultScars(FOE, ["dark-prison", "shadow-fang"]) },
      air: E.slice(FOE, ME, 2, 0.35) + E.brand(FOE, ME),
    }),
    signet([ME, FOE], 1, { ring: true }),
    small([
      cell("one hex", (p) => [
        foe(p, {
          ring: true,
          hexed: true,
          over: E1.slice(p, add(p, RIGHT, -40), 1, 0.35) + E1.brand(p, add(p, RIGHT, -40)),
        }),
      ]),
      cell("two", (p) => [
        foe(p, {
          ring: true,
          hexed: true,
          over: E1.slice(p, add(p, RIGHT, -40), 2, 0.35) + E1.brand(p, add(p, RIGHT, -40)),
        }),
      ]),
      cell("four or more", (p) => [
        foe(p, {
          hexed: true,
          over: E1.slice(p, add(p, RIGHT, -40), 4, 0.35) + E1.brand(p, add(p, RIGHT, -40)),
        }),
      ]),
    ]),
  ],
  captions: [
    "H's signet: an iron band with a gold line closing on her main dagger through the 1 s cast. The foe can see it and see its own hexes.",
    "One piece cut from the ring for each enchantment gone, and H's brand on the near side. Two hexes, two pieces: the pay can be counted.",
    "No hexes, or no enchantments: the band lets go and nothing lands on the foe, as with H's four.",
    "Game zoom: one, two, four. Past four the count stops being read, so four is the most drawn. The pieces are always on the side away from her.",
  ],
});

// 12. Signet of Malice
rows.push({
  name: "Signet of Malice (signet, 0.25 s, 5 s): she loses one condition for each condition on the foe",
  beats: [
    pair({
      me: { over: E.band(ME, FOE, 0.7) + sick(ME, 3) },
      them: { over: sick(FOE, 2) },
    }),
    pair({
      me: { over: E.parings(ME, 2, 0.35) + sick(ME, 1) },
      them: { over: sick(FOE, 2) },
    }),
    pair({ me: { over: sick(ME, 3) } }),
    small([
      cell("one gone", (p) => [
        her(p, add(p, RIGHT, 60), "none", { over: E1.parings(p, 1, 0.35) }, E1),
      ]),
      cell("two", (p) => [her(p, add(p, RIGHT, 60), "none", { over: E1.parings(p, 2, 0.35) }, E1)]),
      cell("four or more", (p) => [
        her(p, add(p, RIGHT, 60), "none", { over: E1.parings(p, 4, 0.35) }, E1),
      ]),
    ]),
  ],
  captions: [
    "The band again, shut in a quarter second. She has three conditions, the foe has two. The discs by the bars are the renderer's cues.",
    "Two parings come off her own rim and fly out: she cuts the sickness away, as she cut the ring. The foe keeps theirs, and nothing lands there.",
    "The foe has no condition, or she has none: the band lets go, and that is all.",
    "Game zoom: one paring for each condition gone, four at most. They are charcoal where a strip is brass, and on her.",
  ],
});

// 13. reads apart
const D16 = darkStatusVocab(1.6);
const A16 = arcaneDrainVocab(1.6);
rows.push({
  name: "Reads apart: from the other strips, among the shades, among the scars, and at eight facings",
  beats: [
    scene({
      Z: 1.6,
      actors: [
        foe([66, 62], { bar: false, over: E16.slice([66, 62], [6, 62], 2, 0.35) }),
        foe([184, 62], { bar: false, over: E16.sliceAll([184, 62], [124, 62], 0.35) }),
        foe([66, 156], { bar: false, over: D16.tear([66, 156], 0.5, prng(5)) }),
        foe([184, 156], { bar: false, over: A16.strip([184, 156], prng(7), 1.3, 1) }),
      ],
      air:
        ctext(66, 106, "Twilight, two", 8) +
        ctext(184, 106, "Assault", 8) +
        ctext(66, 204, "the Necromancer's", 8) +
        ctext(184, 204, "the Mesmer's", 8),
    }),
    scene({
      Z: 1.6,
      actors: [
        ["shadow-meld"],
        ["recall"],
        ["way-of-the-fox"],
        ["shadow-refuge"],
        ["shroud-of-distress"],
        ["feigned-neutrality"],
      ].map((worn, i) =>
        tethered([48 + (i % 3) * 80, 54 + Math.floor(i / 3) * 96], worn, {
          V: E16,
          more: { bar: false, ring: false },
        }),
      ),
      air: ["Aura, Meld", "Recall", "Fox", "Refuge", "Shroud", "Feigned"]
        .map((s, i) => ctext(48 + (i % 3) * 80, 98 + Math.floor(i / 3) * 96, s, 8))
        .join(""),
    }),
    scene({
      Z: 1.6,
      actors: ["mark-of-instability", "dark-prison", "shadow-shroud", "shadowy-burden"].map(
        (id, i) =>
          foe([66 + (i % 2) * 118, 58 + Math.floor(i / 2) * 94], {
            bar: false,
            over: E16.faultScar([66 + (i % 2) * 118, 58 + Math.floor(i / 2) * 94], id),
          }),
      ),
      air: ["Instability", "Dark Prison", "Shadow Shroud", "Shadowy Burden"]
        .map((s, i) => ctext(66 + (i % 2) * 118, 106 + Math.floor(i / 2) * 94, s, 8))
        .join(""),
    }),
    scene({
      Z: 1,
      actors: Array.from({ length: 8 }, (_, i) => {
        const v = on([0, 0], 1, (i * Math.PI) / 4);
        const p = /** @type {Pt} */ ([34 + (i % 4) * 60, 58 + Math.floor(i / 4) * 92]);
        return walking(p, { V: E1, v, over: E1.tethers(p, ["recall"]) });
      }),
    }),
  ],
  captions: [
    "Four ways to lose an enchantment. Steel cuts the ring square and flings it; the Necromancer tears it in two in smoke; the Mesmer cracks it like glass. Assault's cross is nobody else's.",
    "Nine shades, six shown. The tethers are the only ones split along their length; J's carry a sign across theirs. Bare Shroud is the nearest to Recall, and has no outline beside it.",
    "The broken disc beside the closest scars: a link, a barred ring, a weight. It is the only one in two pieces.",
    "Shadow Walk's tie at eight facings with Recall's half shade. The tie turns with her, the shade does not. Facing right they are close neighbours; facing up and right one lies half over the other, and both seams still show.",
  ],
});

// 14. the stack and the load
const MONKS = /** @type {Pt[]} */ ([
  [58, 58],
  [128, 104],
  [196, 62],
]);
const LINES = /** @type {Pt[]} */ ([
  [40, 172],
  [120, 180],
  [208, 172],
]);
/** Where each stood by its Monk. */
const BESIDE = /** @type {Pt[]} */ ([
  [0.8, 0.6],
  [-0.8, 0.6],
  [0.3, 0.95],
]);
const E26 = steelTetherVocab(2.6);
rows.push({
  name: "The stack and the load: everything at once, three Assassins recalled in a second, and the bar line",
  beats: [
    scene({
      Z: 2.6,
      actors: [
        tethered([125, 112], ["shadow-meld", "recall", "shadow-refuge", "way-of-the-fox"], {
          V: E26,
          more: { bar: false },
          over:
            E26.stanceBand([125, 112]) +
            E26.walk([125, 112], RIGHT) +
            E26.wards([125, 112], CRIT_WARDS.slice(0, 3)),
        }),
      ],
    }),
    scene({
      ground: E.fault([125, 118], 0.4),
      actors: [
        foe([125, 118], {
          hexed: true,
          ring: true,
          over:
            E.faultScars([125, 118], [...FAULT_ORDER.slice(12, 15), "mark-of-instability"]) +
            E.slice([125, 118], [60, 118], 4, 0.3) +
            E.brand([125, 118], [60, 118]),
        }),
      ],
    }),
    scene({
      Z: 1,
      ground: MONKS.map((m, i) => E1.left(add(m, BESIDE[i], 34), LINES[i], 0.15 + 0.3 * i)).join(
        "",
      ),
      actors: [
        ...MONKS.map((m) => ally(m)),
        ...LINES.map((p, i) =>
          her(
            p,
            add(p, [0, -1], 60),
            "none",
            { over: E1.shut(add(MONKS[i], BESIDE[i], 34), p, 0.15 + 0.3 * i) },
            E1,
          ),
        ),
        foe([164, 130]),
      ],
    }),
    scene({
      ground: E.fault([184, 122], 0.5),
      actors: [
        walking([66, 122], { v: [0, 1], over: E.tethers([66, 122], ["shadow-meld"]) }),
        foe([184, 122], { over: E.sliceAll([184, 122], [110, 122], 0.5) }),
      ],
      air: bands([66, 122]) + bands([184, 122]),
    }),
  ],
  captions: [
    "Her fullest rim, 2.6x: two tethers, one of J's shades, the band with the tie, three hones. Three shades are the most, so Way of the Fox goes undrawn. Tethers come first: where she will be matters more.",
    "The foe's: four scars with the fault's in the last slot, four pieces flying, the brand, and the open fault under all of it. The scars are at the lower side, the pieces above and beside.",
    "Three Assassins let go of Shadow Meld on three Monks within a second, at game zoom. Three cuts by the Monks, three pairs of shells on the line, and no line across the field.",
    "The bar line (#5883), the dashed r+8 and the bar's column. Facing down, the tie stands in the column and the bar is painted over it, as over Shadow of Haste's. The quarters' bright ends reach r+9.3, under the bar, for 300 ms.",
  ],
});

// ---- layout ---------------------------------------------------------------------------------
const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the cast, or the landing",
  "worn, or what lands",
  "what it does, or ends",
  "at game zoom",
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
 * A row past the main ones, each panel on its own floor.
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
/** The kit on a floor: a tether, a strip, the fault under a fallen foe, a step's two ends. */
const kitOn = () =>
  scene({
    Z: 1.6,
    ground: E16.fault([186, 60], 0.4) + E16.left([62, 160], [186, 160], 0.25),
    actors: [
      tethered([62, 60], ["shadow-meld", "recall"], { V: E16, more: { bar: false } }),
      foe([186, 60], { bar: false, down: true }),
      foe([124, 116], { bar: false, over: E16.sliceAll([124, 116], [60, 116], 0.35) }),
      her(
        [186, 160],
        [240, 160],
        "none",
        { bar: false, over: E16.shut([62, 160], [186, 160], 0.3) },
        E16,
      ),
    ],
  });
extraRow(
  rows.length,
  "Floors: two tethers, the fault, Assault's cross and a step's two ends on the four shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the charcoal is at its strongest. The seam pales here; the gap between the halves is what is read.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: as on cream. The brass quarters are near the sand in colour, and their dark edge holds them.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the grey rim draws the halves, the steel seams are clear.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest: the fault is read by its rim and its bright broken edge, the shades by their seams.`,
      HALL,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: one still for each beat, nothing slips, flies or opens",
  [
    [
      stepped(HOME, LAND, 0.2, [foe(HOST)], { worn: ["aura-of-displacement"], me: { ring: true } }),
      "The step as I's: the cut lies still on the ground for 500 ms, the shells are one still on her, 150 ms. The worn marks never moved.",
      STUDY,
    ],
    [
      scene({
        ground: E.swapLeft(HOME, [186, 100], 0.2),
        actors: [her([186, 100], HOME)],
        air: minionAt(HOME) + E.swapShut(HOME, [186, 100], 0.4),
      }),
      "Swap: the same still on both ends at once.",
      STUDY,
    ],
    [
      scene({
        actors: [
          foe([66, 118], { ring: true, over: E.slice([66, 118], [6, 118], 2, 0.3) }),
          foe([186, 118], { over: E.sliceAll([186, 118], [120, 118], 0.3) }),
        ],
      }),
      "The pieces stand a little off the ring, 150 ms, then nothing. Malice's parings are the same.",
      STUDY,
    ],
    [
      scene({ ground: E.fault(MID, 0.5), actors: [foe(MID, { down: true })] }),
      "The fault is open at once, held 500 ms, and gone at once.",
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
    26,
    "#5273 Assassin slice, board K: no attribute, the steps that return, the strips, the fault and two signets",
    15,
    "#e6edf3",
  ) +
  text(
    LEFT,
    44,
    `${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, small scenes 1.6x, game 1 px/unit. K1: rows 1 to 7; K2: rows 8, 9, 11, 12; K3: row 10. Band, streaks, brass ring, halo, floats, cues, bars: the renderer's`,
    10,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 58, h, 9, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 30,
    `charcoal ${SHADOW.cast} rimmed in motion grey ${STEEL.motion} · steel edge ${STEEL.edge} on every cut · brass ${STEEL.enchantBrass} on the pieces of the ring · hairline ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 17,
    `borrowed: H's step, band and brand · J's shade and tie · G's cut · F's ghost of the dual · E's hones · step 250 ms · pieces 300 ms · fault 800 ms · fade 300 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-tethers-study", svg, W);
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
