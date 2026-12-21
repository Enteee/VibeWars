// Study board for #5598: Restoration board E, the heals (Ritualist slice of
// #5273). Ten skills: Mend Body and Soul, Spirit Light, Wielder's Boon,
// Mending Grip, Flesh of My Flesh, Spirit Transfer, Soothing Memories,
// Ghostmirror Light; Draw Spirit and Cautery Signet, the two with no
// attribute.
//
// The board chains on boards A to D through `spirit-heal-vocab.mjs`, which
// adds the Ritualist's own heal: the HAND RUN. Ash leaves the caster's
// reaching hand for the ground at its feet (the spout), runs low along the
// floor to the ally and climbs it as board C's mend. Board C's heal leaves a
// spirit's feet, board D's settles from nowhere; this one starts at a hand,
// and the spout is the tell. Round it: the price at the caster's hem (Spirit
// Light, Flesh of My Flesh), the boon light on a weapon hand (Wielder's
// Boon), the grip cleanse off the hand (Mending Grip), the mirror back to
// the caster (Ghostmirror Light), the drain at a spirit (Spirit Transfer),
// the arrival out of the ground (Draw Spirit) and the sear at the chest
// (Cautery Signet). Every helper lit is one the message names.
//
// Every number is the catalog's at rank 12 (`catalog/ritualist.ts`), not
// the wiki's. A family row, ten skill rows (the cast, the run, the climb,
// the payoff), then the floors, two reads-apart rows, the full-Health row,
// the stack and the reduced-motion stills.
//
//   node scripts/assets/5273-spirit-heals-study.mjs
//
// writes docs/art/5273-spirit-heals-study.png.

import {
  C,
  f,
  line,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { spiritHealVocab } from "./spirit-heal-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = spiritHealVocab(S);
const { BODY, SPIRIT, TRAIN, HALL, WET_SAND, HEAVENLY, dir } = V;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const VIOLET = "#a77bff";
const HEAL = "#7ee787";
const COND = "#d9a441";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the bodies as the renderer draws them --------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, bar?: boolean,
 *   cast?: number, health?: number, hexed?: boolean, conditioned?: boolean, enchanted?: boolean,
 *   pips?: number, fade?: number, dead?: boolean }} Actor
 */

/** A player body at `Z` px/unit with what it wears: feet marks, the body, over marks, rings, bars, pips. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const { x, y } = o;
  const Wz = spiritHealVocab(Z);
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.dead) {
    s += `<g opacity="0.45">${Wz.player([x, y], o.team)}</g>`;
    s += line(
      [
        [x - r * 0.5, y - r * 0.5],
        [x + r * 0.5, y + r * 0.5],
      ],
      "#1a1d22",
      2.2 * Z,
      0.9,
    );
    s += line(
      [
        [x + r * 0.5, y - r * 0.5],
        [x - r * 0.5, y + r * 0.5],
      ],
      "#1a1d22",
      2.2 * Z,
      0.9,
    );
    s += o.over ?? "";
    return s;
  }
  s += Wz.player([x, y], o.team);
  if (o.enchanted) s += Wz.enchantRing([x, y]);
  s += o.over ?? "";
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
    for (let i = 0; i < (o.pips ?? 0); i++)
      s += `<polygon points="${f(x + w / 2 + 3 * Z + i * 4 * Z)},${f(top)} ${f(x + w / 2 + 5.5 * Z + i * 4 * Z)},${f(top + h / 2)} ${f(x + w / 2 + 3 * Z + i * 4 * Z)},${f(top + h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.hexed) {
    const cy = y - r - 13 * Z - 0.3 * r,
      pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * V.TAU + V.TAU / 12;
      pts.push([x + Math.cos(a) * r, cy + Math.sin(a) * 0.3 * r]);
    }
    s += line(pts.slice(0, 5), VIOLET, 2 * Z, 0.9);
  }
  if (o.conditioned) {
    const top = y - r - 20 * Z;
    s += `<rect x="${f(x - 3 * Z)}" y="${f(top)}" width="${f(6 * Z)}" height="${f(6 * Z)}" fill="${COND}" opacity="0.9"/>`;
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

/** A spirit's health bar: the renderer's, over the ghost's head. @param {Pt} b @param {number} health @param {number} Z */
const spiritBar = (b, health, Z) => {
  const top = b[1] - 32 * Z,
    w = 28 * Z,
    h = 3.5 * Z;
  return (
    `<rect x="${f(b[0] - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(b[0] - w / 2)}" y="${f(top)}" width="${f(w * health)}" height="${f(h)}" fill="${BAR_FILL}"/>`
  );
};

/** A panel scene: ground art, bodies back to front, then air art. @param {{ ground?: string, actors: Actor[], mid?: string, air?: string, Z?: number }} o */
const scene = (o) => {
  const Z = o.Z ?? S;
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure(a, Z);
  s += o.mid ?? "";
  s += o.air ?? "";
  return s;
};

/** A floating number as the renderer's, for the frame's amount. @param {Pt} p @param {string} txt @param {string} [col] @param {number} [size] */
const float = (p, txt, col = HEAL, size = 11) =>
  `<text x="${f(p[0])}" y="${f(p[1])}" font-family="DejaVu Sans" font-size="${String(size)}" font-weight="bold" text-anchor="middle" fill="${col}" stroke="#000" stroke-width="0.6" paint-order="stroke">${txt}</text>`;
/** Centred small label. @param {number} x @param {number} y @param {string} s @param {number} size @param {string} col */
const ctext = (x, y, s, size, col) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${String(size)}" text-anchor="middle" fill="${col}">${s}</text>`;
/** The small corner note every panel carries. @param {string} s */
const note = (s, y = 206) => text(8, y, s, 8, C.inkDim);

// ---- the places ------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 150]); // the Ritualist
const ALLY = /** @type {Pt} */ ([178, 146]); // the hurt ally it heals
const OTHER = /** @type {Pt} */ ([228, 96]); // another ally, far
const FOE = /** @type {Pt} */ ([228, 178]); // a foe nearby
const SP = /** @type {Pt} */ ([116, 74]); // a spirit, any team, in earshot
const SP2 = /** @type {Pt} */ ([208, 58]); // a second spirit
const FRIEND = C.friend;

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

/** The caster, hurt a little. @param {Partial<Actor>} [extra] */
const caster = (extra = {}) =>
  /** @type {Actor} */ ({ x: CASTER[0], y: CASTER[1], team: FRIEND, health: 0.72, ...extra });
/** The ally, hurt. @param {Partial<Actor>} [extra] */
const ally = (extra = {}) =>
  /** @type {Actor} */ ({ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.4, ...extra });
/** A spirit standing, with its bar. @param {Pt} b @param {number} health @param {Parameters<typeof V.spirit>[0]} [kind] */
const spiritAt = (b, health, kind = "shelter") =>
  V.spirit(kind, b, [1, 0.25], FRIEND, {}) + spiritBar(b, health, S);

// ---- row 0: the family ---------------------------------------------------------------

