// The Steel stances study board: Warrior slice of #5273, Strength board B,
// the fifteen stances: Sprint, Rush, Enraging Charge, Bull's Charge,
// Charging Strike, Battle Rage, Frenzy, Flail, Tiger Stance, Berserker
// Stance, Dwarven Battle Stance, Burst of Aggression, Primal Rage, Defy Pain
// and Warrior's Endurance. It extends board A's family language (#5441, the
// blows) to what a Warrior wears: a mark in the renderer's stance band whose
// place says what the stance does (the stride behind, the teeth in front,
// the plate all round). Row 0 is the language, then a row of four beats per
// skill (taken, worn, the payoff or the end, the other case), then the
// floors, and the reads-apart row with the stack, a 4v4 at game zoom and the
// reduced-motion stills. The shapes live in `steel-stance-vocab.mjs` on top
// of `steel-study-vocab.mjs`; `node scripts/assets/5273-steel-stances-study.mjs`
// writes docs/art/5273-steel-stances-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.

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
import { steelStanceVocab } from "./steel-stance-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelStanceVocab>} Vocab */

const S = 2;
const PW = 250;
const PH = 220;
const D = steelStanceVocab(S);
const D1 = steelStanceVocab(1); // game zoom
const D2 = steelStanceVocab(2.6); // the close-ups
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add, rot } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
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
/** Running at the foe, for the charges. */
const AT = FACE;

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

// 0 Family language ------------------------------------------------------------------
{
  const cL = /** @type {Pt} */ ([84, 128]),
    cR = /** @type {Pt} */ ([194, 128]);
  const fL = add(cL, FACE, 60),
    fR = add(cR, FACE, 60);
  rows.push({
    name: "Steel, the stance: a mark in the renderer's stance band, and where it sits says what the stance does. Behind: speed. In front: the swing.",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", D.stride(ME, RUN), { moving: RUN })],
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", D.teeth(ME, FACE)), foe(FOE)],
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", D.plate(ME, false))],
      }),
      scene({
        actors: [
          warrior(cL, fL, "rest", D.stride(cL, AT) + D.charge(cL, AT, "enraging"), { moving: AT }),
          warrior(cR, fR, "strike", D.teeth(cR, FACE) + D.nicks(cR, FACE)),
        ],
      }),
    ],
    captions: [
      "The stride is speed: two steel spurs on the band's back, pointing the way the body goes, the second behind the first. Standing, they fold to one short spur. The three pale streaks behind are the renderer's, drawn for any stance on the move.",
      "The teeth are the swing: short steel teeth standing off the band's front, just off the weapon hand. Each stance has its own tooth; the count and the place are the family's. The swing itself is the renderer's pose and flash; board A's edge is a skill's alone.",
      "The plate is the guard: four iron plates riding the band at the diagonals, steel-rimmed. Every mark is iron-outlined steel like board A's blades, on the band the renderer already draws, and the band's top is left free: it is Arcane's.",
      "The extras sit on the same places. The charge is a chevron out in front, the hit that ends or pays the stance. The nicks are dark red cuts across the band at the flanks: this body takes double damage. The drag and the bead follow in their rows.",
    ],
  });
}

// 1 Sprint ---------------------------------------------------------------------------
{
  rows.push({
    name: "Sprint (5e, 15 s): for 13 s you move 25% faster. The plain stride.",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", D.stride(ME, FACE, { moving: false }))],
        air: taken(ME),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", D.stride(ME, RUN), { moving: RUN })] }),
      scene({
        Z: 2.6,
        actors: [
          warrior([110, 120], [200, 84], "rest", D2.stride([110, 120], RUN), { moving: RUN }, D2),
        ],
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", fading(D.stride(ME, RUN)), { moving: RUN, fade: 0.6 })],
      }),
    ],
    captions: [
      "Taken: a stance has no cast, so the band and the mark appear at once with one pale ring leaving the band, 150 ms. Standing, the stride is one short spur flat on the band behind the body's facing.",
      "Worn on the move: the pair stands out long behind, along `moving`, over the renderer's streaks. The streaks say 'a stance, moving'; the spurs say 'faster'. Turning swings the spurs with the walk, never with the facing.",
      "Close-up, 2.6x. Each spur is a steel chevron iron-outlined, lit along its leading edges, from r+2.5 back. The band is the renderer's pale steel at r+1.25, untouched.",
      "Run out: the mark fades with the band, 300 ms, the renderer's timing. Replaced by another stance: this one goes in the same frame and the new one is taken; there is no event for the swap, so nothing marks it.",
    ],
  });
}

