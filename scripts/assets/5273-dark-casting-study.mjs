// Dark, the Curses that punish casting: the signature study for Necromancer
// slice 3 (board B) of #5273. Row 0 is what this board adds to board A's
// rule (a curse waits on the limb of the deed, and answers with the snap):
// the casting curses wait where casting lives, the throat for the voice, the
// brow for the mind, the belt for the energy, the slot for what lands, the
// chest for the soul; and one of them, Soul Bind, snaps on another body, the
// healer. Then eleven skills, four beats each: the cast as the mark forms,
// the mark worn, the trigger (or the deed it spoils), and the end beat, the
// 1.9x close-up or the aftermath. Then the kit on two pale floors and the
// Training Ground without and with the lit rim, every mark at 1.9x, a 4v4 at
// game zoom, the stack, the two snaps side by side, reduced motion and the
// no-caster case.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (body-rings.ts, cast-badge.ts): the brass ring at r+2.5..r+4, the health
// bar at r+8..r+12, the violet hex halo over it, the cast bar at r+15..r+19.
// Nothing a mark draws goes past r+6. The study's foes face left, so the
// striking hand is the left hand and the shield hand (the belt's side) the
// right.
//
// Run: node scripts/assets/5273-dark-casting-study.mjs
// Writes docs/art/5273-dark-casting-study.png and prints its byte size.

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
import { darkCastingVocab } from "./dark-casting-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./dark-casting-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = darkCastingVocab(S);
const K19 = darkCastingVocab(1.9); // the places and the close-ups
const K2 = darkCastingVocab(2.4); // the stack
const K1 = darkCastingVocab(1); // game zoom
K.rimOn.value = true; // the study floor is dark: the lit rim is on
K19.rimOn.value = true;
K2.rimOn.value = true;
K1.rimOn.value = true;

const { BODY, TAU, DARK, BRASS, TRAIN, WET_SAND, HEAVENLY } = K;
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const GOLD = "#ffd76a";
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
/** Over-body art as a mark. */
const over = (/** @type {string} */ s) => /** @type {Mark} */ ({ under: "", over: s });
/** A hexed foe at `b` wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const hexed = (b, ...marks) => wear({ x: b[0], y: b[1], team: C.foe, hexed: true }, ...marks);
/** A hexed foe wearing an elite's gold edge too. @param {Pt} b @param {Mark[]} marks */
const hexedElite = (b, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.foe, hexed: true, elite: true }, ...marks);
/** A hexed foe that is also enchanted (wears the brass ring). @param {Pt} b @param {Mark[]} marks */
const hexedEnch = (b, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.foe, hexed: true, enchanted: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k });
/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;
/** A hollow white ring at the throat: a shout refused, which the renderer never hears of. @param {Pt} b */
const refusedRing = (b, a = 0.6) => {
  const t = K.throat(b);
  return `<circle cx="${f(t[0])}" cy="${f(t[1] - 2 * S)}" r="${f(6 * S)}" fill="none" stroke="#ffffff" stroke-width="${f(0.9 * S)}" stroke-opacity="${f(a)}" stroke-dasharray="2 2"/>`;
};
/** The study's energy readout under a body: a pale bar at `k` of full (the renderer's is in the HUD). @param {Pt} b */
const energyBar = (b, k, Z = S) => {
  const w = 34 * Z,
    h = 2.5 * Z,
    top = b[1] + BODY * Z + 9 * Z;
  return (
    `<rect x="${f(b[0] - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(b[0] - w / 2)}" y="${f(top)}" width="${f(w * k)}" height="${f(h)}" fill="${DARK.pulse}" fill-opacity="0.85"/>`
  );
};

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 140]);
const FOE = /** @type {Pt} */ ([150, 118]); // the curse's target, facing left
const ADJ = /** @type {Pt} */ ([192, 150]); // a foe near the target: 38 u
const ALLY = /** @type {Pt} */ ([104, 92]); // a friend
const FOEALLY = /** @type {Pt} */ ([216, 88]); // the foe's own ally: its Monk, its other caster

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const L = /** @type {Pt} */ ([72, 128]);
  const Rr = /** @type {Pt} */ ([178, 128]);
  const pb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Dark, continued: a casting curse waits where casting lives, and answers with the snap",
    beats: [
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.vial(FOE, 0.6) + K.vialDrip(FOE, 0.5))),
        ],
        air: energyBar(FOE, 0.6),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(
            FOE,
            K.hex(FOE, { pulse: 0.5 }),
            over(K.vial(FOE, 0, 1, 0, 0.5) + K.vialBurst(FOE, 0.5)),
          ),
        ],
        air: energyBar(FOE, 0),
      }),
      scene({
        actors: [
          hexed(L, K.hex(L), over(K.knot(L))),
          wear(casting(Rr, C.foe, 0.95), over(K.bindTake(Rr, K.throat(Rr), 0.5) + K.hit(L))),
        ],
      }),
      scene({
        Z: 1.9,
        actors: [
          hexed(
            pb,
            K19.hex(pb),
            over(
              K19.gag(pb) + K19.browBand(pb) + K19.vial(pb, 0.7) + K19.spines(pb) + K19.knot(pb),
            ),
          ),
        ],
        air: limitRing(pb, 1.9),
      }),
    ],
    captions: [
      "a casting curse waits where casting lives: the leech says Dark hex; the mark sits at the throat (voice), brow (mind), belt (energy), chest (soul) or the rim under the slot (what lands). Here Malaise's vial; the pale bar is the study's energy readout",
      "the snap, as on board A: the mark flashes lit, three deep cracks drive from it into the body, a dark pulse runs inside the rim, 300 ms. Wither's vial bursts at energy 0: the one snap on this board the bearer's own energy sets off",
      "the snap on another body: Soul Bind's knot waits on the hexed foe (left); its trigger hurts the HEALER (right), so the knot forms at the healer's chest and the cracks drive in there. The bearer draws nothing at the trigger: it is not a hit",
      "the places (1.9x): throat (the gag, the bell, the lungs' pipe), brow (the band, the rime's hood), belt (the vial), chest (the knot, the lungs), rim under the slot (the spines). Nothing past the dashed r+6",
    ],
  });
}

