// Death Magic, the corpse and the price: the signature study board for the
// fourth Necromancer slice of #5273, board B of three. Thirteen skills
// that spend a corpse, a minion or the caster's own blood: Soul Feast,
// Consume Corpse, Necrotic Traversal, Putrid Explosion, Well of Suffering,
// Well of the Profane, Putrid Flesh, Verata's Gaze, Verata's Aura, Malign
// Intervention, Death Nova, Putrid Bile, Dark Aura. Then the kit on
// floors, the hearts, the bursts and the steps at 1.9x, a 4v4 at game
// zoom, the stack, reduced motion and the masterless minion.
//
// Board A (`5273-dark-risen-study.mjs`) set the figures, the call, the
// rise, the vanish and the threads; this board reuses them through
// `dark-corpse-vocab.mjs`, which adds the two Death hearts, the step, the
// corpse burst, the gaze and the eye, the aura beads, the knuckle, the
// charge and the nova, the bile and the sheath. The study is at 1.4 px per
// unit; the wells at 0.8 as every well board was (218 u across, radius 109).
//
// Geometry (visual-style.md §15, 1 px/u at game zoom): body r 14,
// brass ring r+2.5..4, health bar r+8..12, cast bar r+15..19. Worn marks
// stay inside r+6, each in a place no other Dark mark uses.
//
// Run: node scripts/assets/5273-dark-corpse-study.mjs
import {
  C,
  body,
  f,
  line,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { darkCorpseVocab, CUE } from "./dark-corpse-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./dark-curse-vocab.mjs").Mark} Mark */
/** @typedef {import("./dark-risen-vocab.mjs").Kind} Kind */
/** @typedef {import("./dark-corpse-vocab.mjs").DeathWell} DeathWell */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = darkCorpseVocab(S);
const K19 = darkCorpseVocab(1.9); // the close-ups
const K2 = darkCorpseVocab(2.4); // the stack
const K1 = darkCorpseVocab(1); // game zoom, the kinds, the cap
for (const kit of [K, K19, K2, K1]) {
  kit.rimOn.value = true; // the study floor is dark: the lit rim is on
  kit.Kc.rimOn.value = true;
}
/** The kit at a scene's zoom. @param {number} Z */
const kitAt = (Z) => (Z === 1.9 ? K19 : Z === 2.4 ? K2 : Z === 1 ? K1 : K);

const { BODY, TAU, DARK, BRASS, TRAIN, WET_SAND, HEAVENLY } = K;
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const GOLD = "#ffd76a";
const HEAL = "#7ee787";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean,
 *   down?: boolean, spent?: boolean, minion?: Kind, art?: string }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body, over-body marks, then ring, bar, halo and cast bar on top.
 * `minion` draws the figure on its plate with a narrower bar instead of a
 * body; `art` draws that string in the body's place (a rise, a vanish);
 * `down` a corpse, `spent` an exploited one.
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
  const KZ = kitAt(Z);
  if (o.art !== undefined) return (o.under ?? "") + o.art + (o.over ?? "");
  if (o.down)
    return (
      (o.under ?? "") +
      (o.spent ? KZ.exploited([x, y], o.team) : KZ.fallenBody([x, y], o.team)) +
      (o.over ?? "")
    );
  let s = o.under ?? "";
  if (o.minion !== undefined) {
    s += KZ.minion([x, y], o.minion, o.team);
    s += o.over ?? "";
    if (o.bar ?? true) {
      const top = y - KZ.barTop(o.minion),
        w = 24 * Z,
        h = 3.5 * Z;
      s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
      s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
    }
    return s;
  }
  s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.enchanted) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 3.25 * Z)}" fill="none" stroke="${BRASS}" stroke-width="${f(1.5 * Z)}"/>`;
  }
  if (o.elite) {
    s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 5 * Z)}" fill="none" stroke="${GOLD}" stroke-width="${f(1.2 * Z)}" stroke-opacity="0.7"/>`;
  }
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
      const a = (i / 6) * TAU + TAU / 12;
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
  return s;
};

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, bar?: boolean, down?: boolean, spent?: boolean, minion?: Kind, art?: string }} Actor */

/** A panel scene: ground art, bodies (each with its marks) back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure({ ...a, S: o.Z ?? S });
  s += o.air ?? "";
  return s;
};
/** A mark placed on an actor. @param {Actor} a @param {Mark[]} marks */
const wear = (a, ...marks) => ({
  ...a,
  under: (a.under ?? "") + marks.map((m) => m.under).join(""),
  over: (a.over ?? "") + marks.map((m) => m.over).join(""),
});
/** Over-body art as a mark. */
const over = (/** @type {string} */ s) => /** @type {Mark} */ ({ under: "", over: s });
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k });
/** A corpse: a fallen body, `spent` once a skill has exploited it. @param {Pt} b */
const corpse = (b, team = C.foe, spent = false) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, down: true, spent });
/** A standing minion of the friend team wearing `marks`. @param {Pt} b @param {Kind} kind @param {Mark[]} marks */
const risen = (b, kind, health = 0.9, ...marks) =>
  wear(/** @type {Actor} */ ({ x: b[0], y: b[1], team: C.friend, minion: kind, health }), ...marks);
/** Art standing in for a body at `b`, sorted with the bodies. @param {Pt} b @param {string} art */
const artAt = (b, art) => /** @type {Actor} */ ({ x: b[0], y: b[1], team: C.friend, art });
/** A number over a point, the renderer's float. @param {Pt} p @param {string} s @param {string} col */
const num = (p, s, col, Z = S) =>
  text(p[0] - s.length * 3.2 * (Z / S), p[1] - 30 * Z, s, 11 * (Z / S) + 1, col);
/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

// ---- positions ---------------------------------------------------------------------

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([52, 142]); // the Necromancer, left
const CORPSE = /** @type {Pt} */ ([142, 126]); // a fallen foe, middle
const FOE = /** @type {Pt} */ ([216, 98]); // a standing foe, right
const F2 = /** @type {Pt} */ ([200, 150]); // a second foe, near the first
const NEAR = /** @type {Pt} */ ([186, 112]); // where a step beside the foe lands
const ADJ = /** @type {Pt} */ ([188, 108]); // a minion adjacent to the foe
const EM = /** @type {Pt} */ ([176, 96]); // a foe's minion
const EM2 = /** @type {Pt} */ ([204, 146]); // a second foe minion
const DMG = "#ece6da";
const MASTERLESS = C.foe; // team -1 is foe to everyone; the renderer's plate says so

