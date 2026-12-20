// Study board for #5577: the Warrior's Swordsmanship, board H, the sword
// bleeds (Sever Artery, Barbarous Slice, Crippling Slash, Seeking Blade,
// Gash, Hamstring, Knee Cutter, Quivering Blade). It sits on board G
// (`5273-steel-smashes-study.mjs`) and the boards under it, and adds,
// through `steel-sword-vocab.mjs`, the slash (the sword's long thin level
// stroke), the vein (the Bleeding going on along it), the hamstring (the
// slash dropped to the knee, the Crippled going on) and the turned blade
// (Seeking Blade on a block). Row 0 is the family language, rows 1-8 the
// skills (slice 1 rows 1-4, slice 2 rows 5-8), then the floors, the reads
// apart, the stack/4v4/reduced-motion row, the r+8 clamps with the
// Warrior due north of the foe, and the Warrior's own band with it due
// south.
//
// Output: docs/art/5273-steel-swords-study.png (and the .svg it is rendered
// from). Run from the repo root: node scripts/assets/5273-steel-swords-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelSwordVocab } from "./steel-sword-vocab.mjs";
import { steelHammerVocab } from "./steel-hammer-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 1.4;
const PW = 250;
const PH = 220;
const H8 = steelSwordVocab(S);
const H2 = steelSwordVocab(2.4); // the close-ups
const H1 = steelSwordVocab(1); // game zoom
const F1 = steelHammerVocab(1); // F's hammer, for the reads apart
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY } = H8;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_ENERGY = STEEL.energy;
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, stance?: boolean, bar?: boolean, cast?: number,
 *   health?: number, down?: boolean, fade?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body (or the renderer's lying pose), over-body marks, then rings,
 * bar and cast bar on top. @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelSwordVocab(Z);
  const r = BODY * Z;
  if (o.down) return (o.under ?? "") + V.fallen([x, y], o.team) + (o.over ?? "");
  let s = o.under ?? "";
  s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.enchanted) s += V.enchantRing([x, y]);
  if (o.stance) s += V.stanceRing([x, y]);
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.cast !== undefined) {
    const top = y - r - 19 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * o.cast)}" height="${f(h)}" fill="${CAST_FILL}"/>`;
  }
  if (o.fade !== undefined) return `<g opacity="${f(o.fade)}">${s}</g>`;
  return s;
};

/** @typedef {Omit<Figure, "S">} Actor */

/** A panel scene: ground art, bodies (each with its marks) back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure({ ...a, S: o.Z ?? S });
  s += o.air ?? "";
  return s;
};

/** The Warrior at `c` facing `t`, sword posed (A's stand-in for weapon-pose.ts). @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose */
const warrior = (c, t, pose, /** @type {Partial<Actor>} */ more = {}, V = H8) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    ...more,
    over: (more.over ?? "") + V.weapon(c, t, pose),
  });
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe walking `away` (A's motion lines, the study's stand-in for the slide). @param {Pt} t @param {Pt} away */
const moving = (t, away, /** @type {Partial<Actor>} */ more = {}, V = H8) =>
  foe(t, { ...more, under: (more.under ?? "") + V.motion(t, away) });
/** A foe wearing the renderer's Bleeding drop. @param {Pt} t */
const bleeding = (t, /** @type {Partial<Actor>} */ more = {}, V = H8) =>
  foe(t, { ...more, over: (more.over ?? "") + V.bleedDrop(t) });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S, lift = 0) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - (24 + lift) * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([62, 150]);
const FOE = /** @type {Pt} */ ([138, 118]);
const C2 = /** @type {Pt} */ ([38, 182]); // the close-ups, at 2.4x
const T2 = /** @type {Pt} */ ([132, 104]);
const EAST = /** @type {Pt} */ ([1, 0]);

// ---- the combos ------------------------------------------------------------------

