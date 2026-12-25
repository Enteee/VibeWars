// Steel hexes study, Deadly Arts board G (#5965, epic #5273): the eleven
// Assassin hexes that do not step on cast (Shroud of Silence, Expose
// Defenses, Enduring Toxin, Mark of Death, Siphon Speed, Assassin's
// Promise, Shameful Fear, Mark of Insecurity, Augury of Death, Siphon
// Strength, Scorpion Wire). It sits beside E (the hones and the seep) and
// F (the palms): the scar, one shape with eleven tips, in slots along the
// foe's lower rim from the seep's place; her haste and her promise paid
// at her left shoulder; the two payoffs that fire. Renders
// docs/art/5273-steel-hexes-study.png; no args.
//
// Shared with E and F: the renderer's hex halo, D's hand back and F's
// palm, the floats, the cues, the lying pose, the bars. Rows 0 to 11 are
// the family and the eleven; 12 reads apart; 13 the stack; then the
// floors and reduced motion.
//
//   skill                  cost  cast    recharge  range          what it does (rank 12)
//   Shroud of Silence (E)  10e   0.75 s  30 s      touch          no spells 5 s; her spells disabled 15 s
//   Expose Defenses        5e    1 s     25 s      spell          her attacks unblockable 9 s
//   Enduring Toxin         5e    0.25 s  10 s      spell          -4 pips 5 s, renewed while moving
//   Mark of Death          10e   0.25 s  20 s      spell          heals halved 8.8 s
//   Siphon Speed           5e    1 s     30 s      spell          foe 33% slower, she 33% faster, 13 s
//   Assassin's Promise (E) 5e    0.75 s  45 s      spell          on the bearer's death: 17 energy, all recharged
//   Shameful Fear          10e   1 s     10 s      spell          10% faster; 17 a second while moving, 10 s
//   Mark of Insecurity (E) 5e    1 s     10 s      spell          -4.2 pips, enchantments and stances half-life, 21 s
//   Augury of Death        5e    1 s     20 s      half range     under 50%: Deep Wound 17 s and she steps to them, 29 s
//   Siphon Strength (E)    10e   1 s     10 s      spell          their attacks -41, her crits +50%, 17 s
//   Scorpion Wire          5e    1 s     10 s      half range     over 75' apart: she steps to them, knockdown, 17.6 s
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { CRIT_WARDS } from "./steel-crit-ward-vocab.mjs";
import { DEADLY_HEXES, steelHexVocab } from "./steel-hex-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelHexVocab>} Vocab */
/** @typedef {typeof DEADLY_HEXES[number]} HexId */

const S = 2;
const PW = 250;
const PH = 220;
const E = steelHexVocab(S);
const E26 = steelHexVocab(2.6);
const E16 = steelHexVocab(1.6);
const E1 = steelHexVocab(1);
const { BODY, STEEL, SHADOW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = E;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_HEAL = "#7ee787";
const FLOAT_DAMAGE = "#ff7b72";
const FLOAT_ENERGY = "#79c0ff";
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
  const V = steelHexVocab(Z);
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

// ---- G's pieces ----------------------------------------------------------------------------
/**
 * A hexed foe at `t` wearing the scars of `ids`, in slot order.
 * @param {Pt} t @param {readonly string[]} ids @param {{ moving?: Pt, a?: number }} [o]
 * @param {Partial<Actor>} [more] @param {Vocab} [V]
 */
const hexed = (t, ids, o = {}, more = {}, V = E) =>
  foe(t, { hexed: true, ...more, over: V.scars(t, ids, o) + (more.over ?? "") });
/**
 * The foe's `them` for `pair`: hexed, wearing one scar `id` with `o` (its landing `k`, `moving`),
 * standing `at` (the near foe unless `pair` puts them far).
 * @param {HexId} id @param {{ k?: number, moving?: Pt, a?: number, at?: Pt }} [o] @param {Partial<Actor>} [more]
 */
const wearing = (id, o = {}, more = {}) => {
  const { at = FOE, ...rest } = o;
  return /** @type {Partial<Actor>} */ ({
    hexed: true,
    ...more,
    over: E.scar(at, id, { slot: 1, ...rest }) + (more.over ?? ""),
  });
};
/** Short names for the grids. @type {Record<HexId, string>} */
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
};
/**
 * A grid of hexed foes, each wearing one scar, labelled under it.
 * @param {readonly HexId[]} ids @param {number} cols @param {number} Z @param {Vocab} V
 * @param {number} dx @param {number} dy @param {number} x0 @param {number} y0 @param {number} ly
 */