/** A standing creature on `team` wearing `marks`. @param {Pt} b @param {Kind} kind @param {string} team @param {Mark[]} marks */
const creature = (b, kind, team, health = 0.9, ...marks) =>
  wear(/** @type {Actor} */ ({ x: b[0], y: b[1], team, minion: kind, health }), ...marks);

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(300);
  const a = /** @type {Pt} */ ([60, 130]),
    b = /** @type {Pt} */ ([180, 130]);
  rows.push({
    name: "Dark, continued: the corpse spent four ways, the step, the two hearts, the eye and the marks in their places",
    beats: [
      scene({
        actors: [plain(CASTER, C.friend), corpse(CORPSE, C.foe, true), plain(FOE)],
        air: K.corpseFeed(CORPSE, CASTER, rnd, { k: 0.8 }),
      }),
      scene({
        actors: [artAt(a, K.stepOut(a, rnd, 0.5)), plain(b, C.friend)],
        air: K.stepIn(b, rnd, 0.4),
      }),
      scene({
        ground:
          K19.deathHeart([70, 110], "suffering") +
          K19.deathHeart([180, 110], "profane") +
          text(40, 180, "Suffering", 10, C.inkDim) +
          text(150, 180, "the Profane", 10, C.inkDim),
        actors: [],
      }),
      scene({
        actors: [
          creature([70, 150], "horror", C.friend, 0.9, over(K.eye([70, 150], "horror"))),
          wear(plain([170, 128], C.foe), over(K.knuckle([170, 128])), over(K.bile([170, 128]))),
        ],
        air: limitRing([170, 128]),
      }),
    ],
    captions: [
      "the corpse spent: a fresh corpse is exploited by Soul Feast (the life thread from the fallen body to the hand), Consume Corpse and Necrotic Traversal (the step), Putrid Explosion (the burst) and the two wells (the mouth). Every one leaves the renderer's exploited ink",
      "the step: a shadow step is the afterimage where the caster stood, a deep shade fading as smoke lets go of it and rises, and at the landing smoke that was wrapped round the body letting go outward. No pool, no tendril: a step leaves nothing on the ground",
      "the two hearts at 1.9x: the Curses' deep dome with a tell. Suffering's is the rot's drips running down off it, a maroon seep at each end: health leaving. The Profane's is a tarnished brass ring lying round it, broken and half sunk: the enchantment that will not close here",
      "the eye and the places: a minion owned by Verata's word wears a pale bead on its skull. The hexed body wears the knuckle (bone points behind the heels on the pool) and the bile (green drips from the mouth corners), inside r+6, in places no other Dark mark uses",
    ],
  });
}
// 1 Soul Feast -------------------------------------------------------------------------
{
  const rnd = prng(301);
  rows.push({
    name: "Soul Feast: 10 energy, 1 s, no recharge; steal 234 life from the nearest fresh corpse in spell range",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), corpse(CORPSE), plain(FOE)],
        air: K.castSmoke(CASTER, CORPSE, rnd),
      }),
      scene({
        actors: [
          { ...plain(CASTER, C.friend), health: 0.45 },
          corpse(CORPSE, C.foe, true),
          plain(FOE),
        ],
        air: K.corpseFeed(CORPSE, CASTER, rnd, { k: 0.55 }),
      }),
      scene({
        actors: [
          { ...plain(CASTER, C.friend), health: 0.8 },
          corpse(CORPSE, C.foe, true),
          plain(FOE),
        ],
        air: K.corpseFeed(CORPSE, CASTER, rnd, { k: 1 }) + num(CASTER, "+234", HEAL),
      }),
      scene({
        actors: [{ ...plain([60, 120], C.friend), health: 0.6 }, corpse([150, 150], C.foe, true)],
        air: K19.corpseFeed([150, 150], [60, 120], rnd, { k: 0.75 }),
        Z: 1.9,
      }),
    ],
    captions: [
      "cast (1 s): smoke gathering at the hand and curling down off it, as every Dark cast. Not the call: nothing rises. The skill picks the nearest fresh corpse of either team in spell range, no line of sight needed; with none it does not cast",
      "the land: the corpse goes to the renderer's exploited ink and the life thread leaves it, from the fallen body to the hand, droplets bunched at the body and streaked at the hand. The thread is Blood's; what it starts from, a corpse, is this skill",
      "the arrive: +234 over the caster as the last droplets land, the renderer's number. A fresh corpse is worth more than a living minion (Taste of Death's 340 is from a body with its own bar); the pulse at the hand is the thread's",
      "1.9x: the thread's start on a fallen body. Taste of Death's starts at a standing figure's ribs, the vampiric bite's at the horror's; this one rises off the ground where the body lies, so the three threads are told apart by their start",
    ],
  });
}
// 2 Consume Corpse ---------------------------------------------------------------------
{
  const rnd = prng(302);
  rows.push({
    name: "Consume Corpse: 5 energy, 1 s, no recharge; shadow step to a random corpse in spell range; +85 health, +17 energy",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.7), corpse(CORPSE), plain(FOE)],
        air: K.castSmoke(CASTER, CORPSE, rnd),
      }),
      scene({
        actors: [
          artAt(CASTER, K.stepOut(CASTER, rnd, 0.4)),
          corpse(CORPSE, C.foe, true),
          plain(CORPSE, C.friend),
          plain(FOE),
        ],
        air: K.stepIn(CORPSE, rnd, 0.35),
      }),
      scene({
        actors: [corpse(CORPSE, C.foe, true), plain(CORPSE, C.friend, 0.95), plain(FOE)],
        air:
          K.stepIn(CORPSE, rnd, 0.9) +
          num(CORPSE, "+85", HEAL) +
          num([CORPSE[0] + 22, CORPSE[1] + 12], "+17", CAST_FILL),
      }),
      scene({
        actors: [artAt([60, 128], K19.stepOut([60, 128], rnd, 0.5)), plain([170, 128], C.friend)],
        air: K19.stepIn([170, 128], rnd, 0.45),
        Z: 1.9,
      }),
    ],
    captions: [
      "cast (1 s), no aftercast: the smoke gathers at the hand with no target in it, since the corpse is a random one in spell range. With no corpse the cast is refused before any payment: nothing spent, nothing drawn",
      "the step, 300 ms: the afterimage where the caster stood, a deep shade with smoke letting go of it upward, and the caster already standing on the corpse with the landing smoke round them. The corpse flips to the exploited ink under their feet",
      "landed: the smoke thins outward and the two numbers come, +85 health in the renderer's green and +17 energy in its blue. The caster is wherever the corpse was: the step is the escape, the corpse the fuel",
      "1.9x: the two halves of a step. The afterimage is a body-shaped shade with no features, fading; the landing is six smoke tufts round the body letting go. The vanish's smoke curls down and pools; a step's rises and is gone. Nothing is left on the ground",
    ],
  });
}
// 3 Necrotic Traversal -----------------------------------------------------------------
{
  const rnd = prng(303);
  const selfFlank = /** @type {Pt} */ ([NEAR[0] - BODY * S * 0.55, NEAR[1] - BODY * S * 0.15]);
  const flank = (/** @type {Pt} */ b) =>
    /** @type {Pt} */ ([b[0] + BODY * S * 0.55, b[1] - BODY * S * 0.15]);
  rows.push({
    name: "Necrotic Traversal: 5 energy, 0.75 s, no recharge; step to the target foe; you are Diseased 6 s, foes there Poisoned 17 s",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), corpse(CORPSE), plain(FOE), plain(F2)],
        air: K.castSmoke(CASTER, FOE, rnd) + K.darkPulse(K.lie(CORPSE), 5, 0.8),
      }),
      scene({
        actors: [
          artAt(CASTER, K.stepOut(CASTER, rnd, 0.5)),
          corpse(CORPSE, C.foe, true),
          plain(NEAR, C.friend),
          plain(FOE),
          plain(F2),
        ],
        air:
          K.stepIn(NEAR, rnd, 0.5) +
          K.clot(flank(FOE), CUE.poison, 0.5) +
          K.clot(flank(F2), CUE.poison, 0.5) +
          K.clot(selfFlank, CUE.disease, 0.5),
      }),
      scene({
        actors: [{ ...casting(CASTER, C.friend, 0.6), health: 0.58 }, plain(FOE), plain(F2)],
        air:
          K.castSmoke(CASTER, FOE, rnd) +
          K.sacrifice(K.offHand(CASTER), 6, rnd, 0.8) +
          num(CASTER, "-22%", DARK.maroonLit),
      }),
      scene({
        actors: [plain([90, 128], C.friend), plain([170, 128])],
        air:
          K19.clot([90 - BODY * 1.9 * 0.55, 128 - BODY * 1.9 * 0.15], CUE.disease, 0.9) +
          K19.clot([170 + BODY * 1.9 * 0.55, 128 - BODY * 1.9 * 0.15], CUE.poison, 0.9),
        Z: 1.9,
      }),
    ],
    captions: [
      "cast (0.75 s), on a foe: the smoke gathers at the hand toward the target, and a random corpse in spell range pulses dark: it is the fuel, wherever it lies. The target is where the caster is going, not where the corpse is",
      "the land: the step's afterimage and landing beside the target, the corpse exploited, and the Poison smothered on at once: board C's clot on the target's flank and on every foe nearby, green motes, 400 ms. The caster wears their own clot, ochre: Diseased 6 s",
      "no corpse: the price instead, 22% off the caster's own health, Blood's droplets off the off hand through the cast, the renderer's number in maroon. The step and the smothering follow the same. The spell never fails for want of a corpse",
      "1.9x: the two clots. One cast, two conditions, two bodies: ochre on the caster's own flank (Disease), green on the foe's (Poison). The clot is the rot board's and is the same shape; the colour is the condition, as the renderer's cue will be",
    ],
  });
}
// 4 Putrid Explosion -------------------------------------------------------------------
{
  const rnd = prng(304);
  const C2 = /** @type {Pt} */ ([192, 128]);
  rows.push({
    name: "Putrid Explosion: 10 energy, 1 s, 5 s; the corpse nearest the target bursts; 101 to foes nearby",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), corpse(C2), plain(FOE), plain(F2)],
        air: K.castSmoke(CASTER, FOE, rnd) + K.darkPulse(K.lie(C2), 5, 0.8),
      }),
      scene({
        actors: [plain(CASTER, C.friend), corpse(C2, C.foe, true), plain(FOE), plain(F2)],
        air: K.corpseBurst(C2, rnd, 0.35, 60),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          corpse(C2, C.foe, true),
          { ...plain(FOE), health: 0.55 },
          { ...plain(F2), health: 0.55 },
        ],
        air: K.corpseBurst(C2, rnd, 0.85, 60) + num(FOE, "101", DMG) + num(F2, "101", DMG),
      }),
      scene({
        actors: [corpse([125, 120], C.foe, true)],
        air: K19.corpseBurst([125, 120], rnd, 0.55, 30),
        Z: 1.9,
      }),
    ],
    captions: [
      "cast (1 s), on a foe: the smoke toward the target, and the corpse nearest the target pulses, not the one nearest the caster. The target is the aim; the corpse is whatever lies closest to it, friend's or foe's",
      "the burst, 400 ms: the fallen body blows outward. A dark burst on it, bone splinters flung flat along the ground to the nearby ring and a smoke ring running out with them. The corpse flips to the exploited ink under the burst",
      "the land: 101 typeless on every foe inside the ring, the renderer's number, as the splinters settle and the ring thins. The catalog's 24 to 101 at rank 12; the wiki's 120 is not the game's. No condition, no hex: damage from a corpse and nothing worn",
      "1.9x: the splinters fly flat and outward on the ground plane, a ring, the burst's shards among them. The rise's splinters fly up and fall round one figure. Both are bone off a corpse; the direction says whether something stood up or blew up",
    ],
  });
}
/** The bile bursting on death: a deep green ring and smoke running out to nearby, no splinters. @param {Pt} b @param {Rnd} rnd @param {number} k @param {number} [Z] */
const bileBurst = (b, rnd, k, Z = S) => {
  const KZ = Z === 1.9 ? K19 : Z === 1 ? K1 : K;
  const c = KZ.lie(b);
  const rr = 40 * Z * k;
  return (
    KZ.ring(c, rr, rr * 0.6, KZ.BILE, 3 * Z * (1 - k * 0.5), 0.8 * (1 - k * 0.5)) +
    KZ.ring(c, rr * 0.9, rr * 0.52, DARK.green, 0.7 * Z, 0.4 * (1 - k * 0.5)) +
    KZ.burst(c, 9 * Z * (1 - k * 0.3), rnd, 1 - k * 0.4)
  );
};