// 1 Malaise ---------------------------------------------------------------------------
{
  const rnd = prng(101);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Malaise",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.5),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.vial(FOE, 1, 0.4))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.vial(FOE, 0.55) + K.vialDrip(FOE, 0.45))),
        ],
        air: energyBar(FOE, 0.55),
      }),
      scene({
        Z: 1.9,
        actors: [
          hexed(
            cb,
            K19.hex(cb),
            over(K19.vial(cb, 0.5) + K19.vialDrip(cb, 0.3) + K19.vialDrip(cb, 0.8)),
          ),
        ],
        air: energyBar(cb, 0.5, 1.9),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.sink(FOE, 0.6), over(K.vial(FOE, 0.2, 1, 0, 0.45))),
        ],
      }),
    ],
    captions: [
      "cast (2 s): the smoke crosses, the leech grows in at the slot and the vial forms at the belt, full. No hit on the wire but the mark going on: the cast is the CastArt, the forming the onBody's first 400 ms",
      "worn (5 to 29 s): -1 energy degeneration. The vial's pale fill sinks and a bead drips from its foot every 1.2 s, on the match clock. The fill does not read the foe's energy (the frame has none): it cycles",
      "1.9x: the flask, deep smoke with its shoulder lit, the pale fill (energy is pale, never blue: blue is a team's), the falling bead. Reads apart from the pool below it by being a thing with a neck",
      "end beat (600 ms): the leech slides into the pool, the vial fades where it hangs and its last bead falls. No message ends it; the status leaving is the OnBodyEnd",
    ],
  });
}