// 2 Rush -----------------------------------------------------------------------------
{
  const c1 = /** @type {Pt} */ ([64, 140]),
    c2 = /** @type {Pt} */ ([176, 140]);
  rows.push({
    name: "Rush (4 adrenaline): for 17.6 s you move 25% faster. Sprint's twin.",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", D.stride(ME, FACE, { moving: false }))],
        air: taken(ME),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", D.stride(ME, RUN), { moving: RUN })] }),
      scene({
        actors: [
          warrior(c1, add(c1, FACE, 60), "rest", D.stride(c1, RUN), { moving: RUN }),
          warrior(c2, add(c2, FACE, 60), "rest", D.stride(c2, RUN), { moving: RUN }),
        ],
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", fading(D.stride(ME, RUN)), { moving: RUN, fade: 0.6 })],
      }),
    ],
    captions: [
      "Taken: Sprint's beat. Rush is paid in adrenaline, which is not on the client's frame (the gain is dropped from the wire and spending has no event), so nothing in the world says how it was paid.",
      "Worn: Sprint's stride, the same two spurs. Both move the body 25% faster and nothing else, so one look is right; a second shape would teach a difference that is not there.",
      "Sprint and Rush side by side: one mark. The bar says which. That is the house rule from board A's sweeps: a look draws what the skill does, and two skills that do the same thing look the same.",
      "Run out: the 300 ms fade, as Sprint's.",
    ],
  });
}

// 3 Enraging Charge ------------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c, V = D) => V.stride(c, AT) + V.charge(c, AT, "enraging");
  rows.push({
    name: "Enraging Charge (5e, 20 s): for 13 s you move 25% faster; it ends when you hit with a melee attack, and that hit gives you 2 strikes of adrenaline.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME), { moving: AT }), foe(FOE)] }),
      scene({
        actors: [warrior(ME, FOE, "strike", D.spend(ME, FACE, mark(ME), 0.3)), foe(FOE)],
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", D.spend(ME, FACE, mark(ME), 0.3)), foe(FOE)],
        air: D.edge(ME, FOE) + D.bite(FOE, ME),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { moving: RUN, fade: 0.6 })] }),
    ],
    captions: [
      "Worn: the stride behind and a thin steel chevron out in front, the charge: the hit that will end it. Moving at the foe, the spurs and the chevron line up along the run.",
      "Ended by a plain swing: the spend. The mark is thrown forward off the band with a six-point spark at its front, the band left bare, 250 ms. This end arrives in a `cause: weapon` message: it needs the render-only `endedBySwing` (For the renderer).",
      "Ended by an attack skill's hit: the same spend, from `spentBy` (the skill's own message), under the skill's own blow. The 2 strikes of adrenaline are cut: the gain never reaches the client.",
      "No hit before it runs out: the plain 300 ms fade. A spend and a fade are the two ends a player must tell apart, and they are: one is thrown forward with a spark, the other just goes.",
    ],
  });
}