// ---- the wells' stage (0.8 px/unit) ----------------------------------------------------

const K08 = darkCorpseVocab(0.8); // the wells: radius 109 u
for (const k of [K, K19, K2, K1, K08]) k.Kc.rimOn.value = true;
const WC = /** @type {Pt} */ ([130, 122]); // the corpse, the well's centre
const W1 = /** @type {Pt} */ ([96, 100]), // foes inside
  W2 = /** @type {Pt} */ ([166, 146]),
  W3 = /** @type {Pt} */ ([136, 162]);
const WCASTER = /** @type {Pt} */ ([30, 150]);
const WFR = /** @type {Pt} */ ([222, 62]); // a friend outside
const WC_LIE = /** @type {Pt} */ ([WC[0], WC[1] + 6 * 0.8]);
/** The corpse at the well's centre with the heart opening on it. @param {DeathWell} kind @param {{ k?: number, t?: number }} [o] */
const wellCorpse = (kind, o = {}) =>
  /** @type {Actor} */ ({
    ...plain(WC),
    down: true,
    bar: false,
    over: K08.deathHeart(WC_LIE, kind, o),
  });
/** A well's cast beat. @param {DeathWell} kind @param {Rnd} rnd */
const wellCast = (kind, rnd, castK = 0.6) =>
  scene({
    Z: 0.8,
    ground: K08.wellPool(WC, 109, { k: 0.4, a: 0.7, wisp: 0.1, heart: 0 }),
    actors: [
      casting(WCASTER, C.friend, castK),
      wellCorpse(kind, { k: 0.4 }),
      plain(W1),
      plain(W2, C.foe, 0.7),
      plain(W3),
      plain(WFR, C.friend),
    ],
    air: K08.castSmoke(WCASTER, WC, rnd),
  });