// 2 Wither (elite) ------------------------------------------------------------------------
{
  const rnd = prng(102);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Wither (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexedElite(FOE, K.hex(FOE, { k: 0.4 }), over(K.vial(FOE, 1, 0.4) + K.shrivel(FOE, 0.4))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.shrivel(FOE) + K.vial(FOE, 0.4) + K.vialDrip(FOE, 0.6))),
        ],
        air: energyBar(FOE, 0.4),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(
            FOE,
            K.sink(FOE, 0.25),
            over(K.shrivel(FOE, 1, 0.7) + K.vial(FOE, 0, 1, 0, 0.6) + K.vialBurst(FOE, 0.5)),
          ),
        ],
        air: energyBar(FOE, 0),
      }),
      scene({
        Z: 1.9,
        actors: [
          hexed(cb, K19.hex(cb), over(K19.shrivel(cb) + K19.vial(cb, 0.4) + K19.vialDrip(cb, 0.5))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the vial forms at the belt and three dry tendrils spread from the chest, the shrivel. The elite's gold edge rides the body for the first second (#5274)",
      "worn (5 to 29 s): -4 health and -1 energy degeneration. The shrivel lies across the torso, the vial drains and drips. Two marks, one place each: the shrivel is the health's, the vial the energy's",
      "the snap and the end as one (300 + 600 ms): the foe's energy reaches 0, the vial bursts (three shards, the pale fill flashes, the cracks drive in), 63 damage, and the hex ends with it (endsWhenTriggered): the leech is already sliding",
      "1.9x: the shrivel's tendrils are deep with a faint lit thread, thinner than any limb mark; the vial is Malaise's. Wither is Malaise plus the shrivel, and the one vial that can burst",
    ],
  });
}

// 3 Depravity (elite) -----------------------------------------------------------------------
{
  const rnd = prng(103);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Depravity (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexedElite(FOE, K.hex(FOE, { k: 0.4 }), over(K.vial(FOE, 0.8, 0.4, 1))),
          plain(ADJ),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.vial(FOE, 0.8, 1, 1))),
          plain(ADJ),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear(
            { ...casting(FOE, C.foe, 0.9), hexed: true },
            K.hex(FOE),
            over(K.vial(FOE, 0.6, 1, 1) + K.spill(FOE, 1)),
          ),
          plain(ADJ),
        ],
        air: energyBar(FOE, 0.6) + energyBar(ADJ, 0.7),
      }),
      scene({
        Z: 1.9,
        actors: [hexed(cb, K19.hex(cb), over(K19.vial(cb, 0.8, 1, 1)))],
      }),
    ],
    captions: [
      "cast (1 s): the vial forms at the belt already leaning, a lit crack down its side. Depravity does not drain; it spills when the foe casts. The elite gold on the first second",
      "worn (5 to 17 s): the cracked vial, full, leaning, a bead held at the crack's lip. Nothing moves until the foe casts. Beside Malaise's upright draining flask, the lean says this one waits",
      "the trigger (bearer casts a spell): the foe and one nearby foe lose 4 energy. The intended look: the vial tips and a pale thread spills off the body toward the near foe. NOTHING PLAYS TODAY: energy-loss is no hit (see For the renderer)",
      "1.9x: the lean and the crack are the whole difference from Malaise's vial; the bead at the lip is what is about to go. Worn only until the frame can see an energy loss",
    ],
  });
}

// 4 Cacophony -----------------------------------------------------------------------------
{
  const rnd = prng(104);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Cacophony",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.bell(FOE, 0.4))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.hex(FOE), over(K.bell(FOE)))],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.bell(FOE, 1, 1) + K.snap(FOE, K.throat(FOE), 0.5))),
          plain(ADJ),
        ],
      }),
      scene({ Z: 1.9, actors: [hexed(cb, K19.hex(cb), over(K19.bell(cb)))] }),
    ],
    captions: [
      "cast (1 s): the bell forms at the throat, mouth down, hung from the chin. A shout is what the hexed foe must not do, and the bell is where a shout would leave",
      "worn (15 s flat): the bell hangs still, its shoulder lit, the deep clapper under it. No message while it waits",
      "the snap (300 ms): the foe shouts or chants (a Paragon's, a Warrior's): 90 damage under necromancer.cacophony, the bell splits down the middle, the crack lights, the cracks drive in from the throat. The shout itself is the other skill's art",
      "1.9x: a bell is a shape no other Dark mark has; it reads at game zoom as a dark drop under the chin with a lit rim. The clapper is the tell against the gag's band",
    ],
  });
}

