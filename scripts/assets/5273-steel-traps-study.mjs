// The Steel traps study board: Ranger slice of #5273, board I, the traps:
// Barbed Trap, Flame Trap, Dust Trap, Spike Trap, Viper's Nest, Tripwire,
// Smoke Trap, Snare, Piercing Trap and Healing Spring. It extends boards A to
// H (the point, the strike and the bar line, the pin, the fan, the spark
// take, the wild kit, the venom, the ember and the gas) with the one idea the
// ten share: THE RANGER LEAVES SOMETHING ON THE GROUND, AND IT GOES OFF
// LATER, AWAY FROM THE RANGER. Row 0 is the trap language, then a row of four
// per skill (the laying, the standing trap as the Ranger's team sees it, the
// spring, then the later pulse, the end, or the case that draws nothing), a
// row of the floors, the two views of one spot and the stack, and the
// reads-apart row with traps in a fight and the reduced-motion stills. The
// shapes live in `steel-trap-vocab.mjs`;
// `node scripts/assets/5273-steel-traps-study.mjs` writes
// docs/art/5273-steel-traps-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.
//
// Checked against catalog/ranger.ts at rank 12. Every true trap: anchor
// caster, 90 s, trigger radius AREA_ADJACENT (40, not on the wire), spring
// area round the trap on enemies:
//   barbed-trap     10e 2s   20s  one spring, area 81: piercing damage, crippled, bleeding
//   flame-trap      10e 2s   20s  springs at end; 3 pulses 1 s apart, area 81: fire damage, burning
//   dust-trap       25e 2s   30s  springs at end; 5 pulses 1 s apart, area 81: blind, typeless damage
//   spike-trap   E  10e 2s   20s  springs at end; 2 pulses 1 s apart, area 81: piercing damage, crippled, knockdown
//   vipers-nest     10e 2s   20s  Beast Mastery; one spring, area 81: piercing damage, poison
//   tripwire        10e 2s   30s  one spring, area 81: piercing damage; if crippled, knockdown
//   smoke-trap   E  10e 2s   15s  one spring, area 109: blind, dazed (dazed interrupts a spell)
//   snare            5e 1.5s 15s  one spring, area 81: crippled
//   piercing-trap   10e 2s   30s  one spring, area 81: piercing damage; if cracked armor, piercing damage again
//   healing-spring  10e 2s   20s  type trap, act pulse: 5 pulses 2 s apart from placing, area 40 on allies and the caster: heal

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import {
  C,
  body,
  disc,
  f,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { steelTrapVocab } from "./steel-trap-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelTrapVocab>} Vocab */
/** @typedef {{ damage?: number, applied?: string[], burned?: boolean, knocked?: boolean, interrupted?: boolean, healed?: number }} Hit */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = steelTrapVocab(S);
const D1 = steelTrapVocab(1); // game zoom
const { BODY, STEEL, VENOM, TRAP, TRAIN, HALL, WET_SAND, HEAVENLY, u } = D;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const FLOAT_HARM = "#ff7b72";
const FLOAT_HEAL = "#7ee787";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** The renderer's skill-ground violet (HEX_COLOUR), its icon frame, and the two team colours of the area flash. */
const GROUND = "#a77bff";
const ICON_FILL = "#1d2330";
const AREA = 81;
const AREA_SMOKE = 109;
const AREA_SPRING = 40;

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   bar?: boolean, cast?: number, health?: number, down?: boolean, fade?: number }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: under-body marks,
 * the body (or the renderer's lying pose), over-body marks, then the bar and
 * cast bar on top.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const V = steelTrapVocab(Z);
  const r = BODY * Z;
  let s = o.under ?? "";
  s += o.down ? V.fallen([x, y], o.team) : body(x, y, Z, o.team, BODY);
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

/** The Ranger at `c` facing `t`, bow at rest. @param {Pt} c @param {Pt} t */
const ranger = (c, t, /** @type {Partial<Actor>} */ more = {}, /** @type {Vocab} */ V = D) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    health: 0.85,
    ...more,
    over: V.bow(c, t, 0) + (more.over ?? ""),
  });
/** An ally at `t`. @param {Pt} t */
const ally = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.friend, health: 0.6, ...more });
/** A foe at `t`. @param {Pt} t */
const foe = (t, /** @type {Partial<Actor>} */ more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe caster at `t`: a dim spark at its near hand, aimed at `c`, mid-spell. @param {Pt} t @param {Pt} c */
const caster = (t, c, /** @type {Partial<Actor>} */ more = {}, /** @type {Vocab} */ V = D) =>
  foe(t, {
    ...more,
    over: (more.over ?? "") + V.star(V.nearHand(t, c), V.u(2.6), STEEL.energy, 0.7),
  });
/** A foe the spring hit at `t`, from the trap at `c`, wearing every mark its hit earns. @param {string} id @param {Pt} t @param {Pt} c @param {Hit} hit */
const struck = (
  id,
  t,
  c,
  hit,
  /** @type {Partial<Actor>} */ more = {},
  /** @type {Vocab} */ V = D,
) => foe(t, { down: hit.knocked, ...more, over: (more.over ?? "") + V.marks(id, t, c, hit) });

/** A label centred on `x`, by the string's rough width. @param {number} x @param {number} y @param {string} s */
const ctext = (x, y, s, size = 9, fill = C.inkDim) =>
  text(x - s.length * size * 0.29, y, s, size, fill);
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_HARM, Z = S, lift = 0) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - (24 + lift) * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

// ---- the renderer's ground, for context: never ours ---------------------------------

/**
 * The renderer's generic skill ground (#3283) at `c`, `r` px: the violet
 * pool, the edge (dashed where it can hurt the viewer's side), the 22 u icon
 * (on the east rim when an aura art owns the centre, #5390) and the owner's
 * pip at its corner; a pulse area's swirl strokes.
 * @param {Pt} c @param {number} r
 * @param {{ dashed?: boolean, rim?: boolean, owner?: string, swirl?: boolean, pool?: number, Z?: number }} [o]
 */
