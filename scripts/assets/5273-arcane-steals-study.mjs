// Study board for #5273, Mesmer slice 5, Inspiration Magic board B: the
// enchantment and hex steals. Inspired Enchantment, Revealed Enchantment,
// Inspired Hex, Revealed Hex, Drain Enchantment, Discharge Enchantment,
// Drain Delusions and Extend Conditions, four beats each, over the renderer's
// bodies, rings, halo and bars, at study zoom with close-ups; then the kit on
// four floors, and a reads-apart row.
//
// It extends board A's siphon (`arcane-drain-vocab.mjs`) with the lift, the
// pay, the copy, the discharge and the stretch (`arcane-steal-vocab.mjs`),
// and borrows the interrupts board's held pane.
//
// `node scripts/assets/5273-arcane-steals-study.mjs` writes
// `docs/art/5273-arcane-steals-study.png`. The doc beside it is the study.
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
import { arcaneStealVocab } from "./arcane-steal-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = arcaneStealVocab(S);
const D2 = arcaneStealVocab(2.4); // the close-ups
const D16 = arcaneStealVocab(1.6); // row 0, two sources in one panel
const D15 = arcaneStealVocab(1.5); // the endings
const D1 = arcaneStealVocab(1); // game zoom
const { BODY, R, TAU, ARCANE, GOLD, HEAL, TRAIN, HALL, WET_SAND, HEAVENLY, BRASS, PANE_V } = D;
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
/** A foe wearing the renderer's brass enchantment ring. @param {Pt} b */
const enchantedFoe = (b, health = 0.7) => ({ ...plain(b, C.foe, health), enchanted: true });
/** A body wearing a Mesmer hex: the violet halo and the pane at the slot. @param {Pt} b @param {Rnd} rnd @param {string} [team] */
const hexedBody = (b, rnd, team = C.foe, health = 0.7) =>
  wear({ ...plain(b, team, health), hexed: true }, D.mark(b, "empathy", { rnd }));

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([52, 140]);
const FOE = /** @type {Pt} */ ([128, 120]);
const F2 = /** @type {Pt} */ ([176, 150]); // a second foe, nearby
const F3 = /** @type {Pt} */ ([186, 82]); // a third
const ALLY = /** @type {Pt} */ ([128, 120]); // the ally Inspired Hex mends, where the foe would stand
const M = /** @type {Pt} */ ([125, 128]); // one body alone, for the 2.4x close-ups