const tipGrid = (ids, cols, Z, V, dx, dy, x0, y0, ly) => {
  const at = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([x0 + (i % cols) * dx, y0 + Math.floor(i / cols) * dy]);
  return scene({
    Z,
    actors: ids.map((id, i) => hexed(at(i), [id], {}, { bar: false }, V)),
    air: ids.map((id, i) => ctext(at(i)[0], at(i)[1] + ly, SHORT[id], 7.5)).join(""),
  });
};
/** Where she stands after a step to the bearer: beside the foe, down-screen right, clear of its bar. */
const ARRIVED = /** @type {Pt} */ ([208, 166]);
/** The four quiet ones on one foe, decision 7's stack. @type {HexId[]} */
const QUIET = ["expose-defenses", "mark-of-death", "augury-of-death", "siphon-strength"];

// ---- the rows ------------------------------------------------------------------------
/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

// 0. family language
rows.push({
  name: "Family language: the scar, its slots beside the seep, the eleven tips",
  beats: [
    closeUp({
      them: { hexed: true },
      air: (c, t, V) =>
        V.scar(t, "expose-defenses", { slot: 1 }) +
        ctext(125, 206, "scar, 2.6x: charcoal, 6 u, slot 1 under the body", 8),
    }),
    threeUp([
      {
        them: { hexed: true },
        air: (c, t, V) => V.seep(t, { conditioned: true }) + V.scar(t, "mark-of-death"),
        label: "the seep and a scar",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "mark-of-death", { k: 0.45 }),
        label: "landing: drawn out",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.scars(t, QUIET),
        label: "four slots, left",
      },
    ]),
    tipGrid(DEADLY_HEXES.slice(0, 6), 3, 1.6, E16, 83, 112, 42, 58, 42),
    tipGrid(DEADLY_HEXES.slice(6), 3, 1.6, E16, 83, 112, 42, 58, 42),
  ],
  captions: [
    "The scar: steel's hex on a foe is the seep's charcoal (E, decision 5), a 6 u cut along the rim 4.6 u out, with E's thin iron line on it and a 0.5 u motion-grey rim round it, under the renderer's violet halo. It is shorter than the hone's 7.5 u, so four fit the lower left quarter 2.4 u apart. Charcoal, iron and the grey rim: the halo already says hex, the scar says whose and which.",
    "The slots: Seeping Wound keeps E's place at the lower right (slot 0). G's scars run left from it along the bottom, slot 1 straight under the body, 0.45 rad a step, screen-fixed. Each art finds its slot from `worn` in catalog order (`scarsOf`), so eleven arts agree without naming a neighbour. The landing draws the cut out over 300 ms, the tip last.",
    "The tips, 1 to 6: the seal (Shroud, a bar across the end), the guard parted (Expose Defenses, a gap), the drip tail (Enduring Toxin, beads off the tail), the cross-cut (Mark of Death), drawn thin with a grey streak (Siphon Speed), the hook turned in on the body (Assassin's Promise). Elites carry E's hairline: Shroud and the Promise here.",
    "The tips, 7 to 11: two ticks running off the tail (Shameful Fear), the scar frayed to three dashes (Mark of Insecurity, elite), a steel point aimed at the body (Augury of Death), the edge turned inward (Siphon Strength, elite), the wire run on to a barb (Scorpion Wire). Steel only on the two that cut and the one honed against them; the rest charcoal.",
  ],
});

// 1. Shroud of Silence
rows.push({
  name: "Shroud of Silence (10e, 0.75 s, 30 s; touch, elite): no spells 5 s; D's hand back, F's palm, the scar left under it",
  beats: [
    pair({ using: "off", air: castBar(ME, 0.6) + E.palmHeld(ME, FOE, 0.6) }),
    pair({
      using: "off",
      them: wearing("shroud-of-silence", { k: 0.7 }),
      air: E.palmLand(ME, FOE, { mark: "none", open: 1 }),
    }),
    pair({ them: wearing("shroud-of-silence") }),
    zoomRow([
      {
        using: "off",
        them: { hexed: true },
        air: (c, t, V) =>
          V.palmLand(c, t, { mark: "none", open: 1 }) + V.scar(t, "shroud-of-silence", { k: 0.7 }),
        label: "the touch",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "shroud-of-silence"),
        label: "worn: the seal",
      },
      {
        using: "off",
        air: (c, t, V) => V.palmLand(c, t, { mark: "lead" }),
        label: "Iron Palm, apart",
      },
    ]),
  ],
  captions: [
    "The cast: D's hand drawn back through the 0.75 s (D2's `PALM_CAST`, as F's three palms). A touch skill, so the `cast` hook is hers; the other ten hexes are spells and get no cast art.",
    "The touch: F's flat hand lands over nothing (no notch, no latch: `mark: \"none\"`) and the scar is drawn out from under its heel as the halo appears, the one `status-applied` of the message. A palm that hexes reads apart from Iron Palm and Mantis Touch by what is under it: no mark, and a cut left behind. Her own spells disabled 15 s is the bar's lock, no frame field (F gap 2).",
    "Worn: the scar with the seal, a charcoal bar across its leading end, and the elite hairline. Five seconds of no spells; the foe's cast bar simply never starts, nothing else to draw.",
    "Game zoom: the touch, the seal worn, Iron Palm beside it. At 1 px/unit the seal is a 3 px bar across a 6 px cut: the one tip that closes the scar rather than extends it.",
  ],
});