// 4 Bull's Charge --------------------------------------------------------------------
{
  const rnd = prng(41);
  const mark = (/** @type {Pt} */ c) => D.stride(c, AT, { elite: true }) + D.charge(c, AT, "bull");
  rows.push({
    name: "Bull's Charge (elite, 5e, 12 s): for 5.8 s you move 50% faster, and your melee hits knock a moving foe down. It ends when you use a skill.",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME), { moving: AT }), foe(FOE)],
        air: D.motion(FOE, rot(FACE, -1.7)),
      }),
      scene({
        ground: D.slam(FOE, ME, rnd),
        actors: [warrior(ME, FOE, "strike", mark(ME)), foe(FOE, { down: true })],
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", mark(ME)), foe(FOE)],
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", D.spend(ME, FACE, mark(ME), 0.3)), foe(FOE)],
        air: D.edge(ME, FOE) + D.bite(FOE, ME),
      }),
    ],
    captions: [
      "Worn: the stride with the elite's gold hairline and a wide iron chevron in front, the heavy charge. The foe's motion lines are the study's stand-in for a runner.",
      "A hit on a moving foe: board A's fall, the slam's ring and ticks and the renderer's lying pose. It is the stance's own message (`skillId` warrior.bulls-charge, `knocked-down`), so its impact plays from real data. The stance stays.",
      "A hit on a standing foe: the renderer's swing and nothing of ours. No knockdown, no message, no look: the absence is the read, as on board A's Bull's Strike.",
      "Ended by a skill use: the spend, keyed on `spentBy`, under the skill's own look. Run out instead: the 300 ms fade.",
    ],
  });
}

// 5 Charging Strike ------------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) =>
    D.stride(c, AT, { elite: true }) + D.charge(c, AT, "strike");
  rows.push({
    name: "Charging Strike (elite, 5e, 5 s): for 8.2 s you move 33% faster and your next melee hit deals +66. It ends on that hit, or when you use a skill.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME), { moving: AT }), foe(FOE)] }),
      scene({
        actors: [warrior(ME, FOE, "strike", D.spend(ME, FACE, mark(ME), 0.3)), foe(FOE)],
        air: float(FOE, "-89"),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", D.spend(ME, FACE, mark(ME), 0.3)), foe(FOE)],
        air: D.edge(ME, FOE) + D.bite(FOE, ME),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { moving: AT, fade: 0.6 })] }),
    ],
    captions: [
      "Worn: the elite stride and a lit steel chevron in front, gold-haired: the strike it carries. Elite, so both marks wear the hairline; Bull's chevron is iron and wider, this one is steel and lit.",
      "The hit: the spend. The +66 is in the red float and nowhere else (no amount drives a look). A plain swing's end is a `cause: weapon` message, so this beat needs `endedBySwing`, as Enraging Charge's.",
      "Spent by an attack skill's hit, or by any other skill used first: `spentBy` names it and the spend plays the same. Which one ended it is the bar's and the float's to say.",
      "Run out with no hit: the plain fade.",
    ],
  });
}

// 6 Battle Rage ----------------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c, v = RUN, moving = true) =>
    D.stride(c, v, { elite: true, moving });
  rows.push({
    name: "Battle Rage (elite, 4 adrenaline): for 17 s you move 33% faster and gain adrenaline faster. It ends if you use a non-adrenal skill.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME, FACE, false))], air: taken(ME) }),
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME), { moving: RUN })] }),
      scene({
        actors: [warrior(ME, FOE, "strike", mark(ME, FACE, false)), foe(FOE)],
        air: D.edge(ME, FOE) + D.bite(FOE, ME),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", D.spend(ME, FACE, mark(ME, FACE, false), 0.3))] }),
    ],
    captions: [
      "Taken: the stride, elite, folded while it stands. The faster adrenaline is cut: the client never sees adrenaline move, so the stance's half that matters most to the Warrior has no look.",
      "Worn on the move: the elite stride over the streaks. Apart from Sprint by the gold hairline alone; apart from Bull's and Charging by the missing charge in front.",
      "An adrenal skill used: the stance stays and nothing of ours draws; the skill's own blow plays. That it held is the read, and that is true by data: no `status-expired` arrives.",
      "A non-adrenal skill used: the spend, from `spentBy`. The stance tells a careless Warrior it broke, which is the one thing about Battle Rage worth teaching.",
    ],
  });
}

