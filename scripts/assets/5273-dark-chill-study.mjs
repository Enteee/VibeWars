// Death Magic, the chill and the disease: the signature study board for the
// fourth Necromancer slice of #5273, board C of three, the last. Fifteen
// skills: Rotting Flesh, Contagion, Deathly Chill, Taste of Pain, Fetid
// Ground, Toxic Chill, Bitter Chill, Vile Touch, Virulence, Deathly Swarm,
// Discord, Tainted Flesh, Vile Miasma, Rising Bile, Withering Aura. Then
// the kit on floors, the stars and the marks at 1.9x, a 4v4 at game zoom,
// the two stacks, reduced motion and the body that cannot catch it.
//
// Boards A and B (`5273-dark-risen-study.mjs`, `5273-dark-corpse-study.mjs`)
// set the figures, the call, the threads, the step and the hearts; this
// board reuses them through `dark-chill-vocab.mjs`, which adds the rime
// star and its echo, the cold motes and the splash, the miasma, the gorge,
// the pox, the taint, the cuff, the discord and the vile palm. The study
// is at 1.4 px per unit; the panels that need 109 u (the area) at 1.
//
// Geometry (visual-style.md §15, 1 px/u at game zoom): body r 14,
// brass ring r+2.5..4, health bar r+8..12, cast bar r+15..19. Worn marks
// stay inside r+6, each in a place no other Dark mark uses.
//
// Run: node scripts/assets/5273-dark-chill-study.mjs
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
import { darkChillVocab, CUE } from "./dark-chill-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./dark-curse-vocab.mjs").Mark} Mark */
/** @typedef {import("./dark-risen-vocab.mjs").Kind} Kind */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = darkChillVocab(S);
const K19 = darkChillVocab(1.9); // the close-ups
const K2 = darkChillVocab(2.4); // the stacks
const K1 = darkChillVocab(1); // game zoom and the area panels (109 u)

/** The kit for a zoom. */
const kitAt = (/** @type {number} */ Z) => (Z === 1.9 ? K19 : Z === 2.4 ? K2 : Z === 1 ? K1 : K);

const { BODY, TAU, DARK, BRASS, TRAIN, WET_SAND, HEAVENLY, VIOLET } = K;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const GOLD = "#ffd76a";
const HEAL = "#7ee787";
const DMG = "#ece6da";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean,
 *   down?: boolean, spent?: boolean, minion?: Kind, art?: string }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body, over-body marks, then ring, bar, halo and cast bar on top.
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

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean, spent?: boolean, minion?: Kind, art?: string, bar?: boolean }} Actor */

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
/** A hexed body: the renderer's pool, leech and halo. @param {Pt} b @param {Mark[]} marks */
const hexed = (b, team = C.foe, health = 0.8, Z = S, ...marks) =>
  wear(
    /** @type {Actor} */ ({ x: b[0], y: b[1], team, health, hexed: true }),
    kitAt(Z).hex(b),
    ...marks,
  );
/** Art standing in for a body at `b`, sorted with the bodies. @param {Pt} b @param {string} art */
const artAt = (b, art, team = C.friend) => /** @type {Actor} */ ({ x: b[0], y: b[1], team, art });
/** A number over a point, the renderer's float. @param {Pt} p @param {string} s @param {string} col */
const num = (p, s, col, Z = S) =>
  text(p[0] - s.length * 3.2 * (Z / S), p[1] - 30 * Z, s, 11 * (Z / S) + 1, col);
