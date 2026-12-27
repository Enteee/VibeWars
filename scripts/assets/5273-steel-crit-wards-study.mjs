// Study board for #5936: the Assassin's Critical Strikes, board E, the crit
// wards: the six enchantments, the stance and the hex she wears while her
// daggers work (Way of the Assassin, Way of the Master, Locust's Fury,
// Critical Defenses, Dark Apostasy, Assassin's Remedy, Sharpen Daggers,
// Deadly Haste, Seeping Wound). It sits on board D (`5273-steel-crits-study.mjs`),
// whose run-through, palm and worn eye it takes unchanged; it adds, through
// `steel-crit-ward-vocab.mjs`, the hone (the worn mark, one shape with seven
// kinds), the flare and the pulse on it, and the seep on a hexed foe. Row 0
// is the family language, rows 1-8 the eight self wards (slice E1 the worn
// marks, slice E2 the three that fire and the hex), row 9 the hex, then the
// reads apart, the stack, the floors and reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/assassin.ts and statuses/assassin.ts:
//
//   skill                      cost  cast    recharge  rank 12
//   Way of the Assassin (E)    5e    0 s     12 s      20 s, daggers: 17% faster, +29% crit
//   Way of the Master          5e    0.25 s  30 s      60 s, not daggers: +27% crit
//   Locust's Fury (E)          10e   0.5 s   10 s      30 s, daggers: +50% double strike
//   Critical Defenses          10e   1 s     30 s      9 s, block 75%; refreshed on a critical
//   Dark Apostasy (E)          10e   0.25 s  15 s      14 s; a critical strips 1 enchantment, then 4 Energy or it ends
//   Assassin's Remedy          10e   1 s     20 s      30 s; the next 8 attack skills each remove 1 condition
//   Sharpen Daggers            5e    0.5 s   20 s      25 s; dagger hits cause Bleeding 15 s
//   Deadly Haste               5e    1 s     20 s      30 s; half-range spells cast 41% and recharge 49% faster
//   Seeping Wound (E, hex)     10e   0.25 s  10 s      6 s, 33% slower; 25 damage a second while conditioned

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { CRIT_WARDS, steelCritWardVocab } from "./steel-crit-ward-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelCritWardVocab>} Vocab */
/** @typedef {(typeof CRIT_WARDS)[number]} Ward */

const S = 2;
const PW = 250;
const PH = 220;
const E = steelCritWardVocab(S);
const E26 = steelCritWardVocab(2.6); // the close-ups
const E1 = steelCritWardVocab(1); // game zoom
const { BODY, STEEL, SHADOW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = E;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_ENERGY = "#79c0ff";
const FLOAT_DAMAGE = "#ff7b72";
const HEX = "#a77bff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------
/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, band?: boolean,
 *   ring?: boolean, hexed?: boolean, down?: boolean, bar?: boolean, health?: number, fade?: number }} Actor
 */
/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body (or the renderer's lying pose), the stance band or the
 * enchantment ring, the marks over it, the bar on top, the hex halo over the bar.
 * @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelCritWardVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += V.fallen([x, y], o.team);
  else s += body(x, y, Z, o.team, BODY);
  if (o.band && !o.down) s += V.stanceRing([x, y]);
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
// A melee pair 39 u apart (RANGE_MELEE is 40), the foe a little higher, as A's to D's boards.
const ME = /** @type {Pt} */ ([66, 146]);
const FOE = /** @type {Pt} */ ([142, 128]);
/** An ally 39 u due south of a body at `c`. @param {Pt} c */
const south = (c) => /** @type {Pt} */ ([c[0], c[1] + 39 * S]);

/** Which rings a set of wards puts on the body: the stance's band, the enchantments' ring. @param {readonly string[]} ids */
const ringsOf = (ids) => ({
  band: ids.includes("way-of-the-assassin"),
  ring: ids.some(
    (id) => id !== "way-of-the-assassin" && CRIT_WARDS.includes(/** @type {Ward} */ (id)),
  ),
});
/**
 * The Assassin at `c` facing `t`, wearing `ids` (E's wards and anything
 * else in `worn`), the dagger at rest in each hand not thrusting, `mark`
 * over the body. @param {Pt} c @param {Pt} t @param {readonly string[]} ids
 * @param {"main" | "off" | "both" | "none"} thrusting @param {string} mark
 * @param {Partial<Actor> & { lit?: string, pulse?: string, eye?: boolean, sword?: boolean }} [more]
 */
const her = (c, t, ids, thrusting = "none", mark = "", more = {}, V = E) => {
  const { lit, pulse, eye, sword, ...rest } = more;
  return /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ...ringsOf(ids),
    ...rest,
    over:
      (sword
        ? V.weapon(c, t, thrusting === "main" ? "strike" : "rest")
        : (thrusting === "main" || thrusting === "both" ? "" : V.dagger(c, t, "main")) +
          (thrusting === "off" || thrusting === "both" ? "" : V.dagger(c, t, "off"))) +
      V.wards(c, ids, { lit, pulse }) +
      (eye || ids.includes("critical-eye") ? V.wornEye(c) : "") +
      mark +
      (rest.over ?? ""),
  });
};
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A hexed foe at `t` wearing the seep. @param {Pt} t @param {{ conditioned?: boolean, k?: number }} [o] @param {Partial<Actor>} [more] */
const hexed = (t, o = {}, more = {}, V = E) =>
  foe(t, {
    hexed: true,
    ...more,
    over: V.seep(t, o) + (o.conditioned ? V.bleedDrop(t) : "") + (more.over ?? ""),
  });
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;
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
/**
 * The dashed r+8 of a body and its bar band, #5652's `overBand`: the column
 * r+8 either side over the r+8 line, open upward, boxed in red with no top
 * and a faint red wash. @param {Pt} c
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
/** Centred text clamped inside the panel. */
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