// 5 Vocal Minority ----------------------------------------------------------------------------
{
  const rnd = prng(105);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Vocal Minority",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.gag(FOE, 0.4))),
          hexed(ADJ, K.hex(ADJ, { k: 0.3 }), over(K.gag(ADJ, 0.3))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.gag(FOE))),
          hexed(ADJ, K.hex(ADJ), over(K.gag(ADJ))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.gag(FOE))),
          hexed(ADJ, K.hex(ADJ), over(K.gag(ADJ))),
        ],
        air: refusedRing(FOE),
      }),
      scene({ Z: 1.9, actors: [hexed(cb, K19.hex(cb), over(K19.gag(cb)))] }),
    ],
    captions: [
      "cast (1 s): on the target and every nearby foe. The gag forms across each mouth: a deep smoke band, lit along its top, its ends knotted back at the jaw. Each body's own leech and pool with it",
      "worn (5 to 17 s): the gag stays, no shouts and no chants. The one worn mark on this board that forbids rather than punishes, so it has no snap at all",
      "the shout refused: the hexed foe tries a shout and the game rejects it before any message (cannot-shout-or-chant). The dashed ring is the study's; in game nothing is drawn, the gag alone is the reason",
      "1.9x: the band sits over the mouth, under the brow, above the chest: three heights, three marks (the brow band, the gag, the lungs) that never share a body's place",
    ],
  });
}

// 6 Ulcerous Lungs ----------------------------------------------------------------------------
{
  const rnd = prng(106);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Ulcerous Lungs",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.lungs(FOE, 0.4))),
          hexed(ADJ, K.hex(ADJ, { k: 0.3 }), over(K.lungs(ADJ, 0.3))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.lungs(FOE))),
          hexed(ADJ, K.hex(ADJ), over(K.lungs(ADJ))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(
            FOE,
            K.hex(FOE),
            over(K.lungs(FOE, 1, 1) + K.cough(FOE, rnd) + K.bleedCue(FOE, rnd)),
          ),
          hexed(ADJ, K.hex(ADJ), over(K.lungs(ADJ))),
        ],
      }),
      scene({ Z: 1.9, actors: [hexed(cb, K19.hex(cb), over(K19.lungs(cb)))] }),
    ],
    captions: [
      "cast (1 s): on the target and every nearby foe. Two deep lobes form on the chest with a pipe up to the throat, each flecked maroon: the ulcers",
      "worn (10 to 26 s): the lobes breathe slowly on the match clock (a 3 s swell, 0.95..1.05). -4 health degeneration only while Bleeding: the pips are the renderer's, the lungs do not change",
      "the cough (300 ms): the foe shouts or chants and Bleeds 5 to 17 s. The lobes heave, three maroon drips leave the mouth, the Bleeding disc cue below is the renderer's. The hit is the status-applied of bleeding: no damage, not marked",
      "1.9x: the only mark on the board with maroon in it: the ulcers are the body's hurt (Dark's blood tone), and the cough is drips, Dark's own cue. The pipe joins them to the throat, where the shout is",
    ],
  });
}

// 7 Soul Bind (elite) -----------------------------------------------------------------------------
{
  const rnd = prng(107);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Soul Bind (elite)",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexedElite(FOE, K.hex(FOE, { k: 0.4 }), over(K.knot(FOE, 0.4))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.knot(FOE))),
          plain(FOEALLY),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear(hexed(FOE, K.hex(FOE), over(K.knot(FOE))), over(K.hit(FOE))),
          wear(casting(FOEALLY, C.foe, 0.95), over(K.bindTake(FOEALLY, K.throat(FOEALLY), 0.5))),
        ],
      }),
      scene({ Z: 1.9, actors: [hexed(cb, K19.hex(cb), over(K19.knot(cb)))] }),
    ],
    captions: [
      "cast (1 s): the knot forms at the chest, two interlocked smoke rings, and a loose cord-end lies up over the far shoulder, waiting. The elite gold on the first second",
      "worn (30 s): the knot and the cord-end stay. The foe's Monk (top right) is not marked: Soul Bind binds whoever heals, but the renderer learns who only when it happens",
      "the snap on the healer (300 ms): the Monk heals the hexed foe (the white pin is the heal's own art) and takes 68 under necromancer.soul-bind. The knot forms at the healer's chest and the cracks drive in there; the hexed body does nothing: it is no hit",
      "1.9x: two rings and a cord; the rings are the knot, the cord-end the hand it is waiting for. Reads apart from the sigil (five spokes) and the lungs (two lobes, maroon) at the same chest",
    ],
  });
}

