// The Arcane misstep study board: Mesmer slice 4 of #5273, board B, the
// twelve Illusion Magic skills where the foe strikes the image: the misstep
// hexes (Clumsiness, Ineptitude, Wandering Eye), the ones that bite when the
// foe is stopped or marked (Frustration, Fragility, Fevered Dreams,
// Calculated Risk), the drags (Arcane Conundrum, Confusing Images, Sum of
// All Fears), Air of Disenchantment, and the one signet, Signet of
// Clumsiness. Row 0 is the language (the phantasm ahead of the body, the
// misstep, the three silhouettes and the strike pane, the drag bars), then
// a row of four beats per skill (the cast, worn, the beat or the test, the
// end or the other case), then the floors, the glyph sheet with the stack
// and a 4v4 at game zoom, and the reduced-motion stills. The shapes live in
// `arcane-misstep-vocab.mjs` on top of board A's `arcane-illusion-vocab.mjs`;
// `node scripts/assets/5273-arcane-misstep-study.mjs` writes
// docs/art/5273-arcane-misstep-study.png.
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
import { arcaneIllusionVocab } from "./arcane-illusion-vocab.mjs";
import { arcaneMisstepVocab } from "./arcane-misstep-vocab.mjs";
import { arcaneStatusVocab } from "./arcane-status-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {import("./arcane-misstep-vocab.mjs").MisstepGlyph} Glyph */
/** @typedef {import("./arcane-illusion-vocab.mjs").IllusionGlyph} IllGlyph */
/** @typedef {import("./arcane-illusion-vocab.mjs").IllusionMarkOpts} MarkOpts */
/** @typedef {import("./arcane-status-vocab.mjs").Kind} Kind */

const S = 1.4;
const PW = 250;
const PH = 220;
const M = arcaneMisstepVocab(S);
const M2 = arcaneMisstepVocab(2.4); // the close-ups
const M20 = arcaneMisstepVocab(2); // row 0, the four bodies in one panel
const M1 = arcaneMisstepVocab(1); // game zoom
const M36 = arcaneMisstepVocab(3.6); // the glyph sheet
const K = arcaneIllusionVocab(S); // board A's kit, for the comparisons
const K2 = arcaneIllusionVocab(2.4);
const D2 = arcaneStatusVocab(2.4); // the hex board's Domination panes, for the stack
const { u, BODY, R, TAU, ARCANE, GOLD, TRAIN, HALL, WET_SAND, HEAVENLY, hand, head } = M;
const BRASS = "#e8c27a";
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

/** The silhouette each hex's pane wears: cocked triggers and goes, whole triggers and stays, frosted only sits. @type {Record<Glyph, Kind>} */
const KIND = {
  clumsiness: "cocked",
  ineptitude: "cocked",
  wandering: "cocked",
  signet: "cocked",
  frustration: "whole",
  fragility: "whole",
  fevered: "whole",
  risk: "whole",
  conundrum: "frosted",
  confusing: "frosted",
  sum: "frosted",
  disenchant: "frosted",
};
const ELITE = new Set(/** @type {Glyph[]} */ (["ineptitude", "fevered", "disenchant"]));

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
  if (o.down) return (o.under ?? "") + M.fallen([x, y], o.team) + (o.over ?? "");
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
/**
 * The misstep mark: the silvered pane at the slot with this board's glyph,
 * in the hex's silhouette, and the phantasm standing ahead of the body,
 * over it: it is between the foe and whatever the foe strikes at. `o.k`
 * forms both; `o.a` fades both.
 * @param {ReturnType<typeof arcaneMisstepVocab>} V @param {Pt} b @param {Glyph} glyph @param {MarkOpts} [o]
 */
const image = (V, b, glyph, o = {}) => {
  const k = o.k ?? 1,
    a = o.a ?? 1;
  const opts = { kind: KIND[glyph], elite: ELITE.has(glyph), ...o };
  return /** @type {Mark} */ ({
    under: "",
    over: V.mark(b, glyph, opts).over + V.phantasm(b, "ahead", { k, a }),
  });
};
/** Board A's mark for the comparisons: the pane and the ghost behind, `pips` motes feeding it. @param {Pt} b @param {IllGlyph} glyph @param {number} pips @param {Rnd} rnd @param {MarkOpts} [o] */
const illusion = (b, glyph, pips, rnd, o = {}) => {
  const V = o.k !== undefined && o.k < 0.9 ? K : K;
  return /** @type {Mark} */ ({
    under: V.phantasm(b, "behind", { k: o.k ?? 1, a: o.a ?? 1 }),
    over: V.mark(b, glyph, o).over + (pips > 0 ? V.feed(b, pips, rnd, 0.3, o.a ?? 1) : ""),
  });
};
/** A hexed foe at `b` wearing the misstep hex `glyph`. @param {Pt} b @param {Glyph} glyph @param {MarkOpts} [o] @param {Partial<Actor>} [more] */
const miss = (b, glyph, o = {}, more = {}) => ({
  ...hexed(b, image(M, b, glyph, o)),
  elite: ELITE.has(glyph) && (o.k ?? 1) >= 0.9 && !(o.a !== undefined && o.a < 0.9),
  ...more,
});
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k, health });
/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;
/**
 * A condition's cue standing in: a pink notch at the chest for the Deep
 * Wound. In game `body-conditions.ts` draws it; the board shows where it
 * lands. @param {Pt} b @param {number} [a] @param {number} [Z]
 */
const wound = (b, a = 1, Z = S) => {
  const r = BODY * Z;
  return line(
    [
      [b[0] - r * 0.3, b[1] - r * 0.1],
      [b[0], b[1] + r * 0.3],
      [b[0] + r * 0.3, b[1] - r * 0.1],
    ],
    ARCANE.pink,
    1.6 * Z,
    0.9 * a,
  );
};

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([52, 140]);
const FOE = /** @type {Pt} */ ([128, 120]);
const ADJ = /** @type {Pt} */ ([172, 158]); // adjacent to the foe (42 u)
const NEAR = /** @type {Pt} */ ([186, 72]); // nearby, not adjacent (54 u)
const TGT = /** @type {Pt} */ ([206, 108]); // ours, blue: what the foe swings at

