// The Steel preparations study board: Ranger slice of #5273, Marksmanship,
// Expertise and Wilderness Survival board E, the preparations: Seeking
// Arrows, Read the Wind, Rapid Fire, Glass Arrows, Marksman's Wager, Expert
// Focus, Trapper's Focus, Barbed Arrows and Melandru's Arrows. It extends
// boards A to D (the point, the smear, the strike, the pin, the arrow that
// changes, the land that pays) with the one idea the nine share: THE RANGER
// IS PREPARED, NOT THE ARROW. Row 0 is the idea, then a row of four per
// skill (the take, the worn, the land, the end or the other case), then the
// floors, and the reads-apart row with the swap, a rider beside board D's
// land and the reduced-motion stills. The shapes live in
// `steel-preparation-vocab.mjs`;
// `node scripts/assets/5273-steel-preparations-study.mjs` writes
// docs/art/5273-steel-preparations-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts and statuses/ranger.ts at rank 12:
//   seeking-arrows      10e 2s  15s  11.8 s; unblockable; ends when the bearer misses (status-expired in the landing)
//   read-the-wind        5e 2s  12s  24 s; projectile speed x2 (folded into flightSeconds, no event)
//   rapid-fire           5e 2s  12s  21 s; attack duration x0.67 (the renderer's bow pose, no event)
//   glass-arrows      E  5e 2s  12s  30 s; +16 (no event); blocked: Bleeding 18 s (own message, applied)
//   marksmans-wager   E  5e 1s  24s  18 s; hit: +9 Energy; fail: -10 Energy (own message, nobody hit)
//   expert-focus        10e 2s  12s  24 s; bow skills cost 1.8 less (no event); attack skill hit: +8 (own message, damage)
//   trappers-focus    E  5e 2s  12s  31.2 s; traps not easily interrupted, +3 WS (no event)
//   barbed-arrows       10e 2s  12s  24 s; -40 armor while activating (skill-effect); hit: Bleeding 13 s (own message)
//   melandrus-arrows  E  5e 2s  12s  18 s; hit: Bleeding 21 s, +24 if enchanted (own message, damage >= 1)
import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelPreparationVocab } from "./steel-preparation-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelPreparationVocab(S);
const D1 = steelPreparationVocab(1); // game zoom
const { BODY, STEEL, ARROW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, u } = D;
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
 *   enchanted?: boolean, stance?: boolean, bar?: boolean, cast?: number, health?: number,
 *   fade?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body, over-body marks, then rings, bar and cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelPreparationVocab(Z);
  const r = BODY * Z;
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

/**
 * The Ranger at `c` facing `t`, bow posed: `draw` 1 is the full draw, 0 the
 * bow at rest or released. `worn` is the preparation id whose token sits at
 * the quiver slot; `take` is a cast at `k` of the way, the spark at the bow
 * hand. `point` is board A's skill tell on the nocked arrow.
 * @param {Pt} c @param {Pt} t
 * @param {{ draw?: number, worn?: string, take?: [string, number], point?: number, elite?: boolean } & Partial<Actor>} [o]
 */
const ranger = (c, t, o = {}, V = D) => {
  const { draw = 0, worn, take, point = 0, elite = false, ...more } = o;
  let over = V.bow(c, t, draw);
  if (draw > 0 && point > 0) over += V.point(c, t, draw, point, elite);
  if (worn !== undefined) over += V.TOKEN[worn]?.(c, t) ?? "";
  if (take !== undefined) over += V.takeOf(take[0], c, t, take[1]);
  return /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    ...more,
    over: (more.over ?? "") + over,
  });
};
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });

/** A label centred on `x`, by the string's rough width. @param {number} x @param {number} y @param {string} s */
const ctext = (x, y, s, size = 9, fill = C.inkDim) =>
  text(x - s.length * size * 0.29, y, s, size, fill);
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S, lift = 0) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - (24 + lift) * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/**
 * The renderer's own landing for a plain bow shot: the gold attack star at
 * the entry, nothing of ours. Board A keeps it under every signature.
 * @param {Pt} t @param {Pt} c
 */
