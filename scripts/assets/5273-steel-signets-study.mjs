// The Steel signets study board: Warrior slice of #5273, Strength board C,
// the signets, shouts and skills: Dolyak Signet, Endure Pain, Rage of the
// Ntouka, Signet of Strength, Signet of Stamina, Warrior's Cunning, "You
// Will Die!", "I Will Survive!", "I Will Avenge You!", "I Meant to Do
// That!", Lion's Comfort and Flourish. It closes the Strength line on top of
// board A (#5441, the blows) and board B (#5448, the stances), and adds four
// places: the buckle (the worn, on the band's low arc), the seal (a signet
// in the weapon), the voice (a shout's steel inside the renderer's ring) and
// the breath (a cast drawn in). Row 0 is the language, then a row of four
// beats per skill, then the floors, and the reads-apart row with the stack,
// a 4v4 at game zoom and the reduced-motion stills. The shapes live in
// `steel-signet-vocab.mjs` on top of `steel-stance-vocab.mjs`;
// `node scripts/assets/5273-steel-signets-study.mjs` writes
// docs/art/5273-steel-signets-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.

import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelSignetVocab } from "./steel-signet-vocab.mjs";
import { steelStanceVocab } from "./steel-stance-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelSignetVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const D = steelSignetVocab(S);
const D1 = steelSignetVocab(1); // game zoom
const D2 = steelSignetVocab(2.6); // the close-ups
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add, rot } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const VIOLET = "#a77bff";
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
  const V = steelStanceVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  if (o.down) return V.fallen([x, y], o.team);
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
/** The way a runner goes: across and down, so the stride shows behind on the left. */
const RUN = /** @type {Pt} */ (rot(FACE, 0.5));

/**
 * The Warrior at `c` facing `t` in a stance: the band and its `mark`
 * painted over the body, its weapon posed.
 * @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose
 * @param {string} mark @param {Partial<Actor>} [more]
 */
const warrior = (c, t, pose, mark, more = {}, V = D) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    band: mark !== "",
    ...more,
    over: V.weapon(c, t, pose) + mark + (more.over ?? ""),
  });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe mid-swing at the Warrior: a dim blade out. @param {Pt} t @param {Pt} c */
const swinging = (t, c, /** @type {Partial<Actor>} */ more = {}, V = D) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "strike", true) });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/** The taking beat: a pale ring leaving the band once, 150 ms, as the mark lands. @param {Pt} c */
const taken = (c, V = D) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(V.u(BODY + 4.5))}" fill="none" stroke="${STEEL.stance}" stroke-width="${f(V.u(1))}" stroke-opacity="0.55"/>`;

/** The plain run-out: the mark fading with the band, 300 ms; drawn at its middle. @param {string} s */
const fading = (s) => `<g opacity="0.4">${s}</g>`;

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];
/** A Warrior wearing `kinds` on the buckle, its weapon posed; `stance` adds a stance mark on the band. */
const wearing = (
  /** @type {Pt} */ c,
  /** @type {Pt} */ t,
  /** @type {"wind" | "strike" | "rest"} */ pose,
  /** @type {import("./steel-signet-vocab.mjs").Worn[]} */ kinds,
  /** @type {Partial<Actor> & { conditions?: number, stance?: string, seal?: string }} */ more = {},
  V = D,
) =>
  warrior(
    c,
    t,
    pose,
    (more.stance ?? "") +
      V.buckle(c, kinds, { facing: dir(c, t), conditions: more.conditions ?? 0 }) +
      (more.seal ?? ""),
    { band: more.stance !== undefined, ...more },
    V,
  );

/** Condition cues as the renderer draws them over a body, for I Will Survive's count: small dots at the head. */
const cues = (/** @type {Pt} */ c, /** @type {number} */ n, V = D) => {
  const colours = ["#7ee787", "#ff7b72", "#d2a8ff"];
  let s = "";
  for (let i = 0; i < n; i++) {
    const x = c[0] + V.u((i - (n - 1) / 2) * 5);
    const y = c[1] - V.u(BODY + 4);
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(V.u(1.6))}" fill="${colours[i % 3] ?? "#7ee787"}" stroke="#000" stroke-width="${f(V.u(0.4))}"/>`;
  }
  return s;
};

