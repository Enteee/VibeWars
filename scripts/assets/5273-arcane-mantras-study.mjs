// Study board for #5273, Mesmer slice 5, Inspiration Magic board C: the
// mantras and the resistance stances. Mantra of Concentration, Resolve,
// Flame, Earth, Frost, Lightning, Signets, Inscriptions, Persistence,
// Elemental Resistance and Physical Resistance: a worn self-stance, four
// beats each (cast, worn, pay, end or other case), over the renderer's
// bodies, band, rings, halo and bars, at study zoom with close-ups; then
// the kit on four floors, and a reads-apart row.
//
// It stacks on board B's steals (`arcane-steal-vocab.mjs`) with the hoop's
// charms, the break, the toll, the light and the gleam
// (`arcane-mantra-vocab.mjs`), and borrows Hex Breaker's hoop.
//
// `node scripts/assets/5273-arcane-mantras-study.mjs` writes
// `docs/art/5273-arcane-mantras-study.png`. The doc beside it is the study.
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
import { arcaneMantraVocab } from "./arcane-mantra-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = arcaneMantraVocab(S);
const D2 = arcaneMantraVocab(2.4); // the close-ups
const D36 = arcaneMantraVocab(3.6); // the charm frieze
const D16 = arcaneMantraVocab(1.6); // row 0 and the four worn side by side
const D1 = arcaneMantraVocab(1); // game zoom
const {
  BODY,
  R,
  TAU,
  ARCANE,
  GOLD,
  HEAL,
  TRAIN,
  HALL,
  WET_SAND,
  HEAVENLY,
  BRASS,
  PANE_V,
  STEEL,
  ELEMENT,
} = D;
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
/** A body wearing a Mesmer hex: the violet halo and the pane at the slot. @param {Pt} b @param {Rnd} rnd @param {string} [team] */
const hexedBody = (b, rnd, team = C.foe, health = 0.7) =>
  wear({ ...plain(b, team, health), hexed: true }, D.mark(b, "empathy", { rnd }));

// ---- positions ---------------------------------------------------------------------

// ---- positions ---------------------------------------------------------------------

const MES = /** @type {Pt} */ ([138, 124]); // the Mesmer, who wears the mantra
const ATT = /** @type {Pt} */ ([48, 144]); // the one attacking it
const FOE = /** @type {Pt} */ ([208, 110]); // a foe the Mesmer casts at
const M = /** @type {Pt} */ ([125, 128]); // one body alone