/** The cast: the hand ring at the caster and the thread to the status. @param {Pt} c @param {Pt} t @param {Rnd} rnd @param {import("./arcane-steal-vocab.mjs").Taken} what @param {ReturnType<typeof arcaneStealVocab>} [V] */
const castAt = (c, t, rnd, what, V = D) =>
  V.handRing(c, t, rnd) +
  V.thread(V.hand(c, t), V.takenFrom(t, c, what)) +
  (what === "hex" ? V.slotPoint(t) : V.ringPoint(t, c));

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const m = /** @type {Pt} */ ([125, 128]);
  const s1 = /** @type {Pt} */ ([62, 128]),
    s2 = /** @type {Pt} */ ([190, 128]);
  const far = /** @type {Pt} */ ([-140, 170]);
  rows.push({
    name: "Arcane, the steal: the status lifts off the body and breaks, and what it paid rides the thread to the Mesmer: motes to the hand, a copy to the hand slot",
    beats: [
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.7)],
        air:
          D.lift(FOE, CASTER, rnd, "enchantment", 1.4) +
          D.pay(D.takenFrom(FOE, CASTER, "enchantment"), CASTER, rnd, 8, { k: 0.6 }) +
          D.copy(D.takenFrom(FOE, CASTER, "enchantment"), CASTER, C.foe, "enchantment", 0.35) +
          D.arrive(CASTER, FOE, 8, rnd, 0.3),
      }),
      scene({
        Z: 1.6,
        actors: [
          { ...plain(s1), health: 0.7 },
          { ...plain(s2), health: 0.7, hexed: true },
        ],
        air:
          D16.lift(s1, far, rnd, "enchantment", 1.35) +
          D16.pay(D16.takenFrom(s1, far, "enchantment"), far, rnd, 6, { k: 0.3 }) +
          D16.lift(s2, far, rnd, "hex", 1.35) +
          D16.pay(D16.takenFrom(s2, far, "hex"), far, rnd, 6, { k: 0.3 }),
      }),
      scene({
        Z: 2.4,
        actors: [plain(m, C.friend)],
        air:
          D2.pay(/** @type {Pt} */ ([m[0] + 120, m[1] - 30]), m, rnd, 10, { k: 0.9 }) +
          D2.copy(/** @type {Pt} */ ([m[0] + 120, m[1] - 30]), m, C.foe, "enchantment", 0.7) +
          D2.arrive(m, /** @type {Pt} */ ([m[0] + 120, m[1] - 30]), 13, rnd, 0.5),
      }),
      scene({
        Z: 1.6,
        actors: [
          wear({ ...plain(s1, C.friend), health: 0.7 }, D16.held(s1, C.foe, "enchantment")),
          wear({ ...plain(s2, C.friend), health: 0.7 }, D16.held(s2, C.foe, "hex", { t: 0.4 })),
        ],
        air: "",
      }),
    ],
    captions: [
      "The steal, whole: the brass ring lifts off the foe and cracks (board A's strip), eight motes form IN the crack and ride the thread to the Mesmer's hand, the clear copy behind them. Nothing rises off the foe's head: the status paid.",
      "The two lifts at 1.6x. Left, an enchantment: the brass ring lifted and cracked, motes born at its near point. Right, a hex: the pane leaves the slot and breaks, no spark (nothing is hurt), motes born at the slot. Ring or pane is the first read.",
      "The pay and the copy at 2.4x: ten motes on the thread, the flood of thirteen into the head as two streams, and the clear pane with the foe's dot riding behind them to the HAND SLOT, a brass hairline under it. Motes are Energy; a pane is a skill.",
      "The copy held at 1.6x, 20 s: the interrupts board's borrowed pane at the hand slot, the foe's dot in it, with the hairline that says what it was: brass for an enchantment (left), the halo's violet for a hex (right, 8 s left, the glass thinning).",
    ],
  });
}

// 1 Inspired Enchantment ---------------------------------------------------------------
{
  const rnd = prng(11);
  const src = D.takenFrom(FOE, CASTER, "enchantment");
  rows.push({
    name: "Inspired Enchantment: remove an enchantment from the foe, gain 13 Energy; for 20 s this skill is that enchantment (10e, 1 s, 0 s)",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), enchantedFoe(FOE)],
        air: castAt(CASTER, FOE, rnd, "enchantment"),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.7)],
        air:
          D.lift(FOE, CASTER, rnd, "enchantment", 1.4) +
          D.pay(src, CASTER, rnd, 10, { k: 0.35 }) +
          D.copy(src, CASTER, C.foe, "enchantment", 0.15),
      }),
      scene({
        actors: [
          wear(plain(CASTER, C.friend), D.held(CASTER, C.foe, "enchantment")),
          plain(FOE, C.foe, 0.7),
        ],
        air:
          D.lift(FOE, CASTER, rnd, "enchantment", 1.6, 0.4) +
          D.pay(src, CASTER, rnd, 10, { k: 1, a: 0.6 }) +
          D.arrive(CASTER, FOE, 13, rnd, 0.6),
      }),
      scene({
        actors: [casting(CASTER, C.friend, 1), plain(FOE, C.foe, 0.7)],
        air: D.handRing(CASTER, FOE, rnd) + D.thread(D.hand(CASTER, FOE), D.head(FOE), 0.6),
      }),
    ],
    captions: [
      "Cast, 1 s: the hand ring and the thread to the RING, its near point lit, not to the head. The foe wears the renderer's brass enchantment ring. A thread ending on the ring is this board's first read: a steal, not a drain.",
      "The lift: the ring leaves the body and cracks; ten motes form in the crack and take the thread, the clear copy born behind them. The foe's head is untouched: its Energy is its own.",
      "The gain: the flood, two streams of thirteen into the Mesmer's head (board A's), and the copy held at the hand slot with the brass hairline: Inspired Enchantment IS that enchantment now, 20 s. The foe stands bare.",
      "The other case: no enchantment on the foe. Nothing removed, nothing gained, no copy: no status-removed, no energy-gain, no event. The cast plays alone, the thread finding no ring, 10 Energy spent.",
    ],
  });
}