// 0 Family language ------------------------------------------------------------------
{
  const cL = /** @type {Pt} */ ([84, 128]);
  rows.push({
    name: "Steel, the rest of Strength: the worn hang on the buckle, a signet is a seal in the weapon, a shout is steel voiced, a breath is drawn in.",
    beats: [
      scene({
        actors: [wearing(ME, FOE, "rest", ["dolyak", "endure", "cunning", "ntouka"])],
      }),
      scene({
        actors: [
          wearing(ME, FOE, "rest", [], {
            seal: D.seal(ME, FOE, "rest", "strength") + D.seal(ME, FOE, "rest", "stamina"),
          }),
        ],
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", ""), foe(FOE)],
        ground: D.shoutRing(ME, 0.55),
        air: D.voice(ME, FACE, 0.45) + D.shoutChevron(ME),
      }),
      scene({
        actors: [warrior(cL, add(cL, FACE, 60), "rest", "")],
        air: D.breathIn(cL, 0.6),
      }),
    ],
    captions: [
      "The buckle: every worn buff and worn shout hangs one small emblem on the band's low arc, screen-down whatever the facing, side by side in the order taken. Quieter than a stance and on the rim, so a stance's marks (from r+2.5 out) never cross it.",
      "The seal: a signet held in the weapon is a square steel seal on the blade. Strength's sits up the blade, gold-rimmed, the edge lit to the tip; Stamina's at the guard with a red core. It breaks on the hit that spends it.",
      "The voice: three short steel wedges flung off the band along the facing, inside the renderer's pale shout ring and under its chevron. A shout's own steel, never a second ring.",
      "The breath: a steel ring drawn in round the body over the cast, from r+9 to r+4.5, firming as it comes. Lion's Comfort lets it go into the rim, Flourish turns it into one sweep of the blade.",
    ],
  });
}

// 1 Dolyak Signet --------------------------------------------------------------------
{
  rows.push({
    name: "Dolyak Signet (signet, 20 s): for 18 s, +34 armor and you cannot be knocked down, but you move 75% slower.",
    beats: [
      scene({ actors: [wearing(ME, FOE, "rest", ["dolyak"])], air: taken(ME) }),
      scene({ actors: [wearing(ME, FOE, "rest", ["dolyak"], { moving: RUN })] }),
      scene({
        Z: 2.6,
        actors: [wearing([110, 110], [200, 84], "rest", ["dolyak"], {}, D2)],
      }),
      scene({
        actors: [
          wearing(ME, FOE, "rest", ["dolyak"], {
            stance: D.drag(ME, RUN) + D.teeth(ME, FACE),
            moving: RUN,
          }),
        ],
      }),
    ],
    captions: [
      "Taken: no cast (0 s), so the emblem appears at once with board B's pale ring leaving the rim, 150 ms. The emblem is an iron block with a yoke bar across it: the weight that keeps the Warrior up.",
      "Worn on the move: nothing more. The 75% slow is the body's own slow walk, which already reads; the armor is the catalog's. A stopped knockdown sends no event, so the 'bounced off' beat is cut.",
      "Close-up, 2.6x: iron-dark, steel bar, lit top edge, r+0.1..r+2.6 on the band's low arc. The darkest emblem on the buckle, as it is the heaviest buff.",
      "The stack: Dolyak worn under Flail. The drag trails behind, the teeth stand in front; the block hangs low, between them. The end is the plain fade, 300 ms.",
    ],
  });
}

