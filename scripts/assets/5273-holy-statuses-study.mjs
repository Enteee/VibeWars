// Holy, the Smiting Prayers hexes and enchantments: the signature study
// for Monk slice 2 of #5273. Row 0 is what this board adds to the Holy
// family language of #5331: the Holy hex (a brand in the hex slot and a
// stain under the feet), timed against maintained, the judgement beat every
// reactive mark answers with, and the five places a mark can sit. Then
// twelve skills, four beats each: the cast as the mark forms, the mark worn
// (or the lift), the trigger (or the burst), and the end beat (or the
// miss). Then the kit on the palest floors without and with the warm edge,
// the two darkest floors with the classic smite stack and a 4v4 at game
// zoom, and a row that puts the three Scourge glyphs, the three maintained
// marks, and the two fire-wheels beside Kirin's fence, to prove they read
// apart.
//
// Bodies are r 14 u at 1.4 px per unit with the renderer's bands drawn in
// (body-rings.ts, cast-badge.ts): the brass ring at r+2.5..r+4, the health
// bar at r+8..r+12, the violet hex halo over it, the cast bar at r+15..r+19.
// Nothing a mark draws goes past r+6.
//
// Run: node scripts/assets/5273-holy-statuses-study.mjs
// Writes docs/art/5273-holy-statuses-study.png and prints its byte size.

import { C, body, disc, f, line, panel, prng, render, text } from "./skill-signature-study-lib.mjs";
import { holyStatusVocab } from "./holy-status-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = holyStatusVocab(S);
const K2 = holyStatusVocab(2.4); // the close-ups

const {
  u,
  BODY,
  TAU,
  HOLY,
  TRAIN,
  HALL,
  SNOW,
  WET_SAND,
  HEAVENLY,
  TONE,
  R,
  feet,
  holyRay,
  flashRing,
  shockRing,
  spikeFence,
  castGlow,
  fallen,
} = K;

const BRASS = TONE.brass;
const VIOLET = TONE.violet;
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
  if (o.down) return fallen([x, y], o.team);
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

/** An enchanted friendly body at `b` wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const ench = (b, ...marks) => wear({ x: b[0], y: b[1], team: C.friend, enchanted: true }, ...marks);
/** A hexed foe at `b` wearing `marks`. @param {Pt} b @param {Mark[]} marks */
const hexed = (b, ...marks) => wear({ x: b[0], y: b[1], team: C.foe, hexed: true }, ...marks);
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k });

/** A soft heal glow round a body: what a foe's healer does, the thing Scourge Healing punishes. No edge, no shaft. @param {Pt} b */
const healGlow = (b, a = 1) =>
  disc(b[0], b[1], R * 1.9, HOLY.light, 0.16 * a) +
  disc(b[0], b[1], R * 1.5, HOLY.light, 0.22 * a) +
  disc(b[0], b[1], R * 1.15, HOLY.core, 0.28 * a);

/** A hit on a body: the renderer's generic strike, a white pin and a short ring, so the trigger shows what set the mark off. @param {Pt} b */
const hit = (b) => disc(b[0], b[1] - R * 0.2, u(3), "#ffffff", 0.9) + shockRing(b, 12, 0.5);