const plainLand = (t, c, V = D) => V.star(V.entryOf(t, c), V.u(4.2), STEEL.gold, 0.95);

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([44, 152]);
const FOE = /** @type {Pt} */ ([204, 92]);
/** The arrow mid-flight, `k` of the way. */
const mid = (k = 0.55, t = FOE) => D.flightAt(CASTER, t, k);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The take: the Ranger mid-cast at `k`, the foe waiting. @param {string} id */
const take = (id, k = 0.85, /** @type {Partial<Parameters<typeof ranger>[2]>} */ o = {}) =>
  scene({ actors: [ranger(CASTER, FOE, { take: [id, k], cast: k, ...o }), foe(FOE)] });

/** The worn: the Ranger wearing `id`, bow at rest, the foe waiting. @param {string} id */
const worn = (
  id,
  /** @type {Partial<Parameters<typeof ranger>[2]>} */ o = {},
  /** @type {Partial<Actor>} */ foeMore = {},
  air = "",
) => scene({ actors: [ranger(CASTER, FOE, { worn: id, ...o }), foe(FOE, foeMore)], air });

/**
 * A land: the Ranger wearing `id` with the bow released, `art` at the foe,
 * the float over it.
 * @param {string | undefined} id @param {string} art
 * @param {{ dmg?: string | null, air?: string, foe?: Partial<Actor>, caster?: Partial<Parameters<typeof ranger>[2]>, ground?: string }} [o]
 */
const landed = (id, art, o = {}) =>
  scene({
    ground: o.ground,
    actors: [
      ranger(CASTER, FOE, { worn: id, draw: 0, ...(o.caster ?? {}) }),
      foe(FOE, o.foe ?? {}),
    ],
    air: art + (o.air ?? "") + (o.dmg === null ? "" : float(FOE, o.dmg ?? "-24")),
  });

/** The plain arrow in flight: the renderer's sprite, no smear. @param {number} k */
const plainFlight = (k = 0.55, /** @type {string | undefined} */ id) =>
  scene({
    actors: [ranger(CASTER, FOE, { worn: id, draw: 0 }), foe(FOE)],
    air: D.arrow(mid(k), dir(CASTER, FOE), { plain: true }),
  });

const TAKE_CAP =
  "The take: board B's readied spark at the bow hand, the skill's token lit in its heart over the last third: ";
const NO_RING =
  "Worn: the fletch at the quiver slot. No preparation ring exists (body-rings.ts), so this is the only world tell";

// 0 The Ranger is prepared, not the arrow -----------------------------------------------
{
  const idea1 = take("barbed-arrows", 0.85);
  const idea2 = worn("barbed-arrows", { draw: 1 });
  const idea3 = landed(
    "barbed-arrows",
    plainLand(FOE, CASTER) + D.hooks(FOE, CASTER) + D.dropCue(FOE),
  );
  const idea4 = plainFlight(0.55, "barbed-arrows");
  rows.push({
    name: "The idea: the Ranger is prepared, not the arrow. The take, the fletch, the rider's own land, nothing in the air",
    beats: [idea1, idea2, idea3, idea4],
    captions: [
      "The take is one spark for all nine: board B's readied spark at the bow hand, a self cast with no attack. Which preparation it is shows in the heart over the last third: the token that will sit at the quiver. Here Barbed Arrows' head.",
      "The worn mark is the fletch: a 9 u prepared arrow at the quiver slot, the back shoulder off the facing, head up on screen whatever the facing. The bow is the renderer's and carries nothing. There is no preparation ring to sit on.",
      "The rider lands as its own message under the preparation's id, in the same tick as the arrow's. The arrow's land stays the renderer's gold star; ours is beside it: the hooks at the entry, only with applied bleeding. The drops are the renderer's cue.",
      "Nothing in the air. WireProjectile carries no preparation, the status can end mid-flight, Barrage strips it at release, and the sim reads the Ranger's preparations at the land, not the release. The sprite stays plain; the fletch says prepared.",
    ],
  });
}