// ---- the renderer's pieces that stay under E -----------------------------------------------
/** The renderer's gold star at a hit's near side, and the second one of a double strike. @param {Pt} c @param {Pt} t */
const hitStar = (c, t, V = E, second = false) => {
  const Z = V.u(1);
  const p = add(V.chest(t, c), dir(t, c), Z * 2);
  let s = V.star(p, Z * 2.6, STEEL.gold);
  if (second) {
    const n = V.rot(dir(c, t), Math.PI / 2);
    s += V.star(add(p, n, Z * 5.2), Z * 2.6, STEEL.gold);
  }
  return s;
};
/** A critical's landing from a plain swing: the star and the shipped flash, nothing of E's. @param {Pt} c @param {Pt} t */
const critLand = (c, t, V = E) => hitStar(c, t, V) + V.critFlash(c, t, {});
/** The renderer's two brass motes off a stripped enchantment. @param {Pt} t @param {number} n */
const stripMotes = (t, n, Z = S) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const p = add(t, [i % 2 === 0 ? -1 : 1, 0], (13 + i * 2) * Z);
    return `<circle cx="${f(p[0])}" cy="${f(p[1] - (10 + i * 5) * Z * 0.5)}" r="${f(1.5 * Z)}" fill="${STEEL.enchantBrass}" fill-opacity="0.9"/>`;
  }).join("");
/** The foe's swing that a block turns, A's figure. @param {Pt} t @param {Pt} c */
const swingAt = (t, c, V = E) => V.foeSwing(t, c, 0.7);

/**
 * A game-zoom label at 8 px: over 14 characters it breaks into two lines at the break
 * nearest its middle, so three labels 74 px apart never run into each other.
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
 * Three pairs at game zoom in one panel: bodies 14 px, 39 u apart, the pairs
 * 74 px apart with 18 px to each edge. Each entry says what she wears, what
 * fires, which daggers are out, and what the foe is.
 * @param {Array<{ ids: readonly string[], lit?: string, pulse?: string, hand?: "main" | "off" | "both" | "none",
 *   me?: Partial<Actor> & { eye?: boolean, sword?: boolean }, them?: Partial<Actor>, hex?: { conditioned?: boolean, k?: number },
 *   air?: (c: Pt, t: Pt) => string, label: string }>} three
 */
const zoomRow = (three, y = 118) =>
  scene({
    Z: 1,
    actors: three.flatMap((e, i) => {
      const c = /** @type {Pt} */ ([32 + i * 74, y]);
      const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
      return [
        her(
          c,
          t,
          e.ids,
          e.hand ?? "none",
          "",
          { bar: true, lit: e.lit, pulse: e.pulse, ...(e.me ?? {}) },
          E1,
        ),
        e.hex
          ? hexed(t, e.hex, { bar: true, ...(e.them ?? {}) }, E1)
          : foe(t, { bar: true, ...(e.them ?? {}) }),
      ];
    }),
    air: three
      .map((e, i) => {
        const c = /** @type {Pt} */ ([32 + i * 74, y]);
        const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
        return (e.air ? e.air(c, t) : "") + zoomLabel(51 + i * 74, y + 46, e.label);
      })
      .join(""),
  });
/** A close-up of the pair at 2.6x, the Assassin left. */
const closeUp = (
  /** @type {readonly string[]} */ ids,
  /** @type {{ hand?: "main" | "off" | "both" | "none", me?: Partial<Actor> & { lit?: string, pulse?: string, eye?: boolean, sword?: boolean },
   *   them?: Partial<Actor>, hex?: { conditioned?: boolean, k?: number }, air?: (c: Pt, t: Pt, V: Vocab) => string, ground?: (c: Pt, t: Pt, V: Vocab) => string }} */ o = {},
) => {
  const c = /** @type {Pt} */ ([64, 134]);
  const t = /** @type {Pt} */ ([166, 112]);
  return scene({
    Z: 2.6,
    ground: o.ground ? o.ground(c, t, E26) : "",
    actors: [
      her(c, t, ids, o.hand ?? "none", "", { bar: false, ...(o.me ?? {}) }, E26),
      o.hex
        ? hexed(t, o.hex, { bar: false, ...(o.them ?? {}) }, E26)
        : foe(t, { bar: false, ...(o.them ?? {}) }),
    ],
    air: o.air ? o.air(c, t, E26) : "",
  });
};
/** The pair at study zoom with a ward worn and something happening. */
const pair = (
  /** @type {readonly string[]} */ ids,
  /** @type {{ hand?: "main" | "off" | "both" | "none", me?: Partial<Actor> & { lit?: string, pulse?: string, eye?: boolean, sword?: boolean, bodies?: Pt[] },
   *   them?: Partial<Actor>, hex?: { conditioned?: boolean, k?: number }, air?: string, ground?: string, more?: Actor[] }} */ o = {},
) =>
  scene({
    ground: o.ground ?? "",
    actors: [
      her(ME, FOE, ids, o.hand ?? "none", "", o.me ?? {}),
      o.hex ? hexed(FOE, o.hex, o.them ?? {}) : foe(FOE, o.them ?? {}),
      ...(o.more ?? []),
    ],
    air: o.air ?? "",
  });
/** Bodies side by side at study zoom, each wearing its own, for a comparison. @param {Array<{ ids: readonly string[], me?: Partial<Actor> & { eye?: boolean, sword?: boolean }, label: string }>} them */
const sideBySide = (them, y = 110, gap = 104) =>
  scene({
    actors: them.map((e, i) => {
      const c = /** @type {Pt} */ ([PW / 2 + (i - (them.length - 1) / 2) * gap, y]);
      return her(c, [c[0] + 60, c[1] - 14], e.ids, "none", "", { bar: false, ...(e.me ?? {}) });
    }),
    air: them
      .map((e, i) => zoomLabel(PW / 2 + (i - (them.length - 1) / 2) * gap, y + 58, e.label))
      .join(""),
  });

