// The Steel payoffs study board: Ranger slice of #5273, Marksmanship and
// Expertise board D, the payoff shots: Determined Shot, Keen Arrow, Prepared
// Shot, Sloth Hunter's Shot, Marauder's Shot, Body Shot, Oath Shot, Zojun's
// Shot and Point Blank Shot. It extends board A's family language (#5464,
// the point, the smear, the strike, the push), board B's pin (#5474) and
// board C's arrow in flight (#5491) with the one idea the nine share: THE
// ARROW IS PLAIN IN FLIGHT AND PAYS ON THE LAND, OR ON THE RANGER'S OWN BAR,
// ONLY WHEN THE FRAME SAYS IT DID. Row 0 is the idea, then a row of four per
// skill (the draw, the flight, the land, the payoff or the other case), then
// the floors, and the reads-apart row with Marauder's beside Focused Shot,
// the stack and the reduced-motion stills. The shapes live in
// `steel-payoff-vocab.mjs`; `node scripts/assets/5273-steel-payoffs-study.mjs`
// writes docs/art/5273-steel-payoffs-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts at rank 12 (atTwelve):
//   determined-shot      5e 0s  10s  +17; fails to hit: your attack skills recharge (no event)
//   keen-arrow           5e 0s  12s  +13; on a critical: +25 piercing (damage.critical is real)
//   prepared-shot     E  5e 0s   6s  +22; under a preparation: gain 7 Energy (energy-gain on the caster)
//   sloth-hunters-shot  10e 0s  15s  +17, +13 more if the foe is not using a skill (not on the frame)
//   marauders-shot       5e 0s   6s  +49; your non-attack skills disabled 5 s (skill-disabled, the lock layer)
//   body-shot            5e 0s   8s  +17; foe has Cracked Armor: gain 9 Energy (energy-gain on the caster)
//   oath-shot         E 10e 0s  25s  Expertise <= 7: 50% miss, all skills disabled 5 s; hit: all recharge (no event)
//   zojuns-shot          5e 0s   3s  +34, half range (one factory with Point Blank Shot)
//   point-blank-shot     5e 0s   3s  identical
import {
  C,
  body,
  f,
  line,
  panel,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { steelPayoffVocab } from "./steel-payoff-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelPayoffVocab(S);
const D1 = steelPayoffVocab(1); // game zoom
const { BODY, STEEL, ARROW, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add, u } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const VIOLET = "#a77bff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, stance?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number,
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
  const V = steelPayoffVocab(Z);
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
  if (o.hexed) {
    const cy = y - r - 13 * Z - 0.3 * r,
      pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * D.TAU + D.TAU / 12;
      pts.push([x + Math.cos(a) * r, cy + Math.sin(a) * 0.3 * r]);
    }
    s += line(pts.slice(0, 5), VIOLET, 2 * Z, 0.9);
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
 * The Ranger at `c` facing `t`, bow posed: `draw` 1 is the full draw the
 * renderer holds through an attack skill's wind-up, 0 the bow released.
 * `point` draws the skill tell on the nocked arrow at that size; `keen` is
 * Keen Arrow's glint point instead of the star.
 * @param {Pt} c @param {Pt} t
 * @param {{ draw?: number, point?: number, elite?: boolean, keen?: boolean } & Partial<Actor>} [o]
 */
const ranger = (c, t, o = {}, V = D) => {
  const { draw = 1, point = 0, elite = false, keen = false, ...more } = o;
  const tell =
    draw > 0 && point > 0
      ? keen
        ? V.keenPoint(c, t, draw, point)
        : V.point(c, t, draw, point, elite)
      : "";
  return /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    ...more,
    over: (more.over ?? "") + V.bow(c, t, draw) + tell,
  });
};
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });

/** A label centred on `x`, by the string's rough width. @param {number} x @param {number} y @param {string} s */
const ctext = (x, y, s, size = 9, fill = C.inkDim) =>
  text(x - s.length * size * 0.29, y, s, size, fill);
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/**
 * The study's stand-in for the skill bar's lock layer (#5373): eight slots
 * at the panel's foot, the `locked` ones shuttered grey, the `ready` ones
 * lit. It is the renderer's, drawn only to say where a disable or a
 * recharge shows. @param {number} x @param {number} y @param {number[]} locked
 */