/** The plain slash landing: the slash, A's bite at 0.8 on its line, A's stamp at 1 under the feet. @param {Pt} c @param {Pt} t */
const slashOn = (c, t, V = H8, o = {}) => V.slash(c, t, o) + V.slashBite(c, t, o);
/** The opener: the slash and the vein. @param {Pt} c @param {Pt} t */
const veinOn = (c, t, V = H8, o = {}) => slashOn(c, t, V, o) + V.vein(c, t, o);
/** The leg cut: the slash dropped low, its bite at the knee, and the hamstring. @param {Pt} c @param {Pt} t */
const legOn = (c, t, V = H8, o = {}) => slashOn(c, t, V, { ...o, low: true }) + V.hamstring(c, t);
/** The turned blade with its bite at the guard. @param {Pt} c @param {Pt} t */
const turnedOn = (c, t, V = H8, o = {}) => V.turned(c, t, o);
/** A's stamp at 1. @param {Pt} t @param {Pt} c */
const weight = (t, c, V = H8) => V.stamp(t, c, 1);

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const p1 = /** @type {[Pt, Pt]} */ ([
    [22, 70],
    [74, 54],
  ]);
  const p2 = /** @type {[Pt, Pt]} */ ([
    [140, 70],
    [192, 54],
  ]);
  const p3 = /** @type {[Pt, Pt]} */ ([
    [22, 172],
    [74, 156],
  ]);
  const p4 = /** @type {[Pt, Pt]} */ ([
    [140, 172],
    [192, 156],
  ]);
  rows.push({
    name: "The slash, the vein, the hamstring, the turned blade. A sword blow is light; its weight is what it leaves on the body.",
    beats: [
      scene({
        Z: 1,
        ground: weight(p1[1], p1[0], H1) + weight(p2[1], p2[0], H1) + weight(p3[1], p3[0], H1),
        actors: [
          warrior(p1[0], p1[1], "strike", { bar: false }, H1),
          foe(p1[1], { bar: false }),
          warrior(p2[0], p2[1], "strike", { bar: false }, H1),
          foe(p2[1], { bar: false }),
          warrior(p3[0], p3[1], "strike", { bar: false }, H1),
          foe(p3[1], { bar: false }),
          warrior(p4[0], p4[1], "strike", { bar: false }, H1),
          foe(p4[1], { bar: false, stance: true }),
        ],
        air:
          slashOn(p1[0], p1[1], H1) +
          veinOn(p2[0], p2[1], H1) +
          legOn(p3[0], p3[1], H1) +
          turnedOn(p4[0], p4[1], H1) +
          H1.vein(p4[0], p4[1]) +
          text(10, 104, "the slash", 8, C.ink) +
          text(128, 104, "the vein", 8, C.ink) +
          text(10, 208, "the hamstring", 8, C.ink) +
          text(128, 208, "the turned blade", 8, C.ink),
      }),
      scene({
        ground: weight(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: slashOn(CASTER, FOE) + float(FOE, "-24"),
      }),
      scene({
        ground: weight(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: veinOn(CASTER, FOE) + float(FOE, "-24"),
      }),
      scene({
        Z: 2.4,
        ground: weight(T2, C2, H2),
        actors: [warrior(C2, T2, "strike", {}, H2), foe(T2)],
        air: legOn(C2, T2, H2, { elite: true }) + H2.vein(C2, T2, { low: true }),
      }),
    ],
    captions: [
      "At 1 px/unit: the plain slash, long and thin, out past the body; the slash with the vein on its line; the leg cut, low, the tendon parted at the far rim and a scuff on the floor; the turned blade, stopped on A's guard spark at a foe in a stance, the vein opening anyway.",
      "The plain slash at study zoom: a faint lead-in from the Warrior's hand, then one thin lit blade, level at chest height, through the near rim and out past the far side to a needle point. A's bite at 0.8 on its line, A's stamp under the feet. No fan, no hook.",
      "The slash and the vein: the slash's line left on the body from the near rim to just past the centre, a thin red cut over a dark line, three coral beads on it and two drops letting go straight down. The renderer's Bleeding drop follows on its own.",
      "At 2.4x, Crippling Slash's every mark: the elite hairline in the low slash, the vein on the low line, the tendon's two lit ends pried apart at the back of the knee, the tip run down into one flat dark scuff with a tan top edge. Each keeps its own place.",
    ],
  });
}

// 1 Sever Artery ------------------------------------------------------------------
rows.push({
  name: "Sever Artery (3 adrenaline, 0 s): Bleeding 21 s, no bonus. The slash and the vein, the sword's baseline opener.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: veinOn(CASTER, FOE) + float(FOE, "-24"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, H2),
      actors: [warrior(C2, T2, "strike", {}, H2), foe(T2)],
      air: veinOn(C2, T2, H2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), bleeding(FOE)],
      air: veinOn(CASTER, FOE) + H8.critOn(CASTER, FOE) + float(FOE, "-36"),
    }),
  ],
  captions: [
    "The wind-up is the renderer's sword pose (weapon-pose.ts:123-128: the blade cocks back and out, rot 30, dx -4); an attack's cast hook never draws (cast-beats.ts:65-66). Nothing of ours yet. The three adrenaline have no event.",
    "The slash, A's bite at 0.8 and A's stamp at 1, then the vein from the hit's `applied` holding `bleeding`. No bonus damage, so the float is the base hit and the vein is what the blow was for.",
    "At 2.4x: the dark line under the red, its upper lip lit, three coral beads (`#ff7b72`, the renderer's drop colour), two drops falling straight down from the inner beads. All inside the disc, on the near half; gone within the impact.",
    "Already Bleeding and crit: the refresh still sends `status-applied`, so the vein plays again over the renderer's drop; E's crit mark at the slash's bite under the renderer's tint and slide. An immune foe sends none: the plain slash. The 21 s: cut.",
  ],
});