// 2. Expose Defenses
rows.push({
  name: "Expose Defenses (5e, 1 s, 25 s): her attacks on the foe cannot be blocked 9 s; the guard parted",
  beats: [
    pair({ them: wearing("expose-defenses", { k: 0.35 }), air: castBar(ME, 1) }),
    pair({ them: wearing("expose-defenses") }),
    pair({
      using: "main",
      them: wearing("expose-defenses"),
      air: E.thrust(ME, FOE, "main", {}) + hitStar(ME, FOE) + float(FOE, "31", FLOAT_DAMAGE),
    }),
    zoomRow([
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "expose-defenses", { k: 0.35 }),
        label: "landing",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "expose-defenses"),
        label: "worn: parted",
      },
      {
        using: "main",
        them: { hexed: true },
        air: (c, t, V) =>
          V.scar(t, "expose-defenses") + V.thrust(c, t, "main", {}) + hitStar(c, t, V),
        label: "a thrust, no block",
      },
    ]),
  ],
  captions: [
    "The cast: a 1 s spell at spell range, no projectile, no damage. The message carries one hit with `applied` holding the hex: the scar is drawn out along the rim over 300 ms as the halo appears. Nothing on her: the cast bar is the renderer's.",
    "Worn: the scar parted, a 1.8 u gap at its middle, the guard opened. Nine seconds; `endsOnSourceDeath`, so it goes with her, the plain fade.",
    "What it does shows elsewhere: her thrust on this foe never blocks, so J's block flare never appears while the parted scar is there. Nothing fires, nothing to draw but the absence; the hit's star and float are the renderer's.",
    "Game zoom: the landing, the parted scar, and a thrust landing where a block would have been. The gap is 2 px at 1 px/unit: it reads as two short cuts, which is the point.",
  ],
});

// 3. Enduring Toxin
rows.push({
  name: "Enduring Toxin (5e, 0.25 s, 10 s): -4 pips 5 s, renewed for 5 s while the foe moves; the drip tail, stretched by motion",
  beats: [
    pair({ them: wearing("enduring-toxin", { k: 0.4 }), air: castBar(ME, 1) }),
    pair({ them: wearing("enduring-toxin") }),
    pair({
      them: wearing("enduring-toxin", { moving: [1, 0] }),
      air: moving(FOE, [1, 0]),
    }),
    zoomRow([
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "enduring-toxin"),
        label: "still: three beads",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "enduring-toxin", { moving: [1, 0] }) + moving(t, [1, 0], 1),
        label: "moving: stretched",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "enduring-toxin") + V.scar(t, "shameful-fear", { slot: 2 }),
        label: "with Shameful Fear",
      },
    ]),
  ],
  captions: [
    "The cast: a quarter second, the scar drawn out over 300 ms at the landing, as every spell hex on this board. No earth, no green: degeneration has no colour of its own here, the health bar draining is the renderer's.",
    "Worn still: the scar with three charcoal beads dripping off its tail, 1.5 u apart, shrinking. The foe standing still is the foe letting it run out: five seconds.",
    "Worn moving: the mark reads the frame's `moving` (a unit vector while the body moved within 0.15 s, `arena-scene.ts:6521`); the tail stretches to four beads 2.6 u apart, the toxin behind them. The renewal sends nothing (`status.ts:5174` sets a full 5 s again): the stretch is the live read of `moving`, and `renewedAt` holds the scar whole, no redraw.",
    "Game zoom: still, moving, and beside Shameful Fear in slot 2 (both have tails: the toxin's beads and the fear's two ticks sit off opposite ends of their own scars, so two tails in neighbouring slots never touch).",
  ],
});

// 4. Mark of Death
rows.push({
  name: "Mark of Death (10e, 0.25 s, 20 s): the foe gains half from healing 8.8 s; the cross-cut",
  beats: [
    pair({ them: wearing("mark-of-death", { k: 0.4 }), air: castBar(ME, 1) }),
    pair({ them: wearing("mark-of-death") }),
    pair({
      them: wearing("mark-of-death", {}, { health: 0.5 }),
      air: float(FOE, "+42", FLOAT_HEAL),
    }),
    zoomRow([
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "mark-of-death", { k: 0.4 }),
        label: "landing",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "mark-of-death"),
        label: "worn: cross-cut",
      },
      {
        them: { hexed: true, health: 0.5 },
        air: (c, t, V) => V.scar(t, "mark-of-death") + float(t, "+42", FLOAT_HEAL, 1),
        label: "a heal, halved",
      },
    ]),
  ],
  captions: [
    "The cast: a quarter second, the scar drawn out at the landing. Nothing more; the spell's whole effect is in what the foe's heals do later.",
    "Worn: the scar with a short charcoal nick across its middle, halving it. 8.8 s. The clearest of the tips at game zoom: a cross is a cross at 1 px.",
    "What it does: a Monk's heal lands at half, and that is the renderer's green float reading smaller. No message under the hex's id; G draws nothing for a heal and the cross-cut stays the only sign.",
    "Game zoom: the landing, the cross-cut, a halved heal over the scar. Beside the seep's bead, which also says 'this hex is biting', the cross-cut is a shape, not a colour: the two never read as one another.",
  ],
});