/** A Mesmer wearing `kind`. @param {Pt} b @param {import("./arcane-mantra-vocab.mjs").Mantra} kind @param {Parameters<typeof D.worn>[2]} [o] @param {ReturnType<typeof arcaneMantraVocab>} [V] */
const wearing = (b, kind, o = {}, V = D) => wear(plain(b, C.friend), V.worn(b, kind, o));
/** The same, mid-cast. @param {Pt} b @param {import("./arcane-mantra-vocab.mjs").Mantra} kind @param {number} cast @param {Parameters<typeof D.worn>[2]} [o] */
const wearingCast = (b, kind, cast, o = {}) => wear(casting(b, C.friend, cast), D.worn(b, kind, o));
/** The attacker casting an interrupt at the Mesmer: hand ring and thread, stopping at the hoop. @param {Rnd} rnd @param {number} [k] */
const interruptAt = (rnd, k = 1) => {
  const h = D.hand(ATT, MES);
  const dx = MES[0] - ATT[0],
    dy = MES[1] - ATT[1];
  const len = Math.hypot(dx, dy);
  const stop = /** @type {Pt} */ ([MES[0] - (dx / len) * D.HOOP, MES[1] - (dy / len) * D.HOOP]);
  const end = D.along(h, stop, k, 0);
  return { art: D.handRing(ATT, MES, rnd) + D.thread(h, end, 0.9), stop };
};

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  rows.push({
    name: "Family language, continued: the hoop and its charm. A mote is Energy, a pane is a skill, a drawn-out sheet is time, steel is the body",
    beats: [
      scene({
        Z: 1.6,
        actors: [
          wearing([70, 128], "concentration", {}, D16),
          wearing([180, 128], "resolve", {}, D16),
        ],
      }),
      scene({
        Z: 1.6,
        actors: [
          wearing([70, 78], "fire", {}, D16),
          wearing([180, 78], "earth", {}, D16),
          wearing([70, 168], "frost", {}, D16),
          wearing([180, 168], "lightning", {}, D16),
        ],
      }),
      scene({
        Z: 1.6,
        actors: [
          wearing([48, 128], "signets", {}, D16),
          wearing([125, 128], "inscriptions", {}, D16),
          wearing([202, 128], "persistence", {}, D16),
        ],
      }),
      scene({
        Z: 1.6,
        actors: [
          wearing([70, 128], "elemental", {}, D16),
          wearing([180, 128], "physical", {}, D16),
        ],
      }),
    ],
    captions: [
      "THE HOOP: Hex Breaker's glass hoop over the shoulders, in the renderer's stance band r+0.5..r+2, two clasps. Every mantra wears it. THE LATCH on its top is an interrupt guard, shut: Concentration (left). With a mote sitting on it, Resolve: it costs Energy each time.",
      "THE LOZENGE: a diamond on the hoop, r+0.6..r+6, in the Ether board's element colour: ember is Flame, ochre Earth, ice Frost, Air's deep violet with a white fork Lightning. Not the hex halo's lilac: nothing on a mantra is a hex.",
      "THE KEEPER: a pane (a skill) hung on the hoop. A seal dot in it keeps signets (Mantra of Signets); two hairlines, inscriptions (Inscriptions); a sheet drawn out long, board B's stretch, keeps time (Persistence: Illusion hexes last longer).",
      "THE PLATE: the lozenge quartered in the four, muted, is Elemental Resistance; in the renderer's stance steel, Physical Resistance. Both wear nothing else and pay nothing visible: the armor is a smaller number.",
    ],
  });
}

// 1 Mantra of Concentration ---------------------------------------------------------------
{
  const rnd = prng(11);
  const hit = interruptAt(rnd, 1);
  rows.push({
    name: "Mantra of Concentration: the next interrupt against you fails, then the stance ends (5e, instant, 30 s recharge, 31 s)",
    beats: [
      scene({
        actors: [wearing(M, "concentration", { k: 0.6 })],
        air: D.flashAt(D.charmPoint(M), 3, 0.5),
      }),
      scene({
        actors: [wearingCast(MES, "concentration", 0.45), casting(ATT, C.foe, 0.8)],
        air: interruptAt(rnd, 0.35).art,
      }),
      scene({
        actors: [wearingCast(MES, "concentration", 0.6, { lit: 1, open: 0.8 }), plain(ATT, C.foe)],
        air: hit.art + D.guardBreak(MES, rnd, 0.5, 1, hit.stop),
      }),
      scene({
        actors: [
          wear({ ...plain(MES, C.friend), down: true }, D.worn(MES, "concentration")),
          plain(ATT, C.foe),
        ],
        air: D.thread(D.hand(ATT, MES), D.head(MES), 0.5),
      }),
    ],
    captions: [
      "Cast, instant, on yourself: the hoop grows from the top over the shoulders, the latch last, a glass flash where it shuts. No hand ring, no thread, no cast bar: nothing is aimed. A stance you already wore goes as this one forms.",
      "Worn: the shut latch on the hoop while the Mesmer casts. A foe casts an interrupt at it, the interrupts board's hand ring and thread, aimed at the head as every interrupt is.",
      "THE BREAK, the pay: the thread stops at the hoop, the interrupt's pink cross lands there, the latch flies open, shards go OUT (a hex trigger throws in), the hoop flares pink and goes. The cast bar keeps filling. This is also the end: the mantra is spent.",
      "The other case: a knockdown. It is not an interrupt (status.ts); the latch holds nothing, the body goes down, the cast is lost the ordinary way, and the hoop stays on the fallen Mesmer. Nothing of the mantra's plays.",
    ],
  });
}