{
  const rnd = prng(5);
  // the hand, close: ash rises into the reaching hand, no urn
  const Z = 2.6;
  const VZ = spiritHealVocab(Z);
  const c = /** @type {Pt} */ ([70, 160]);
  const t = /** @type {Pt} */ ([230, 150]);
  const hand = scene({
    Z,
    actors: [{ x: c[0], y: c[1], team: FRIEND, cast: 0.85, over: VZ.handCast(c, t, 0.85, rnd) }],
    air:
      ctext(150, 60, "the reaching hand, the core point in the palm", 8, C.inkDim) +
      ctext(150, 72, "ash rises into it from below; no urn, no lid", 8, C.inkDim) +
      ctext(
        150,
        200,
        `hand clamped to r+${f(V.BAR - V.CAST_CORE - 0.8)} u, its point r+${f(V.BAR - 0.8)} at most`,
        8,
        C.inkDim,
      ),
  });
  // the spout and the run, close
  const Z2 = 2.0;
  const VZ2 = spiritHealVocab(Z2);
  const c2 = /** @type {Pt} */ ([44, 150]);
  const a2 = /** @type {Pt} */ ([206, 146]);
  const spoutRun = scene({
    Z: Z2,
    actors: [
      { x: c2[0], y: c2[1], team: FRIEND, health: 0.72 },
      { x: a2[0], y: a2[1], team: FRIEND, health: 0.4 },
    ],
    mid: VZ2.handRun(c2, a2, 0.5, rnd),
    air:
      ctext(70, 40, "the spout: hand to the ground", 8, C.inkDim) +
      ctext(130, 200, "the run: board C's trail, from the caster's foot", 8, C.inkDim),
  });
  // the climb, close: board C's mend, settled
  const Z3 = 2.4;
  const VZ3 = spiritHealVocab(Z3);
  const a3 = /** @type {Pt} */ ([150, 160]);
  const climb = scene({
    Z: Z3,
    actors: [{ x: a3[0], y: a3[1], team: FRIEND, health: 0.7, over: VZ3.mend(a3, 1, rnd) }],
    mid: VZ3.mendThread([30, 168], a3, 1, rnd, 1, false, { fromOut: 0, climb: false }),
    air:
      ctext(150, 44, "the climb: board C's mend, hem to chest", 8, C.inkDim) +
      ctext(150, 56, "the core stops at the chest, under r+8", 8, C.inkDim),
  });
  // the three sources side by side
  const s1 = /** @type {Pt} */ ([64, 170]);
  const s2 = /** @type {Pt} */ ([150, 170]);
  const s3 = /** @type {Pt} */ ([232, 170]);
  const sp = /** @type {Pt} */ ([150, 70]);
  const hc = /** @type {Pt} */ ([24, 118]);
  const sources = scene({
    actors: [
      { x: hc[0], y: hc[1], team: FRIEND, health: 0.72, bar: false },
      { x: s1[0], y: s1[1], team: FRIEND, health: 0.5, bar: false },
      { x: s2[0], y: s2[1], team: FRIEND, health: 0.5, bar: false, over: V.mend(s2, 1, rnd) },
      { x: s3[0], y: s3[1], team: FRIEND, health: 0.5, bar: false, over: V.settle(s3, 0.9, rnd) },
    ],
    mid:
      V.handRun(hc, s1, 1, rnd) +
      V.mendSpirit("recuperation", sp, [0, 1], FRIEND, {}) +
      V.mendThread(sp, s2, 1, rnd),
    air:
      ctext(s1[0], 206, "E: from a hand", 7.5, C.inkDim) +
      ctext(s2[0], 206, "C: from a spirit's feet", 7.5, C.inkDim) +
      ctext(s3[0], 206, "D: from nowhere, the settle", 7.5, C.inkDim),
  });
  rows.push({
    name: "The family: the Ritualist's own heal is board C's mend sent from the hand; it lights only the helper the message names",
    beats: [hand, spoutRun, climb, sources],
    captions: [
      `The cast: ash rises from the ground into the reaching hand and a core point forms in the palm. No urn condenses (board D's cast fills the off hand and shuts a lid); the hand stays a hand. The hand is clamped under the bar line (r+${f(V.BAR - V.CAST_CORE - 0.8)} u) so a cast at an ally up the screen keeps its point under r+8. The cast hook, on the caster's cast message.`,
      `The run: on the land the ash spills off the hand to the ground at the caster's foot (the spout, a pale fall) and runs low along the floor to the ally, board C's trail with its head. The spout stays for the whole run: it is the one mark that says this heal came from a hand, not from a spirit's feet. Both ends are the one message's (casterBounds, the hit).`,
      `The climb: board C's mend unchanged. Ash gathers inward at the ally's feet and a core thread climbs the hem to the chest, where it settles; three flakes fall. The crown sits at r+8.2 at its last frame, 0.2 u over the bar line (§ Reads apart; board C's to lower in #5570). The Monk's heal falls from above; the Ritualist's rises off the ground, the family's direction.`,
      `Three sources, one climb. Board E's hand run (left): the spout off the caster, the trail from its foot. Board C's thread (middle): from a mender's feet, no spout, the spirit is the source. Board D's settle (right): no trail at all, the ash piles at the feet and one stub stands. At game zoom the three are told by where the ash starts, never by hue.`,
    ],
  });
}

// ---- the skill rows: four beats each ------------------------------------------------------

/**
 * The cast beat. @param {number} castS @param {Pt} t @param {Actor[]} others @param {string} [air] @param {Partial<Actor>} [casterExtra]
 */
const castPanel = (castS, t, others, air = "", casterExtra = {}) => {
  const rnd = prng(11);
  return scene({
    actors: [
      caster({ cast: 0.62, over: V.handCast(CASTER, t, 0.62, rnd), ...casterExtra }),
      ...others,
    ],
    air: note(`${f(castS)} s cast`, air ? 196 : 206) + air,
  });
};
/** The run beat: the land message, the spout done, the trail half way. @param {number} tt @param {Actor[]} others @param {string} [air] @param {Partial<Actor>} [allyExtra] */
const runPanel = (tt, others, air = "", allyExtra = {}) => {
  const rnd = prng(12);
  return scene({
    actors: [caster(), ally(allyExtra), ...others],
    mid: V.handRun(CASTER, ALLY, tt, rnd),
    air,
  });
};

/** @param {string} numbers */
const castCap = (numbers) =>
  `The cast (${numbers}): ash rises into the reaching hand and the core point forms in the palm. The cast hook on the caster's cast message, as every board's. Nothing on the ally yet: its heal is the land, a message of its own.`;
const runCap =
  "The land: the spout falls off the hand to the ground at the caster's foot and the run goes along the floor to the ally, the trail's head at the front. One impact hook on the cast message with casterBounds (the hand) and the ally as the heal hit (healed 1). The float is the renderer's.";