// 8 Soul Barbs ---------------------------------------------------------------------------------
{
  const rnd = prng(108);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Soul Barbs",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.5),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.spines(FOE, 0.4))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.hex(FOE), over(K.spines(FOE))),
          plain(FOEALLY),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexedEnch(FOE, K.hex(FOE), over(K.spineSnap(FOE, 0.5))),
          casting(FOEALLY, C.foe, 0.95),
        ],
      }),
      scene({ Z: 1.9, actors: [hexed(cb, K19.hex(cb), over(K19.spines(cb)))] }),
    ],
    captions: [
      "cast (2 s): four deep thorns rise from the rim on the right flank, under the leech: where the next hex or enchantment will land. The spines are the one mark that bristles outward, and they stop at r+4",
      "worn (30 s): the spines stand. The foe's own Monk (top right) about to enchant it is the danger; the spines do not know that, they wait",
      "the snap (300 ms): a hex or an enchantment goes on the hexed foe (here the Monk's enchantment: the brass ring appears), 27 damage under necromancer.soul-barbs. The thorns' tips flash lit and the cracks drive in from the rim beside the slot",
      "1.9x: the spines read apart from Barbs (three barbs on the rim's front, board A) by side and shape: Soul Barbs' thorns are on the slot's flank, longer, fewer and lit only at the snap",
    ],
  });
}

// 9 Spinal Shivers ------------------------------------------------------------------------------
{
  const rnd = prng(109);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Spinal Shivers",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.5),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.rime(FOE, 0.4))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.hex(FOE), over(K.rime(FOE)))],
      }),
      scene({
        actors: [
          plain(ALLY, C.friend),
          wear(
            { ...casting(FOE, C.foe, 0.6), hexed: true },
            K.hex(FOE),
            over(K.rime(FOE) + K.hit(FOE) + K.shiver(FOE, 0.5)),
          ),
        ],
      }),
      scene({ Z: 1.9, actors: [hexed(cb, K19.hex(cb), over(K19.rime(cb)))] }),
    ],
    captions: [
      "cast (2 s): the rime forms down the spine from the nape: five pale beads on a deep line, cold sitting on the back. Pale is cold's in every family, and Dark's one light tone",
      "worn (10 to 34 s): the rime stays, the beads do not move. It ends if the Necromancer dies (endsOnSourceDeath): the plain end beat",
      "the shiver the frame cannot see: a friend's cold hit (white pin, Water's art) lands while the foe casts; the skill is interrupted and the Necromancer pays 4 energy or the hex ends. NOTHING PLAYS TODAY: interrupted and energy-loss are no hit",
      "1.9x: beads alternate large and small down the spine's line, over the back, on the slot's side so the leech and the rime share a flank and read as one cold hex",
    ],
  });
}