/** The no-corpse case: the well under the caster, 66% of the caster's health. @param {DeathWell} kind @param {Rnd} rnd */
const wellNoCorpse = (kind, rnd) => {
  const c = /** @type {Pt} */ ([70, 140]);
  return scene({
    Z: 0.8,
    ground: K08.wellPool(c, 109, { k: 0.8, a: 0.8, wisp: 0.2, heart: 0 }) + K08.pool(c, 1, 0.9),
    air: K08.deathHeart(K08.poolAt(c), kind, { k: 0.8 }),
    actors: [
      wear(
        { ...casting(c, C.friend, 0.7), health: 0.34 },
        over(K08.sacrifice(K08.offHand(c), 8, rnd, 1)),
      ),
      plain([40, 92], C.friend),
      plain([200, 90]),
      plain([150, 170]),
    ],
  });
};
// 5 Well of Suffering ------------------------------------------------------------------
{
  const rnd = prng(305);
  rows.push({
    name: "Well of Suffering: 10 energy, 1 s, 10 s; a well on the nearest corpse for 26 s; foes inside take -5 health degeneration",
    beats: [
      wellCast("suffering", rnd),
      scene({
        Z: 0.8,
        ground:
          K08.wellPool(WC, 109, { k: 1, a: 0.85, wisp: 0.4, heart: 0 }) +
          K08.wellDrain(WC_LIE, W1, rnd, 0.2) +
          K08.wellDrain(WC_LIE, W2, rnd, 0.6) +
          K08.wellDrain(WC_LIE, W3, rnd, 0.9),
        actors: [
          plain(WCASTER, C.friend),
          wellCorpse("suffering", { t: 0.4 }),
          plain(W1, C.foe, 0.6),
          plain(W2, C.foe, 0.45),
          plain(W3, C.foe, 0.6),
          plain(WFR, C.friend),
        ],
      }),
      wellNoCorpse("suffering", rnd),
      scene({
        ground: K19.deathHeart([125, 118], "suffering", { t: 0.5 }),
        actors: [],
        Z: 1.9,
      }),
    ],
    captions: [
      "cast (1 s): the caster on the smoke, the renderer's violet pool rising on the nearest corpse within spell range, the heart growing in on the fallen body. The well is 218 u across, 26 s; the pool, its wisps and its rim are the renderer's (#4054)",
      "inside: every foe in the well takes -5 pips, the heaviest degeneration a Dark well deals. The drain runs maroon droplets from each foe's feet to the heart, one a second, and the heart's own drips run down off it onto the pool: health leaving, twice told",
      "no corpse: the well rises under the caster and the price is 66% of the caster's own health, droplets off the hand into the caster's own pool, the heart at their feet. A Death well costs what the Curses wells did; the heart is the difference",
      "1.9x: Suffering's heart. The deep dome lit upper left, as every Dark heart; four smoke drips running down off its lower rim, each ending in a maroon seep on the pool. The rot's mark, moved from a minion's ribs to a well's heart: degeneration reads the same",
    ],
  });
}
// 6 Well of the Profane ----------------------------------------------------------------
{
  const rnd = prng(306);
  rows.push({
    name: "Well of the Profane: 25 energy, 3 s, 10 s; a well for 17.6 s; foes inside cannot gain enchantments; fails half the time below rank 5",
    beats: [
      wellCast("profane", rnd, 0.35),
      scene({
        Z: 0.8,
        ground: K08.wellPool(WC, 109, { k: 1, a: 0.85, wisp: 0.4, heart: 0 }),
        actors: [
          plain(WCASTER, C.friend),
          wellCorpse("profane", { t: 0.4 }),
          plain(W1),
          plain(W2, C.foe, 0.7),
          plain(W3),
          { ...plain(WFR, C.friend), cast: 0.8 },
        ],
        air: K08.shatter(W1, 2, 0.35, rnd) + K08.castSmoke(WFR, W1, rnd),
      }),
      wellNoCorpse("profane", rnd),
      scene({
        ground: K19.deathHeart([125, 118], "profane", { t: 0.5 }),
        actors: [],
        Z: 1.9,
      }),
    ],
    captions: [
      "cast (3 s), 25 energy, the longest and dearest cast on the board: the pool rising on the nearest corpse through the whole cast, the heart last. Below Death Magic 5 the cast fails half the time: the renderer's fizzle, the pool never starts",
      "inside, 17.6 s: a friend casts an enchantment on a foe in the well and the brass ring that starts to form breaks at once, two arcs lifting off in smoke: the wells kit's shatter at its first frame. No drain: the Profane takes nothing, it forbids",
      "no corpse: under the caster, 66%, as Suffering. The heart at the caster's feet with its sunk ring: a Necromancer standing in their own Profane cannot be enchanted either, which the ring on the ground says before anyone tries",
      "1.9x: the Profane's heart. The deep dome, and round it a tarnished brass ring lying flat, broken into three arcs, smoke eating each gap, half sunk in the pool. Brass is the enchantment ring; broken and in the ground, it is the ring that will not close here",
    ],
  });
}
// 7 Putrid Flesh -----------------------------------------------------------------------
{
  const rnd = prng(307);
  rows.push({
    name: "Putrid Flesh: 10 energy, 0.25 s, no recharge; foes near one of your minions are Diseased 13 s; the minion is destroyed",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.5), risen(ADJ, "horror"), plain(FOE), plain(F2)],
        air: K.castSmoke(CASTER, ADJ, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          artAt(ADJ, K.vanish(ADJ, "horror", C.friend, 0.45, rnd)),
          plain(FOE),
          plain(F2),
        ],
        air: K.diseaseRun(ADJ, FOE, rnd, 0.45) + K.diseaseRun(ADJ, F2, rnd, 0.45),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          artAt(ADJ, K.vanish(ADJ, "horror", C.friend, 0.95, rnd)),
          plain(FOE),
          plain(F2),
        ],
        air: K.diseaseRun(ADJ, FOE, rnd, 1) + K.diseaseRun(ADJ, F2, rnd, 1),
      }),
      scene({
        actors: [
          artAt([80, 128], K19.vanish([80, 128], "horror", C.friend, 0.6, rnd)),
          plain([180, 120]),
        ],
        air: K19.diseaseRun([80, 128], [180, 120], rnd, 0.85),
        Z: 1.9,
      }),
    ],
    captions: [
      "cast (0.25 s), on your own minion: the quarter-second gather at the hand toward it, the minion standing among the foes it will spend itself on. Nothing is drawn on the foes yet; the minion is the bomb, and it is already in place",
      "the collapse: the minion folds into smoke, and the smoke runs along the ground to every foe nearby, Feast for the Dead's tendrils turned on the enemy, 400 ms. Where each arrives it clings to the flank as board C's clot with ochre motes: Disease smothered on",
      "the land: the clots set, the ochre cue is the renderer's from here (13 s), the smoke pool where the minion stood thins. No corpse (ADR-0035), no damage: a minion traded for a condition on everyone round it",
      "1.9x: the ground tendril from a vanishing figure to a foe, the clot forming at its end. Feast's tendrils end at a friend's plate with a pulse and a heal; Putrid Flesh's end at a foe's flank with a clot. Same smoke; what it does on arrival is the read",
    ],
  });
}
// 8 Verata's Gaze ----------------------------------------------------------------------
{
  rows.push({
    name: "Verata's Gaze: 5 energy, 1 s, 5 s; a foe's minion goes masterless; a masterless one becomes yours and heals 76",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.9), creature(EM, "horror", C.foe, 0.7), plain(FOE)],
        air: K.gaze(CASTER, EM, "horror", 0.6),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          creature(EM, "horror", MASTERLESS, 0.7, over(K.eye(EM, "horror", 0.6, 0.5))),
          plain(FOE),
        ],
        air: K.gaze(CASTER, EM, "horror", 1, 0.5),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          creature(EM, "horror", C.friend, 0.95, over(K.eye(EM, "horror"))),
          plain(FOE),
        ],
        air: K.gaze(CASTER, EM, "horror", 1, 0.6) + num(EM, "+76", HEAL),
      }),
      scene({
        actors: [
          creature([70, 140], "horror", C.friend, 0.9, over(K19.eye([70, 140], "horror"))),
          creature([170, 140], "horror", MASTERLESS, 0.9),
        ],
        air:
          text(44, 196, "gazed: yours", 10, C.inkDim) + text(140, 196, "masterless", 10, C.inkDim),
        Z: 1.9,
      }),
    ],
    captions: [
      "cast (1 s), on a foe's minion: the Dark gaze, Blood's violet-black beam with a pale heart, from the caster's eyes to the minion's skull. Below Death Magic 5 it fails half the time; the beam that fails never leaves the eyes",
      "the first gaze, on a minion with a master: it goes masterless. The eye opens on its skull and closes again in the same 300 ms; the plate stays a foe's, since team -1 is foe to everyone, and the renderer draws it so. It will now attack whoever is nearest",
      "the second gaze, on a masterless minion: it is yours. The eye opens and stays, the plate flips to the caster's team (the renderer's), +76 over it. Two casts to take an owned minion, one to take a stray; the eye staying is the difference",
      "1.9x: a gazed minion and a masterless one. The eye is a pale violet bead on the skull with a deep socket, the same bone otherwise; the masterless one has no mark at all, only a plate nobody shares. Told apart at the skull, as the kinds are told at the ribs",
    ],
  });
}
// 9 Verata's Aura ----------------------------------------------------------------------
{
  const rnd = prng(309);
  rows.push({
    name: "Verata's Aura: 15 energy, 0.75 s, 30 s; sacrifice 33%; every foe minion in the area is yours for 264 s; when it ends they go masterless",
    beats: [
      scene({
        actors: [
          { ...casting(CASTER, C.friend, 0.7), health: 0.5 },
          creature(EM, "horror", C.foe, 0.8),
          creature(EM2, "minion", C.foe, 0.8),
          plain(FOE),
        ],
        air:
          K.sacrifice(K.offHand(CASTER), 7, rnd, 0.9) +
          K.gaze(CASTER, EM, "horror", 0.75) +
          K.gaze(CASTER, EM2, "minion", 0.75),
      }),
      scene({
        actors: [
          wear(
            { ...plain(CASTER, C.friend), enchanted: true, health: 0.5 },
            over(K.auraBeads(CASTER, 2, 0.1)),
          ),
          creature(EM, "horror", C.friend, 0.8, over(K.eye(EM, "horror"))),
          creature(EM2, "minion", C.friend, 0.8, over(K.eye(EM2, "minion"))),
          plain(FOE),
        ],
        air:
          K.gaze(CASTER, EM, "horror", 1, 0.35) +
          K.gaze(CASTER, EM2, "minion", 1, 0.35) +
          num(CASTER, "-33%", DARK.maroonLit),
      }),
      scene({
        actors: [
          wear(
            { ...plain(CASTER, C.friend), enchanted: true, health: 0.6 },
            over(K.auraBeads(CASTER, 3, 0.55)),
          ),
          creature(EM, "horror", C.friend, 0.8, over(K.eye(EM, "horror"))),
          creature(EM2, "minion", C.friend, 0.8, over(K.eye(EM2, "minion"))),
          creature(ADJ, "fiend", C.friend, 0.8, over(K.eye(ADJ, "fiend"))),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          { ...plain(CASTER, C.friend), health: 0.6 },
          creature(EM, "horror", MASTERLESS, 0.8, over(K.eye(EM, "horror", 1, 0.3))),
          creature(EM2, "minion", MASTERLESS, 0.8, over(K.eye(EM2, "minion", 1, 0.3))),
          plain(FOE),
        ],
        air: K.auraBeads(CASTER, 2, 0.1, 0.35) + K.puff([CASTER[0] + 10, CASTER[1] - 24], rnd),
      }),
    ],
    captions: [
      "cast (0.75 s): the big price falling the whole way, a third of the caster's health in Blood's droplets, and the gaze fanning out to every foe minion in the area at once, one beam each. Below Death Magic 5 it fails half the time, price and all",
      "the land: every beam opens an eye, every plate flips to the caster's team, -33% over the caster in maroon. The brass ring arrives on the caster with the aura beads riding it, one per minion bound, pale with a deep shadow each. 264 s",
      "worn: the beads ride the ring round the body, slowly, and count what is bound, up to three drawn. A recast binds any new foe minion in the area and refreshes them all. Not a crown: on the ring, not the rim, and moving",
      "the end (the ring removed, the caster dead, or 264 s): the beads fall off the ring as smoke, the eyes close, and every bound minion goes masterless in one frame, plates to nobody's. The master's death frees them where they stand; the minions do not vanish",
    ],
  });
}
// 10 Malign Intervention ---------------------------------------------------------------
{
  const rnd = prng(310);
  rows.push({
    name: "Malign Intervention: 10 energy, 1 s, 5 s; hex 17 s: 20% less healing; when the foe dies a masterless bone horror rises there",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.6),
          wear({ ...plain(FOE), hexed: true }, over(K.knuckle(FOE, 0.2, 0.7))),
          plain(F2),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear({ ...plain(FOE), hexed: true, health: 0.5 }, over(K.knuckle(FOE, 1))),
          plain(F2),
        ],
        air: num(FOE, "+48", HEAL),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          corpse(FOE),
          artAt(FOE, K.rise(FOE, "horror", MASTERLESS, 0.6, rnd)),
          plain(F2),
        ],
      }),
      scene({
        actors: [wear({ ...plain([125, 124]), hexed: true }, over(K19.knuckle([125, 124], 1)))],
        air: limitRing([125, 124], 1.9),
        Z: 1.9,
      }),
    ],
    captions: [
      "cast (1 s), on a foe: the smoke to the target and the renderer's hex look, halo, leech and pool, with the knuckle starting out of the pool behind the heels: two bone points, the horror waiting under the body. 17 s",
      "worn: the knuckle grows over the hex's life and never clears the knee. A heal on the hexed foe lands at 80%: the renderer's number is the smaller one, nothing is drawn on the thread. The knuckle alone says what happens if the heal is not enough",
      "the death: the foe falls and the rise plays on the fallen body at once, a bone horror on nobody's plate, masterless, the only rise over a corpse that stays fresh: the horror does not use it, and the body lies there for the next corpse skill",
      "1.9x: the knuckle against the leech. The leech hangs in the cue slot on the right flank; the knuckle is on the pool behind the heels, bone, the only bone on a hexed body. Both are Dark hex marks; the knuckle says a minion is coming, the leech says blood is going",
    ],
  });
}
// 11 Death Nova ------------------------------------------------------------------------
{
  const rnd = prng(311);
  rows.push({
    name: "Death Nova: 5 energy, 2 s, no recharge; on an ally 30 s: when it dies, foes adjacent take 85 and are Poisoned 15 s",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.4),
          risen(ADJ, "horror", 0.6, over(K.charge(K.ribs(ADJ, "horror"), 0.3, 0.4, 0.7))),
          plain(FOE),
        ],
        air: K.castSmoke(CASTER, ADJ, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear(risen(ADJ, "horror", 0.5), over(K.charge(K.ribs(ADJ, "horror"), 0.6))),
          plain(FOE),
        ].map((a, i) => (i === 1 ? { ...a, enchanted: true } : a)),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          artAt(ADJ, K.vanish(ADJ, "horror", C.friend, 0.5, rnd)),
          { ...plain(FOE), health: 0.55 },
        ],
        air:
          K.nova(K.ribs(ADJ, "horror"), rnd, 0.6, 40) +
          num(FOE, "85", DMG) +
          K.clot([FOE[0] + BODY * S * 0.55, FOE[1] - BODY * S * 0.15], CUE.poison, 0.6),
      }),
      scene({
        actors: [
          wear(
            creature([80, 140], "horror", C.friend, 0.9),
            over(K19.charge(K19.ribs([80, 140], "horror"), 0.3)),
          ),
          creature([170, 140], "vampiric", C.friend, 0.9),
        ],
        Z: 1.9,
      }),
    ],
    captions: [
      "cast (2 s), on an ally, almost always a minion: the long cast's smoke to the horror, the charge swelling at its ribs through the cast. The one green worn mark on a Dark body: Poison's colour, since Poison is what it will leave",
      "worn, 30 s: the charge at the ribs inside the brass ring, pulsing slowly, deep-rimmed. On a player ally it sits at the chest. It says 'this one goes off': a foe who reads it stays off the minion or kills it from range",
      "the death: the vanish, and over it the nova: a green-tinged smoke ring running out to adjacent with Poison motes on it, 85 typeless on each foe inside, the renderer's number, and board C's clot on their flank, green: Poisoned 15 s. 400 ms",
      "1.9x: the charge against the vampiric glow, the two coloured spots a bone figure can carry. Green at the ribs, round, with a lit core: goes off. Dark red across the middle ribs: feeds the master. Nothing else on a minion has a colour",
    ],
  });
}
// 12 Putrid Bile -----------------------------------------------------------------------
{
  const rnd = prng(312);
  rows.push({
    name: "Putrid Bile: 10 energy, 1 s, 12 s; hex 21 s: -3 health degeneration; when the foe dies, foes nearby take 73",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.6),
          wear({ ...plain(FOE), hexed: true }, over(K.bile(FOE, 0.3, 0.8))),
          plain(F2),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear({ ...plain(FOE), hexed: true, health: 0.45 }, over(K.bile(FOE, 1))),
          plain(F2),
        ],
      }),
      scene({
        actors: [plain(CASTER, C.friend), corpse(FOE), { ...plain(F2), health: 0.55 }],
        air: bileBurst(FOE, rnd, 0.7) + num(F2, "73", DMG),
      }),
      scene({
        actors: [
          wear({ ...plain([80, 124]), hexed: true }, over(K19.bile([80, 124], 1))),
          wear(plain([175, 124]), over(K19.gag([175, 124]))),
        ],
        Z: 1.9,
      }),
    ],
    captions: [
      "cast (1 s), on a foe: the renderer's hex look, and the bile starting at the mouth's corners: deep green drips down the chin, the rot's drips moved to the mouth. 21 s; the pips are the renderer's",
      "worn: the drips swell over the hex's life, the bar sinks at -3 pips. The bile is the only green on a hexed body that is not a condition cue; it is darker than Poison's and runs, where a cue sits",
      "the death: the foe falls and the bile bursts out of the fallen body: a deep green ring and smoke running out to nearby, no splinters (nothing stood up), 73 typeless on every foe inside, the renderer's number. The corpse stays fresh",
      "1.9x: the bile against the gag. The gag is a band across the jaw, its ends curled; the bile is two drips down from the mouth's corners, green. Same height on the face, told apart by across versus down and by the green",
    ],
  });
}
// 13 Dark Aura -------------------------------------------------------------------------
{
  const rnd = prng(313);
  const BEARER = /** @type {Pt} */ ([150, 118]);
  const AF = /** @type {Pt} */ ([206, 102]); // a foe adjacent to the bearer
  rows.push({
    name: "Dark Aura: 10 energy, 1 s, 10 s; on an ally 30 s: each time they sacrifice, foes adjacent take 41 shadow and you lose 17",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.6),
          wear(plain(BEARER, C.friend), over(K.sheath(BEARER, 0.5, 0.7))),
          plain(AF),
        ],
        air: K.castSmoke(CASTER, BEARER, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear({ ...plain(BEARER, C.friend), enchanted: true }, over(K.sheath(BEARER))),
          plain(AF),
        ],
      }),
      scene({
        actors: [
          wear({ ...plain(CASTER, C.friend), health: 0.72 }, over(K.deepLoss(CASTER))),
          wear(
            { ...casting(BEARER, C.friend, 0.6), enchanted: true, health: 0.6 },
            over(K.sheath(BEARER)),
            over(K.sacrifice(K.offHand(BEARER), 5, rnd, 0.9)),
          ),
          { ...plain(AF), health: 0.6 },
        ],
        air:
          K.sheathFlare(BEARER, rnd, 0.6, 40) +
          num(AF, "41", VIOLET) +
          num(CASTER, "-17", DARK.deep),
      }),
      scene({
        actors: [
          wear({ ...plain([125, 124], C.friend), enchanted: true }, over(K19.sheath([125, 124]))),
        ],
        air: limitRing([125, 124], 1.9),
        Z: 1.9,
      }),
    ],
    captions: [
      "cast (1 s), on an ally, here another Necromancer: the smoke to the bearer and the sheath forming round them, a smoke band hugging the body between the rim and where the brass ring will be. 30 s",
      "worn: the sheath inside the brass ring, lit along its upper arc, three maroon flecks in it: the blood that will be spent is already outside the skin. It is the one Dark worn mark that is a ring and not a thing at a place; the brass sits just outside it",
      "the beat: the bearer sacrifices (here casting Blood of the Master) and the sheath leaps out to adjacent as a dark ring with maroon droplets, 300 ms, 41 shadow on each foe inside. The caster loses 17, no sacrifice: one deep droplet, so no second Aura fires",
      "1.9x: the sheath between the body's rim and the brass ring, r+0.5 to r+2.5. The Order's band crosses the chest, the crown sits on the rim, the beads ride the ring; the sheath is the only mark that wraps the whole body, and it is smoke, not brass",
    ],
  });
}
// ---- the board ---------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "cast / the corpse",
  "the land / inside",
  "worn / the beat / the price",
  "end / 1.9x",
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

