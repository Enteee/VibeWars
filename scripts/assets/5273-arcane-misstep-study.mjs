// The Arcane illusion study board: Mesmer slice 4 of #5273, board A, the
// ten Illusion Magic hexes that feed on the mind: the degeneration hexes
// (Conjure Phantasm, Conjure Nightmare, Phantom Pain, Shrinking Armor,
// Crippling Anguish, Migraine, Images of Remorse, Illusion of Pain,
// Recurring Insecurity) and the one spell among them, Accumulated Pain.
// Row 0 is the language (the phantasm behind the body, the silvered pane,
// the four stands, the feed and the two ends), then a row of four beats per
// skill (the cast, worn, the beat or the test, the end or the other case),
// then the floors, the glyph sheet with the stack and a 4v4 at game zoom,
// and the reduced-motion stills. The shapes live in
// `arcane-illusion-vocab.mjs` on top of the hex board's kit;
// `node scripts/assets/5273-arcane-illusion-study.mjs` writes
// docs/art/5273-arcane-illusion-study.png.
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
import { arcaneStatusVocab } from "./arcane-status-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {import("./arcane-illusion-vocab.mjs").IllusionGlyph} Glyph */
/** @typedef {import("./arcane-illusion-vocab.mjs").IllusionMarkOpts} MarkOpts */
/** @typedef {import("./arcane-illusion-vocab.mjs").Stand} Stand */
/** @typedef {import("./arcane-status-vocab.mjs").Glyph} DomGlyph */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = arcaneIllusionVocab(S);
const K2 = arcaneIllusionVocab(2.4); // the close-ups
const K1 = arcaneIllusionVocab(1); // game zoom
const K36 = arcaneIllusionVocab(3.6); // the glyph sheet
const D = arcaneStatusVocab(S); // the hex board's Domination panes, for the comparisons
const D2 = arcaneStatusVocab(2.4);
const { u, BODY, R, TAU, ARCANE, GOLD, TRAIN, HALL, WET_SAND, HEAVENLY, hand, head } = K;
const BRASS = "#e8c27a";
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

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
  if (o.down) return (o.under ?? "") + K.fallen([x, y], o.team) + (o.over ?? "");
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
 * The Illusion mark: the silvered pane at the slot, the phantasm standing
 * behind the body (under it, so the body covers its near edge) and `pips`
 * motes feeding from the head into the ghost. `o.k` forms all three.
 * @param {ReturnType<typeof arcaneIllusionVocab>} V @param {Pt} b @param {Glyph} glyph @param {number} pips @param {Rnd} rnd @param {MarkOpts} [o] @param {number} [phase]
 */
const illusion = (V, b, glyph, pips, rnd, o = {}, phase = 0.3) => {
  const k = o.k ?? 1,
    a = o.a ?? 1;
  return /** @type {Mark} */ ({
    under: V.phantasm(b, "behind", { k, a }),
    over: V.mark(b, glyph, o).over + (pips > 0 && k >= 0.9 ? V.feed(b, pips, rnd, phase, a) : ""),
  });
};
/** A hexed foe at `b` wearing the Illusion hex `glyph` with `pips` of degeneration. @param {Pt} b @param {Glyph} glyph @param {number} pips @param {Rnd} rnd @param {MarkOpts} [o] @param {Partial<Actor>} [more] */
const ill = (b, glyph, pips, rnd, o = {}, more = {}) => ({
  ...hexed(b, illusion(K, b, glyph, pips, rnd, o)),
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
 * The heal that is not ours: Illusion of Pain's end gives the foe its
 * Health back. A glass-white ring closing on the body and the bar up:
 * the renderer's heal cue takes over in game; this is its place.
 * @param {Pt} b @param {number} [k] @param {number} [a]
 */
const given = (b, k = 0.5, a = 1) => {
  const r = R * (1.6 - 0.6 * k);
  return (
    `<ellipse cx="${f(b[0])}" cy="${f(b[1])}" rx="${f(r)}" ry="${f(r * 0.8)}" fill="none" stroke="${ARCANE.glass}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(0.7 * a * k)}"/>` +
    `<ellipse cx="${f(b[0])}" cy="${f(b[1])}" rx="${f(r * 1.25)}" ry="${f(r)}" fill="none" stroke="${BAR_FILL}" stroke-width="${f(u(0.5))}" stroke-opacity="${f(0.4 * a * k)}"/>`
  );
};
/**
 * Migraine's drag: the foe's cast bar is twice as long, so a second,
 * lilac bar the width the cast would have had stands above the blue one,
 * fading right: the cast is behind where it should be.
 * @param {Pt} b @param {number} k
 */
const dragBar = (b, k) => {
  const r = BODY * S,
    top = b[1] - r - 19 * S - 4 * S,
    w = 34 * S,
    h = 2 * S;
  return (
    `<rect x="${f(b[0] - w / 2)}" y="${f(top)}" width="${f(w * Math.min(1, k * 2))}" height="${f(h)}" fill="${ARCANE.pane}" fill-opacity="0.55"/>` +
    `<rect x="${f(b[0] - w / 2 + w * k)}" y="${f(top)}" width="${f(w * Math.min(1, k * 2) - w * k)}" height="${f(h)}" fill="${ARCANE.plum}" fill-opacity="0.8"/>`
  );
};
/**
 * A condition's cue standing in: a pink notch at the chest for the Deep
 * Wound, a pink hairline across the body for the Cracked Armor. In game
 * `body-conditions.ts` draws these; the board shows only where they land.
 * @param {Pt} b @param {"wound" | "crack"} what @param {number} [a] @param {number} [Z]
 */
const condition = (b, what, a = 1, Z = S) => {
  const r = BODY * Z;
  if (what === "wound")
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
  return line(
    [
      [b[0] - r * 0.7, b[1] + r * 0.1],
      [b[0] - r * 0.2, b[1] - r * 0.15],
      [b[0] + r * 0.15, b[1] + r * 0.2],
      [b[0] + r * 0.7, b[1] - r * 0.05],
    ],
    ARCANE.pink,
    1.2 * Z,
    0.85 * a,
  );
};

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 140]);
const ALLY = /** @type {Pt} */ ([112, 92]); // ours, blue
const FOE = /** @type {Pt} */ ([168, 116]);
const ADJ = /** @type {Pt} */ ([212, 152]); // adjacent to the foe (41 u)
const NEAR = /** @type {Pt} */ ([226, 78]); // nearby, not adjacent (49 u)

