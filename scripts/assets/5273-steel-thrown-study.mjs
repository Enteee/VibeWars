// Study board for #5953: the Assassin's Deadly Arts, board F, the thrown
// daggers and the palms (Dancing Daggers, Disrupting Dagger, Crippling
// Dagger, Iron Palm, Mantis Touch, Expunge Enchantments, Vampiric Assault,
// Impale, Entangling Asp). It sits on boards A, B and D (the thrust, the
// opening and the answer, the dual, the palm), whose pieces it takes
// unchanged; it adds, through `steel-thrown-vocab.mjs`, the thrown blade
// and its shadow smear, the stick, the palm's cases, the drop, the impale
// and the asp. Row 0 is the family language, rows 1-3 the three thrown
// spells (slice F1), rows 4-6 the palms and 7-9 the chain readers (slice
// F2), then the reads apart, the stack, the floors and reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/assassin.ts (`atTwelve` is the rank
// 12 value, `scaling.ts`):
//
//   skill                  cost  cast    recharge  range          rank 12
//   Dancing Daggers        5e    1 s     5 s       half (210)     3 shots, 29 earth each; each landing places a lead
//   Disrupting Dagger      5e    0.25 s  10 s      half           30 earth; interrupts a skill
//   Crippling Dagger       5e    1 s     5 s       half           51 earth; Crippled 12.6 s if the foe was moving
//   Iron Palm              5e    0.75 s  20 s      touch (40)     41; knockdown 2 s if hexed or conditioned; places a lead
//   Mantis Touch           5e    0.75 s  10 s      melee (40)     Crippled 17 s; places an off-hand (no touch flag)
//   Expunge Enchantments   10e   0.75 s  30 s      touch          strips 1; her other skills disabled 4.8 s, +1 strip per skill
//   Vampiric Assault       5e    0 s     8 s       melee, daggers dual after an off-hand, 2 blows, steals 34 each
//   Impale                 5e    1 s     15 s      melee          85 earth and Deep Wound 17 s, only on a dual mark
//   Entangling Asp         10e   1 s     20 s      melee          knockdown 2 s and Poison 17 s, only on a lead
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelThrownVocab } from "./steel-thrown-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelThrownVocab>} Vocab */
/** @typedef {"chest" | "low" | "across"} Stick */

