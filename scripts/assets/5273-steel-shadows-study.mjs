// Steel shadows study, Shadow Arts board I (#5978, epic #5273): the six
// spells that shadow step (Death's Charge, Heart of Shadow, Viper's Defense,
// Death's Retreat, Beguiling Haze, Return), the four shadow hexes (Mirrored
// Stance, Hidden Caltrops, Shadow Shroud, Shadowy Burden) and the two powders
// (Caltrops, Blinding Powder). H's step unchanged with what each spell adds at
// one of its ends; four more tips on G's scar; two bursts on the ground.
// Renders docs/art/5273-steel-shadows-study.png; no args.
//
// Shared with A and E to H: the renderer's hex halo, the scar and its slots,
// the step, the floats, the cues, the bars. Row 0 is the family, 1 to 12 the
// twelve, 13 reads apart, 14 the stack and the load; then the floors and
// reduced motion.
//
//   skill               cost  cast    recharge  range  what it does (rank 12)
//   Death's Charge      5e    0.25 s  30 s      spell  steps to a foe; heals 173 if they have more Health
//   Heart of Shadow     5e    0.25 s  15 s      self   heals 126; steps away from her target
//   Viper's Defense     5e    0.25 s  10 s      self   poisons adjacent foes 17 s; steps away
//   Death's Retreat     5e    0.25 s  20 s      spell  steps to an ally; heals 112 if they have more Health
//   Beguiling Haze (E)  10e   0.25 s  20 s      spell  steps to a foe; Dazed 7.8 s
//   Return              5e    0.25 s  15 s      spell  cripples adjacent foes 7 s; steps to an ally
//   Mirrored Stance     5e    0.25 s  15 s      spell  30 s: she gains each stance the foe uses
//   Hidden Caltrops (E) 5e    1 s     12 s      spell  50% slower 8.2 s; at its end Crippled 12.2 s
//   Shadow Shroud (E)   5e    0.25 s  20 s      spell  6 s: the foe cannot be enchanted
//   Shadowy Burden      10e   0.25 s  15 s      spell  25% slower 12.6 s; alone, 28 less armour to her
//   Caltrops            5e    0.25 s  10 s      half   the foe and adjacent: Crippled, Bleeding 13 s
//   Blinding Powder     5e    0.25 s  20 s      spell  after an off-hand: the foe and adjacent Blind 12.6 s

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
import {
  SHADOW_HEXES,
  SHADOW_ORDER,
  shadowScarsOf,
  steelShadowVocab,
} from "./steel-shadow-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelShadowVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const E = steelShadowVocab(S);
const E26 = steelShadowVocab(2.6);
const E16 = steelShadowVocab(1.6);
const E1 = steelShadowVocab(1);
const CORPSE = darkCorpseVocab(S);
const { BODY, STEEL, SHADOW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = E;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_HEAL = "#7ee787";
const CUE = {
  crippled: "#9fb3c8",
  poison: "#7bd88f",
  bleeding: "#e5534b",
  blind: "#4b5563",
  dazed: "#c9a6ff",
};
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
  const V = steelShadowVocab(Z);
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

// ---- H's pieces ----------------------------------------------------------------------------
/** A step's ends: where she stood, the foe she names, and the place beside them she lands on, 2 r off. */
const LEFT_AT = /** @type {Pt} */ ([44, 164]);
const NAMED = /** @type {Pt} */ ([192, 86]);
/** Beside `t` on the side `from` lies, `#stepBeside`'s rule. @param {Pt} from @param {Pt} t */
const beside = (from, t, Z = S) => add(t, dir(t, from), 2 * BODY * Z);
const LANDED = beside(LEFT_AT, NAMED);
/** A foe wearing one scar. @param {string} id @param {Partial<Actor>} [more] @param {{ k?: number, moving?: Pt }} [o] */
const wearing = (id, more = {}, o = {}, at = FOE, V = E) =>
  /** @type {Partial<Actor>} */ ({ hexed: true, ...more, over: V.shadowScar(at, id, o) });
/** The renderer's stance band, r+1.25. @param {Pt} c */
const stance = (c, Z = S) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f((BODY + 1.25) * Z)}" fill="none" stroke="${STEEL.stance}" stroke-width="${f(1.5 * Z)}" stroke-opacity="0.85"/>`;
/** @type {Record<string, string>} */
const SHORT = {
  "shroud-of-silence": "silence",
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
  "shadow-prison": "shadow p.",
  "shadow-fang": "fang",
  "dark-prison": "dark p.",
  "mirrored-stance": "MIRRORED",
  "hidden-caltrops": "H. CALTR.",
  "shadow-shroud": "SHROUD",
  "shadowy-burden": "BURDEN",
};
/** A small grid of foes, each wearing one scar. @param {readonly string[]} ids */
const tipGrid = (ids, cols = 5, dx = 48, dy = 71) => {
  const at = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([28 + (i % cols) * dx, 38 + Math.floor(i / cols) * dy]);
  return scene({
    Z: 1,
    actors: ids.map((id, i) => foe(at(i), { bar: false, over: E1.shadowScar(at(i), id) })),
    air: ids.map((id, i) => ctext(at(i)[0], at(i)[1] + 36, SHORT[id] ?? id, 7)).join(""),
  });
};
/** The two cues of a caltrop, stacked. @param {Pt} t */
const caltropCues = (t, Z = S) => cue(t, CUE.crippled, Z) + cue(t, CUE.bleeding, Z, 1);
/** The dashed selection ring the renderer draws round her target. @param {Pt} t */
const selected = (t, Z = S) =>
  `<circle cx="${f(t[0])}" cy="${f(t[1])}" r="${f((BODY + 4) * Z)}" fill="none" stroke="#ffffff" stroke-width="${f(0.8 * Z)}" stroke-opacity="0.55"/>`;