/** The cast beat: the hand ring, the thread, the pane forming and the phantasm stepping out ahead. @param {Glyph} g @param {Rnd} rnd @param {MarkOpts} [o] @param {Actor[]} [others] */
const castBeat = (g, rnd, o = {}, others = []) =>
  scene({
    actors: [
      casting(CASTER),
      plain(TGT, C.friend),
      hexed(FOE, M.mark(FOE, g, { k: 0.5, kind: KIND[g], elite: ELITE.has(g), rnd, ...o })),
      ...others,
    ],
    air: M.castMisstep(CASTER, FOE, rnd, 0.5),
  });
/** The worn beat: the pane and the ghost ahead; the foe has not swung yet. @param {Glyph} g @param {Rnd} rnd @param {MarkOpts} [o] @param {Partial<Actor>} [more] @param {Actor[]} [others] @param {string} [air] */
const wornBeat = (g, rnd, o = {}, more = {}, others = [], air = "") =>
  scene({
    actors: [
      plain(CASTER, C.friend),
      plain(TGT, C.friend),
      miss(FOE, g, { rnd, ...o }, { health: 0.7, ...more }),
      ...others,
    ],
    air,
  });
/** The plain end: the pane dissolving to dust, the phantasm thinning with it. @param {Glyph} g @param {Rnd} rnd @param {MarkOpts} [o] @param {Actor[]} [others] */
const leaveBeat = (g, rnd, o = {}, others = []) =>
  scene({
    actors: [
      plain(CASTER, C.friend),
      plain(TGT, C.friend),
      miss(FOE, g, { a: 0.4, rnd, ...o }, { health: 0.6 }),
      ...others,
    ],
    air: M.leave(FOE, rnd, 0.6),
  });
/**
 * The misstep beat: the foe swings at our body and the ghost ahead takes
 * the blow and shatters; `snap` for a hex that cancels the attack, the
 * pane shattering for one that ends. @param {Glyph} g @param {Rnd} rnd @param {{ snap?: boolean, ends?: boolean, k?: number, over?: string, air?: string, others?: Actor[] }} [o]
 */
const misstepBeat = (g, rnd, o = {}) => {
  const k = o.k ?? 1;
  const ends = o.ends ?? true;
  return scene({
    actors: [
      plain(CASTER, C.friend),
      plain(TGT, C.friend),
      {
        ...hexed(FOE, ends ? { under: "", over: "" } : M.mark(FOE, g, { kind: KIND[g], rnd })),
        health: 0.55,
        over: (ends ? "" : M.mark(FOE, g, { kind: KIND[g], rnd }).over) + (o.over ?? ""),
      },
      ...(o.others ?? []),
    ],
    air:
      M.misstep(FOE, TGT, rnd, k) +
      ((o.snap ?? false) ? M.snap(FOE, TGT) : "") +
      (ends ? M.shatter(FOE, rnd, k, 0.9, false) : "") +
      (o.air ?? ""),
  });
};

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const s1 = /** @type {Pt} */ ([30, 132]),
    s2 = /** @type {Pt} */ ([92, 132]),
    s3 = /** @type {Pt} */ ([156, 132]),
    s4 = /** @type {Pt} */ ([220, 132]);
  const d1 = /** @type {Pt} */ ([48, 130]),
    d2 = /** @type {Pt} */ ([126, 130]),
    d3 = /** @type {Pt} */ ([204, 130]);
  const m = /** @type {Pt} */ ([96, 128]),
    mt = /** @type {Pt} */ ([214, 112]);
  rows.push({
    name: "Arcane, deceived again: board A's silvered pane and phantasm, but the ghost stands ahead of the body, where the foe's blow falls",
    beats: [
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          hexed(FOE, illusion(FOE, "phantasm", 5, rnd, { rnd })),
          miss(ADJ, "clumsiness", { rnd }, { health: 0.7 }),
        ],
      }),
      scene({
        Z: 2.4,
        actors: [{ ...plain(m), hexed: true, health: 0.55 }, plain(mt, C.friend)],
        air: M2.misstep(m, mt, rnd, 0.9) + M2.snap(m, mt),
      }),
      scene({
        Z: 2,
        actors: [
          wear(
            { ...plain(s1), bar: false },
            { under: "", over: M20.mark(s1, "clumsiness", { kind: "cocked", rnd }).over },
          ),
          wear(
            { ...plain(s2), bar: false },
            { under: "", over: M20.mark(s2, "frustration", { kind: "whole", rnd }).over },
          ),
          wear(
            { ...plain(s3), bar: false },
            { under: "", over: M20.mark(s3, "confusing", { kind: "frosted", rnd }).over },
          ),
          { ...plain(s4), bar: false },
        ],
        air: M20.signetPane(s4, 1, 1, rnd),
      }),
      scene({
        actors: [
          { ...miss(d1, "sum", { rnd }), cast: 0.4 },
          { ...miss(d2, "frustration", { rnd }), cast: 0.4 },
          { ...miss(d3, "conundrum", { rnd }), cast: 0.4 },
        ],
        air: M.dragBar(d1, 0.4, 1.33) + M.dragBar(d2, 0.4, 1.5) + M.dragBar(d3, 0.4, 2),
      }),
    ],
    captions: [
      "left foe: board A's Phantasm, the ghost up and behind, fed from the head. Right: Clumsiness, the same pane and ghost, but standing ahead at (0.7 r, 0.25 r), over the body, between the foe and the blue body it would strike. Nothing feeds it",
      "the misstep (2.4x): the foe swings at ours, the steel arc at its hand; the ghost ahead is what the arc passes through, and it shatters into board A's dispel shards. The pink spark at the foe's own head is the damage",
      "the three silhouettes (2x, no ghosts): cocked for Clumsiness (triggers and goes), whole for Frustration (triggers and stays), frosted for Confusing Images (sits). Right, the signet strike pane at the head, not silvered",
      "the drags: a lilac bar above the cast bar, the width the cast would have had, fading right where the cast is behind. Sum of All Fears 1.33x, Frustration 1.5x, Arcane Conundrum 2x: the multiplier is the lilac against the blue",
    ],
  });
}