// ---- the band measurements ------------------------------------------------------------
// The hones never slide: no frame names a neighbour. Measured instead: over
// 360 bearings with one neighbour at 39 u, on how many its bar band covers
// the first, second and third hone; and which of the eight touching
// neighbours the stances assume (2 r away) cover each.
const WAYS = [
  "east",
  "south-east",
  "south",
  "south-west",
  "west",
  "north-west",
  "north",
  "north-east",
];
/** A neighbour's feet, `d` u from her at bearing `a`. @param {number} a @param {number} d */
const neighbour = (a, d) =>
  /** @type {Pt} */ ([ME[0] + Math.cos(a) * d * S, ME[1] + Math.sin(a) * d * S]);
const MEASURE = [0, 1, 2].map((i) => {
  const P = E.honePlace(ME, i);
  let covered = 0;
  for (let d = 0; d < 360; d++)
    if (E.honeCovered(P, [neighbour((d / 180) * Math.PI, 39)])) covered++;
  const touching = WAYS.filter((_, k) =>
    E.honeCovered(P, [neighbour((k * Math.PI) / 4, 2 * BODY)]),
  );
  return { covered, touching };
});
// The probe behind open point 2: how far up the right side a touching south
// neighbour's open column (the band rule, r+8 and everything above it in its
// column) leaves a hone clear, and how many 0.5 rad apart fit in that arc.
const CLEAR_ARC = (() => {
  const southNb = neighbour(Math.PI / 2, 2 * BODY);
  const a0 = E.honePlace(ME, 0).a;
  const step = a0 - E.honePlace(ME, 1).a;
  let clear = 0;
  for (let k = 0; k <= 314; k++) {
    const fromBottom = k / 100;
    if (E.honeCovered(E.honePlace(ME, (a0 - (Math.PI / 2 - fromBottom)) / step), [southNb])) break;
    clear = fromBottom;
  }
  return { clear, fit: Math.floor(clear / E.HONE_STEP) + 1 };
})();
console.log(
  `a touching south neighbour leaves the right rim clear within ${CLEAR_ARC.clear.toFixed(2)} rad of the bottom: room for ${String(CLEAR_ARC.fit)} hones ${String(E.HONE_STEP)} rad apart, not three`,
);
console.log(
  MEASURE.map(
    (m, i) =>
      `hone ${String(i + 1)}: covered on ${String(m.covered)} of 360 bearings at 39 u; touching neighbours that cover it: ${m.touching.join(", ") || "none"}`,
  ).join("\n"),
);

// ---- the rows ------------------------------------------------------------------------
/** @type {Array<{ name: string, beats: string[], captions: string[] }>} */
const rows = [];
const WOTA = ["way-of-the-assassin"];
const WOTM = ["way-of-the-master"];
const LOCUST = ["locusts-fury"];
const DEFENSES = ["critical-defenses"];
const APOSTASY = ["dark-apostasy"];
const REMEDY = ["assassins-remedy"];
const SHARPEN = ["sharpen-daggers"];
const HASTE = ["deadly-haste"];
const FIVE = [
  "critical-eye",
  "way-of-the-assassin",
  "critical-defenses",
  "sharpen-daggers",
  "way-of-the-master",
];

/** Short names for the labels under small bodies. */
const SHORT = /** @type {Record<Ward, string>} */ ({
  "assassins-remedy": "remedy",
  "critical-defenses": "defenses",
  "dark-apostasy": "apostasy",
  "deadly-haste": "haste",
  "locusts-fury": "locust",
  "sharpen-daggers": "sharpen",
  "way-of-the-assassin": "way/assassin",
  "way-of-the-master": "way/master",
});
/** The eight wards in two rows of four at 1.6x, labelled. */
const theKinds = () => {
  const Z = 1.6;
  const V = steelCritWardVocab(Z);
  return scene({
    Z,
    actors: CRIT_WARDS.map((id, i) => {
      const c = /** @type {Pt} */ ([36 + (i % 4) * 60, 58 + Math.floor(i / 4) * 92]);
      return her(c, [c[0] + 40, c[1] - 10], [id], "none", "", { bar: false }, V);
    }),
    air: CRIT_WARDS.map((id, i) =>
      zoomLabel(36 + (i % 4) * 60, 58 + Math.floor(i / 4) * 92 + 46, SHORT[id]),
    ).join(""),
  });
};

// 0. family language
rows.push({
  name: "Family language: the hone on her lower right rim, its seven kinds, the flare and the pulse on it, the seep on a hexed foe",
  beats: [
    closeUp(WOTM, {
      me: { eye: true },
      air: (c) =>
        ctext(c[0] + 48, c[1] + 68, "the hone, 7.5 u at r+4.6", 9) +
        ctext(c[0] - 44, c[1] + 68, "D's eye", 9),
    }),
    theKinds(),
    sideBySide([
      { ids: APOSTASY, me: { lit: "dark-apostasy" }, label: "the flare, 300 ms" },
      { ids: DEFENSES, me: { pulse: "critical-defenses" }, label: "the pulse, 300 ms" },
    ]),
    scene({
      Z: 2.6,
      actors: [
        hexed([64, 120], { conditioned: false }, { bar: false }, E26),
        hexed([176, 120], { conditioned: true }, { bar: false }, E26),
      ],
      air: ctext(64, 196, "no condition", 9) + ctext(176, 196, "with a condition", 9),
    }),
  ],
  captions: [
    "The hone, 2.6x: A's edge laid 7.5 u along her rim, 0.45 rad right of the bottom at r+4.6, the critical's charcoal under it. The near mirror of Critical Eye's place, which D reserved: one worn language, the eye left, the edge right. Screen-fixed, never turned with facing, never slid: each ward draws its own, at its place in the order.",
    "The seven kinds, 1.6x, one shape each: the edge (+crit, Way of the Master; with the grey motion stroke and the hairline, Way of the Assassin), twin edges (Locust's Fury), a bead of wound red (Sharpen Daggers), the edge turned out (Critical Defenses), the dark stroke (Dark Apostasy), the nick across (Assassin's Remedy), the motion stroke alone (Deadly Haste).",
    "The two beats, both on the hone and nowhere else. The flare: the edge gone to A's spark with a soft halo, 300 ms, on every message a ward fires under its own id and on a block. The pulse: D's renewal run along the stroke, 300 ms, for Critical Defenses' refresh. Nothing lands on the foe from E; the star, the second star, the cues and the motes there are the renderer's.",
    "The seep, Seeping Wound's mark on the foe, 2.6x: the hone's charcoal alone, no edge, on the foe's lower right rim under the renderer's hex halo, with the elite's hairline. While the foe holds any condition (the Bleeding cue here), a bead of wound red sits at the leading end: the picture says whether the hex bites. The pulse float is the renderer's.",
  ],
});