const S = 2;
const PW = 250;
const PH = 220;
const E = steelThrownVocab(S);
const E26 = steelThrownVocab(2.6);
const E16 = steelThrownVocab(1.6);
const E1 = steelThrownVocab(1);
const { BODY, STEEL, SHADOW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = E;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_EARTH = "#c9a66b";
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
  const V = steelThrownVocab(Z);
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
const FAR = /** @type {Pt} */ ([196, 114]);
/** An ally 39 u due south of a body at `c`. @param {Pt} c */
const south = (c) => /** @type {Pt} */ ([c[0], c[1] + 39 * S]);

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
/** The renderer's interrupt cue: the cast bar cut by a red cross. @param {Pt} c */
const interruptCue = (c, Z = S) => {
  const top = c[1] + BODY * Z + 7.5 * Z;
  return (
    castBar(c, 0.6, Z, "#6b7280") +
    `<path d="M${f(c[0] - 4 * Z)} ${f(top - 4 * Z)} l${f(8 * Z)} ${f(8 * Z)} m0 ${f(-8 * Z)} l${f(-8 * Z)} ${f(8 * Z)}" stroke="${CUE.interrupt}" stroke-width="${f(1.6 * Z)}" fill="none"/>`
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
    `<path d="M${f(x0)} ${f(lineY - u(90))} V${f(lineY)} H${f(x1)} V${f(lineY - u(90))}" fill="#ffb3b3" fill-opacity="0.07" stroke="#ffb3b3" stroke-width="0.8" stroke-opacity="0.8"/>`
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
/** Art at an opacity, a still of an earlier beat. */
const faded = (/** @type {string} */ s, a = 0.4) => `<g opacity="${f(a)}">${s}</g>`;

// ---- the renderer's pieces that stay under F -----------------------------------------------
/** The renderer's gold star at a hit's near side. @param {Pt} c @param {Pt} t */
const hitStar = (c, t, V = E) => {
  const Z = V.u(1);
  const p = add(V.chest(t, c), dir(t, c), Z * 2);
  return V.star(p, Z * 2.6, STEEL.gold);
};
/** The renderer's brass motes off stripped enchantments. @param {Pt} t @param {number} n */
const stripMotes = (t, n, Z = S) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const p = add(t, [i % 2 === 0 ? -1 : 1, 0], (13 + i * 2) * Z);
    return `<circle cx="${f(p[0])}" cy="${f(p[1] - (10 + i * 5) * Z * 0.5)}" r="${f(1.5 * Z)}" fill="${STEEL.enchantBrass}" fill-opacity="0.9"/>`;
  }).join("");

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

// ---- the band measurements ------------------------------------------------------------
// Where a stick stands is A's landing, turned clear of a neighbour's bar band
// in 0.1 rad steps; the brow place for an interrupt is not turned and is
// covered when a neighbour's column is over it. Measured over 360 bearings
// with one neighbour at 39 u from the foe: how often the chest landing turns,
// how often it finds no clear place, and how often the brow is covered.
const MEASURE = (() => {
  const t = FOE;
  const c = ME;
  let turned = 0;
  let lost = 0;
  let browLost = 0;
  let footLost = 0;
  for (let d = 0; d < 360; d++) {
    const a = (d / 180) * Math.PI;
    const nb = /** @type {Pt} */ ([t[0] + Math.cos(a) * 39 * S, t[1] + Math.sin(a) * 39 * S]);
    const L = E.landing(t, c, "main", [nb]);
    if (!L.clear) lost++;
    else if (L.turned !== 0) turned++;
    if (!E.stickPlace(t, c, "across", [nb]).clear) browLost++;
    if (E.inBand(E.stickPlace(t, c, "low", [nb]).tip, nb, E.u(2))) footLost++;
  }
  return { turned, lost, browLost, footLost };
})();
console.log(
  `with one neighbour over 360 bearings at 39 u: the chest landing turns on ${String(MEASURE.turned)}, finds no clear place on ${String(MEASURE.lost)}; the brow place is covered on ${String(MEASURE.browLost)}, the foot place on ${String(MEASURE.footLost)}`,
);

// ---- the rows ------------------------------------------------------------------------
/** @type {Array<{ name: string, beats: string[], captions: string[] }>} */
const rows = [];

/** @typedef {[string, (c: Pt, t: Pt, V: Vocab) => string, "main" | "off" | "both" | "none"]} Still */
/** The nine, one still each, for the reads-apart grid. @type {Still[]} */
const NINE = [
  ["dancing", (c, t, V) => V.fan(c, t, 0.5), "main"],
  ["disrupt", (c, t, V) => V.stick(t, c, { where: "across" }), "main"],
  ["cripple", (c, t, V) => V.stick(t, c, { where: "low" }), "main"],
  ["iron palm", (c, t, V) => V.palmLand(c, t, { mark: "lead" }), "off"],
  ["mantis", (c, t, V) => V.palmLand(c, t, { mark: "off-hand" }), "off"],
  ["expunge", (c, t, V) => V.palmLand(c, t, { open: 0.15 }), "off"],
  ["vampiric", (c, t, V) => V.dualLand(c, t, { count: 2 }) + V.drop(t, c), "both"],
  ["impale", (c, t, V) => V.impale(t, c), "main"],
  ["asp", (c, t, V) => V.asp(t, c), "none"],
];
/** One chain in four stills. @type {Still[]} */
const CHAIN = [
  [
    "1 Dancing Daggers: the notch",
    (c, t, V) =>
      V.opening(t, c, {}) + [-1, 1, 0].map((lane) => V.stick(t, c, { lane, k: 0.3 })).join(""),
    "main",
  ],
  ["2 Iron Palm: the hand, the notch", (c, t, V) => V.palmLand(c, t, { mark: "lead" }), "off"],
  [
    "3 Vampiric Assault: the drop",
    (c, t, V) => V.dualLand(c, t, { count: 2 }) + V.drop(t, c),
    "both",
  ],
  ["4 Impale: the ghost, the blade", (c, t, V) => V.impale(t, c), "main"],
];
/**
 * A grid of stills at game zoom, `cols` wide, each a labelled pair.
 * @param {Still[]} list @param {number} cols @param {number} dx @param {number} dy
 * @param {number} x0 @param {number} y0 @param {number} tx @param {number} ty @param {number} ly
 */
const stills = (list, cols, dx, dy, x0, y0, tx, ty, ly) => {
  const at = (/** @type {number} */ i) => {
    const c = /** @type {Pt} */ ([x0 + (i % cols) * dx, y0 + Math.floor(i / cols) * dy]);
    const t = /** @type {Pt} */ ([c[0] + tx, c[1] + ty]);
    return { c, t };
  };
  return scene({
    Z: 1,
    actors: list.flatMap((e, i) => {
      const { c, t } = at(i);
      return [her(c, t, e[2], { bar: true }, E1), foe(t, { bar: true })];
    }),
    air: list
      .map((e, i) => {
        const { c, t } = at(i);
        return e[1](c, t, E1) + ctext(c[0] + tx / 2, c[1] + ly, e[0], 7.5);
      })
      .join(""),
  });
};

// 0. family language
rows.push({
  name: "Family language: the thrown blade and its shadow smear, the stick and its three places, the palm's three cases, the three readers",
  beats: [
    closeUp({
      using: "main",
      far: true,
      air: (c, t, V) =>
        V.thrown(c, t, 0.55) +
        ctext(118, 196, "the thrown blade, 2.6x: the smear and the floor shadow", 8),
    }),
    threeUp([
      { air: (c, t, V) => V.stick(t, c) + hitStar(c, t, V), label: "a hit: the chest" },
      {
        air: (c, t, V) =>
          V.stick(t, c, { where: "low" }) + hitStar(c, t, V) + cue(t, CUE.crippled, 1.6),
        label: "crippled: the foot line",
      },
      {
        air: (c, t, V) =>
          V.stick(t, c, { where: "across" }) + hitStar(c, t, V) + interruptCue(t, 1.6),
        label: "interrupted: the brow",
      },
    ]),
    threeUp([
      { using: "off", air: (c, t, V) => V.palmLand(c, t, { mark: "lead" }), label: "on the notch" },
      {
        using: "off",
        air: (c, t, V) => V.palmLand(c, t, { mark: "off-hand" }),
        label: "on the latch",
      },
      {
        using: "off",
        air: (c, t, V) => V.palmLand(c, t, { open: 0.15 }),
        label: "the grasp, nothing under",
      },
    ]),
    threeUp([
      {
        using: "both",
        air: (c, t, V) => V.dualLand(c, t, { count: 2 }) + V.drop(t, c),
        label: "the drop",
      },
      { using: "main", air: (c, t, V) => V.impale(t, c), label: "the impale" },
      { air: (c, t, V) => V.asp(t, c), label: "the asp" },
    ]),
  ],
  captions: [
    "The thrown blade: A's 9 u dagger point-first in the air, the shadow accent as its smear (charcoal, A's edge as rim, 14 u, no gold spine) and A's squashed shadow on the floor under it. Steel's third flight beside the javelin and the arrow: shorter, darker, its trail charcoal where theirs is gold or fletched.",
    "The stick: where a thrown blade landed it stands out of the foe, a third buried, for the hit's 300 ms, then gone. Its place says the step: at A's chest landing for a hit; at the foot line when the landing crippled; laid level at the brow when it interrupted. The star and the cues are the renderer's.",
    "The palm: D's open hand, the mark under it says the step (D's decision 7). Iron Palm's on A's notch, Mantis Touch's on A's latch, Expunge Enchantments' closed to a grasp with nothing under it: the hand that takes. No hairline (none is elite), no far-side charcoal (D's critical).",
    "The three readers of a chain. The drop: a wound-red bead under the dual's star, the steal (Vampiric Assault). The impale: the blade driven straight down into the dual's landing, the dual's two shadows faint under it as the mark it reads. The asp: a charcoal coil out of A's notch and round the near rim, a steel head.",
  ],
});

// 1. Dancing Daggers
rows.push({
  name: "Dancing Daggers (5e, 1 s, 5 s; half range): three shots at 1.5x spell speed, 29 earth each; each landing places a lead",
  beats: [
    pair({
      far: true,
      using: "main",
      air: castBar(ME, 1) + E.fan(ME, FAR, 0.12, { bodies: [ME] }),
    }),
    pair({ far: true, using: "main", air: E.fan(ME, FAR, 0.55) }),
    pair({
      far: true,
      using: "main",
      air:
        E.opening(FAR, ME, {}) +
        [-1, 1, 0].map((lane) => E.stick(FAR, ME, { lane, k: 0.3 })).join("") +
        float(FAR, "29", FLOAT_EARTH) +
        float(FAR, "29", FLOAT_EARTH, S, -9 * S) +
        float(FAR, "29", FLOAT_EARTH, S, -18 * S),
    }),
    zoomRow([
      { using: "main", air: (c, t, V) => V.fan(c, t, 0.5), label: "three in the air" },
      {
        using: "main",
        air: (c, t, V) =>
          V.opening(t, c, {}) + [-1, 1, 0].map((lane) => V.stick(t, c, { lane, k: 0.3 })).join(""),
        label: "three land: the notch",
      },
      {
        using: "main",
        air: (c, t, V) =>
          V.opening(t, c, {}) +
          [-1, 1].map((lane) => V.stick(t, c, { lane, k: 0.3 })).join("") +
          float(t, "dodged", FLOAT_INFO, 1),
        label: "two land, one dodged",
      },
    ]),
  ],
  captions: [
    "The cast ends and the three leave her hand together: `shots: 3` launches three projectiles in one tick on one line (`simulation.ts:9045`), each its own flight and dodge. The fan is the art's: lane -1, 0, 1 from the shot's `seed` mod 3, 2.4 u apart and 0.16 rad turned at mid-flight, together at the hand and at the entry.",
    "Mid-flight at 66 u (the real half range is 210 u): three blades, three smears, three floor shadows. Nothing is drawn on the foe while they fly: the flight promises nothing, since each can be dodged alone. Keyed on `skillId` (the spell shot path, `projectiles.ts:86`), not `attackSkillId`; the art paints in place of the sprite.",
    "The three land in one tick: three messages under the skill's id, three impacts, each a stick on its lane at the chest landing, and A's opening (the star and the notch) from each, at the one place all three land, so it reads once. Three earth floats are the renderer's. The notch is A's exactly: placed from range, it is the same cut (decision 5).",
    "Game zoom, 1 px/unit. Three blades in a fan read as one cast; three sticks on the foe read as a count. A dodged shot is a missing stick: two land, the lead is still placed (either landing marks). Each stick is 9 px; the lanes keep them 2 px apart at the entry.",
  ],
});

// 2. Disrupting Dagger
rows.push({
  name: "Disrupting Dagger (5e, 0.25 s, 10 s; half range): 30 earth; interrupts a skill; the stick across the brow when it did",
  beats: [
    pair({ far: true, using: "main", air: E.thrown(ME, FAR, 0.5) }),
    pair({
      far: true,
      using: "main",
      air: E.stick(FAR, ME, { k: 0.3 }) + hitStar(ME, FAR) + float(FAR, "30", FLOAT_EARTH),
    }),
    pair({
      far: true,
      using: "main",
      air:
        E.stick(FAR, ME, { where: "across", k: 0.3 }) +
        hitStar(ME, FAR) +
        interruptCue(FAR) +
        float(FAR, "30", FLOAT_EARTH) +
        float(FAR, "Interrupted", FLOAT_INFO, S, -9 * S),
    }),
    zoomRow([
      { using: "main", air: (c, t, V) => V.thrown(c, t, 0.5), label: "one in the air" },
      {
        using: "main",
        air: (c, t, V) => V.stick(t, c, { k: 0.3 }) + hitStar(c, t, V),
        label: "a plain hit",
      },
      {
        using: "main",
        air: (c, t, V) =>
          V.stick(t, c, { where: "across", k: 0.3 }) + hitStar(c, t, V) + interruptCue(t, 1),
        label: "interrupted: across the brow",
      },
    ]),
  ],
  captions: [
    'One blade, the same flight as Dancing Daggers\' middle lane, after a 0.25 s cast. Nothing says "interrupt" in the air: whether the foe is mid-skill when it lands is not known at launch, and a flight promises no conditional (the Paragon rule, `5273-steel-throws-study.md`).',
    "The foe was not casting: a plain hit. The stick at the chest landing, the renderer's star and earth float. `interrupted` is false on the hit (`skill-signatures.ts:351`); F draws the hit it would draw for any thrown blade.",
    "The foe was mid-skill: `interrupted` is true. The stick is laid level at the brow, r-4 up and r-7 in from the caster's side, point into the foe: the blade across the word. The renderer's interrupt cue (the cut cast bar and its float) stays; the stick is the thing a player sees from across the arena.",
    "Game zoom: the flight, the plain hit and the interrupt. The level stick high on the body against the angled stick at its middle: two places, 5 px apart, and the level one sits under the bar where a cast bar's cut already draws the eye.",
  ],
});

// 3. Crippling Dagger
rows.push({
  name: "Crippling Dagger (5e, 1 s, 5 s; half range): 51 earth; Crippled 12.6 s if the foe was moving; the stick at the foot line when it did",
  beats: [
    pair({
      far: true,
      using: "main",
      air: E.thrown(ME, FAR, 0.5),
      them: { over: moving(FAR, [1, 0]) },
    }),
    pair({
      far: true,
      using: "main",
      air: E.stick(FAR, ME, { k: 0.3 }) + hitStar(ME, FAR) + float(FAR, "51", FLOAT_EARTH),
    }),
    pair({
      far: true,
      using: "main",
      them: { over: moving(FAR, [1, 0]) },
      air:
        E.stick(FAR, ME, { where: "low", k: 0.3 }) +
        hitStar(ME, FAR) +
        cue(FAR, CUE.crippled) +
        float(FAR, "51", FLOAT_EARTH) +
        float(FAR, "Crippled", CUE.crippled, S, -9 * S),
    }),
    zoomRow([
      {
        using: "main",
        air: (c, t, V) => V.thrown(c, t, 0.5) + moving(t, [1, 0], 1),
        label: "in the air, foe moving",
      },
      {
        using: "main",
        air: (c, t, V) => V.stick(t, c, { k: 0.3 }) + hitStar(c, t, V),
        label: "it stood: a hit",
      },
      {
        using: "main",
        air: (c, t, V) =>
          V.stick(t, c, { where: "low", k: 0.3 }) + hitStar(c, t, V) + cue(t, CUE.crippled, 1),
        label: "it moved: crippled",
      },
    ]),
  ],
  captions: [
    "The foe is moving as the blade flies (the grey ticks are the renderer's stand-in). The flight is the plain thrown blade: whether the foe is still moving when it lands is decided at landing, so the air shows no promise of a cripple.",
    "It stood still: a hit. The stick at the chest, the star, the float. `applied` is empty (`:330`); F draws nothing more. The player who dodged the condition by stopping sees the plain stick and knows.",
    "It was moving: `applied` holds `crippled`. The stick goes to the foot line, r-2 down on the caster's side, the blade angled into the foot: a hamstring. The Crippled cue and its float are the renderer's. One shape, one place lower: the step read at a glance.",
    "Game zoom: the low stick against the chest stick, 10 px apart on a 28 px body. The foot line is low on the body, so an ally standing south of the foe covers it with its column as it covers the chest; the count is in § The stack.",
  ],
});

// 4. Iron Palm
rows.push({
  name: "Iron Palm (5e, 0.75 s, 20 s; touch): 41 damage; knockdown 2 s if the foe is hexed or conditioned; the palm on A's notch, the shove when it knocked",
  beats: [
    pair({ using: "off", air: castBar(ME, 0.6) + E.palmHeld(ME, FOE, 0.6) }),
    pair({
      using: "off",
      air: E.palmLand(ME, FOE, { mark: "lead" }) + float(FOE, "41", FLOAT_DAMAGE),
    }),
    pair({
      using: "off",
      them: { hexed: true, down: true },
      air:
        E.palmLand(ME, FOE, { mark: "lead", knocked: true }) +
        float(FOE, "41", FLOAT_DAMAGE) +
        float(FOE, "Knocked down", FLOAT_INFO, S, -9 * S),
    }),
    zoomRow([
      {
        using: "off",
        air: (c, t, V) => V.palmHeld(c, t, 0.6) + castBar(c, 0.6, 1),
        label: "the cast: the hand back",
      },
      {
        using: "off",
        air: (c, t, V) => V.palmLand(c, t, { mark: "lead" }),
        label: "the land: on the notch",
      },
      {
        using: "off",
        them: { hexed: true, down: true },
        air: (c, t, V) => V.palmLand(c, t, { mark: "lead", knocked: true }),
        label: "hexed: knocked, the shove",
      },
    ]),
  ],
  captions: [
    "The cast: D's hand drawn back at the off hand for 0.75 s, the cast bar the renderer's. A touch skill at 40 u: the same reach as a thrust, no attack, so it is never blocked and never dodged (`attack` undefined, no projectile); only a \"can't touch\" status fails it.",
    'The land on a clean foe: the palm laid over A\'s opening, the star and the notch, since Iron Palm places a lead (`:954`): the hand says "a hand", the notch says "the step". `knocked` is false; the damage float is the renderer\'s, typeless.',
    "The foe wore a hex or a condition: `knocked` is true (`:344`). The shove: two charcoal strokes from her side into the palm, the shadow accent as motion, and the foe in the renderer's lying pose for 2 s. The notch is still under the hand: the lead is placed either way.",
    "Game zoom: the hand held, the hand on the notch, the hand with the shove over a fallen foe. The open hand is 6 px across at 1 px/unit and reads as a hand beside a 9 px blade because it is wide where the blade is long.",
  ],
});

// 5. Mantis Touch
rows.push({
  name: "Mantis Touch (5e, 0.75 s, 10 s; melee range, no touch flag): Crippled 17 s; the palm on A's latch, since it places an off-hand",
  beats: [
    pair({ using: "off", air: castBar(ME, 0.6) + E.palmHeld(ME, FOE, 0.6) }),
    pair({
      using: "off",
      air:
        E.palmLand(ME, FOE, { mark: "off-hand" }) +
        cue(FOE, CUE.crippled) +
        float(FOE, "Crippled", CUE.crippled),
    }),
    closeUp({
      using: "off",
      air: (c, t, V) =>
        V.palmLand(c, t, { mark: "off-hand" }) +
        ctext(118, 196, "the latch under the hand, 2.6x", 8),
    }),
    zoomRow([
      {
        using: "off",
        air: (c, t, V) => V.palmHeld(c, t, 0.6) + castBar(c, 0.6, 1),
        label: "the cast",
      },
      {
        using: "off",
        air: (c, t, V) => V.palmLand(c, t, { mark: "off-hand" }) + cue(t, CUE.crippled, 1),
        label: "the land: on the latch",
      },
      {
        using: "off",
        air: (c, t, V) => V.palmLand(c, t, { mark: "lead" }),
        label: "beside Iron Palm's notch",
      },
    ]),
  ],
  captions: [
    "The same cast as Iron Palm: the hand back, 0.75 s. The catalog models GW1's touch skill as a plain melee-range skill (`:1478`, no `touch` flag): the same 40 u, the same \"never blocked\"; only the Expertise discount and the can't-touch failure differ, and neither is drawn. The gap is named, not fixed.",
    "The land: the palm over A's answer, the notch with the steel latch across its mouth, since Mantis Touch places an off-hand (`:1501`). No damage: the one float is the renderer's Crippled. The latch is why a Mantis is not an Iron Palm at a glance.",
    "2.6x: the hand over the latch. The latch is 8.4 u and the palm 5.8 u, so the latch's ends show either side of the hand; the notch's lit lips show under its heel. Nothing of the hand is redrawn for it: D's palm, A's answer, laid in that order.",
    "Game zoom: the cast, the land, and Iron Palm's beside it. On the notch or on the latch: the 8 px latch is the difference at 1 px/unit, as it is between A's lead and off-hand thrusts.",
  ],
});

// 6. Expunge Enchantments
rows.push({
  name: "Expunge Enchantments (10e, 0.75 s, 30 s; touch): strips one enchantment; her other skills disabled 4.8 s, one more strip per skill disabled",
  beats: [
    pair({ using: "off", them: { ring: true }, air: castBar(ME, 0.6) + E.palmHeld(ME, FOE, 0.4) }),
    pair({ using: "off", air: E.palmLand(ME, FOE, { open: 0.15 }) + stripMotes(FOE, 1) }),
    pair({ using: "off", air: E.palmLand(ME, FOE, { open: 0.15 }) + stripMotes(FOE, 3) }),
    zoomRow([
      {
        using: "off",
        them: { ring: true },
        air: (c, t, V) => V.palmHeld(c, t, 0.4) + castBar(c, 0.6, 1),
        label: "the cast, the foe enchanted",
      },
      {
        using: "off",
        air: (c, t, V) => V.palmLand(c, t, { open: 0.15 }) + stripMotes(t, 1, 1),
        label: "the grasp: one taken",
      },
      {
        using: "off",
        air: (c, t, V) => V.palmLand(c, t, { open: 0.15 }) + stripMotes(t, 3, 1),
        label: "three taken",
      },
    ]),
  ],
  captions: [
    "The cast at an enchanted foe (the brass ring is the renderer's): the hand back and half closed, the cast bar. Nothing of the strip is promised: `removedEnchantments` is read at the hit.",
    "The land: the grasp, D's hand at `open` 0.15, closed over nothing. No notch, no latch: Expunge places no mark, and the hand that takes is the one palm with nothing under it. The brass motes off the stripped enchantment are the renderer's (#5436); F adds no mote.",
    "Her other skills are disabled 4.8 s and each disabled skill strips one more: three here. The same grasp; the motes count, as the renderer draws them. Her own disable reaches no frame field (`skill-disabled` goes to the bar's locks only, `combat-feedback.ts:772`): nothing on her body, by the wire, not by choice.",
    "Game zoom: the cast, one taken, three taken. The grasp at 1 px/unit is a 5 px knot against the 6 px open hand; it reads as \"closed\" beside Iron Palm's and Mantis Touch's open hands in the same chain.",
  ],
});

// 7. Vampiric Assault
rows.push({
  name: "Vampiric Assault (5e, 0 s, 8 s; dagger dual after an off-hand): two blows, each steals 34; B's dual whole, the drop under its star",
  beats: [
    pair({
      using: "both",
      air:
        E.dualLand(ME, FOE, { count: 2 }) +
        E.drop(FOE, ME) +
        float(FOE, "16", FLOAT_DAMAGE, S, 8 * S) +
        float(FOE, "34", FLOAT_DAMAGE) +
        float(FOE, "10", FLOAT_DAMAGE, S, -8 * S) +
        float(FOE, "34", FLOAT_DAMAGE, S, -16 * S) +
        float(ME, "+68", FLOAT_HEAL),
    }),
    pair({
      using: "both",
      air:
        E.dualLand(ME, FOE, { count: 1 }) +
        E.drop(FOE, ME) +
        float(FOE, "16", FLOAT_DAMAGE) +
        float(FOE, "34", FLOAT_DAMAGE, S, -9 * S) +
        float(ME, "+34", FLOAT_HEAL),
    }),
    pair({
      using: "both",
      air: E.dualLand(ME, FOE, { count: 1, k: 0.2 }) + float(FOE, "Blocked", FLOAT_INFO),
    }),
    zoomRow([
      {
        using: "both",
        air: (c, t, V) => V.dualLand(c, t, { count: 2 }) + V.drop(t, c),
        label: "both blows: the drop",
      },
      {
        using: "both",
        air: (c, t, V) => V.dualLand(c, t, { count: 2 }),
        label: "B's dual, no drop",
      },
      {
        using: "both",
        air: (c, t, V) =>
          V.dualLand(c, t, { count: 1, k: 0.2 }) + float(t, "Blocked", FLOAT_INFO, 1),
        label: "blocked: nothing of F's",
      },
    ]),
  ],
  captions: [
    "Both blows land: B's dual whole, both thrusts at A's landing, the star and B's second star by count. F adds the drop: a 2.4 u wound-red bead under the star, the steal. Each blow's own damage float, its 34 and her green gain are the renderer's: `life-stolen` is one more count in the hit's `damage` (`combat-feedback.ts:395`).",
    "One blow lands (a double strike is two rolls): one star, one drop. The drop is not counted: one bead whether one or two blows stole; the stars are the count, on F's own threshold, since a landed vampiric blow is two damage events (its damage, its steal) and B's two-is-both would star one blow twice. The bead is what tells this dual from Critical Strike's at the landing.",
    "Blocked: the renderer's float, B's dual at its first frame and nothing of F's. The art is keyed on the attack's own message, `assassin.vampiric-assault`; a blocked attack sends `attack-blocked` and no hit, and the drop needs a hit.",
    'Game zoom: the dual with the drop, B\'s dual bare beside it, and the block. The bead is 2 px at 1 px/unit, red where everything else at the landing is gold and steel: enough to say "drank" without reading a number.',
  ],
});

// 8. Impale
rows.push({
  name: "Impale (5e, 1 s, 15 s; melee): 85 earth and Deep Wound 17 s, only on a dual mark; the first drawn reader of a dual",
  beats: [
    pair({ using: "main", air: castBar(ME, 1) + E.impale(FOE, ME) }),
    pair({
      using: "main",
      air:
        E.impale(FOE, ME) +
        hitStar(ME, FOE) +
        cue(FOE, CUE.deepWound) +
        float(FOE, "85", FLOAT_EARTH) +
        float(FOE, "Deep Wound", CUE.deepWound, S, -9 * S),
    }),
    pair({
      using: "none",
      air: castBar(ME, 1) + ctext(FOE[0] + 18, FOE[1] + 44, "no dual mark: nothing", 8),
    }),
    zoomRow([
      {
        using: "main",
        air: (c, t, V) => V.impale(t, c),
        label: "the dual's ghost, the blade down",
      },
      {
        using: "main",
        air: (c, t, V) => V.impale(t, c) + hitStar(c, t, V) + cue(t, CUE.deepWound, 1),
        label: "impaled: deep wound",
      },
      {
        using: "none",
        air: (c, t, V) => V.dualLand(c, t, { count: 2 }) + faded(V.impale(t, c), 0.5),
        label: "after Vampiric Assault",
      },
    ]),
  ],
  captions: [
    "The cast ends on a foe that carries her dual mark: the dual's ghost appears, B's two shadows faint at the landing, the mark no board drew until something read it (B's § Out of scope hands it here). The blade comes straight down into it, point first. Impale is a skill, not an attack: no thrust, no block.",
    "Impaled: the blade stands its length out of the foe at the landing, point down, for the strike's 300 ms; the ghost holds under it, since Impale reads the mark and leaves it (`assassin.ts:2214`), and both go at the end. The star, the earth float, the Deep Wound cue are the renderer's. Chain marks last 15 s (`chain.ts:18`), so the ghost may appear seconds after the dual.",
    "No dual mark: the skill is paid and recharges and does nothing (`:2218` gates the damage and the wound). No hit, no message with a hit, so the strike reaches no impact art: F draws nothing, by the wire.",
    "Game zoom: the ghost and the falling blade, the impale with the wound, and the chain: Vampiric Assault's dual, then Impale's blade standing where the dual landed. The vertical blade is the one upright steel on any Assassin board.",
  ],
});

// 9. Entangling Asp
rows.push({
  name: "Entangling Asp (10e, 1 s, 20 s; melee): knockdown 2 s and Poison 17 s, only on a lead; the asp out of A's notch",
  beats: [
    pair({ air: castBar(ME, 1) + E.asp(FOE, ME, { k: 0.2 }) }),
    pair({
      air:
        E.asp(FOE, ME, { k: 1 }) +
        hitStar(ME, FOE) +
        cue(FOE, CUE.poison) +
        float(FOE, "Poisoned", CUE.poison) +
        float(FOE, "Knocked down", FLOAT_INFO, S, -9 * S),
    }),
    pair({ them: { down: true }, air: E.asp(FOE, ME, { k: 1, a: 0.7 }) + cue(FOE, CUE.poison) }),
    zoomRow([
      { air: (c, t, V) => V.asp(t, c, { k: 0.3 }), label: "out of the notch" },
      {
        air: (c, t, V) => V.asp(t, c, { k: 1 }) + hitStar(c, t, V) + cue(t, CUE.poison, 1),
        label: "coiled: poisoned",
      },
      {
        them: { down: true },
        air: (c, t, V) => V.asp(t, c, { k: 1, a: 0.7 }) + cue(t, CUE.poison, 1),
        label: "the foe down, 2 s",
      },
    ]),
  ],
  captions: [
    "The cast ends on a foe that carries her lead: A's opening again, the notch and the star, and out of the notch the asp: a charcoal coil 1.6 u wide, A's edge as its rim, climbing the near rim, drawn out over the first 150 ms. A spell at melee range (`:2841`, `RANGE_MELEE`), not from afar: the card's \"spell range\" is not the code's.",
    "Coiled: 1.7 rad round the near rim with a steel wedge for its head, then held for the rest of the 300 ms. The knockdown and the Poison cue, and their floats, are the renderer's. The asp stays steel and charcoal: no venom green, the Ranger's vocab is not borrowed, the Poisoned cue already says the colour.",
    "The foe down for 2 s, in the renderer's lying pose; the asp fades with the strike. No lead: the skill is paid and does nothing (`:2860`), no hit reaches an impact, F draws nothing. The notch it reads is A's exactly, whether a dagger or Dancing Daggers placed it.",
    "Game zoom: the asp rising, coiled, and the foe down. At 1 px/unit the coil is a 2 px dark line hugging the rim with a bright 1 px edge; against A's thrust it is the one curve on the board, which is what makes it an asp.",
  ],
});

// 10. reads apart
rows.push({
  name: "Reads apart: three flights in the air; the stick beside A's thrust and opening; the palm beside D's Palm Strike; the nine at game zoom",
  beats: [
    threeUp([
      { using: "main", air: (c, t, V) => V.thrown(c, t, 0.55), label: "the thrown blade" },
      {
        air: (c, t, V) => V.javelinShot(V.flightAt(c, t, 0.55), dir(c, t), {}),
        label: "the javelin",
      },
      { air: (c, t, V) => V.arrowShot(V.flightAt(c, t, 0.55), dir(c, t), {}), label: "the arrow" },
    ]),
    threeUp([
      { using: "main", air: (c, t, V) => V.stick(t, c) + hitStar(c, t, V), label: "the stick" },
      {
        using: "main",
        air: (c, t, V) => V.thrust(c, t, "main", {}) + hitStar(c, t, V),
        label: "A's thrust",
      },
      { using: "main", air: (c, t, V) => V.opening(t, c, {}), label: "A's opening" },
    ]),
    threeUp([
      {
        using: "off",
        air: (c, t, V) => V.palmLand(c, t, { mark: "lead" }),
        label: "F's palm on the notch",
      },
      { using: "off", air: (c, t, V) => V.palmStrike(c, t, {}), label: "D's Palm Strike" },
      {
        using: "main",
        air: (c, t, V) => V.thrust(c, t, "main", {}) + hitStar(c, t, V),
        label: "a thrust at touch",
      },
    ]),
    stills(NINE, 3, 82, 62, 30, 52, 38, -6, 30),
  ],
  captions: [
    "Three flights at 1.6x. The thrown blade: 9 u, charcoal smear, floor shadow. The javelin: 30 u shaft behind the head, 30 u gold-spined smear. The arrow: the shaft and fletching. Length, trail colour and the shadow on the floor tell them apart at any zoom; the thrown blade is the only one with a dark trail.",
    "The stick beside A's thrust and A's opening. The thrust runs hand to landing with its blur; the stick is a blade with no hand on it, standing out of the foe. The opening is the notch and the star, no blade. A thrown landing that marks is the stick and the opening together, never the thrust.",
    "F's palm beside D's Palm Strike and a thrust at touch range. D's palm lands on C's bolt with three blur strokes behind it: an attack with a palm. F's palm lands on A's notch or latch with no blur: a skill with a hand. A thrust at touch is a thrust: F never draws a blade for a touch skill.",
    "The nine at game zoom, bars on: the fan, the brow stick, the foot stick, the three hands, the dual with the drop, the upright blade, the coil. Each is apart from the others by place or shape, and all of them are steel and charcoal.",
  ],
});

// 11. the stack
const STACK_ME = /** @type {Pt} */ ([110, 80]);
const STACK_FOE = /** @type {Pt} */ ([148, 70]);
const STACK_ALLY = south(STACK_FOE);
rows.push({
  name: "The stack: one chain in four stills; eight facings of the flight; the bar line; a foe under three daggers from two Assassins",
  beats: [
    stills(CHAIN, 2, 118, 84, 44, 60, 38, -8, 32),
    scene({
      Z: 1,
      actors: Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const c = /** @type {Pt} */ ([42 + (i % 4) * 56, 70 + Math.floor(i / 4) * 80]);
        const t = /** @type {Pt} */ ([c[0] + Math.cos(a) * 40, c[1] + Math.sin(a) * 40]);
        return [her(c, t, "main", { bar: true }, E1), foe(t, { bar: true })];
      }).flat(),
      air:
        Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          const c = /** @type {Pt} */ ([42 + (i % 4) * 56, 70 + Math.floor(i / 4) * 80]);
          const t = /** @type {Pt} */ ([c[0] + Math.cos(a) * 40, c[1] + Math.sin(a) * 40]);
          return E1.thrown(c, t, 0.5, { bodies: [c, t] });
        }).join("") +
        ctext(
          PW / 2,
          206,
          "eight facings: the blade turns with the throw, the shadow stays under it",
          8,
        ),
    }),
    scene({
      ground: bands(STACK_ALLY),
      actors: [
        her(STACK_ME, STACK_FOE, "main", { bar: true }),
        foe(STACK_FOE, { bar: true }),
        foe(STACK_ALLY, { bar: true, team: C.friend, health: 0.9 }),
      ],
      air:
        E.stick(STACK_FOE, STACK_ME, { k: 0.3, others: [STACK_ALLY] }) +
        E.stick(STACK_FOE, STACK_ME, { where: "across", k: 0.3, others: [STACK_ALLY] }) +
        E.stick(STACK_FOE, STACK_ME, { where: "low", k: 0.3, others: [STACK_ALLY] }) +
        ctext(PW / 2, 198, "an ally's bars over the foe, 360 bearings:", 7.5) +
        ctext(
          PW / 2,
          208,
          `chest turned ${String(MEASURE.turned)}, lost ${String(MEASURE.lost)}; brow covered ${String(MEASURE.browLost)}, foot ${String(MEASURE.footLost)}`,
          7.5,
        ),
    }),
    scene({
      Z: 1,
      actors: [
        her([40, 70], [128, 100], "main", { bar: true }, E1),
        her([60, 160], [128, 100], "main", { bar: true }, E1),
        foe([128, 100], { bar: true }),
        her([200, 60], [128, 100], "main", { bar: true }, E1),
      ],
      air:
        E1.fan([40, 70], [128, 100], 0.6, {
          bodies: [
            [40, 70],
            [128, 100],
          ],
        }) +
        E1.opening([128, 100], [60, 160], {}) +
        [-1, 1, 0].map((lane) => E1.stick([128, 100], [60, 160], { lane, k: 0.3 })).join("") +
        E1.thrown([200, 60], [128, 100], 0.4, {
          bodies: [
            [200, 60],
            [128, 100],
          ],
        }) +
        ctext(
          PW / 2,
          206,
          "one foe, two casts landing and one in the air: six blades, one notch",
          8,
        ),
    }),
  ],
  captions: [
    "One chain at game zoom in four stills: Dancing Daggers lands and places the lead (three sticks, the notch); Iron Palm reads nothing but places a lead again (the hand on the notch); Vampiric Assault, after an off-hand, is B's dual with the drop; Impale reads the dual (the ghost, the blade down). Each still adds one F thing to A's and B's.",
    "Eight facings of the flight at game zoom, bars on: the blade and the smear turn with the throw, the floor shadow stays under the blade; the smear is cut where it would enter her own bar band or the foe's. No facing hides the blade behind a body: it flies hand to chest, in front of both.",
    "The bar line (#5883): an ally 39 u south of the foe, its bars over the foe's lower rim (the red box is its band). The chest stick turns with A's landing, in 0.1 rad steps, clear of the band; the brow and foot sticks are places, not turned, and are covered while a column is over them. Measured over 360 bearings; the numbers are in the doc.",
    "A foe under three daggers from two Assassins: one cast's fan still in the air from the left, another's three sticks and notch landed from below, a third blade from the right. Six blades, one notch: the lead is one mark however many place it. Nothing accumulates past the sticks' 300 ms.",
  ],
});

