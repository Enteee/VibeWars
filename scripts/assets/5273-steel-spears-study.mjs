// Study board for #5273, Paragon slice, Spear Mastery board A: the wounds.
// Seven attacks: Barbed Spear, Maiming Spear, Cruel Spear (elite), Merciless
// Spear, Slayer's Spear, Chest Thumper and Vicious Attack. Nothing here is in
// the game yet (`signatures/paragon.ts` is an empty table); the board sets
// the Paragon's family language and the plan for boards B to I.
//
// The one idea: THE WOUND A THROWN SPEAR LEAVES. A spear lands once, hard, at
// range. Four beats, on top of the renderer's throw pose, bare-head sprite,
// gold star, floats and condition cues:
//   the flight (the javelin's shaft behind the sprite's head, the smear,
//     the gold on the head's spine),
//   the land (the bite: two chips, the entry, the standing spear),
//   the payoff (the tear for Bleeding, the low land for Crippled, the spear
//     opener for Deep Wound, E's crit mark for a critical).
// The gold is the figure's own accent, on the head and the smear's spine and
// nowhere else; at the land the head is in the body and the gold is gone.
//
// Rows: 0 the family; 1-7 the seven; 8 the gold against its neighbours;
// 9 floors; 10 reduced motion.
//
// `node scripts/assets/5273-steel-spears-study.mjs` writes
// docs/art/5273-steel-spears-study.png and prints the band measurements.

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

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
import { steelArrowVocab } from "./steel-arrow-vocab.mjs";
import { steelDaggerVocab } from "./steel-dagger-vocab.mjs";
import { steelSpearVocab } from "./steel-spear-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelSpearVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const P = steelSpearVocab(S);
const P1 = steelSpearVocab(1); // game zoom
const R = steelArrowVocab(S); // Ranger A: the arrow, for the read apart
const A = steelDaggerVocab(S); // Assassin A: the thrust and the opening, for the read apart
const { BODY, STEEL, PARAGON, TRAIN, HALL, WET_SAND, HEAVENLY, dir, rot } = P;
const RAD = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** Smiting's gold (5273-holy-smiting-study.md), the accent's third neighbour. */
const SMITING_GOLD = "#e8c060";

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
/** The Paragon due north of the foe, the hard facing (#5549): the head comes down into the foe's band. */
const ME_N = /** @type {Pt} */ ([124, 58]);
const FOE_S = /** @type {Pt} */ ([124, 172]);
const EAST = /** @type {Pt} */ ([1, 0]);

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
/** The renderer's swatch of a colour: a labelled disc. */
const swatch = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {string} */ fill,
  /** @type {string} */ label,
) =>
  `<circle cx="${f(x)}" cy="${f(y)}" r="9" fill="${fill}" stroke="${STEEL.iron}" stroke-width="1.5"/>` +
  ctext(x, y + 22, label, 7.5);

// ---- the looks ---------------------------------------------------------------------
/** The javelin mid-flight, `k` of the way, with its smear and the renderer's ground line. @param {Pt} c @param {Pt} t */
const flight = (
  c,
  t,
  k = 0.55,
  o = /** @type {{ elite?: boolean, plain?: boolean, low?: boolean }} */ ({}),
  V = P,
) => {
  const p = V.flightAt(c, t, k, o.low);
  const d = dir(c, t);
  if (o.plain) return V.groundLine(p, d) + V.javelin(p, d, { plain: true });
  return V.groundLine(p, d) + V.shot(p, d, { elite: o.elite, bodies: [c, t] });
};
/** The whole flight scene: the Paragon has thrown, the javelin is in the air. */
const flightScene = (
  o = /** @type {{ k?: number, elite?: boolean, plain?: boolean, air?: string, low?: boolean }} */ ({}),
) =>
  scene({
    actors: [paragon(ME, FOE, { thrown: true }), foe(FOE)],
    air:
      flight(ME, FOE, o.k ?? 0.55, { elite: o.elite, plain: o.plain, low: o.low }) + (o.air ?? ""),
  });