{
  const rnd = prng(101);
  // 1 Mend Body and Soul
  const spirits = [SP, SP2];
  const spiritAir = () => spirits.map((b) => spiritAt(b, 0.9)).join("");
  rows.push({
    name: "Mend Body and Soul: heal 96, then one condition off the ally for each spirit of any team in earshot of the ally",
    beats: [
      castPanel(0.75, ALLY, [ally({ conditioned: true })], spiritAir()),
      runPanel(0.42, [], spiritAir(), { conditioned: true }),
      runPanel(1, [], spiritAir() + float([ALLY[0], ALLY[1] - 36], "+96"), { conditioned: true }),
      scene({
        actors: [caster(), ally({ over: V.cleanse(ALLY, 0.8, rnd) })],
        mid: V.handRun(CASTER, ALLY, 1, rnd) + spiritAir(),
        air: note("removed 1: board C's cleanse on the ally; the spirits are not lit"),
      }),
    ],
    captions: [
      castCap("5 energy, 0.75 s, 3 s recharge"),
      runCap,
      "The climb: the mend settles at the chest. Two spirits stand in earshot of the ally, so the sim will take two conditions off it after the heal: nothing on the board shows them counting. Which spirits counted is not on the wire, and a client earshot check is the sim's logic copied. Cut: the spirits are never lit.",
      "The payoff: a condition off is a status-removed on the ally, counted on its heal hit (removed above 0), and board C's cleanse plays there: two flakes lift off the shoulders. Ally at full Health with a condition: no heal, only removals, so the art sets removalHits and the cleanse still plays on the removal hit. No spirit near: removed 0, the heal alone.",
    ],
  });

  // 2 Spirit Light
  rows.push({
    name: "Spirit Light: heal 156; when no spirit of any team is in earshot of the caster, it first costs 17% max Health",
    beats: [
      castPanel(1, ALLY, [ally()], note("no spirit in earshot of the caster")),
      scene({
        actors: [caster({ health: 0.55 }), ally()],
        mid: V.price(CASTER, dir(CASTER, ALLY), 0.5, rnd) + V.handRun(CASTER, ALLY, 0.42, rnd),
        air:
          float([CASTER[0], CASTER[1] - 36], "-17%", "#ff7b72") +
          note("casterPaid above 0: the price at the hem"),
      }),
      scene({
        actors: [caster({ health: 0.55 }), ally()],
        mid: V.price(CASTER, dir(CASTER, ALLY), 1, rnd) + V.handRun(CASTER, ALLY, 1, rnd),
        air: float([ALLY[0], ALLY[1] - 36], "+156"),
      }),
      scene({
        actors: [caster(), ally()],
        mid: V.handRun(CASTER, ALLY, 1, rnd) + spiritAt(SP, 0.9),
        air:
          float([ALLY[0], ALLY[1] - 36], "+156") +
          note("casterPaid 0: a spirit helped; the plain run"),
      }),
    ],
    captions: [
      castCap("5 energy, 1 s, 4 s recharge"),
      "The land with the price: a sacrifice on the caster puts casterPaid above 0, and the price plays at the caster with casterBounds: board D's take read at the hem, the ash lifted off it and the ground darkened, three flakes leaning into the run. Never sized by the amount. The run leaves the hand as always; the spout and the price share the caster's frame.",
      "The climb: the mend at the ally. The one real spirit read: casterPaid is 0 exactly when a spirit of any team stood in earshot, so the price's absence says a spirit helped, without lighting one. Ally at full Health: no heal hit, and playsAtCaster ignores casterPaid, so without emptyTarget nothing plays, the price included. The art sets it: the price and the run, no climb (row 14).",
      "The payoff with a spirit near: no sacrifice, no price, the heal alone, and the spirit is not lit. At game zoom the two cases are told by the take's dark ring at the caster (18 u wide), the strongest mark the board adds, § Reads apart. The spirit's standing look is board A's or C's own.",
    ],
  });

  // 3 Wielder's Boon
  const bearerOver = (/** @type {boolean} */ lit) =>
    V.wornWeapon(ALLY, FOE, "vital", rnd, { lit }) + (lit ? V.boonLight(ALLY, FOE, 0.9, rnd) : "");
  rows.push({
    name: "Wielder's Boon: heal 51, and 63 more when the ally wears a weapon spell",
    beats: [
      castPanel(0.25, ALLY, [
        ally({ over: V.wornWeapon(ALLY, FOE, "vital", rnd, {}) }),
        { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
      ]),
      runPanel(0.42, [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }], "", {
        over: V.wornWeapon(ALLY, FOE, "vital", rnd, {}),
      }),
      scene({
        actors: [
          caster(),
          ally({ over: bearerOver(true) }),
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
        ],
        mid: V.handRun(CASTER, ALLY, 1, rnd),
        air:
          float([ALLY[0], ALLY[1] - 36], "+51") +
          float([ALLY[0] + 22, ALLY[1] - 50], "+63") +
          note("healed 2: the climb forks to the weapon hand"),
      }),
      scene({
        actors: [
          caster(),
          ally({ over: V.wornWeapon(ALLY, FOE, "vital", rnd, {}) }),
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
        ],
        mid: V.handRun(CASTER, ALLY, 1, rnd),
        air:
          float([ALLY[0], ALLY[1] - 36], "+51") +
          note("healed 1: the second heal capped away; the plain climb"),
      }),
    ],
    captions: [
      castCap("5 energy, 0.25 s, 4 s recharge"),
      runCap + " The bearer's cuff is board B's onBody, worn already.",
      "The boon: two heal events on one hit (healed 2) and the climb forks: a core thread leaves the chest for the weapon hand, the core lights on the cuff and three flakes rise off it. The fork is 26 u long and reads at game zoom; the lit cuff is the close read. Nothing of it over the chest.",
      "The cap: the first heal fills the bar and the second is capped to nothing, so healed is 1 and the boon reads as a plain heal. Accepted (recommended): a web-only wears-a-weapon-spell flag on ImpactHit would be the developer's and would light a boon that healed nothing. The art tells the truth the wire tells.",
    ],
  });

  // 4 Mending Grip
  rows.push({
    name: "Mending Grip: heal 78; when the ally wears a weapon spell, one condition off it, read before the heal",
    beats: [
      castPanel(1, ALLY, [
        ally({ conditioned: true, over: V.wornWeapon(ALLY, FOE, "guided", rnd, {}) }),
        { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
      ]),
      runPanel(0.42, [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }], "", {
        conditioned: true,
        over: V.wornWeapon(ALLY, FOE, "guided", rnd, {}),
      }),
      scene({
        actors: [
          caster(),
          ally({
            over: V.wornWeapon(ALLY, FOE, "guided", rnd, {}) + V.gripCleanse(ALLY, FOE, 0.8, rnd),
          }),
          { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
        ],
        mid: V.handRun(CASTER, ALLY, 1, rnd),
        air:
          float([ALLY[0], ALLY[1] - 36], "+78") +
          note("removed 1: the condition drops off the weapon hand"),
      }),
      scene({
        actors: [caster(), ally({ conditioned: true })],
        mid: V.handRun(CASTER, ALLY, 1, rnd),
        air:
          float([ALLY[0], ALLY[1] - 36], "+78") +
          note("no weapon spell: removed 0, the plain climb"),
      }),
    ],
    captions: [
      castCap("5 energy, 1 s, 4 s recharge"),
      runCap,
      "The grip: removed above 0 on the hit, and the condition leaves off the weapon hand, not the shoulders: two flakes fall outward and down from the cuff and a dark point on the hand fades. Board C's cleanse lifts off the shoulders (Mend Body and Soul, row 1); Mending Grip drops off the hand. Full Health with a condition: removalHits, the drop alone.",
      "No weapon spell, or one with no condition to take: removed 0 and the plain climb. A weapon-spell bearer with no condition looks the same as anyone else, and that is right: nothing happened beyond the heal. The 'wears a weapon spell' read has no event; the cuff on the body is the player's own tell.",
    ],
  });

  // 5 Flesh of My Flesh
  const corpse = /** @type {Actor} */ ({
    x: ALLY[0],
    y: ALLY[1],
    team: FRIEND,
    dead: true,
    bar: false,
  });
  rows.push({
    name: "Flesh of My Flesh: 4 s; the caster loses half its current Health, the dead ally stands where it lies with what is left and 17% Energy",
    beats: [
      castPanel(4, ALLY, [corpse], note("single-dead-ally: the hand reaches for the corpse")),
      scene({
        actors: [caster({ health: 0.36 }), corpse],
        mid: V.price(CASTER, dir(CASTER, ALLY), 0.6, rnd) + V.handRun(CASTER, ALLY, 0.3, rnd),
        air:
          float([CASTER[0], CASTER[1] - 36], "-50%", "#ff7b72") +
          note("casterPaid: the price, the spout"),
      }),
      scene({
        actors: [caster({ health: 0.36 }), corpse],
        mid: V.price(CASTER, dir(CASTER, ALLY), 1, rnd) + V.handRun(CASTER, ALLY, 0.5, rnd),
        air: note("the run to the corpse, spell range: hitBounds"),
      }),
      scene({
        actors: [caster({ health: 0.36 }), ally({ health: 0.36, fade: 0.8, pips: 2 })],
        mid: V.price(CASTER, dir(CASTER, ALLY), 1, rnd) + V.handRun(CASTER, ALLY, 1, rnd),
        air: note("raised: the body stands in the climb"),
      }),
    ],
    captions: [
      castCap("5 energy, 4 s, 6 s recharge") + " The long bar is the tell while it casts.",
      "The price: the sacrifice (casterPaid) plays at the caster's hem with casterBounds, the take's ring and the flakes leaning into the run, and the spout leaves the hand as for any heal. Price and raise are one message: no join. While the caster is invulnerable there is no sacrifice, and the raise plays alone.",
      "The run goes to the corpse at spell range (the raise is a hit past bounds: hitBounds). The raise is the hand heal sent to a corpse: the same spout, the same trail. Board D's pact raise has no price and a chain out of the ground; Lively's condense comes from an urn; the Monk's falls from above (row 13).",
      "The raise: a resurrected makes a raised hit on the ally where its corpse lay (at corpse, nothing teleports), and the body stands up inside the climb as the mend settles. The Health it stands with and the 17% Energy are the bars' and the pips'. At game zoom this is the one run on the board that ends at a dead body.",
    ],
  });

  // 6 Spirit Transfer
  rows.push({
    name: "Spirit Transfer: the spirit of any team nearest the caster in earshot loses 41 Health; the ally is healed 5 for each point, 205",
    beats: [
      castPanel(0.25, ALLY, [ally()], spiritAt(SP, 0.9)),
      scene({
        actors: [caster(), ally()],
        mid:
          V.spirit("shelter", SP, [1, 0.25], FRIEND, {}) +
          spiritBar(SP, 0.6, S) +
          V.drain(SP, ALLY, 0.3, rnd),
        air:
          float([SP[0], SP[1] - 48], "-41", "#ff7b72") +
          note("healthLost on the spirit: the take at its feet; no spout"),
      }),
      scene({
        actors: [caster(), ally()],
        mid:
          V.spirit("shelter", SP, [1, 0.25], FRIEND, {}) +
          spiritBar(SP, 0.6, S) +
          V.drain(SP, ALLY, 0.55, rnd),
        air: note("the run from the spirit to the ally, two hits of one message"),
      }),
      scene({
        actors: [caster(), ally()],
        mid:
          V.spirit("shelter", SP, [1, 0.25], FRIEND, {}) +
          spiritBar(SP, 0.6, S) +
          V.drain(SP, ALLY, 1, rnd),
        air:
          float([ALLY[0], ALLY[1] - 36], "+205") +
          note("the climb; the caster's hand gave nothing"),
      }),
    ],
    captions: [
      castCap("10 energy, 0.25 s, 5 s recharge") + " A spirit stands in earshot of the caster.",
      "The drain: the land carries a health-loss on the spirit (healthLost 1, counted as damage too) and a heal on the ally (targeted). The spirit is picked as the hit with healthLost that is not targeted, never by damage. The take plays at its feet: the ash off its hem, the ground darkened. No spout: the caster's hand gave nothing here.",
      "The run leaves the spirit's feet for the ally's: both are hits of one message, so the run may join them (hitBounds). It is board C's thread turned on a spirit that pays: the mender's thread (row 0) has no take at its start. A foe's spirit drained looks the same, which is true. The drain killing the spirit is board A's crumble.",
      "The climb at the ally, the spirit's bar down 41. No spirit near: no events, nothing plays. Ally at full Health: the spirit still pays and no heal lands; the art sets emptyTarget, so the take plays at the spirit and the run goes to the named ally without the climb (row 14). Apart from C's steal back and D's leech by its source, a spirit, and its end, an ally.",
    ],
  });

  // 7 Soothing Memories
  const held = (/** @type {boolean} */ lit) => V.heldAshes("kaolai", CASTER, ALLY, rnd, { lit });
  rows.push({
    name: "Soothing Memories: heal 82; +3 Energy to the caster while it holds an item",
    beats: [
      castPanel(0.75, ALLY, [ally()], note("the caster holds Kaolai's urn: board D's held"), {
        over: held(false),
      }),
      scene({
        actors: [caster({ over: held(false) }), ally()],
        mid: V.handRun(CASTER, ALLY, 0.42, rnd),
      }),
      scene({
        actors: [
          caster({
            over: held(true) + V.ashDrift(V.seatOf(CASTER, ALLY).lidC, 2, [0.2, -1], 0.7, rnd, 0.9),
          }),
          ally(),
        ],
        mid: V.handRun(CASTER, ALLY, 1, rnd),
        air:
          float([ALLY[0], ALLY[1] - 36], "+82") +
          float([CASTER[0] - 20, CASTER[1] - 48], "+3", CAST_FILL) +
          note("energy: the lid lit, a flake off the urn"),
      }),
      scene({
        actors: [caster(), ally()],
        mid: V.handRun(CASTER, ALLY, 1, rnd),
        air:
          float([ALLY[0], ALLY[1] - 36], "+82") +
          note("no item held, or Energy full: the plain climb"),
      }),
    ],
    captions: [
      castCap("5 energy, 0.75 s, 4 s recharge") +
        " The urn in the off hand is board D's held look, the ritual's own.",
      "The land with the urn held: the run leaves the reaching hand as always; the held urn in the off hand is untouched by the cast and the run. The two hands do two things, and that is the row's read: the heal is the reaching hand's, the memory the held one's.",
      "The urn beat: an energy-gain on the caster sets energy on the frame, and board D's lid lights for the frame with a flake off it, at the caster (casterBounds). It keys on the event, not on the held status: at full Energy the gain sends nothing, and nothing plays. Accepted.",
      "No item held: no energy, the plain climb. Soothing Memories is then one of the family's heals, told from Spirit Light only by the price's absence (and that is also Spirit Light with a spirit near). At game zoom the lid's light is 4 u: a close read only; the float carries it, § Reads apart.",
    ],
  });

  // 8 Ghostmirror Light
  const other = /** @type {Actor} */ ({ x: OTHER[0], y: OTHER[1], team: FRIEND, health: 0.4 });
  rows.push({
    name: "Ghostmirror Light: heal 75 on another ally; when a spirit of any team is in earshot of the caster, the caster is healed 75 too",
    beats: [
      castPanel(
        1,
        OTHER,
        [other],
        spiritAt(SP, 0.9) + note("single-other-ally: never the caster itself"),
      ),
      scene({
        actors: [caster(), other],
        mid: spiritAt(SP, 0.9) + V.handRun(CASTER, OTHER, 0.42, rnd),
      }),
      scene({
        actors: [caster({ over: V.mend(CASTER, 0.9, rnd) }), other],
        mid:
          spiritAt(SP, 0.9) + V.handRun(CASTER, OTHER, 1, rnd) + V.mirrorRun(OTHER, CASTER, 1, rnd),
        air:
          float([OTHER[0], OTHER[1] - 36], "+75") +
          float([CASTER[0], CASTER[1] - 36], "+75") +
          note("a caster hit with healed: the mirror"),
      }),
      scene({
        actors: [caster(), other],
        mid: V.handRun(CASTER, OTHER, 1, rnd),
        air:
          float([OTHER[0], OTHER[1] - 36], "+75") +
          note("no spirit near, or the caster at full: the plain climb"),
      }),
    ],
    captions: [
      castCap("5 energy, 1 s, 3 s recharge") +
        " The target is another ally: Ghostmirror cannot be cast on oneself.",
      runCap,
      "The mirror: when a spirit stood in earshot of the caster and the caster was hurt, the message carries a second heal hit, on the caster. A second run leaves the ally's feet beside the first, back along the ground to the caster, and the mend climbs the caster. Two bodies, one message: the join is allowed. The spirit is not lit.",
      "No spirit near, or a spirit near and the caster at full Health: one hit, the plain climb. Accepted: the mirror is the caster's heal, not the spirit's presence. At game zoom the return trail is the longest mark on the board (the whole distance back) and reads from across the arena, § Reads apart.",
    ],
  });

  // 9 Draw Spirit
  const farSpot = /** @type {Pt} */ ([218, 70]);
  const beside = /** @type {Pt} */ ([CASTER[0] + 28 * S, CASTER[1] + 2]); // two radii out
  rows.push({
    name: "Draw Spirit (no attribute): an allied spirit is moved beside the caster, keeping its owner and its timer",
    beats: [
      castPanel(
        0.25,
        farSpot,
        [{ x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }],
        spiritAt(farSpot, 0.8, "pain") + note("allied-spirit: the hand reaches for the far spirit"),
      ),
      scene({
        actors: [caster(), { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }],
        mid: V.standUp("pain", beside, [1, 0.2], FRIEND, 0.1, rnd),
        air:
          ctext(farSpot[0], farSpot[1] - 10, "gone: the body snaps", 7.5, C.inkDim) +
          note("teleported is no hit; the far spot shows nothing"),
      }),
      scene({
        actors: [caster(), { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }],
        mid: V.standUp("pain", beside, [1, 0.2], FRIEND, 0.55, rnd),
        air: note("emptyTarget: the spirit is the hit, where it stands now"),
      }),
      scene({
        actors: [caster(), { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }],
        mid: V.standUp("pain", beside, [1, 0.2], FRIEND, 1, rnd) + spiritBar(beside, 0.8, S),
        air: note("standing: board A's spirit, its own kind, bar and timer"),
      }),
    ],
    captions: [
      "The cast (5 energy, 0.25 s, 5 s recharge): the reaching hand at the far spirit, the core point in the palm. The skill-used targets the spirit, so onCaster is false; the cast hook plays at the caster as always.",
      "The snap: the sim moves the spirit beside the caster (stepBeside) and sends a teleported, which the renderer does not read; liftActors draws the snapshot position straight, so the body jumps. Where it came from is not on the frame. Cut (recommended): nothing at the old spot, no trail; a web-only moved-from read would be the developer's, as step was.",
      "The arrival: with emptyTarget the spirit is a hit where it stands now, and it stands up out of ash gathering at its feet, short and thin at first. No stake (board A's bind drives one in on the cast) and nothing falls from the air (Lively's condense): the ground gives it back. The one spirit on the board that is lit, because the message names it.",
      "Standing: board A's spirit as it was, its kind, mark, bar and timer unchanged, two radii (28 u) beside the caster, where stepBeside puts it (on the caster itself with no line of sight to that spot). The timer is the status's and keeps running. Draw Spirit on a spirit already beside the caster: the same snap to the same place and the same arrival.",
    ],
  });

  // 10 Cautery Signet
  const party = [
    /** @type {Actor} */ ({ x: OTHER[0], y: OTHER[1], team: FRIEND, health: 0.6 }),
    /** @type {Actor} */ ({ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.5 }),
    /** @type {Actor} */ ({ x: 150, y: 70, team: FRIEND, health: 0.7 }),
  ];
  const cleared = party.map((a) => ({ ...a, over: V.cleanse([a.x, a.y], 0.8, rnd) }));
  rows.push({
    name: "Cautery Signet (elite, no attribute): every condition off the caster and the whole party at any range; the caster burns 1 s per condition it lost",
    beats: [
      scene({
        actors: [
          caster({ cast: 0.62, conditioned: true, over: V.handCast(CASTER, OTHER, 0.62, rnd) }),
          ...party.map((a) => ({ ...a, conditioned: true })),
        ],
        air: note("2 s signet; onCaster true"),
      }),
      scene({
        actors: [caster({ over: V.cleanse(CASTER, 0.8, rnd) }), ...cleared],
        air: note("removalHits: the cleanse at each cleared body, any range"),
      }),
      scene({
        actors: [
          caster({ over: V.cleanse(CASTER, 1, rnd) + V.sear(CASTER, 0.8, rnd) }),
          ...cleared,
        ],
        air: note("burned on the caster's hit: the sear at the chest"),
      }),
      scene({
        actors: [caster({ cast: 1, over: V.handCast(CASTER, OTHER, 1, rnd) }), ...party],
        air: note("nothing removed: no hits, no Burning; nothing plays"),
      }),
    ],
    captions: [
      "The cast (no cost, 2 s, 15 s recharge, elite): a signet, so no Energy; the hand still gathers, the family's cast. The skill-used targets the caster (onCaster true), which matters at the end: with no hits, playsAtCaster plays the impact on the caster alone.",
      "The cleanse: every status-removed is a hit only with removalHits, and at any range (hitBounds). Board C's cleanse plays at each body that lost something: two flakes off the shoulders, there and nowhere else. No thread to the far party members: the signet reaches them as Kaolai's drop does, by message, not by ash.",
      "The sear: the caster's hit carries burned, and the conditions it took off the party close in on its chest as dark flakes and char there, a dark smudge growing under them. Never sized by burnSeconds; the flames themselves are the renderer's Burning. Apart from a Fire Magic burn (orange, flame) by being ash gone black.",
      "Nothing to remove, on anyone: no status-removed, no Burning (the sim sends none at zero), no hits, and playsAtCaster offers the caster alone. Decided: nothing plays. The cast already showed the gather; a dry spark would say something happened when nothing did. The signet's recharge is the player's cost of a miss.",
    ],
  });
}

// ---- the layout -----------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 6;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["the cast", "the land, the run", "the climb, the payoff", "the helper lit, or not"];

// ---- the r+8 margin, measured --------------------------------------------------------------

/**
 * The kit's rising marks against the bar line (r+8) over the eight facings,
 * in units, positive under the bar: the cast's core point on the clamped
 * hand, the sear's first ring, the boon light's flakes, and board C's mend
 * at its last frame, measured for the record. A crossing by a mark of this
 * board fails the render.
 */
const R8 = (() => {
  const V1 = spiritHealVocab(1);
  const c = /** @type {Pt} */ ([0, 0]);
  const bar = -(BODY + 8);
  /** @type {{ mark: string, deg: number, margin: number }[]} */
  const out = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * V1.TAU;
    const d = /** @type {Pt} */ ([Math.cos(ang), Math.sin(ang)]);
    const t = /** @type {Pt} */ ([d[0] * 60, d[1] * 60]);
    const deg = Math.round((ang * 180) / Math.PI);
    const h = V1.castHand(c, d);
    out.push({ mark: "cast point", deg, margin: h[1] - V1.CAST_CORE - bar });
    out.push({ mark: "raw hand", deg, margin: V1.handOf(c, d)[1] - V1.CAST_CORE - bar });
    const hd = V1.boonHand(c, t);
    out.push({ mark: "boon flakes", deg, margin: hd[1] - V1.BOON_RISE - bar });
  }
  const ch = V1.chest(c);
  out.push({ mark: "sear ring", deg: 0, margin: ch[1] - 9 * 0.5 - 1.6 - bar });
  const mendTop = -18 - (2.8 + 1.4);
  const mend = mendTop - bar;
  const mine = out.filter((r) => r.mark !== "raw hand");
  const worst = mine.reduce((a, b) => (b.margin < a.margin ? b : a));
  const rawWorst = out
    .filter((r) => r.mark === "raw hand")
    .reduce((a, b) => (b.margin < a.margin ? b : a));
  const crossing = mine.filter((r) => r.margin < 0);
  if (crossing.length > 0)
    throw new Error(
      `over the bar line: ${crossing.map((r) => `${r.mark} at ${String(r.deg)} deg by ${f(-r.margin)} u`).join(", ")}`,
    );
  return { worst, rawWorst, mend };
})();
console.log(
  `r+8: worst ${R8.worst.mark} ${f(R8.worst.margin)} u under at ${String(R8.worst.deg)} deg; unclamped hand would be ${f(-R8.rawWorst.margin)} u over at ${String(R8.rawWorst.deg)} deg; board C's mend crown ${f(-R8.mend)} u over at its last frame`,
);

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