// 1. Way of the Assassin
rows.push({
  name: "Way of the Assassin (elite stance, 5e, 0 s, 12 s): 20 s on the band; daggers 17% faster, +29% critical; the hone with the motion stroke and the hairline",
  beats: [
    pair(WOTA),
    pair(WOTA, { air: critLand(ME, FOE) }),
    sideBySide([
      { ids: WOTA, label: "stance: band, haste, hairline" },
      { ids: WOTM, label: "enchantment: ring, edge" },
    ]),
    zoomRow([
      { ids: WOTA, label: "worn" },
      { ids: WOTA, air: (c, t) => critLand(c, t, E1), label: "a critical lands" },
      { ids: [...WOTA, "critical-eye"], label: "with Critical Eye" },
    ]),
  ],
  captions: [
    "Worn: the hone on the renderer's stance band, the edge for the crit chance, the grey motion stroke inside it for the speed, the gold hairline along its outer side for the elite. The stance's taken ring and its fade are the renderer's; E adds no beat of its own at the start or the end. A stance's band and no brass ring is the first tell against the enchantments.",
    "A critical lands off a plain swing: the renderer's gold star, its crit slide and the shipped flash, as on every critical. Nothing of E's: `critical` is one flag on the hit, and nothing on the wire says the stance raised the chance. D's charcoal cut at the far side is a dagger attack's and stays theirs. The honest answer to \"what did the ward do\" is the worn mark alone.",
    "The two +crit wards side by side. The same edge: the stance's on the band with the motion stroke and the hairline, Way of the Master's on the brass ring, plain. The icon, the band and the hairline tell them apart at a glance; the edge says both are Critical Strikes.",
    "Game zoom, 1 px/unit. The hone is a 7 px stroke with a dark back, as readable as D's 7 px eye; the two together on the lower rim are the attribute's pair. On the middle pair the star and the flash are the renderer's and the hone does not change.",
  ],
});

// 2. Way of the Master
rows.push({
  name: "Way of the Master (5e, 0.25 s, 30 s): 60 s, +27% critical with anything but daggers; the plain edge on the ring, and no blade to hang on",
  beats: [
    pair(WOTM, { me: { sword: true } }),
    pair(WOTM, { hand: "main", me: { sword: true }, air: critLand(ME, FOE) }),
    pair(WOTM),
    zoomRow([
      { ids: WOTM, me: { sword: true }, label: "a sword" },
      {
        ids: WOTM,
        me: { sword: true },
        hand: "main",
        air: (c, t) => critLand(c, t, E1),
        label: "a critical lands",
      },
      { ids: WOTM, label: "daggers: whole, idle" },
    ]),
  ],
  captions: [
    "Worn with a sword: the plain edge on the brass ring. The one Critical Strikes mark for an Assassin without daggers, and the reason E hangs its marks on the rim and not on the weapon: a sword, an axe, a scythe or a bow changes nothing. The sword is drawn as the renderer poses it; nothing of E's is on it.",
    "A critical with the sword: the renderer's star, slide and flash. No run-through: D's charcoal cut belongs to its six dagger attacks, and a sword's critical is told by the star alone, as every Warrior's is.",
    "She swaps to daggers. The enchantment stays worn and does nothing; the hone stays whole. The frame carries no weapon class, and a mark that dimmed on a client guess would be a lie half the time; the icon says what the ward wants. The same rule as Flashing Blades' blades, which never dim on the server's \"while attacking\".",
    "Game zoom. The edge reads the same over a sword hand as over daggers; on the right pair the daggers are out and the hone is unchanged.",
  ],
});

// 3. Locust's Fury
rows.push({
  name: "Locust's Fury (elite, 10e, 0.5 s, 10 s): 30 s, +50% double strike with daggers; the twin edges with the hairline",
  beats: [
    pair(LOCUST),
    pair(LOCUST, { air: hitStar(ME, FOE, E, true) }),
    pair(LOCUST, { hand: "both", air: E.dualLand(ME, FOE, {}) }),
    zoomRow([
      { ids: LOCUST, label: "worn" },
      { ids: LOCUST, air: (c, t) => hitStar(c, t, E1, true), label: "a double strike" },
      { ids: LOCUST, hand: "both", air: (c, t) => E1.dualLand(c, t, {}), label: "B's dual" },
    ]),
  ],
  captions: [
    "Worn: two edges side by side on the ring, 1.5 u apart, the hairline outside the outer one. Two strokes for two blows; nothing else on it.",
    "A double strike off a plain swing: the renderer's two stars, `doubleStrike` on the message. Nothing names its origin, and the twin hone does not flare: it is a chance, not a charge. The two stars are the renderer's `struckTwice` and stay.",
    "Beside B's dual (Twisting Fangs' art): the same two stars, with B's two blades out and its landing. A plain double strike has no blades out and no landing of its own. The twin hone is the only tell that Locust's Fury is worn, as it should be: the stars already say what happened.",
    "Game zoom. The twin reads as a thicker, split stroke at 1 px/unit; against the single edge of row 1 the split shows at 2 px and the weight at 1 px.",
  ],
});