// 1 Seeking Arrows ---------------------------------------------------------------------
rows.push({
  name: "Seeking Arrows (10e, 2 s, 15 s): 11.8 s worn; arrows unblockable; ends when an arrow fails. The eye, and the snap.",
  beats: [
    take("seeking-arrows"),
    worn("seeking-arrows", { draw: 1 }, { stance: true }),
    landed("seeking-arrows", plainLand(FOE, CASTER), { foe: { stance: true }, dmg: "-20" }),
    scene({
      actors: [ranger(CASTER, FOE, { draw: 0, over: D.snap(CASTER, FOE, 0.45) }), foe(FOE)],
      air: float(FOE, "Miss", FLOAT_INFO),
    }),
  ],
  captions: [
    `${TAKE_CAP}the eye, a hollow steel ring for a head. Nothing in the take says unblockable; the spark says a preparation, the eye says this one.`,
    `${NO_RING}. The eye: a hollow ring where the head would be. A foe in a stance has nothing to show: unblockable means no block happens, and no block is no event (board A's finding).`,
    "The land: the renderer's gold star on the stanced foe, the float, nothing of ours. attacksUnblockable logs nothing; the hit is a plain hit. Only the fletch says why the stance did not help, and it has said so since the take.",
    "The end: the snap, the fletch broken in two at the slot, the halves tilting apart and falling 300 ms. OnBodyFrame.endedBySwing (a plain arrow failed) or spentBy naming an attack skill. Run out, stripped or swapped: the token just goes.",
  ],
});

// 2 Read the Wind ------------------------------------------------------------------------
rows.push({
  name: "Read the Wind (5e, 2 s, 12 s): 24 s worn; arrows fly twice as fast. The wind, and nothing that says fast.",
  beats: [
    take("read-the-wind"),
    worn("read-the-wind"),
    plainFlight(0.8, "read-the-wind"),
    scene({
      actors: [ranger(CASTER, FOE, { draw: 0 }), foe(FOE)],
      air:
        D.arrow(mid(0.5), D.rot(dir(CASTER, FOE), -0.2), { plain: true }) +
        D.arrow(mid(0.5), dir(CASTER, FOE), { plain: true }) +
        D.arrow(mid(0.5), D.rot(dir(CASTER, FOE), 0.2), { plain: true }),
    }),
  ],
  captions: [
    `${TAKE_CAP}the plain head with two wind lines trailing off the shaft. The lines are the token's, not the air's; nothing of ours moves yet.`,
    `${NO_RING}. The wind: a plain head and two steel lines trailing off the shaft, 5 u, the one token with anything behind it. A still; it does not stream.`,
    "The flight: the renderer's sprite, plain and simply further along. The x2 is folded into flightSeconds at release and nothing on the projectile says why. Telling a fast arrow from the bow's by its time would be a client heuristic: cut.",
    "The other case, Barrage or Volley: removesPreparations at release logs status-removed per preparation before the shots fly. The token is gone when the fan leaves; no beat of ours, as any strip. The fan is board C's.",
  ],
});

// 3 Rapid Fire -----------------------------------------------------------------------------
rows.push({
  name: "Rapid Fire (5e, 2 s, 12 s): 21 s worn; bow attacks 33% faster. The pair, and the pose that is not ours.",
  beats: [
    take("rapid-fire"),
    worn("rapid-fire"),
    landed("rapid-fire", plainLand(FOE, CASTER), { dmg: "-22" }),
    worn("rapid-fire", { draw: 0.5 }),
  ],
  captions: [
    `${TAKE_CAP}two plain fletches side by side. The pair is the one token that is two things, and it is two of the same thing: nothing of ours is faster.`,
    `${NO_RING}. The pair: two plain fletches 1.9 u apart at the slot, the second a little ahead. Two arrows ready, not two arrows flying: one arrow is ever in the air.`,
    "The land: the renderer's gold star and float. attackDurationMultiplier logs nothing and changes nothing on the hit. A plain arrow under Rapid Fire is the renderer's plain shot, landing more often. Nothing of ours.",
    "The other case: the faster swing. The bow pose is the renderer's (weapon-pose.ts); it draws and releases sooner and the fletch rides at the slot through it. Nothing of ours claims faster, on the bow or in the air.",
  ],
});

