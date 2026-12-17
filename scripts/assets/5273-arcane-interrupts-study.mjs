// The Arcane interrupts study board: Mesmer slice 3 of #5273, the rest of
// Domination Magic: the interrupts and what they leave behind (Power Leak,
// Power Lock, Power Block, Complicate, Psychic Distraction, Signet of
// Distraction, Simple Thievery), the disables that need no interrupt
// (Blackout, Arcane Thievery, Arcane Larceny), Chaos Storm on the ground
// and Hex Breaker, the first stance any board draws. Row 0 is the language
// (the lock at the hand slot, the shutter, the borrowed pane, the band, the
// storm), then a row of four beats per skill (the cast / the thread arrives,
// the snap / the mark forms, worn / the consequence, the end beat / the other
// case), then the floors, the marks at 3.6x with a 4v4 at game zoom, the
// stack, and the reduced-motion stills. The shapes live in
// `arcane-lock-vocab.mjs`; `node scripts/assets/5273-arcane-interrupts-study.mjs`
// writes docs/art/5273-arcane-interrupts-study.png.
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
import { arcaneLockVocab } from "./arcane-lock-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = arcaneLockVocab(S);
const K2 = arcaneLockVocab(2.4); // the close-ups
const K1 = arcaneLockVocab(1); // game zoom
const K36 = arcaneLockVocab(3.6); // the mark sheet
const { u, BODY, TAU, ARCANE, GOLD, TRAIN, HALL, WET_SAND, HEAVENLY, R, hand, head } = K;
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
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k, health });
/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 140]);
const ALLY = /** @type {Pt} */ ([112, 92]); // ours, blue
const FOE = /** @type {Pt} */ ([168, 116]);
const NEAR = /** @type {Pt} */ ([226, 78]); // nearby, not adjacent (49 u)
const NEAR2 = /** @type {Pt} */ ([134, 176]); // nearby on the other side (49 u)

/** A body of `team` at `b` wearing `marks`. @param {Pt} b @param {string} team @param {Mark[]} marks */
const wearing = (b, team, ...marks) => wear({ x: b[0], y: b[1], team }, ...marks);
/** A foe wearing a lock. @param {Pt} b @param {import("./arcane-lock-vocab.mjs").LockOpts} [o] @param {Partial<Actor>} [more] */
const locked = (b, o = {}, more = {}) => ({ ...wearing(b, C.foe, K.lock(b, o)), ...more });
/** A foe mid-cast, about to be interrupted. @param {Pt} b @param {number} [k] */
const foeCasting = (b, k = 0.55) => ({ ...plain(b), cast: k });
/** The interrupt beat at a casting foe: its cast glow, the snap over it. @param {Pt} b @param {Pt} toward */
const snapAt = (b, toward) => K.snap(b, toward);
/** The cast beat: the hand ring at the caster and the thread to the foe's head. @param {Pt} c @param {Pt} t @param {Rnd} rnd */
const castAt = (c, t, rnd) => K.handRing(c, t, rnd) + K.thread(hand(c, t), head(t));

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const rnd = prng(7);
  const t1 = /** @type {Pt} */ ([48, 128]),
    t2 = /** @type {Pt} */ ([125, 128]),
    t3 = /** @type {Pt} */ ([202, 128]);
  const sc = /** @type {Pt} */ ([150, 150]);
  rows.push({
    name: "Arcane, taken away: glass over the hand, on the body's left: a lock per skill, a shutter for a bar, a clear pane for one borrowed; band and storm are not locks",
    beats: [
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...foeCasting(FOE), ...locked(FOE, { k: 0.6, lit: true }), cast: 0.55 },
        ],
        air: castAt(CASTER, FOE, rnd) + K.casting(FOE, ALLY, 0.5) + snapAt(FOE, ALLY),
      }),
      scene({
        Z: 2.4,
        actors: [
          wearing(t1, C.foe, K2.lock(t1, { fan: 2, elite: true })),
          wearing(t2, C.foe, K2.shutter(t2, {})),
          wearing(t3, C.friend, K2.borrowed(t3, C.foe), K2.band(t3)),
        ],
      }),
      scene({
        actors: [
          wearing(CASTER, C.friend, K.borrowed(CASTER, C.foe, { k: 0.4 })),
          locked(FOE, { t: 0.95, plain: true }),
        ],
        air: K.copyTravel(FOE, CASTER, C.foe, 0.55),
      }),
      scene({
        ground: K.stormGround(sc, { pulse: 0.5 }),
        actors: [
          wearing(ALLY, C.friend, K.band(ALLY, { lit: true })),
          plain(/** @type {Pt} */ ([150, 150]), C.foe, 0.6),
          plain(/** @type {Pt} */ ([120, 168]), C.foe, 0.7),
        ],
        air:
          K.stormAir(sc, rnd, { pulse: 0.5 }) +
          K.stormHit([150, 150], rnd) +
          K.stormHit([120, 168], rnd, 0.8) +
          K.breakOut(ALLY, rnd, 0.9),
      }),
    ],
    captions: [
      "the snap is still the interrupt (strikes board): two pink hairlines over the foe's cast glow, gone grey. New: the glow hardens into a lock, a square grey pane at the hand slot (0.82 r left, 0.1 r down), the snap frozen pink in it",
      "2.4x: a lock with a fan behind it (its whole attribute) and the elite's gold; the shutter, one wide grey pane with three slats, every skill shut; and ours holding a borrowed pane (clear glass, the foe's dot) under Hex Breaker's band",
      "the copy: the foe's lock forms, and a clear pane with the foe's team dot rides the thread to the caster's hand slot. A pane moving to the caster is a skill received, as motes moving to the caster are energy received",
      "not locks: the band is a glass hoop in the stance band r+0.5..r+2; a hex that meets it shatters outward, not into the head. The storm is a lilac ground ellipse the size of adjacent, six small panes standing over it, the pulse pink",
    ],
  });
}