// 1 Clumsiness ----------------------------------------------------------------------
{
  const rnd = prng(101);
  rows.push({
    name: "Clumsiness: for 4 s, the foe and each adjacent foe's next attack is cancelled and deals 66 damage to its owner; the hex ends",
    beats: [
      castBeat("clumsiness", rnd, {}, [
        hexed(ADJ, M.mark(ADJ, "clumsiness", { k: 0.5, kind: "cocked", rnd })),
      ]),
      wornBeat("clumsiness", rnd, {}, {}, [miss(ADJ, "clumsiness", { rnd }, { health: 0.7 })]),
      misstepBeat("clumsiness", rnd, {
        snap: true,
        others: [miss(ADJ, "clumsiness", { rnd }, { health: 0.7 })],
      }),
      leaveBeat("clumsiness", rnd, {}, [miss(ADJ, "clumsiness", { a: 0.4, rnd }, { health: 0.7 })]),
    ],
    captions: [
      "the cast (10 energy, 2 s, 12 s recharge): the hex board's glyph ring at the hand and the thread to the slot; the pane forms cocked and the ghost steps out ahead. The adjacent foe gets the same without a thread",
      "worn 4 s, flat at every rank: two cocked panes, two ghosts ahead. The glyph is the figure mid-stumble, one leg out. Nothing happens until one of them attacks; four seconds is short, and most wearers never do",
      "the beat (attack-interrupted, then 66 typeless): the swing begun and snapped over the hand, the ghost ahead shattered by it, the pane gone to shards with it (cocked: it triggers and goes), the spark at the head",
      "the end: the four seconds pass unswung, and the pane dissolves to the feet as every Arcane hex does, the ghost thinning with it. On both at once: the area's copies were cast together and expire together",
    ],
  });
}

// 2 Ineptitude -------------------------------------------------------------------------
{
  const rnd = prng(102);
  rows.push({
    name: "Ineptitude (elite): for 4 s, the foe and each adjacent foe's next attack deals 114 damage to its owner and Blinds it for 10 s; the hex ends",
    elite: true,
    beats: [
      castBeat("ineptitude", rnd, {}, [
        hexed(ADJ, M.mark(ADJ, "ineptitude", { k: 0.5, kind: "cocked", elite: true, rnd })),
      ]),
      wornBeat("ineptitude", rnd, {}, {}, [miss(ADJ, "ineptitude", { rnd }, { health: 0.7 })]),
      misstepBeat("ineptitude", rnd, {
        k: 0.8,
        over: M.blind(FOE, 0.8),
        others: [miss(ADJ, "ineptitude", { rnd }, { health: 0.7 })],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          { ...plain(FOE), health: 0.4, over: M.blind(FOE) },
          miss(ADJ, "ineptitude", { rnd }, { health: 0.7 }),
        ],
      }),
    ],
    captions: [
      "the cast (10 energy, 1 s, 15 s recharge): Clumsiness' cast with the gold edge of an elite on the pane. The glyph is the stumbling figure with a bar across its eyes: what it will lose. The adjacent copy wears the gold too",
      "worn 4 s: the elite's gold ring at r+5 for its first second, as on every board. Two bearers, cocked; the only read against Clumsiness at game zoom is the gold and, once it triggers, what is left on the body",
      "the beat (the attack lands, then 114 typeless and Blind 10 s): no snap, the swing goes through; the ghost shatters, the pane with it, the spark is the board's biggest, and the dark band across the head is Blind's cue arriving",
      "after: the triggered one stands blind and bare, its pane and its ghost gone; the adjacent one still carries both, gold-edged, waiting for its own swing. Each copy ends on its own bearer's attack, not on the first",
    ],
  });
}

// 3 Signet of Clumsiness --------------------------------------------------------------
{
  const rnd = prng(103);
  const b = /** @type {Pt} */ ([76, 125]),
    b2 = /** @type {Pt} */ ([176, 125]);
  rows.push({
    name: "Signet of Clumsiness: if the foe is attacking, adjacent foes using an attack skill are knocked down, then every adjacent foe is interrupted for 51 damage",
    beats: [
      scene({
        actors: [
          { ...plain(CASTER, C.friend), over: M.seal(CASTER) },
          plain(TGT, C.friend),
          { ...plain(FOE), health: 0.7 },
          { ...plain(ADJ), cast: 0.5, health: 0.7 },
        ],
        air: M.swing(FOE, TGT) + M.thread(hand(CASTER, FOE), head(FOE), 0.6),
      }),
      scene({
        actors: [
          { ...plain(CASTER, C.friend), over: M.seal(CASTER, 0.6) },
          plain(TGT, C.friend),
          { ...plain(FOE), down: true, health: 0.5 },
          { ...plain(ADJ), health: 0.55 },
        ],
        air:
          M.signetPane(FOE, 1, 1, rnd) +
          M.knockDust(FOE, rnd) +
          M.spark(head(FOE), 2.4, 1) +
          M.signetPane(ADJ, 1, 0.8, rnd) +
          M.snap(ADJ, TGT) +
          M.spark(head(ADJ), 2.0, 1),
      }),
      scene({
        actors: [
          { ...plain(CASTER, C.friend), over: M.seal(CASTER, 0.9, true) },
          plain(TGT, C.friend),
          { ...plain(FOE), health: 0.7 },
          { ...plain(ADJ), cast: 0.5, health: 0.7 },
        ],
      }),
      scene({
        Z: 2.4,
        actors: [
          { ...plain(b), health: 0.5 },
          wear({ ...plain(b2), hexed: true, health: 0.6 }, image(M2, b2, "clumsiness", { rnd })),
        ],
        air: M2.signetPane(b, 1, 1, rnd) + M2.spark(head(b), 2.4, 1) + limitRing(b, 2.4),
      }),
    ],
    captions: [
      "the signet (no cost, 0.25 s, 12 s recharge): the hex board's seal at the caster's chest and a thread to the foe's head, no glyph ring: nothing is cast. Usable only while the target swings: the steel arc at its hand is the condition",
      "the strike: the pane at the head point, 20 u wide, with the signet glyph, on every adjacent foe; it does not stay. The attacker, mid attack skill, goes down, dust at its feet; the adjacent caster is snapped instead. Both take 51",
      "the other case: the target is not attacking. The signet is still used, its 0.25 s and 12 s recharge spent, and the catalog's 'if' fails (effect-skipped, requirement target-attacking): nothing fires. The seal greys; PvP #2367",
      "close (2.4x): the strike pane against a silvered one. Left, the signet's at the head: the hex board's pane, no silver bar, no ghost, gone with the spark. Right, Clumsiness' at the slot: silvered, cocked, the ghost ahead",
    ],
  });
}

