// Study board for #5965: the Assassin's Deadly Arts, board G, the hexes that
// do not shadow step when cast. It sits on board E
// (`5273-steel-crit-wards-study.mjs`), whose seep on Seeping Wound's foe is
// the shape the other eleven share, and on board F
// (`5273-steel-thrown-study.mjs`), whose blade, brow and smear the payoffs
// take. Through `steel-hex-vocab.mjs` it adds the stain (the worn mark, one
// shape with twelve kinds), its beats, four payoffs, the arrival of a step
// and Siphon Speed's haste on her. Row 0 is the family language, rows 1-9
// the eleven, then the reads apart, the stack, the floors and reduced motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/assassin.ts and statuses/assassin.ts:
//
//   skill                     cost  cast    recharge  rank 12
//   Shroud of Silence (E)     10e   0.75 s  30 s      touch; 5 s, no spells; her own spells disabled 15 s
//   Assassin's Promise (E)    5e    0.75 s  45 s      13 s; the foe dies: 17 Energy and every skill recharged
//   Augury of Death           5e    1 s     20 s      29 s; below 50% Health: Deep Wound 17 s, she steps to it
//   Scorpion Wire             5e    1 s     10 s      17.6 s; far enough apart: she steps to it, knocked down
//   Enduring Toxin            5e    0.25 s  10 s      5 s, -4 pips; renewed 5 s while it moves
//   Shameful Fear             10e   1 s     10 s      10 s, 10% faster; 17 damage a second while it moves
//   Siphon Speed              5e    1 s     30 s      13 s, 33% slower; she moves 33% faster
//   Siphon Strength (E)       10e   1 s     10 s      17 s, -41 attack damage; she has +50% crit on it
//   Mark of Insecurity (E)    5e    1 s     10 s      21 s, -4.2 pips; enchantments and stances end 52% faster
//   Expose Defenses           5e    1 s     25 s      9 s; it cannot block her attacks
//   Mark of Death             10e   0.25 s  20 s      8.8 s; healing halved

import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";

import { arcaneStatusVocab } from "./arcane-status-vocab.mjs";
import { darkStatusVocab } from "./dark-status-vocab.mjs";
import { C, body, f, panel, render, text, wrapCaption } from "./skill-signature-study-lib.mjs";
import { CRIT_WARDS } from "./steel-crit-ward-vocab.mjs";
import { HEX_KIND, STEEL_HEXES, hexesOf, steelHexVocab } from "./steel-hex-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof steelHexVocab>} Vocab */
/** @typedef {import("./steel-hex-vocab.mjs").HexId} HexId */
/** @typedef {Parameters<Vocab["stains"]>[2]} Beats */

const S = 2;
const PW = 250;
const PH = 220;
const G = steelHexVocab(S);
const G26 = steelHexVocab(2.6); // the close-ups
const G1 = steelHexVocab(1); // game zoom
const { BODY, STEEL, SHADOW, TRAIN, HALL, WET_SAND, HEAVENLY } = G;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_ENERGY = "#79c0ff";
const FLOAT_DAMAGE = "#ff7b72";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------
/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, ring?: boolean,
 *   hexed?: boolean, down?: boolean, bar?: boolean, health?: number }} Actor
 */
/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under it,
 * the body or the lying pose, the enchantment ring, the marks over it, the
 * bar, the hex halo. @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelHexVocab(Z);
  const { x, y } = o;
  let s = o.under ?? "";
  s += o.down ? V.fallen([x, y], o.team) : body(x, y, Z, o.team, BODY);
  if (o.ring) s += V.enchantRing([x, y]);
  s += o.over ?? "";
  if (o.bar ?? true) {
    const top = y - (BODY + 12) * Z;
    const w = 34 * Z;
    const box = (/** @type {number} */ k, /** @type {string} */ fill) =>
      `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * k)}" height="${f(4 * Z)}" fill="${fill}"/>`;
    s += box(1, BAR_BG) + box(o.health ?? 0.85, BAR_FILL);
  }
  if (o.hexed) s += V.hexHalo([x, y]);
  return s;
};
/** A panel scene: ground art, bodies back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) =>
  (o.ground ?? "") +
  [...o.actors]
    .sort((p, q) => p.y - q.y)
    .map((a) => figure(a, o.Z ?? S))
    .join("") +
  (o.air ?? "");

// ---- positions ---------------------------------------------------------------------
// A melee pair 39 u apart, the foe a little higher, as A's to F's boards; or she far off.
const ME = /** @type {Pt} */ ([66, 146]);
const FOE = /** @type {Pt} */ ([142, 128]);
const AFAR = /** @type {Pt} */ ([42, 162]);
const TARGET = /** @type {Pt} */ ([190, 96]);

/** The Assassin at `c` facing `t`, a dagger in each hand. @param {Pt} c @param {Pt} t @param {Partial<Actor>} [more] */
const her = (c, t, more = {}, V = G) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ...more,
    over: V.dagger(c, t, "main") + V.dagger(c, t, "off") + (more.over ?? ""),
  });
