// Study board for #5590: the Warrior's Swordsmanship, board I, the sword
// slashes (Galrath Slash, Silverwing Slash, Pure Strike, Jaizhenju Strike,
// Final Thrust, Standing Slash, Steelfang Slash, Dragon Slash, Savage
// Slash, Sun and Moon Slash, Hundred Blades). It sits on board H
// (`5273-steel-swords-study.mjs`) and the boards under it, and adds,
// through `steel-slash-vocab.mjs`, the twin pass (Sun and Moon's second
// blade crossing back), the blade ring (Hundred Blades worn on the
// Warrior's rim) and the splash cut (its 26 on each adjacent foe). Row 0 is
// the family language, rows 1-9 the skills (slice 1 rows 1-4, slice 2 rows
// 5-9), then the floors, the reads apart, the stack/4v4/reduced-motion row,
// the r+8 clamps with the Warrior due north of the foe and the splash on
// every side, and the Warrior's own band with it due south.
//
// Output: docs/art/5273-steel-slashes-study.png (and the .svg it is rendered
// from). Run from the repo root: node scripts/assets/5273-steel-slashes-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelSlashVocab } from "./steel-slash-vocab.mjs";
import { steelSignetVocab } from "./steel-signet-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 1.4;
const PW = 250;
const PH = 220;
const I8 = steelSlashVocab(S);
const I2 = steelSlashVocab(2.4); // the close-ups
const I1 = steelSlashVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY } = I8;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, stance?: boolean, bar?: boolean, cast?: number,
 *   health?: number, down?: boolean }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body (or the renderer's lying pose), over-body marks, then rings,
 * bar and cast bar on top. @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelSlashVocab(Z);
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
const warrior = (c, t, pose, /** @type {Partial<Actor>} */ more = {}, V = I8) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    ...more,
    over: (more.over ?? "") + V.weapon(c, t, pose),
  });
/** The Warrior wearing Hundred Blades. @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose */
const bladed = (c, t, pose, /** @type {Partial<Actor>} */ more = {}, V = I8) =>
  warrior(c, t, pose, { ...more, over: (more.over ?? "") + V.bladeRing(c) }, V);
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe wearing the renderer's Bleeding drop. @param {Pt} t */
const bleeding = (t, /** @type {Partial<Actor>} */ more = {}, V = I8) =>
  foe(t, { ...more, over: (more.over ?? "") + V.bleedDrop(t) });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S, lift = 0) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - (24 + lift) * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([62, 150]);
const FOE = /** @type {Pt} */ ([138, 118]);
const C2 = /** @type {Pt} */ ([38, 182]); // the close-ups, at 2.4x
const T2 = /** @type {Pt} */ ([132, 104]);
// Hundred Blades: the Warrior in the middle, the target and one more foe adjacent.
const HB = /** @type {Pt} */ ([104, 142]);
const HT = /** @type {Pt} */ ([170, 122]);
const HN = /** @type {Pt} */ ([82, 80]);

// ---- the combos ------------------------------------------------------------------

/** The plain slash landing: H's slash and A's bite at 0.8 on its line. @param {Pt} c @param {Pt} t */
const slashOn = (c, t, V = I8, o = {}) => V.slash(c, t, o) + V.slashBite(c, t, o);
/** The twin pass: the slash, the return crossing back, a bite on each. @param {Pt} c @param {Pt} t */
const twinOn = (c, t, V = I8, o = {}) =>
  slashOn(c, t, V, o) + V.twinPass(c, t, o) + V.twinBite(c, t, o);