// 2 Barbarous Slice ------------------------------------------------------------------
rows.push({
  name: "Barbarous Slice (6 adrenaline, 0 s): +25; Bleeding 13 s only if the Warrior is not in a stance. The slash and the vein.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: veinOn(CASTER, FOE) + float(FOE, "-49"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, H2),
      actors: [warrior(C2, T2, "strike", {}, H2), foe(T2)],
      air: veinOn(C2, T2, H2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { stance: true }), foe(FOE)],
      air: slashOn(CASTER, FOE) + float(FOE, "-49"),
    }),
  ],
  captions: [
    "No stance on the Warrior: no ring at r+5. The wind-up is the renderer's pose. Six adrenaline, no event: cut.",
    "The slash and the vein, the same as Sever Artery's: the hit's `applied` holds `bleeding`, which it does only when the Warrior wore no stance. The +25 is in the float, the renderer's; the slash stays thin (decision 5).",
    "At 2.4x: one shape for every sword bleed, so the Warrior's three openers read alike and the bar tells them apart. 'Not in a stance' is the server's check (caster-lacks, effects.ts:3389-3397); the hit carries only the result.",
    "In a stance: the renderer's pale ring on the Warrior, no Bleeding, no `applied`. The plain slash, and nothing says why; the ring is the player's tell, and the client does not read it for this (cut).",
  ],
});

// 3 Crippling Slash ------------------------------------------------------------------
rows.push({
  name: "Crippling Slash (elite, 5 adrenaline, 0 s): Crippled 13 s and Bleeding 22 s. The leg cut with the vein and the hairline.",
  elite: true,
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air:
        legOn(CASTER, FOE, H8, { elite: true }) +
        H8.vein(CASTER, FOE, { low: true }) +
        float(FOE, "-24"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, H2),
      actors: [warrior(C2, T2, "strike", {}, H2), foe(T2)],
      air: legOn(C2, T2, H2, { elite: true }) + H2.vein(C2, T2, { low: true }),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: veinOn(CASTER, FOE, H8, { elite: true }) + float(FOE, "-24"),
    }),
  ],
  captions: [
    "The wind-up is the renderer's pose; nothing of ours. The elite is told by the hairline on the slash, not by a bigger blow.",
    "One hit, two payoffs: `applied` holds `crippled`, so the slash drops to the knee and the hamstring plays; it holds `bleeding`, so the vein lies on that low line. A's gold hairline runs inside the blade. The renderer's drop follows.",
    "At 2.4x: the low line through the legs, the beads and drops on its near half, the tendon parted at the far rim, the scuff on the floor past the feet. The vein's drops are shorter low down, so they stay inside the disc.",
    "Immune to Crippled, Bleeding landing: no `crippled` in `applied`, the slash stays at chest height with the hairline and the vein. Immune to both: the elite slash alone. The seconds: cut.",
  ],
});

// 4 Seeking Blade ------------------------------------------------------------------
rows.push({
  name: "Seeking Blade (5 Energy, 0 s, 4 s): +16; if blocked, the foe takes 16 and Bleeds 25 s. The turned blade, the one payoff on a block.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE, { stance: true })] }),
    scene({
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE, { stance: true })],
      air:
        turnedOn(CASTER, FOE) +
        H8.vein(CASTER, FOE) +
        float(FOE, "Blocked", FLOAT_INFO, S, 9) +
        float(FOE, "-16"),
    }),
    scene({
      Z: 2.4,
      actors: [warrior(C2, T2, "strike", {}, H2), foe(T2, { stance: true })],
      air: turnedOn(C2, T2, H2) + H2.vein(C2, T2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE) + float(FOE, "-40"),
    }),
  ],
  captions: [
    "The foe stands in a block stance, the renderer's pale ring at r+5. The wind-up is the renderer's pose; five Energy and four seconds are the bar's.",
    "Blocked: the hit has `blocked` and its `applied` holds `bleeding` (onBlocked's damage and status make the hit). The slash stops on A's guard spark at the near rim and glances off down and back; the vein opens anyway. No stamp: the blow did not land its weight.",
    "At 2.4x: the blade thick to the guard, the six-point spark and its splinters set level at chest height, the glance thinning out, the vein on the rim behind. The renderer's 'Blocked' and the 16 are its floats.",
    "A hit: the plain slash, bite and stamp, the +16 in the float. A blocked hit on a foe immune to Bleeding still has `blocked` and the damage: the turned blade without the vein. Every other miss or block makes no hit.",
  ],
});

// 5 Gash ------------------------------------------------------------------
rows.push({
  name: "Gash (5 adrenaline, 0 s): on a Bleeding foe, +17 and Deep Wound 17 s. The slash and D's opener on its line.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), bleeding(FOE)] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), bleeding(FOE)],
      air: slashOn(CASTER, FOE) + H8.openerOn(CASTER, FOE) + float(FOE, "-41"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, H2),
      actors: [warrior(C2, T2, "strike", {}, H2), bleeding(T2, { over: H2.stain(T2) }, H2)],
      air: slashOn(C2, T2, H2) + H2.openerOn(C2, T2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE) + float(FOE, "-24"),
    }),
  ],
  captions: [
    "The foe already wears the renderer's Bleeding drop (body-conditions.ts:197): the player's tell that the cash-in is live. Nothing of ours draws before the hit.",
    "The slash, then D's opener laid along the slash's line where the vein lies: the hit's `applied` holds `deep-wound`, which it does only when the foe was Bleeding. One cut held open, lit on both lips, its three dark drops thrown on along the line.",
    "At 2.4x: the opener unchanged in shape and colour, only aimed level; the renderer's stain (`#7a1018`) is at the centre, apart from it. Gash adds no Bleeding, so no vein: the drop already there is the renderer's.",
    "Not Bleeding: the condition fails on the server, no Deep Wound, no `applied`, the plain slash and nothing says why. 'Was bleeding' is on no field; the opener is the read. The 17 s: cut.",
  ],
});