/**
 * A step to a body, or to open ground when `t` is not given: `from`, `at`,
 * who stands there, and what the spell adds at either end.
 * @param {{ from?: Pt, at?: Pt, t?: Pt, who?: "foe" | "ally", k?: number, Z?: number, face?: Pt,
 *   ends?: (from: Pt, at: Pt, V: Vocab) => string, ground?: (from: Pt, at: Pt, V: Vocab) => string,
 *   them?: Partial<Actor>, more?: Actor[], air?: string, bar?: boolean, health?: number }} o
 */
const landing = (o) => {
  const Z = o.Z ?? S;
  const V = steelShadowVocab(Z);
  const from = o.from ?? LEFT_AT;
  const at = o.at ?? beside(from, o.t ?? NAMED, Z);
  const k = o.k ?? 0.3;
  const bar = o.bar ?? true;
  return scene({
    Z,
    ground: (o.ground ? o.ground(from, at, V) : "") + V.left(from, at, k),
    actors: [
      her(
        at,
        o.t ?? o.face ?? from,
        "none",
        {
          bar,
          health: o.health ?? 0.6,
          over: V.shut(from, at, k) + (o.ends ? o.ends(from, at, V) : ""),
        },
        V,
      ),
      ...(o.t
        ? [
            foe(o.t, {
              bar,
              team: o.who === "ally" ? C.friend : C.foe,
              ...(o.them ?? {}),
            }),
          ]
        : []),
      ...(o.more ?? []),
    ],
    air: o.air ?? "",
  });
};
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
/** One body at game zoom, landed on from the lower left. @param {Pt} p @param {(from: Pt, V: Vocab) => string} over */
const landed1 = (p, over, team = C.friend) => {
  const from = add(p, [-0.8, 0.6], 90);
  return {
    actors: [{ ...foe(p, { team }), over: E1.shut(from, p, 0.35) + over(from, E1) }],
  };
};
/** A foe wearing one of I's scars at game zoom. */
const worn1 = (
  /** @type {string} */ label,
  /** @type {string} */ id,
  /** @type {{ slot?: number, lit?: boolean }} */ o = {},
) => ({
  label,
  draw: (/** @type {Pt} */ p) => ({
    actors: [foe(p, { hexed: true, over: E1.shadowScar(p, id, o) })],
  }),
});
/** She at `c` with foes round her at `rel` u, `Z` px/unit. @param {Pt} c @param {readonly Pt[]} rel */
const round = (c, rel, Z = 1.6) =>
  rel.map((p) => /** @type {Pt} */ ([c[0] + p[0] * Z, c[1] + p[1] * Z]));

// ---- the rows ------------------------------------------------------------------------
/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

// 0. family language
rows.push({
  name: "Family language: one step, and what each spell adds at its ends; four more tips on G's scar; two powders on the ground",
  beats: [
    landing({ who: "ally", t: NAMED, k: 0.3, ends: (a, b, V) => V.stitches(b, a, 0.5) }),
    scene({
      Z: 1.6,
      ground:
        E16.parting([68, 78], "beads", 0.5, CUE.poison) + E16.parting([182, 142], "spikes", 0.5),
      actors: [],
      air: ctext(68, 160, "Viper's Defense", 8) + ctext(182, 60, "Return", 8),
    }),
    scene({
      Z: 2,
      actors: /** @type {Pt[]} */ ([
        [60, 40],
        [184, 40],
        [60, 146],
        [184, 146],
      ]).map((p, i) =>
        foe(p, {
          bar: false,
          over: E.shadowScar(p, SHADOW_HEXES[i] ?? "", { lit: true }),
        }),
      ),
      air:
        ctext(60, 98, "Mirrored Stance", 8) +
        ctext(184, 98, "Hidden Caltrops", 8) +
        ctext(60, 204, "Shadow Shroud", 8) +
        ctext(184, 204, "Shadowy Burden", 8),
    }),
    scene({
      Z: 1.6,
      ground: E16.caltrops([68, 84], 0.5),
      actors: [foe([182, 136], { bar: false, over: E16.eyes([182, 136]) })],
      air:
        E16.burst([182, 136], prng(7), 0.4) +
        ctext(68, 166, "Caltrops", 8) +
        ctext(182, 212, "Blinding Powder", 8),
    }),
  ],
  captions: [
    "The step is H's, line for line, for all six: who stands at the landing tells the kind, a foe, an ally or nobody. Where a spell heals, her shut shadow is sewn: six steel stitches on its two seams. No other mark in steel sits on a landing.",
    "The parting: a blow struck where she stood, as she goes. A hard ring broken in eight opens to the adjacent radius in 180 ms, green beads in its gaps for the poison, caltrops for the cripple. It stays with the cut shadow, never with her.",
    "Four tips: the cut doubled, a caltrop, a barred brass ring, a weight. The caltrop and the ring carry the elite hairline. Slots follow G's eleven and H's three, so none of those moves.",
    "The powders. Nothing is seen to fly: both land in the instant of the cast and cannot be dodged. Caltrops lie on the ground for 0.9 s and go; the powder is a burst of hard grains and a smear over the eyes.",
  ],
});

