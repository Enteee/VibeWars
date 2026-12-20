// Study board for #5559: Restoration board C, the spirits and the weapon
// spells (Ritualist slice of #5273). Twelve skills: Recuperation, Life,
// Preservation, Rejuvenation, Recovery; Weapon of Warding, Spirit Light
// Weapon, Weapon of Remedy, Vengeful Weapon, Xinrae's Weapon, Resilient
// Weapon, Weapon of Shadow.
//
// The board chains on board A's kit (`spirit-study-vocab.mjs`) and board B's
// (`spirit-weapon-vocab.mjs`) through `spirit-mend-vocab.mjs`, which adds the
// five menders' marks, the lidded urn, the mend, the thread, Life's rain, the
// seven guards' tags, the guard band, the steal back and the cleanse. It sets
// the HEALING-SPIRIT language (a spirit's work runs out of it along the
// ground and climbs into the ally from the feet) that Channeling board F's
// spirits take, and puts board B's weapon-spell language on the DEFENSIVE
// weapon spells (the band across the blade at the hand, the one-link cuff
// of a steal-back).
//
// Every number is the catalog's at rank 12 (`catalog/ritualist.ts`,
// `statuses/ritualist.ts`), not the wiki's. A family row, five spirit rows
// (the bind, the arrival, the work, the departure), seven weapon-spell rows
// (the cast, the land, the worn, the work or the end), then the floors, two
// reads-apart rows and the stack with the reduced-motion stills.
//
//   node scripts/assets/5273-spirit-mend-study.mjs
//
// writes docs/art/5273-spirit-mend-study.png.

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
import { GUARDS, MENDERS, spiritMendVocab } from "./spirit-mend-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./spirit-mend-vocab.mjs").Mender} Mender */
/** @typedef {import("./spirit-mend-vocab.mjs").Guard} Guard */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = spiritMendVocab(S);
const { u, BODY, SPIRIT, TRAIN, HALL, WET_SAND, HEAVENLY, dir, at } = V;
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
 *   pips?: number, fade?: number }} Actor
 */