// 6 Hamstring ------------------------------------------------------------------
rows.push({
  name: "Hamstring (5 Energy, 0 s, 10 s): Crippled 12.6 s. The leg cut and the hamstring, on a still foe the only read.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: legOn(CASTER, FOE) + float(FOE, "-24"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, H2),
      actors: [warrior(C2, T2, "strike", {}, H2), foe(T2)],
      air: legOn(C2, T2, H2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [
        warrior(CASTER, FOE, "strike"),
        moving(FOE, EAST, { under: H8.crippleDust(FOE, EAST) }),
      ],
      air: legOn(CASTER, FOE) + float(FOE, "-24"),
    }),
  ],
  captions: [
    "The foe stands still. The wind-up is the renderer's pose; five Energy and ten seconds are the bar's.",
    "The slash dropped low, its bite at the knee, and the hamstring: the hit's `applied` holds `crippled`. The tendon parts at the far rim, the back of the knee, and the tip runs down to one short flat scuff on the floor past the feet.",
    "At 2.4x: the two lit tendon ends pried apart across the low line, the scuff dark (`#5c5346`) with a tan top edge. The renderer's Crippled dust draws only while the foe moves (body-conditions.ts:599-603): on this still foe, the hamstring is all that says Crippled went on.",
    "On a foe walking off: the same hamstring, and the renderer's dust behind its feet, puffs trailing the way it came. Already Crippled: the refresh still sends `status-applied` and the hamstring plays. Immune: the plain slash at chest height.",
  ],
});

// 7 Knee Cutter ------------------------------------------------------------------
rows.push({
  name: "Knee Cutter (5 adrenaline, 0 s, 1 s): on a Crippled foe, gain 6 Energy and 2.6 strikes of adrenaline. The slash and A's glint.",
  beats: [
    scene({
      actors: [
        warrior(CASTER, FOE, "wind"),
        moving(FOE, EAST, { under: H8.crippleDust(FOE, EAST) }),
      ],
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air:
        slashOn(CASTER, FOE) +
        H8.glint(CASTER, FOE) +
        float(FOE, "-24") +
        float(CASTER, "+6", FLOAT_ENERGY),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, H2),
      actors: [warrior(C2, T2, "strike", {}, H2), foe(T2)],
      air: slashOn(C2, T2, H2) + H2.glint(C2, T2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE) + float(FOE, "-24"),
    }),
  ],
  captions: [
    "The foe limps off in the renderer's Crippled dust: the tell that the cash-in is live, and only while it moves. The wind-up is the renderer's pose.",
    "The plain slash and A's glint: the blue four-point star at the Warrior's hand and two motes going in, from the frame's `energy` (the caster's `energy-gain`). The amount is the renderer's float; the glint never counts. The glint is caster-drawn: the row sets `casterBounds`.",
    "At 2.4x: Knee Cutter lays no Crippled of its own, so no hamstring and the slash stays at chest height: the leg cut means a cripple went on, never one was cashed. The adrenaline is dropped on the wire (wire.ts:481-483): cut.",
    "Not Crippled, or the Warrior at full Energy: no `energy-gain` (gainEnergy sends none when nothing fills), so no glint and the plain slash. 'Was crippled' is on no field; the glint is the read.",
  ],
});

// 8 Quivering Blade ------------------------------------------------------------------
rows.push({
  name: "Quivering Blade (elite, 4 adrenaline, 0 s): +34; on a moving foe, Dazed 10 s. The elite slash and G's ringing.",
  elite: true,
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), moving(FOE, EAST)] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE, { over: H8.dazed(FOE) })],
      air:
        slashOn(CASTER, FOE, H8, { elite: true }) + H8.ringingOn(CASTER, FOE) + float(FOE, "-58"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, H2),
      actors: [warrior(C2, T2, "strike", {}, H2), foe(T2)],
      air: slashOn(C2, T2, H2, { elite: true }) + H2.ringingOn(C2, T2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE, H8, { elite: true }) + float(FOE, "-58"),
    }),
  ],
  captions: [
    "The foe is walking (the study's motion lines stand in for the renderer's slide). 'Was moving' is the server's (target-moving, effects.ts:3448-3449); nothing of ours draws for it.",
    "The elite slash, A's gold hairline inside the blade, and G's ringing: three pale sparks thrown off the slash's bite forward and a little up, from `applied` holding `dazed`. The renderer's Dazed cue circles the head after. The +34 never makes the blade heavy.",
    "At 2.4x: the sparks leave the bite along the slash's way, each smaller and fainter, gone in 300 ms; they never climb past chest height. A Dazed that breaks a spell sets `interrupted`: no interrupt spark is added (decision 4).",
    "On a still foe: no Dazed, no `applied`, the elite slash alone; nothing says why. An immune moving foe gets the same. The bonus is the float's.",
  ],
});

