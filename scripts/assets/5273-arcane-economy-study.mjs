// Study board for #5273, Mesmer slice 5, Inspiration Magic board D: the
// rest of the energy economy. Signet of Humility, Hex Eater Signet, Ether
// Signet, Signet of Recall, Channeling, Lyssa's Aura, Auspicious
// Incantation, Mantra of Recall, Ether Lord, Ether Phantom, Spirit of
// Failure and Spirit Shackles: four beats each (cast, worn, the pay, the end
// or the other case), over the renderer's bodies, rings, halo and bars, at
// study zoom with close-ups; then the kit on four floors, and a reads-apart
// row.
//
// It stacks on board C's mantras (`arcane-mantra-vocab.mjs`) with the purse,
// the payout, the trickle, the leak, the sealed lock, the price, the tithe,
// the gather, the mend paid and the four ether glyphs
// (`arcane-economy-vocab.mjs`).
//
// `node scripts/assets/5273-arcane-economy-study.mjs` writes
// `docs/art/5273-arcane-economy-study.png`. The doc beside it is the study.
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
import { arcaneEconomyVocab } from "./arcane-economy-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = arcaneEconomyVocab(S);
const D2 = arcaneEconomyVocab(2.4); // the close-ups and the purse frieze
const D36 = arcaneEconomyVocab(3.6); // the glyph frieze
const D16 = arcaneEconomyVocab(1.6); // row 0
const D1 = arcaneEconomyVocab(1); // game zoom
const { BODY, R, TAU, ARCANE, GOLD, HEAL, TRAIN, HALL, WET_SAND, HEAVENLY, BRASS, PANE_V, STEEL } =
  D;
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
 * @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
  if (o.down) return (o.under ?? "") + D.fallen([x, y], o.team) + (o.over ?? "");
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

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, bar?: boolean, down?: boolean }} Actor */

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
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k, health });
/** A body wearing a Domination hex: the violet halo and the pane at the slot. @param {Pt} b @param {Rnd} rnd @param {string} [team] */
const hexedBody = (b, rnd, team = C.foe, health = 0.7) =>
  wear({ ...plain(b, team, health), hexed: true }, D.mark(b, "empathy", { rnd }));
/** A Mesmer wearing an Energy enchantment: the brass ring and the purse. @param {Pt} b @param {import("./arcane-economy-vocab.mjs").Purse} kind @param {Parameters<typeof D.purse>[2]} [o] @param {ReturnType<typeof arcaneEconomyVocab>} [V] */
const pursed = (b, kind, o = {}, V = D) =>
  wear(
    { ...plain(b, C.friend), enchanted: true, elite: kind === "recall" || kind === "lyssa" },
    V.purse(b, kind, o),
  );
/** A foe wearing one of the four hexes: the halo and the ether pane. @param {Pt} b @param {import("./arcane-economy-vocab.mjs").EtherGlyph} glyph @param {Parameters<typeof D.ether>[2]} [o] @param {ReturnType<typeof arcaneEconomyVocab>} [V] */
const hexedWith = (b, glyph, o = {}, V = D) =>
  wear({ ...plain(b, C.foe, 0.7), hexed: true }, V.ether(b, glyph, o));

// ---- positions ---------------------------------------------------------------------

const CAST = /** @type {Pt} */ ([66, 136]); // the Mesmer casting at a foe
const TGT = /** @type {Pt} */ ([192, 106]); // the foe it casts at
const M = /** @type {Pt} */ ([125, 128]); // one body alone

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(1);
  rows.push({
    name: "Family language, continued: the purse at the chest, the sealed lock and the price, the four glyphs, the trickle, the leak and the payout",
    beats: [
      scene({
        Z: 1.6,
        actors: [
          pursed([48, 78], "recall", {}, D16),
          pursed([125, 78], "signet-recall", {}, D16),
          pursed([202, 78], "auspicious", {}, D16),
          pursed([85, 168], "channeling", {}, D16),
          pursed([165, 168], "lyssa", {}, D16),
        ],
      }),
      scene({
        Z: 1.6,
        actors: [
          wear(plain([55, 128], C.foe), D16.sealedLock([55, 128], { rnd })),
          wear(plain([125, 128], C.friend), D16.price([125, 128])),
          wear(plain([195, 128], C.foe), D16.lock([195, 128], { rnd })),
        ],
      }),
      scene({
        Z: 1.6,
        actors: [
          hexedWith([42, 78], "lord", { rnd }, D16),
          hexedWith([150, 78], "phantom", { rnd }, D16),
          hexedWith([42, 170], "failure", { rnd }, D16),
          hexedWith([150, 170], "shackles", { rnd }, D16),
        ],
      }),
      scene({
        Z: 1.6,
        actors: [
          pursed([48, 128], "lyssa", {}, D16),
          hexedWith([125, 128], "phantom", { rnd }, D16),
          { ...plain([202, 128], C.friend), enchanted: true, elite: true },
        ],
        air:
          D16.trickle([48, 128], 0.45) +
          D16.leak([125, 128], rnd, 0.5) +
          D16.payout([202, 128], "recall", rnd, 22, 0.45),
      }),
    ],
    captions: [
      "THE PURSE: a glass square at the chest, the seal's place, inside the brass ring: what an Energy enchantment promises. Full of motes it pays on its end: Mantra of Recall (gold), Signet of Recall with a long sheet beside it (time). A pane and a mote: Auspicious. One mote in a ring: Channeling. Four in a column, gold: Lyssa's Aura.",
      "THE SEALED LOCK (left): the lock board's grey pane at the foe's hand slot, gold edged, with the seal's diamond on it: Signet of Humility's disable. THE PRICE (middle): the seal grey and a short shutter on the Mesmer's own hand slot. Right, Domination's lock for comparison: the frozen pink snap says an interrupt did it.",
      "THE FOUR GLYPHS, the hex board's pane at the slot: a crown of three squares (Ether Lord), an empty mote outline (Ether Phantom: Energy that is not there), a swing past a mote (Spirit of Failure), two bars over a mote (Spirit Shackles). Lilac halo over the bar, as every hex.",
      "THE TRICKLE (left): a mote at a time rising from the purse into the head, a loop: a regeneration worn. THE LEAK (middle): a mote at a time rising off the head and fading, a loop: a degeneration worn. THE PAYOUT (right): the purse cracks and fades, its motes rise into the head, two columns past ten.",
    ],
  });
}

