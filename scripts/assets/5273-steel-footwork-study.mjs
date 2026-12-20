// The Steel footwork study board: Ranger slice of #5273, Expertise board F,
// the stances: Lightning Reflexes, Escape, Whirling Defense, Dodge, Zojun's
// Haste, Practiced Stance, Expert's Dexterity, Trapper's Speed, and Throw
// Dirt, the ninth. It extends boards A to E (the point, the smear, the
// strike, the pin, the arrow that changes, the land that pays, the worn
// fletch) with the one idea the nine share: THE RANGER IS LIGHT ON ITS FEET.
// Row 0 is the vane language, then a row of four per skill (the take, the
// worn standing, the worn moving or the other read, the end or the other
// case), the floors, and the reads-apart row with the stack, the twins and
// the reduced-motion stills. The shapes live in `steel-footwork-vocab.mjs`;
// `node scripts/assets/5273-steel-footwork-study.mjs` writes
// docs/art/5273-steel-footwork-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts and statuses/ranger.ts at rank 12:
//   lightning-reflexes  10e 0s  45s   9.8 s; block 75% all; attack time x0.67 (the bow pose, no event)
//   escape            E  5e 0s  12s   6.6 s; move x1.33; block 75% all; ends when the bearer attacks in melee (release)
//   whirling-defense    10e 0s  60s  17.6 s; block 75% all; blocks a projectile: 10 to adjacent foes (own message, damage each)
//   dodge                5e 0s  30s   9.8 s; move x1.33; block 65% projectiles; ends when the bearer attacks (release)
//   zojuns-haste         5e 0s  30s   9.8 s; the same as Dodge
//   practiced-stance  E  5e 0s  15s  32 s; preparations recharge 50% faster, last x3.46 (no event)
//   experts-dexterity E  5e 0s  20s  16.2 s; attack time x0.85, +1 Marksmanship (no event)
//   trappers-speed       5e 0s  20s  25 s; traps set x0.75, recharge 25% faster (no event); ends when the bearer hits (landing)
//   throw-dirt           5e 1s  30s  touch; blind 12.6 s on the foe and adjacent foes (own message, applied each)
import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelFootworkVocab } from "./steel-footwork-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelFootworkVocab(S);
const D1 = steelFootworkVocab(1); // game zoom
const { BODY, STEEL, ARROW, VANE, TRAIN, HALL, WET_SAND, HEAVENLY, dir, rot, add, u } = D;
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
 *   enchanted?: boolean, band?: boolean, moving?: Pt, bar?: boolean, cast?: number, health?: number,
 *   fade?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: the renderer's
 * speed streaks and feet marks under it, the body, the band, over-body
 * marks, then the brass ring, bar and cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelFootworkVocab(Z);
  const r = BODY * Z;
  let s = "";
  if (o.band && o.moving) s += V.streaks([x, y], o.moving);
  s += o.under ?? "";
  s += body(x, y, Z, o.team, BODY);
  if (o.band) s += V.band([x, y]);
  s += o.over ?? "";
  if (o.enchanted) s += V.enchantRing([x, y]);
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

/**
 * The Ranger at `c` facing `t`, bow posed: `draw` 1 is the full draw, 0 the
 * bow at rest or released. `stance` is the stance id whose mark sits on
 * the band (and puts the band there); `moving` the way it runs, which the
 * speed marks follow; `worn` a board E preparation at the quiver slot;
 * `markA` the mark's alpha; `noMark` the band alone.
 * @param {Pt} c @param {Pt} t
 * @param {{ draw?: number, stance?: string, moving?: Pt, worn?: string, markA?: number, noMark?: boolean, melee?: "wind" | "strike" } & Partial<Actor>} [o]
 */
const ranger = (c, t, o = {}, V = D) => {
  const { draw = 0, stance, moving, worn, markA, noMark = false, melee, ...more } = o;
  let over = melee ? V.weapon(c, t, melee) : V.bow(c, t, draw);
  if (worn !== undefined) over += V.TOKEN[worn]?.(c, t) ?? "";
  if (stance !== undefined && !noMark) {
    const v = moving ?? dir(c, t);
    over += V.MARK[stance]?.(c, v, moving !== undefined, markA) ?? "";
  }
  return /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    band: stance !== undefined,
    moving,
    ...more,
    over: over + (more.over ?? ""),
  });
};
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe mid-swing at `c`: a dim blade out. @param {Pt} t @param {Pt} c */
const swinging = (t, c, /** @type {Partial<Actor>} */ more = {}, V = D) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "strike", true) });
/** A foe archer at `t` with a dim bow drawn at `c`. @param {Pt} t @param {Pt} c */
const archer = (t, c, /** @type {Partial<Actor>} */ more = {}, V = D) =>
  foe(t, { ...more, over: (more.over ?? "") + V.bow(t, c, 0.2, true) });

