// The Arcane burden study board: Mesmer slice 4 of #5273, board C, the
// twelve Illusion Magic skills that are neither a feed nor a misstep: the
// burdens (Imagined, Ethereal, Kitah's, Shared), Soothing Images, the two
// Visages, the three self illusions (Haste, Weakness, Illusionary Weaponry),
// Distortion and Signet of Illusions. Row 0 is the language (the phantasm
// trailing on its chain, the mask worn over the body, the three worn kinds
// side by side, the energy coming back), then a row of four beats per skill
// (the cast, worn, the beat or the test, the end or the other case), then
// the floors, the glyph sheet with the stack and a 4v4 at game zoom, and
// the reduced-motion stills. The shapes live in `arcane-burden-vocab.mjs`
// on top of board B's `arcane-misstep-vocab.mjs` and board A's
// `arcane-illusion-vocab.mjs`; `node scripts/assets/5273-arcane-burden-study.mjs`
// writes docs/art/5273-arcane-burden-study.png.
//
// Every caption has a line budget (CAPTION_LINES): a caption past it would
// land on the next row's title, so the board refuses to render instead.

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
import { arcaneBurdenVocab } from "./arcane-burden-vocab.mjs";
import { arcaneIllusionVocab } from "./arcane-illusion-vocab.mjs";
import { arcaneMisstepVocab } from "./arcane-misstep-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {import("./arcane-burden-vocab.mjs").BurdenGlyph} Glyph */
/** @typedef {import("./arcane-burden-vocab.mjs").MaskOpts} MaskOpts */
/** @typedef {import("./arcane-illusion-vocab.mjs").IllusionMarkOpts} MarkOpts */

const S = 1.4;
const PW = 250;
const PH = 220;
const B = arcaneBurdenVocab(S);
const B2 = arcaneBurdenVocab(2.4); // the close-ups
const B16 = arcaneBurdenVocab(1.6); // row 0, the worn kinds in one panel
const B1 = arcaneBurdenVocab(1); // game zoom
const B08 = arcaneBurdenVocab(0.8); // Shared Burden's splash, which needs the room
const B36 = arcaneBurdenVocab(3.6); // the glyph sheet
const K = arcaneIllusionVocab(S); // board A's kit, for the comparisons
const K2 = arcaneIllusionVocab(2.4);
const M2 = arcaneMisstepVocab(2.4); // board B's, for the stack
const { u, BODY, R, TAU, ARCANE, GOLD, TRAIN, HALL, WET_SAND, HEAVENLY, head, feet } = B;
const BRASS = "#e8c27a";
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

const ELITE = new Set(/** @type {Glyph[]} */ (["shared", "weaponry", "illusions"]));

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean }} Figure
 */

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body, over-body marks, then ring, bar, halo and cast bar on top.
 * `elite` adds #5274's gold edge at r+5 (an elite status's first second).
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
  if (o.down) return (o.under ?? "") + B.fallen([x, y], o.team) + (o.over ?? "");
  let s = o.under ?? "";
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

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, down?: boolean, bar?: boolean }} Actor */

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
/** A hexed foe at `b` wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const hexed = (b, ...marks) => wear({ x: b[0], y: b[1], team: C.foe, hexed: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k, health });
/**
 * The burden: the silvered pane at the slot with this board's glyph, frosted
 * (nothing triggers), and the ghost trailing at the heels on its chain, under
 * the body. `o.k` forms all three; `o.a` fades them.
 * @param {ReturnType<typeof arcaneBurdenVocab>} V @param {Pt} b @param {Glyph} glyph @param {MarkOpts} [o]
 */
const trailMark = (V, b, glyph, o = {}) => {
  const k = o.k ?? 1,
    a = o.a ?? 1,
    rnd = o.rnd ?? (() => 0.5);
  return /** @type {Mark} */ ({
    under: V.trail(b, rnd, k, a),
    over: V.mark(b, glyph, { kind: "frosted", elite: ELITE.has(glyph), ...o }).over,
  });
};
/** A hexed foe at `b` under the burden `glyph`, drawn with the kit `V` (the close-ups pass their own). @param {Pt} b @param {Glyph} glyph @param {MarkOpts} [o] @param {Partial<Actor>} [more] @param {ReturnType<typeof arcaneBurdenVocab>} [V] */
const burdened = (b, glyph, o = {}, more = {}, V = B) => ({
  ...hexed(b, trailMark(V, b, glyph, o)),
  elite: ELITE.has(glyph) && (o.k ?? 1) >= 0.9 && !(o.a !== undefined && o.a < 0.9),
  ...more,
});
/** A body of ours at `b` wearing the mask `glyph`: the brass ring is the renderer's. @param {Pt} b @param {Glyph} glyph @param {MaskOpts} [o] @param {Partial<Actor>} [more] */
const masked = (b, glyph, o = {}, more = {}) => ({
  ...wear(
    { x: b[0], y: b[1], team: C.friend, enchanted: true, health: 0.8 },
    B.mask(b, glyph, { elite: ELITE.has(glyph), ...o }),
  ),
  elite: ELITE.has(glyph) && (o.k ?? 1) >= 0.9 && !(o.a !== undefined && o.a < 0.9),
  ...more,
});
/** A foe at `b` under Soothing Images: the hex's pane at the slot and the mask put on it. @param {Pt} b @param {MarkOpts & MaskOpts} [o] @param {Partial<Actor>} [more] */
const soothed = (b, o = {}, more = {}) => ({
  ...hexed(
    b,
    { under: "", over: B.mark(b, "soothing", { kind: "frosted", ...o }).over },
    B.mask(b, "soothing", o),
  ),
  ...more,
});
/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;
/** A self cast: the hex board's glyph ring at the caster's own hand, no thread. @param {Pt} b @param {Rnd} rnd @param {number} [a] */
const selfRing = (b, rnd, a = 1) =>
  B.handRing(b, /** @type {Pt} */ ([b[0] + 40, b[1] - 10]), rnd, a);

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([52, 140]);
const FOE = /** @type {Pt} */ ([128, 120]);
const ADJ = /** @type {Pt} */ ([172, 158]); // adjacent to the foe (42 u)
const NEAR = /** @type {Pt} */ ([186, 72]); // nearby, not adjacent (54 u)
const TGT = /** @type {Pt} */ ([206, 108]); // ours, blue: what the foe walks or swings at
const BEARER = /** @type {Pt} */ ([100, 130]); // ours, blue: who wears the mask
const F1 = /** @type {Pt} */ ([146, 112]); // a foe adjacent to the bearer (35 u)
const F2 = /** @type {Pt} */ ([146, 160]); // another (39 u)
const FAR = /** @type {Pt} */ ([214, 90]); // a foe out of reach