// 1 Signet of Humility ------------------------------------------------------------------
{
  const rnd = prng(11);
  const h = D.hand(CAST, TGT);
  rows.push({
    name: "Signet of Humility: 3 s, 20 s recharge, no cost. Foe's elite disabled 13 s; your own non-Mesmer skills disabled 4 s, elite or none",
    beats: [
      scene({
        actors: [
          wear(casting(CAST, C.friend, 0.7), D.price(CAST, { k: 0.4, a: 0.6 })),
          wear(plain(TGT), D.sealedLock(TGT, { k: 0.5, lit: true, rnd })),
        ],
        air: D.seal(CAST, 0.9) + D.thread(h, D.handSlot(TGT), 0.9),
      }),
      scene({
        actors: [
          wear(plain(CAST, C.friend), D.price(CAST)),
          wear(plain(TGT), D.sealedLock(TGT, { rnd })),
        ],
      }),
      scene({
        actors: [wear(plain(CAST, C.friend), D.price(CAST)), plain(TGT)],
        air: D.seal(CAST, 0.5) + D.thread(h, D.handSlot(TGT), 0.4),
      }),
      scene({
        actors: [
          wear(plain(CAST, C.friend), D.price(CAST, { t: 0.1, a: 0.45 })),
          wear(plain(TGT), D.sealedLock(TGT, { t: 0.7, rnd })),
        ],
        air: D.clear(CAST, 0.6),
      }),
    ],
    captions: [
      "CAST: the seal at the chest (a signet: no ring at the hand) and the thread of thought to the foe's HAND slot, where the sealed lock forms gold-edged: the elite. Behind the seal the Mesmer's own shutter is already drawing shut: the price is part of the cast.",
      "WORN: the foe wears the sealed lock 13 s: grey glass at the hand, gold edge, the seal's diamond where Domination's locks carry the frozen snap. The Mesmer wears the price: the seal gone grey at the chest and the shutter across its own hand slot, 4 s.",
      "THE PRICE ALONE: the foe carries no elite. The thread arrives, nothing forms at its hand, and the Mesmer's shutter closes all the same (skill-disabled, both). The game pays the price with or without an elite to take; the board draws the game.",
      "THE END: at 4 s the shutter clears (the lock board's end: grey thins to glass, a glint, no shards) and the grey seal goes with it. The foe's sealed lock stays, thinning over its 13 s, and clears the same way. Two ends, nine seconds apart.",
    ],
  });
}

// 2 Hex Eater Signet ---------------------------------------------------------------------
{
  const rnd = prng(21);
  const A2 = /** @type {Pt} */ ([150, 150]); // the touched ally
  const A3 = /** @type {Pt} */ ([196, 112]); // an adjacent hexed ally
  const A4 = /** @type {Pt} */ ([118, 92]); // another
  const MS = /** @type {Pt} */ ([70, 160]); // the Mesmer, adjacent
  const allies = [A2, A3, A4];
  rows.push({
    name: "Hex Eater Signet: touch, 1 s, 15 s recharge, no cost. One hex off the touched ally and each adjacent hexed ally; ~3 Energy per hex",
    beats: [
      scene({
        actors: [
          wear(casting(MS, C.friend, 0.6)),
          hexedBody(A2, rnd, C.friend),
          hexedBody(A3, rnd, C.friend),
          hexedBody(A4, rnd, C.friend),
        ],
        air: D.seal(MS, 0.9) + D.thread(D.hand(MS, A2), D.slot(A2), 0.9),
      }),
      scene({
        actors: [
          plain(MS, C.friend),
          plain(A2, C.friend),
          plain(A3, C.friend),
          plain(A4, C.friend),
        ],
        air: D.seal(MS, 0.7) + allies.map((a) => D.mendPaid(a, MS, rnd, { k: 0.25 })).join(""),
      }),
      scene({
        actors: [
          plain(MS, C.friend),
          plain(A2, C.friend),
          plain(A3, C.friend),
          plain(A4, C.friend),
        ],
        air: D.seal(MS, 0.35) + allies.map((a) => D.mendPaid(a, MS, rnd, { k: 0.75 })).join(""),
      }),
      scene({
        actors: [
          wear(casting(MS, C.friend, 0.6)),
          plain(A2, C.friend),
          plain(A3, C.friend),
          plain(A4, C.friend),
        ],
        air: D.seal(MS, 0.9) + D.thread(D.hand(MS, A2), D.slot(A2), 0.5),
      }),
    ],
    captions: [
      "CAST: the Mesmer adjacent to the ally, the seal at its chest, the thread to the touched ally's SLOT, where its hex pane hangs. Two more allies within adjacent wear hexes; nothing yet says they are in it. Touch range: the two bodies nearly meet.",
      "THE LIFT: board B's mend on three blue bodies at once: each pane leaves its slot and cracks, each halo goes (status-removed per ally). The touched ally first, the adjacent two with it. No spark anywhere: nothing is hurt, a hex is being eaten.",
      "THE PAY: motes form in each cracked pane, three a hex, and ride to the Mesmer's HEAD, not the hand: the hexes paid Energy, not a copy. One energy-gain for the lot, so the count is the catalog's per hex times the allies whose status-removed arrived.",
      "THE OTHER CASE: the ally wears nothing. The thread arrives, nothing lifts, nothing pays; the seal fades and the signet recharges all the same. The game skips unhexed allies where the wiki reads as if any ally paid; the board draws the game.",
    ],
  });
}