/** The cut-short: the slash with A's parry at the foe's hand. @param {Pt} c @param {Pt} t */
const parryOn = (c, t, V = I8, o = {}) => slashOn(c, t, V, o) + V.parry(t, c);
/** A's stamp at 1. @param {Pt} t @param {Pt} c */
const weight = (t, c, V = I8) => V.stamp(t, c, 1);
/** The splash: one short cut on each foe it hit, aimed from the Warrior. @param {Pt} c @param {Pt[]} ts */
const splashOn = (c, ts, V = I8, others = /** @type {Pt[]} */ ([])) =>
  ts.map((t) => V.splashCut(c, t, { others: [...ts.filter((u) => u !== t), ...others] })).join("");

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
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
  const hb = /** @type {Pt} */ ([170, 168]);
  const h1 = /** @type {Pt} */ ([206, 156]);
  const h2 = /** @type {Pt} */ ([150, 140]);
  rows.push({
    name: "The clean cut: H's slash and nothing left on the body. The twin pass, the cut-short, the blade ring and the splash cut.",
    beats: [
      scene({
        Z: 1,
        ground: weight(p1[1], p1[0], I1) + weight(p2[1], p2[0], I1) + weight(p3[1], p3[0], I1),
        actors: [
          warrior(p1[0], p1[1], "strike", { bar: false }, I1),
          foe(p1[1], { bar: false }),
          warrior(p2[0], p2[1], "strike", { bar: false }, I1),
          foe(p2[1], { bar: false }),
          warrior(p3[0], p3[1], "strike", { bar: false }, I1),
          foe(p3[1], { bar: false, cast: 0.6 }),
          bladed(hb, h1, "strike", { bar: false }, I1),
          foe(h1, { bar: false }),
          foe(h2, { bar: false }),
        ],
        air:
          slashOn(p1[0], p1[1], I1) +
          twinOn(p2[0], p2[1], I1) +
          parryOn(p3[0], p3[1], I1) +
          splashOn(hb, [h1, h2], I1) +
          text(10, 104, "the clean cut", 8, C.ink) +
          text(128, 104, "the twin pass", 8, C.ink) +
          text(10, 208, "the cut-short", 8, C.ink) +
          text(128, 208, "the blade ring, the splash", 8, C.ink),
      }),
      scene({
        ground: weight(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: slashOn(CASTER, FOE) + float(FOE, "-44"),
      }),
      scene({
        ground: weight(FOE, CASTER),
        actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
        air: twinOn(CASTER, FOE) + float(FOE, "-28") + float(FOE, "-28", FLOAT_HARM, S, 11),
      }),
      scene({
        Z: 2.4,
        actors: [bladed(C2, T2, "strike", {}, I2), foe(T2)],
        air: I2.splashCut(C2, T2),
      }),
    ],
    captions: [
      "At 1 px/unit: the plain slash, H's long thin line, A's bite and stamp, nothing left behind; the twin pass, a second blade crossing back in an X; the slash with A's parry at a casting foe's hand; Hundred Blades' teeth on the Warrior's rim and one short cut on each adjacent foe.",
      "The clean cut at study zoom: H's slash unchanged (the faint lead-in from the hand, the thin lit blade at chest height out past the far side), A's bite at 0.8 on its line, A's stamp under the feet. No vein, no mark on the body: the stroke is the whole read.",
      "The twin pass (Sun and Moon, `damage` counting two): H's slash, then the return in at the far rim, low, rising 18 u across the body, waist to shoulder, toward the Warrior's side and crossing the first a little past the centre. A's bite at 0.8 on each. Two floats, the renderer's.",
      "At 2.4x, Hundred Blades: six small steel teeth on the rim inside C's band, all leaning the same way round, the top sector left free; the splash cut, one short blade through the near rim, aimed from the Warrior and flattened toward level, no bite, no stamp.",
    ],
  });
}

// 1 Galrath Slash and Silverwing Slash ---------------------------------------------------
rows.push({
  name: "Galrath Slash and Silverwing Slash (7 adrenaline, 0 s): +32. Twins, one signature: the clean cut.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE) + float(FOE, "-52"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, I2),
      actors: [warrior(C2, T2, "strike", {}, I2), foe(T2)],
      air: slashOn(C2, T2, I2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE) + I8.critOn(CASTER, FOE) + float(FOE, "-70"),
    }),
  ],
  captions: [
    "The wind-up is the renderer's sword pose (weapon-pose.ts:123-128: the blade cocks back and out, then sweeps across the front to the left); an attack's cast hook never draws (cast-beats.ts:65-66). Nothing of ours yet. The seven adrenaline have no event: cut.",
    "H's slash, A's bite at 0.8, A's stamp at 1. The +32 is in the float, the renderer's; the slash stays thin (decision 6). Silverwing Slash shares the entry, as `PENETRATING` does for its pair (signatures/warrior.ts:126-127).",
    "At 2.4x: the blade's iron outline and lit top line, the needle point past the far rim, the bite's chevron on the line over the renderer's gold star. The body under it is untouched: when the impact ends, nothing of the blow stays.",
    "A crit: E's mark at the slash's bite under the renderer's crit tint and slide. That is the whole difference. An invulnerable foe makes no hit (`struck`, steel-blows.ts:148-150): no slash at all.",
  ],
});

// 2 Pure Strike and Jaizhenju Strike -------------------------------------------------------
rows.push({
  name: "Pure Strike and Jaizhenju Strike (5 Energy, 0 s, 8 s): +24; unblockable if the Warrior is in no stance. Twins: the clean cut.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE, { stance: true })] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE, { stance: true })],
      air: slashOn(CASTER, FOE) + float(FOE, "-44"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, I2),
      actors: [warrior(C2, T2, "strike", {}, I2), foe(T2)],
      air: slashOn(C2, T2, I2),
    }),
    scene({
      actors: [warrior(CASTER, FOE, "strike", { stance: true }), foe(FOE, { stance: true })],
      air: float(FOE, "Blocked", FLOAT_INFO),
    }),
  ],
  captions: [
    "A foe in a blocking stance (B's pale ring on it), the Warrior in none. The wind-up is the renderer's pose. 'No stance' is the server's check (`unblockableNow`, weapon-attack.ts:467-476); the hit carries only the damage.",
    "Unblocked through the foe's stance: the clean cut, the same as any landed hit. Nothing says the block was passed by: an unblockable hit is a plain hit. Jaizhenju Strike shares the entry.",
    "At 2.4x: the same blade, bite and stamp as Galrath Slash. Two families of cost (Energy here, adrenaline there) and the same stroke: the skill bar tells them apart, not the look.",
    "The Warrior in a stance (its own ring), the foe blocks: no `damage`, so no hit and nothing of ours; the renderer's block float. A blocked attack draws nothing on this board (only H's Seeking Blade has an `onBlocked`).",
  ],
});