/** The burden's cast: the hex board's ring and thread, the pane and the trailing ghost forming. @param {Glyph} g @param {Rnd} rnd @param {MarkOpts} [o] @param {Actor[]} [others] */
const castBeat = (g, rnd, o = {}, others = []) =>
  scene({
    actors: [
      casting(CASTER),
      plain(TGT, C.friend),
      burdened(FOE, g, { k: 0.5, rnd, ...o }),
      ...others,
    ],
    air: B.castHex(CASTER, FOE, rnd),
  });
/** The burden worn, the foe walking toward ours: the slowed arc. @param {Glyph} g @param {Rnd} rnd @param {MarkOpts} [o] @param {Partial<Actor>} [more] @param {Actor[]} [others] @param {string} [air] */
const wornBeat = (g, rnd, o = {}, more = {}, others = [], air = "") =>
  scene({
    actors: [
      plain(CASTER, C.friend),
      plain(TGT, C.friend),
      burdened(FOE, g, { rnd, ...o }, { health: 0.7, ...more }),
      ...others,
    ],
    air: air || B.slowed(FOE, TGT, 0.9),
  });
/** The plain end: the pane dissolving to dust, the chain breaking, the ghost thinning. @param {Glyph} g @param {Rnd} rnd @param {MarkOpts} [o] @param {Actor[]} [others] @param {string} [air] */
const leaveBeat = (g, rnd, o = {}, others = [], air = "") =>
  scene({
    actors: [
      plain(CASTER, C.friend),
      plain(TGT, C.friend),
      burdened(FOE, g, { a: 0.4, rnd, ...o }, { health: 0.6 }),
      ...others,
    ],
    air: B.leave(FOE, rnd, 0.6) + B.chainBreak(FOE, rnd, 1.2) + air,
  });
/** The end that pays: the chain breaking and the motes on their thread back to the caster's hand. @param {Glyph} g @param {Rnd} rnd @param {number} [k] */
const returnBeat = (g, rnd, k = 0.6) =>
  leaveBeat(g, rnd, {}, [], B.returnMotes(FOE, CASTER, rnd, k, 4));
/** A mask cast on an ally: the hex board's ring at the caster's hand, the thread to the head, the mask forming. @param {Glyph} g @param {Rnd} rnd @param {Actor[]} [others] */
const maskCast = (g, rnd, others = []) =>
  scene({
    actors: [casting(CASTER), masked(BEARER, g, { k: 0.5, rnd }), ...others],
    air: B.castMask(CASTER, BEARER, rnd),
  });
/** A mask worn by the bearer among its foes. @param {Glyph} g @param {Rnd} rnd @param {MaskOpts} [o] @param {Partial<Actor>} [more] @param {Actor[]} [others] @param {string} [air] */
const maskWorn = (g, rnd, o = {}, more = {}, others = [], air = "") =>
  scene({
    actors: [masked(BEARER, g, { rnd, ...o }, more), ...others],
    air,
  });
/** The mask's end: the ghost thinning and the dust at the feet. @param {Glyph} g @param {Rnd} rnd @param {Actor[]} [others] @param {string} [air] */
const maskEnd = (g, rnd, others = [], air = "") =>
  scene({
    actors: [masked(BEARER, g, { a: 0.4, rnd }, { health: 0.7 }), ...others],
    air: B.dust(feet(BEARER), R * 1.1, rnd, 0.8) + air,
  });

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const m = /** @type {Pt} */ ([130, 125]);
  const s1 = /** @type {Pt} */ ([32, 132]),
    s2 = /** @type {Pt} */ ([94, 132]),
    s3 = /** @type {Pt} */ ([156, 132]),
    s4 = /** @type {Pt} */ ([220, 132]);
  rows.push({
    name: "Arcane, the last two stands: the ghost trailing at the heels on a glass chain is the burden; the ghost over the body with a pane for a face is the mask",
    beats: [
      scene({
        actors: [
          plain(CASTER, C.friend),
          burdened(FOE, "imagined", { rnd }, { health: 0.7 }),
          masked(TGT, "sympathetic", { rnd }),
        ],
        air: B.slowed(FOE, TGT, 0.9),
      }),
      scene({
        Z: 2.4,
        actors: [burdened(m, "imagined", { rnd }, { health: 0.7 }, B2)],
        air: limitRing(m, 2.4),
      }),
      scene({
        Z: 1.6,
        actors: [
          wear(
            { ...plain(s1, C.friend), bar: false, enchanted: true },
            B16.mask(s1, "sympathetic", { rnd }),
          ),
          { ...plain(s2, C.friend), bar: false, over: B16.distort(s2) },
          { ...plain(s3, C.friend), bar: false, over: B16.sigil(s3, 3) },
          {
            ...hexed(
              s4,
              { under: "", over: B16.mark(s4, "soothing", { rnd }).over },
              B16.mask(s4, "soothing", { rnd }),
            ),
            bar: false,
          },
        ],
      }),
      returnBeat("ethereal", rnd, 0.6),
    ],
    captions: [
      "the two stands this board uses, on one floor: a foe under Imagined Burden, its ghost dragged at the heels on a chain, the slowed arc toward where it walks; one of ours under Sympathetic Visage, the ghost worn over it, a pane for a face",
      "the burden at 2.4x: the ghost at (-1.35 r, 0.15 r), heel to heel, drawn under the body so the body stays in front; the chain from heel to heel, three glass links on a plum cord; the frosted pane at the slot, silvered. Inside the r+6 limit",
      "the worn kinds at 1.6x: an enchantment's mask (over-ghost, face pane, the renderer's brass ring); Distortion, the mask split in two under the stance hoop; Signet of Illusions, the seal with three pips; a mask put on a foe (Soothing Images), pane at the slot",
      "the end that pays (Ethereal Burden): the pane to dust at the feet, the chain's links flying off, the ghost thinning, and four motes on a thread from the ghost's head to the caster's hand: the hex board's steal, from the image, not the foe",
    ],
  });
}