/**
 * A foe at `t` wearing `worn`, the halo over it while any is a hex, `beats`
 * on its stains. @param {Pt} t @param {readonly string[]} worn @param {Beats} [beats] @param {Partial<Actor>} [more]
 */
const foe = (t, worn = [], beats = {}, more = {}, V = G) =>
  /** @type {Actor} */ ({
    x: t[0],
    y: t[1],
    team: C.foe,
    health: 0.8,
    hexed: hexesOf(worn).length > 0,
    ...more,
    over: V.stains(t, worn, beats) + (more.over ?? ""),
  });
/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - (BODY + 24) * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;
/** The renderer's cast bar under a body, `k` full. @param {Pt} c @param {number} k */
const castBar = (c, k) =>
  [
    [1, BAR_BG],
    [k, CAST],
  ]
    .map(
      ([w, fill]) =>
        `<rect x="${f(c[0] - 15 * S)}" y="${f(c[1] + (BODY + 6) * S)}" width="${f(30 * S * Number(w))}" height="${f(3 * S)}" fill="${String(fill)}"/>`,
    )
    .join("");
/** The way a body walks: three motion strokes behind its feet. @param {Pt} c @param {Pt} d */
const walking = (c, d, V = G) =>
  [-5, 0, 5]
    .map((off) => {
      const heel = V.add(V.add(c, d, -V.u(BODY + 2)), V.rot(d, Math.PI / 2), V.u(off));
      const far = V.add(heel, d, -V.u(off === 0 ? 9 : 6));
      return `<path d="M${f(heel[0])} ${f(heel[1])} L${f(far[0])} ${f(far[1])}" stroke="#e6e6e6" stroke-width="${f(V.u(0.7))}" stroke-opacity="0.45"/>`;
    })
    .join("");
/** Centred text clamped inside the panel. */
const ctext = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {string} */ s,
  size = 8,
) => {
  const hw = (s.length * size * 0.55) / 2;
  const cx = Math.max(5 + hw, Math.min(PW - 5 - hw, x));
  return `<text x="${f(cx)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${f(size)}" fill="${C.inkDim}" text-anchor="middle">${s}</text>`;
};

/** Short names for the labels under small bodies. */
const SHORT = /** @type {Record<HexId, string>} */ ({
  "shroud-of-silence": "silence",
  "assassins-promise": "promise",
  "seeping-wound": "seeping (E)",
  "mark-of-insecurity": "insecurity",
  "siphon-strength": "strength",
  "scorpion-wire": "wire",
  "augury-of-death": "augury",
  "enduring-toxin": "toxin",
  "shameful-fear": "fear",
  "mark-of-death": "mark of death",
  "expose-defenses": "expose",
  "siphon-speed": "speed",
});

// ---- panel shapes -------------------------------------------------------------------------
/** The foe alone at 5x, only its lower right rim in view: what is on the stroke. @param {readonly HexId[]} ids */
const strokesUpClose = (ids) => {
  const Z = 5;
  const V = steelHexVocab(Z);
  return ids
    .map((id, i) => {
      const x = 34 + (i % 3) * 78;
      const y = 40 + Math.floor(i / 3) * 104;
      const P = /** @type {{ p: Pt, t: Pt, n: Pt }} */ ({ p: [x, y], t: [1, 0], n: [0, 1] });
      return (
        V.stain(P, HEX_KIND[id].kind, { elite: HEX_KIND[id].elite, conditioned: true }) +
        ctext(x, y + 42, SHORT[id], 9)
      );
    })
    .join("");
};
/** Foes side by side at `Z`, each wearing its own, labelled. @param {Array<{ worn: readonly string[], beats?: Beats, label: string, more?: Partial<Actor> }>} them */
const sideBySide = (them, Z = 1.6, y = 110) => {
  const V = steelHexVocab(Z);
  const gap = PW / them.length;
  const place = (/** @type {number} */ i) => /** @type {Pt} */ ([gap * (i + 0.5), y]);
  return scene({
    Z,
    actors: them.map((e, i) => foe(place(i), e.worn, e.beats, { bar: false, ...e.more }, V)),
    air: them.map((e, i) => ctext(place(i)[0], y + 36 * Z, e.label)).join(""),
  });
};
/** Three hexed foes at game zoom, bars on. @param {Array<{ worn: readonly string[], beats?: Beats, label: string, more?: Partial<Actor>, air?: (t: Pt) => string }>} three */
const zoomRow = (three) => {
  const place = (/** @type {number} */ i) => /** @type {Pt} */ ([44 + i * 81, 104]);
  return scene({
    Z: 1,
    actors: three.map((e, i) => foe(place(i), e.worn, e.beats, e.more, G1)),
    air: three
      .map((e, i) => (e.air ? e.air(place(i)) : "") + ctext(place(i)[0], 150, e.label))
      .join(""),
  });
};
/** The foe alone at 2.6x. @param {readonly string[]} worn @param {Beats} [beats] @param {Partial<Actor>} [more] */
const closeUp = (worn, beats = {}, more = {}, air = "") => {
  const t = /** @type {Pt} */ ([125, 112]);
  return scene({ Z: 2.6, actors: [foe(t, worn, beats, { bar: false, ...more }, G26)], air });
};
/** She far off and the hexed foe, as a spell from range lands. @param {readonly string[]} worn @param {Beats} [beats] @param {{ me?: Partial<Actor>, them?: Partial<Actor>, ground?: string, air?: string }} [o] */
const fromAfar = (worn, beats = {}, o = {}) =>
  scene({
    ground: o.ground,
    actors: [her(AFAR, TARGET, o.me), foe(TARGET, worn, beats, o.them)],
    air: o.air,
  });
