// Steel ways study, Shadow Arts board J (#6011, epic #5273): the five stances
// (Dash, Dark Escape, Shadow of Haste, Unseen Fury, Smoke Powder Defense) and
// the seven enchantments (Shadow Refuge, Shroud of Distress, Feigned
// Neutrality, Way of Perfection, Way of the Fox, Way of the Lotus, Shadow
// Form) an Assassin wears. The Warrior's marks with their shadow behind them,
// a shade for the plain six, a star on the ground for the elite.
// Renders docs/art/5273-steel-ways-study.png; no args.
//
// Shared with A and E to I: the hones, the haste, the step, the stitches, the
// powder, the floats, the cues, the bars. Row 0 is the family, 1 to 12 the
// twelve, 13 reads apart, 14 the stack and the load; then the floors and
// reduced motion.
//
//   skill                 cost  cast    recharge  what it does to her (rank 12)
//   Dash                  5e    0 s     6 s       stance 3 s: 50% faster
//   Dark Escape           5e    0 s     30 s      stance 13 s: 25% faster, half damage; ends when she hits
//   Shadow of Haste       5e    0 s     45 s      stance 34 s: 15% faster; at its end she steps back
//   Unseen Fury           5e    0 s     45 s      stance 51 s: Blind foes cannot block her
//   Smoke Powder Defense  5e    0 s     20 s      stance 8 s: next hit halved, adjacent foes Blind 5 s
//   Shadow Refuge         5e    1 s     8 s       6 s: +9 Health pips; at its end +88 if she is attacking
//   Shroud of Distress    10e   1 s     45 s      54 s: under half Health, 75% to block
//   Feigned Neutrality    5e    0.25 s  25 s      8.8 s: +7 Health pips, +80 armour; ends when she acts
//   Way of Perfection     5e    0.25 s  30 s      60 s: 34 Health for each critical
//   Way of the Fox        5e    0.25 s  30 s      30 s: her next 5 attacks cannot be blocked
//   Way of the Lotus      5e    0.25 s  20 s      20 s: her next dual attack gives 17 Energy
//   Shadow Form (E)       10e   1 s     60 s      13 s: foes' spells fail, attacks miss; then down to 41 Health

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { arcaneMantraVocab } from "./arcane-mantra-vocab.mjs";
import { holyGuardVocab } from "./holy-guard-vocab.mjs";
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
import { SHADOW_WAYS, steelWayVocab } from "./steel-way-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelWayVocab>} Vocab */
/** @typedef {import("./steel-way-vocab.mjs").ShadowStance} ShadowStance */

const S = 2;
const PW = 250;
const PH = 220;
const E = steelWayVocab(S);
const E16 = steelWayVocab(1.6);
const E1 = steelWayVocab(1);
const { BODY, STEEL, SHADOW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add, on } = E;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_HEAL = "#7ee787";
const FLOAT_HURT = "#ff7b72";
const FLOAT_ENERGY = "#79c0ff";
const CUE = { blind: "#4b5563" };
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
  const V = steelWayVocab(Z);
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
// ---- the renderer's pieces that stay under F -----------------------------------------------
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
 * Her at 2.6x, alone, everything on: `worn` shades and what `over` adds; `form` puts the star under her.
 * @param {readonly string[]} worn @param {(c: Pt, V: Vocab) => string} over @param {boolean} [form]
 */