/** The cast beat: the hand ring, the thread, the pane forming and the phantasm stepping out behind. @param {Glyph} g @param {number} pips @param {Rnd} rnd @param {MarkOpts} [o] @param {Actor[]} [others] */
const castBeat = (g, pips, rnd, o = {}, others = []) =>
  scene({
    actors: [casting(CASTER), ill(FOE, g, pips, rnd, { k: 0.5, rnd, ...o }), ...others],
    air: K.castIllusion(CASTER, FOE, rnd, 0.5),
  });
/** The worn beat: the pane, the ghost behind, the pips feeding it. @param {Glyph} g @param {number} pips @param {Rnd} rnd @param {MarkOpts} [o] @param {Partial<Actor>} [more] @param {Actor[]} [others] */
const wornBeat = (g, pips, rnd, o = {}, more = {}, others = []) =>
  scene({
    actors: [
      plain(CASTER, C.friend),
      ill(FOE, g, pips, rnd, { rnd, ...o }, { health: 0.6, ...more }),
      ...others,
    ],
  });
/** The plain end: the pane dissolving to dust, the phantasm thinning with it. @param {Glyph} g @param {Rnd} rnd @param {MarkOpts} [o] @param {Actor[]} [others] */
const leaveBeat = (g, rnd, o = {}, others = []) =>
  scene({
    actors: [
      plain(CASTER, C.friend),
      ill(FOE, g, 0, rnd, { a: 0.4, rnd, ...o }, { health: 0.45 }),
      ...others,
    ],
    air: K.leave(FOE, rnd, 0.6),
  });