/** The melee pair. @param {readonly string[]} worn @param {Beats} [beats] @param {{ me?: Partial<Actor>, them?: Partial<Actor>, ground?: string, air?: string }} [o] */
const pair = (worn, beats = {}, o = {}) =>
  scene({
    ground: o.ground,
    actors: [her(ME, FOE, o.me), foe(FOE, worn, beats, o.them)],
    air: o.air,
  });

// ---- the band measurements ------------------------------------------------------------
// As board E: no frame names a neighbour, so nothing slides. Over 360 bearings
// with one neighbour at 39 u, on how many its bar band covers each place.
/** @param {{ p: Pt, t: Pt, n: Pt }} P */
const coveredOf = (P) => {
  let covered = 0;
  for (let d = 0; d < 360; d++) {
    const a = (d / 180) * Math.PI;
    if (G.honeCovered(P, [[ME[0] + Math.cos(a) * 39 * S, ME[1] + Math.sin(a) * 39 * S]])) covered++;
  }
  return covered;
};
for (const i of [0, 1, 2])
  console.log(
    `place ${String(i + 1)}: right row covered on ${String(coveredOf(G.honePlace(ME, i)))} of 360 bearings at 39 u, left row on ${String(coveredOf(G.leftPlace(ME, i)))}; own bar covers it: right ${String(G.honeCovered(G.honePlace(ME, i), [ME]))}, left ${String(G.honeCovered(G.leftPlace(ME, i), [ME]))}`,
  );

// ---- the rows ------------------------------------------------------------------------
const SILENCE = /** @type {const} */ (["shroud-of-silence"]);
const PROMISE = /** @type {const} */ (["assassins-promise"]);
const AUGURY = /** @type {const} */ (["augury-of-death"]);
const WIRE = /** @type {const} */ (["scorpion-wire"]);
const TOXIN = /** @type {const} */ (["enduring-toxin"]);
const FEAR = /** @type {const} */ (["shameful-fear"]);
const SPEED = /** @type {const} */ (["siphon-speed"]);
const STRENGTH = /** @type {const} */ (["siphon-strength"]);
const INSECURITY = /** @type {const} */ (["mark-of-insecurity"]);
const EXPOSE = /** @type {const} */ (["expose-defenses"]);
const MARK = /** @type {const} */ (["mark-of-death"]);
const FOUR = [...EXPOSE, ...STRENGTH, ...MARK, ...AUGURY];
const EAST = /** @type {Pt} */ ([1, 0]);

/** @type {Array<{ name: string, beats: string[], captions: string[] }>} */
const rows = [];