// 2 Endure Pain ----------------------------------------------------------------------
{
  rows.push({
    name: "Endure Pain (5e, 30 s): for 16 s you have +258 Health.",
    beats: [
      scene({ actors: [wearing(ME, FOE, "rest", ["endure"], { health: 0.7 })], air: taken(ME) }),
      scene({ actors: [wearing(ME, FOE, "strike", ["endure"], { health: 0.95 }), foe(FOE)] }),
      scene({ actors: [wearing(ME, FOE, "rest", ["endure", "dolyak"], { health: 0.95 })] }),
      scene({
        actors: [warrior(ME, FOE, "rest", fading(D.buckle(ME, ["endure"])), { health: 0.8 })],
      }),
    ],
    captions: [
      "Taken: the steel boss with its red core appears with the pale ring. The +258 is the renderer's bar, its maximum rising; no look reads it.",
      "Worn in the fight: the boss holds still. A steel boss over red: more to lose before it is gone, as Defy Pain's plate says 'armour'. Apart from it by place: the plate rides the diagonals, the boss the buckle.",
      "Two worn at once: Endure Pain then Dolyak, side by side in the order taken. A new one joins the row's end, and the row closes up as one runs out.",
      "Run out: the boss fades with its slot, 300 ms, and the bar's maximum drops back, the renderer's. Stripped: the same fade, as a strip is no use.",
    ],
  });
}

// 3 Rage of the Ntouka ---------------------------------------------------------------
{
  rows.push({
    name: "Rage of the Ntouka (elite, 5e, 15 s): gain 6 adrenaline; for 8 s each adrenal skill you use recharges 3 s longer.",
    beats: [
      scene({ actors: [wearing(ME, FOE, "rest", ["ntouka"])], air: taken(ME) }),
      scene({ actors: [wearing(ME, FOE, "rest", ["ntouka", "endure"])] }),
      scene({
        actors: [wearing(ME, FOE, "strike", ["ntouka"]), foe(FOE)],
        air: D.flick(ME, 0, 1),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(D.buckle(ME, ["ntouka"])))] }),
    ],
    captions: [
      "Taken: the horn, iron-dark and lit on its curve, gold-haired for the elite. The 6 adrenaline it gives is not on the frame (the snapshot has none, `adrenaline-gained` is dropped), so it is cut.",
      "Worn: the horn holds still beside whatever else is worn. It is the rage, not a meter: nothing counts down.",
      "An adrenal skill used: a short iron hook flicks over the horn, 200 ms. Read from its trigger's own `recharge-lengthened` on the bearer, which is on the wire: a render-only reader, like the lock layer's. No hit, no impact.",
      "Run out at 8 s: the plain fade. A non-adrenal skill used: nothing, no event arrives.",
    ],
  });
}

// 4 Signet of Strength ---------------------------------------------------------------
{
  rows.push({
    name: "Signet of Strength (signet, 1 s cast, 45 s): your next 13 attacks deal +5 damage.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", D.press(ME, FOE, "strength", 0.5))] }),
      scene({ actors: [warrior(ME, FOE, "rest", D.seal(ME, FOE, "rest", "strength")), foe(FOE)] }),
      scene({
        actors: [
          warrior(ME, FOE, "strike", D.sealBreak(ME, FOE, "strike", "strength", 0.35)),
          foe(FOE),
        ],
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", D.seal(ME, FOE, "strike", "strength")), foe(FOE)],
        air: float(FOE, "-31"),
      }),
    ],
    captions: [
      "The cast, 1 s: the seal pressed into the blade over the cast bar, from twice its size to its own, firming with the bar (`CastFrame.beat`). At the release it stamps: a four-point spark where it lands.",
      "Worn: a square steel seal two thirds up the blade, gold-rimmed, and the blade's edge lit from guard to tip. It holds one state: the 13 attacks are not on the wire, so nothing counts down.",
      "The end: the 13th attack spends it. The seal is thrown off the blade along the facing with board B's six-point spark where it sat, 250 ms: from `endedBySwing` for a plain swing, from `spentBy` for an attack skill.",
      "Every other attack: nothing of ours; the +5 is in the red float only. The status is endless (`endsAt` null), so there is no run-out fade.",
    ],
  });
}