/** The study's dashed r+6 limit round a body (not drawn in game). @param {Pt} b */
const limitRing = (b, Z = S) =>
  `<circle cx="${f(b[0])}" cy="${f(b[1])}" r="${f(BODY * Z + 6 * Z)}" fill="none" stroke="${C.inkDim}" stroke-width="1" stroke-dasharray="3 3"/>`;

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 140]);
const ALLY = /** @type {Pt} */ ([128, 122]);
const ADJ = /** @type {Pt} */ ([170, 158]); // adjacent to the ally: 38 u
const FAR = /** @type {Pt} */ ([212, 98]); // in the area (109 u) but not adjacent
const FOE = /** @type {Pt} */ ([150, 118]); // a Scourge's target
const HEALER = /** @type {Pt} */ ([218, 92]); // the foe who heals, enchants or strikes it
const ATTACKER = /** @type {Pt} */ ([172, 160]); // adjacent to the ally, swinging

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, elite?: boolean, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const demo = /** @type {Pt} */ ([160, 150]);
  let glyphs = "";
  /** @type {Array<"healing" | "enchantment" | "sacrifice">} */
  const kinds = ["healing", "enchantment", "sacrifice"];
  kinds.forEach((kd, i) => {
    const b = /** @type {Pt} */ ([demo[0] - K2.R * 1.05 + (i - 1) * 46, demo[1] + K2.R * 0.95]);
    glyphs += K2.glyph(b, kd, 1, 0);
  });
  const placesBody = /** @type {Pt} */ ([125, 120]);
  rows.push({
    name: "Holy, continued: the hex, the kept enchantment, the judgement beat, the places",
    beats: [
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.scourge(FOE, "healing"))],
        air: glyphs,
      }),
      scene({
        actors: [
          ench([78, 128], K.auraWheel([78, 128])),
          ench([180, 128], K.thorns([180, 128]), K.upkeep([180, 128])),
          plain(/** @type {Pt} */ ([230, 185])),
        ],
      }),
      scene({
        actors: [
          ench(ALLY, K.thorns(ALLY, 1, Math.atan2(ATTACKER[1] - ALLY[1], ATTACKER[0] - ALLY[0]))),
          plain(ATTACKER),
        ],
        air: hit(ALLY) + K.judge(ATTACKER, 1, 3.5),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(
            placesBody,
            K2.auraWheel(placesBody),
            K2.thorns(placesBody),
            K2.shieldArc(placesBody),
            K2.pane(placesBody),
            K2.honorHand(placesBody),
          ),
        ],
        air: limitRing(placesBody, 1.9),
      }),
    ],
    captions: [
      "the Holy hex: a gold brand in the right shoulder slot (the hex's place since Rodgort) over a stain under the feet; the renderer's violet halo stays the read of 'hexed'",
      "timed against kept: Balthazar's Aura (left) ends in 8 s and has an end beat; Retribution (right) is maintained and rides an upkeep mote on the brass ring, 1 lap per 4 s",
      "the judgement beat: every reactive mark answers a hit the same way, it flares white and a 3.5 u ray lands on the offender; the mark's shape says which skill judged",
      "five places (1.9x): feet (the wheel), rim (thorns), shoulders (the shield arc), chest (the pane), weapon hand; nothing past the dashed r+6, so the bar is never touched",
    ],
  });
}

// 1 Smite Hex ------------------------------------------------------------------------
{
  const rnd = prng(101);
  rows.push({
    name: "Smite Hex",
    beats: [
      scene({
        actors: [
          casting(CASTER),
          wear(
            { x: ALLY[0], y: ALLY[1], team: C.friend, hexed: true },
            { under: "", over: K.hexLift(ALLY, 0, 0) },
          ),
          plain(ADJ),
          plain(FAR),
        ],
        air: castGlow(CASTER, ALLY, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear(
            { x: ALLY[0], y: ALLY[1], team: C.friend, hexed: true },
            { under: "", over: K.hexLift(ALLY, 0.5, 0) },
          ),
          plain(ADJ),
          plain(FAR),
        ],
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(ALLY, C.friend), plain(ADJ), plain(FAR)],
        air: K.hexLift(ALLY, 0.6, 0.6, rnd) + K.burst(ALLY, [ADJ, FAR], 62, 3.5, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(ALLY, C.friend), plain(ADJ), plain(FAR)],
        air: K.miss(ALLY, rnd),
      }),
    ],
    captions: [
      "cast (1 s): the Holy cast light on the hand; the ally's hex is drawn as a violet pane in the hex slot, the renderer's hex colour, the only violet on this board",
      "the lift (120 ms): a 3.5 u ray comes down on the pane and it rises half a radius off the shoulder; the halo still stands",
      "the burst: the pane shatters to violet shards in a white flash, the halo drops, and a flash ring sweeps from the ally's feet to 109 u ('in the area'); every foe inside takes a 3.5 u ray",
      "the miss: nothing removed, so no burst and no rays: a dim palm flash on the ally and four motes, 300 ms. The player sees at once that the cast found no hex",
    ],
  });
}

// 2 Smite Condition --------------------------------------------------------------------
{
  const rnd = prng(102);
  rows.push({
    name: "Smite Condition",
    beats: [
      scene({
        actors: [
          casting(CASTER),
          wear(plain(ALLY, C.friend), { under: "", over: K.smudgeLift(ALLY, 0, 0, rnd) }),
          plain(ADJ),
          plain(FAR),
        ],
        air: castGlow(CASTER, ALLY, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear(plain(ALLY, C.friend), { under: "", over: K.smudgeLift(ALLY, 0.45, 0.3, rnd) }),
          plain(ADJ),
          plain(FAR),
        ],
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(ALLY, C.friend), plain(ADJ), plain(FAR)],
        air: K.smudgeLift(ALLY, 0.6, 1, rnd) + K.burst(ALLY, [ADJ, FAR], 62, 3, rnd, true),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(ALLY, C.friend), plain(ADJ), plain(FAR)],
        air: K.miss(ALLY, rnd),
      }),
    ],
    captions: [
      "cast (1 s): the same cast light; the condition is drawn as the grey-brown smudge the condition cues already use, curling off the ally's left shoulder",
      "the lift (120 ms): no ray this time: a white flash eats the smudge from below as it rises; what is burnt off is not shattered",
      "the burst: the smudge is gone to six motes; a low, wide flash ring runs out along the ground to 109 u trailing motes, and each foe inside is stung by a 3 u ray",
      "the miss: as Smite Hex's: a dim palm flash and four motes, no ring. The two spells share the miss so a cleanse that found nothing always looks the same",
    ],
  });
}