// 5. Siphon Speed
rows.push({
  name: "Siphon Speed (5e, 1 s, 30 s): the foe 33% slower, she 33% faster, 13 s; drawn thin on them, her haste at her left shoulder",
  beats: [
    pair({ them: wearing("siphon-speed", { k: 0.35 }), air: castBar(ME, 1) }),
    pair({ them: wearing("siphon-speed"), me: { over: E.haste(ME) } }),
    pair({
      them: wearing("siphon-speed", {}, { x: FOE[0] + 10 }),
      me: { over: E.haste(ME), x: ME[0] - 6 },
      air: moving([FOE[0] + 10, FOE[1]], [1, 0]) + moving([ME[0] - 6, ME[1]], [1, 0]),
    }),
    zoomRow([
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "siphon-speed"),
        label: "the foe: drawn thin",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "siphon-speed") + V.haste(c),
        label: "her haste, left shoulder",
      },
      {
        them: { hexed: true },
        air: (c, t, V) =>
          V.haste(c) + V.wards(c, CRIT_WARDS.slice(0, 2), {}) + V.scar(t, "siphon-speed"),
        label: "with two hones",
      },
    ]),
  ],
  captions: [
    "The cast: 1 s, the scar drawn out at the landing. The message carries the foe's hit alone; `siphon-speed-haste` is put on her by the link (`simulation.ts:5137`) with no message, so the haste is drawn in by its own `onBody` on her, not by the impact.",
    "Worn, on them: the scar drawn thin (60% width) and a motion-grey streak pulled off its tail, 4.2 u out and back off the rim: the speed drawn out of them. On her: the haste, G's one worn mark on the Assassin, a grey streak 7 u long with a steel head at her left shoulder, up-screen of the scars' quarter. Her lower rim is what foes write on; what is hers sits above it.",
    "Both moving: the renderer's motion ticks behind each body; the foe's streak trails, her streak leads. The two marks are the same grey; the foe's is thin charcoal under it and hers is bare steel-headed: taken from, taken.",
    "Game zoom: the thin scar, her haste, and her haste beside two of E's hones up her right side. Her left shoulder is empty on every board before G, and no foe's mark reaches it: a hexed Assassin wears the streak and the scars without the two meeting.",
  ],
});

// 6. Assassin's Promise
rows.push({
  name: "Assassin's Promise (5e, 0.75 s, 45 s; elite): if the bearer dies within 13 s, 17 energy and all her skills recharged; the hook, then paid",
  beats: [
    pair({ them: wearing("assassins-promise", { k: 0.4 }), air: castBar(ME, 0.75) }),
    pair({ them: wearing("assassins-promise") }),
    pair({
      them: { down: true, health: 0, hexed: false },
      me: { over: E.promiseSpark(ME, 0.35) },
      air: float(ME, "+17", FLOAT_ENERGY),
    }),
    zoomRow([
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "assassins-promise"),
        label: "worn: the hook",
      },
      {
        them: { down: true, health: 0 },
        air: (c, t, V) => V.promiseSpark(c, 0.35) + float(c, "+17", FLOAT_ENERGY, 1),
        label: "paid: the spark",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "assassins-promise", { a: 0.4 }),
        label: "lapsed: the fade",
      },
    ]),
  ],
  captions: [
    "The cast: 0.75 s, the scar drawn out at the landing, with the elite hairline.",
    "Worn: the scar's leading end turned in on the body, a 2.6 u charcoal hook: the promise set, waiting on the death. Thirteen seconds; if the foe lives, the plain fade, nothing paid.",
    "Paid: the bearer dies, the trigger fires one message under the hex's id, `energy-gain` on her alone (`triggers.ts:433`). No hits in it (`combat-feedback.ts:444`), so the art sets `energyOnly` (`skill-signatures.ts:488`): the hook in energy blue flaring to a spark at her left shoulder, 300 ms. The recharge has no event; the body is the renderer's.",
    "Game zoom: the hook worn, the spark paid over a fallen foe, the hook lapsing. The spark is the one blue on an Assassin board, where it belongs: energy is the renderer's blue already.",
  ],
});