// 1 Power Leak ---------------------------------------------------------------------
{
  const rnd = prng(11);
  rows.push({
    name: "Power Leak: interrupt a spell; if it did, the foe loses 3..14 energy. The snap, then motes off the head: nothing is worn",
    beats: [
      scene({
        actors: [plain(CASTER, C.friend), foeCasting(FOE), plain(ALLY, C.friend)],
        air: castAt(CASTER, FOE, rnd) + K.casting(FOE, ALLY, 0.8),
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), cast: 0.55 }, plain(ALLY, C.friend)],
        air: snapAt(FOE, ALLY) + K.drain(FOE, 8, rnd, 0.5),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE), plain(ALLY, C.friend)],
        air: K.drain(FOE, 8, rnd, 1.0, 0.8),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE), plain(ALLY, C.friend)],
        air: castAt(CASTER, FOE, rnd) + K.flashAt(hand(FOE, ALLY), 3, 0.45),
      }),
    ],
    captions: [
      "cast, 250 ms: the hand ring and the straight thread to the foe's head while the foe's cast bar fills toward our ally. The thread is the whole telegraph; there is no projectile",
      "the snap over the foe's cast glow, its bar frozen grey, and the first motes leaving the head: the strikes' energy mark, eight motes for the fourteen points at max (the strikes' Energy Burn drew ten)",
      "300 ms later: the column of motes rising and thinning to nothing. Nothing is worn. Power Leak leaves no lock; the energy row is the only lasting record",
      "the other case: the foe was not casting. The thread arrives and a faint flash sits at the hand for a frame; no snap, no motes. The cast still went: 10 energy and 20 s for nothing, which the flash is honest about",
    ],
  });
}

// 2 Power Lock ---------------------------------------------------------------------
{
  const rnd = prng(12);
  rows.push({
    name: "Power Lock: interrupt a spell and disable it 5..11 s. The snap, then the first lock",
    beats: [
      scene({
        actors: [plain(CASTER, C.friend), foeCasting(FOE), plain(ALLY, C.friend)],
        air: castAt(CASTER, FOE, rnd) + K.casting(FOE, ALLY, 0.8),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...locked(FOE, { k: 0.5, lit: true }), cast: 0.55 },
          plain(ALLY, C.friend),
        ],
        air: snapAt(FOE, ALLY),
      }),
      scene({
        actors: [plain(CASTER, C.friend), locked(FOE, { t: 0.6 }), plain(ALLY, C.friend)],
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE), plain(ALLY, C.friend)],
        air: K.clear(FOE, 0.5),
      }),
    ],
    captions: [
      "cast: the same hand ring and thread as every Domination spell; the foe mid-cast. Power Lock, Leak and Block are told apart by what follows, never by the cast, which is honest: the caster's enemy sees the same 250 ms",
      "the snap, and the grey of the dead cast glow hardening into the lock at the hand slot: a 4.4 u square grey pane, upright (a lean is a hex), the two pink hairlines frozen in it. One lock: one skill",
      "worn: the lock stays the disable's length, 5..11 s, and its grey thins toward clear glass as the time runs out, so a glance says roughly how long. Nothing else moves on the body",
      "end beat: the lock clears. The grey is gone, a glass glint widens and goes, 300 ms. No shards and no dust: those are a hex ending, and the foe was never hexed",
    ],
  });
}

// 3 Power Block (elite) --------------------------------------------------------------
{
  const rnd = prng(13);
  rows.push({
    name: "Power Block (elite): interrupt a spell and disable it and its whole attribute 1..10 s. The lock with a fan behind it",
    elite: true,
    beats: [
      scene({
        actors: [
          { ...plain(CASTER, C.friend), elite: true },
          foeCasting(FOE),
          plain(ALLY, C.friend),
        ],
        air: K.eliteSigil(CASTER) + castAt(CASTER, FOE, rnd) + K.casting(FOE, ALLY, 0.8),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...locked(FOE, { k: 0.6, fan: 2, elite: true, lit: true }), cast: 0.55 },
          plain(ALLY, C.friend),
        ],
        air: snapAt(FOE, ALLY),
      }),
      scene({
        actors: [plain(CASTER, C.friend), locked(FOE, { t: 0.7, fan: 2 }), plain(ALLY, C.friend)],
      }),
      scene({
        Z: 2.4,
        actors: [locked([125, 128], { t: 0.25, fan: 2 })],
        air: limitRing([125, 128], 2.4),
      }),
    ],
    captions: [
      "cast: #5274's elite sigil under the caster and the gold edge at r+5 for the elite's first second; otherwise Power Lock's cast. 15 energy, 20 s",
      "the snap, and the lock forming with two smaller locks fanned behind it, up and left: the attribute. Gold on the front lock's edge for one second, then it is a grey fan like any other. Three panes say 'more than one skill' at a glance",
      "worn: the fan at 70 % of its life. The back locks are 80 % the front's size and fainter, so the group reads as one mark with depth, not three marks. Whole fan inside r+6; the bar at r+8 is clear",
      "2.4x, near the end: the fan clears together, the grey gone from all three. At attribute 0 the block is 1 s, and the fan only flickers: the forming flash and the clearing glint back to back",
    ],
  });
}