const closeUp = (worn, over, form = false) => {
  const V = steelWayVocab(2.6);
  const c = /** @type {Pt} */ ([125, 112]);
  return scene({
    Z: 2.6,
    actors: [
      her(
        c,
        add(c, [1, 0], 90),
        "none",
        {
          bar: false,
          ring: true,
          under: form ? V.form(c) : "",
          over: V.shades(c, worn, { live: true }) + over(c, V),
        },
        V,
      ),
    ],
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

const LEFT_AT = /** @type {Pt} */ ([44, 164]);
const NAMED = /** @type {Pt} */ ([192, 86]);
/**
 * The step back at `k`: the cut where she was, the shells where she is.
 * @param {Pt} from @param {Pt} at @param {number} k @param {Actor[]} more
 */
const back = (from, at, k, more) =>
  scene({
    ground: E.left(from, at, k),
    actors: [her(at, from, "none", { health: 0.6, over: E.shut(from, at, k) }), ...more],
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
/** @type {Record<string, string>} */
const SHORT = {
  "shadow-refuge": "Refuge",
  "shroud-of-distress": "Shroud",
  "way-of-the-lotus": "Lotus",
  "feigned-neutrality": "Feigned",
  "way-of-the-fox": "Fox",
  "way-of-perfection": "Perfection",
};
/** Shadow Form at 3x for row 0. */
const formBig = () => {
  const V = steelWayVocab(3);
  const c = /** @type {Pt} */ ([125, 110]);
  return her(c, add(c, [1, 0], 90), "none", { bar: false, under: V.form(c) }, V);
};
// ---- J's pieces ----------------------------------------------------------------------------
const RIGHT = /** @type {Pt} */ ([1, 0]);
/** The way a runner goes on this board: right and a little up, as she crosses the pitch. */
const RUN = /** @type {Pt} */ ([0.97, -0.24]);
/** All eight facings, clockwise from right. */
const WHEEL = Array.from({ length: 8 }, (_, i) => on([0, 0], 1, (i * Math.PI) / 4));
/**
 * She at `p` in one of the five stances, running or standing along `v`.
 * @param {Pt} p @param {ShadowStance} id
 * @param {{ v?: Pt, run?: boolean, V?: Vocab, more?: Partial<Actor>, over?: string }} [o]
 */
const inStance = (p, id, o = {}) => {
  const V = o.V ?? E;
  const v = o.v ?? RUN;
  const run = o.run ?? true;
  return her(
    p,
    add(p, v, 60),
    "none",
    {
      ...o.more,
      under: run ? V.streaks(p, v) : "",
      over: V.stanceBand(p) + V.stanceMark(p, v, id, run) + (o.over ?? ""),
    },
    V,
  );
};
/**
 * She at `p` wearing shades, the brass ring under them.
 * @param {Pt} p @param {readonly string[]} worn
 * @param {{ t?: Pt, V?: Vocab, live?: boolean, flare?: number, more?: Partial<Actor>, over?: string,
 *   using?: "main" | "off" | "both" | "none" }} [o]
 */
const inShade = (p, worn, o = {}) => {
  const V = o.V ?? E;
  return her(
    p,
    o.t ?? add(p, RIGHT, 60),
    o.using ?? "none",
    { ring: true, ...o.more, over: V.shades(p, worn, o) + (o.over ?? "") },
    V,
  );
};
/** She at `p` in Shadow Form. @param {Pt} p @param {{ lit?: number, k?: number, V?: Vocab, more?: Partial<Actor>, over?: string }} [o] */
const inForm = (p, o = {}) =>
  her(
    p,
    add(p, RIGHT, 60),
    "none",
    { ring: true, ...o.more, under: (o.V ?? E).form(p, o), over: o.over ?? "" },
    o.V ?? E,
  );
/** She at game zoom with no band and no ring, only `over`. @param {Pt} p */
const bare1 = (p, over = "") => her(p, add(p, RIGHT, 60), "none", { over }, E1);
/** One game-zoom cell of `small` holding one actor. @param {string} label @param {(p: Pt) => Actor} draw */
const cell = (label, draw) => ({
  label,
  draw: (/** @type {Pt} */ p) => ({ actors: [draw(p)] }),
});
const MID = /** @type {Pt} */ ([132, 122]);
/** The shut shells on a body from both sides, the refusal's. @param {Pt} p */
const shells = (p, k = 0.4, V = E) => V.shut(add(p, RIGHT, -80), p, k);

// ---- the rows ------------------------------------------------------------------------
/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

// 0. family language
rows.push({
  name: "Family language: the Warrior's marks with a shadow behind them; the shade; the star; the parted mark",
  beats: [
    scene({
      Z: 1.6,
      actors: [
        inStance([78, 62], "dash", { V: E16, v: RIGHT, more: { bar: false } }),
        inStance([190, 62], "unseen-fury", { V: E16, v: RIGHT, run: false, more: { bar: false } }),
        inStance([78, 150], "shadow-of-haste", { V: E16, v: RIGHT, more: { bar: false } }),
        inStance([190, 150], "smoke-powder-defense", {
          V: E16,
          v: RIGHT,
          run: false,
          more: { bar: false },
        }),
      ],
      air:
        ctext(70, 104, "stride", 8) +
        ctext(190, 104, "teeth", 8) +
        ctext(70, 192, "stride and tie", 8) +
        ctext(190, 192, "flanks", 8),
    }),
    scene({
      Z: 1.6,
      actors: SHADOW_WAYS.map((id, i) =>
        inShade([48 + (i % 3) * 80, 54 + Math.floor(i / 3) * 96], [id], {
          V: E16,
          live: true,
          more: { bar: false, ring: false },
        }),
      ),
      air: SHADOW_WAYS.map((id, i) =>
        ctext(48 + (i % 3) * 80, 98 + Math.floor(i / 3) * 96, SHORT[id], 8),
      ).join(""),
    }),
    scene({ Z: 3, actors: [formBig()] }),
    scene({
      actors: [
        her([66, 110], [180, 110], "none", {
          bar: false,
          over: E.stanceParted([66, 110], RIGHT, "dash", 0.35),
        }),
        her([184, 110], [240, 110], "none", {
          bar: false,
          over: E.shadeParted([184, 110], "way-of-the-lotus", 0.35),
        }),
      ],
      air: ctext(66, 178, "a stance's mark", 8) + ctext(184, 178, "a shade", 8),
    }),
  ],
  captions: [
    "Steel's own marks, stride and teeth, each with its shadow set behind it. What only Shadow Arts has is charcoal: lines of shadow behind a stride, the cut that ties her to a place, plates at the flanks, a smear under the teeth.",
    "The shade: a charcoal lens up her left side, where E's hones go up her right. The sign on it is steel: stitches heal, a lid is armour, a star is a critical, a point goes through, a bead is Energy, a lit edge blocks.",
    "Shadow Form alone lies on the ground: a star of eight blades to r+12 with the elite hairline inside its edge. Its size makes it the one mark of the twelve a spectator can call from across the pitch.",
    "The parted mark: a stance or shade that her own act spends is cut in two and slips apart, 250 ms, as her shadow is when she steps. A Warrior throws the mark forward; she cuts it. What runs out only fades.",
  ],
});

// 1. Dash
rows.push({
  name: "Dash (5e, stance, 6 s): she moves 50% faster for 3 s, past the speed cap",
  beats: [
    scene({ actors: [inStance(MID, "dash", { run: false })] }),
    scene({ actors: [inStance([170, 112], "dash")] }),
    scene({
      actors: [
        inStance([170, 112], "dash", {}),
        her([64, 170], [120, 150], "none", { bar: false, fade: 0.25 }),
      ],
    }),
    small([
      cell("standing", (p) => inStance(p, "dash", { V: E1, run: false })),
      cell("running", (p) => inStance([p[0] + 14, p[1]], "dash", { V: E1, v: RIGHT })),
      cell("running up", (p) => inStance(p, "dash", { V: E1, v: [0, -1] })),
    ]),
  ],
  captions: [
    "Taken at once, no cast: Steel's pale ring for 150 ms, then the band. Standing, the stride is one short spur folded on the band at her back, its shadow under it.",
    "Running: two spurs, and four lines of her own shadow drawn out 27 u behind her between the renderer's pale streaks. No other stride has four.",
    "At 50% she covers 135 u in the first half second, so the lines must not lag: they hang on her, not on the ground. Three seconds later all of it fades with the band, 300 ms.",
    "Game zoom: the dark behind her is what separates Dash from a Warrior's Sprint. Running up the screen the lines hang below her, the clearest case.",
  ],
});

// 2. Dark Escape
rows.push({
  name: "Dark Escape (5e, stance, 30 s): 25% faster and half damage for 13 s; it ends when she hits",
  beats: [
    scene({ actors: [inStance(MID, "dark-escape", { run: false })] }),
    scene({ actors: [inStance([158, 112], "dark-escape")] }),
    pair({
      using: "main",
      me: { over: E.stanceParted(ME, dir(ME, FOE), "dark-escape", 0.4) },
      air: E.thrust(ME, FOE) + float(FOE, "-41"),
    }),
    small([
      cell("standing", (p) => inStance(p, "dark-escape", { V: E1, run: false })),
      cell("running", (p) => inStance([p[0] + 8, p[1]], "dark-escape", { V: E1, v: RIGHT })),
      cell("parted", (p) => bare1(p, E1.stanceParted(p, RIGHT, "dark-escape", 0.3))),
    ]),
  ],
  captions: [
    "Two charcoal plates on the band at her flanks, a thin steel line on each: half of every blow. They are shadow where Defy Pain's four are iron, and they keep out of her way at front and back.",
    "Running: the stride with two lines of shadow, 18 u. The plates tell it from Dash at any speed; they turn with her.",
    "Her own hit ends it. The plates and the spur are cut in two and slip apart, 250 ms, steel on the cut. She sees that she paid for the blow. A miss does not end it.",
    "Game zoom: the plates widen her by 4 u either side. Parted, the halves are gone before her next swing.",
  ],
});

// 3. Shadow of Haste
rows.push({
  name: "Shadow of Haste (5e, stance, 45 s): 15% faster for 34 s; when it ends she steps back to where she took it",
  beats: [
    scene({ actors: [inStance([158, 112], "shadow-of-haste")] }),
    back(NAMED, LEFT_AT, 0.16, [foe([216, 40], { bar: false })]),
    back(NAMED, LEFT_AT, 0.5, [foe([216, 40], { bar: false })]),
    small([
      cell("standing", (p) => inStance(p, "shadow-of-haste", { V: E1, run: false })),
      cell("running", (p) => inStance([p[0] + 12, p[1]], "shadow-of-haste", { V: E1, v: RIGHT })),
      cell("back again", (p) => bare1(p, E1.shut(add(p, [0.8, -0.6], 90), p, 0.35))),
    ]),
  ],
  captions: [
    "The stride with two short lines, and behind it H's cut in small: a shadow already parted, trailing her on the end of the stride. It says she is tied to a place. Where the place is stays unmarked: no frame field knows it.",
    "The end, for whatever reason but death: H's step turned round. The shadow is cut where she fought, and the shells close where she started, 34 s ago or one.",
    "Nothing joins the two ends. The band, spurs and tie do not fade where she was: the look follows her body, which has already gone, and fades there under the shells.",
    "Game zoom: the tie standing, running, and the return. The two halves are a dark dot with a bright seam, and no other stride has one.",
  ],
});

// 4. Unseen Fury
rows.push({
  name: "Unseen Fury (5e, stance, 45 s): for 51 s Blind foes cannot block her",
  beats: [
    scene({ actors: [inStance(MID, "unseen-fury", { run: false })] }),
    scene({ actors: [inStance([150, 112], "unseen-fury")] }),
    pair({
      using: "main",
      me: { over: E.stanceBand(ME) + E.stanceMark(ME, dir(ME, FOE), "unseen-fury", false) },
      them: { over: cue(FOE, CUE.blind) },
      air: E.thrust(ME, FOE) + float(FOE, "-41"),
    }),
    small([
      cell("standing", (p) => inStance(p, "unseen-fury", { V: E1, run: false })),
      cell("facing down", (p) => inStance(p, "unseen-fury", { V: E1, run: false, v: [0, 1] })),
      cell("facing left", (p) => inStance(p, "unseen-fury", { V: E1, run: false, v: [-1, 0] })),
    ]),
  ],
  captions: [
    "Three of Steel's teeth at the band's front, set in a ragged grey smear edged in charcoal: the same grey I lays across a blinded foe's eyes. The teeth nobody sees coming.",
    "It gives no speed, so there is no stride. The pale streaks behind her are the renderer's, for any body moving in a stance.",
    "A hit on a Blind foe is a plain hit. The wire does not say that it would have been blocked, so nothing is drawn for it. The mark and the Blind cue are both on the screen before the blow.",
    "Game zoom: the smear is a grey patch ahead of her, with the teeth standing out of it. It turns with her facing.",
  ],
});

// 5. Smoke Powder Defense
const POWDER_AT = /** @type {Pt} */ ([122, 122]);
const POWDER_FOES = /** @type {Pt[]} */ ([
  [174, 102],
  [92, 170],
]);
const powder = (/** @type {number} */ k, /** @type {boolean} */ foes) =>
  scene({
    actors: [
      her(POWDER_AT, POWDER_FOES[0], "none", {
        over: E.stanceParted(POWDER_AT, dir(POWDER_AT, POWDER_FOES[0]), "smoke-powder-defense", k),
      }),
      ...(foes
        ? POWDER_FOES.map((p, i) =>
            foe(p, { bar: i === 0, over: E.eyes(p) + (i === 0 ? cue(p, CUE.blind) : "") }),
          )
        : []),
    ],
    air: E.burst(POWDER_AT, prng(11), k),
  });
rows.push({
  name: "Smoke Powder Defense (5e, stance, 20 s): for 8 s the next attack to hit her does half, and adjacent foes are Blinded 5 s",
  beats: [
    scene({ actors: [inStance(MID, "smoke-powder-defense", { run: false })] }),
    powder(0.35, true),
    powder(0.35, false),
    small([
      cell("waiting", (p) => inStance(p, "smoke-powder-defense", { V: E1, run: false })),
      {
        label: "struck",
        draw: (p) => ({
          actors: [bare1(p, E1.stanceParted(p, RIGHT, "smoke-powder-defense", 0.35))],
          air: E1.burst(p, prng(11), 0.35),
        }),
      },
      cell("a foe blinded", (p) => foe(p, { over: E1.eyes(p) })),
    ]),
  ],
  captions: [
    "Dark Escape's plates again, thicker and loaded: grey grains lie on them and there is no steel. Half of one blow, with powder behind it.",
    "The blow that hits her breaks the plates, and the powder goes up round her: I's burst, 300 ms, out to the adjacent radius, and I's smear over each blinded foe's eyes for 500.",
    "An archer hit her and nobody was adjacent: the plates break and the burst goes up all the same. No smear, no cue. The stance was spent and she must see it.",
    "Game zoom: waiting, struck, and one blinded foe. The grains tell it from Dark Escape; so does the missing stride.",
  ],
});

// 6. Shadow Refuge
rows.push({
  name: "Shadow Refuge (5e, 1 s, 8 s): 9 pips of Health regeneration for 6 s; at its end 88 Health if she is attacking",
  beats: [
    scene({ actors: [inShade(MID, ["shadow-refuge"], { more: { health: 0.4 } })] }),
    pair({
      using: "main",
      me: { health: 0.75, over: E.stitches(ME, [ME[0], ME[1] + 60], 0.5) },
      air: E.thrust(ME, FOE) + float(ME, "+88", FLOAT_HEAL),
    }),
    scene({
      actors: [
        her(MID, add(MID, RIGHT, 60), "none", {
          health: 0.6,
          over: E.shade(MID, "shadow-refuge", { a: 0.4 }),
        }),
      ],
    }),
    small([
      cell("worn", (p) => inShade(p, ["shadow-refuge"], { V: E1 })),
      cell("healed", (p) => bare1(p, E1.stitches(p, [p[0], p[1] + 60], 0.5))),
      cell("not healed", (p) => bare1(p)),
    ]),
  ],
  captions: [
    "The shade with two steel stitches across it, the sewing I closes a wound with. It draws out from its middle in 150 ms as the cast ends. The pips themselves are on the bar.",
    "The end while she fights: I's six stitches on her, upright, 400 ms, and the renderer's number. The small sewing becomes the large one. A strip pays too, so it is drawn on any end.",
    "The end while she does not: the shade fades, 300 ms, and that is all. No mark for a heal that did not come, I's rule.",
    "Game zoom: worn, paid, not paid. It is worn 6 s of every 9, so it stays small.",
  ],
});

// 7. Shroud of Distress
rows.push({
  name: "Shroud of Distress (10e, 1 s, 45 s): for 54 s, while she is under half Health, 75% to block attacks",
  beats: [
    scene({ actors: [inShade(MID, ["shroud-of-distress"], { more: { health: 0.9 } })] }),
    scene({
      actors: [inShade(MID, ["shroud-of-distress"], { live: true, more: { health: 0.35 } })],
    }),
    pair({
      me: {
        ring: true,
        health: 0.35,
        over: E.shades(ME, ["shroud-of-distress"], { live: true, flare: 0.3 }),
      },
      air: float(ME, "block"),
    }),
    small([
      cell("over half", (p) => inShade(p, ["shroud-of-distress"], { V: E1 })),
      cell("under half", (p) =>
        inShade(p, ["shroud-of-distress"], { V: E1, live: true, more: { health: 0.35 } }),
      ),
      cell("a block", (p) =>
        inShade(p, ["shroud-of-distress"], { V: E1, flare: 0.3, more: { health: 0.35 } }),
      ),
    ]),
  ],
  captions: [
    "Over half Health the shade is bare. It is the only one of the six with nothing on it: it is not doing anything yet.",
    "Under half, a steel edge lights along its outer side and stays while it holds. A foe can read both the bar and the edge before choosing to swing. This asks for one new frame field, her health.",
    "A block: the edge goes to spark in a pale glow, 300 ms, E's flare. The word is the renderer's. A block she owes to something else flares it too, as Critical Defenses' does.",
    "Game zoom: off, on, blocking. Off and on differ by one bright line; the bar beside it says the same.",
  ],
});

// 8. Feigned Neutrality
rows.push({
  name: "Feigned Neutrality (5e, 0.25 s, 25 s): 7 pips and 80 armour for 8.8 s; it ends when she hits or uses a skill",
  beats: [
    scene({ actors: [inShade(MID, ["feigned-neutrality"], { more: { health: 0.4 } })] }),
    pair({
      using: "main",
      me: { over: E.shadeParted(ME, "feigned-neutrality", 0.35) },
      air: E.thrust(ME, FOE) + float(FOE, "-41"),
    }),
    scene({
      actors: [
        her(MID, add(MID, RIGHT, 60), "none", {
          over: E.shade(MID, "feigned-neutrality", { a: 0.4 }),
        }),
      ],
    }),
    small([
      cell("worn", (p) => inShade(p, ["feigned-neutrality"], { V: E1 })),
      cell("parted", (p) => bare1(p, E1.shadeParted(p, "feigned-neutrality", 0.3))),
      cell("with Refuge", (p) => inShade(p, ["shadow-refuge", "feigned-neutrality"], { V: E1 })),
    ]),
  ],
  captions: [
    "Refuge's two stitches under an iron lid: healing, and armour over it. The lid is the only iron on a shade.",
    "She hit, or used any skill: the shade is cut across and its halves slip apart, 250 ms. It was her own doing and the mark says so. A swing that misses does not end it.",
    "Run out or stripped: the plain fade, 300 ms, as every shade.",
    "Game zoom: worn, parted, and beside Shadow Refuge. The lid makes this one thicker and brighter on its outer side.",
  ],
});

// 9. Way of Perfection
rows.push({
  name: "Way of Perfection (5e, 0.25 s, 30 s): for 60 s each critical hit gives her 34 Health",
  beats: [
    scene({ actors: [inShade(MID, ["way-of-perfection"], { more: { health: 0.6 } })] }),
    pair({
      using: "main",
      me: { ring: true, over: E.shades(ME, ["way-of-perfection"]) },
      air:
        E.thrust(ME, FOE) + E.critFlash(ME, FOE) + float(FOE, "-58") + float(ME, "+34", FLOAT_HEAL),
    }),
    scene({
      actors: [inShade(MID, ["way-of-perfection"], { over: E.ward(MID, "way-of-the-master") })],
    }),
    small([
      cell("worn", (p) => inShade(p, ["way-of-perfection"], { V: E1 })),
      cell("facing left", (p) =>
        inShade(p, ["way-of-perfection"], { V: E1, t: add(p, RIGHT, -60) }),
      ),
      cell("with a hone", (p) =>
        inShade(p, ["way-of-perfection"], { V: E1, over: E1.ward(p, "way-of-the-master") }),
      ),
    ]),
  ],
  captions: [
    "A four-point star on the shade: the critical's own star, in steel where the hit's is gold.",
    "A critical: the renderer's star on the foe and its number on her, in one message. J adds nothing. Three things already happen in that instant and a fourth would cover one of them.",
    "Beside Way of the Master, E's hone for the critical chance: the bright edge right, the dark star left. One makes criticals, the other lives off them.",
    "Game zoom: the star is 8 u across and stands a little out of the lens. The side never changes with her facing.",
  ],
});

// 10. Way of the Fox
rows.push({
  name: "Way of the Fox (5e, 0.25 s, 30 s): for 30 s her next 5 attacks cannot be blocked",
  beats: [
    scene({ actors: [inShade(MID, ["way-of-the-fox"])] }),
    pair({
      using: "main",
      me: { ring: true, over: E.shades(ME, ["way-of-the-fox"]) },
      air: E.thrust(ME, FOE) + float(FOE, "-41"),
    }),
    pair({
      using: "main",
      me: { over: E.shadeParted(ME, "way-of-the-fox", 0.35) },
      air: E.thrust(ME, FOE) + float(FOE, "-41"),
    }),
    small([
      cell("worn", (p) => inShade(p, ["way-of-the-fox"], { V: E1 })),
      cell("parted", (p) => bare1(p, E1.shadeParted(p, "way-of-the-fox", 0.3))),
      cell("ran out", (p) => bare1(p, E1.shade(p, "way-of-the-fox", { a: 0.4 }))),
    ]),
  ],
  captions: [
    "A steel point driven out through the shade: nothing stops it. It is the only sign that leaves the lens, to r+11.",
    "Attacks one to four: plain hits. The wire says neither that a block was passed nor how many are left, so the mark does not pretend to know.",
    "The fifth attack ends it, whether it hits or not: the shade is cut in two along the point. That is the count's one sure moment.",
    "Game zoom: worn, spent, and run out. Spent slips apart with a bright cut; run out only pales.",
  ],
});

// 11. Way of the Lotus
rows.push({
  name: "Way of the Lotus (5e, 0.25 s, 20 s): within 20 s her next dual attack to hit gives 17 Energy",
  beats: [
    scene({ actors: [inShade(MID, ["way-of-the-lotus"])] }),
    pair({
      using: "both",
      me: { over: E.shadeParted(ME, "way-of-the-lotus", 0.25) },
      air:
        E.thrust(ME, FOE) + E.glint(ME, FOE) + float(FOE, "-72") + float(ME, "+17", FLOAT_ENERGY),
    }),
    scene({
      actors: [
        her(MID, add(MID, RIGHT, 60), "none", {
          over: E.shade(MID, "way-of-the-lotus", { a: 0.4 }),
        }),
      ],
    }),
    small([
      cell("worn", (p) => inShade(p, ["way-of-the-lotus"], { V: E1 })),
      cell("paid", (p) =>
        bare1(p, E1.shadeParted(p, "way-of-the-lotus", 0.25) + E1.glint(p, add(p, RIGHT, 60))),
      ),
      cell("Lotus and Fox", (p) => inShade(p, ["way-of-the-lotus", "way-of-the-fox"], { V: E1 })),
    ]),
  ],
  captions: [
    "Two short edges and an Energy bead between them: the dual, and what it pays. The only blue on her before a glint.",
    "The dual hits: A's glint, a blue star at her hand with two motes going in, and the shade parted. The parting plays from the end beat, the glint from the gain's own message.",
    "No dual in 20 s: the shade fades with its bead. Nothing was paid.",
    "Game zoom: worn, paid, and beside Way of the Fox. The bead is 3 u and reads as a blue dot.",
  ],
});

// 12. Shadow Form
rows.push({
  name: "Shadow Form (elite, 10e, 1 s, 60 s): for 13 s foes' spells on her fail and attacks miss; at its end she keeps 41 Health",
  beats: [
    scene({ actors: [inForm(MID)] }),
    scene({ actors: [inForm(MID, { lit: 8, over: shells(MID) })] }),
    scene({
      actors: [
        her(MID, add(MID, RIGHT, 60), "none", { health: 0.08, over: E.formEnd(MID, 0.2, true) }),
      ],
      air: float(MID, "-412", FLOAT_HURT),
    }),
    small([
      cell("worn", (p) => inForm(p, { V: E1 })),
      cell("a spell fails", (p) => inForm(p, { V: E1, lit: 8, over: shells(p, 0.4, E1) })),
      cell("an attack misses", (p) => inForm(p, { V: E1, lit: 4 })),
    ]),
  ],
  captions: [
    "A star of eight blades under her, drawn out from her rim in 200 ms as the cast ends, still for its 13 s. It is ground art, so bodies cross it and the rim stays free for hones and shades.",
    "A foe's spell on her fails: all eight edges light and H's shells snap shut on her, 300 ms. It is the picture of a step she did not need to take. A miss lights every other edge, 250 ms, no shells.",
    "The end: the star is drawn back to her rim and H's cut crosses her, 400 ms, its seam red with the Health she loses. At 41 Health or less nothing is lost, and the seam is steel.",
    "Game zoom: worn, refusing a spell, evading a blow. The star is 52 u across: twice her body, and no other worn mark of hers is.",
  ],
});

// 13. reads apart
const warrior = (/** @type {Pt} */ p, /** @type {string} */ mark, V = E16, run = false) =>
  /** @type {Actor} */ ({
    x: p[0],
    y: p[1],
    team: C.friend,
    bar: false,
    under: run ? V.streaks(p, RIGHT) : "",
    over: V.stanceBand(p) + mark,
  });
const H16 = holyGuardVocab(1.6);
const M16 = arcaneMantraVocab(1.6);
rows.push({
  name: "Reads apart: from the Warrior's stances, from E's hones, from the other refusals, and at eight facings",
  beats: [
    scene({
      Z: 1.6,
      actors: [
        warrior([74, 56], E16.stride([74, 56], RIGHT), E16, true),
        inStance([192, 56], "dash", { V: E16, v: RIGHT, more: { bar: false } }),
        warrior([74, 146], E16.plate([74, 146])),
        inStance([192, 146], "dark-escape", {
          V: E16,
          v: RIGHT,
          run: false,
          more: { bar: false },
        }),
      ],
      air:
        ctext(74, 98, "Sprint", 8) +
        ctext(192, 98, "Dash", 8) +
        ctext(74, 188, "Defy Pain", 8) +
        ctext(192, 188, "Dark Escape", 8),
    }),
    scene({
      Z: 1.6,
      actors: [
        inShade([66, 96], SHADOW_WAYS.slice(0, 3), { V: E16, live: true, more: { bar: false } }),
        her(
          [184, 96],
          [240, 96],
          "none",
          { bar: false, ring: true, over: E16.wards([184, 96], CRIT_WARDS.slice(0, 3)) },
          E16,
        ),
      ],
      air: ctext(66, 146, "three shades", 8) + ctext(184, 146, "three of E's hones", 8),
    }),
    scene({
      Z: 1.6,
      actors: [
        inForm([66, 60], { V: E16, more: { bar: false } }),
        foe([184, 60], {
          bar: false,
          team: C.friend,
          ring: true,
          over: H16.guard([184, 60], 0.75).over,
        }),
        foe([66, 156], { bar: false, team: C.friend, over: M16.worn([66, 156], "resolve").over }),
        inShade([184, 156], ["shroud-of-distress"], {
          V: E16,
          live: true,
          more: { bar: false },
        }),
      ],
      air:
        ctext(66, 106, "Shadow Form", 8) +
        ctext(184, 106, "a Monk's guard", 8) +
        ctext(66, 200, "a mantra", 8) +
        ctext(184, 200, "Shroud of Distress", 8),
    }),
    scene({
      Z: 1,
      actors: WHEEL.map((v, i) =>
        inStance(
          [34 + (i % 4) * 60, 58 + Math.floor(i / 4) * 92],
          i < 4 ? "shadow-of-haste" : "dark-escape",
          { V: E1, v, more: { bar: true } },
        ),
      ),
    }),
  ],
  captions: [
    "Two professions, one family. The spurs are the same steel; the Warrior's leave nothing behind and hers trail her shadow. His four plates are iron and stand on the diagonals; her two are charcoal at the flanks.",
    "Shades are dark with a steel sign, up the left; hones are bright strokes, up the right. Neither side ever takes the other's.",
    "Three ways to refuse a blow: a star on the ground, a gold crescent over the head, a hoop with a charm on top. Shroud's one lit edge is smaller than all three, as its promise is.",
    "Eight facings at game zoom, a stride above and a stride with plates below. The marks turn with her. Facing down, the spurs stand at her head, behind the bar.",
  ],
});

// 14. the stack and the load
const loadAt = /** @type {Pt[]} */ ([
  [58, 58],
  [168, 50],
  [84, 134],
  [196, 146],
]);
rows.push({
  name: "The stack and the load: everything at once, four Assassins in Dash, and the bar line",
  beats: [
    closeUp(
      SHADOW_WAYS.slice(0, 3),
      (c, V) =>
        V.stanceBand(c) +
        V.stanceMark(c, [0, 1], "dark-escape", false) +
        V.shades(c, SHADOW_WAYS.slice(0, 3), { live: true }) +
        V.wards(c, CRIT_WARDS.slice(0, 3)),
    ),
    closeUp(
      [...SHADOW_WAYS.slice(0, 2), "siphon-speed"],
      (c, V) => V.haste(c) + V.wards(c, CRIT_WARDS.slice(0, 3)),
      true,
    ),
    scene({
      Z: 1,
      actors: [
        ...loadAt.map((p, i) =>
          inStance(p, "dash", {
            V: E1,
            v: WHEEL[(i * 3) % 8],
            more: { ring: i < 3 },
            over: i < 3 ? E1.shades(p, ["shadow-refuge", "way-of-perfection"]) : "",
          }),
        ),
        foe([128, 92], {}),
        foe([222, 96], {}),
        foe([140, 178], {}),
      ],
    }),
    scene({
      actors: [
        inStance([66, 120], "dash", {
          v: [0, 1],
          over: E.shades([66, 120], SHADOW_WAYS.slice(0, 3)),
        }),
        inForm([184, 120], { over: shells([184, 120], 0) }),
      ],
      air: bands([66, 120]) + bands([184, 120]),
    }),
  ],
  captions: [
    "The fullest rim, 2.6x: the band with Dark Escape's plates, three shades left, three hones right. She faces down, the worst case: a plate runs under the shades and one under the top hone. The signs lie past the plate's edge. Facing sideways, all are clear.",
    "Shadow Form with three hones, two shades and Siphon Speed's haste. The haste keeps G's place at the left shoulder, so a third shade is not drawn. The star is under all of it.",
    "Four Assassins in Dash at game zoom, three with Shadow Refuge and Way of Perfection. Sixteen lines of shadow, every one attached to its runner; no runner's lines reach another.",
    "The bar line (#5883), the dashed r+8 and the bar's column. The worst case is running straight down: her lines trail up behind the bar, which is painted over them, as over Steel's own stride.",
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
/** The kit on a floor: Shadow Form, Dash, three shades, Smoke Powder Defense. */
const kitOn = () =>
  scene({
    Z: 1.6,
    actors: [
      inForm([62, 58], { V: E16, more: { bar: false } }),
      inStance([194, 58], "dash", { V: E16, v: RIGHT, more: { bar: false } }),
      inShade([62, 158], SHADOW_WAYS.slice(0, 3), { V: E16, live: true, more: { bar: false } }),
      inStance([190, 158], "smoke-powder-defense", {
        V: E16,
        v: RIGHT,
        run: false,
        more: { bar: false },
      }),
    ],
  });
extraRow(
  rows.length,
  "Floors: Shadow Form, Dash, three shades and the loaded plates on the four shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the star and the lines are at their strongest. The band and the spurs' steel pale here, and their shadow is what holds them.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: as on cream. The grains keep their grey against the charcoal plates.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the grey rim draws the star and the lenses; the signs are unchanged.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest: charcoal sinks into the floor. The star is read by its rim and the gold hairline, the shades by their signs.`,
      HALL,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: marks whole at once, one still for each beat, no slipping apart",
  [
    [
      scene({ actors: [inStance([158, 112], "dash")] }),
      "Every worn mark is there at once and goes at once. The lines of shadow stay behind a runner: they hang on her and do not move against her.",
      STUDY,
    ],
    [
      scene({
        actors: [
          her([66, 110], [180, 110], "none", {
            bar: false,
            over: E.stanceParted([66, 110], RIGHT, "dash", 0.2),
          }),
          her([184, 110], [240, 110], "none", {
            bar: false,
            over: E.shadeParted([184, 110], "feigned-neutrality", 0.2),
          }),
        ],
      }),
      "The parted mark is one still, the halves a little open, 150 ms, then nothing.",
      STUDY,
    ],
    [
      scene({ actors: [inForm(MID, { lit: 8, over: shells(MID, 0.4) })] }),
      "Shadow Form is whole at once. Lit edges come and go without a fade, 150 ms, with the shells as one still for the same time.",
      STUDY,
    ],
    [
      scene({
        actors: [
          her(MID, add(MID, RIGHT, 60), "none", {
            health: 0.08,
            over: E.formEnd(MID, 0.55, true),
          }),
        ],
        air: float(MID, "-412", FLOAT_HURT),
      }),
      "The end is the red seam alone, 150 ms; the star is simply gone. Shadow Refuge's stitches are whole at once and stay 400 ms, as a heal may.",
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
    "#5273 Assassin slice, board J: Shadow Arts, five stances, six shades and Shadow Form",
    15,
    "#e6edf3",
  ) +
  text(
    LEFT,
    44,
    `${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, small scenes 1.6x, game 1 px/unit. J1: rows 1 to 5; J2: rows 6 to 11; J3: row 12. Band, streaks, brass ring, floats, cues, bars: the renderer's`,
    10,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 58, h, 9, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 30,
    `charcoal ${SHADOW.cast} rimmed in motion grey ${STEEL.motion} · steel edge ${STEEL.edge} on the signs and the cut · wound ${STEEL.wound} in the end's seam · Energy ${STEEL.energy} on Lotus · hairline ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 17,
    `borrowed: the Warrior's stride and teeth · H's step · I's stitches, burst and smear · E's hones · G's haste · A's glint · parted 250 ms · fade 300 ms · Shadow Form's end 400 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-ways-study", svg, W);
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
