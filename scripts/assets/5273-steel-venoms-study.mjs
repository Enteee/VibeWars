// The Steel venoms study board: Ranger slice of #5273, Wilderness Survival
// board H, poison, fire and gas: Poison Arrow, Incendiary Arrows, Apply
// Poison, Kindle Arrows, Ignite Arrows, Choking Gas, Poison Tip Signet and
// Antidote Signet. It extends boards A to G (the point, the smear, the
// strike, the pin, the arrow that changes, the land that pays, the worn
// fletch and its spark take, the vane on the band, the bark along it, the
// rim tokens) with the one idea the eight share: THE RANGER'S ARROWS CARRY
// SOMETHING. Row 0 is the venom language, then a row of four per skill (the
// flight or the take, the land or the worn, the other read, the end, the
// payoff or the case that draws nothing), the floors, and the reads-apart
// row with the stack, the twins and the reduced-motion stills. The shapes
// live in `steel-venom-vocab.mjs`; `node scripts/assets/5273-steel-venoms-study.mjs`
// writes docs/art/5273-steel-venoms-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts and statuses/ranger.ts at rank 12:
//   poison-arrow        E  5e 0s   1s  bow attack; poison 17 s on the foe (apply-status in its own message)
//   incendiary-arrows   E  5e 0s   5s  bow attack; area 81 round the target, 3 foes; burning 3 s on each (apply-status)
//   apply-poison          15e 2s  12s  preparation 24 s; onAttackHit any weapon: poison 13 s (rider, own message)
//   kindle-arrows          5e 2s  12s  preparation 24 s; bow blows deal fire (no event); onAttackHit bow: 20 fire (rider)
//   ignite-arrows         10e 2s  12s  preparation 24 s; onAttackHit bow: 15 fire on the foe and every adjacent foe (rider)
//   choking-gas           15e 2s  24s  preparation 9.8 s; +6.6 bow damage (no event); onAttackHit bow: interrupt spells, foe and adjacent (rider)
//   poison-tip-signet      -  1s   6s  skill-effect 60 s, ends after 1 attack; onAttackHit any weapon: poison 14 s (rider)
//   antidote-signet        -  1s   4s  self: remove poison, disease, blind, one more condition (status-removed each)

import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { steelVenomVocab } from "./steel-venom-vocab.mjs";
import { steelVolleyVocab } from "./steel-volley-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelVenomVocab>} Vocab */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelVenomVocab(S);
const VOL = steelVolleyVocab(S); // board C's fan, Incendiary Arrows' flight
const D1 = steelVenomVocab(1); // game zoom
const { BODY, STEEL, ARROW, VENOM, TRAIN, HALL, WET_SAND, HEAVENLY, dir, rot, add, on, u } = D;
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
 * speed streaks under it, the body, the band, the brass ring, over-body
 * marks, then the bar and cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelVenomVocab(Z);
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
 * The Ranger at `c` facing `t`, bow posed. `stance` is a board G stance on
 * the band; `wild` the rim tokens and the salve (board G's and the bead);
 * `worn` a board E or H preparation at the quiver slot; `take` a board H
 * preparation's spark at `k` of its cast; `sword` poses a blade instead of
 * the bow, for Apply Poison's melee blow.
 * @param {Pt} c @param {Pt} t
 * @param {{ draw?: number, stance?: string, moving?: Pt, wild?: string[], worn?: string, take?: [string, number], sword?: boolean } & Partial<Actor>} [o]
 */
const ranger = (c, t, o = {}, V = D) => {
  const { draw = 0, stance, moving, wild = [], worn, take, sword = false, ...more } = o;
  const v = moving ?? dir(c, t);
  let over = sword ? V.weapon(c, t, "strike") : V.bow(c, t, draw);
  if (worn !== undefined) over += V.TOKEN[worn]?.(c, t) ?? "";
  for (const id of wild) over += V.WORN[id]?.(c, dir(c, t)) ?? "";
  if (stance !== undefined) over += V.MARK[stance]?.(c, v, moving !== undefined) ?? "";
  if (take !== undefined) over += V.takeOf(take[0], c, t, take[1]);
  return /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    band: stance !== undefined,
    enchanted: wild.includes("troll-unguent") || undefined,
    moving,
    ...more,
    over: over + (more.over ?? ""),
  });
};
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe caster at `t`: a dim spark at its near hand, aimed at `c`, mid-spell. @param {Pt} t @param {Pt} c */
const caster = (t, c, /** @type {Partial<Actor>} */ more = {}, /** @type {Vocab} */ V = D) => {
  const h = V.nearHand(t, c);
  return foe(t, { ...more, over: (more.over ?? "") + V.star(h, V.u(2.6), STEEL.energy, 0.7) });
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
    float(t, "blocked", FLOAT_INFO, V.u(1))
  );
};

/** The renderer's own landing for a plain bow shot: the gold attack star at the entry. @param {Pt} t @param {Pt} c */
const plainLand = (t, c, V = D) => V.star(V.entryOf(t, c), V.u(4.2), STEEL.gold, 0.95);