// 4 Glass Arrows -----------------------------------------------------------------------------
rows.push({
  name: "Glass Arrows, elite (5e, 2 s, 12 s): 30 s worn; +16 damage; a blocked arrow bleeds the blocker 18 s. The glass, and the shatter.",
  beats: [
    take("glass-arrows"),
    worn("glass-arrows"),
    landed("glass-arrows", plainLand(FOE, CASTER), { dmg: "-38" }),
    landed("glass-arrows", D.shatter(FOE, CASTER) + D.dropCue(FOE), {
      dmg: null,
      air: float(FOE, "Block", FLOAT_INFO),
    }),
  ],
  captions: [
    `${TAKE_CAP}the glass head, the edge white at half alpha over an Energy-blue hairline. The spark's rim is gold: board A's elite rim, on the take. The renderer's sigil is at the feet.`,
    `${NO_RING}. The glass: the fletch with a pane for a head, white at half alpha with a blue hairline and a glint, and the gold band every elite wears on the shaft.`,
    "The land, a hit: the renderer's gold star and float, nothing of ours. attackDamageDelta +16 has no event and no look; the hit is a plain hit that happens to be heavier. The float carries the number, as it should.",
    "The other case, a block: the renderer's guard beat and Block float on the arrow's own message, and the rider's own message under ranger.glass-arrows with applied bleeding on the blocker: the shatter, five glass shards off the guard point.",
  ],
});

// 5 Marksman's Wager ---------------------------------------------------------------------------
rows.push({
  name: "Marksman's Wager, elite (5e, 1 s, 24 s): 18 s worn; a hit gains 9 Energy, a failed hit loses 10. The wager, won or lost.",
  beats: [
    take("marksmans-wager", 0.9),
    worn("marksmans-wager"),
    landed("marksmans-wager", plainLand(FOE, CASTER) + D.wagerWon(CASTER, FOE), {
      dmg: "-22",
      air: float(CASTER, "+9", FLOAT_ENERGY),
    }),
    landed("marksmans-wager", D.wagerLost(CASTER, FOE, 0.6), {
      dmg: null,
      air: float(FOE, "Miss", FLOAT_INFO) + float(CASTER, "-10", FLOAT_ENERGY),
    }),
  ],
  captions: [
    "The take, 1 s: the same spark over half the time, gold-rimmed; in its heart the plain fletch with the wager's blue mote at the nock. The token is the only wager-shaped thing on the Ranger: the stake is Energy, so it is blue.",
    `${NO_RING}. The wager: a plain fletch with a blue mote at the nock, Steel's one blue, and the elite band. The mote is still; it does not pulse with anything.`,
    "Won: the rider's own message under ranger.marksmans-wager, an energy-gain on the Ranger, nobody hit. Board D's return at the grip: the blue star and two motes drawn in on the shot's line. energyOnly plays it at the caster. The float is the renderer's.",
    "Lost: energy-loss on the Ranger, nobody hit, casterLost on the frame. The return reversed: the star at the grip and two motes leaving up off the bow hand. playsAtCaster has no casterLost clause today: the one ask of this board, or the loss is cut.",
  ],
});

// 6 Expert Focus -----------------------------------------------------------------------------
rows.push({
  name: "Expert Focus (10e, 2 s, 12 s): 24 s worn; bow skills cost less; an attack skill's hit adds damage. The bracket, and the focus.",
  beats: [
    take("expert-focus"),
    worn("expert-focus"),
    landed("expert-focus", D.strike(FOE, CASTER) + D.focus(FOE, CASTER, 0.8), {
      dmg: "-36",
      ground: D.push(FOE, CASTER, 0.8),
    }),
    landed("expert-focus", plainLand(FOE, CASTER), { dmg: "-22" }),
  ],
  captions: [
    `${TAKE_CAP}the plain head inside a steel bracket pair, a sight. Nothing in the take says cheaper: the cost discount has no event, before or after.`,
    `${NO_RING}. The bracket: the plain fletch with two steel brackets round the head. The one token with a frame on it, and the frame is empty: it is the Ranger's eye, not a payoff.`,
    "The land, an attack skill's arrow: board A's strike and push from the skill's own message, and beside it the rider's own message under ranger.expert-focus with one damage: the focus, the bracket pair twice the size closing on the entry, 300 ms.",
    "The other case, a plain arrow: the renderer's gold star, nothing of ours. onAttackHit here is attack skills only; a plain shot under Expert Focus fires no rider and logs no message. The discount never shows anywhere.",
  ],
});