// 1. Death's Charge
rows.push({
  name: "Death's Charge (5e, 0.25 s, 30 s): she steps to a foe; if they have more Health than she has, she is healed for 173",
  beats: [
    landing({ t: NAMED, k: 0.16, ends: (a, b, V) => V.stitches(b, a, 0.05), health: 0.35 }),
    landing({
      t: NAMED,
      k: 0.55,
      ends: (a, b, V) => V.stitches(b, a, 0.5),
      health: 0.7,
      air: float(LANDED, "+173", FLOAT_HEAL),
    }),
    landing({ t: NAMED, k: 0.55, health: 0.95, them: { health: 0.4 } }),
    small([
      { label: "healed", draw: (p) => landed1(p, (a, V) => V.stitches(p, a, 0.5)) },
      { label: "not healed", draw: (p) => landed1(p, () => "") },
      {
        label: "stitches alone",
        draw: (p) => ({
          actors: [foe(p, { team: C.friend, over: E1.stitches(p, [p[0] - 80, p[1] + 60], 0.5) })],
        }),
      },
    ]),
  ],
  captions: [
    "The end of the cast: the shadow cut where she stood, her shells closing beside the foe. The first stitch goes in as they meet.",
    "120 ms on, healed: three stitches before her and three behind, across the seams, along the way she came. Held to 240 ms and gone by 400. The number is the renderer's.",
    "The foe had less Health: the step alone, and no float. The missing stitches are the answer; there is no mark for a heal that did not come, as nothing went wrong.",
    "Game zoom: sewn, not sewn, and the stitches once the shells are gone. They are read as two bright combs on either side of her.",
  ],
});

// 2. Heart of Shadow
const AWAY_FROM = /** @type {Pt} */ ([84, 132]);
const AWAY_TO = /** @type {Pt} */ ([206, 88]);
const HERE = /** @type {Pt} */ ([36, 156]);
rows.push({
  name: "Heart of Shadow (5e, 0.25 s, 15 s): she is healed for 126 and steps away from her target, 175 u",
  beats: [
    landing({
      Z: 1.6,
      from: AWAY_FROM,
      at: AWAY_TO,
      k: 0.2,
      ends: (a, b, V) => V.stitches(b, a, 0.12),
      more: [foe(HERE, { under: selected(HERE, 1.6) })],
    }),
    landing({
      Z: 1.6,
      from: AWAY_FROM,
      at: AWAY_TO,
      k: 0.6,
      ends: (a, b, V) => V.stitches(b, a, 0.5),
      more: [foe(HERE, { under: selected(HERE, 1.6) })],
      air: float(AWAY_TO, "+126", FLOAT_HEAL, 1.6),
    }),
    pair({
      me: { over: E.stitches(ME, [ME[0], ME[1] + 60], 0.5) },
      air: float(ME, "+126", FLOAT_HEAL),
    }),
    small([
      { label: "landed away", draw: (p) => landed1(p, (a, V) => V.stitches(p, a, 0.5)) },
      {
        label: "no step",
        draw: (p) => ({
          actors: [foe(p, { team: C.friend, over: E1.stitches(p, [p[0], p[1] + 60], 0.5) })],
        }),
      },
      { label: "full Health", draw: (p) => landed1(p, () => "") },
    ]),
  ],
  captions: [
    "Away: the same cut and the same shells, on open ground. The cut runs along the line from the foe through her, so it still points where she went. The board draws 81 u of the 175; the art is the same at any length.",
    "She lands facing as the simulation leaves her, sewn as in row 1. No ring, arrow or trail says 'away': nobody at the landing says it.",
    "No target, or a wall at her back: she does not move and is healed all the same. No cut and no shells; the stitches stand upright at her front and back, where she is.",
    "Game zoom: landed and healed, healed in place, landed at full Health. At full Health nothing is healed and nothing is sewn.",
  ],
});

// 3. Viper's Defense
const VIPER_AT = /** @type {Pt} */ ([82, 132]);
const VIPER_FOES = round(VIPER_AT, [
  [-27, 14],
  [8, -31],
]);
const viperFoes = (/** @type {boolean} */ hit) =>
  VIPER_FOES.map((p, i) =>
    foe(p, {
      bar: i === 1,
      under: i === 0 ? selected(p, 1.6) : "",
      over: hit ? cue(p, CUE.poison, 1.6) : "",
    }),
  );