/** A label centred on `x`, by the string's rough width. @param {number} x @param {number} y @param {string} s */
const ctext = (x, y, s, size = 9, fill = C.inkDim) =>
  text(x - s.length * size * 0.29, y, s, size, fill);
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S, lift = 0) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - (24 + lift) * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/**
 * The renderer's guard beat on a body that blocked: the pale flare at the
 * edge toward the attacker, 250 ms. Not ours. @param {Pt} t @param {Pt} from
 */
const guardBeat = (t, from, V = D) => {
  const d = dir(t, from);
  const p = add(t, d, V.u(BODY + 2));
  const side = rot(d, Math.PI / 2);
  return (
    `<path d="M ${f(add(p, side, V.u(7))[0])} ${f(add(p, side, V.u(7))[1])} Q ${f(add(p, d, V.u(3))[0])} ${f(add(p, d, V.u(3))[1])} ${f(add(p, side, -V.u(7))[0])} ${f(add(p, side, -V.u(7))[1])}" fill="none" stroke="${STEEL.stance}" stroke-width="${f(V.u(1.6))}" stroke-opacity="0.9" stroke-linecap="round"/>` +
    float(t, "blocked", FLOAT_INFO)
  );
};

/** The renderer's own landing for a plain bow shot: the gold attack star at the entry. @param {Pt} t @param {Pt} c */
const plainLand = (t, c, V = D) => V.star(V.entryOf(t, c), V.u(4.2), STEEL.gold, 0.95);

// ---- positions ---------------------------------------------------------------------

const ME = /** @type {Pt} */ ([84, 128]);
const FOE = /** @type {Pt} */ ([204, 112]);
const FACE = dir(ME, FOE);
/** The way a runner goes: across and down, so the wake shows behind on the left. */
const RUN = /** @type {Pt} */ (rot(FACE, 0.5));

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The take: the ring leaving the band as the mark lands, the foe waiting. @param {string} id */
const take = (id, /** @type {Partial<Parameters<typeof ranger>[2]>} */ o = {}) =>
  scene({ actors: [ranger(ME, FOE, { stance: id, ...o }), foe(FOE)], air: D.taken(ME, 0.5) });

/** The worn, standing: the Ranger in `id`, bow at rest, the foe waiting. @param {string} id */
const worn = (
  id,
  /** @type {Partial<Parameters<typeof ranger>[2]>} */ o = {},
  /** @type {Partial<Actor>} */ foeMore = {},
  air = "",
) => scene({ actors: [ranger(ME, FOE, { stance: id, ...o }), foe(FOE, foeMore)], air });

/** The worn, moving: the Ranger in `id` running `v`, the renderer's streaks under the mark. @param {string} id */
const running = (id, v = RUN, /** @type {Partial<Parameters<typeof ranger>[2]>} */ o = {}) =>
  scene({ actors: [ranger(ME, FOE, { stance: id, moving: v, ...o }), foe(FOE)] });

/** The run-out: the mark fading with the band, drawn at its middle. @param {string} id */
const runOut = (id) =>
  scene({
    actors: [
      ranger(ME, FOE, {
        stance: id,
        noMark: true,
        over: D.fading(D.MARK[id]?.(ME, FACE, false) ?? ""),
      }),
      foe(FOE),
    ],
  });

const TAKE_CAP =
  "The take: a 0 s cast, no bar. The band and the mark appear at once with the one pale ring leaving the band, 150 ms from startedAt, as the Warrior's. ";