/** The renderer's poisoned cue, for context only: two venom bubbles rising off the disc's upper rim. @param {Pt} t */
const bubbleCue = (t, V = D, phase = 0.4) => {
  let s = "";
  [-Math.PI / 2 - 1, -Math.PI / 2 + 1].forEach((a, i) => {
    const k = (phase + i * 0.5) % 1;
    const p = add(on(t, V.u(BODY), a), [0, -1], V.u(4 * k));
    s += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(V.u(0.75 + 0.75 * k))}" fill="none" stroke="${VENOM.venom}" stroke-width="${f(V.u(0.6))}"/>`;
  });
  return s;
};

/** The shot in the air between the Ranger and the foe, `k` of the way, board A's arrow. @param {Pt} c @param {Pt} t */
const inFlight = (
  c,
  t,
  k = 0.55,
  /** @type {{ elite?: boolean, plain?: boolean }} */ o = {},
  V = D,
) => {
  const p = V.flightAt(c, t, k);
  const d = dir(c, t);
  return o.plain ? V.arrow(p, d, { plain: true }) : V.shot(p, d, { elite: o.elite });
};

// ---- positions ---------------------------------------------------------------------

const ME = /** @type {Pt} */ ([84, 128]);
const FOE = /** @type {Pt} */ ([204, 112]);
const FACE = dir(ME, FOE);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** A preparation's take: the spark at the grip with the head lit, 0.8 of the 2 s cast, the cast bar over. @param {string} id */
const take = (id) => scene({ actors: [ranger(ME, FOE, { cast: 0.8, take: [id, 0.8] }), foe(FOE)] });

/** The worn: the Ranger with `id` at the quiver slot, bow at rest, the foe waiting. @param {string} id */
const worn = (id, /** @type {Partial<Parameters<typeof ranger>[2]>} */ o = {}, air = "") =>
  scene({ actors: [ranger(ME, FOE, { worn: id, ...o }), foe(FOE)], air });

/** A rider's land on a plain shot: the Ranger with `id` worn, the arrow just landed, the renderer's gold star and our mark `mark` on the foe. @param {string} id @param {string} mark */
const landed = (id, mark, /** @type {Partial<Actor>} */ foeMore = {}, air = "") =>
  scene({
    actors: [
      ranger(ME, FOE, { worn: id, draw: 0.1 }),
      foe(FOE, { ...foeMore, over: plainLand(FOE, ME) + mark + (foeMore.over ?? "") }),
    ],
    air,
  });

const TAKE_CAP =
  "The take: a 2 s cast, board E's spark at the grip over the renderer's cast bar and glow, the head lit in its heart over the last third: ";
const WORN_CAP = "Worn: board E's fletch at the quiver slot, head up and right on screen, with ";
const FADE_CAP =
  " The end is board E's plain 300 ms fade; only the next preparation or a Barrage or Volley release ends it early.";

// 0 The Ranger's arrows carry something -----------------------------------------------------
{
  const sh = /** @type {Pt} */ ([34, 128]);
  const f1 = /** @type {Pt} */ ([116, 66]),
    f2 = /** @type {Pt} */ ([196, 110]),
    f3 = /** @type {Pt} */ ([150, 172]);
  const venoms = scene({
    actors: [
      ranger(sh, f2, { bar: false, draw: 0.1 }),
      foe(f1, { bar: false, over: D.strike(f1, sh) + D.burst(f1, sh, 0.6) }),
      foe(f2, { bar: false, over: plainLand(f2, sh) + D.smear(f2, sh, 0.7) }),
      foe(f3, { bar: false, over: plainLand(f3, sh) + D.tip(f3, sh) }),
    ],
    air:
      ctext(f1[0] + 34, f1[1] + 4, "the burst", 8) +
      ctext(f2[0] + 8, f2[1] + 34, "the smear", 8) +
      ctext(f3[0] + 38, f3[1] + 4, "the tip", 8),
  });
  const fires = scene({
    actors: [
      ranger(sh, f2, { bar: false, draw: 0.1 }),
      foe(f1, { bar: false, over: D.strike(f1, sh) + D.embers(f1, sh, 0.5) }),
      foe(f2, { bar: false, over: plainLand(f2, sh) + D.kindle(f2, sh, 0.6) }),
      foe(f3, { bar: false, over: plainLand(f3, sh) + D.burstRing(f3, sh, 0.6) }),
    ],
    air:
      ctext(f1[0] + 36, f1[1] + 4, "the embers", 8) +
      ctext(f2[0] + 8, f2[1] + 34, "the kindle", 8) +
      ctext(f3[0] + 44, f3[1] + 4, "the burst ring", 8),
  });
  const gasAndCleanse = scene({
    actors: [
      ranger(/** @type {Pt} */ ([70, 128]), /** @type {Pt} */ ([180, 104]), {
        bar: false,
        over: D.cleanse([70, 128], 0.5),
      }),
      caster([180, 104], [70, 128], {
        bar: false,
        over: plainLand([180, 104], [70, 128]) + D.gas([180, 104], [70, 128], 0.5),
      }),
    ],
    air:
      ctext(70, 176, "the cleanse, on the Ranger", 8) +
      ctext(180, 152, "the gas, at the near hand", 8),
  });
  const heads = scene({
    actors: ["apply-poison", "kindle-arrows", "ignite-arrows", "choking-gas"].map((id, i) =>
      ranger([42 + i * 56, 118], [42 + i * 56 + 60, 88], { worn: id, bar: false }),
    ),
    air:
      ctext(42, 168, "dipped", 8) +
      ctext(98, 168, "kindled", 8) +
      ctext(154, 168, "ember", 8) +
      ctext(210, 168, "gassed", 8) +
      ctext(PW / 2, 200, "the four heads at the quiver slot", 8),
  });
  rows.push({
    name: "The Ranger's arrows carry something: board A's arrow and strike kept whole, a thing put ON them in the colour of the condition it becomes",
    beats: [venoms, fires, gasAndCleanse, heads],
    captions: [
      "The venom, the renderer's bubble green #b4d62c: three shapes for three poisons, apart by message only. The burst: drops thrown back along the flight, gold-ringed (Poison Arrow). The smear: one streak down to a drip (Apply Poison). The tip: a bead in an iron collar (Poison Tip Signet).",
      "The ember, the renderer's flame #ffa657: embers drifting up off every foe an arrow of the fan lit, no ring (Incendiary Arrows); the kindle, one upright tongue (Kindle Arrows); the burst ring thrown out with six embers (Ignite Arrows). Burning Arrow's brand stays on the shaft.",
      "The gas, a grey-green puff #a8c4b4 at the foe's near hand, the hand that cast: Choking Gas. Soft, no shaft; board B's pin is steel and sharp. The cleanse, a pale wipe down the Ranger's own body shedding steel flecks: Antidote Signet. One cleanse, whatever it took.",
      "Worn, the four preparations are board E's fletch with a thing on the head: a venom drop off the tip (dipped), a tongue off the tip (kindled), four embers round it (ember), a puff behind it (gassed). Board E changed the head's steel; board H puts a colour on it.",
    ],
  });
}