// 7. Shameful Fear
rows.push({
  name: "Shameful Fear (10e, 1 s, 10 s): the foe 10% faster, 17 damage a second while moving; the ticks, lit by motion",
  beats: [
    pair({ them: wearing("shameful-fear", { k: 0.4 }), air: castBar(ME, 1) }),
    pair({ them: wearing("shameful-fear") }),
    pair({
      them: wearing("shameful-fear", { moving: [1, 0] }),
      air: moving(FOE, [1, 0]) + float(FOE, "17", FLOAT_DAMAGE),
    }),
    zoomRow([
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "shameful-fear"),
        label: "still: dark ticks",
      },
      {
        them: { hexed: true },
        air: (c, t, V) =>
          V.scar(t, "shameful-fear", { moving: [1, 0] }) +
          moving(t, [1, 0], 1) +
          float(t, "17", FLOAT_DAMAGE, 1),
        label: "moving: lit, stung",
      },
      {
        them: { hexed: true },
        air: (c, t, V) =>
          V.seep(t, { conditioned: true }) + V.scar(t, "shameful-fear", { moving: [1, 0] }),
        label: "beside the seep",
      },
    ]),
  ],
  captions: [
    "The cast: 1 s, the scar drawn out at the landing. The foe is faster at once, and a frightened foe that stands still is safe: the mark must say both.",
    "Worn still: two charcoal ticks running off the scar's tail, a unit off the rim and angled apart, the feet of something fleeing. Dark while the foe stands.",
    "Worn moving: the ticks turn to steel's edge while `moving` is set, the sting shown live. The pulse (`simulation.ts:3243`) sends one message a second under the hex's id, with damage only when the foe moved; no `ImpactArt` sits on the id, so the renderer's float and burst play as for any hex and no second art does. The lit ticks and the float say one thing from two sides.",
    "Game zoom: dark, lit with the float, and beside the seep (Seeping Wound's bead is red and at its leading end; the fear's ticks are at its tail and never red).",
  ],
});

// 8. Mark of Insecurity
rows.push({
  name: "Mark of Insecurity (5e, 1 s, 10 s; elite): -4.2 pips, enchantments and stances expire 52% faster, 21 s; the scar frayed",
  beats: [
    pair({ them: wearing("mark-of-insecurity", { k: 0.4 }), air: castBar(ME, 1) }),
    pair({ them: wearing("mark-of-insecurity") }),
    pair({ them: wearing("mark-of-insecurity", {}, { ring: true, band: true }) }),
    zoomRow([
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "mark-of-insecurity", { k: 0.4 }),
        label: "landing",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "mark-of-insecurity"),
        label: "worn: frayed",
      },
      {
        them: { hexed: true, ring: true },
        air: (c, t, V) => V.scar(t, "mark-of-insecurity"),
        label: "under a brass ring",
      },
    ]),
  ],
  captions: [
    "The cast: 1 s, the scar drawn out at the landing, hairline on. Her non-Assassin skills disabled 5 s is the bar's lock, as Shroud's (gap).",
    "Worn: the scar frayed into three dashes under one continuous hairline: what the foe wears is coming apart faster. Twenty-one seconds, the longest hex on the board, so the fray will be seen on most bodies that carry it.",
    "What it does: the foe's enchantment ring and stance band run down at half their life. No message for that; the rings are the renderer's and their shorter life is not drawn. The fray is the only sign, and it is enough: a dashed cut under a brass ring reads 'this ring is in trouble'.",
    "Game zoom: landing, frayed, frayed under a ring. Three 1.2 u dashes with 1.2 u gaps, cut square: at 1 px/unit still three marks, the hairline joining them so they do not read as three hexes.",
  ],
});

// 9. Augury of Death
rows.push({
  name: "Augury of Death (5e, 1 s, 20 s; half range): under half health, Deep Wound 17 s and she steps to them, 29 s; the point, then driven in",
  beats: [
    pair({ far: true, them: wearing("augury-of-death", { k: 0.4, at: FAR }), air: castBar(ME, 1) }),
    pair({ them: wearing("augury-of-death") }),
    scene({
      actors: [
        her(ME, FOE, "none", { fade: 0.25, bar: false }),
        her(ARRIVED, FOE, "none", {}),
        foe(FOE, { hexed: true, health: 0.42, over: E.auguryStrike(FOE, 1, 0.5) }),
      ],
      air: cue(FOE, CUE.deepWound) + float(FOE, "Deep Wound", CUE.deepWound, S, -8),
    }),
    zoomRow([
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "augury-of-death"),
        label: "worn: the point",
      },
      {
        them: { hexed: true, health: 0.42 },
        air: (c, t, V) => V.auguryStrike(t, 1, 0.5) + cue(t, CUE.deepWound, 1),
        label: "fired: driven in",
      },
      {
        them: { health: 0.42 },
        air: (c, t, V) => V.auguryStrike(t, 1, 0.95) + cue(t, CUE.deepWound, 1),
        label: "after: the halo gone",
      },
    ]),
  ],
  captions: [
    "The cast: 1 s at half range, the scar drawn out at the far landing. Twenty-nine seconds of waiting is most of what this hex is.",
    "Worn: a steel point 2.8 u long at the scar's leading end, aimed at the body: the blade waiting under the rim. The one scar with steel on it before anything fires (Siphon Strength's edge is the other).",
    "Fired: the health drop (`triggers.ts:342`) sends one message under the hex's id: Deep Wound applied, `shadow-stepped` of her to them, the hex expired. G drives the point in: steel from the scar through the rim with a spark, 300 ms, the scar fading under it. The step is not drawn; board I owns the steel step (decision 3).",
    "Game zoom: the point worn, the point driven in with the cue, and the strike's end with the halo already gone (the hex expired on the same message). The strike is the one upright steel on a hexed foe, as Impale's blade is on a marked one.",
  ],
});