// ---- the board -------------------------------------------------------------------------
const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the cast, or in the air",
  "the land",
  "the other case, or up close",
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
/** The kit on a floor: a fan in the air, a stick and the notch, a palm on the latch, the asp. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([40, 70]);
  const b = /** @type {Pt} */ ([150, 54]);
  const c = /** @type {Pt} */ ([60, 170]);
  const d = /** @type {Pt} */ ([138, 150]);
  return scene({
    actors: [
      her(a, b, "main", { bar: false }),
      foe(b, { bar: false }),
      her(c, d, "off", { bar: false }),
      foe(d, { bar: false }),
    ],
    air:
      E.fan(a, b, 0.5, { bodies: [a, b] }) +
      E.opening(b, a, {}) +
      E.stick(b, a, { k: 0.3 }) +
      E.palmLand(c, d, { mark: "off-hand" }) +
      E.asp(d, c, { k: 1, a: 0.9 }),
  });
};
extraRow(
  rows.length,
  "Floors: a fan in the air, a stick and the notch, a palm on the latch, the asp on the four shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the charcoal smear and the floor shadow are the darkest things on the cream and carry the flight; the blade holds by its iron; the asp's coil reads as a dark line, its edge rim is lost and not needed.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the risk floor for charcoal, as on every Assassin board. The smear is 1.6 u wide for this: it still reads at 2 px, and the blade's edge line carries the blade where the smear goes grey. The notch's lit lips are what the asp rises from.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: everything reads; the floor shadow under the flight is the one piece near the grass's dark, and the smear above it is what says "moving" (the dark-floor rule, the shadow is never alone).`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the smear and the shadow vanish into the stone and the blade's steel and edge carry the flight alone, which is why the blade is A's full 9 u and not a shorter dart. The asp holds by its edge rim and steel head.`,
      HALL,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: still blades, no smear, the fan held, the asp laid whole, the palm without the shove",
  [
    [
      pair({ far: true, using: "main", air: E.fan(ME, FAR, 0.55, { noSmear: true }) }),
      "The flight: the blades and their floor shadows at their positions each frame, no smear. The fan holds (it is a place, not motion). As the javelin under reduced motion: the thing itself, not its speed.",
      STUDY,
    ],
    [
      pair({
        far: true,
        using: "main",
        air:
          [-1, 1, 0].map((lane) => E.stick(FAR, ME, { lane, k: 0.5 })).join("") +
          E.opening(FAR, ME, {}),
      }),
      "The stick: one still for 300 ms, no last breath of smear, then gone. The three places are places, so they stay; the step is still read.",
      STUDY,
    ],
    [
      pair({ air: E.asp(FOE, ME, { k: 1 }) }),
      "The asp laid whole at the hit, 300 ms still, instead of drawn out over 150 ms. The impale's ghost and blade are stills already and stay.",
      STUDY,
    ],
    [
      pair({
        using: "off",
        them: { hexed: true, down: true },
        air: E.palmLand(ME, FOE, { mark: "lead" }),
      }),
      "The palm without the shove: the hand on the notch, the foe down in the renderer's pose. The shove is motion and is left out; the lying body says the knockdown. The drop is a still already and stays.",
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
    "#5273 Assassin slice, board F: Deadly Arts, the thrown daggers and the palms. The thrown blade, the stick, the palms, the asp",
    15,
    "#e6edf3",
  ) +
  text(
    LEFT,
    44,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, three-ups 1.6x, game zoom 1 px/unit. F1: rows 1-3; F2: rows 4-9. Star, floats, cues, motes, pose, bars: the renderer's.`,
    10,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 58, h, 9, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 30,
    `blade: iron ${STEEL.iron}, steel ${STEEL.steel}, edge ${STEEL.edge} · smear and shadow ${SHADOW.cast} with the edge rim · drop ${STEEL.wound} · the floats' earth tint is the renderer's`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 17,
    `borrowed: A's dagger, thrust, opening and answer · B's dual and second star · D's palm · javelin and arrow to read apart · blade 9 u, smear 14 u, lanes 2.4 u, stick a third in, 300 ms · asp 1.7 rad`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-thrown-study", svg, W);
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