// 1 Poison Arrow --------------------------------------------------------------------------
{
  const after = scene({
    actors: [
      ranger(ME, FOE, {}),
      foe(FOE, {
        over: `<g opacity="0.5">${D.stuck(D.entryOf(FOE, ME), FACE)}</g>` + bubbleCue(FOE),
      }),
    ],
  });
  const blocked = scene({
    actors: [ranger(ME, FOE, { draw: 0.1 }), foe(FOE)],
    air:
      guardBeat(FOE, ME) + D.arrow(add(FOE, dir(FOE, ME), u(BODY + 7)), rot(FACE, 1.3), { a: 0.7 }),
  });
  rows.push({
    name: "Poison Arrow (elite): a bow attack, the foe poisoned 17 s. Board A's elite arrow; the burst on the land; the bubbles are the renderer's",
    beats: [
      scene({
        actors: [ranger(ME, FOE, { draw: 0.1 }), foe(FOE)],
        air: inFlight(ME, FOE, 0.5, { elite: true }),
      }),
      scene({
        actors: [
          ranger(ME, FOE, { draw: 0.1 }),
          foe(FOE, { over: D.strike(FOE, ME) + D.burst(FOE, ME, 0.6) }),
        ],
        air: float(FOE, "-31"),
      }),
      after,
      blocked,
    ],
    captions: [
      "In flight: board A's elite arrow (WireProjectile.attackSkillId, the gold hairline on the smear). Nothing in flight claims poison: the arrow carries nothing the wire does not, and the poison is the land's own message.",
      "The land, its own message with damage and applied poison: board A's strike (the renderer's gold star, the sparks, the shaft standing) and the burst, three venom drops thrown back along the flight from the entry, the elite's gold ring at it, 500 ms.",
      "After: the shaft's half second runs out and the renderer's poisoned cue takes over, two bubbles rising off the disc's upper rim in the burst's own green. The hand-over is the colour. The 17 s is an amount: never read, never drawn.",
      "Blocked, missed or dodged: no message with applied, so no burst. The renderer's guard beat and board A's arrow glancing off are the whole look. A foe already poisoned still gets status-applied: the burst is the message's claim, not a new poison.",
    ],
  });
}