// 4 Complicate ----------------------------------------------------------------------
{
  const rnd = prng(14);
  rows.push({
    name: "Complicate: interrupt any skill and disable it 5..11 s on the target, then on every foe in the area with the same skill. Locks that echo",
    beats: [
      scene({
        actors: [plain(CASTER, C.friend), foeCasting(FOE), plain(NEAR), plain(NEAR2)],
        air: castAt(CASTER, FOE, rnd) + K.casting(FOE, ALLY, 0.8),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...locked(FOE, { k: 0.7, lit: true }), cast: 0.55 },
          plain(NEAR),
          plain(NEAR2),
        ],
        air: snapAt(FOE, ALLY) + K.echo(FOE, [NEAR, NEAR2], 0.6),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          locked(FOE, { t: 0.9 }),
          locked(NEAR, { k: 0.6, lit: true, t: 0.9 }),
          plain(NEAR2),
        ],
        air: K.echo(FOE, [NEAR, NEAR2], 1.1, 0.6),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          locked(FOE, { t: 0.6 }),
          locked(NEAR, { t: 0.6 }),
          plain(NEAR2),
        ],
      }),
    ],
    captions: [
      "cast: Power Lock's, with two more foes in the area (109 u; both panels' foes are within it). Complicate interrupts any skill, not only a spell: an attack skill, a shout, a stance",
      "the snap and the lock on the target, and the strikes' echo leaving it: two lilac ghosts of the struck body stepping toward each foe in the area. The echo is how Arcane spreads (Energy Surge, Cry of Frustration)",
      "the ghosts arrive. The foe above had the same skill: a lock forms on it with the forming flash. The foe below did not: the ghost reaches it and fades, nothing forms. Two locks say which two share a bar",
      "worn: two locks, same grey, same remaining time, clearing together. The locks are the only lasting mark; the ghosts are gone by 400 ms. Complicate's locks are identical to Power Lock's: a lock is a lock",
    ],
  });
}

// 5 Blackout -----------------------------------------------------------------------
{
  const near = /** @type {Pt} */ ([118, 142]); // the caster, in touch range of FOE (38 u)
  rows.push({
    name: "Blackout (skill, touch): no interrupt; every foe skill shut 2..7 s, every own skill 5 s. The shutter, on both bodies",
    beats: [
      scene({
        actors: [casting(near, C.friend, 0.7), plain(FOE)],
        air: K.touch(near, FOE, 0.7),
      }),
      scene({
        actors: [
          wearing(near, C.friend, K.shutter(near, { k: 1 })),
          { ...wearing(FOE, C.foe, K.shutter(FOE, { k: 1 })) },
        ],
        air: K.touch(near, FOE, 1),
      }),
      scene({
        actors: [
          wearing(near, C.friend, K.shutter(near, { t: 0.4 })),
          wearing(FOE, C.foe, K.shutter(FOE, { t: 0.6 })),
        ],
      }),
      scene({
        actors: [plain(near, C.friend), wearing(FOE, C.foe, K.shutter(FOE, { t: 0.25 }))],
        air: K.clear(near, 0.5),
      }),
    ],
    captions: [
      "cast, 1 s: Blackout is a skill, not a spell, so there is no hand ring and no thread. The caster walks into touch range and a grey disc gathers at the reaching hand, the only grey cast on the Arcane boards",
      "the touch lands: a grey flash between the two bodies and the shutter forming on both at once, a wide grey pane with three slats across the hand slot. Both bars shut; the foe's and the caster's shutter are the same shape",
      "worn: the caster's shutter (5 s) at 40 %, the foe's (2..7 s) at 60 %. Both thin toward glass as they run out. At attribute 0 the foe's goes first; above 7 the caster's does, and the reads say which",
      "end beat: the caster's shutter clears with the glint while the foe's stays grey. Nothing is drawn on the ground at any point; Blackout is the one Domination skill whose cast has no thread and leaves no snap",
    ],
  });
}