rows.push({
  name: "Viper's Defense (5e, 0.25 s, 10 s): adjacent foes are Poisoned for 17 s where she stood; she steps away",
  beats: [
    landing({
      Z: 1.6,
      from: VIPER_AT,
      at: [212, 84],
      k: 0.15,
      ground: (a, b, V) => V.parting(a, "beads", 0.25, CUE.poison),
      more: viperFoes(false),
    }),
    landing({
      Z: 1.6,
      from: VIPER_AT,
      at: [212, 84],
      k: 0.6,
      ground: (a, b, V) => V.parting(a, "beads", 0.6, CUE.poison),
      more: viperFoes(true),
    }),
    landing({
      Z: 1.6,
      from: VIPER_AT,
      at: [212, 84],
      k: 0.5,
      ground: (a, b, V) => V.parting(a, "beads", 0.5, CUE.poison),
    }),
    small([
      {
        label: "opening",
        draw: (p) => ({ ground: E1.parting(p, "beads", 0.25, CUE.poison), actors: [] }),
      },
      {
        label: "whole",
        draw: (p) => ({ ground: E1.parting(p, "beads", 0.6, CUE.poison), actors: [] }),
      },
      {
        label: "cannot move",
        draw: (p) => ({
          ground: E1.parting(p, "beads", 0.6, CUE.poison),
          actors: [foe(p, { team: C.friend })],
        }),
      },
    ]),
  ],
  captions: [
    "One message: the poison, then the step. The ring opens from the cut shadow as the halves slip apart. It is ground art and lies under every body.",
    "180 ms: the ring is at the adjacent radius with a green bead in each gap; the foes inside it carry the renderer's poison cue. She is already gone.",
    "Nobody adjacent: the ring opens all the same. She paid for a blow and it was struck; a foe who stood just outside sees how close it was.",
    "Game zoom: opening, whole, and round her when no step could be made. The beads are 5 u across, the ring 80.",
  ],
});

// 4. Death's Retreat
rows.push({
  name: "Death's Retreat (5e, 0.25 s, 20 s): she steps to an ally; if they have more Health than she has, she is healed for 112",
  beats: [
    landing({
      t: NAMED,
      who: "ally",
      k: 0.16,
      ends: (a, b, V) => V.stitches(b, a, 0.05),
      health: 0.3,
    }),
    landing({
      t: NAMED,
      who: "ally",
      k: 0.55,
      ends: (a, b, V) => V.stitches(b, a, 0.5),
      health: 0.6,
      air: float(LANDED, "+112", FLOAT_HEAL),
    }),
    landing({ t: NAMED, who: "ally", k: 0.55, health: 0.95, them: { health: 0.4 } }),
    small([
      { label: "healed", draw: (p) => landed1(p, (a, V) => V.stitches(p, a, 0.5)) },
      { label: "not healed", draw: (p) => landed1(p, () => "") },
      { label: "Return, landed", draw: (p) => landed1(p, () => "") },
    ]),
  ],
  captions: [
    "The same words to an ally: her team's colour stands beside her where Death's Charge has the enemy's. Nothing lands on the ally, who is only the place.",
    "Sewn as in row 1. The heal is hers: the stitches are on her seams, 28 u from the ally's middle, and never on them.",
    "The ally had less Health: the step alone.",
    "Game zoom. Unhealed, Death's Retreat and Return land alike, and should: the difference is at the other end, where Return leaves its ring.",
  ],
});

// 5. Beguiling Haze
rows.push({
  name: "Beguiling Haze (10e, 0.25 s, 20 s; elite): she steps to a foe, who is Dazed for 7.8 s; they see her double, and are seen so",
  beats: [
    landing({ t: NAMED, k: 0.2, them: { over: E.haze(NAMED, 0.1) } }),
    landing({ t: NAMED, k: 0.6, them: { over: E.haze(NAMED, 0.5) + cue(NAMED, CUE.dazed) } }),
    closeUp({ air: (c, t, V) => V.haze(t, 0.5) + V.shut([c[0] - 60, c[1] + 30], c, 0.5) }),
    small([
      {
        label: "Dazed",
        draw: (p) => ({ actors: [foe(p, { over: E1.haze(p, 0.5) + cue(p, CUE.dazed, 1) })] }),
      },
      { label: "her landing", draw: (p) => landed1(p, () => "") },
      { label: "stitches", draw: (p) => landed1(p, (a, V) => V.stitches(p, a, 0.5)) },
    ]),
  ],
  captions: [
    "She lands and the foe's outline comes loose: one charcoal arc off each side of the body, swinging in from 5.2 u.",
    "150 ms: the arcs hold 4 u out, steel inside, the elite hairline outside, and go by 300 ms. The Dazed cue and its 7.8 s are the renderer's.",
    "2.6x: the foe's arcs stand left and right whatever way she came; her shells close along her way. The arcs never shut, the shells always do.",
    "Game zoom: the haze, a landing, a sewn landing. The haze is on the foe and the other two on her, so the three are never on one body at once.",
  ],
});

// 6. Return
const RETURN_AT = /** @type {Pt} */ ([78, 140]);
const RETURN_FOES = round(RETURN_AT, [
  [-26, -16],
  [28, 14],
]);
const ALLY = /** @type {Pt} */ ([214, 62]);
const returnFoes = (/** @type {boolean} */ hit) =>
  RETURN_FOES.map((p) => foe(p, { bar: false, over: hit ? cue(p, CUE.crippled, 1.6) : "" }));