// 3 Scourge Healing --------------------------------------------------------------------
{
  const rnd = prng(103);
  rows.push({
    name: "Scourge Healing",
    beats: [
      scene({
        actors: [casting(CASTER), hexed(FOE, K.scourge(FOE, "healing", 0.5)), plain(HEALER)],
        air: castGlow(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.scourge(FOE, "healing")), plain(HEALER)],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.scourge(FOE, "healing", 1, 1)),
          casting(HEALER, C.foe, 1),
        ],
        air: healGlow(FOE) + K.judge(HEALER) + K.moteThread(HEALER, K.slot(FOE), 7, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear(plain(FOE), {
            under: K.stain(FOE, 0.5, 0.6),
            over: K.glyph(FOE, "healing", 1, 0).replaceAll(
              'fill-opacity="1"',
              'fill-opacity="0.5"',
            ),
          }),
        ],
        air: K.leaving(FOE, 0.5, rnd),
      }),
    ],
    captions: [
      "cast (1 s): the stain grows under the foe's feet and the glyph grows from the slot's centre, 400 ms; the halo lands with the hex",
      "worn (30 s): the brand: a cross barred by a diagonal, 0.6 r, gold with the edge, over the 0.9 r stain. The heal is denied: a plus struck through",
      "bites: the foe is healed (its healer's soft glow round it) and the glyph flares white; a 3.5 u ray lands on the healer, a mote thread from the brand to it says why",
      "end beat (600 ms): the glyph and the stain fade and six motes leave upward off the body, no higher than r+6; the halo goes with the hex. Reduced motion: the worn frame",
    ],
  });
}

// 4 Scourge Sacrifice ------------------------------------------------------------------
{
  const rnd = prng(104);
  const ADJF = /** @type {Pt} */ ([196, 150]);
  rows.push({
    name: "Scourge Sacrifice",
    beats: [
      scene({
        actors: [casting(CASTER), hexed(FOE, K.scourge(FOE, "sacrifice", 0.5)), plain(ADJF)],
        air: castGlow(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.scourge(FOE, "sacrifice")), plain(ADJF)],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          hexed(FOE, K.scourge(FOE, "sacrifice", 1, 1)),
          casting(ADJF, C.foe, 1),
        ],
        air:
          K.reachRing(ADJF, 16, 0.9, 2) +
          K.reachRing(ADJF, 26, 0.6, 1.6) +
          K.reachRing(FOE, 16, 0.5, 1.6),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear(plain(FOE), { under: K.stain(FOE, 0.5, 0.6), over: "" }),
          plain(ADJF),
        ],
        air: K.leaving(FOE, 0.5, rnd),
      }),
    ],
    captions: [
      "cast (1 s): the same stain and a growing glyph; a drop-point with two bars over it: 'twice'",
      "worn (8 to 20 s): the drop-point brand. The adjacent foe wears nothing: the hex is on one body, its reach is the stain's family read plus the caption below",
      "bites: a foe adjacent to the target sacrifices (its own cast) and two edged ground rings pulse out from its feet, 16 and 26 u, 250 ms: twice the cost. The brand flares. No ray: no Holy damage",
      "end beat (600 ms): the stain fades, the glyph is already gone, motes leave. Reduced motion: the worn frame; the two rings stand still at full size for the frame",
    ],
  });
}

// 5 Scourge Enchantment ----------------------------------------------------------------
{
  const rnd = prng(105);
  rows.push({
    name: "Scourge Enchantment",
    beats: [
      scene({
        actors: [casting(CASTER), hexed(FOE, K.scourge(FOE, "enchantment", 0.5)), plain(HEALER)],
        air: castGlow(CASTER, FOE, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), hexed(FOE, K.scourge(FOE, "enchantment")), plain(HEALER)],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, hexed: true, enchanted: true },
            K.scourge(FOE, "enchantment", 1, 1),
          ),
          casting(HEALER, C.foe, 1),
        ],
        air: K.judge(HEALER) + K.moteThread(HEALER, K.slot(FOE), 7, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          wear(
            { x: FOE[0], y: FOE[1], team: C.foe, enchanted: true },
            { under: K.stain(FOE, 0.5, 0.6), over: "" },
          ),
        ],
        air: K.leaving(FOE, 0.5, rnd),
      }),
    ],
    captions: [
      "cast (1 s): stain and glyph form, 400 ms",
      "worn (30 s): the brand is a brass ring pierced from above by a gold spike: the enchantment ring, judged. The ring is the renderer's brass so the read is literal",
      "bites: a foe enchants the target (its brass ring appears) and the spike's point goes white; the 3.5 u ray lands on the enchanter, the thread ties brand to offender",
      "end beat (600 ms): the brass ring the target gained stays, the brand fades, motes leave. The three Scourges share cast, stain and end; only the glyph and the bite differ",
    ],
  });
}