// 6 Psychic Distraction (elite) ----------------------------------------------------
{
  const rnd = prng(16);
  rows.push({
    name: "Psychic Distraction (elite): interrupt any skill and disable it 5..11 s; the caster's other skills shut 8 s. A lock on the foe, a notched shutter on the caster",
    elite: true,
    beats: [
      scene({
        actors: [
          { ...plain(CASTER, C.friend), elite: true },
          foeCasting(FOE),
          plain(ALLY, C.friend),
        ],
        air: K.eliteSigil(CASTER) + castAt(CASTER, FOE, rnd) + K.casting(FOE, ALLY, 0.8),
      }),
      scene({
        actors: [
          wearing(CASTER, C.friend, K.shutter(CASTER, { k: 0.6, notch: true, lit: true })),
          { ...locked(FOE, { k: 0.6, elite: true, lit: true }), cast: 0.55 },
          plain(ALLY, C.friend),
        ],
        air: snapAt(FOE, ALLY),
      }),
      scene({
        actors: [
          wearing(CASTER, C.friend, K.shutter(CASTER, { t: 0.7, notch: true })),
          locked(FOE, { t: 0.7 }),
          plain(ALLY, C.friend),
        ],
      }),
      scene({
        actors: [
          wearing(CASTER, C.friend, K.shutter(CASTER, { t: 0.5, notch: true })),
          { ...locked(FOE, { t: 0.5 }), cast: 0.3 },
          plain(ALLY, C.friend),
        ],
        air: castAt(CASTER, FOE, rnd) + K.casting(FOE, ALLY, 0.6),
      }),
    ],
    captions: [
      "cast: the elite sigil and gold edge, then Power Lock's cast. The foe mid-cast; our ally the target of its spell",
      "the snap and a gold-edged lock on the foe, and the caster pays at the same beat: a shutter forms on the caster's own hand slot with one clear notch in it, gold-edged, the one skill the shutter leaves free: this one",
      "worn: the caster shuttered for 8 s, the foe locked for 5..11. The notch stays clear the whole time. Across the field a Mesmer with a notched shutter is one who can still interrupt you and do nothing else",
      "the other case, 2 s on: the caster casts it again through the notch, the thread leaving a shuttered body, and a second lock forming on the foe behind the first. Nothing else on the caster changes",
    ],
  });
}

// 7 Signet of Distraction ----------------------------------------------------------
{
  rows.push({
    name: "Signet of Distraction: interrupt a spell and disable it 1..4 s per signet on the caster's bar. The seal casts; the lock carries ticks",
    beats: [
      scene({
        actors: [plain(CASTER, C.friend), foeCasting(FOE), plain(ALLY, C.friend)],
        air:
          K.seal(CASTER) +
          K.thread([CASTER[0], CASTER[1] - u(5)], head(FOE)) +
          K.casting(FOE, ALLY, 0.8),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          { ...locked(FOE, { k: 0.6, ticks: 3, lit: true }), cast: 0.55 },
          plain(ALLY, C.friend),
        ],
        air: snapAt(FOE, ALLY),
      }),
      scene({
        actors: [plain(CASTER, C.friend), locked(FOE, { t: 0.7, ticks: 3 }), plain(ALLY, C.friend)],
      }),
      scene({
        actors: [plain(CASTER, C.friend), { ...plain(FOE), cast: 0.55 }, plain(ALLY, C.friend)],
        air:
          K.seal(CASTER) +
          K.thread([CASTER[0], CASTER[1] - u(5)], head(FOE)) +
          K.casting(FOE, ALLY, 0.6),
      }),
    ],
    captions: [
      "cast: a signet costs no energy, so there is no hand ring; the strikes' square glass seal at the caster's chest, and the thread runs from the seal (Signet of Disruption, Unnatural Signet cast the same way)",
      "the snap and the lock, with plum ticks along its top edge, one per signet on the caster's bar, this one included: here three, 3..13 s. The ticks are 1 u notches; past six they crowd, and a bar can carry at most eight",
      "worn: the ticked lock, otherwise Power Lock's. The ticks tell the foe nothing new about this lock but tell them something about the caster's bar: a lock with four ticks means four signets over there",
      "the other case: the foe was using a skill that is not a spell (an attack skill, a shout). The seal and the thread show, the thread touches the head, no snap, no lock. 15 s for nothing, which the thread admits",
    ],
  });
}

// 8 Chaos Storm --------------------------------------------------------------------
{
  const rnd = prng(18);
  const sc = /** @type {Pt} */ ([170, 128]);
  const f2 = /** @type {Pt} */ ([196, 150]);
  const out = /** @type {Pt} */ ([232, 100]);
  rows.push({
    name: "Chaos Storm: a 2 s cast; a storm stands 10 s where the foe stood, ten pulses, adjacent: 5..21 damage and 0..1.6 energy loss each. The first Arcane ground",
    beats: [
      scene({
        ground: K.stormGround(sc, { k: 0.35, a: 0.6 }),
        actors: [casting(CASTER, C.friend, 0.8), plain(sc), plain(f2)],
        air: K.handRing(CASTER, sc, rnd) + K.thread(hand(CASTER, sc), [sc[0], sc[1] + u(2)], 0.6),
      }),
      scene({
        ground: K.stormGround(sc, { pulse: 0.4 }),
        actors: [
          plain(CASTER, C.friend),
          { ...plain(sc), health: 0.7 },
          { ...plain(f2), health: 0.7 },
        ],
        air: K.stormAir(sc, rnd, { pulse: 0.4 }) + K.stormHit(sc, rnd) + K.stormHit(f2, rnd, 0.9),
      }),
      scene({
        ground: K.stormGround(sc),
        actors: [
          plain(CASTER, C.friend),
          { ...plain(out), health: 0.65 },
          { ...plain(f2), health: 0.6 },
        ],
        air: K.stormAir(sc, rnd, { phase: 0.7 }) + K.motes(head(f2), 1, rnd, 1.1, 1, 0.5),
      }),
      scene({
        ground: K.stormGround(sc, { a: 0.3 }) + K.stormDust(sc, rnd),
        actors: [
          plain(CASTER, C.friend),
          { ...plain(out), health: 0.65 },
          { ...plain(f2), health: 0.5 },
        ],
        air: K.stormAir(sc, rnd, { k: 0.5, a: 0.35, phase: 1.4 }),
      }),
    ],
    captions: [
      "cast, 2 s: the hand ring, and the thread runs to the foe's feet, not its head: the one Arcane thread that ends on the ground. The lilac ellipse gathers faintly where the foe stands through the cast",
      "the storm lands where the foe stood when the cast ended, and the first pulse: a pink ring runs out across the ellipse, the six standing panes flash, and every foe inside takes a spark at the head and one mote off it",
      "between pulses: the panes drift slowly round the ellipse at head height, the ground steady. One foe has stepped out; the one still inside shows the last mote rising. 1 s per pulse, ten pulses",
      "end beat: the panes go out and the lilac dust of a hex ending settles where the storm stood, the strike boards' aftermath. The ellipse is the size of adjacent, 40 u, so the pulse ring is also the hit radius",
    ],
  });
}