// 4 Wandering Eye ---------------------------------------------------------------------
{
  const rnd = prng(104);
  rows.push({
    name: "Wandering Eye: for 4 s, the foe's next attack is cancelled and deals 76 damage to it and to every foe nearby; the hex ends",
    beats: [
      castBeat("wandering", rnd),
      wornBeat("wandering", rnd, {}, {}, [plain(ADJ, C.foe, 0.7), plain(NEAR, C.foe, 0.7)]),
      misstepBeat("wandering", rnd, {
        snap: true,
        others: [
          { ...plain(ADJ), health: 0.55 },
          { ...plain(NEAR), health: 0.55 },
        ],
        air: M.spark(head(ADJ), 2.0, 0.9) + M.spark(head(NEAR), 2.0, 0.9),
      }),
      leaveBeat("wandering", rnd, {}, [plain(ADJ, C.foe, 0.7), plain(NEAR, C.foe, 0.7)]),
    ],
    captions: [
      "the cast (10 energy, 2 s, 12 s recharge): one target, no area copy; the pane cocked, the ghost ahead. The glyph is the stumbling figure looking away, its face turned to the side: it will strike where it is not looking",
      "worn 4 s: a single bearer among plain foes. Nothing on the others yet; the splash is the beat's, not the mark's. Against Clumsiness the only read while worn is the glyph",
      "the beat (attack-interrupted, 76 to the bearer, 76 to every other foe nearby): the snap, the ghost shattered, the pane gone to shards; and a spark at the head of each nearby foe, plain, no pane: they were hit by the misstep, not hexed",
      "the end: unswung for four seconds, dust at the feet, the ghost thinning. The nearby foes never saw anything; Wandering Eye is single-target in everything but its damage",
    ],
  });
}

// 5 Frustration -----------------------------------------------------------------------
{
  const rnd = prng(105);
  rows.push({
    name: "Frustration: for 17 s, the foe's spells take 1.5 times as long, and whenever it is interrupted it takes 41 damage; the hex stays",
    beats: [
      castBeat("frustration", rnd),
      wornBeat("frustration", rnd, {}, { cast: 0.4 }, [], M.dragBar(FOE, 0.4, 1.5)),
      scene({
        actors: [
          plain(CASTER, C.friend),
          casting(TGT, C.friend, 0.8),
          miss(FOE, "frustration", { rnd }, { health: 0.6, cast: 0.5 }),
        ],
        air:
          M.dragBar(FOE, 0.5, 1.5) +
          M.snap(FOE, TGT) +
          M.flinch(FOE, rnd, 0.5) +
          M.spark(head(FOE), 1.6, 1) +
          M.thread(hand(TGT, FOE), head(FOE), 0.5),
      }),
      leaveBeat("frustration", rnd),
    ],
    captions: [
      "the cast (10 energy, 1 s, 15 s recharge): the pane forms whole, the hex board's silhouette for a hex that triggers and stays, the ghost ahead. The glyph is the figure with a bar through it at the mouth: stopped mid-word",
      "worn 17 s: when the foe casts, the lilac drag bar above its cast bar, 1.5 times the blue's width; while it stands idle, only the pane and the ghost. The drag is the whole-row read of the spell slowdown family",
      "the beat (any interrupt, here ours: a thread from the blue caster, the snap over the hand, then 41 typeless): the ghost flinches, a few shards off its edge, and stands; the pane holds. Whole: it triggers and stays",
      "the end: 17 s later, dust and the ghost thinning. The drag bar was never a mark of its own: it goes when the pane goes, because the multiplier is the status's",
    ],
  });
}

// 6 Fragility -------------------------------------------------------------------------
{
  const rnd = prng(106);
  rows.push({
    name: "Fragility: for 17.6 s, the foe and each adjacent foe take 17 damage whenever they gain a condition and whenever they lose one; the hex stays",
    beats: [
      castBeat("fragility", rnd, {}, [
        hexed(ADJ, M.mark(ADJ, "fragility", { k: 0.5, kind: "whole", rnd })),
      ]),
      wornBeat("fragility", rnd, {}, {}, [miss(ADJ, "fragility", { rnd }, { health: 0.7 })]),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          miss(FOE, "fragility", { rnd }, { health: 0.6, over: wound(FOE, 0.7) }),
          miss(ADJ, "fragility", { rnd }, { health: 0.7 }),
        ],
        air: M.flinch(FOE, rnd, 0.5) + M.spark(head(FOE), 1.4, 1),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          miss(FOE, "fragility", { rnd }, { health: 0.5, over: wound(FOE, 0.3) }),
          miss(ADJ, "fragility", { rnd }, { health: 0.7 }),
        ],
        air: M.flinch(FOE, rnd, 0.5) + M.spark(head(FOE), 1.4, 1),
      }),
    ],
    captions: [
      "the cast (5 energy, 1 s, 8 s recharge): whole panes on the target and the adjacent foe, ghosts ahead. The glyph is the figure cracked across the chest. Cheap and short to recharge, this is the condition stack's companion",
      "worn 17.6 s (rank 12; 18 on the wiki at 12, the catalog rounds down): nothing happens on its own. Two bearers, whole; the row's read is the crack in the glyph, which says why the sparks will come",
      "the beat, the gain (status-applied, then 17 flat): the Deep Wound's notch arrives at the chest, the ghost flinches a few shards and stands, the spark at the head is small: 17 is the board's smallest number and the spark is sized to it",
      "the other beat, the loss (status-expired or removed, then 17 flat): the notch fading, the same flinch, the same small spark. The renderer gets the condition's end as an event and the hex's trigger as this impact; both read the same",
    ],
  });
}

