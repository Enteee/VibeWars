// Signature study: Dark (Death Magic), the risen, Necromancer slice 4 of
// #5273, board A of three. Writes docs/art/5273-dark-risen-study.png.
//
//   node scripts/assets/5273-dark-risen-study.mjs
//
// Fourteen skills in fourteen rows, four beats each: the cast as the call
// runs to the corpse, the rise or the land, the minion standing or the
// beat, and the end beat or the mark at 1.9x. The six animates, Aura of the
// Lich, and the master's care: Blood of the Master, Verata's Sacrifice,
// Infuse Condition, Order of Undeath, Jagged Bones, Taste of Death, Feast
// for the Dead. Then the kit on floors, the kinds and the worn marks at
// 1.9x, a 4v4 at game zoom, the cap, the stack, reduced motion and the
// masterless case. The vocabulary is dark-risen-vocab.mjs on the Curses
// kits: the figure, the call, the rise, the tethers, the rot, the crown,
// the band, the stub and the spurs.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in:
// brass ring r+2.5..4, health bar r+8..12, cast bar r+15..19. Worn marks
// stay inside r+6. A minion is a stacked figure on its team plate
// (visual-style.md §15): the study draws it as a bone silhouette, smallest
// to widest, and its bar over it. Which beats are events and which are
// intent is in the doc: a summon is a new body in the snapshot, the corpse
// flips to exploited, the threads are heal and life-stolen events, the
// master's prices are sacrifice events, and the rot is the bar alone.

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
import { darkRisenVocab, CUE } from "./dark-risen-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./dark-curse-vocab.mjs").Mark} Mark */
/** @typedef {import("./dark-risen-vocab.mjs").Kind} Kind */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = darkRisenVocab(S);
const K19 = darkRisenVocab(1.9); // the close-ups
const K2 = darkRisenVocab(2.4); // the stack
const K1 = darkRisenVocab(1); // game zoom, the kinds, the cap
for (const kit of [K, K19, K2, K1]) {
  kit.rimOn.value = true; // the study floor is dark: the lit rim is on
  kit.Kc.rimOn.value = true;
}
/** The kit at a scene's zoom. @param {number} Z */
const kitAt = (Z) => (Z === 1.9 ? K19 : Z === 2.4 ? K2 : Z === 1 ? K1 : K);

const { BODY, TAU, DARK, BRASS, TRAIN, WET_SAND, HEAVENLY, BONE, FLESH } = K;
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
/** A plain foe wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const foe = (b, ...marks) => wear(plain(b), ...marks);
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
/** A body's hem, where a condition cue sits. @param {Pt} b */
const hem = (b, Z = S) => /** @type {Pt} */ ([b[0], b[1] + BODY * Z * 0.72]);

// ---- positions ---------------------------------------------------------------------

const MASTER = /** @type {Pt} */ ([52, 142]); // the Necromancer, left
const CORPSE = /** @type {Pt} */ ([142, 126]); // a fallen foe, where the rise happens
const CORPSE2 = /** @type {Pt} */ ([196, 170]); // a second corpse, for the Lich
const CORPSE3 = /** @type {Pt} */ ([104, 64]); // a third, for the Lich
const FOE = /** @type {Pt} */ ([216, 98]); // a standing foe, right
const M1 = /** @type {Pt} */ ([112, 100]); // minions by the master
const M2 = /** @type {Pt} */ ([168, 156]);
const M3 = /** @type {Pt} */ ([190, 112]);
const ADJ = /** @type {Pt} */ ([186, 104]); // a minion adjacent to the foe

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// ---- row 0: the language -------------------------------------------------------------
{
  const rnd = prng(400);
  const cb = /** @type {Pt} */ ([125, 128]);
  const kinds = /** @type {Kind[]} */ ([
    "minion",
    "horror",
    "fiend",
    "vampiric",
    "shambling",
    "jagged",
    "golem",
  ]);
  rows.push({
    name: "Dark, continued: the call, the rise, the figure kinds (smallest to widest), the tethers",
    beats: [
      scene({
        actors: [casting(MASTER, C.friend, 0.7), corpse(CORPSE)],
        air: K.call(MASTER, CORPSE, rnd, 1),
      }),
      scene({ Z: 1.9, actors: [artAt(cb, K19.rise(cb, "horror", C.friend, 0.55, rnd))] }),
      scene({
        Z: 1,
        actors: kinds.map((k, i) => ({
          x: 26 + i * 33,
          y: 150,
          team: i % 2 ? C.foe : C.friend,
          minion: k,
        })),
      }),
      scene({
        actors: [plain(MASTER, C.friend), risen(M1, "horror"), risen(M2, "minion", 0.6)],
        air: K.feed(M1, "horror", MASTER, rnd) + K.give(MASTER, M2, "minion", rnd, 0.75),
      }),
    ],
    captions: [
      "the call: a smoke tendril from the master's hand along the ground to the corpse it picks, the nearest fresh one within spell range, and the dark pulse where it lands. The call is the cast of every animate; the corpse goes dark as it arrives",
      "the rise at 1.9x: the figure comes up through the smoke, which curls down off it and pools; bone splinters fly up and fall. 400 ms from the land. The plate under it is the team's, the renderer's own",
      "the kinds at game zoom, ally and foe plates alternating: bone minion (3 ribs, smallest), bone horror, fiend (back spike), vampiric (red glow on the ribs), shambling (stooped, one arm down), jagged (shoulder spurs), flesh golem (flesh, seams, fists)",
      "the tethers: life flowing minion to master is the Dark life thread, droplets bunched at the ribs and streaked at the hand (Taste of Death, the vampiric share); master to minion is the same thread reversed (Blood of the Master)",
    ],
  });
}