// 3 Final Thrust ------------------------------------------------------------------------
rows.push({
  name: "Final Thrust (8 adrenaline, loses all adrenaline, 0 s): +33, doubled on a foe below half Health. The clean cut.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE) + float(FOE, "-53"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, I2),
      actors: [warrior(C2, T2, "strike", {}, I2), foe(T2)],
      air: slashOn(C2, T2, I2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE, { health: 0.35 })],
      air: slashOn(CASTER, FOE) + float(FOE, "-86"),
    }),
  ],
  captions: [
    "The wind-up is the renderer's pose. The cost and the loss of every other strike of adrenaline (`losesAllAdrenaline`, catalog :944) have no event on the wire: cut. The bar empties on its own.",
    "On a foe above half: the clean cut, +33 in the float. The slash is as thin as any: the thrust in the name is not a different stroke, since the renderer's sword pose has only the cut (weapon-pose.ts:123-128).",
    "At 2.4x: the same blade. A thrust drawn as a stab would need a pose the renderer does not have, and would read as A's bite alone; the board keeps one sword stroke.",
    "Below half (the foe's bar at 35%): the doubled bonus is the server's (`target-health-below 0.5`, effects.ts:3361) and only in the float. The clean cut, and nothing says why: a Health fraction is an amount, never a look (cut).",
  ],
});

// 4 Standing Slash ----------------------------------------------------------------------
rows.push({
  name: "Standing Slash (6 adrenaline, 0 s): +17, and +17 more while the Warrior is in a stance. The clean cut.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind", { stance: true }), foe(FOE)] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike", { stance: true }), foe(FOE)],
      air: slashOn(CASTER, FOE) + float(FOE, "-54"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, I2),
      actors: [warrior(C2, T2, "strike", { stance: true }, I2), foe(T2)],
      air: slashOn(C2, T2, I2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE) + float(FOE, "-37"),
    }),
  ],
  captions: [
    "In a stance: B's pale ring on the Warrior at r+5, the renderer's. The wind-up is the renderer's pose. The stance is the player's tell; the board does not echo it.",
    "In a stance: the clean cut, +34 in the float. 'In a stance' is the server's check (`caster-has stance`, effects.ts:3387); the hit carries only the damage. The lead-in leaves the hand inside the ring and does not touch it.",
    "At 2.4x, with the ring: the lead-in leaves the hand, the ring stays a ring, the blade runs out past the foe. Two shapes, two places.",
    "Out of a stance: the same clean cut, +17 in the float. Nothing of ours tells the two apart (cut, open point 2): the ring on the Warrior already does, on screen, the whole time.",
  ],
});

// 5 Steelfang Slash ---------------------------------------------------------------------
rows.push({
  name: "Steelfang Slash (7 adrenaline, 1 s): +25; on a knocked-down foe, gain 1 to 4.2 strikes of adrenaline. The clean cut.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE) + float(FOE, "-45"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, I2),
      actors: [warrior(C2, T2, "strike", {}, I2), foe(T2)],
      air: slashOn(C2, T2, I2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE, { down: true })],
      air: slashOn(CASTER, FOE) + float(FOE, "-45"),
    }),
  ],
  captions: [
    "The wind-up is the renderer's pose, held 1 s. An attack's cast hook never draws, so the second of wind-up has no art of ours. Seven adrenaline: no event.",
    "On a standing foe: the clean cut, +25 in the float.",
    "At 2.4x: the same blade, bite and stamp.",
    "On a fallen foe: the renderer's lying pose. 'Was knocked down' (effects.ts:3446) is not `knocked`, which is only 'this strike knocked it' (combat-feedback.ts:403-404); the adrenaline it gains is dropped on the wire (wire.ts:481-483). The clean cut, nothing says why (cut).",
  ],
});

// 6 Dragon Slash ------------------------------------------------------------------------
rows.push({
  name: "Dragon Slash (elite, 7 adrenaline, 0 s): +34 and 1 to 4.2 strikes of adrenaline. The clean cut with A's hairline.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE, I8, { elite: true }) + float(FOE, "-54"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, I2),
      actors: [warrior(C2, T2, "strike", {}, I2), foe(T2)],
      air: slashOn(C2, T2, I2, { elite: true }),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE, I8, { elite: true }) + I8.critOn(CASTER, FOE) + float(FOE, "-75"),
    }),
  ],
  captions: [
    "The wind-up is the renderer's pose. The adrenaline it costs and the adrenaline it gives back have no event (wire.ts:481-483): cut.",
    "The clean cut with A's gold hairline inside the blade, the elite's only tell. The +34 never makes it heavy: no wider blade, no second stamp (decision 6).",
    "At 2.4x: the hairline runs just inside the lit edge from the heel to past the far rim, gold `#d4a72c` on steel. The stroke is otherwise Galrath Slash's.",
    "A crit: E's mark at the bite, the hairline under it. A Dragon Slash crit and a Galrath Slash crit differ by the hairline alone.",
  ],
});