// 6 Balthazar's Aura -------------------------------------------------------------------
{
  const rnd = prng(106);
  rows.push({
    name: "Balthazar's Aura",
    beats: [
      scene({
        actors: [casting(CASTER), ench(ALLY, K.auraWheel(ALLY, 0.4)), plain(ADJ), plain(FAR)],
        air: castGlow(CASTER, ALLY, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), ench(ALLY, K.auraWheel(ALLY)), plain(ADJ), plain(FAR)],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ench(ALLY, K.auraWheel(ALLY, 1, 1)),
          plain(ADJ),
          plain(FAR),
        ],
        air: K.judge(ADJ, 1, 3),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ench(ALLY, K.auraWheel(ALLY, 0.45, 0)),
          plain(ADJ),
          plain(FAR),
        ],
        air: K.leaving(ALLY, 0.6, rnd, 8),
      }),
    ],
    captions: [
      "cast (2 s): the tongues grow out from the feet ellipse, 400 ms, and the 40 u reach ring draws itself on the ground: the adjacent radius, where the pulse bites",
      "worn (8 s): a wheel of twelve flat gold tongues lying on the ground round the feet, out to 1.4 r, the rear ones behind the body; the reach ring thin at 0.3",
      "pulse (each second, 300 ms): the ring brightens to 0.8 and the tongues stretch to 1.55 r and go pale; every foe inside 40 u takes a 3 u ray. The far foe is outside and takes nothing",
      "end beat (600 ms): tongues shrink back into the feet, the ring thins out, eight motes leave. Reduced motion: the worn frame, the ring at its pulse brightness",
    ],
  });
}

// 7 Balthazar's Spirit (maintained) --------------------------------------------------
{
  const rnd = prng(107);
  rows.push({
    name: "Balthazar's Spirit",
    beats: [
      scene({
        actors: [casting(CASTER), ench(ALLY, K.spiritFlames(ALLY, 0.5)), plain(ATTACKER)],
        air: castGlow(CASTER, ALLY, rnd) + K.tie(CASTER, ALLY, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ench(ALLY, K.spiritFlames(ALLY), K.upkeep(ALLY)),
          plain(ATTACKER),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ench(ALLY, K.spiritFlames(ALLY, 1, 1), K.upkeep(ALLY, -TAU / 8 + 0.6)),
          plain(ATTACKER),
        ],
        air: hit(ALLY),
      }),
      scene({
        actors: [plain(CASTER, C.friend), ench(ALLY, K.spiritFlames(ALLY, 0.4)), plain(ATTACKER)],
        air: K.leaving(ALLY, 0.6, rnd, 4),
      }),
    ],
    captions: [
      "cast (2 s): a mote thread from the maintainer's hand to the ally (the tie, drawn only at the cast), and three small flames light at the heart",
      "worn (kept): three flames at the chest, 0.2 r tall, gold with a white core, a tight triangle; the upkeep mote rides the brass ring. Balthazar's fire at the heart",
      "the ally takes damage: the flames leap half again and three motes shoot up the body (adrenaline and Energy gained), stopping at r+6; the upkeep mote is unmoved",
      "dropped (600 ms): the flames gutter down to 0.4 and four motes leave; the upkeep mote goes first. Reduced motion: the worn frame, the mote parked at the shoulder",
    ],
  });
}