// ---- row 11: the floors ------------------------------------------------------------------

/** The kit on a floor: a hand run with its price, a drain from a spirit, a sear. @param {boolean} rimmed */
const kitOn = (rimmed) => {
  const rnd = prng(900);
  const hc = /** @type {Pt} */ ([50, 160]);
  const al = /** @type {Pt} */ ([132, 170]);
  const sp = /** @type {Pt} */ ([120, 70]);
  const al2 = /** @type {Pt} */ ([222, 120]);
  const se = /** @type {Pt} */ ([226, 186]);
  return scene({
    actors: [
      { x: hc[0], y: hc[1], team: FRIEND, health: 0.55, bar: false },
      { x: al[0], y: al[1], team: FRIEND, health: 0.5, bar: false },
      { x: al2[0], y: al2[1], team: FRIEND, health: 0.5, bar: false },
      { x: se[0], y: se[1], team: FRIEND, health: 0.7, bar: false, over: V.sear(se, 0.8, rnd) },
    ],
    mid:
      V.price(hc, dir(hc, al), 0.8, rnd, rimmed) +
      V.handRun(hc, al, 1, rnd, 1, rimmed) +
      V.spirit("shelter", sp, [1, 0.3], FRIEND, {}) +
      V.drain(sp, al2, 1, rnd, 1, rimmed),
  });
};