// 3 Ether Signet -------------------------------------------------------------------------
{
  const rnd = prng(31);
  rows.push({
    name: "Ether Signet: self, 1 s, 45 s recharge, no cost. Under 9 Energy: gain 18. At 9 or more: nothing, and it recharges all the same",
    beats: [
      scene({ actors: [casting(M, C.friend, 0.7)], air: D.seal(M, 0.9) }),
      scene({ actors: [plain(M, C.friend)], air: D.seal(M, 0.8) + D.gather(M, rnd, 18, 0.15) }),
      scene({ actors: [plain(M, C.friend)], air: D.seal(M, 0.5) + D.gather(M, rnd, 18, 0.6) }),
      scene({ actors: [plain(M, C.friend)], air: D.seal(M, 0.3) }),
    ],
    captions: [
      "CAST: the seal at the chest, the cast bar, no ring at the hand and nothing at any foe: a signet, aimed at nobody. One second. The bar is the only thing that moves.",
      "THE GATHER begins: eighteen motes form in a ring round the head, out of the air, twelve units off. Nobody loses them: the loose forming is board A's still (Waste Not, Want Not), where Energy came from nowhere. The seal still stands at the chest.",
      "THE GATHER falls in: the ring closes on the head, three waves of six, and the head glows lilac as they go in (energy-gain, 18, under the signet's id). Eighteen is the flood's count, but a ring, not two columns: the motes had no hand to start from.",
      "THE OTHER CASE: at 9 Energy or more nothing fires. The seal fades over its last half second with no motes anywhere, and the 45 s recharge runs: the dry seal. No event but skill-used reaches the client, which is exactly what the frame should show.",
    ],
  });
}

// 4 Signet of Recall ---------------------------------------------------------------------
{
  const rnd = prng(41);
  rows.push({
    name: "Signet of Recall: self, 0.25 s, 20 s recharge, no cost. -4 Energy regeneration 6 s; when it ends, gain ~19",
    beats: [
      scene({
        actors: [
          wear(casting(M, C.friend, 0.8), D.purse(M, "signet-recall", { k: 0.55, lit: 0.6 })),
        ],
        air: D.seal(M, 0.45),
      }),
      scene({
        actors: [wear(plain(M, C.friend), D.purse(M, "signet-recall", { t: 0.6 }))],
        air: D.leak(M, rnd, 0.55),
      }),
      scene({ actors: [plain(M, C.friend)], air: D.payout(M, "signet-recall", rnd, 19, 0.45) }),
      scene({ actors: [plain(M, C.friend)], air: D.payout(M, "signet-recall", rnd, 19, 0.95) }),
    ],
    captions: [
      "CAST: a quarter second. The seal forms at the chest and, instead of fading, becomes the purse: nineteen tiny motes behind glass, the seal's diamond left as a watermark, and a long glass sheet standing beside it: time. No brass ring: a signet's effect is not an enchantment.",
      "WORN, the debt: 6 s of -4 regeneration. The sheet beside the purse shortens as the time runs; the leak rises off the head, one mote at a time, and fades. The pips are not an event: the leak is a worn loop keyed on the status, and the sheet on its endsAt.",
      "THE PAYOUT: at 6 s the purse cracks and fades, and its nineteen motes rise from the chest into the head in two columns, the flood (energy-gain and status-expired together). The debt paid back with interest, in the one loud frame of the row.",
      "THE END: the last motes go in, the head glows, nothing is left at the chest. A Mesmer who dies before 6 s never sees this: the status goes with the body and the game pays nothing. Signet of Recall cannot end early otherwise: no foe strips a signet's effect.",
    ],
  });
}