// 2 Revealed Enchantment ------------------------------------------------------------------
{
  const rnd = prng(13);
  rows.push({
    name: "Revealed Enchantment: Inspired Enchantment's twin in this game, the same numbers; so this row is the copy's life (10e, 1 s, 0 s)",
    beats: [
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.5), D.held(CASTER, C.foe, "enchantment", { t: 0.7 })),
          plain(FOE, C.foe, 0.7),
        ],
        air: D.handRing(CASTER, FOE, rnd) + D.flashAt(D.handSlot(CASTER), 4.5, 0.6),
      }),
      scene({
        Z: 2.4,
        actors: [plain(M, C.friend)],
        air: D2.spent(M, 0.5),
      }),
      scene({
        Z: 2.4,
        actors: [wear(plain(M, C.friend), D2.held(M, C.foe, "enchantment", { t: 0.08 }))],
        air: D2.spent(M, 0.8, 0.5),
      }),
      scene({
        Z: 1,
        actors: [
          wear(plain([70, 150], C.friend), D1.held([70, 150], C.foe, "enchantment")),
          wear(plain([110, 150], C.friend), D1.held([110, 150], C.foe, "enchantment")),
          { ...plain([160, 110]), health: 0.7 },
          { ...plain([200, 150]), health: 0.7, enchanted: true },
        ],
        air:
          D1.lift([160, 110], [110, 150], rnd, "enchantment", 1.4) +
          D1.pay(D1.takenFrom([160, 110], [110, 150], "enchantment"), [110, 150], rnd, 8, {
            k: 0.5,
          }),
      }),
    ],
    captions: [
      "The copy cast: the Mesmer casts the stolen enchantment. The held pane flashes once at the slot as the cast begins; what plays next is the enchantment's own art (Holy, Dark, whatever it was), not Arcane's.",
      "The copy spent: the pane clears from the hand slot, the lock board's clear, the glint going out. No shards, no dust: nothing was ON the Mesmer. The slot shows Revealed Enchantment again, recharging.",
      "The copy expiring, 20 s: the glass thins to nothing over its last seconds (t 0.08 here) and the same glint ends it. Spent or expired, the slot reads the same way; the bar's echo strip is the one readout of the time left.",
      "The twins at 1 px/unit, two Mesmers each holding a copy, a third lift in flight: the game draws Inspired and Revealed the same because the catalog does. If Revealed ever gets its GW1 self (the longer copy), it gets its own tint, not a new shape.",
    ],
  });
}

// 3 Inspired Hex -------------------------------------------------------------------------
{
  const rnd = prng(17);
  const src = D.takenFrom(ALLY, CASTER, "hex");
  rows.push({
    name: "Inspired Hex: remove a hex from an ally, gain 9 Energy; for 20 s this skill is that hex (5e, 1 s, 0 s). The mend",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), hexedBody(ALLY, rnd, C.friend, 0.6)],
        air: castAt(CASTER, ALLY, rnd, "hex"),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(ALLY, C.friend, 0.6) }],
        air:
          D.haloOut(ALLY, 0.4) +
          D.lift(ALLY, CASTER, rnd, "hex", 1.35) +
          D.pay(src, CASTER, rnd, 9, { k: 0.35 }) +
          D.copy(src, CASTER, C.foe, "hex", 0.15),
      }),
      scene({
        actors: [
          wear(plain(CASTER, C.friend), D.held(CASTER, C.foe, "hex")),
          plain(ALLY, C.friend, 0.6),
        ],
        air:
          D.lift(ALLY, CASTER, rnd, "hex", 1.6, 0.4) +
          D.pay(src, CASTER, rnd, 9, { k: 1, a: 0.6 }) +
          D.arrive(CASTER, ALLY, 9, rnd, 0.6),
      }),
      scene({
        actors: [casting(CASTER, C.friend, 1), plain(ALLY, C.friend, 0.6)],
        air: D.handRing(CASTER, ALLY, rnd) + D.thread(D.hand(CASTER, ALLY), D.slot(ALLY), 0.6),
      }),
    ],
    captions: [
      "Cast, 1 s, on a BLUE body: the thread from the Mesmer's hand to the ally's hex slot, the slot lit. The ally wears the renderer's violet halo and the hex board's pane. The first Mesmer thread that ends at an ally.",
      "The lift: the pane leaves the slot and breaks, the halo goes out, nine motes form at the slot and take the thread, the copy behind them with the FOE'S dot: the hex was a foe's spell, whoever wore it. No spark: the ally is not hurt, it is mended.",
      "The gain: nine motes into the Mesmer's head, one stream (under the flood's ten), and the copy held at the hand slot with the violet hairline. The ally stands clear. Inspired Hex IS that hex now, 20 s, to be cast on a foe.",
      "The other case: the ally has no hex. Nothing removed, nothing gained, no copy, no event: the cast alone, the thread ending at an empty slot, 5 Energy spent. The mend of a clean ally looks like a mistake because it is one.",
    ],
  });
}

