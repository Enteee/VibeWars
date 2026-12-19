// The Steel signets study board: Warrior slice of #5273, Strength board C,
// the rest of Strength: Dolyak Signet, Endure Pain, Rage of the Ntouka,
// Signet of Strength, "You Will Die!", "I Will Survive!", Signet of Stamina,
// Lion's Comfort, Warrior's Cunning, "I Will Avenge You!", Flourish and "I
// Meant to Do That!". It adds to boards A (the blows, #5441) and B (the
// stances, #5448) the four grammars the later Warrior boards inherit: the
// worn steel (a buff that is not a stance, a mark on the body's own rim
// inside the band), the charge (a signet held in the blade, broken by the
// attack that spends it), the bark (a steel edge riding the renderer's shout
// ring, never a second ring) and the breath (a heal drawn in, a blade
// re-lit). Row 0 is the language, then a row of four beats per skill (the
// cast or the shout, worn, the payoff or the end, the other case), then the
// floors, and the reads-apart row with the stack of six, a 4v4 at game zoom
// and the reduced-motion stills. The shapes live in `steel-signet-vocab.mjs`
// on top of boards B's and A's vocabularies;
// `node scripts/assets/5273-steel-signets-study.mjs` writes
// docs/art/5273-steel-signets-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.

import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelSignetVocab } from "./steel-signet-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelSignetVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const D = steelSignetVocab(S);
const D1 = steelSignetVocab(1); // game zoom
const D2 = steelSignetVocab(2.6); // the close-ups
const D3 = steelSignetVocab(1.8); // the stack panel: three bodies
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add, rot } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const FLOAT_HEAL = "#7ee787";
const VIOLET = "#a77bff";
const CAST = "#ffd9a0";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, band?: boolean,
 *   moving?: Pt, enchanted?: boolean, hexed?: boolean, bar?: boolean, health?: number, wide?: boolean,
 *   down?: boolean, fade?: number }} Actor
 */

/**
 * Everything a body wears at `Z` px/unit, in draw order: the streaks and
 * the feet marks under it, the body, the stance band and its mark, the
 * brass ring, the bar and the hex halo on top.
 * @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelSignetVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  if (o.down) return V.fallen([x, y], o.team) + (o.over ?? "");
  let s = "";
  if (o.band && o.moving) s += V.streaks([x, y], o.moving);
  s += o.under ?? "";
  s += body(x, y, Z, o.team, BODY);
  if (o.band) s += V.band([x, y]);
  s += o.over ?? "";
  if (o.enchanted) s += V.enchantRing([x, y]);
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = (o.wide ? 40 : 34) * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.85))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.hexed) {
    const cy = y - r - 13 * Z - 0.3 * r;
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * V.TAU + V.TAU / 12;
      pts.push([x + Math.cos(a) * r, cy + Math.sin(a) * 0.3 * r]);
    }
    s += `<polyline points="${pts
      .slice(0, 5)
      .map(([px, py]) => `${f(px)},${f(py)}`)
      .join(
        " ",
      )}" fill="none" stroke="${VIOLET}" stroke-width="${f(2 * Z)}" stroke-opacity="0.9"/>`;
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

const ME = /** @type {Pt} */ ([78, 132]);
const FOE = /** @type {Pt} */ ([200, 118]);
const FACE = dir(ME, FOE);
/** The way a walker goes: across and down, so the back of the rim shows on the left. */
const RUN = /** @type {Pt} */ (rot(FACE, 0.5));
/** The close-up body and the way it faces. */
const CU = /** @type {Pt} */ ([110, 124]);
const CU_T = /** @type {Pt} */ ([200, 88]);

/**
 * The Warrior at `c` facing `t`: its weapon posed, `mark` painted over the
 * body. No band unless `more.band` says so: none of this board's buffs is a
 * stance (body-rings.ts draws the band for `stance` only).
 * @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose
 * @param {string} mark @param {Partial<Actor>} [more]
 */
const warrior = (c, t, pose, mark, more = {}, V = D) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ...more,
    over: V.weapon(c, t, pose) + mark + (more.over ?? ""),
  });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe mid-swing at the Warrior: a dim blade out. @param {Pt} t @param {Pt} c */
const swinging = (t, c, /** @type {Partial<Actor>} */ more = {}, V = D) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "strike", true) });
/** A dead ally at `p`: the renderer's fallen ellipse. @param {Pt} p */
const dead = (p) => /** @type {Actor} */ ({ x: p[0], y: p[1], team: C.friend, down: true });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/** The renderer's cast bar under a body, `k` 0..1 full. @param {Pt} c */
const castBar = (c, k, Z = S) => {
  const w = 30 * Z,
    h = 3 * Z,
    top = c[1] + BODY * Z + 6 * Z;
  return (
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w * k)}" height="${f(h)}" fill="${CAST}"/>`
  );
};
/** The renderer's cast glow at the weapon hand. @param {Pt} c @param {Pt} t */
const castGlow = (c, t, V = D) => {
  const h = V.hand(c, t);
  return `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="${f(V.u(4.5))}" fill="${CAST}" fill-opacity="0.35"/>`;
};