// ---- the six animates ----------------------------------------------------------------
{
  const rnd = prng(401);
  rows.push({
    name: "Animate Bone Horror: 5 energy, 1 s, 5 s; a bone horror rises from the nearest fresh corpse",
    beats: [
      scene({
        actors: [casting(MASTER, C.friend, 0.6), corpse(CORPSE)],
        air: K.call(MASTER, CORPSE, rnd, 0.7),
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          corpse(CORPSE, C.foe, true),
          artAt(CORPSE, K.rise(CORPSE, "horror", C.friend, 0.55, rnd)),
        ],
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          corpse(CORPSE, C.foe, true),
          risen(M1, "horror", 0.86, over(K.rot(M1, "horror", 1, rnd))),
        ],
      }),
      scene({
        actors: [plain(MASTER, C.friend), artAt(M1, K.vanish(M1, "horror", C.friend, 0.6, rnd))],
      }),
    ],
    captions: [
      "cast (1 s): the call runs from the hand to the corpse, 70% of the way at 0.7 s. With no fresh corpse in range the skill does not cast: a call that finds nothing is never drawn",
      "the rise: the corpse goes to the renderer's exploited ink as the call lands, and the horror stands up out of it through the smoke, 400 ms. The master's hand pulse goes with the land",
      "standing: the horror is its own mark, no worn art. The rot begins at once: one smoke drip off the ribs for the first pip lost, one more every 20 s. The bar is the read; the drips say why it sinks. At rank 12 a master holds eight",
      "the end: a minion leaves no corpse. It folds into smoke that curls down and pools, 500 ms, plate and bar fading with it; nothing is left to exploit. Every minion on this board ends so, except the golem",
    ],
  });
}
{
  const rnd = prng(402);
  const c2 = /** @type {Pt} */ ([CORPSE[0] + 20, CORPSE[1] + 12]);
  const cb = /** @type {Pt} */ ([80, 140]),
    hb = /** @type {Pt} */ ([170, 140]);
  rows.push({
    name: "Animate Bone Minions: 10 energy, 1 s, 5 s; two bone minions from one corpse",
    beats: [
      scene({
        actors: [casting(MASTER, C.friend, 0.6), corpse(CORPSE)],
        air: K.call(MASTER, CORPSE, rnd, 0.7),
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          corpse(CORPSE, C.foe, true),
          artAt(
            [CORPSE[0] - 10, CORPSE[1] - 4],
            K.rise([CORPSE[0] - 10, CORPSE[1] - 4], "minion", C.friend, 0.6, rnd),
          ),
          artAt(c2, K.rise(c2, "minion", C.friend, 0.45, rnd)),
        ],
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          risen(M1, "minion", 0.9),
          risen([M1[0] + 26, M1[1] + 16], "minion", 0.9),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [risen(cb, "minion", 0.9), risen(hb, "horror", 0.9)],
      }),
    ],
    captions: [
      "cast: the same call. The skill is told from Bone Horror by what rises, not by the cast: a player watching the master sees one call for every animate",
      "the rise, twice: two figures from one corpse, one a beat behind the other (the second starts at 150 ms), the smoke shared between them. Both are the smallest figure, three ribs",
      "standing: two bone minions, each with its own bar, each counting one toward the cap. Two small silhouettes beside a master read as 'Bone Minions' from across the hall",
      "1.9x, the size tell: a bone minion (left) beside a bone horror. Three ribs to four, two thirds the height. Everything else is the same bone; the kinds are told by silhouette, never by colour",
    ],
  });
}
{
  const rnd = prng(403);
  const fb = /** @type {Pt} */ ([125, 132]);
  rows.push({
    name: "Animate Bone Fiend: 15 energy, 1 s, 5 s; a ranged fiend, half long range",
    beats: [
      scene({
        actors: [casting(MASTER, C.friend, 0.6), corpse(CORPSE)],
        air: K.call(MASTER, CORPSE, rnd, 0.7),
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          corpse(CORPSE, C.foe, true),
          artAt(CORPSE, K.rise(CORPSE, "fiend", C.friend, 0.7, rnd)),
        ],
      }),
      scene({
        actors: [plain(MASTER, C.friend), risen([104, 128], "fiend", 0.9), plain(FOE)],
        air: K.dart(K.ribs([104, 128], "fiend"), K.chest(FOE), 0.6),
      }),
      scene({ Z: 1.9, actors: [risen(fb, "fiend", 0.9)], air: limitRing(fb, 1.9) }),
    ],
    captions: [
      "cast: the call, 15 energy, the dearest animate. Nothing on the cast says so; the figure does",
      "the rise: at 70% the back spike is the first thing clear of the smoke, a bone line slanting up and back with a knob at its tip. The fiend reads as a fiend before it has finished standing",
      "the shot: the fiend stands back and shoots every 1.86 s, range 260 u: a bone dart with a thin smoke tail, the one ranged minion. Its hit is the renderer's piercing number; the dart is the fiend's own art",
      "1.9x: the spike. It leaves the ribs at shoulder height and reaches above the skull, the figure's only line that does. The dashed ring is the study's r+6 for a body; the spike stays inside the figure's own badge height",
    ],
  });
}
{
  const rnd = prng(404);
  const vb = /** @type {Pt} */ ([125, 132]);
  rows.push({
    name: "Animate Vampiric Horror: 10 energy, 1 s, 15 s; its hits feed the master",
    beats: [
      scene({
        actors: [casting(MASTER, C.friend, 0.6), corpse(CORPSE)],
        air: K.call(MASTER, CORPSE, rnd, 0.7),
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          corpse(CORPSE, C.foe, true),
          artAt(CORPSE, K.rise(CORPSE, "vampiric", C.friend, 0.6, rnd)),
        ],
        air: K.D.dropSpray([CORPSE[0], CORPSE[1] - 18], 5, 10, rnd, 0.8),
      }),
      scene({
        actors: [plain(MASTER, C.friend), risen(ADJ, "vampiric", 0.9), plain(FOE, C.foe, 0.6)],
        air:
          K.disc(K.chest(FOE)[0] - 6, K.chest(FOE)[1], 4, DARK.maroon, 0.8) +
          K.feed(ADJ, "vampiric", MASTER, rnd, { k: 1 }) +
          num(MASTER, "+17", HEAL),
      }),
      scene({ Z: 1.9, actors: [risen(vb, "vampiric", 0.9)] }),
    ],
    captions: [
      "cast: the call. 15 s recharge: one vampiric horror at a time in practice, and the master's own health is the reason to want it",
      "the rise, wet: the same rise with maroon droplets flung up with the splinters and the glow already on the ribs at 60%. Blood's droplet on a Death figure: the one place the two attributes share a mark",
      "the bite: the horror hits the foe (the renderer's number on the foe, a maroon bead at the wound) and the master gains what it dealt: the life thread runs from the horror's ribs to the master's hand, +17 over the master. The thread is per hit, 300 ms",
      "1.9x: the glow, dark red over the middle ribs with a lit core, the only colour on a bone figure. Not the renderer's red: a foe's plate is wider and flat, the glow is small and round and sits on bone",
    ],
  });
}
{
  const rnd = prng(405);
  rows.push({
    name: "Animate Shambling Horror: 10 energy, 1 s, 25 s; dies into a jagged horror, whose hits bleed",
    beats: [
      scene({
        actors: [casting(MASTER, C.friend, 0.6), corpse(CORPSE)],
        air: K.call(MASTER, CORPSE, rnd, 0.7),
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          corpse(CORPSE, C.foe, true),
          artAt(CORPSE, K.rise(CORPSE, "shambling", C.friend, 0.6, rnd)),
        ],
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          artAt(
            M2,
            K.vanish(M2, "shambling", C.friend, 0.55, rnd) +
              K.rise(M2, "jagged", C.friend, 0.35, rnd),
          ),
          plain(FOE),
        ],
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          risen(ADJ, "jagged", 0.8),
          foe(FOE, over(K.clot(hem(FOE), CUE.bleed, 0.8))),
        ],
        air: K.disc(K.chest(FOE)[0] - 6, K.chest(FOE)[1], 3, DARK.maroon, 0.7),
      }),
    ],
    captions: [
      "cast: the call. 25 s recharge; what the master buys is two minions for one corpse, in sequence",
      "the rise, stooped: the ribs lean as they come up and one arm hangs. The slowest-looking rise on the board at the same 400 ms: the lean does it",
      "the death: the shambling horror folds into smoke and the jagged horror rises out of the same smoke in the same place, no corpse between them. Two figures in one frame, the old one fading as the new one climbs; the plate never goes",
      "the jagged horror's hit: shoulder spurs on a horror's frame, and its blow leaves Bleeding, board C's red clot at the hem. The spurs say 'this one bleeds you' before it swings",
    ],
  });
}
{
  const rnd = prng(406);
  rows.push({
    name: "Animate Flesh Golem (elite): 10 energy, 1 s, 30 s; one per master; the one minion that leaves a corpse",
    elite: true,
    beats: [
      scene({
        actors: [casting(MASTER, C.friend, 0.6), corpse(CORPSE)],
        air: K.call(MASTER, CORPSE, rnd, 0.7),
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          corpse(CORPSE, C.foe, true),
          artAt(CORPSE, K.rise(CORPSE, "golem", C.friend, 0.6, rnd)),
        ],
      }),
      scene({
        actors: [plain(MASTER, C.friend), risen(ADJ, "golem", 0.9), plain(FOE, C.foe, 0.5)],
        air:
          K.disc(K.chest(FOE)[0] - 7, K.chest(FOE)[1], 5, DARK.deep, 0.8) +
          num(FOE, "62", "#f1eaff"),
      }),
      scene({
        actors: [casting(MASTER, C.friend, 0.4), artAt(M2, K.golemCorpse(M2, C.friend))],
        air: K.call(MASTER, M2, rnd, 0.5),
      }),
    ],
    captions: [
      "cast: the call. The elite's sigil is in the skill bar; the cast is every animate's cast. 30 s recharge and one per master: a second cast with a golem standing fails before the call",
      "the rise: the widest and tallest, a flesh mass pushing up through a mound of smoke, the seams and the fists the first things clear. The splinters are the same bone: what it rose from",
      "standing: flesh, two stitched seams, a fist each side, a small head. Its blow is the biggest on the board (slashing, 50 to 74), the renderer's number; the dark edge on the hit is the Order's, not the golem's",
      "the end: the golem is the one creature that leaves a corpse, a flesh mass on its team ring, fresh for up to three exploits at rank 12. The master calls on it like any other: the one time a call runs to a friend's corpse",
    ],
  });
}