// 4 Revealed Hex -------------------------------------------------------------------------
{
  const rnd = prng(19);
  const me = M;
  rows.push({
    name: "Revealed Hex: Inspired Hex's twin, the same numbers; so this row is the shortest steal, cast on yourself, at 2.4x (5e, 1 s, 0 s)",
    beats: [
      scene({
        Z: 2.4,
        actors: [
          wear({ ...casting(me, C.friend, 0.6), hexed: true }, D2.mark(me, "empathy", { rnd })),
        ],
        air: D2.handRing(me, /** @type {Pt} */ ([me[0] + 80, me[1]]), rnd) + D2.slotPoint(me),
      }),
      scene({
        Z: 2.4,
        actors: [plain(me, C.friend)],
        air:
          D2.haloOut(me, 0.4) +
          D2.lift(me, /** @type {Pt} */ ([me[0] - 80, me[1]]), rnd, "hex", 1.35) +
          D2.pay(D2.slot(me), me, rnd, 9, { k: 0.5 }) +
          D2.copy(D2.slot(me), me, C.foe, "hex", 0.5),
      }),
      scene({
        Z: 2.4,
        actors: [wear(plain(me, C.friend), D2.held(me, C.foe, "hex"))],
        air: D2.arrive(me, /** @type {Pt} */ ([me[0] + 80, me[1]]), 9, rnd, 0.6),
      }),
      scene({
        actors: [
          wear(casting(CASTER, C.friend, 0.5), D.held(CASTER, C.foe, "hex", { t: 0.6 })),
          { ...plain(FOE), health: 0.7 },
        ],
        air:
          D.handRing(CASTER, FOE, rnd) +
          D.thread(D.hand(CASTER, FOE), D.slot(FOE), 0.8) +
          D.flashAt(D.handSlot(CASTER), 4.5, 0.6),
      }),
    ],
    captions: [
      "Cast on yourself, 1 s: the hand ring and no thread, both ends at one body. The Mesmer wears the halo and the pane. The slot lights; that is the whole cast.",
      "The lift at home: the pane breaks off the Mesmer's own slot (right of the head), the halo goes out, and the motes and the copy cross the body from the hex slot to the hand slot (left of the head): the shortest thread on any board, a head wide, the pay still travelling.",
      "The gain: nine motes into the head from the hand, the copy held at the hand slot, violet hairline. A Mesmer that was hexed is now clean and holds the hex. One body, the whole steal.",
      "The copy cast: the held pane flashes at the slot and the stolen hex goes out on the hex board's cast, the thread to the FOE'S slot. From here it is that hex's art. Spent and expired as row 2.",
    ],
  });
}