/** The end that wounds: the phantasm steps into the body as the pane goes. @param {Glyph} g @param {Rnd} rnd @param {"wound" | "crack"} what @param {number} [k] */
const stepInBeat = (g, rnd, what, k = 0.6) =>
  scene({
    actors: [
      plain(CASTER, C.friend),
      {
        ...hexed(FOE, K.mark(FOE, g, { a: 0.4 - 0.3 * k, rnd })),
        health: 0.45,
        over: K.mark(FOE, g, { a: 0.4 - 0.3 * k, rnd }).over + condition(FOE, what, k),
      },
    ],
    air: K.stepIn(FOE, rnd, k),
  });

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const s1 = /** @type {Pt} */ ([38, 132]),
    s2 = /** @type {Pt} */ ([96, 132]),
    s3 = /** @type {Pt} */ ([158, 132]),
    s4 = /** @type {Pt} */ ([206, 132]);
  const e1 = /** @type {Pt} */ ([66, 128]),
    e2 = /** @type {Pt} */ ([180, 128]);
  rows.push({
    name: "Arcane, deceived: the Illusion hex is the hex board's pane, silvered, and a phantasm of the body standing behind it, fed from the head",
    beats: [
      scene({
        actors: [
          plain(CASTER, C.friend),
          ill(FOE, "phantasm", 5, rnd, { rnd }),
          hexed(ADJ, D.mark(ADJ, "backfire", { rnd })),
        ],
        air: K.thread(hand(CASTER, FOE), head(FOE)),
      }),
      scene({
        Z: 2.4,
        actors: [
          wear({ ...plain(s1), bar: false }, { under: K2.phantasm(s1, "behind"), over: "" }),
          wear({ ...plain(s2), bar: false }, { under: K2.phantasm(s2, "ahead"), over: "" }),
          wear({ ...plain(s3), bar: false }, { under: K2.phantasm(s3, "trailing"), over: "" }),
          wear({ ...plain(s4), bar: false }, { under: "", over: K2.phantasm(s4, "over") }),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ill(FOE, "phantasm", 5, rnd, { rnd }, { health: 0.55 }),
          ill(ADJ, "nightmare", 8, rnd, { rnd }, { health: 0.4 }),
        ],
        air: limitRing(FOE),
      }),
      scene({
        Z: 2.4,
        actors: [
          {
            ...hexed(e1, K2.mark(e1, "phantom", { a: 0.2, rnd })),
            health: 0.45,
            over: K2.mark(e1, "phantom", { a: 0.2, rnd }).over + condition(e1, "wound", 0.7, 2.4),
          },
          { ...plain(e2), hexed: false, health: 0.6 },
        ],
        air: K2.stepIn(e1, rnd, 0.7) + K2.dispel(e2, "behind", rnd, 1.0),
      }),
    ],
    captions: [
      "right foe: Domination's pane, the hex board's mirror shard. Left: Illusion's, the same pane with a silver bar on its lower edge, and a lilac ghost of the body up and behind it. A window shows what is there; a mirror, what is not",
      "the four stands (2.4x): behind, this board's degeneration (the image feeds on the body); ahead, the misstep (board B: the foe strikes the image); trailing, the burden (board C: heel to heel); over, the mask (board C: the Visages)",
      "the feed: motes cross from the body into the ghost, one per pip of degeneration (5 for Phantasm, 8 for Nightmare): the hex board's energy motes turned toward the image; what the mind feeds it is Health. Nothing past r+6 but the ghost",
      "the two ends (2.4x). Left, the step-in: the pane dissolves and the ghost steps into the body, leaving a condition where it stood (here a Deep Wound's notch). Right, the dispel: the image was never there; it breaks into shards",
    ],
  });
}

// 1 Conjure Phantasm ----------------------------------------------------------------
{
  const rnd = prng(101);
  const b = /** @type {Pt} */ ([118, 125]);
  rows.push({
    name: "Conjure Phantasm: the foe suffers Health degeneration of 5 for 15 s; the plain image",
    beats: [
      castBeat("phantasm", 5, rnd),
      wornBeat("phantasm", 5, rnd),
      scene({
        Z: 2.4,
        actors: [hexed(b, illusion(K2, b, "phantasm", 5, rnd, { rnd }, 0.5))],
        air: limitRing(b, 2.4),
      }),
      leaveBeat("phantasm", rnd),
    ],
    captions: [
      "the cast (10 energy, 1 s): the hex board's glyph ring at the hand and its thread to the slot; the pane forms there, frosted (passive, nothing triggers it), and the ghost steps out of the body to stand behind it",
      "worn 15 s (rank 12: 15.2 in the catalog, 15 on the wiki): the silvered pane, the ghost behind, five motes on the way from the body into the ghost. The bar falls at 5 pips; the hex has no trigger and no end beat but the dust",
      "close (2.4x): the pane's glyph is the phantasm itself, a lone figure. The ghost is plum under lilac, its face a pale disc; it stands at (-0.75 r, -0.5 r), its far edge past r+6 by design: it is not on the body, it is behind it",
      "the end: the pane dissolves to the feet as every Arcane hex does and the ghost thins with it, gone before the dust settles. No step-in, no shards: the plain image simply stops being believed",
    ],
  });
}

// 2 Conjure Nightmare ---------------------------------------------------------------
{
  const rnd = prng(102);
  rows.push({
    name: "Conjure Nightmare: Health degeneration of 8 for 13 s; the heavier image, 15 energy",
    beats: [
      castBeat("nightmare", 8, rnd),
      wornBeat("nightmare", 8, rnd, {}, { health: 0.45 }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ill(FOE, "phantasm", 5, rnd, { rnd }, { health: 0.6 }),
          ill(ADJ, "nightmare", 8, rnd, { rnd }, { health: 0.4 }),
        ],
      }),
      leaveBeat("nightmare", rnd),
    ],
    captions: [
      "the cast (15 energy, 1 s): the same cast as the Phantasm's; the energy shows nowhere but the caster's bar. The glyph forming on the pane is the figure with a second, inverted figure hanging from its head: the dream over the dreamer",
      "worn 13 s (13.2 at rank 12): eight motes on the feed, the densest of the board. On the bar, 8 pips is 16 Health a second; the feed is the only mark that says how fast",
      "Phantasm and Nightmare side by side: the same pane, the same ghost, five motes against eight. At game zoom the count is not read; the density is, and the Nightmare's glyph is the one with the hanging figure",
      "the end, as the Phantasm's: dust and the ghost thinning. Both are plain images; they differ only in what they cost and what they eat",
    ],
  });
}