// ---- Aura of the Lich ------------------------------------------------------------------
{
  const rnd = prng(407);
  const cb = /** @type {Pt} */ ([125, 132]);
  rows.push({
    name: "Aura of the Lich (elite): 15 energy, 2 s, 45 s; a bone horror from every corpse in earshot; +1 Death Magic for 37 s",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(MASTER, C.friend, 0.8),
          corpse(CORPSE),
          corpse(CORPSE2),
          corpse(CORPSE3, C.friend),
        ],
        air:
          K.call(MASTER, CORPSE, rnd, 0.9) +
          K.call(MASTER, CORPSE2, rnd, 0.8) +
          K.call(MASTER, CORPSE3, rnd, 0.85),
      }),
      scene({
        actors: [
          wear(
            { ...plain(MASTER, C.friend), enchanted: true, elite: true },
            over(K.crown(MASTER, 0.6)),
          ),
          corpse(CORPSE, C.foe, true),
          corpse(CORPSE2, C.foe, true),
          corpse(CORPSE3, C.friend, true),
          artAt(CORPSE, K.rise(CORPSE, "horror", C.friend, 0.5, rnd)),
          artAt(CORPSE2, K.rise(CORPSE2, "horror", C.friend, 0.4, rnd)),
          artAt(CORPSE3, K.rise(CORPSE3, "horror", C.friend, 0.55, rnd)),
        ],
      }),
      scene({
        actors: [
          wear({ ...plain(MASTER, C.friend), enchanted: true }, over(K.crown(MASTER))),
          risen(M1, "horror"),
          risen(M2, "horror"),
          risen(M3, "horror"),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [wear({ ...plain(cb, C.friend), enchanted: true }, over(K19.crown(cb)))],
        air: limitRing(cb, 1.9),
      }),
    ],
    captions: [
      "cast (2 s): every fresh corpse in earshot is called at once, friend's and foe's alike, each by its own tendril. Three calls from one hand is the frame that says 'Lich', not the sigil",
      "the land: every corpse goes dark and a horror rises from each in the same 400 ms, while the crown grows in over the master and the brass ring arrives with the gold edge of an elite's first second",
      "worn, 37 s: the crown, three bone points on the top rim with smoke curling down between them, inside r+6. The +1 Death Magic is a number the client has; the crown says the master is at rank. No corpse: the enchantment alone",
      "1.9x: the crown against the pall (Lingering Curse's, smoke along the upper rim): the crown is bone points over smoke, the pall is smoke alone and sits on a foe. Points up, Lich; smoke only, Curse",
    ],
  });
}