// 1 Imagined Burden ----------------------------------------------------------------------
{
  const rnd = prng(101);
  rows.push({
    name: "Imagined Burden: for 17.6 s the foe moves at half speed, and nothing else; the burden proper",
    beats: [
      castBeat("imagined", rnd),
      wornBeat("imagined", rnd),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          burdened(FOE, "imagined", { rnd }, { health: 0.7 }),
          hexed(ADJ, {
            under: K.phantasm(ADJ, "behind"),
            over: K.mark(ADJ, "nightmare", { rnd }).over + K.feed(ADJ, 5, rnd, 0.3),
          }),
        ],
        air: B.slowed(FOE, TGT, 0.9),
      }),
      leaveBeat("imagined", rnd),
    ],
    captions: [
      "the cast (15 energy, 1 s, 30 s recharge): the hex board's glyph ring at the hand and thread to the slot, the pane forming frosted (nothing triggers), the ghost stepping out of the body to its heels, the chain laid from the body outward",
      "worn 17.6 s (rank 12; 18 on the wiki), walking: the ghost drags behind, the chain taut, and the hex board's slowed arc at the feet toward where it walks, the renderer's own cue for a movement multiplier (0.5). Standing still, only the ghost and the chain",
      "the test: a burden beside board A's Nightmare on the next foe. Behind and fed is degeneration; trailing on a chain is the slow. Same pane, same ghost, a different stand, and the chain, which no other stand has",
      "the end: dust and the chain's links flying off the cord as the ghost thins. The slowed arc goes with the status, as the drag bar did on board B; the row has no beat because the hex has none",
    ],
  });
}

// 2 Ethereal Burden ----------------------------------------------------------------------
{
  const rnd = prng(102);
  rows.push({
    name: "Ethereal Burden: for 10.8 s the foe moves at half speed; when the hex ends, by any end, you gain 16 Energy",
    beats: [
      castBeat("ethereal", rnd),
      wornBeat("ethereal", rnd),
      returnBeat("ethereal", rnd, 0.5),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          burdened(FOE, "ethereal", { a: 0.5, rnd }, { health: 0.7 }),
        ],
        air:
          B.shatter(FOE, rnd, 1, 0.9, false) +
          B.chainBreak(FOE, rnd, 1) +
          B.returnMotes(FOE, CASTER, rnd, 0.3, 4),
      }),
    ],
    captions: [
      "the cast (15 energy, 1.5 s, 30 s recharge): as Imagined Burden's, frosted. The glyph is the bent figure with three beads rising off it: the energy that comes back. The two burdens read apart by glyph alone",
      "worn 10.8 s (rank 12; 10 on the wiki): the trailing ghost, the chain, the slowed arc when it walks. Shorter than Imagined Burden and paid for at the end: the glyph says which",
      "the end, 10.8 s later: the pane to dust, the chain's links flying off, and four motes on a thread from the ghost's head to the caster's hand, the energy coming home (16 at rank 12). The ghost pays, not the foe: the thread starts at the image",
      "the other end: stripped early. The pane shatters as the hex board's strip, the chain breaks, and the same thread runs to the caster: any end pays, so the motes come with the shards too",
    ],
  });
}

// 3 Kitah's Burden ------------------------------------------------------------------------
{
  const rnd = prng(103);
  rows.push({
    name: "Kitah's Burden: for 10.8 s the foe moves at half speed; when the hex ends, you gain 16.4 Energy. Ethereal Burden with its own name",
    beats: [
      castBeat("kitah", rnd),
      wornBeat("kitah", rnd),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          burdened(FOE, "kitah", { rnd }, { health: 0.7 }),
          burdened(ADJ, "ethereal", { rnd }, { health: 0.65 }),
        ],
        air: B.slowed(FOE, TGT, 0.9),
      }),
      returnBeat("kitah", rnd, 0.6),
    ],
    captions: [
      "the cast (15 energy, 1.5 s, 30 s recharge): frosted, trailing, chained. The glyph is the figure dragging a weight on a cord behind it: the burden with a handle. It is a separate hex with a separate id; the two can sit on one foe",
      "worn 10.8 s: the trailing ghost and the chain, the slowed arc when the foe walks. Nothing on the body tells Kitah's from Ethereal but the pane's glyph, which is the point of the glyph",
      "the test: Kitah's Burden and Ethereal Burden on two foes side by side. The stand, the chain and the silhouette are the same; the weight on its cord against the rising beads is the whole difference, and it is enough at 3.6x and at game zoom",
      "the end: the pane to dust, the chain breaking, four motes on the thread to the caster (16.4 at rank 12; 16 on the wiki, which rounds). Two burdens ending together send two threads; the renderer draws one per hex id",
    ],
  });
}