// 2 Incendiary Arrows -----------------------------------------------------------------------
{
  const n1 = /** @type {Pt} */ ([212, 174]),
    n2 = /** @type {Pt} */ ([164, 54]);
  const three = [FOE, n1, n2];
  const fan = scene({
    actors: [
      ranger(ME, FOE, { draw: 0.1 }),
      foe(FOE),
      foe(n1, { bar: false }),
      foe(n2, { bar: false }),
    ],
    air:
      VOL.fan(ME, three, 0.5, true) +
      ctext(PW / 2, 208, "board C's fan: one arrow per foe, gold on each", 8),
  });
  const lands = scene({
    actors: [
      ranger(ME, FOE, { bar: false, draw: 0.1 }),
      ...three.map((t, i) =>
        foe(t, { bar: i === 0, over: D.strike(t, ME) + D.embers(t, ME, 0.5) }),
      ),
    ],
    air:
      float(FOE, "-29") +
      float(n1, "-29") +
      float(n2, "-29") +
      ctext(PW / 2, 208, "three lands, three messages, none the primary", 8),
  });
  const bL = /** @type {Pt} */ ([80, 120]),
    bR = /** @type {Pt} */ ([186, 120]);
  const from = /** @type {Pt} */ ([-40, 160]);
  const twins = scene({
    actors: [
      foe(bL, { bar: false, over: D.strike(bL, from, { hot: true }) + D.brandFlames(bL, from) }),
      foe(bR, { bar: false, over: D.strike(bR, from) + D.embers(bR, from, 0.5) }),
    ],
    air:
      ctext(bL[0], 190, "A: Burning Arrow, the brand", 8) +
      ctext(bR[0], 190, "H: Incendiary, the embers", 8),
  });
  rows.push({
    name: "Incendiary Arrows (elite): a bow attack, one arrow at the target and at up to two foes nearby, each set burning 3 s. Board C's fan; the embers on every land",
    beats: [
      fan,
      scene({
        actors: [
          ranger(ME, FOE, { draw: 0.1 }),
          foe(FOE, { over: D.strike(FOE, ME) + D.embers(FOE, ME, 0.5) }),
        ],
        air: float(FOE, "-29"),
      }),
      lands,
      twins,
    ],
    captions: [
      "In flight: board C's fan, one fanned smear per foe with the elite gold hairline, each a WireProjectile of its own with the same attackSkillId and launchedAt, as Barrage's. Up to three. Nothing in flight claims fire; beside Barrage the fan is the same and the land tells them.",
      "A land, its own message with one victim (damage, burned): board A's strike and the embers, four flame dots round the entry drifting up 500 ms. No ring: the landing entries carry no skill-used, so targeted is false on all and no arrow is the primary (board C's rule). No hot shaft: the brand is Burning Arrow's.",
      "The three lands: every foe an arrow hit gets the same strike and the same embers, each from its own message with its own at, no area. An arrow reached each of them, as Barrage's do; nothing here is fire spreading. Beside Ignite's splash, which never has a strike, the embers always sit on one.",
      "Beside board A's Burning Arrow, both burned from one bow: the brand is ON the shaft (its end hot, three tongues at the entry); the embers are OFF it, loose dots rising; and Incendiary is a fan of up to three where Burning Arrow is one shot. Never apart by burnSeconds.",
    ],
  });
}

// 3 Apply Poison -----------------------------------------------------------------------------
{
  const near = /** @type {Pt} */ ([132, 118]);
  const melee = scene({
    actors: [
      ranger(ME, near, { worn: "apply-poison", sword: true }),
      foe(near, {
        over: D.star(D.entryOf(near, ME), u(4.2), STEEL.gold, 0.95) + D.smear(near, ME, 0.7),
      }),
    ],
    air: float(near, "-24") + ctext(190, 200, "a sword's blow: the same smear", 8),
  });
  rows.push({
    name: "Apply Poison: a 2 s preparation, 24 s, every foe struck by any weapon is poisoned 13 s. The dipped head; the smear on the land",
    beats: [
      take("apply-poison"),
      worn("apply-poison"),
      landed("apply-poison", D.smear(FOE, ME, 0.7), {}, float(FOE, "-17")),
      melee,
    ],
    captions: [
      TAKE_CAP +
        "the dipped head, a venom drop hanging off the plain head's tip. Stopped draws nothing; the release fades the spark in 0.15 s.",
      WORN_CAP +
        "the dipped head. The 24 s and the 13 s are amounts: nothing on it counts down." +
        FADE_CAP,
      "The rider, its own message under ranger.apply-poison with applied poison: the smear, one venom streak running down from the entry to a drip, 500 ms, beside the renderer's gold star (a plain shot) or board A's strike (an attack skill). Then the bubbles.",
      "Any weapon (weapon undefined): a sword's blow fires the same rider and the same message. The smear sits at the entry the blow made and claims no arrow. A reapply on a poisoned foe still sends status-applied, so every hit is a smear.",
    ],
  });
}

// 4 Kindle Arrows -----------------------------------------------------------------------------
{
  const cut = scene({
    actors: [ranger(ME, FOE, { worn: "kindle-arrows", draw: 0.1 }), foe(FOE)],
    air:
      inFlight(ME, FOE, 0.5, { plain: true }) +
      ctext(150, 200, "the plain sprite: nothing is hot in flight", 8),
  });
  rows.push({
    name: "Kindle Arrows: a 2 s preparation, 24 s, the bow's blows deal fire and 20 more fire. The kindled head; one tongue on the land",
    beats: [
      take("kindle-arrows"),
      worn("kindle-arrows"),
      landed(
        "kindle-arrows",
        D.kindle(FOE, ME, 0.6),
        {},
        float(FOE, "-20", FLOAT_HARM, S, 0) + float(FOE, "-18", FLOAT_HARM, S, 11),
      ),
      cut,
    ],
    captions: [
      TAKE_CAP +
        "the kindled head, one flame tongue standing off the plain head's tip. Stopped draws nothing; the release fades the spark in 0.15 s.",
      WORN_CAP +
        "the kindled head. The blow's fire type is not on the wire: the fletch is the only tell." +
        FADE_CAP,
      "The rider, its own message under ranger.kindle-arrows with one damage on the struck foe: the kindle, one upright tongue at the entry over a soft glow, 400 ms, beside the renderer's star. Two floats, the blow's and the rider's; the 20 is never read.",
      "Cut: the arrow in flight is the renderer's plain sprite, and the blow's own fire type is not on the wire (the damage event has no type). No look claims a hot arrow before the rider's message says it landed. The fletch stays at the slot.",
    ],
  });
}