// 10. Siphon Strength
rows.push({
  name: "Siphon Strength (10e, 1 s, 10 s; elite): the foe's attacks -41, her crits on them +50%, 17 s; the edge turned",
  beats: [
    pair({ them: wearing("siphon-strength", { k: 0.4 }), air: castBar(ME, 1) }),
    pair({ them: wearing("siphon-strength") }),
    pair({
      using: "main",
      them: wearing("siphon-strength"),
      air: E.thrust(ME, FOE, "main", {}) + hitStar(ME, FOE) + float(FOE, "58", FLOAT_DAMAGE),
    }),
    zoomRow([
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "siphon-strength"),
        label: "worn: edge turned",
      },
      {
        them: { hexed: true },
        air: (c, t, V) =>
          V.scar(t, "siphon-strength") + V.hone(V.honePlace(c, 0), { kind: "edge" }),
        label: "her hone, their edge",
      },
      {
        using: "main",
        them: { hexed: true },
        air: (c, t, V) =>
          V.scar(t, "siphon-strength") + V.thrust(c, t, "main", {}) + hitStar(c, t, V),
        label: "a critical, D's star",
      },
    ]),
  ],
  captions: [
    "The cast: 1 s, the scar drawn out at the landing, hairline on.",
    "Worn: lit steel along the scar's inner side, the hone's edge turned on the foe: she is honed against them and they are blunted. The outer side keeps the elite hairline, so the scar is lit both sides, the only tip that is.",
    "What it does: their swings land soft (no event, the float is smaller), and her crits come half again as often: D's star under the attack's id, the renderer's. Nothing fires under the hex's id; the turned edge is the whole sign.",
    "Game zoom: the turned edge, the turned edge beside her own hone (same edge colour, opposite body: whetted on her, turned on them), and a critical landing. At 1 px/unit the inner edge is a bright line under a dark one, the hone reversed.",
  ],
});

// 11. Scorpion Wire
rows.push({
  name: "Scorpion Wire (5e, 1 s, 10 s; half range): more than 75' apart, she steps to them and they are knocked down, 17.6 s; the wire, then snapped",
  beats: [
    pair({ far: true, them: wearing("scorpion-wire", { k: 0.4, at: FAR }), air: castBar(ME, 1) }),
    pair({ far: true, them: wearing("scorpion-wire", { at: FAR }) }),
    scene({
      actors: [
        her(ME, FOE, "none", { fade: 0.25, bar: false }),
        her(ARRIVED, FOE, "none", {}),
        foe(FOE, { down: true, over: E.wireSnap(FOE, 1, 0.55) }),
      ],
    }),
    zoomRow([
      {
        them: { hexed: true },
        air: (c, t, V) => V.scar(t, "scorpion-wire"),
        label: "worn: the wire",
      },
      { them: { hexed: true }, air: (c, t, V) => V.wireSnap(t, 1, 0.2), label: "fired: taut, lit" },
      { them: { down: true }, air: (c, t, V) => V.wireSnap(t, 1, 0.6), label: "snapped: down" },
    ]),
  ],
  captions: [
    "The cast: 1 s at half range, `aftercast: false`, the scar drawn out at the far landing. The foe wears it close or far; it fires only far.",
    "Worn: a thin charcoal wire run off the scar's middle, 5.2 u, to a barb, outward and forward off the rim (0.4 rad off the normal). It points at nobody: the frame names no caster position. Nothing of it at either end, so the slot before and the seep never touch it.",
    "Fired: `#fireSourceApart` (`simulation.ts:3347`) sends one message under the hex's id: `shadow-stepped` of her to them, `knocked-down` on the bearer, the hex expired. G: the wire taut and lit for the first third, then snapped at its middle with a spark, two lit ends, the scar fading under it. The fall is the renderer's pose; the step is her body moved (decision 3).",
    "Game zoom: the wire worn, taut and lit, snapped over the fallen body. Snapped is the one moment a G mark is brighter than its halo, and the halo is gone the same frame.",
  ],
});