// 5 Signet of Stamina ----------------------------------------------------------------
{
  rows.push({
    name: "Signet of Stamina (signet, 0.25 s cast, 20 s): +250 maximum Health. It ends when you hit with an attack.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", D.press(ME, FOE, "stamina", 1))] }),
      scene({
        actors: [warrior(ME, FOE, "rest", D.seal(ME, FOE, "rest", "stamina"), { health: 0.95 })],
      }),
      scene({
        actors: [
          warrior(ME, FOE, "strike", D.sealBreak(ME, FOE, "strike", "stamina", 0.35)),
          foe(FOE),
        ],
      }),
      scene({
        actors: [
          warrior(
            ME,
            FOE,
            "rest",
            D.seal(ME, FOE, "rest", "stamina") + D.seal(ME, FOE, "rest", "strength"),
          ),
        ],
      }),
    ],
    captions: [
      "The cast, 0.25 s: the same press, so quick it is the stamp: the seal lands at the guard with the four-point spark.",
      "Worn: a square seal at the guard with a red core, the Health the signet holds. The +250 is the renderer's bar; no look reads it.",
      "The first hit breaks it: the seal thrown off along the facing with the six-point spark, 250 ms, from `endedBySwing` (a plain hit) or `spentBy` (an attack skill's hit). A miss: nothing, it holds.",
      "Both signets at once: Strength up the blade, Stamina at the guard, apart by place on one weapon. Lion's Comfort's lock pane sits at the other hand, so it covers neither.",
    ],
  });
}

// 6 Warrior's Cunning ----------------------------------------------------------------
{
  const blocker = swinging(FOE, ME, {
    over: `<circle cx="${f(FOE[0])}" cy="${f(FOE[1])}" r="${f(D.u(BODY + 6))}" fill="none" stroke="${STEEL.steel}" stroke-width="${f(D.u(1))}" stroke-opacity="0.3"/>`,
  });
  rows.push({
    name: "Warrior's Cunning (10e, 60 s): for 9.8 s your melee attacks cannot be blocked.",
    beats: [
      scene({ actors: [wearing(ME, FOE, "rest", ["cunning"])], air: taken(ME) }),
      scene({ actors: [wearing(ME, FOE, "rest", ["cunning"]), foe(FOE)] }),
      scene({ actors: [wearing(ME, FOE, "strike", ["cunning"]), blocker], air: float(FOE, "-24") }),
      scene({
        actors: [
          wearing(ME, FOE, "rest", ["cunning"], { stance: D.teeth(ME, FACE, { kind: "claw" }) }),
        ],
      }),
    ],
    captions: [
      "Taken: a slim steel point through a broken iron bar: past the block. The point turns with the facing (`facing`), the bar stays square to the rim.",
      "Worn: the point follows the facing as the body turns. It is the only emblem that moves, as the only one that is about where the blows go.",
      "A swing at a foe that blocks: it lands. The foe's block never plays, which is the renderer's (no `attack-blocked` arrives); nothing of ours draws on the hit.",
      "Under Tiger Stance: the claws at the band's front, the point at the buckle, apart. A blocked swing would have spent Tiger; under Cunning it is a hit.",
    ],
  });
}

// 7 You Will Die ---------------------------------------------------------------------
{
  rows.push({
    name: '"You Will Die!" (shout, 5e, 15 s): if the target foe is under 90% Health, you gain 3 adrenaline.',
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", ""), foe(FOE, { health: 0.6 })],
        ground: D.shoutRing(ME, 0.35),
        air: D.voice(ME, FACE, 0.3) + D.shoutChevron(ME),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", ""), foe(FOE, { health: 0.6 })],
        ground: D.shoutRing(ME, 0.8),
        air: D.voice(ME, FACE, 0.8) + D.doom(FOE, ME) + D.shoutChevron(ME),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", ""), foe(FOE, { health: 0.6 })],
        air: D.doom(FOE, ME, 0.5) + D.shoutChevron(ME),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", ""), foe(FOE, { health: 0.95 })],
        ground: D.shoutRing(ME, 0.8),
        air: D.voice(ME, FACE, 0.8) + D.doom(FOE, ME) + D.shoutChevron(ME),
      }),
    ],
    captions: [
      "The shout: the renderer's pale ring leaving the Warrior and its chevron over the head; inside the ring, the voice, three steel wedges flung toward the target, 300 ms.",
      "The mark: a steel wedge stood in the targeted foe's chest, point in, a red cut across it, 400 ms. The foe is the hit with `targeted`.",
      "It fades with the chevron. The 3 adrenaline is cut: not on the frame.",
      "A foe over 90%: the same mark. The 90% gate guards only the adrenaline, and a snapshot read near 90% can disagree with the server's tick, so there is no second look.",
    ],
  });
}