// 8 Shield of Judgment (elite) ----------------------------------------------------------
{
  const rnd = prng(108);
  rows.push({
    name: "Shield of Judgment",
    elite: true,
    beats: [
      scene({
        actors: [
          casting(CASTER),
          wear(
            { x: ALLY[0], y: ALLY[1], team: C.friend, enchanted: true, elite: true },
            K.shieldArc(ALLY, 0.5),
          ),
          plain(ATTACKER),
        ],
        air: castGlow(CASTER, ALLY, rnd),
      }),
      scene({ actors: [plain(CASTER, C.friend), ench(ALLY, K.shieldArc(ALLY)), plain(ATTACKER)] }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ench(ALLY, K.shieldArc(ALLY, 1, 1)),
          { ...plain(ATTACKER), down: true },
        ],
        air: K.judge(ATTACKER, 1, 6) + shockRing(ATTACKER, 18, 0.8),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ench(ALLY, {
            under: "",
            over: K.shieldArc(ALLY, 0.6).over.replaceAll('fill-opacity="1"', 'fill-opacity="0.55"'),
          }),
          plain(ATTACKER),
        ],
        air: K.leaving(ALLY, 0.6, rnd, 8),
      }),
    ],
    captions: [
      "cast (1 s): the middle pane forms first, then its neighbours, 400 ms; #5274's elite gold edge at r+5 for the first second",
      "worn (8 to 20 s): five panes of light across the shoulders, 0.72 to 1.0 r, gold with the edge and a white heart line, the middle one tallest: a shield held up",
      "struck: an attacker hits the ally and the arc whites out with a flash at r+5; a 6 u ray and an 18 u shock ring land on the attacker, who is knocked down (the fallen body)",
      "end beat (600 ms): the panes thin and fade, outer ones first, eight motes leave upward. Reduced motion: the worn frame; the strike is the ray standing with no fall",
    ],
  });
}

// 9 Reversal of Damage ------------------------------------------------------------------
{
  const rnd = prng(109);
  rows.push({
    name: "Reversal of Damage",
    beats: [
      scene({
        actors: [casting(CASTER), ench(ALLY, K.pane(ALLY, 0.5)), plain(HEALER)],
        air: castGlow(CASTER, ALLY, rnd),
      }),
      scene({ actors: [plain(CASTER, C.friend), ench(ALLY, K.pane(ALLY)), plain(HEALER)] }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ench(ALLY, K.pane(ALLY, 1, 1)),
          casting(HEALER, C.foe, 1),
        ],
        air:
          K.judge(HEALER) +
          K.moteThread(HEALER, /** @type {Pt} */ ([ALLY[0], ALLY[1] - R * 0.3]), 7, rnd),
      }),
      scene({
        actors: [plain(CASTER, C.friend), plain(ALLY, C.friend), plain(HEALER)],
        air: K.pane(ALLY, 1, 0, 0.6, rnd).over,
      }),
    ],
    captions: [
      "cast (0.25 s): one mirror pane forms before the chest, 400 ms",
      "worn (8 s): a thin gold rhombus held before the chest, 0.9 r wide, 0.5 r tall, with a white glint line: a mirror. The one Smiting mark that is a single pane, and it is consumed",
      "the hit it turns: the source's spell lands and the pane whites out; the 3.5 u ray falls on the source, the thread runs from the mirror to it: the damage went back",
      "consumed (400 ms): the pane bursts into five splinters flying out and fading; the brass ring drops with the enchantment. Reduced motion: the worn frame, then the splinters at rest",
    ],
  });
}

// 10 Zealot's Fire (self) ------------------------------------------------------------------
{
  const rnd = prng(110);
  const SELF = /** @type {Pt} */ ([62, 142]);
  rows.push({
    name: "Zealot's Fire",
    beats: [
      scene({
        actors: [
          wear({ x: SELF[0], y: SELF[1], team: C.friend, cast: 0.6 }, K.brazier(SELF, 0.5, 0, rnd)),
          plain(ALLY, C.friend),
          plain(ADJ),
          plain(FAR),
        ],
        air: castGlow(SELF, /** @type {Pt} */ ([SELF[0], SELF[1] - 40]), rnd),
      }),
      scene({
        actors: [
          ench(SELF, K.brazier(SELF, 1, 0, rnd)),
          plain(ALLY, C.friend),
          plain(ADJ),
          plain(FAR),
        ],
      }),
      scene({
        actors: [
          wear(
            { x: SELF[0], y: SELF[1], team: C.friend, enchanted: true, cast: 1 },
            K.brazier(SELF, 1, 1, rnd),
          ),
          plain(ALLY, C.friend),
          plain(ADJ),
          plain(FAR),
        ],
        air: healGlow(ALLY, 0.8) + K.zealotBite(ALLY, [ADJ]),
      }),
      scene({
        actors: [
          ench(SELF, K.brazier(SELF, 0.4, 0, rnd)),
          plain(ALLY, C.friend),
          plain(ADJ),
          plain(FAR),
        ],
        air: K.leaving(SELF, 0.6, rnd, 5),
      }),
    ],
    captions: [
      "cast (1 s, on self): the cast light rises straight up from the caster's hand and five flames light on the front of the feet ellipse, 400 ms",
      "worn (60 s): the brazier: five upright flames the caster stands among, ember at the base, gold, white tip, edged, under the body. The only ember tint in Holy: the damage is fire",
      "bites: the caster casts on an ally (a heal glow) and the flames leap; at the ally's spot an ember-edged 40 u ring flashes and each foe adjacent to the ally takes an ember-tinted 3 u ray",
      "end beat (600 ms): the flames gutter to 0.4 and five motes leave. Reduced motion: the worn frame; the bite is the ring and the rays standing for the frame",
    ],
  });
}