// 4 Shared Burden (elite) ----------------------------------------------------------------
{
  const rnd = prng(104);
  const Z = 0.8;
  const c0 = /** @type {Pt} */ ([48, 150]);
  const t0 = /** @type {Pt} */ ([150, 120]);
  const a0 = /** @type {Pt} */ ([190, 152]);
  const n0 = /** @type {Pt} */ ([200, 78]);
  const far0 = /** @type {Pt} */ ([236, 196]);
  const castShared = scene({
    Z,
    actors: [
      casting(c0),
      { ...hexed(t0, trailMark(B08, t0, "shared", { k: 0.5, rnd })), health: 0.7 },
      { ...hexed(a0, trailMark(B08, a0, "shared", { k: 0.5, rnd })), health: 0.7 },
      { ...hexed(n0, trailMark(B08, n0, "shared", { k: 0.5, rnd })), health: 0.7 },
      plain(far0),
    ],
    air: B08.splash(t0, 0.9) + B08.castHex(c0, t0, rnd),
  });
  rows.push({
    name: "Shared Burden (elite): the target and every foe in the area, 17 s: moves at 0.67, attacks and casts 1.33 times as long",
    beats: [
      castShared,
      wornBeat("shared", rnd, {}, {}, [
        burdened(ADJ, "shared", { rnd }, { health: 0.65 }),
        burdened(NEAR, "shared", { rnd }, { health: 0.75 }),
      ]),
      wornBeat("shared", rnd, {}, { cast: 0.5 }, [], B.dragBar(FOE, 0.5, 1.33)),
      leaveBeat("shared", rnd, {}, [
        burdened(ADJ, "shared", { a: 0.4, rnd }, { health: 0.65 }),
        burdened(NEAR, "shared", { a: 0.4, rnd }, { health: 0.75 }),
      ]),
    ],
    captions: [
      "the cast (10 energy, 2 s, 20 s recharge) at 0.8x: the lilac ellipse of in-the-area (109 u) round the target, the first Illusion ground, for the cast's beat only; every foe inside gets its own frosted pane and trailing ghost at once; the one outside, nothing",
      "worn 17 s on three foes (rank 12; 10 on the wiki, which this game lengthens): three ghosts, three chains, the gold edge of the elite's first second on each, the slowed arc under the one walking (0.67). Three copies of one hex",
      "worn, casting: board B's drag bar at 1.33x above the cast bar, the narrowest it comes. The attack's third (attackDuration 1.33) has no mark of its own: the renderer's swing is simply longer, as on board B",
      "the end: three panes to dust, three chains breaking, three ghosts thinning together: the area's copies were cast together and expire together. Nothing comes back to the caster; the elite's price is the slot",
    ],
  });
}

// 5 Soothing Images ----------------------------------------------------------------------
{
  const rnd = prng(105);
  rows.push({
    name: "Soothing Images: the target and each adjacent foe, 17.6 s: they gain no adrenaline; what they hold, they keep",
    beats: [
      scene({
        actors: [
          casting(CASTER),
          plain(TGT, C.friend),
          soothed(FOE, { k: 0.5, rnd }),
          soothed(ADJ, { k: 0.5, rnd }, { health: 0.7 }),
        ],
        air: B.castHex(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          soothed(FOE, { rnd }, { health: 0.7 }),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          soothed(FOE, { rnd }, { health: 0.7 }),
        ],
        air: B.swing(FOE, TGT),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          soothed(FOE, { a: 0.4, rnd }, { health: 0.6 }),
        ],
        air: B.leave(FOE, rnd, 0.6) + B.dust(feet(FOE), R * 1.1, rnd, 0.6),
      }),
    ],
    captions: [
      "the cast (15 energy, 2 s, 8 s recharge): the hex board's ring and thread, the frosted pane forming at the slot, and the mask forming over the foe's face: an illusion put on it, not one it wears. The adjacent foe gets the same without a thread",
      "worn 17.6 s (rank 12; 18 on the wiki): the pane at the slot, silvered, and the mask over the body, its face the figure under a slow wave. A hex that stands over is the one case of the over stand on a red body; the hex bar says which side it is on",
      "the test: the foe swings at ours and gains nothing. There is no mark for it: adrenaline is not on the body and the blocked gain is silent on the wire, so the mask standing still is the whole tell. The row is honest about that",
      "the end: the pane to dust at the feet and the mask thinning off the face. No chain: the mask is never chained, the burden never worn; the two stands of this board do not mix on one hex",
    ],
  });
}

// 6 Sympathetic Visage -------------------------------------------------------------------
{
  const rnd = prng(106);
  const foes = [
    { ...plain(F1), health: 0.7 },
    { ...plain(F2), health: 0.75 },
    { ...plain(FAR), health: 0.8 },
  ];
  rows.push({
    name: "Sympathetic Visage: an ally, 8.8 s: whenever it is hit by a melee attack, every adjacent foe loses all adrenaline and 3 Energy",
    beats: [
      maskCast("sympathetic", rnd, foes),
      maskWorn("sympathetic", rnd, {}, {}, foes),
      maskWorn(
        "sympathetic",
        rnd,
        { lit: true, rnd },
        { health: 0.65 },
        foes,
        B.swing(F1, BEARER) + B.visageBeat(BEARER, [F1, F2], rnd, 0.6),
      ),
      maskEnd("sympathetic", rnd, foes),
    ],
    captions: [
      "the cast (10 energy, 1 s, 20 s recharge) on an ally: the ring at the caster's hand and a thread to the ally's head, not to a slot: nothing hangs. The mask forms over the body, the over-ghost at 1.15 r and the face pane half-made",
      "worn 8.8 s (rank 12; 8 on the wiki): the over-ghost, faceless, and the small silvered pane on its face with the mask-and-tear glyph; the renderer's brass ring outside it. A worn illusion carries its pane as a face, where a hex hangs it at the slot",
      "the beat: a foe lands a melee blow (the hex board's steel arc) and the face flares; the two foes adjacent to the bearer each shed three motes off the head, the 3 Energy lost; the one out of reach nothing. The adrenaline lost with it has no mark: the wire never names it",
      "the end: the mask thins and the hex board's dust rises at the feet, as every Illusion end does; the brass ring goes with the status. The Visage does not end on its beat: it keeps firing for as long as it is worn",
    ],
  });
}