// 7 Arcane Conundrum ------------------------------------------------------------------
{
  const rnd = prng(107);
  const b = /** @type {Pt} */ ([118, 125]);
  rows.push({
    name: "Arcane Conundrum: for 13 s, the foe and each adjacent foe's spells take twice as long; when it ends, the caster gains 6 energy per hexed foe",
    beats: [
      castBeat("conundrum", rnd, {}, [
        hexed(ADJ, M.mark(ADJ, "conundrum", { k: 0.5, kind: "frosted", rnd })),
      ]),
      wornBeat(
        "conundrum",
        rnd,
        {},
        { cast: 0.3 },
        [miss(ADJ, "conundrum", { rnd }, { health: 0.7, cast: 0.45 })],
        M.dragBar(FOE, 0.3, 2) + M.dragBar(ADJ, 0.45, 2),
      ),
      scene({
        Z: 2.4,
        actors: [{ ...miss(b, "conundrum", { rnd }, { cast: 0.35, health: 0.65 }) }],
        air: M2.dragBar(b, 0.35, 2, 2.4) + limitRing(b, 2.4),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          miss(FOE, "conundrum", { a: 0.4, rnd }, { health: 0.65 }),
          miss(ADJ, "conundrum", { a: 0.4, rnd }, { health: 0.7 }),
        ],
        air:
          M.leave(FOE, rnd, 0.6) +
          M.leave(ADJ, rnd, 0.6) +
          M.steal(FOE, CASTER, rnd, 0.5, 6, 0.9) +
          M.steal(ADJ, CASTER, rnd, 0.4, 6, 0.9),
      }),
    ],
    captions: [
      "the cast (10 energy, 2 s, 30 s recharge): frosted panes, the silhouette for a hex that only sits, on the target and the adjacent foe; ghosts ahead. The glyph is the figure with a knot for a head: the question it cannot answer",
      "worn 13 s: both bearers casting, both with the drag bar at twice the blue's width, the widest drag on the board. Two bars read as one family; the multiplier is the lilac's length, 2x here against Frustration's 1.5x",
      "close (2.4x): the drag bar, 2 px tall at study scale, sits above the cast bar at the width the cast would have had; its fade begins where the real cast is. Under it the frosted pane and the ghost at (0.7 r, 0.25 r)",
      "the end (energy-gain 6 flat to the caster per hexed foe, on expiry or strip alike): dust at both bearers' feet, the ghosts thinning, and the hex board's energy motes on a thread from each head to the caster's hand, six each",
    ],
  });
}

// 8 Confusing Images ----------------------------------------------------------------
{
  const rnd = prng(108);
  rows.push({
    name: "Confusing Images: for 8.4 s, the foe's non-attack skills take twice as long to use; attacks are untouched",
    beats: [
      castBeat("confusing", rnd),
      wornBeat("confusing", rnd, {}, { cast: 0.3 }, [], M.dragBar(FOE, 0.3, 2)),
      wornBeat("confusing", rnd, {}, { health: 0.7 }, [], M.swing(FOE, TGT)),
      leaveBeat("confusing", rnd),
    ],
    captions: [
      "the cast (10 energy, 1 s, 20 s recharge): a frosted pane, the ghost ahead. The glyph is two figures over each other, out of register: the image the foe cannot tell from the body",
      "worn 8.4 s (rank 12; 8 on the wiki): when the foe uses a skill that is not an attack, the drag bar at 2x, as Arcane Conundrum's. Single target, no area copy. Nothing triggers; the pane and the ghost are all it wears idle",
      "the test: the foe swings. No drag bar over an attack: the multiplier is for non-attacks only (skillActivationMultiplier 2), so the steel arc runs at full speed. No misstep: the ghost is not struck",
      "the end: dust and the ghost thinning; the drag bar, if a cast was running, goes with the pane. Confusing Images is the drag without a bite: nothing on this row sparks",
    ],
  });
}

// 9 Fevered Dreams ---------------------------------------------------------------------
{
  const rnd = prng(109);
  rows.push({
    name: "Fevered Dreams (elite): for 13 s, whenever the foe gains a condition, every foe in the area gains it too; copies do not spread; the hex stays",
    elite: true,
    beats: [
      castBeat("fevered", rnd, {}, [plain(ADJ, C.foe, 0.7), plain(NEAR, C.foe, 0.7)]),
      wornBeat("fevered", rnd, {}, {}, [plain(ADJ, C.foe, 0.7), plain(NEAR, C.foe, 0.7)]),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          miss(FOE, "fevered", { rnd }, { health: 0.6, over: wound(FOE, 0.8) }),
          { ...plain(ADJ), health: 0.7 },
          { ...plain(NEAR), health: 0.7 },
        ],
        air: M.fever(FOE, [ADJ, NEAR], rnd, 0.6) + M.flinch(FOE, rnd, 0.4),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          miss(FOE, "fevered", { rnd }, { health: 0.6, over: wound(FOE, 0.9) }),
          { ...plain(ADJ), health: 0.65, over: wound(ADJ, 0.9) },
          { ...plain(NEAR), health: 0.65, over: wound(NEAR, 0.9) },
        ],
      }),
    ],
    captions: [
      "the cast (5 energy, 1 s, 15 s recharge): a whole pane with the gold edge, the ghost ahead. The glyph is the figure with heat lines off its head: the fever. Single target; the foes round it wear nothing",
      "worn 13 s: one bearer, whole and gold, among plain foes. The read of what it will do is in the glyph alone; this is the board's quiet elite until a condition lands on it",
      "the beat (the bearer gains a condition; status-applied on every foe in the area, no status-spread event): the notch arrives at the bearer's chest and a thread runs head to head to each foe in the area, the pink gain walking it",
      "after: the same notch on every foe in the area; the copies do not spread (a copy carries no trigger), and no Daze is passed on in PvP. The threads are gone; the renderer's condition cue stays on each body, the pane only on the bearer",
    ],
  });
}