// 4. Critical Defenses
rows.push({
  name: "Critical Defenses (10e, 1 s, 30 s): 9 s, block 75%, refreshed on every critical; the edge turned out across the rim; the flare on a block, the pulse on the refresh",
  beats: [
    pair(DEFENSES),
    pair(DEFENSES, {
      me: { lit: "critical-defenses" },
      air: swingAt(FOE, ME) + float(ME, "Blocked"),
    }),
    pair(DEFENSES, { me: { pulse: "critical-defenses" }, air: critLand(ME, FOE) }),
    zoomRow([
      { ids: DEFENSES, label: "worn" },
      {
        ids: DEFENSES,
        lit: "critical-defenses",
        air: (c, t) => swingAt(t, c, E1) + float(c, "Blocked", FLOAT_INFO, 1),
        label: "a block: the flare",
      },
      {
        ids: DEFENSES,
        pulse: "critical-defenses",
        air: (c, t) => critLand(c, t, E1),
        label: "a critical: the pulse",
      },
    ]),
  ],
  captions: [
    "Worn: the edge turned out across the rim, from r+1.4 to r+8.9, the charcoal beside it. A block that is an enchantment: one turned edge on the brass ring, not J's three guard marks on a band and not Flashing Blades' two upright blades at the flanks. It is held, not spent: a block does not end it.",
    "A block: the attacker's swing turned, the renderer's float. The block is `attack-blocked` in the attacker's message, with no hook on her art but one: `OnBodyFrame.guardBeat`, which the one-shot guards already read. The turned edge flares on it for 300 ms. J's spark and splinters are a guard's and are not borrowed.",
    "A critical refreshes it: `refreshOnCritical` resets the time in place with no event, but the snapshot's `endsAt` jumps and the client's `renewedAt` moves whenever it jumps by a second or more. The pulse runs along the turned edge on `renewedAt`. Two criticals within a second show one pulse; that is the hook's rule, not a timing guess of E's.",
    "Game zoom. The turned edge is the one radial stroke on the board and reads as such at 1 px/unit; the flare and the pulse are each a brighter stroke for 300 ms.",
  ],
});

// 5. Dark Apostasy
rows.push({
  name: "Dark Apostasy (elite, 10e, 0.25 s, 15 s): 14 s; a critical strips one enchantment, then 4 Energy or it ends; the dark stroke; the flare on each strip",
  beats: [
    pair(APOSTASY),
    pair(APOSTASY, {
      me: { lit: "dark-apostasy" },
      air: critLand(ME, FOE) + stripMotes(FOE, 1) + float(ME, "-4", FLOAT_ENERGY),
    }),
    pair([], {
      me: { over: faded(E.ward(ME, "dark-apostasy"), 0.4), ring: true },
      air: critLand(ME, FOE) + stripMotes(FOE, 1),
    }),
    zoomRow([
      { ids: APOSTASY, label: "worn" },
      {
        ids: APOSTASY,
        lit: "dark-apostasy",
        air: (c, t) => critLand(c, t, E1) + stripMotes(t, 1, 1) + float(c, "-4", FLOAT_ENERGY, 1),
        label: "a strip: the flare",
      },
      {
        ids: [],
        me: { over: faded(E1.ward([32 + 148, 118], "dark-apostasy"), 0.4), ring: true },
        air: (c, t) => critLand(c, t, E1) + stripMotes(t, 1, 1),
        label: "unpaid: the fade",
      },
    ]),
  ],
  captions: [
    "Worn: the dark stroke, charcoal on charcoal with a thin iron line and the gold hairline as its only light. The one hone with no edge: the ward does not sharpen her, it takes from the foe. The ring is the renderer's.",
    "A critical strips: a second message under `assassin.dark-apostasy`, her as source, after the attack's own: the foe's `status-removed`, her `energy-loss`. The renderer's motes rise off the foe, its Energy float drops on her; her worn art flares the dark hone 300 ms on `firedAt`, that message's clock. No impact art: an impact frame has no `worn`.",
    "She cannot pay: the same message carries her `status-expired` instead of the loss, never both. The enchantment ends and the hone takes the plain fade, 300 ms. The message sets `firedAt` too, but the status leaves in the same tick, so the flare has no frame to show in and the end's fade is all that plays. The motes still rise: the strip happened.",
    "Game zoom. The dark hone reads by its hairline and its charcoal back, a dark stroke where the others are bright; the flare turns it bright for its 300 ms.",
  ],
});

// 6. Assassin's Remedy
rows.push({
  name: "Assassin's Remedy (10e, 1 s, 20 s): 30 s; the next 8 attack skills each remove one condition from her; the nick across the edge; the flare on each cleanse",
  beats: [
    pair(REMEDY, { me: { over: E.bleedDrop(ME) } }),
    pair(REMEDY, {
      hand: "main",
      me: { lit: "assassins-remedy", over: faded(E.bleedDrop(ME), 0.35) },
      air: E.lead(ME, FOE, {}),
    }),
    pair([], {
      hand: "main",
      me: { over: faded(E.ward(ME, "assassins-remedy"), 0.4), ring: true },
      air: E.lead(ME, FOE, {}),
    }),
    zoomRow([
      { ids: REMEDY, me: { over: E1.bleedDrop([32, 118]) }, label: "worn, bleeding" },
      {
        ids: REMEDY,
        lit: "assassins-remedy",
        hand: "main",
        air: (c, t) => E1.lead(c, t, {}),
        label: "a use: the flare",
      },
      {
        ids: [],
        hand: "main",
        me: {
          over: faded(E1.ward([32 + 148, 118], "assassins-remedy"), 0.4),
          ring: true,
        },
        air: (c, t) => E1.lead(c, t, {}),
        label: "the eighth: the fade",
      },
    ]),
  ],
  captions: [
    "Worn: the edge with a nick across its middle, the cleanse's mark, on the ring. She is Bleeding (the renderer's cue); the ward waits for an attack skill.",
    "An attack skill lands and a condition leaves her: a message under `assassin.assassins-remedy`, her as source, after the skill's own, with her `status-removed`. The cue fades as the renderer fades it; her worn art flares the nicked hone on `firedAt`. A use with nothing to remove sends no message, so `firedAt` does not move and E draws nothing, though a charge still went.",
    "The eighth use: the same message with her `status-expired` as well. The status leaves in the same tick, so the flare has no frame: the plain fade is all that plays, as at Dark Apostasy's unpaid end. The mark never counts down: the snapshot carries no charge count, and counting messages on the client is the heuristic the epic forbids.",
    "Game zoom. The nick makes a small cross of the stroke, apart from the plain edge at 1 px/unit by its crossing; the flare is the same bright stroke as every ward's.",
  ],
});

