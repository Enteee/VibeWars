// The Steel wild study board: Ranger slice of #5273, Wilderness Survival board
// G, the stances and the self skills: Natural Stride, Serpent's Quickness,
// Storm Chaser, Melandru's Resilience, Dryder's Defenses, Storm's Embrace,
// Troll Unguent, Scavenger's Focus, and Archer's Signet, the ninth. It extends
// boards A to F (the point, the smear, the strike, the pin, the arrow that
// changes, the land that pays, the worn fletch, the vane on the band) with the
// one idea the nine share: THE RANGER WEATHERS THE WILD. Row 0 is the bark
// language, then a row of four per skill (the take, the worn, the other read,
// the end or the payoff), the floors, and the reads-apart row with the stack,
// the twins and the reduced-motion stills. The shapes live in
// `steel-wild-vocab.mjs`; `node scripts/assets/5273-steel-wild-study.mjs`
// writes docs/art/5273-steel-wild-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts and statuses/ranger.ts at rank 12:
//   natural-stride         5e 0s  12s   6.6 s; move x1.33; block 50% all; ends when the bearer gains a hex or an enchantment
//   serpents-quickness     5e 0s  45s  27 s; recharge 33% faster (no event); a foe's damage below 50% Health removes it (own message)
//   storm-chaser          10e 0s  20s  17.6 s; move x1.25; a foe's elemental packet: +4 Energy (own message, energy-gain)
//   melandrus-resilience E 5e 0s  15s  17.6 s; +4 Health and +1 Energy pips per condition and hex (no event)
//   dryders-defenses       5e 0s  60s   9.8 s; block 75% all; +54.8 armour vs elemental (no event)
//   storms-embrace         5e 0s  30s  10 s; move x1.25; renews on elemental damage taken (no event: endsAt moves)
//   troll-unguent          5e 3s  10s  13 s; regeneration, an enchantment, 9 pips (no event)
//   scavengers-focus     E 5e 0s  12s  10 s; skill-effect; a hit on a foe with a condition: +10.2 Energy (own message)
//   archers-signet       E  - 1s  12s  19.4 s; skill-effect; bow conditions last x2.5 (no event)
import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelWildVocab } from "./steel-wild-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelWildVocab(S);
const D1 = steelWildVocab(1); // game zoom
const { BODY, STEEL, ARROW, WILD, TRAIN, HALL, WET_SAND, HEAVENLY, dir, rot, add, u } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_ENERGY = "#79c0ff";
const HEX = "#b07cff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, band?: boolean, moving?: Pt, bar?: boolean, cast?: number, health?: number,
 *   fade?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: the renderer's
 * speed streaks under it, the body, the band, the brass ring, over-body
 * marks, then the bar and cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelWildVocab(Z);
  const r = BODY * Z;
  let s = "";
  if (o.band && o.moving) s += V.streaks([x, y], o.moving);
  s += o.under ?? "";
  s += body(x, y, Z, o.team, BODY);
  if (o.band) s += V.band([x, y]);
  if (o.enchanted) s += V.enchantRing([x, y]);
  s += o.over ?? "";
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
 * The Ranger at `c` facing `t`, bow posed. `stance` is a board G stance
 * whose mark sits on the band, `footwork` a board F one, for the reads
 * apart; `moving` the way it runs; `wild` the board G tokens worn that are
 * not stances (Troll Unguent puts the brass ring there); `worn` a board E
 * preparation at the quiver slot; `markA` the mark's alpha; `noMark` the
 * band alone.
 * @param {Pt} c @param {Pt} t
 * @param {{ draw?: number, stance?: string, footwork?: string, moving?: Pt, wild?: string[], worn?: string, markA?: number, noMark?: boolean } & Partial<Actor>} [o]
 */