rows.push({
  name: "Return (5e, 0.25 s, 15 s): adjacent foes are Crippled for 7 s where she stood; she steps to an ally",
  beats: [
    landing({
      Z: 1.6,
      from: RETURN_AT,
      t: ALLY,
      who: "ally",
      k: 0.15,
      ground: (a, b, V) => V.parting(a, "spikes", 0.25),
      more: returnFoes(false),
    }),
    landing({
      Z: 1.6,
      from: RETURN_AT,
      t: ALLY,
      who: "ally",
      k: 0.6,
      ground: (a, b, V) => V.parting(a, "spikes", 0.6),
      more: returnFoes(true),
    }),
    landing({
      Z: 1.6,
      from: RETURN_AT,
      t: ALLY,
      who: "ally",
      k: 0.5,
      ground: (a, b, V) => V.parting(a, "spikes", 0.5),
    }),
    small([
      { label: "Return", draw: (p) => ({ ground: E1.parting(p, "spikes", 0.6), actors: [] }) },
      {
        label: "Viper's Defense",
        draw: (p) => ({ ground: E1.parting(p, "beads", 0.6, CUE.poison), actors: [] }),
      },
      { label: "Caltrops", draw: (p) => ({ ground: E1.caltrops(p, 0.5), actors: [] }) },
    ]),
  ],
  captions: [
    "Viper's ring with caltrops in its gaps for beads: a cripple, not a poison. It opens round the place she left, on top of nothing and under every body.",
    "180 ms: two foes adjacent to where she stood are Crippled, she is beside her ally. The two ends are one message and one instant.",
    "Nobody adjacent: the ring opens and the step is made. The spell is a step first, and casts as one.",
    "Game zoom: Return, Viper's Defense, Caltrops. Rings are empty in the middle, last 300 ms and hold no ground; Caltrops fills its circle and stays three times as long.",
  ],
});

// 7. Mirrored Stance
rows.push({
  name: "Mirrored Stance (5e, 0.25 s, 15 s): for 30 s, each stance the foe uses is hers too",
  beats: [
    pair({ them: wearing("mirrored-stance") }),
    pair({
      me: { under: stance(ME) },
      them: {
        hexed: true,
        under: stance(FOE),
        over: E.shadowScar(FOE, "mirrored-stance", { lit: true }),
      },
    }),
    closeUp({
      them: { hexed: true },
      air: (c, t, V) => V.shadowScar(t, "mirrored-stance", { lit: true }),
    }),
    small([
      worn1("worn", "mirrored-stance"),
      worn1("a stance held", "mirrored-stance", { lit: true }),
      worn1("in slot 3", "mirrored-stance", { slot: 3 }),
    ]),
  ],
  captions: [
    "Worn: the cut and, clear of it, the same cut again, thinner. Two of one thing: whatever they take up, she has too. Dark while there is nothing to mirror.",
    "They use a stance: the second cut is lit steel, their stance ring and hers appear in the same tick. The rings are the renderer's, and hers is the whole answer; she carries no other mark.",
    "2.6x, lit. It is read from the foe's own statuses: lit while they hold a stance. One already held when the hex landed lights it too, though she did not get that one.",
    "Game zoom: dark, lit, and round the side in slot 3.",
  ],
});

// 8. Hidden Caltrops
rows.push({
  name: "Hidden Caltrops (5e, 1 s, 12 s; elite): the foe moves 50% slower for 8.2 s; when it ends they are Crippled for 12.2 s",
  beats: [
    pair({ them: wearing("hidden-caltrops"), air: moving(FOE, [1, 0]) }),
    pair({ them: { over: E.caltropsDrop(FOE, 1, 0.22) } }),
    pair({ them: { over: E.caltropsDrop(FOE, 1, 0.5) + cue(FOE, CUE.crippled) } }),
    small([
      worn1("worn", "hidden-caltrops"),
      {
        label: "dropped",
        draw: (p) => ({ actors: [foe(p, { over: E1.caltropsDrop(p, 1, 0.5) })] }),
      },
      worn1("in slot 3", "hidden-caltrops", { slot: 3 }),
    ]),
  ],
  captions: [
    "Worn: one caltrop hung off the cut, all charcoal, with the hairline. No steel shows: it is hidden, and has done nothing yet but weigh on the walk.",
    "The end, 65 ms: the caltrop lets go of the cut and falls, splitting in three.",
    "150 ms: three on the ground at the foe's feet, spikes steel, and the Crippled cue. Gone by 300 ms. It is the same at any end, a removal by an ally too: the spell cripples then as well.",
    "Game zoom: worn, dropped, and in slot 3. Dark while it waits, steel when it harms.",
  ],
});

// 9. Shadow Shroud
rows.push({
  name: "Shadow Shroud (5e, 0.25 s, 20 s; elite): for 6 s no enchantment can be put on the foe",
  beats: [
    pair({ them: wearing("shadow-shroud") }),
    pair({ them: wearing("shadow-shroud", { ring: true }) }),
    closeUp({ them: { hexed: true }, air: (c, t, V) => V.shadowScar(t, "shadow-shroud") }),
    small([
      worn1("worn", "shadow-shroud"),
      worn1("in slot 3", "shadow-shroud", { slot: 3 }),
      worn1("Shadow Prison", "shadow-prison"),
    ]),
  ],
  captions: [
    "Worn: a small ring in the enchantments' own brass, struck through by a charcoal bar, with the hairline. The one coloured tip on the scar.",
    "An enchantment they already had stays, and its ring round the body with it: the bar forbids the next one, not this one.",
    "2.6x: the bar is wider than the ring and runs out past it on both sides, so it is a barred ring at a glance and not a ring with a flaw.",
    "Game zoom: worn, in slot 3, and Shadow Prison's grey links. A refused enchantment sends nothing: it is refused before it is cast, so the mark never flares.",
  ],
});