/** The land scene: the bite on the foe, the Paragon's spear away. */
const landScene = (
  o = /** @type {{ bite?: Parameters<Vocab["bite"]>[2], air?: string, foe?: Partial<Actor>, me?: Partial<Actor>, c?: Pt, t?: Pt, under?: string }} */ ({}),
) => {
  const c = o.c ?? ME;
  const t = o.t ?? FOE;
  return scene({
    ground: o.under ?? "",
    actors: [paragon(c, t, { thrown: true, ...(o.me ?? {}) }), foe(t, o.foe ?? {})],
    air: P.bite(t, c, o.bite ?? {}) + (o.air ?? ""),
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
/** The look at 1 px/u: the bite with options. */
const zoomBite =
  (o = /** @type {Parameters<Vocab["bite"]>[2]} */ ({})) =>
  (/** @type {Pt} */ c, /** @type {Pt} */ t) =>
    P1.bite(t, c, o);

// ---- the band measurements ------------------------------------------------------------
// The standing spear over 360 facings, at 77 u and at 40 u: how often all
// 22 u show, how often it is shortened by a band, how often cut (under 10 u),
// and the bearing off due north at which it first shows whole.
const measure = (/** @type {number} */ far) => {
  const steps = 360;
  let full = 0,
    shortened = 0,
    cut = 0,
    firstFull = -1;
  const c = /** @type {Pt} */ ([0, 0]);
  for (let i = 0; i < steps; i++) {
    const a = -Math.PI / 2 + (i / steps) * 2 * Math.PI; // from due north, clockwise
    const t = /** @type {Pt} */ ([Math.cos(a) * far * S, Math.sin(a) * far * S]);
    const e = P.entryOf(t, c);
    const n = P.standLength(e, dir(c, t), [c, t]);
    if (n === P.SHOWING) {
      full++;
      if (firstFull < 0) firstFull = i;
    } else if (n > 0) shortened++;
    else cut++;
  }
  return { full, shortened, cut, firstFull };
};
const M77 = measure(77);
const M40 = measure(40);
console.log(
  `standing spear over 360 facings: at 77 u whole on ${String(M77.full)}, shortened on ${String(M77.shortened)}, cut on ${String(M77.cut)}, first whole ${String(M77.firstFull)}° off north; at 40 u whole on ${String(M40.full)}, shortened on ${String(M40.shortened)}, cut on ${String(M40.cut)}, first whole ${String(M40.firstFull)}°`,
);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
rows.push({
  name: "Steel, the thrown spear: the flight, the bite and the standing spear; the Paragon gold rides the head and the smear's spine",
  beats: [
    flightScene({
      air: note(
        8,
        206,
        "the flight: the shaft behind the sprite's head, the smear, the gold spine",
      ),
    }),
    landScene({
      air: note(8, 206, "the land: the star, two chips, the entry, the standing spear"),
    }),
    scene({
      actors: [paragon(ME, FOE, { thrown: true }), foe(FOE)],
      air:
        flight(ME, FOE, 0.5, { plain: true }) +
        P.star(P.entryOf(FOE, ME), P.u(4.5), STEEL.gold, 0.9) +
        note(8, 206, "a plain throw: the renderer's bare head and the gold star only"),
    }),
    zoomRow(
      [
        (c, t) => flight(c, t, 0.5, {}, P1),
        zoomBite(),
        (c, t) =>
          flight(c, t, 0.5, { plain: true }, P1) + P1.star(P1.entryOf(t, c), 4.5, STEEL.gold, 0.9),
      ],
      ["in flight", "the bite", "plain"],
    ),
  ],
  captions: [
    "THE FLIGHT. The renderer's spear sprite is a bare 11 px head with a ground line. Ours draws THE JAVELIN behind it: 30 u of the figure's wood, bronze at the neck and the butt, and THE SMEAR: Ranger A's streak at 30 u (38 u times 700 over the longbow's 880 u/s), 4.4 u wide, its spine in the Paragon gold.",
    "THE BITE. The renderer's gold star first, as every Steel board keeps it. Then two heavy chips back along the flight (iron over steel, not A's four lit sparks), a 2 u iron dot at the entry and THE STANDING SPEAR: 22 u of shaft out of the entry along the flight, 2.4 u thick, no vanes, bronze butt. 0.35 s, then the fade.",
    "A plain spear throw is neither: the renderer's throw pose, its head sprite with the ground line, and the gold star at the land. No shaft, no smear, nothing standing. Every board-A skill adds the javelin and the bite; the seven differ only in the payoff at the entry.",
    "At game zoom (1 px/u, bodies 14 px) the family read is the shaft: a long dark line behind a head in the air, a thick stub standing in a body on the ground. The gold spine is 1 px and is the second read. The seven payoffs are at body scale (next rows); the bar names the skill.",
  ],
});

// 1 Barbed Spear --------------------------------------------------------------------
rows.push({
  name: "Barbed Spear: Bleeding; the tear at the entry hands over to the renderer's drop",
  beats: [
    landScene({
      bite: { tear: true },
      air: note(8, 206, "the land: the entry torn along the flight"),
    }),
    landScene({
      bite: { tear: true },
      air: P.bleedDrop(FOE) + note(8, 206, "0.4 s on: the renderer's drop falls beside the tear"),
    }),
    (() => {
      // Three foes, three Bleeding lands: the spear's tear, Ranger A's cut, Assassin A's notch.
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
          P.bite(ts[0], cs[0], { tear: true, bodies: ts }) +
          P.bleedDrop(ts[0]) +
          R.strike(ts[1], cs[1], {}) +
          R.cutDrops(ts[1], cs[1]) +
          A.thrust(cs[2], ts[2], "main", { others: ts }) +
          A.opening(ts[2], cs[2], { others: ts }) +
          P.bleedDrop(ts[2]) +
          ctext(48, 196, "spear: the tear", 8) +
          ctext(125, 196, "arrow: the cut", 8) +
          ctext(202, 196, "dagger: the notch", 8),
      });
    })(),
    zoomRow(
      [zoomBite({ tear: true }), zoomBite(), (c, t) => R.strike(t, c, {}) + R.cutDrops(t, c)],
      ["the tear", "plain bite", "Ranger A's cut"],
    ),
  ],
  captions: [
    "THE TEAR: the bite with the entry drawn out to a 6 u slit along the flight, iron-dark with a wound-red core, the standing spear through it. Keyed on `applied` holding `bleeding` on the struck hit. The 17 s is an amount and is not drawn; one tear per hit, the same size for any duration.",
    "The handover: 400 ms of the tear, then the renderer's Bleeding cue (the coral drop off the body's side, `body-conditions.ts`) is the whole read, as for a Bleeding a sword put on. No `onBody` art. If `applied` lacks `bleeding` (a foe immune, a block), the plain bite draws and no tear.",
    "Reads apart, all three Bleeding at 2 px/u: the spear's tear is a slit along a heavy standing shaft; Ranger A's cut is three drops off a vaned arrow shaft; Assassin A's notch is a rim cut with nothing left in it. The shaft is the family tell, the mark is the skill's.",
    "At game zoom the tear is a 6 px dark slit against the 2 px iron dot of a plain bite, both under a standing stub; Ranger A's cut beside them keeps its vanes and its drops. Readable at body scale, and the drop that follows is the renderer's in every case.",
  ],
});

// 2 Maiming Spear -------------------------------------------------------------------
rows.push({
  name: "Maiming Spear: Crippled if the foe bleeds; the land goes low, the dust is the renderer's; a sound foe takes the plain bite",
  beats: [
    landScene({
      bite: { low: true },
      foe: { over: P.bleedDrop(FOE) },
      air:
        P.crippleDust(FOE, rot(dir(FOE, ME), -0.9)) +
        note(8, 206, "a bleeding foe: the land low on the legs, dust behind the feet"),
    }),
    landScene({ air: note(8, 206, "a sound foe: the plain bite at the chest, nothing else") }),
    (() => {
      // The stack: Barbed, then Maiming on the same foe, two messages, two complete looks.
      const c = ME;
      const t = FOE;
      return scene({
        actors: [paragon(c, t, { thrown: true }), foe(t)],
        air:
          `<g opacity="0.55">${P.bite(t, c, { tear: true })}</g>` +
          P.bite(t, c, { low: true }) +
          P.bleedDrop(t) +
          P.crippleDust(t, rot(dir(t, c), -0.9)) +
          float(t, "Crippled", FLOAT_INFO) +
          note(
            8,
            196,
            "Barbed's tear fading (its own 0.35 s), Maiming's low land on its own message;",
          ),
        // the second note line is in the caption
      });
    })(),
    zoomRow(
      [zoomBite({ low: true }), zoomBite(), zoomBite({ tear: true })],
      ["low: Crippled", "chest: plain", "the tear"],
    ),
  ],
  captions: [
    "THE LOW LAND: the bite 8 u down, on the legs, the standing spear through the shin; the dust behind the feet is the renderer's Crippled cue (it draws only while the body moves). Keyed on `applied` holding `crippled`, which is true exactly when the server found the foe Bleeding. Nothing reads the snapshot for the Bleeding.",
    'Maiming on a foe that is not Bleeding: the server applies nothing, `applied` is empty, and the bite is the plain one at the chest. The float and the bar carry the miss of the rider. The 5 s recharge and the 5 energy draw nothing. `cause: "weapon"` is not read: the skill is on the log entry.',
    "THE STACK: Barbed then Maiming on one foe. Two landing messages, two complete looks: the tear at the chest fading on its own clock, the low land on the legs from the second hit alone. Nothing joins them: no line, no fade from the first, no timing. The renderer's drop and dust both run.",
    "At game zoom the low land sits 8 px under the chest land: a stub in the legs against a stub in the chest, the difference the board promises. The tear beside them is the Bleeding read. Each is one hit's look; the player sees Barbed, then Maiming, as two lands.",
  ],
});

// 3 Cruel Spear (elite) --------------------------------------------------------------
rows.push({
  name: "Cruel Spear (elite): +damage and Deep Wound on a foe that is not moving; the spear opener, the elite hairline on the smear's top edge and the shaft",
  beats: [
    landScene({
      bite: { elite: true },
      air:
        P.spearOpener(FOE, ME) +
        float(FOE, "-96") +
        note(8, 206, "a still foe: the spear opener across the entry, the hairline on the shaft"),
    }),
    landScene({
      bite: { elite: true },
      foe: { over: P.motion(FOE, rot(dir(FOE, ME), -0.9)) },
      air:
        float(FOE, "-96") + note(8, 206, "a moving foe: the plain bite, the hairline, no opener"),
    }),
    flightScene({
      elite: true,
      air: note(
        8,
        206,
        "in flight: A's gold hairline along the smear's top edge; the spine stays the Paragon's",
      ),
    }),
    (() => {
      // The elite landing with a neighbour's bar close: every r+8 dashed, the shaft shortened under the line.
      const c = /** @type {Pt} */ ([44, 160]);
      const t = /** @type {Pt} */ ([150, 128]);
      const n = /** @type {Pt} */ ([108, 180]);
      const e = P.entryOf(t, c);
      const d = dir(c, t);
      const show = P.standLength(e, d, [c, t, n]);
      return scene({
        actors: [paragon(c, t, { thrown: true }), foe(t), foe(n, { team: C.friend, health: 0.6 })],
        air:
          P.bite(t, c, { elite: true, bodies: [c, t, n] }) +
          P.spearOpener(t, c) +
          P.barLine(c) +
          P.barLine(t) +
          P.barLine(n) +
          note(
            8,
            14,
            `the shaft stops 1 u under the ally's r+8 line: ${String(show)} of 22 u show`,
          ),
      });
    })(),
  ],
  captions: [
    "THE SPEAR OPENER: D's opener's stain, core and lit lips, turned ACROSS the flight so the standing spear goes through its middle: a 10 u gape at the entry, pried apart, three dark drops falling from its lower lip. Keyed on `applied` holding `deep-wound`. The elite hairline runs the shaft's top.",
    "Cruel on a moving foe: the server's `target-not-moving` test fails, `applied` is empty, the bite is plain (with the hairline, the skill's). The +42 is folded into the one damage packet; the float carries it and nothing of ours sizes by it. 'Moving' is never read from the snapshot.",
    "The elite in flight: A's `eliteGold` hairline along the smear's top edge, as Ranger A's elites take it, and along the javelin's shaft. The spine keeps the Paragon gold `#f0c850`: two golds, two places, one a line on the edge and one a line down the middle. The only elite on the board.",
    "The band rule (#5652's `overBand`): every body's r+8 dashed. The standing spear is walked back from the entry in 1 u steps and stops 1 u under the first line it would cross in that body's column; under 10 u it is cut and the bite alone draws. The opener and the chips never leave the rim.",
  ],
});

// 4 Merciless Spear -----------------------------------------------------------------
rows.push({
  name: "Merciless Spear: Deep Wound if the foe is below half Health; the same spear opener, the bar is the only tell of the test",
  beats: [
    landScene({
      foe: { health: 0.35 },
      air: P.spearOpener(FOE, ME) + note(8, 206, "below half: the opener"),
    }),
    landScene({ foe: { health: 0.8 }, air: note(8, 206, "above half: the plain bite") }),
    (() => {
      // The spear opener beside D's axe opener, two foes.
      const t1 = /** @type {Pt} */ ([78, 124]);
      const t2 = /** @type {Pt} */ ([178, 124]);
      const c1 = /** @type {Pt} */ ([8, 168]);
      const c2 = /** @type {Pt} */ ([108, 168]);
      return scene({
        actors: [foe(t1), foe(t2)],
        air:
          P.bite(t1, c1, { bodies: [t1, t2] }) +
          P.spearOpener(t1, c1) +
          P.opener(t2, c2) +
          P.star(P.chest(t2, c2), P.u(4.5), STEEL.gold, 0.9) +
          ctext(78, 196, "spear: across, the shaft through", 8) +
          ctext(178, 196, "axe (D): along the chop", 8),
      });
    })(),
    zoomRow(
      [
        (c, t) => P1.bite(t, c, {}) + P1.spearOpener(t, c),
        zoomBite(),
        (c, t) => P1.opener(t, c) + P1.star(P1.chest(t, c), 4.5, STEEL.gold, 0.9),
      ],
      ["spear opener", "plain bite", "D's axe opener"],
    ),
  ],
  captions: [
    "Merciless below half: the server's `target-health-below` 0.5 passes, `applied` holds `deep-wound`, the spear opener draws at the entry. The 50% is never read from the snapshot and the 17 s is not drawn. The bar at 35% is the renderer's and is the only thing on screen that says why.",
    "Merciless above half: the plain bite. Five of the seven end in the same `deep-wound` under different server tests (not moving, below half, more Health, Cracked Armor, a crit), and the board draws ONE spear opener for all five: the bar names the skill, the opener names the wound.",
    "Reads apart: the spear opener is across the flight with the heavy shaft standing through it, 10 u wide; D's axe opener is a 13 u cut along the chop with nothing in it. Same stain `#7a1018`, core `#c4242f` and lit lips, so a Deep Wound is one colour across Steel; the shape is the weapon's.",
    "At game zoom: the spear opener is a 10 px red bar across a standing stub; the plain bite a dot under a stub; D's opener a 13 px red slash with no stub. The renderer's Deep Wound stain (the beating core) takes over after 400 ms in all three cases.",
  ],
});

// 5 Slayer's Spear --------------------------------------------------------------------
rows.push({
  name: "Slayer's Spear: +damage and Deep Wound if the foe has more Health than the Paragon; the flight beside Ranger A's",
  beats: [
    landScene({
      me: { health: 0.4 },
      foe: { health: 0.8 },
      air:
        P.spearOpener(FOE, ME) +
        float(FOE, "-75") +
        note(8, 206, "the foe has more Health: the opener"),
    }),
    landScene({
      me: { health: 0.9 },
      foe: { health: 0.5 },
      air: float(FOE, "-75") + note(8, 206, "the Paragon has more: the plain bite"),
    }),
    (() => {
      // The two flights, one over the other: the spear's and the longbow's.
      const c1 = /** @type {Pt} */ ([40, 86]);
      const t1 = /** @type {Pt} */ ([214, 62]);
      const c2 = /** @type {Pt} */ ([40, 186]);
      const t2 = /** @type {Pt} */ ([214, 162]);
      return scene({
        actors: [
          paragon(c1, t1, { thrown: true, bar: false }),
          foe(t1, { bar: false }),
          { x: c2[0], y: c2[1], team: C.friend, bar: false, over: R.bow(c2, t2, 0) },
          foe(t2, { bar: false }),
        ],
        air:
          flight(c1, t1, 0.5) +
          R.shot(R.flightAt(c2, t2, 0.5), dir(c2, t2)) +
          ctext(127, 118, "spear: 30 u smear, 4.4 u wide, gold spine, shaft behind", 7.5) +
          ctext(127, 214, "longbow: 38 u smear, 3.2 u wide, white spine, vanes", 7.5),
      });
    })(),
    zoomRow(
      [
        (c, t) => flight(c, t, 0.55, {}, P1),
        (c, t) => R.shot(steelArrowVocab(1).flightAt(c, t, 0.55), dir(c, t)),
        (c, t) => flight(c, t, 0.55, { plain: true }, P1),
      ],
      ["spear in flight", "arrow in flight", "renderer's head"],
    ),
  ],
  captions: [
    "Slayer's when the foe has more Health: the server's `target-more-health` passes, the spear opener draws. The comparison is the server's; the two bars are the renderer's and the player's only tell. The +21 is folded into the one damage packet and nothing of ours is sized by it.",
    "Slayer's when the Paragon has more: the plain bite. 10 energy, 4 s recharge: nothing of ours. The look is the same as Merciless's miss of the rider, as Cruel's, as Chest Thumper's: the bar names the skill; the bite says a spear landed.",
    "The spear's flight against the longbow's at 2 px/u: a shorter, heavier smear (30 u, 4.4 u) behind a head with a 30 u wood shaft and no vanes, its spine the Paragon gold; the arrow's longer thin smear (38 u, 3.2 u), a white spine and green vanes. Speed is real: 700 against 880 u/s.",
    "At game zoom the spear reads by its shaft, a 30 px dark line behind a 9 px head; the arrow by its shorter 24 px shaft and vanes; the renderer's bare head alone is what a plain throw shows. The gold spine is a 1 px warm line on the spear's streak, apart from the arrow's white.",
  ],
});

// 6 Chest Thumper -------------------------------------------------------------------
rows.push({
  name: "Chest Thumper: Deep Wound if the foe has Cracked Armor; the opener; a blocked or missed throw is the renderer's alone",
  beats: [
    landScene({
      foe: { over: P.cracked(FOE, prng(61)) },
      air: P.spearOpener(FOE, ME) + note(8, 206, "a cracked foe: the opener"),
    }),
    landScene({ air: note(8, 206, "no Cracked Armor: the plain bite") }),
    scene({
      actors: [paragon(ME, FOE, { thrown: true }), foe(FOE, { over: P.guard(FOE, ME) })],
      air:
        flight(ME, FOE, 0.86, { plain: true }) +
        float(FOE, "Blocked", FLOAT_INFO) +
        note(
          8,
          206,
          "blocked: the sprite stops at the foe and fades 0.12 s; the word is the renderer's",
        ),
    }),
    scene({
      actors: [paragon(ME, FOE, { thrown: true }), foe(FOE)],
      air:
        `<g opacity="0.5">${flight(ME, FOE, 0.9, {})}</g>` +
        float(FOE, "Missed", FLOAT_INFO) +
        note(8, 206, "missed: the smear fades with the sprite, no bite, nothing standing"),
    }),
  ],
  captions: [
    "Chest Thumper on a foe with Cracked Armor: the server's `target-has-status cracked-armor` passes, `applied` holds `deep-wound`, the spear opener draws at the entry. The pale flecks on the body are the renderer's Cracked Armor cue, already there; the client never reads the status for the look.",
    "Chest Thumper on a whole foe: the plain bite. The rider's test is the server's and its result is `applied`, read once per hit. 5 energy, 5 s recharge, no cast art. Same as the other three conditional Deep Wounds: the bite is the spear's, the opener is the wound's.",
    "Blocked: `attack-blocked` reaches the client as a float and a sound and makes no hit (`signatureStrikeOf` sets `blocked` only on a body that already has one). The sprite stops at the foe and fades in 0.12 s; the smear, the renderer's rider, goes with it. Nothing of ours at the land.",
    "Missed, dodged or obstructed: no hit, no `ImpactHit`, no bite. The javelin and its smear fade with the sprite where it stops (a dodged throw flies to its aim point). A hit whose `damage` count is 0 and that did not knock is not struck (`steel-blows.ts:206`) and draws no bite either.",
  ],
});

// 7 Vicious Attack ------------------------------------------------------------------
rows.push({
  name: "Vicious Attack: Deep Wound on a critical hit; E's crit mark and the opener on `critical`; the Paragon due north, the hard facing",
  beats: [
    landScene({
      air:
        P.spearOpener(FOE, ME) +
        P.crit(FOE, ME, 1, P.entryOf(FOE, ME)) +
        float(FOE, "-88") +
        note(8, 206, "a critical: E's crit flash at the entry, the opener"),
    }),
    landScene({ air: float(FOE, "-44") + note(8, 206, "no critical: the plain bite, no opener") }),
    (() => {
      // The Paragon due north: the head comes down into the foe's band; the smear is cut at the line, the shaft is cut.
      const e = P.entryOf(FOE_S, ME_N);
      const d = dir(ME_N, FOE_S);
      const show = P.standLength(e, d, [ME_N, FOE_S]);
      return scene({
        actors: [paragon(ME_N, FOE_S, { thrown: true }), foe(FOE_S)],
        air:
          `<g opacity="0.55">${flight(ME_N, FOE_S, 0.62)}</g>` +
          P.bite(FOE_S, ME_N, {}) +
          P.barLine(FOE_S) +
          P.barLine(ME_N) +
          note(
            8,
            14,
            `due north: the smear is cut at the foe's r+8; the shaft would rise into the band, ${String(show)} u show, cut`,
          ),
      });
    })(),
    zoomRow(
      [
        (c, t) => P1.bite(t, c, {}) + P1.spearOpener(t, c) + P1.crit(t, c, 1, P1.entryOf(t, c)),
        zoomBite(),
        (c, t) => P1.bite(t, c, { elite: true }) + P1.spearOpener(t, c),
      ],
      ["crit + opener", "plain bite", "Cruel's elite"],
    ),
  ],
  captions: [
    "Vicious on a critical: `onCritical` runs in the same landing as the `damage` event with `critical: true` (`simulation.ts:10358`), so one message carries both: E's `#fffbe8` crit flash at the entry on `critical`, and the spear opener on `applied` holding `deep-wound`. The 13 s and the +17 draw nothing.",
    "Vicious without a critical: the plain bite, the float. The renderer's crit tint and slide are its own and stay. Of the five Deep Wounds, this is the one whose test IS on the frame (`critical`), and the one whose read apart is honest: the flash is there only when the test passed.",
    "The Paragon due north of the foe (#5549's facing): the head comes down into the foe's column from above its r+8 line. The smear is cut at the line (a clip, not a shorter smear); the standing spear would rise back up into the band, so under 10 u it is cut and the bite alone draws.",
    "At game zoom: the crit flash is a 6 px pale star at the entry over the opener's bar; the plain bite beside it; Cruel's elite look with the hairline on the stub. The study does not promise the hairline apart from the plain stub at 1 px/u (§ Open points); the flash and the opener are the reads.",
  ],
});

// 8 The gold against its neighbours -------------------------------------------------
rows.push({
  name: "Reads apart: the Paragon gold against the star, the elite hairline and Smiting's gold; one hue, four places",
  beats: [
    scene({
      actors: [],
      air:
        swatch(40, 70, PARAGON.gold, "#f0c850 Paragon") +
        swatch(100, 70, STEEL.gold, "#ffd23d star") +
        swatch(160, 70, STEEL.eliteGold, "#d4a72c elite") +
        swatch(220, 70, SMITING_GOLD, "#e8c060 Smiting") +
        P.shot([150, 150], EAST) +
        P.star([200, 150], P.u(4.5), STEEL.gold, 0.9) +
        note(
          8,
          196,
          "the gold is a line down the head and the smear; the star is a star at the entry; the hairline is an edge",
        ),
    }),
    landScene({
      bite: { elite: true },
      air:
        P.spearOpener(FOE, ME) +
        `<g opacity="0.5">${flight(ME, FOE, 0.7, { elite: true })}</g>` +
        note(
          8,
          206,
          "Cruel's land and its fading flight: hairline on the edge, gold on the spine, star at the entry",
        ),
    }),
    (() => {
      // The standing spear against the arrow's shaft, two foes shot from the same side.
      const t1 = /** @type {Pt} */ ([78, 124]);
      const t2 = /** @type {Pt} */ ([178, 124]);
      const c1 = /** @type {Pt} */ ([8, 168]);
      const c2 = /** @type {Pt} */ ([108, 168]);
      return scene({
        actors: [foe(t1), foe(t2)],
        air:
          P.bite(t1, c1, { bodies: [t1, t2] }) +
          R.strike(t2, c2, {}) +
          ctext(78, 196, "spear: 22 u, 2.4 u thick, bronze butt", 8) +
          ctext(178, 196, "arrow: 18 u, 1.6 u, vanes", 8),
      });
    })(),
    zoomRow(
      [
        zoomBite(),
        (c, t) => R.strike(t, c, {}),
        (c, t) => A.thrust(c, t, "main", {}) + A.opening(t, c, {}),
      ],
      ["spear standing", "arrow standing", "dagger: nothing left"],
    ),
  ],
  captions: [
    "Four golds share one hue (about 45°): the figure's accent `#f0c850`, the renderer's star `#ffd23d`, A's elite hairline `#d4a72c` and Smiting's `#e8c060`. Hue cannot hold them apart, so PLACE and SHAPE do: ours is a line down a moving head and its streak; the star is a star on a body; the hairline an edge.",
    "Where they meet: Cruel Spear's land. The flight has gone (0.12 s after the land), taking the gold spine with it; the star sits at the entry; the hairline runs the shaft's top. No gold is ever drawn as a star, a rim or a fill, and none on a body: the one place is the head and its trail, in the air.",
    "The standing spear against Ranger A's shaft, same angle: 22 u against 18, 2.4 u against 1.6, a bronze butt against green vanes, and no fletch anywhere. Both hold 2 px/u; at 1 px/u (right) the spear is a 22 px stub and the arrow an 18 px one with vanes. The thickness carries.",
    "At game zoom: a spear standing, an arrow standing, and a dagger that leaves nothing in the body. The three Steel ranged-or-thrust lands are told apart by what stays: thick stub, vaned stub, nothing. The gold is not asked to carry any of this at 1 px/u.",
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
/** The kit on a floor: the flight above, the land with the opener below. */
const kitOn = () => {
  const c1 = /** @type {Pt} */ ([40, 78]);
  const t1 = /** @type {Pt} */ ([214, 54]);
  const c2 = /** @type {Pt} */ ([40, 180]);
  const t2 = /** @type {Pt} */ ([190, 148]);
  return scene({
    actors: [
      paragon(c1, t1, { thrown: true, bar: false }),
      foe(t1, { bar: false }),
      paragon(c2, t2, { thrown: true, bar: false }),
      foe(t2, { bar: false }),
    ],
    air: flight(c1, t1, 0.5) + P.bite(t2, c2, { tear: false }) + P.spearOpener(t2, c2),
  });
};
extraRow(
  rows.length,
  "Floors: the flight and the land on the palest and darkest shipped floors; the gold on pale ground is the family's risk",
  [
    [
      kitOn(),
      `${HEAVENLY.fill} heavenly ground, the pale risk: the gold spine sits inside the steel smear with the iron hairline under it, the head keeps its iron outline, the shaft is dark wood on cream. The opener's stain is the darkest thing on the panel. All read.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `${WET_SAND.fill} wet sand: the wood is 3 steps darker than the sand, the bronze 2; the gold is a step lighter than the sand and holds by the smear's steel either side of it.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `${TRAIN.fill} Training Ground grass, Steel's risk floor for iron: the shaft and the chips carry by the cream line and the steel; the standing spear is the biggest dark mark on the body and reads first.`,
      TRAIN,
    ],
    [
      kitOn(),
      `${HALL.fill} the hall, the darkest floor: the wood is within 2 steps of the floor and would vanish; the cream line along the shaft's top and the bronze butt are what hold it. The gold reads brightest here.`,
      HALL,
    ],
  ],
);
extraRow(
  rows.length + 1,
  "Reduced motion: one frame held 300 ms, no travel of ours; the sprite's flight is the renderer's and keeps its own rule",
  [
    [
      flightScene({ k: 0.55 }),
      "The flight, held: the javelin and the smear drawn as a still around the sprite wherever the renderer puts it. The smear's fade is the only motion of ours, 300 ms in and out. The sprite travels as the renderer decides under reduced motion.",
      STUDY,
    ],
    [
      landScene(),
      "The bite, held: the chips at full reach, the entry, the standing spear at full length. No sparks flying, no shaft settling. 300 ms, then the fade.",
      STUDY,
    ],
    [
      landScene({ bite: { tear: true }, air: P.bleedDrop(FOE) }),
      "The tear, held, and the renderer's drop beside it: the handover is a still of the tear for its 300 ms; the drop keeps the renderer's own reduced-motion rule.",
      STUDY,
    ],
    [
      landScene({ air: P.spearOpener(FOE, ME) + P.crit(FOE, ME, 1, P.entryOf(FOE, ME)) }),
      "The opener and the crit flash, held: both at full size at once, the lips pried, the drops where they land. No prying animation, no flash growing.",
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
    "#5273 Paragon slice, board A: Spear Mastery, the wounds. A spear lands once, hard, at range",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(RAD)} px), game zoom 1 px/unit. Slice 1A: rows 1-7, one \`impact\` and one \`projectile\` per skill id.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} · wood ${PARAGON.wood} · bronze ${PARAGON.bronze} · cream ${PARAGON.cream} · Paragon gold ${PARAGON.gold} (head spine, smear spine) · star ${STEEL.gold} · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `borrowed: A's star, hand and chest · D's opener palette, drop and dust · E's crit and bar line · Ranger A's smear, shortened to 30 u (700 over 880 u/s) and widened to 4.4 u`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `standing spear 22 u, 2.4 u, walked back 1 u at a time and stopped 1 u under any r+8 in its column, cut under 10 u · over 360 facings at 77 u: whole ${String(M77.full)}, shortened ${String(M77.shortened)}, cut ${String(M77.cut)}`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
if (svg.includes("NaN")) throw new Error("NaN in the board svg");
const { out, bytes } = render("5273-steel-spears-study", svg, W);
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