// 5 Ignite Arrows ------------------------------------------------------------------------------
{
  const me2 = /** @type {Pt} */ ([56, 128]),
    hit = /** @type {Pt} */ ([166, 116]),
    a1 = /** @type {Pt} */ ([212, 164]),
    a2 = /** @type {Pt} */ ([208, 62]);
  const splashed = scene({
    actors: [
      ranger(me2, hit, { worn: "ignite-arrows", draw: 0.1, bar: false }),
      foe(hit, { over: plainLand(hit, me2) + D.burstRing(hit, me2, 0.6) }),
      foe(a1, { bar: false, over: D.splash(a1, hit, 0.6) }),
      foe(a2, { bar: false, over: D.splash(a2, hit, 0.6) }),
    ],
    air: float(hit, "-15") + ctext(PW / 2, 208, "adjacent foes: the splash, three embers", 8),
  });
  const bL = /** @type {Pt} */ ([80, 120]),
    bR = /** @type {Pt} */ ([186, 120]);
  const from = /** @type {Pt} */ ([-40, 160]);
  const lone = scene({
    actors: [
      foe(bL, { bar: false, over: plainLand(bL, from) + D.kindle(bL, from, 0.6) }),
      foe(bR, { bar: false, over: plainLand(bR, from) + D.burstRing(bR, from, 0.6) }),
    ],
    air:
      ctext(bL[0], 190, "Kindle: one tongue, up", 8) + ctext(bR[0], 190, "Ignite: a ring, out", 8),
  });
  rows.push({
    name: "Ignite Arrows: a 2 s preparation, 24 s, the arrow explodes for 15 fire on the foe and every adjacent foe. The ember head; the burst ring",
    beats: [take("ignite-arrows"), worn("ignite-arrows"), splashed, lone],
    captions: [
      TAKE_CAP +
        "the ember head, four embers round the plain head, the arrow that will burst. Stopped draws nothing; the release fades the spark in 0.15 s.",
      WORN_CAP +
        "the ember head. Apart from board E's barb (steel hooks at the base) by colour: orange dots, never steel." +
        FADE_CAP,
      "The rider, its own message under ranger.ignite-arrows: damage on the struck foe and each adjacent foe. The struck foe gets the burst ring, a flame ring thrown out 3 to 8 u with six embers, 400 ms; each adjacent foe the splash, three embers rising. hitBounds: they lie past the struck body.",
      "On a lone foe the two fire riders come in messages under different skills and read apart by shape: Kindle's one tongue stands UP at the entry; Ignite's ring goes OUT from it. Neither reads the 20 or the 15.",
    ],
  });
}

// 6 Choking Gas ------------------------------------------------------------------------------
{
  const cutSpell = scene({
    actors: [
      ranger(ME, FOE, { worn: "choking-gas", draw: 0.1 }),
      caster(FOE, ME, { over: plainLand(FOE, ME) + D.gas(FOE, ME, 0.5) }),
    ],
    air: float(FOE, "interrupted", FLOAT_INFO),
  });
  const idle = scene({
    actors: [
      ranger(ME, FOE, { worn: "choking-gas", draw: 0.1 }),
      foe(FOE, { over: plainLand(FOE, ME) }),
    ],
    air: float(FOE, "-22") + ctext(150, 200, "not casting: the star alone", 8),
  });
  rows.push({
    name: "Choking Gas: a 2 s preparation, 9.8 s, the bow's blows interrupt a spell on the foe and every adjacent foe. The gassed head; the puff",
    beats: [take("choking-gas"), worn("choking-gas"), cutSpell, idle],
    captions: [
      TAKE_CAP +
        "the gassed head, a grey-green puff behind the plain head, the head showing through. Stopped draws nothing; the release fades the spark in 0.15 s.",
      WORN_CAP +
        "the gassed head. The +6.6 bow damage is an amount with no event: the fletch is the only tell." +
        FADE_CAP,
      "The rider, its own message under ranger.choking-gas with interrupted on each foe whose spell it cut: the gas, a puff at the foe's near hand (board B's pin place, the hand that cast), rising and thinning 500 ms. Soft, no shaft, no spark: not a pin. The renderer's float stays.",
      "A foe not casting a spell: the rider sends interrupt-missed, which makes no hit today, so nothing of ours draws: the star and the blow's float are the look. A guard beat plays only when a mantra paid Energy to hold it. Recommended cut; the tally is a developer card (see the doc).",
    ],
  });
}

