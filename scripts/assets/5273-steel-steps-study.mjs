// Steel steps study, Deadly Arts board H (#5966, epic #5273): the three
// Assassin hexes that shadow step on cast (Shadow Prison, Shadow Fang, Dark
// Prison), the four signets (Toxic Shock, Shadows, Sadist's, Deadly
// Corruption), Way of the Empty Palm and Deadly Paradox. The first steel
// shadow step, which Shadow Arts and G's two triggered steps inherit; three
// more tips on G's scar; the signet as a band on the dagger and a brand on
// the foe; her open hand and her bound daggers. Renders
// docs/art/5273-steel-steps-study.png; no args.
//
// Shared with E, F and G: the renderer's hex halo, the scar and its slots,
// the hones, the haste, the palm, the dual's ghost, the floats, the cues,
// the bars. Row 0 is the family, 1 to 9 the nine, 10 reads apart, 11 the
// stack and the load; then the floors and reduced motion.
//
//   skill                    cost  cast    recharge  range  what it does (rank 12)
//   Shadow Prison (E)        5e    0.25 s  15 s      spell  steps to the foe; 66% slower 5.8 s
//   Shadow Fang              10e   0.25 s  20 s      spell  steps; 10 s on, she returns and a Deep Wound 17 s
//   Dark Prison              10e   0.25 s  30 s      spell  steps; 33% slower 5 s
//   Signet of Toxic Shock    0     1 s     15 s      spell  82 damage to a poisoned foe
//   Signet of Shadows        0     1 s     15 s      spell  29 damage, 51 more if Blind
//   Sadist's Signet          0     1 s     8 s       spell  she gains 34 Health per condition on the foe
//   Deadly Corruption        0     1 s     12 s      melee  after a dual: 29 per condition, at most 130
//   Way of the Empty Palm (E) 5e   0.25 s  10 s      self   off-hands and duals free, recharge 45% faster, 13 s
//   Deadly Paradox           15e   0 s     10 s      self   attack skills disabled 10 s; the rest 33% faster 13 s

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { darkCorpseVocab } from "./dark-corpse-vocab.mjs";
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
import { CRIT_WARDS } from "./steel-crit-ward-vocab.mjs";
import { SCAR_ORDER, allScarsOf, steelStepVocab } from "./steel-step-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelStepVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const E = steelStepVocab(S);
const E26 = steelStepVocab(2.6);
const E16 = steelStepVocab(1.6);
const E1 = steelStepVocab(1);
const CORPSE = darkCorpseVocab(S);
const { BODY, STEEL, SHADOW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = E;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_HEAL = "#7ee787";
const FLOAT_DAMAGE = "#ff7b72";
const CUE = { crippled: "#9fb3c8", poison: "#7bd88f", deepWound: "#c4242f", interrupt: "#ff7b72" };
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
  const V = steelStepVocab(Z);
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
/** The renderer's cast bar under a body, `k` full. @param {Pt} c @param {number} k */
const castBar = (c, k, Z = S, fill = CAST) => {
  const w = 30 * Z,
    h = 3 * Z,
    top = c[1] + BODY * Z + 6 * Z;
  return (
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w * k)}" height="${f(h)}" fill="${fill}"/>`
  );
};
/** A condition's cue as the renderer stacks them, a small disc right of the bar. @param {Pt} t @param {string} fill */
const cue = (t, fill, Z = S, i = 0) =>
  `<circle cx="${f(t[0] + 20 * Z + i * 7 * Z)}" cy="${f(t[1] - BODY * Z - 10 * Z)}" r="${f(2.6 * Z)}" fill="${fill}" stroke="#0b0f14" stroke-width="${f(0.6 * Z)}"/>`;
/** The renderer's motion stand-in: two grey ticks behind a moving body. @param {Pt} t @param {Pt} away */
const moving = (t, away, Z = S) => {
  let s = "";
  for (const off of [-4, 4]) {
    const side = E.rot(away, Math.PI / 2);
    const from = add(add(t, away, -(BODY + 3) * Z), side, off * Z);
    s += `<line x1="${f(from[0])}" y1="${f(from[1])}" x2="${f(from[0] - away[0] * 9 * Z)}" y2="${f(from[1] - away[1] * 9 * Z)}" stroke="${STEEL.motion}" stroke-width="${f(1.2 * Z)}" stroke-opacity="0.7"/>`;
  }
  return s;
};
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
// ---- the renderer's pieces that stay under F -----------------------------------------------
/** The renderer's gold star at a hit's near side. @param {Pt} c @param {Pt} t */
const hitStar = (c, t, V = E) => {
  const Z = V.u(1);
  const p = add(V.chest(t, c), dir(t, c), Z * 2);
  return V.star(p, Z * 2.6, STEEL.gold);
};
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
/**
 * Three pairs at game zoom in one panel: bodies 14 px, 38 u apart, the pairs
 * 74 px apart. Each entry says which daggers are out, what the foe is, and
 * what is in the air or on the foe.
 * @param {Array<{ using?: "main" | "off" | "both" | "none", me?: Partial<Actor>, them?: Partial<Actor>,
 *   air?: (c: Pt, t: Pt, V: Vocab) => string, label: string }>} three
 */