// 7. Sharpen Daggers
rows.push({
  name: "Sharpen Daggers (5e, 0.5 s, 20 s): 25 s, dagger hits cause Bleeding 15 s; the bead of wound red; the flare on each bleed, under the ward's own id",
  beats: [
    pair(SHARPEN),
    pair(SHARPEN, {
      hand: "main",
      me: { lit: "sharpen-daggers" },
      air: E.lead(ME, FOE, {}) + E.bleedDrop(FOE),
    }),
    pair(SHARPEN, {
      hand: "main",
      me: { lit: "sharpen-daggers" },
      air: E.thrust(ME, FOE, "main", {}) + E.bleedDrop(FOE),
    }),
    zoomRow([
      { ids: SHARPEN, label: "worn" },
      {
        ids: SHARPEN,
        lit: "sharpen-daggers",
        hand: "main",
        air: (c, t) => E1.lead(c, t, {}) + E1.bleedDrop(t),
        label: "a skill bleeds",
      },
      {
        ids: SHARPEN,
        lit: "sharpen-daggers",
        hand: "main",
        air: (c, t) => E1.thrust(c, t, "main", {}) + E1.bleedDrop(t),
        label: "a plain swing too",
      },
    ]),
  ],
  captions: [
    "Worn: the edge with a bead of wound red at its leading end, the renderer's Bleeding colour at 1 u, on the ring. The one hone with a colour on it; the bead is the size of the cue's drop and no larger, so it never reads as a condition on her.",
    "A dagger skill hits (A's lead): the Bleeding comes in a message of its own under `assassin.sharpen-daggers`, her as source, right after the blow's: each `onAttackHit` rider is its own entry. The card thought it rode the attack's message; it does not, so E signs it: the beaded hone flares on `firedAt`. The drop on the foe is the renderer's cue; no impact art.",
    "A plain swing bleeds too: `onAttackHit` is any dagger hit, not attack skills only. The same message, the same flare. With Twisting Fangs the foe gets two Bleedings and one cue, and the flare plays once, for the ward's message.",
    "Game zoom. The bead is a 2 px red dot at the stroke's end, apart from every other hone by colour; it is never mistaken for the Bleeding cue, which sits on the body, because it sits on the rim.",
  ],
});

// 8. Deadly Haste
rows.push({
  name: "Deadly Haste (5e, 1 s, 20 s): 30 s, half-range spells cast 41% and recharge 49% faster; the motion stroke alone; nothing ever fires",
  beats: [
    pair(HASTE),
    pair(HASTE, { air: castBar(ME, 0.6) }),
    sideBySide([
      { ids: HASTE, label: "haste alone: faster" },
      { ids: WOTA, label: "in the edge: faster, sharper" },
    ]),
    zoomRow([
      { ids: HASTE, label: "worn" },
      { ids: HASTE, air: (c) => castBar(c, 0.6, 1), label: "a spell, faster" },
      { ids: [...HASTE, ...WOTM], label: "with Way of the Master" },
    ]),
  ],
  captions: [
    "Worn: the grey motion stroke alone on the ring, no edge, no charcoal weight beyond the stroke's own. It is the quiet one: it changes cast and recharge times and nothing a foe can see.",
    "She casts a spell: the renderer's cast bar runs faster and that is all. No message ever comes under this ward's id; nothing flares. Accepted as a worn mark only.",
    'Beside Way of the Assassin: the same motion stroke, there inside an edge with the hairline. Grey alone says "faster"; grey under an edge says "faster and sharper". One language for speed across the board.',
    "Game zoom. The motion stroke alone is the faintest hone and the least important: at 1 px/unit it is a grey 5 px tick with no bright edge, and that is enough for a ward that never acts.",
  ],
});

// 9. Seeping Wound
rows.push({
  name: "Seeping Wound (elite hex, 10e, 0.25 s, 10 s): 6 s, 33% slower, 25 damage a second while conditioned; the seep laid on the foe, the bead while it bites",
  beats: [
    pair([], { me: { ring: false }, hex: { conditioned: false, k: 0.55 }, air: castBar(ME, 1) }),
    pair([], { hex: { conditioned: false } }),
    pair([], { hex: { conditioned: true }, air: float(FOE, "-25", FLOAT_DAMAGE) }),
    zoomRow([
      {
        ids: [],
        hex: { conditioned: false, k: 0.55 },
        air: (c) => castBar(c, 1, 1),
        label: "the cast lands",
      },
      { ids: [], hex: { conditioned: false }, label: "no condition: slow only" },
      {
        ids: [],
        hex: { conditioned: true },
        air: (_c, t) => float(t, "-25", FLOAT_DAMAGE, 1),
        label: "conditioned: 25 a second",
      },
    ]),
  ],
  captions: [
    "The cast lands: one `status-applied` on the foe under `assassin.seeping-wound`, her as source. E's impact draws the seep out along the foe's lower right rim over 300 ms, from nothing to its 7.5 u, as the renderer's halo appears over the bar. The 0.25 s cast gets no cast art: nothing stands still long enough to read.",
    "Worn, no condition on the foe: the charcoal alone with the hairline, under the halo. The foe is 33% slower, which has no cue; the mark says a Critical Strikes hex is on it and nothing more. `worn` on the foe's frame carries every status on the body, so the art knows when a condition arrives.",
    "Conditioned: a bead of wound red at the seep's leading end while any condition id is in `worn`, and the renderer's damage float each second. The pulse is a message under the hex's id with one damage event; E's art declines it through `takes`, so the renderer's generic burst stays with the float as on every pulse. Unconditioned, the pulse sends nothing.",
    "Game zoom. The seep is the dark stroke on a red rim, the bead a red dot at its end; the halo above the bar is the renderer's and is what says \"hexed\" first. Against a Necromancer's or Mesmer's hex the halo is the same and the mark is steel and charcoal, not ink or glass.",
  ],
});