extraRow(
  rows.length,
  "The floors: the kit on the palest and the darkest shipped floors (rimmed ash on the dark two, #5289)",
  [
    [
      kitOn(false),
      "Heavenly ground #e8dfc8: the ash is darker than the floor, the spout and the run read as grey on pale stone, and the price's dark ring is the board's strongest mark here. The sear's smudge reads black on the pale body. The core stub is the one light thing.",
      HEAVENLY,
    ],
    [
      kitOn(false),
      "Wet sand #878472: the risk, as on every Spirit board. The flakes share the sand's value, so the run is carried by its dark trail and its count and the spout by its pale line; the price's ring is darker than the sand and holds. The mend's core and the sear's smudge carry the climb and the burn.",
      WET_SAND,
    ],
    [
      kitOn(true),
      "Training Ground grass #353926: every flake takes the pale rim, the spout and the run included, and the climb reads as a bright thread on the dark body. The price's dark ring is lost in the grass and its lifted flakes carry it; the sear's smudge is lost too, and the char flakes are rimmed (the family's rule).",
      TRAIN,
    ],
    [
      kitOn(true),
      "The hall #3a3834: rimmed ash against near-black reads from across the arena. The dark trail of the run vanishes and the rimmed flakes draw the line; the drain's take at the spirit is its flakes alone. Nothing on the board depends on a dark mark on a dark floor.",
      HALL,
    ],
  ],
);

// ---- row 12: reads apart, the eight heals at game zoom -----------------------------------------