/** A player body at `Z` px/unit with what it wears: feet marks, the body, over marks, rings, bars, pips. @param {Actor} o @param {number} Z */
const figure = (o, Z) => {
  const { x, y } = o;
  const Wz = spiritMendVocab(Z);
  const r = BODY * Z;
  let s = o.under ?? "";
  s += Wz.player([x, y], o.team);
  if (o.enchanted) s += Wz.enchantRing([x, y]);
  s += o.over ?? "";
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
    // the renderer's regeneration pips, beside the bar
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
    // the renderer's condition icon, a small amber square over the bar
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
const float = (p, txt, col = "#ff7b72", size = 11) =>
  `<text x="${f(p[0])}" y="${f(p[1])}" font-family="DejaVu Sans" font-size="${String(size)}" font-weight="bold" text-anchor="middle" fill="${col}" stroke="#000" stroke-width="2" paint-order="stroke">${txt}</text>`;
/** Centred small label. @param {number} x @param {number} y @param {string} s @param {number} size @param {string} col */
const ctext = (x, y, s, size, col) =>
  `<text x="${f(x)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${String(size)}" text-anchor="middle" fill="${col}">${s}</text>`;

// ---- the places ------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([42, 158]);
const SPOT = /** @type {Pt} */ ([112, 126]); // where the spirit stands: the cast's end
const ALLY = /** @type {Pt} */ ([206, 166]); // the hurt ally
const ALLY2 = /** @type {Pt} */ ([200, 92]); // the second ally
const BEARER = /** @type {Pt} */ ([138, 126]); // the weapon spell's bearer, facing the foe
const WFOE = /** @type {Pt} */ ([218, 72]);
const FRIEND = C.friend;
/** The caster's casting hand, toward `d`. @param {Pt} c @param {Pt} d */
const HAND = (c, d) => V.step(at(c, 0, -4), d, R * 0.8);
const D_SPOT = dir(CASTER, SPOT);
const D_ALLY = dir(SPOT, ALLY);
const D_BEARER = dir(CASTER, BEARER);

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

/** The caster mid-cast. @param {number} t */
const caster = (t) => /** @type {Actor} */ ({ x: CASTER[0], y: CASTER[1], team: FRIEND, cast: t });
/** The bearer with a guard worn, facing the foe. @param {Guard} kind @param {() => number} rnd @param {Parameters<typeof V.wornGuard>[4]} [o] @param {Partial<Actor>} [extra] */
const bearer = (kind, rnd, o = {}, extra = {}) =>
  /** @type {Actor} */ ({
    x: BEARER[0],
    y: BEARER[1],
    team: FRIEND,
    over: V.wornGuard(BEARER, WFOE, kind, rnd, o),
    ...extra,
  });

// ---- row 0: the family ---------------------------------------------------------------

{
  const rnd = prng(7);
  const beats = [
    // the mend beside the Monk's heal
    scene({
      actors: [
        { x: 196, y: 150, team: FRIEND, health: 0.5 },
        { x: 62, y: 84, team: FRIEND, health: 0.5 },
      ],
      mid: V.mendSpirit(
        "preservation",
        /** @type {Pt} */ ([80, 176]),
        dir([80, 176], [196, 150]),
        FRIEND,
        { lit: true },
      ),
      air:
        V.mendThread([80, 176], [196, 150], 1, rnd) +
        V.monkHeal([62, 84], rnd) +
        ctext(62, 22, "a Monk's heal: light falls", 9, C.inkDim) +
        ctext(180, 206, "a spirit's mend: ash climbs", 9, C.inkDim),
    }),
    // the five marks on a standing mender, the strip beside
    (() => {
      let s = scene({
        actors: [],
        mid:
          V.mendSpirit("recuperation", /** @type {Pt} */ ([125, 118]), [1, 0], FRIEND) +
          spiritBar([125, 118], 0.9, S),
      });
      const kinds = /** @type {Mender[]} */ (Object.keys(MENDERS));
      kinds.forEach((k, i) => {
        const p = /** @type {Pt} */ ([37 + i * 44, 190]);
        s += V.mendMark(k, p, 1.6);
        s += ctext(p[0], 210, MENDERS[k].mark.replace("the ", ""), 8, C.inkDim);
      });
      s += ctext(125, 36, "board A's figure and stances; the mark is the kind", 9, C.inkDim);
      return s;
    })(),
    // the guard at study zoom, the seven tags beside
    (() => {
      let s = scene({ actors: [bearer("warding", prng(11))] });
      const kinds = /** @type {Guard[]} */ (Object.keys(GUARDS));
      kinds.forEach((k, i) => {
        const p = /** @type {Pt} */ ([27 + i * 33, 192]);
        s += V.guardTag(k, p, 1.5);
        s += ctext(p[0], 211, GUARDS[k].mark.replace("the ", ""), 7, C.inkDim);
      });
      s +=
        ctext(BEARER[0], 30, "the band ACROSS the blade at the hand", 9, C.inkDim) +
        ctext(BEARER[0], 42, "board B's cuff and tag", 9, C.inkDim);
      return s;
    })(),
    // Life's lidded urn beside Restoration's open one
    scene({
      actors: [],
      mid:
        V.mendSpirit("life", /** @type {Pt} */ ([80, 130]), [1, 0], FRIEND) +
        spiritBar([80, 130], 0.9, S) +
        V.spirit("restoration", /** @type {Pt} */ ([180, 134]), [1, 0], FRIEND) +
        spiritBar([180, 134], 0.9, S),
      air:
        ctext(80, 192, "Life: lidded, nothing leaks", 9, C.inkDim) +
        ctext(166, 208, "Restoration: open, green mouth", 9, C.inkDim),
    }),
  ];
  rows.push({
    name: "The family: a bound spirit mends. Its ash runs along the ground and climbs into the ally; a guard is laid across the blade at the hand",
    beats,
    captions: [
      `the mend: a spirit's heal leaves it as ash running along the ground (board A's run) and climbs the ally from the feet: ash condenses at the hem, a core thread rises to the chest and settles in. The Monk's heal falls from above in gold light; Spirit rises from the ground in grey ash. Both ends of the thread are one message's: the spirit its source, the ally its target.`,
      `the menders: board A's figure and stances as they are. The aura spirits stand in three stakes, Preservation (one ally at a time) on one stake facing its pick, Life on the urn. The chest mark names the kind, iron on ash, lit when the work happens: the ladder (pips), the hourglass (seconds lived), the drop (one heal), the pulse (a second), the taper (a condition running out).`,
      `the guard: board B's cuff shut at the weapon hand with its tag outward, and the band laid ACROSS the blade at the hand, a bar of ash like a crossguard, where board B's bands run along the blade to the tip. A power in the edge runs; a guard on the hand bars. Seven tags, one a spell. The three steal-backs wear one link, board B's one-use rule (Ghostly).`,
      `the two urns: Life stands on board A's urn under an iron LID, shut while it lives, because it does nothing alive; Restoration's stands open with its green mouth. At its end Life's lid lifts and its ash goes UP out of the urn and rains onto the living it heals; Restoration tips and pours along the ground to the dead it raises. Same stance, two ends.`,
    ],
  });
}

// ---- rows 1 to 5: the spirits ------------------------------------------------------

/**
 * @typedef {{ title: string, bind: (rnd: () => number) => string, bindCap: string, arrive: (rnd: () => number) => string, arriveCap: string,
 *   work: (rnd: () => number) => string, workCap: string, depart: (rnd: () => number) => string, departCap: string }} Def
 */

/** The bind panel: the caster laying the chain to the ground, the stance faint where the spirit will stand. @param {Mender} kind @param {() => number} rnd */
const bindPanel = (kind, rnd) =>
  scene({
    actors: [caster(0.6)],
    air:
      V.bind(HAND(CASTER, D_SPOT), CASTER, D_SPOT, 0.6, "growing", rnd) +
      V.mendStance(kind, SPOT, D_ALLY, 0, 0.35),
  });
/** The arrival panel: the spirit three quarters condensed on its stance, the chain just snapped taut. @param {Mender} kind @param {() => number} rnd */
const arrivePanel = (kind, rnd) =>
  scene({
    actors: [caster(1)],
    air:
      V.bind(HAND(CASTER, D_SPOT), CASTER, D_SPOT, 1, "released", rnd) +
      V.mendArrive(kind, SPOT, D_ALLY, FRIEND, 0.8, rnd),
  });
const bindCap = (/** @type {string} */ numbers) =>
  `the bind: ${numbers}. Board A's cast: from the caster's hand the chain is laid link by link to the ground, ash rising off the hand; the stance waits faint where the spirit will stand. The cast hook, at the caster.`;
const arriveCapAura = `the arrival: board A's. Ash gathers inward and the figure condenses onto three stakes, the chains snapping taut as the cast bar empties; the mark forms on the chest and lights once. The renderer sees a new binding-spirit body with skillId; the stance and the mark key on it. The range ring is the renderer's (auraRadius).`;

/** @type {Def[]} */
const spiritDefs = [
  {
    title: "Recuperation: allies in range gain +3 Health regeneration; level 8.2, 39 s",
    bind: (rnd) => bindPanel("recuperation", rnd),
    bindCap: bindCap("25 energy, 3 s, 45 s recharge"),
    arrive: (rnd) => arrivePanel("recuperation", rnd),
    arriveCap: arriveCapAura,
    work: (rnd) =>
      scene({
        actors: [
          { x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.6, pips: 3 },
          { x: ALLY2[0], y: ALLY2[1], team: FRIEND, health: 0.8, pips: 3 },
        ],
        mid:
          V.mendSpirit("recuperation", SPOT, D_ALLY, FRIEND) +
          spiritBar(SPOT, 0.9, S) +
          V.ring(SPOT, u(96)),
        air:
          ctext(SPOT[0], 196, "+3 pips: the renderer's, from the status", 9, C.inkDim) +
          (rnd() > 2 ? "" : ""),
      }),
    workCap: `the work: nothing on the wire. The aura is settled in #projectAuras with no status-applied; each ally in range wears recuperation in its snapshot and the renderer draws its regeneration pips. No thread, no mend: the standing spirit and the ring are the whole look. A worn mark on the allies waits on the ownStatusesOf aura walk (the developer's, see For the renderer).`,
    depart: (rnd) =>
      scene({
        actors: [{ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.9 }],
        air: V.mendDepart("recuperation", SPOT, D_ALLY, FRIEND, 0.5, rnd),
      }),
    departCap: `the departure, expired: 39 s. Board A's wind: the figure thins, the ash drifts up and away, the three chains go slack and the stakes stay a breath on a small pile. The ladder fades with the figure. Killed instead (164 health at level 8.2), the same with three snapped links on the ground.`,
  },
  {
    title:
      "Life: does nothing alive; on its end heals allies in range 5.8 per second it lived; level 8.2, 20 s flat",
    bind: (rnd) => bindPanel("life", rnd),
    bindCap: bindCap("10 energy, 3 s, 20 s recharge"),
    arrive: (rnd) => arrivePanel("life", rnd),
    arriveCap: `the arrival: onto the urn, board A's Restoration stance, but LIDDED: the iron lid sits on the mouth from the first frame, its knob up. The figure condenses onto it as onto stakes. No range ring: auraRadius is null (Life has no aura), and its burst radius is not on the wire, so none is drawn and none invented.`,
    work: (rnd) =>
      scene({
        actors: [{ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.4 }],
        mid: V.mendSpirit("life", SPOT, D_ALLY, FRIEND) + spiritBar(SPOT, 0.8, S),
        air:
          ctext(SPOT[0], 196, "shut for 20 s: nothing leaks, nothing heals", 9, C.inkDim) +
          (rnd() > 2 ? "" : ""),
      }),
    workCap: `the work: none while it lives. Life sends nothing and pays nothing for 20 s; the shut lid is the look and says so: the hurt ally beside it gets nothing yet. No thread, no mend, no ring. A foe who kills it early (164 health) cuts the seconds it lived, and the heal with them.`,
    depart: (rnd) =>
      scene({
        actors: [
          { x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.75 },
          { x: ALLY2[0], y: ALLY2[1], team: FRIEND, health: 0.9 },
        ],
        mid: V.mendDepart("life", SPOT, D_ALLY, FRIEND, 0.45, rnd, { lift: 1 }),
        air:
          V.lifeRain(SPOT, D_ALLY, [ALLY, ALLY2], 0.8, rnd) +
          float(at(ALLY, 0, -26), "+116", HEAL) +
          float(at(ALLY2, 0, -26), "+116", HEAL),
      }),
    departCap: `the end, the burst: one message, the OWNER its source, skillId ritualist.life, a heal per healed ally, no area, no spirit position. The lid lifts, ash rises out of the urn in a column and rains onto each healed ally, where the mend climbs; the figure leaves on the wind where it last stood. One column for a 6 or a 116: never a bigger rain for a bigger heal.`,
  },
  {
    title:
      "Preservation (elite): every 4 s heals the most hurt ally in range for 94; level 8.2, 90 s",
    bind: (rnd) => bindPanel("preservation", rnd),
    bindCap: bindCap("5 energy, 3 s, 20 s recharge, elite (no gold)"),
    arrive: (rnd) => arrivePanel("preservation", rnd),
    arriveCap: `the arrival: onto ONE stake, board A's shooter stance, facing the ally it will pick: Preservation works on one body at a time, as a shooter does, so it stands as one. The drop forms on the chest. No range ring: auraRadius is null (it holds no aura, it pulses), so the stance alone tells it from the three aura menders beside it.`,
    work: (rnd) =>
      scene({
        actors: [
          { x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.35 },
          { x: ALLY2[0], y: ALLY2[1], team: FRIEND, health: 0.8 },
        ],
        mid:
          V.mendSpirit("preservation", SPOT, D_ALLY, FRIEND, { lit: true }) +
          spiritBar(SPOT, 0.9, S),
        air: V.mendThread(SPOT, ALLY, 0.9, rnd) + float(at(ALLY, 0, -26), "+94", HEAL),
      }),
    workCap: `the work: every 4 s a skill message, the SPIRIT its source, skillId ritualist.preservation, one heal on the most hurt non-spirit ally. The thread runs along the ground from the spirit's feet to the ally's and the mend climbs; the drop lights. One message holds both ends: no timing join. Drawn from the source: needs casterBounds, the spirit as frame.caster.`,
    depart: (rnd) =>
      scene({
        actors: [{ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.9 }],
        air: V.mendDepart("preservation", SPOT, D_ALLY, FRIEND, 0.5, rnd, { snapped: true }),
      }),
    departCap: `the departure, killed: 90 s is long enough that a Preservation usually dies first. Board A's wind with the one chain snapped, two broken links by the stake. A full party at full health gets no pulse at all (applyHeal sends no heal at full Health): the message has no events and nothing is drawn. The 94 is the renderer's float.`,
  },
  {
    title:
      "Rejuvenation: every second heals each ally within earshot 8.6; the spirit pays 9 a heal; level 13, 78 s",
    bind: (rnd) => bindPanel("rejuvenation", rnd),
    bindCap: bindCap("10 energy, 3 s, 30 s recharge"),
    arrive: (rnd) => arrivePanel("rejuvenation", rnd),
    arriveCap: `the arrival: three stakes, board A's. The ring is the renderer's from auraRadius, and here it is EARSHOT (AREA_EARSHOT, not spirit range), a tighter circle than Recuperation's: the one spirit on the board whose ring tells it apart. The pulse forms on the chest.`,
    work: (rnd) =>
      scene({
        actors: [
          { x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.5 },
          { x: ALLY2[0], y: ALLY2[1], team: FRIEND, health: 0.7 },
        ],
        mid:
          V.mendSpirit("rejuvenation", SPOT, D_ALLY, FRIEND, { lit: true }) +
          spiritBar(SPOT, 0.7, S) +
          V.ring(SPOT, u(78)),
        air:
          V.mendThread(SPOT, ALLY, 0.85, rnd, 0.8) +
          V.mendThread(SPOT, ALLY2, 0.7, rnd, 0.8) +
          V.quietCrumble(SPOT, 0.5, rnd) +
          V.quietCrumble(SPOT, 0.8, rnd) +
          float(at(ALLY, 0, -26), "+9", HEAL) +
          float(at(ALLY2, 0, -26), "+9", HEAL) +
          float(at(SPOT, 0, -40), "-9"),
      }),
    workCap: `the work: a second, per hurt ally: a skill message sourced by the spirit with one heal (none at full Health), then a health-lost rejuvenation on the spirit. The thread runs to each healed ally; the pulse lights. The PAYMENT IS QUIET: one flake off the torso a payment, keyed on statusId rejuvenation, where board A's crumble (flakesFor, as shipped) would fall several times a second.`,
    depart: (rnd) =>
      scene({
        actors: [{ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.95 }],
        air:
          V.mendDepart("rejuvenation", SPOT, D_ALLY, FRIEND, 0.55, rnd) + V.ashPile(SPOT, 14, rnd),
      }),
    departCap: `the departure, spent: at level 13 the spirit has health for some thirty payments, and a hurt party spends it in under a minute: a death with no killer. The wind on a wide pile, the sign of an aura spirit that spent itself (board A's Shelter). The pile is the quiet flakes' sum, and it caps as board A's does.`,
  },
  {
    title: "Recovery: allies in range have conditions expire 44% faster; level 8.2, 54 s",
    bind: (rnd) => bindPanel("recovery", rnd),
    bindCap: bindCap("15 energy, 3 s, 30 s recharge"),
    arrive: (rnd) => arrivePanel("recovery", rnd),
    arriveCap: arriveCapAura,
    work: (rnd) =>
      scene({
        actors: [
          { x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.7, conditioned: true },
          { x: ALLY2[0], y: ALLY2[1], team: FRIEND, health: 0.8 },
        ],
        mid:
          V.mendSpirit("recovery", SPOT, D_ALLY, FRIEND) +
          spiritBar(SPOT, 0.9, S) +
          V.ring(SPOT, u(96)),
        air:
          ctext(
            SPOT[0],
            196,
            "the condition's icon runs out sooner; nothing says so",
            9,
            C.inkDim,
          ) + (rnd() > 2 ? "" : ""),
      }),
    workCap: `the work: CUT. A condition on an ally in range runs out 44% sooner, and nothing on the frame says so: no event, no amount, no field. Recovery pays nothing. The standing spirit, its ring and the taper are the whole look, as board A's Soothing. The renderer's condition icon and its timer do what they do.`,
    depart: (rnd) =>
      scene({
        actors: [{ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.8 }],
        air: V.mendDepart("recovery", SPOT, D_ALLY, FRIEND, 0.5, rnd),
      }),
    departCap: `the departure, expired: 54 s, board A's wind. Recovery, Recuperation and Rejuvenation leave alike: three stakes, a small pile. What told them apart standing (the mark; Rejuvenation's tighter ring) is gone by the last frames, and need not be: the wind says only that a spirit left.`,
  },
];

for (const d of spiritDefs) {
  const rnd = prng(rows.length * 17 + 3);
  rows.push({
    name: d.title,
    beats: [d.bind(rnd), d.arrive(rnd), d.work(rnd), d.depart(rnd)],
    captions: [d.bindCap, d.arriveCap, d.workCap, d.departCap],
  });
}

// ---- rows 6 to 12: the weapon spells ----------------------------------------------

/**
 * @typedef {{ title: string, cast: (rnd: () => number) => string, castCap: string, land: (rnd: () => number) => string, landCap: string,
 *   worn: (rnd: () => number) => string, wornCap: string, end: (rnd: () => number) => string, endCap: string }} WDef
 */

/** A guard's cast panel: the caster laying the chain to the bearer, the ash condensing at the hand. @param {number} castS @param {() => number} rnd @param {Guard} kind */
const castPanel = (castS, rnd, kind) => {
  const t = castS >= 1 ? 0.7 : 0.95;
  const h = V.hand(BEARER, WFOE);
  return scene({
    actors: [caster(t), { x: BEARER[0], y: BEARER[1], team: FRIEND, over: V.weapon(BEARER, WFOE) }],
    air:
      V.lay(HAND(CASTER, D_BEARER), h, t, "growing", rnd) +
      V.ashGather(/** @type {Pt} */ ([h[0] + u(4), h[1] + u(10)]), 6, t * 0.5, rnd, 0.8) +
      V.guardTag(kind, /** @type {Pt} */ ([BEARER[0] + 40, BEARER[1] - 40]), 1, false, 0.25),
  });
};
/** A guard's land panel: the chain taut and flashing, the cuff shutting on the hand, the bar laid. @param {Guard} kind @param {() => number} rnd */
const landPanel = (kind, rnd) =>
  scene({
    actors: [
      caster(1),
      {
        x: BEARER[0],
        y: BEARER[1],
        team: FRIEND,
        over: V.settleGuard(BEARER, WFOE, kind, 0.95, rnd),
      },
    ],
    air: V.lay(HAND(CASTER, D_BEARER), V.hand(BEARER, WFOE), 1, "released", rnd),
  });
/** A guard's worn panel: the bearer standing with it, facing the foe. @param {Guard} kind @param {() => number} rnd @param {Partial<Actor>} [extra] @param {Parameters<typeof V.wornGuard>[4]} [o] */
const wornPanel = (kind, rnd, extra = {}, o = {}) =>
  scene({
    actors: [bearer(kind, rnd, o, extra), { x: WFOE[0], y: WFOE[1], team: C.foe }],
  });
/** A guard's silent end: the shed. @param {Guard} kind @param {() => number} rnd */
const shedPanel = (kind, rnd) =>
  scene({
    actors: [
      { x: BEARER[0], y: BEARER[1], team: FRIEND, over: V.shedGuard(BEARER, WFOE, kind, 0.6, rnd) },
    ],
  });
/** A steal-back work panel: the foe's hit, the thread back along the ground, the mend, the cuff springing. @param {Guard} kind @param {() => number} rnd @param {string} extraAir */
const stealPanel = (kind, rnd, extraAir = "") =>
  scene({
    actors: [
      bearer(kind, rnd, { lit: true, open: 0.35 }, { health: 0.6 }),
      {
        x: WFOE[0],
        y: WFOE[1],
        team: C.foe,
        health: 0.7,
        over: V.weapon(WFOE, BEARER, "strike", true),
      },
    ],
    air:
      V.stealBack(WFOE, BEARER, 0.85, rnd) +
      float(at(WFOE, 0, -26), kind === "vengeful" ? "-51" : "-68") +
      float(at(BEARER, 0, -26), kind === "vengeful" ? "+51" : "+68", HEAL) +
      extraAir,
  });
const landCap = (/** @type {string} */ status) =>
  `the land: status-applied ${status} on the bearer in the cast's own skill message (the impact hook). The chain snaps taut, the last link flashes, the cuff shuts with the core on its edge, the bar settles across the blade at the hand, the tag lit for the frame.`;
const stealCap = (
  /** @type {string} */ name,
  /** @type {string} */ n,
  /** @type {string} */ more,
) =>
  `the steal back: the foe's hit fires a trigger message, skillId ${name}, sourced by the RITUALIST: life-stolen on the offender, heal on the bearer${more}, status-expired on the bearer. Ash runs along the ground from the offender's feet to the bearer's; the mend climbs; the one-link cuff springs (${n}).`;

/** @type {WDef[]} */
const weaponDefs = [
  {
    title:
      "Weapon of Warding: +4 Health regeneration and 50% block, ends when the bearer attacks; 7 s",
    cast: (rnd) => castPanel(1, rnd, "warding"),
    castCap: `the cast: 1 s, 10 energy, 8 s recharge, on an ally (or self). Board B's lay: the chain from the caster's hand to the bearer's weapon hand, link by link, the ash condensing at the hand (not along the blade: this is a guard). The cast hook, at the caster, ending with the cast: no casterBounds.`,
    land: (rnd) => landPanel("warding", rnd),
    landCap: landCap("weapon-of-warding"),
    worn: (rnd) =>
      scene({
        actors: [
          bearer("warding", rnd, { lit: true }, { pips: 4 }),
          { x: WFOE[0], y: WFOE[1], team: C.foe, over: V.weapon(WFOE, BEARER, "strike", true) },
        ],
        air: float(at(BEARER, 0, -36), "blocked", "#c9cfc4", 10),
      }),
    wornCap: `the worn and the block: the heavy bar and the shield tag; the +4 pips are the renderer's. A block is attack-blocked on the bearer in the attacker's message, the renderer's guard beat (#5392): the bar and the cuff light core WHILE weapon-of-warding is in the bearer's worn, a snapshot read. The event names no source: under Displacement too, the same flare. Kept, and said.`,
    end: (rnd) =>
      scene({
        actors: [
          {
            x: BEARER[0],
            y: BEARER[1],
            team: FRIEND,
            over: V.shedGuard(BEARER, WFOE, "warding", 0.5, rnd),
          },
          { x: WFOE[0], y: WFOE[1], team: C.foe, health: 0.7 },
        ],
        air: float(at(WFOE, 0, -26), "-24"),
      }),
    endCap: `the end, by attacking: status-expired weapon-of-warding in the BEARER'S OWN swing message (weapon-attack.ts), so the shed plays in the swing: the cuff springs open on the hand that struck, the bar drifts off. Expired at 7 s instead: the same shed on the status leaving the snapshot, no event, board B's rule.`,
  },
  {
    title:
      "Spirit Light Weapon (elite): heals the bearer 21 a second, 21 more within earshot of a spirit; 10 s",
    cast: (rnd) => castPanel(1, rnd, "light"),
    castCap: `the cast: 1 s, 5 energy, 5 s recharge, on an ally, elite (no gold: the pale bar is the elite's mark). Board B's lay to the bearer's hand.`,
    land: (rnd) => landPanel("light", rnd),
    landCap: landCap("spirit-light-weapon"),
    worn: (rnd) =>
      scene({
        actors: [
          bearer("light", rnd, {}, { health: 0.7 }),
          { x: WFOE[0], y: WFOE[1], team: C.foe },
        ],
        mid: V.mendSpirit("recuperation", /** @type {Pt} */ ([60, 90]), [1, 0.3], FRIEND, {
          a: 0.9,
        }),
        air: float(at(BEARER, 0, -26), "+42", HEAL),
      }),
    wornCap: `the worn: a pale bar, the core in its middle, the lantern tag. The heal is folded into the bearer's per-tick heal with every other regeneration (tick.ts), no skill id, so the WORK IS CUT: the float is the renderer's and the bar does not pulse with it. A brighter "near a spirit" state would recompute earshot from positions on the client, a heuristic: cut too.`,
    end: (rnd) => shedPanel("light", rnd),
    endCap: `the end, expired: 10 s, the status leaves the snapshot with no event and the shed plays: the cuff springs open, the links and the lantern drop, the pale bar drifts up off the hand as ash. Nothing else ends it.`,
  },
  {
    title:
      "Weapon of Remedy (elite): the next foe's hit, the bearer steals 68 and loses 2 conditions; 8 s",
    cast: (rnd) => castPanel(0.25, rnd, "remedy"),
    castCap: `the cast: 0.25 s, 3 energy, 3 s recharge, on an ally, elite. A quarter-second lay: the chain is all but laid at the first frame the cast hook sees, so the lay is one release, no growing.`,
    land: (rnd) => landPanel("remedy", rnd),
    landCap:
      landCap("weapon-of-remedy") +
      ` One link: a one-use spell, board B's Ghostly rule. The hook tag; the bar hooked back toward the body.`,
    worn: (rnd) => stealPanel("remedy", rnd, V.cleanse(BEARER, 0.6, rnd)),
    wornCap:
      stealCap("ritualist.weapon-of-remedy", "68", ", 2 cleansed") + ` The two leave as flakes.`,
    end: (rnd) =>
      scene({
        actors: [
          {
            x: BEARER[0],
            y: BEARER[1],
            team: FRIEND,
            health: 0.85,
            over: V.shedGuard(BEARER, WFOE, "remedy", 0.9, rnd),
          },
        ],
        air: V.ashPile(BEARER, 4, rnd),
      }),
    endCap: `the end: the steal back IS the end (status-expired in the trigger message), so there is no second beat: the shed finishes, the link and the hook lie a breath at the feet, the bar's ash settles. Expired unspent at 8 s: the plain shed, no thread. Both ends on the bearer, none at the Ritualist (maybe across the map): nothing needs casterBounds.`,
  },
  {
    title: "Vengeful Weapon: the next foe's hit, the bearer steals 51; 8 s",
    cast: (rnd) => castPanel(0.25, rnd, "vengeful"),
    castCap: `the cast: 0.25 s, 5 energy, 3 s recharge, on an ally. One release, as Remedy.`,
    land: (rnd) => landPanel("vengeful", rnd),
    landCap:
      landCap("vengeful-weapon") + ` One link; the fang tag; a thin bar, nothing else on it.`,
    worn: (rnd) => stealPanel("vengeful", rnd),
    wornCap:
      stealCap("ritualist.vengeful-weapon", "51", "") +
      ` No cleanse: nothing leaves the shoulders.`,
    end: (rnd) => shedPanel("vengeful", rnd),
    endCap: `the end: as Remedy's, the steal back is the end. Vengeful's thread and Remedy's are the same thread; what tells them apart is the tag lit at the cuff (fang, hook) and Remedy's two flakes off the shoulders. Union, blocked or missed hits fire nothing: a foe who never lands a blow leaves the cuff to expire at 8 s, the plain shed.`,
  },
  {
    title:
      "Xinrae's Weapon (elite): the next foe's hit, the bearer steals 68 and that hit is capped at 5% of max Health; 8 s",
    cast: (rnd) => castPanel(0.25, rnd, "xinrae"),
    castCap: `the cast: 0.25 s, 5 energy, 3 s recharge, on an ally, elite. One release.`,
    land: (rnd) => landPanel("xinrae", rnd),
    landCap:
      landCap("xinraes-weapon") +
      ` One link; the barred fang tag; the thin bar doubled by a second, the cap, a blade's width up.`,
    worn: (rnd) => stealPanel("xinrae", rnd),
    wornCap:
      stealCap("ritualist.xinraes-weapon", "68", "") +
      ` Cap CUT: an amount; the double bar names the skill.`,
    end: (rnd) => shedPanel("xinrae", rnd),
    endCap: `the end: as Remedy's. Xinrae's and Vengeful's differ in play by the cap only, and on the board by the tag and the second bar only: the thread is the same grey run. That is the honest read: a Vengeful and a Xinrae's steal back look alike, as they are alike.`,
  },
  {
    title:
      "Resilient Weapon: while under a hex or condition, +5 Health regeneration and +24 armour; 10.2 s",
    cast: (rnd) => castPanel(1, rnd, "resilient"),
    castCap: `the cast: 1 s, 10 energy, 6 s recharge, on an ally. Board B's lay.`,
    land: (rnd) => landPanel("resilient", rnd),
    landCap:
      landCap("resilient-weapon") + ` The knot tag; two bars crossed at the hand, the knot itself.`,
    worn: (rnd) => wornPanel("resilient", rnd, {}),
    wornCap: `the worn, idle: nothing on the bearer, the knot at three quarters alpha, no pips. Resilient does nothing until the bearer is hexed or conditioned; the dim knot says it is waiting. The 24 armour is never shown.`,
    end: (rnd) =>
      wornPanel("resilient", rnd, { hexed: true, pips: 5, health: 0.6 }, { active: true }),
    endCap: `the active state: the bearer wears a hex (or a condition), and the knot pulls tight: full alpha, core flakes at the crossings. KEPT: it reads a real snapshot field, the bearer's worn ids through the catalog's category (board B's Brutal suppressed state is the precedent). The +5 pips are the renderer's. The end is the plain shed at 10.2 s.`,
  },
  {
    title:
      "Weapon of Shadow: each hit the bearer lands blinds its target 5 s; each attack that hits the bearer blinds the attacker 5 s; 5.8 s",
    cast: (rnd) => castPanel(1, rnd, "shadow"),
    castCap: `the cast: 1 s, 10 energy, 20 s recharge, on an ally. Board B's lay.`,
    land: (rnd) => landPanel("shadow", rnd),
    landCap:
      landCap("weapon-of-shadow") +
      ` The veil tag; a bar with three folds of ash hanging under it.`,
    worn: (rnd) =>
      scene({
        actors: [
          bearer("shadow", rnd, { pose: "strike", lit: true }),
          {
            x: WFOE[0],
            y: WFOE[1],
            team: C.foe,
            health: 0.7,
            conditioned: true,
            over: V.ashBlind(WFOE, rnd),
          },
        ],
        air: float(at(WFOE, 0, -32), "-31"),
      }),
    wornCap: `the work, the bearer's hit: a skill message, skillId ritualist.weapon-of-shadow, sourced by the bearer, status-applied blind on the victim (board B's Sundering rider). Board A's ash blind at the foe's eyes, Shadowsong's as it is, with the veil lit for the frame. The impact hook, at the blinded foe.`,
    end: (rnd) =>
      scene({
        actors: [
          bearer("shadow", rnd, { lit: true }, { health: 0.7 }),
          {
            x: WFOE[0],
            y: WFOE[1],
            team: C.foe,
            conditioned: true,
            over: V.weapon(WFOE, BEARER, "strike", true) + V.ashBlind(WFOE, rnd),
          },
        ],
        air: float(at(BEARER, 0, -26), "-28"),
      }),
    endCap: `the work, struck back: the attacker who hits the bearer is blinded by a trigger message with the same skill id, sourced by the RITUALIST. The same ash blind at the attacker's eyes: one look for both riders, at the foe. A thread back to the bearer cannot key on the source (it is the Ritualist here): cut. The end is the plain shed at 5.8 s.`,
  },
];

for (const d of weaponDefs) {
  const rnd = prng(rows.length * 17 + 3);
  rows.push({
    name: d.title,
    beats: [d.cast(rnd), d.land(rnd), d.worn(rnd), d.end(rnd)],
    captions: [d.castCap, d.landCap, d.wornCap, d.endCap],
  });
}

// ---- layout ------------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 4;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the bind, the cast",
  "the arrival, the land",
  "the work, the worn",
  "the departure, the end, the other state",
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

// ---- row 13: the floors ------------------------------------------------------------------

/** The kit on a floor: a mender's thread to an ally, Life's lidded urn, a worn guard, a steal back. @param {boolean} rimmed */
const kitOn = (rimmed) => {
  const rnd = prng(900);
  const sp = /** @type {Pt} */ ([48, 118]);
  const al = /** @type {Pt} */ ([124, 172]);
  const lf = /** @type {Pt} */ ([128, 72]);
  const br = /** @type {Pt} */ ([200, 150]);
  const fo = /** @type {Pt} */ ([228, 76]);
  return scene({
    actors: [
      { x: al[0], y: al[1], team: FRIEND, health: 0.6 },
      {
        x: br[0],
        y: br[1],
        team: FRIEND,
        health: 0.7,
        over: V.wornGuard(br, fo, "warding", rnd, { rimmed }),
      },
      { x: fo[0], y: fo[1], team: C.foe, health: 0.7 },
    ],
    mid:
      V.mendSpirit("preservation", sp, dir(sp, al), FRIEND, { lit: true }) +
      V.mendSpirit("life", lf, [1, 0], FRIEND),
    air: V.mendThread(sp, al, 1, rnd, 1, rimmed) + V.stealBack(fo, br, 0.7, rnd, rimmed),
  });
};
extraRow(
  rows.length,
  "The floors: the kit on the palest and the darkest shipped floors (rimmed ash on the dark two, #5289)",
  [
    [
      kitOn(false),
      `Heavenly ground #e8dfc8: the ash is darker than the floor and the thread reads as a grey run on pale stone, the climbing core as the one light thing on the body. The iron lid and the bar are the family's best marks here; the stakes and the cuff too.`,
      HEAVENLY,
    ],
    [
      kitOn(false),
      `Wet sand #878472: the risk. The flakes share the sand's value, so the thread's ash-dark underline carries the run and the core head says where it got to. The bar across the blade holds by its ash-dark stroke; the lid by its iron. The mend's green risers hold on any floor.`,
      WET_SAND,
    ],
    [
      kitOn(true),
      `Training Ground grass #353926: every flake takes the pale rim, the thread included, and the run reads as a bright trail along the ground. The bar is a pale dusting across the blade; the lid reads by its lit rim. The core thread of the mend is brightest here.`,
      TRAIN,
    ],
    [
      kitOn(true),
      `The hall #3a3834: rimmed ash against near-black reads from across the arena. The iron lid nearly goes as board A's urn does, and reads by its lit ring and knob; the stakes by their lit faces. The steal-back's run and the mend's run are the same trail: the tag lit at the cuff tells the steal.`,
      HALL,
    ],
  ],
);

// ---- row 14: reads apart, the spirits -----------------------------------------------------

{
  const Z = 1;
  const Vz = spiritMendVocab(Z);
  // the five menders at game zoom beside three of board A's
  let eight = "";
  {
    const kinds = /** @type {Mender[]} */ (Object.keys(MENDERS));
    kinds.forEach((k, i) => {
      const p = /** @type {Pt} */ ([32 + i * 47, 80]);
      eight += Vz.mendSpirit(k, p, [1, 0], FRIEND) + spiritBar(p, 0.9, Z);
      eight += ctext(p[0], 108, MENDERS[k].mark.replace("the ", ""), 8, C.inkDim);
    });
    const olds = /** @type {const} */ (["shelter", "pain", "restoration"]);
    olds.forEach((k, i) => {
      const p = /** @type {Pt} */ ([50 + i * 76, 170]);
      eight += Vz.spirit(k, p, [1, 0], FRIEND) + spiritBar(p, 0.9, Z);
      eight += ctext(p[0], 198, `A: ${k}`, 8, C.inkDim);
    });
  }
  // Life's end beside Restoration's burst
  let ends = "";
  {
    const rnd = prng(61);
    const a = /** @type {Pt} */ ([58, 110]),
      b = /** @type {Pt} */ ([168, 104]);
    ends += scene({
      actors: [
        { x: a[0] + 46, y: a[1] + 40, team: FRIEND, health: 0.8 },
        { x: a[0] - 14, y: a[1] + 62, team: FRIEND, health: 0.8 },
      ],
      mid: V.mendDepart("life", a, [-1, 0], FRIEND, 0.45, rnd, { lift: 1 }),
      air: V.lifeRain(
        a,
        [-1, 0],
        [
          [a[0] + 46, a[1] + 40],
          [a[0] - 14, a[1] + 62],
        ],
        0.85,
        rnd,
      ),
    });
    ends += V.depart("restoration", b, [1, 0], FRIEND, 0.5, rnd);
    ends += V.burst(b, [[b[0] + 36, b[1] + 66]], 0.8, rnd);
    // the raised body, lying
    ends += V.ellipse([b[0] + 36, b[1] + 66], R * 1.2, R * 0.55, C.body, 1);
    ends += `<ellipse cx="${f(b[0] + 36)}" cy="${f(b[1] + 66)}" rx="${f(R * 1.2 + 2)}" ry="${f(R * 0.55 + 2)}" fill="none" stroke="${FRIEND}" stroke-width="2.8" opacity="0.9"/>`;
    ends +=
      ctext(96, 22, "Life: up, over, down on the living", 9, C.inkDim) +
      ctext(125, 212, "Restoration: along the ground to the dead", 9, C.inkDim);
  }
  // the seven guards at game zoom
  let seven = "";
  {
    const kinds = /** @type {Guard[]} */ (Object.keys(GUARDS));
    kinds.forEach((k, i) => {
      const p = /** @type {Pt} */ ([44 + (i % 4) * 56, 72 + Math.floor(i / 4) * 96]);
      const t = /** @type {Pt} */ ([p[0] + 60, p[1] - 30]);
      seven += figure(
        {
          x: p[0],
          y: p[1],
          team: FRIEND,
          over: Vz.wornGuard(p, t, k, prng(300 + i), { active: k === "resilient" }),
        },
        Z,
      );
      seven += ctext(p[0], p[1] + 36, GUARDS[k].mark, 8, C.inkDim);
    });
  }
  // board B's band beside board C's bar
  let bands = "";
  {
    const rnd = prng(71);
    const p1 = /** @type {Pt} */ ([70, 120]),
      p2 = /** @type {Pt} */ ([180, 120]);
    bands += figure(
      {
        x: p1[0],
        y: p1[1],
        team: FRIEND,
        over: V.wornWeapon(p1, [p1[0] + 60, p1[1] - 40], "brutal", rnd),
      },
      S,
    );
    bands += figure(
      {
        x: p2[0],
        y: p2[1],
        team: FRIEND,
        over: V.wornGuard(p2, [p2[0] + 60, p2[1] - 40], "warding", rnd),
      },
      S,
    );
    bands +=
      ctext(p1[0], 176, "board B: along the blade, to the tip", 9, C.inkDim) +
      ctext(p2[0], 190, "board C: across the blade, at the hand", 9, C.inkDim);
  }
  extraRow(
    rows.length + 1,
    "Reads apart I: the five menders beside board A's at game zoom; the two ends; the seven guards at game zoom; a band beside a bar",
    [
      [
        eight,
        `the five at 1 px per unit, the shipped body, beside a holder, a shooter and the urn of board A. The stance is the first read (stakes, one stake, urn) and the mark the second: the ladder, the hourglass, the drop, the pulse and the taper are each one glyph, two strokes apart from board A's twelve at this size. Life's lid is a third read: the only urn with a flat iron top.`,
        STUDY,
      ],
      [
        ends,
        `the two ends. Life's lid is off, a column of ash stands up out of the urn and rains down on standing bodies, where the mend climbs. Restoration's urn is tipped on its side and its ash runs ALONG THE GROUND to a lying body and settles into it from above. Up and over against along and down; standing against lying: apart at a glance, from the same urn.`,
        STUDY,
      ],
      [
        seven,
        `the seven at 1 px per unit. The bar separates them before the tag can: heavy and dark (Warding), pale with a core dot (Spirit Light), thin with a hook (Remedy), thin and bare (Vengeful), thin and doubled (Xinrae's), two bars crossed (Resilient, here tight), a bar with hanging folds (Shadow). The one-link cuff marks the three steal-backs from the rest.`,
        STUDY,
      ],
      [
        bands,
        `a band beside a bar. Board B's Brutal Weapon runs heavy ash the length of the blade: a power in the edge. Board C's Weapon of Warding lays it across the blade at the hand: a guard on the hand. One rule tells an offensive weapon spell from a defensive one at any zoom, before the tag; the cuff and the tag are the same kit on both.`,
        STUDY,
      ],
    ],
  );
}

// ---- row 15: reads apart, the payoffs -------------------------------------------------------

{
  // the three steal-backs beside a Necromancer's
  let steals = "";
  {
    const rnd = prng(81);
    const fo = /** @type {Pt} */ ([210, 60]);
    const kinds = /** @type {Guard[]} */ (["remedy", "vengeful", "xinrae"]);
    const spots = /** @type {Pt[]} */ ([
      [40, 120],
      [110, 150],
      [180, 178],
    ]);
    let ground = "";
    kinds.forEach((k, i) => {
      ground += V.stealBack(fo, spots[i], 0.9, rnd);
      if (k === "remedy") ground += V.cleanse(spots[i], 0.6, rnd);
    });
    steals += scene({
      actors: [
        ...kinds.map(
          (k, i) =>
            /** @type {Actor} */ ({
              x: spots[i][0],
              y: spots[i][1],
              team: FRIEND,
              health: 0.7,
              over: V.wornGuard(spots[i], fo, k, rnd, { lit: true, open: 0.35 }),
            }),
        ),
        { x: fo[0], y: fo[1], team: C.foe, health: 0.5 },
      ],
      air: ground,
    });
    const nc = /** @type {Pt} */ ([60, 56]);
    steals += figure({ x: nc[0], y: nc[1], team: FRIEND, health: 0.7 }, S);
    steals += V.necroSteal(fo, nc, 0.9, rnd);
    steals += ctext(125, 18, "a Necromancer's steal: violet, through the air", 8, C.inkDim);
    steals += ctext(125, 212, "three steal-backs: grey ash, along the ground", 8, C.inkDim);
  }
  // Warding's block beside a Monk's Guardian and a Warrior's stance
  let guards = "";
  {
    const rnd = prng(82);
    const p1 = /** @type {Pt} */ ([48, 130]),
      p2 = /** @type {Pt} */ ([126, 130]),
      p3 = /** @type {Pt} */ ([204, 130]);
    const t = /** @type {Pt} */ ([260, 60]);
    guards += figure(
      { x: p1[0], y: p1[1], team: FRIEND, over: V.wornGuard(p1, t, "warding", rnd, { lit: true }) },
      S,
    );
    guards += figure(
      {
        x: p2[0],
        y: p2[1],
        team: FRIEND,
        enchanted: true,
        over: V.weapon(p2, t) + V.monkGuard(p2, dir(p2, t), true),
      },
      S,
    );
    guards += figure(
      { x: p3[0], y: p3[1], team: FRIEND, under: V.stanceRing(p3), over: V.weapon(p3, t) },
      S,
    );
    guards +=
      float(at(p1, 0, -26), "blocked", "#c9cfc4", 10) +
      float(at(p2, 0, -26), "blocked", "#c9cfc4", 10) +
      float(at(p3, 0, -26), "blocked", "#c9cfc4", 10);
    guards +=
      ctext(p1[0], 186, "Weapon of Warding", 9, C.inkDim) +
      ctext(p2[0], 199, "a Monk's Guardian", 9, C.inkDim) +
      ctext(p3[0], 186, "a Warrior's stance", 9, C.inkDim);
  }
  // a mend beside a Monk heal and the Ranger's spirit
  let heals = "";
  {
    const rnd = prng(83);
    const a = /** @type {Pt} */ ([70, 150]),
      b = /** @type {Pt} */ ([150, 100]),
      sp = /** @type {Pt} */ ([30, 90]);
    heals += scene({
      actors: [
        { x: a[0], y: a[1], team: FRIEND, health: 0.6 },
        { x: b[0], y: b[1], team: FRIEND, health: 0.6 },
      ],
      mid:
        V.mendSpirit("preservation", sp, dir(sp, a), FRIEND, { lit: true }) +
        V.stag(/** @type {Pt} */ ([218, 150]), FRIEND),
      air:
        V.mendThread(sp, a, 1, rnd) +
        V.monkHeal(b, rnd) +
        float(at(a, 0, -26), "+94", HEAL) +
        float(at(b, 0, -26), "+94", HEAL),
    });
    heals +=
      ctext(a[0], 200, "a spirit's mend", 9, C.inkDim) +
      ctext(b[0], 150, "a Monk's heal", 9, C.inkDim) +
      ctext(218, 196, "the Ranger's spirit", 9, C.inkDim);
  }
  // the rings: four menders standing, two with rings, two without
  let rings = "";
  {
    const ps = /** @type {Pt[]} */ ([
      [50, 90],
      [150, 90],
      [50, 170],
      [150, 170],
    ]);
    const kinds = /** @type {Mender[]} */ ([
      "recuperation",
      "rejuvenation",
      "preservation",
      "life",
    ]);
    kinds.forEach((k, i) => {
      rings += V.mendSpirit(k, ps[i], [1, 0], FRIEND) + spiritBar(ps[i], 0.9, S);
      if (k === "recuperation") rings += V.ring(ps[i], u(96) * 0.4);
      if (k === "rejuvenation") rings += V.ring(ps[i], u(78) * 0.4);
      rings += ctext(
        ps[i][0],
        ps[i][1] + 30,
        k === "recuperation"
          ? "spirit range ring"
          : k === "rejuvenation"
            ? "earshot ring"
            : "no ring",
        8,
        C.inkDim,
      );
    });
    rings += ctext(
      125,
      210,
      "rings at 0.4 scale to fit; the renderer's, from auraRadius",
      8,
      C.inkDim,
    );
  }
  extraRow(
    rows.length + 2,
    "Reads apart II: the three steal-backs beside a Dark steal; Warding's block beside two guards; the mend beside two heals; the rings",
    [
      [
        steals,
        `the steal-backs: grey ash runs ALONG THE GROUND from the offender's feet to the bearer's, and the mend climbs the bearer; the one-link cuff springs and its tag lights. A Necromancer's steal pulls violet smoke THROUGH THE AIR to the caster's chest, the Dark boards' pull. Ground against air, grey against violet. Remedy's cleanse flakes are the only difference among the three threads.`,
        STUDY,
      ],
      [
        guards,
        `three blocks, one event (attack-blocked, the renderer's guard beat). Warding's bar and cuff light core on the weapon hand: the guard is on the HAND. A Monk's Guardian flares a gold arc before the body (holy-guard.ts), on the brass ring. A Warrior's stance has its ring at the feet and flares nothing. The guard beat is the event; what lights is where the worn art sits.`,
        STUDY,
      ],
      [
        heals,
        `three heals. The spirit's mend comes along the ground from a grey dead thing and climbs the body from the feet: ash and a rising core. The Monk's heal falls from above in gold light. The Ranger's nature spirit (#4428) is gold and horned and heals nothing here. Grey rising from below is the Ritualist's; nothing gold is.`,
        STUDY,
      ],
      [
        rings,
        `the rings are the renderer's from auraRadius (#3306), and the board adds none: Recuperation and Recovery at spirit range (850 u), Rejuvenation at earshot (the tighter one), Preservation and Life with NO ring, since neither holds an aura (creatureAuraRadius is null) and Life's burst radius is not on the wire. The stance carries the two ringless: one stake, the lidded urn.`,
        STUDY,
      ],
    ],
  );
}

// ---- row 16: the stack and the reduced-motion stills -------------------------------------

{
  const rnd = prng(500);
  const three = scene({
    actors: [{ x: 150, y: 150, team: FRIEND, health: 0.6, pips: 3, conditioned: true }],
    mid:
      V.mendSpirit("recuperation", /** @type {Pt} */ ([50, 90]), [1, 0.4], FRIEND) +
      V.mendSpirit("rejuvenation", /** @type {Pt} */ ([120, 70]), [0.3, 1], FRIEND, { lit: true }) +
      V.mendSpirit("recovery", /** @type {Pt} */ ([210, 90]), [-1, 0.4], FRIEND),
    air:
      V.mendThread([120, 70], [150, 150], 0.9, rnd) +
      V.quietCrumble([120, 70], 0.5, rnd) +
      float(at([150, 150], 0, -38), "+9", HEAL),
  });
  const replace = scene({
    actors: [
      caster(1),
      {
        x: BEARER[0],
        y: BEARER[1],
        team: FRIEND,
        over:
          V.shedGuard(BEARER, WFOE, "warding", 0.7, rnd) +
          V.settleGuard(BEARER, WFOE, "vengeful", 0.9, rnd),
      },
    ],
    air: V.lay(HAND(CASTER, D_BEARER), V.hand(BEARER, WFOE), 1, "released", rnd),
  });
  const stillWork = scene({
    actors: [{ x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.5 }],
    mid:
      V.mendSpirit("preservation", SPOT, D_ALLY, FRIEND, { lit: true }) + spiritBar(SPOT, 0.9, S),
    air:
      V.mendThread(SPOT, ALLY, 1, rnd).replace(/<ellipse[^>]*opacity="0\.[0-9]+"\/>/g, "") +
      float(at(ALLY, 0, -26), "+94", HEAL),
  });
  const stillEnd = scene({
    actors: [
      { x: ALLY[0], y: ALLY[1], team: FRIEND, health: 0.8 },
      bearer("light", rnd, { a: 0.5 }),
    ],
    mid: V.mendSpirit("life", SPOT, dir(SPOT, ALLY), FRIEND, { a: 0.5, lift: 1 }),
    air: V.mend(ALLY, 1, rnd, 0.6),
  });
  extraRow(
    rows.length + 3,
    "The stack: three auras on one ally; one weapon spell a body; the reduced-motion stills",
    [
      [
        three,
        `three auras on one ally: Recuperation, Rejuvenation and Recovery standing round a hurt, conditioned ally. The ally wears three statuses and shows the renderer's pips and icon; only Rejuvenation's thread is drawn, because only it sends a message. No worn marks stack on the ally (the aura walk gap), so nothing on the body can clash. Three stances round it tell the three.`,
        STUDY,
      ],
      [
        replace,
        `one weapon spell a body: weapon-spell is an exclusive category (status.ts:97) and the sim ends the old one silently (removeByCategory, no status-removed): one status-applied vengeful-weapon, and weapon-of-warding gone from the snapshot. The shed of the heavy bar and the settle of the thin one play in the same frame, board B's replacement as it is.`,
        STUDY,
      ],
      [
        stillWork,
        `reduced motion, the work: a still. The thread lies whole along the ground and the mend stands at its full height for the frame, no running flakes, no climbing; the drop is lit. The renderer's float carries the number. The same still for Preservation's pulse, Rejuvenation's second and a steal back.`,
        STUDY,
      ],
      [
        stillEnd,
        `reduced motion, the end: the worn art at half alpha for the shed's 0.5 s, then gone; no springing links, no drifting ash. Life's end is its lid off and the figure at half, the healed allies' mend standing at full for one frame, no column and no rain. The renderer's wind (board A) is already a fade under reduced motion.`,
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
    "#5273 Ritualist slice, Restoration board C: spirits and weapon spells. Ash along the ground, a guard on the hand",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); reads-apart at 1 px/unit. Numbers: catalog/ritualist.ts, rank 12. Body, weapon pose, rings, bars, pips, floats and icons are the renderer's`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `ash ${SPIRIT.ash} (thread, bars, flakes) · ash dark ${SPIRIT.ashDark} (thread underline, Warding's bar) · ash pale ${SPIRIT.ashPale} (dark-floor rim, Spirit Light's bar) · iron ${SPIRIT.iron}, lit ${SPIRIT.ironLit} (lid, cuff, tags, marks)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `green ${SPIRIT.green}, core ${SPIRIT.core}: the renderer's, spent on the mend's climb, a lit mark or tag, a block · no gold on the elites · not in the kit: Holy ${V.OTHERS.holyLight}, Dark ${V.OTHERS.darkSmoke}, the Ranger's gold`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · marks 6 u at the chest · tags 5 u, 7 u off the hand · bar 9 to 11 u across, 5.5 u past the hand · thread flakes 1.7 to 2.7 u · mend climbs 6 to 18 u · lid 10 u across · Life's column 26 u`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-spirit-mend-study", svg, W);
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