/** The setting beat: the worn steel landing, one iron ring on the rim closing inward, 150 ms. @param {Pt} c */
const set = (c, V = D) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(V.u(BODY + 2.5))}" fill="none" stroke="${STEEL.iron}" stroke-width="${f(V.u(1.2))}" stroke-opacity="0.7"/>` +
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(V.u(BODY + 2.5))}" fill="none" stroke="${STEEL.steel}" stroke-width="${f(V.u(0.5))}" stroke-opacity="0.6"/>`;

/** The plain run-out: the mark fading, 300 ms; drawn at its middle. @param {string} s */
const fading = (s) => `<g opacity="0.4">${s}</g>`;

/**
 * The shout as the renderer and the family draw it together: the ring and the bark on it.
 * @param {Pt} c @param {Pt} v @param {number} k @param {{ rise?: boolean, elite?: boolean }} [o]
 */
const shout = (c, v, k, o = {}, V = D) => V.shoutRing(c, k) + V.bark(c, v, k, o);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const cL = /** @type {Pt} */ ([76, 128]),
    cR = /** @type {Pt} */ ([186, 128]);
  const fL = add(cL, FACE, 60),
    fR = add(cR, FACE, 60);
  rows.push({
    name: "Steel worn, held, voiced and breathed: four grammars on the body the renderer draws, each in a place no earlier Steel board uses.",
    beats: [
      scene({
        actors: [
          warrior(cL, fL, "rest", D.yoke(cL, FACE, true)),
          warrior(cR, fR, "rest", D.sliver(cR, FACE)),
        ],
      }),
      scene({
        actors: [
          warrior(cL, fL, "rest", D.held(cL, fL, "tip")),
          warrior(cR, fR, "rest", D.held(cR, fR, "hilt")),
        ],
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", ""), foe(FOE)],
        air: shout(ME, FACE, 0.5),
      }),
      scene({
        actors: [
          warrior(cL, fL, "rest", D.breath(cL, fL, 0.5)),
          warrior(cR, fR, "rest", D.reload(cR, fR, 0.7)),
        ],
      }),
    ],
    captions: [
      "The worn steel: a buff that is not a stance has no band, so it is a mark on the body's own rim, r-4.5..r-0.5, inside where a band would sit. The guard is the yoke at the back (left, Dolyak's iron and pegs); the swing is the sliver by the weapon hand (right).",
      "The charge: a signet held in the blade, a spark-white bead in an iron collar. At the tip it is the attacks (Signet of Strength); at the hilt the body (Signet of Stamina). It forms over the cast and breaks on the attack that spends it, thrown off with board B's spark.",
      "The bark: the renderer's shout ring is one cool 2 px ring leaving the body over 0.3 s (shout-marks.ts). Steel's shout is a hard iron-outlined steel edge riding that ring, in front of the body or toward the foe it named. Never a second ring, never a change to the ring.",
      "The breath: Lion's Comfort's steel drawn in to the chest from the shield side (left), the one place the blows have not used, and Flourish's edge re-lit along the blade hilt to tip (right). Both are a cast skill's impact at the caster, over the renderer's own floats.",
    ],
  });
}

// 1 Dolyak Signet ----------------------------------------------------------------------
{
  rows.push({
    name: "Dolyak Signet (signet, 20 s): 17.6 s, +34 armor, you cannot be knocked down, you move 75% slower. The heavy yoke.",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", D.yoke(ME, FACE, true))],
        air: set(ME),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", D.yoke(ME, RUN, true), { moving: RUN })] }),
      scene({
        Z: 2.6,
        actors: [warrior(CU, CU_T, "rest", D2.yoke(CU, dir(CU, CU_T), true), {}, D2)],
      }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", D.yoke(ME, RUN, true) + D.drag(ME, RUN), {
            band: true,
            moving: RUN,
          }),
        ],
      }),
    ],
    captions: [
      "Set: a signet at 0 s has no cast bar, so the yoke lands at once with one iron ring closing on the rim, 150 ms. The signet mark on the skill bar is the lock layer's. The yoke is iron, the guard colour, with two pegs down to the floor behind: the body rooted.",
      "Worn on the move: `moving` is 0.25 speed, and the pegs drag, trailing the walk. No streaks: those are the band's and this is no stance. A knockdown that Dolyak stops sends no event (effects.ts:2825), so no beat marks it; the standing body is the mark.",
      "Close-up, 2.6x. The yoke spans 0.75 rad each side of the back, iron-filled with a steel rim and inner line; the pegs are iron 2.6 u with a steel core, footed at r+4.2. Everything stays inside r+4.2, under a band's marks.",
      "The stack: Dolyak worn under Flail's band and drag (board B). The yoke is inside the band, the drag's links outside it; the two are different metals at different radii, and both say 'slow'. Run out: the yoke fades 300 ms with the status, the renderer's timing.",
    ],
  });
}