// ---- the master's care ------------------------------------------------------------------
{
  const rnd = prng(408);
  const hb = /** @type {Pt} */ ([70, 120]),
    mb = /** @type {Pt} */ ([190, 120]);
  rows.push({
    name: "Blood of the Master: 5 energy, 1 s, 2 s; sacrifice 5% plus 2% per minion; every minion heals 99",
    beats: [
      scene({
        actors: [
          wear(casting(MASTER, C.friend, 0.6), over(K.sacrifice(K.hand(MASTER, M1), 4, rnd, 0.6))),
          risen(M1, "horror", 0.5),
          risen(M2, "minion", 0.4),
          risen(M3, "fiend", 0.6),
        ],
        air: K.castSmoke(MASTER, M1, rnd),
      }),
      scene({
        actors: [
          plain(MASTER, C.friend, 0.65),
          risen(M1, "horror", 0.9),
          risen(M2, "minion", 0.9),
          risen(M3, "fiend", 0.95),
        ],
        air:
          K.give(MASTER, M1, "horror", rnd) +
          K.give(MASTER, M2, "minion", rnd) +
          K.give(MASTER, M3, "fiend", rnd) +
          num(M1, "+99", HEAL) +
          num(M2, "+99", HEAL) +
          num(M3, "+99", HEAL),
      }),
      scene({
        actors: [
          wear(plain(MASTER, C.friend, 0.65), over(K.sacrifice(K.hand(MASTER, M1), 7, rnd, 1))),
          risen(M1, "horror", 0.9),
          risen(M2, "minion", 0.9),
          risen(M3, "fiend", 0.95),
        ],
        air: num(MASTER, "-11%", DARK.maroonLit),
      }),
      scene({
        Z: 1.9,
        actors: [plain(hb, C.friend, 0.65), risen(mb, "horror", 0.9)],
        air: K19.give(hb, mb, "horror", rnd, 0.6),
      }),
    ],
    captions: [
      "cast (1 s): the master's hand with Blood's droplets already falling: this is a sacrifice spell, and the cast says so before the threads go. Three minions wait, low",
      "the give: a life thread from the hand to every minion's ribs at once, droplets leaving the hand and bunching at the ribs (the thread reversed), the dark pulse on each as it arrives, +99 on each. One heal event per minion, no range",
      "the price: 5% plus 2% per minion, 11% with three, as droplets off the hand after the threads, the number in Blood's maroon. The price scales with the count: a master with eight pays 21%, and the spray says so",
      "1.9x: the reversed thread at 60%: droplets streaked near the hand (they leave fast) and bunching toward the ribs, the mirror of Taste of Death. Same tendril, same maroon; the direction of the streaks is the tell",
    ],
  });
}
{
  const rnd = prng(409);
  const mb = /** @type {Pt} */ ([125, 132]);
  rows.push({
    name: "Verata's Sacrifice: 10 energy, 2 s, 60 s; sacrifice 15%; minions +10 health regeneration 9 s; their conditions come to the master",
    beats: [
      scene({
        actors: [
          wear(casting(MASTER, C.friend, 0.8), over(K.sacrifice(K.hand(MASTER, M1), 7, rnd, 0.9))),
          risen(M1, "horror", 0.4),
          risen(M2, "minion", 0.5),
          risen(M3, "shambling", 0.45),
        ],
        air: K.castSmoke(MASTER, M1, rnd),
      }),
      scene({
        actors: [
          plain(MASTER, C.friend, 0.55),
          risen(M1, "horror", 0.5),
          risen(M2, "minion", 0.6),
          risen(M3, "shambling", 0.5),
        ],
        air:
          K.plagueThread(
            K.ribs(M1, "horror"),
            [MASTER[0] + K.R * 1.05, MASTER[1] - K.R * 0.95],
            [CUE.poison, CUE.bleed],
            0.6,
          ) +
          K.plagueThread(
            K.ribs(M3, "shambling"),
            [MASTER[0] + K.R * 1.05, MASTER[1] - K.R * 0.95],
            [CUE.disease],
            0.4,
          ),
      }),
      scene({
        actors: [
          foe(
            MASTER,
            over(
              K.clot(hem(MASTER), CUE.poison, 0.9) +
                K.clot([hem(MASTER)[0] + 8, hem(MASTER)[1]], CUE.bleed, 0.9),
            ),
          ),
          risen(M1, "horror", 0.7, over(K.mend(M1, "horror", 0.3))),
          risen(M2, "minion", 0.8, over(K.mend(M2, "minion", 0.6))),
          risen(M3, "shambling", 0.7, over(K.mend(M3, "shambling", 0.1))),
        ],
      }),
      scene({ Z: 1.9, actors: [risen(mb, "horror", 0.7, over(K19.mend(mb, "horror", 0.45)))] }),
    ],
    captions: [
      "cast (2 s): the long cast with the big sacrifice falling the whole way, 15%, the largest spray on the board. Three minions wait, hurt and conditioned",
      "the land: every condition on every minion runs to the master along board C's plague thread, cue motes riding smoke from the ribs to the master's cue slot. The thread reversed: the plague comes home",
      "worn, 9 s: on each minion two pale maroon arcs rising round the ribs, the +10 pips; on the master the cues it took, in their slots. With three minions or fewer the 60 s recharge is wiped on the cast: nothing to draw, the bar says it",
      "1.9x: the mend arcs, maroonLit, bowed up, the upper one fading as it reaches the skull and the next starting at the plate. Life rising through bone: the regeneration mark for a figure that has no chest to bloom on",
    ],
  });
}
{
  const rnd = prng(410);
  const mb = /** @type {Pt} */ ([110, 128]),
    nb = /** @type {Pt} */ ([200, 112]);
  rows.push({
    name: "Infuse Condition: 5 energy, 1 s, 20 s; 51 s: every condition the master gains goes to the closest minion",
    beats: [
      scene({
        actors: [
          wear(casting(MASTER, C.friend, 0.6), over(K.stub(MASTER, M1, 0.5))),
          risen(M1, "horror"),
        ],
        air: K.castSmoke(MASTER, MASTER, rnd),
      }),
      scene({
        actors: [
          wear({ ...plain(MASTER, C.friend), enchanted: true }, over(K.stub(MASTER, M1))),
          risen(M1, "horror"),
          risen(M2, "minion"),
        ],
      }),
      scene({
        actors: [
          wear({ ...plain(MASTER, C.friend), enchanted: true }, over(K.stub(MASTER, M1))),
          risen(M1, "horror", 0.9, over(K.clot([M1[0], M1[1] - 4], CUE.poison, 0.6))),
          risen(M2, "minion"),
          plain(FOE),
        ],
        air: K.plagueThread(
          [MASTER[0] + K.R * 1.05, MASTER[1] - K.R * 0.95],
          K.ribs(M1, "horror"),
          [CUE.poison],
          0.7,
        ),
      }),
      scene({
        Z: 1.9,
        actors: [wear({ ...plain(mb, C.friend), enchanted: true }, over(K19.stub(mb, nb)))],
        air: limitRing(mb, 1.9),
      }),
    ],
    captions: [
      "cast (1 s), on the self: smoke at the hand, and the stub forming off the cue slot, half length. Nothing goes anywhere yet; the enchantment is a door",
      "worn, 51 s: the stub, a short smoke thread off the master's cue slot pointing at the closest minion, a pale bead at its tip, inside r+6. It points: when the closest minion changes, the stub turns. Brass ring, the renderer's",
      "the beat: a foe's Poison lands on the master and does not stay: the cue slides out along the stub and on to the closest minion's ribs on board C's thread, 300 ms, and the clot appears on the horror. The master's slot stays empty",
      "1.9x: the stub against the leech (a hex's mark at the same slot): the stub leaves the slot outward and ends in a bead; the leech hangs in it. One points away, one feeds in",
    ],
  });
}
{
  const rnd = prng(411);
  const mb = /** @type {Pt} */ ([125, 132]);
  rows.push({
    name: "Order of Undeath (elite): 10 energy, 1 s, 5 s; 5 s: minions hit for +13; the master loses 2% per minion hit",
    elite: true,
    beats: [
      scene({
        actors: [
          wear(casting(MASTER, C.friend, 0.6), over(K.band(MASTER, 0.5))),
          risen(M1, "horror"),
          risen(M3, "fiend"),
        ],
        air: K.castSmoke(MASTER, MASTER, rnd),
      }),
      scene({
        actors: [
          wear({ ...plain(MASTER, C.friend), elite: true }, over(K.band(MASTER))),
          risen(M1, "horror"),
          risen(M3, "fiend"),
        ],
      }),
      scene({
        actors: [
          wear(plain(MASTER, C.friend, 0.7), over(K.band(MASTER))),
          risen(ADJ, "horror"),
          plain(FOE, C.foe, 0.5),
        ],
        air:
          K.orderHit(MASTER, K.chest(FOE), 1) +
          num(FOE, "37", "#f1eaff") +
          num(MASTER, "-2%", DARK.maroonLit),
      }),
      scene({
        Z: 1.9,
        actors: [wear(plain(mb, C.friend, 0.7), over(K19.band(mb)))],
        air: limitRing(mb, 1.9),
      }),
    ],
    captions: [
      "cast (1 s), on the self: the band drawing across the chest at half width. Not an enchantment: a skill effect, 5 s, no brass ring; the gold edge is the elite's first second",
      "worn, 5 s: the band, a dark bar across the chest with one maroon bead at its middle, the price waiting. Short and loud: five seconds of every minion hitting harder, and the master paying for each",
      "the beat: a minion hits (37: the horror's blow plus 13), the hit gets a dark edge (deep disc, pale core) and one droplet falls off the master's chest: 2%, maroon. Eight minions swinging is eight droplets in three seconds",
      "1.9x: the band. Below the chest point, bowed down, lit along its upper edge; the bead hangs from its middle. Nothing else on the body sits across it: the guard arcs are on the rim, the band is on the chest",
    ],
  });
}
{
  const rnd = prng(412);
  const mb = /** @type {Pt} */ ([125, 132]);
  rows.push({
    name: "Jagged Bones (elite): 5 energy, 1 s, 10 s; on a minion for 60 s: when it dies a jagged horror rises in its place",
    elite: true,
    beats: [
      scene({
        actors: [casting(MASTER, C.friend, 0.6), risen(M1, "horror", 0.6)],
        air: K.castSmoke(MASTER, M1, rnd),
      }),
      scene({
        actors: [plain(MASTER, C.friend), risen(M1, "horror", 0.6, over(K.spurs(M1, "horror")))],
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          artAt(
            M1,
            K.vanish(M1, "horror", C.friend, 0.5, rnd) + K.rise(M1, "jagged", C.friend, 0.4, rnd),
          ),
          plain(FOE),
        ],
      }),
      scene({ Z: 1.9, actors: [risen(mb, "horror", 0.6, over(K19.spurs(mb, "horror")))] }),
    ],
    captions: [
      "cast (1 s), on a minion: smoke from the master's hand to the horror. The one enchantment here that is cast on a figure, not a body",
      "worn, 60 s: bone spurs grow at the minion's shoulders, pale, the jagged horror's own cue put on a horror in advance. The brass ring sits where the renderer draws it on a creature; the spurs are what the player reads",
      "the end: the horror dies and a jagged horror climbs out of its smoke in the same place, Shambling Horror's beat under the master's choice. The spurs stay through it: they were the promise",
      "1.9x: the spurs. Two bone triangles leaving the shoulders outward and up, past the ribs' width but under the skull; the jagged kind's own spurs are the same shape, so the enchanted horror already looks like what it will be",
    ],
  });
}
{
  const rnd = prng(413);
  const hb = /** @type {Pt} */ ([80, 128]),
    mb = /** @type {Pt} */ ([180, 128]);
  rows.push({
    name: "Taste of Death: 5 energy, 0.25 s, no recharge; steal up to 340 life from one of your minions",
    beats: [
      scene({
        actors: [casting(MASTER, C.friend, 0.9), risen(M1, "horror", 0.9)],
        air: K.castSmoke(MASTER, M1, rnd),
      }),
      scene({
        actors: [plain(MASTER, C.friend, 0.9), risen(M1, "horror", 0.15)],
        air: K.feed(M1, "horror", MASTER, rnd, { thick: true }) + num(MASTER, "+340", HEAL),
      }),
      scene({
        actors: [
          plain(MASTER, C.friend, 0.95),
          artAt(M1, K.vanish(M1, "horror", C.friend, 0.6, rnd)),
        ],
        air: K.feed(M1, "horror", MASTER, rnd, { thick: true, k: 1, a: 0.5 }),
      }),
      scene({
        Z: 1.9,
        actors: [plain(hb, C.friend, 0.9), risen(mb, "horror", 0.2)],
        air: K19.feed(mb, "horror", hb, rnd, { thick: true }),
      }),
    ],
    captions: [
      "cast (0.25 s): a quarter-second gather at the hand toward the minion. Fast enough that the cast is barely a frame; the thread is the skill",
      "the feed: the thick life thread, Blood's touch version, from the minion's ribs to the master's hand, maroon droplets bunched at the ribs and streaked at the hand, +340 over the master. The minion's bar drops by the same",
      "the case, the minion emptied: it folds into smoke with the last droplets still arriving. A master at a quarter health with a horror beside it has 340 in the bank, and the board shows the horror as the bank",
      "1.9x: the thick thread. Wider, shorter, more droplets than the thin one; the pulse at the hand is the bigger one (7 u). The vampiric share is the thin thread: the thick one is only ever this skill",
    ],
  });
}
{
  const rnd = prng(414);
  rows.push({
    name: "Feast for the Dead: 5 energy, 0.25 s, 10 s; destroy one minion; every other minion heals 82",
    beats: [
      scene({
        actors: [
          casting(MASTER, C.friend, 0.9),
          risen(M1, "horror", 0.5),
          risen(M2, "minion", 0.9),
          risen(M3, "fiend", 0.5),
        ],
        air: K.castSmoke(MASTER, M2, rnd),
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          risen(M1, "horror", 0.5),
          artAt(M2, K.vanish(M2, "minion", C.friend, 0.5, rnd)),
          risen(M3, "fiend", 0.5),
        ],
        air: K.groundSmoke(M2, M1, rnd, 0.7) + K.groundSmoke(M2, M3, rnd, 0.55),
      }),
      scene({
        actors: [
          plain(MASTER, C.friend),
          risen(M1, "horror", 0.9),
          artAt(M2, K.smokePool(M2, 8, 0.5, true)),
          risen(M3, "fiend", 0.9),
        ],
        air:
          K.groundSmoke(M2, M1, rnd, 1) +
          K.groundSmoke(M2, M3, rnd, 1) +
          num(M1, "+82", HEAL) +
          num(M3, "+82", HEAL),
      }),
      scene({
        Z: 1,
        actors: [
          plain([60, 130], C.friend),
          risen([110, 100], "horror", 0.9),
          artAt([150, 140], K1.vanish([150, 140], "minion", C.friend, 0.6, rnd)),
          risen([200, 110], "fiend", 0.9),
        ],
        air:
          K1.groundSmoke([150, 140], [110, 100], rnd, 0.9) +
          K1.groundSmoke([150, 140], [200, 110], rnd, 0.8),
      }),
    ],
    captions: [
      "cast (0.25 s): the gather toward the minion that will be spent, the smallest one here. The fast cast and the target tell it from Taste of Death only by where the smoke goes next",
      "the collapse: the spent minion folds into smoke, and the smoke does not pool: it runs along the ground as low tendrils to every other minion, 400 ms, the lit rim along each",
      "the land: a pulse at each minion's plate and +82 on each; the spent one is a pool thinning on the floor. Smoke that travels along the ground is this skill alone: the rise's smoke pools, the vanish's smoke pools, Feast's runs",
      "game zoom: a master, three minions, the middle one spent, the two tendrils on the floor. The tendrils are the read at 14 px: two dark lines from a fading figure to two standing ones",
    ],
  });
}