// 3 Phantom Pain ---------------------------------------------------------------------
{
  const rnd = prng(103);
  rows.push({
    name: "Phantom Pain: Health degeneration of 3 for 10 s; when it ends, the foe suffers a Deep Wound for 17 s",
    beats: [
      castBeat("phantom", 3, rnd),
      wornBeat("phantom", 3, rnd),
      stepInBeat("phantom", rnd, "wound", 0.6),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...plain(ALLY, C.foe), cast: 0.7 },
          {
            ...hexed(FOE, K.mark(FOE, "phantom", { a: 0.15, rnd })),
            health: 0.6,
            over: K.mark(FOE, "phantom", { a: 0.15, rnd }).over + condition(FOE, "wound", 0.9),
          },
        ],
        air: K.stepIn(FOE, rnd, 0.9) + K.thread(hand(ALLY, FOE), K.slot(FOE), 0.5),
      }),
    ],
    captions: [
      "the cast (5 energy, 2 s): the glyph is the figure with a gap in its body, the limb that is not there. Three motes once worn: the degeneration is light; the hex is about its end",
      "worn 10 s: the lightest feed on the board. Nothing warns of the end while worn; the glyph is the warning, and the hex board's rule holds: the pane says Arcane, the glyph says which",
      "the end: the pane dissolves and the ghost steps into the body, a pink ring widening as it goes in. Where it stood the Deep Wound's cue appears (the notch stands in for body-conditions.ts): the pain the image left",
      "the other case: the foe's monk strips the hex early (its thread from the left). The step-in plays all the same: the catalog's `ends` fires on removal too, so stripping Phantom Pain wounds. The beat to learn",
    ],
  });
}

// 4 Shrinking Armor ------------------------------------------------------------------
{
  const rnd = prng(104);
  const b = /** @type {Pt} */ ([118, 125]);
  rows.push({
    name: "Shrinking Armor: Health degeneration of 3 for 10 s; when it ends, the foe suffers Cracked Armor for 17 s",
    beats: [
      castBeat("shrinking", 3, rnd),
      wornBeat("shrinking", 3, rnd),
      stepInBeat("shrinking", rnd, "crack", 0.6),
      scene({
        Z: 2.4,
        actors: [hexed(b, K2.mark(b, "shrinking", { rnd }))],
        air: K2.phantasm(b, "behind", { scale: 0.8 }) + limitRing(b, 2.4),
      }),
    ],
    captions: [
      "the cast (5 energy, 1 s): the glyph is the figure inside a frame that closes on it, the armour too small. Three motes, like Phantom Pain's: the two end-hexes share their weight and differ in their glyph and their condition",
      "worn 10 s: the pane frosted, the ghost behind, three motes. The ghost of this hex stands a shade smaller than the body (0.8), the one stand-size tell on the board: the image shrinks the man",
      "the end: the step-in again, the pink ring, and where the ghost went in the Cracked Armor's cue (the pink hairline across the body stands in for the renderer's). Ends on removal too, like Phantom Pain",
      "close (2.4x): the shrinking glyph and the smaller ghost. Both end-hexes are frosted, passive panes: nothing on them triggers, nothing cracks while worn; the end is the whole beat, and the glyph is the only promise of it",
    ],
  });
}

// 5 Crippling Anguish (elite) -----------------------------------------------------
{
  const rnd = prng(105);
  rows.push({
    name: "Crippling Anguish (elite): Health degeneration of 5 for 17 s and the foe moves 50% slower",
    elite: true,
    beats: [
      castBeat("anguish", 5, rnd, { elite: true }, []),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ill(FOE, "anguish", 5, rnd, { elite: true, rnd }, { health: 0.6 }),
        ],
        air: K.slowed(FOE, CASTER, 0.9),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          ill(FOE, "anguish", 5, rnd, { elite: true, rnd }, { health: 0.5 }),
          ill(NEAR, "phantasm", 5, rnd, { rnd }, { health: 0.6 }),
        ],
        air: K.slowed(FOE, ALLY, 0.9),
      }),
      leaveBeat("anguish", rnd, { elite: true }),
    ],
    captions: [
      "the cast (10 energy, 1 s, 20 s recharge: the PvP numbers): the pane forms with the elite's gold edge round it (#5274's rule, the first second on the body too). The glyph is the figure bent at the knee, a bar across its legs",
      "worn 17 s: five motes and the hex board's slowed cue, the lagging progress arc under the body toward where it walks. The catalog slows by the hex itself, not by Crippled: no condition cue, so the arc is the only tell",
      "beside a Conjure Phantasm (right foe): the same five motes, so the pane tells them apart: gold edge and the bent figure against the plain one. The slowed arc is drawn only while the body moves, and only toward where it goes",
      "the end: dust, the ghost thinning, the arc gone with the hex. No step-in: the slow was the hex's own, and goes with it. Nothing is left on the body",
    ],
  });
}