// 10 Shivers of Dread -----------------------------------------------------------------------------
{
  const rnd = prng(110);
  const L = /** @type {Pt} */ ([78, 122]);
  const Rr = /** @type {Pt} */ ([178, 122]);
  rows.push({
    name: "Shivers of Dread",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.5),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.rime(FOE, 0.4, true))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.hex(FOE), over(K.rime(FOE, 1, true)))],
      }),
      scene({
        Z: 1.9,
        actors: [
          hexed(L, K19.hex(L), over(K19.rime(L))),
          hexed(Rr, K19.hex(Rr), over(K19.rime(Rr, 1, true))),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.sink(FOE, 0.6), over(K.rime(FOE, 1, true, 0.4))),
        ],
      }),
    ],
    captions: [
      "cast (2 s): Spinal Shivers' twin in this game, the same numbers and the same trigger. The rime forms down the spine and three more beads hood the brow: the dread is in the head",
      "worn (10 to 34 s): the rime and the hood. The hood is the one difference, so a Mesmer's eye tells which hex it is clearing before the name",
      "beside Spinal Shivers (1.9x): left the spine alone, right the spine and the hood. Same beads, same line; the hood is three beads at the brow and nothing else",
      "end beat (600 ms): the beads go out from the waist up, the hood last, as the leech slides into the pool. The trigger is Spinal Shivers' and plays nothing today, as row 9 says",
    ],
  });
}

// 11 Atrophy ------------------------------------------------------------------------------------
{
  const rnd = prng(111);
  const cb = /** @type {Pt} */ ([125, 122]);
  rows.push({
    name: "Atrophy",
    beats: [
      scene({
        actors: [
          casting(CASTER, C.friend, 0.7),
          hexed(FOE, K.hex(FOE, { k: 0.4 }), over(K.browBand(FOE, 0.4))),
        ],
        air: K.castSmoke(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.hex(FOE), over(K.browBand(FOE, 1, 1)))],
      }),
      scene({ Z: 1.9, actors: [hexed(cb, K19.hex(cb), over(K19.browBand(cb, 1, 1)))] }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.sink(FOE, 0.6), over(K.browBand(FOE, 1, 0, 0.45))),
        ],
      }),
    ],
    captions: [
      "cast (1 s): the band forms round the brow, deep smoke lit along its front. The primary attribute goes to 0: the mind held, so the mark is on the head",
      "worn (3 to 6 s): the band squeezes in over the first 400 ms and bites at the temples, two deep dents with a lit point. Short, so the squeeze is the whole worn life; no trigger, no message",
      "1.9x: the band sits above the gag's height and below the hex halo, the one mark on the crown. The dents are what make it a grip and not a hat",
      "end beat (600 ms): the band loosens (the dents go first) and fades as the leech slides into the pool. The status leaving is the whole end; nothing is sent",
    ],
  });
}

// ---- the extra rows --------------------------------------------------------------------------

/** The kit on a floor: five bodies wearing one casting curse each. */
const kitOn = (/** @type {Rnd} */ _rnd, rim = true) => {
  const was = K.rimOn.value;
  K.rimOn.value = rim;
  const A = /** @type {Pt} */ ([62, 96]),
    B = /** @type {Pt} */ ([150, 150]),
    B2 = /** @type {Pt} */ ([205, 118]),
    Cc = /** @type {Pt} */ ([112, 62]),
    E = /** @type {Pt} */ ([218, 190]);
  const s = scene({
    actors: [
      hexed(A, K.hex(A), over(K.vial(A, 0.6) + K.vialDrip(A, 0.5))),
      hexed(B, K.hex(B), over(K.bell(B))),
      hexed(B2, K.hex(B2), over(K.gag(B2))),
      hexed(Cc, K.hex(Cc), over(K.lungs(Cc))),
      hexed(E, K.hex(E), over(K.knot(E) + K.spines(E))),
    ],
  });
  K.rimOn.value = was;
  return s;
};

/** Four bodies at 1.9x, one mark each. @param {Array<(b: Pt) => string>} marks */
const closeUps = (marks) => {
  const pts = /** @type {Pt[]} */ ([
    [68, 74],
    [182, 74],
    [68, 164],
    [182, 164],
  ]);
  return scene({
    Z: 1.9,
    actors: marks.map((m, i) => hexed(pts[i], K19.hex(pts[i]), over(m(pts[i])))),
  });
};