const zoomRow = (three, y = 118) =>
  scene({
    Z: 1,
    actors: three.flatMap((e, i) => {
      const c = /** @type {Pt} */ ([32 + i * 74, y]);
      const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
      return [
        her(c, t, e.using ?? "none", { bar: true, ...(e.me ?? {}) }, E1),
        foe(t, { bar: true, ...(e.them ?? {}) }),
      ];
    }),
    air: three
      .map((e, i) => {
        const c = /** @type {Pt} */ ([32 + i * 74, y]);
        const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
        return (e.air ? e.air(c, t, E1) : "") + zoomLabel(51 + i * 74, y + 46, e.label);
      })
      .join(""),
  });
/** A close-up of the pair at 2.6x, the Assassin left. */
const closeUp = (
  /** @type {{ using?: "main" | "off" | "both" | "none", me?: Partial<Actor>, them?: Partial<Actor>,
   *   air?: (c: Pt, t: Pt, V: Vocab) => string, ground?: (c: Pt, t: Pt, V: Vocab) => string, far?: boolean }} */ o = {},
) => {
  const c = /** @type {Pt} */ ([54, 140]);
  const t = /** @type {Pt} */ (o.far ? [214, 96] : [166, 112]);
  return scene({
    Z: 2.6,
    ground: o.ground ? o.ground(c, t, E26) : "",
    actors: [
      her(c, t, o.using ?? "none", { bar: false, ...(o.me ?? {}) }, E26),
      foe(t, { bar: false, ...(o.them ?? {}) }),
    ],
    air: o.air ? o.air(c, t, E26) : "",
  });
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
/**
 * Three small scenes side by side at 1.6x, each its own pair, labelled.
 * @param {Array<{ using?: "main" | "off" | "both" | "none", me?: Partial<Actor>, them?: Partial<Actor>, air?: (c: Pt, t: Pt, V: Vocab) => string, label: string }>} three
 */
const threeUp = (three, y = 112) =>
  scene({
    Z: 1.6,
    actors: three.flatMap((e, i) => {
      const c = /** @type {Pt} */ ([24 + i * 82, y]);
      const t = /** @type {Pt} */ ([c[0] + 52, y - 12]);
      return [
        her(c, t, e.using ?? "none", { bar: false, ...(e.me ?? {}) }, E16),
        foe(t, { bar: false, ...(e.them ?? {}) }),
      ];
    }),
    air: three
      .map((e, i) => {
        const c = /** @type {Pt} */ ([24 + i * 82, y]);
        const t = /** @type {Pt} */ ([c[0] + 52, y - 12]);
        return (e.air ? e.air(c, t, E16) : "") + zoomLabel(50 + i * 82, y + 58, e.label);
      })
      .join(""),
  });

// ---- H's pieces ----------------------------------------------------------------------------
/** A step's ends: where she stood, the foe she names, and the place beside them she lands on, 2 r off. */
const LEFT_AT = /** @type {Pt} */ ([44, 164]);
const NAMED = /** @type {Pt} */ ([192, 86]);
/** Beside `t` on the side `from` lies, `#stepBeside`'s rule. @param {Pt} from @param {Pt} t */
const beside = (from, t, Z = S) => add(t, dir(t, from), 2 * BODY * Z);
const LANDED = beside(LEFT_AT, NAMED);
/**
 * A step to `t` from `from`, `k` 0..1 through it: the art on the ground, her
 * beside the foe, who wears `ids`, the last of them `landing` through its cut.
 * @param {{ from?: Pt, t?: Pt, k?: number, ids?: readonly string[], landing?: number, air?: string,
 *   Z?: number, bar?: boolean, floorOnly?: boolean }} [o]
 */
const stepping = (o = {}) => {
  const Z = o.Z ?? S;
  const V = steelStepVocab(Z);
  const from = o.from ?? LEFT_AT;
  const t = o.t ?? NAMED;
  const at = beside(from, t, Z);
  const ids = allScarsOf(o.ids ?? []);
  const k = o.k ?? 0.3;
  const scars = ids
    .map((id, i) =>
      V.stepScar(t, id, { slot: i + 1, k: i === ids.length - 1 ? (o.landing ?? 1) : 1 }),
    )
    .join("");
  return scene({
    Z,
    ground: V.left(from, at, k),
    actors: [
      her(at, t, "none", { bar: o.bar ?? true, over: V.shut(from, at, k) }, V),
      foe(t, { bar: o.bar ?? true, hexed: ids.length > 0, over: scars }),
    ],
    air: o.air ?? "",
  });
};
/** A foe wearing one scar. @param {string} id @param {Partial<Actor>} [more] @param {{ k?: number, moving?: Pt }} [o] */
const wearing = (id, more = {}, o = {}, at = FOE, V = E) =>
  /** @type {Partial<Actor>} */ ({ hexed: true, ...more, over: V.stepScar(at, id, o) });
/** The renderer's stance band, r+1.25. @param {Pt} c */
const stance = (c, Z = S) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f((BODY + 1.25) * Z)}" fill="none" stroke="${STEEL.stance}" stroke-width="${f(1.5 * Z)}" stroke-opacity="0.85"/>`;
/** @type {Record<string, string>} */
const SHORT = {
  "shroud-of-silence": "shroud",
  "expose-defenses": "expose",
  "enduring-toxin": "toxin",
  "mark-of-death": "m. of death",
  "siphon-speed": "siphon spd",
  "assassins-promise": "promise",
  "shameful-fear": "fear",
  "mark-of-insecurity": "insecurity",
  "augury-of-death": "augury",
  "siphon-strength": "siphon str",
  "scorpion-wire": "wire",
  "shadow-prison": "SHADOW P.",
  "shadow-fang": "FANG",
  "dark-prison": "DARK P.",
};
/** A small grid of foes, each wearing one scar. @param {readonly string[]} ids */
const tipGrid = (ids, cols = 5, dx = 48, dy = 70) => {
  const at = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([28 + (i % cols) * dx, 34 + Math.floor(i / cols) * dy]);
  return scene({
    Z: 1,
    actors: ids.map((id, i) =>
      foe(at(i), { bar: false, hexed: true, over: E1.stepScar(at(i), id) }),
    ),
    air: ids.map((id, i) => ctext(at(i)[0], at(i)[1] + 38, SHORT[id] ?? id, 7)).join(""),
  });
};
const POISONED = cue(FOE, CUE.poison);
/** A hexed foe wearing `ids`. @param {Pt} t @param {readonly string[]} ids */
const hexed = (t, ids) => foe(t, { hexed: true, over: E.allScars(t, allScarsOf(ids)) });