// 7 Trapper's Focus -----------------------------------------------------------------------------
rows.push({
  name: "Trapper's Focus, elite (5e, 2 s, 12 s): 31.2 s worn; traps are not easily interrupted, +3 Wilderness Survival. The stake.",
  beats: [
    take("trappers-focus"),
    worn("trappers-focus"),
    landed("trappers-focus", plainLand(FOE, CASTER), { dmg: "-22" }),
    scene({
      actors: [ranger(CASTER, FOE, { worn: "trappers-focus", cast: 0.6 }), foe(FOE)],
      air:
        D.star(D.grip(CASTER, FOE), u(5.5), STEEL.gold, 0.4) +
        D.star(D.grip(CASTER, FOE), u(2.5), STEEL.gold, 0.6),
    }),
  ],
  captions: [
    `${TAKE_CAP}the stake, no arrow at all. The one preparation that never touches an arrow gets the one token that is not one: an iron stake with a green knot and a trap's teeth.`,
    `${NO_RING}. The stake: an iron peg standing at the slot, a fletch-green knot at its head, two steel teeth at its foot, the elite band across. It says trapper, and it says nothing is on the arrows.`,
    "The land: the renderer's gold star, nothing of ours. Trapper's Focus has no onAttackHit, no onAttackBlocked, no trigger; an arrow under it is a plain arrow in every message. The stake is the whole look.",
    "The other case, laying a trap: the renderer's cast glow (a trap is not an attack) and the stake at the slot. The interrupt resistance and the +3 log nothing. Nothing of ours claims a trap; the traps are their own board. Open: whether this row moves there.",
  ],
});

// 8 Barbed Arrows -----------------------------------------------------------------------------
rows.push({
  name: "Barbed Arrows (10e, 2 s, 12 s): 24 s worn; -40 armor while activating; a hit bleeds 13 s. The barb, and the hooks.",
  beats: [
    take("barbed-arrows"),
    worn("barbed-arrows"),
    landed("barbed-arrows", plainLand(FOE, CASTER) + D.hooks(FOE, CASTER) + D.dropCue(FOE)),
    landed("barbed-arrows", D.drive(FOE, CASTER) + D.hooks(FOE, CASTER) + D.dropCue(FOE), {
      dmg: "-37",
      ground: D.push(FOE, CASTER, 0.8),
    }),
  ],
  captions: [
    `${TAKE_CAP}the barbed head, two back-swept barbs at its base. The -40 armor is a skill-effect worn for the 2 s, barbed-arrows-armor, and is an amount: cut. The take shows the barb, not the guard down.`,
    `${NO_RING}. The barb: the fletch with two back-swept barbs at the head's base, iron with a steel edge. It is the head that will leave the hooks, and nothing else about it is sharp.`,
    "The land, a plain arrow: the renderer's gold star, and beside it the rider's own message under ranger.barbed-arrows with applied bleeding: the hooks, two back-swept iron hooks standing out of the entry, lit tips. The drops are the renderer's bleeding cue.",
    "Under an attack skill, Determined Shot: board D's drive from the skill's message, the hooks from the rider's, the same tick, two looks that do not repaint each other. Not board A's barb: Pin Down's ticks sit on the shaft, at the legs.",
  ],
});

// 9 Melandru's Arrows ---------------------------------------------------------------------------
rows.push({
  name: "Melandru's Arrows, elite (5e, 2 s, 12 s): 18 s worn; a hit bleeds 21 s, +24 if the foe is enchanted. The leaf, and the leaf-fall.",
  beats: [
    take("melandrus-arrows"),
    worn("melandrus-arrows"),
    landed("melandrus-arrows", plainLand(FOE, CASTER) + D.hooks(FOE, CASTER) + D.dropCue(FOE)),
    landed(
      "melandrus-arrows",
      plainLand(FOE, CASTER) + D.hooks(FOE, CASTER) + D.leafFall(FOE, CASTER, 0.8) + D.dropCue(FOE),
      { foe: { enchanted: true }, dmg: "-24", air: float(FOE, "-22", FLOAT_HARM, S, 12) },
    ),
  ],
  captions: [
    `${TAKE_CAP}the barbed head with the vanes grown to two leaves, gold-rimmed spark. Melandru is the Ranger's goddess; the leaf is the family's green at a size the vanes never are.`,
    `${NO_RING}. The leaf: the barbed fletch with two fletch-green leaves for vanes and the elite band. The leaves are the token's; they do not fall until the rider finds an enchantment.`,
    "The land on a foe with no enchantment: the renderer's gold star, and the rider's own message with applied bleeding: the hooks and the renderer's drops, Barbed Arrows' land exactly. The leaf said Melandru's; the hooks say it bit.",
    "On an enchanted foe: the rider's message carries one damage as well. The leaf-fall, three leaves scattering off the entry up and away from the flight, 400 ms. damage >= 1 is the key, never the 24; the renderer's float carries the number.",
  ],
});

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["the take", "the worn", "the land", "the end, or the other case"];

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