// 5 Channeling ---------------------------------------------------------------------------
{
  const rnd = prng(51);
  const CEN = /** @type {Pt} */ ([118, 118]);
  const foes = /** @type {Pt[]} */ ([
    [172, 76],
    [196, 136],
    [150, 182],
    [60, 60],
  ]);
  const far = /** @type {Pt} */ ([236, 206]);
  rows.push({
    name: "Channeling: enchantment 5e, 1 s, 10 s recharge, 46 s. Whenever you cast a spell, gain 1 Energy per foe in the area",
    beats: [
      scene({
        actors: [
          wear(
            { ...casting(M, C.friend, 0.6), enchanted: true },
            D.purse(M, "channeling", { k: 0.5, lit: 0.6 }),
          ),
        ],
      }),
      scene({ actors: [pursed(M, "channeling")] }),
      scene({
        Z: 1,
        actors: [
          wear(
            { ...casting(CEN, C.friend, 0.5), enchanted: true },
            D1.purse(CEN, "channeling", { lit: 0.5 }),
          ),
          ...foes.map((p) => plain(p)),
          plain(far),
        ],
        ground: D1.area(CEN, 109, 0.5),
        air:
          D1.handRing(CEN, foes[0], rnd) +
          D1.thread(D1.hand(CEN, foes[0]), D1.head(foes[0]), 0.8) +
          D1.tithe(foes, CEN, rnd, 0.6),
      }),
      scene({ actors: [pursed(M, "channeling", { a: 0.4, t: 0 })] }),
    ],
    captions: [
      "CAST: the brass ring forms at the feet (the renderer's enchantment) and the purse at the chest with it: one mote in a plum ring, the ring being the area. A spell on yourself: a cast bar, no thread, no target.",
      "WORN: 46 s of brass and the purse, nothing moving. It reads as an Energy enchantment by the purse, and as Channeling by the one mote in its ring: one, per foe, in the area. The purse is the whole difference from the Mesmer's other brass rings.",
      "THE TITHE, at 1 px/unit: a spell at one foe with four in the area (the flat lilac ring, 109 u, board A's area). A mote forms loose beside each foe's head and flies into the Mesmer's head: four. The foe outside the ring pays nothing; nobody loses anything.",
      "THE END: at 46 s the ring and the purse fade together. Channeling is a long enchantment and the common end is a strip (board B's lift): the purse goes with the ring and pays nothing, which is the point of a purse that holds one mote.",
    ],
  });
}

// 6 Lyssa's Aura -------------------------------------------------------------------------
{
  const rnd = prng(61);
  rows.push({
    name: "Lyssa's Aura: elite enchantment 5e, 1 s, 30 s recharge, 10 s. +4 Energy regeneration; a spell at a foe renews the duration",
    beats: [
      scene({
        actors: [
          wear(
            { ...casting(M, C.friend, 0.6), enchanted: true, elite: true },
            D.purse(M, "lyssa", { k: 0.5, lit: 0.6 }),
          ),
        ],
      }),
      scene({ actors: [pursed(M, "lyssa")], air: D.trickle(M, 0.4) }),
      scene({
        actors: [
          wear(
            { ...casting(CAST, C.friend, 0.7), enchanted: true, elite: true },
            D.purse(CAST, "lyssa", { lit: 0.5 }),
          ),
          plain(TGT),
        ],
        air:
          D.handRing(CAST, TGT, rnd) +
          D.thread(D.hand(CAST, TGT), D.head(TGT), 0.9) +
          D.trickle(CAST, 0.7),
      }),
      scene({ actors: [pursed(M, "lyssa", { a: 0.4, t: 0 })], air: D.trickle(M, 0.9, 0.4) }),
    ],
    captions: [
      "CAST: brass and gold rings (the renderer's enchantment and elite) and the purse forming at the chest, gold edged, with four tiny motes in a column: four pips. Nothing else: an elite that does its work quietly.",
      "WORN: the trickle. One mote at a time rises from the purse's top into the head, a loop, while the aura holds: a regeneration you can see without a number. The pips are not an event; the loop is keyed on the worn status alone, and stops when it goes.",
      "THE RENEW: a spell at a foe, and the aura's duration resets to 10 s. The game emits nothing for it: only endsAt moves. The purse flashes once when the client sees endsAt jump ahead while the status stays, a render-side join on a real frame field. The trickle carries on.",
      "THE END: 10 s with no spell at a foe, and the rings and the purse fade; the last trickle mote goes in and the loop stops. Stripped early, the same fade behind board B's lift. Lyssa's Aura refunds nothing: its purse was never full, only running.",
    ],
  });
}