// ---- extra rows -------------------------------------------------------------------------

/** The kit on a floor at game zoom: a rise, a standing horror with the rot, a give thread, a corpse. */
const kitOn = (/** @type {Rnd} */ rnd, rim = true) => {
  const was = K1.rimOn.value;
  K1.rimOn.value = rim;
  K1.Kc.rimOn.value = rim;
  const m = /** @type {Pt} */ ([60, 140]),
    c = /** @type {Pt} */ ([150, 120]),
    h = /** @type {Pt} */ ([110, 170]),
    g = /** @type {Pt} */ ([210, 160]);
  const s = scene({
    Z: 1,
    actors: [
      wear(plain(m, C.friend), over(K1.crown(m))),
      corpse(c, C.foe, true),
      artAt(c, K1.rise(c, "horror", C.friend, 0.55, rnd)),
      risen(h, "horror", 0.8, over(K1.rot(h, "horror", 2, rnd))),
      risen(g, "golem", 0.9),
    ],
    air: K1.give(m, h, "horror", rnd),
  });
  K1.rimOn.value = was;
  K1.Kc.rimOn.value = was;
  return s;
};

/** Figures at 1.9x, four across. @param {Kind[]} kinds */
const kindsClose = (kinds) => {
  const pts = /** @type {Pt[]} */ ([
    [40, 150],
    [100, 150],
    [160, 150],
    [220, 150],
  ]);
  return scene({ Z: 1.9, actors: kinds.map((k, i) => risen(/** @type {Pt} */ (pts[i]), k, 0.9)) });
};