// 10 Sum of All Fears -----------------------------------------------------------------
{
  const rnd = prng(110);
  rows.push({
    name: "Sum of All Fears: for 10.4 s, the foe moves at 0.67, attacks at 1.33 and casts at 1.33 times as long",
    beats: [
      castBeat("sum", rnd),
      wornBeat("sum", rnd, {}, { health: 0.7 }, [], M.slowed(FOE, TGT, 0.9)),
      wornBeat("sum", rnd, {}, { cast: 0.5 }, [], M.dragBar(FOE, 0.5, 1.33)),
      leaveBeat("sum", rnd),
    ],
    captions: [
      "the cast (10 energy, 1.5 s, 10 s recharge): a frosted pane, the ghost ahead. The glyph is the figure hunched under three small weights: every fear at once. Nothing triggers; the row is three slowdowns and their reads",
      "worn 10.4 s (rank 12; 10 on the wiki), moving: the hex board's slowed arc at the feet, the renderer's own cue for a movement multiplier (0.67). The ghost ahead still stands; the foe drags its image with it",
      "worn, casting: the drag bar at 1.33x, the narrowest on the board, just past the blue. The attack's third (attackDuration 1.33) has no mark of its own: the renderer's swing is simply longer, and this board does not fake one",
      "the end: dust and the ghost thinning. The three multipliers go together with the status, so the slowed arc and the drag bar stop as the pane does; the row has no beat because the hex has none",
    ],
  });
}

// 11 Calculated Risk -------------------------------------------------------------------
{
  const rnd = prng(111);
  rows.push({
    name: "Calculated Risk: for 10.2 s, the foe's attacks deal 10 more damage, and half of its hits deal 51 damage to itself as well; the hex stays",
    beats: [
      castBeat("risk", rnd),
      wornBeat("risk", rnd),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...plain(TGT, C.friend), health: 0.65 },
          miss(FOE, "risk", { rnd }, { health: 0.55 }),
        ],
        air:
          M.swing(FOE, TGT) +
          M.spark(head(TGT), 1.4, 0.9) +
          M.flinch(FOE, rnd, 0.6) +
          M.spark(head(FOE), 2.2, 1),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...plain(TGT, C.friend), health: 0.65 },
          miss(FOE, "risk", { rnd }, { health: 0.7 }),
        ],
        air: M.swing(FOE, TGT) + M.spark(head(TGT), 1.4, 0.9),
      }),
    ],
    captions: [
      "the cast (10 energy, 1 s, 12 s recharge): a whole pane, the ghost ahead. The glyph is the stumbling figure with a spark in its chest: the blow that may come back. It is a buff and a hex in one and the pane says only the second",
      "worn 10.2 s (rank 12; 10 on the wiki): nothing idle but the pane and the ghost. The ten extra damage shows nowhere while worn; the hex is read by what happens on the hit",
      "the beat, the backfire (one hit in two: 51 typeless to the attacker): the swing lands, a small spark at ours for the hit; the ghost ahead flinches hard, its shards flying, and the big spark at the foe's own head. The pane stays: whole",
      "the other half: the swing lands and nothing comes back; ours takes the hit plus ten, the ghost stands untouched. Half the hits look like this; the hex is the gamble in its name, and the board shows both outcomes of the coin",
    ],
  });
}

// 12 Air of Disenchantment -------------------------------------------------------------
{
  const rnd = prng(112);
  const b1 = /** @type {Pt} */ ([70, 125]),
    b2 = /** @type {Pt} */ ([180, 125]);
  rows.push({
    name: "Air of Disenchantment (elite): the foe and every foe nearby lose one enchantment, then for 17 s their enchantments run out 2.7 times as fast",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER),
          plain(TGT, C.friend),
          hexed(FOE, M.mark(FOE, "disenchant", { k: 0.5, kind: "frosted", elite: true, rnd })),
          {
            ...hexed(
              NEAR,
              M.mark(NEAR, "disenchant", { k: 0.5, kind: "frosted", elite: true, rnd }),
            ),
            health: 0.7,
          },
          { ...plain(ADJ), enchanted: true, health: 0.7 },
        ],
        air:
          M.castMisstep(CASTER, FOE, rnd, 0.5) +
          M.brassBreak(FOE, rnd, 0.6) +
          M.brassBreak(NEAR, rnd, 0.6),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          miss(FOE, "disenchant", { rnd }, { health: 0.7, over: M.brassFast(FOE) }),
          miss(NEAR, "disenchant", { rnd }, { health: 0.7, over: M.brassFast(NEAR) }),
          { ...plain(ADJ), enchanted: true, health: 0.7 },
        ],
      }),
      scene({
        Z: 2.4,
        actors: [
          { ...plain(b1), enchanted: true, health: 0.7 },
          {
            ...miss(b2, "disenchant", { rnd }, { health: 0.7 }),
            over: image(M2, b2, "disenchant", { rnd }).over + M2.brassFast(b2, 1, 2.4),
          },
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(TGT, C.friend),
          miss(FOE, "disenchant", { a: 0.4, rnd }, { health: 0.7, over: M.brassFast(FOE, 0.4) }),
          miss(NEAR, "disenchant", { a: 0.4, rnd }, { health: 0.7 }),
          { ...plain(ADJ), enchanted: true, health: 0.7 },
        ],
        air: M.leave(FOE, rnd, 0.6) + M.leave(NEAR, rnd, 0.6),
      }),
    ],
    captions: [
      "the cast (10 energy, 1 s, 10 s recharge): the thread to the target; on it and every foe nearby the brass ring breaks, its pieces flung clear (status-removed with this skill's id), as the frosted, gold-edged panes form",
      "worn 17 s: on each hexed foe that still has an enchantment, the brass ring dashed: what is under it runs out 2.7 times as fast. The glyph is the figure under a broken ring. Nothing triggers; the strip was the cast's",
      "close (2.4x): a whole brass ring on a plain enchanted body against the dashed one under the hex, with the frosted pane and the ghost ahead. The dash is the only sign of the multiplier: the renderer's ring restyled, not a new mark",
      "the end: dust and the ghost thinning on both bearers; the dashed ring returns to whole on the one that still has an enchantment. The one Illusion hex that reaches enchantments, and the only strip on the board",
    ],
  });
}