// ---- extra rows -------------------------------------------------------------------------

/** The kit on a floor at game zoom: a corpse feed, a step landing, a charged minion, a hexed foe with bile and knuckle, a sheathed bearer. */
const kitOn = (/** @type {Rnd} */ rnd, rim = true) => {
  K1.Kc.rimOn.value = rim;
  K1.rimOn.value = rim;
  const c = /** @type {Pt} */ ([36, 150]),
    d = /** @type {Pt} */ ([92, 160]),
    l = /** @type {Pt} */ ([96, 92]),
    m = /** @type {Pt} */ ([150, 150]),
    h = /** @type {Pt} */ ([200, 100]),
    b = /** @type {Pt} */ ([206, 168]);
  const s = scene({
    Z: 1,
    actors: [
      { ...plain(c, C.friend), health: 0.6 },
      corpse(d, C.foe, true),
      plain(l, C.friend),
      wear(creature(m, "horror", C.friend, 0.9), over(K1.charge(K1.ribs(m, "horror"), 0.3))),
      wear({ ...plain(h), hexed: true }, over(K1.bile(h)), over(K1.knuckle(h))),
      wear({ ...plain(b, C.friend), enchanted: true }, over(K1.sheath(b))),
    ],
    air: K1.corpseFeed(d, c, rnd, { k: 0.7, rimmed: rim }) + K1.stepIn(l, rnd, 0.45),
  });
  K1.Kc.rimOn.value = true;
  K1.rimOn.value = true;
  return s;
};