// 9 Hex Breaker (stance) -----------------------------------------------------------
{
  const rnd = prng(19);
  const me = /** @type {Pt} */ ([100, 136]);
  const enemy = /** @type {Pt} */ ([200, 112]);
  rows.push({
    name: "Hex Breaker (stance, 5..65 s): the next hex on you fails and its caster takes 39. The band over the shoulders; the hex shatters outward",
    beats: [
      scene({
        actors: [wearing(me, C.friend, K.band(me, { k: 0.5 })), plain(enemy)],
        air: K.flashAt([me[0], me[1] - R - u(1.25)], 3, 0.5),
      }),
      scene({
        actors: [wearing(me, C.friend, K.band(me)), { ...plain(enemy), cast: 0.8 }],
        air:
          K.handRing(enemy, me, rnd) +
          K.thread(hand(enemy, me), K.slot(me)) +
          K.pane(K.slot(me), 5.2, 7.2, 0.5, 0.9, 0.25, rnd),
      }),
      scene({
        actors: [
          wearing(me, C.friend, K.band(me, { lit: true })),
          { ...plain(enemy), health: 0.62 },
        ],
        air:
          K.thread(hand(enemy, me), K.slot(me), 0.5) + K.breakOut(me, rnd, 0.9) + K.punish(enemy),
      }),
      scene({
        actors: [wearing(me, C.friend, K.band(me, { t: 0.1, a: 0.5 })), plain(enemy)],
        air: K.flashAt([me[0], me[1] - R - u(1.25)], 2.5, 0.3),
      }),
    ],
    captions: [
      "cast, instant: a stance has no hand ring and no thread. The band grows from the top of the body outward along both shoulders, a glass hoop in the stance band r+0.5..r+2, plum under, glass highlight on its left",
      "worn: the hoop with two clasps, under the brass ring's place at r+3. An enemy Mesmer casts a hex at us: its thread arrives at our hex slot and the pane starts forming there, as on the hex board",
      "the break: the half-formed pane meets the band and shatters outward, shards thrown away from the head (a trigger throws them in); the band flares pink; and the hex's caster takes the spark, 39, drawn at their head on the thread",
      "end beat: the band goes with the hex it broke, fading over 300 ms. The other case, the stance running out unmet: the same fade with no shards, the small glint at the top where it began",
    ],
  });
}

// 10 Arcane Thievery ---------------------------------------------------------------
{
  const rnd = prng(20);
  rows.push({
    name: "Arcane Thievery: 1 s cast, no interrupt; a random spell of the foe's disabled 5..29 s and copied into this slot. The lock and the borrowed pane",
    beats: [
      scene({
        actors: [casting(CASTER, C.friend, 0.7), plain(FOE)],
        air: castAt(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          wearing(CASTER, C.friend, K.borrowed(CASTER, C.foe, { k: 0.3 })),
          locked(FOE, { k: 0.8, lit: true, plain: true }),
        ],
        air: K.copyTravel(FOE, CASTER, C.foe, 0.5),
      }),
      scene({
        actors: [
          wearing(CASTER, C.friend, K.borrowed(CASTER, C.foe, { t: 0.7 })),
          locked(FOE, { t: 0.7, plain: true }),
        ],
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE)],
        air: K.clear(CASTER, 0.5) + K.clear(FOE, 0.5),
      }),
    ],
    captions: [
      "cast, 1 s: the hand ring and the thread, the caster's bar filling. No snap follows: Thievery does not interrupt, and the foe need not be casting. The lock has no pink in it for that reason (next panel)",
      "the take: a lock forms at the foe's hand slot without the frozen snap (nothing was interrupted; the glass is plain grey), and a clear pane with the foe's team dot leaves it and rides the thread to the caster's hand slot",
      "worn: the foe's plain lock and the caster's borrowed pane, the foe's dot in it, for the same 5..29 s. The copy sits in this skill's slot; the pane is the only thing the renderer can show of that",
      "end beat: both clear at once, the glint on both bodies. Nothing travels back. If the caster uses the copy first, the borrowed pane clears alone and the foe's lock stays its full time",
    ],
  });
}