// 0 The Ranger is light on its feet ------------------------------------------------------
{
  const cL = /** @type {Pt} */ ([80, 128]),
    cR = /** @type {Pt} */ ([186, 128]);
  rows.push({
    name: "The Ranger's stance: a vane on the renderer's band where the Warrior wears a plate. Front: block. Back: speed. All round: the whirl",
    beats: [
      scene({
        actors: [
          ranger(cL, add(cL, FACE, 60), { stance: "lightning-reflexes", bar: false }),
          ranger(cR, add(cR, FACE, 60), { stance: "dodge", bar: false }),
        ],
        air:
          ctext(cL[0], 206, "the fan: block, all", 8) +
          ctext(cR[0], 206, "the half fan: projectiles", 8),
      }),
      scene({
        actors: [
          ranger(cL, add(cL, FACE, 60), { stance: "zojuns-haste", moving: RUN, bar: false }),
          ranger(cR, add(cR, FACE, 60), { stance: "zojuns-haste", bar: false }),
        ],
        air: ctext(cL[0], 206, "the wake, moving", 8) + ctext(cR[0], 206, "folded, standing", 8),
      }),
      scene({
        actors: [
          ranger(cL, add(cL, FACE, 60), { stance: "whirling-defense", bar: false }),
          ranger(cR, add(cR, FACE, 60), { stance: "experts-dexterity", bar: false }),
        ],
        air: ctext(cL[0], 206, "the whirl", 8) + ctext(cR[0], 206, "the nock, gold", 8),
      }),
      scene({
        actors: [
          {
            x: cL[0],
            y: cL[1],
            team: C.friend,
            band: true,
            bar: false,
            moving: RUN,
            over: D.weapon(cL, add(cL, FACE, 60), "rest") + D.stride(cL, RUN) + D.teeth(cL, FACE),
          },
          ranger(cR, add(cR, FACE, 60), { stance: "escape", moving: RUN, bar: false }),
        ],
        air:
          ctext(cL[0], 206, "Warrior: steel plates", 8) +
          ctext(cR[0], 206, "Ranger: green vanes", 8),
      }),
    ],
    captions: [
      "The fan, at the band's front toward facing: the arrows turned. Five vanes over 2.4 rad is the all-block (Lightning Reflexes, Escape); three over 1.1 rad is the projectile-only block (Dodge, Zojun's Haste). A vane is 5 u of fletch green, edged dark, with a steel quill.",
      "The wake, at the band's back: the speed. Moving, the vanes stream off along moving, set off the centre line so none meets a worn fletch at the quiver slot; standing, one short vane folds behind facing. Both states key on the frame's moving, nothing on the 33%.",
      "The whirl: eight vanes all round, canted 0.7 rad so the ring reads as turning. Whirling Defense alone wears it, the one stance whose block pays in its own message. The nock, tight at the front with a steel point: Expert's Dexterity. Gold quills on the elites.",
      "Beside the Warrior (board B, #5448): the same band, the same streaks, the same 150 ms ring, but steel plates there and green vanes here. A Ranger and a Warrior running side by side in a stance read apart at 1 px/u by colour and silhouette, before any mark is read.",
    ],
  });
}

// 1 Lightning Reflexes ---------------------------------------------------------------------
rows.push({
  name: "Lightning Reflexes: block 75% of all, the bow 0.67 as long. The fan alone; no wake, no claim on the speed",
  beats: [
    take("lightning-reflexes"),
    worn("lightning-reflexes"),
    running("lightning-reflexes"),
    scene({
      actors: [ranger(ME, FOE, { stance: "lightning-reflexes" }), archer(FOE, ME)],
      air: guardBeat(ME, FOE) + D.arrow(add(ME, FACE, u(BODY + 9)), dir(FOE, ME), { plain: true }),
    }),
  ],
  captions: [
    TAKE_CAP + "The fan opens at the band's front: five vanes toward the foe.",
    "Worn: the fan at the front, standing. The widest fan on the board and the only mark on this stance: it blocks everything and quickens the bow, and the quicker bow is the renderer's pose. Nothing in the fan moves or pulses.",
    "Moving: the renderer's three pale streaks draw behind every stance that moves, this one too. No wake on Lightning Reflexes: it is not a speed stance, and the streaks are the renderer's cue, not a claim of ours.",
    "A block: the renderer's guard beat on the Ranger (attack-blocked, the pale flare and the float). The fan does not react. attack-blocked carries only targetId, so the fan may not say the block was its own: the Ranger could be under Aegis or Guardian. The block tell is cut.",
  ],
});