/** The four hearts at 1.9x: Silence, Ruin, Suffering, the Profane. */
const heartsClose = () => {
  let s = "";
  const xs = [36, 98, 160, 222];
  s += K19.heart([xs[0], 104], "silence") + K19.heart([xs[1], 104], "ruin");
  s +=
    K19.deathHeart([xs[2], 104], "suffering", { t: 0.5 }) +
    K19.deathHeart([xs[3], 104], "profane", { t: 0.5 });
  for (const [i, n] of ["Silence", "Ruin", "Suffering", "Profane"].entries())
    s += text(xs[i] - n.length * 2.6, 168, n, 10, C.inkDim);
  return s;
};

/** The four bursts at 1.9x: the corpse burst, the nova, the bile burst, the sheath's flare. */
const burstsClose = (/** @type {Rnd} */ rnd) => {
  const ys = 112;
  const xs = [34, 96, 158, 220];
  let s = K19.corpseBurst([xs[0], ys - 6], rnd, 0.5, 16);
  s += K19.nova([xs[1], ys], rnd, 0.55, 14);
  s += bileBurst([xs[2], ys - 6], rnd, 0.55, 1.9);
  s += K19.sheathFlare([xs[3], ys], rnd, 0.5, 15);
  for (const [i, n] of ["corpse", "nova", "bile", "flare"].entries())
    s += text(xs[i] - n.length * 2.6, 180, n, 10, C.inkDim);
  return s;
};