/** The kit on a floor: a Ranger wearing the leaf, and the hooks, the shatter, the leaf-fall, the focus and the wager lost. */
const kitOn = () => {
  const rc = /** @type {Pt} */ ([48, 170]);
  const t1 = /** @type {Pt} */ ([66, 56]),
    t2 = /** @type {Pt} */ ([150, 50]),
    t3 = /** @type {Pt} */ ([214, 108]),
    t4 = /** @type {Pt} */ ([150, 176]);
  return scene({
    actors: [
      foe(t1, { bar: false }),
      foe(t2, { bar: false }),
      foe(t3, { bar: false, enchanted: true }),
      foe(t4, { bar: false }),
      ranger(rc, t3, { worn: "melandrus-arrows", bar: false }),
    ],
    air:
      D.focus(t1, rc, 1) +
      D.shatter(t2, rc) +
      D.hooks(t3, rc) +
      D.leafFall(t3, rc, 0.8) +
      D.hooks(t4, rc) +
      D.wagerLost(rc, t3, 0.5),
  });
};

extraRow(
  rows.length,
  "Floors: the kit on heavenly ground, wet sand, the Training Ground and the hall",
  [
    [
      kitOn(),
      "Heavenly ground #e8dfc8, the risk: the glass pane nearly matches the stone, so the shatter holds on its blue hairlines; the hooks and the focus lean on their iron. The leaf-fall and the wager's blue read at once. The fletch's iron shaft carries the token.",
      HEAVENLY,
    ],
    [
      kitOn(),
      "Wet sand #878472: the steel faces share the sand's value, so every mark holds on its iron outline, as board A's. The glass gains, the white reading as glass should against a dull floor. The green and the blue are untouched.",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass #353926: the leaf and the leaf-fall are green on green and hold on their dark midrib and fletch-dark edge, as the vanes always have. The hooks, the focus and the shatter are bright here.",
      TRAIN,
    ],
    [
      kitOn(),
      "The hall #3a3834, the darkest floor, the family's best. The fletch at the slot reads from across the arena by its lit shaft and green vanes; the glass is brightest here, the hooks' lit tips carry them over the iron.",
      HALL,
    ],
  ],
);