// 7 Ancestor's Visage ------------------------------------------------------------------
{
  const rnd = prng(107);
  const foes = [
    { ...plain(F1), health: 0.7 },
    { ...plain(F2), health: 0.75 },
  ];
  const fan = /** @type {Pt} */ ([BEARER[0] - u(2.6), BEARER[1] - u(2.8)]);
  const both = (/** @type {MaskOpts} */ o = {}, /** @type {Partial<Actor>} */ more = {}) => ({
    ...masked(BEARER, "sympathetic", { rnd, ...o }, more),
    over:
      B.mask(BEARER, "sympathetic", { rnd, ...o }).over +
      B.maskPane(fan, "ancestors", { rnd, ...o }),
  });
  rows.push({
    name: "Ancestor's Visage: an ally, 8.8 s, the same beat as Sympathetic Visage with its own id, so the two stack",
    beats: [
      maskCast("ancestors", rnd, foes),
      scene({ actors: [both(), ...foes] }),
      scene({
        actors: [both({ lit: true }, { health: 0.65 }), ...foes],
        air:
          B.swing(F1, BEARER) +
          B.visageBeat(BEARER, [F1, F2], rnd, 0.6) +
          B.drain(F1, 3, rnd, 0.3) +
          B.drain(F2, 3, rnd, 0.3),
      }),
      scene({
        actors: [
          {
            ...masked(BEARER, "sympathetic", { rnd }, { health: 0.7 }),
            over:
              B.mask(BEARER, "sympathetic", { rnd }).over +
              B.maskPane(fan, "ancestors", { rnd, a: 0.4 }),
          },
          ...foes,
        ],
      }),
    ],
    captions: [
      "the cast (10 energy, 1 s, 20 s recharge): as Sympathetic Visage's. The glyph is the mask under three strokes, the elders' crown. Two ids, one trigger, the same numbers: the glyph is all that tells them apart, and it must",
      "worn, both Visages on one bearer: one over-ghost (one ghost per stand, never two in one place) and two face panes, the second fanned up and left of the first as the hex board fans a second pane at the slot. The brass ring is one ring: enchanted is a boolean",
      "the beat with both: one melee blow, both faces flare, and each adjacent foe sheds six motes, two energy-loss entries of 3 under two ids. The renderer draws one flare per Visage id and one drain per entry; this panel has them in the same tick",
      "the end of one: Ancestor's pane thinning out of the fan while Sympathetic's stays and the ghost stands: the ghost belongs to the stand, not to either hex, and goes when the last mask does",
    ],
  });
}

// 8 Illusion of Haste --------------------------------------------------------------------
{
  const rnd = prng(108);
  const lead = /** @type {Pt} */ ([BEARER[0] + R * 0.22, BEARER[1]]);
  const hasteWorn = (/** @type {number} */ a = 1, /** @type {Partial<Actor>} */ more = {}) => ({
    ...wear(
      { x: BEARER[0], y: BEARER[1], team: C.friend, enchanted: true, health: 0.8 },
      B.mask(lead, "haste", { rnd, a }),
    ),
    ...more,
  });
  rows.push({
    name: "Illusion of Haste: self, 9.8 s, you move 1.33 times as fast; when it ends, by any end, you are Crippled for 3 s",
    beats: [
      scene({
        actors: [
          {
            ...casting(BEARER),
            enchanted: false,
            over: B.mask(BEARER, "haste", { k: 0.5, rnd }).over,
          },
          plain(F1),
        ],
        air: selfRing(BEARER, rnd),
      }),
      scene({ actors: [hasteWorn(), plain(F1)] }),
      scene({
        actors: [hasteWorn(0.5, { health: 0.75 }), plain(F1)],
        air: B.shatter(BEARER, rnd, 1, 0.9, false) + B.maskOff(BEARER, rnd, 0.6) + B.hobble(BEARER),
      }),
      scene({
        actors: [{ ...plain(BEARER, C.friend), health: 0.75 }, plain(F1)],
        air: B.maskOff(BEARER, rnd, 1) + B.hobble(BEARER),
      }),
    ],
    captions: [
      "the cast (5 energy, 1 s, 8 s recharge) on yourself: the hex board's glyph ring at your own hand, no thread, the mask forming over your face. The glyph is the figure leaning forward with three speed lines behind it",
      "worn 9.8 s (rank 12; 10 on the wiki): the mask leads the body by a fifth of a radius, the one mask that does not sit square: the image runs ahead of the runner. No arc at the feet: the slowed arc is for slows, and a hastened body needs no cue beyond moving",
      "the other end: stripped. The pane shatters as the hex board's strip and the mask slides down off the face; the pink hobble under the heel is Crippled arriving, a stand-in for the condition's own cue. The strip costs you the 3 s just as the expiry does",
      "the end, 9.8 s later: the mask fallen to dust at the feet, the hobble under the heel for 3 s. Crippled is a status-applied entry of its own, so the renderer draws it from that, not from the enchantment's end",
    ],
  });
}

// 9 Illusion of Weakness ----------------------------------------------------------------
{
  const rnd = prng(109);
  rows.push({
    name: "Illusion of Weakness: self, no duration: you lose 202 Health on casting; when your Health drops below 25%, it ends and heals you for 202",
    beats: [
      scene({
        actors: [
          {
            ...casting(BEARER),
            health: 0.55,
            over: B.mask(BEARER, "weakness", { k: 0.6, rnd }).over,
          },
          plain(F1),
        ],
        air: selfRing(BEARER, rnd) + B.offer(BEARER, 6, rnd, 0.4, 1),
      }),
      maskWorn("weakness", rnd, {}, { health: 0.55 }, [plain(F1)]),
      scene({
        actors: [masked(BEARER, "weakness", { a: 0.5, rnd }, { health: 0.2 }), plain(F1)],
        air:
          B.swing(F1, BEARER) + B.dispel(BEARER, "over", rnd, 1) + B.offer(BEARER, 6, rnd, 0.5, -1),
      }),
      scene({
        actors: [{ ...plain(BEARER, C.friend), health: 0.55 }, plain(F1)],
        air: B.dust(feet(BEARER), R * 1.1, rnd, 0.8),
      }),
    ],
    captions: [
      "the cast (10 energy, 2 s, 30 s recharge): the self ring, the mask forming, and board A's feed stood on end: six Health motes rising from the chest into the face. The bar drops by 202 as they go: a sacrifice, and the mask holds what it took",
      "worn, with no clock: the mask with the hollow-chested glyph and the brass ring, for as long as it takes. The bar stays short by what the mask holds; nothing else moves. The one enchantment on the board whose duration is null",
      "the beat: a blow takes you under a quarter and the mask shatters as board A's dispel, the over-ghost into shards; the six motes fall back from the face into the chest, the 202 returned, the bar climbing. The trigger only ends the mask; the end is what heals",
      "after: the bare body, the bar back where it was before the cast, dust at the feet. A strip before the quarter gives the same heal: any end pays it; the catalog's end trigger does not ask why",
    ],
  });
}