const ground = (c, r, o = {}) => {
  const Z = o.Z ?? S;
  const dash = o.dashed ? ` stroke-dasharray="${f(9 * Z)} ${f(6 * Z)}"` : "";
  let s = `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="${GROUND}" fill-opacity="${f(o.pool ?? 0.12)}"/>`;
  if (o.swirl) {
    for (let i = 0; i < 4; i++) {
      const a0 = i * 1.6 + 0.3;
      const rr = r * (0.35 + 0.13 * i);
      s += `<path d="M ${f(c[0] + Math.cos(a0) * rr)} ${f(c[1] + Math.sin(a0) * rr)} A ${f(rr)} ${f(rr)} 0 0 1 ${f(c[0] + Math.cos(a0 + 1.1) * rr)} ${f(c[1] + Math.sin(a0 + 1.1) * rr)}" fill="none" stroke="${GROUND}" stroke-width="${f(1.2 * Z)}" stroke-opacity="0.45"/>`;
    }
  }
  s += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${GROUND}" stroke-width="${f(1.6 * Z)}" stroke-opacity="0.9"${dash}/>`;
  const half = 11 * Z;
  const ic = o.rim ? /** @type {Pt} */ ([c[0] + r - half, c[1]]) : c;
  s += `<rect x="${f(ic[0] - half)}" y="${f(ic[1] - half)}" width="${f(2 * half)}" height="${f(2 * half)}" rx="${f(2 * Z)}" fill="${ICON_FILL}" stroke="${C.ink}" stroke-width="${f(Z)}" fill-opacity="0.95"/>`;
  s += `<path d="M ${f(ic[0] - half * 0.5)} ${f(ic[1] + half * 0.45)} L ${f(ic[0])} ${f(ic[1] - half * 0.5)} L ${f(ic[0] + half * 0.5)} ${f(ic[1] + half * 0.45)}" fill="none" stroke="${C.ink}" stroke-width="${f(1.2 * Z)}"/>`;
  s += `<circle cx="${f(ic[0] + half)}" cy="${f(ic[1] - half)}" r="${f(3 * Z)}" fill="${o.owner ?? C.friend}" stroke="#000" stroke-width="${f(0.6 * Z)}"/>`;
  return s;
};

/**
 * The renderer's area flash (combat-feedback.ts), 0.4 s, in the caster's
 * side's colour as the viewer reads it: ally blue for the Ranger's team,
 * foe red for the foes. @param {Pt} c @param {number} r
 */