// 2 Mantra of Resolve ----------------------------------------------------------------------
{
  const rnd = prng(12);
  const hit = interruptAt(rnd, 1);
  rows.push({
    name: "Mantra of Resolve: each interrupt against you fails and costs 5 Energy; under 5 it ends and the interrupt lands (10e, instant, 20 s, 5 s)",
    beats: [
      scene({
        actors: [wearing(M, "resolve", { k: 0.6 })],
        air: D.flashAt(D.charmPoint(M), 3, 0.5),
      }),
      scene({
        actors: [wearingCast(MES, "resolve", 0.45), casting(ATT, C.foe, 0.8)],
        air: interruptAt(rnd, 0.35).art,
      }),
      scene({
        actors: [wearingCast(MES, "resolve", 0.6), plain(ATT, C.foe)],
        air: hit.art + D.toll(MES, 5, rnd, 0.55, 1, hit.stop),
      }),
      scene({
        actors: [
          wearingCast(MES, "resolve", 0.6, { lit: 1, open: 0.9, a: 0.7 }),
          plain(ATT, C.foe),
        ],
        air: hit.art + D.cross(hit.stop, 3.2, 0.9) + D.snap(MES, FOE, 1),
      }),
    ],
    captions: [
      "Cast, instant: the same hoop, and the latch with a mote standing on it. The mote is the price, not a gain: the only mote on this board that is not Energy arriving.",
      "Worn, mid-cast, a foe's interrupt coming. Five seconds only: the hoop is up for one spell, two at most. Its mote stays on the latch as long as the Mesmer can pay.",
      "THE TOLL, the pay: the cross lands at the hoop and the latch HOLDS; five motes fall off it down both sides of the hoop and fade before the feet. Energy spent (energy-loss on the Mesmer), nothing gained, nothing broken; the cast goes on; the stance stays.",
      "The other case: less than 5 Energy. The latch flies open and the hoop goes as Concentration's does, and the interrupt lands: the interrupts board's snap over the hand's cast glow, the cast lost. The break, with the renderer's own interrupted mark after it.",
    ],
  });
}

// 3 Mantra of Flame ------------------------------------------------------------------------
{
  const rnd = prng(13);
  rows.push({
    name: "Mantra of Flame: fire damage from foes 45% less, and 2 Energy each time (10e, instant, 20 s recharge, 78 s). The light",
    beats: [
      scene({
        actors: [wearing(M, "fire", { k: 0.62 })],
        air: D.flashAt(D.charmPoint(M), 3, 0.5),
      }),
      scene({
        actors: [wearing(MES, "fire"), casting(ATT, C.foe, 0.7)],
      }),
      scene({
        actors: [wearing(MES, "fire", { lit: 0.9 }), plain(ATT, C.foe)],
        air: D.hitAt(MES, ATT, "fire", 0.5) + D.gainTwo(MES, rnd, 0.55),
      }),
      scene({
        actors: [wearing(MES, "fire", { a: 0.35 }), plain(ATT, C.foe)],
      }),
    ],
    captions: [
      "Cast, instant: the hoop, and the ember lozenge last. Seventy-eight seconds: this is a stance you wear through a whole fight, so the worn mark carries the read, not the cast.",
      "Worn: ember on glass, under the bar. An Elementalist casting at the Mesmer. Nothing happens on the Mesmer until fire lands: the mantra has no tell for what is coming, only for what arrived.",
      "THE LIGHT, the pay: the fire STOPS at the hoop (the streak ends at r+2, never on the body), the lozenge lights, and two motes slide from it down into the head with the lilac glow of a gain. The 45% is a smaller number on the float: cut, no event carries it.",
      "The end: at 78 s the hoop and lozenge fade over 300 ms, no shards, no flare. Recast while worn: the same hoop at the new duration, nothing forms again. Replaced by another stance: it goes as the new one forms (row 8).",
    ],
  });
}