// ---- layout ----------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 8; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 5;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["the wind-up", "the slash", "the close-up", "the other case"];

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

/** The kit on a floor: a plain slash, the slash with the vein, the leg cut, the turned blade with the vein. */
const kitOn = () => {
  const c1 = /** @type {Pt} */ ([22, 88]),
    t1 = /** @type {Pt} */ ([72, 66]);
  const c2 = /** @type {Pt} */ ([150, 88]),
    t2 = /** @type {Pt} */ ([200, 66]);
  const c3 = /** @type {Pt} */ ([22, 186]),
    t3 = /** @type {Pt} */ ([72, 164]);
  const c4 = /** @type {Pt} */ ([150, 186]),
    t4 = /** @type {Pt} */ ([200, 164]);
  return scene({
    ground: weight(t1, c1) + weight(t2, c2) + weight(t3, c3),
    actors: [
      warrior(c1, t1, "strike", { bar: false }),
      foe(t1, { bar: false }),
      warrior(c2, t2, "strike", { bar: false }),
      foe(t2, { bar: false }),
      warrior(c3, t3, "strike", { bar: false }),
      foe(t3, { bar: false }),
      warrior(c4, t4, "strike", { bar: false }),
      foe(t4, { bar: false, stance: true }),
    ],
    air: slashOn(c1, t1) + veinOn(c2, t2) + legOn(c3, t3) + turnedOn(c4, t4) + H8.vein(c4, t4),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a plain slash, the slash with the vein, the leg cut with the hamstring, the turned blade) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      "Heavenly act tone, the palest floor. The slash's iron outline carries the thin blade; the vein's dark line under the red carries the cut; the scuff is the darkest thing on the floor; the guard spark reads by its lit core.",
      HEAVENLY,
    ],
    [
      kitOn(),
      "Coast wet sand. The risk floor for the scuff: dark and tan on mid tan. The dark lens body carries it and the tan rim lifts its top edge; the slash's lit top line sits between the two greys, as F's slab does.",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass. Every mark reads by its lit edge: the blade's top line, the vein's lip, the tendon's ends, the scuff's rim. The coral beads are the warmest thing on the floor.",
      TRAIN,
    ],
    [
      kitOn(),
      "The hall, the darkest floor. The blade and the guard spark are the brightest things after the renderer's star; the vein's red holds against the foe's dark body by its coral beads; the scuff's tan rim keeps it off the dark floor.",
      HALL,
    ],
  ],
);