const areaFlash = (c, r, side = C.friend, k = 0.3, Z = S) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="${side}" fill-opacity="${f(0.12 * (1 - k))}" stroke="${side}" stroke-width="${f(2 * Z * 0.7)}" stroke-opacity="${f(1 - k)}"/>`;

/** The renderer's crippled cue: dust trailing behind the feet of a moving body. @param {Pt} t @param {Pt} away */
const dustCue = (t, away, V = D) => V.dustCue(t, away);
/** The renderer's blind cue, for context: the dark smudge over the head. @param {Pt} t */
const blindCue = (t, V = D) => {
  const h = V.head(t);
  return `<ellipse cx="${f(h[0])}" cy="${f(h[1])}" rx="${f(V.u(6))}" ry="${f(V.u(2.6))}" fill="${TRAP.smoke}" fill-opacity="0.55"/>`;
};
// ---- positions ---------------------------------------------------------------------

const ME = /** @type {Pt} */ ([110, 124]);
const AWAY = /** @type {Pt} */ ([214, 84]);
const TRAP_AT = /** @type {Pt} */ ([116, 112]);
const FAR = /** @type {Pt} */ ([30, 196]);
const RA = u(AREA);

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

/** The laying: the Ranger casting at 0.7 of the cast, the gather drawn in to the feet, a foe far off. @param {string} id */
const laying = (id, k = 0.4) =>
  scene({
    ground: D.gather(id, ME, k),
    actors: [ranger(ME, AWAY, { cast: k }), foe(AWAY)],
  });

/** The standing trap as the Ranger's team sees it: the renderer's ground (icon on the east rim), the laid thing at the centre, the Ranger gone off. @param {string} id */
const standing = (id, r = RA) =>
  scene({
    ground: ground(TRAP_AT, r, { rim: true, pool: 0.08 }) + D.laid(id, TRAP_AT),
    actors: [ranger([40, 190], AWAY)],
  });

/**
 * The spring: the area flash in the ally colour (the Ranger's view), the
 * spring at the centre, foes with their marks, the Ranger far off.
 * @param {string} id @param {Array<[Pt, Hit, Partial<Actor>?]>} foes
 */
const sprung = (
  id,
  foes,
  o = /** @type {{ r?: number, air?: boolean, floats?: string, k?: number, extra?: string }} */ ({}),
) => {
  const r = o.r ?? RA;
  const sp = D.spring(id, TRAP_AT, r, o.k ?? 0.45);
  return scene({
    ground: areaFlash(TRAP_AT, r) + (o.air ? "" : sp) + (o.extra ?? ""),
    actors: [
      ranger(FAR, TRAP_AT),
      ...foes.map(([t, hit, more]) => struck(id, t, TRAP_AT, hit, more ?? {})),
    ],
    air: (o.air ? sp : "") + (o.floats ?? ""),
  });
};

/** The trap gone without springing: the renderer's ground gone, the laid thing's aftermath half faded. @param {string} id */
const goneOut = (id) =>
  scene({
    ground: D.laid(id, TRAP_AT, 0.4),
    actors: [ranger([40, 190], AWAY)],
  });

const LAY_CAP = (/** @type {string} */ what, cast = "2 s") =>
  `The laying, a ${cast} cast: the gather, four ${what} drawn in from r+14 to the feet over progress, gone under the body, where the trap lies. Stopped: nothing. The release fades them in 0.15 s. The message after has only skill-used and no area: the impact draws nothing on it.`;
const STAND_CAP = (/** @type {string} */ what) =>
  `Standing, for the Ranger's team only (the traps channel): the renderer's pool, solid edge and pip, its icon moved to the east rim, and ${what} at the centre, still. No trigger ring: 40 is not on the wire. A foe sees none of it.`;

// 0 The Ranger leaves something on the ground ---------------------------------------------
{
  const ids = [
    "barbed-trap",
    "flame-trap",
    "dust-trap",
    "spike-trap",
    "vipers-nest",
    "tripwire",
    "smoke-trap",
    "snare",
    "piercing-trap",
    "healing-spring",
  ];
  const names = ["coil", "pot", "bag", "board", "nest", "wire", "bomb", "noose", "bodkin", "well"];
  const slot = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([28 + (i % 5) * 46, i < 5 ? 54 : 138]);
  const D18 = steelTrapVocab(1.8);
  const laidAll = scene({
    ground: ids.map((id, i) => D18.laid(id, slot(i))).join(""),
    actors: [],
    air:
      names.map((n, i) => ctext(slot(i)[0], slot(i)[1] + (i === 9 ? 44 : 30), n, 8)).join("") +
      ctext(PW / 2, 210, "the nine laid traps and the well, at 1.8 px/u", 8),
  });
  const sAt = (/** @type {number} */ i) =>
    /** @type {Pt} */ (
      [
        [48, 60],
        [128, 60],
        [208, 60],
        [72, 160],
        [180, 160],
      ][i]
    );
  const springsA = scene({
    ground: D.snap(sAt(0), 0.5) + D.billow(sAt(2), u(46), 0.5) + D.lash(sAt(4), 0.55),
    actors: [],
    air:
      D.flare(sAt(1), 0.45) +
      D.spikes(sAt(3), 0.5) +
      ctext(sAt(0)[0], 110, "snap", 8) +
      ctext(sAt(1)[0], 110, "flare", 8) +
      ctext(sAt(2)[0], 110, "billow", 8) +
      ctext(sAt(3)[0], 205, "spikes", 8) +
      ctext(sAt(4)[0], 205, "lash", 8),
  });
  const springsB = scene({
    ground:
      D.twang(sAt(0), 0.45) +
      D.smoke(sAt(1), u(50), 0.45) +
      D.cinch(sAt(2), 0.5) +
      D.welling(sAt(4), u(30), 0.5),
    actors: [],
    air:
      D.bolt(sAt(3), 0.5) +
      ctext(sAt(0)[0], 110, "twang", 8) +
      ctext(sAt(1)[0], 110, "smoke", 8) +
      ctext(sAt(2)[0], 110, "cinch", 8) +
      ctext(sAt(3)[0], 205, "bolt", 8) +
      ctext(sAt(4)[0], 205, "welling", 8),
  });
  const from = /** @type {Pt} */ ([125, 300]);
  const mk = /** @type {Array<[string, string, Hit]>} */ ([
    ["nick", "piercing-trap", { damage: 1 }],
    ["jaw", "snare", { applied: ["crippled"] }],
    ["jaw, bleed", "barbed-trap", { applied: ["crippled", "bleeding"] }],
    ["fangs", "vipers-nest", { applied: ["poison"] }],
    ["lick", "flame-trap", { burned: true }],
    ["veil", "dust-trap", { applied: ["blind"] }],
    ["veil, dazed", "smoke-trap", { applied: ["blind", "dazed"] }],
    ["snuff", "smoke-trap", { interrupted: true }],
    ["heave", "spike-trap", { knocked: true }],
    ["trip", "tripwire", { knocked: true }],
    ["rise", "healing-spring", { healed: 1 }],
  ]);
  const mAt = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([32 + (i % 4) * 62, 34 + Math.floor(i / 4) * 68]);
  const marksAll = scene({
    Z: S,
    actors: mk.map(
      ([, id, hit], i) =>
        /** @type {Actor} */ ({
          x: mAt(i)[0],
          y: mAt(i)[1],
          team: hit.healed ? C.friend : C.foe,
          bar: false,
          down: hit.knocked,
          over: D.marks(id, mAt(i), from, hit),
        }),
    ),
    air: mk.map(([l], i) => ctext(mAt(i)[0], mAt(i)[1] + 32, l, 7)).join(""),
  });
  rows.push({
    name: "The Ranger leaves something on the ground, and it goes off later, away from the Ranger: a laid thing, a spring at its centre, a mark per hit",
    beats: [laidAll, springsA, springsB, marksAll],
    captions: [
      "The laid thing, one small flat shape per trap, lit from the north-west with a short south-east shadow, still: the coil, the pot, the bag, the gold-rimmed board, the nest, the wire, the gold-banded bomb, the noose, the bodkin. Healing Spring lays the well, a ring of stones round its icon.",
      "The springs, at the trap's centre (the message's area), over the renderer's area flash: the snap, barbs thrown out flat; the flare, board H's tongues and embers; the billow, grit rolling out low (drawn to 46 u here); the spikes, points up round a gold ring; the lash, three venom serpents.",
      "The twang, the wire whipping back to its pegs; the smoke, a dark ring in the renderer's blind smoke round a gold ring (drawn to 50 u here); the cinch, the noose drawn tight; the bolt, one bodkin driven up; and Healing Spring's welling, water off the well at each pulse.",
      "The marks, keyed on the hit, in its cue's colour: the nick (damage), the jaw (crippled, dust), the bleed (red), the fangs (poison, H's venom), the lick (burned, H's tongue), the veil (blind smoke; a pale star for dazed), the snuff (interrupted), the heave and the trip (knocked), the rise (healed).",
    ],
  });
}

// 1 Barbed Trap ---------------------------------------------------------------------------
{
  const f1 = /** @type {Pt} */ ([164, 86]),
    f2 = /** @type {Pt} */ ([192, 156]);
  const barbs = /** @type {Hit} */ ({ damage: 1, applied: ["crippled", "bleeding"] });
  const foeView = scene({
    ground: areaFlash(TRAP_AT, RA, C.foe) + D.snap(TRAP_AT, 0.45),
    actors: [
      /** @type {Actor} */ ({
        x: FAR[0],
        y: FAR[1],
        team: C.foe,
        health: 0.85,
        over: D.bow(FAR, TRAP_AT, 0, true),
      }),
      struck("barbed-trap", f1, TRAP_AT, barbs, { team: C.friend }),
      struck("barbed-trap", f2, TRAP_AT, barbs, { team: C.friend }),
    ],
    air: float(f1, "-20") + float(f2, "-20"),
  });
  rows.push({
    name: "Barbed Trap: a 2 s cast; one spring, area 81: piercing damage, crippled and bleeding. The coil; the snap; the jaw and the bleed on each foe",
    beats: [
      laying("barbed-trap"),
      standing("barbed-trap"),
      sprung(
        "barbed-trap",
        [
          [f1, barbs],
          [f2, barbs],
        ],
        { floats: float(f1, "-20") + float(f2, "-20") },
      ),
      foeView,
    ],
    captions: [
      LAY_CAP("barbs"),
      STAND_CAP("the coil, an iron ring with eight barbs out"),
      "The spring, its own message under ranger.barbed-trap with area at the trap: the renderer's flash, the snap (barbs thrown out flat, 400 ms) at the centre, and on each foe hit the nick (damage), the jaw (applied crippled) and the bleed (applied bleeding). Who stepped in is not on the message.",
      "The same spring as a foe sees it, the first it ever sees of this trap (before it, bare floor, row 11, panel 3): its own side blue, the Ranger red, the renderer's flash in foe red, the caster's side as it reads it. The snap sits inside it, never doubling its ring; the marks are the same for everyone.",
    ],
  });
}

// 2 Flame Trap ----------------------------------------------------------------------------
{
  const f1 = /** @type {Pt} */ ([164, 86]),
    f2 = /** @type {Pt} */ ([192, 156]);
  const fire = /** @type {Hit} */ ({ damage: 1, burned: true });
  const pulse = scene({
    ground: ground(TRAP_AT, RA, { pool: 0.1 }) + areaFlash(TRAP_AT, RA, C.friend, 0.2),
    actors: [
      ranger(FAR, TRAP_AT),
      struck("flame-trap", f1, TRAP_AT, fire, { over: D.flameCue(f1) }),
      foe([214, 70], { over: "" }),
    ],
    air: D.flare(TRAP_AT, 0.4) + float(f1, "-17"),
  });
  rows.push({
    name: "Flame Trap: a 2 s cast; springs at its end too; three pulses a second apart, area 81: fire damage, burning. The pot; the flare; the lick",
    beats: [
      laying("flame-trap"),
      standing("flame-trap"),
      sprung(
        "flame-trap",
        [
          [f1, fire],
          [f2, fire],
        ],
        { air: true, floats: float(f1, "-17") + float(f2, "-17") },
      ),
      pulse,
    ],
    captions: [
      LAY_CAP("embers"),
      STAND_CAP("the pot, clay with an ember cross on its lid"),
      "The spring: area, damage and burned on each foe. The flare, board H's tongue three times off the pot and six embers to 19 u, 450 ms; on each foe the nick and the lick, two tongues standing off the legs, the burning cue's orange. The burn's length is an amount: never read.",
      "A later pulse, its own message with area: the same flare and the same marks, only on foes hit. The trap is now a pulse area everyone sees, the renderer's plain violet, dashed for foes, still: no flames (groundArt reads only pulse acts). A foe out of it gets nothing. No schedule: cut.",
    ],
  });
}

// 3 Dust Trap -----------------------------------------------------------------------------
{
  const f1 = /** @type {Pt} */ ([164, 86]),
    f2 = /** @type {Pt} */ ([192, 156]);
  const dust = /** @type {Hit} */ ({ damage: 1, applied: ["blind"] });
  const pulse = scene({
    ground:
      ground(TRAP_AT, RA, { pool: 0.1 }) +
      areaFlash(TRAP_AT, RA, C.friend, 0.2) +
      D.billow(TRAP_AT, RA, 0.6),
    actors: [
      ranger(FAR, TRAP_AT),
      struck("dust-trap", f1, TRAP_AT, dust, { over: blindCue(f1) }),
      foe([222, 184], { over: blindCue([222, 184]) }),
    ],
    air: float(f1, "-22"),
  });
  rows.push({
    name: "Dust Trap: a 2 s cast, 25 Energy; springs at its end too; five pulses a second apart, area 81: blind, typeless damage. The bag; the billow; the veil",
    beats: [
      laying("dust-trap"),
      standing("dust-trap"),
      sprung(
        "dust-trap",
        [
          [f1, dust],
          [f2, dust],
        ],
        { floats: float(f1, "-22") + float(f2, "-22") },
      ),
      pulse,
    ],
    captions: [
      LAY_CAP("grit lumps"),
      STAND_CAP("the bag, a lumpy grit sack tied at the neck"),
      "The spring: area, applied blind and damage per foe. The billow, eight grit clouds rolling out low from the bag to 0.45 R, under the bodies, 500 ms; on each foe the nick and the veil, a band of the blind cue's smoke across the head. The blind worn after is the renderer's cue.",
      "Pulses two to five, each its own message: the same billow, the veil again on each foe hit (applied is the message's claim, not a new blind). The foe that walked out wears the renderer's blind cue and gets nothing of ours. The area is the renderer's, plain, for everyone.",
    ],
  });
}

// 4 Spike Trap ----------------------------------------------------------------------------
{
  const f1 = /** @type {Pt} */ ([164, 86]),
    f2 = /** @type {Pt} */ ([192, 156]);
  const hit = /** @type {Hit} */ ({ damage: 1, applied: ["crippled"], knocked: true });
  const pulse = scene({
    ground: ground(TRAP_AT, RA, { pool: 0.1 }) + areaFlash(TRAP_AT, RA, C.friend, 0.2),
    actors: [
      ranger(FAR, TRAP_AT),
      struck("spike-trap", f1, TRAP_AT, { damage: 1, applied: ["crippled"] }, { down: true }),
      struck("spike-trap", f2, TRAP_AT, hit),
      foe([220, 190], { over: dustCue([220, 190], [1, -0.4]) }),
    ],
    air: D.spikes(TRAP_AT, 0.5) + float(f1, "-34") + float(f2, "-34"),
  });
  rows.push({
    name: "Spike Trap (elite): a 2 s cast; springs at its end too; two pulses 1 s apart, area 81: piercing damage, crippled, knockdown. Board; spikes; heave",
    beats: [
      laying("spike-trap"),
      standing("spike-trap"),
      sprung(
        "spike-trap",
        [
          [f1, hit],
          [f2, hit],
        ],
        { air: true, floats: float(f1, "-34") + float(f2, "-34") },
      ),
      pulse,
    ],
    captions: [
      LAY_CAP("points"),
      STAND_CAP("the board, a gold-rimmed plank with nine short points"),
      "The spring: area, damage, applied crippled and knocked per foe. The spikes, seven points up off the board, 6 to 12 u, round the elite's gold ring, 350 ms; on each foe, in the renderer's lying pose, the heave (three points under its south edge, for knocked, the nick's place) and the jaw.",
      "The later pulse, a second on, its own message: the same spikes. A foe still down from the spring (2 s knockdown, effects.ts:1187) gets no knocked: the nick and the jaw only. A foe that walked in is newly knocked: the heave and the jaw. The pose is the renderer's; the heave never lifts or turns the body. A foe that left the area: its dust cue only.",
    ],
  });
}

// 5 Viper's Nest ----------------------------------------------------------------------------
{
  const f1 = /** @type {Pt} */ ([164, 86]),
    f2 = /** @type {Pt} */ ([192, 156]);
  const hit = /** @type {Hit} */ ({ damage: 1, applied: ["poison"] });
  rows.push({
    name: "Viper's Nest (Beast Mastery): a 2 s cast; one spring, area 81: piercing damage, poison. The nest; the lash; the fangs",
    beats: [
      laying("vipers-nest"),
      standing("vipers-nest"),
      sprung(
        "vipers-nest",
        [
          [f1, hit],
          [f2, hit],
        ],
        { floats: float(f1, "-29") + float(f2, "-29") },
      ),
      goneOut("vipers-nest"),
    ],
    captions: [
      LAY_CAP("venom drops"),
      STAND_CAP("the nest, a ring of twigs round a venom-green coil"),
      "The spring: area, damage and applied poison per foe. The lash, three venom serpents striking out of the nest along the ground, 450 ms; on each foe the nick and the fangs, two punctures at the legs with board H's drops rising. Board H's three poisons are on arrows and blows; this one comes up from the ground.",
      "Never sprung: at 90 s a trap that does not spring at its end just leaves the list, as it does when its owner leaves or the 32 cap drops it. The nest's aftermath fades out, for the Ranger's team only, 300 ms: it claims no spring. A foe saw nothing then, and sees nothing now.",
    ],
  });
}

// 6 Tripwire --------------------------------------------------------------------------------
{
  const f1 = /** @type {Pt} */ ([164, 86]),
    f2 = /** @type {Pt} */ ([192, 156]);
  const plain = /** @type {Hit} */ ({ damage: 1 });
  const tripped = /** @type {Hit} */ ({ damage: 1, knocked: true });
  const onCrippled = scene({
    ground: areaFlash(TRAP_AT, RA) + D.twang(TRAP_AT, 0.45),
    actors: [
      ranger(FAR, TRAP_AT),
      struck("tripwire", f1, TRAP_AT, tripped, { under: dustCue(f1, [-1, -0.2]) }),
      struck("tripwire", f2, TRAP_AT, plain),
    ],
    air: float(f1, "-17") + float(f2, "-17"),
  });
  rows.push({
    name: "Tripwire: a 2 s cast; one spring, area 81: piercing damage, and a knockdown only on a foe already crippled. The wire; the twang; the trip",
    beats: [
      laying("tripwire"),
      standing("tripwire"),
      sprung(
        "tripwire",
        [
          [f1, plain],
          [f2, plain],
        ],
        { floats: float(f1, "-17") + float(f2, "-17") },
      ),
      onCrippled,
    ],
    captions: [
      LAY_CAP("pegs"),
      STAND_CAP("the wire, two pegs and a taut line, a little off level so it is never a bar"),
      "The spring on two foes that were not crippled: area and damage each, no knocked. The twang, the wire parting at its middle and each half whipping back to its peg, 300 ms, flat on the ground; on each foe the nick only. Nothing is guessed from a foe's cues.",
      "The same spring with one foe already crippled (the renderer's dust cue): its hit has knocked, so it gets the trip, the wire taut across the shins of the renderer's lying pose, at the wire's own slant; the other foe the nick. The trip is drawn only where knocked says so.",
    ],
  });
}

// 7 Smoke Trap ------------------------------------------------------------------------------
{
  const RS = u(AREA_SMOKE);
  const f1 = /** @type {Pt} */ ([164, 86]),
    f2 = /** @type {Pt} */ ([192, 156]);
  const hit = /** @type {Hit} */ ({ applied: ["blind", "dazed"] });
  const cut = /** @type {Hit} */ ({ applied: ["blind", "dazed"], interrupted: true });
  const casting = scene({
    ground: areaFlash(TRAP_AT, RS) + D.smoke(TRAP_AT, RS, 0.45),
    actors: [
      ranger(FAR, TRAP_AT),
      caster(f1, TRAP_AT, { over: D.marks("smoke-trap", f1, TRAP_AT, cut) }),
      struck("smoke-trap", f2, TRAP_AT, hit),
    ],
  });
  rows.push({
    name: "Smoke Trap (elite): a 2 s cast; one spring, area 109: blind and dazed, no damage; Dazed cuts a spell. The bomb; the smoke; the veil, the snuff",
    beats: [
      laying("smoke-trap"),
      standing("smoke-trap", RS),
      sprung(
        "smoke-trap",
        [
          [f1, hit],
          [f2, hit],
        ],
        { r: RS },
      ),
      casting,
    ],
    captions: [
      LAY_CAP("bits of the bomb"),
      STAND_CAP("the bomb, a dark clay ball under a gold band, its fuse unlit"),
      "The spring: the widest area and applied blind and dazed per foe, no damage, no float. The smoke, a ring of dark clouds in the blind cue's smoke rolling out low to 0.5 R round the elite's gold ring, under the bodies, 500 ms; on each foe the veil with its pale dazed star. No nick: no damage.",
      "A foe casting a spell: Dazed cut it, so its hit has interrupted, and it gets the snuff, a small Energy spark capped in smoke at the near hand, 400 ms. Dazed cuts only spells, so a foe not casting, or casting a signet or an attack skill, gets no interrupted and no snuff. Not board B's pin, not board H's gas.",
    ],
  });
}

// 8 Snare -----------------------------------------------------------------------------------
{
  const f1 = /** @type {Pt} */ ([164, 86]),
    f2 = /** @type {Pt} */ ([192, 156]);
  const hit = /** @type {Hit} */ ({ applied: ["crippled"] });
  const stopped = scene({
    actors: [
      ranger(ME, AWAY, { cast: 0.5, over: D.star(D.entryOf(ME, AWAY), u(4.2), STEEL.gold, 0.95) }),
      foe(AWAY, { over: D.bow(AWAY, ME, 0.1, true) }),
    ],
    air: ctext(ME[0], ME[1] + 40, "stopped: no gather, no trap", 8),
  });
  rows.push({
    name: "Snare: a 1.5 s cast, 5 Energy; one spring, area 81: crippled only, no damage. The noose; the cinch; the jaw",
    beats: [
      laying("snare"),
      standing("snare"),
      sprung("snare", [
        [f1, hit],
        [f2, hit],
      ]),
      stopped,
    ],
    captions: [
      LAY_CAP("rope bits", "1.5 s"),
      STAND_CAP("the noose, a rope loop and its tail to a peg"),
      "The spring: area and applied crippled per foe, nothing else; a status alone still makes a hit. The cinch, the noose drawn tight to its peg, 300 ms; on each foe the jaw, iron closing on the legs with the crippled cue's dust behind. No nick, no float: no damage.",
      "The laying cut short: a landed attack interrupts a trap's cast (easily interrupted) unless Trapper's Focus is worn. That is the cast's stopped beat, the renderer's: the gather draws nothing, and there is no trap, so no standing look. Trapper's Speed's faster cast is the cast bar's own.",
    ],
  });
}

// 9 Piercing Trap ---------------------------------------------------------------------------
{
  const f1 = /** @type {Pt} */ ([164, 86]),
    f2 = /** @type {Pt} */ ([192, 156]);
  const hit = /** @type {Hit} */ ({ damage: 1 });
  const twice = /** @type {Hit} */ ({ damage: 2 });
  let rnd = 7;
  const r01 = () => (rnd = (rnd * 9301 + 49297) % 233280) / 233280;
  const cracked = scene({
    ground: areaFlash(TRAP_AT, RA),
    actors: [
      ranger(FAR, TRAP_AT),
      struck("piercing-trap", f1, TRAP_AT, twice, { over: D.cracked(f1, r01) }),
      struck("piercing-trap", f2, TRAP_AT, hit),
    ],
    air:
      D.bolt(TRAP_AT, 0.45) +
      float(f1, "-41") +
      float(f1, "-51", FLOAT_HARM, S, 12) +
      float(f2, "-41"),
  });
  rows.push({
    name: "Piercing Trap: a 2 s cast; one spring, area 81: piercing damage, and a second blow on a foe wearing Cracked Armor. The bodkin; the bolt; the nick",
    beats: [
      laying("piercing-trap"),
      standing("piercing-trap"),
      sprung(
        "piercing-trap",
        [
          [f1, hit],
          [f2, hit],
        ],
        { air: true, floats: float(f1, "-41") + float(f2, "-41") },
      ),
      cracked,
    ],
    captions: [
      LAY_CAP("steel points"),
      STAND_CAP("the bodkin, one long point standing on an iron plate"),
      "The spring: area and damage per foe. The bolt, the one bodkin driven up off its plate, its tip to 16.8 u, the spark and shards to about 20 u, 300 ms; on each foe the nick. Nothing else: Piercing Trap is the plain one, and reads apart by its bodkin, not by a mark.",
      "A foe wearing Cracked Armor (the renderer's pale flecks) takes two damage events in the one message: one hit with damage 2. The board draws one nick for it all; the second float is the renderer's. An event count reads as an amount, and the cracks already say why.",
    ],
  });
}

// 10 Healing Spring -------------------------------------------------------------------------
{
  const RH = u(AREA_SPRING);
  const HS = /** @type {Pt} */ ([122, 120]);
  const al = /** @type {Pt} */ ([152, 108]);
  const full = /** @type {Pt} */ ([126, 168]);
  const me = /** @type {Pt} */ ([102, 126]);
  const pool = (/** @type {number} */ k, /** @type {boolean} */ healed) =>
    scene({
      ground:
        ground(HS, RH, { swirl: true, pool: 0.15 }) +
        D.well(HS) +
        (k >= 0 ? D.welling(HS, RH, k) : ""),
      actors: [
        ranger(me, AWAY, { health: 0.6, over: healed ? D.rise(me, 0.4) : "" }),
        ally(al, { over: healed ? D.rise(al, 0.4) : "" }),
        ally(full, { health: 1 }),
        foe([222, 80]),
      ],
      air: healed ? float(me, "+51", FLOAT_HEAL) + float(al, "+51", FLOAT_HEAL) : "",
    });
  const idle = scene({
    ground: ground(HS, RH, { swirl: true, pool: 0.15 }) + D.well(HS) + D.welling(HS, RH, 0.5),
    actors: [ranger([46, 188], AWAY, { health: 1 }), ally([210, 170], { health: 1 })],
  });
  rows.push({
    name: "Healing Spring: a trap by type only; a pulse area from placing, five pulses 2 s apart, area 40 on allies and the Ranger: heal. The well; the welling; the rise",
    beats: [
      scene({
        ground: D.gather("healing-spring", ME, 0.7),
        actors: [ranger(ME, AWAY, { cast: 0.7, health: 0.6 }), foe(AWAY)],
      }),
      pool(0.35, false),
      pool(0.55, true),
      idle,
    ],
    captions: [
      "The laying, a 2 s cast: the gather, four stones with water drawn in to the feet. No foe springs it and there is no standing trap: the area is placed at once, in every snapshot, so everyone sees it, foes too. Nothing of it is hidden.",
      "A pulse, on its schedule: a groundPulse art reads pulses (pulseTimes, from startedAt), five, 2 s apart. The renderer's pool, swirls and edge, its icon kept at the centre; round it the well, and at each pulse the welling, water off the stones and a ripple out to the edge, 600 ms.",
      "A pulse that healed: its own message with area and healed on each ally, the Ranger among them. The rise on each, a pale water ring at the feet and three drops up the south side, 600 ms. The ally at full health gets no heal event and no rise. Never the amount.",
      "A pulse with nobody hurt sends no heal event, so no message: the welling still plays on its schedule, and nothing rises. Read apart from a Monk's heal: water up from the ground, never light from above; and from a trap going off: it wells, nothing snaps.",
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
  "the laying (the cast)",
  "standing, as the Ranger's team sees it",
  "the spring",
  "a later pulse, the end, or the other read",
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

/**
 * A panel split in two floors: the right half laid over in `floor` with its
 * own specks, a line between. @param {{ fill: string, dark: string, light: string }} floor @param {number} seed
 */
const rightFloor = (floor, seed) => {
  const rnd = prng(seed);
  let s = `<rect x="${f(PW / 2)}" y="0" width="${f(PW / 2)}" height="${f(PH)}" fill="${floor.fill}"/>`;
  for (let i = 0; i < 35; i++) {
    s += disc(
      PW / 2 + rnd() * (PW / 2),
      rnd() * PH,
      1.5 + rnd() * 3,
      i % 2 ? floor.dark : floor.light,
      0.8,
    );
  }
  return (
    s +
    `<line x1="${f(PW / 2)}" y1="0" x2="${f(PW / 2)}" y2="${f(PH)}" stroke="#000" stroke-opacity="0.5"/>`
  );
};

/** The kit on half a floor, from `x0`: four laid things, the well, a flare and a foe it hit with the lick, the nick and the veil. */
const kitHalf = (/** @type {number} */ x0) => {
  const at = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x0 + x, y]);
  const c = at(36, 176);
  const t = at(92, 160);
  return scene({
    ground:
      D.laid("barbed-trap", at(28, 34)) +
      D.laid("smoke-trap", at(94, 34)) +
      D.laid("vipers-nest", at(28, 96)) +
      D.well(at(90, 96)) +
      D.welling(at(90, 96), u(20), 0.4),
    actors: [
      struck("flame-trap", t, c, { damage: 1, burned: true, applied: ["blind"] }, { bar: false }),
    ],
    air: D.flare(c, 0.4),
  });
};

{
  const pale = rightFloor(WET_SAND, 1101) + kitHalf(0) + kitHalf(PW / 2);
  const dark = rightFloor(HALL, 1102) + kitHalf(0) + kitHalf(PW / 2);

  // the Ranger's team and a foe looking at the same spot before the spring
  const mid = PW / 2;
  const side = scene({
    ground:
      ground([62, 110], u(30), { rim: true, pool: 0.08 }) +
      D.laid("barbed-trap", [62, 110]) +
      `<line x1="${f(mid)}" y1="8" x2="${f(mid)}" y2="${f(PH - 8)}" stroke="${C.ink}" stroke-width="1" stroke-dasharray="4 4"/>`,
    actors: [ally([40, 176], { bar: false }), ally([196, 120], { bar: false })],
    air: ctext(62, 206, "the Ranger's team", 8) + ctext(188, 206, "a foe's view: nothing", 8),
  });

  // the stack: three traps on one spot springing on one tick, three messages at one centre
  const sc = TRAP_AT;
  const k1 = /** @type {Pt} */ ([164, 86]);
  const k2 = /** @type {Pt} */ ([192, 156]);
  const stackHit = /** @type {Hit} */ ({
    damage: 3,
    applied: ["crippled", "bleeding", "crippled"],
    burned: true,
    knocked: true,
  });
  const stack = scene({
    ground: areaFlash(sc, RA, C.friend, 0.2) + D.snap(sc, 0.5),
    actors: [
      ranger(FAR, sc),
      foe(k1, { down: true, over: D.marks("spike-trap", k1, sc, stackHit) }),
      foe(k2, { down: true, over: D.marks("spike-trap", k2, sc, stackHit) }),
    ],
    air: D.spikes(sc, 0.5) + D.flare(sc, 0.4),
  });

  extraRow(
    rows.length,
    "Floors (wet sand and heavenly ground, the hall and the Training Ground), the two views of one spot, and the stack: three springs on one tick",
    [
      [
        pale,
        "Heavenly ground #e8dfc8 (left), the risk for the grit and the rope, and wet sand #878472 (right), for the bag and the twigs: each laid thing keeps its dark outline and south-east shadow, so it sits on the floor; the steel reads on its iron edge, the water ring pale on its deep ring.",
        HEAVENLY,
      ],
      [
        dark,
        "Training Ground grass #353926 (left), the risk for the nest: the coil is the bubble green, yellower than any grass and edged dark. The hall #3a3834 (right), the risk for the bomb: its lit cap and gold band hold it, as the blind edge holds the smoke. Flame and steel glow on both.",
        TRAIN,
      ],
      [
        side,
        "The same moment from both sides, the area cut to 30 u to fit. Left, the Ranger's team: the renderer's ground with its icon on the rim and the coil still at its centre. Right, a foe at such a spot (its own body blue): bare floor. Nothing of a trap is drawn for a foe before its spring.",
        STUDY,
      ],
      [
        stack,
        "The stack: Barbed, Flame and Spike Trap laid on one spot spring on one tick, three messages at one centre, in id order. The snap on the ground, the flare and the spikes standing over it; on each foe one jaw, the bleed, the lick and the heave on the lying body. Marks of the same kind coincide: no smear.",
        STUDY,
      ],
    ],
  );
}

{
  // reads apart at 1 px/u: the ten laid, the cripples, the two blinds, the two knockdowns
  const ids = Object.keys(D1.LAID);
  const lAt = (/** @type {number} */ i) =>
    /** @type {Pt} */ (i < 9 ? [16 + i * 23, 26] : [228, 30]);
  const from = /** @type {Pt} */ ([125, 320]);
  const cr = /** @type {Array<[Pt, string, string, Hit]>} */ ([
    [[34, 92], "barbed", "barbed-trap", { damage: 1, applied: ["crippled", "bleeding"] }],
    [[94, 92], "spike", "spike-trap", { damage: 1, applied: ["crippled"], knocked: true }],
    [[154, 92], "snare", "snare", { applied: ["crippled"] }],
    [[214, 92], "trip", "tripwire", { damage: 1, knocked: true }],
    [[34, 168], "dust", "dust-trap", { damage: 1, applied: ["blind"] }],
    [[94, 168], "smoke", "smoke-trap", { applied: ["blind", "dazed"] }],
    [[154, 168], "heave", "spike-trap", { damage: 1, knocked: true }],
    [[214, 168], "trip", "tripwire", { damage: 1, knocked: true }],
  ]);
  const apart = scene({
    Z: 1,
    ground: ids.map((id, i) => D1.laid(id, lAt(i))).join(""),
    actors: cr.map(([p, , id, hit]) => struck(id, p, from, hit, { bar: false }, D1)),
    air: cr.map(([p, l]) => ctext(p[0], p[1] + 30, l, 7)).join(""),
  });

  // fires and poisons beside board H, and the snuff beside the pin and the gas
  const fx = /** @type {Pt} */ ([-60, 260]);
  const tw = /** @type {Array<[Pt, string, (t: Pt) => string]>} */ ([
    [
      [40, 50],
      "I: lick",
      (t) => D1.marks("flame-trap", t, [t[0], t[1] + 60], { damage: 1, burned: true }),
    ],
    [[100, 50], "H: embers", (t) => D1.strike(t, fx) + D1.embers(t, fx, 0.5)],
    [[160, 50], "H: kindle", (t) => D1.kindle(t, fx, 0.6)],
    [[220, 50], "H: ring", (t) => D1.burstRing(t, fx, 0.6)],
    [
      [40, 118],
      "I: fangs",
      (t) => D1.marks("vipers-nest", t, [t[0], t[1] + 60], { damage: 1, applied: ["poison"] }),
    ],
    [[100, 118], "H: burst", (t) => D1.strike(t, fx) + D1.burst(t, fx, 0.6)],
    [[160, 118], "H: smear", (t) => D1.smear(t, fx, 0.7)],
    [[220, 118], "H: tip", (t) => D1.tip(t, fx)],
  ]);
  const sn = /** @type {Array<[Pt, string, (t: Pt) => string]>} */ ([
    [[60, 186], "I: snuff", (t) => D1.snuff(t, fx)],
    [[125, 186], "B: pin", (t) => D1.pin(t, fx)],
    [[190, 186], "H: gas", (t) => D1.gas(t, fx, 0.5)],
  ]);
  const twins = scene({
    Z: 1,
    actors: [
      ...tw.map(([p, , m]) => foe(p, { bar: false, over: m(p) })),
      ...sn.map(([p, , m]) => caster(p, fx, { bar: false, over: m(p) }, D1)),
    ],
    air: [...tw, ...sn].map(([p, l]) => ctext(p[0], p[1] + 28, l, 7)).join(""),
  });

  // a sprung Flame Trap's pulse beside a fresh Barbed spring, and a standing nest under a fight
  const fl = /** @type {Pt} */ ([70, 80]);
  const bb = /** @type {Pt} */ ([180, 80]);
  const ns = /** @type {Pt} */ ([125, 176]);
  const busy = scene({
    ground:
      ground(fl, u(40), { pool: 0.1 }) +
      areaFlash(bb, u(40), C.friend, 0.2) +
      D.snap(bb, 0.45) +
      ground(ns, u(26), { rim: true, pool: 0.08 }) +
      D.laid("vipers-nest", ns),
    actors: [
      struck(
        "flame-trap",
        [86, 66],
        fl,
        { damage: 1, burned: true },
        { bar: false, over: D.flameCue([86, 66]) },
      ),
      struck(
        "barbed-trap",
        [196, 66],
        bb,
        { damage: 1, applied: ["crippled", "bleeding"] },
        { bar: false },
      ),
      ally([94, 170], { bar: false }),
      foe([158, 182], { bar: false }),
    ],
    air: D.flare(fl, 0.4),
  });

  // reduced motion: the stills
  const z1 = /** @type {Pt} */ ([46, 56]),
    z2 = /** @type {Pt} */ ([125, 56]),
    z3 = /** @type {Pt} */ ([204, 56]),
    z4 = /** @type {Pt} */ ([70, 160]),
    z5 = /** @type {Pt} */ ([180, 160]);
  const stills = scene({
    ground:
      D.snap(z1, 0.5) +
      D.cinch(z3, 0.5) +
      D.laid("smoke-trap", z4) +
      D.well(z5) +
      D.welling(z5, u(24), 0.5),
    actors: [],
    air: D.flare(z2, 0.5),
  });

  extraRow(
    rows.length + 1,
    "Reads apart at game zoom (the ten laid, the cripples, blinds and knockdowns, the fires and poisons beside board H), traps in a fight, reduced motion",
    [
      [
        apart,
        "At 1 px/u: the ten laid things in a row, each its own silhouette. The cripples: Barbed's jaw and bleed, Spike's heave and jaw on the lying body, Snare's jaw alone, Tripwire's trip with no jaw. The blinds: Dust's veil with a nick, Smoke's veil with its star and no nick. The knockdowns: points under, a wire across.",
        STUDY,
      ],
      [
        twins,
        "Beside board H: Flame Trap's lick stands off the legs; Incendiary's embers rise from the chest, Kindle's tongue and Ignite's ring sit at the entry. Viper's fangs at the legs against the burst, the smear and the tip at the entry. Bottom: the snuff, a capped blue spark, against the pin and the gas.",
        STUDY,
      ],
      [
        busy,
        "Left, a sprung Flame Trap's pulse in the renderer's plain area (the team's view, solid), the same flare again. Right, a fresh Barbed spring beside it, its snap and marks. Below, a standing nest under an ally and a foe fighting, still and flat: the bodies sit on top of it. Areas cut to fit.",
        STUDY,
      ],
      [
        stills,
        "Reduced motion: each spring is one held frame halfway (the snap at 12 u, the flare at its full 15 u, the cinch at r 4), the welling one frame with its ripple at half reach. The laid things never move anyway, so the standing look is the same: nothing loops on a standing trap. Nothing shakes.",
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
    "#5273 Ranger slice, board I: the traps. The Ranger leaves something on the ground, and it goes off later",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px, areas 81 u = ${f(RA)} px, past the panels); reads-apart rows at 1 px/unit. Pool, edge, icon, pip, area flash, cues, lying pose, bars, floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `wood ${TRAP.wood}, lit ${TRAP.woodLit}, dark ${TRAP.woodDark} · clay ${TRAP.clay} · rope ${TRAP.rope} · grit ${TRAP.grit}, lit ${TRAP.gritLit}, dark ${TRAP.gritDark} · bomb ${TRAP.bomb} · water ${TRAP.water}, deep ${TRAP.waterDeep} · stone ${TRAP.stone}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `the cues' own: dust ${TRAP.dust} (crippled), drop ${TRAP.drop} (bleeding), smoke ${TRAP.smoke} and edge ${TRAP.smokeEdge} (blind), spark ${TRAP.spark} (dazed) · H's venom ${VENOM.venom}, ember ${VENOM.ember} · gold ${TRAP.gold} (elites)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · laid 11 to 16 u, the well r ${String(D.WELL_R)} u · gather r+9 to the rim · springs 300 to 600 ms, the flare 15 u, embers 19 u, under r+8 on the trap · marks 400 to 600 ms inside r+8`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out } = render("5273-steel-traps-study", svg, W);
// Lossless: the board has no transparency, so the alpha channel goes and the
// rows are filtered one way; every pixel is the same, the file a fifth smaller.
execFileSync(
  "magick",
  [
    out,
    "-alpha",
    "off",
    "-strip",
    "-define",
    "png:compression-level=9",
    "-define",
    "png:compression-filter=1",
    "-define",
    "png:compression-strategy=1",
    out,
  ],
  { stdio: "ignore" },
);
const bytes = statSync(out).size;
console.log(`${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)}`);