const barStrip = (x, y, locked, /** @type {number[]} */ ready = []) => {
  let s = "";
  for (let i = 0; i < 8; i++) {
    const sx = x + i * 16;
    s += `<rect x="${f(sx)}" y="${f(y)}" width="13" height="13" fill="#1a2028" stroke="#3a434f" stroke-width="1"/>`;
    if (locked.includes(i))
      s +=
        `<rect x="${f(sx)}" y="${f(y)}" width="13" height="13" fill="${STEEL.iron}" fill-opacity="0.85"/>` +
        line(
          [
            [sx + 2, y + 11],
            [sx + 11, y + 2],
          ],
          STEEL.steel,
          1.2,
          0.9,
        );
    if (ready.includes(i))
      s += `<rect x="${f(sx)}" y="${f(y)}" width="13" height="13" fill="none" stroke="${BAR_FILL}" stroke-width="1.6"/>`;
  }
  return s;
};
/** Every slot but the one in use, the whole bar for the "all" scopes. */
const OTHERS = [0, 1, 3, 4, 5, 6, 7];
/** The non-attack slots, for Marauder's price: the bow skills sit in 1..3. */
const NON_ATTACK = [0, 4, 5, 6, 7];

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([44, 152]);
const FOE = /** @type {Pt} */ ([204, 92]);
/** The half-range foe, for the one factory. */
const FOE_NEAR = /** @type {Pt} */ ([138, 112]);
const D_FLIGHT = dir(CASTER, FOE);
/** The arrow mid-flight, `k` of the way. */
const mid = (k = 0.55, t = FOE) => D.flightAt(CASTER, t, k);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The draw every shot shares: the bow at full draw, the point on the nocked arrow. */
const draw = (/** @type {Partial<Parameters<typeof ranger>[2]>} */ o = {}, t = FOE) =>
  scene({ actors: [ranger(CASTER, t, { draw: 1, point: 1, ...o }), foe(t)] });

/** The bow released, `air` over the scene. */
const loosed = (
  /** @type {string} */ air,
  /** @type {Partial<Actor>} */ foeMore = {},
  ground = "",
  t = FOE,
  /** @type {Partial<Actor>} */ casterMore = {},
) =>
  scene({
    ground,
    actors: [ranger(CASTER, t, { draw: 0, ...casterMore }), foe(t, foeMore)],
    air,
  });

/** Board A's flight: the plain smear at the bow's speed. The nine share it. */
const flight = (t = FOE) => loosed(D.shot(mid(0.55, t), dir(CASTER, t)), {}, "", t);

/**
 * A land: `art` on the foe, the push under it, the float over it.
 * @param {string} art
 * @param {{ push?: number, dmg?: string, air?: string, foe?: Partial<Actor>, caster?: Partial<Actor>, t?: Pt }} [o]
 */
const landed = (art, o = {}) => {
  const t = o.t ?? FOE;
  return loosed(
    art + (o.air ?? "") + float(t, o.dmg ?? "-31"),
    o.foe ?? {},
    o.push === undefined ? "" : D.push(t, CASTER, o.push),
    t,
    o.caster ?? {},
  );
};

const FLIGHT_CAP =
  "The flight: board A's smear at the bow's own speed. No flightSpeed, no area, one strike: in the air the nine are one arrow, and the sprite is the renderer's. Nothing here is asked of the projectile.";