// 7 Savage Slash ------------------------------------------------------------------------
rows.push({
  name: "Savage Slash (5 Energy, 0.5 s, 10 s): interrupts; +32 if the action was a spell. The clean cut with A's parry.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE, { cast: 0.55 })] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE, { cast: 0.55 })],
      air: parryOn(CASTER, FOE) + float(FOE, "-52"),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, I2),
      actors: [warrior(C2, T2, "strike", {}, I2), foe(T2, { cast: 0.55 })],
      air: parryOn(C2, T2, I2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE) + float(FOE, "-20"),
    }),
  ],
  captions: [
    "A foe mid-cast (the renderer's cast bar). The wind-up is the renderer's pose, 0.5 s; no cast art of ours.",
    "The cast cut short: the hit's `interrupted` (combat-feedback.ts:405-407) adds A's parry, the foe's blade knocked wide and ours across it with a spark at the cross, at the foe's hand. The slash runs on through. The spell bonus is the float's.",
    "At 2.4x: the parry at the hand, the slash at the chest, the bite on the near rim: three places. 'Was a spell' (effects.ts:3398) and the cut skill's id are not on the frame, as Ranger board B decided (`5273-steel-interrupts-study.md:235-238`).",
    "A foe doing nothing: `interruptCast` returns early with no cast (effects.ts:1227-1250), no `interrupted`, so the plain clean cut. A guarded or uninterruptible foe gets the same.",
  ],
});

// 8 Sun and Moon Slash ------------------------------------------------------------------
rows.push({
  name: "Sun and Moon Slash (8 adrenaline, 0 s): two strikes, unblockable. The twin pass on `damage` 2; the clean cut on 1.",
  beats: [
    scene({ actors: [warrior(CASTER, FOE, "wind"), foe(FOE)] }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: twinOn(CASTER, FOE) + float(FOE, "-28") + float(FOE, "-28", FLOAT_HARM, S, 11),
    }),
    scene({
      Z: 2.4,
      ground: weight(T2, C2, I2),
      actors: [warrior(C2, T2, "strike", {}, I2), foe(T2)],
      air: twinOn(C2, T2, I2),
    }),
    scene({
      ground: weight(FOE, CASTER),
      actors: [warrior(CASTER, FOE, "strike"), foe(FOE)],
      air: slashOn(CASTER, FOE) + float(FOE, "-28"),
    }),
  ],
  captions: [
    "The wind-up is the renderer's pose. Both strikes go in one message (weapon-attack.ts:1700-1701, logged once at simulation.ts:6510-6521), so one impact sees both `damage` events.",
    "Both land, `damage` counting two (combat-feedback.ts:361-364): H's slash, then the return crossing back, one bite on each rim. One stamp: one blow's weight. The sun and moon are not tinted: warm reads as the elite's gold (open point 3).",
    "At 2.4x: the X lies across the chest, the return's heel at the far rim, its needle out toward the Warrior and cut short of its band. The two blades cross inside the disc, a little past the centre, never over the head.",
    "One strike only (`damage` 1, a miss on the other): the plain clean cut. Unblockable is static from the id, on no field, and needs none: a block makes no hit. A crit marks the hit, not a stroke, so E's mark sits at the first bite (`critical` is one per hit).",
  ],
});