// 11 Arcane Larceny (elite) --------------------------------------------------------
{
  const rnd = prng(21);
  const c2 = /** @type {Pt} */ ([125, 128]);
  rows.push({
    name: "Arcane Larceny (elite): Arcane Thievery's twin in this game. The same mark with the elite's gold for one second, and nothing else to tell them apart",
    elite: true,
    beats: [
      scene({
        actors: [{ ...casting(CASTER, C.friend, 0.7), elite: true }, plain(FOE)],
        air: K.eliteSigil(CASTER) + castAt(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          wearing(CASTER, C.friend, K.borrowed(CASTER, C.foe, { k: 0.3, elite: true })),
          locked(FOE, { k: 0.8, lit: true, elite: true, plain: true }),
        ],
        air: K.copyTravel(FOE, CASTER, C.foe, 0.5),
      }),
      scene({
        Z: 2.4,
        actors: [wearing(c2, C.friend, K2.borrowed(c2, C.foe, { t: 0.8 }))],
        air: limitRing(c2, 2.4),
      }),
      scene({
        actors: [
          wearing(CASTER, C.friend, K.borrowed(CASTER, C.foe, { t: 0.7 })),
          locked(FOE, { t: 0.7, plain: true }),
        ],
      }),
    ],
    captions: [
      "cast: the elite sigil and gold edge for the first second, then Thievery's cast. In the catalog the two skills do the same thing (GW1 gives Larceny no recharge; here both have none)",
      "the take, as Thievery's, with gold on the lock's and the pane's edge for the elite second. After it the marks are Thievery's exactly; the board does not invent a difference the game does not have",
      "2.4x: the borrowed pane. 4.4 u clear glass, plum edge, violet inner step, the glass bar top left, and the foe's team dot (1.3 u, red here) at its centre. Red and blue appear in Arcane only as this dot and two hex glyphs' dots",
      "worn: identical to Thievery's third panel. If the game ever gives Larceny its GW1 recharge or a second effect, this row gets a glyph of its own; until then one mark for two ids is the honest choice",
    ],
  });
}

// 12 Simple Thievery (elite) -------------------------------------------------------
{
  const rnd = prng(22);
  rows.push({
    name: "Simple Thievery (elite): interrupt any action; if it was a skill, disable it 5..17 s and copy it. The snap, the lock, the borrowed pane",
    elite: true,
    beats: [
      scene({
        actors: [
          { ...plain(CASTER, C.friend), elite: true },
          foeCasting(FOE),
          plain(ALLY, C.friend),
        ],
        air: K.eliteSigil(CASTER) + castAt(CASTER, FOE, rnd) + K.casting(FOE, ALLY, 0.8),
      }),
      scene({
        actors: [
          wearing(CASTER, C.friend, K.borrowed(CASTER, C.foe, { k: 0.3, elite: true })),
          { ...locked(FOE, { k: 0.8, lit: true, elite: true }), cast: 0.55 },
          plain(ALLY, C.friend),
        ],
        air: snapAt(FOE, ALLY) + K.copyTravel(FOE, CASTER, C.foe, 0.5),
      }),
      scene({
        actors: [
          wearing(CASTER, C.friend, K.borrowed(CASTER, C.foe, { t: 0.7 })),
          locked(FOE, { t: 0.7 }),
          plain(ALLY, C.friend),
        ],
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(FOE), plain(ALLY, C.friend)],
        air: castAt(CASTER, FOE, rnd) + K.swing(FOE, ALLY) + K.snap(FOE, ALLY, 0.8),
      }),
    ],
    captions: [
      "cast, 250 ms: the elite sigil, the hand ring and the thread; the foe mid-cast at our ally",
      "the snap, and both of Thievery's marks at once: the lock forming at the foe's hand slot with the frozen snap in it (this one was interrupted) and the copy leaving on the thread. Gold on both edges for the elite second",
      "worn: the foe's lock with the snap and the caster's borrowed pane, 5..17 s. The lock's pink is the one way to tell a Simple Thievery victim from an Arcane Thievery one",
      "the other case: the foe was attacking, not using a skill. The snap crosses the steel arc of the swing and nothing is locked or copied: an interrupted plain attack leaves no mark, as Power Spike's does not",
    ],
  });
}

// ---- the extra rows --------------------------------------------------------------------

/** The kit on one floor: the storm pulsing on two foes, a locked foe and a shuttered one beside it. @param {Rnd} rnd @param {boolean} rim */
const kitOn = (rnd, rim) => {
  const sc = /** @type {Pt} */ ([92, 136]);
  const f1 = /** @type {Pt} */ ([92, 136]),
    f2 = /** @type {Pt} */ ([118, 156]);
  const l1 = /** @type {Pt} */ ([186, 100]),
    l2 = /** @type {Pt} */ ([214, 158]);
  return scene({
    ground: K.stormGround(sc, { pulse: 0.45, rim }),
    actors: [
      { ...plain(f1), health: 0.6 },
      { ...plain(f2), health: 0.7 },
      locked(l1, { t: 0.8, fan: 2 }),
      wearing(l2, C.foe, K.shutter(l2, { t: 0.6 })),
    ],
    air: K.stormAir(sc, rnd, { pulse: 0.45 }) + K.stormHit(f1, rnd) + K.stormHit(f2, rnd, 0.9),
  });
};