// 0 The arrow pays on the land -------------------------------------------------------------
{
  // the six named lands, one per constant
  const spots = /** @type {Array<[Pt, string, (t: Pt, c: Pt) => string]>} */ ([
    [[52, 62], "weight", D.weight],
    [[128, 62], "close", D.close],
    [[204, 62], "drive", D.drive],
    [[52, 158], "square", D.square],
    [[128, 158], "shade", D.shade],
    [[204, 158], "oath", D.oath],
  ]);
  const from = (/** @type {Pt} */ t) => /** @type {Pt} */ ([t[0] - 70, t[1] + 36]);
  const lands = scene({
    actors: spots.map(([t]) => foe(t, { bar: false })),
    air: spots
      .map(([t, label, art]) => art(t, from(t)) + ctext(t[0], t[1] + 44, label, 9, C.inkDim))
      .join(""),
  });

  // the keen glint beside a plain land
  const k0 = /** @type {Pt} */ ([76, 110]);
  const k1 = /** @type {Pt} */ ([180, 110]);
  const keen = scene({
    actors: [foe(k0), foe(k1)],
    air:
      D.land(k0, from(k0)) +
      float(k0, "-33") +
      D.land(k1, from(k1)) +
      D.glint(k1, from(k1)) +
      float(k1, "-58!") +
      ctext(76, 190, "a hit: the strike", 9, C.inkDim) +
      ctext(180, 190, "a critical: the glint", 9, C.inkDim),
  });

  // the return at the bow
  const rc = /** @type {Pt} */ ([56, 150]);
  const rt = /** @type {Pt} */ ([196, 86]);
  const ret = scene({
    ground: D.push(rt, rc, 0.8),
    actors: [ranger(rc, rt, { draw: 0 }), foe(rt)],
    air:
      D.square(rt, rc) +
      float(rt, "-37") +
      D.returned(rc, rt) +
      text(14, 206, "Energy back: a star at the grip, motes drawn in", 9, C.inkDim),
  });

  // the other cases: the renderer's
  const oc = /** @type {Pt} */ ([56, 150]);
  const ot = /** @type {Pt} */ ([196, 86]);
  const other = scene({
    actors: [ranger(oc, ot, { draw: 0 }), foe(ot)],
    air:
      float(ot, "Miss", FLOAT_INFO) +
      barStrip(20, 196, [0, 4, 5, 6, 7]) +
      text(150, 206, "your bar: the lock layer", 9, C.inkDim) +
      text(14, 24, "a miss, a lock, a recharge: the renderer's", 9, C.inkDim),
  });

  rows.push({
    name: "The idea: the arrow pays on the land, or on the bar, only when the frame says so",
    beats: [lands, keen, ret, other],
    captions: [
      "Six lands, one constant each, never a number: the weight (six sparks, the shaft driven in), the close (the sparks slapped wide), the drive (the shaft in to the vanes), the square (a tight cone), the shade (an iron crescent), the oath (a gold-cored band on the shaft).",
      "The one payoff the wire really carries on the foe: damage.critical. The renderer doubles its star and marks the float; ours is the glint, an edge-white flash along the shaft's line. Without it, Keen Arrow lands as board A's strike.",
      "The payoff at the Ranger's end: Energy back. ImpactFrame.energy is true when an energy-gain names the caster, and no float shows it. The return is a blue star at the grip and two motes drawn in on the shot's line, board A's drain reversed.",
      "What is not ours: a miss is the renderer's guard beat and float (no arrow, no strike); a disable is the lock layer; a recharge logs no event and the bar reads the snapshot. Determined's and Oath's recharges and Sloth Hunter's condition are cut.",
    ],
  });
}

// 1 Determined Shot ----------------------------------------------------------------------
rows.push({
  name: "Determined Shot (5e, 0 s, 10 s): +17; if it fails to hit, your attack skills recharge. The drive.",
  beats: [
    draw(),
    flight(),
    landed(D.drive(FOE, CASTER), { push: 0.8, dmg: "-37" }),
    loosed(
      float(FOE, "Miss", FLOAT_INFO) +
        barStrip(20, 196, [], [1, 2, 3]) +
        text(130, 206, "your bar: attacks recharged", 9, C.inkDim),
    ),
  ],
  captions: [
    "The draw, plain: the point, the same size on every shot. Nothing on the draw says 'determined'. Of the nine, only Keen Arrow's draw differs, and the two elites carry the gold rim.",
    FLIGHT_CAP,
    "The land: the drive, board A's strike with the shaft driven in to the vanes, 10 u showing instead of 18, and the push at 0.8. The +17 is an amount and the depth is a constant: this shaft is always this deep, hit for hit.",
    "The other case, a miss: attack-missed, the renderer's guard beat and float, no arrow of ours. The attack skills recharging is rechargeOthers, which logs no event; the bar reads it from the snapshot. Cut, as board A cut Needling Shot's reset.",
  ],
});