/** The master's worn marks at 1.9x beside their Curses look-alikes. */
const marksClose = (/** @type {Rnd} */ rnd) => {
  const a = /** @type {Pt} */ ([62, 72]),
    b = /** @type {Pt} */ ([186, 72]),
    c = /** @type {Pt} */ ([62, 168]),
    d = /** @type {Pt} */ ([186, 168]);
  return scene({
    Z: 1.9,
    actors: [
      wear({ ...plain(a, C.friend), enchanted: true }, over(K19.crown(a))),
      foe(b, over(K19.pall(b))),
      wear({ ...plain(c, C.friend), enchanted: true }, over(K19.stub(c, [250, 150]))),
      wear(plain(d, C.friend, 0.7), over(K19.band(d))),
    ],
    air:
      limitRing(a, 1.9) +
      limitRing(c, 1.9) +
      limitRing(d, 1.9) +
      K19.D.drips([b[0], b[1] - 20], 0, rnd, 0, 0),
  });
};

/** The 4v4 at game zoom with four minions on the field. */
const crowd = (/** @type {Rnd} */ rnd) => {
  const Z = 1 / S;
  const P = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x, y]);
  const f1 = P(70, 120),
    f2 = P(100, 155),
    f3 = P(60, 175),
    f4 = P(115, 95),
    e1 = P(215, 110),
    e2 = P(250, 140),
    e3 = P(275, 100),
    e4 = P(230, 180);
  const m1 = P(150, 110),
    m2 = P(165, 150),
    m3 = P(185, 120),
    m4 = P(145, 175);
  const cc = P(200, 150);
  const inner = scene({
    Z: 1,
    actors: [
      wear(plain(f1, C.friend), over(K1.crown(f1) + K1.band(f1))),
      plain(f2, C.friend),
      plain(f3, C.friend),
      plain(f4, C.friend, 0.9),
      risen(m1, "horror", 0.8),
      risen(m2, "minion", 0.7, over(K1.spurs(m2, "minion"))),
      risen(m3, "fiend", 0.9),
      risen(m4, "golem", 0.95),
      corpse(cc, C.foe, true),
      artAt(cc, K1.rise(cc, "horror", C.friend, 0.5, rnd)),
      plain(e1, C.foe, 0.6),
      plain(e2),
      plain(e3),
      plain(e4, C.foe, 0.4),
    ],
    air:
      K1.call(f1, cc, rnd, 1) +
      K1.feed(m3, "fiend", f1, rnd) +
      K1.dart(K1.ribs(m3, "fiend"), K1.chest(e1), 0.5),
  });
  return `<g transform="translate(${f(PW / 2)} ${f(PH / 2)}) scale(${f(Z * 1.4)}) translate(${f(-170)} ${f(-138)})">${inner}</g>`;
};