{
  const rnd = prng(1201);
  const Z = 1;
  const V1 = spiritHealVocab(1);
  /** @type {Actor[]} */
  const minis = [];
  let marks = "";
  let labels = "";
  /** @type {Array<[string, (c: Pt, a: Pt, o: Pt, sp: Pt) => string, (c: Pt, a: Pt, sp: Pt) => Partial<Actor>]>} */
  const tells = [
    ["Mend B&S", (c, a) => V1.handRun(c, a, 1, rnd), (c, a) => ({ over: V1.cleanse(a, 0.8, rnd) })],
    [
      "Spirit Light",
      (c, a) => V1.price(c, dir(c, a), 1, rnd) + V1.handRun(c, a, 1, rnd),
      () => ({}),
    ],
    [
      "Wielder's",
      (c, a) => V1.handRun(c, a, 1, rnd),
      (c, a) => ({ over: V1.boonLight(a, [a[0] + 40, a[1] + 10], 0.9, rnd) }),
    ],
    [
      "Grip",
      (c, a) => V1.handRun(c, a, 1, rnd),
      (c, a) => ({ over: V1.gripCleanse(a, [a[0] + 40, a[1] + 10], 0.8, rnd) }),
    ],
    [
      "Flesh",
      (c, a) => V1.price(c, dir(c, a), 1, rnd) + V1.handRun(c, a, 1, rnd),
      () => ({ fade: 0.8 }),
    ],
    [
      "Transfer",
      (c, a, o, sp) => V1.spirit("shelter", sp, [1, 0.3], FRIEND, {}) + V1.drain(sp, a, 1, rnd),
      () => ({}),
    ],
    ["Soothing", (c, a) => V1.handRun(c, a, 1, rnd), () => ({})],
    [
      "Ghostmirror",
      (c, a) => V1.handRun(c, a, 1, rnd) + V1.mirrorRun(a, c, 1, rnd),
      (c) => ({ over: V1.mend(c, 0.9, rnd) }),
    ],
  ];
  tells.forEach(([name, mid, allyExtra], i) => {
    const col = i % 4,
      row = Math.floor(i / 4);
    const cx = 32 + col * 62,
      cy = 78 + row * 92;
    const c = /** @type {Pt} */ ([cx - 20, cy]);
    const a = /** @type {Pt} */ ([cx + 22, cy - 4]);
    const sp = /** @type {Pt} */ ([cx - 18, cy - 44]);
    const o = /** @type {Pt} */ ([cx + 22, cy - 4]);
    const casterExtra =
      name === "Soothing"
        ? { over: V1.heldAshes("kaolai", c, a, rnd, { lit: true }) }
        : name === "Ghostmirror"
          ? allyExtra(c, a, sp)
          : {};
    minis.push({ x: c[0], y: c[1], team: FRIEND, health: 0.7, bar: false, ...casterExtra });
    minis.push({
      x: a[0],
      y: a[1],
      team: FRIEND,
      health: 0.5,
      bar: false,
      ...(name === "Ghostmirror" ? {} : allyExtra(c, a, sp)),
    });
    marks += mid(c, a, o, sp);
    labels += ctext(cx, cy + 34, name, 7, C.inkDim);
  });
  const atGame = scene({ Z, actors: minis, mid: marks, air: labels });

  // the extents, measured off the kit at 1 px/u
  const c0 = /** @type {Pt} */ ([0, 0]);
  const spoutLen = Math.hypot(
    V1.castHand(c0, [1, 0])[0] - V1.footOf(c0, [1, 0], 1.1)[0],
    V1.castHand(c0, [1, 0])[1] - V1.footOf(c0, [1, 0], 1.1)[1],
  );
  const boonLen = Math.hypot(
    V1.hand(c0, [60, 0])[0] - V1.chest(c0)[0],
    V1.hand(c0, [60, 0])[1] - V1.chest(c0)[1],
  );
  const takeW = 18;
  console.log(
    `extents at 1 px/u: spout ${f(spoutLen)} u, boon fork ${f(boonLen)} u, take ring ${String(takeW)} u wide, lid light 4 u, grip drop 2 flakes of 1.4 u, cleanse 2 flakes of 1.4 u`,
  );

  // the heals of others, at study zoom
  const h1 = /** @type {Pt} */ ([64, 176]);
  const h2 = /** @type {Pt} */ ([150, 176]);
  const h3 = /** @type {Pt} */ ([232, 176]);
  const hc = /** @type {Pt} */ ([28, 110]);
  const nc = /** @type {Pt} */ ([110, 100]);
  const others = scene({
    actors: [
      { x: hc[0], y: hc[1], team: FRIEND, health: 0.7, bar: false },
      { x: nc[0], y: nc[1], team: FRIEND, health: 0.7, bar: false },
      { x: h1[0], y: h1[1], team: FRIEND, health: 0.5, bar: false },
      { x: h2[0], y: h2[1], team: FRIEND, health: 0.5, bar: false },
      { x: h3[0], y: h3[1], team: FRIEND, health: 0.5, bar: false },
    ],
    mid: V.handRun(hc, h1, 1, rnd) + V.necroHeal(nc, h2, rnd),
    air:
      V.monkHeal(h3, rnd) +
      note("left: Ritualist, ash off the ground", 14) +
      note("middle: Necromancer, violet, through the air", 23) +
      note("right: Monk, gold, from above", 32),
  });

  // the raises
  const r1 = /** @type {Pt} */ ([42, 110]);
  const r2 = /** @type {Pt} */ ([120, 110]);
  const r3 = /** @type {Pt} */ ([206, 110]);
  const r4 = /** @type {Pt} */ ([170, 188]);
  const fc = /** @type {Pt} */ ([60, 186]);
  const raises = scene({
    actors: [
      {
        x: r1[0],
        y: r1[1],
        team: FRIEND,
        health: 0.63,
        fade: 0.75,
        bar: false,
        over: V.condense(r1, 0.75, rnd),
      },
      {
        x: r2[0],
        y: r2[1],
        team: FRIEND,
        health: 0.7,
        fade: 0.75,
        bar: false,
        over: V.pactRaise(r2, [r2[0] - 60, r2[1] + 20], 0.75, rnd),
      },
      { x: r3[0], y: r3[1], team: FRIEND, health: 0.6, fade: 0.75, bar: false },
      { x: fc[0], y: fc[1], team: FRIEND, health: 0.36, bar: false },
      { x: r4[0], y: r4[1], team: FRIEND, health: 0.36, fade: 0.8, bar: false },
    ],
    mid:
      V.urn([r1[0] - 24, r1[1] + 12], 1, [1, 0], 0.9) +
      V.ashOut([r1[0] - 24, r1[1] + 12], r1, 1, rnd) +
      V.price(fc, dir(fc, r4), 1, rnd) +
      V.handRun(fc, r4, 1, rnd),
    air:
      V.monkHeal(r3, rnd) +
      note("top left: Lively, the urn and the condense", 14) +
      note("top middle: Death Pact, the chain", 23) +
      note("top right: Monk, from above", 32) +
      note("bottom: Flesh of My Flesh, the hand run and the price", 41),
  });

  // the drains, five of them: source on top, taker below
  const xs = [30, 80, 130, 180, 230];
  const TOPY = 82,
    BOTY = 180;
  const sp3 = /** @type {Pt} */ ([xs[2], BOTY]);
  const sp4 = /** @type {Pt} */ ([xs[3], TOPY]);
  const steals = scene({
    actors: [
      { x: xs[0], y: TOPY, team: C.foe, health: 0.7, bar: false },
      { x: xs[0], y: BOTY, team: FRIEND, health: 0.6, bar: false },
      { x: xs[1], y: TOPY, team: C.foe, health: 0.7, bar: false },
      {
        x: xs[1],
        y: BOTY,
        team: FRIEND,
        health: 0.6,
        bar: false,
        over: V.heldAshes("khanhei", [xs[1], BOTY], [xs[1], TOPY], rnd, {}),
      },
      { x: xs[2], y: TOPY, team: C.foe, health: 0.7, bar: false },
      { x: xs[3], y: BOTY, team: FRIEND, health: 0.5, bar: false },
      { x: xs[4], y: TOPY, team: C.foe, health: 0.7, bar: false },
      { x: xs[4], y: BOTY, team: FRIEND, health: 0.6, bar: false },
    ],
    mid:
      V.stealBack([xs[0], TOPY], [xs[0], BOTY], 1, rnd) +
      V.bite([xs[1], TOPY], [xs[1], BOTY], 0.6, rnd) +
      V.spirit("shelter", sp3, [0, -1], FRIEND, {}) +
      V.leechTake([xs[2], TOPY], sp3, [0, -1], 1, rnd) +
      V.spirit("shelter", sp4, [0, 1], FRIEND, {}) +
      V.drain(sp4, [xs[3], BOTY], 1, rnd) +
      V.necroSteal([xs[4], TOPY], [xs[4], BOTY], 1, rnd),
    air:
      note("1 board C's steal back: foe to bearer", 14) +
      note("2 board D's bite: attacker to holder", 23) +
      note("3 board D's leech: foe to spirit", 32) +
      note("4 board E's drain: spirit to ally", 41) +
      note("5 Necromancer: foe to caster, through the air", 50),
  });

  extraRow(
    rows.length + 1,
    "Reads apart: the eight heals at game zoom; the heals, the raises and the drains of others",
    [
      [
        atGame,
        `At 1 px/u the eight are one heal: spout (${f(spoutLen)} u), trail, climb. Tells that read: the price's ring at the caster (${String(takeW)} u: Spirit Light, Flesh), a run from a spirit (Transfer) or to a corpse (Flesh), the return trail (Ghostmirror), the fork (${f(boonLen)} u). Drop, lid light and cleanse (1.4 to 4 u) are close reads: Mend Body and Soul, Grip and Soothing share the family look; floats tell.`,
        STUDY,
      ],
      [
        others,
        "Three professions' heals. The Ritualist's rises off the ground: the spout, the trail, the climb from the hem, grey ash and a green core. The Necromancer's goes through the air, violet, caster's hand to the ally's chest in an arc (the Blood boards'). The Monk's falls from above, gold, no ground at all (#5371, #5383). Direction and ground tell them apart before hue does.",
        STUDY,
      ],
      [
        raises,
        "Four raises. Lively's condense: the urn tipped where it fell, its ash fanning to the dead, who stands out of ash gathering on the spot; no caster mark. The pact's: a chain out of the ground beside the ally, locked at the chest. The Monk's: gold from above. Flesh of My Flesh: the hand run to a corpse, the price at the caster's hem, the one raise that visibly costs the caster.",
        STUDY,
      ],
      [
        steals,
        "Five drains, left to right: board C's steal back, foe to bearer along the ground; D's bite, the barb lit over the attacker's weapon hand, flakes off it to the holder; D's leech, foe to the spirit that shot it, the hook lit; E's drain, the take at a spirit's feet, the run to an ally, the climb; the Necromancer's, through the air, violet. Transfer alone starts at a spirit and ends in a heal.",
        STUDY,
      ],
    ],
  );
}

// ---- row 13: reads apart II, the cleanses and the arrivals ----------------------------------