// 2 Keen Arrow -----------------------------------------------------------------------------
rows.push({
  name: "Keen Arrow (5e, 0 s, 12 s): +13; on a critical, +25 piercing. The edge, and the glint.",
  beats: [
    draw({ keen: true }),
    flight(),
    landed(D.land(FOE, CASTER), { push: 0.8, dmg: "-33" }),
    landed(D.land(FOE, CASTER) + D.glint(FOE, CASTER), { push: 0.8, dmg: "-58!" }),
  ],
  captions: [
    "The draw: the edge. The point's star is a glint, long along the arrow and short across it, the star's own 2.8 u reach. A whetted head, the one draw on this board that is not the plain point; it claims nothing.",
    FLIGHT_CAP,
    "The land without a critical: board A's strike and the push at 0.8, the same as any skill arrow. The +13 is an amount. Only the bar says 'keen' here, and that is right: the arrow did nothing keen.",
    "The critical: damage.critical is real on the wire; the renderer doubles its star's sparks and marks the float. Ours is the glint, an edge-white flash along the shaft's line through the entry, 400 ms. It needs a render-only critical on the hit, from that event.",
  ],
});

// 3 Prepared Shot --------------------------------------------------------------------------
rows.push({
  name: "Prepared Shot (elite, 5e, 0 s, 6 s): +22; under a preparation, gain 7 Energy. The return.",
  beats: [
    draw({ elite: true }),
    loosed(D.shot(mid(0.55), D_FLIGHT) + D.sigil(CASTER)),
    landed(D.land(FOE, CASTER), { push: 0.8, dmg: "-42" }),
    landed(D.land(FOE, CASTER) + D.returned(CASTER, FOE), {
      push: 0.8,
      dmg: "-42",
      air: barStrip(20, 196, [], [4]) + text(100, 206, "your bar: the preparation", 9, C.inkDim),
    }),
  ],
  captions: [
    "The draw: the point with the elite's gold rim, as Crippling Shot's and Barrage's. The sigil and the camera's punch on the release are the renderer's elite moment, not repainted.",
    "The flight: board A's smear, and under the Ranger the renderer's gold sigil from the release (elite-moments.ts, 0.6 s). Nothing of ours on the elite beyond the rim.",
    "The land without a preparation: board A's strike and the push at 0.8. The +22 is an amount; the elite's land is the family's, not a bigger star.",
    "The payoff, under a preparation: the return. energy-gain on the caster sets ImpactFrame.energy, and no float shows a gain, so this is the only tell: a blue star at the grip and two motes drawn in, 400 ms. A Critical Strikes gain lights it too: the Energy is real.",
  ],
});

// 4 Sloth Hunter's Shot --------------------------------------------------------------------
rows.push({
  name: "Sloth Hunter's Shot (10e, 0 s, 15 s): +17, and +13 more if the foe is not using a skill. The shade.",
  beats: [
    draw(),
    flight(),
    landed(D.shade(FOE, CASTER), { push: 0.8, dmg: "-50" }),
    landed(D.shade(FOE, CASTER), { push: 0.8, dmg: "-37", foe: { cast: 0.45 } }),
  ],
  captions: [
    "The draw, plain. The hunter's condition is the foe's, and the Ranger's draw cannot know it.",
    FLIGHT_CAP,
    "The land: the shade, board A's strike with an iron crescent cupping the sparks from the side the arrow came, 8.5 u out, the hunter's shadow on the foe. A constant that names the skill and claims nothing about the foe.",
    "The other case, the foe casting: the same shade and a smaller amount. The condition is not on the frame, and reading the foe's castingSkillId from the snapshot at the land is a client heuristic: cut. The float carries the difference, as it should.",
  ],
});

// 5 Marauder's Shot ------------------------------------------------------------------------
rows.push({
  name: "Marauder's Shot (5e, 0 s, 6 s): +49; your non-attack skills are disabled 5 s. The weight.",
  beats: [
    draw(),
    flight(),
    landed(D.weight(FOE, CASTER), { push: 1, dmg: "-69" }),
    loosed(
      barStrip(20, 196, NON_ATTACK) +
        text(150, 206, "your bar: the lock layer", 9, C.inkDim) +
        text(14, 24, "nothing on the Ranger, nothing in the world", 9, C.inkDim),
    ),
  ],
  captions: [
    "The draw, plain. The biggest hit on the board gets the same point as the smallest: a bigger point would be a number.",
    FLIGHT_CAP,
    "The land: the weight. Six sparks a third longer, the shaft driven in to the vanes, the push at 1, the board's heaviest land and a constant. Beside Focused Shot (board A): the same push, but Focused's tell was its 3x smear and this one's is the land.",
    "The price: your non-attack skills disabled 5 s. That is skill-disabled per skill and the renderer's lock layer on your bar, as Focused Shot's in board A; nothing on the Ranger. The strip is the study's stand-in.",
  ],
});