// 2 Endure Pain ------------------------------------------------------------------------
{
  rows.push({
    name: "Endure Pain (5e, 30 s): 15.8 s, +258 maximum Health. The wide yoke.",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", D.yoke(ME, FACE))],
        air: set(ME),
      }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", D.yoke(ME, FACE), { wide: true, health: 0.6 }),
          swinging(FOE, ME),
        ],
        air: float(ME, "-61"),
      }),
      scene({
        Z: 2.6,
        actors: [warrior(CU, CU_T, "rest", D2.yoke(CU, dir(CU, CU_T)), { wide: true }, D2)],
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", fading(D.yoke(ME, FACE)), { health: 0.5 })],
        air: float(ME, "-198", FLOAT_HARM),
      }),
    ],
    captions: [
      "Set: no cast, the iron ring closing and the steel yoke on the back of the rim at once. It is steel, not iron, and wider than Dolyak's: the extra body carried, not a root. No pegs.",
      "Worn: the yoke is lit along its outer edge, the body taking hits under it. The health bar widens for the raised maximum, which the renderer already does; the look reads nothing from the amount. Hits land as board A's blows; the yoke does not react.",
      "Close-up, 2.6x. 1.05 rad each side of the back, steel with an iron outline and a bright edge line at r-1.1. Apart from Dolyak's by colour (steel not iron), span and the missing pegs.",
      "The end: the yoke fades 300 ms as the status goes; the maximum falls with it, and the renderer's health-loss float is its own. There is no event for the maximum dropping, and none is needed: the fade is the end.",
    ],
  });
}

// 3 Rage of the Ntouka --------------------------------------------------------------------
{
  rows.push({
    name: "Rage of the Ntouka (elite, 5e, 15 s): gain 5.8 strikes of adrenaline; for 8 s each adrenal skill you use recharges 3 s longer. The gold sliver.",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", D.sliver(ME, FACE, { elite: true }))],
        air: set(ME),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", D.sliver(ME, FACE, { elite: true })), foe(FOE)],
      }),
      scene({
        actors: [
          warrior(ME, FOE, "strike", D.sliver(ME, FACE, { elite: true }) + D.flick(ME, FOE, 0.5)),
          foe(FOE),
        ],
      }),
      scene({
        Z: 2.6,
        actors: [warrior(CU, CU_T, "rest", D2.sliver(CU, dir(CU, CU_T), { elite: true }), {}, D2)],
      }),
    ],
    captions: [
      "Set: the sliver lands on the rim's front, 0.2 rad off the facing, with the iron ring. The adrenaline it gives is not on the frame (wire.ts:481 drops `adrenaline-gained`, and the snapshot has none), so no beat shows the gain: the bar fills on its own.",
      "Worn: a short steel sliver with the elite's gold hairline inside it and three iron teeth trailing it. It stays through the swings, on the rim by the weapon hand: this body's adrenal skills cost it something each.",
      "The use: each adrenal skill it lengthens reaches the client as a `recharge-lengthened` trigger, no hit, no `skill-used`. The flick is a grey pane the lock layer's size at the hand, open and shut in 200 ms: a render-only reader of that event.",
      "Close-up, 2.6x. Steel from r-4.1 to r-0.5 over 0.5 rad each side, the edge line at r-1, the hairline at r-3.2, the three iron teeth 0.28 rad apart behind it. Run out at 8 s: a 300 ms fade.",
    ],
  });
}

// 4 Signet of Strength --------------------------------------------------------------------
{
  rows.push({
    name: "Signet of Strength (signet, 1 s, 45 s): your next 13 attacks deal +5 damage. The charge at the tip.",
    beats: [
      scene({
        actors: [
          warrior(ME, FOE, "rest", D.gather(ME, FOE, "tip", 0.6), { over: castGlow(ME, FOE) }),
        ],
        air: castBar(ME, 0.6),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", D.held(ME, FOE, "tip"))] }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", D.breakHeld(ME, FOE, "tip", 0.45)),
          foe(FOE, { stance: true }),
        ],
        air: D.guard(FOE, ME) + float(FOE, "Blocked", "#c9d1d9"),
      }),
      scene({
        Z: 2.6,
        actors: [warrior(CU, CU_T, "rest", D2.held(CU, CU_T, "tip"), {}, D2)],
      }),
    ],
    captions: [
      "The cast, 1 s: a steel ring tightening onto the blade's tip over `CastFrame.beat`, the renderer's own cast glow at the hand under it. The gather is the family's signet cast; the later boards' signets inherit it.",
      "Worn: the charge, a spark-white bead in an iron collar at the tip, held while the status lasts (`endsAt: null`, wire.ts:176). The attacks left are not on the wire (a status goes out as id and times, wire.ts:794), so it holds one state and never counts down.",
      "The end: the thirteenth attack, hit, miss or block (spendAttack counts all three); spentBy names an attack skill, a plain swing sets endedBySwing. The break throws the bead off along the swing with board B's spark, 250 ms. Blocked here: it plays beside the guard flare.",
      "Close-up, 2.6x. The collar is iron 2.6 u at the tip, the bead 1.6 u spark; the blade is board A's as `weapon()` poses it, so the charge rides whichever weapon the body holds. Both charges can be held at once (row 7).",
    ],
  });
}