// 6 Migraine (elite) ---------------------------------------------------------------------
{
  const rnd = prng(106);
  rows.push({
    name: "Migraine (elite): Health degeneration of 7 for 14 s and the foe's spells take twice as long to cast",
    elite: true,
    beats: [
      castBeat("migraine", 7, rnd, { elite: true }),
      wornBeat("migraine", 7, rnd, { elite: true }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          plain(ALLY, C.friend),
          ill(FOE, "migraine", 7, rnd, { elite: true, rnd }, { health: 0.5, cast: 0.3 }),
        ],
        air: dragBar(FOE, 0.3) + K.casting(FOE, ALLY, 0.6),
      }),
      leaveBeat("migraine", rnd, { elite: true }),
    ],
    captions: [
      "the cast (10 energy, 2 s, 12 s recharge: the PvP numbers): gold-edged pane, and the glyph is the figure with a jagged line through its head: the ache. Seven motes once worn, the second-densest feed",
      "worn 14 s (the catalog's flat 14, not the wiki's rank-scaled 13.6): seven motes to the ghost. At rest the slow casting shows nowhere; the pane and its glyph carry it, as Ignorance's frosted pane carries its lock",
      "the foe casts on our ally: its cast bar fills at half speed; a lilac bar above it stands where the cast would be by now, the gap plum. The catalog doubles every skill's activation (the wiki exempts attacks)",
      "the end: dust and the thinning ghost; the drag bar is gone with the hex, the cast underway keeps its slowed length. Nothing is left behind: Migraine's slow is the hex's own, like Anguish's",
    ],
  });
}

// 7 Images of Remorse -------------------------------------------------------------------
{
  const rnd = prng(107);
  rows.push({
    name: "Images of Remorse: Health degeneration of 3 for 9 s; if the foe was attacking, it takes 44 damage as the hex lands",
    beats: [
      scene({
        actors: [
          casting(CASTER),
          plain(ALLY, C.friend, 0.7),
          ill(FOE, "remorse", 0, rnd, { k: 0.6, rnd }, { health: 0.6 }),
        ],
        air:
          K.castIllusion(CASTER, FOE, rnd, 0.6) + K.swing(FOE, ALLY, 0.9) + K.spark(head(FOE), 3.6),
      }),
      wornBeat("remorse", 3, rnd),
      scene({
        actors: [casting(CASTER), ill(FOE, "remorse", 0, rnd, { k: 0.6, rnd }, { health: 0.8 })],
        air: K.castIllusion(CASTER, FOE, rnd, 0.6),
      }),
      leaveBeat("remorse", rnd),
    ],
    captions: [
      "the cast on an attacking foe (5 energy, 1 s): the steel arc of its swing at our ally, the thread arrives, and the pink spark at the head is the damage (44 at rank 12). The test is at the cast, once, on the skill",
      "worn 9 s: 3 motes (the catalog's 2.6 rounds up on the feed; the bar loses 2.6). The glyph is two figures, one pale and behind: the image and the regret. A short, cheap hex, 5 s recharge: it is the cover hex of the board",
      "the other case: the foe was not attacking when the thread landed. No spark, no bar drop, the pane forms all the same. A cast with no spark after it is not a miss: the hex is on, the damage was never owed",
      "the end: dust and the thinning ghost, like every plain image. Nothing is left, nothing fires at the end; the damage, if any, was at the start",
    ],
  });
}

// 8 Accumulated Pain ---------------------------------------------------------------------
{
  const rnd = prng(108);
  rows.push({
    name: "Accumulated Pain: 30 damage; if the foe has two or more hexes, it suffers a Deep Wound for 17 s. A spell, not a hex",
    beats: [
      scene({
        actors: [
          casting(CASTER),
          {
            ...hexed(FOE, K.mark(FOE, "phantasm", { rnd })),
            health: 0.6,
            under: K.phantasm(FOE, "behind"),
          },
        ],
        air: K.castHex(CASTER, FOE, rnd) + K.strikePane(FOE, 0.7, 1, rnd) + K.spark(head(FOE), 3.4),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          {
            ...hexed(
              FOE,
              K.mark(FOE, "phantasm", { rnd }),
              D.mark(FOE, "backfire", { fan: 1, rnd }),
            ),
            health: 0.45,
            under: K.phantasm(FOE, "behind"),
            over:
              K.mark(FOE, "phantasm", { rnd }).over +
              D.mark(FOE, "backfire", { fan: 1, rnd }).over +
              condition(FOE, "wound", 0.9),
          },
        ],
        air: K.strikePane(FOE, 1.2, 0.5, rnd) + K.shatter(FOE, rnd, 1.1, 0.8, true),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          {
            ...hexed(FOE, K.mark(FOE, "phantasm", { rnd })),
            health: 0.5,
            under: K.phantasm(FOE, "behind"),
          },
        ],
        air: K.strikePane(FOE, 1.3, 0.35, rnd) + K.shatter(FOE, rnd, 1.4, 0.5, true),
      }),
      scene({
        Z: 2.4,
        actors: [plain(/** @type {Pt} */ ([118, 130]))],
        air: K2.strikePane([118, 130], 1, 1, rnd) + K2.spark(head([118, 130]), 5),
      }),
    ],
    captions: [
      "the cast (5 energy, 2 s): no pane at the slot, no ghost of its own. The hex board's strike pane forms round the head point, the notch glyph on it, and the spark is the 30 damage (typeless). This foe wears one hex, a Phantasm",
      "the test passes: two hexes on the body (the Phantasm and a Domination pane fanned behind it). The strike pane shatters toward the head, as a hex board trigger does, and the Deep Wound's cue lands at the chest (the notch stands in)",
      "the other case: one hex. The strike pane shatters all the same, the spark was the damage, and no wound follows. Hit and test are one tick; the shatter plays either way, the notch is the difference",
      "close (2.4x): the strike pane is Domination's strike form (a pane round the head, gone in a beat), with Illusion's glyph: the notch, a wedge cut from a bar. No silver bar on a strike pane: silvering is for what stays",
    ],
  });
}