// 2 Escape -----------------------------------------------------------------------------------
rows.push({
  name: "Escape (elite): 33% faster, block 75% of all, ends on a melee attack. The gold fan and the wake; the shed on the swing",
  beats: [
    take("escape"),
    running("escape"),
    worn("escape", { draw: 0.9 }, {}, D.arrow(add(ME, FACE, u(BODY + 14)), FACE, { plain: true })),
    scene({
      actors: [
        ranger(ME, FOE, {
          stance: "escape",
          noMark: true,
          melee: "strike",
          over: D.shed(ME, FACE, D.MARK.escape?.(ME, FACE, false) ?? "", 0.5),
        }),
        foe(FOE),
      ],
      air:
        D.star(add(FOE, dir(FOE, ME), u(BODY - 1)), u(4.2), STEEL.gold, 0.95) + float(FOE, "-18"),
    }),
  ],
  captions: [
    TAKE_CAP + "The fan and the folded wake, their quills gold: the elite rim moved to the vane.",
    "Moving: the fan still at the front, the wake streaming behind along moving, two vanes off the centre line, over the renderer's streaks. The speed is the catalog's: the wake says faster, the streaks say moving, and neither reads the 1.33.",
    "A bow shot under Escape: nothing ends. endsWhenBearerAttacksInMelee is melee only, so the Ranger shoots on with the fan and the wake worn. Board A's plain draw and sprite, board E's fletch if one is prepared; the band and the mark sit under all of it.",
    "A melee swing ends it: status-expired in the swing's own message at release (bearerAttacked), endedBySwing for a plain swing, spentBy for an attack skill. The shed: the fan and the wake slide off along the swing and fade, two loose vanes tumbling, 250 ms.",
  ],
});

// 3 Whirling Defense -------------------------------------------------------------------------
{
  const a1 = /** @type {Pt} */ ([150, 150]),
    a2 = /** @type {Pt} */ ([120, 70]);
  const splash = scene({
    actors: [
      ranger(ME, FOE, { stance: "whirling-defense", noMark: true, over: D.flung(ME, 0.45) }),
      archer(FOE, ME),
      foe(a1),
      foe(a2),
    ],
    air:
      guardBeat(ME, FOE) +
      D.cut(a1, ME, 0.4) +
      D.cut(a2, ME, 0.4) +
      float(a1, "-10") +
      float(a2, "-10"),
  });
  const melee = scene({
    actors: [ranger(ME, FOE, { stance: "whirling-defense" }), swinging(FOE, ME), foe(a1)],
    air: guardBeat(ME, FOE),
  });
  rows.push({
    name: "Whirling Defense: block 75% of all; a blocked projectile cuts adjacent foes for 10. The whirl; the splash is its own message",
    beats: [take("whirling-defense"), worn("whirling-defense"), splash, melee],
    captions: [
      TAKE_CAP + "The whirl appears whole: eight canted vanes all round the band.",
      "Worn: the whirl, standing or moving, the same. It is the only all-round mark on the board, and it is canted, so it reads as a spinning guard from across the arena and never as board E's fletch or the Warrior's plates. The 75% is not read.",
      "Blocked an arrow with two foes adjacent: the renderer's guard beat on the Ranger, then Whirling Defense's own message under ranger.whirling-defense with one damage per adjacent foe. Ours: the vanes flung off the band (casterBounds) and a cut at each foe that took a damage. The float is the renderer's; the 10 is never read.",
      "Blocked a sword: the guard beat alone. The trigger is bearer-blocks-projectile, so no message is logged and nothing of ours draws. The same when an arrow is blocked with no foe adjacent: no damage, no message, the whirl holds still. The splash draws only from the message's hits.",
    ],
  });
}

// 4 Dodge --------------------------------------------------------------------------------------
rows.push({
  name: "Dodge: 33% faster, block 65% of projectiles, ends when the Ranger attacks. The half fan and the sidestep; the shed at release",
  beats: [
    take("dodge"),
    worn("dodge"),
    running("dodge"),
    scene({
      actors: [
        ranger(ME, FOE, {
          stance: "dodge",
          noMark: true,
          draw: 0,
          over: D.shed(ME, FACE, D.MARK.dodge?.(ME, FACE, false) ?? "", 0.4),
        }),
        foe(FOE),
      ],
      air: D.arrow(add(ME, FACE, u(BODY + 12)), FACE, { plain: true }),
    }),
  ],
  captions: [
    TAKE_CAP + "The half fan and the folded sidestep land together.",
    "Worn, standing: three vanes tight at the front (the projectile-only block, half the fan) and one short vane folded behind facing. The 65% and the projectile rule are the catalog's: the half fan says 'arrows', nothing says how many.",
    "Moving: the sidestep, two vanes off the back turned 0.55 rad aside, stepping out of the line, over the renderer's streaks. The sidestep is Dodge's own shape; Zojun's Haste's wake runs straight. Both read apart at 1 px/u by the splay.",
    "The Ranger shoots: endsWhenBearerAttacks fires at release (bearerAttacked, on the projectile's firing), before the arrow lands. The shed goes with the release, not the landing: the half fan and the sidestep slide off along the shot and fade, 250 ms. A plain shot is endedBySwing; Savage Shot is spentBy.",
  ],
});