// 5 "You Will Die!" ---------------------------------------------------------------------
{
  rows.push({
    name: '"You Will Die!" (5e, 15 s): if target foe has less than 90% Health, you gain 2.6 strikes of adrenaline. The sight.',
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", ""), foe(FOE)],
        air: shout(ME, FACE, 0.35) + D.sight(FOE, 0.2),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", ""), foe(FOE)],
        air: D.sight(FOE, 0.6),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", ""), foe(FOE, { health: 0.97 })],
        air: shout(ME, FACE, 0.35) + D.sight(FOE, 0.2),
      }),
      scene({
        Z: 2.6,
        actors: [foe(CU, { health: 0.7 })],
        air: D2.sight(CU, 0.4),
      }),
    ],
    captions: [
      "The shout: a `skill-used` with the foe as target (wire.ts:479), so the renderer's ring leaves the body and the bark rides its front toward that foe. On the foe, the sight: a steel V pointing down over its badge, under its bar, 1 s. The gain is adrenaline and stays unseen.",
      "Worn: nothing. The shout applies no status, so the body wears no mark; the sight on the foe is the whole of it, fading over its second. No band, no rim.",
      "The other case, the foe above 90%: the same shout and the same sight. The foe's health is in the snapshot, but what the threshold gates is adrenaline the client never sees, and a read near 90% can disagree with the server's tick. One mark, always (open point 1).",
      "Close-up, 2.6x: the sight is two iron-outlined steel strokes meeting at a point 1.5 u over the body, under the bar, the V 11 u wide. With `emptyTarget` the foe arrives as a hit marked `targeted` and the sight goes on it the same way.",
    ],
  });
}

// 6 "I Will Survive!" -----------------------------------------------------------------------
{
  rows.push({
    name: '"I Will Survive!" (5e, 30 s): +3 Health regeneration for each condition you suffer, for 9.8 s. The stitches.',
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", D.stitches(ME, FACE, 3))],
        air: shout(ME, FACE, 0.4),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", D.stitches(ME, FACE, 3), { health: 0.5 })] }),
      scene({
        Z: 2.6,
        actors: [warrior(CU, CU_T, "rest", D2.stitches(CU, dir(CU, CU_T), 3), { health: 0.5 }, D2)],
      }),
      scene({ actors: [warrior(ME, FOE, "rest", D.stitches(ME, FACE, 0))] }),
    ],
    captions: [
      "The shout: the renderer's ring with the bark on its front, and the stitches land on the back of the rim as the ring leaves. The status is category `shout`, and the renderer gives it no band or ring of its own; the rim is ours.",
      "Worn: one steel stitch across the back of the rim per condition the body wears, from `OnBodyFrame.worn` (skill-signatures.ts:481), up to four. The regeneration itself is the health bar's, read from nothing.",
      "Close-up, 2.6x: iron stitches 1.8 u wide leaning 0.09 rad, 0.42 rad apart, crossing a steel thread along r-2. Each is a condition being mended; the condition marks themselves stay where the status boards put them.",
      "The other case, no condition: the status is worn all the same, and the look is a single bare thread along the back of the rim, nothing to mend. Conditions gained later add their stitches on the next frame.",
    ],
  });
}

// 7 Signet of Stamina ------------------------------------------------------------------------
{
  rows.push({
    name: "Signet of Stamina (signet, 0.25 s, 20 s): +250 maximum Health. It ends when you hit with an attack. The charge at the hilt.",
    beats: [
      scene({
        actors: [
          warrior(ME, FOE, "rest", D.gather(ME, FOE, "hilt", 0.7), { over: castGlow(ME, FOE) }),
        ],
        air: castBar(ME, 0.7),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", D.held(ME, FOE, "hilt"), { wide: true })] }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", D.breakHeld(ME, FOE, "hilt", 0.5), { wide: true }),
          foe(FOE),
        ],
        air: float(FOE, "-29"),
      }),
      scene({
        Z: 2.6,
        actors: [
          warrior(
            CU,
            CU_T,
            "rest",
            D2.held(CU, CU_T, "tip") + D2.held(CU, CU_T, "hilt"),
            { wide: true },
            D2,
          ),
        ],
      }),
    ],
    captions: [
      "The cast, 0.25 s: the gather at the hilt, a quarter the length of Signet of Strength's and the same shape, under the renderer's cast glow. Short enough that the ring is one frame or two: the collar closing is the whole cast.",
      "Worn: the charge at the hilt, by the hand, the body's health held in the weapon. The health bar widens for the maximum, the renderer's doing. Endless (`endsAt: null`) until a hit.",
      "The end: any hit the body lands. A plain swing ends it through the render-only `endedBySwing`, an attack skill's hit through `spentBy`. The break is the same at the hilt: the bead thrown off along the swing with the spark, 250 ms; the maximum falls on the bar.",
      "The other case, both signets held: tip and hilt on one blade, 10.5 u apart at this zoom, each its own collar. The first hit breaks the hilt alone; the tip stays until its thirteenth. The band's places stay free for a stance.",
    ],
  });
}