{
  const rnd = prng(1250);
  const V1 = spiritHealVocab(1);
  const b1 = /** @type {Pt} */ ([45, 128]);
  const b2 = /** @type {Pt} */ ([125, 128]);
  const b2t = /** @type {Pt} */ ([185, 128]);
  const b3 = /** @type {Pt} */ ([205, 128]);
  const cleanses = scene({
    actors: [
      { x: b1[0], y: b1[1], team: FRIEND, health: 0.6, bar: false, over: V.cleanse(b1, 0.8, rnd) },
      {
        x: b2[0],
        y: b2[1],
        team: FRIEND,
        health: 0.6,
        bar: false,
        over: V.gripCleanse(b2, b2t, 0.8, rnd),
      },
      { x: b3[0], y: b3[1], team: FRIEND, health: 0.6, bar: false, over: V.sear(b3, 0.8, rnd) },
    ],
    mid: V.wornWeapon(b2, b2t, "vital", rnd, {}),
    air:
      note("left: board C's cleanse, two flakes off the shoulders", 14) +
      note("middle: the grip cleanse, one flake off the weapon hand", 23) +
      note("right: the sear, the char at the chest", 32),
  });
  // Cautery at game zoom beside Mend Body and Soul's cleanse
  const cc = /** @type {Pt} */ ([70, 150]);
  const party1 = [
    /** @type {Pt} */ ([40, 60]),
    /** @type {Pt} */ ([110, 80]),
    /** @type {Pt} */ ([150, 190]),
  ];
  const mc = /** @type {Pt} */ ([180, 70]);
  const ma = /** @type {Pt} */ ([225, 110]);
  const cleansesGame = scene({
    Z: 1,
    actors: [
      { x: cc[0], y: cc[1], team: FRIEND, health: 0.7, bar: false, over: V1.sear(cc, 0.8, rnd) },
      ...party1.map((p) => ({
        x: p[0],
        y: p[1],
        team: FRIEND,
        health: 0.6,
        bar: false,
        over: V1.cleanse(p, 0.8, rnd),
      })),
      { x: mc[0], y: mc[1], team: FRIEND, health: 0.7, bar: false },
      { x: ma[0], y: ma[1], team: FRIEND, health: 0.5, bar: false, over: V1.cleanse(ma, 0.8, rnd) },
    ],
    mid: V1.handRun(mc, ma, 1, rnd),
    air:
      note("left: Cautery, the party at range, no run", 198) +
      note("right: Mend Body and Soul, the cleanse on the run's heels", 206),
  });
  // the arrivals at study zoom
  const ac = /** @type {Pt} */ ([45, 56]);
  const a1 = /** @type {Pt} */ ([45, 150]);
  const a2 = /** @type {Pt} */ ([125, 150]);
  const a3 = /** @type {Pt} */ ([205, 150]);
  const arrivals = scene({
    actors: [
      { x: ac[0], y: ac[1], team: FRIEND, health: 0.7, bar: false },
      {
        x: a3[0],
        y: a3[1],
        team: FRIEND,
        health: 0.5,
        fade: 0.6,
        bar: false,
        over: V.condense(a3, 0.6, rnd),
      },
    ],
    mid:
      V.bind(V.hand(ac, a1), a1, [1, 0.2], 0.7, "released", rnd) +
      V.arrive("pain", a1, [1, 0.2], FRIEND, 0.6, rnd) +
      V.standUp("pain", a2, [1, 0.2], FRIEND, 0.6, rnd) +
      V.urn([a3[0] - 24, a3[1] + 12], 1, [1, 0], 0.9),
    air:
      note("left: board A's bind, chains and stake, the spirit from above", 190) +
      note("middle: Draw Spirit, out of the ground, no stake", 198) +
      note("right: Lively, a player from above, the urn beside", 206),
  });
  // the arrivals at game zoom, arriving (top) and settled (bottom)
  const g = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x, y]);
  const arrivalsGame = scene({
    Z: 1,
    actors: [
      { x: 30, y: 70, team: FRIEND, health: 0.7, bar: false },
      { x: 110, y: 70, team: FRIEND, health: 0.7, bar: false },
      {
        x: 210,
        y: 70,
        team: FRIEND,
        health: 0.5,
        fade: 0.6,
        bar: false,
        over: V1.condense(g(210, 70), 0.6, rnd),
      },
      { x: 30, y: 160, team: FRIEND, health: 0.7, bar: false },
      { x: 110, y: 160, team: FRIEND, health: 0.7, bar: false },
      { x: 210, y: 160, team: FRIEND, health: 0.9, bar: false },
    ],
    mid:
      V1.bind(V1.hand(g(30, 70), g(70, 70)), g(70, 70), [1, 0], 0.7, "released", rnd) +
      V1.arrive("pain", g(70, 70), [1, 0], FRIEND, 0.6, rnd) +
      V1.standUp("pain", g(138, 70), [1, 0], FRIEND, 0.6, rnd) +
      V1.urn(g(190, 82), 1, [1, 0], 0.9) +
      V1.spirit("pain", g(70, 160), [1, 0], FRIEND, {}) +
      V1.spirit("pain", g(138, 160), [1, 0], FRIEND, {}),
    air:
      note("top: arriving; bottom: settled, bound and drawn alike", 198) +
      note("the drawn one stands 28 u from its caster, two radii", 206),
  });
  extraRow(
    rows.length + 2,
    "Reads apart II: the three cleanses and the three arrivals, at study zoom and at 1 px/u",
    [
      [
        cleanses,
        "Three ways a condition leaves. Board C's cleanse: two flakes off the shoulders, wherever a removal hit lands (Mend Body and Soul, Cautery's party). The grip cleanse: one flake off the weapon hand, where the cuff sits (Mending Grip). The sear: the conditions come in and char at the chest, a smudge under them (Cautery, the caster). The seat tells them: shoulders, hand, chest.",
        STUDY,
      ],
      [
        cleansesGame,
        "At 1 px/u Cautery is the one cleanse with no run: flakes lift off every cleared body at any range, nothing joins them, and the char sits on the caster. Mend Body and Soul's cleanse arrives on the run's heels and reads as the heal's. The sear's ring is 9 u closing to 2.5; the char smudge under it is the lasting read, the ring the beat.",
        STUDY,
      ],
      [
        arrivals,
        "Three arrivals. Board A's bind: chains from the caster's hand, the stake driven, the spirit condensing from above onto them. Draw Spirit's stand-up: no hand, no stake, nothing from the air; ash gathers at the new spot and the spirit rises out of it, short and thin. Lively's condense: a player, from the air, the tipped urn beside it. Above with chains, below, above with an urn.",
        STUDY,
      ],
      [
        arrivalsGame,
        "At 1 px/u the bound and the drawn spirit stand the same once settled (bottom); the difference is the second they arrive (top): chains and a stake under the bound one, bare gathered ash under the drawn one, 28 u from its caster, two radii. Lively's is a player, not a spirit: body, bar and fade-in are the renderer's; the urn and the ash are board D's.",
        STUDY,
      ],
    ],
  );
}

// ---- row 14: at full Health -------------------------------------------------------------------

{
  const rnd = prng(1400);
  const full = scene({
    actors: [caster(), ally({ health: 1, over: V.cleanse(ALLY, 0.8, rnd) })],
    mid:
      V.spirit("shelter", SP, [1, 0.25], FRIEND, {}) +
      spiritBar(SP, 0.6, S) +
      V.handRun(CASTER, ALLY, 1, rnd, 1, false, false),
    air: note("removed 1, healed 0: the trail, the cleanse, no climb"),
  });
  const boonFull = scene({
    actors: [caster(), ally({ health: 1 }), { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 }],
    mid:
      V.wornWeapon(ALLY, FOE, "vital", rnd, {}) + V.handRun(CASTER, ALLY, 1, rnd, 1, false, false),
    air: note("no hit: emptyTarget names the ally; the trail, no climb, no fork"),
  });
  const soothFull = scene({
    actors: [
      caster({ over: V.heldAshes("kaolai", CASTER, ALLY, rnd, { lit: true }) }),
      ally({ health: 1 }),
    ],
    mid: V.handRun(CASTER, ALLY, 1, rnd, 1, false, false),
    air:
      float([CASTER[0], CASTER[1] - 36], "+3", "#79c0ff") +
      note("energy on the frame: the lid lights; the urn is kept"),
  });
  const mirrorFull = scene({
    actors: [caster({ health: 0.6 }), { x: OTHER[0], y: OTHER[1], team: FRIEND, health: 1 }],
    mid:
      V.spirit("shelter", SP, [1, 0.25], FRIEND, {}) +
      spiritBar(SP, 0.6, S) +
      V.handRun(CASTER, OTHER, 1, rnd, 1, false, false) +
      V.mirrorRun(OTHER, CASTER, 1, rnd),
    air:
      float([CASTER[0], CASTER[1] - 36], "+75") +
      note("other at full: no climb; the mirror climbs the caster"),
  });
  extraRow(
    rows.length + 3,
    "At full Health: the hand gives, the trail runs, and only a body that took something climbs",
    [
      [
        full,
        "Mend Body and Soul on an ally at full Health with a condition and a spirit near: the heal applies nothing and sends no event (applyHeal returns before the push), the removal still lands. With removalHits the ally is a hit (removed 1, healed 0): the hand gives, the spout and the trail run, the cleanse lifts, nothing climbs. The climb keys on healed above 0, the family's rule from here on.",
        STUDY,
      ],
      [
        boonFull,
        "Wielder's Boon on a bearer at full Health: no heal, no event, no hit; without emptyTarget nothing plays and the cast looks like a misfire. The art sets emptyTarget on every hand heal, so the frame names the ally: the trail runs to its feet and stops. No climb, no fork, the cuff unlit: the bonus is a heal and there was none.",
        STUDY,
      ],
      [
        soothFull,
        "Soothing Memories on an ally at full Health while the caster holds Kaolai's urn: the energy-gain still fires, energy is set on the frame and the lid lights at the caster (casterBounds); the trail runs, nothing climbs. The urn is kept: the sim drops ashes only on an item-spell cast and Soothing Memories is a spell. At full Energy too: nothing lights, the trail alone.",
        STUDY,
      ],
      [
        mirrorFull,
        "Ghostmirror Light on another ally at full Health with a spirit near and the caster hurt: the ally's hit is missing and emptyTarget names it, the trail runs there without a climb; the caster's heal is the message's one real hit, so the mirror turns back and climbs the caster. Spirit Light and Spirit Transfer at full: rows 2 and 6, the price or the take, then the run without the climb.",
        STUDY,
      ],
    ],
  );
}