// 7 Auspicious Incantation ---------------------------------------------------------------
{
  const rnd = prng(71);
  rows.push({
    name: "Auspicious Incantation: enchantment 5e, 1 s, 20 s recharge, 20 s. Your next spell is disabled 6 s longer and you gain 182% of its cost",
    beats: [
      scene({
        actors: [
          wear(
            { ...casting(M, C.friend, 0.6), enchanted: true },
            D.purse(M, "auspicious", { k: 0.5, lit: 0.6 }),
          ),
        ],
      }),
      scene({ actors: [pursed(M, "auspicious")] }),
      scene({
        actors: [
          wear(
            { ...casting(CAST, C.friend, 0.9), enchanted: true },
            D.lock(CAST, { k: 0.6, plain: true, lit: true, rnd }),
          ),
          plain(TGT),
        ],
        air:
          D.handRing(CAST, TGT, rnd) +
          D.thread(D.hand(CAST, TGT), D.head(TGT), 0.9) +
          D.payout(CAST, "auspicious", rnd, 9, 0.5),
      }),
      scene({ actors: [wear(plain(M, C.friend), D.lock(M, { plain: true, t: 0.6, rnd }))] }),
    ],
    captions: [
      "CAST: the brass ring and the purse holding a small pane (a skill, the next one) with a mote beside it (its cost, back) and a grey hairline under the pane (the lock to come). One second, on yourself.",
      "WORN: up to 20 s of waiting for a spell. The purse is the only mark; it says: the next skill pays. A Mesmer wearing it and a Mesmer wearing Channeling differ by what is behind the glass, read at 2.4x and above; at game zoom both are a purse on brass.",
      "THE PAYOUT: the next spell is cast and the purse pays as it leaves: the ring goes, the purse cracks, and nine motes rise into the head for a 5-Energy spell (182%, rounded). At the hand slot a plain lock forms, no snap: this disable was bought, not interrupted.",
      "THE END: the spell sits locked 6 s past its recharge; the lock board's lock, plain, thinning, then clearing. Nothing at the chest, no ring. The purse is spent: Auspicious ends when it pays, and if the 20 s run out first, it fades and pays nothing.",
    ],
  });
}

// 8 Mantra of Recall ---------------------------------------------------------------------
{
  const rnd = prng(81);
  const STRIPPER = /** @type {Pt} */ ([208, 108]);
  rows.push({
    name: "Mantra of Recall: elite enchantment 10e, 1 s, 30 s recharge, 20 s. When it ends, however it ends, gain ~22 Energy",
    beats: [
      scene({
        actors: [
          wear(
            { ...casting(M, C.friend, 0.6), enchanted: true, elite: true },
            D.purse(M, "recall", { k: 0.5, lit: 0.6 }),
          ),
        ],
      }),
      scene({ actors: [pursed(M, "recall", { t: 0.5 })] }),
      scene({ actors: [plain(M, C.friend)], air: D.payout(M, "recall", rnd, 22, 0.5) }),
      scene({
        actors: [plain(CAST, C.friend), casting(STRIPPER, C.foe, 0.8)],
        air:
          D.handRing(STRIPPER, CAST, rnd) +
          D.thread(D.hand(STRIPPER, CAST), D.head(CAST), 0.9) +
          D.lift(CAST, STRIPPER, rnd, "enchantment", 1.4) +
          D.payout(CAST, "recall", rnd, 22, 0.35),
      }),
    ],
    captions: [
      "CAST: in the game Mantra of Recall is an enchantment, not a stance: brass and gold rings, not board C's hoop. The purse forms at the chest already full: twenty-two tiny motes behind gold-edged glass. The name says mantra; the body says enchantment, which is the truth.",
      "WORN: the full purse on brass and gold for 20 s. The glass thins as the time runs (t on the status's endsAt) but the motes stay: the Energy is owed whatever happens. Beside Signet of Recall's purse there is no sheet: this one does not need the time to run out.",
      "THE PAYOUT at 20 s: the purse cracks and fades and twenty-two motes rise from the chest into the head in two columns, the flood (energy-gain and status-expired, one message). The largest single gain on any Mesmer board, and it is the Mesmer's own.",
      "THE OTHER CASE, stripped: a foe's thread, the brass ring lifting and cracking (board B's lift), and the purse paying all the same, its motes rising through the falling shards. The game pays on any end, death included.",
    ],
  });
}

// 9 Ether Lord ---------------------------------------------------------------------------
{
  const rnd = prng(91);
  rows.push({
    name: "Ether Lord: hex 5e, 2 s, 20 s recharge. You lose all Energy; 9 s: the foe -3 Energy regeneration, you +3",
    beats: [
      scene({
        actors: [casting(CAST, C.friend, 0.9), hexedWith(TGT, "lord", { k: 0.5, lit: true, rnd })],
        air: D.castHex(CAST, TGT, rnd) + D.take(CAST, TGT, rnd, 8, "head", 0.5),
      }),
      scene({
        actors: [plain(CAST, C.friend), hexedWith(TGT, "lord", { rnd })],
        air: D.leak(TGT, rnd, 0.5) + D.trickle(CAST, 0.4),
      }),
      scene({
        Z: 2.4,
        actors: [plain([60, 150], C.friend), hexedWith([190, 150], "lord", { rnd }, D2)],
        air: D2.leak([190, 150], rnd, 0.6) + D2.trickle([60, 150], 0.5),
      }),
      scene({
        actors: [plain(CAST, C.friend), hexedWith(TGT, "lord", { a: 0.4, rnd })],
      }),
    ],
    captions: [
      "CAST: 2 s. The hex board's cast (hand ring, thread to the slot, the pane forming with its crown) and the Mesmer's own head shedding every mote it has: energy-loss on the caster, all of it, under the hex's id. Board A's loss, turned on yourself: rising motes are Energy lost, whoever's head.",
      "WORN: 9 s of two loops. The foe wears the crown pane and the leak: a mote at a time rising off its head and fading. The Mesmer wears the trickle: a mote at a time rising into its head from the chest. No purse, no ring: the Mesmer's half is a skill effect, worn bare.",
      "THE TWO HALVES at 2.4x: the Lord's crown, three squares and a bar, over the leaking head on the right; the trickle climbing into the head on the left. There is no pay beat: the pips are the pay, and both loops are keyed on their worn status, not on an amount.",
      "THE END: at 9 s the pane fades, the halo goes, both loops stop. Stripped early, the same fade behind board B's lift, and the Mesmer's half ends with it (the two statuses are one skill). Nothing is paid at the end: Ether Lord was paid in advance, by the Mesmer.",
    ],
  });
}