// ---- the extra rows --------------------------------------------------------------------

/** The kit on one floor: a Clumsiness triggering, an elite Ineptitude worn, Air of Disenchantment with the dashed brass. @param {Rnd} rnd */
const kitOn = (rnd) =>
  scene({
    actors: [
      plain(CASTER, C.friend),
      plain(TGT, C.friend),
      { ...hexed(FOE), health: 0.55 },
      miss(ADJ, "ineptitude", { rnd }, { health: 0.6 }),
      miss(NEAR, "disenchant", { rnd }, { health: 0.65, over: M.brassFast(NEAR) }),
    ],
    air: M.misstep(FOE, TGT, rnd, 1) + M.snap(FOE, TGT) + M.shatter(FOE, rnd, 1, 0.9, false),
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
    const sl = M36.slot([0, 0]);
    const b = /** @type {Pt} */ ([cx - sl[0], cy - sl[1]]);
    s += M36.mark(b, g, { kind: KIND[g], rnd, elite: ELITE.has(g) }).over;
    s += text(cx - 18, cy + 40, name, 8, C.inkDim);
  });
  return s;
};

/** The stack: a misstep pane in front of board A's and a Domination pane on one body at 2.4x; one ghost per stand. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([118, 125]);
  const rnd = prng(500);
  const ill = illusion(b, "nightmare", 8, rnd, { rnd });
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(b), hexed: true, health: 0.5 },
        D2.mark(b, "ignorance", { kind: "frosted", fan: 2, rnd }),
        {
          under: K2.phantasm(b, "behind"),
          over: K2.mark(b, "nightmare", { fan: 1, rnd }).over + K2.feed(b, 8, rnd, 0.3),
        },
        image(M2, b, "clumsiness", { rnd }),
      ),
    ],
    air: limitRing(b, 2.4) + (ill.under.length > 0 ? "" : ""),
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
  const Mk = (/** @type {Pt} */ b, /** @type {Glyph} */ g, /** @type {MarkOpts} */ o = {}) =>
    hexed(b, image(M1, b, g, { rnd, ...o }));
  const inner = scene({
    Z: 1,
    actors: [
      casting(f1),
      plain(f2, C.friend),
      plain(f3, C.friend, 0.7),
      plain(f4, C.friend),
      { ...hexed(e1), health: 0.5 },
      { ...Mk(e2, "ineptitude"), elite: true, health: 0.6 },
      { ...Mk(e3, "frustration"), health: 0.55, cast: 0.5 },
      { ...Mk(e4, "disenchant", { k: 0.5 }), health: 0.7 },
    ],
    air:
      M1.misstep(e1, f4, rnd, 1) +
      M1.snap(e1, f4) +
      M1.shatter(e1, rnd, 1, 0.9, false) +
      M1.dragBar(e3, 0.5, 1.5, 1) +
      M1.castMisstep(f1, e4, rnd, 0.5),
  });
  return `<g transform="translate(${f(PW / 2)} ${f(PH / 2)}) scale(${f(Z * 1.4)}) translate(${f(-165)} ${f(-138)})">${inner}</g>`;
};

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 6; // the longest caption on this board; a line past the budget lands on the next row's title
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
  "Floors: the kit (a Clumsiness triggering, an elite Ineptitude worn, Air of Disenchantment's dashed brass) on the two palest and the two darkest shipped floors",
  [
    [
      kitOn(prng(201)),
      `heavenly ground ${HEAVENLY.fill}: the plum edge holds the panes; the ghost ahead sits over the red body, so its lilac is never against the pale stone but against the foe, and reads on every floor by that alone`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202)),
      `wet sand ${WET_SAND.fill}: the shards of the misstep are the thing to watch, glass on sand; the pink spark carries the beat where they do not. The dashed brass reads as dashed at this size`,
      WET_SAND,
    ],
    [
      kitOn(prng(203)),
      `Training Ground grass ${TRAIN.fill}: the plum sinks, the lilac carries the ghost and the glass the panes. Nothing is on the ground but the knockdown's dust, which has a lit rim (#5289), so the dark floor costs nothing here`,
      TRAIN,
    ],
    [
      kitOn(prng(204)),
      `the hall ${HALL.fill}, the darkest floor: the ghost and the shards read best here, lilac and glass on near-black; the pink spark is the brightest thing in the panel on every floor, which is the point`,
      HALL,
    ],
  ],
);