// ---- row 15: the stack -------------------------------------------------------------------------

{
  const rnd = prng(1301);
  // a heal landing under a mender's thread and board D's settle, the same second
  const sp = /** @type {Pt} */ ([150, 64]);
  const stack1 = scene({
    actors: [caster(), ally({ over: V.mend(ALLY, 1, rnd) + V.settle(ALLY, 0.9, rnd) })],
    mid:
      V.mendSpirit("recuperation", sp, [0, 1], FRIEND, {}) +
      V.mendThread(sp, ALLY, 1, rnd) +
      V.handRun(CASTER, ALLY, 1, rnd),
    air:
      float([ALLY[0], ALLY[1] - 36], "+96") +
      float([ALLY[0] + 24, ALLY[1] - 50], "+41") +
      float([ALLY[0] - 24, ALLY[1] - 50], "+80") +
      note("three heals, one ally, one second"),
  });
  // the boon on a bearer
  const stack2 = scene({
    actors: [
      caster(),
      ally({
        over:
          V.wornWeapon(ALLY, FOE, "vital", rnd, { lit: true }) + V.boonLight(ALLY, FOE, 0.9, rnd),
      }),
      { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
    ],
    mid: V.handRun(CASTER, ALLY, 1, rnd),
    air: note("the cuff lit by its own wear beat and the boon: one light"),
  });
  // Soothing while the urn is held: the two hands
  const stack3 = scene({
    actors: [
      caster({
        over:
          V.heldAshes("kaolai", CASTER, ALLY, rnd, { lit: true }) +
          V.ashDrift(V.seatOf(CASTER, ALLY).lidC, 2, [0.2, -1], 0.7, rnd, 0.9),
      }),
      ally(),
    ],
    mid: V.handRun(CASTER, ALLY, 1, rnd),
    air:
      float([ALLY[0], ALLY[1] - 36], "+82") +
      float([CASTER[0] - 20, CASTER[1] - 48], "+3", CAST_FILL) +
      note("the held urn stays; the heal is the other hand's"),
  });
  // Cautery while the caster wears a weapon spell
  const stack4 = scene({
    actors: [
      caster({
        over:
          V.wornWeapon(CASTER, FOE, "brutal", rnd, {}) +
          V.cleanse(CASTER, 1, rnd) +
          V.sear(CASTER, 0.8, rnd),
      }),
      { x: OTHER[0], y: OTHER[1], team: FRIEND, health: 0.6, over: V.cleanse(OTHER, 0.8, rnd) },
      { x: FOE[0], y: FOE[1], team: C.foe, health: 0.8 },
    ],
    air: note("the sear at the chest, the cuff on the hand: no overlap"),
  });
  extraRow(
    rows.length + 4,
    "The stack: three heals in one second, the boon on a bearer, the held urn, the sear on a weapon-spell bearer",
    [
      [
        stack1,
        "Three heals land on one ally within a second: a mender's thread (board C), board D's settle and the hand run. Each is its own message and art, and they share the climb: three threads up one torso would tangle, so the mend is drawn once per hit and the three show as three arrivals at the feet (thread head, pile, spout run). Floats tell the amounts; the art tells the sources.",
        STUDY,
      ],
      [
        stack2,
        "Wielder's Boon on a bearer: the cuff is board B's onBody and lights on its own wear beats; the boon's fork ends on the same cuff and lights it again. One light, two reasons, and the fork tells which. Nothing is moved: the cuff keeps its seat on the hand, the fork comes to it.",
        STUDY,
      ],
      [
        stack3,
        "Soothing Memories with the urn held: the off hand keeps Kaolai's urn through the cast and the run, the reaching hand does the heal. The urn beat (the lid lit, a flake off it) is the one time the two hands share a frame, and the frame still reads: the heal is at the ally, the memory at the hip. The held look's seat clamp (board D) keeps the lid under the bar.",
        STUDY,
      ],
      [
        stack4,
        "Cautery while the caster wears a weapon spell: the cuff sits on the weapon hand, low; the sear sits at the chest; board C's cleanse lifts off the shoulders. Three marks on one body, no two on the same seat. The weapon spell is not a condition and stays; the cuff is untouched.",
        STUDY,
      ],
    ],
  );
}

// ---- row 16: reduced motion ----------------------------------------------------------------

{
  const rnd = prng(1401);
  extraRow(
    rows.length + 5,
    "Reduced motion: every beat is its last frame; nothing spills, runs, climbs or chars",
    [
      [
        scene({
          actors: [caster(), ally({ over: V.mend(ALLY, 1, rnd) })],
          mid: V.handRun(CASTER, ALLY, 1, rnd, 1, false, false),
        }),
        "The hand run as a still: the spout laid whole from hand to ground, the trail whole with its head at the ally's feet, the mend settled at the chest. Drawn once for the art's life, then gone. The flakes do not fall; the three at the ally's feet are drawn where they land.",
        STUDY,
      ],
      [
        scene({
          actors: [caster({ health: 0.55 }), ally({ over: V.mend(ALLY, 1, rnd) })],
          mid:
            V.price(CASTER, dir(CASTER, ALLY), 1, rnd) +
            V.handRun(CASTER, ALLY, 1, rnd, 1, false, false),
        }),
        "The price as a still: the take's dark ring at the hem and its flakes drawn scattered, no lift. Beside the laid run it still says the heal cost something, which is the read. Spirit Light with a spirit near shows the same still without the ring.",
        STUDY,
      ],
      [
        scene({
          actors: [caster()],
          mid:
            V.standUp("pain", [104, 158], [1, 0.2], FRIEND, 1, rnd) + spiritBar([104, 158], 0.8, S),
        }),
        "Draw Spirit as a still: the spirit standing beside the caster at full height with the gather drawn settled at its feet, for the art's life. It never rises; it is there. The snap is the sim's and happens either way.",
        STUDY,
      ],
      [
        scene({
          actors: [
            caster({ over: V.cleanse(CASTER, 1, rnd) + V.sear(CASTER, 1, rnd) }),
            { x: OTHER[0], y: OTHER[1], team: FRIEND, health: 0.6, over: V.cleanse(OTHER, 1, rnd) },
          ],
        }),
        "Cautery as a still: the cleanse's two flakes drawn lifted at each cleared body, the sear's smudge and char drawn closed at the chest. The Burning status over it is the renderer's own reduced-motion rule. Nothing removed: nothing, as in motion.",
        STUDY,
      ],
    ],
  );
}

if (longCaptions.length > 0)
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n${longCaptions.join("\n")}`);

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Ritualist slice, Restoration board E: the heals. Board C's mend from the caster's hand; only the named helper is lit",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); reads-apart at 1 px/unit. Numbers: catalog/ritualist.ts, rank 12. Body, rings, bars, pips, floats and standing spirits: the renderer's and boards A to D's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `ash ${SPIRIT.ash} (flakes, trails, the spout's fall) · ash dark ${SPIRIT.ashDark} (the trail, the price's ring, the sear's char) · ash pale ${SPIRIT.ashPale} (the spout's line, dark-floor rims)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `green ${SPIRIT.green}, core ${SPIRIT.core}: the renderer's, spent on the cast's point, the trail's head, the climb and the boon's fork · no new hue; Necromancer violet and Monk gold are drawn only to read apart from`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · cast hand clamped to r+${f(V.BAR - V.CAST_CORE - 0.8)} u · spout to the foot 1.1 radii out · run trail 1.6 u wide · climb hem to chest · price ring 18 by 6 u · sear ring 9 u closing to 2.5 · r+8 worst margin ${f(R8.worst.margin)} u (${R8.worst.mark})`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-spirit-heals-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