// 8 I Will Survive -------------------------------------------------------------------
{
  rows.push({
    name: '"I Will Survive!" (shout, 5e, 30 s): +3 Health regeneration for each condition you suffer; it expires after 9.8 s.',
    beats: [
      scene({
        actors: [wearing(ME, FOE, "rest", ["survive"], { conditions: 2, over: cues(ME, 2) })],
        ground: D.shoutRing(ME, 0.5),
        air: D.voice(ME, FACE, 0.5) + D.shoutChevron(ME),
      }),
      scene({
        actors: [wearing(ME, FOE, "rest", ["survive"], { conditions: 3, over: cues(ME, 3) })],
      }),
      scene({
        actors: [wearing(ME, FOE, "rest", ["survive"], { conditions: 1, over: cues(ME, 1) })],
      }),
      scene({ actors: [wearing(ME, FOE, "rest", ["survive"], { conditions: 0 })] }),
    ],
    captions: [
      "The shout: ring, chevron and voice, and the stitches hang on the buckle: one steel staple for each condition the body wears, counted from `worn`. A pale voice tick outside says it is a shout's.",
      "Worn with three conditions: three stitches, the most it draws. The regeneration pips are the renderer's bar; the stitches say why.",
      "A condition cured: a stitch less, at once, as `worn` changes. The count is a state the frame carries, not an amount.",
      "No condition: the status is still worn, so one empty staple outline holds the slot: nothing to mend.",
    ],
  });
}

// 9 I Will Avenge You ----------------------------------------------------------------
{
  const dead = /** @type {Pt[]} */ ([
    [168, 172],
    [214, 92],
  ]);
  const [d0, d1] = dead;
  rows.push({
    name: '"I Will Avenge You!" (shout, 5e, 45 s): for each dead ally, 10 s of +6 Health regeneration and 25% faster attacks.',
    beats: [
      scene({
        actors: [
          warrior(ME, FOE, "rest", ""),
          { x: d0[0], y: d0[1], team: C.friend, down: true },
          { x: d1[0], y: d1[1], team: C.friend, down: true },
        ],
        ground: D.shoutRing(ME, 0.5),
        air: D.voice(ME, FACE, 0.5) + D.threads(ME, dead, 0.45) + D.shoutChevron(ME),
      }),
      scene({
        actors: [
          wearing(ME, FOE, "rest", ["avenge"]),
          { x: d0[0], y: d0[1], team: C.friend, down: true },
          { x: d1[0], y: d1[1], team: C.friend, down: true },
        ],
        air: D.threads(ME, dead, 0.8),
      }),
      scene({ actors: [wearing(ME, FOE, "strike", ["avenge", "endure"]), foe(FOE)] }),
      scene({
        actors: [warrior(ME, FOE, "rest", "")],
        ground: D.shoutRing(ME, 0.5),
        air: D.voice(ME, FACE, 0.5) + D.shoutChevron(ME),
      }),
    ],
    captions: [
      "The shout with two allies down: the voice, and a thin steel thread from the band to each dead ally in compass range, lit where it meets them, 400 ms. Read once at the shout from the snapshot (`dead`, `team`, position).",
      "The threads land and go; the crossed blades hang on the buckle with the shout's voice tick. 20 s of it, the same blades for one ally or four: the look never scales.",
      "Worn in the fight: the attack speed is the renderer's swing, the regeneration its bar. The blades beside Endure Pain's boss.",
      "No ally dead: no status, no threads, no blades. The renderer's ring and chevron play alone, with the voice: the Warrior still shouted.",
    ],
  });
}