/** The stack: Malaise, Cacophony, Soul Barbs and Atrophy on one body at 2.4x. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([125, 128]);
  return scene({
    Z: 2.4,
    actors: [
      hexed(
        b,
        K2.hex(b),
        over(
          K2.vial(b, 0.6) + K2.vialDrip(b, 0.5) + K2.bell(b) + K2.spines(b) + K2.browBand(b, 1, 1),
        ),
      ),
    ],
  });
};

/** A 4v4 at game zoom, 1 px per unit: Cacophony's snap and Soul Bind's take in a fight. */
const crowd = (/** @type {Rnd} */ _rnd) => {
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
      plain(f1, C.friend),
      plain(f2, C.friend),
      casting(f3, C.friend, 0.5),
      plain(f4, C.friend),
      hexed(e1, K1.hex(e1), over(K1.bell(e1, 1, 1) + K1.snap(e1, K1.throat(e1), 0.5))),
      wear(casting(e2, C.foe, 0.95), over(K1.bindTake(e2, K1.throat(e2), 0.5))),
      wear(hexed(e3, K1.hex(e3), over(K1.knot(e3))), over(K1.hit(e3))),
      hexed(e4, K1.hex(e4), over(K1.gag(e4) + K1.vial(e4, 0.5))),
    ],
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
const HEADS = [
  "cast / the mark forms",
  "worn",
  "the snap / the trigger / the deed",
  "end beat / aftermath / 1.9x",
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
    "Floors: the kit on the two pale floors, and on Training Ground grass without and with the lit rim",
    [
      [
        kitOn(rnd, false),
        "Heavenly Court marble: deep and smoke carry on the pale floor without a rim; the pools read as shadow. The pale fill of the vial and the rime's beads are the marks that could fight a pale floor: each sits in a deep smoke housing, which is why",
        HEAVENLY,
      ],
      [
        kitOn(rnd, false),
        "Isle wet sand: the same. Marks on the body (vial, bell, gag, lungs, knot, spines, band) are lit along their upper edge on every floor, since the body is dark everywhere",
        WET_SAND,
      ],
      [
        kitOn(rnd, false),
        "Training Ground grass without the rim: the pools merge with the ground, the leeches' tails vanish past the rim; the body marks hold, the vial's drip is lost where it lands. What #5289 found for soot",
        TRAIN,
      ],
      [
        kitOn(rnd, true),
        "Training Ground with the rim (the dark-floor rule): pools and leeches edged in the pale violet, the kit reads. Dark floors flip `rimOn`; nothing else changes",
        TRAIN,
      ],
    ],
  );
}

{
  const rnd = prng(901);
  extraRow(
    rows.length + 1,
    "Reads apart: every mark at 1.9x, four to a panel, and the kit at game zoom",
    [
      [
        closeUps([
          (b) => K19.vial(b, 0.6) + K19.vialDrip(b, 0.5),
          (b) => K19.vial(b, 0.8, 1, 1),
          (b) => K19.shrivel(b) + K19.vial(b, 0.4),
          (b) => K19.rime(b),
        ]),
        "the energy and the cold: Malaise's draining vial, Depravity's leaning cracked vial, Wither's vial with the shrivel across the chest, Spinal Shivers' rime down the spine. The vial is one silhouette told three ways: upright, leaning, with company",
        STUDY,
      ],
      [
        closeUps([
          (b) => K19.gag(b),
          (b) => K19.bell(b),
          (b) => K19.lungs(b),
          (b) => K19.browBand(b, 1, 1),
        ]),
        "the voice and the mind: the gag (a band across the mouth), the bell (hung under the chin), the lungs (two lobes on the chest, maroon flecks), the brow band (round the crown, biting). Four heights on the head and chest, no two the same",
        STUDY,
      ],
      [
        closeUps([
          (b) => K19.knot(b),
          (b) => K19.spines(b),
          (b) => K19.rime(b, 1, true),
          (b) => K19.bell(b, 1, 1) + K19.snap(b, K19.throat(b), 0.5),
        ]),
        "the knot (two rings at the chest, a cord-end over the far shoulder), the spines (four thorns on the slot's flank), Shivers of Dread's hooded rime, and Cacophony mid-snap: the bell split, the cracks driving in from the throat",
        STUDY,
      ],
      [
        crowd(rnd),
        "4v4 at game zoom (1 px per unit): Cacophony goes off on the front foe; the foe Monk behind it takes Soul Bind's knot as it heals the hexed one (white pin); a gag and a vial on the far foe. The leech says Dark hex at this size; the snap carries the trigger",
        STUDY,
      ],
    ],
  );
}