// 4 Earth, Frost, Lightning -----------------------------------------------------------------
{
  const rnd = prng(14);
  rows.push({
    name: "Mantra of Earth, Mantra of Frost, Mantra of Lightning: Flame's beats under their own colour (10e, instant, 20 s recharge, 78 s); the four worn side by side",
    beats: [
      scene({
        actors: [wearing(MES, "earth", { lit: 0.9 }), plain(ATT, C.foe)],
        air: D.hitAt(MES, ATT, "earth", 0.5) + D.gainTwo(MES, rnd, 0.55),
      }),
      scene({
        actors: [wearing(MES, "frost", { lit: 0.9 }), plain(ATT, C.foe)],
        air: D.hitAt(MES, ATT, "frost", 0.5) + D.gainTwo(MES, rnd, 0.55),
      }),
      scene({
        actors: [wearing(MES, "lightning", { lit: 0.9 }), plain(ATT, C.foe)],
        air: D.hitAt(MES, ATT, "lightning", 0.5) + D.gainTwo(MES, rnd, 0.55),
      }),
      scene({
        Z: 1.6,
        actors: [
          wearing([70, 78], "fire", {}, D16),
          wearing([180, 78], "earth", {}, D16),
          wearing([70, 168], "frost", {}, D16),
          wearing([180, 168], "lightning", {}, D16),
        ],
      }),
    ],
    captions: [
      "Earth: the ochre lozenge lights under an earth hit stopping at the hoop; two motes into the head. The streak is the element's colour and nothing else of the element's: the Earth boards' stone stays on the Earth boards.",
      "Frost: ice on glass. The pale lozenge keeps its plum edge so it does not vanish into the hoop; lit, the flash is what carries it. Two motes, the same.",
      "Lightning: Air's deep violet with a white fork in it, lit. Deep, not the hex halo's lilac, and the fork is the only non-straight line on a Mesmer board: borrowed from Air on purpose, so the read is 'lightning', never 'hexed'.",
      "The four worn, at 1.6x: ember, ochre, ice, deep violet with a fork. Which element a Mesmer is guarded against is read off the lozenge's colour alone; the hoop is the same. Each gain is 2: the event's amount, two motes.",
    ],
  });
}

// 5 Mantra of Signets ----------------------------------------------------------------------
{
  const rnd = prng(15);
  rows.push({
    name: "Mantra of Signets: +3 armor per signet on your bar, and each signet you use heals you 49 (5e, instant, 20 s recharge, 34 s)",
    beats: [
      scene({
        actors: [wearing(M, "signets", { k: 0.62 })],
        air: D.flashAt(D.charmPoint(M), 3, 0.5),
      }),
      scene({
        actors: [wearing(MES, "signets"), plain(FOE, C.foe)],
      }),
      scene({
        actors: [
          wear(wearingCast(MES, "signets", 1, { lit: 0.8 }), { under: "", over: D.seal(MES, 1) }),
          plain(FOE, C.foe),
        ],
        air: D.feast(MES, D.charmPoint(MES), 3, rnd, 0.6),
      }),
      scene({
        actors: [wearing(MES, "signets", { a: 0.35 }), plain(FOE, C.foe)],
      }),
    ],
    captions: [
      "Cast, instant: the hoop, then the keeper pane with the seal dot. The pane is the interrupts board's pane: a skill, kept. The dot is the signet's seal, small.",
      "Worn: the keeper under the bar. The +3 armor per signet is a count the client does not have and a number the player cannot see: nothing of it is drawn. The pane says 'signets' and no more.",
      "The pay: the Mesmer uses a signet (the seal on the chest, the signets board's), the keeper pane gleams, and the heal lands green in the chest: board A's feast, three sheets, Energy-coloured until the midpoint and green after. The heal event is the mantra's own.",
      "The end: 34 s, the fade. A longer bar of signets gives a longer stance; nothing on the hoop counts them. Replaced by another stance: flare and go.",
    ],
  });
}

// 6 Mantra of Inscriptions -----------------------------------------------------------------
{
  rows.push({
    name: "Mantra of Inscriptions: your signets recharge 34% faster (10e, instant, 20 s recharge, 21 s)",
    beats: [
      scene({
        actors: [wearing(M, "inscriptions", { k: 0.62 })],
        air: D.flashAt(D.charmPoint(M), 3, 0.5),
      }),
      scene({
        actors: [wearing(MES, "inscriptions"), plain(FOE, C.foe)],
      }),
      scene({
        actors: [
          wear(wearingCast(MES, "inscriptions", 0.5, { lit: 0.6 }), {
            under: "",
            over: D.seal(MES, 1),
          }),
          plain(FOE, C.foe),
        ],
      }),
      scene({
        actors: [wearing(MES, "inscriptions", { a: 0.35 }), plain(FOE, C.foe)],
      }),
    ],
    captions: [
      "Cast, instant: the hoop, then the keeper pane with two hairlines across it: an inscription. The one keeper with nothing in its middle.",
      "Worn: the inscribed pane under the bar. The 34% is on no event and on no frame field but the Mesmer's own bar; the mantra has no pay beat and must not invent one.",
      "THE GLEAM, not a pay: while the Mesmer casts a signet, the keeper pane catches light. The frame knows the cast's skill (castSkillId), and the signet's type is the client's catalog: a real field, no amount. A bonus look, and the only one this row gets.",
      "The end: 21 s, the fade. The signets' faster wheels on the bar are the bar's business, not the hoop's.",
    ],
  });
}