// ---- the rows ------------------------------------------------------------------------
/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

// 0. family language
rows.push({
  name: "Family language: the shadow step, three more tips on G's scar, the signet as a band and a brand",
  beats: [
    stepping({ k: 0.25 }),
    scene({
      ground: [0.08, 0.4, 0.75]
        .map((k, i) => E.left([44 + i * 80, 58], [144 + i * 80, 58], k))
        .join(""),
      actors: [0.08, 0.3, 0.7].map((k, i) => {
        const c = /** @type {Pt} */ ([44 + i * 80, 158]);
        return her(c, add(c, [1, 0], 90), "none", {
          bar: false,
          over: E.shut(add(c, [-1, 0], 90), c, k),
        });
      }),
      air:
        ctext(125, 112, "left: 20, 100, 190 ms", 8) + ctext(125, 206, "landed: 20, 75, 175 ms", 8),
    }),
    scene({
      Z: 2.6,
      actors: /** @type {Pt[]} */ ([
        [44, 74],
        [125, 118],
        [206, 74],
      ]).map((p, i) =>
        foe(p, {
          bar: false,
          hexed: true,
          over: E26.stepScar(p, ["dark-prison", "shadow-prison", "shadow-fang"][i] ?? ""),
        }),
      ),
      air:
        ctext(44, 146, "Dark Prison", 8) +
        ctext(125, 206, "Shadow Prison", 8) +
        ctext(206, 146, "Shadow Fang", 8),
    }),
    closeUp({
      air: (c, t, V) =>
        V.band(c, t, 0.55) + V.brand(t, c) + ctext(125, 206, "the band closing; the brand", 8),
    }),
  ],
  captions: [
    "The step: her shadow is cut in two where she leaves and shuts on her where she lands. Nothing is drawn between: a line would say a dash or a shot. She stands beside the foe on the side she came from, facing them; hard edges, steel on the cut, no smoke. 250 ms, on `step.from` and `step.to` alone.",
    "The two ends through the 250 ms. Left: a body-wide charcoal shape cut along the way she went, the halves slipping apart to slivers. Landed: two thin shells close on her rim by 110 ms and fade. The shells start at r+7.5, under the bar line. The cut's direction is the only pointer from one end to the other.",
    "Three tips more on G's scar, in G's slots: one link hung off the cut (Dark Prison), two links and the hairline (Shadow Prison), a charcoal tooth with a steel tip, pointing away from the body (Shadow Fang). The order of slots is G's eleven, then these three, so none of G's moves.",
    "A steel signet in an Assassin's hands: an iron band closing on the main dagger through the cast, a gold line growing in it, the Warrior's collar and the Paragon's clasp in her own weapon. What lands is its brand, iron ring and gold line on the foe's near side, with what the signet read drawn out of it.",
  ],
});