{
  const L = /** @type {Pt} */ ([78, 122]);
  const Rr = /** @type {Pt} */ ([178, 122]);
  extraRow(
    rows.length + 2,
    "The stack, the two snaps side by side at 1.9x, reduced motion, and no caster in view",
    [
      [
        stackClose(),
        "the stack (2.4x): Malaise, Cacophony, Soul Barbs and Atrophy on one body. One leech, one pool (the hex slot is shared), each curse at its own place: belt, throat, flank, brow. Nothing on the striking hand: that is board A's",
        STUDY,
      ],
      [
        scene({
          Z: 1.9,
          actors: [
            hexed(L, K19.hex(L), over(K19.spineSnap(L, 0.5))),
            wear(casting(Rr, C.foe, 0.95), over(K19.bindTake(Rr, K19.throat(Rr), 0.5))),
          ],
        }),
        "two snaps (1.9x): Soul Barbs' on the bearer (left), the cracks from the rim beside the slot; Soul Bind's on the healer (right), a body with no leech, the knot forming where the cracks start. Same cracks, same pulse: a snap on an unhexed body means Soul Bind",
        STUDY,
      ],
      [
        scene({
          actors: [
            hexed(
              /** @type {Pt} */ ([70, 122]),
              K.hex([70, 122]),
              over(K.bell([70, 122], 1, 1) + K.snap([70, 122], K.throat([70, 122]), 0.5)),
            ),
            hexed(
              /** @type {Pt} */ ([150, 122]),
              K.hex([150, 122]),
              over(K.vial([150, 122], 0.5) + K.vialDrip([150, 122], 0.5)),
            ),
            hexed(/** @type {Pt} */ ([225, 122]), K.hex([225, 122]), over(K.lungs([225, 122]))),
          ],
        }),
        "reduced motion: the worn marks hold as stills (the vial's bead hangs mid-fall, the lungs do not breathe, the band does not squeeze), and every snap is its mid frame held for the 300 ms, no cracks growing, no shards, no pulse running",
        STUDY,
      ],
      [
        scene({
          actors: [
            hexed(FOE, K.hex(FOE), over(K.bell(FOE, 1, 1) + K.snap(FOE, K.throat(FOE), 0.5))),
            wear(casting(FOEALLY, C.foe, 0.95), over(K.bindTake(FOEALLY, K.throat(FOEALLY), 0.5))),
            hexed(ADJ, K.hex(ADJ), over(K.vial(ADJ, 0.8, 1, 1) + K.spill(ADJ, 1))),
          ],
        }),
        "no caster in view: nothing on this board draws from the caster, so nothing is missing. Cacophony's snap, Soul Bind's take on the healer and Depravity's spill (toward the near foe, when it can play) are whole on the bodies they belong to",
        STUDY,
      ],
    ],
  );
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
    "Dark (Curses), the casting curses: Necromancer slice 3, board B, of #5273 · 1.4 px/unit · caster left (friend), target right (foe, facing left)",
    13,
  ) +
  text(
    LEFT,
    38,
    "a casting curse waits where casting lives: throat, brow, belt, chest, the rim under the slot; the deed done, it snaps inward. Soul Bind snaps on the healer. Nothing from the caster, none past r+6",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `smoke ${DARK.smoke} · deep ${DARK.deep} · rim ${DARK.rim} (on the body always, on the ground only on dark floors) · maroon ${DARK.maroon} (the ulcers, the cough) · pale ${DARK.pulse} (the vial's fill, the rime's beads, the spill)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "violet #a77bff is the renderer's hex halo, never a mark · brass is the renderer's ring · white pins are other skills' hits · the dashed ring and the pale energy bar are the study's, the renderer has neither",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u, nearby 38 u · hex halo over the bar, bar r+8..r+12, nothing past r+6 · the snap 300 ms, the end 600 ms · a trigger is a message under the curse's own skill id with the Necromancer as caster",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-dark-casting-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