// 7 Mantra of Persistence ------------------------------------------------------------------
{
  const rnd = prng(17);
  rows.push({
    name: "Mantra of Persistence: your Illusion Magic hexes last 34% longer (5e, instant, 15 s recharge, 21 s)",
    beats: [
      scene({
        actors: [wearing(M, "persistence", { k: 0.62 })],
        air: D.flashAt(D.charmPoint(M), 3, 0.5),
      }),
      scene({
        actors: [wearing(MES, "persistence"), plain(FOE, C.foe)],
      }),
      scene({
        actors: [wearingCast(MES, "persistence", 0.5, { lit: 0.6 }), plain(FOE, C.foe)],
        air: D.handRing(MES, FOE, rnd) + D.target(FOE, 0.6),
      }),
      scene({
        actors: [wearing(MES, "persistence", { a: 0.35 }), hexedBody(FOE, rnd)],
      }),
    ],
    captions: [
      "Cast, instant: the hoop, then a sheet drawn out long hung on it: board B's stretched sheet, a duration. Time kept, not a skill kept, so it is not a pane.",
      "Worn: the long sheet under the bar, the one charm taller than it is wide. Read apart from the keepers by that alone.",
      "The gleam, while the Mesmer casts an Illusion hex (the hand ring, the glyph ring forming on the foe): the sheet catches light. From castSkillId and the catalog's attribute, no amount. The hex's own duration is already longer in its status-applied.",
      "The end: 21 s, the fade. The hex on the foe outlasts the mantra by design and wears the hex board's mark, unchanged: Persistence never draws on a foe.",
    ],
  });
}

// 8 Elemental Resistance -------------------------------------------------------------------
{
  const rnd = prng(18);
  rows.push({
    name: "Elemental Resistance: +40 armor against elemental damage, -14 against physical (10e, instant, 20 s recharge, 78 s)",
    beats: [
      scene({
        actors: [wearing(M, "elemental", { k: 0.62 })],
        air: D.flashAt(D.charmPoint(M), 3, 0.5),
      }),
      scene({
        actors: [wearing(MES, "elemental"), casting(ATT, C.foe, 0.7)],
      }),
      scene({
        actors: [wearing(MES, "elemental"), plain(ATT, C.foe)],
        air: D.hitAt(MES, ATT, "fire", 0.5),
      }),
      scene({
        actors: [
          wear(
            plain(MES, C.friend),
            D.worn(MES, "elemental", { a: 0.45, lit: 1 }),
            D.worn(MES, "physical", { k: 0.7 }),
          ),
          plain(ATT, C.foe),
        ],
        air: D.shardsOut([MES[0], MES[1] - D.HOOP - D.u(2.4)], 5, rnd, 0.4, 0.6),
      }),
    ],
    captions: [
      "Cast, instant: the hoop, then the quartered lozenge, all four element colours muted under glass. 'All of them, a little': the muting is the read against the single lit lozenge of a mantra.",
      "Worn: the plate under the bar, an Elementalist casting. Seventy-eight seconds of armor; nothing else.",
      "The pay that is not one: fire lands and the streak stops at the hoop as every hit on a hoop does, but the lozenge does NOT light and no mote moves. The 40 armor is a smaller number; no event. A physical hit is the same panel with a steel streak and a bigger number.",
      "The other case, replaced: the Mesmer casts Physical Resistance. The quartered plate flares and goes (an early end, by endsAt) as the steel plate forms on the same hoop. One stance at a time; the renderer sees the old status drop and the new one start in one tick.",
    ],
  });
}