// 1. Shadow Prison
rows.push({
  name: "Shadow Prison (5e, 0.25 s, 15 s; elite): she steps to the foe, who moves 66% slower for 5.8 s; two links",
  beats: [
    stepping({ k: 0.16, ids: ["shadow-prison"], landing: 0.1 }),
    stepping({ k: 0.55, ids: ["shadow-prison"], landing: 0.65 }),
    pair({ them: wearing("shadow-prison"), air: moving(FOE, [1, 0]) }),
    zoomRow([
      { them: { hexed: true }, air: (c, t, V) => V.stepScar(t, "shadow-prison"), label: "worn" },
      {
        them: { hexed: true },
        air: (c, t, V) => V.stepScar(t, "shadow-prison", { slot: 3 }),
        label: "in slot 3",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.stepScar(t, "dark-prison"),
        label: "Dark Prison",
      },
    ]),
  ],
  captions: [
    "The end of the cast: one message, the step and the hex together. The eye reads three things in order: the cut shadow and her arrival at once, then the scar. The quarter-second cast itself has no art; the step is its answer.",
    "120 ms on: the shells are shut and the scar springs open from its middle in 100 ms, not G's 300, the links last. The delay is the `onBody`'s own from `startedAt`, on these three ids: the mark reads as what she did on arriving.",
    "Worn: the cut, two links hung off its middle and the hairline. The links do not swing or drag. The slowed walk is the simulation's and is seen; the links only say why.",
    "Game zoom: worn, in a later slot, and Dark Prison beside it. Two links stand 9 u off the rim, one stands 5: length tells them apart where the hairline is too thin to.",
  ],
});

// 2. Shadow Fang
rows.push({
  name: "Shadow Fang (10e, 0.25 s, 20 s): she steps to the foe; 10 s later, or sooner, she is back where she was and they have a Deep Wound",
  beats: [
    stepping({ k: 0.4, ids: ["shadow-fang"], landing: 0.5 }),
    pair({ them: wearing("shadow-fang") }),
    scene({
      ground: E.left(LANDED, LEFT_AT, 0.3),
      actors: [
        her(LEFT_AT, NAMED, "none", { over: E.shut(LANDED, LEFT_AT, 0.3) }),
        foe(NAMED, { health: 0.6, over: E.fangStrike(NAMED, 1, 0.4) }),
      ],
      air: cue(NAMED, CUE.deepWound),
    }),
    zoomRow([
      { them: { hexed: true }, air: (c, t, V) => V.stepScar(t, "shadow-fang"), label: "worn" },
      { air: (c, t, V) => V.fangStrike(t, 1, 0.4), label: "the end" },
      {
        them: { hexed: true },
        air: (c, t, V) => V.stepScar(t, "augury-of-death"),
        label: "Augury, apart",
      },
    ]),
  ],
  captions: [
    "The cast: the same step, the same sprung scar. One shape for all three; only the tip differs.",
    "Worn: the tooth points out, away from the body. It does nothing for 10 s and the mark says exactly that: a blade not yet turned. No tether to where she stood: the frame does not keep the place, and telling a foe where she will be is more than the skill's text gives them.",
    "Any end, a strip included: the tooth turns and is driven in through the rim, a spark where it crosses, and the Deep Wound cue follows, the renderer's. She goes back by the same step the other way, cut beside the foe and shut at the old place. The return needs a hook (Gap 1); without it the foe's half still plays.",
    "Game zoom: the tooth out, the tooth in, and Augury of Death, whose steel point always faces in. Out and in are opposite sides of the cut, so waiting and fired cannot be mixed up.",
  ],
});

// 3. Dark Prison
rows.push({
  name: "Dark Prison (10e, 0.25 s, 30 s): she steps to the foe, who moves 33% slower for 5 s; one link",
  beats: [
    stepping({ k: 0.4, ids: ["dark-prison"], landing: 0.5 }),
    pair({ them: wearing("dark-prison"), air: moving(FOE, [1, 0]) }),
    pair({ them: wearing("dark-prison", {}, { k: 0.5 }) }),
    zoomRow([
      { them: { hexed: true }, air: (c, t, V) => V.stepScar(t, "dark-prison"), label: "worn" },
      {
        them: { hexed: true },
        air: (c, t, V) => V.stepScar(t, "enduring-toxin"),
        label: "Toxin, apart",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.stepScar(t, "mark-of-death"),
        label: "M. of Death, apart",
      },
    ]),
  ],
  captions: [
    "The cast: Shadow Prison's to the frame. The two are one skill at two strengths and look it.",
    "Worn: one link, no hairline. 33% slower is one, 66% is two.",
    "Cast from beside the foe, under three body radii off: the frame has no `step`, since she hardly moved, and the scar alone springs. Right as it is: there was no distance to cut through.",
    "Game zoom: the link beside the toxin's beads and Mark of Death's cross. The link has a hole and hangs off the middle; the beads are solid and trail off one end; the cross is one stroke.",
  ],
});