// 10 Ether Phantom -----------------------------------------------------------------------
{
  const rnd = prng(101);
  const MONK = /** @type {Pt} */ ([236, 170]);
  rows.push({
    name: "Ether Phantom: hex 5e, 1 s, 10 s recharge, 10 s. -1 Energy regeneration; if it ends early, the foe loses ~4 Energy",
    beats: [
      scene({
        actors: [
          casting(CAST, C.friend, 0.7),
          hexedWith(TGT, "phantom", { k: 0.5, lit: true, rnd }),
        ],
        air: D.castHex(CAST, TGT, rnd),
      }),
      scene({
        actors: [plain(CAST, C.friend), hexedWith(TGT, "phantom", { rnd })],
        air: D.leak(TGT, rnd, 0.45),
      }),
      scene({
        actors: [plain(CAST, C.friend), { ...plain(TGT, C.foe, 0.7) }, casting(MONK, C.foe, 0.9)],
        air:
          D.thread(D.hand(MONK, TGT), D.slot(TGT), 0.7) +
          D.lift(TGT, MONK, rnd, "hex", 1.4) +
          D.take(TGT, CAST, rnd, 4, "head", 0.6),
      }),
      scene({
        actors: [plain(CAST, C.friend), hexedWith(TGT, "phantom", { a: 0.4, rnd })],
      }),
    ],
    captions: [
      "CAST: the hex board's cast, the pane forming at the slot with an empty mote drawn in dashes: Energy that is not there. One second, the cheapest hex on the board.",
      "WORN: 10 s of the smallest leak, one pip: a single mote rising off the head and fading, slowly, then the next. The empty mote in the pane is the promise: remove this and it costs you. A Mesmer who sees a monk reach for it is seeing the pay coming.",
      "THE PAY, ended early: the foe's monk removes it (the thread from the right, board B's lift: the pane leaves the slot and cracks) and four motes rise off the foe's head and go nowhere (energy-loss with status-removed): lost, not taken. The Mesmer gains nothing.",
      "THE END, on time: at 10 s the pane fades and the halo goes, and nothing is paid: the foe sat it out. Ether Phantom's wager is drawn in the two end panels: break it and pay, or carry it and leak. Both reads need no number.",
    ],
  });
}

// 11 Spirit of Failure -------------------------------------------------------------------
{
  const rnd = prng(111);
  const VICTIM = /** @type {Pt} */ ([236, 176]); // whom the hexed foe swings at
  rows.push({
    name: "Spirit of Failure: hex 15e, 3 s, 20 s recharge, 30 s. The foe has a 25% chance to miss; each miss, you gain ~3 Energy",
    beats: [
      scene({
        actors: [
          casting(CAST, C.friend, 0.5),
          hexedWith(TGT, "failure", { k: 0.5, lit: true, rnd }),
        ],
        air: D.castHex(CAST, TGT, rnd),
      }),
      scene({
        actors: [
          plain(CAST, C.friend),
          hexedWith(TGT, "failure", { rnd }),
          plain(VICTIM, C.friend),
        ],
        air: D.swing(TGT, VICTIM, 0.9),
      }),
      scene({
        actors: [
          plain(CAST, C.friend),
          hexedWith(TGT, "failure", { lit: true, rnd }),
          plain(VICTIM, C.friend),
        ],
        air:
          D.swing(TGT, VICTIM, 0.5) +
          D.carry(D.hand(TGT, VICTIM), D.head(CAST), 3, rnd, 0.55, 1, 6),
      }),
      scene({
        actors: [plain(CAST, C.friend), hexedWith(TGT, "failure", { a: 0.4, rnd })],
      }),
    ],
    captions: [
      "CAST: 3 s, the longest cast on the board, 15 Energy: the hex board's cast and the pane forming with a swing past a mote: a steel slant that misses the square at its foot. Steel is the body's own colour, borrowed from the stances: this hex is about attacks.",
      "WORN: 30 s on an attacker. The foe swings (the renderer's steel arc) at an ally and hits: nothing happens, three times in four. The pane hangs at the slot, the halo over the bar; the glyph is the only thing on the body that says the odds are now against it.",
      "THE PAY: the swing misses (attack-missed, the renderer's float), the pane flashes, and three motes form at the foe's hand, where the swing went astray, and fly to the Mesmer's head: a siphon without a thread (energy-gain under the hex's id; the caster is the Mesmer).",
      "THE END: at 30 s the pane fades and the halo goes. Nothing is paid at the end, nothing is paid when stripped: Spirit of Failure pays only on the miss, and a foe that stops attacking pays nothing at all, which is what the Mesmer wanted anyway.",
    ],
  });
}