// 10. Shadowy Burden
rows.push({
  name: "Shadowy Burden (10e, 0.25 s, 15 s): 25% slower for 12.6 s; while it is their only hex, 28 less armour against her",
  beats: [
    pair({
      them: { hexed: true, over: E.shadowScar(FOE, "shadowy-burden", { lit: true }) },
      air: moving(FOE, [1, 0]),
    }),
    pair({
      them: {
        hexed: true,
        over: E.shadowScars(FOE, shadowScarsOf(["dark-prison", "shadowy-burden"])),
      },
    }),
    closeUp({
      them: { hexed: true },
      air: (c, t, V) => V.shadowScar(t, "shadowy-burden", { lit: true }),
    }),
    small([
      worn1("the only hex", "shadowy-burden", { lit: true }),
      worn1("not alone", "shadowy-burden"),
      worn1("Shadow Fang", "shadow-fang"),
    ]),
  ],
  captions: [
    "Worn alone: a charcoal weight hung off the cut, narrow at the top, a steel line along its foot. Steel says it is open: their armour is down to her.",
    "A second hex, anyone's: the foot goes dark. The walk stays slow, the armour is whole again. She sees at once that her own Dark Prison cost her the opening.",
    "2.6x, lit. The weight is flat at the foot and 7 u wide, the widest of I's four.",
    "Game zoom: lit, dark, and Shadow Fang, which is a point where this is a foot. The state counts all hexes on the foe, drawn or not.",
  ],
});

// 11. Caltrops
const CAL_AT = /** @type {Pt} */ ([166, 104]);
const CAL_FOES = round(CAL_AT, [[-28, 22]]);
const calScene = (/** @type {number} */ k, /** @type {boolean} */ hit) =>
  scene({
    Z: 1.6,
    ground:
      E16.caltrops(CAL_AT, k) + (hit ? [CAL_AT, ...CAL_FOES].map((p) => E16.heel(p)).join("") : ""),
    actors: [
      her([34, 168], CAL_AT, "none", {}, E16),
      ...[CAL_AT, ...CAL_FOES].map((p) => foe(p, { over: hit ? caltropCues(p, 1.6) : "" })),
    ],
  });
rows.push({
  name: "Caltrops (5e, 0.25 s, 10 s, half range): the foe and adjacent foes are Crippled and Bleeding for 13 s",
  beats: [
    calScene(0.08, false),
    calScene(0.4, true),
    scene({
      ground: E.caltrops([125, 110], 0.5),
      actors: [],
      air: ctext(125, 205, "nine, 2x, the ground alone", 8),
    }),
    small([
      {
        label: "held",
        draw: (p) => ({ ground: E1.caltrops(p, 0.5) + E1.heel(p), actors: [foe(p)] }),
      },
      {
        label: "going, 850 ms",
        draw: (p) => ({ ground: E1.caltrops(p, 0.92) + E1.heel(p, 0.4), actors: [foe(p)] }),
      },
      {
        label: "Return's ring",
        draw: (p) => ({ ground: E1.parting(p, "spikes", 0.6), actors: [foe(p)] }),
      },
    ]),
  ],
  captions: [
    "The cast lands at once: nine caltrops drop outward from the foe over 135 ms inside a thin edge at the adjacent radius. Nothing flies from her hand, as nothing can be stepped out of.",
    "On the ground: they lie still, each struck foe with one more under the heel and the two cues. The heel's lies on the ground too: nothing is drawn over a body.",
    "The scatter is fixed and turned by the cast, three near the middle and six out. A faint charcoal floor under it holds the circle together on bright ground.",
    "Held 720 ms, faded by 900. They harm nobody who walks in later, so they must not lie long enough to look like a trap: under a second, and no pulse.",
  ],
});

// 12. Blinding Powder
const POW = /** @type {Pt} */ ([160, 108]);
const POW_FOES = round(POW, [[-24, 26]]);
const powScene = (/** @type {number} */ k, /** @type {boolean} */ hit) =>
  scene({
    Z: 1.6,
    actors: [
      her([40, 166], POW, "none", {}, E16),
      ...[POW, ...POW_FOES].map((p, i) =>
        foe(p, {
          over: hit
            ? E16.eyes(p) + cue(p, CUE.blind, 1.6)
            : i === 0
              ? E16.answer(p, [40, 166])
              : "",
        }),
      ),
    ],
    air: E16.burst(POW, prng(7), k),
  });
rows.push({
  name: "Blinding Powder (5e, 0.25 s, 20 s): on a foe struck by an off-hand attack, they and adjacent foes are Blind for 12.6 s",
  beats: [
    powScene(0.15, false),
    powScene(0.6, true),
    pair({}),
    small([
      { label: "the burst", draw: (p) => ({ actors: [foe(p)], air: E1.burst(p, prng(7), 0.4) }) },
      {
        label: "Blind",
        draw: (p) => ({ actors: [foe(p, { over: E1.eyes(p) + cue(p, CUE.blind, 1) })] }),
      },
      { label: "Caltrops", draw: (p) => ({ ground: E1.caltrops(p, 0.5), actors: [foe(p)] }) },
    ]),
  ],
  captions: [
    "The off-hand's mark is spent and the powder goes up from the foe: hard grains, every third one grey, out to the adjacent radius in 150 ms.",
    "Each blinded body: one ragged grey smear over the eyes for 500 ms, inside the rim, and the renderer's Blind cue, which stays the 12.6 s.",
    "No off-hand before it: nothing is thrown and nothing is drawn, H's rule for a chain that did not follow. The cast is paid for and lost.",
    "Game zoom: the burst, the smear, Caltrops. The powder is in the air over the bodies and gone in 300 ms; the caltrops lie under them.",
  ],
});