// 8 Lion's Comfort ---------------------------------------------------------------------------
{
  rows.push({
    name: "Lion's Comfort (4 adrenaline, 1 s, 1 s): heal 98 and gain 2.4 strikes of adrenaline; your signets are disabled for 12 s. The breath.",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", "", { health: 0.4, over: castGlow(ME, FOE) })],
        air: castBar(ME, 0.5),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", D.breath(ME, FOE, 0.5), { health: 0.7 })],
        air: float(ME, "+98", FLOAT_HEAL),
      }),
      scene({
        Z: 2.6,
        actors: [warrior(CU, CU_T, "rest", D2.breath(CU, CU_T, 0.3), { health: 0.7 }, D2)],
      }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", D.breath(ME, FOE, 0.5) + D.held(ME, FOE, "tip"), {
            health: 0.7,
          }),
        ],
        air: float(ME, "+98", FLOAT_HEAL),
      }),
    ],
    captions: [
      "The cast, 1 s: the renderer's cast bar and glow at the hand, and nothing of ours yet. A heal has no gather: the breath is an impact at the caster (`onCaster`, combat-feedback.ts:364), so it waits for the hit.",
      "The impact: `healed` on the caster (skill-signatures.ts:299) draws three steel strokes in to the chest from the shield side, 300 ms, under the green float. The adrenaline is unseen; the signets' 12 s lock is the lock layer's (`skill-disabled`, skill-locks.ts).",
      "Close-up, 2.6x: three strokes 0.35 rad apart, 0.9 rad off the facing on the off-hand side, from r+9 in to r+3, each an iron line with a steel core and a bright head where it meets the body. Nothing crosses the badge or the top.",
      "The other case, a signet held: the heal plays while the charge stays on the blade. Lion's Comfort disables the signet skills, not the signets worn, so the held charge is right to stay; the lock layer greys the signet slots on the bar.",
    ],
  });
}

// 9 Warrior's Cunning --------------------------------------------------------------------------
{
  rows.push({
    name: "Warrior's Cunning (10e, 60 s): for 9.8 s your melee attacks cannot be blocked. The plain sliver.",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", D.sliver(ME, FACE))],
        air: set(ME),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", D.sliver(ME, FACE)), foe(FOE, { band: true })],
        air: float(FOE, "-41"),
      }),
      scene({
        Z: 2.6,
        actors: [warrior(CU, CU_T, "rest", D2.sliver(CU, dir(CU, CU_T)), {}, D2)],
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", fading(D.sliver(ME, FACE)), { fade: 0.6 })],
      }),
    ],
    captions: [
      "Set: the sliver lands on the rim's front, 0.2 rad off the facing to the shield side, with the iron ring, 150 ms. Plain steel, no hairline and no teeth: apart from Rage of the Ntouka's at a glance by the gold and the teeth it lacks.",
      "Worn, the payoff: a blow lands on a foe in a block stance (the band) that would have been blocked. There is no event for 'not blocked': the hit is an ordinary hit with board A's fall, and the renderer's block flare simply does not play. The sliver is the only tell.",
      "Close-up, 2.6x: steel r-4.1..r-0.5 over 0.5 rad each side of 0.2 rad above the facing, the edge line at r-1. Turning swings it with `facing`, so it stays at the body's front.",
      "Run out: a 300 ms fade with the status, the renderer's timing. Both slivers (this and Rage's) can be worn at once; they sit in the same place, and Rage's teeth and gold stand off it so the pair reads as two.",
    ],
  });
}

// 10 "I Will Avenge You!" ----------------------------------------------------------------------
{
  const d1 = /** @type {Pt} */ ([44, 182]),
    d2 = /** @type {Pt} */ ([150, 190]);
  rows.push({
    name: '"I Will Avenge You!" (5e, 45 s): per dead ally in compass range, 10 s of +6 Health regeneration and 25% faster attacks. The threads, the pennant.',
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", ""), dead(d1), dead(d2)],
        air: shout(ME, FACE, 0.4) + D.threads(ME, [d1, d2], 0.4),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", D.pennant(ME, FACE)), foe(FOE), dead(d1), dead(d2)],
        air: float(FOE, "-37"),
      }),
      scene({
        Z: 2.6,
        actors: [warrior(CU, CU_T, "rest", D2.pennant(CU, dir(CU, CU_T)), {}, D2)],
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", "")],
        air: shout(ME, FACE, 0.4),
      }),
    ],
    captions: [
      "The shout: the ring and the bark, and a thin steel thread to each dead ally within compass range, lit at the body's end, leaving with the ring. The dead are read from the snapshot (`dead`, `team`, position) as a render-only field, as `castCorpses` reads corpses.",
      "Worn: the pennant, a steel strip on a pole standing screen-up off the back of the rim, iron-edged and lit at its tip, streaming out away from the body. One size however many fell and however long it lasts: the duration is 10 s per ally and the look does not scale.",
      "Close-up, 2.6x: an iron pole 1.6 u, 12 u up from the back of the rim, never over r+5; the strip 7.5 u out, steel, iron-rimmed, spark tip. Facing the camera it slides screen-right, off the top; facing screen-up it climbs to the shoulder and leans out.",
      "The other case, no dead ally: the status is not applied at all (its duration is 0 plus 10 s each), so only the renderer's ring and the bark play. No thread, no pennant. The player sees a shout that bought nothing, which is the truth.",
    ],
  });
}