// 12 Spirit Shackles ---------------------------------------------------------------------
{
  const rnd = prng(121);
  const VICTIM = /** @type {Pt} */ ([236, 176]);
  rows.push({
    name: "Spirit Shackles: hex 10e, 3 s, 8 s recharge, 17 s. Whenever the foe attacks, it loses 5 Energy",
    beats: [
      scene({
        actors: [
          casting(CAST, C.friend, 0.5),
          hexedWith(TGT, "shackles", { k: 0.5, lit: true, rnd }),
        ],
        air: D.castHex(CAST, TGT, rnd),
      }),
      scene({
        actors: [plain(CAST, C.friend), hexedWith(TGT, "shackles", { rnd })],
      }),
      scene({
        actors: [
          plain(CAST, C.friend),
          hexedWith(TGT, "shackles", { lit: true, rnd }),
          plain(VICTIM, C.friend),
        ],
        air: D.swing(TGT, VICTIM, 0.9) + D.take(TGT, CAST, rnd, 5, "head", 0.55),
      }),
      scene({
        Z: 2.4,
        actors: [
          hexedWith([70, 150], "failure", { rnd }, D2),
          hexedWith([190, 150], "shackles", { rnd }, D2),
        ],
      }),
    ],
    captions: [
      "CAST: 3 s, the hex board's cast, the pane forming with two plum bars over a mote: the shackle, and the Energy it costs each swing. The shortest recharge on the board (8 s): a Mesmer can keep two foes in them.",
      "WORN: 17 s. Nothing moves while the foe does not attack; the pane is the only mark. This and Spirit of Failure are the two attack hexes of the board, and the two end panels of these rows put them side by side.",
      "THE PAY: the foe swings (the steel arc) and the pane flashes; five motes rise off its head and fade: energy-loss, lost, not taken. The Mesmer gains nothing and no thread is drawn: Shackles punish, Failure pays. Rising motes are the foe's loss on every Mesmer board.",
      "READS APART at 2.4x: Failure's slant past a mote, Shackles' two bars over a mote. A slant is an attack that went wrong; bars are a cost. Both carry a mote at the bottom: both are about Energy and attacks, and the top half says which way the Energy goes.",
    ],
  });
}

// ---- floors, reads apart, the stack, game zoom ------------------------------------------

/** The kit on one floor: a Recall payout, Ether Lord leaking, a sealed lock on a foe. @param {Rnd} rnd */
const kitOn = (rnd) => {
  const A1 = /** @type {Pt} */ ([58, 130]);
  const B1 = /** @type {Pt} */ ([140, 112]);
  const C1 = /** @type {Pt} */ ([212, 152]);
  return scene({
    actors: [
      { ...plain(A1, C.friend), enchanted: true, elite: true },
      hexedWith(B1, "lord", { rnd }),
      wear(plain(C1), D.sealedLock(C1, { rnd })),
    ],
    air: D.payout(A1, "recall", rnd, 22, 0.45) + D.leak(B1, rnd, 0.55),
  });
};

/** The five purses at 2.4x, bodies staggered so no body covers its neighbour's chest. */
const pursesClose = () =>
  scene({
    Z: 2.4,
    actors: /** @type {import("./arcane-economy-vocab.mjs").Purse[]} */ ([
      "recall",
      "signet-recall",
      "auspicious",
      "channeling",
      "lyssa",
    ]).map((kind, i) => pursed([28 + i * 48.5, i % 2 === 0 ? 200 : 150], kind, {}, D2)),
  });

/** The four glyph panes and board A's leech pane at 3.6x: bodies low, drawn left over right so every pane is clear. @param {Rnd} rnd */
const glyphsClose = (rnd) => {
  const kinds = /** @type {import("./arcane-economy-vocab.mjs").EtherGlyph[]} */ ([
    "lord",
    "phantom",
    "failure",
    "shackles",
  ]);
  const actors = kinds.map((g, i) => hexedWith([4 + i * 56, 246 - i * 3], g, { rnd }, D36));
  const leech = /** @type {Pt} */ ([4 + 4 * 56, 246 - 12]);
  actors.push(wear({ ...plain(leech, C.foe, 0.7), hexed: true }, D36.leechMark(leech, { rnd })));
  return scene({ Z: 3.6, actors });
};

/** The stack at 2.4x: a Mesmer wearing Mantra of Recall's purse, a Flame charm, a board-A leech, a lock, the brass ring and the hex halo. @param {Rnd} rnd */
const stackClose = (rnd) =>
  scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(M, C.friend), enchanted: true, elite: true, hexed: true },
        D2.purse(M, "recall"),
        D2.worn(M, "fire"),
        D2.leechMark(M, { rnd }),
        D2.lock(M, { rnd }),
      ),
    ],
  });