// 4. Signet of Toxic Shock
rows.push({
  name: "Signet of Toxic Shock (free, 1 s, 15 s): 82 damage to a poisoned foe, nothing to any other",
  beats: [
    pair({ air: castBar(ME, 0.6) + E.band(ME, FOE, 0.6) + POISONED }),
    pair({ air: E.shock(FOE, ME, CUE.poison, 0.45) + POISONED + float(FOE, "82", FLOAT_DAMAGE) }),
    pair({ air: E.band(ME, FOE, 1, { a: 0.5 }) }),
    zoomRow([
      { air: (c, t, V) => V.band(c, t, 0.6), label: "the cast" },
      { air: (c, t, V) => V.shock(t, c, CUE.poison, 0.45), label: "poisoned" },
      { label: "clean: nothing" },
    ]),
  ],
  captions: [
    "The cast, all four signets: the band closes on the dagger over the 1 s, the gold line growing with it. A foe who can interrupt sees the ring tighten.",
    "On a poisoned foe: the brand, and three beads of the poison forced out of it on charcoal tracks, back toward her. The green is the renderer's poison cue, the one colour here that is not steel's, and it is the thing being read. 300 ms.",
    "On a clean foe the message holds nothing past `skill-used`. The band is let go with the cast and nothing lands: F's rule, the missing brand is the miss. `emptyTarget` could draw it; a brand that did nothing would look like one that did.",
    "Game zoom: the ring at 6 px, the brand with its three green beads, and the clean foe.",
  ],
});

// 5. Signet of Shadows
rows.push({
  name: "Signet of Shadows (free, 1 s, 15 s): 29 damage, 51 more to a Blind foe",
  beats: [
    pair({ air: castBar(ME, 0.9) + E.band(ME, FOE, 0.9) }),
    pair({ air: E.shadows(FOE, ME) + float(FOE, "29", FLOAT_DAMAGE) }),
    pair({ air: E.shadows(FOE, ME, { blind: true }) + float(FOE, "80", FLOAT_DAMAGE) }),
    zoomRow([
      { air: (c, t, V) => V.shadows(t, c), label: "seeing" },
      { air: (c, t, V) => V.shadows(t, c, { blind: true }), label: "Blind" },
      { using: "both", air: (c, t, V) => V.dualGhost(t, c), label: "a dual, apart" },
    ]),
  ],
  captions: [
    "The cast: the band nearly shut. Nothing on the band says which signet; the brand does.",
    "The land: the brand, and two charcoal shadows struck from it back through the body, their edges lit. 29.",
    "On a Blind foe four shadows, longer, through to the far rim. The bonus is in the same damage event, so the hit itself does not tell; the foe's first condition does when it is Blind, and a list of them always would (Gap 3). 80.",
    "Game zoom: two, four, and the pair of shadows a dual leaves, which lie on the ground outside the body and carry no brand.",
  ],
});

// 6. Sadist's Signet
rows.push({
  name: "Sadist's Signet (free, 1 s, 8 s): she gains 34 Health for each condition on the foe",
  beats: [
    pair({
      air: castBar(ME, 0.6) + E.band(ME, FOE, 0.6) + POISONED + cue(FOE, CUE.crippled, S, 1),
    }),
    pair({
      air:
        E.sadist(ME, FOE, 0.35) +
        POISONED +
        cue(FOE, CUE.crippled, S, 1) +
        float(ME, "+68", FLOAT_HEAL),
    }),
    closeUp({ air: (c, t, V) => V.sadist(c, t, 0.55) }),
    zoomRow([
      { air: (c, t, V) => V.sadist(c, t, 0.3), label: "the gain" },
      { label: "no condition: nothing" },
      { air: (c, t, V) => V.drop(t, c), label: "a steal, apart" },
    ]),
  ],
  captions: [
    "The cast: the same band. Two conditions on the foe.",
    "The gain is hers and is drawn on her: the band's line turns wound red and three drops run into it. No thread to the foe and no brand on them: they lose nothing. The float is the renderer's.",
    "At 2.6x: drops from the foe's side, gone into the iron by 180 ms. Three always; the count is the float's to say.",
    "Game zoom: the gain; a clean foe or a full bar, where no `heal` is sent and nothing plays; and F's steal, whose drop hangs on the foe.",
  ],
});