// 11 Flourish ----------------------------------------------------------------------------------
{
  rows.push({
    name: "Flourish (elite, 5e, 1 s, 8 s): all your attack skills recharge; gain 6 Energy for each one that was recharging. The reload.",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", D.reload(ME, FOE, 0.3), { over: castGlow(ME, FOE) })],
        air: castBar(ME, 0.5),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", D.reload(ME, FOE, 0.85, true))],
        air: float(ME, "+12", STEEL.energy),
      }),
      scene({
        Z: 2.6,
        actors: [warrior(CU, CU_T, "rest", D2.reload(CU, CU_T, 0.7, true), {}, D2)],
      }),
      scene({ actors: [warrior(ME, FOE, "rest", D.reload(ME, FOE, 0.85))] }),
    ],
    captions: [
      "The cast, 1 s: the reload begins at the hilt during the bar, a bright steel run up the blade with a spark at its head, so the elite's second looks like what it is: the weapon being readied. The renderer's glow at the hand is under it.",
      "The impact, with Energy: `ImpactFrame.energy` is set only when an attack skill was recharging (`gainEnergy` sends nothing for 0, effects.ts:790). The run reaches the tip and board A's glint follows at the hand, under the blue float.",
      "Close-up, 2.6x: the run is a 1.4 u edge-coloured line from 2 u past the hand to the head, the head a 4-point spark 3.6 u; the glint is board A's, unchanged. The gold hairline is not here: the elite shows in the length of its run, not a ring.",
      "The other case, nothing recharging: the same run to the tip, no glint and no float. The blade is readied all the same; the cast was the cost. Reduced motion: the run is one frame at the tip.",
    ],
  });
}