// 5 Zojun's Haste ----------------------------------------------------------------------------
{
  const cL = /** @type {Pt} */ ([76, 128]),
    cR = /** @type {Pt} */ ([180, 128]);
  const twins = scene({
    actors: [
      ranger(cL, add(cL, FACE, 60), { stance: "dodge", moving: RUN, bar: false }),
      ranger(cR, add(cR, FACE, 60), { stance: "zojuns-haste", moving: RUN, bar: false }),
    ],
    air:
      ctext(cL[0], 206, "Dodge: the sidestep", 8) + ctext(cR[0], 206, "Zojun's Haste: the run", 8),
  });
  rows.push({
    name: "Zojun's Haste: Dodge's twin, 33% faster, 65% of projectiles, ends on an attack. The half fan and the run, three straight vanes",
    beats: [take("zojuns-haste"), worn("zojuns-haste"), running("zojuns-haste"), twins],
    captions: [
      TAKE_CAP +
        "The half fan and the folded run: the same take as Dodge's, the mark tells them apart from the first frame.",
      "Worn, standing: the same half fan as Dodge's and the same folded vane. Standing still, the twins are near kin and that is honest: they are the same status shape. The difference is kept for the stride, where a speed stance is looked at.",
      "Moving: the run, three straight long vanes off the back, the middle one on the centre line (the wake's three-vane form, 6.5 u). Against Dodge's two splayed vanes it reads as the faster, straighter runner; nothing on the wire says either is faster than the other.",
      "The twins side by side, running: Dodge's sidestep splays, Zojun's run streams straight. They read apart by mark only, never by behaviour: both end on any attack with the same shed, both fade the same way when they run out. The same status shape, two silhouettes.",
    ],
  });
}

// 6 Practiced Stance ------------------------------------------------------------------------
rows.push({
  name: "Practiced Stance (elite): preparations recharge 50% faster, last 3.46 as long. The bundle at the bow hand; the fletch unchanged",
  beats: [
    take("practiced-stance"),
    worn("practiced-stance"),
    worn("practiced-stance", { worn: "read-the-wind", enchanted: true }),
    runOut("practiced-stance"),
  ],
  captions: [
    TAKE_CAP + "The bundle lands at the bow-hand flank, its tie gold.",
    "Worn: three spare vanes bound with a gold tie at the band's front flank, 1.05 rad off facing, the side of the bow hand: the Ranger carries more, ready. It says 'preparations', and nothing about how long. The duration and the recharge are not on the frame.",
    "With Read the Wind worn and an enchantment: the fletch at the quiver slot (back shoulder, 6 u up), the bundle at the front flank, the brass ring outside the band. Three greens and two rings, none touching. The fletch is not lengthened, brightened or retimed: the Ranger wears it exactly as board E draws it.",
    "Run out: the plain 300 ms fade of the mark with the band. No preparation's endsAt is on the frame, and a longer preparation under Practiced Stance tells nothing apart from one cast at a higher rank; comparing durations would be a client heuristic, cut.",
  ],
});

// 7 Expert's Dexterity ----------------------------------------------------------------------
rows.push({
  name: "Expert's Dexterity (elite): the bow 0.85 as long and +1 Marksmanship. The nock, gold, with the point; the draw passes over it",
  beats: [
    take("experts-dexterity"),
    worn("experts-dexterity"),
    worn("experts-dexterity", { draw: 1 }),
    runOut("experts-dexterity"),
  ],
  captions: [
    TAKE_CAP +
      "The nock lands at the band's front: two tight gold-quilled vanes and the steel point between them.",
    "Worn: the nock, the arrow nocked and ready, 0.3 rad either side of facing with a 3 u steel point at OUT+2.4. Tight where Lightning Reflexes' fan is wide, so the two attack-speed stances read apart by spread; gold where the fan is steel.",
    "The full draw over it: board A's bow and point ride above the band, the nock sits under the bow hand. Nothing of ours quickens: the shorter draw is the renderer's swingTotal, which no status look reads, and the +1 Marksmanship is an attribute delta with no event.",
    "Run out: the plain fade. Expert's Dexterity ends nothing early and nothing ends it but time, a new stance or a strip. None of the three has a message of its own, so the nock goes the same way for all three.",
  ],
});