// 10. reads apart
rows.push({
  name: "Reads apart: the hone against D's eye and a Warrior's teeth, the pledge and the raised blades; the seep against the bare halo; the eight at game zoom",
  beats: [
    sideBySide(
      [
        { ids: WOTM, label: "the hone" },
        { ids: ["critical-eye"], label: "D's eye" },
        {
          ids: [],
          me: { band: true, over: E.bladeRing([PW / 2 + 80, 110]) },
          label: "a Warrior's teeth",
        },
      ],
      110,
      80,
    ),
    scene({
      actors: [
        her([48, 110], [108, 96], WOTM, "none", "", { bar: false }),
        her([125, 110], [185, 96], [], "none", "", {
          bar: false,
          ring: true,
          under: E.pledge([125, 110], [1, -0.23], {}),
        }),
        her([202, 110], [262, 96], [], "none", "", {
          bar: false,
          band: true,
          over: E.bladesUp([202, 110], {}),
        }),
      ],
      air:
        ctext(48, 168, "the hone", 9) +
        ctext(125, 168, "the pledge", 9) +
        ctext(202, 168, "blades up", 9),
    }),
    scene({
      Z: 2.6,
      actors: [
        foe([64, 120], { bar: false, hexed: true }),
        hexed([176, 120], { conditioned: false }, { bar: false }, E26),
      ],
      air: ctext(64, 196, "any hex: the halo", 9) + ctext(176, 196, "Seeping Wound: the seep", 9),
    }),
    scene({
      Z: 1,
      actors: [
        ...CRIT_WARDS.map((id, i) =>
          her(
            [30 + (i % 4) * 54, 60 + Math.floor(i / 4) * 70],
            [60 + (i % 4) * 54, 50 + Math.floor(i / 4) * 70],
            [id],
            "none",
            "",
            { bar: true },
            E1,
          ),
        ),
        hexed([225, 95], { conditioned: true }, { bar: true }, E1),
      ],
      air:
        CRIT_WARDS.map((id, i) =>
          zoomLabel(30 + (i % 4) * 54, 92 + Math.floor(i / 4) * 70, SHORT[id]),
        ).join("") + zoomLabel(225, 127, "the seep"),
    }),
  ],
  captions: [
    "The hone against D's eye: both on her lower rim, the eye a 4.8 u ring on the left, the hone a 7.5 u stroke on the right; together they are the attribute. Against a Warrior's band marks (the teeth here): short radial marks on the band that turn with the body and the facing; the hone is one tangent stroke, off the band, that never turns.",
    "Against Dagger Mastery's worn pair. Way of the Fox's pledge is two dagger shadows under the body at the hips, ground art, turning with facing. Flashing Blades' blades stand up at the band's two flanks. The hone is over the body on the rim, screen-fixed, and nothing else on an Assassin is a short bright tangent stroke.",
    "The seep against a bare hex. Every hex puts the renderer's halo over the bar; a Necromancer's or Mesmer's then lays ink or glass of its own family. Seeping Wound lays steel's charcoal on the rim, in the same place the Assassin wears her own hone: the foe carries a critical's shadow.",
    "The eight and the seep at game zoom, 1 px/unit, bars on. Each is apart from the others by what sits on a 7 px stroke: a split, a red dot, a turned stroke, a dark stroke, a cross, a grey tick. Any one of them says Critical Strikes beside D's eye.",
  ],
});

// 11. the stack
const SOUTH_HER = /** @type {Pt} */ ([110, 72]);
const SOUTH_ALLY = south(SOUTH_HER);
/** Which of her three hones the ally's bars cover, by the vocab's band test. */
const SOUTH_LABEL = (() => {
  const names = ["first", "second", "third"].filter((_, i) =>
    E.honeCovered(E.honePlace(SOUTH_HER, i), [SOUTH_ALLY]),
  );
  return names.length === 0 ? "all three clear" : `${names.join(" and ")} under the ally's bars`;
})();
rows.push({
  name: "The stack: five worn on one body; eight facings; an ally due south and its bars; a corner of an 8v8",
  beats: [
    pair(FIVE, { air: ctext(ME[0] + 30, 206, "assassin, defenses, sharpen; master left out", 8) }),
    scene({
      Z: 1,
      actors: Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const c = /** @type {Pt} */ ([42 + (i % 4) * 56, 70 + Math.floor(i / 4) * 80]);
        return her(
          c,
          [c[0] + Math.cos(a) * 40, c[1] + Math.sin(a) * 40],
          [...WOTA, ...DEFENSES],
          "none",
          "",
          { bar: true, eye: true },
          E1,
        );
      }),
      air: ctext(PW / 2, 196, "eight facings: the hones and the eye never move", 9),
    }),
    scene({
      ground: bands(SOUTH_ALLY),
      actors: [
        her(
          SOUTH_HER,
          [SOUTH_HER[0] + 60, SOUTH_HER[1] - 14],
          [...WOTA, ...DEFENSES, ...SHARPEN],
          "none",
          "",
          { bar: true },
        ),
        her(SOUTH_ALLY, [SOUTH_ALLY[0] + 60, SOUTH_ALLY[1] - 14], [], "none", "", { bar: true }),
      ],
      air: ctext(SOUTH_HER[0] + 70, SOUTH_HER[1] + 22, SOUTH_LABEL, 8),
    }),
    scene({
      Z: 1,
      actors: [
        her([40, 70], [78, 60], FIVE.slice(1, 4), "none", "", { bar: true, eye: true }, E1),
        her(
          [48, 150],
          [86, 140],
          [...APOSTASY, ...SHARPEN, ...DEFENSES],
          "none",
          "",
          { bar: true },
          E1,
        ),
        her([130, 60], [168, 50], [...LOCUST, ...REMEDY, ...HASTE], "none", "", { bar: true }, E1),
        her(
          [150, 160],
          [188, 150],
          [...WOTM, ...HASTE],
          "none",
          "",
          { bar: true, sword: true },
          E1,
        ),
        hexed([78, 60], { conditioned: true }, { bar: true }, E1),
        hexed([86, 140], { conditioned: false }, { bar: true }, E1),
        foe([168, 50], { bar: true }),
        foe([188, 150], { bar: true }),
        foe([215, 105], { bar: true }),
      ],
    }),
  ],
  captions: [
    "Five worn at once: Critical Eye and four wards. The eye keeps its left place; the wards take the right places in `CRIT_WARDS` order (the elite, then the wards with a beat, then the silent), 0.5 rad apart; the fourth, Way of the Master here, is not drawn. No art owns the row: each ward finds its index among those worn and draws its own hone.",
    "Eight facings at game zoom with two wards and the eye: screen-fixed marks, so facing changes only the daggers. Her own bar is up the screen and the hones are down the right, 1.1 rad or more from it: never under her own bar at any facing.",
    "An ally 39 u due south, its bars drawn over her as the renderer draws them (the red box is its band): the hones never slide, since no frame names a neighbour. The first place is clear of a touching neighbour in all eight directions; the second and third are covered by one standing south, and show again when it parts. The numbers are in the doc.",
    "A corner of an 8v8 at game zoom: four Assassins each wearing three, two hexed foes. Nothing here is per hit: a hone is one stroke for its 9 to 60 s, a flare one brighter stroke for 300 ms; the bars, stars, cues and halos are the renderer's as ever. Under A's `MAX_SHOUT_MARKS` nothing changes: E adds no per-hit mark.",
  ],
});