// 5 Drain Enchantment --------------------------------------------------------------------
{
  const rnd = prng(23);
  const src = D.takenFrom(FOE, CASTER, "enchantment");
  rows.push({
    name: "Drain Enchantment: remove an enchantment from the foe; if one was removed, gain 15 Energy and 104 Health (5e, 2 s, 20 s). The full meal",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.4, 0.45), enchantedFoe(FOE)],
        air: castAt(CASTER, FOE, rnd, "enchantment") + D.target(FOE, 0.5),
      }),
      scene({
        actors: [{ ...plain(CASTER, C.friend), health: 0.45 }, plain(FOE, C.foe, 0.7)],
        air: D.lift(FOE, CASTER, rnd, "enchantment", 1.4) + D.pay(src, CASTER, rnd, 10, { k: 0.4 }),
      }),
      scene({
        actors: [{ ...plain(CASTER, C.friend), health: 0.85 }, plain(FOE, C.foe, 0.7)],
        air:
          D.lift(FOE, CASTER, rnd, "enchantment", 1.6, 0.4) +
          D.pay(src, CASTER, rnd, 10, { k: 1, a: 0.6 }) +
          D.arrive(CASTER, FOE, 15, rnd, 0.6) +
          D.feast(CASTER, FOE, 4, rnd, 0.7),
      }),
      scene({
        actors: [casting(CASTER, C.friend, 1, 0.45), plain(FOE, C.foe, 0.7)],
        air:
          D.handRing(CASTER, FOE, rnd) +
          D.thread(D.hand(CASTER, FOE), D.head(FOE), 0.6) +
          D.target(FOE, 1, 0.5),
      }),
    ],
    captions: [
      "Cast, 2 s, the longest on the board: the thread to the ring and, because it is slow, the glyph ring forming over the foe's head as a drain's does. A low Mesmer casts it: the health bar is the point.",
      "The lift: the ring cracks and ten motes form in it and take the thread. No copy: Drain keeps nothing but the price. Half a thread of motes at the 2 s mark.",
      "The gain, both: the flood of fifteen into the HEAD, two streams, and the feast into the CHEST, four motes gone green and the health bar jumping (104). The one steal that lands in both places; the renderer floats the heal number above.",
      "The other case: no enchantment. Nothing removed, so neither the Energy nor the Health: no status-removed, no energy-gain, no heal. Two seconds of cast and 5 Energy for nothing, the glyph ring closing on an empty head.",
    ],
  });
}

// 6 Discharge Enchantment ----------------------------------------------------------------
{
  const rnd = prng(29);
  rows.push({
    name: "Discharge Enchantment: remove one enchantment from the foe; if the foe is hexed, this recharges 44% faster (10e, 1 s, 15 s). The discharge",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.6), enchantedFoe(FOE)],
        air: castAt(CASTER, FOE, rnd, "enchantment"),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.7)],
        air: D.discharge(FOE, rnd, 1.05),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.7)],
        air: D.discharge(FOE, rnd, 1.45),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear({ ...plain(FOE, C.foe, 0.7), hexed: true }, D.mark(FOE, "empathy", { rnd })),
        ],
        air: D.discharge(FOE, rnd, 1.45),
      }),
    ],
    captions: [
      "Cast, 1 s: the thread to the ring as every enchantment steal. Nothing yet says this one keeps nothing.",
      "The discharge: the ring cracks and its shards DROP, straight down round the body, no thread back, no motes, nothing forming in the crack. The thread is gone the moment the ring breaks: there is nothing for it to carry.",
      "The settle: the shards are brass dust at the feet, the hex board's dust. Grounded. Feedback's shards flew and its motes went nowhere; Discharge's fall. Both are losses; this one is quieter because the foe loses only the ring.",
      "The other case: the foe is hexed, so the recharge is 44% faster. The art is the same discharge: the foe's halo and pane stay, the hex is not touched, and the recharge is the Mesmer's own bar. Cut, not faked: nothing on the hit says hexed.",
    ],
  });
}