/** The step's two halves beside the vanish and the rise, at 1.9x. */
const stepsClose = (/** @type {Rnd} */ rnd) => {
  const y = 128;
  const xs = [34, 96, 158, 220];
  const s = scene({
    Z: 1.9,
    actors: [
      artAt([xs[0], y], K19.stepOut([xs[0], y], rnd, 0.5)),
      plain([xs[1], y], C.friend),
      artAt([xs[2], y], K19.vanish([xs[2], y], "horror", C.friend, 0.55, rnd)),
      artAt([xs[3], y], K19.rise([xs[3], y], "horror", C.friend, 0.55, rnd)),
    ],
    air: K19.stepIn([xs[1], y], rnd, 0.45),
  });
  let t = "";
  for (const [i, n] of ["leaves", "lands", "vanish", "rise"].entries())
    t += text(xs[i] - n.length * 2.6, 196, n, 10, C.inkDim);
  return s + t;
};

/** The 4v4 at game zoom: a Well of Suffering under the right half, a step in, a charged minion, a hexed foe. */
const crowd = (/** @type {Rnd} */ rnd) => {
  const wc = /** @type {Pt} */ ([188, 132]);
  const wl = /** @type {Pt} */ ([wc[0], wc[1] + 6]);
  const f1 = /** @type {Pt} */ ([206, 98]),
    f2 = /** @type {Pt} */ ([232, 150]),
    f3 = /** @type {Pt} */ ([164, 168]),
    f4 = /** @type {Pt} */ ([120, 70]);
  const a1 = /** @type {Pt} */ ([40, 150]),
    a2 = /** @type {Pt} */ ([64, 96]),
    a3 = /** @type {Pt} */ ([140, 118]),
    m = /** @type {Pt} */ ([96, 134]);
  return scene({
    Z: 1,
    ground:
      K1.wellPool(wc, 109, { k: 1, a: 0.85, wisp: 0.4, heart: 0 }) +
      K1.wellDrain(wl, f1, rnd, 0.3) +
      K1.wellDrain(wl, f2, rnd, 0.7),
    actors: [
      { ...plain(a1, C.friend), health: 0.7 },
      plain(a2, C.friend),
      plain(a3, C.friend),
      wear(creature(m, "horror", C.friend, 0.9), over(K1.charge(K1.ribs(m, "horror"), 0.3))),
      { ...plain(wc), down: true, bar: false, over: K1.deathHeart(wl, "suffering", { t: 0.4 }) },
      wear({ ...plain(f1), health: 0.6 }, over(K1.clot([f1[0] + 8, f1[1] - 2], CUE.poison, 0.8))),
      { ...plain(f2), health: 0.5 },
      wear({ ...plain(f3), hexed: true }, over(K1.bile(f3)), over(K1.knuckle(f3))),
      plain(f4),
    ],
    air: K1.stepIn(a3, rnd, 0.5) + K1.stepOut([110, 150], rnd, 0.5),
  });
};