// 7 Frenzy ---------------------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => D.teeth(c, FACE) + D.nicks(c, FACE);
  rows.push({
    name: "Frenzy (5e, 4 s): for 8 s you attack 33% faster, and take double damage.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({ actors: [warrior(ME, FOE, "strike", mark(ME)), foe(FOE)] }),
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME)), swinging(FOE, ME)],
        air: float(ME, "-52"),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { fade: 0.6 })] }),
    ],
    captions: [
      "Taken: three steel teeth in front and the two red nicks at the flanks, the price worn as plainly as the gain. A foe sees both: this Warrior swings faster and is open.",
      "Worn, swinging: the teeth hold still. The faster swing is the renderer's weapon pose at the stance's attack time (`swingTotal`); nothing of ours beats with it, because the frame has no swing for a status look to read.",
      "Struck while worn: the double damage is a bigger red float and nothing else. The nicks are the read before the blow lands, which is when a foe needs it.",
      "Run out: the 300 ms fade, teeth and nicks together.",
    ],
  });
}

// 8 Flail ----------------------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c, moving = false) =>
    D.teeth(c, FACE) + D.drag(c, moving ? RUN : FACE, moving);
  rows.push({
    name: "Flail (4 adrenaline): for 12.2 s you attack 33% faster, but move 33% slower.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({ actors: [warrior(ME, FOE, "strike", mark(ME)), foe(FOE)] }),
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME, true), { moving: RUN })] }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { fade: 0.6 })] }),
    ],
    captions: [
      "Taken: the teeth in front and the drag behind, three iron links bunched at the band's back. Iron, not steel: it is weight, the opposite of the stride.",
      "Worn, swinging: Frenzy's teeth with no nicks. Flail's price is not damage, so it wears none.",
      "On the move: the links trail long behind, along `moving`. The renderer still draws its speed streaks for any stance on the move, so a slowed Flail wears them too; the drag sits over them and says 'slower'.",
      "Run out: the fade. Flail is paid in adrenaline, which the client never sees.",
    ],
  });
}

// 9 Tiger Stance ---------------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => D.teeth(c, FACE, { kind: "claw" });
  rows.push({
    name: "Tiger Stance (5e, 20 s): for 8.8 s you attack 33% faster. It ends if you miss.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({ actors: [warrior(ME, FOE, "strike", mark(ME)), foe(FOE)] }),
      scene({
        actors: [
          warrior(ME, FOE, "strike", D.spend(ME, FACE, mark(ME), 0.3)),
          foe(FOE, { band: true }),
        ],
        air: float(FOE, "Blocked", FLOAT_INFO),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { fade: 0.6 })] }),
    ],
    captions: [
      "Taken: three hooked teeth, each lit with a spark at its tip, the claws. The one attack-speed stance that can be lost to the foe, so its teeth are the sharpest.",
      "Worn, hitting: the claws stay. A hit is the renderer's swing and float; nothing of the stance's draws on a hit.",
      "A miss or a block: the spend, the claws thrown forward. A plain swing's miss ends it in a `cause: weapon` message, so it needs `endedBySwing`; an attack skill's miss ends it in the skill's, read by `spentBy`.",
      "Run out with no miss: the plain fade.",
    ],
  });
}

// 10 Berserker Stance ----------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => D.teeth(c, FACE, { kind: "heavy" });
  rows.push({
    name: "Berserker Stance (10e, 10 s): for 12.8 s you attack 33% faster and gain adrenaline faster. It ends when you use a skill.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({ actors: [warrior(ME, FOE, "strike", mark(ME)), foe(FOE)] }),
      scene({
        actors: [warrior(ME, FOE, "strike", D.spend(ME, FACE, mark(ME), 0.3)), foe(FOE)],
        air: D.edge(ME, FOE) + D.bite(FOE, ME),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { fade: 0.6 })] }),
    ],
    captions: [
      "Taken: three heavy teeth, iron-dark with a steel rim: the teeth turned to iron, the stance that saves its swings up for a skill.",
      "Worn, swinging: the heavy teeth hold. The faster adrenaline is cut, as Battle Rage's.",
      "A skill used: the spend, from `spentBy`, under the skill's own look (here an attack skill's blow). Any skill ends it, so every use spends it.",
      "Run out: the fade.",
    ],
  });
}