// 9 Illusion of Pain ----------------------------------------------------------------------
{
  const rnd = prng(109);
  rows.push({
    name: "Illusion of Pain: 9 damage a second and Health degeneration of 9 for 8 s; when it ends, the foe is healed for 103",
    beats: [
      castBeat("pain", 9, rnd),
      scene({
        actors: [plain(CASTER, C.friend), ill(FOE, "pain", 9, rnd, { rnd }, { health: 0.5 })],
        air: K.pulse(FOE, rnd, 0.45),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ill(FOE, "pain", 0, rnd, { a: 0.3, rnd }, { health: 0.75 }),
        ],
        air: K.stepIn(FOE, rnd, 0.8, 0.7) + given(FOE, 0.7),
      }),
      scene({
        actors: [casting(CASTER), ill(FOE, "pain", 0, rnd, { k: 0.5, rnd }, { health: 0.75 })],
        air: K.castIllusion(CASTER, FOE, rnd, 0.5) + given(FOE, 0.5, 0.8),
      }),
    ],
    captions: [
      "the cast (10 energy, 2 s, 5 s recharge: the PvP numbers): the glyph is the figure with a spark in its chest. Nine motes once worn (8.6 pips at rank 12): the heaviest feed, and it is the half of it",
      "worn 8 s, the pulse: every second a pink ring leaves the body and a spark burns at the head, the 9 typeless damage (8.6), while the feed runs. Pulse and pips together take about 17 a second: the bar drops faster than any hex here",
      "the end: the ghost steps in and the body is given back what it lost: a glass-white ring closing on it, the bar up by 103 (ILLUSION_OF_PAIN_HEAL at rank 12). The game's heal cue takes over; the step-in says the image did it",
      "the other case: the hex is recast while worn. The heal fires first (the catalog's recast check), the ring closing round the half-formed pane, and the new hex lands. The end heal fires on removal too: stripping it heals the foe",
    ],
  });
}

// 10 Recurring Insecurity (elite) ------------------------------------------------------
{
  const rnd = prng(110);
  rows.push({
    name: "Recurring Insecurity (elite): Health degeneration of 5 for 5 s; when it ends, if the foe has another hex, it is reapplied",
    elite: true,
    beats: [
      castBeat("recurring", 5, rnd, { kind: "whole", elite: true }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          {
            ...hexed(
              FOE,
              illusion(K, FOE, "recurring", 5, rnd, { kind: "whole", elite: true, rnd }),
              D.mark(FOE, "backfire", { fan: 1, rnd }),
            ),
            health: 0.6,
          },
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          {
            ...hexed(
              FOE,
              illusion(K, FOE, "recurring", 0, rnd, { kind: "whole", k: 0.5, rnd }),
              D.mark(FOE, "backfire", { fan: 1, rnd }),
            ),
            health: 0.5,
          },
        ],
        air: K.shatter(FOE, rnd, 1.0, 1, false),
      }),
      leaveBeat("recurring", rnd, { kind: "whole" }),
    ],
    captions: [
      "the cast (10 energy, 1 s, 3 s recharge): the only whole pane on the board, the hex board's recurring silhouette, gold-edged. The glyph is the figure with a ring round it, closed: it comes back. Five motes once worn",
      "worn 5 s beside another hex (a Domination pane fanned behind it): two panes at one slot, the front one silvered. The other hex is read on the body at the end, not before; nothing links them while worn",
      "the end with another hex on the body: the whole pane shatters and forms again, as Backfire's does at a trigger, and the ghost steps back out of the body: reapplied, a new 5 s. The shards are the hex board's; no spark, no damage",
      "the end alone: the other hex is gone, so this one dissolves to dust like any image, the ghost thinning. The whole pane's promise, kept or not, is settled only at the end; the board draws both so the two ends read apart",
    ],
  });
}

// ---- the extra rows --------------------------------------------------------------------