/** The stack at 2.4x: a foe under Malign Intervention and Putrid Bile at once. */
const hexStack = () => {
  const b = /** @type {Pt} */ ([125, 118]);
  return scene({
    Z: 2.4,
    actors: [
      wear({ ...plain(b), hexed: true, health: 0.5 }, over(K2.bile(b)), over(K2.knuckle(b))),
    ],
    air: limitRing(b, 2.4),
  });
};

/** The master at 2.4x wearing the crown, the aura beads and the sheath with the brass ring. */
const masterStack = () => {
  const b = /** @type {Pt} */ ([125, 118]);
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(b, C.friend), enchanted: true },
        over(K2.sheath(b)),
        over(K2.crown(b)),
        over(K2.auraBeads(b, 3, 0.15)),
      ),
    ],
    air: limitRing(b, 2.4),
  });
};

{
  const rnd = prng(900);
  extraRow(
    rows.length,
    "Floors: the kit at game zoom on the two pale floors, and on Training Ground grass without and with the lit rim",
    [
      [
        kitOn(rnd),
        "Heavenly Court marble: the hearts, the bile and the knuckle are deep or green on pale and hold; the step's afterimage is a shadow and reads; the thread's maroon is the strongest mark. The charge's green nears the marble's warmth; its deep rim keeps it",
        HEAVENLY,
      ],
      [
        kitOn(rnd),
        "Isle wet sand: the same. The sheath's smoke is the softest mark on a pale floor and its lit arc is what reads; the eye's pale bead sits on bone and needs its deep socket here",
        WET_SAND,
      ],
      [
        kitOn(rnd, false),
        "Training Ground grass without the rim: the thread's smoke, the step's smoke and the landing tufts sink into the grass; the knuckle's pool goes and the bone points float. The charge and the bile keep, being green on green only in hue, not in value",
        TRAIN,
      ],
      [
        kitOn(rnd, true),
        "Training Ground with the rim (the dark-floor rule, #5289): the thread, the tufts and the afterimage edged in the pale violet, the pool with its upper arc. The hearts carry their own lit edge on every floor. Dark floors flip `rimOn`; nothing else moves",
        TRAIN,
      ],
    ],
  );
  extraRow(
    rows.length + 1,
    "Reads apart: the hearts, the bursts and the steps at 1.9x, and a 4v4 at game zoom",
    [
      [
        heartsClose(),
        "1.9x, four hearts: Silence's slit, Ruin's cracks, Suffering's drips, the Profane's sunk ring. One dome, one place, one tell each; the Death hearts are told from the Curses' by what sits on the dome, drips and brass, never by colour",
        STUDY,
      ],
      [
        burstsClose(rnd),
        "1.9x, four bursts: the corpse burst (bone splinters flat, a smoke ring), the nova (green ring, Poison motes), the bile burst (deep green ring, no splinters), the sheath's flare (dark ring, maroon droplets). Told by colour and by what rides the ring",
        STUDY,
      ],
      [
        stepsClose(rnd),
        "1.9x: the step's afterimage and landing beside the vanish and the rise. The step's smoke rises and is gone and leaves nothing on the ground; the vanish and the rise curl down and pool. A body that went somewhere, and a body that ended or began",
        STUDY,
      ],
      [
        crowd(rnd),
        "4v4 at game zoom: a Well of Suffering under the right half with two foes draining, a caster landing by Necrotic Traversal with the Poison clot on the foe, a charged horror, a foe under Bile and Intervention. At 14 px the heart, the ring and the green carry it",
        STUDY,
      ],
    ],
  );
  const reduced = scene({
    actors: [
      artAt([60, 128], K.stepOut([60, 128], rnd, 0.5)),
      plain([150, 128], C.friend),
      corpse([210, 150], C.foe, true),
    ],
    air: K.stepIn([150, 128], rnd, 0.5) + K.corpseBurst([210, 150], rnd, 0.5, 28, 0.9),
  });
  const masterless = scene({
    actors: [
      wear({ ...plain(CASTER, C.friend), enchanted: true }, over(K.auraBeads(CASTER, 1, 0.3))),
      creature([110, 118], "horror", MASTERLESS, 0.9),
      creature([160, 140], "horror", C.friend, 0.9, over(K.eye([160, 140], "horror"))),
      creature([210, 110], "fiend", C.friend, 0.9, over(K.eye([210, 110], "fiend"))),
    ],
    air:
      text(84, 190, "stray", 10, C.inkDim) +
      text(142, 190, "gazed", 10, C.inkDim) +
      text(192, 190, "bound", 10, C.inkDim),
  });
  extraRow(
    rows.length + 2,
    "The stack, the master's three rings, reduced motion, and the masterless minion",
    [
      [
        hexStack(),
        "2.4x, the hex stack: Malign Intervention and Putrid Bile on one body with the renderer's halo, leech and pool. The bile at the mouth, the knuckle on the pool behind the heels, the leech in the slot: three places, no overlap, all inside r+6",
        STUDY,
      ],
      [
        masterStack(),
        "2.4x, the master: Aura of the Lich's crown on the rim, Verata's beads on the brass ring, Dark Aura's sheath between rim and ring. Three rings at three radii and the crown above them; the band and the stub of board A fit beside without touching",
        STUDY,
      ],
      [
        reduced,
        "reduced motion: the step is its two halves held at mid frame (the afterimage at half fade, the landing tufts half gone) for 300 ms and then cut; a burst is held at its half-ring and cut; the beads and the drips stand. Nothing on this board needs the motion to read",
        STUDY,
      ],
      [
        masterless,
        "the masterless minion: a stray (team -1, foe to all, a foe's plate, no mark), a gazed one (the caster's plate, the eye), an aura-bound one (the same, and one bead on the master's ring). Verata's Gaze, Aura, Malign Intervention and the Aura's end make the strays",
        STUDY,
      ],
    ],
  );
}

if (longCaptions.length > 0) {
  console.error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
  process.exit(1);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Dark (Death Magic), the corpse and the price: Necromancer slice 4, board B, of #5273 · 1.4 px/unit · caster left (friend), corpse middle, foe right; wells at 0.8",
    13,
  ) +
  text(
    LEFT,
    38,
    "a corpse is spent by thread, step, burst or mouth; a minion by Verata's eye or the charge; the caster's own blood by the sheath and the price",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `smoke ${DARK.smoke} · deep ${DARK.deep} · rim ${DARK.rim} (body; ground on dark floors) · maroon ${DARK.maroonLit} threads and price · bone ${K.BONE} · brass ${K.BRASS} the ring · bile ${K.BILE} · pale ${K.PALE} eye and beads`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `exploited corpse ${K.EXPLOITED} is the renderer's (#466) · plates, bars, halo, leech, pool and ring are the renderer's · clot board C's · cues: green ${CUE.poison} Poison, ochre ${CUE.disease} Disease`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u · spell range 420 u · a well 218 u across · step 300 ms, bursts and clots 400 ms, threads 300 ms · 66% with no corpse (wells), 22% (Traversal) · masterless is team -1, foe to all",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-dark-corpse-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