// 11 Dwarven Battle Stance -----------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => D.teeth(c, FACE, { kind: "block", elite: true });
  rows.push({
    name: "Dwarven Battle Stance (elite, 5e, 20 s): for 9.8 s, with a hammer: +40 armor, you attack 33% faster, and your hammer attack skills interrupt.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({ actors: [warrior(ME, FOE, "strike", mark(ME)), foe(FOE)] }),
      scene({
        actors: [warrior(ME, FOE, "strike", mark(ME)), swinging(FOE, ME)],
        air: D.edge(ME, FOE) + D.bite(FOE, ME) + D.parry(FOE, ME),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)] }),
    ],
    captions: [
      "Taken: three square teeth, hammer heads, the middle one gold-haired for the elite. Square because it is the hammer's stance; the point is a blade's.",
      "Worn, swinging: the heads hold. The armor has no look of ours: it is in the smaller red floats.",
      "A hammer attack skill's hit: board A's parry at the foe's hand, from the stance's own message (`skillId` warrior.dwarven-battle-stance, the interrupt). The skill's blow plays under it.",
      "Worn without a hammer: the same mark, because the frame has no weapon for a status look to test; the stance does nothing then, and the board says so rather than faking a tell.",
    ],
  });
}

// 12 Burst of Aggression -------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => D.teeth(c, FACE, { kind: "short" });
  rows.push({
    name: "Burst of Aggression (5e, 12 s): for 8.4 s you attack 33% faster. When it ends you lose all adrenaline.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({ actors: [warrior(ME, FOE, "strike", mark(ME)), foe(FOE)] }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { fade: 0.6 })] }),
      scene({
        actors: [warrior(ME, FOE, "rest", D.teeth(ME, FACE, { kind: "claw" })), foe(FOE)],
        air: taken(ME),
      }),
    ],
    captions: [
      "Taken: three short stub teeth, the brief stance. Short because it is the short one: the shortest teeth for the shortest burst.",
      "Worn, swinging: the stubs hold.",
      "Run out: the plain fade. The adrenaline it takes is cut: the loss sends no event at all, so the end has nothing to show for it.",
      "Replaced by another stance (here Tiger): the stubs go, the claws are taken in the same frame. No event marks the swap.",
    ],
  });
}

// 13 Primal Rage ---------------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c, v = RUN, moving = true) =>
    D.stride(c, v, { elite: true, moving }) + D.teeth(c, FACE, { elite: true }) + D.nicks(c, FACE);
  rows.push({
    name: "Primal Rage (elite, 5e, 4 s): for 7.4 s you move 33% faster and attack 33% faster, and take double damage.",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME, FACE, false)), foe(FOE)],
        air: taken(ME),
      }),
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME), { moving: RUN })] }),
      scene({
        Z: 2.6,
        actors: [
          warrior(
            [110, 124],
            [200, 88],
            "strike",
            D2.stride([110, 124], RUN, { elite: true }) +
              D2.teeth([110, 124], dir([110, 124], [200, 88]), { elite: true }) +
              D2.nicks([110, 124], dir([110, 124], [200, 88])),
            { moving: RUN },
            D2,
          ),
        ],
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME, FACE, false)), { fade: 0.6 })] }),
    ],
    captions: [
      "Taken: every mark at once, the stride behind, the teeth in front and the nicks at the flanks, all elite. Frenzy and a speed stance in one, and it looks like the two put together.",
      "Worn on the move: the stride stands out along `moving`, the teeth stay toward `facing`. The two are read apart by place, so a Primal Rage running past its foe still shows both.",
      "Close-up, 2.6x: three marks on one band, none crossing another. The band's top stays bare. This is the busiest any body on this board gets.",
      "Run out: the fade, everything together.",
    ],
  });
}

// 14 Defy Pain -----------------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => D.plate(c);
  rows.push({
    name: "Defy Pain (elite, 5 adrenaline): for 20 s you have +258 maximum health and +20 armor.",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", mark(ME), { wide: true }), foe(FOE)],
        air: taken(ME),
      }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", mark(ME), { wide: true, health: 0.9 }),
          swinging(FOE, ME),
        ],
        air: float(ME, "-18"),
      }),
      scene({
        Z: 2.6,
        actors: [
          warrior(
            [120, 124],
            [210, 88],
            "rest",
            D2.plate([120, 124]),
            { enchanted: true, hexed: true },
            D2,
          ),
        ],
      }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { fade: 0.6 })] }),
    ],
    captions: [
      "Taken: the plate, four iron plates on the band, gold-haired for the elite. The health is the renderer's bar, which holds its width and fills to the new maximum; nothing of ours draws a number.",
      "Struck while worn: the armor is a smaller red float. The plate is the warning before the blow: hitting this one is slow work.",
      "Close-up, 2.6x, with the brass ring (r+2.5..r+4) and the hex halo: the plates reach r+3.8 and sit under the brass, which stays whole over them. The bar and the halo are clear.",
      "Run out: the fade. The maximum drops back and the bar shows it; that is the renderer's.",
    ],
  });
}