// 7. Signet of Deadly Corruption
rows.push({
  name: "Signet of Deadly Corruption (free, 1 s, 12 s; melee): after a dual, 29 damage for each condition, at most 130",
  beats: [
    pair({ air: castBar(ME, 0.6) + E.band(ME, FOE, 0.6) + E.dualGhost(FOE, ME, { a: 0.0 }) }),
    pair({ air: E.corruption(FOE, ME) + POISONED + float(FOE, "58", FLOAT_DAMAGE) }),
    closeUp({ air: (c, t, V) => V.corruption(t, c) }),
    zoomRow([
      { air: (c, t, V) => V.corruption(t, c), label: "after a dual" },
      { label: "no dual: nothing" },
      { air: (c, t, V) => V.impale(t, c), label: "Impale, apart" },
    ]),
  ],
  captions: [
    "The cast: the same band, at arm's length. The dual's mark is the chain icon on the bar; nothing on the body until something reads it.",
    "The land: F's ghost of the dual under the brand, since a hit here proves the dual was there, and the stain run into the body from the brand in three veins. 58 for two conditions.",
    "At 2.6x: the ghost, the brand, the veins, dark red with a lit core. The Assassin's only red that runs inward: a steal's drop hangs, a wound's cue sits by the bar.",
    "Game zoom: the land; without the dual or without a condition nothing lands and nothing is drawn; Impale, which reads the same mark, is a blade standing in the ghost.",
  ],
});

// 8. Way of the Empty Palm
rows.push({
  name: "Way of the Empty Palm (5e, 0.25 s, 10 s; elite): 13 s of off-hands and duals that cost nothing and recharge 45% faster",
  beats: [
    pair({ me: { ring: true, over: E.emptyPalm(ME, { k: 0.6, a: 0.7 }) } }),
    pair({ me: { ring: true, over: E.emptyPalm(ME) } }),
    pair({
      using: "off",
      me: { ring: true, over: E.emptyPalm(ME, { lit: true }) },
      air: E.thrust(ME, FOE, "off", {}) + hitStar(ME, FOE),
    }),
    zoomRow([
      { me: { ring: true }, air: (c, t, V) => V.emptyPalm(c), label: "worn" },
      {
        using: "off",
        me: { ring: true },
        air: (c, t, V) => V.emptyPalm(c, { lit: true }),
        label: "an off-hand",
      },
      {
        using: "off",
        air: (c, t, V) => V.palmLand(c, t, { mark: "none" }),
        label: "a palm, apart",
      },
    ]),
  ],
  captions: [
    "The cast on herself: the hand rises at her right shoulder over 200 ms as the brass ring closes, the ring the renderer's.",
    "Worn: D's hand, half closed and still, 4.6 u out at the right shoulder, over the elite hairline. G's haste has the left shoulder, E's hones the lower right, the scars the bottom: this place was free.",
    "An off-hand or a dual in her hands: the hand opens whole and is lit while the attack is being made, then half closes. It reads her own cast (`castSkillId` and its chain role). A lead leaves it closed: a lead pays.",
    "Game zoom: worn, lit, and a palm landing on a foe, which is on them and gone in 300 ms. A hand at her shoulder is hers.",
  ],
});

// 9. Deadly Paradox
rows.push({
  name: "Deadly Paradox (15e, no cast, 10 s): her attack skills are disabled 10 s; for 13 s her other Assassin skills are 33% faster",
  beats: [
    pair({ me: { under: stance(ME), over: E.paradox(ME, FOE) } }),
    pair({
      me: { under: stance(ME), over: E.paradox(ME, FOE, { quick: true }) },
      air: castBar(ME, 0.7) + E.band(ME, FOE, 0.7),
    }),
    pair({ me: { under: stance(ME), over: E.paradox(ME, FOE, { bound: false }) } }),
    zoomRow([
      { air: (c, t, V) => stance(c, 1) + V.paradox(c, t), label: "bound" },
      { air: (c, t, V) => stance(c, 1) + V.paradox(c, t, { bound: false }), label: "after 10 s" },
      { air: (c) => stance(c, 1), label: "a plain stance" },
    ]),
  ],
  captions: [
    "Worn: the stance band is the renderer's; the mark is on the daggers, two turns of charcoal cord round each blade. For 10 s no attack skill can leave them, and a foe can see it. The bar's locks are the bar's own.",
    "While she casts an Assassin's skill the cord throws two lit streaks back off each hand: the faster cast, seen where the hands are.",
    "After 10 s the disable is over and the stance has 3 s left: the cord is loose, an end hanging off each grip. Both states are read from the status's own `startedAt`: 10 s is the skill's fixed number, and a recast renews both.",
    "Game zoom: bound, loosed, and a plain stance. The cords turn with her facing, as the daggers do.",
  ],
});