// 10 I Meant to Do That --------------------------------------------------------------
{
  rows.push({
    name: '"I Meant to Do That!" (shout, 5e, 8 s, usable while down): if you are knocked down, gain 5 adrenaline.',
    beats: [
      scene({
        actors: [{ x: ME[0], y: ME[1], team: C.friend, down: true }],
        ground: D.shoutRing(ME, 0.4),
        air: D.rise(ME, true, 0.2) + D.shoutChevron(ME),
      }),
      scene({
        actors: [{ x: ME[0], y: ME[1], team: C.friend, down: true }],
        air: D.rise(ME, true, 0.9) + D.shoutChevron(ME),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", "")],
        ground: D.shoutRing(ME, 0.4),
        air: D.voice(ME, FACE, 0.4) + D.rise(ME, false) + D.shoutChevron(ME),
      }),
      scene({
        Z: 1,
        actors: [{ x: 90, y: 110, team: C.friend, down: true }, foe([170, 100])],
        air: D1.rise([90, 110], true, 0.5) + D1.shoutChevron([90, 110]),
      }),
    ],
    captions: [
      "Down: the shout's ring and chevron, and the rise: two steel chevrons stand off the floor under the lying Warrior, pointing up, 400 ms. Keyed on the render-only `casterDown`, read once from `knockdownRemaining > 0`.",
      "They climb a little and go. The lying pose is the renderer's and untouched; the adrenaline is cut. Knockdown lasts 2 s or more, so the read is sure.",
      "Standing: no rise, only the voice and one small chevron at the band's front. Nothing was gained, and the look says only 'shouted'.",
      "At game zoom: the rise is the brightest thing on a fallen body, and it points the way the Warrior is about to go.",
    ],
  });
}

// 11 Lion's Comfort ------------------------------------------------------------------
{
  const pane = (/** @type {Pt} */ c, V = D) => {
    const x = c[0] - 0.82 * V.u(BODY);
    const y = c[1] - V.u(4);
    return `<rect x="${f(x - V.u(1.6))}" y="${f(y - V.u(2.2))}" width="${f(V.u(3.2))}" height="${f(V.u(4.4))}" fill="#a99ab8" stroke="#4a4650" stroke-width="${f(V.u(0.6))}"/>`;
  };
  rows.push({
    name: "Lion's Comfort (4 adrenaline, 1 s cast, 1 s): your signets are disabled for 12 s; you are healed for 98 and gain 2 adrenaline.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", "", { health: 0.5 })], air: D.breathIn(ME, 0.5) }),
      scene({
        actors: [warrior(ME, FOE, "rest", "", { health: 0.75 })],
        air: D.breathOut(ME, 0.3) + float(ME, "+98", "#7ee787"),
      }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", D.seal(ME, FOE, "rest", "strength"), {
            health: 0.75,
            over: pane(ME),
          }),
        ],
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", "", { health: 1 })],
        air: D.breathOut(ME, 0.3) + float(ME, "+0", "#7ee787"),
      }),
    ],
    captions: [
      "The cast, 1 s: the breath in, a dashed steel ring drawn in round the body from r+9 to r+4.5, firming with the bar. The renderer's cast bar and skill badge are untouched.",
      "The heal: the ring let go, settling into the rim and gone, 300 ms, under the renderer's green float; the impact plays at the caster from the hit's `healed`. The adrenaline is cut.",
      "The signets disabled: the lock layer's grey pane at the hand slot, its own. A worn Signet of Strength keeps its seal: being disabled does not end it.",
      "At full Health: the same breath out, as `healed` counts the heal event, not the Health it gave.",
    ],
  });
}