// 9 Physical Resistance ---------------------------------------------------------------------
{
  rows.push({
    name: "Physical Resistance: +40 armor against physical damage, -14 against elemental (10e, instant, 20 s recharge, 78 s). The ends",
    beats: [
      scene({
        actors: [wearing(M, "physical", { k: 0.62 })],
        air: D.flashAt(D.charmPoint(M), 3, 0.5),
      }),
      scene({
        actors: [wearing(MES, "physical"), plain(ATT, C.foe)],
      }),
      scene({
        actors: [wearing(MES, "physical"), plain(ATT, C.foe)],
        air: D.hitAt(MES, ATT, "steel", 0.5),
      }),
      scene({
        actors: [
          wearing([80, 128], "physical", { a: 0.35 }),
          wearing([190, 128], "physical", { a: 0.7, lit: 1 }),
        ],
      }),
    ],
    captions: [
      "Cast, instant: the hoop, then the steel plate: the renderer's stance steel #dfe7f1 on a glass hoop, the Warrior boards' word for the body. The one charm with no arcane colour in it.",
      "Worn: steel under the bar. Against a Warrior's bar this is the mantra most worth reading at game zoom, and the steel does it.",
      "The pay that is not one: a steel blow stops at the hoop, nothing lights, nothing moves. The float is smaller. An elemental hit is the same with the element's streak and a larger float. Cut: no event, no field.",
      "THE ENDS, side by side: ran out (left), the hoop and plate fading over 300 ms, no shards; ended early (right), a flare of pink and gone. Early is replaced or stripped; the end beat cannot tell those apart and does not try.",
    ],
  });
}

/** The kit on one floor: Flame paying, Concentration breaking, Physical worn beside a lock. @param {Rnd} rnd */
const kitOn = (rnd) => {
  const A1 = /** @type {Pt} */ ([62, 124]);
  const B1 = /** @type {Pt} */ ([140, 118]);
  const C1 = /** @type {Pt} */ ([215, 150]);
  const from = /** @type {Pt} */ ([-20, 160]);
  return scene({
    actors: [
      wearing(A1, "fire", { lit: 0.9 }),
      wearingCast(B1, "concentration", 0.6, { lit: 1, open: 0.8 }),
      wear(plain(C1, C.friend), D.worn(C1, "physical"), D.lock(C1, { rnd })),
    ],
    air: D.hitAt(A1, from, "fire", 0.5) + D.gainTwo(A1, rnd, 0.55) + D.guardBreak(B1, rnd, 0.5),
  });
};

/** The charms at 2.4x, bodies mostly below the panel: the five of the elements, or the latch and the keepers. @param {import("./arcane-mantra-vocab.mjs").Mantra[]} kinds */
const charmsClose = (kinds) =>
  scene({
    Z: 3.6,
    actors: kinds.map((kind, i) => wearing([30 + i * 47.5, 252], kind, {}, D36)),
  });

/** The stack at 2.4x: a Mesmer wearing Flame, a board-A leech, a lock, the brass ring and the hex halo. @param {Rnd} rnd */
const stackClose = (rnd) =>
  scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(M, C.friend), enchanted: true, hexed: true },
        D2.worn(M, "fire"),
        D2.leechMark(M, { rnd }),
        D2.lock(M, { rnd }),
      ),
    ],
  });