// 12. reads apart
rows.push({
  name: "Reads apart: the scar beside the seep and the hone; neighbours at 2.6x, moving; the bar line; the eleven at game zoom",
  beats: [
    threeUp([
      { them: { hexed: true }, air: (c, t, V) => V.scar(t, "mark-of-death"), label: "G's scar" },
      {
        them: { hexed: true },
        air: (c, t, V) => V.seep(t, { conditioned: true }),
        label: "E's seep",
      },
      { air: (c, t, V) => V.wards(c, CRIT_WARDS.slice(0, 1), {}), label: "E's hone, on her" },
    ]),
    closeUp({
      them: { hexed: true },
      air: (c, t, V) =>
        V.seep(t, { conditioned: true }) +
        V.scars(t, ["shroud-of-silence", "enduring-toxin", "shameful-fear", "scorpion-wire"], {
          moving: [1, 0],
        }) +
        moving(t, [1, 0], 2.6) +
        ctext(125, 206, "slots 0 to 4: seep, seal, toxin and fear moving, wire", 8),
    }),
    pair({
      them: {
        hexed: true,
        over: E.scars(FOE, ["shroud-of-silence", "augury-of-death", "scorpion-wire"]),
      },
      air: bands(FOE),
    }),
    tipGrid(DEADLY_HEXES, 4, 1, E1, 60, 66, 35, 38, 30),
  ],
  captions: [
    "Scar, seep, hone at 1.6x. The seep is the same charcoal, longer, at the lower right, with a red bead when it bites. The hone is on her, with a lit edge and a kind on it. The scar is on them, short, with a tip. Charcoal on a foe's lower rim is always a Deadly Arts hex.",
    "Neighbours at 2.6x, the worst case: the seep in slot 0, the seal, the toxin and the fear on a moving foe, the wire in slot 4. Every tail and the wire leave the rim outward: stretched beads, lit ticks and wire each read whole beside their cuts; nothing of one slot lies on the next. A Necromancer's leech or a Mesmer's pane on the same foe hangs at the head, not on the rim.",
    "The bar line (#5883): the dashed r+8 and the bar's column boxed. Every slot is below the body's centre, so no scar, tip, wire or tail reaches the band at any zoom; the halo above the bar is the renderer's. Eight facings change nothing: the slots are screen-fixed, as E's hones.",
    "The eleven at game zoom, one each: the seal, the gap, the beads, the cross, the thin streak, the hook, the ticks, the dashes, the point, the lit inner edge, the wire. Each differs in shape, not tone; four carry the hairline; the grey rim holds each on a dark floor.",
  ],
});