/** A 4v4 at game zoom: a payout, a tithe at a cast, an Ether Lord leak. @param {Rnd} rnd */
const crowd = (rnd) => {
  const us = /** @type {Pt[]} */ ([
    [60, 150],
    [95, 110],
    [120, 170],
    [85, 60],
  ]);
  const them = /** @type {Pt[]} */ ([
    [185, 140],
    [160, 85],
    [215, 90],
    [200, 180],
  ]);
  const actors = [
    { ...plain(us[0], C.friend), enchanted: true, elite: true },
    wear(
      { ...casting(us[1], C.friend, 0.5), enchanted: true },
      D1.purse(us[1], "channeling", { lit: 0.5 }),
    ),
    plain(us[2], C.friend),
    plain(us[3], C.friend),
    hexedWith(them[0], "lord", { rnd }, D1),
    plain(them[1]),
    plain(them[2]),
    plain(them[3]),
  ];
  return scene({
    Z: 1,
    actors,
    air:
      D1.payout(us[0], "recall", rnd, 22, 0.45) +
      D1.thread(D1.hand(us[1], them[1]), D1.head(them[1]), 0.8) +
      D1.tithe([them[0], them[1], them[2]], us[1], rnd, 0.6) +
      D1.leak(them[0], rnd, 0.5),
  });
};

// ---- the board ------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 7;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["cast", "worn", "the pay", "the end / the other case"];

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
  "Floors: the kit (a Recall payout, Ether Lord leaking, a sealed lock) on the palest and darkest shipped floors",
  [
    [
      kitOn(prng(201)),
      `heavenly ground ${HEAVENLY.fill}: glass is its plum edge here; the payout's two columns read by their plum and the head's lilac glow, the leak's single motes by theirs. The sealed lock's grey holds on white, its gold edge is the brightest thing on the panel.`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202)),
      `wet sand ${WET_SAND.fill}: the weak floor for grey: the sealed lock is nearest the sand's value and leans on its gold edge and the diamond. The purse's motes are plum-edged and hold; the crown in the Lord's pane is the smallest mark and still reads.`,
      WET_SAND,
    ],
    [
      kitOn(prng(203)),
      `Training Ground grass ${TRAIN.fill}: the payout is the loud thing, as it should be once in twenty seconds; the leak is quiet and meant to be; the lock reads as a lock. Lilac on green is the family's usual contrast and nothing here is new to it.`,
      TRAIN,
    ],
    [
      kitOn(prng(204)),
      `the hall ${HALL.fill}, the darkest floor: glass on near-black at its best; the cracked purse and the two columns are unmistakable, the leak's fading mote still reads, and the grey lock is the one mark that needs its gold here.`,
      HALL,
    ],
  ],
);
{
  const rnd = prng(301);
  extraRow(
    rows.length + 1,
    "Reads apart: the five purses at 2.4x, the four glyphs beside board A's leech at 3.6x, the stack with boards A and C at 2.4x, and a 4v4 at game zoom",
    [
      [
        pursesClose(),
        "The five purses at 2.4x, left to right: full of motes with gold (Mantra of Recall), full with the diamond and the long sheet (Signet of Recall), a pane and a mote (Auspicious), one mote in a ring (Channeling), four in a column with gold (Lyssa's Aura).",
        STUDY,
      ],
      [
        glyphsClose(rnd),
        "At 3.6x: the crown, the empty mote, the swing past a mote, the two bars over a mote, and board A's Power Leech pane (a cup with two motes rising out, gold). Five silhouettes before colour: crown, outline, slant, bars, cup. The leech is the only one with motes leaving it.",
        STUDY,
      ],
      [
        stackClose(rnd),
        "The stack at 2.4x: the purse at the chest, Flame's lozenge at the hoop's top, a leech pane at the slot, a lock at the hand slot, brass and gold at the feet and the hex halo over the bar. Six marks, six places; the chest was the one place a worn mark had not yet taken.",
        STUDY,
      ],
      [
        crowd(rnd),
        "The 4v4 at 1 px/unit: a Recall purse paying out in two columns, a Channeling cast with three motes flying in from three foes, an Ether Lord foe leaking. Columns and flying motes read at game zoom; the purse's contents do not and need not: the glass square on brass does the work.",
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
    "#5273 Mesmer slice 5, board D: Inspiration Magic, the rest of the economy. The purse at the chest, the sealed lock, the four glyphs",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); row 0 at 1.6x, close-ups and the purse frieze 2.4x, the glyph frieze 3.6x, the 4v4 at 1 px/unit. Numbers are the catalog's at rank 12, rounded`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `glass ${ARCANE.glass} · pane ${ARCANE.pane} · plum ${ARCANE.plum} (every edge) · mote ${ARCANE.mote} (Energy) · violet ${ARCANE.violet} (the seal's diamond) · grey ${D.L.GREY} (a skill gone) · gold ${GOLD} (elite) · brass ${BRASS}, violet ${PANE_V}: other rings`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `steel ${STEEL}: Failure's swing only · heal ${HEAL} unused: nothing here is Health · pink: the flash only · nothing shakes, nothing is red or blue · a mote is Energy, a pane a skill, a drawn-out sheet time`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · purse ${String(D.PURSE)} u at the chest (y-5) · tiny mote 1.1 u, 5 a row · pane 5.2x7.2 u at the slot · lock 4.4 u at the hand slot · payout and gather: two columns past ten · the leak and the trickle are loops, one mote at a time`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-arcane-economy-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