// 10. reads apart
rows.push({
  name: "Reads apart: the fourteen scars; steel's step and the Necromancer's; the mark says the hex, the step says how she came",
  beats: [
    tipGrid(SCAR_ORDER),
    scene({
      ground:
        E.left([56, 58], [156, 58], 0.35) +
        CORPSE.stepOut([56, 160], prng(3), 0.35) +
        CORPSE.stepIn([190, 160], prng(4), 0.35),
      actors: [
        her([190, 58], [250, 58], "none", { bar: false, over: E.shut([90, 58], [190, 58], 0.3) }),
        { x: 190, y: 160, team: C.friend, bar: false },
      ],
      air: ctext(125, 106, "steel's step", 8) + ctext(125, 210, "Consume Corpse", 8),
    }),
    threeUp([
      {
        them: { hexed: true },
        air: (c, t, V) => V.stepScar(t, "shadow-prison"),
        label: "Shadow Prison",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.stepScar(t, "scorpion-wire"),
        label: "Scorpion Wire",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.stepScar(t, "shadow-fang"),
        label: "Shadow Fang",
      },
    ]),
    scene({
      Z: 1,
      actors: [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => {
        const w = (i * Math.PI) / 4;
        const t = /** @type {Pt} */ ([36 + (i % 4) * 60, i < 4 ? 62 : 160]);
        const from = add(t, [Math.cos(w), Math.sin(w)], 80);
        const c = beside(from, t, 1);
        return [
          foe(t, { bar: true, hexed: true, over: E1.stepScar(t, "dark-prison") }),
          her(c, t, "none", { bar: false, over: E1.shut(from, c, 0.3) }, E1),
        ];
      }),
    }),
  ],
  captions: [
    "The fourteen at game zoom, H's three in capitals. Links have a hole; the tooth is the one tip that is wide, solid and points out; none of the three shares an outline with G's eleven.",
    "Two shadow steps that must not be mixed up. Steel: hard halves sheared along the way she went, steel on the cut. The Necromancer's: a soft shade letting go of smoke that rises, violet in it, tufts all round at the landing. Different edge, colour and direction.",
    "At 1.6x: links, wire, tooth. The wire is a line with a barb at its end; the links are two closed shapes.",
    "Eight sides to land on. She always ends on the side she came from, facing the foe, so the shells turn with her and the scar stays at the foe's bottom. Landing from below she stands on the foe's scars for that moment; the scar outlives it.",
  ],
});