rows.push({
  name: "The family language: the stain, twelve kinds, one place; its beats; the payoffs",
  beats: [
    strokesUpClose(STEEL_HEXES.slice(0, 6)),
    strokesUpClose(STEEL_HEXES.slice(6)),
    sideBySide([
      { worn: TOXIN, beats: { "enduring-toxin": { k: 0.5 } }, label: "drawn out" },
      { worn: TOXIN, beats: { "enduring-toxin": { pulse: 0.55 } }, label: "renewed" },
      { worn: AUGURY, beats: { "augury-of-death": { spring: 0.4 } }, label: "sprung" },
    ]),
    scene({
      Z: 1.6,
      actors: [0, 1, 2, 3].map((i) => {
        const t = /** @type {Pt} */ ([84 + (i % 2) * 110, 62 + Math.floor(i / 2) * 96]);
        return i === 3
          ? her(t, [t[0] + 40, t[1] - 10], { bar: false }, steelHexVocab(1.6))
          : foe(t, [], {}, { bar: false }, steelHexVocab(1.6));
      }),
      air: (() => {
        const V = steelHexVocab(1.6);
        const from = (/** @type {Pt} */ t) => /** @type {Pt} */ ([t[0] - 60, t[1] + 12]);
        return (
          V.hush(from([84, 62]), [84, 62]) +
          V.bladeDown(from([194, 62]), [194, 62]) +
          V.hooked(from([84, 158]), [84, 158]) +
          V.promiseKept([194, 158]) +
          ctext(84, 104, "the hush") +
          ctext(194, 104, "the blade down") +
          ctext(84, 200, "the hook") +
          ctext(194, 200, "the kept promise (her)")
        );
      })(),
    }),
  ],
  captions: [
    "The stain, 5x, drawn level: E's seep, charcoal with an iron line, and one thing on it that says what the hex does. Three stitches: no spells. A blade waiting, point on the body: the promise. E's seep and bead. Three shrinking pieces: things end sooner. An edge that bends off: weak blows. A wire with a barb. The first five are the elites and have the hairline.",
    "The other six: an open ring, half the Health; F's asp head, the toxin; the stroke in teeth, the shiver; half of it wound red, half the healing; the middle out of the guard, both lips lit; a grey motion stroke pulled off it, the speed taken.",
    "The three beats, 300 ms each. Drawn out from the trailing end as the hex lands; a bright run along the stroke when the same hex is renewed or cast again; sprung, lit and thrown in toward the body, when its own trigger ends it. A hex that runs out or is removed fades as E's hones do.",
    "The four payoffs. The hush: D's open hand over the foe's brow, where F lays an interrupt. The blade down: F's upright blade, which on Impale already means a Deep Wound. The hook: the barb at the foot line, the wire taut toward her. The kept promise: the blade back in her hand, lit, over her own chest.",
  ],
});
rows.push({
  name: "Shroud of Silence (elite, touch): 5 s, no spells; the hand over the mouth",
  beats: [
    pair([], {}, { me: { over: G.palmHeld(ME, FOE, 0.8) }, air: castBar(ME, 0.8) }),
    pair(SILENCE, { "shroud-of-silence": { k: 0.5 } }, { air: G.hush(ME, FOE) }),
    closeUp(SILENCE),
    zoomRow([
      {
        worn: SILENCE,
        beats: { "shroud-of-silence": { k: 0.5 } },
        label: "the touch",
        air: (t) => G1.hush([t[0] - 38, t[1] + 9], t),
      },
      { worn: SILENCE, label: "worn, 5 s" },
      { worn: [], label: "ended" },
    ]),
  ],
  captions: [
    "The cast, 0.75 s: D's hand drawn back and opening, as F's three palms. The cast bar is the renderer's.",
    "The touch, 300 ms: the open hand laid over the foe's brow with nothing under it, and the stitched stain drawn out at the rim. F's palms lie at the chest over a notch or a latch; this one is at the head.",
    "Worn, 2.6x: three stitches across the stroke, the hairline outside. Her own spells are disabled for 15 s: that is on her skill bar and reaches no frame, so nothing is drawn on her.",
    "At game zoom: the hand is the read for its 300 ms, then the ticked stroke under the halo.",
  ],
});
rows.push({
  name: "Assassin's Promise (elite): 13 s; the foe dies, she gains 17 Energy and every skill back",
  beats: [
    fromAfar(PROMISE, { "assassins-promise": { k: 0.5 } }),
    closeUp(PROMISE),
    pair(
      [],
      {},
      {
        me: { over: G.promiseKept(ME, 0.4) },
        them: { down: true, health: 0 },
        air: float(ME, "+17", FLOAT_ENERGY),
      },
    ),
    scene({
      Z: 1,
      actors: [
        foe([46, 96], PROMISE, {}, { health: 0.15 }, G1),
        foe([120, 96], [], {}, { down: true, health: 0 }, G1),
        her([200, 104], [160, 96], { over: G1.promiseKept([200, 104], 0.4) }, G1),
      ],
      air:
        float([200, 104], "+17", FLOAT_ENERGY, 1) +
        ctext(46, 146, "promised") +
        ctext(120, 146, "dead: no mark") +
        ctext(200, 146, "kept, on her"),
    }),
  ],
  captions: [
    "The landing from spell range: the stroke drawn out at the foe's rim over 300 ms. No thread, no flight and nothing at her hand: the cast bar was hers, the mark is the foe's. This holds for the ten that are not a touch.",
    "Worn, 2.6x: a small blade standing on the stroke, its point on the body, waiting. The hairline is under the guard.",
    "The foe dies, by anyone's hand: the blade comes back to her, lit, over her chest, rising 3 u for 300 ms. The Energy float is the renderer's. The recharge sends no event; the bar shows it, and the blade in her hand is its picture.",
    "The dead foe wears nothing: a death clears its statuses and plays no end beat. If she stood at full Energy no message comes and the blade is not drawn; the recharge still happened (gap 2).",
  ],
});
rows.push({
  name: "Augury of Death: 29 s; under half Health, a Deep Wound 17 s and she steps to the foe",
  beats: [
    fromAfar(AUGURY, {}, { them: { health: 0.55 } }),
    closeUp(AUGURY),
    pair(
      AUGURY,
      { "augury-of-death": { spring: 0.35 } },
      {
        ground: G.arrival([-60, 190], ME),
        them: { health: 0.45 },
        air: G.bladeDown(ME, FOE),
      },
    ),
    zoomRow([
      { worn: AUGURY, label: "worn" },
      {
        worn: AUGURY,
        beats: { "augury-of-death": { spring: 0.35 } },
        more: { health: 0.45 },
        label: "sprung",
        air: (t) => G1.bladeDown([t[0] - 38, t[1] + 9], t),
      },
      { worn: [], more: { health: 0.4 }, label: "after" },
    ]),
  ],
  captions: [
    "Worn from range, the foe above half: the ring is open. It does not fill as Health drops: the Health bar over it says that already.",
    "Worn, 2.6x: an open ring in wound red on the stroke, the one round thing on any stain.",
    "Sprung: the ring closes red and the stroke is thrown in toward the body; F's blade stands upright in the foe, the Deep Wound; behind her feet the arrival, F's smear laid on the floor along the way she came. The Deep Wound cue is the renderer's.",
    "The same at game zoom. The blade needs no step to be seen: if she already stood beside the foe there is no arrival and the rest plays.",
  ],
});
rows.push({
  name: "Scorpion Wire: 17.6 s; once they are far enough apart she steps to the foe and it falls",
  beats: [
    fromAfar(WIRE),
    closeUp(WIRE),
    pair(
      WIRE,
      { "scorpion-wire": { spring: 0.35 } },
      {
        ground: G.arrival([-60, 190], ME),
        them: { down: true },
        air: G.hooked(ME, FOE),
      },
    ),
    zoomRow([
      { worn: WIRE, label: "worn" },
      {
        worn: WIRE,
        beats: { "scorpion-wire": { spring: 0.35 } },
        more: { down: true },
        label: "pulled",
        air: (t) => G1.hooked([t[0] - 38, t[1] + 9], t),
      },
      { worn: [], more: { down: true }, label: "after" },
    ]),
  ],
  captions: [
    "Worn from range. No wire is drawn between them: a line across the field to a foe would give her away, and the frame names no other body.",
    "Worn, 2.6x: a thin bright wire along the stroke and a barb turned back at its end.",
    "Pulled: the barb at the foe's foot line, 11 u of wire taut toward her, the lying pose the renderer's, the arrival behind her. No blade: nothing is struck, no damage and no star.",
    "At game zoom. A dead or departed Assassin pulls nothing, and the hex runs its time and fades.",
  ],
});
rows.push({
  name: "Enduring Toxin: 5 s, -4 pips; renewed for 5 s if the foe is moving when it would end",
  beats: [
    fromAfar(TOXIN, { "enduring-toxin": { k: 0.5 } }),
    closeUp(TOXIN),
    pair(TOXIN, { "enduring-toxin": { pulse: 0.6 } }, { ground: walking(FOE, EAST) }),
    zoomRow([
      { worn: TOXIN, label: "standing" },
      {
        worn: TOXIN,
        beats: { "enduring-toxin": { pulse: 0.6 } },
        label: "renewed",
      },
      { worn: [], label: "stood still: over" },
    ]),
  ],
  captions: [
    "The landing. The degeneration is the bar's arrows, the renderer's.",
    "Worn, 2.6x: F's asp head at the leading end, lifted off the rim: the asp that Entangling Asp set on a foe, here small and staying.",
    "Renewed: the bright run along the stroke, 300 ms, once every 5 s while the foe keeps moving. No event is sent, but the end jumps 5 s, and the client's `renewedAt` moves on any jump of 1 s or more.",
    "The mark does not read `moving`: the skill asks only at the end of each 5 s, and a mark that moved with the feet would promise a renewal the server has not made.",
  ],
});
rows.push({
  name: "Shameful Fear: 10 s, 10% faster; 17 damage each second while the foe moves",
  beats: [
    fromAfar(FEAR, { "shameful-fear": { k: 0.6 } }),
    closeUp(FEAR),
    pair(FEAR, {}, { ground: walking(FOE, EAST), air: float(FOE, "17", FLOAT_DAMAGE) }),
    zoomRow([
      { worn: FEAR, label: "standing: nothing" },
      { worn: FEAR, label: "moving: 17", air: (t) => float(t, "17", FLOAT_DAMAGE, 1) },
      {
        worn: ["seeping-wound"],
        beats: { "seeping-wound": { conditioned: true } },
        label: "beside Seeping",
      },
    ]),
  ],
  captions: [
    "The landing, the teeth drawn out one after another.",
    "Worn, 2.6x: the stroke itself broken into teeth. The one stain that is not straight.",
    "The pulse: the renderer's float and burst, and nothing of G's. Ten beats over 10 s on a mark that is already there would be noise. The hex has no impact art, so there is no message to decline.",
    "Beside Seeping Wound, E's other pulse: a straight stroke with a bead there, teeth here. Both leave the seconds to the float.",
  ],
});
rows.push({
  name: "Siphon Speed: 13 s, the foe 33% slower and she 33% faster",
  beats: [
    fromAfar(SPEED, { "siphon-speed": { k: 0.5 } }, { me: { over: G.haste(AFAR) } }),
    closeUp(SPEED),
    scene({
      Z: 2.6,
      actors: [her([125, 112], [190, 96], { bar: false, over: G26.haste([125, 112]) }, G26)],
    }),
    scene({
      Z: 1,
      actors: [
        her([48, 108], [90, 98], { over: G1.haste([48, 108]) }, G1),
        her(
          [128, 108],
          [170, 98],
          {
            ring: true,
            over:
              G1.haste([128, 108]) +
              G1.wornEye([128, 108]) +
              G1.wards([128, 108], ["critical-defenses", "sharpen-daggers", "deadly-haste"]),
          },
          G1,
        ),
        foe([206, 100], SPEED, {}, {}, G1),
      ],
      air:
        ctext(48, 152, "her haste") +
        ctext(128, 152, "eye, three hones") +
        ctext(206, 152, "the foe"),
    }),
  ],
  captions: [
    "One cast, two marks: the stain drawn out on the foe and the haste on her, both up in the same snapshot.",
    "On the foe, 2.6x: the grey motion stroke pulled off the charcoal, on the body's side of it.",
    "On her, 2.6x: the same grey stroke on a charcoal back, lower left, 1.25 rad off the bottom. It is there while any foe wears her Siphon Speed, one stroke however many, since the two never add up.",
    "With E's marks: the hones keep the lower right, Critical Eye the left at 0.65 rad, the haste sits past the eye. Deadly Haste, E's grey stroke, is on the right: haste of the hand there, haste of the foot here.",
  ],
});
rows.push({
  name: "Siphon Strength and Mark of Insecurity (both elite): only worn",
  beats: [
    closeUp(STRENGTH),
    closeUp(INSECURITY),
    fromAfar(STRENGTH, {}, { them: { over: "" } }),
    zoomRow([
      { worn: STRENGTH, label: "strength" },
      { worn: INSECURITY, label: "insecurity" },
      { worn: [...INSECURITY, ...STRENGTH], label: "both" },
    ]),
  ],
  captions: [
    "Siphon Strength, 17 s: attacks 41 weaker, +50% critical for her against it. A bright edge that runs half the stroke and bends off the body: a blow that slides away.",
    "Mark of Insecurity, 21 s: -4.2 pips, enchantments and stances end 52% faster. The stroke in three pieces, each shorter than the last. Her other skills' 5 s disable is on her bar.",
    "Neither ever sends a message of its own after the cast. Her criticals on the foe are the renderer's star under the attack's id and nothing on the wire says the hex caused one: E's decision 2 holds.",
    "At game zoom: a bent bright tick, a broken stroke, both with gold; the two together from two Assassins.",
  ],
});
rows.push({
  name: "Expose Defenses and Mark of Death: only worn",
  beats: [
    closeUp(EXPOSE),
    closeUp(MARK),
    pair(EXPOSE, {}, { air: G.thrust(ME, FOE, "main") }),
    zoomRow([
      { worn: EXPOSE, label: "expose" },
      { worn: MARK, label: "mark of death" },
      { worn: [...EXPOSE, ...MARK], label: "both" },
    ]),
  ],
  captions: [
    "Expose Defenses, 9 s: the foe cannot block her attacks. The middle gone from the stroke, both lips lit: a guard with a hole in it.",
    "Mark of Death, 8.8 s: healing on it halved. The leading half of the stroke in wound red. A heal lands as the renderer's float, only smaller.",
    "Her attack on an exposed foe is the attack's own art. A block that did not happen sends nothing, so nothing is drawn at the gap.",
    "At game zoom: a split, and a half-red stroke. Together they are two places, and the eye reads two hexes.",
  ],
});
rows.push({
  name: "Reads apart: the twelve at game zoom, ink and glass under the same halo, the palms, an Assassin hexed",
  beats: [
    scene({
      Z: 1,
      actors: STEEL_HEXES.map((id, i) =>
        foe(
          [34 + (i % 4) * 61, 44 + Math.floor(i / 4) * 66],
          [id],
          id === "seeping-wound" ? { "seeping-wound": { conditioned: true } } : {},
          { bar: false, hexed: false },
          G1,
        ),
      ),
      air: STEEL_HEXES.map((id, i) =>
        ctext(34 + (i % 4) * 61, 74 + Math.floor(i / 4) * 66, SHORT[id], 7.5),
      ).join(""),
    }),
    (() => {
      const D = darkStatusVocab(1.6);
      const A = arcaneStatusVocab(1.6);
      const at = (/** @type {number} */ i) => /** @type {Pt} */ ([44 + i * 81, 104]);
      const rnd = () => 0.5;
      return sideBySide(
        [
          { worn: MARK, label: "steel" },
          {
            worn: [],
            label: "ink",
            more: { hexed: true, under: D.pool(at(1)), over: D.leech(at(1)) },
          },
          {
            worn: [],
            label: "glass",
            more: { hexed: true, over: A.mark(at(2), "empathy", { rnd }).over },
          },
        ],
        1.6,
        104,
      );
    })(),
    scene({
      Z: 1.6,
      actors: [0, 1, 2].map((i) =>
        foe([52 + i * 78, 104], [], {}, { bar: false }, steelHexVocab(1.6)),
      ),
      air: (() => {
        const V = steelHexVocab(1.6);
        const from = (/** @type {number} */ i) => /** @type {Pt} */ ([52 + i * 78 - 60, 118]);
        const t = (/** @type {number} */ i) => /** @type {Pt} */ ([52 + i * 78, 104]);
        return (
          V.hush(from(0), t(0)) +
          V.palmLand(from(1), t(1), { mark: "lead" }) +
          V.palmLand(from(2), t(2), { mark: "none", open: 0.15 }) +
          ctext(52, 160, "Shroud") +
          ctext(130, 160, "Iron Palm") +
          ctext(208, 160, "Expunge")
        );
      })(),
    }),
    (() => {
      const V = steelHexVocab(2);
      const c = /** @type {Pt} */ ([72, 108]);
      const e = /** @type {Pt} */ ([180, 108]);
      const wards = ["way-of-the-assassin", "sharpen-daggers"];
      const bearer = (/** @type {Pt} */ p, /** @type {readonly string[]} */ hexes) =>
        foe(
          p,
          [...wards, ...hexes],
          {},
          {
            ring: true,
            bar: false,
            under: "",
            over:
              V.dagger(p, [p[0] + 40, p[1] - 10], "main") +
              V.dagger(p, [p[0] + 40, p[1] - 10], "off") +
              V.wards(p, wards) +
              V.wornEye(p),
          },
        );
      return scene({
        actors: [bearer(c, []), bearer(e, [...AUGURY, ...MARK])],
        air: ctext(72, 176, "a foe Assassin's hones") + ctext(180, 176, "the same, twice hexed"),
      });
    })(),
  ],
  captions: [
    "The twelve at 1 px/unit without halos. Told at a glance: the bend, the ring, the teeth, the split, the red half, the barb. The stitches, the asp and the shrinking pieces want a second look, and the status icon has the name. All twelve say Assassin first.",
    "Three families under one halo: steel's stroke at the lower right rim, the Necromancer's leech down the right flank with its pool, the Mesmer's pane at the head on the right. Three places, so a foe under all three shows all three.",
    "Three palms: at the brow over nothing; at the chest on A's notch; at the chest, closed. Place first, then the fingers.",
    "A foe Assassin keeps the hones at the lower right. The stains then move to the lower left, past Critical Eye: a hone is lit and on the right, a stain is dark and on the left. Its own haste takes the first of those places if it has one.",
  ],
});
rows.push({
  name: "The stack: four on one foe, three families on one, eight facings, the Monk under four Assassins",
  beats: [
    closeUp(FOUR),
    (() => {
      const D = darkStatusVocab(2.6);
      const A = arcaneStatusVocab(2.6);
      const t = /** @type {Pt} */ ([125, 112]);
      return closeUp(
        [...STRENGTH, ...AUGURY],
        {},
        {
          under: D.pool(t),
          over: D.leech(t) + A.mark(t, "empathy", { rnd: () => 0.5 }).over,
        },
      );
    })(),
    scene({
      Z: 1,
      actors: Array.from({ length: 8 }, (_, i) => {
        const t = /** @type {Pt} */ ([34 + (i % 4) * 61, 66 + Math.floor(i / 4) * 92]);
        const a = (i * Math.PI) / 4;
        const d = /** @type {Pt} */ ([t[0] + Math.cos(a) * 30, t[1] + Math.sin(a) * 30]);
        return foe(t, [...AUGURY, ...MARK], {}, { over: G1.weapon(t, d, "rest") }, G1);
      }),
    }),
    scene({
      Z: 1,
      actors: [
        foe([124, 104], [...SILENCE, ...FOUR, ...TOXIN], {}, { health: 0.5 }, G1),
        foe([200, 52], TOXIN, {}, {}, G1),
        foe([206, 168], EXPOSE, {}, {}, G1),
        her([86, 116], [124, 104], { over: G1.haste([86, 116]) }, G1),
        her([124, 143], [124, 104], {}, G1),
        her([163, 104], [124, 104], {}, G1),
        her([44, 60], [124, 104], {}, G1),
      ],
    }),
  ],
  captions: [
    "Expose Defenses, Siphon Strength, Mark of Death and Augury of Death at once: three strokes up the right side in the board's order, the elite, the one with a beat to come, then the first quiet one. Expose Defenses is not drawn; its icon is.",
    "Ink, glass and steel on one body: the pane at the head, the leech on the flank, the strokes at the lower right. The leech's tail reaches the third place and is drawn by status order; the first two are clear of it.",
    "Eight facings: the places are fixed to the screen, as E's. The weapon crosses a stroke on two of them, and the stroke is over it.",
    "Six hexes from four Assassins on one Monk: three strokes, one halo. The attacker standing right below covers the second and third with its bars, as on E; the first is always in view, and here it is the silence.",
  ],
});