// 7 Drain Delusions ----------------------------------------------------------------------
{
  const rnd = prng(31);
  rows.push({
    name: "Drain Delusions: remove one Mesmer hex from the foe; if one was removed, the foe loses 4 Energy and you gain 4 for each (5e, 1/4 s, 12 s)",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.8), hexedBody(FOE, rnd)],
        air: castAt(CASTER, FOE, rnd, "hex"),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.7)],
        air:
          D.haloOut(FOE, 0.4) +
          D.lift(FOE, CASTER, rnd, "hex", 1.35) +
          D.take(FOE, CASTER, rnd, 4, "head", 0.6) +
          D.siphon(FOE, CASTER, rnd, { k: 0.4, n: 4 }),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE, C.foe, 0.7)],
        air:
          D.lift(FOE, CASTER, rnd, "hex", 1.6, 0.4) +
          D.siphon(FOE, CASTER, rnd, { k: 0.95, n: 4, split: 4 }) +
          D.arrive(CASTER, FOE, 16, rnd, 0.55),
      }),
      scene({
        actors: [casting(CASTER, C.friend, 1), { ...plain(FOE, C.foe, 0.7), hexed: true }],
        air: D.handRing(CASTER, FOE, rnd) + D.thread(D.hand(CASTER, FOE), D.slot(FOE), 0.6),
      }),
    ],
    captions: [
      "Cast, a quarter second: the thread to the foe's hex slot, the pane there. Drain Delusions takes only PANES: a Mesmer hex wears one; a Necromancer's or Elementalist's hex wears the dark or the fire marks and is not its food.",
      "The lift and the take: the pane breaks off the slot and the halo goes out, and this is the one steal where motes also rise off the HEAD: four, board A's take, the foe's own Energy. The pane paid nothing; the foe pays.",
      "The split, four: past the midpoint every mote is four sheets side by side (4 for 1) and sixteen flood into the head. Board A split 2 and 3; this is the family's widest split, and the one place on this board that keys on the foe's loss.",
      "The other case: the foe wears a hex that is not a Mesmer's (the halo, no pane). Nothing removed, so no loss and no gain: cast only. A foe with no hex at all is the same panel without the halo.",
    ],
  });
}

// 8 Extend Conditions ----------------------------------------------------------------------
{
  const rnd = prng(37);
  const T = /** @type {Pt} */ ([130, 125]);
  const N1 = /** @type {Pt} */ ([185, 100]);
  const N2 = /** @type {Pt} */ ([180, 160]);
  const near = [N1, N2];
  rows.push({
    name: "Extend Conditions (elite): spread all of the foe's conditions to foes near it, 81% longer, 30 s at most (5e, 1/4 s, 5 s). The stretch",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.8),
          { ...plain(T), health: 0.6 },
          plain(N1, C.foe, 0.7),
          plain(N2, C.foe, 0.7),
        ],
        air:
          D.handRing(CASTER, T, rnd) +
          D.thread(D.hand(CASTER, T), D.head(T)) +
          D.eliteSigil(CASTER),
      }),
      scene({
        ground: D.area(T, 40, 0.8),
        actors: [
          plain(CASTER, C.friend),
          { ...plain(T), health: 0.6 },
          plain(N1, C.foe, 0.7),
          plain(N2, C.foe, 0.7),
        ],
        air: D.stretch(T, near, rnd, { k: 0.6, n: 3 }),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...plain(T), health: 0.6 },
          plain(N1, C.foe, 0.7),
          plain(N2, C.foe, 0.7),
        ],
        air: D.stretch(T, near, rnd, { k: 1, n: 3, a: 0.3 }) + D.stretchedOn(near, 3),
      }),
      scene({
        actors: [casting(CASTER, C.friend, 1), { ...plain(T), health: 0.6 }],
        air:
          D.handRing(CASTER, T, rnd) +
          D.thread(D.hand(CASTER, T), D.head(T), 0.6) +
          D.eliteSigil(CASTER),
      }),
    ],
    captions: [
      "Cast, a quarter second, with the elite's gold sigil at the caster: the thread to the TARGET'S HEAD, where its conditions live (the renderer's cues: flames, drops, bubbles). Two foes stand near it.",
      "The stretch: from the target's head a thread to each nearby foe's head, the Mesmer at neither end (the first), the area's flat ring under them once, and on each thread two glass sheets drawn out long, longer the farther they go: a condition's time, pulled.",
      "The landing: the sheets settle over each nearby foe's head, long and fading, and the renderer's own cues light on them (status-applied). The target keeps what it had, unchanged: nothing leaves it; it is copied, not moved.",
      "The other case: nobody near, or a target with no conditions. No status-applied anywhere: the target is the one hit (emptyTarget), nothing on it, and the elite's cast alone plays, 5 Energy. The target's cues were never this skill's to draw.",
    ],
  });
}

// ---- the extra rows --------------------------------------------------------------------