// 8 Trapper's Speed -------------------------------------------------------------------------
rows.push({
  name: "Trapper's Speed: traps set 0.75 as long, recharge 25% faster, ends on a hit. The lashing at the back; the shed on the landing",
  beats: [
    take("trappers-speed"),
    worn("trappers-speed"),
    running("trappers-speed"),
    scene({
      actors: [
        ranger(ME, FOE, {
          stance: "trappers-speed",
          noMark: true,
          over: D.shed(ME, FACE, D.MARK["trappers-speed"]?.(ME, FACE, false) ?? "", 0.5),
        }),
        foe(FOE),
      ],
      air: D.land(FOE, ME) + plainLand(FOE, ME) + float(FOE, "-22"),
    }),
  ],
  captions: [
    TAKE_CAP + "The lashing lands at the band's back: two vanes crossed under an iron knot.",
    "Worn: the lashing, flat across the band's back, opposite facing: a trapper's knot, quick hands. It says 'the trapper's tools' and nothing about a trap: traps are board I, and no trap set under it is drawn faster. Iron knot, steel pin.",
    "Moving: the renderer's streaks; the lashing stays at the back, flat, no wake. Trapper's Speed is not a speed stance for the feet, and the mark must not read as one beside Escape's or Zojun's. At the facing where the quiver slot sits over the back, the cross lies below the fletch's reach.",
    "The Ranger hits: endsWhenBearerHits ends it on the landing (bearerHit, endOnBearerHit), in the hit's own message, so the shed goes with board A's strike and the gold star, not with the release. endedBySwing for a plain arrow, spentBy for an attack skill. A miss ends nothing.",
  ],
});