// 11 Retribution (maintained) ----------------------------------------------------------
{
  const rnd = prng(111);
  const toAtt = Math.atan2(ATTACKER[1] - ALLY[1], ATTACKER[0] - ALLY[0]);
  rows.push({
    name: "Retribution",
    beats: [
      scene({
        actors: [casting(CASTER), ench(ALLY, K.thorns(ALLY, 0.5)), plain(ATTACKER)],
        air: castGlow(CASTER, ALLY, rnd) + K.tie(CASTER, ALLY, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ench(ALLY, K.thorns(ALLY), K.upkeep(ALLY)),
          plain(ATTACKER),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ench(ALLY, K.thorns(ALLY, 1, toAtt), K.upkeep(ALLY, -TAU / 8 + 1.2)),
          plain(ATTACKER),
        ],
        air: hit(ALLY) + K.judge(ATTACKER, 1, 3),
      }),
      scene({
        actors: [plain(CASTER, C.friend), ench(ALLY, K.thorns(ALLY, 0.35)), plain(ATTACKER)],
        air: K.leaving(ALLY, 0.6, rnd, 6),
      }),
    ],
    captions: [
      "cast (2 s): the tie thread, and eight thorns rise from the body's rim, 400 ms",
      "worn (kept): eight gold thorns standing out from 1.04 r to r+5, edged, white tips; the upkeep mote on the ring. A crown of thorns worn outward: strike it and be struck",
      "struck: the ally takes attack damage and the thorn nearest the attacker goes white and grows a hair; a 3 u ray lands on the attacker (a third of the damage, so the thin ray)",
      "dropped (600 ms): the thorns sink back into the rim and six motes leave. Reduced motion: the worn frame, the lit thorn held for the strike",
    ],
  });
}

// 12 Strength of Honor (maintained) ----------------------------------------------------
{
  const rnd = prng(112);
  const MELEE_FOE = /** @type {Pt} */ ([176, 128]); // adjacent to the ally's weapon hand
  rows.push({
    name: "Strength of Honor",
    beats: [
      scene({
        actors: [casting(CASTER), ench(ALLY, K.honorHand(ALLY, 0.5, 0, rnd)), plain(MELEE_FOE)],
        air: castGlow(CASTER, ALLY, rnd) + K.tie(CASTER, ALLY, rnd),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ench(ALLY, K.honorHand(ALLY, 1, 0, rnd), K.upkeep(ALLY)),
          plain(MELEE_FOE),
        ],
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ench(ALLY, K.honorHand(ALLY, 1, 1, rnd), K.upkeep(ALLY, -TAU / 8 + 1.8)),
          plain(MELEE_FOE),
        ],
        air:
          flashRing(feet(MELEE_FOE), 10, 0.9) +
          disc(MELEE_FOE[0] - R * 0.5, MELEE_FOE[1] - R * 0.2, u(3), HOLY.core, 0.95),
      }),
      scene({
        actors: [
          plain(CASTER, C.friend),
          ench(ALLY, K.honorHand(ALLY, 0.4, 0, rnd)),
          plain(MELEE_FOE),
        ],
        air: K.leaving(ALLY, 0.6, rnd, 3),
      }),
    ],
    captions: [
      "cast (1 s): the tie thread, and the weapon hand lights, 400 ms",
      "worn (kept): an edged gold disc on the right hand, 0.3 r, three 1 u motes rising off it no higher than the shoulder; the upkeep mote. The only mark on a hand, as Stone Striker's dust is, and not dust",
      "a melee hit: the hand whites out and throws its motes; a white pin and a 10 u flash ring on the foe where the blow lands. No ray: the bonus damage is the ally's blow, not a judgement",
      "dropped (600 ms): the hand dims to 0.4 and its motes leave. Reduced motion: the worn frame, the motes parked",
    ],
  });
}

// ---- the extra rows ------------------------------------------------------------------