// 12 Flourish ------------------------------------------------------------------------
{
  rows.push({
    name: "Flourish (elite, 5e, 1 s cast, 8 s): your attack skills recharge; gain 6 Energy for each one recharged.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", "")], air: D.breathIn(ME, 0.7) }),
      scene({
        actors: [warrior(ME, FOE, "wind", "")],
        air: D.flourish(ME, FACE, 0.55),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", "")],
        air: D.flourish(ME, FACE, 0.85) + D.glint(ME, FOE),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", "")],
        air: D.flourish(ME, FACE, 0.85),
      }),
    ],
    captions: [
      "The cast, 1 s: the same breath in as Lion's Comfort, the ring drawn in over the bar.",
      "The release: the blade's lit edge carried once round the body at r+6, from the facing back to it, a gold hairline behind the head for the elite, 300 ms. The reload, as one stroke.",
      "With an attack skill recharging: board A's glint at the hand as the sweep closes, from `energy`. The recharges send no event, so the glint is the whole of it.",
      "None recharging: no Energy, no `energy`, so the sweep alone. The look never counts the skills: 6 or 24 Energy draw the same glint.",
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
const HEADS = ["cast or taken", "worn", "the payoff or the end", "the other case"];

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

/** The kit on a floor: the worn row, both seals, the voice, the rise. */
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
      wearing(a, add(a, FACE, 60), "rest", ["dolyak", "endure", "cunning", "survive"], {
        bar: false,
        conditions: 2,
      }),
      warrior(
        b,
        add(b, FACE, 60),
        "rest",
        D.seal(b, add(b, FACE, 60), "rest", "strength") +
          D.seal(b, add(b, FACE, 60), "rest", "stamina"),
        { bar: false },
      ),
      warrior(c, add(c, FACE, 60), "rest", "", { bar: false }),
      { x: d[0], y: d[1], team: C.friend, down: true },
    ],
    air: D.voice(c, FACE, 0.4) + D.rise(d, true, 0.5),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (the worn row, both seals, the voice, the rise) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: pale steel on pale stone is the family's risk. The iron outlines carry the seals and the wedges; Dolyak's block and the horn are the darkest marks and read best; the boss's red holds.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the iron outline is the mark, the steel a fill. The stitches read by their iron under-stroke; the boss's red is the warmest thing on the panel.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the steel and the lit edges carry everything; the iron-dark block sinks a little and its steel bar draws it (the dark-decals rule, #5273 QA).`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the family's best floor. The seals and the wedges are the brightest steel on the panel; the horn needs its lit curve here, and has it.`,
      HALL,
    ],
  ],
);