// 13. reads apart
const WHEEL = [0, 1, 2, 3, 4, 5, 6, 7];
rows.push({
  name: "Reads apart: the eighteen scars; steel's landings and the Necromancer's; eight ways to land; the four beside G's and H's",
  beats: [
    tipGrid(SHADOW_ORDER, 6, 39, 70),
    scene({
      ground:
        E.left([56, 58], [156, 58], 0.35) +
        CORPSE.stepOut([56, 160], prng(3), 0.35) +
        CORPSE.stepIn([190, 160], prng(4), 0.35),
      actors: [
        her([190, 58], [250, 58], "none", {
          bar: false,
          over: E.shut([90, 58], [190, 58], 0.3) + E.stitches([190, 58], [90, 58], 0.5),
        }),
        { x: 190, y: 160, team: C.friend, bar: false },
      ],
      air: ctext(125, 106, "Death's Charge", 8) + ctext(125, 210, "Consume Corpse", 8),
    }),
    scene({
      Z: 1,
      actors: WHEEL.map((i) => {
        const w = (i * Math.PI) / 4;
        const c = /** @type {Pt} */ ([125 + Math.cos(w) * 82, 110 + Math.sin(w) * 74]);
        const from = add(c, [Math.cos(w), Math.sin(w)], 80);
        return her(
          c,
          [125, 110],
          "none",
          { bar: false, over: E1.shut(from, c, 0.3) + E1.stitches(c, from, 0.5) },
          E1,
        );
      }),
    }),
    scene({
      Z: 1.6,
      actors: [
        "scorpion-wire",
        "hidden-caltrops",
        "shadow-fang",
        "shadowy-burden",
        "shadow-prison",
        "shadow-shroud",
      ].map((id, i) => {
        const p = /** @type {Pt} */ ([44 + (i % 3) * 81, 44 + Math.floor(i / 3) * 104]);
        return foe(p, { bar: false, over: E16.shadowScar(p, id) });
      }),
      air: [
        "Scorpion Wire",
        "Hidden Caltrops",
        "Shadow Fang",
        "Shadowy Burden",
        "Shadow Prison",
        "Shadow Shroud",
      ]
        .map((name, i) => ctext(44 + (i % 3) * 81, 98 + Math.floor(i / 3) * 104, name, 8))
        .join(""),
    }),
  ],
  captions: [
    "The eighteen at game zoom, halos left out, I's four in capitals. A second line, a star of spikes, a brass ring with a bar and a flat foot: no outline here is one of the other fourteen.",
    "The Necromancer's step again, now beside a sewn landing: smoke and violet against hard halves, steel lines and six stitches. H's rule holds: steel's shadow has an edge.",
    "Eight ways to land, sewn: the stitches turn with the seams, along the way she came. On the diagonals they stay clear of her hands.",
    "The closest pairs at 1.6x: wire and caltrop, tooth and weight, links and barred ring. One barb against four spikes; a point against a foot; two grey holes against one brass one.",
  ],
});