// ---- the board -------------------------------------------------------------------------
const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10; // a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
/** @type {string[]} */
const longCaptions = [];
let boardBody = "";
/** @param {number} ri @param {string} title @param {Array<[string, string, typeof STUDY]>} panels */
const drawRow = (ri, title, panels) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${title}`, 13, "#d8dde3");
  panels.forEach(([art, cap, floor], bi) => {
    const n = wrapCaption(cap, PW, 11).length;
    if (n > CAPTION_LINES)
      longCaptions.push(
        `row ${String(ri)} panel ${String(bi)}: ${String(n)} lines: ${cap.slice(0, 48)}`,
      );
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};
rows.forEach((row, ri) => {
  drawRow(
    ri,
    row.name,
    row.beats.map((art, bi) => [art, row.captions[bi], STUDY]),
  );
});
/** The kit on a floor: three stains, a renewal, a sprung augury with its blade and arrival, the haste. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([52, 66]);
  const b = /** @type {Pt} */ ([176, 66]);
  const c = /** @type {Pt} */ ([96, 172]);
  const d = /** @type {Pt} */ ([172, 154]);
  return scene({
    ground: G.arrival([-20, 200], c),
    actors: [
      foe(a, [...STRENGTH, ...WIRE, ...MARK], {}, { bar: false }),
      foe(b, [...TOXIN, ...EXPOSE], { "enduring-toxin": { pulse: 0.5 } }, { bar: false }),
      her(c, d, { bar: false, over: G.haste(c) }),
      foe(d, AUGURY, { "augury-of-death": { spring: 0.3 } }, { bar: false }),
    ],
    air: G.bladeDown(c, d),
  });
};
drawRow(
  rows.length,
  "Floors: five stains, a renewal, a sprung augury, the arrival and the haste on the four shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the charcoal is the darkest thing on the cream and does the work; the lit edges and the grey sit on it and hold.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the risk floor for charcoal, as on every Assassin board. The stroke is 2.9 u wide for it, E's seep's width; the arrival is the faintest piece and is let be, since her body is the news.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: everything reads; the wound red of the ring and the half stroke is clear of the foe's own red by its charcoal back.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}: the charcoal goes into the floor and the light pieces carry the kinds: the edge, the wire, the lips, the red, the hairline. The arrival holds by its pale rim.`,
      HALL,
    ],
  ],
);
drawRow(
  rows.length + 1,
  "Reduced motion: laid whole, the lit stroke held, the ring closed in place, the arrival a still",
  [
    [fromAfar(PROMISE), "The landing laid whole at once instead of drawn out.", STUDY],
    [
      pair(TOXIN, { "enduring-toxin": { pulse: 0.5 } }),
      "The renewal: the bright part held at the stroke's middle for 300 ms, not run along it.",
      STUDY,
    ],
    [
      pair(
        AUGURY,
        { "augury-of-death": { spring: 0.01 } },
        {
          ground: G.arrival([-60, 190], ME),
          air: G.bladeDown(ME, FOE),
        },
      ),
      "Sprung: the stroke lit in its place and the ring closed, still, 300 ms, then gone. The blade down and the arrival are stills already.",
      STUDY,
    ],
    [
      pair([], {}, { me: { over: G.promiseKept(ME, 0) }, them: { down: true, health: 0 } }),
      "The kept promise without the lift: the lit blade over her chest, still, 300 ms.",
      STUDY,
    ],
  ],
);
if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Assassin slice, board G: Deadly Arts, the hexes. The stain on the foe's lower right rim",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    42,
    `study at ${f(S)} px/unit (bodies ${f(BODY * S)} px); close-ups 2.6x, game zoom 1 px/unit. Halo, cues, floats, bars, the lying pose: the renderer's.`,
    11,
    C.inkDim,
  ) +
  boardBody +
  text(
    LEFT,
    H - 36,
    `charcoal ${SHADOW.cast} · iron line ${STEEL.ironDark} · edge ${STEEL.edge} · motion ${STEEL.motion} · wound ${STEEL.wound} · spark ${STEEL.spark} (renewed, sprung) · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "borrowed: E's place, seep and fade · D's open hand · F's blade, brow, smear and asp head · the renderer's halo, cues, floats and lying pose",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `stain 8.1 u at r+4.6, 0.45 rad right of the bottom, 0.5 rad apart, three at most of ${String(STEEL_HEXES.length)}; left row from 1.25 rad on a body wearing one of ${String(CRIT_WARDS.length)} hones · beats 300 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-steel-hexes-study", svg, W);
execFileSync("magick", [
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
]);
console.log(
  `${out}: ${String(Math.round(statSync(out).size / 1024))} KB, ${String(W)}x${String(H)} (svg ${String(bytes)} bytes)`,
);