const ranger = (c, t, o = {}, V = D) => {
  const { draw = 0, stance, footwork, moving, wild = [], worn, markA, noMark = false, ...more } = o;
  const v = moving ?? dir(c, t);
  let over = V.bow(c, t, draw);
  if (worn !== undefined) over += V.TOKEN[worn]?.(c, t) ?? "";
  for (const id of wild) over += V.WORN[id]?.(c, dir(c, t)) ?? "";
  if (stance !== undefined && !noMark) {
    over += V.MARK[stance]?.(c, v, moving !== undefined, markA) ?? "";
  }
  if (footwork !== undefined) over += V.FOOTWORK[footwork]?.(c, v, moving !== undefined) ?? "";
  return /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    band: stance !== undefined || footwork !== undefined,
    enchanted: wild.includes("troll-unguent") || undefined,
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
/** A foe caster at `t`: a dim spark at its hand, aimed at `c`, for the elemental and hex hits. @param {Pt} t @param {Pt} c */
const caster = (t, c, fill = STEEL.energy, /** @type {Partial<Actor>} */ more = {}) => {
  const h = add(t, dir(t, c), u(BODY + 3));
  return foe(t, { ...more, over: (more.over ?? "") + D.star(h, u(2.6), fill, 0.7) });
};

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

/** A condition's cue on a foe, for context only: a dark-red drip under the body (Bleeding is the renderer's). @param {Pt} t */
const bleeding = (t) => {
  const p = add(t, [0, 1], u(BODY + 1));
  return D.star(p, u(1.6), STEEL.wound, 0.85, 4);
};

// ---- positions ---------------------------------------------------------------------

const ME = /** @type {Pt} */ ([84, 128]);
const FOE = /** @type {Pt} */ ([204, 112]);
const FACE = dir(ME, FOE);
/** The way a runner goes: across and down, so the runner shows behind on the left. */
const RUN = /** @type {Pt} */ (rot(FACE, 0.5));

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The take: the ring leaving the band as the mark lands, the foe waiting. @param {string} id */
const take = (id, /** @type {Partial<Parameters<typeof ranger>[2]>} */ o = {}) =>
  scene({ actors: [ranger(ME, FOE, { stance: id, ...o }), foe(FOE)], air: D.taken(ME, 0.5) });

/** The worn, standing: the Ranger in `id` ("" for none), bow at rest, the foe waiting. @param {string} id */
const worn = (
  id,
  /** @type {Partial<Parameters<typeof ranger>[2]>} */ o = {},
  /** @type {Partial<Actor>} */ foeMore = {},
  air = "",
) =>
  scene({
    actors: [ranger(ME, FOE, { stance: id === "" ? undefined : id, ...o }), foe(FOE, foeMore)],
    air,
  });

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
  "The take: a 0 s cast, no bar. The band and the mark appear at once with board F's pale ring leaving the band, 150 ms from startedAt. ";

// 0 The Ranger weathers the wild -----------------------------------------------------------
{
  const cL = /** @type {Pt} */ ([80, 128]),
    cR = /** @type {Pt} */ ([186, 128]);
  rows.push({
    name: "The Ranger weathers the wild: bark and weather lying ALONG the band, where board F's green vanes stand off it. Front: block. Back: speed",
    beats: [
      scene({
        actors: [
          ranger(cL, add(cL, FACE, 60), { stance: "natural-stride", bar: false }),
          ranger(cR, add(cR, FACE, 60), { stance: "dryders-defenses", bar: false }),
        ],
        air:
          ctext(cL[0], 206, "the hedge: three thorns", 8) +
          ctext(cR[0], 206, "doubled: five thorns", 8),
      }),
      scene({
        actors: [
          ranger(cL, add(cL, FACE, 60), { stance: "natural-stride", moving: RUN, bar: false }),
          ranger(cR, add(cR, FACE, 60), { stance: "storm-chaser", bar: false }),
        ],
        air: ctext(cL[0], 206, "the runner, moving", 8) + ctext(cR[0], 206, "coiled, standing", 8),
      }),
      scene({
        actors: [
          ranger(cL, add(cL, FACE, 60), { stance: "serpents-quickness", bar: false }),
          ranger(cR, add(cR, FACE, 60), { stance: "melandrus-resilience", bar: false }),
        ],
        air: ctext(cL[0], 206, "the serpent", 8) + ctext(cR[0], 206, "the roots, gold", 8),
      }),
      scene({
        actors: [
          ranger(cL, add(cL, FACE, 60), { footwork: "escape", moving: RUN, bar: false }),
          ranger(cR, add(cR, FACE, 60), { stance: "natural-stride", moving: RUN, bar: false }),
        ],
        air:
          ctext(cL[0], 206, "board F: vanes stand off", 8) +
          ctext(cR[0], 206, "board G: bark lies along", 8),
      }),
    ],
    captions: [
      "The hedge, along the band's front toward facing: a bark arc with thorns standing off it, the attack turned. Three thorns on one arc is Natural Stride's 50% guard; five on a doubled arc is Dryder's Defenses' 75%. Bark #7a5634, edged dark, the thorns lit.",
      "The runner, off the band's back: the speed. Moving, a bark tendril trails 4 u along moving in one slow S with a curl at its tip; standing, it lies coiled on the band behind facing. Both key on the frame's moving, nothing on the 1.33 or the 1.25.",
      "The serpent, an olive snake along the off-hand flank, head to the front with a gold eye: Serpent's Quickness. The roots, three bark roots under the band down toward the floor, gold-tipped: Melandru's Resilience, the elite, facing nowhere.",
      "Beside board F (#5519): the same band, streaks and ring. Board F's vanes are green feathers standing off the band; board G's bark and weather curve with it. A mark that lies along the band is never a vane, at 1 px/u, by colour and by silhouette.",
    ],
  });
}

// 1 Natural Stride ---------------------------------------------------------------------------
{
  const hexer = /** @type {Pt} */ ([200, 70]);
  const witherFoe = scene({
    actors: [
      ranger(ME, FOE, {
        stance: "natural-stride",
        noMark: true,
        over: D.wither(ME, D.MARK["natural-stride"]?.(ME, FACE, false) ?? "", 0.5),
      }),
      caster(hexer, ME, HEX),
      foe(FOE),
    ],
    air: float(ME, "hexed", HEX),
  });
  rows.push({
    name: "Natural Stride: 33% faster, block 50% of all, ends when the Ranger gains a hex or an enchantment. The hedge and the runner; it withers",
    beats: [
      take("natural-stride"),
      running("natural-stride"),
      scene({
        actors: [ranger(ME, FOE, { stance: "natural-stride" }), archer(FOE, ME)],
        air:
          guardBeat(ME, FOE) + D.arrow(add(ME, FACE, u(BODY + 9)), dir(FOE, ME), { plain: true }),
      }),
      witherFoe,
    ],
    captions: [
      TAKE_CAP + "The three-thorn hedge and the coiled runner land together.",
      "Moving: the hedge still at the front, the runner trailing behind along moving over the renderer's streaks. Escape's shape class (block all and speed), in bark not vanes: an arc with thorns and a tendril, against a fan and a wake.",
      "A block: the renderer's guard beat on the Ranger, the pale flare and the float. The hedge holds still: attack-blocked carries only targetId, and the block could be another status's. The stance block tell is cut, as board F decided.",
      "A foe's hex lands: the end beat, spentBy that skill. The wither: hedge and runner drop to the floor, curling, 250 ms. Not board F's shed: the Ranger did nothing. One break for hex and enchantment alike; run out, replaced or stripped: the fade.",
    ],
  });
}

// 2 Serpent's Quickness ----------------------------------------------------------------------
{
  const mel = /** @type {Pt} */ ([150, 112]);
  const brk = scene({
    actors: [
      ranger(ME, mel, {
        stance: "serpents-quickness",
        noMark: true,
        health: 0.42,
        over:
          D.fading(D.MARK["serpents-quickness"]?.(ME, dir(ME, mel), false) ?? "") +
          D.snap(ME, dir(ME, mel), 0.45),
      }),
      swinging(mel, ME),
    ],
    air: float(ME, "-24"),
  });
  const bleed = scene({
    actors: [ranger(ME, FOE, { stance: "serpents-quickness", health: 0.4 }), foe(FOE)],
    air: ctext(ME[0], 200, "below half by Bleeding: still worn", 8),
  });
  rows.push({
    name: "Serpent's Quickness: skills recharge 33% faster; a foe's hit below half Health breaks it. The serpent; the snap is its own message",
    beats: [take("serpents-quickness"), worn("serpents-quickness"), brk, bleed],
    captions: [
      TAKE_CAP + "The serpent lands along the off-hand flank, head to the front.",
      "Worn: the olive serpent lying along the band's off-hand flank, waving across it, head toward facing with a gold eye. It says 'quick', and nothing about the 33%: the recharge cut is an amount and is never drawn, standing or moving.",
      "The break: a foe's hit below half. Its own message, one status-removed on the Ranger (removalHits, removedIds). The snap: the serpent in two halves, turned apart, a lit star at the break, with the plain fade.",
      "Below half by Bleeding or a sacrifice: nothing yet. The server reads the 50% only when a foe's damage lands, so the serpent stays whole until that message. The client never reads the health bar for it: no look before the status-removed.",
    ],
  });
}

// 3 Storm Chaser -----------------------------------------------------------------------------
{
  const ele = /** @type {Pt} */ ([204, 96]);
  const feed = scene({
    actors: [ranger(ME, ele, { stance: "storm-chaser", moving: RUN }), caster(ele, ME)],
    air: D.catchOf(ME, RUN, true, 0.4) + float(ME, "-28") + float(ME, "+4", FLOAT_ENERGY, S, 12),
  });
  const full = scene({
    actors: [ranger(ME, ele, { stance: "storm-chaser", moving: RUN }), caster(ele, ME)],
    air: float(ME, "-28") + ctext(ME[0], 200, "full Energy: no energy-gain, nothing", 8),
  });
  rows.push({
    name: "Storm Chaser: 25% faster, +4 Energy for each elemental packet from a foe. The runner tipped with a fork; the catch is its own message",
    beats: [take("storm-chaser"), running("storm-chaser"), feed, full],
    captions: [
      TAKE_CAP + "The coiled runner lands behind, a storm-white fork at its tip.",
      "Moving: the runner trailing along moving, the fork at its tip pointing back along it, inside r+8, storm white edged Energy blue. The Ranger runs after the storm. The 1.25 is the catalog's; the runner says 'faster', the fork says 'storm'.",
      "The catch: its own message under ranger.storm-chaser with one energy-gain on the Ranger, which hits nobody, so it plays at the caster (energyOnly, frame.energy). A fork strikes the runner's tip, one Energy bead rises into the band, 250 ms. Never the 4.",
      "A Ranger at full Energy gains nothing: no energy-gain, no message, no catch. The foe's elemental hit itself is not ours to tell: the wire damage event carries no type. Burning's ticks are no packet. Only the message draws.",
    ],
  });
}

// 4 Melandru's Resilience --------------------------------------------------------------------
rows.push({
  name: "Melandru's Resilience (elite): +4 Health and +1 Energy pips for each condition and hex. The roots, gold-tipped; nothing counts",
  beats: [
    take("melandrus-resilience"),
    worn("melandrus-resilience"),
    worn(
      "melandrus-resilience",
      { health: 0.55, under: bleeding(ME) },
      {},
      float(ME, "hexed", HEX),
    ),
    runOut("melandrus-resilience"),
  ],
  captions: [
    TAKE_CAP +
      "The three roots reach down from the band, their tips gold: the elite rim moved to the mark.",
    "Worn: three bark roots from the band's bottom toward the floor, crooked, gold at the tips: rooted in the wild whatever it throws. Screen-down whatever the facing, so no facing lifts them toward the bar.",
    "Hexed and bleeding: the roots unchanged. The pips scale with the conditions and hexes worn, and they are amounts: nothing swells, counts or lights with the body's conditions or hexed. The condition cues and pips are the renderer's.",
    "Run out: the plain 300 ms fade of the roots with the band. Nothing ends Melandru's Resilience early but a new stance or a strip, and none of the three sends a message of its own.",
  ],
});

// 5 Dryder's Defenses ------------------------------------------------------------------------
{
  const cL = /** @type {Pt} */ ([76, 128]),
    cR = /** @type {Pt} */ ([180, 128]);
  rows.push({
    name: "Dryder's Defenses: block 75% of all, more armour against elemental. The doubled hedge, five thorns; no claim on the armour",
    beats: [
      take("dryders-defenses"),
      worn("dryders-defenses"),
      scene({
        actors: [
          ranger(ME, FOE, { stance: "dryders-defenses" }),
          swinging(add(ME, FACE, 2 * R + 4), ME),
        ],
        air: guardBeat(ME, FOE),
      }),
      scene({
        actors: [
          ranger(cL, add(cL, FACE, 60), { footwork: "lightning-reflexes", bar: false }),
          ranger(cR, add(cR, FACE, 60), { stance: "dryders-defenses", bar: false }),
        ],
        air:
          ctext(cL[0], 206, "Lightning Reflexes: the fan", 8) +
          ctext(cR[0], 206, "Dryder's: the hedge", 8),
      }),
    ],
    captions: [
      TAKE_CAP + "The doubled hedge lands at the band's front, five thorns on its outer arc.",
      "Worn: two bark arcs along the band's front, the outer one shorter, five thorns standing off it: the thickest guard on the board, against Natural Stride's single arc and three. The elemental armour is an amount and is not drawn.",
      "A block: the renderer's guard beat, the hedge still, for board F's reason: attack-blocked carries only targetId, so the hedge cannot know the block was its own. Cut, as for every stance block on boards F and G.",
      "Beside Lightning Reflexes, its shape class (75% all): five green vanes fanned out radially against five bark thorns on a doubled arc lying along the band. Same place, same job, apart by colour and by the arc.",
    ],
  });
}

// 6 Storm's Embrace --------------------------------------------------------------------------
{
  const ele = /** @type {Pt} */ ([204, 96]);
  const cL = /** @type {Pt} */ ([76, 128]),
    cR = /** @type {Pt} */ ([180, 128]);
  rows.push({
    name: "Storm's Embrace (no attribute): 25% faster, renewed by elemental damage taken. The cloud along the back and the runner; the renew is the take",
    beats: [
      take("storms-embrace"),
      running("storms-embrace"),
      scene({
        actors: [ranger(ME, ele, { stance: "storms-embrace" }), caster(ele, ME)],
        air: D.taken(ME, 0.35) + float(ME, "-28"),
      }),
      scene({
        actors: [
          ranger(cL, add(cL, FACE, 60), { stance: "storm-chaser", bar: false }),
          ranger(cR, add(cR, FACE, 60), { stance: "storms-embrace", bar: false }),
        ],
        air:
          ctext(cL[0], 206, "Storm Chaser: the fork", 8) +
          ctext(cR[0], 206, "Storm's Embrace: the cloud", 8),
      }),
    ],
    captions: [
      TAKE_CAP +
        "The storm-grey cloud wound along the band's back and the coiled runner land together.",
      "Moving: the cloud lies along the band's back, the runner trails out through it along moving. Embrace: the storm held close round the back, against Storm Chaser's fork chasing it out at the tip.",
      "The renew: no event. The server resets the time in place, so the frame's startedAt moves to now, and the take ring keyed on startedAt replays: the renew is the take again, as a recast is. No look on renewedAt and nothing read from damage events.",
      "The twins standing, both 1.25 and nothing else on the frame but a feed and a renew: apart by mark only. The fork at the coil's tip against the grey cloud along the back. Running, the cloud stays and the fork rides the runner's tip.",
    ],
  });
}

// 7 Troll Unguent ----------------------------------------------------------------------------
{
  const cast = scene({
    actors: [ranger(ME, FOE, { cast: 0.6, over: D.pot(ME, FOE, 0.6) }), foe(FOE)],
  });
  const stopped = scene({
    actors: [ranger(ME, FOE, {}), swinging(add(ME, FACE, 2 * R + 4), ME)],
    air: float(ME, "interrupted", FLOAT_INFO),
  });
  const strip = scene({
    actors: [
      ranger(ME, FOE, {
        enchanted: true,
        fade: undefined,
        over: D.fading(D.salve(ME, FACE)),
      }),
      foe(FOE),
    ],
  });
  rows.push({
    name: "Troll Unguent: a 3 s self cast, regeneration 13 s, an enchantment. The salve pot in the hand; three dabs on the brass ring",
    beats: [cast, worn("", { wild: ["troll-unguent"] }), stopped, strip],
    captions: [
      "The cast, 3 s, the take: the renderer's cast bar and glow, and the cast hook's hand: a squat clay pot, the green salve rising to its lip over progress. A long self cast and an interrupt target; nothing at the feet.",
      "Worn: regeneration is an enchantment, so the renderer draws its brass ring at r+3.25 and no band. Ours: three dabs of salve on the brass at the bow-hand side. The 9 pips are an amount and the renderer's.",
      "Stopped: the cast hook draws nothing for stopped, the pot simply gone with the bar. The interrupt's float and the foe's swing are the renderer's and the interrupter's board's.",
      "Run out or stripped (status-removed): the plain 300 ms fade of the salve with the brass. Under Natural Stride the Unguent's own enchantment breaks the stance: the wither, spentBy ranger.troll-unguent.",
    ],
  });
}

// 8 Scavenger's Focus ------------------------------------------------------------------------
{
  const hit = scene({
    actors: [ranger(ME, FOE, { wild: ["scavengers-focus"] }), foe(FOE, { under: bleeding(FOE) })],
    air:
      D.peck(ME, FACE, 0.5) +
      plainLand(FOE, ME) +
      float(FOE, "-22") +
      float(ME, "+10", FLOAT_ENERGY),
  });
  const clean = scene({
    actors: [ranger(ME, FOE, { wild: ["scavengers-focus"] }), foe(FOE)],
    air: plainLand(FOE, ME) + float(FOE, "-22") + ctext(FOE[0], 200, "no condition: nothing", 8),
  });
  rows.push({
    name: "Scavenger's Focus (elite): 10 s, a hit on a foe with a condition gives +10.2 Energy. The beak on the rim; the peck is its own message",
    beats: [
      scene({
        actors: [ranger(ME, FOE, { wild: ["scavengers-focus"] }), foe(FOE)],
        air: D.setRing(ME, 0.5),
      }),
      worn("", { wild: ["scavengers-focus"] }),
      hit,
      clean,
    ],
    captions: [
      "The take: a 0 s self skill, no bar, no band (a skill-effect). Board C's set: an iron ring closing onto the rim, 150 ms from startedAt, and the beak there.",
      "Worn: a hooked bone beak on the body's own rim (r-4.5..r-0.5), 0.2 rad off facing, gold-edged, the elite's; slid round to clear the rim's top, board C's rule. A hook on the rim, never a vane on the band.",
      "A hit on a bleeding foe: the rider's own message under ranger.scavengers-focus with one energy-gain on the Ranger, at the caster (energyOnly). The peck: the beak opens and two Energy beads are drawn in, 250 ms. Never the 10.2; the art never reads the foe's conditions.",
      "A hit on a clean foe, a miss, a block, a pet's hit, or the Ranger at full Energy: no energy-gain, no message, nothing of ours. Only the renderer's landing and float.",
    ],
  });
}

// 9 Archer's Signet --------------------------------------------------------------------------
{
  const cast = scene({
    actors: [ranger(ME, FOE, { cast: 0.6, over: D.sealCast(ME, FOE, 0.6) }), foe(FOE)],
  });
  const both = scene({
    actors: [ranger(ME, FOE, { wild: ["scavengers-focus", "archers-signet"] }), foe(FOE)],
    air: ctext(ME[0], 200, "the beak and the seal on one rim", 8),
  });
  rows.push({
    name: "Archer's Signet (elite, Expertise): a 1 s self cast, bow conditions last 2.5 times as long. The seal pressed in the hand, worn on the rim",
    beats: [
      cast,
      worn("", { wild: ["archers-signet"] }),
      both,
      scene({
        actors: [ranger(ME, FOE, { over: D.fading(D.seal(ME, FACE)) }), foe(FOE)],
      }),
    ],
    captions: [
      "The cast, 1 s, the take: the renderer's cast bar and glow, and the hand: an iron seal whose gold rim closes round over progress, the bow on its face at the end. Stopped draws nothing; the release fades in 0.15 s.",
      "Worn: a round gold seal with an iron face and a steel bow, on the body's rim at the off-hand side, slid off the rim's top. Not a stance, so no band and no vane. The longer conditions are an amount: no condition's endsAt is ever compared.",
      "With Scavenger's Focus: the hook at the front, the disc at the off-hand side, both inside the body's edge. Apart by shape and by place, and both clear of the band's marks (r+2 out) and of board E's fletch at the quiver slot.",
      "Run out, a strip: the plain 300 ms fade of the seal. Nothing ends Archer's Signet early, so it has no other end.",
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
  "the worn",
  "the other read",
  "the end, the payoff, or the case that draws nothing",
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

/** The kit on a floor: Natural Stride running with the salve and the beak, a Storm Chaser catch beside, Melandru's roots. */
const kitOn = () => {
  const rc = /** @type {Pt} */ ([66, 104]);
  const r2 = /** @type {Pt} */ ([176, 76]);
  const r3 = /** @type {Pt} */ ([170, 162]);
  const t = /** @type {Pt} */ ([236, 120]);
  const v = rot(dir(rc, t), -0.4);
  return scene({
    actors: [
      ranger(rc, t, {
        stance: "natural-stride",
        moving: v,
        wild: ["troll-unguent", "scavengers-focus"],
        bar: false,
      }),
      ranger(r2, t, {
        stance: "storm-chaser",
        bar: false,
        over: D.catchOf(r2, dir(r2, t), false, 0.4),
      }),
      ranger(r3, t, { stance: "melandrus-resilience", wild: ["archers-signet"], bar: false }),
    ],
  });
};

extraRow(
  rows.length,
  "Floors: the kit on heavenly ground, wet sand, the Training Ground and the hall",
  [
    [
      kitOn(),
      "Heavenly ground #e8dfc8, the risk for the band, not the marks: the bark is the darkest thing on the stone and reads first, edged darker still. The salve and the serpent's olive sit off the pale floor; the storm-white fork holds on its blue edge.",
      HEAVENLY,
    ],
    [
      kitOn(),
      "Wet sand #878472, the risk for the bark: brown on grey-brown. It holds on its dark edge and the lit thorns, and the pale band under it frames every arc. The cloud's grey is darker than the sand; the gold root tips and the seal show.",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass #353926: the bark is warmer and lighter than the grass and holds; the olive serpent is the one green on the board and holds on its dark edge and the band under it. The fork and the Energy beads glow.",
      TRAIN,
    ],
    [
      kitOn(),
      "The hall #3a3834: the band glows, the bark sits warm on pale steel, the cloud reads as a soft grey on the band's back, the gold tips and the seal show as gold. The bark's dark edge vanishes into the floor and is not needed here.",
      HALL,
    ],
  ],
);

{
  // the nine at game zoom on nine Rangers, a bare one and a board F Escape beside them
  const ids = /** @type {Array<[string, "stance" | "wild"]>} */ ([
    ["natural-stride", "stance"],
    ["serpents-quickness", "stance"],
    ["storm-chaser", "stance"],
    ["melandrus-resilience", "stance"],
    ["dryders-defenses", "stance"],
    ["storms-embrace", "stance"],
    ["troll-unguent", "wild"],
    ["scavengers-focus", "wild"],
    ["archers-signet", "wild"],
  ]);
  const labels = /** @type {Record<string, string>} */ ({
    "natural-stride": "Natural",
    "serpents-quickness": "Serpent's",
    "storm-chaser": "Chaser",
    "melandrus-resilience": "Melandru's",
    "dryders-defenses": "Dryder's",
    "storms-embrace": "Embrace",
    "troll-unguent": "Unguent",
    "scavengers-focus": "Scavenger's",
    "archers-signet": "Archer's",
  });
  const at = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([30 + (i % 5) * 47, 46 + Math.floor(i / 5) * 76]);
  const tgt = (/** @type {Pt} */ p) => /** @type {Pt} */ ([p[0] + 60, p[1] - 30]);
  const speed = new Set(["natural-stride", "storm-chaser", "storms-embrace"]);
  const esc = at(9);
  const apart = scene({
    Z: 1,
    actors: [
      ...ids.map(([id, kind], i) => {
        const p = at(i);
        return ranger(
          p,
          tgt(p),
          kind === "stance"
            ? {
                stance: id,
                bar: false,
                moving: speed.has(id) ? rot(dir(p, tgt(p)), 0.5) : undefined,
              }
            : { wild: [id], bar: false },
          D1,
        );
      }),
      ranger(
        esc,
        tgt(esc),
        { footwork: "escape", moving: rot(dir(esc, tgt(esc)), 0.5), bar: false },
        D1,
      ),
    ],
    air:
      ids.map(([id], i) => ctext(at(i)[0], at(i)[1] + 30, labels[id] ?? id, 8, C.inkDim)).join("") +
      ctext(esc[0], esc[1] + 30, "F: Escape", 8, C.inkDim) +
      ctext(125, 206, "nine at 1 px/u; the three movers running", 8, C.inkDim),
  });

  // the stack: a G stance, the salve on the brass, the beak and the seal on the rim, a board E fletch
  const sL = /** @type {Pt} */ ([76, 118]),
    sR = /** @type {Pt} */ ([180, 118]);
  const down = /** @type {Pt} */ ([0, 1]);
  const all = ["troll-unguent", "scavengers-focus", "archers-signet"];
  const stack = scene({
    actors: [
      ranger(sL, add(sL, down, 60), {
        stance: "storms-embrace",
        moving: down,
        worn: "read-the-wind",
        wild: all,
        bar: false,
      }),
      ranger(sR, add(sR, FACE, 60), {
        stance: "dryders-defenses",
        worn: "barbed-arrows",
        wild: all,
        bar: false,
      }),
    ],
    air:
      ctext(PW / 2, 198, "left, running down: runner and cloud under the slot", 8) +
      ctext(PW / 2, 209, "right: hedge in front, salve, beak, seal, fletch", 8),
  });

  // the twins close at 1 px/u: Storm Chaser and Storm's Embrace, Natural Stride and Escape
  const tw = /** @type {Array<[Pt, string, boolean, boolean]>} */ ([
    [[46, 80], "storm-chaser", false, false],
    [[106, 80], "storms-embrace", false, false],
    [[46, 160], "storm-chaser", true, false],
    [[106, 160], "storms-embrace", true, false],
    [[176, 80], "natural-stride", true, false],
    [[176, 160], "escape", true, true],
  ]);
  const twins1 = scene({
    Z: 1,
    actors: tw.map(([p, id, m, fw]) =>
      ranger(
        p,
        tgt(p),
        {
          ...(fw ? { footwork: id } : { stance: id }),
          bar: false,
          moving: m ? rot(dir(p, tgt(p)), 0.5) : undefined,
        },
        D1,
      ),
    ),
    air:
      ctext(46, 50, "Chaser", 8) +
      ctext(106, 50, "Embrace", 8) +
      ctext(176, 50, "Natural", 8) +
      ctext(176, 196, "F: Escape", 8) +
      ctext(76, 196, "standing / running", 8),
  });

  // reduced motion: the stills
  const stills = scene({
    actors: [
      ranger(ME, FOE, {
        stance: "natural-stride",
        noMark: true,
        over: D.wither(ME, D.MARK["natural-stride"]?.(ME, FACE, false) ?? "", 0.5),
      }),
      ranger(FOE, ME, {
        stance: "serpents-quickness",
        noMark: true,
        over: D.snap(FOE, dir(FOE, ME), 0.5),
      }),
    ],
  });

  extraRow(
    rows.length + 1,
    "Reads apart at game zoom, the stack (a stance, the brass, two rim tokens, a fletch), the twins, and reduced motion",
    [
      [
        apart,
        "The nine at 1 px/u beside board F's Escape. The bark marks curve with the band: hedge, hedge with runner, doubled hedge, serpent, roots, runner with fork, cloud with runner. The salve rides the brass; the beak and the seal sit inside the body's edge.",
        STUDY,
      ],
      [
        stack,
        "The stack: one stance, the brass with its salve, the beak and the seal on the rim, a board E fletch at the quiver slot. Running straight down, the runner and the cloud lie on the band's back, below the slot's fletch; the rim tokens sit under it all. No smear.",
        STUDY,
      ],
      [
        twins1,
        "Storm Chaser and Storm's Embrace at 1 px/u: the fork at the tip against the cloud along the back, standing and running. Natural Stride against Escape, both block-all and speed: bark arc and tendril against green fan and wake.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: no take ring and no set ring; the wither is one frame held 300 ms, the mark halfway down; the snap holds its two halves apart; the catch and the peck hold their beads mid-way. The runner keeps its two states: they key on moving.",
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
    "#5273 Ranger slice, board G: Wilderness Survival, the stances and the self skills. The Ranger weathers the wild",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the reads-apart row at 1 px/unit. Numbers: catalog/ranger.ts, rank 12. Band, brass, streaks, guard beat, cast bar, bow and floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `bark ${WILD.bark}, dark ${WILD.barkDark}, lit ${WILD.barkLit} (hedge, runner, roots) · serpent ${WILD.serpent}, dark ${WILD.serpentDark} · cloud ${WILD.cloud}, dark ${WILD.cloudDark} · fork ${WILD.bolt} on ${WILD.boltEdge}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `salve ${WILD.salve}, dark ${WILD.salveDark}, pot ${WILD.clay} · beak ${WILD.bone}, dark ${WILD.boneDark} · gold ${WILD.gold} (root tips, beak edge, seal) · kept, the renderer's: band ${STEEL.stance}, brass ${STEEL.enchantBrass}, Energy ${STEEL.energy}, fletch ${ARROW.fletch}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · band r+1.25, marks from r+2, lying along it · hedge 1.3 rad 3 thorns, doubled 2.2 rad 5 · runner 4 u, to r+6 · rim tokens r-4.5..r-0.5, top 0.5 rad free · take 150 ms · wither 1 to 6 u down, 250 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-wild-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