/** A 4v4 at game zoom: a Flame paying, a Concentration breaking. @param {Rnd} rnd */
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
    wearing(us[0], "fire", { lit: 0.9 }, D1),
    wear(casting(us[1], C.friend, 0.5), D1.worn(us[1], "concentration", { lit: 1, open: 0.8 })),
    plain(us[2], C.friend),
    plain(us[3], C.friend),
    casting(them[0], C.foe, 0.6),
    plain(them[1]),
    plain(them[2]),
    plain(them[3]),
  ];
  return scene({
    Z: 1,
    actors,
    air:
      D1.hitAt(us[0], them[0], "fire", 0.5) +
      D1.gainTwo(us[0], rnd, 0.55) +
      D1.thread(D1.hand(them[1], us[1]), D1.along(D1.hand(them[1], us[1]), us[1], 0.72, 0), 0.9) +
      D1.guardBreak(us[1], rnd, 0.5),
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
const HEADS = ["cast (instant, on yourself)", "worn", "the pay", "the end / the other case"];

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
  "Floors: the kit (Flame's light, Concentration's break, Physical worn beside a lock) on the palest and darkest shipped floors",
  [
    [
      kitOn(prng(201)),
      `heavenly ground ${HEAVENLY.fill}: the glass hoop is its plum edge here, as every glass thing is on this floor; the ember and the steel plate carry on their own, the shards on their edges.`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202)),
      `wet sand ${WET_SAND.fill}: ochre would be the weak lozenge on sand (row 4); ember and steel are not. The pink of the break is the loudest thing on the board on every floor, as a guard spent should be.`,
      WET_SAND,
    ],
    [
      kitOn(prng(203)),
      `Training Ground grass ${TRAIN.fill}: the hoop reads as a hoop, the lozenge as a bead of colour under the bar; the two motes of the light are the smallest marks and still read by their plum.`,
      TRAIN,
    ],
    [
      kitOn(prng(204)),
      `the hall ${HALL.fill}, the darkest floor: glass on near-black is at its best; the steel plate is brightest here and the fire streak's stop at the hoop is unmistakable.`,
      HALL,
    ],
  ],
);
{
  const rnd = prng(301);
  extraRow(
    rows.length + 1,
    "Reads apart: the five element charms and the latch and keepers at 3.6x, the stack with board A and the lock board at 2.4x, and a 4v4 at game zoom",
    [
      [
        charmsClose(["fire", "earth", "frost", "lightning", "elemental"]),
        "At 3.6x, left to right: ember, ochre, ice, deep violet with the fork, and the quartered plate. Four colours and a split: no two the same hue, and the plate is the only one with an edge inside it.",
        STUDY,
      ],
      [
        charmsClose(["concentration", "resolve", "signets", "inscriptions", "persistence"]),
        "The latch (shut), the latch with its mote, the seal pane, the inscribed pane, the long sheet. Bar, bar-and-mote, pane-dot, pane-lines, tall sheet: five silhouettes before colour, read at the top of the hoop under the bar.",
        STUDY,
      ],
      [
        stackClose(rnd),
        "The stack at 2.4x: Flame's lozenge at the hoop's top, a board-A leech pane at the slot beside the head, a lock at the hand slot, the brass ring at the feet and the hex halo over the bar. Five marks, five places; the hoop's top was the one place still free.",
        STUDY,
      ],
      [
        crowd(rnd),
        "The 4v4 at 1 px/unit: a fire streak stopping at a hoop and two motes dropping into a head; a latch flying open in pink under an interrupt. Both read at game zoom; the charm's inside detail does not and need not: colour and the pink do the work.",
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
    "#5273 Mesmer slice 5, board C: Inspiration Magic, the mantras and the resistance stances. One hoop, one charm",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); the worn sets 1.6x, close-ups 2.4x, the charm frieze 3.6x, the 4v4 at 1 px/unit. Numbers are the catalog's at rank 12, rounded`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `glass ${ARCANE.glass} · pane ${ARCANE.pane} · plum ${ARCANE.plum} (every edge) · mote ${ARCANE.mote} (Energy) · pink ${ARCANE.pink} (the break) · heal ${HEAL} (Signets) · steel ${STEEL} (Physical) · brass ${BRASS}, violet ${PANE_V}: other rings`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `ember ${ELEMENT.fire} · ochre ${ELEMENT.earth} · ice ${ELEMENT.frost} · deep violet ${ELEMENT.lightning} with a white fork: the Ether board's four · gold ${GOLD} unused: no mantra is elite · nothing shakes, nothing is red or blue`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · hoop r+1.25, 120° over the shoulders · charm r+0.6..r+6, under the bar at r+8 · mote 2.8 u · the toll is five, the light is two · streaks stop at r+2 · fade 300 ms, flare and go when early`,
    10,
    C.inkDim,
  ) +
  `</svg>`;
const { out, bytes } = render("5273-arcane-mantras-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