{
  // Apart from: at game zoom, the buckle, the seal, a stance's stride and the Mesmer's charm.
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
      wearing(p0, add(p0, FACE, 60), "rest", ["dolyak", "endure", "ntouka"], { bar: false }, D1),
      warrior(
        p1,
        add(p1, FACE, 60),
        "rest",
        D1.seal(p1, add(p1, FACE, 60), "rest", "strength"),
        { bar: false },
        D1,
      ),
      warrior(p2, add(p2, FACE, 60), "rest", D1.stride(p2, RUN), { moving: RUN, bar: false }, D1),
      { x: p3[0], y: p3[1], team: C.friend, band: true, bar: false, over: charm(p3) },
    ],
    air:
      text(p0[0] - 16, y + 36, "buckle", 9, C.ink) +
      text(p1[0] - 10, y + 36, "seal", 9, C.ink) +
      text(p2[0] - 18, y + 36, "stance", 9, C.ink) +
      text(p3[0] - 16, y + 36, "Mesmer", 9, C.ink),
  });

  const c = /** @type {Pt} */ ([110, 116]);
  const t = add(c, FACE, 90);
  const stack = scene({
    Z: 2.6,
    actors: [
      wearing(
        c,
        t,
        "rest",
        ["dolyak", "endure", "cunning", "ntouka"],
        {
          stance: D2.teeth(c, dir(c, t)),
          seal: D2.seal(c, t, "rest", "strength") + D2.seal(c, t, "rest", "stamina"),
          enchanted: true,
          hexed: true,
        },
        D2,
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
      wearing(f0, e0, "rest", ["dolyak"], {}, D1),
      warrior(f1, e1, "strike", D1.seal(f1, e1, "strike", "strength"), {}, D1),
      { x: f2[0], y: f2[1], team: C.friend, down: true },
      wearing(f3, e3, "rest", ["survive", "endure"], { conditions: 2 }, D1),
      foe(e0),
      foe(e1),
      foe(e2, { enchanted: true }),
      foe(e3, { band: true }),
    ],
    ground: D1.shoutRing(f3, 0.5),
    air:
      D1.voice(f3, dir(f3, e3), 0.5) +
      D1.shoutChevron(f3) +
      D1.rise(f2, true, 0.5) +
      D1.doom(e3, f3),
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
      wearing(
        q0,
        add(q0, FACE, 60),
        "rest",
        ["endure", "survive"],
        { bar: false, conditions: 1 },
        D1,
      ),
      warrior(
        q1,
        add(q1, FACE, 60),
        "rest",
        D1.sealBreak(q1, add(q1, FACE, 60), "rest", "strength", 0),
        { bar: false },
        D1,
      ),
      warrior(q2, add(q2, FACE, 60), "rest", "", { bar: false }, D1),
    ],
    air:
      D1.voice(q2, FACE, 0.5) +
      text(q0[0] - 24, 150, "the buckle", 9, C.ink) +
      text(q1[0] - 22, 150, "the break", 9, C.ink) +
      text(q2[0] - 22, 150, "the voice", 9, C.ink),
  });

  extraRow(rows.length + 1, "Reads apart, the stack, the 4v4 at game zoom, and reduced motion", [
    [
      apart,
      "Apart at 1 px/unit: the buckle low on the rim, the seal on the blade, a stance's stride behind the band, a Mesmer's charm on its top. Four places, so a worn buff never reads as a stance.",
      STUDY,
    ],
    [
      stack,
      "The stack, 2.6x: four worn, both seals and Frenzy's teeth, under the brass ring and the hex halo. The buckle stays r+0.1..r+2.6 and the brass whole over it; the seals ride the blade; nothing reaches the bar.",
      STUDY,
    ],
    [
      crowd,
      "The 4v4 at 1 px/unit: Dolyak holding, Strength's seal in a swing, a Warrior rising, I Will Survive shouted at a foe it marks. The seal and the rise read at a glance; the buckle is small and the only thing on a body's low rim.",
      STUDY,
    ],
    [
      stills,
      "Reduced motion: the emblems and the seals are stills. The press, the breath and the sweep are cut to their last frame held 300 ms; the break is one frame, its spark; the voice is one still fan; the threads draw whole.",
      STUDY,
    ],
  ]);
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
    "#5273 Warrior slice, Strength board C: the signets, shouts and skills. The buckle, the seal, the voice and the breath",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the close-ups 2.6x, the reads-apart row at 1 px/unit. Numbers are the catalog's at rank 12 (catalog/warrior.ts). Floats, bars, shout ring: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} (the marks) · edge ${STEEL.edge} · iron ${STEEL.iron} (outlines) · iron dark ${STEEL.ironDark} (the block, the horn) · wound ${STEEL.wound} (cores, cut) · energy ${STEEL.energy} (the glint)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `shout ${D.SHOUT} is the renderer's ring and chevron · pale steel ${STEEL.stance} its stance band · brass ${STEEL.brass} Strength's seal rim · gold ${STEEL.eliteGold} the elite's hairline · spark ${STEEL.spark} the stamp and the break`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · the buckle r+0.1..r+2.6, slots 0.36 rad from screen-down · Strength's seal at 0.62 of the blade, Stamina's at 0.2 · the voice r+4..r+20 · the breath r+9 to r+4.5 · the sweep r+6`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-signets-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