// ---- the board -------------------------------------------------------------------------
const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the mark worn",
  "what fires, or the beat",
  "the other case, or beside",
  "at game zoom, or up close",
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
/** The kit on a floor: three wards and the eye on her, a conditioned hexed foe, a flare and a pulse. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([52, 82]);
  const b = /** @type {Pt} */ ([128, 66]);
  const c = /** @type {Pt} */ ([70, 172]);
  const d = /** @type {Pt} */ ([146, 154]);
  return scene({
    actors: [
      her(a, b, [...WOTA, ...DEFENSES, ...SHARPEN], "none", "", {
        bar: false,
        eye: true,
        pulse: "critical-defenses",
      }),
      hexed(b, { conditioned: true }, { bar: false }),
      her(c, d, [...APOSTASY, ...SHARPEN], "none", "", { bar: false, lit: "dark-apostasy" }),
      foe(d, { bar: false }),
    ],
  });
};
extraRow(
  rows.length,
  "Floors: three hones and the eye, the seep, a flare and a pulse on the four shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the edge is white on cream and holds by its charcoal back, as D's sliver does; the dark hone holds by its hairline and its iron line; the bead and the seep's bead are red on cream and the easiest things on the floor.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the charcoal is the risk, near the sand's dark; the 2.6 u back is why the stroke is as wide as it is. The grey motion stroke is the faintest piece and is let be: it is the ward that never acts.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the edge reads first, the hairline second; the flare is the brightest thing on the body for its 300 ms, as a payoff should be. The seep is a dark stroke on a red rim on green.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the charcoal back vanishes into the floor and the edge carries the hone alone, which is why the edge is 1.3 u and not the blade's thinner line. The dark hone reads by its hairline only, and is still the one dark stroke.`,
      HALL,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: the flare held, the pulse as a lit stroke, the seep laid whole, the plain fade",
  [
    [
      pair(APOSTASY, { me: { lit: "dark-apostasy" }, air: critLand(ME, FOE) + stripMotes(FOE, 1) }),
      "The flare held: one still of the lit hone, 300 ms, no halo growing and no edge swelling; then the worn mark again. The renderer's motes and star are under its own reduced-motion rule.",
      STUDY,
    ],
    [
      pair(DEFENSES, {
        me: { over: E.ward(ME, "critical-defenses", { lit: 0.95 }), ring: true },
        air: critLand(ME, FOE),
      }),
      "The pulse held: the whole turned edge lit, still, 300 ms, instead of the run along it. The same for the seep's bead: it is a state, not motion, and stays.",
      STUDY,
    ],
    [
      pair([], { hex: { conditioned: false } }),
      "The seep laid whole: the cast's impact draws the full stroke at once, 300 ms still, instead of drawing it out. The halo stands still, as the renderer holds it.",
      STUDY,
    ],
    [
      pair([], { me: { over: faded(E.ward(ME, "dark-apostasy"), 0.4), ring: true } }),
      "The end: the plain fade, as A and D. Dark Apostasy's unpaid end, Assassin's Remedy's eighth use, a stance taken over, a ward stripped: all the same fade, 300 ms, no throw.",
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
    "#5273 Assassin slice, board E: Critical Strikes, the crit wards. The hone on her lower right rim; the seep on the foe's",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. E1: rows 1-4, 8; E2: rows 5-7; E3: row 9. Star, slide, rings, halo, cues, motes, floats, bars: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `edge ${STEEL.edge} (the hone) · charcoal ${SHADOW.cast} (its back, the seep) · motion ${STEEL.motion} (haste) · wound ${STEEL.wound} (the beads) · spark ${STEEL.spark} (flare, pulse) · elite ${STEEL.eliteGold} · halo ${HEX}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `borrowed: A's edge, hairline and daggers · B's dual and second star · C's eye · D's charcoal, worn eye and run-through · the renderer's star, slide, flash, rings, halo, cues, motes, floats`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `hone 7.5 u at r+4.6, 0.45 rad right of the bottom, 0.5 rad apart, three at most, fixed · flare and pulse 300 ms · seep 7.5 u on the foe's lower right · fade 300 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-crit-wards-study", svg, W);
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