/** The kit on one floor: three images on three foes, one of them elite, one pulsing. @param {Rnd} rnd */
const kitOn = (rnd) =>
  scene({
    actors: [
      plain(CASTER, C.friend),
      plain(ALLY, C.friend),
      ill(FOE, "pain", 9, rnd, { rnd }, { health: 0.5 }),
      ill(ADJ, "anguish", 5, rnd, { elite: true, rnd }, { health: 0.6 }),
      ill(NEAR, "phantasm", 5, rnd, { rnd }, { health: 0.65 }),
    ],
    air: K.pulse(FOE, rnd, 0.45) + K.slowed(ADJ, ALLY, 0.9),
  });

/** The ten glyphs on silvered panes at 3.6x, named, five across. @param {Array<[Glyph, string, import("./arcane-status-vocab.mjs").Kind]>} list @param {Rnd} rnd */
const glyphSheet = (list, rnd) => {
  let s = "";
  const cols = 5;
  const step = 50;
  list.forEach(([g, name, kind], i) => {
    const col = i % cols,
      row = Math.floor(i / cols);
    const cx = 26 + col * step,
      cy = 46 + row * 100;
    const sl = K36.slot([0, 0]);
    const b = /** @type {Pt} */ ([cx - sl[0], cy - sl[1]]);
    const elite = g === "anguish" || g === "migraine" || g === "recurring";
    s += K36.mark(b, g, { kind, rnd, elite }).over;
    s += text(cx - 24, cy + 40, name, 8, C.inkDim);
  });
  return s;
};

/** The stack: an Illusion pane in front of two Domination panes on one body at 2.4x; the ghost behind. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([118, 125]);
  const rnd = prng(500);
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(b), hexed: true, health: 0.5 },
        D2.mark(b, "ignorance", { kind: "frosted", fan: 2, rnd }),
        D2.mark(b, "diversion", { kind: "cocked", fan: 1, rnd }),
        illusion(K2, b, "nightmare", 8, rnd, { rnd }, 0.4),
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
  const M = (
    /** @type {Pt} */ b,
    /** @type {Glyph} */ g,
    /** @type {number} */ pips,
    /** @type {MarkOpts} */ o = {},
  ) => hexed(b, illusion(K1, b, g, pips, rnd, { rnd, ...o }));
  const inner = scene({
    Z: 1,
    actors: [
      casting(f1),
      plain(f2, C.friend),
      plain(f3, C.friend, 0.7),
      plain(f4, C.friend),
      { ...M(e1, "pain", 9), health: 0.5 },
      { ...M(e2, "nightmare", 8), health: 0.45 },
      { ...M(e3, "anguish", 5, { elite: true }), health: 0.6 },
      { ...M(e4, "phantasm", 5, { k: 0.5 }), health: 0.7 },
    ],
    air: K1.castIllusion(f1, e4, rnd, 0.5) + K1.pulse(e1, rnd, 0.45) + K1.slowed(e3, f4, 0.9),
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
  "Floors: the kit (Illusion of Pain pulsing, an elite Anguish slowed, a Phantasm at rest) on the two palest and the two darkest shipped floors",
  [
    [
      kitOn(prng(201)),
      `heavenly ground ${HEAVENLY.fill}: the plum edge holds the panes, as on the hex board; the ghost is the thing to watch here, its lilac close to the pale stone, and its plum outer ring is what keeps it`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202)),
      `wet sand ${WET_SAND.fill}: the same; the ghost's pale face is the brightest point of it on sand and carries the stand. The motes read as a dotted line from body to ghost`,
      WET_SAND,
    ],
    [
      kitOn(prng(203)),
      `Training Ground grass ${TRAIN.fill}: the plum sinks, the lilac carries the ghost and the glass the panes. Nothing is on the ground but the slowed arc, which is the renderer's, so #5289's rim rule has nothing to do here`,
      TRAIN,
    ],
    [
      kitOn(prng(204)),
      `the hall ${HALL.fill}, the darkest floor: the ghost reads best here, lilac on near-black, and the pink of the pulse is the brightest thing in the panel on every floor, which is the point`,
      HALL,
    ],
  ],
);