// 11. the stack and the load
const RING_FOES = /** @type {Pt[]} */ ([
  [62, 50],
  [188, 50],
  [62, 160],
  [188, 160],
]);
rows.push({
  name: "The stack and the load: three steps to one foe, eight Assassins in one second, everything she can wear",
  beats: [
    (() => {
      const t = /** @type {Pt} */ ([125, 110]);
      const froms = /** @type {Pt[]} */ ([
        [22, 60],
        [228, 60],
        [212, 200],
      ]);
      const ids = allScarsOf(["shadow-prison", "shadow-fang", "dark-prison"]);
      return scene({
        Z: 1.6,
        ground: froms.map((p, i) => E16.left(p, t, 0.25 + 0.2 * i)).join(""),
        actors: [
          foe(t, { hexed: true, over: E16.allScars(t, ids) }),
          ...froms.map((p) => {
            const c = beside(p, t, 1.6);
            return her(c, t, "none", { bar: false, over: E16.shut(p, c, 0.3) }, E16);
          }),
        ],
      });
    })(),
    scene({
      Z: 1,
      ground: RING_FOES.flatMap((t) =>
        [-1, 1].map((sx) => E1.left([t[0] + sx * 46, t[1] + 34], t, 0.35)),
      ).join(""),
      actors: RING_FOES.flatMap((t) => [
        foe(t, { hexed: true, over: E1.allScars(t, ["shadow-prison", "dark-prison"]) }),
        ...[-1, 1].map((sx) => {
          const from = /** @type {Pt} */ ([t[0] + sx * 46, t[1] + 34]);
          const c = beside(from, t, 1);
          return her(c, t, "none", { bar: false, over: E1.shut(from, c, 0.35) }, E1);
        }),
      ]),
    }),
    closeUp({
      me: { ring: true },
      them: { hexed: true },
      air: (c, t, V) =>
        V.paradox(c, t) +
        V.wards(c, CRIT_WARDS.slice(0, 3), {}) +
        V.haste(c) +
        V.emptyPalm(c) +
        V.seep(t, { conditioned: true }) +
        V.allScars(t, ["enduring-toxin", "shadow-prison", "shadow-fang", "dark-prison"]),
    }),
    scene({
      actors: [
        her([70, 120], [170, 120], "none", {
          ring: true,
          under: stance([70, 120]),
          over:
            E.paradox([70, 120], [170, 120]) +
            E.emptyPalm([70, 120], { lit: true }) +
            E.shut([0, 120], [70, 120], 0),
        }),
        hexed([184, 120], ["shadow-prison", "shadow-fang"]),
      ],
      air: bands([70, 120]) + bands([184, 120]),
    }),
  ],
  captions: [
    "Three Assassins step to one foe: three cuts on the ground, three landings on three sides, three scars in slots 1 to 3. One Assassin casting all three steps once: from beside the foe she no longer moves, so only scars follow.",
    "Eight Assassins, four foes, one instant at game zoom: sixteen halves, sixteen shells, gone in 250 ms. Nothing crosses the field between the ends, so eight steps are eight pairs of small shapes and no web of lines.",
    "Everything at once, 2.6x: on her the bound daggers, three hones, the haste and the hand; on the foe the seep and four scars, the toxin's beads beside the two links. A fifth hex is worn and not drawn, G's rule.",
    "The bar line (#5883): the dashed r+8 and the bar's column. The hand's fingertips reach 17 u over her centre and the shells r+7.5 at their widest, both under 22; the scars, links and tooth hang below.",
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
/** The kit on a floor: a step landing with a Fang, a poisoned foe branded, her hand and cords. */
const kitOn = () => {
  const from = /** @type {Pt} */ ([28, 88]);
  const b = /** @type {Pt} */ ([146, 52]);
  const a = beside(from, b, 1.6);
  const c = /** @type {Pt} */ ([62, 176]);
  const d = /** @type {Pt} */ ([160, 160]);
  return scene({
    Z: 1.6,
    ground: E16.left(from, a, 0.3),
    actors: [
      her(a, b, "none", { bar: false, over: E16.shut(from, a, 0.3) }, E16),
      foe(b, { bar: false, hexed: true, over: E16.allScars(b, ["shadow-prison", "shadow-fang"]) }),
      her(c, d, "none", { bar: false, over: E16.paradox(c, d) + E16.emptyPalm(c) }, E16),
      foe(d, { bar: false }),
    ],
    air: E16.shock(d, c, CUE.poison, 0.45),
  });
};
extraRow(
  rows.length,
  "Floors: a step with two scars, her hand and cords, a brand with its poison, on the four shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: charcoal on cream is the strongest the step ever reads. The steel on the cut is lost against the floor and not needed.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the charcoal carries everything; the grey rim is the sand's own tone and drops out, as on G.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the charcoal sinks and the grey rim draws the halves, the shells and the links; the steel on the cut is the brightest line on the ground.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest: the step is its rim and its two steel lines, which is still a shape cut in two. The link's hole and the tooth's steel tip hold.`,
      HALL,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: the step as two stills, the scar whole at once, the end and the brands held",
  [
    [
      stepping({ k: 0.12, ids: ["shadow-prison"] }),
      "The step: the cut shadow and the shut shells each held as one still for the 250 ms, then gone; no slip, no closing. The scar is whole at the same instant, no delay.",
      STUDY,
    ],
    [
      pair({ them: { over: E.fangStrike(FOE, 1, 0.4) }, air: cue(FOE, CUE.deepWound) }),
      "Shadow Fang's end: the tooth already in, the spark at the rim, one still for 300 ms.",
      STUDY,
    ],
    [
      pair({ air: castBar(ME, 0.5) + E.band(ME, FOE, 1) }),
      "The cast of a signet: the band shut from the start with its whole line, no ring closing. The cast bar tells the time. The brands, the beads and the drops are held as single stills.",
      STUDY,
    ],
    [
      pair({
        using: "off",
        me: {
          ring: true,
          under: stance(ME),
          over: E.paradox(ME, FOE) + E.emptyPalm(ME, { lit: true }),
        },
      }),
      "The hand open or half closed and the cords tight or loose are states and stay, changed at once. The streaks of the faster cast are motion and are not drawn.",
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
    "#5273 Assassin slice, board H: Deadly Arts, the shadow step, three scars, the signets and her own two",
    15,
    "#e6edf3",
  ) +
  text(
    LEFT,
    44,
    `${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, three-ups 1.6x, game 1 px/unit. H1: rows 1 to 3; H2: rows 4 to 7; H3: rows 8, 9. Halo, floats, cues, pose, bars: the renderer's`,
    10,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 58, h, 9, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 30,
    `charcoal ${SHADOW.cast} rimmed in motion grey ${STEEL.motion} · steel edge ${STEEL.edge} on every cut · iron ${STEEL.iron} and gold ${STEEL.gold} on the signet · wound ${STEEL.wound} · poison cue ${CUE.poison} · hairline ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 17,
    `borrowed: G's scar, slots and haste · E's hones and halo · D's hand · F's palm, ghost and impale · step 250 ms · band r 9 to 3.5 u · brand r 3.6 u`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-steps-study", svg, W);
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