// 7 Poison Tip Signet ---------------------------------------------------------------------------
{
  const castBead = scene({
    actors: [ranger(ME, FOE, { cast: 0.6, over: D.beadGather(ME, FOE, 0.6) }), foe(FOE)],
  });
  const wornAll = scene({
    actors: [
      ranger(ME, FOE, {
        wild: ["poison-tip-signet", "scavengers-focus", "archers-signet"],
        worn: "kindle-arrows",
      }),
      foe(FOE),
    ],
    air: ctext(PW / 2, 200, "bead, beak, seal and a fletch on one body", 8),
  });
  const release = scene({
    actors: [ranger(ME, FOE, { draw: 0.05, over: D.beadBreak(ME, FACE, 0.6) }), foe(FOE)],
    air: inFlight(ME, FOE, 0.45, { plain: true }),
  });
  rows.push({
    name: "Poison Tip Signet: a 1 s self cast, 60 s, the next attack also poisons 14 s. The bead: gathered, worn on the rim, broken off at the release; the tip on the land",
    beats: [castBead, wornAll, release, landed("", D.tip(FOE, ME), {}, float(FOE, "-18"))],
    captions: [
      "The cast, 1 s, the take: the renderer's cast bar and glow, and at the grip, where the arrowhead sits, a venom bead swelling from a speck while an iron collar closes onto it from r+4 over progress. Stopped draws nothing; the release fades it in 0.15 s.",
      "Worn: the bead, a venom bead in an iron collar on the body's rim at the bow hand's side (0.9 rad off facing, slid off the rim's top), board C's place. A skill-effect: no band. It clears the beak at the front, the seal at the off-hand side and the quiver slot behind.",
      "The end, at the release of the next attack, hit or miss (status-expired in the shot's cause: weapon message, endedBySwing; or in an attack skill's message, spentBy): the bead broken off the rim along facing with two flecks, 250 ms. The arrow flies plain: nothing bridges.",
      "The payoff, later, when the arrow lands: the rider's own message under ranger.poison-tip-signet with applied poison: the tip, one venom bead in an iron collar at the entry, 500 ms, beside the star. A miss or block is the end only. A recast refreshes it: the gather replays.",
    ],
  });
}