// 10 Reads apart --------------------------------------------------------------------
{
  // The four Warrior strokes at game zoom: A's edge, D's chop, F's smash, H's slash.
  const pairs = /** @type {Array<[Pt, Pt]>} */ ([
    [
      [24, 78],
      [74, 56],
    ],
    [
      [144, 78],
      [194, 56],
    ],
    [
      [24, 182],
      [74, 160],
    ],
    [
      [144, 182],
      [194, 160],
    ],
  ]);
  const [pa, pd, pf, ph] = pairs;
  const strokes = scene({
    Z: 1,
    ground:
      H1.stamp(pa[1], pa[0]) +
      H1.stamp(pd[1], pd[0]) +
      F1.stamp(pf[1], pf[0]) +
      weight(ph[1], ph[0], H1),
    actors: [
      warrior(pa[0], pa[1], "strike", { bar: false }, H1),
      foe(pa[1], { bar: false }),
      {
        x: pd[0][0],
        y: pd[0][1],
        team: C.friend,
        bar: false,
        over: H1.axe(pd[0], pd[1], "strike"),
      },
      foe(pd[1], { bar: false }),
      {
        x: pf[0][0],
        y: pf[0][1],
        team: C.friend,
        bar: false,
        over: F1.hammer(pf[0], pf[1], "strike"),
      },
      foe(pf[1], { bar: false }),
      warrior(ph[0], ph[1], "strike", { bar: false }, H1),
      foe(ph[1], { bar: false }),
    ],
    air:
      H1.edge(pa[0], pa[1]) +
      H1.bite(pa[1], pa[0]) +
      H1.chop(pd[0], pd[1]) +
      H1.notch(pd[1], pd[0]) +
      F1.smash(pf[0], pf[1]) +
      F1.print(pf[1], pf[0]) +
      slashOn(ph[0], ph[1], H1) +
      text(8, 104, "A: the edge, a fan", 8, C.ink) +
      text(128, 104, "D: the chop, the beard", 8, C.ink) +
      text(8, 208, "F: the smash, the slab", 8, C.ink) +
      text(128, 208, "H: the slash, run out", 8, C.ink),
  });

  // The bleeds side by side at study zoom: the vein (standing), D's opener
  // (standing), D's laceration (fallen), the renderer's drop alone.
  const far = /** @type {Pt} */ ([-400, 260]);
  const b1 = /** @type {Pt} */ ([62, 62]),
    b2 = /** @type {Pt} */ ([188, 62]),
    b3 = /** @type {Pt} */ ([62, 160]),
    b4 = /** @type {Pt} */ ([188, 160]);
  const bleeds = scene({
    actors: [
      foe(b1, { bar: false }),
      foe(b2, { bar: false }),
      foe(b3, { bar: false, down: true }),
      bleeding(b4, { bar: false }),
    ],
    air:
      H8.vein([b1[0] - 300, b1[1]], b1) +
      H8.opener(b2, far) +
      H8.lacerate(b3, [b3[0] - 300, b3[1] + 200]) +
      text(30, 104, "H: the vein", 9, C.ink) +
      text(150, 104, "D: the opener", 9, C.ink) +
      text(14, 204, "D: the laceration", 9, C.ink) +
      text(140, 204, "renderer: the drop", 9, C.ink),
  });

  // The legs: the hamstring on a still foe, D's rake out of the stain, the
  // renderer's dust behind a moving foe.
  const l1 = /** @type {Pt} */ ([40, 92]),
    l2 = /** @type {Pt} */ ([128, 92]),
    l3 = /** @type {Pt} */ ([206, 92]);
  const lc = /** @type {Pt} */ ([-300, 92]);
  const legs = scene({
    actors: [
      foe(l1, { bar: false }),
      foe(l2, { bar: false, over: H8.stain(l2) }),
      moving(l3, EAST, { bar: false, under: H8.crippleDust(l3, EAST) }),
    ],
    air:
      H8.slash(lc, l1, { low: true, lead: false }) +
      H8.hamstring(lc, l1) +
      H8.rake(l2, [l2[0] - 300, l2[1] + 80]) +
      text(8, 160, "H: the hamstring", 9, C.ink) +
      text(100, 160, "D: the rake", 9, C.ink) +
      text(176, 160, "renderer: dust", 9, C.ink) +
      text(8, 196, "one low line, one flat scuff past the feet", 9, C.inkDim),
  });

  // The vein hands over: at the land, half-way, and after (the renderer's drop alone).
  const hc = /** @type {Pt} */ ([-300, 110]);
  const h1 = /** @type {Pt} */ ([44, 110]),
    h2 = /** @type {Pt} */ ([126, 110]),
    h3 = /** @type {Pt} */ ([208, 110]);
  const handOver = scene({
    actors: [foe(h1, { bar: false }), bleeding(h2, { bar: false }), bleeding(h3, { bar: false })],
    air:
      H8.vein(hc, h1) +
      `<g opacity="0.45">${H8.vein([h2[0] - 300, h2[1]], h2)}</g>` +
      text(22, 156, "0 ms", 9, C.ink) +
      text(100, 156, "150 ms", 9, C.ink) +
      text(176, 156, "300 ms on", 9, C.ink) +
      text(8, 196, "the vein on the near rim; the drop at the feet", 9, C.inkDim),
  });

  extraRow(
    rows.length + 1,
    "Reads apart: the four Warrior strokes, the bleeds, the legs, the hand-over",
    [
      [
        strokes,
        "At 1 px/unit, sword, axe and hammer told apart by the stroke alone: A's wide fan at the chest; D's steep chop ending in the beard; F's thick level run and hook ending on the slab; H's one thin lit line running out past the body to a needle point, with no fill and no end shape.",
        STUDY,
      ],
      [
        bleeds,
        "The vein lies along the slash on a standing body, thin and beaded, its drops falling down. D's opener is one thick cut held open with lit lips, its drops thrown on along the chop. D's laceration is three nicks across the chop on a fallen body. The renderer's drop falls beside the feet.",
        STUDY,
      ],
      [
        legs,
        "The hamstring is one low line, the tendon parted at the far rim and one flat scuff on the floor past the feet. D's rake is three scores dragged down the body from the stain to a rimmed ellipse. The renderer's dust is soft puffs trailing a moving foe's feet.",
        STUDY,
      ],
      [
        handOver,
        "The vein is gone within the impact, 300 ms, and hands over to the renderer's Bleeding drop, which then falls beside the feet for as long as the Bleeding lasts. Two places, two timings: the vein never stays and the drop never sits on the rim.",
        STUDY,
      ],
    ],
  );
}