/**
 * Four marks at 3.6x in a 2 by 2 grid, named. Each is drawn as if on a body
 * whose hand slot is the grid point, with no body.
 * @param {Array<[(b: Pt) => Mark, string]>} list
 */
const markSheet = (list) => {
  let s = "";
  const R36 = BODY * 3.6;
  list.forEach(([draw, name], i) => {
    const g = /** @type {Pt} */ ([62 + (i % 2) * 124, 58 + Math.floor(i / 2) * 92]);
    const b = /** @type {Pt} */ ([g[0] + R36 * 0.82, g[1] - R36 * 0.1]);
    s += draw(b).over;
    s += text(g[0] - 54, g[1] + 40, name, 10, C.inkDim);
  });
  return s;
};

/** The stack: a foe hexed and locked at 2.4x, and ours holding a copy under the band and the brass ring. */
const stackClose = () => {
  const a = /** @type {Pt} */ ([70, 130]),
    b = /** @type {Pt} */ ([180, 130]);
  const rnd = prng(401);
  return scene({
    Z: 2.4,
    actors: [
      { ...hexed(a, K2.mark(a, "backfire", { rnd }), K2.lock(a, { t: 0.7, fan: 2 })), health: 0.6 },
      { ...wearing(b, C.friend, K2.borrowed(b, C.foe, { t: 0.8 }), K2.band(b)), enchanted: true },
    ],
    air: limitRing(a, 2.4) + limitRing(b, 2.4),
  });
};

/** A 4v4 at game zoom, 1 px per unit. @param {Rnd} rnd */
const crowd = (rnd) => {
  const Z = 1;
  const sc = /** @type {Pt} */ ([168, 124]);
  const F = [
    /** @type {Pt} */ ([60, 90]),
    /** @type {Pt} */ ([84, 130]),
    /** @type {Pt} */ ([58, 168]),
    /** @type {Pt} */ ([104, 176]),
  ];
  const E = [
    /** @type {Pt} */ ([168, 124]),
    /** @type {Pt} */ ([196, 150]),
    /** @type {Pt} */ ([204, 92]),
    /** @type {Pt} */ ([150, 70]),
  ];
  return scene({
    Z,
    ground: K1.stormGround(sc, { pulse: 0.5 }),
    actors: [
      wearing(F[0], C.friend, K1.borrowed(F[0], C.foe), K1.band(F[0])),
      wearing(F[1], C.friend, K1.shutter(F[1], { notch: true, t: 0.7 })),
      plain(F[2], C.friend),
      { ...casting(F[3], C.friend, 0.5), enchanted: true },
      { ...plain(E[0]), health: 0.6 },
      { ...plain(E[1]), health: 0.7 },
      { ...wearing(E[2], C.foe, K1.lock(E[2], { t: 0.8, fan: 2 })), hexed: true },
      wearing(E[3], C.foe, K1.lock(E[3], { t: 0.5, ticks: 3 })),
    ],
    air:
      K1.stormAir(sc, rnd, { pulse: 0.5 }) +
      K1.stormHit(E[0], rnd) +
      K1.stormHit(E[1], rnd, 0.9) +
      K1.handRing(F[3], E[3], rnd) +
      K1.thread(hand(F[3], E[3]), head(E[3])),
  });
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
const HEADS = [
  "cast / the thread arrives",
  "the snap / the mark forms",
  "worn / the consequence",
  "end beat / the other case",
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

extraRow(
  rows.length,
  "Floors: the kit (the storm pulsing, a locked foe, a shuttered one) on the two palest and the two darkest shipped floors",
  [
    [
      kitOn(prng(201), false),
      `heavenly ground ${HEAVENLY.fill}: the grey of the locks is the one Arcane colour near a pale floor's value; the dark edge and the pink carry them. The storm's plum rim holds the ellipse on pale stone; no lit rim here`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202), false),
      `wet sand ${WET_SAND.fill}: the grey lock sits closest to this floor of all. The dark edge (#4a4650) is what keeps it, and the glass bar on its top left; the shutter's slats help it too`,
      WET_SAND,
    ],
    [
      kitOn(prng(203), true),
      `Training Ground grass ${TRAIN.fill}: #5289's rule: the storm ellipse is darker than nothing here, so it takes the lit glass rim, 0.9 u at 0.45. The locks need no rule: grey is lighter than this floor`,
      TRAIN,
    ],
    [
      kitOn(prng(204), true),
      `the hall ${HALL.fill}, the darkest floor: the lit rim again on the storm; the standing panes and the pulse carry it. The locks read as light squares; the frozen snap's pink is the brightest thing on the body`,
      HALL,
    ],
  ],
);