/** The cap at rank 12: a master and eight minions, game zoom. */
const theCap = (/** @type {Rnd} */ rnd) => {
  const m = /** @type {Pt} */ ([40, 150]);
  const kinds = /** @type {Kind[]} */ ([
    "golem",
    "horror",
    "fiend",
    "vampiric",
    "shambling",
    "minion",
    "minion",
    "jagged",
  ]);
  const pts = /** @type {Pt[]} */ ([
    [90, 110],
    [120, 160],
    [150, 100],
    [175, 150],
    [205, 105],
    [95, 190],
    [140, 195],
    [225, 165],
  ]);
  return scene({
    Z: 1,
    actors: [
      wear(plain(m, C.friend, 0.7), over(K1.band(m))),
      ...kinds.map((k, i) =>
        risen(
          /** @type {Pt} */ (pts[i]),
          k,
          0.5 + 0.06 * i,
          over(K1.rot(/** @type {Pt} */ (pts[i]), k, 1 + (i % 3), rnd)),
        ),
      ),
    ],
  });
};

/** The stack at 2.4x: the master wearing crown, band and stub with the brass ring. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([110, 130]);
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(b, C.friend, 0.7), enchanted: true },
        over(K2.crown(b) + K2.band(b) + K2.stub(b, [260, 100])),
      ),
    ],
    air: limitRing(b, 2.4),
  });
};

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "cast / the call",
  "the rise / the land",
  "standing / worn / the beat",
  "end beat / 1.9x",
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

{
  const rnd = prng(900);
  extraRow(
    rows.length,
    "Floors: the kit at game zoom on the two pale floors, and on Training Ground grass without and with the lit rim",
    [
      [
        kitOn(rnd),
        "Heavenly Court marble: bone is near the marble's value, so the figure is read by its dark gaps and the team plate, not by the bone; the smoke pool under a rise is a shadow and the call's tendril reads as one. The crown's points vanish into pale: its smoke carries it",
        HEAVENLY,
      ],
      [
        kitOn(rnd),
        "Isle wet sand: the same. Flesh sits closer to the sand than bone does; the golem's seams and its plate hold it. The life thread's maroon is the strongest mark on a pale floor",
        WET_SAND,
      ],
      [
        kitOn(rnd, false),
        "Training Ground grass without the rim: bone and flesh read better than on marble, but the smoke pool, the call and the ground tendrils sink into the grass, and the rot drips go. Smoke on a dark floor needs the rim",
        TRAIN,
      ],
      [
        kitOn(rnd, true),
        "Training Ground with the rim (the dark-floor rule): the pool's upper arc, the call and the threads edged in the pale violet, the drips back. The figures do not change: bone is lit already. Dark floors turn the rim on; nothing else moves",
        TRAIN,
      ],
    ],
  );
}
{
  const rnd = prng(901);
  extraRow(
    rows.length + 1,
    "Reads apart: the kinds at 1.9x, the master's marks beside their Curses look-alikes, a 4v4 at game zoom with four minions",
    [
      [
        kindsClose(["minion", "horror", "fiend", "golem"]),
        "1.9x: minion, horror, fiend, golem. Height and width first (three ribs, four ribs, four ribs and a spike, a flesh mass), then the one cue each: the fiend's spike is the only line above a skull, the golem the only one that is not bone",
        STUDY,
      ],
      [
        kindsClose(["vampiric", "shambling", "jagged", "horror"]),
        "1.9x: vampiric, shambling, jagged, and the plain horror they are variants of. Glow on the ribs, a lean with an arm down, spurs at the shoulders. Three horrors told apart by one mark each, as the worn board tells statuses",
        STUDY,
      ],
      [
        marksClose(rnd),
        "1.9x, the master's marks beside the look-alike: crown (top left) against the pall (top right, Lingering Curse's smoke on a foe's upper rim); stub (bottom left) off the cue slot; band (bottom right) across the chest. None is a Curses shape",
        STUDY,
      ],
      [
        crowd(rnd),
        "4v4 at game zoom, four minions in the middle: a master wearing crown and band calls a fifth from a corpse, the fiend's dart is in the air. At 14 px the figures are the read: a Death build is visible across the hall by its crowd of bone",
        STUDY,
      ],
    ],
  );
}
{
  const rnd = prng(902);
  const cb = /** @type {Pt} */ ([125, 128]);
  const reduced = scene({
    actors: [
      plain(MASTER, C.friend, 0.8),
      corpse(CORPSE, C.foe, true),
      artAt(CORPSE, K.rise(CORPSE, "horror", C.friend, 0.55, rnd)),
      risen(M1, "horror", 0.9),
    ],
    air: K.call(MASTER, CORPSE, rnd, 1) + K.feed(M1, "horror", MASTER, rnd, { k: 1 }),
  });
  const masterless = scene({
    actors: [
      plain([60, 150], C.friend),
      plain(FOE),
      { x: cb[0], y: cb[1], team: C.foe, minion: "horror", health: 0.7 },
    ],
  });
  extraRow(rows.length + 2, "The cap, the stack, reduced motion, and the masterless minion", [
    [
      theCap(rnd),
      "the cap at rank 12: eight minions and a master under the Order. Eight figures with eight bars, each rotting at its own age (one to three drips). The ninth cast fails before the call; the count is the player's to keep, and the crowd of bone shows it",
      STUDY,
    ],
    [
      stackClose(),
      "2.4x, the stack: crown, band and stub on one master with the brass ring. Top rim, chest, cue slot: three places, no overlap, all inside r+6. The band and the crown are not enchantments and share the ring with nothing",
      STUDY,
    ],
    [
      reduced,
      "reduced motion: the rise is held at its mid frame (the figure half up, the smoke pooled, no splinters) for its 400 ms and then cut to the standing figure; the call and the threads are drawn whole and held. Nothing on this board needs the motion to read",
      STUDY,
    ],
    [
      masterless,
      "the masterless minion (Verata's Gaze, Malign Intervention, Verata's Aura's end: board B): the same figure on a foe's plate for every player, since it answers to nobody. No master's marks reach it and no thread leaves it; it is a horror among foes",
      STUDY,
    ],
  ]);
}

if (longCaptions.length) {
  console.error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
  process.exit(1);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Dark (Death Magic), the risen: Necromancer slice 4, board A, of #5273 · 1.4 px/unit · master left (friend), corpse middle, foe right; minions on their team plates",
    13,
  ) +
  text(
    LEFT,
    38,
    "the call runs hand to corpse; the figure rises through smoke curling down; threads tether master and minion; the master wears crown, band or stub",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `smoke ${DARK.smoke} · deep ${DARK.deep} · rim ${DARK.rim} (body; ground on dark floors) · maroon ${DARK.maroonLit} threads and price · bone ${BONE} and flesh ${FLESH} (visual-style §15) · brass ${BRASS} the renderer's ring`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `exploited corpse ${K.EXPLOITED} is the renderer's (#466) · plates and bars are the renderer's · plague thread and clot board C's · cues: green ${CUE.poison} Poison, red ${CUE.bleed} Bleeding, ochre ${CUE.disease} Disease`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u, figures 15 to 27 u tall · the call picks the nearest fresh corpse in spell range · rise 400 ms, vanish 500 ms, threads 300 ms · rot -1 pip at once, -1 more per 20 s · cap 2 + rank/2",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-dark-risen-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