// 15 Warrior's Endurance -------------------------------------------------------------
{
  const mark = (/** @type {Pt} */ c) => D.bead(c, FACE);
  rows.push({
    name: "Warrior's Endurance (elite, 5e, 30 s): for 29 s, each melee hit gives you 3 Energy, while you have under 22.",
    beats: [
      scene({ actors: [warrior(ME, FOE, "rest", mark(ME)), foe(FOE)], air: taken(ME) }),
      scene({
        actors: [warrior(ME, FOE, "strike", mark(ME)), foe(FOE)],
        air: D.glint(ME, FOE),
      }),
      scene({ actors: [warrior(ME, FOE, "strike", mark(ME)), foe(FOE)] }),
      scene({ actors: [warrior(ME, FOE, "rest", fading(mark(ME)), { fade: 0.6 })] }),
    ],
    captions: [
      "Taken: the bead, a blue diamond in a steel collar on the band's front, past the weapon hand, gold-haired. Blue is the client's Energy colour: this stance is about Energy, nothing else.",
      "A hit while worn: board A's glint at the hand, the two motes into the chest. It is the trigger's own message (`skillId` warrior.warriors-endurance, an `energy-gain` on the Warrior), so the glint is real data, not a guess at a hit.",
      "A hit at 22 Energy or more: no gain, so no message and no glint; the swing alone. The glint going quiet is the read that the well is full.",
      "Run out: the fade, 29 s on.",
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
const HEADS = ["taken", "worn", "the payoff or the end", "the other case"];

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

/** The kit on a floor: the stride on the move, Frenzy's teeth and nicks, the plate, the bead. */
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
      warrior(a, add(a, FACE, 60), "rest", D.stride(a, RUN), { moving: RUN, bar: false }),
      warrior(b, add(b, FACE, 60), "rest", D.teeth(b, FACE) + D.nicks(b, FACE), { bar: false }),
      warrior(c, add(c, FACE, 60), "rest", D.plate(c), { bar: false }),
      warrior(d, add(d, FACE, 60), "rest", D.bead(d, FACE), { bar: false }),
    ],
  });
};

extraRow(
  rows.length,
  "Floors: the kit (the stride on the move, Frenzy's teeth and nicks, the plate, the bead) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: pale steel on pale stone is the family's risk, and the band itself all but vanishes here. The iron outline carries every mark; the plates and the nicks read best. The bead's blue holds.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the iron outline is the mark, the steel a fill. The spurs and the teeth read by their dark edges; the nicks' red is the warmest thing on the panel.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the steel and the lit edges carry everything; the iron plates sink a little and their steel rim draws them (the dark-decals rule, #5273 QA).`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the family's best floor again. The band and every mark on it are the brightest ring on the body; the drag's links need their steel rim here, and have it.`,
      HALL,
    ],
  ],
);