// 10 Illusionary Weaponry (elite) -----------------------------------------------------
{
  const rnd = prng(110);
  const near = /** @type {Pt} */ ([142, 118]);
  rows.push({
    name: "Illusionary Weaponry (elite): self, 30 s: your melee attacks deal no weapon damage; each lands 52 typeless, never missing, never blocked",
    beats: [
      scene({
        actors: [
          { ...casting(BEARER), over: B.mask(BEARER, "weaponry", { k: 0.5, rnd }).over },
          plain(near),
        ],
        air: selfRing(BEARER, rnd),
      }),
      maskWorn("weaponry", rnd, {}, {}, [plain(near)]),
      scene({
        actors: [masked(BEARER, "weaponry", { rnd }), { ...plain(near), health: 0.6 }],
        air: B.ghostBlow(BEARER, near) + B.spark(head(near), 1.6, 1),
      }),
      scene({
        actors: [
          masked(BEARER, "weaponry", { rnd }),
          { ...plain(near), health: 0.6, over: B.band(near, {}).over },
        ],
        air: B.ghostBlow(BEARER, near) + B.spark(head(near), 1.6, 1),
      }),
    ],
    captions: [
      "the cast (5 energy, 1 s, 10 s recharge): the self ring and the mask forming, its pane gold-edged for the elite's first second. The glyph is the figure with an arm raised to strike and the arm's ghost beside it",
      "worn 30 s, flat at every rank: the mask with the raised-arm glyph, the brass ring, and the gold edge gone after its second. The body's own weapon is still in hand; what it does is the mask's",
      "the beat: the blow. The hex board's steel arc at the hand in glass and lilac instead of steel, with the arm's ghost a half-beat behind it, and the pink spark at the foe's head: 52 typeless, a damage entry under the enchantment's id, one per blow",
      "the other case: the foe is in a stance (the hoop) and the blow lands anyway. The image's arm is never blocked and never misses: no attack-blocked, no attack-missed, nothing to float. The spark is the only float the blow has",
    ],
  });
}

// 11 Distortion ---------------------------------------------------------------------------
{
  const rnd = prng(111);
  const foes = [{ ...plain(F1), health: 0.7 }];
  rows.push({
    name: "Distortion: a stance, 4.2 s: you block 75% of attacks; each block costs 2 Energy, and if you cannot pay, the stance ends",
    beats: [
      scene({
        actors: [{ ...plain(BEARER, C.friend), over: B.distort(BEARER, { k: 0.5 }) }, ...foes],
      }),
      scene({ actors: [{ ...plain(BEARER, C.friend), over: B.distort(BEARER) }, ...foes] }),
      scene({
        actors: [{ ...plain(BEARER, C.friend), over: "" }, ...foes],
        air: B.distortBlock(BEARER, F1, rnd, 0.6),
      }),
      scene({
        actors: [
          { ...plain(BEARER, C.friend), over: B.distort(BEARER, { a: 0.4, t: 0.4 }) },
          ...foes,
        ],
        air:
          B.swing(F1, BEARER) +
          B.band(BEARER, { lit: true, a: 0.6 }).over +
          B.dust(feet(BEARER), R, rnd, 0.6),
      }),
    ],
    captions: [
      "the cast (5 energy, instant, 8 s recharge): the renderer's stance hoop forming over the shoulders, the first Illusion mark in the stance band, and the over-ghost splitting in two as it forms. No pane: a stance is the body refusing to be where it is",
      "worn 4.2 s (rank 12; 4 on the wiki): the glass hoop with its two clasps and the two faceless ghosts a sixth of a radius apart. No brass ring: a stance is not an enchantment. The split is the tell from across the map, the hoop says stance up close",
      "the beat: the foe's steel arc meets the split image, which jumps apart (twice the offset) and the hoop flares; two motes rise off the head, the 2 Energy paid. The block is on the wire (attack-blocked floats today); the flare is the client's join to the stance worn",
      "the other end: a block you cannot pay for. The arc comes in, the hoop flares and goes, the two ghosts snap back onto the body and thin, dust at the feet: status-expired in the block's own tick. The expiry at 4.2 s is the same frame without the arc",
    ],
  });
}

// 12 Signet of Illusions (elite) --------------------------------------------------------
{
  const rnd = prng(112);
  const foes = [{ ...plain(F1), health: 0.7 }];
  rows.push({
    name: "Signet of Illusions (elite): self, 2 s cast, 5 s recharge: your next 3 spells use your Illusion Magic rank, whatever their attribute",
    beats: [
      scene({
        actors: [{ ...casting(BEARER), over: B.seal(BEARER, 0.5) }, ...foes],
      }),
      scene({
        actors: [{ ...plain(BEARER, C.friend), over: B.sigil(BEARER, 3), elite: true }, ...foes],
      }),
      scene({
        actors: [{ ...casting(BEARER, C.friend, 0.5), over: B.sigil(BEARER, 2) }, ...foes],
        air: B.castHex(BEARER, F1, rnd),
      }),
      scene({
        actors: [{ ...casting(BEARER, C.friend, 0.9), over: B.sigil(BEARER, 0, 0.5) }, ...foes],
        air: B.castHex(BEARER, F1, rnd) + B.dust(feet(BEARER), R * 0.9, rnd, 0.6),
      }),
    ],
    captions: [
      "the cast (no cost, 2 s, 5 s recharge): the hex board's seal forming at the chest, no glyph ring: a signet casts nothing. The glyph, on the sheet, is the signet's diamond with a small mask in it: the signet that wears a face",
      "worn: the seal with three glass pips in an arc over it, the gold edge for the elite's first second. The pips are the spells left; three, because the catalog says three. Charges are not in the snapshot: the count is drawn, not read",
      "the beat: a spell cast under it, the hex board's ring and thread as ever, and one pip gone plum: two left. Nothing on the wire says a spell borrowed the attribute; the client counts the bearer's own casts since the seal formed, a join on the log",
      "the third spell: the last pip goes and the seal with it, to dust, in the spell's own tick: the signet's end is logged under that spell's id, not the signet's. The renderer ends the mark on status-expired and need not count at all",
    ],
  });
}