// 9 Hundred Blades ----------------------------------------------------------------------
rows.push({
  name: "Hundred Blades (elite, 5 Energy, 0 s, 20 s): 15 s; at every sword attack, adjacent foes take 26. The blade ring and the splash cut.",
  beats: [
    scene({
      actors: [warrior(HB, HT, "rest", { over: I8.ringCast(HB, 0.45) }), foe(HT), foe(HN)],
    }),
    scene({
      ground: weight(HT, HB),
      actors: [bladed(HB, HT, "strike"), foe(HT), foe(HN)],
      air:
        slashOn(HB, HT) +
        splashOn(HB, [HT, HN]) +
        float(HT, "-44") +
        float(HT, "-26", FLOAT_HARM, S, 10) +
        float(HN, "-26"),
    }),
    scene({
      Z: 2.4,
      actors: [bladed(C2, T2, "strike", {}, I2), foe(T2)],
      air: I2.splashCut(C2, T2),
    }),
    scene({
      actors: [bladed(HB, HT, "strike"), foe(HT, { stance: true })],
      air: splashOn(HB, [HT]) + float(HT, "Blocked", FLOAT_INFO, S, 10) + float(HT, "-26"),
    }),
  ],
  captions: [
    "The use: not an attack, so the renderer's cast glow draws (cast-beats.ts:65-66; not drawn here); the teeth close in from 6 u out over ~300 ms. Its `status-applied` on the Warrior would make a hit there (`marked`, combat-feedback.ts:397-399): the impact skips the caster's own hit.",
    "Galrath Slash with Hundred Blades worn: H's slash at the target (-44), then the splash's own message (-26 on each) (`#logFired`, simulation.ts:7212-7225): one short cut on each foe it hit, the target included, each aimed from the Warrior. No floor ring: the message has no `area` (triggers.ts:689-694).",
    "At 2.4x: the teeth sit r-4.5 to r-0.5 inside C's band, each leaning clockwise on screen, lit on its outer edge; the cut is 14 u, 2.2 u wide, through the near rim with its needle inside the disc. It repeats every swing for 15 s, so it stays this light. The 26 never scales it.",
    "A blocked swing: the splash fires hit or not (`bearer-attacks`, statuses/warrior.ts:184-205), so the target still gets its cut under the block float. A swing with no foe adjacent makes no hit and draws nothing. The icon (status-icons.ts:97) is the renderer's.",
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

/** The kit on a floor: a clean cut, the twin pass, the cut-short, the blade ring with its splash. */
const kitOn = () => {
  const c1 = /** @type {Pt} */ ([22, 88]),
    t1 = /** @type {Pt} */ ([72, 66]);
  const c2 = /** @type {Pt} */ ([150, 88]),
    t2 = /** @type {Pt} */ ([200, 66]);
  const c3 = /** @type {Pt} */ ([22, 186]),
    t3 = /** @type {Pt} */ ([72, 164]);
  const c4 = /** @type {Pt} */ ([166, 188]),
    t4 = /** @type {Pt} */ ([212, 170]),
    n4 = /** @type {Pt} */ ([140, 146]);
  return scene({
    ground: weight(t1, c1) + weight(t2, c2) + weight(t3, c3),
    actors: [
      warrior(c1, t1, "strike", { bar: false }),
      foe(t1, { bar: false }),
      warrior(c2, t2, "strike", { bar: false }),
      foe(t2, { bar: false }),
      warrior(c3, t3, "strike", { bar: false }),
      foe(t3, { bar: false, cast: 0.6 }),
      bladed(c4, t4, "strike", { bar: false }),
      foe(t4, { bar: false }),
      foe(n4, { bar: false }),
    ],
    air: slashOn(c1, t1) + twinOn(c2, t2) + parryOn(c3, t3) + splashOn(c4, [t4, n4]),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (a clean cut, the twin pass, the cut-short, the blade ring with its splash) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      "Heavenly act tone, the palest floor. Every stroke carries its iron outline, so the thin blades and the short splash cuts hold against the pale stone; the teeth read by their iron edges on the Warrior's rim.",
      HEAVENLY,
    ],
    [
      kitOn(),
      "Coast wet sand. The blades' lit top lines sit between the floor's two tones, as H's slash does; the parry's spark is the brightest thing after the renderer's star.",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass. Every mark reads by its lit edge: the blades' top lines, the teeth's outer edges, the parry's spark. Nothing here is coloured: board I is all steel.",
      TRAIN,
    ],
    [
      kitOn(),
      "The hall, the darkest floor. The steel faces carry every stroke; the teeth hold against the Warrior's own dark body by their lit outer edges, the splash cuts against the foes' by their steel.",
      HALL,
    ],
  ],
);

// 11 Reads apart --------------------------------------------------------------------
{
  // H's slash with its vein against the clean cut; the twin pass against E's
  // Triple Chop fan; the blade ring against C's yoke and sliver and B's stance
  // band; the splash against E's carry and the renderer's area flash.
  const ac = /** @type {Pt} */ ([24, 78]),
    at = /** @type {Pt} */ ([74, 56]);
  const bc = /** @type {Pt} */ ([144, 78]),
    bt = /** @type {Pt} */ ([194, 56]);
  const cuts = scene({
    Z: 1,
    ground:
      weight(at, ac, I1) +
      weight(bt, bc, I1) +
      weight([74, 160], [24, 182], I1) +
      weight([194, 160], [144, 182], I1),
    actors: [
      warrior(ac, at, "strike", { bar: false }, I1),
      foe(at, { bar: false }),
      warrior(bc, bt, "strike", { bar: false }, I1),
      foe(bt, { bar: false }),
      warrior([24, 182], [74, 160], "strike", { bar: false }, I1),
      foe([74, 160], { bar: false }),
      {
        x: 144,
        y: 182,
        team: C.friend,
        bar: false,
        over: I1.axe([144, 182], [194, 160], "strike"),
      },
      foe([194, 160], { bar: false }),
    ],
    air:
      slashOn(ac, at, I1) +
      slashOn(bc, bt, I1) +
      I1.vein(bc, bt) +
      twinOn([24, 182], [74, 160], I1) +
      I1.chop([144, 182], [194, 160]) +
      I1.crit([194, 160], [144, 182]) +
      text(8, 104, "I: one strike lands", 8, C.ink) +
      text(128, 104, "H: the slash, the vein", 8, C.ink) +
      text(8, 208, "I: both land", 8, C.ink) +
      text(128, 208, "E: a crit chop", 8, C.ink),
  });

  const wc = /** @type {Pt} */ ([62, 64]),
    yc = /** @type {Pt} */ ([186, 64]),
    sc = /** @type {Pt} */ ([62, 166]),
    bc2 = /** @type {Pt} */ ([186, 166]);
  const east = /** @type {Pt} */ ([1, 0]);
  const rims = scene({
    Z: 2,
    actors: [
      { x: wc[0], y: wc[1], team: C.friend, bar: false, over: steelSlashVocab(2).bladeRing(wc) },
      { x: yc[0], y: yc[1], team: C.friend, bar: false, over: steelSignetVocab(2).yoke(yc, east) },
      {
        x: sc[0],
        y: sc[1],
        team: C.friend,
        bar: false,
        over: steelSignetVocab(2).sliver(sc, east),
      },
      { x: bc2[0], y: bc2[1], team: C.friend, bar: false, stance: true },
    ],
    air:
      text(8, 112, "I: the blade ring", 9, C.ink) +
      text(132, 112, "C: the yoke", 9, C.ink) +
      text(8, 214, "C: the sliver", 9, C.ink) +
      text(132, 214, "B: a stance band", 9, C.ink),
  });

  // The splash at game zoom against E's carry (Cleave) and the renderer's area flash (Triple Chop).
  const pc = /** @type {Pt} */ ([60, 70]),
    pt = /** @type {Pt} */ ([100, 54]),
    pn = /** @type {Pt} */ ([44, 30]);
  const qc = /** @type {Pt} */ ([180, 70]),
    qt = /** @type {Pt} */ ([220, 54]),
    qn = /** @type {Pt} */ ([216, 96]);
  const rc = /** @type {Pt} */ ([70, 176]),
    rt = /** @type {Pt} */ ([112, 160]),
    rn = /** @type {Pt} */ ([110, 200]);
  const splashes = scene({
    Z: 1,
    ground: I1.areaFlash(rc) + weight(qt, qc, I1),
    actors: [
      bladed(pc, pt, "rest", { bar: false }, I1),
      foe(pt, { bar: false }),
      foe(pn, { bar: false }),
      {
        x: qc[0],
        y: qc[1],
        team: C.friend,
        bar: false,
        over: I1.axe(qc, qt, "strike"),
      },
      foe(qt, { bar: false }),
      foe(qn, { bar: false }),
      { x: rc[0], y: rc[1], team: C.friend, bar: false, over: I1.axe(rc, rt, "strike") },
      foe(rt, { bar: false }),
      foe(rn, { bar: false }),
    ],
    air:
      splashOn(pc, [pt, pn], I1) +
      I1.chop(qc, qt) +
      I1.carry(qt, qn, qc) +
      I1.fan(rc, [rt, rn]) +
      text(8, 104, "I: the splash cuts", 8, C.ink) +
      text(136, 116, "E: the carry", 8, C.ink) +
      text(150, 196, "E: the fan, the flash", 8, C.ink),
  });

  // The parry on a slash against E's axe interrupt (Disrupting Chop).
  const parries = scene({
    Z: 1,
    ground: weight([84, 74], [30, 100], I1) + weight([200, 74], [146, 100], I1),
    actors: [
      warrior([30, 100], [84, 74], "strike", { bar: false }, I1),
      foe([84, 74], { bar: false, cast: 0.6 }),
      { x: 146, y: 100, team: C.friend, bar: false, over: I1.axe([146, 100], [200, 74], "strike") },
      foe([200, 74], { bar: false, cast: 0.6 }),
    ],
    air:
      parryOn([30, 100], [84, 74], I1) +
      I1.chop([146, 100], [200, 74]) +
      I1.breakCast([200, 74], [146, 100]) +
      text(8, 128, "I: the slash, A's parry", 8, C.ink) +
      text(128, 128, "E: the axe interrupt", 8, C.ink),
  });

  extraRow(
    rows.length + 1,
    "Reads apart: the clean cut, the twin pass, the blade ring, the splash and the cut-short against their neighbours",
    [
      [
        cuts,
        "At 1 px/unit. Down the left: Sun and Moon with one strike landing, the clean cut, against both, the X. Across the top: against H's slash with the vein, the same stroke; the red line is the bleed's alone. The X against E's crit chop, a steep short fan and a flash.",
        STUDY,
      ],
      [
        rims,
        "At 2x, on the Warrior's rim. The blade ring is six separate teeth all round, none in the top sector; C's yoke one arc at the back, C's sliver one segment at the front; B's stance band a ring outside the rim. Many small marks against one.",
        STUDY,
      ],
      [
        splashes,
        "At 1 px/unit. The splash cuts: one short stroke on each foe, nothing between the bodies and nothing on the floor. E's carry is a lower thin arc running from the chop on to the next foe; E's fan opens one chop across the neighbours over the renderer's area flash.",
        STUDY,
      ],
      [
        parries,
        "At 1 px/unit. The cut-short is the slash running through with A's parry, two blades crossed at the hand; E's axe interrupt is the chop with the spark at the hand and what fell from it, no crossed blade. The stroke under each tells sword from axe.",
        STUDY,
      ],
    ],
  );
}

// 12 The stack, the 4v4 and reduced motion ---------------------------------------------
{
  // A Sun and Moon Slash crit on a foe already wearing H's vein and the
  // renderer's Bleeding drop, Hundred Blades worn, its splash on that foe and
  // a second one; beside it a Savage Slash cutting a cast short.
  const sw = /** @type {Pt} */ ([62, 128]),
    st = /** @type {Pt} */ ([132, 104]),
    s2 = /** @type {Pt} */ ([86, 66]);
  const pw = /** @type {Pt} */ ([150, 196]),
    pt = /** @type {Pt} */ ([206, 176]);
  const stack = scene({
    ground: weight(st, sw) + weight(pt, pw),
    actors: [
      bladed(sw, st, "strike"),
      bleeding(st),
      foe(s2),
      warrior(pw, pt, "strike", { bar: false }),
      foe(pt, { bar: false, cast: 0.5 }),
    ],
    air:
      twinOn(sw, st, I8, { others: [pt] }) +
      I8.vein(sw, st) +
      I8.critOn(sw, st) +
      splashOn(sw, [st, s2]) +
      parryOn(pw, pt, I8, { others: [st] }) +
      float(st, "-28") +
      float(st, "-31", FLOAT_HARM, S, 11),
  });

  // The same body at 2.4x: the order of the marks.
  const closeStack = scene({
    Z: 2.4,
    ground: weight(T2, C2, I2),
    actors: [bladed(C2, T2, "strike", {}, I2), bleeding(T2, {}, I2)],
    air: twinOn(C2, T2, I2) + I2.vein(C2, T2) + I2.critOn(C2, T2) + I2.splashCut(C2, T2),
  });

  // The 4v4 at game zoom: a Sun and Moon at the left, Hundred Blades in the
  // middle with two foes adjacent, a Savage Slash at the top right.
  const crowd = scene({
    Z: 1,
    ground:
      weight([96, 96], [44, 120], I1) +
      weight([196, 156], [150, 172], I1) +
      weight([206, 50], [150, 60], I1),
    actors: [
      warrior([44, 120], [96, 96], "strike", {}, I1),
      foe([96, 96]),
      bladed([150, 172], [196, 156], "strike", {}, I1),
      foe([196, 156]),
      foe([124, 140]),
      warrior([150, 60], [206, 50], "strike", {}, I1),
      foe([206, 50], { cast: 0.6 }),
      { x: 30, y: 196, team: C.friend, health: 0.6 },
      { x: 100, y: 40, team: C.friend, health: 0.9, cast: 0.5 },
      foe([60, 40], { enchanted: true }),
    ],
    air:
      twinOn([44, 120], [96, 96], I1, {
        others: [
          [124, 140],
          [100, 40],
        ],
      }) +
      I1.critOn([44, 120], [96, 96]) +
      slashOn([150, 172], [196, 156], I1, { others: [[124, 140]] }) +
      splashOn(
        [150, 172],
        [
          [196, 156],
          [124, 140],
        ],
        I1,
      ) +
      parryOn([150, 60], [206, 50], I1, { others: [[100, 40]] }),
  });

  // Reduced motion: each shape held at its last frame.
  const stills = scene({
    Z: 1,
    ground: weight([84, 64], [30, 90], I1) + weight([200, 64], [146, 90], I1),
    actors: [
      warrior([30, 90], [84, 64], "strike", { bar: false }, I1),
      foe([84, 64], { bar: false }),
      warrior([146, 90], [200, 64], "strike", { bar: false }, I1),
      foe([200, 64], { bar: false, cast: 0.6 }),
      bladed([60, 190], [104, 172], "rest", { bar: false }, I1),
      foe([104, 172], { bar: false }),
      foe([40, 150], { bar: false }),
    ],
    air:
      twinOn([30, 90], [84, 64], I1) +
      parryOn([146, 90], [200, 64], I1) +
      splashOn(
        [60, 190],
        [
          [104, 172],
          [40, 150],
        ],
        I1,
      ) +
      text(10, 118, "the twin pass, held", 9, C.ink) +
      text(132, 118, "the cut-short, held", 9, C.ink) +
      text(126, 196, "the teeth, the cuts", 9, C.ink),
  });

  extraRow(rows.length + 2, "The stack, the 4v4 at game zoom, and reduced motion", [
    [
      stack,
      "A Sun and Moon crit on a foe wearing H's vein and the renderer's Bleeding drop, Hundred Blades worn: the X across the chest, the vein on the near half, E's mark at the first bite, the splash cut on the near rim, the drop at the feet. A Savage Slash cuts a cast short below. None hides another.",
      STUDY,
    ],
    [
      closeStack,
      "The order on one body, front to back: the splash cut (its own message, the same frame) over the twin pass over the vein over the body; the bite stars on the rims, E's mark on the first. The splash cut sits on the near rim, the X's middle past the centre, so the two never share a point.",
      STUDY,
    ],
    [
      crowd,
      "The 4v4 at game zoom: a Sun and Moon crit at the left, a Hundred Blades swing in the middle with two foes adjacent, a Savage Slash at the top right. Every run-out stops short of a neighbour's bar band; each splash cut stays on its own foe.",
      STUDY,
    ],
    [
      stills,
      "Reduced motion: one frame held 300 ms. The twin pass is two crossed lines, the cut-short a slash and a crossed pair at the hand, the splash a short line per foe, the teeth already in place with no closing in. None of it needs movement to read.",
      STUDY,
    ],
  ]);
}

// 13 The r+8 clamps, the Warrior due north, the splash on every side -------------------------
{
  const nc = /** @type {Pt} */ ([124, 82]),
    nt = /** @type {Pt} */ ([124, 136]);
  const bars = (/** @type {Pt[]} */ ps) => ps.map((p) => I8.barLine(p)).join("");
  const twinNorth = scene({
    ground: weight(nt, nc),
    actors: [warrior(nc, nt, "strike"), foe(nt)],
    air: twinOn(nc, nt) + bars([nc, nt]),
  });
  const savageNorth = scene({
    ground: weight(nt, nc),
    actors: [warrior(nc, nt, "strike"), foe(nt, { cast: 0.5 })],
    air: parryOn(nc, nt) + bars([nc, nt]),
  });
  // Hundred Blades with a foe adjacent on every side, at study zoom.
  const hc = /** @type {Pt} */ ([124, 118]);
  const ring = /** @type {Pt[]} */ (
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = (i * Math.PI) / 4;
      return [
        hc[0] + Math.cos(a) * 42 * (i % 2 ? 1.25 : 1),
        hc[1] + Math.sin(a) * 42 * (i % 2 ? 0.95 : 1),
      ];
    })
  );
  const allSides = scene({
    Z: 1,
    actors: [bladed(hc, ring[0], "strike", {}, I1), ...ring.map((p) => foe(p))],
    air: splashOn(hc, ring, I1) + [hc, ...ring].map((p) => I1.barLine(p)).join(""),
  });
  const dragonNorth = scene({
    ground: weight(nt, nc),
    actors: [bladed(nc, nt, "strike"), foe(nt)],
    air: slashOn(nc, nt, I8, { elite: true }) + I8.splashCut(nc, nt) + bars([nc, nt]),
  });
  extraRow(
    rows.length + 3,
    "The r+8 clamps, the hard way: the Warrior due north of the foe, and Hundred Blades' splash on every side (dashed: each body's health bar line)",
    [
      [
        twinNorth,
        "Sun and Moon, Warrior north: H's lead-in steps round the foe's band and comes in level; the return crosses back from waist to shoulder, from the weapon hand's side, both far under the foe's dashed line. The X stays across the chest.",
        STUDY,
      ],
      [
        savageNorth,
        "Savage Slash, Warrior north, the foe casting: A's parry sits at the foe's hand, beside the body, under its bar and cast bar; the slash runs level at the chest. Nothing climbs to the bars.",
        STUDY,
      ],
      [
        allSides,
        "Hundred Blades at 1 px/unit with eight foes adjacent, one on every side. Each cut is aimed from the Warrior but flattened to 0.45 off level and held at the chest: the cut on the foe due north stays under its line, the one due south steps down off the Warrior's own band.",
        STUDY,
      ],
      [
        dragonNorth,
        "Dragon Slash with Hundred Blades worn, Warrior north: the elite slash and the splash cut on the same foe, the cut aimed down-screen but flattened, so it lies on the near rim at the chest, beside the slash's bite, not across the head. The teeth stay off the Warrior's top.",
        STUDY,
      ],
    ],
  );
}

// 14 The Warrior's own band, the Warrior due south ------------------------------------------
{
  const sc = /** @type {Pt} */ ([124, 163]),
    st = /** @type {Pt} */ ([124, 109]);
  const bars = (/** @type {Pt[]} */ ps) => ps.map((p) => I8.barLine(p)).join("");
  const twinSouth = scene({
    ground: weight(st, sc),
    actors: [warrior(sc, st, "strike"), foe(st)],
    air: twinOn(sc, st) + bars([sc, st]),
  });
  const splashSouth = scene({
    actors: [bladed(sc, st, "strike"), foe(st)],
    air: I8.splashCut(sc, st) + bars([sc, st]),
  });
  extraRow(
    rows.length + 4,
    "The Warrior's own band: the Warrior due south of the foe, at melee range (dashed: each body's health bar line)",
    [
      [
        twinSouth,
        "Sun and Moon, Warrior south: the first slash is H's, run out whole above the Warrior's band; the return's run-out toward the Warrior's side is cut where it would reach that band. The X still crosses inside the disc.",
        STUDY,
      ],
      [
        splashSouth,
        "The splash cut, Warrior south: its chest line would cross the Warrior's own band, so it steps down to the waist, then the knee, the first that clears; here it lies low on the near rim. Nothing of ours crosses a dashed line.",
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
    "#5273 Warrior slice, Swordsmanship board I: the sword slashes. The clean cut: the stroke is the whole read",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.4x, game zoom 1 px/unit. Slice 1: rows 1-4 (the plain slashes); slice 2: rows 5-9 (the strokes that do something). Rank 12.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `edge ${STEEL.edge} · steel ${STEEL.steel} · iron ${STEEL.iron} (the slash, the twin pass, the teeth, the splash cut) · spark ${STEEL.spark} (A's parry) · flash ${I8.AXE.crit} (E's) · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `gold ${STEEL.gold} is the renderer's star · drop ${I8.AXE.drop} the renderer's · sword pose, cast glow, crit tint and slide, stance ring, status icon, floats: the renderer's · no new hex on this board`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · slash as H · return r+9 in at the far rim, waist to shoulder (18 u), to r+11 out · teeth 6, r-4.5 to r-0.5, top 0.5 rad free · splash cut 14 u, ≤2.2 u wide, ≤0.45 off level, chest/waist/knee`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-slashes-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