/** The kit on a floor: the smite stack on an ally, a Scourged foe, an aura wearer and a brazier, with or without the warm edge. */
const kitOn = (/** @type {Rnd} */ rnd, edged = true) => {
  const A = /** @type {Pt} */ ([70, 120]),
    B = /** @type {Pt} */ ([150, 150]),
    F = /** @type {Pt} */ ([205, 95]),
    Zf = /** @type {Pt} */ ([215, 175]);
  const s = scene({
    actors: [
      ench(A, K.shieldArc(A), K.thorns(A), K.honorHand(A, 1, 0, rnd), K.upkeep(A)),
      ench(B, K.auraWheel(B), K.pane(B)),
      hexed(F, K.scourge(F, "healing")),
      ench(Zf, K.brazier(Zf, 1, 0, rnd)),
    ],
    air: K.judge(F, 1, 3.5),
  });
  return edged ? s : s.replaceAll(HOLY.edge, HOLY.light);
};

/** The classic smite stack at 2.4x with the bands in: Shield of Judgment, Retribution, Strength of Honor, Balthazar's Spirit. */
const stackClose = () => {
  const b = /** @type {Pt} */ ([125, 128]);
  return scene({
    Z: 2.4,
    actors: [
      ench(
        b,
        K2.shieldArc(b),
        K2.thorns(b),
        K2.honorHand(b, 1, 0, prng(1201)),
        K2.spiritFlames(b),
        K2.upkeep(b),
      ),
    ],
  });
};

/** A 4v4 at game zoom (1 px per unit): the stack on a warrior, an aura on a monk, two Scourges out, a brazier on the smiter. */
const crowd = (/** @type {Rnd} */ rnd) => {
  const Z = 1 / S;
  const W1 = /** @type {Pt} */ ([150, 200]),
    M1 = /** @type {Pt} */ ([90, 250]),
    Sm = /** @type {Pt} */ ([70, 170]),
    A4 = /** @type {Pt} */ ([130, 290]);
  const F1 = /** @type {Pt} */ ([205, 185]),
    F2 = /** @type {Pt} */ ([260, 240]),
    F3 = /** @type {Pt} */ ([300, 170]),
    F4 = /** @type {Pt} */ ([250, 310]);
  const inner = scene({
    actors: [
      ench(W1, K.shieldArc(W1), K.thorns(W1), K.honorHand(W1, 1, 0, rnd), K.upkeep(W1)),
      ench(M1, K.auraWheel(M1)),
      ench(Sm, K.brazier(Sm, 1, 0, rnd)),
      plain(A4, C.friend),
      hexed(F1, K.scourge(F1, "healing")),
      hexed(F3, K.scourge(F3, "enchantment", 1, 1)),
      plain(F2),
      plain(F4),
    ],
    air: K.judge(F2, 1, 3.5) + K.moteThread(F2, K.slot(F3), 7, rnd),
  });
  return `<g transform="translate(${f(PW / 2 - 185 * Z)} ${f(PH / 2 - 240 * Z)}) scale(${f(Z)})">${inner}</g>`;
};

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64; // two title lines, then the column heads
const GAP = 12;
const ROW_H = 18 + PH + 60 + 12; // 60: four caption lines
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52; // 52: three footer lines
const HEADS = [
  "cast / the mark forms",
  "worn / the lift",
  "the trigger / the burst",
  "end beat / the miss",
];