/** The kit on one floor: an enchantment lift paying with a copy riding, a hex mend on an ally, a discharge, a stretch. @param {Rnd} rnd */
const kitOn = (rnd) => {
  const A1 = /** @type {Pt} */ ([96, 160]);
  const src = D.takenFrom(FOE, CASTER, "enchantment");
  return scene({
    actors: [
      wear({ ...plain(CASTER, C.friend), health: 0.6 }, D.held(CASTER, C.foe, "hex", { t: 0.6 })),
      { ...plain(A1, C.friend, 0.6) },
      { ...plain(FOE), health: 0.7 },
      { ...plain(F2), health: 0.65 },
      { ...plain(F3), health: 0.7 },
    ],
    air:
      D.lift(FOE, CASTER, rnd, "enchantment", 1.4) +
      D.pay(src, CASTER, rnd, 8, { k: 0.55 }) +
      D.copy(src, CASTER, C.foe, "enchantment", 0.3) +
      D.haloOut(A1, 0.4) +
      D.lift(A1, CASTER, rnd, "hex", 1.35) +
      D.discharge(F2, rnd, 1.3) +
      D.stretch(F2, [F3], rnd, { k: 0.5, n: 2 }),
  });
};

/** The four endings side by side at 1.5x: the ring pay, the pane pay, the discharge, the stretch. */
const endings = () => {
  const rnd = prng(401);
  const ys = 128;
  const xs = /** @type {[number, number, number, number]} */ ([40, 100, 160, 218]);
  const far = /** @type {Pt} */ ([-140, 170]);
  return scene({
    Z: 1.5,
    actors: xs.map((x, i) => ({ ...plain([x, ys], C.foe, 0.7), hexed: i === 1 })),
    air:
      D15.lift([xs[0], ys], far, rnd, "enchantment", 1.4) +
      D15.pay(D15.takenFrom([xs[0], ys], far, "enchantment"), far, rnd, 6, { k: 0.3 }) +
      D15.copy(D15.takenFrom([xs[0], ys], far, "enchantment"), far, C.foe, "enchantment", 0.12) +
      D15.lift([xs[1], ys], far, rnd, "hex", 1.35) +
      D15.pay(D15.takenFrom([xs[1], ys], far, "hex"), far, rnd, 6, { k: 0.3 }) +
      D15.discharge([xs[2], ys], rnd, 1.3) +
      D15.stretch([xs[3], ys], [[xs[3] + 60, ys - 10]], rnd, { k: 0.6, n: 2 }),
  });
};

/** The stack at 2.4x: a Mesmer holding a copy beside a lock, the band, the brass ring and the hex halo. */
const stackClose = () => {
  const rnd = prng(501);
  const m = /** @type {Pt} */ ([125, 132]);
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(m, C.friend), health: 0.7, enchanted: true, hexed: true },
        D2.held(m, C.foe, "enchantment", { t: 0.7 }),
        D2.lock(m, { fan: 0, rnd }),
        D2.band(m, { k: 1 }),
        D2.mark(m, "empathy", { rnd }),
      ),
    ],
    air: "",
  });
};