// 13. the stack
rows.push({
  name: "The stack: five on one foe; an 8v8's four Assassins on one Monk; a foe who is an Assassin; the whole at game zoom",
  beats: [
    closeUp({
      them: { hexed: true },
      air: (c, t, V) =>
        V.seep(t, { conditioned: true }) +
        V.scars(t, ["shroud-of-silence", "enduring-toxin", "mark-of-insecurity", "scorpion-wire"]),
    }),
    scene({
      actors: [
        her([40, 62], [125, 112], "none", { bar: false }),
        her([210, 62], [125, 112], "none", { bar: false }),
        her([40, 176], [125, 112], "none", { bar: false }),
        her([210, 176], [125, 112], "none", { bar: false }),
        hexed(
          [125, 112],
          ["expose-defenses", "siphon-speed", "augury-of-death", "siphon-strength"],
          {},
          { health: 0.6 },
        ),
      ],
      air: E.haste([40, 176]),
    }),
    pair({
      them: {
        hexed: true,
        over:
          E.wards(FOE, CRIT_WARDS.slice(0, 2), {}) +
          E.scars(FOE, ["mark-of-death", "siphon-strength"]),
      },
    }),
    zoomRow([
      {
        them: { hexed: true },
        air: (c, t, V) => V.seep(t, { conditioned: true }) + V.scars(t, QUIET),
        label: "five, bars on",
      },
      {
        them: { hexed: true },
        air: (c, t, V) => V.scars(t, QUIET) + V.scar(t, "scorpion-wire", { slot: 5, a: 0 }),
        label: "a fifth: not drawn",
      },
      {
        them: { hexed: true, ring: true, band: true },
        air: (c, t, V) => V.scars(t, ["siphon-strength", "augury-of-death"]),
        label: "ring, band, two",
      },
    ]),
  ],
  captions: [
    "Five on one foe at 2.6x: the seep at slot 0, then Shroud, Enduring Toxin, Mark of Insecurity and Scorpion Wire in slots 1 to 4. Each is told by its tip; the two hairlines mark the elites. The wire from slot 4 runs on leftward, into the left quarter, which nothing else uses.",
    "An 8v8: four Assassins on one Monk. Four hexes from four sources still take slots 1 to 4 in catalog order (`worn` has the ids, not the sources); a fifth and later are worn and not drawn (`SCARS_MOST`). The Monk's halo is one halo however many hexes. One Assassin wears her haste.",
    "A foe who is an Assassin: E's hones climb her right side from the lower right, G's scars run left along her bottom from the same point. Slot 0 is the shared corner: the seep and her first hone would meet there, E's rule for that stands (E, the stack). Everything else is apart by construction.",
    "Game zoom with bars: five on one foe; a fifth G hex absent from the drawing; two scars under a brass ring and a stance band (the ring at r+2.5 and the band inside it never reach 4.6 u out). Nothing on the rim is ambiguous at 1 px/unit: a dark cut below the body is a Deadly Arts hex, its tip says which.",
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
const HEADS = ["the cast, or the landing", "worn", "what it does, or fires", "at game zoom"];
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
/** The kit on a floor: three scars and the seep on one foe, her haste, a wire snapping on another. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([44, 88]);
  const b = /** @type {Pt} */ ([150, 76]);
  const c = /** @type {Pt} */ ([62, 186]);
  const d = /** @type {Pt} */ ([150, 160]);
  return scene({
    actors: [
      her(a, b, "none", { bar: false, over: E.haste(a) }),
      hexed(
        b,
        ["siphon-speed", "mark-of-death", "augury-of-death"],
        {},
        { bar: false, over: E.seep(b, { conditioned: true }) },
      ),
      her(c, d, "none", { bar: false }),
      foe(d, { bar: false, down: true, over: E.wireSnap(d, 1, 0.55) }),
    ],
  });
};
extraRow(
  rows.length,
  "Floors: the seep and three scars on one foe, her haste, a wire snapping, on the four shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: charcoal is the darkest thing on the cream and every cut reads; the grey rim sits between the two, quiet (2 against the cream), and the iron line is lost on the charcoal here as on every floor. The grey streaks sit a step under the floor's own grey, close: the steel head on her haste carries it.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the risk floor for charcoal, as on every Assassin board. The scar's 2.9 u of charcoal holds at 2 px as the seep's does; the tips are 1.3 u and over for this. The wire at 0.6 u is the one thin thing and reads by its barb and its lit snap. The rim is close to the sand's own grey; the charcoal carries the cut here.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the charcoal is 1.3 against the grass and the iron line 1.05 against the charcoal, so the grey rim (4.5 against the grass) is what draws each cut and each charcoal tip here. The steel point and the turned edge are the brightest things below a body on this floor.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the charcoal sinks into the stone (1.3) and the grey rim carries each scar alone, as the smear's rim carried F's flight. The hairlines, the steel tips and the lit ticks are untouched and brighter than the rim. A dark floor is where a tip-only difference is worth most.`,
      HALL,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: scars laid whole, the point and the wire as stills, the spark held, the tails at their still length",
  [
    [
      pair({ them: wearing("mark-of-insecurity", { k: 1 }), air: castBar(ME, 1) }),
      "The landing: the scar laid whole at the hit, 300 ms still, instead of drawn out along the rim. The hairline with it. As E's seep and hones under reduced motion.",
      STUDY,
    ],
    [
      pair({
        them: { hexed: true, health: 0.42, over: E.auguryStrike(FOE, 1, 0.3) },
        air: cue(FOE, CUE.deepWound),
      }),
      "Augury fired: the point driven in as one still, the spark at the rim, no run; it and the scar go together at the end. Scorpion Wire: the snapped wire as one still, no taut frame.",
      STUDY,
    ],
    [
      pair({
        them: { down: true, health: 0 },
        me: { over: E.promiseSpark(ME, 0.2) },
        air: float(ME, "+17", FLOAT_ENERGY),
      }),
      "The Promise paid: the hook in blue held still at her left shoulder for the 300 ms, no flare growing. The float is the renderer's.",
      STUDY,
    ],
    [
      pair({ them: wearing("enduring-toxin", { moving: [1, 0] }), air: moving(FOE, [1, 0]) }),
      "The tails: the toxin's beads and the fear's ticks still read `moving`, since that is a state and not motion: the stretched tail and the lit ticks are shown, they just do not animate between the two. The haste on her is a still already.",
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
    "#5273 Assassin slice, board G: Deadly Arts, the hexes. The scar and its eleven tips, her haste, the two payoffs that fire",
    15,
    "#e6edf3",
  ) +
  text(
    LEFT,
    44,
    `${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, three-ups 1.6x, game 1 px/unit. G1: scar on all eleven, ten landings; G2: rows 6, 9, 11 fire; G3: row 1, her haste. Halo, floats, cues, pose, bars: the renderer's`,
    10,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 58, h, 9, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 30,
    `scar: charcoal ${SHADOW.cast} with iron ${STEEL.ironDark} · tips in charcoal, steel ${STEEL.steel} and edge ${STEEL.edge} on the point and the turned edge · motion grey ${STEEL.motion} · energy ${STEEL.energy} · hairline ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 17,
    `borrowed: E's hone place, seep and halo · D's hand back · F's palm · scar 6 u at r+4.6, slots 0.45 rad from straight down, four at most · haste 7 u at her left shoulder`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-hexes-study", svg, W);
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