// 11 The stack, the 4v4, reduced motion ------------------------------------------------
{
  // The stack, panel 1: a Gash crit on a foe already Bleeding and Deep
  // Wounded, the Warrior in a Strength stance.
  const gc = /** @type {Pt} */ ([62, 150]),
    gt = /** @type {Pt} */ ([138, 118]);
  const gashStack = scene({
    ground: weight(gt, gc),
    actors: [warrior(gc, gt, "strike", { stance: true }), bleeding(gt, { over: H8.stain(gt) })],
    air: slashOn(gc, gt) + H8.critOn(gc, gt) + H8.openerOn(gc, gt) + float(gt, "-62"),
  });

  // The stack, panel 2: a Seeking Blade blocked by a foe in a stance, the
  // vein opening anyway; beside it a Hamstring on a foe standing still.
  const sc = /** @type {Pt} */ ([30, 96]),
    st = /** @type {Pt} */ ([96, 72]);
  const hc = /** @type {Pt} */ ([110, 196]),
    ht = /** @type {Pt} */ ([176, 172]);
  const blockStack = scene({
    ground: weight(ht, hc),
    actors: [
      warrior(sc, st, "strike"),
      foe(st, { stance: true }),
      warrior(hc, ht, "strike"),
      foe(ht),
    ],
    air:
      turnedOn(sc, st, H8, { others: [hc, ht] }) +
      H8.vein(sc, st) +
      legOn(hc, ht, H8, { others: [sc, st] }) +
      float(st, "-16"),
  });

  // The 4v4 at game zoom: a Sever Artery at the left, a Crippling Slash at
  // the right, a Seeking Blade blocked between, allies casting and standing by.
  const crowd = scene({
    Z: 1,
    ground: weight([96, 96], [44, 120], H1) + weight([200, 150], [150, 172], H1),
    actors: [
      warrior([44, 120], [96, 96], "strike", {}, H1),
      foe([96, 96]),
      warrior([150, 172], [200, 150], "strike", {}, H1),
      foe([200, 150]),
      warrior([150, 60], [206, 50], "strike", {}, H1),
      foe([206, 50], { stance: true }),
      { x: 30, y: 196, team: C.friend, health: 0.6 },
      { x: 100, y: 40, team: C.friend, health: 0.9, cast: 0.5 },
      foe([60, 40], { enchanted: true }),
      foe([110, 160]),
    ],
    air:
      veinOn([44, 120], [96, 96], H1, {
        others: [
          [110, 160],
          [100, 40],
        ],
      }) +
      legOn([150, 172], [200, 150], H1, { elite: true, others: [[110, 160]] }) +
      H1.vein([150, 172], [200, 150], { low: true }) +
      turnedOn([150, 60], [206, 50], H1, { others: [[100, 40]] }) +
      H1.vein([150, 60], [206, 50]),
  });

  // Reduced motion: each shape held at its last frame.
  const stills = scene({
    Z: 1,
    ground: weight([84, 64], [30, 90], H1) + weight([200, 64], [146, 90], H1),
    actors: [
      warrior([30, 90], [84, 64], "strike", { bar: false }, H1),
      foe([84, 64], { bar: false }),
      warrior([146, 90], [200, 64], "strike", { bar: false }, H1),
      foe([200, 64], { bar: false }),
      warrior([30, 196], [84, 170], "strike", { bar: false }, H1),
      foe([84, 170], { bar: false, stance: true }),
    ],
    air:
      veinOn([30, 90], [84, 64], H1) +
      legOn([146, 90], [200, 64], H1) +
      turnedOn([30, 196], [84, 170], H1) +
      H1.vein([30, 196], [84, 170]) +
      text(10, 118, "the vein, held", 9, C.ink) +
      text(132, 118, "the hamstring, held", 9, C.ink) +
      text(120, 176, "the turned blade, held", 9, C.ink),
  });

  extraRow(rows.length + 2, "The stack, the 4v4 at game zoom, and reduced motion", [
    [
      gashStack,
      "A Gash crit on a foe already wearing the renderer's Bleeding drop and Deep Wound stain, the Warrior in a Strength stance (B's ring). E's mark at the bite under D's opener on the slash's line, the stain at the centre, the drop at the feet: four places on one body, none hiding another.",
      STUDY,
    ],
    [
      blockStack,
      "A Seeking Blade blocked by a foe in a stance: the turned blade on the guard spark beside the ring, the vein opening on the rim anyway. Below it a Hamstring on a foe standing still: no renderer's dust, so the tendon and the scuff are the only Crippled read.",
      STUDY,
    ],
    [
      crowd,
      "The 4v4 at game zoom: a Sever Artery at the left, a Crippling Slash at the right, a Seeking Blade blocked at the top. Each run-out stops short of a neighbour's bar band; each mark stays inside its own pair.",
      STUDY,
    ],
    [
      stills,
      "Reduced motion: one frame held 300 ms. The slash is a line, the vein a beaded cut with its drops already below it, the hamstring a parted tendon and a scuff, the turned blade a stopped line on a spark. None of it needs movement to read; nothing falls or runs.",
      STUDY,
    ],
  ]);
}