// 6 Body Shot ------------------------------------------------------------------------------
rows.push({
  name: "Body Shot (5e, 0 s, 8 s): +17; if the foe has Cracked Armor, gain 9 Energy. The square, and the return.",
  beats: [
    draw(),
    flight(),
    landed(D.square(FOE, CASTER), { push: 0.8, dmg: "-37" }),
    landed(D.square(FOE, CASTER) + D.returned(CASTER, FOE), {
      push: 0.8,
      dmg: "-37",
      air: text(14, 24, "the foe wears Cracked Armor: the renderer's cue", 9, C.inkDim),
    }),
  ],
  captions: [
    "The draw, plain.",
    FLIGHT_CAP,
    "The land: the square, the four sparks in a tight cone straight back, a quarter longer, the shaft standing: struck square on the body. A constant; the +17 is an amount.",
    "The payoff, the foe in Cracked Armor: the return at the bow, the same mark as Prepared Shot's, from the same ImpactFrame.energy. The condition's cue on the foe is the renderer's; ours never reads it, only the Energy that came in.",
  ],
});

// 7 Oath Shot ------------------------------------------------------------------------------
rows.push({
  name: "Oath Shot (elite, 10e, 0 s, 25 s): Expertise 7 or below, 50% to miss and all your skills disabled; a hit recharges them all. The oath.",
  beats: [
    draw({ elite: true }),
    loosed(D.shot(mid(0.55), D_FLIGHT) + D.sigil(CASTER)),
    landed(D.oath(FOE, CASTER), {
      push: 0.8,
      dmg: "-24",
      air: barStrip(20, 196, [], OTHERS) + text(150, 206, "your bar: all recharged", 9, C.inkDim),
    }),
    loosed(
      float(FOE, "Miss", FLOAT_INFO) +
        barStrip(20, 196, OTHERS) +
        text(150, 206, "your bar: the lock layer", 9, C.inkDim) +
        text(14, 24, "rolled at the release: no arrow at all", 9, C.inkDim),
    ),
  ],
  captions: [
    "The draw: the point with the elite's gold rim. The oath is in the point's rim and on the shaft; the sigil is the renderer's.",
    "The flight: board A's smear and the renderer's sigil under the Ranger. There is no bonus damage: the arrow is the bow's.",
    "The land: the oath, board A's strike with a band on the standing shaft 6 u out, iron with a gold core, the vow on the arrow. The recharge it pays is rechargeOthers, no event: the bar's. The push at 0.8: no bonus, but a skill arrow.",
    "The other case, the low-rank miss: rolled at the release (simulation.ts #releaseSkill), attack-missed and the skill-disabled events in the release entry, no projectile. The renderer's float and lock layer; nothing of ours plays.",
  ],
});