{
  const rnd = prng(301);
  /** @type {Array<[(b: Pt) => Mark, string]>} */
  const sheetA = [
    [(b) => K36.lock(b), "lock (interrupted)"],
    [(b) => K36.lock(b, { fan: 2, elite: true }), "fan: Power Block"],
    [(b) => K36.shutter(b), "shutter: Blackout"],
    [(b) => K36.shutter(b, { notch: true }), "notched shutter"],
  ];
  /** @type {Array<[(b: Pt) => Mark, string]>} */
  const sheetB = [
    [(b) => K36.lock(b, { ticks: 4 }), "signet ticks"],
    [(b) => K36.lock(b, { plain: true }), "plain lock: thievery"],
    [(b) => K36.borrowed(b, C.foe), "borrowed pane"],
    [(b) => K36.lock(b, { t: 0.1 }), "lock near its end"],
  ];
  extraRow(rows.length + 1, "The marks at 3.6x, a 4v4 at game zoom, and the stack", [
    [
      markSheet(sheetA),
      "3.6x: the lock with the frozen snap; the fan with the elite's gold; the shutter with its three slats; the notched shutter. All grey over a dark edge, a glass bar top left, upright: nothing here leans",
      STUDY,
    ],
    [
      markSheet(sheetB),
      "3.6x: a lock with four signet ticks; a plain lock (no snap: nothing was interrupted); the borrowed pane, clear with the team dot; a lock at 10 % life, the grey almost gone to glass",
      STUDY,
    ],
    [
      crowd(rnd),
      "4v4 at game zoom, 1 px per unit: the storm pulsing on two foes, a hexed foe with a fan, a ticked lock, our shuttered Mesmer with the notch, ours with a borrowed pane under the band, ours casting. Each mark reads at 14 u bodies",
      STUDY,
    ],
    [
      stackClose(),
      "2.4x: a foe hexed and locked, Backfire's pane at the hex slot right, the fan at the hand slot left, both inside r+6; and ours holding a copy under the band and the brass ring at r+3.25 (the band is at r+1.25, under it, no collision)",
      STUDY,
    ],
  ]);
}

{
  const rnd = prng(302);
  const s1 = /** @type {Pt} */ ([125, 128]);
  const still1 = scene({
    Z: 2.4,
    actors: [{ ...wearing(s1, C.foe, K2.lock(s1, { k: 0.85 })), cast: 0.55 }],
    air: K2.snap(s1, [s1[0] + 60, s1[1] - 10]),
  });
  const still2 = scene({
    actors: [
      wearing(CASTER, C.friend, K.borrowed(CASTER, C.foe, { k: 0.5 })),
      locked(FOE, { plain: true }),
    ],
    air: K.copyTravel(FOE, CASTER, C.foe, 0.5),
  });
  const sc = /** @type {Pt} */ ([150, 130]);
  const still3 = scene({
    ground: K.stormGround(sc, { pulse: 0.6 }),
    actors: [
      { ...plain(sc), health: 0.6 },
      { ...plain([180, 150]), health: 0.7 },
    ],
    air:
      K.stormAir(sc, rnd, { pulse: 0.6 }) +
      K.stormHit(sc, rnd, 0.9) +
      K.stormHit([180, 150], rnd, 0.9),
  });
  const still4 = scene({
    Z: 2.4,
    actors: [wearing(s1, C.friend, K2.band(s1, { lit: true }))],
    air: K2.breakOut(s1, rnd, 0.8),
  });
  extraRow(
    rows.length + 2,
    "Reduced motion: the snap and the lock, the copy, the pulse and the break as stills",
    [
      [
        still1,
        "reduced motion, the interrupt (2.4x): the snap over the hand and the lock standing nearly formed at the slot as one frame for 300 ms, then the worn lock. No flash widens, no glint",
        STUDY,
      ],
      [
        still2,
        "reduced motion, the copy: the clear pane standing halfway along the thread for 300 ms, no travel; then the borrowed pane at the caster and the lock at the foe, both worn",
        STUDY,
      ],
      [
        still3,
        "reduced motion, the pulse: the pink ring held at 60 % of the ellipse and the sparks at the heads as one frame per pulse; the panes stand still between pulses, no drift. Reduced motion turns off the drift, never the pulse",
        STUDY,
      ],
      [
        still4,
        "reduced motion, the break (2.4x): the shards standing outside the band and the band pink for 300 ms, then gone with the band. The spark at the hex's caster is one frame",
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
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Arcane (Mesmer Domination Magic) interrupts, disables, signets, Chaos Storm and Hex Breaker: study for Mesmer slice 3 of #5273, 1.4 px/unit, caster left",
    13,
  ) +
  text(
    LEFT,
    38,
    "glass over the hand: a lock per skill taken, a shutter for a whole bar, a clear pane for a skill borrowed; the band is the stance, the storm the ground",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `grey ${K.GREY} on edge ${K.GREY_EDGE} is a skill gone (Unnatural Signet's seal, locks, shutter) · glass ${ARCANE.glass} · pane ${ARCANE.pane} · pink ${ARCANE.pink} (snap, pulse, break) · plum ${ARCANE.plum} · gold ${GOLD} elite`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "the hex slot is on the body's right (0.82 r, -0.8 r), the hand slot on its left (-0.82 r, +0.1 r): a body can wear both · a lock is square and upright, a hex pane tall and leaning · the team dot is the only red or blue",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u, adjacent 40 u (the storm), in the area 109 u · lock 4.4 u, shutter 8.4 × 4.4 u, band r+0.5..r+2 · ${f(u(1))} px per unit · what travels to the caster is received: a pane is a skill, motes energy`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-arcane-interrupts-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