// ---- the extra rows --------------------------------------------------------------------

/** The kit on one floor: a burden trailing, a Visage flaring under a blow, Distortion split. @param {Rnd} rnd */
const kitOn = (rnd) =>
  scene({
    actors: [
      plain(CASTER, C.friend),
      burdened(FOE, "imagined", { rnd }, { health: 0.7 }),
      masked(TGT, "sympathetic", { lit: true, rnd }, { health: 0.7 }),
      { ...plain(ADJ), health: 0.65 },
      { ...plain(NEAR, C.friend), over: B.distort(NEAR, { t: 2, lit: true }) },
    ],
    air:
      B.slowed(FOE, TGT, 0.9) +
      B.swing(ADJ, TGT) +
      B.visageBeat(TGT, [ADJ], rnd, 0.6) +
      B.drain(NEAR, 2, rnd, 0.5),
  });

/** The twelve glyphs on silvered panes at 3.6x, named, six across. @param {Array<[Glyph, string]>} list @param {Rnd} rnd */
const glyphSheet = (list, rnd) => {
  let s = "";
  const cols = 6;
  const step = 40;
  list.forEach(([g, name], i) => {
    const col = i % cols,
      row = Math.floor(i / cols);
    const cx = 25 + col * step,
      cy = 46 + row * 100;
    const sl = B36.slot([0, 0]);
    const b = /** @type {Pt} */ ([cx - sl[0], cy - sl[1]]);
    s += B36.mark(b, g, { kind: "frosted", rnd, elite: ELITE.has(g) }).over;
    s += text(cx - 18, cy + 40, name, 8, C.inkDim);
  });
  return s;
};

/** The stack: all four stands on one body at 2.4x, one ghost per stand. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([125, 128]);
  const rnd = prng(500);
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(b), hexed: true, health: 0.5 },
        {
          under: K2.phantasm(b, "behind") + B2.trail(b, rnd),
          over: K2.mark(b, "nightmare", { fan: 2, rnd }).over + K2.feed(b, 6, rnd, 0.3),
        },
        {
          under: "",
          over:
            M2.mark(b, "clumsiness", { kind: "cocked", fan: 1, rnd }).over +
            M2.phantasm(b, "ahead"),
        },
        { under: "", over: B2.mark(b, "imagined", { kind: "frosted", rnd }).over },
        B2.mask(b, "soothing", { rnd }),
      ),
    ],
    air: limitRing(b, 2.4),
  });
};

/** A 4v4 at game zoom, 1 px per unit. @param {Rnd} rnd */
const crowd = (rnd) => {
  const Z = 1 / S;
  const P = (/** @type {number} */ x, /** @type {number} */ y) => /** @type {Pt} */ ([x, y]);
  const f1 = P(70, 120),
    f2 = P(100, 150),
    f3 = P(60, 170),
    f4 = P(110, 100),
    e1 = P(200, 110),
    e2 = P(235, 140),
    e3 = P(260, 100),
    e4 = P(215, 175);
  const inner = scene({
    Z: 1,
    actors: [
      casting(f1),
      wear(
        { ...plain(f2, C.friend), enchanted: true },
        B1.mask(f2, "sympathetic", { rnd, lit: true }),
      ),
      { ...plain(f3, C.friend, 0.7), over: B1.distort(f3) },
      wear(
        { ...plain(f4, C.friend), enchanted: true, elite: true },
        B1.mask(f4, "weaponry", { rnd, elite: true }),
      ),
      { ...hexed(e1, trailMark(B1, e1, "imagined", { rnd })), health: 0.6 },
      { ...hexed(e2, trailMark(B1, e2, "shared", { rnd })), health: 0.55, cast: 0.5 },
      { ...hexed(e3, trailMark(B1, e3, "ethereal", { a: 0.5, rnd })), health: 0.7 },
      { ...plain(e4), health: 0.65 },
    ],
    air:
      B1.slowed(e1, f4, 0.9) +
      B1.dragBar(e2, 0.5, 1.33, 1) +
      B1.chainBreak(e3, rnd, 1) +
      B1.returnMotes(e3, f1, rnd, 0.5, 4) +
      B1.swing(e4, f2) +
      B1.visageBeat(f2, [e4], rnd, 0.6) +
      B1.ghostBlow(f4, e1) +
      B1.spark(B1.head(e1), 1.6, 1),
  });
  return `<g transform="translate(${f(PW / 2)} ${f(PH / 2)}) scale(${f(Z * 1.4)}) translate(${f(-165)} ${f(-138)})">${inner}</g>`;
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
const HEADS = ["cast / the mark forms", "worn", "the beat / the test", "end / the other case"];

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

extraRow(
  rows.length,
  "Floors: the kit (a burden trailing, a Visage flaring under a blow, Distortion split at a block) on the two palest and the two darkest shipped floors",
  [
    [
      kitOn(prng(201)),
      `heavenly ground ${HEAVENLY.fill}: the plum edge holds the panes and the chain's cord; the trailing ghost sits under the red body, so its lilac reads against the foe, not the pale stone. The hoop is glass on glass here and leans on its clasps`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202)),
      `wet sand ${WET_SAND.fill}: the chain's glass links are the thing to watch, glass on sand; the plum cord carries them where they do not. The mask's face pane reads as a pane by its silver bar`,
      WET_SAND,
    ],
    [
      kitOn(prng(203)),
      `Training Ground grass ${TRAIN.fill}: the plum sinks, the lilac carries the ghosts and the glass the panes, links and hoop. The chain lies on the ground: its glass links keep it off the dark floor where a plum cord alone would go`,
      TRAIN,
    ],
    [
      kitOn(prng(204)),
      `the hall ${HALL.fill}, the darkest floor: the ghosts, the chain and the split read best here, lilac and glass on near-black; the motes off the heads are the brightest thing in the panel on every floor`,
      HALL,
    ],
  ],
);