// 9 Throw Dirt -------------------------------------------------------------------------------
{
  const t1 = /** @type {Pt} */ ([150, 96]),
    t2 = /** @type {Pt} */ ([196, 138]),
    t3 = /** @type {Pt} */ ([206, 70]);
  const near = add(ME, FACE, 2 * R + 6);
  const hand = add(add(ME, FACE, u(BODY * 0.7)), [0, 1], u(4));
  const cast = scene({
    actors: [ranger(ME, near, { cast: 0.7, over: D.grit(hand, 0.7) }), foe(near)],
  });
  const landOne = scene({
    actors: [ranger(ME, near, {}), foe(near, { over: D.blindCue(near, 0.4) })],
    air: D.puff(near, 0.35) + float(near, "blinded", FLOAT_INFO),
  });
  const landThree = scene({
    actors: [
      ranger(ME, t1, {}),
      foe(t1, { over: D.blindCue(t1, 0.4) }),
      foe(t2, { over: D.blindCue(t2, 1.2) }),
      foe(t3),
    ],
    air:
      D.puff(t1, 0.35) +
      D.puff(t2, 0.35) +
      float(t1, "blinded", FLOAT_INFO) +
      float(t2, "blinded", FLOAT_INFO) +
      ctext(t3[0], t3[1] + 34, "no applied: nothing", 7),
  });
  const still = scene({
    actors: [ranger(ME, near, {}), foe(near, { over: D.blindCue(near, 0.4) })],
    air: D.puff(near, 0.5) + float(near, "blinded", FLOAT_INFO),
  });
  rows.push({
    name: "Throw Dirt, the ninth: a 1 s touch, blind on the foe and adjacent foes 12.6 s. Grit in the low hand; the puff on every applied",
    beats: [cast, landOne, landThree, still],
    captions: [
      "The cast, 1 s, touch range: the renderer's cast bar and glow over the Ranger, and the cast hook's hand: a fist of iron-dark grit held low, three lit motes lifting as the throw winds up over progress. Nothing at the feet, nothing at the foe before the message.",
      "The land: the cast's message under ranger.throw-dirt with status-applied blind on the foe (applied). Ours: a puff of grit at face height, iron grains with lit dust, 5 to 8 u, falling 300 ms. The blind cue, four smoke blobs circling the head, and the float are the renderer's.",
      "Three foes in reach, two applied: a puff on each foe the message names, none on the third, which resisted or was already blind and got no event. The art never counts bodies or ranges itself; it draws where applied says. Touch range, so the cast and the lands are a stride apart.",
      "Reduced motion: the grit stands at its lifted height, the puff is one frame at mid-fall held 300 ms, the renderer's cue circles as it always has. The take ring of the stances is cut; the shed is held one frame; the wake's two states stay.",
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
const HEADS = [
  "the take",
  "the worn, standing",
  "the worn, moving, or the other read",
  "the end, or the other case",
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

/** The kit on a floor: Escape running with a worn fletch, Whirling's splash on a foe, Throw Dirt's puff on another. */
const kitOn = () => {
  const rc = /** @type {Pt} */ ([70, 150]);
  const t1 = /** @type {Pt} */ ([150, 70]),
    t2 = /** @type {Pt} */ ([206, 140]);
  const v = dir(rc, t2);
  return scene({
    actors: [
      ranger(rc, t2, {
        stance: "escape",
        moving: rot(v, -0.4),
        worn: "seeking-arrows",
        bar: false,
      }),
      foe(t1, { bar: false, over: D.blindCue(t1, 0.4) }),
      foe(t2, { bar: false }),
    ],
    air: D.puff(t1, 0.35) + D.cut(t2, rc, 0.4),
  });
};

extraRow(
  rows.length,
  "Floors: the kit on heavenly ground, wet sand, the Training Ground and the hall",
  [
    [
      kitOn(),
      "Heavenly ground #e8dfc8, the risk: the pale band nearly matches the stone, and the renderer's streaks with it. The vanes hold on their green and their dark edge; the grit puff is the darkest thing on the floor and reads first. The steel quill is lost here and is not needed.",
      HEAVENLY,
    ],
    [
      kitOn(),
      "Wet sand #878472: the band is a shade lighter than the sand and holds. The green sits well off the grey; the quills read; the cut's white strokes carry over the fletch star. The puff's lit dust is close to the sand and holds on its iron grains.",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass #353926, the risk for the vanes: green on green. They hold on their fletch-dark edge and the steel quill, as board A's vanes and board E's leaves do, and the pale band under them frames every vane. The puff is read by its lit motes.",
      TRAIN,
    ],
    [
      kitOn(),
      "The hall #3a3834, the darkest floor, the family's best. The band glows, the vanes sit green on pale steel, the gold quills of the elites show as gold. The puff's grains vanish into the floor and the puff reads by its dust alone, which is enough at touch range.",
      HALL,
    ],
  ],
);

{
  // the eight marks at game zoom, on eight Rangers, with a bare one and a Warrior beside them
  const ids = Object.keys(D1.MARK);
  const grid = /** @type {Array<[Pt, string]>} */ ([]);
  const labels = /** @type {Record<string, string>} */ ({
    "lightning-reflexes": "Lightning",
    escape: "Escape",
    "whirling-defense": "Whirling",
    dodge: "Dodge",
    "zojuns-haste": "Zojun's",
    "practiced-stance": "Practiced",
    "experts-dexterity": "Expert's",
    "trappers-speed": "Trapper's",
  });
  ids.forEach((id, i) => {
    grid.push([[36 + (i % 5) * 46, 52 + Math.floor(i / 5) * 76], id]);
  });
  const bare = /** @type {Pt} */ ([36 + 3 * 46, 52 + 76]);
  const war = /** @type {Pt} */ ([36 + 4 * 46, 52 + 76]);
  const tgt = (/** @type {Pt} */ p) => /** @type {Pt} */ ([p[0] + 60, p[1] - 30]);
  const speed = new Set(["escape", "dodge", "zojuns-haste"]);
  const apart = scene({
    Z: 1,
    actors: [
      ...grid.map(([p, id]) =>
        ranger(
          p,
          tgt(p),
          { stance: id, bar: false, moving: speed.has(id) ? rot(dir(p, tgt(p)), 0.5) : undefined },
          D1,
        ),
      ),
      ranger(bare, tgt(bare), { bar: false }, D1),
      {
        x: war[0],
        y: war[1],
        team: C.friend,
        band: true,
        bar: false,
        moving: rot(dir(war, tgt(war)), 0.5),
        over: D1.weapon(war, tgt(war), "rest") + D1.stride(war, rot(dir(war, tgt(war)), 0.5)),
      },
    ],
    air:
      grid.map(([p, id]) => ctext(p[0], p[1] + 30, labels[id] ?? id, 8, C.inkDim)).join("") +
      ctext(bare[0], bare[1] + 30, "none", 8, C.inkDim) +
      ctext(war[0], war[1] + 30, "Warrior", 8, C.inkDim) +
      ctext(125, 206, "eight marks at 1 px/u; the speed stances running", 8, C.inkDim),
  });

  // the stack: a stance, a preparation and an enchantment, facing down (the slot over the back) and facing right
  const sL = /** @type {Pt} */ ([76, 118]),
    sR = /** @type {Pt} */ ([180, 118]);
  const down = /** @type {Pt} */ ([0, 1]);
  const stack = scene({
    actors: [
      ranger(sL, add(sL, down, 60), {
        stance: "zojuns-haste",
        moving: down,
        worn: "trappers-focus",
        enchanted: true,
        bar: false,
      }),
      ranger(sR, add(sR, FACE, 60), {
        stance: "trappers-speed",
        worn: "rapid-fire",
        enchanted: true,
        bar: false,
      }),
    ],
    air:
      ctext(sL[0], 206, "running down: the wake under the slot", 8) +
      ctext(sR[0], 206, "lashing behind, fletch above", 8),
  });

  // the twins close: Dodge and Zojun's Haste standing and running, at 1 px/u
  const tw = /** @type {Array<[Pt, string, boolean]>} */ ([
    [[60, 80], "dodge", false],
    [[150, 80], "zojuns-haste", false],
    [[60, 160], "dodge", true],
    [[150, 160], "zojuns-haste", true],
  ]);
  const twins1 = scene({
    Z: 1,
    actors: tw.map(([p, id, m]) =>
      ranger(
        p,
        tgt(p),
        { stance: id, bar: false, moving: m ? rot(dir(p, tgt(p)), 0.5) : undefined },
        D1,
      ),
    ),
    air:
      ctext(60, 50, "Dodge", 8) +
      ctext(150, 50, "Zojun's Haste", 8) +
      ctext(215, 84, "standing", 8) +
      ctext(215, 164, "running", 8),
  });

  // reduced motion: the stills
  const stills = scene({
    actors: [
      ranger(ME, FOE, {
        stance: "escape",
        noMark: true,
        melee: "strike",
        over: D.shed(ME, FACE, D.MARK.escape?.(ME, FACE, false) ?? "", 0.5),
      }),
      foe(FOE, { over: D.blindCue(FOE, 0.4) }),
    ],
    air: D.puff(FOE, 0.5) + D.flung(add(ME, [0, 1], 0), 0.5),
  });

  extraRow(
    rows.length + 1,
    "Reads apart at game zoom, the stack (a stance, a preparation, an enchantment), the twins, and reduced motion",
    [
      [
        apart,
        "The eight at 1 px/u beside a bare Ranger and a Warrior in Sprint. The band is the same on all; the mark differs in silhouette: a wide fan, a gold fan with a wake, a whirl, a half fan with a splay, a half fan with a run, a bundle, a tight nock, a cross. Green against the Warrior's steel.",
        STUDY,
      ],
      [
        stack,
        "The stack: one stance (one band however many), one preparation at the quiver slot, one brass ring. Running straight down, the slot sits over the band's back: the wake's vanes are set 2.6 to 3.6 u off the centre line and pass either side of the fletch, never through it. The lashing lies flat below the slot's reach.",
        STUDY,
      ],
      [
        twins1,
        "Dodge and Zojun's Haste at 1 px/u: standing, kin; running, apart. The splay against the straight run is the whole difference and it is enough at game zoom: two vanes turned out against three in a line. Nothing else may tell them apart, since the catalog gives them the same status.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: no take ring; the shed is one frame held 300 ms, the halves apart; the flung whirl stands at half reach; the puff hangs mid-fall; the wake keeps its two states, since they key on moving, not on time. The renderer's streaks are gone under reduced motion already.",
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
    "#5273 Ranger slice, board F: the stances. The Ranger is light on its feet",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the reads-apart row at 1 px/unit. Numbers: catalog/ranger.ts at rank 12. The band, the streaks, the guard beat, the blind cue, the bow and the floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `fletch ${ARROW.fletch} (the vanes) · fletch dark ${ARROW.fletchDark} (their edge) · steel ${STEEL.steel} (quills, the nock's point, the knot's pin) · iron ${STEEL.iron} (the knot, the tie) · edge ${STEEL.edge} (the cut)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `gold ${STEEL.eliteGold} (elite quills, the tie) · grit ${VANE.grit}, dust ${VANE.gritLit} (Throw Dirt) · kept, the renderer's: band ${STEEL.stance}, attack star ${STEEL.gold}, blind smoke ${VANE.smoke}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · band r+1.25, marks from r+2 · vane 5 by 1.8 u · fan 5 over 2.4 rad, half fan 3 over 1.1 · wake 6 u, 2.6 off centre; run 6.5 u · whirl 8 canted 0.7 · nock 0.3 rad · take 150 ms · shed 2 to 9 u, 250 ms · fade 300 ms · puff 5 to 8 u`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-footwork-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