{
  const rnd = prng(301);
  /** @type {Array<[Glyph, string]>} */
  const sheet = [
    ["clumsiness", "Clumsy"],
    ["ineptitude", "Inept."],
    ["signet", "Signet"],
    ["wandering", "Wander."],
    ["frustration", "Frustr."],
    ["fragility", "Fragile"],
    ["conundrum", "Conund."],
    ["confusing", "Confus."],
    ["fevered", "Fevered"],
    ["sum", "Sum"],
    ["risk", "Risk"],
    ["disenchant", "Disench."],
  ];
  const b = /** @type {Pt} */ ([118, 125]);
  const bt = /** @type {Pt} */ ([226, 100]);
  const missClose = scene({
    Z: 2.4,
    actors: [{ ...hexed(b), health: 0.55 }],
    air:
      M2.misstep(b, bt, rnd, 1.3) +
      M2.snap(b, bt) +
      M2.shatter(b, rnd, 1.3, 0.9, false) +
      limitRing(b, 2.4),
  });
  extraRow(
    rows.length + 1,
    "Reads apart: the twelve glyphs at 3.6x, the misstep's second frame at 2.4x, the stack with board A and Domination at 2.4x, and a 4v4 at game zoom",
    [
      [
        glyphSheet(sheet, rnd),
        "every glyph is the phantasm mid-act: stumbling, eyes barred, the signet's, looking away, stopped at the mouth, cracked, knotted, doubled, fevered, weighed down, sparked, under a broken ring. Gold on the three elites",
        STUDY,
      ],
      [
        missClose,
        "the misstep's second frame (2.4x): the swing faint, the snap over the hand, the ghost's shards falling past the body, the pane's shards with them, the spark at the head fading. k 1.3 of 1.5: the burst is over, only the fall is left",
        STUDY,
      ],
      [
        stackClose(),
        "three hexes on one body (2.4x): Clumsiness in front, its ghost ahead; a Nightmare behind it, its ghost behind and fed; Ignorance frosted at the back: the hex board's fan. One ghost per stand, never two in one place",
        STUDY,
      ],
      [
        crowd(rnd),
        "a 4v4 at game zoom (1 px/unit): a Clumsiness triggering on one foe (shards and spark), an elite Ineptitude on the next, Frustration dragging a cast on the third, Air of Disenchantment forming on the fourth",
        STUDY,
      ],
    ],
  );
}

{
  const rnd = prng(401);
  const b = /** @type {Pt} */ ([118, 125]);
  const bt = /** @type {Pt} */ ([226, 100]);
  const still1 = scene({
    Z: 2.4,
    actors: [hexed(b, M2.mark(b, "clumsiness", { k: 0.5, kind: "cocked", rnd }))],
    air: M2.thread([b[0] - 140, b[1] + 30], M2.slot(b)) + M2.phantasm(b, "ahead", { k: 0.5 }),
  });
  const still2 = scene({
    Z: 2.4,
    actors: [{ ...hexed(b), health: 0.55 }],
    air: M2.misstep(b, bt, rnd, 1) + M2.snap(b, bt) + M2.shatter(b, rnd, 1, 0.9, false),
  });
  const still3 = scene({
    actors: [
      plain(CASTER, C.friend),
      casting(TGT, C.friend, 0.8),
      miss(FOE, "frustration", { rnd }, { health: 0.6, cast: 0.5 }),
    ],
    air:
      M.dragBar(FOE, 0.5, 1.5) +
      M.snap(FOE, TGT) +
      M.flinch(FOE, rnd, 0.5) +
      M.spark(head(FOE), 1.6, 1),
  });
  const s1 = /** @type {Pt} */ ([70, 125]),
    s2 = /** @type {Pt} */ ([180, 125]);
  const still4 = scene({
    Z: 2.4,
    actors: [
      hexed(s1, image(M2, s1, "clumsiness", { a: 0.45, rnd })),
      { ...hexed(s2, image(M2, s2, "disenchant", { k: 0.5, rnd })), health: 0.6 },
    ],
    air: M2.leave(s1, rnd, 0.5) + M2.brassBreak(s2, rnd, 0.6, 1, 2.4),
  });
  extraRow(
    rows.length + 2,
    "Reduced motion: the cast, the misstep, the flinch and the ends as stills",
    [
      [
        still1,
        "reduced motion, the cast (2.4x): the pane half-formed at the end of the thread and the ghost half-way out of the body toward its stand ahead, for the cast's first 300 ms, then the worn frame. No ring spins, no shard flies",
        STUDY,
      ],
      [
        still2,
        "reduced motion, the misstep (2.4x) as one frame: the faint arc, the snap, the ghost in shards at its stand, the pane in shards at the slot, the spark at the head; 300 ms, then the bare body. Nothing grows and nothing falls",
        STUDY,
      ],
      [
        still3,
        "reduced motion, the flinch: the snap, the few shards off the ghost's edge held in place and the spark at the head for 300 ms, then the worn frame. The drag bar is already a still: it never moved",
        STUDY,
      ],
      [
        still4,
        "reduced motion, the ends (2.4x): left, Clumsiness expiring, the pane half gone, the ghost half thinned, the dust at the feet, one frame; right, Air of Disenchantment's cast, the brass ring broken in place, the pane half formed",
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
    "#5273 Mesmer slice 4, board B: Illusion Magic, the misstep. The silvered pane and the phantasm ahead, struck in the body's place",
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
    `glass ${ARCANE.glass} · pane ${ARCANE.pane} · pink ${ARCANE.pink} (damage, the spark) · plum ${ARCANE.plum} (every edge, the ghost) · drag bar: pane over plum · brass ${BRASS} is the enchantment ring · gold ${GOLD} is the elite edge`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "violet #a77bff is the renderer's hex halo, never a mark · the ghost is plum under lilac with a glass face · the notch, the blind band, the slowed arc and the knockdown stand in for the renderer's own cues",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u, adjacent 40 u · pane 5.2×7.2 u at the slot (0.82 r, -0.8 r), silver bar on its lower right · the ghost at (0.7 r, 0.25 r), over the body · strike pane 20 u at the head · ${f(u(1))} px per unit`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-arcane-misstep-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