// 14. the stack and the load
rows.push({
  name: "The stack and the load: every end at one body, four Assassins in one second, a foe with everything on them, the bar line",
  beats: [
    (() => {
      const c = /** @type {Pt} */ ([96, 128]);
      const t = /** @type {Pt} */ ([190, 70]);
      const from = /** @type {Pt} */ ([14, 196]);
      const at = /** @type {Pt} */ ([122, 112]);
      return scene({
        Z: 1.6,
        ground:
          E16.caltrops(t, 0.5) + E16.heel(t) + E16.parting(c, "spikes", 0.5) + E16.left(c, t, 0.3),
        actors: [
          foe(t),
          her(at, t, "none", { bar: false, over: E16.shut(from, at, 0.3) }, E16),
          foe([50, 150], { bar: false, over: cue([50, 150], CUE.crippled, 1.6) }),
        ],
      });
    })(),
    (() => {
      const steps = /** @type {Array<[Pt, Pt, "beads" | "spikes" | ""]>} */ ([
        [[46, 60], [196, 34], "beads"],
        [[204, 104], [92, 122], "spikes"],
        [[60, 190], [150, 74], ""],
        [[214, 196], [128, 170], ""],
      ]);
      return scene({
        Z: 1,
        ground: steps
          .map(([a, b, p]) => (p ? E1.parting(a, p, 0.5, CUE.poison) : "") + E1.left(a, b, 0.35))
          .join(""),
        actors: [
          ...steps.map(([a, b, p]) =>
            her(
              b,
              add(b, dir(a, b), 60),
              "none",
              { bar: false, over: E1.shut(a, b, 0.35) + (p ? "" : E1.stitches(b, a, 0.5)) },
              E1,
            ),
          ),
          foe([78, 46], { bar: false }),
          foe([178, 82], { bar: false }),
          foe([226, 126], { bar: false }),
        ],
      });
    })(),
    closeUp({
      me: { ring: true },
      them: { hexed: true },
      air: (c, t, V) =>
        V.wards(c, CRIT_WARDS.slice(0, 3), {}) +
        V.haste(c) +
        V.stitches(c, [c[0] - 60, c[1] + 40], 0.5) +
        V.seep(t, { conditioned: true }) +
        V.shadowScars(t, SHADOW_HEXES),
    }),
    scene({
      actors: [
        her([66, 120], [170, 120], "none", {
          over: E.shut([66, 200], [66, 120], 0) + E.stitches([66, 120], [66, 200], 0.5),
        }),
        foe([184, 120], {
          hexed: true,
          over:
            E.haze([184, 120], 0.05) + E.eyes([184, 120]) + E.shadowScars([184, 120], SHADOW_HEXES),
        }),
      ],
      air: bands([66, 120]) + bands([184, 120]),
    }),
  ],
  captions: [
    "One Assassin lands as another leaves by Return, beside a foe on Caltrops: cut, ring and shells about one body. The ring is thin and under; the shells are on the rim; the fields overlap and the circles still part.",
    "Four Assassins in one second at game zoom: two partings, two sewn landings, four cuts. The most this board can put on the ground in 300 ms, and still no line between any two ends.",
    "A Monk wearing all four hexes over a Seeping Wound, 2.6x: slots 1 to 4 in order. A foe with a fifth hex of ours wears it undrawn, G's rule. On her three hones, the haste and the stitches.",
    "The bar line (#5883): the dashed r+8 and the bar's column. The worst case, landing straight up or down: the seam under the stitches ends at r+5.2. The haze is r+7.6 at its widest, at the sides. All under r+8.",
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
/** The kit on a floor: a parting and a sewn landing, a foe with two scars, one on caltrops, one blinded. */
const kitOn = () => {
  const from = /** @type {Pt} */ ([62, 66]);
  const at = /** @type {Pt} */ ([196, 44]);
  const a = /** @type {Pt} */ ([72, 172]);
  const b = /** @type {Pt} */ ([190, 150]);
  return scene({
    Z: 1.6,
    ground:
      E16.parting(from, "beads", 0.55, CUE.poison) +
      E16.left(from, at, 0.3) +
      E16.caltrops(a, 0.5) +
      E16.heel(a),
    actors: [
      her(
        at,
        [250, 40],
        "none",
        { bar: false, over: E16.shut(from, at, 0.3) + E16.stitches(at, from, 0.5) },
        E16,
      ),
      foe(a, { bar: false }),
      foe(b, {
        bar: false,
        hexed: true,
        over: E16.eyes(b) + E16.shadowScars(b, SHADOW_HEXES.slice(0, 3)),
      }),
    ],
  });
};
extraRow(
  rows.length,
  "Floors: a parting, a sewn landing, Caltrops, a blinded foe with three scars, on the four shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: every charcoal shape is at its strongest. The caltrops' steel spikes are lost and their dark limbs carry them; the stitches hold by their dark bed.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: as on cream. The grey rims drop into the sand, as on G and H.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the ring sinks and its rim draws it. The poison beads are green on green and hold by their charcoal bed and lighter tone.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest: rims and steel do the work. Nine lit spikes read best here of all; the brass ring in slot 3 is the brightest of the tips.`,
      HALL,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: one still at each end, the scars whole at once, the ground laid without a drop",
  [
    [
      landing({
        Z: 1.6,
        from: VIPER_AT,
        at: [212, 84],
        k: 0.12,
        ground: (a, b, V) => V.parting(a, "beads", 0.6, CUE.poison),
        more: viperFoes(true),
      }),
      "The parting at its full radius from the start, one still for 500 ms with H's cut beside it, both on the ground. H's shells are over her body: one still for 150 ms. Nothing opens.",
      STUDY,
    ],
    [
      landing({
        t: NAMED,
        k: 0.12,
        ends: (a, b, V) => V.stitches(b, a, 0.5),
        air: float(LANDED, "+173", FLOAT_HEAL),
      }),
      "All six stitches at once, held 400 ms and gone, as a heal may. The haze is its two arcs at 4 u, one still for 150 ms.",
      STUDY,
    ],
    [
      pair({ them: { over: E.caltropsDrop(FOE, 1, 0.5) + cue(FOE, CUE.crippled) } }),
      "Hidden Caltrops' end: the three on the ground at once, no fall. The scars' own states, lit or dark, change without a blend, as they do in motion.",
      STUDY,
    ],
    [
      scene({
        Z: 1.6,
        ground: E16.caltrops([72, 84], 0.5) + E16.heel([72, 84]),
        actors: [
          foe([72, 84], { bar: false }),
          foe([186, 142], { bar: false, over: E16.eyes([186, 142]) }),
        ],
        air: E16.burst([186, 142], prng(7), 0.5),
      }),
      "The caltrops lie at their places from the start for the 900 ms. The powder is one still of the burst and of the smear, 150 ms both; the Blind cue says the rest.",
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
    "#5273 Assassin slice, board I: Shadow Arts, six steps, four shadow hexes and two powders",
    15,
    "#e6edf3",
  ) +
  text(
    LEFT,
    44,
    `${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, small scenes 1.6x, game 1 px/unit. I1: rows 1 to 6; I2: rows 7 to 10; I3: rows 11, 12. Halo, floats, cues, pose, bars: the renderer's`,
    10,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 58, h, 9, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 30,
    `charcoal ${SHADOW.cast} rimmed in motion grey ${STEEL.motion} · steel edge ${STEEL.edge} on stitches and spikes · poison cue ${CUE.poison} on the beads · brass ${STEEL.enchantBrass} on the barred ring · hairline ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 17,
    `borrowed: H's step · G's scar, slots and haste · E's hones and halo · A's off-hand mark · parting 40 u, 300 ms · stitches 400 ms · caltrops 900 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-shadows-study", svg, W);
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