// 8 Zojun's Shot, Point Blank Shot ---------------------------------------------------------
{
  const two = scene({
    actors: [foe([76, 110], { bar: false }), foe([180, 110], { bar: false })],
    ground: D.push([76, 110], [6, 146], 1) + D.push([180, 110], [110, 146], 1),
    air:
      D.close([76, 110], [6, 146]) +
      D.close([180, 110], [110, 146]) +
      ctext(76, 176, "Zojun's Shot", 9, C.inkDim) +
      ctext(180, 176, "Point Blank Shot", 9, C.inkDim) +
      ctext(128, 200, "one factory, one look: the bar says which", 9, C.inkDim),
  });
  rows.push({
    name: "Zojun's Shot and Point Blank Shot (5e, 0 s, 3 s, half range): +34, one factory. The close.",
    beats: [
      draw({}, FOE_NEAR),
      flight(FOE_NEAR),
      landed(D.close(FOE_NEAR, CASTER), { push: 1, dmg: "-54", t: FOE_NEAR }),
      two,
    ],
    captions: [
      "The draw, plain, at half range: RANGE_LONG / 2 is the catalog's, so the foe really is this near. Nothing of ours says 'short'.",
      "The flight: board A's smear at the bow's speed over a short line. flightSeconds is simply shorter, the distance over the weapon's speed; no look fakes a quick arrow, and none should.",
      "The land: the close, the four sparks slapped wide, a sixth longer, the shaft standing, the push at 1 for the +34. A near shot that lands flat: a constant.",
      "The same factory twice: Zojun's Shot and Point Blank Shot are one definition with two ids, so one look, and the bar says which, as board A did for Penetrating and Sundering Attack.",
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
const HEADS = ["the draw", "the flight", "the land", "the payoff, or the other case"];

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

/** The kit on a floor: the weight, the shade, the oath, the glint, and the return at a bow. */
const kitOn = () => {
  const t1 = /** @type {Pt} */ ([70, 54]),
    t2 = /** @type {Pt} */ ([190, 54]),
    t3 = /** @type {Pt} */ ([190, 130]),
    t4 = /** @type {Pt} */ ([210, 196]);
  const from = (/** @type {Pt} */ t) => /** @type {Pt} */ ([t[0] - 70, t[1] + 36]);
  const rc = /** @type {Pt} */ ([48, 176]);
  return scene({
    ground: D.push(t1, from(t1), 1),
    actors: [
      foe(t1, { bar: false }),
      foe(t2, { bar: false }),
      foe(t3, { bar: false }),
      foe(t4, { bar: false }),
      ranger(rc, t4, { draw: 0, bar: false }),
    ],
    air:
      D.weight(t1, from(t1)) +
      D.shade(t2, from(t2)) +
      D.oath(t3, from(t3)) +
      D.land(t4, rc) +
      D.glint(t4, rc) +
      D.returned(rc, t4),
  });
};

extraRow(
  rows.length,
  "Floors: the kit (the weight, the shade, the oath, the glint, the return) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the risk, as for every steel mark. The sparks and the glint lean on their iron and the pale stone; the shade's iron crescent is the one mark that gains here. The return's blue holds on any floor.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the steel faces share the sand's value, so the sparks and the oath's band hold on their iron. The glint's white core is what carries it; the blue return reads at once.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the driven shaft's vanes keep their dark fletch outline on the green; the glint and the sparks are bright, the shade reads as a shadow should.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the family's best. Six sparks against the dark read as a heavier hit from across the arena; the shade nearly goes, and the oath's gold core carries its band alone.`,
      HALL,
    ],
  ],
);

{
  // Apart from each other, at game zoom: the eight lands.
  const grid = /** @type {Array<[Pt, string, (t: Pt, c: Pt) => string]>} */ ([
    [[36, 40], "plain (A)", D1.strike],
    [[98, 40], "drive", D1.drive],
    [[160, 40], "square", D1.square],
    [[222, 40], "close", D1.close],
    [[36, 124], "weight", D1.weight],
    [[98, 124], "shade", D1.shade],
    [[160, 124], "oath", D1.oath],
    [[222, 124], "glint", (t, c) => D1.land(t, c) + D1.glint(t, c)],
  ]);
  const from1 = (/** @type {Pt} */ t) => /** @type {Pt} */ ([t[0] - 50, t[1] + 26]);
  const apart = scene({
    Z: 1,
    actors: grid.map(([t]) => foe(t, { bar: false })),
    air: grid
      .map(([t, label, art]) => art(t, from1(t)) + ctext(t[0], t[1] + 36, label, 8, C.inkDim))
      .join(""),
  });

  // Marauder's beside Focused Shot (board A): the same push, two tells, two locks.
  const fa = /** @type {Pt} */ ([76, 96]);
  const ma = /** @type {Pt} */ ([180, 96]);
  const from = (/** @type {Pt} */ t) => /** @type {Pt} */ ([t[0] - 70, t[1] + 36]);
  const beside = scene({
    ground: D.push(fa, from(fa), 1) + D.push(ma, from(ma), 1),
    actors: [foe(fa, { bar: false }), foe(ma, { bar: false })],
    air:
      D.strike(fa, from(fa)) +
      D.smear(add(fa, dir(from(fa), fa), -u(30)), dir(from(fa), fa), { fast: 3 }) +
      D.weight(ma, from(ma)) +
      ctext(76, 150, "Focused Shot (A): the 3x smear", 8, C.inkDim) +
      ctext(180, 150, "Marauder's: the weight", 8, C.inkDim) +
      barStrip(12, 178, [1, 2, 3]) +
      barStrip(132, 178, NON_ATTACK) +
      text(12, 208, "attacks locked", 8, C.inkDim) +
      text(132, 208, "non-attacks locked", 8, C.inkDim),
  });

  // The stack: a Keen critical on a foe in a stance, enchanted, hexed; Prepared's return under the sigil.
  const t = /** @type {Pt} */ ([150, 100]);
  const c = /** @type {Pt} */ ([40, 170]);
  const stack = scene({
    ground: D.push(t, c, 0.8),
    actors: [
      ranger(c, t, { draw: 0, bar: false, under: D.sigil(c, 1.3, 0.8) }),
      foe(t, { stance: true, enchanted: true, hexed: true, health: 0.6 }),
    ],
    air:
      D.land(t, c) +
      D.glint(t, c) +
      float(t, "-58!") +
      D.returned(c, t) +
      text(14, 16, "the rings, the halo, the sigil and the float are the renderer's", 8, C.inkDim),
  });

  // Reduced motion: three stills held.
  const p0 = /** @type {[Pt, Pt]} */ ([
    [26, 150],
    [80, 100],
  ]);
  const p1 = /** @type {[Pt, Pt]} */ ([
    [106, 150],
    [160, 100],
  ]);
  const p2 = /** @type {[Pt, Pt]} */ ([
    [186, 150],
    [240, 100],
  ]);
  const stills = scene({
    ground: D.push(p0[1], p0[0], 1),
    actors: [
      { x: p0[0][0], y: p0[0][1], team: C.friend, bar: false, over: D.bow(p0[0], p0[1], 0) },
      { x: p1[0][0], y: p1[0][1], team: C.friend, bar: false, over: D.bow(p1[0], p1[1], 0) },
      { x: p2[0][0], y: p2[0][1], team: C.friend, bar: false, over: D.bow(p2[0], p2[1], 0) },
      foe(p0[1], { bar: false }),
      foe(p1[1], { bar: false }),
      foe(p2[1], { bar: false }),
    ],
    air:
      D.weight(p0[1], p0[0]) +
      D.land(p1[1], p1[0]) +
      D.glint(p1[1], p1[0]) +
      D.land(p2[1], p2[0]) +
      D.returned(p2[0], p2[1], 0) +
      text(14, 200, "weight", 9, C.inkDim) +
      text(94, 200, "glint", 9, C.inkDim) +
      text(174, 200, "return", 9, C.inkDim),
  });

  extraRow(
    rows.length + 1,
    "Reads apart, Marauder's beside Focused Shot, the stack, and reduced motion",
    [
      [
        apart,
        "At 1 px/unit, the eight lands: board A's plain strike, the drive, the square, the close, the weight, the shade, the oath, the glint. Each differs from the plain strike in one place: the shaft's depth, the sparks' spread or count, a mark behind or on the shaft.",
        STUDY,
      ],
      [
        beside,
        "Marauder's beside board A's Focused Shot: both a big hit with the push at 1 and a lock on the bar. Focused's tell is in the air (the 3x smear) and its lock is the attacks; Marauder's tell is the land (the weight) and its lock is everything else. They never read as one.",
        STUDY,
      ],
      [
        stack,
        "A Keen critical on a foe in a stance, enchanted, hexed: the glint along the shaft through the rings, the renderer's doubled star and '!' float over it. At the bow, the return under the renderer's elite sigil. Nothing of ours reaches r+8 on the foe or the Ranger.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: one frame held 300 ms, no travel of ours. The lands are stills already; the glint is its full flash held; the return's motes stand at the grip instead of drawing in. The smear follows the sprite, as board A's. Nothing shakes.",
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
    "#5273 Ranger slice, Marksmanship and Expertise board D: the payoff shots. The arrow pays on the land, or on the bar",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the reads-apart row at 1 px/unit. Numbers: catalog/ranger.ts at rank 12. Floats, rings, the sprite, the gold star, the sigil, the lock layer: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `edge ${STEEL.edge} (sparks, the glint, the keen point) · steel ${STEEL.steel} (smears) · iron ${STEEL.iron} (outlines, the oath's band) · iron dark ${STEEL.ironDark} (the shade) · fletch ${ARROW.fletch} (vanes)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `energy ${STEEL.energy} the return · gold ${STEEL.eliteGold} the elite rim and the oath's core · ${STEEL.gold} the renderer's attack star, kept · ${D.SIGIL} the renderer's elite sigil`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · shaft 18 u standing, 10 u driven · sparks 4 at 0.55 rad (6 at 0.42 the weight; 0.95 the close; 0.3 the square) · shade r 8.5 u · oath band 6 u out · glint 9 u out, 7 u in · return star 3.6 u at the grip`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-payoffs-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