// 12 "I Meant to Do That!" -----------------------------------------------------------------------
{
  rows.push({
    name: '"I Meant to Do That!" (5e, 8 s, usable while down): if you are knocked down, gain 5 strikes of adrenaline. The bark that stands up.',
    beats: [
      scene({
        actors: [{ ...warrior(ME, FOE, "rest", ""), down: true, over: "" }, swinging(FOE, ME)],
        air: shout(ME, FACE, 0.25, { rise: true }),
      }),
      scene({
        actors: [{ x: ME[0], y: ME[1], team: C.friend, down: true }, swinging(FOE, ME)],
      }),
      scene({
        Z: 2.6,
        actors: [{ x: CU[0], y: CU[1], team: C.friend, down: true }],
        air: shout(CU, dir(CU, CU_T), 0.4, { rise: true }, D2),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", ""), foe(FOE)],
        air: shout(ME, FACE, 0.4),
      }),
    ],
    captions: [
      "The shout from the floor: the renderer's ring leaves the fallen body as any body, and the bark stands up off the ground as a wedge instead of riding the ring's front. The render-only `casterDown` is read once from the caster's `knockdownRemaining` in the snapshot.",
      "Worn: nothing. No status, and the adrenaline is unseen. The knockdown goes on for its 2 s or more as the renderer's pose; the shout changes none of it, so the panel after the bark is the plain fallen body.",
      "Close-up, 2.6x: the wedge is an iron-outlined steel triangle 10 u tall standing on the ring's front, lit on its leading side, leaving with the ring over 0.3 s. It is the only Steel mark that ever stands on a fallen body.",
      "The other case, standing: the skill is usable on your feet and does nothing then. The ring and the plain bark play, as any Steel shout; `casterDown` is false. Nothing says 'wasted' and nothing should: the renderer shows a shout, the catalog the condition.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["the cast or the shout", "worn", "the payoff or the end", "the other case"];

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

/** The kit on a floor: Dolyak's yoke, Rage's sliver, the charge at the tip, the bark on the ring. */
const kitOn = () => {
  const p = /** @type {Pt[]} */ ([
    [84, 78],
    [190, 78],
    [84, 172],
    [190, 172],
  ]);
  const [a, b, c, d] = p;
  return scene({
    actors: [
      warrior(a, add(a, FACE, 60), "rest", D.yoke(a, FACE, true), { bar: false }),
      warrior(b, add(b, FACE, 60), "rest", D.sliver(b, FACE, { elite: true }), { bar: false }),
      warrior(c, add(c, FACE, 60), "rest", D.held(c, add(c, FACE, 60), "tip"), { bar: false }),
      warrior(d, add(d, FACE, 60), "rest", "", { bar: false }),
    ],
    air: shout(d, FACE, 0.4),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (Dolyak's yoke, Rage's sliver, the charge at the tip, the bark on the ring) on the palest and darkest floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the rim marks sit on the body, not the floor, so the pale stone costs them little; the pegs and the bark are the only marks on the ground and both carry an iron outline. The ring is the renderer's and fades here as it always has.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: iron and steel both hold on the body's red; the charge's spark is the brightest point on the panel, as it should be, and the gold hairline is the one warm line.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the pegs' feet and the bark are dark on dark and need their steel cores and rims (the dark-decals rule, #5273 QA); they have them. The yoke on the body is unaffected.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the family's best floor. Every rim mark is the brightest thing on the body's edge, the bark reads off the cool ring, and the spark carries the charge from across the panel.`,
      HALL,
    ],
  ],
);

{
  // Apart from: the four grammars at game zoom, and a Mesmer's charm at the top.
  const xs = [36, 96, 156, 216];
  const y = 110;
  const pts = xs.map((x) => /** @type {Pt} */ ([x, y]));
  const [p0, p1, p2, p3] = pts;
  const charm = (/** @type {Pt} */ c) => {
    const top = /** @type {Pt} */ ([c[0], c[1] - BODY - 1.25]);
    return `<polygon points="${f(top[0])},${f(top[1] - 4)} ${f(top[0] + 3)},${f(top[1])} ${f(top[0])},${f(top[1] + 4)} ${f(top[0] - 3)},${f(top[1])}" fill="#f0b7e6" stroke="#5b2f5a" stroke-width="0.8"/>`;
  };
  const apart = scene({
    Z: 1,
    actors: [
      warrior(p0, add(p0, FACE, 60), "rest", D1.yoke(p0, FACE, true), { bar: false }, D1),
      warrior(p1, add(p1, FACE, 60), "rest", D1.sliver(p1, FACE), { bar: false }, D1),
      warrior(
        p2,
        add(p2, FACE, 60),
        "rest",
        D1.held(p2, add(p2, FACE, 60), "tip"),
        { bar: false },
        D1,
      ),
      { x: p3[0], y: p3[1], team: C.friend, bar: false, over: D1.yoke(p3, FACE) + charm(p3) },
    ],
    air:
      shout(p1, FACE, 0.4, {}, D1) +
      text(p0[0] - 12, y + 36, "yoke", 9, C.ink) +
      text(p1[0] - 22, y + 36, "sliver, bark", 9, C.ink) +
      text(p2[0] - 16, y + 36, "charge", 9, C.ink) +
      text(p3[0] - 16, y + 36, "Mesmer", 9, C.ink),
  });

  const ZS = 1.8;
  const c = /** @type {Pt} */ ([38, 124]);
  const ct = add(c, FACE, 90);
  // The same body facing the camera: its back is the rim's top, so the back marks slide right.
  const cs = /** @type {Pt} */ ([122, 124]);
  const south = /** @type {Pt} */ ([0, 1]);
  // And facing screen-up: its front is the top, so the slivers slide to the shoulder and the pennant climbs to it.
  const cn = /** @type {Pt} */ ([205, 124]);
  const north = /** @type {Pt} */ ([0, -1]);
  /** A Mesmer's charm at the top of the body at `b`. @param {Pt} b */
  const charmOn = (b) => {
    const t = /** @type {Pt} */ ([b[0], b[1] - (BODY + 1.25) * ZS]);
    return `<polygon points="${f(t[0])},${f(t[1] - 4 * ZS)} ${f(t[0] + 3 * ZS)},${f(t[1])} ${f(t[0])},${f(t[1] + 4 * ZS)} ${f(t[0] - 3 * ZS)},${f(t[1])}" fill="#f0b7e6" stroke="#5b2f5a" stroke-width="${f(0.8 * ZS)}"/>`;
  };
  const stack = scene({
    Z: ZS,
    actors: [
      warrior(
        cs,
        add(cs, south, 90),
        "rest",
        D3.yoke(cs, south) +
          D3.yoke(cs, south, true) +
          D3.stitches(cs, south, 2) +
          D3.pennant(cs, south) +
          charmOn(cs),
        { band: true, enchanted: true },
        D3,
      ),
      warrior(
        cn,
        add(cn, north, 90),
        "rest",
        D3.stitches(cn, north, 2) +
          D3.pennant(cn, north) +
          D3.sliver(cn, north) +
          D3.sliver(cn, north, { elite: true }) +
          charmOn(cn),
        { band: true, enchanted: true },
        D3,
      ),
      warrior(
        c,
        ct,
        "rest",
        D3.yoke(c, FACE) +
          D3.yoke(c, FACE, true) +
          D3.sliver(c, FACE) +
          D3.sliver(c, FACE, { elite: true }) +
          D3.held(c, ct, "tip") +
          D3.held(c, ct, "hilt") +
          D3.teeth(c, FACE),
        { band: true, enchanted: true, hexed: true, wide: true },
        D3,
      ),
    ],
  });

  const fr = /** @type {Pt[]} */ ([
    [40, 170],
    [86, 182],
    [132, 170],
    [60, 130],
  ]);
  const en = /** @type {Pt[]} */ ([
    [130, 70],
    [176, 60],
    [214, 92],
    [190, 130],
  ]);
  const [f0, f1, f2, f3] = fr;
  const [e0, e1, e2, e3] = en;
  const crowd = scene({
    Z: 1,
    actors: [
      warrior(f0, e0, "rest", D1.yoke(f0, dir(f0, e0), true), { moving: dir(f0, e0) }, D1),
      warrior(
        f1,
        e1,
        "strike",
        D1.sliver(f1, dir(f1, e1), { elite: true }) + D1.held(f1, e1, "tip"),
        {},
        D1,
      ),
      { x: f2[0], y: f2[1], team: C.friend, down: true },
      warrior(
        f3,
        e3,
        "rest",
        D1.teeth(f3, dir(f3, e3)) + D1.stitches(f3, dir(f3, e3), 2),
        { band: true },
        D1,
      ),
      foe(e0),
      foe(e1),
      foe(e2, { enchanted: true }),
      foe(e3, { band: true }),
    ],
    air: shout(f3, dir(f3, e3), 0.5, {}, D1) + D1.sight(e3, 0.3),
  });

  const q = /** @type {Pt[]} */ ([
    [44, 112],
    [126, 112],
    [208, 112],
  ]);
  const [q0, q1, q2] = q;
  const stills = scene({
    Z: 1,
    actors: [
      warrior(
        q0,
        add(q0, FACE, 60),
        "rest",
        D1.held(q0, add(q0, FACE, 60), "tip"),
        { bar: false },
        D1,
      ),
      warrior(
        q1,
        add(q1, FACE, 60),
        "rest",
        D1.breakHeld(q1, add(q1, FACE, 60), "tip", 0.5),
        { bar: false },
        D1,
      ),
      warrior(q2, add(q2, FACE, 60), "rest", "", { bar: false }, D1),
    ],
    air:
      D1.bark(q2, FACE, 0.5) +
      text(q0[0] - 24, 150, "the charge", 9, C.ink) +
      text(q1[0] - 22, 150, "the break", 9, C.ink) +
      text(q2[0] - 20, 150, "the bark", 9, C.ink),
  });

  extraRow(
    rows.length + 1,
    "Reads apart, the stack of six, the 4v4 at game zoom, and reduced motion",
    [
      [
        apart,
        "Apart at 1 px/unit: the yoke at the back of the rim, the sliver at the front with a bark leaving on the ring, the charge out on the blade, and Endure Pain under a Mesmer's charm at the top. Rim, blade and ring: three places, none of them the band's.",
        STUDY,
      ],
      [
        stack,
        "The stack, 1.8x. Left: four buffs, both signets, the heavier of each pair on top. Middle, facing the camera: back marks slide screen-right, off the charm. Right, facing screen-up: slivers to the shoulder, teeth down; the pennant climbs to the shoulder and leans out.",
        STUDY,
      ],
      [
        crowd,
        "The 4v4 at 1 px/unit: Dolyak walking in, Rage with a charge held at a foe, an ally down, and a Warrior in a stance shouting at a foe (the ring, the bark, the sight) with two stitches worn. The rim marks are small and are the only thing on a body's rim.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: the worn marks and the charge are stills already. The gather is cut, the break is one frame of the spark off the blade held 300 ms, and the bark is drawn once at the ring's mid-age on a ring the renderer already holds still.",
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
    "#5273 Warrior slice, Strength board C: the signets, shouts and skills. Steel worn on the rim, held in the blade, voiced on the ring",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the close-ups 2.6x, the reads-apart row at 1 px/unit. Numbers are the catalog's at rank 12. Floats, cast bar, shout ring and fallen pose are the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} (every mark) · edge ${STEEL.edge} (the lit edges, the reload) · iron ${STEEL.iron} (every outline, the yoke, the collars, the stitches) · gold ${STEEL.eliteGold} (Rage's hairline) · spark ${STEEL.spark} (the charge, the break)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `cool ${D.SHOUT} is the renderer's shout ring (2 px, 0.3 s) · pale steel ${STEEL.stance} its stance band (r+1.25) · brass ${STEEL.enchantBrass} its enchantment ring · ${CAST} its cast bar and glow · energy ${STEEL.energy} its float`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · the rim r-4.5..r-0.5 (yoke and stitches behind, sliver 0.2 rad off the facing, all off the top) · pegs to r+4.2 · pennant under r+5 · the charge at the tip or 4.5 u up the blade · the breath r+9 in to r+3`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-signets-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