{
  const rnd = prng(301);
  /** @type {Array<[Glyph, string, import("./arcane-status-vocab.mjs").Kind]>} */
  const sheet = [
    ["phantasm", "Phantasm", "frosted"],
    ["nightmare", "Nightmare", "frosted"],
    ["phantom", "Ph. Pain", "frosted"],
    ["shrinking", "Shrinking", "frosted"],
    ["anguish", "Anguish", "frosted"],
    ["migraine", "Migraine", "frosted"],
    ["remorse", "Remorse", "frosted"],
    ["accumulated", "Accumul.", "frosted"],
    ["pain", "Ill. of Pain", "frosted"],
    ["recurring", "Recurring", "whole"],
  ];
  const b = /** @type {Pt} */ ([118, 125]);
  const feedClose = scene({
    Z: 2.4,
    actors: [hexed(b, illusion(K2, b, "nightmare", 8, rnd, { rnd }, 0.15))],
    air: K2.pulse(b, rnd, 0.5) + limitRing(b, 2.4),
  });
  extraRow(
    rows.length + 1,
    "Reads apart: the ten glyphs at 3.6x, the feed and the pulse at 2.4x, the stack with Domination at 2.4x, and a 4v4 at game zoom",
    [
      [
        glyphSheet(sheet, rnd),
        "every glyph is the phantasm varied: lone, with the hanging dream, gapped, framed, bent with a bar, the ache through the head, two figures, the notch, the spark in the chest, ringed. Gold edges on the three elites",
        STUDY,
      ],
      [
        feedClose,
        "the feed and the pulse (2.4x): the Nightmare's eight motes on their way up and, over them, Illusion of Pain's second: the pink ring leaving the body and the spark at the head. Square motes are the feed; the spark is damage",
        STUDY,
      ],
      [
        stackClose(),
        "three hexes on one body (2.4x): a Nightmare in front, silvered, Diversion cocked behind it, Ignorance frosted at the back: the hex board's fan. One ghost behind the body whatever else is worn, however many images",
        STUDY,
      ],
      [
        crowd(rnd),
        "a 4v4 at game zoom (1 px/unit): Illusion of Pain pulsing on one foe, a Nightmare on the next, an elite Anguish slowed on the third, a Phantasm forming on the fourth. The ghosts read as a pale second rank behind the red one",
        STUDY,
      ],
    ],
  );
}

{
  const rnd = prng(401);
  const b = /** @type {Pt} */ ([118, 125]);
  const still1 = scene({
    Z: 2.4,
    actors: [hexed(b, illusion(K2, b, "phantasm", 0, rnd, { k: 0.5, rnd }))],
    air: K2.thread([b[0] - 140, b[1] + 30], K2.slot(b)),
  });
  const still2 = scene({
    actors: [plain(CASTER, C.friend), ill(FOE, "nightmare", 8, rnd, { rnd }, { health: 0.5 })],
  });
  const still3 = scene({
    actors: [plain(CASTER, C.friend), ill(FOE, "pain", 9, rnd, { rnd }, { health: 0.5 })],
    air: K.pulse(FOE, rnd, 0.5),
  });
  const s1 = /** @type {Pt} */ ([70, 125]),
    s2 = /** @type {Pt} */ ([180, 125]);
  const still4 = scene({
    Z: 2.4,
    actors: [
      {
        ...hexed(s1, K2.mark(s1, "phantom", { a: 0.3, rnd })),
        health: 0.5,
        over: K2.mark(s1, "phantom", { a: 0.3, rnd }).over + condition(s1, "wound", 0.9, 2.4),
      },
      hexed(s2, illusion(K2, s2, "phantasm", 0, rnd, { a: 0.45, rnd })),
    ],
    air: K2.stepIn(s1, rnd, 0.6) + K2.leave(s2, rnd, 0.5),
  });
  extraRow(
    rows.length + 2,
    "Reduced motion: the cast, the feed, the pulse and the ends as stills",
    [
      [
        still1,
        "reduced motion, the cast (2.4x): the pane half-formed at the end of the thread and the ghost half-way out of the body, for the cast's first 300 ms, then the worn frame. No ring spins, no mote rises",
        STUDY,
      ],
      [
        still2,
        "reduced motion, worn: the motes stand on the line from body to ghost at fixed stations, one per pip, and do not climb. The count still reads; the motion was the garnish",
        STUDY,
      ],
      [
        still3,
        "reduced motion, the pulse: the ring held at half its travel and the spark at the head for 300 ms each second, then the worn frame. The second still ticks; it does not swell",
        STUDY,
      ],
      [
        still4,
        "reduced motion, the ends (2.4x): left, the step-in as one frame, the ghost half in the body, the ring at half, the notch already there; right, a plain image's end, the pane half gone, the ghost half thinned, the dust at the feet",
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
    "#5273 Mesmer slice 4, board A: Illusion Magic, the images that feed. The silvered pane and the phantasm behind",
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
    `glass ${ARCANE.glass} · pane ${ARCANE.pane} · pink ${ARCANE.pink} (damage, the step-in ring) · plum ${ARCANE.plum} (every edge, the ghost's outer ring) · mote ${ARCANE.mote} is the feed · weary ${ARCANE.weary} is frost · gold ${GOLD} is the elite edge`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "violet #a77bff is the renderer's hex halo, never a mark · the ghost is plum under lilac with a glass face · the notch, the hairline and the heal ring stand in for the renderer's condition and heal cues",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u, adjacent 40 u · pane 5.2×7.2 u at the slot (0.82 r, -0.8 r), silver bar on its lower right · the ghost at (-0.75 r, -0.5 r), one body radius · ${f(u(1))} px per unit · nothing travels from the caster but the thread`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-arcane-illusion-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