/** A 4v4 at game zoom, two steals landing. @param {Rnd} rnd */
const crowd = (rnd) => {
  const ours = /** @type {Pt[]} */ ([
    [40, 150],
    [66, 180],
    [58, 112],
    [90, 140],
  ]);
  const them = /** @type {Pt[]} */ ([
    [170, 120],
    [200, 150],
    [185, 180],
    [222, 108],
  ]);
  const src = D1.takenFrom(them[0], ours[3], "enchantment");
  return scene({
    Z: 1,
    actors: [
      ...ours.map((p, i) =>
        i === 3
          ? wear(plain(p, C.friend), D1.held(p, C.foe, "hex", { t: 0.5 }))
          : plain(p, C.friend, 0.6 + 0.1 * i),
      ),
      ...them.map((p, i) => ({ ...plain(p), health: 0.55 + 0.1 * i, enchanted: i === 1 })),
    ],
    air:
      D1.lift(them[0], ours[3], rnd, "enchantment", 1.4) +
      D1.pay(src, ours[3], rnd, 8, { k: 0.5 }) +
      D1.copy(src, ours[3], C.foe, "enchantment", 0.25) +
      D1.arrive(ours[3], them[0], 13, rnd, 0.3) +
      D1.stretch(them[2], [them[1]], rnd, { k: 0.6, n: 2 }),
  });
};

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12; // caption lines are 11 px at 1.2 em
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = ["cast", "the lift / the beat", "the gain", "the other case"];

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
  "Floors: the kit (a ring lift paying, the copy riding, a hex mended off an ally, a discharge settling, a stretch) on the palest and darkest shipped floors",
  [
    [
      kitOn(prng(201)),
      `heavenly ground ${HEAVENLY.fill}: the brass ring and its shards lean on the plum edge of every mote; the clear copy is its dot and hairline here, the glass itself nearly gone. The stretch's long sheets read by their edge.`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202)),
      `wet sand ${WET_SAND.fill}: brass on sand is the weak pair on this board; the cracked ring reads by its gaps and the dust at the feet by its plum. The pane lift and the violet-out carry.`,
      WET_SAND,
    ],
    [
      kitOn(prng(203)),
      `Training Ground grass ${TRAIN.fill}: the lifts carry on the glass; the brass hairline under the held pane is the smallest mark on the board and still reads at the hand slot against green.`,
      TRAIN,
    ],
    [
      kitOn(prng(204)),
      `the hall ${HALL.fill}, the darkest floor: brass, lilac and glass on near-black; the copy riding the thread is brightest here, and the stretch's sheets look like what they are, drawn-out motes.`,
      HALL,
    ],
  ],
);

{
  const rnd = prng(301);
  extraRow(
    rows.length + 1,
    "Reads apart: the four endings at 1.5x, the held copies at 3.6x, the stack with the lock board and the hex board at 2.4x, and a 4v4 at game zoom",
    [
      [
        endings(),
        "At 1.5x, left to right: the ring pay (motes born in the brass crack, the copy behind), the pane pay (born at the slot, the halo out), the discharge (shards dropping, no thread), the stretch (sheets drawn long between two heads). No two start at the same place.",
        STUDY,
      ],
      [
        scene({
          Z: 3.6,
          actors: [
            wear(
              plain([68, 150], C.friend),
              arcaneStealVocab(3.6).held([68, 150], C.foe, "enchantment"),
            ),
            wear(
              plain([192, 150], C.friend),
              arcaneStealVocab(3.6).held([192, 150], C.foe, "hex", { t: 0.4 }),
            ),
          ],
          air: "",
        }),
        "The held copies at 3.6x: the clear pane with the foe's team dot at the hand slot, the interrupts board's shape, and the one hairline this board adds under it: brass, an enchantment (left); violet, a hex, 8 s left and the glass thinning (right).",
        STUDY,
      ],
      [
        stackClose(),
        "The stack at 2.4x: a Mesmer holding a copy (hand slot, brass hairline) beside a lock on the same slot, the band over the shoulders, the brass ring, the halo and a pane at the hex slot. The hairline is the one new mark; the rest is three boards' worth, in place.",
        STUDY,
      ],
      [
        crowd(rnd),
        "The 4v4 at 1 px/unit, a steal landing and a stretch between two foes: the cracked ring and the pane riding home read at game zoom; the hairline under the held pane does not, and does not need to: at this zoom the clear pane is the message.",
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
    "#5273 Mesmer slice 5, board B: Inspiration Magic, the steals. A status lifts off one body and what it paid lands on the Mesmer",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.4x, endings 1.5x, the held copies 3.6x, the 4v4 at 1 px/unit. Numbers are the catalog's at rank 12, rounded`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `glass ${ARCANE.glass} · pane ${ARCANE.pane} · plum ${ARCANE.plum} (every edge) · mote ${ARCANE.mote} (Energy; stretched, a condition's time) · heal ${HEAL} (the feast) · brass ${BRASS} (the ring, and the enchantment copy's hairline)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `violet ${PANE_V} the hex halo and the hex copy's hairline · gold ${GOLD} the elite sigil · the copy's dot is the foe's team · nothing shakes, nothing is red or blue`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u, nearby 40 u · mote 2.8 u, one a point; the split past the midpoint, four at most; the flood past ten · the ring's near point ends the thread · hairline 6.4 u · stretched sheet 5..14 u`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-arcane-steals-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