{
  const rnd = prng(301);
  /** @type {Array<[Glyph, string]>} */
  const sheet = [
    ["imagined", "Imagined"],
    ["ethereal", "Ethereal"],
    ["kitah", "Kitah's"],
    ["shared", "Shared"],
    ["soothing", "Soothing"],
    ["sympathetic", "Sympath."],
    ["ancestors", "Ancest."],
    ["haste", "Haste"],
    ["weakness", "Weakness"],
    ["weaponry", "Weaponry"],
    ["distortion", "Distort."],
    ["illusions", "Signet"],
  ];
  const b = /** @type {Pt} */ ([125, 128]);
  const maskClose = scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(b, C.friend), enchanted: true, health: 0.7 },
        B2.mask(b, "sympathetic", { rnd }),
      ),
    ],
    air: limitRing(b, 2.4),
  });
  extraRow(
    rows.length + 1,
    "Reads apart: the twelve glyphs at 3.6x, the mask at 2.4x, the stack with boards A and B at 2.4x, and a 4v4 at game zoom",
    [
      [
        glyphSheet(sheet, rnd),
        "every glyph is the phantasm burdened or the mask: bent under a sack, shedding beads, dragging a weight, two under a yoke, under a slow wave; the mask with a tear, under a crown; leaning fast, hollow-chested, arm raised, rippled, in the signet's diamond. Gold on the elites",
        STUDY,
      ],
      [
        maskClose,
        "the mask at 2.4x: the over-ghost at 1.15 r with its plum fill thinned so the body's team ring shows through, no face of its own; the face pane 4.6 u square at the ghost's head with the silver bar, the glyph at 0.7; the brass ring outside, inside the r+6 limit",
        STUDY,
      ],
      [
        stackClose(),
        "all four stands on one body (2.4x): a Nightmare behind and fed, a Clumsiness ahead, an Imagined Burden trailing on its chain, Soothing Images over as a mask; three panes fanned at the slot. One ghost per stand, four ghosts at most, never two in one place",
        STUDY,
      ],
      [
        crowd(rnd),
        "a 4v4 at game zoom (1 px/unit): Imagined Burden trailing on one foe, Shared Burden dragging a cast on the next, Ethereal Burden ending on the third with its thread home; ours wear a flaring Visage, Distortion, and the elite's mask landing a ghost blow",
        STUDY,
      ],
    ],
  );
}

{
  const rnd = prng(401);
  const b = /** @type {Pt} */ ([125, 128]);
  const still1 = scene({
    Z: 2.4,
    actors: [burdened(b, "imagined", { k: 0.5, rnd }, { health: 0.7 }, B2)],
    air: B2.thread([b[0] - 140, b[1] + 30], B2.slot(b)),
  });
  const still2 = scene({
    actors: [
      masked(BEARER, "sympathetic", { lit: true, rnd }, { health: 0.65 }),
      { ...plain(F1), health: 0.7 },
      { ...plain(F2), health: 0.75 },
    ],
    air: B.swing(F1, BEARER) + B.visageBeat(BEARER, [F1, F2], rnd, 0.6),
  });
  const still3 = scene({
    actors: [
      { ...plain(BEARER, C.friend), over: "" },
      { ...plain(F1), health: 0.7 },
    ],
    air: B.distortBlock(BEARER, F1, rnd, 0.6),
  });
  const s1 = /** @type {Pt} */ ([70, 125]),
    s2 = /** @type {Pt} */ ([180, 125]);
  const still4 = scene({
    Z: 2.4,
    actors: [
      burdened(s1, "ethereal", { a: 0.45, rnd }, { health: 0.6 }, B2),
      { ...plain(s2, C.friend), health: 0.75 },
    ],
    air:
      B2.leave(s1, rnd, 0.5) +
      B2.chainBreak(s1, rnd, 1) +
      B2.returnMotes(s1, /** @type {Pt} */ ([s1[0] - 60, s1[1] + 20]), rnd, 0.5, 4) +
      B2.maskOff(s2, rnd, 0.7) +
      B2.hobble(s2),
  });
  extraRow(
    rows.length + 2,
    "Reduced motion: the cast, the Visage's beat, the block and the ends as stills",
    [
      [
        still1,
        "reduced motion, the cast (2.4x): the pane half-formed at the end of the thread, the ghost half-way out of the body toward its heels and the chain half laid, for the cast's first 300 ms, then the worn frame. No ring spins, no link swings",
        STUDY,
      ],
      [
        still2,
        "reduced motion, the Visage's beat as one frame: the faint arc, the face lit, the three motes off each adjacent head held at mid-column for 300 ms, then the worn frame. Nothing rises and nothing drifts",
        STUDY,
      ],
      [
        still3,
        "reduced motion, the block: the arc, the split image at twice its offset, the hoop lit and the two motes held over the head for 300 ms, then the worn frame with the image back at its resting split. The hoop never pulses",
        STUDY,
      ],
      [
        still4,
        "reduced motion, the ends (2.4x): left, Ethereal Burden expiring, the pane half gone, the links in the air, the motes half-way up the thread, one frame; right, Illusion of Haste ending, the mask half-way down the body and the hobble already under the heel",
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
    "#5273 Mesmer slice 4, board C: Illusion Magic, the burden and the mask. The ghost chained at the heels, and the ghost worn",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.4x, glyphs 3.6x, the 4v4 at 1 px/unit. Numbers are the catalog's at rank 12; where the wiki differs the caption says so`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `glass ${ARCANE.glass} · pane ${ARCANE.pane} · pink ${ARCANE.pink} (damage, the spark; the hobble) · plum ${ARCANE.plum} (every edge, the ghost, the chain's cord) · brass ${BRASS} is the enchantment ring · gold ${GOLD} is the elite edge`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "violet #a77bff is the renderer's hex halo, never a mark · the ghost is plum under lilac, the mask's thinned so the team ring shows · the slowed arc, the hoop and the hobble stand in for the renderer's cues",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u, adjacent 40 u, in the area 109 u · pane 5.2×7.2 u at the slot, silver bar lower right · trailing ghost at (-1.35 r, 0.15 r) under the body · mask 1.15 r over it, face pane 4.6 u · ${f(u(1))} px per unit`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-arcane-burden-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