let boardBody = "";
rows.forEach((row, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(
    LEFT,
    y + 12,
    `${String(ri)}. ${row.name}${row.elite ? "  (elite)" : ""}`,
    13,
    "#d8dde3",
  );
  row.beats.forEach((beat, bi) => {
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, beat, row.captions[bi], ri * 10 + bi + 1)}</g>`;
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
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};

extraRow(
  rows.length,
  "Pale floors: the kit on the heavenly ground, snow and wet sand, without and with the warm edge",
  [
    [
      kitOn(prng(2001), false),
      "heavenly ground #e8dfc8, no edge: the thorns, the brand, the wheel and the ray are the floor's own value; only the shield's heart lines and the violet halo hold",
      HEAVENLY,
    ],
    [
      kitOn(prng(2001), true),
      "the same with the warm edge #a87a2a as the outer step of every pane, thorn, tongue, glyph and ray: all of it reads, and the brass ring still reads as the ring",
      HEAVENLY,
    ],
    [
      kitOn(prng(2001), true),
      "snow #7d8a8e, edged: the grey-blue floor warms the gold; the stain under the Scourged foe is the first thing to go soft and still shows",
      SNOW,
    ],
    [
      kitOn(prng(2001), true),
      "wet sand #878472, edged: the closest floor to the gold's own value; the edge and the white hearts carry the marks, the ray carries itself",
      WET_SAND,
    ],
  ],
);

extraRow(
  rows.length + 1,
  "Dark floors: Training Ground grass and the hall flagstone; the smite stack at 2.4x; a 4v4 at game zoom",
  [
    [
      kitOn(prng(2002), true),
      "Training Ground grass #353926: light on dark is this family's easy case; the edge is invisible here and costs nothing",
      TRAIN,
    ],
    [kitOn(prng(2002), true), "the hall flagstone #3a3834: the same", HALL],
    [
      stackClose(),
      "the classic stack at 2.4x: Shield of Judgment (shoulders), Retribution (rim), Strength of Honor (hand), Balthazar's Spirit (chest), one upkeep mote; the bar at r+8 is clear",
      TRAIN,
    ],
    [
      crowd(prng(2004)),
      "a 4v4 at game zoom (1 px/unit): the stack on a warrior, an aura on a monk, a brazier on the smiter, two Scourges out, one biting its enchanter",
      TRAIN,
    ],
  ],
);

{
  const g1 = /** @type {Pt} */ ([48, 128]),
    g2 = /** @type {Pt} */ ([125, 128]),
    g3 = /** @type {Pt} */ ([202, 128]);
  const C1 = /** @type {Pt} */ ([62, 140]),
    C2 = /** @type {Pt} */ ([150, 112]),
    C3 = /** @type {Pt} */ ([205, 168]);
  extraRow(
    rows.length + 2,
    "Reads apart: the three Scourges, the three kept marks, the two fire-wheels beside Kirin's fence, reduced motion",
    [
      [
        scene({
          Z: 2.4,
          actors: [
            hexed(g1, K2.scourge(g1, "healing")),
            hexed(g2, K2.scourge(g2, "enchantment")),
            hexed(g3, K2.scourge(g3, "sacrifice")),
          ],
        }),
        "the three brands at 2.4x: a plus struck through (Healing), a brass ring pierced by a spike (Enchantment), a drop-point with two bars (Sacrifice); one stain under all three",
        STUDY,
      ],
      [
        scene({
          Z: 2.4,
          actors: [
            ench(g1, K2.spiritFlames(g1), K2.upkeep(g1)),
            ench(g2, K2.thorns(g2), K2.upkeep(g2, -TAU / 8 + 0.9)),
            ench(g3, K2.honorHand(g3, 1, 0, prng(3)), K2.upkeep(g3, -TAU / 8 + 1.8)),
          ],
        }),
        "the three kept marks at 2.4x: flames at the heart, thorns on the rim, a lit hand; the same upkeep mote on all three, at three points of its lap",
        STUDY,
      ],
      [
        scene({
          actors: [
            ench(C1, K.auraWheel(C1)),
            ench(C2, K.brazier(C2, 1, 0, prng(4))),
            plain(C3, C.friend),
          ],
          air: spikeFence(C3, 40, 16, 0.4),
        }),
        "Balthazar's Aura (flat tongues round the feet, a 40 u ring), Zealot's brazier (upright ember flames in front of the feet, no ring) and Kirin's 40 u fence of standing spikes",
        STUDY,
      ],
      [
        scene({
          actors: [ench(ALLY, K.shieldArc(ALLY, 1, 1)), { ...plain(ATTACKER), down: true }],
          air:
            holyRay(feet(ATTACKER), 6, 60) +
            flashRing(feet(ATTACKER), 10) +
            shockRing(ATTACKER, 18, 0.8),
        }),
        "reduced motion: Shield of Judgment's strike as a still: the arc lit, the full 6 u ray standing with no fall, the shock ring at full size, no motes. Each mark's still is its worn frame",
        STUDY,
      ],
    ],
  );
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="${String(W)}" height="${String(H)}" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "Holy (Monk Smiting Prayers) hexes and enchantments: signature study for Monk slice 2 of #5273, 1.4 px/unit, caster left (friend), target right (foe)",
    13,
  ) +
  text(
    LEFT,
    38,
    "judgement worn on a body: a brand on a foe, light held by an ally; every reactive mark flares white and answers with a thin ray",
    13,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 11, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    "core #fffaf0 · light #ffe9b0 · gold #e8c060 · edge #a87a2a (the outer step of every pane, thorn, tongue, glyph and ray) · mote #ffd978 · ground glow #f0d890",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    "violet #a77bff is the renderer's hex colour, drawn only as the pane Smite Hex shatters · smudge #6e6a5c is the condition Smite Condition burns · ember #e0883a is Zealot's base step only",
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    "bodies 14 u, adjacent 40 u, in the area 109 u · brass ring r+2.5..r+4, bar r+8..r+12, nothing past r+6 · judgement ray 3.5 u (3 for a third or a sting, 6 for the Shield) · no red, no blue, no shake",
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-holy-statuses-study", svg, W);
console.log(`${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}`);