/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;
/** The study's dashed range ring (not drawn in game). @param {Pt} c @param {number} r */
const rangeRing = (c, r, label = "") =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="4 4"/>` +
  (label ? text(c[0] + r * 0.72, c[1] - r * 0.72, label, 9, C.inkDim) : "");
/** The cast's smoke toward a target, or down off the hand for a self cast. @param {Pt} c @param {Rnd} rnd @param {Pt} [t] @param {number} [Z] */
const castAt = (c, rnd, t = /** @type {Pt} */ ([c[0], c[1] - 40]), Z = S) =>
  kitAt(Z).castSmoke(c, t, rnd);

// ---- the stage ---------------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([52, 142]); // the Necromancer, left
const FOE = /** @type {Pt} */ ([190, 104]); // a standing foe, right
const F2 = /** @type {Pt} */ ([222, 152]); // a second foe, adjacent to the first (40 u = 56 px)
const F3 = /** @type {Pt} */ ([150, 160]); // a third foe
const ALLY = /** @type {Pt} */ ([112, 128]); // a friend in the middle
const TOUCH = /** @type {Pt} */ ([150, 118]); // the caster stepped up to touch range (40 u)

/** A minion of `team`. @param {Pt} b @param {Kind} kind @param {string} team @param {number} [health] @param {Mark[]} marks */
const creature = (b, kind, team, health = 0.9, ...marks) =>
  wear(/** @type {Actor} */ ({ x: b[0], y: b[1], team, minion: kind, health }), ...marks);

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(400);
  const a = /** @type {Pt} */ ([80, 120]),
    b = /** @type {Pt} */ ([190, 120]);
  rows.push({
    name: "Dark, continued: the cold that stiffens, the test told by where the cue lands, the disease that walks, the marks in their places",
    beats: [
      scene({
        Z: 1.9,
        actors: [plain(a, C.foe, 0.6), plain(b, C.foe, 0.6)],
        air:
          K19.rimeStar(a) +
          K19.rimeStar(b, 1, 0.9) +
          K19.echo(b) +
          text(44, 200, "the star", 10, C.inkDim) +
          text(150, 200, "and its echo", 10, C.inkDim),
      }),
      scene({
        actors: [plain(FOE, C.foe, 0.7), plain(F2, C.foe, 0.8), plain(F3, C.friend, 0.8)],
        air:
          K.rimeStar(FOE, 1, 0.8) +
          K.landing(FOE, CUE.poison, 0.8) +
          K.diseaseRun(FOE, F2, rnd, 0.9) +
          K.diseaseCue(FOE) +
          rangeRing(FOE, 40 * S, "40"),
      }),
      scene({
        actors: [
          wear(
            plain([62, 130], C.friend),
            over(K.pox([62, 130])),
            over(K.taint([62, 130])),
            over(K.cuff([62, 130])),
          ),
          hexed(
            [178, 130],
            C.foe,
            0.6,
            S,
            over(K.miasma([178, 130])),
            over(K.gorge([178, 130], 0.55)),
          ),
        ],
        air: limitRing([62, 130]) + limitRing([178, 130]),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, C.foe, 0.5)],
        air:
          K.discord(FOE, CUE.poison, 0.6, rnd) +
          K.coldMotes(CASTER, F3, 0.55, rnd) +
          K.poisonCue(FOE),
      }),
    ],
    captions: [
      "cold is smoke that stiffens: a Dark cold hit is the rime star at the chest, a deep blot with six straight pale spines, white at the tips, still where the body burst tumbles. 1.9x: the star alone, and Deathly Chill's echo, the same star deeper and a step behind.",
      "the test is told by where the cue lands: a chill tests the body first, and a passed test is a condition's clot landing after the star (Poison's here), never a second colour on the star. Disease walks: a diseased body infects its kind within 40 u each tick.",
      "the places: the pox on the shoulders (Contagion), the taint inside the lower rim (Tainted Flesh), the cuff on the weapon wrist (Withering Aura); on a hexed body the miasma over the pool (Vile Miasma) and the gorge up the flank (Rising Bile). All inside r+6 (dashed).",
      "the discord: two half rings round the chest that do not meet, the hex's violet left and the condition's cue right, out of phase, split white between: the body's afflictions set against each other (Discord). The cold motes: Deathly Swarm's pale beads over a deep trail.",
    ],
  });
}
// 1 Rotting Flesh ---------------------------------------------------------------------
{
  const rnd = prng(401);
  rows.push({
    name: "Rotting Flesh: 15 energy, 3 s, 3 s recharge; Disease 22 s on a fleshy foe, and it spreads",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.3), plain(FOE), plain(F2)],
        air: castAt(CASTER, rnd, FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE), plain(F2)],
        air: K.landing(FOE, CUE.disease, 0.9) + K.diseaseCue(FOE, 0.5),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.7), plain(F2, C.foe, 0.8)],
        air:
          K.diseaseCue(FOE) +
          K.diseaseRun(FOE, F2, rnd, 0.8) +
          K.pips(FOE, 4, 0.8) +
          rangeRing(FOE, 40 * S, "40"),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(FOE, C.foe, 0.6),
          creature(F2, "horror", C.foe, 0.9),
        ],
        air:
          K.diseaseCue(FOE) +
          K.pips(FOE, 4, 0.8) +
          text(140, 200, "not fleshy: nothing", 10, C.inkDim),
      }),
    ],
    captions: [
      "cast: 3 s, the longest Death cast, smoke gathering at the hand and curling toward the foe. 15 energy, 3 s recharge. A slow, cheap-to-repeat spell: the board gives it no star, it does no damage; the cast smoke and the clot are its whole signature.",
      "the land: the clot in Disease's olive collapsing at the chest (the rot kit's clot, 400 ms), the disease cue starting under it as it sheds its motes. Disease lasts 22 s at rank 12 (the wiki's 10..25 is the full range; the catalog scales to twelve), -4 pips.",
      "the walk: the renderer's disease cue (five olive motes spiralling up) on the bearer, -4 pips, and each tick every living body of its species within 40 u (dashed) catches it for the bearer's remaining whole seconds: board B's run, smoke along the ground that clings.",
      "not fleshy: a minion (or a ghost) beside the diseased body catches nothing, ever (FLESHY_ONLY: Bleeding, Poison and Disease). No run leaves toward it. A new cast is a new outbreak and can infect the same bodies again.",
    ],
  });
}
// 2 Contagion (elite) -----------------------------------------------------------------
{
  const rnd = prng(402);
  const Cc = /** @type {Pt} */ ([125, 128]); // the caster centred for the area panel at Z 1
  const near = /** @type {Pt[]} */ ([
    [190, 92],
    [205, 160],
    [60, 170],
  ]);
  rows.push({
    name: "Contagion (elite): 5 energy, 1 s, 10 s recharge, 60 s; a condition the bearer gains spreads to every foe within 109 u, and costs 6% of max Health",
    beats: [
      scene({ actors: [casting(CASTER, C.friend, 0.6), plain(FOE)], air: castAt(CASTER, rnd) }),
      scene({
        actors: [
          wear({ ...plain(CASTER, C.friend), enchanted: true, elite: true }, over(K.pox(CASTER))),
          plain(FOE),
        ],
        air: limitRing(CASTER),
      }),
      scene({
        Z: 1,
        actors: [
          wear({ ...plain(Cc, C.friend, 0.8), enchanted: true, elite: true }, over(K1.pox(Cc))),
          ...near.map((p) => plain(p, C.foe)),
          plain([232, 40], C.foe),
        ],
        air:
          K1.landing(Cc, CUE.poison, 1) +
          near
            .map((p) => K1.plagueThread(K1.chest(Cc), K1.chest(p), [CUE.poison], 0.5, 0.8))
            .join("") +
          rangeRing(Cc, 109, "109"),
      }),
      scene({
        actors: [
          wear(
            { ...plain(CASTER, C.friend, 0.66), enchanted: true, elite: true },
            over(K.pox(CASTER)),
          ),
          plain(FOE),
          plain(F2),
        ],
        air:
          K.sacrifice(K.D.hand(CASTER, FOE), 2, rnd, 0.7) +
          K.poisonCue(CASTER) +
          K.landing(FOE, CUE.poison, 0.6) +
          K.landing(F2, CUE.poison, 0.6) +
          num(CASTER, "-6%", DARK.maroonLit),
      }),
    ],
    captions: [
      "cast: a self enchantment, 1 s, 5 energy, 10 s recharge: smoke gathering at the hand and curling down off it, no target in it. 60 s long: the board's longest worn Death mark after the auras.",
      "worn: the pox, three deep pocks with an olive core and a lit upper edge on each shoulder, the carrier's skin. Inside r+6 on a place no other Dark mark uses; the brass ring is the renderer's, the gold the elite's.",
      "the spread, at game zoom: the moment the bearer gains a condition (Poison's clot at the chest), the plague thread leaves the pox for every foe within 109 u (dashed), riding the gained cue's motes, and the cue lands on each. 300 ms. The foe past 109 gets nothing.",
      "the price: a sacrifice of 6% of max Health, flat (the wiki's 10..5% by rank is not the catalog's), two maroon droplets off the hand with the -6% float, as every sacrifice is (board A). The bearer keeps the condition too: the cue stays on both.",
    ],
  });
}
// 3 Deathly Chill ---------------------------------------------------------------------
{
  const rnd = prng(403);
  rows.push({
    name: "Deathly Chill: 10 energy, 1 s, 5 s recharge; 41 cold, and 41 shadow more if the foe is above 50% Health",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), plain(FOE)],
        air: castAt(CASTER, rnd, FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.75)],
        air: K.rimeStar(FOE, 0.7) + num(FOE, "41", DMG),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.62)],
        air:
          K.rimeStar(FOE, 1, 0.85) +
          K.echo(FOE, 1) +
          num([FOE[0] - 10, FOE[1]], "41", DMG) +
          num([FOE[0] + 14, FOE[1] - 10], "41", DMG),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.3)],
        air:
          K.rimeStar(FOE, 1) +
          num(FOE, "41", DMG) +
          text(104, 200, "below 50%: the star alone", 10, C.inkDim),
      }),
    ],
    captions: [
      "cast: 1 s, 10 energy, 5 s recharge, smoke toward the foe. The health test is read before the cold lands: the second hit is decided on what the bar showed at the cast's end, not on what the cold leaves.",
      "the hit: the rime star growing at the chest, 41 cold at rank 12 (5..41), the float in the renderer's damage colour. 150 ms to full spines.",
      "the test passed: the echo. The same star a step down and right, deeper, pale only at its tips, drawn 100 ms after the first: 41 shadow, a second float. Two hits, two floats, one cast; the echo is this skill's alone.",
      "the test failed: a foe already below half shows the star and one float and nothing behind it. The renderer has both hits as separate damage events; the echo keys on the second one's shadow type from this skill id.",
    ],
  });
}
// 4 Taste of Pain ---------------------------------------------------------------------
{
  const rnd = prng(404);
  rows.push({
    name: "Taste of Pain: 5 energy, 1/4 s, 10 s recharge; if the foe is below 50% Health the caster gains 126",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.9), plain(FOE, C.foe, 0.4)],
        air: castAt(CASTER, rnd, FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend, 0.5), plain(FOE, C.foe, 0.4)],
        air: K.taste(FOE, CASTER, rnd, 0.55),
      }),
      scene({
        actors: [plain(CASTER, C.friend, 0.85), plain(FOE, C.foe, 0.4)],
        air: K.taste(FOE, CASTER, rnd, 1) + num(CASTER, "+126", HEAL),
      }),
      scene({
        actors: [plain(CASTER, C.friend, 0.5), plain(FOE, C.foe, 0.7)],
        air:
          K.darkSmoke(K.D.hand(CASTER, FOE), 3, CASTER[1] + BODY * S, rnd, 0.4, false, 0.5) +
          text(120, 200, "above 50%: nothing", 10, C.inkDim),
      }),
    ],
    captions: [
      "cast: a quarter second, 5 energy, 10 s recharge: the cast bar nearly full as the smoke leaves the hand. The fastest Death cast; the board shows it at its last frame.",
      "the thread: Blood's life thread from the foe's belly to the caster's hand, with no droplet at its start and no float over the foe: nothing is taken, the pain alone feeds. A deep bead marks its start, and that start tells it from Soul Feast's and Taste of Death's.",
      "the gain: the thread bunching at the hand with the pale pulse, +126 Health at rank 12 (30..126) in the heal colour. A heal event on the caster, from this skill id: the thread is the client's join of the cast and the heal.",
      "the test failed: the foe above half, the smoke falls off the hand and nothing else plays. No float, no thread. Energy and recharge are still spent: the cast smoke is the only thing a player sees of a wasted Taste.",
    ],
  });
}
// 5 Fetid Ground ----------------------------------------------------------------------
{
  const rnd = prng(405);
  const lie = /** @type {Pt} */ ([FOE[0], FOE[1] + 6 * S]);
  rows.push({
    name: "Fetid Ground: 5 energy, 3/4 s, 10 s recharge; 55 cold, and Poison 17 s if the foe is knocked down",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.7), plain(FOE)],
        air: castAt(CASTER, rnd, FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.7)],
        air:
          K.rimeStar(FOE) +
          num(FOE, "55", DMG) +
          text(150, 200, "standing: the star alone", 10, C.inkDim),
      }),
      scene({
        actors: [plain(CASTER, C.friend), artAt(FOE, K.fallen(lie, C.foe), C.foe)],
        air: K.rimeStar(FOE, 1, 1, lie) + K.landing(lie, CUE.poison, 0.8) + num(FOE, "55", DMG),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.6)],
        air: K.poisonCue(FOE) + K.pips(FOE, 4, 0.8),
      }),
    ],
    captions: [
      "cast: 3/4 s, 5 energy, 10 s recharge, smoke toward the foe. The knockdown test is read at the hit: a foe who got up during the cast takes the cold and no Poison.",
      "the hit on a standing foe: the rime star and 55 cold (15..55). Nothing else. Fetid Ground is a plain chill until the foe is on the ground.",
      "the hit on a knocked-down foe: the star drawn on the fallen body (the renderer's knocked-down ellipse) and Poison's clot landing on it. The clot on a body on the ground is this skill's tell: no other Death skill poisons a fallen foe.",
      "worn: the foe up again with the renderer's poison cue (green bubbles off the upper flanks) and -4 pips for 17 s (5..17). The cue is `body-conditions.ts`; the board adds nothing to it.",
    ],
  });
}
// 6 Toxic Chill (elite) ---------------------------------------------------------------
{
  const rnd = prng(406);
  rows.push({
    name: "Toxic Chill (elite): 5 energy, 1 s, 5 s recharge; 63 cold, and Poison 22 s if the foe is hexed or enchanted",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), hexed(FOE)],
        air: castAt(CASTER, rnd, FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.65)],
        air:
          K.rimeStar(FOE) +
          num(FOE, "63", DMG) +
          text(152, 200, "bare: the star alone", 10, C.inkDim),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, C.foe, 0.65)],
        air: K.rimeStar(FOE) + K.landing(FOE, CUE.poison, 0.8) + num(FOE, "63", DMG),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE, C.foe, 0.65), enchanted: true }],
        air:
          K.rimeStar(FOE) +
          K.landing(FOE, CUE.poison, 0.8) +
          K.poisonCue(FOE, 0.6) +
          num(FOE, "63", DMG),
      }),
    ],
    captions: [
      "cast: 1 s, 5 energy, 5 s recharge, smoke toward the foe: the cheapest, fastest-cycling elite chill. The hex or enchantment test is read at the hit.",
      "the hit on a bare body: the rime star and 63 cold (15..63), the biggest single chill. No clot.",
      "the test passed by a hex: the renderer's pool, leech and halo on the foe; the star, then Poison's clot landing after it, 22 s (10..22). Same star as every chill; the clot is the whole difference.",
      "the test passed by an enchantment: the brass ring on the foe and the same star and clot, the poison cue starting. Toxic Chill does not care which; the board draws both so a reviewer sees the ring and the pool read the same here.",
    ],
  });
}
// 7 Bitter Chill ----------------------------------------------------------------------
{
  const rnd = prng(407);
  rows.push({
    name: "Bitter Chill: 5 energy, 1 s, 10 s recharge; 51 cold, and the recharge is instant if the foe had more Health than the caster",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), plain(FOE)],
        air: castAt(CASTER, rnd, FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend, 0.9), plain(FOE, C.foe, 0.7)],
        air: K.rimeStar(FOE) + num(FOE, "51", DMG),
      }),
      scene({
        actors: [plain(CASTER, C.friend, 0.45), plain(FOE, C.foe, 0.7)],
        air: K.rimeStar(FOE) + num(FOE, "51", DMG) + K.darkPulse(K.D.hand(CASTER, FOE), 3, 0.9),
      }),
      scene({
        actors: [plain(CASTER, C.friend, 0.45), plain(FOE, C.foe, 0.72)],
        air:
          K.rimeStar(FOE, 1, 0.8) +
          text(70, 200, "the skill bar's icon lights again", 10, C.inkDim),
      }),
    ],
    captions: [
      "cast: 1 s, 5 energy, 10 s recharge, smoke toward the foe. The health comparison is read before the hit: a foe the cold drops below the caster still counts as having had more.",
      "the hit, test failed: the caster at more Health than the foe; the rime star and 51 cold (15..51), the recharge runs its 10 s on the bar.",
      "the hit, test passed: the caster lower than the foe; the same star and float, and the smoke snaps back to the hand as a pale pulse. The pulse is the study's stand-in: `recharge-faster` is silent on the wire and the body shows nothing.",
      "what the player sees: the skill's icon lit again on the bar at once, nothing on the body. The board asks for no body art here; a recharge is the bar's to tell, as every other instant recharge in the game is.",
    ],
  });
}
// 8 Vile Touch ------------------------------------------------------------------------
{
  const rnd = prng(408);
  rows.push({
    name: "Vile Touch: 10 energy, 3/4 s, 2 s recharge, touch (40 u); 56 damage, no element, nothing taken back",
    beats: [
      scene({
        actors: [casting(TOUCH, C.friend, 0.5), plain(FOE)],
        air: castAt(TOUCH, rnd, FOE) + rangeRing(TOUCH, 40 * S, "40"),
      }),
      scene({
        actors: [plain(TOUCH, C.friend), plain(FOE, C.foe, 0.7)],
        air: K.vilePalm(FOE, 0.6),
      }),
      scene({
        actors: [plain(TOUCH, C.friend), plain(FOE, C.foe, 0.62)],
        air: K.vilePalm(FOE, 1) + num(FOE, "56", DMG),
      }),
      scene({
        Z: 1.9,
        actors: [
          plain([70, 120], C.foe, 0.6),
          plain([180, 120], C.foe, 0.6),
          plain([180, 200], C.friend, 0.7),
        ],
        air:
          K19.vilePalm([70, 120]) +
          K19.darkPalm([180, 120]) +
          K19.lifeThread([180, 120 - 5], [180, 200 - 20], rnd, { k: 0.8, thick: true, a: 0.9 }) +
          text(36, 200, "Vile Touch", 10, C.inkDim) +
          text(118, 200, "Vampiric Touch", 10, C.inkDim),
      }),
    ],
    captions: [
      "cast: a skill, not a spell, at touch range (40 u, dashed): the caster stepped up to the foe, 3/4 s, 10 energy, 2 s recharge. Not interruptible as a spell is; the renderer plays it as a cast all the same.",
      "the touch: the dark palm flash at the chest (Blood's, #5332) opening, and round it a bile bruise ring, deep-edged. 150 ms.",
      "the hit: the palm at full with the bruise ring, 56 damage at rank 12 (20..56), no element: the float in the plain damage colour. No star: this is a touch, not a chill.",
      "1.9x, reads apart: Vile Touch's palm with the bile ring and nothing leaving it, against Vampiric Touch's palm with the thick life thread back to the caster. The ring and the missing thread are the whole difference; a player who sees a thread knows the toucher healed.",
    ],
  });
}
// 9 Virulence (elite) -----------------------------------------------------------------
{
  const rnd = prng(409);
  const cols = [CUE.disease, CUE.poison, CUE.weak];
  rows.push({
    name: "Virulence (elite): 5 energy, 1 s, 15 s recharge; a foe with a condition gets Disease, Poison and Weakness, 12.6 s each",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), plain(FOE)],
        air: castAt(CASTER, rnd, FOE) + K.bleedCue(FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE)],
        air:
          K.plagueThread(K.D.hand(CASTER, FOE), K.chest(FOE), cols, 0.5, 0.85) +
          K.bleedCue(FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.7)],
        air:
          K.clot([FOE[0] - 7 * S, FOE[1] - 6 * S], CUE.disease, 0.9) +
          K.clot([FOE[0], FOE[1] - 3 * S], CUE.poison, 0.9) +
          K.clot([FOE[0] + 7 * S, FOE[1] - 6 * S], CUE.weak, 0.9) +
          K.bleedCue(FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.55), plain(F3, C.foe, 0.8)],
        air:
          K.diseaseCue(FOE) +
          K.poisonCue(FOE) +
          K.weakCue(FOE) +
          K.bleedCue(FOE, rnd) +
          K.pips(FOE, 4) +
          text(96, 205, "no condition: nothing", 10, C.inkDim),
      }),
    ],
    captions: [
      "cast: 1 s, 5 energy, 15 s recharge, smoke toward a foe who is Bleeding (the renderer's drops off the bottom edge). The condition test is read once, before anything lands.",
      "the thread: the Curses' plague thread (board C of slice 3) from the hand to the chest, carrying three cue colours at once, olive, green and grey: the three conditions riding one thread. The only thread on a Dark board with three colours.",
      "the land: three clots at once on the chest, fanned, Disease left, Poison middle, Weakness right, each shedding its own motes. 400 ms. 12.6 s each at rank 12 (3..12.6).",
      "worn: the renderer's three cues on one body (olive spiral, green bubbles, the grey blob over the weapon hand) with the Bleeding that let them in, -4 pips (the degeneration cap). The foe beside with no condition gets nothing: the smoke falls off the hand.",
    ],
  });
}
// 10 Deathly Swarm --------------------------------------------------------------------
{
  const rnd = prng(410);
  const T = /** @type {Pt} */ ([150, 100]),
    S1 = /** @type {Pt} */ ([205, 150]),
    S2 = /** @type {Pt} */ ([200, 60]),
    far = /** @type {Pt} */ ([30, 60]),
    Cc = /** @type {Pt} */ ([36, 170]);
  rows.push({
    name: "Deathly Swarm: 10 energy, 2 s, 6 s recharge; a projectile, 78 cold to the foe and to two more within 109 u",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.45), plain(FOE), plain(F2)],
        air: castAt(CASTER, rnd, FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE), plain(F2)],
        air: K.coldMotes(K.D.hand(CASTER, FOE), K.chest(FOE), 0.5, rnd),
      }),
      scene({
        Z: 1,
        actors: [
          plain(Cc, C.friend),
          plain(T, C.foe, 0.6),
          plain(S1, C.foe, 0.6),
          plain(S2, C.foe, 0.6),
          plain(far, C.foe, 0.8),
        ],
        air:
          K1.rimeStar(T) +
          K1.splash(T, [S1, S2], 1) +
          num(T, "78", DMG, 1) +
          num(S1, "78", DMG, 1) +
          num(S2, "78", DMG, 1) +
          rangeRing(T, 109, "109"),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain([FOE[0] + 30, FOE[1] + 24], C.foe)],
        air:
          K.coldMotes(K.D.hand(CASTER, FOE), K.chest(FOE), 1.05, rnd, 7, 0.6) +
          K.motionGhost(FOE, C.foe, 0.5) +
          text(80, 200, "stepped aside: the cloud flies on", 10, C.inkDim),
      }),
    ],
    captions: [
      "cast: 2 s, 10 energy, 6 s recharge, smoke toward the foe. The long cast is the window: the swarm is a projectile and the foe can step out of its line.",
      "in flight: the cold motes, seven pale beads in a loose cloud over a deep three-disc trail, from the hand to the foe's chest at 420 u/s. The one Death projectile; the renderer flies it as it flies an arrow.",
      "the land, at game zoom: the rime star on the struck foe and the splash, three beads strung from its chest to each of two more foes within 109 u (dashed), landing as a smaller star on each. 78 cold (30..78) three times, three floats. The foe past 109 is untouched.",
      "the dodge: the foe stepped aside during the flight (the rot board's motion ghost where it was) and the cloud flies on and thins past the spot. A missed projectile: no star, no floats, no splash. Reduced motion plays the cloud as a pale line.",
    ],
  });
}
// 11 Discord (elite) ------------------------------------------------------------------
{
  const rnd = prng(411);
  rows.push({
    name: "Discord (elite): 5 energy, 2 s, 2 s recharge; 94 damage if the foe has a condition and a hex or an enchantment",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.5), hexed(FOE)],
        air: castAt(CASTER, rnd, FOE) + K.poisonCue(FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, C.foe, 0.7)],
        air: K.discord(FOE, CUE.poison, 0.4, rnd) + K.poisonCue(FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, C.foe, 0.4)],
        air: K.discord(FOE, CUE.poison, 1, rnd) + K.poisonCue(FOE) + num(FOE, "94", DMG),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, C.foe, 0.7),
          { ...plain(F3, C.foe, 0.7), enchanted: true },
        ],
        air:
          K.darkSmoke(K.D.hand(CASTER, FOE), 3, CASTER[1] + BODY * S, rnd, 0.4, false, 0.5) +
          K.bleedCue(F3, rnd) +
          text(120, 205, "hex alone: nothing", 10, C.inkDim),
      }),
    ],
    captions: [
      "cast: 2 s, 5 energy, 2 s recharge, smoke toward a foe who is Poisoned and hexed (the renderer's cue, pool, leech and halo). Both tests are read at the hit: a condition AND a hex or an enchantment, the PvP wording.",
      "the discord opening: two half rings round the chest, the hex's violet on the left and the condition's cue colour on the right (Poison's green here), sliding out of phase, a white split growing between them. 200 ms.",
      "the hit: the halves a full step apart, the split wide, a small body burst at its centre: 94 damage at rank 12 (30..94), no element, the biggest single Death float. The right half takes the colour of whichever condition the renderer finds first on the body.",
      "the test failed: the left foe hexed but with no condition, the smoke falls off the hand and nothing plays. The right foe, enchanted (the brass ring) and Bleeding, would pass: Discord takes an enchantment in place of the hex. 2 s recharge: it is cast again at once.",
    ],
  });
}
// 12 Tainted Flesh (elite) ------------------------------------------------------------
{
  const rnd = prng(412);
  const Cc = /** @type {Pt} */ ([125, 120]);
  const allies = /** @type {Pt[]} */ ([
    [70, 150],
    [185, 90],
    [160, 170],
  ]);
  rows.push({
    name: "Tainted Flesh (elite): 5 energy, 1 s, no recharge, 39 s; allies within 109 u cannot catch Disease, and melee attackers catch it (12.6 s)",
    beats: [
      scene({
        Z: 1,
        actors: [
          wear(
            { ...plain(Cc, C.friend), enchanted: true, elite: true, cast: 0.95 },
            over(K1.taint(Cc, 0.5)),
          ),
          ...allies.map((p) =>
            wear({ ...plain(p, C.friend), enchanted: true }, over(K1.taint(p, 0.5))),
          ),
          plain([230, 30], C.friend),
          plain([40, 40], C.foe),
        ],
        air: castAt(Cc, rnd, undefined, 1) + rangeRing(Cc, 109, "109"),
      }),
      scene({
        actors: [
          wear({ ...plain(ALLY, C.friend), enchanted: true }, over(K.taint(ALLY))),
          plain(FOE),
        ],
        air: limitRing(ALLY),
      }),
      scene({
        actors: [
          wear({ ...plain(ALLY, C.friend, 0.7), enchanted: true }, over(K.taint(ALLY))),
          plain(TOUCH, C.foe),
        ],
        air: K.hit(ALLY) + K.diseaseRun(ALLY, TOUCH, rnd, 0.9) + K.landing(TOUCH, CUE.disease, 0.6),
      }),
      scene({
        actors: [
          wear({ ...plain(ALLY, C.friend), enchanted: true }, over(K.taint(ALLY))),
          plain(FOE, C.foe, 0.6),
        ],
        air:
          K.diseaseCue(FOE) +
          K.diseaseRun(FOE, ALLY, rnd, 0.6) +
          K.clot(K.chest(ALLY), CUE.disease, 0.3, 0.5) +
          rangeRing(FOE, 40 * S, "40") +
          text(40, 205, "immune: the run stops", 10, C.inkDim),
      }),
    ],
    captions: [
      "cast, at game zoom: a 1 s self cast, smoke curling down off the hand, and every ally within 109 u (dashed), the caster too, gains it: the taint growing on each from the middle out. The ally past 109 and the foe get nothing. 5 energy, no recharge, 39 s (20..39).",
      "worn: the taint, an olive crescent inside the lower rim from eight o'clock to four, deep-edged, a thin lit line of the disease cue along its inside: the disease held in the skin and going no further. Inside r+6; the brass ring is the renderer's.",
      "the beat: a foe's melee attack hits the bearer (the white pin), and the run leaves the bearer along the ground for the attacker and clings there as Disease's clot: 12.6 s (3..12.6). Only a melee hit: a shot, a miss or a spell wakes nothing.",
      "immune: a diseased foe within 40 u (dashed) whose run reaches the bearer and stops: the clot thins at the taint and never collapses, no cue, no pips. `immuneTo: disease` refuses the spread and Rotting Flesh alike; the board shows the refusal as a run with no end.",
    ],
  });
}
// 13 Vile Miasma ----------------------------------------------------------------------
{
  const rnd = prng(413);
  rows.push({
    name: "Vile Miasma: 10 energy, 1 s, 15 s recharge; 54 cold, and if the foe has a condition a 10 s hex of -4 pips",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), plain(FOE)],
        air: castAt(CASTER, rnd, FOE) + K.bleedCue(FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.65)],
        air: K.rimeStar(FOE) + num(FOE, "54", DMG) + K.bleedCue(FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, C.foe, 0.55, S, over(K.miasma(FOE)))],
        air: K.pips(FOE, 4) + K.bleedCue(FOE, rnd) + limitRing(FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.65)],
        air:
          K.rimeStar(FOE) +
          num(FOE, "54", DMG) +
          text(80, 200, "no condition: the star alone, no hex", 10, C.inkDim),
      }),
    ],
    captions: [
      "cast: 1 s, 10 energy, 15 s recharge, smoke toward a Bleeding foe. The condition test is read at the hit; a condition that ends during the cast loses the hex.",
      "the hit: the rime star and 54 cold (10..54) land whatever the test says. The hex, if any, comes after the star.",
      "worn: the renderer's pool, leech and halo, and over the pool the miasma, three flat olive-grey wisps lit on top with the disease cue's olive, drifting. -4 pips (1..4.2) for a flat 10 s, the one Death hex of fixed length. Low: the knuckle (board B) shows through.",
      "the test failed: a foe with no condition takes the star and the float and no hex: no pool, no miasma, no pips. The catalog applies no hex at all, so there is nothing for the renderer to draw; the wiki's wording is the same.",
    ],
  });
}
// 14 Rising Bile ----------------------------------------------------------------------
{
  const rnd = prng(414);
  const Cc = /** @type {Pt} */ ([125, 118]);
  const near = /** @type {Pt[]} */ ([
    [70, 150],
    [190, 80],
    [175, 170],
  ]);
  rows.push({
    name: "Rising Bile: 10 energy, 1 s, 20 s recharge; a 20 s hex, and when it ends the foe and every foe within 109 u take 5 per second it was held",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), plain(FOE)],
        air: castAt(CASTER, rnd, FOE),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, C.foe, 0.8, S, over(K.gorge(FOE, 0.2)))],
        air: limitRing(FOE) + text(150, 200, "4 s held", 10, C.inkDim),
      }),
      scene({
        actors: [
          casting(CASTER, C.friend, 0.9),
          hexed(FOE, C.foe, 0.8, S, over(K.gorge(FOE, 0.7))),
        ],
        air:
          castAt(CASTER, rnd, FOE) +
          text(60, 200, "14 s held; a second cast slides off", 10, C.inkDim),
      }),
      scene({
        Z: 1,
        actors: [
          plain([30, 170], C.friend),
          plain(Cc, C.foe, 0.4),
          ...near.map((p) => plain(p, C.foe, 0.6)),
          plain([235, 30], C.foe),
        ],
        air:
          K1.ring([Cc[0], Cc[1] + 14 * 0.62], 100, 60, K1.BILE, 3.6, 0.9) +
          K1.ring([Cc[0], Cc[1] + 14 * 0.62], 90, 54, DARK.green, 1.2, 0.6) +
          K1.burst(Cc, 7, rnd, 0.7) +
          K1.gorge(Cc, 1, 0.6) +
          num(Cc, "100", DMG, 1) +
          near.map((p) => num(p, "100", DMG, 1)).join("") +
          rangeRing(Cc, 109, "109"),
      }),
    ],
    captions: [
      "cast: 1 s, 10 energy, 20 s recharge, smoke toward the foe. A hex that pays at its end, not its start: nothing lands on the body but the renderer's pool, leech and halo.",
      "worn at 4 s: the gorge, a bile band up the left flank from the pool, lit along its top with the rot's green. It climbs 1/20 of the body's height per second held: the one worn mark on a Dark body that grows with time instead of fading. Inside r+6.",
      "worn at 14 s: the gorge near the throat with its bubbles. The hex ignores reapplication: a second cast's smoke slides off the body and resets nothing; the gorge keeps climbing from where it was. Removing the hex early ends it early, and pays for the seconds held.",
      "the end, at game zoom: the band bursts, a bile ring out to 109 u (dashed) round the bearer with a body burst at its centre, and the bearer and every foe inside take 5 per whole second held (1..5): 100 after 20 s, one float each. The foe past 109 is spared.",
    ],
  });
}
// 15 Withering Aura -------------------------------------------------------------------
{
  const rnd = prng(415);
  rows.push({
    name: "Withering Aura: 5 energy, 1 s, 3 s recharge, 17 s; the ally's melee hits apply Weakness for 17 s at the caster's rank",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), plain(ALLY, C.friend), plain(FOE)],
        air: castAt(CASTER, rnd, ALLY),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear({ ...plain(ALLY, C.friend), enchanted: true }, over(K.cuff(ALLY))),
          plain(FOE),
        ],
        air: limitRing(ALLY),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear({ ...plain(TOUCH, C.friend), enchanted: true }, over(K.cuff(TOUCH, 1, 1))),
          plain(FOE, C.foe, 0.7),
        ],
        air: K.hit(FOE) + K.clot(K.wrist(FOE), CUE.weak, 0.9),
      }),
      scene({
        Z: 1.9,
        actors: [
          wear({ ...plain([70, 120], C.friend), enchanted: true }, over(K19.cuff([70, 120]))),
          plain([180, 120], C.foe, 0.7),
        ],
        air:
          K19.weakCue([180, 120]) +
          text(44, 200, "the cuff", 10, C.inkDim) +
          text(130, 200, "the weak cue", 10, C.inkDim),
      }),
    ],
    captions: [
      "cast: 1 s, 5 energy, 3 s recharge, smoke toward an ally. An enchantment on another body: the ally wears it, the caster's rank sets what it does. 17 s (5..17).",
      "worn: the cuff, a grey smoke ring round the weapon wrist, deep-edged, three flakes of the weak cue's grey hanging off it: the withering carried in the hand that strikes. Inside r+6 on the one place no other Dark mark uses, the right wrist. The brass ring is the renderer's.",
      "the beat: the ally's melee attack lands (the white pin on the foe), the cuff's flakes fall, and Weakness's clot lands on the foe's weapon wrist, 17 s at the caster's rank whatever the ally's own. Only a melee hit: a bow or a spell wakes nothing.",
      "1.9x, reads apart: the cuff on the bearer's wrist (a ring, flakes hanging) against the renderer's weak cue on the struck foe (a dull grey blob over the weapon hand, flakes falling). Same grey, same hand: the giver wears the ring, the taker the blob.",
    ],
  });
}

// ---- the board ----------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["cast / the hit", "the test / the spread", "worn / the beat", "end / failed / 1.9x"];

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

/** The kit on a floor at game zoom: a star and echo, a disease run, a pox bearer, a hexed body with miasma and gorge, a cuffed ally, a taint. */
const kitOn = (/** @type {Rnd} */ rnd, rim = true) => {
  K1.rimOn.value = rim;
  const a = /** @type {Pt} */ ([40, 150]),
    b = /** @type {Pt} */ ([110, 70]),
    c = /** @type {Pt} */ ([150, 110]),
    d = /** @type {Pt} */ ([205, 70]),
    e = /** @type {Pt} */ ([215, 160]),
    g = /** @type {Pt} */ ([90, 175]);
  const s = scene({
    Z: 1,
    actors: [
      wear({ ...plain(a, C.friend), enchanted: true, elite: true }, over(K1.pox(a))),
      plain(b, C.foe, 0.6),
      hexed(c, C.foe, 0.55, 1, over(K1.miasma(c)), over(K1.gorge(c, 0.6))),
      plain(d, C.foe, 0.7),
      wear({ ...plain(e, C.friend), enchanted: true }, over(K1.cuff(e))),
      wear({ ...plain(g, C.friend), enchanted: true }, over(K1.taint(g))),
    ],
    air:
      K1.rimeStar(b) +
      K1.echo(b) +
      K1.diseaseRun(c, d, rnd, 0.8) +
      K1.diseaseCue(c) +
      K1.coldMotes(a, b, 0.5, rnd, 6, 0.8),
  });
  K1.rimOn.value = true;
  return s;
};

/** The three stars at 1.9x: the rime star, the echo, the body burst. */
const starsClose = (/** @type {Rnd} */ rnd) => {
  const a = /** @type {Pt} */ ([50, 110]),
    b = /** @type {Pt} */ ([130, 110]),
    c = /** @type {Pt} */ ([210, 110]);
  return (
    scene({
      Z: 1.9,
      actors: [plain(a, C.foe, 0.6), plain(b, C.foe, 0.6), plain(c, C.foe, 0.6)],
      air:
        K19.rimeStar(a) +
        K19.echo(b, 1) +
        K19.rimeStar(b, 1, 0.6) +
        K19.burst(K19.chest(c), 1.9 * 7, rnd, 0.9),
    }) +
    text(28, 196, "rime star", 10, C.inkDim) +
    text(108, 196, "with echo", 10, C.inkDim) +
    text(180, 196, "body burst", 10, C.inkDim)
  );
};

/** The five worn marks at 1.9x on two bodies. */
const marksClose = () => {
  const a = /** @type {Pt} */ ([70, 110]),
    b = /** @type {Pt} */ ([185, 110]);
  return (
    scene({
      Z: 1.9,
      actors: [
        wear(
          { ...plain(a, C.friend), enchanted: true },
          over(K19.pox(a)),
          over(K19.taint(a)),
          over(K19.cuff(a)),
        ),
        hexed(b, C.foe, 0.6, 1.9, over(K19.miasma(b)), over(K19.gorge(b, 0.6))),
      ],
      air: limitRing(a, 1.9) + limitRing(b, 1.9),
    }) +
    text(22, 200, "pox, taint, cuff", 10, C.inkDim) +
    text(146, 200, "miasma, gorge", 10, C.inkDim)
  );
};

/** The three threads at 1.9x: the taste, the corpse feed, the plague thread. */
const threadsClose = (/** @type {Rnd} */ rnd) => {
  const c = /** @type {Pt} */ ([125, 190]);
  const a = /** @type {Pt} */ ([40, 90]),
    b = /** @type {Pt} */ ([125, 70]),
    d = /** @type {Pt} */ ([210, 90]);
  return (
    scene({
      Z: 1.9,
      actors: [
        plain(c, C.friend, 0.6),
        plain(a, C.foe, 0.5),
        { ...plain(b, C.foe), down: true, spent: true },
        plain(d, C.foe),
      ],
      air:
        K19.taste(a, c, rnd, 1, 0.9) +
        K19.corpseFeed(b, c, rnd, { k: 0.8 }) +
        K19.plagueThread(
          K19.D.hand(c, d),
          K19.chest(d),
          [CUE.disease, CUE.poison, CUE.weak],
          0.5,
          1,
        ),
    }) +
    text(14, 200, "the taste", 10, C.inkDim) +
    text(88, 30, "the corpse feed", 10, C.inkDim) +
    text(170, 200, "the plague", 10, C.inkDim)
  );
};

/** A 4v4 at game zoom on Training Ground with the kit in play. */
const crowd = (/** @type {Rnd} */ rnd) => {
  const friends = /** @type {Pt[]} */ ([
    [36, 150],
    [62, 196],
    [90, 120],
    [60, 90],
  ]);
  const foes = /** @type {Pt[]} */ ([
    [175, 90],
    [205, 140],
    [160, 165],
    [225, 70],
  ]);
  return scene({
    Z: 1,
    actors: [
      wear(
        { ...plain(friends[0], C.friend), enchanted: true, elite: true },
        over(K1.pox(friends[0])),
      ),
      wear({ ...plain(friends[1], C.friend), enchanted: true }, over(K1.taint(friends[1]))),
      wear({ ...plain(friends[2], C.friend), enchanted: true }, over(K1.cuff(friends[2]))),
      plain(friends[3], C.friend, 0.7),
      hexed(foes[0], C.foe, 0.5, 1, over(K1.miasma(foes[0]))),
      hexed(foes[1], C.foe, 0.7, 1, over(K1.gorge(foes[1], 0.45))),
      plain(foes[2], C.foe, 0.6),
      plain(foes[3], C.foe, 0.8),
    ],
    air:
      K1.rimeStar(foes[2]) +
      K1.echo(foes[2]) +
      K1.diseaseCue(foes[0]) +
      K1.diseaseRun(foes[0], foes[3], rnd, 0.7) +
      K1.poisonCue(foes[1]) +
      K1.coldMotes(friends[3], foes[3], 0.6, rnd, 6, 0.9) +
      num(foes[2], "41", DMG, 1),
  });
};

/** The hex stack at 2.4x: Vile Miasma and Rising Bile on one body with the renderer's halo, leech and pool. */
const hexStack = () => {
  const b = /** @type {Pt} */ ([125, 132]);
  return scene({
    Z: 2.4,
    actors: [hexed(b, C.foe, 0.5, 2.4, over(K2.miasma(b)), over(K2.gorge(b, 0.75)))],
    air: limitRing(b, 2.4) + K2.pips(b, 4),
  });
};

/** The enchantment stack at 2.4x: Contagion, Tainted Flesh and Withering Aura on one body. */
const enchStack = () => {
  const b = /** @type {Pt} */ ([125, 128]);
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(b, C.friend), enchanted: true, elite: true },
        over(K2.pox(b)),
        over(K2.taint(b)),
        over(K2.cuff(b)),
      ),
    ],
    air: limitRing(b, 2.4),
  });
};

{
  const rnd = prng(490);
  extraRow(
    rows.length,
    "The kit on the floors: the study's, wet sand, the Heavenly floor, and Training Ground with the lit rim",
    [
      [
        kitOn(rnd),
        "the study's floor at game zoom: a star and echo, the cold motes in flight, a disease run between adjacent foes, the pox, the taint, the cuff, a hexed body with miasma and gorge.",
        STUDY,
      ],
      [
        kitOn(rnd),
        "wet sand: the deep smoke and the olive marks hold against the pale warm floor; the pale spines and the beads read as the brightest thing on the body.",
        WET_SAND,
      ],
      [
        kitOn(rnd),
        "the Heavenly floor, the palest in the game: the miasma's olive grey and the run's smoke keep their deep edges, so neither sinks into the floor.",
        HEAVENLY,
      ],
      [
        kitOn(rnd, true),
        "Training Ground with the lit rim (board C of slice 3, QA #5343): ground smoke and the miasma get the rim's lit edge on dark floors; the star's white tips need none.",
        TRAIN,
      ],
    ],
  );
  extraRow(
    rows.length + 1,
    "Reads apart: the three stars, the five worn marks, the three threads, and a 4v4 at game zoom",
    [
      [
        starsClose(rnd),
        "1.9x, the stars: the rime star (straight pale spines, white tips, a still blot), the star with its echo behind (Deathly Chill), the body burst (jagged, tumbling, a Blood or Curses strike). Cold is the straight one.",
        STUDY,
      ],
      [
        marksClose(),
        "1.9x, the marks: pox on the shoulders, taint inside the lower rim, cuff on the weapon wrist, all three on one enchanted body; miasma over the pool and the gorge up the flank on one hexed body. Nothing shares a place.",
        STUDY,
      ],
      [
        threadsClose(rnd),
        "1.9x, the threads: the taste from a standing foe's belly with no droplet at its start (Taste of Pain), the corpse feed from a fallen body (Soul Feast), the plague thread from the hand carrying three cues (Virulence). Told apart by their start.",
        STUDY,
      ],
      [
        crowd(rnd),
        "4v4 at game zoom on Training Ground: a Deathly Chill landing with its echo, a diseased foe infecting a neighbour, a miasma and a gorge on two hexed foes, a pox bearer, a tainted ally, a cuffed ally, a swarm in flight. Every mark still tells which skill.",
        TRAIN,
      ],
    ],
  );
}
{
  const reduced = scene({
    actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.6), plain(F2, C.foe, 0.8)],
    air:
      K.rimeStar(FOE, 1, 0.9) +
      line([K.D.hand(CASTER, FOE), K.chest(FOE)], K.PALE, 1.4 * S, 0.7) +
      line([K.chest(FOE), K.chest(F2)], CUE.disease, 1.2 * S, 0.7) +
      K.diseaseCue(FOE),
  });
  const cannot = scene({
    Z: 1.9,
    actors: [plain([70, 120], C.foe, 0.6), creature([180, 110], "horror", C.foe, 0.9)],
    air:
      K19.diseaseCue([70, 120]) +
      K19.pips([70, 120], 4) +
      rangeRing([70, 120], 40 * 1.9, "40") +
      text(130, 200, "no run leaves", 10, C.inkDim),
  });
  extraRow(rows.length + 2, "The two stacks, reduced motion, and the body that cannot catch it", [
    [
      hexStack(),
      "2.4x, the hex stack: Vile Miasma and Rising Bile on one body with the renderer's halo, leech and pool. The miasma lies over the pool, the gorge climbs the left flank; the knuckle (board B) would sit behind the heels under both. Three hexes, three places.",
      STUDY,
    ],
    [
      enchStack(),
      "2.4x, the enchantment stack: Contagion's pox on the shoulders, Tainted Flesh's taint inside the lower rim, Withering Aura's cuff on the wrist, on one body with the brass ring and the elite's gold. Board B's sheath and beads sit on the ring, outside.",
      STUDY,
    ],
    [
      reduced,
      "reduced motion: the star at full spines with no grow and no flake, the swarm a pale line from hand to chest held 300 ms, the run an olive line between the bodies, the clots their final blot. Nothing drifts, swells or tumbles; every mark is still its shape.",
      STUDY,
    ],
    [
      cannot,
      "1.9x, the body that cannot catch it: a diseased foe (the cue, -4 pips) with a minion of its own team within 40 u: no run leaves toward it, ever (FLESHY_ONLY). Same for a ghost, and for a tainted ally. A player who sees a run knows the target is flesh.",
      STUDY,
    ],
  ]);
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
    "Dark (Death Magic), the chill and the disease: Necromancer slice 4, board C of three, of #5273 · 1.4 px/unit · caster left (friend), foe right · 109 u panels at 1",
    13,
  ) +
  text(
    LEFT,
    38,
    "cold is smoke that stiffens into the rime star; a chill's test is told by the clot that lands after it; disease walks between bodies of a kind; the hex pays at its end",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `smoke ${DARK.smoke} · deep ${DARK.deep} · rim ${DARK.rim} · pale ${K.PALE} spines, beads · white ${CUE.crack} tips · bile ${K.BILE} gorge, taint, bruise · miasma ${K.MIASMA}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `cues are the renderer's (body-conditions.ts): disease ${CUE.disease} · poison ${CUE.poison} · weak ${CUE.weak} · bleed ${CUE.bleed} · hex violet ${VIOLET} · plates, bars, halo, leech, pool and ring are the renderer's`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u · spell 420 u · touch 40 u · adjacent 40 u · the area 109 u · star 150 ms, echo +100 ms, clots 400 ms, threads and runs 300 ms · swarm 420 u/s",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-dark-chill-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