{
  // Apart from: four stances at game zoom, the three places and the Mesmer's charm at the top.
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
      warrior(p0, add(p0, FACE, 60), "rest", D1.stride(p0, RUN), { moving: RUN, bar: false }, D1),
      warrior(p1, add(p1, FACE, 60), "rest", D1.teeth(p1, FACE), { bar: false }, D1),
      warrior(p2, add(p2, FACE, 60), "rest", D1.plate(p2), { bar: false }, D1),
      { x: p3[0], y: p3[1], team: C.friend, band: true, bar: false, over: charm(p3) },
    ],
    air:
      text(p0[0] - 14, y + 36, "stride", 9, C.ink) +
      text(p1[0] - 12, y + 36, "teeth", 9, C.ink) +
      text(p2[0] - 12, y + 36, "plate", 9, C.ink) +
      text(p3[0] - 16, y + 36, "Mesmer", 9, C.ink),
  });

  const c = /** @type {Pt} */ ([110, 120]);
  const stack = scene({
    Z: 2.6,
    actors: [
      warrior(
        c,
        add(c, FACE, 90),
        "rest",
        D2.teeth(c, FACE) + D2.nicks(c, FACE),
        { enchanted: true, hexed: true },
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
      warrior(
        f0,
        e0,
        "rest",
        D1.stride(f0, dir(f0, e0)) + D1.charge(f0, dir(f0, e0), "bull"),
        { moving: dir(f0, e0) },
        D1,
      ),
      warrior(f1, e1, "strike", D1.teeth(f1, dir(f1, e1)) + D1.nicks(f1, dir(f1, e1)), {}, D1),
      { x: f2[0], y: f2[1], team: C.friend },
      warrior(f3, e3, "rest", D1.plate(f3), {}, D1),
      foe(e0),
      foe(e1),
      foe(e2, { enchanted: true }),
      foe(e3, { band: true }),
    ],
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
        D1.stride(q0, FACE, { moving: false }),
        { bar: false },
        D1,
      ),
      warrior(q1, add(q1, FACE, 60), "rest", D1.teeth(q1, FACE), { bar: false }, D1),
      warrior(
        q2,
        add(q2, FACE, 60),
        "rest",
        D1.spend(q2, FACE, D1.teeth(q2, FACE, { kind: "claw" }), 0),
        { bar: false },
        D1,
      ),
    ],
    air:
      text(q0[0] - 24, 150, "the stride", 9, C.ink) +
      text(q1[0] - 22, 150, "the teeth", 9, C.ink) +
      text(q2[0] - 24, 150, "the spend", 9, C.ink),
  });

  extraRow(rows.length + 1, "Reads apart, the stack, the 4v4 at game zoom, and reduced motion", [
    [
      apart,
      "Apart at 1 px/unit: the stride behind, the teeth in front, the plate all round, and a Mesmer's charm at the band's top. Four places on one band, so a foe reads which kind of stance without reading the skill.",
      STUDY,
    ],
    [
      stack,
      "The stack, 2.6x: Frenzy worn under the brass ring and the hex halo. The teeth reach r+6.6 and cross the brass once, which stays whole over them; the nicks are under it. Nothing of ours reaches r+8: the bar and the halo are clear.",
      STUDY,
    ],
    [
      crowd,
      "The 4v4 at 1 px/unit: Bull's Charge running in, Frenzy at a foe, Defy Pain holding, and a foe in a stance of its own (the bare band). The stride and the plate read at a glance; the teeth are small but are the only thing at a body's front.",
      STUDY,
    ],
    [
      stills,
      "Reduced motion: the marks are stills already. The stride still stands out or folds, as that is a state (`moving`), not a motion; the taking ring is cut, and the spend is one frame, the spark at the band's front, held 300 ms.",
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
    "#5273 Warrior slice, Strength board B: the stances. A mark in the stance band, and its place says what the stance does",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the close-ups 2.6x, the reads-apart row at 1 px/unit. Numbers are the catalog's at rank 12 (catalog/warrior.ts). Floats are the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} (every mark) · edge ${STEEL.edge} (the lit edges) · iron ${STEEL.iron} (every outline, the plate, the drag) · iron dark ${STEEL.ironDark} (Berserker's teeth) · wound ${STEEL.wound} (the nicks) · energy ${STEEL.energy} (the bead)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `pale steel ${STEEL.stance} is the renderer's stance band (r+1.25) and streaks · brass ${STEEL.enchantBrass} its enchantment ring · gold ${STEEL.eliteGold} the elite's hairline · spark ${STEEL.spark} the claws' tips and the spend`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · the band r+0.5..r+2 · the stride from r+2.5 back · the teeth to r+6.6 · the plate r-0.2..r+3.8 · the charge r+7.6..r+11, below the weapon hand · the bead r+1.85, 3.2 u`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-stances-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