// 12 The r+8 clamps, the Warrior due north -------------------------------------------------
{
  const nc = /** @type {Pt} */ ([124, 82]),
    nt = /** @type {Pt} */ ([124, 136]);
  const bars = (/** @type {Pt[]} */ ps) => ps.map((p) => H8.barLine(p)).join("");
  const severNorth = scene({
    ground: weight(nt, nc),
    actors: [warrior(nc, nt, "strike"), foe(nt)],
    air: veinOn(nc, nt) + bars([nc, nt]),
  });
  const crippleNorth = scene({
    ground: weight(nt, nc),
    actors: [warrior(nc, nt, "strike"), foe(nt)],
    air: legOn(nc, nt, H8, { elite: true }) + H8.vein(nc, nt, { low: true }) + bars([nc, nt]),
  });
  const seekNorth = scene({
    actors: [warrior(nc, nt, "strike"), foe(nt, { stance: true })],
    air: turnedOn(nc, nt) + H8.vein(nc, nt) + bars([nc, nt]),
  });
  const sc = /** @type {Pt} */ ([124, 163]),
    st = /** @type {Pt} */ ([124, 109]);
  const quiverSouth = scene({
    ground: weight(st, sc),
    actors: [warrior(sc, st, "strike"), foe(st, { over: H8.dazed(st) })],
    air:
      slashOn(sc, st, H8, { elite: true }) +
      H8.ringingOn(sc, st) +
      H8.glint(sc, st) +
      bars([sc, st]),
  });
  extraRow(
    rows.length + 3,
    "The r+8 clamps, the hard way: the Warrior due north of the foe, and the foe due north (dashed: each body's health bar line)",
    [
      [
        severNorth,
        "Sever Artery, Warrior north: the lead-in leaves the hand, steps out to the side of the foe's bar band and comes in level at chest height, from the Warrior's side, never down over the head. The vein sits on the rim, far under the foe's dashed line.",
        STUDY,
      ],
      [
        crippleNorth,
        "Crippling Slash, Warrior north: the same step round the band, then the low line at the knee, the vein on it, the tendon at the far rim and the scuff on the floor. Everything is under the foe's centre; the hairline follows the blade.",
        STUDY,
      ],
      [
        seekNorth,
        "Seeking Blade blocked, Warrior north: A's guard spark is set level at chest height on the near rim, 20 u out, not on the line between the bodies where it would sit inside the foe's bar band. The glance falls away down; the vein stays in the disc.",
        STUDY,
      ],
      [
        quiverSouth,
        "The foe due north, Quivering Blade and Knee Cutter's glint: the lead-in steps round the Warrior's own band; the ringing's sparks go forward and only a little up, the last at most 11 u over the bite against a line about 20 u over it. The glint stays at the hand. Nothing of ours crosses a dashed line.",
        STUDY,
      ],
    ],
  );
}

// 13 The Warrior's own band, the Warrior due south ------------------------------------------
{
  const sc = /** @type {Pt} */ ([124, 163]),
    st = /** @type {Pt} */ ([124, 109]);
  const bars = (/** @type {Pt[]} */ ps) => ps.map((p) => H8.barLine(p)).join("");
  const crippleSouth = scene({
    ground: weight(st, sc),
    actors: [warrior(sc, st, "strike"), foe(st)],
    air: legOn(sc, st, H8, { elite: true }) + H8.vein(sc, st, { low: true }) + bars([sc, st]),
  });
  const severSouth = scene({
    ground: weight(st, sc),
    actors: [warrior(sc, st, "strike"), foe(st)],
    air: veinOn(sc, st) + bars([sc, st]),
  });
  extraRow(
    rows.length + 4,
    "The Warrior's own band: the Warrior due south of the foe, at melee range (dashed: each body's health bar line)",
    [
      [
        crippleSouth,
        "Crippling Slash, Warrior south: at melee range the Warrior's own bar band lies across the foe's knees, so the leg cut stays at the chest: the tendon parts on the chest line and no scuff is laid, its floor being under that band. The Crippled reads from the tendon alone.",
        STUDY,
      ],
      [
        severSouth,
        "Sever Artery, Warrior south: the chest line runs above the Warrior's band, so it is drawn whole, its run-out cut only where it would reach a band. Nothing of ours crosses a dashed line.",
        STUDY,
      ],
    ],
  );
}

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Warrior slice, Swordsmanship board H: the sword bleeds. A sword blow is light; its weight is the cut it leaves open",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.4x, game zoom 1 px/unit. Slice 1: rows 1-4 (the slash, the vein, the turned blade); slice 2: rows 5-8 (cash-ins, leg cut). Rank 12.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `edge ${STEEL.edge} · steel ${STEEL.steel} · iron ${STEEL.iron} (the slash) · vein ${H8.SWORD.vein} on ${H8.SWORD.veinShade}, beads ${H8.SWORD.bead} · scuff ${H8.SWORD.scuff} rimmed ${H8.SWORD.scuffRim} · ringing ${STEEL.dazed} (G's) · glint ${STEEL.energy} · flash ${H8.AXE.crit} (E's) · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `gold ${STEEL.gold} is the renderer's star · stain ${STEEL.stain}, drop ${H8.AXE.drop}, dust ${H8.AXE.dust} the renderer's cues · sword pose, crit tint and slide, stance ring, floats: the renderer's · no new hex on this board`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · slash ≤3.2 u wide, r+9 before to r+13 past, chest 3 u up (knee 8 u down) · bite 0.8 · vein r-1.5 to +2 u, 3 beads, 2 drops · scuff 13 u, r+2.5 down · lead-in out of every bar band`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-swords-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