// 8 Antidote Signet ----------------------------------------------------------------------------
{
  const castPhial = scene({
    actors: [ranger(ME, FOE, { cast: 0.6, over: D.phial(ME, FOE, 0.6) + bubbleCue(ME) }), foe(FOE)],
  });
  const cleansed = scene({
    actors: [ranger(ME, FOE, { over: D.cleanse(ME, 0.5) }), foe(FOE)],
  });
  const pressOnly = scene({
    actors: [ranger(ME, FOE, { over: D.phial(ME, FOE, 0) }), foe(FOE)],
    air: ctext(PW / 2, 200, "nothing worn: the empty phial, no wipe", 8),
  });
  const three = scene({
    actors: [
      ranger(ME, FOE, { wild: ["poison-tip-signet"], worn: "apply-poison", draw: 0.1 }),
      foe(FOE, {
        over: D.strike(FOE, ME) + D.burst(FOE, ME, 0.6) + D.smear(FOE, ME, 0.7) + D.tip(FOE, ME),
      }),
    ],
    air: float(FOE, "-31") + ctext(150, 200, "three messages, one tick: burst, smear, tip", 8),
  });
  rows.push({
    name: "Antidote Signet (no attribute): a 1 s self cast, removes poison, disease, blind and one more condition. The phial in the hand; one cleanse",
    beats: [castPhial, cleansed, pressOnly, three],
    captions: [
      "The cast, 1 s, the take: the renderer's cast bar and glow, and in the hand an iron-outlined phial filling pale from the bottom over progress. The bubbles are the renderer's poisoned cue on the Ranger. Stopped draws nothing.",
      "The cleanse, its own message on the Ranger (onCaster) with removedIds non-empty, through removalHits: a pale steel wipe sweeping down the body inside bounds, shedding three steel flecks each side, 250 ms. The flecks are plain steel: one cleanse whatever it took.",
      "Nothing worn: no status-removed, so the strike plays at the caster with every count 0 (playsAtCaster) and draws the press only, the emptied phial at the hand for the release's 0.15 s. No wipe, no flecks: nothing claims a cleanse.",
      "The stack on a foe: Poison Arrow under Apply Poison and Poison Tip Signet lands three messages on one tick, all applied poison. Apart by message, never by length: the burst back along the flight, the smear down, the tip at the entry. Stacked, no smear of marks.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 8; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "the flight, or the take",
  "the land, or the worn",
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

/** The kit on a floor: the Ranger with the ember head and the bead, a burst, a gas puff and embers on three foes, a cleanse beside. */
const kitOn = () => {
  const rc = /** @type {Pt} */ ([52, 120]);
  const t1 = /** @type {Pt} */ ([150, 64]);
  const t2 = /** @type {Pt} */ ([214, 118]);
  const t3 = /** @type {Pt} */ ([150, 176]);
  const r2 = /** @type {Pt} */ ([76, 184]);
  return scene({
    actors: [
      ranger(rc, t2, { worn: "ignite-arrows", wild: ["poison-tip-signet"], draw: 0.1, bar: false }),
      foe(t1, { bar: false, over: D.strike(t1, rc) + D.burst(t1, rc, 0.6) }),
      caster(t2, rc, { bar: false, over: plainLand(t2, rc) + D.gas(t2, rc, 0.5) }),
      foe(t3, { bar: false, over: plainLand(t3, rc) + D.burstRing(t3, rc, 0.6) }),
      ranger(r2, t2, { bar: false, over: D.cleanse(r2, 0.5) }),
    ],
  });
};

extraRow(
  rows.length,
  "Floors: the kit on heavenly ground, wet sand, the Training Ground and the hall",
  [
    [
      kitOn(),
      "Heavenly ground #e8dfc8, the risk for the cleanse and the gas: the pale wipe holds on the body, never on the floor, and its steel flecks sit grey on the stone; the puff's grey-green sits on its dark edge. The venom and the embers are the saturated things here and read first.",
      HEAVENLY,
    ],
    [
      kitOn(),
      "Wet sand #878472, the risk for the gas: grey-green on grey-brown. It holds on its dark edge and on the body it sits beside, never alone on the floor. The venom's dark edge and the embers' char halo keep both; the gold rings show.",
      WET_SAND,
    ],
    [
      kitOn(),
      "Training Ground grass #353926, the risk for the venom: green on green. The venom is the renderer's bubble green, lighter and yellower than any floor, and edged dark; it holds as the cue holds. Embers glow; the gas is the pale thing on the dark floor.",
      TRAIN,
    ],
    [
      kitOn(),
      "The hall #3a3834: everything holds; the embers and the venom glow, the gas reads as a soft pale puff, the wipe is the brightest stroke on the board for a quarter second. The dark edges vanish into the floor and are not needed here.",
      HALL,
    ],
  ],
);

{
  // the eight at game zoom: four heads on four Rangers beside board E's barb, the bead beside the beak and the seal, the marks on six foes
  const heads = ["apply-poison", "kindle-arrows", "ignite-arrows", "choking-gas", "barbed-arrows"];
  const labels = /** @type {Record<string, string>} */ ({
    "apply-poison": "dipped",
    "kindle-arrows": "kindled",
    "ignite-arrows": "ember",
    "choking-gas": "gassed",
    "barbed-arrows": "E: barb",
  });
  const at = (/** @type {number} */ i) => /** @type {Pt} */ ([36 + i * 44, 40]);
  const tgt = (/** @type {Pt} */ p) => /** @type {Pt} */ ([p[0] + 60, p[1] - 30]);
  const beadAt = /** @type {Pt} */ ([36, 180]);
  const from = /** @type {Pt} */ ([-60, 220]);
  const marks = /** @type {Array<[string, (t: Pt) => string]>} */ ([
    ["burst", (t) => D1.strike(t, from) + D1.burst(t, from, 0.6)],
    ["smear", (t) => plainLand(t, from, D1) + D1.smear(t, from, 0.7)],
    ["tip", (t) => plainLand(t, from, D1) + D1.tip(t, from)],
    ["embers", (t) => D1.strike(t, from) + D1.embers(t, from, 0.5)],
    ["kindle", (t) => plainLand(t, from, D1) + D1.kindle(t, from, 0.6)],
    ["burst ring", (t) => plainLand(t, from, D1) + D1.burstRing(t, from, 0.6)],
  ]);
  const mAt = (/** @type {number} */ i) => /** @type {Pt} */ ([30 + i * 38, 118]);
  const gasAt = /** @type {Pt} */ ([100, 180]),
    pinFoe = /** @type {Pt} */ ([160, 180]),
    cleanAt = /** @type {Pt} */ ([222, 180]);
  const apart = scene({
    Z: 1,
    actors: [
      ...heads.map((id, i) => ranger(at(i), tgt(at(i)), { worn: id, bar: false }, D1)),
      ranger(
        beadAt,
        tgt(beadAt),
        { wild: ["poison-tip-signet", "scavengers-focus", "archers-signet"], bar: false },
        D1,
      ),
      ...marks.map(([, m], i) => foe(mAt(i), { bar: false, over: m(mAt(i)) })),
      caster(
        gasAt,
        from,
        { bar: false, over: plainLand(gasAt, from, D1) + D1.gas(gasAt, from, 0.5) },
        D1,
      ),
      foe(pinFoe, {
        bar: false,
        over: D1.star(D1.entryOf(pinFoe, from), D1.u(4.2), STEEL.gold, 0.95) + D1.pin(pinFoe, from),
      }),
      ranger(cleanAt, tgt(cleanAt), { bar: false, over: D1.cleanse(cleanAt, 0.5) }, D1),
    ],
    air:
      heads.map((id, i) => ctext(at(i)[0], at(i)[1] + 26, labels[id] ?? id, 7)).join("") +
      ctext(beadAt[0], beadAt[1] + 26, "bead, beak, seal", 7) +
      marks.map(([l], i) => ctext(mAt(i)[0], mAt(i)[1] + 28, l, 7)).join("") +
      ctext(gasAt[0], gasAt[1] + 26, "gas", 7) +
      ctext(pinFoe[0], pinFoe[1] + 26, "B: the pin", 7) +
      ctext(cleanAt[0], cleanAt[1] + 26, "cleanse", 7),
  });

  // the stack: a board G stance, the brass, three rim tokens, a board H fletch, on a foe that is poisoned and burning under the renderer's cues
  const stack = scene({
    actors: [
      ranger(ME, FOE, {
        stance: "natural-stride",
        wild: ["troll-unguent", "scavengers-focus", "archers-signet", "poison-tip-signet"],
        worn: "ignite-arrows",
        draw: 0.1,
      }),
      foe(FOE, {
        over: D.strike(FOE, ME) + D.burst(FOE, ME, 0.6) + bubbleCue(FOE) + D.flameCue(FOE),
      }),
    ],
    air: ctext(PW / 2, 208, "hedge, salve, beak, seal, bead, fletch; burst over the cues", 7),
  });

  // the twins close at 1 px/u: the three poisons on three foes, Kindle and Ignite, Incendiary and Burning Arrow
  const fx = /** @type {Pt} */ ([-60, 260]);
  const tw = /** @type {Array<[Pt, string, (t: Pt) => string]>} */ ([
    [[40, 60], "burst", (t) => D1.strike(t, fx) + D1.burst(t, fx, 0.6)],
    [[100, 60], "smear", (t) => plainLand(t, fx, D1) + D1.smear(t, fx, 0.7)],
    [[160, 60], "tip", (t) => plainLand(t, fx, D1) + D1.tip(t, fx)],
    [
      [220, 60],
      "all three",
      (t) => D1.strike(t, fx) + D1.burst(t, fx, 0.6) + D1.smear(t, fx, 0.7) + D1.tip(t, fx),
    ],
    [[40, 150], "kindle", (t) => plainLand(t, fx, D1) + D1.kindle(t, fx, 0.6)],
    [[100, 150], "ignite", (t) => plainLand(t, fx, D1) + D1.burstRing(t, fx, 0.6)],
    [[160, 150], "incendiary", (t) => D1.strike(t, fx) + D1.embers(t, fx, 0.5)],
    [[220, 150], "A: burning", (t) => D1.strike(t, fx, { hot: true }) + D1.brandFlames(t, fx)],
  ]);
  const twins = scene({
    Z: 1,
    actors: tw.map(([p, , m]) => foe(p, { bar: false, over: m(p) })),
    air: tw.map(([p, l]) => ctext(p[0], p[1] + 30, l, 7)).join(""),
  });

  // reduced motion: the stills
  const s1 = /** @type {Pt} */ ([64, 90]),
    s2 = /** @type {Pt} */ ([150, 70]),
    s3 = /** @type {Pt} */ ([228, 110]),
    s4 = /** @type {Pt} */ ([100, 176]),
    s5 = /** @type {Pt} */ ([196, 180]);
  const sx = /** @type {Pt} */ ([-60, 200]);
  const stills = scene({
    actors: [
      foe(s1, { bar: false, over: D.strike(s1, sx) + D.burst(s1, sx, 0.5) }),
      foe(s2, { bar: false, over: plainLand(s2, sx) + D.embers(s2, sx, 0.5) }),
      caster(s3, sx, { bar: false, over: plainLand(s3, sx) + D.gas(s3, sx, 0.5) }),
      ranger(s4, s3, { bar: false, over: D.cleanse(s4, 0.5) }),
      ranger(s5, s3, { bar: false, over: D.beadBreak(s5, dir(s5, s3), 0.5) }),
    ],
  });

  extraRow(
    rows.length + 1,
    "Reads apart at game zoom, the stack (a stance, the brass, three rim tokens, a fletch, two cues), the twins, and reduced motion",
    [
      [
        apart,
        "At 1 px/u: the four heads beside board E's barb (a colour on the head against steel on it); the bead beside the beak and the seal (hand side, front, off-hand side); the six marks on six foes; the gas beside board B's pin; the cleanse. Each a silhouette of its own.",
        STUDY,
      ],
      [
        stack,
        "The stack: Natural Stride's hedge on the band, the brass with its salve, beak, seal and bead on the rim, the ember head at the slot; the foe poisoned and burning under the renderer's bubbles and flames, Poison Arrow's strike and burst over them. No smear.",
        STUDY,
      ],
      [
        twins,
        "The twins at 1 px/u. Top: the three poisons, and all three on one foe, apart by shape and place. Bottom: Kindle's tongue against Ignite's ring, Incendiary's loose embers against Burning Arrow's brand on the shaft.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: the spark take at its last-third size, head lit (board E); the burst, the embers, the splash and the gas held halfway; the kindle and the ring at their mid-size; the cleanse one frame at the body's middle; the bead break held at 7 u out. Nothing shakes.",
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
    "#5273 Ranger slice, board H: Wilderness Survival, poison, fire and gas. The Ranger's arrows carry something",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the reads-apart row at 1 px/unit. Numbers: catalog/ranger.ts, rank 12. Sprite, gold star, bubbles, flames, guard beat, bars, bow, floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `venom ${VENOM.venom} (the renderer's bubble), dark ${VENOM.venomDark} · ember ${VENOM.ember} (the renderer's flame), tip ${VENOM.emberTip}, char ${VENOM.char} · gas ${VENOM.gas}, dark ${VENOM.gasDark}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `phial and wipe ${VENOM.phial}, flecks ${VENOM.fleck}, collar ${VENOM.collar} · gold ${VENOM.gold} (the elites' rings) · kept, the renderer's: fletch ${ARROW.fletch}, shaft ${ARROW.shaftLit}, star ${STEEL.gold}, Energy ${STEEL.energy}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · burst drops to 10.5 u back, 500 ms · smear 8 u down · embers to 8.6 u up · ring r 3 to 8 u · puff at the near hand · bead r-4.5..r-0.5, 0.9 rad off facing · break 3 to 12 u, 250 ms · cleanse 250 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-venoms-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