{
  // the nine tokens at game zoom, on nine Rangers, with a bare one beside them
  const ids = Object.keys(D1.TOKEN);
  const grid = /** @type {Array<[Pt, string]>} */ ([]);
  const labels = /** @type {Record<string, string>} */ ({
    "seeking-arrows": "Seeking",
    "read-the-wind": "Read the Wind",
    "rapid-fire": "Rapid Fire",
    "glass-arrows": "Glass",
    "marksmans-wager": "Wager",
    "expert-focus": "Expert",
    "trappers-focus": "Trapper's",
    "barbed-arrows": "Barbed",
    "melandrus-arrows": "Melandru's",
  });
  ids.forEach((id, i) => {
    grid.push([[36 + (i % 5) * 46, 52 + Math.floor(i / 5) * 76], id]);
  });
  const bare = /** @type {Pt} */ ([36 + 4 * 46, 52 + 76]);
  const tgt = (/** @type {Pt} */ p) => /** @type {Pt} */ ([p[0] + 60, p[1] - 30]);
  const apart = scene({
    Z: 1,
    actors: [
      ...grid.map(([p, id]) => ranger(p, tgt(p), { worn: id, bar: false }, D1)),
      ranger(bare, tgt(bare), { bar: false }, D1),
    ],
    air:
      grid.map(([p, id]) => ctext(p[0], p[1] + 30, labels[id] ?? id, 8, C.inkDim)).join("") +
      ctext(bare[0], bare[1] + 30, "none", 8, C.inkDim) +
      ctext(125, 206, "nine tokens at 1 px/u; the plain bow wears none", 8, C.inkDim),
  });

  // the swap: wearing Seeking Arrows, casting Read the Wind
  const swap = scene({
    actors: [
      ranger(CASTER, FOE, { worn: "seeking-arrows", take: ["read-the-wind", 0.9], cast: 0.9 }),
      foe(FOE),
    ],
  });

  // a rider beside board D's land: Melandru's under Keen Arrow's critical
  const beside = landed(
    "melandrus-arrows",
    D.land(FOE, CASTER) +
      D.glint(FOE, CASTER) +
      D.hooks(FOE, CASTER) +
      D.leafFall(FOE, CASTER, 0.8) +
      D.dropCue(FOE),
    {
      foe: { enchanted: true, stance: true },
      dmg: "-58!",
      ground: D.push(FOE, CASTER, 0.8),
      air: float(FOE, "-24", FLOAT_HARM, S, 12),
    },
  );

  // reduced motion: the stills
  const stills = scene({
    actors: [
      ranger(CASTER, FOE, {
        draw: 0,
        over: D.snap(CASTER, FOE, 0.5) + D.wagerLost(CASTER, FOE, 0.5),
      }),
      foe(FOE, { enchanted: true }),
    ],
    air: D.shatter(FOE, CASTER, 1) + D.focus(FOE, CASTER, 1) + D.leafFall(FOE, CASTER, 0.8),
  });

  extraRow(
    rows.length + 1,
    "Reads apart at game zoom, the swap (one preparation at a time), a rider beside board D's land, and reduced motion",
    [
      [
        apart,
        "The nine at 1 px/u beside a bare Ranger. The slot is the same on all; the token differs in silhouette, not detail: a ring, trailing lines, a pair, a pane, a mote, a frame, a peg, barbs, leaves. Four wear the gold band. The bow is never touched.",
        STUDY,
      ],
      [
        swap,
        "The swap: preparation is an exclusive category, one worn at a time. Casting Read the Wind over Seeking Arrows: the eye still at the slot through the take, gone as the wind arrives. No snap: the end is the swap's, not an arrow's.",
        STUDY,
      ],
      [
        beside,
        "Three messages, one tick: Keen Arrow's critical (board D's glint on board A's strike and push), and the rider under ranger.melandrus-arrows (the hooks, the leaf-fall). The renderer's rings, star, drops and floats under all of it. Nothing repaints anything.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: one frame held 300 ms, no travel of ours. The snap's halves hang apart; the shatter and the leaf-fall stand at full reach; the focus is closed; the wager's motes stand off the hand. The fletch is a still already. Nothing shakes.",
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
    "#5273 Ranger slice, Marksmanship, Expertise and Wilderness Survival board E: the preparations. The Ranger is prepared, not the arrow",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the reads-apart row at 1 px/unit. Numbers: catalog/ranger.ts at rank 12. Floats, rings, the sprite, the gold star, the sigil, the bleeding cue: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `edge ${STEEL.edge} (the spark, the glass pane at 0.55, lit tips) · steel ${STEEL.steel} (heads, brackets, the wind) · iron ${STEEL.iron} (shafts, hooks, outlines) · fletch ${ARROW.fletch} (vanes, leaves, the knot)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `energy ${STEEL.energy} (the wager, the glass hairline) · gold ${STEEL.eliteGold} (the elite band, the take's rim) · ${STEEL.gold} the renderer's attack star, kept · ${ARROW.drop} the renderer's bleeding cue, kept`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · slot 0.55 r back, 6 u up · fletch 9 u, head 3.2 u, band 3.6 u · spark 3 to 7 u, heart at 0.6 · hooks 5 u out · shatter 5 shards 3 to 4.5 u · focus gap 6.5 to 4 u · leaves 3 to 4 u · snap falls 4 u`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-preparations-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
