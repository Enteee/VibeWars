// Study board for #5273, Mesmer board B: the no-attribute skills. Epidemic,
// Hypochondria, Mirror of Disenchantment, Lyssa's Balance, Signet of
// Disenchantment, Expel Hexes, Web of Disruption and Signet of Midnight:
// four beats each (cast, the land, the pay, the end or the other case),
// over the renderer's bodies, rings, halo and bars, at study zoom with
// close-ups; then the kit on four floors and a reads-apart row.
//
// It stacks on Fast Casting board A (`arcane-tempo-vocab.mjs`) and borrows
// from the Illusion line, with the bead, the spread, the gather, the
// balance, the spend, the web and the dark seal (`arcane-mischief-vocab.mjs`).
//
// `node scripts/assets/5273-arcane-mischief-study.mjs` writes
// `docs/art/5273-arcane-mischief-study.png`. The doc beside it is the study.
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
import { arcaneMischiefVocab } from "./arcane-mischief-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {import("./arcane-mischief-vocab.mjs").Cue} Cue */

const S = 1.4;
const PW = 250;
const PH = 220;
const D = arcaneMischiefVocab(S);
const D2 = arcaneMischiefVocab(2.4); // the close-ups
const D36 = arcaneMischiefVocab(3.6); // the bead frieze
const D16 = arcaneMischiefVocab(1.6); // row 0
const D1 = arcaneMischiefVocab(1); // game zoom
const { BODY, R, TAU, ARCANE, GOLD, TRAIN, HALL, WET_SAND, HEAVENLY, BRASS, PINK } = D;
const VIOLET = "#a77bff";
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/** @typedef {{ x: number, y: number, team: string, under?: string, over?: string, enchanted?: boolean, hexed?: boolean, cast?: number, health?: number, elite?: boolean, bar?: boolean, down?: boolean }} Actor */
/** @typedef {Actor & { S: number }} Figure */

/**
 * A body with the renderer's marks: health bar, cast bar, brass ring, elite
 * gold, hex halo, or the lying pose.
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
/** Art drawn over a body. @param {string} over */
const over = (over) => /** @type {Mark} */ ({ under: "", over });
/** A plain body. @param {Pt} b */
const plain = (b, team = C.foe, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, health });
/** A caster mid-cast. @param {Pt} b */
const casting = (b, team = C.friend, k = 0.6, health = 0.8) =>
  /** @type {Actor} */ ({ x: b[0], y: b[1], team, cast: k, health });
/** A foe wearing conditions (the cues standing in). @param {Pt} b @param {Cue[]} kinds @param {ReturnType<typeof arcaneMischiefVocab>} [V] */
const ailing = (b, kinds, V = D, team = C.foe, a = 1) =>
  wear(plain(b, team), over(V.cue(b, kinds, a)));

/** The ring's point nearest `c`: where a thread to an enchantment ends. @param {Pt} b @param {Pt} c */
const ringPt = (b, c) => {
  const dx = c[0] - b[0],
    dy = c[1] - b[1];
  const d = Math.hypot(dx, dy) || 1;
  const r = R + 3.25 * S;
  return /** @type {Pt} */ ([b[0] + (dx / d) * r, b[1] + (dy / d) * r * 0.9]);
};
/** A spell's cast: the hand ring and the thread to `pt`. @param {Pt} c @param {Pt} t @param {Pt} pt @param {Rnd} rnd */
const castTo = (c, t, pt, rnd, a = 1) => D.handRing(c, t, rnd, a) + D.thread(D.hand(c, t), pt, a);
/** A signet's cast: the seal at the chest and the thread from it to `pt`, no hand ring. @param {Pt} c @param {Pt} pt */
const sealTo = (c, pt, a = 1) => D.seal(c, a) + D.thread(D.chest(c), pt, a);

const M = /** @type {Pt} */ ([58, 150]);
const T = /** @type {Pt} */ ([162, 116]);
const ADJ = /** @type {Pt[]} */ ([
  [206, 90],
  [214, 146],
]);
const AREA = /** @type {Pt[]} */ ([
  [222, 66],
  [232, 160],
  [116, 58],
]);
const FAR = /** @type {Pt[]} */ ([
  [70, 86],
  [190, 150],
]);
const BURN_BLEED = /** @type {Cue[]} */ (["burning", "bleeding"]);

/** @type {{ name: string, beats: string[], captions: string[] }[]} */
const rows = [];

// 0 family language ----------------------------------------------------------------
{
  const rnd = prng(1);
  /** The ten beads at 3.6x in two rows, and a head wearing three cues. */
  const beads = () => {
    const kinds = /** @type {Cue[]} */ ([
      "burning",
      "bleeding",
      "poisoned",
      "deep-wound",
      "crippled",
      "blind",
      "dazed",
      "diseased",
      "weakened",
      "cracked-armor",
    ]);
    let s = "";
    kinds.forEach((k, i) => {
      s += D36.bead([34 + (i % 5) * 36, 44 + Math.floor(i / 5) * 34], k);
    });
    s += scene({
      Z: 2.4,
      actors: [ailing([125, 178], ["burning", "bleeding", "poisoned"], D2)],
    });
    return s;
  };
  rows.push({
    name: "Family language, continued: the bead and the cue; out and in; the three ways a ring comes off; the web and the dark seal",
    beats: [
      beads(),
      scene({
        Z: 1.6,
        actors: [
          ailing([60, 70], BURN_BLEED, D16),
          plain([112, 52]),
          plain([116, 96]),
          ailing([150, 170], ["poisoned"], D16, C.foe, 0.45),
          ailing([222, 138], ["crippled"], D16, C.foe, 0.45),
          plain([186, 150]),
        ],
        air:
          D16.spread(
            [60, 70],
            [
              [112, 52],
              [116, 96],
            ],
            rnd,
            BURN_BLEED,
            { k: 0.6 },
          ) +
          D16.gather(
            [186, 150],
            [
              [150, 170],
              [222, 138],
            ],
            rnd,
            [["poisoned"], ["crippled"]],
            {
              k: 0.6,
              ring: 0,
            },
          ),
      }),
      scene({
        Z: 1.6,
        actors: [plain([50, 130]), plain([128, 130]), { ...plain([206, 130]), hexed: true }],
        air:
          D16.discharge([50, 130], rnd, 1.3) +
          D16.lift([128, 130], [128, 40], rnd, "enchantment", 1.3) +
          D16.pay([128, 130 - R * 1.6], [128, 30], rnd, 2, { k: 0.5 }) +
          D16.brassBreak([206, 130], rnd, 0.6) +
          D16.A.pane(D16.slot([206, 130]), 5.2, 7.2, 0.6, 1, 0.25, rnd),
      }),
      scene({
        Z: 2.4,
        actors: [
          { ...plain([76, 150]), hexed: true },
          { ...plain([178, 150], C.friend), elite: true },
        ],
        air: D2.web([76, 150], { rnd }) + D2.darkSeal([178, 150], 1),
      }),
    ],
    captions: [
      "The bead at 3.6x: a condition on the move, a disc of body-conditions' own cue colour (flames, drops, bubbles, wound, dust, smoke, spark, mote, flake, crack) in the family's plum rim with a glass glint. Below, the cue standing in: beads at the head's LEFT flank, one per condition; the hex slot is on the right.",
      "Out and in at 1.6x. Left, the spread (Epidemic): from the target's head short threads to the ADJACENT foes, beads riding OUT, the adjacent ring under the target. Right, the gather (Hypochondria): threads from the foes IN THE AREA to the target's head, beads riding IN, the sources' cues going out.",
      "Three ways a brass ring comes off, at 1.6x. Left, the DISCHARGE (steals board): cracked, shards dropping straight to dust, nothing paid: every strip on this board. Middle, the steals' LIFT with motes riding back to the Mesmer: the pay, which no skill here has. Right, Air of Disenchantment's BREAK: pieces flung, and a pane forming.",
      "At 2.4x: the web, the hex board's pane at the slot with six pink hairlines and two arcs across them (Web of Disruption); it ends toward the hand. And the dark seal: the interrupts board's square seal at the chest gone night, the elite's gold rim, a dim glint (Signet of Midnight). Gold at the feet is the renderer's.",
    ],
  });
}

// 1 Epidemic ---------------------------------------------------------------------------
{
  const rnd = prng(11);
  const cast = (k = 0.7) => casting(M, C.friend, k);
  rows.push({
    name: "Epidemic (spell, 5e, 1/4 s, 5 s): copy the target's conditions, with their time left, to every adjacent foe. The spread",
    beats: [
      scene({
        actors: [cast(), ailing(T, BURN_BLEED), ...ADJ.map((p) => plain(p))],
        air: castTo(M, T, D.head(T), rnd),
      }),
      scene({
        actors: [plain(M, C.friend), ailing(T, BURN_BLEED), ...ADJ.map((p) => plain(p))],
        air: D.spread(T, ADJ, rnd, BURN_BLEED, { k: 0.55 }),
      }),
      scene({
        actors: [
          plain(M, C.friend),
          ailing(T, BURN_BLEED),
          ...ADJ.map((p) => ailing(p, BURN_BLEED)),
        ],
        air: D.spread(T, ADJ, rnd, [], { k: 1, ring: 0.12 }),
      }),
      scene({
        actors: [cast(0.95), plain(T), ...ADJ.map((p) => plain(p))],
        air: castTo(M, T, D.head(T), rnd),
      }),
    ],
    captions: [
      "CAST, a quarter second: the hand ring and the thread to the TARGET'S HEAD, where its conditions live (the renderer's cues; here beads on the left flank: burning, bleeding). Two foes stand adjacent. Nothing on the target changes: it keeps everything.",
      "THE SPREAD: from the target's head a short thread to each ADJACENT foe's head, the Mesmer at neither end, with the conditions riding OUT as beads in their own colours, and the adjacent ring flat under the target once. Short threads, beads not sheets: not Extend Conditions.",
      "THE LANDING: each adjacent foe is its own hit with `applied` naming the copied conditions, in the cast's frame; the renderer's cues light on it. The target is unchanged. The ring is gone. Nothing of ours stays: the cues are body-conditions' from here.",
      "THE OTHER CASE: a target with no conditions. Nothing is applied anywhere, no foe is a hit, the target is the one hit (emptyTarget) with nothing on it: the thread arrives and that is all. No ring, no beads: the art keys on `applied` on the adjacent hits, never on the cast.",
    ],
  });
}

// 2 Hypochondria -----------------------------------------------------------------------
{
  const rnd = prng(12);
  const kinds = /** @type {Cue[][]} */ ([["poisoned"], ["crippled", "weakened"], ["bleeding"]]);
  const all = /** @type {Cue[]} */ (kinds.flat());
  const T2 = /** @type {Pt} */ ([168, 118]);
  rows.push({
    name: "Hypochondria (spell, 5e, 1/4 s, 7 s): every condition on every foe in the area moves onto the target. The gather",
    beats: [
      scene({
        actors: [
          casting(M, C.friend, 0.7),
          plain(T2),
          ...AREA.map((p, i) => ailing(p, kinds[i] ?? [])),
        ],
        air: castTo(M, T2, D.head(T2), rnd),
      }),
      scene({
        actors: [
          plain(M, C.friend),
          plain(T2),
          ...AREA.map((p, i) => ailing(p, kinds[i] ?? [], D, C.foe, 0.4)),
        ],
        air: D.gather(T2, AREA, rnd, kinds, { k: 0.5 }),
      }),
      scene({
        actors: [plain(M, C.friend), ailing(T2, all), ...AREA.map((p) => plain(p))],
        air: D.gather(T2, AREA, rnd, [[], [], []], { k: 1, ring: 0.1 }),
      }),
      scene({
        actors: [casting(M, C.friend, 0.95), plain(T2), ...AREA.map((p) => plain(p))],
        air: castTo(M, T2, D.head(T2), rnd),
      }),
    ],
    captions: [
      "CAST, a quarter second: the thread to the TARGET'S HEAD, the target clean, three foes in the area wearing conditions (poisoned; crippled and weakened; bleeding). The reach is in the area, 109 u, the family's widest ring but Mirror's.",
      "THE GATHER: from each source's head a thread to the target's head, the beads riding IN, the in-the-area ring flat under the target once, and the sources' cues already going out: a condition moved, not copied. Inward is the whole difference from Epidemic.",
      "THE LANDING: the target is the hit with `applied` naming every condition that arrived; the renderer's cues light on it, stacked. Each source is a hit only with `removalHits`, carrying `removed`; the cues going out are body-conditions' own, which draws the snapshot.",
      "THE OTHER CASE: no foe in the area has a condition. Nothing moves, nothing is applied; the target is the one hit (emptyTarget) with nothing on it and the quarter-second cast alone plays. No ring: the ring keys on `applied` on the target, not on the cast.",
    ],
  });
}

// 3 Mirror of Disenchantment -----------------------------------------------------------
{
  const rnd = prng(13);
  rows.push({
    name: "Mirror of Disenchantment (spell, 10e, 1 s, 20 s): the target loses an enchantment, and so does every foe wearing the same one",
    beats: [
      scene({
        actors: [casting(M, C.friend, 0.6), { ...plain(T), enchanted: true }, plain(ADJ[1] ?? T)],
        air: castTo(M, T, ringPt(T, M), rnd),
      }),
      scene({
        actors: [plain(M, C.friend), plain(T), plain(ADJ[1] ?? T)],
        air: D.discharge(T, rnd, 1.1),
      }),
      scene({
        actors: [plain(FAR[0] ?? T), plain(FAR[1] ?? T), { ...plain([130, 110]), enchanted: true }],
        air: D.discharge(FAR[0] ?? T, rnd, 1.3) + D.discharge(FAR[1] ?? T, rnd, 1.2),
      }),
      scene({
        actors: [casting(M, C.friend, 0.95), plain(T), { ...plain(ADJ[1] ?? T), enchanted: true }],
        air: castTo(M, T, D.head(T), rnd),
      }),
    ],
    captions: [
      "CAST, one second: the thread to the RING'S POINT nearest the Mesmer, which lights: a thread ending on the ring is a strip (steals board). The target wears one enchantment, a foe beside it none.",
      "THE BREAK: the discharge. The ring cracks and its shards drop straight down to dust at the feet, nothing riding back, nothing forming in the crack: the Mesmer is paid nothing. The frame does not say which enchantment went; the brass is the renderer's generic ring.",
      "THE MIRROR, the same frame, anywhere on the map: every foe wearing the SAME enchantment is its own hit (`removalHits`) and its ring discharges, no thread, no ring on the ground, nothing from the Mesmer. A foe wearing a different one is no hit and keeps its ring. Same mark, more bodies.",
      "THE OTHER CASE: a target with no enchantment. Nothing is removed, so the splash does nothing at all: the far foes keep their rings, and the one-second cast arrives on an empty hit (emptyTarget). The 'same' read is cut: the wire names the status, the hit does not.",
    ],
  });
}

// 4 Lyssa's Balance --------------------------------------------------------------------
{
  const rnd = prng(14);
  const beamOn = (k = 0.55, a = 1) => {
    const from = D.hand(M, T);
    const to = ringPt(T, M);
    const c = D.along(from, to, k, -D.u(2.5) * Math.sin(k * Math.PI));
    return D.balance(c, 1, a);
  };
  rows.push({
    name: "Lyssa's Balance (spell, 5e, 1 s, 15 s): if you wear no more enchantments than the target, it loses one. The balance",
    beats: [
      scene({
        actors: [casting(M, C.friend, 0.6), { ...plain(T), enchanted: true }],
        air: castTo(M, T, ringPt(T, M), rnd) + beamOn(0.55),
      }),
      scene({
        actors: [plain(M, C.friend), plain(T)],
        air: D.discharge(T, rnd, 1.1) + beamOn(0.95, 0.4),
      }),
      scene({
        actors: [{ ...plain(M, C.friend), enchanted: true }, plain(T)],
        air: D.discharge(T, rnd, 1.2),
      }),
      scene({
        actors: [
          { ...casting(M, C.friend, 0.95), enchanted: true },
          { ...plain(T), enchanted: true },
        ],
        air: castTo(M, T, ringPt(T, M), rnd) + beamOn(0.9, 0.5),
      }),
    ],
    captions: [
      "CAST, one second: the thread to the ring's point, and riding it the BALANCE: a level glass beam with two tiny pink pans. It never tips. The Mesmer wears nothing, the target one enchantment. The beam is the only thing that says which strip this is.",
      "THE BREAK: the discharge, the ring cracking and dropping to dust, the beam fading where the thread met the ring. Nothing paid, nothing riding back. At study zoom it is Mirror's break on one body; the beam before it was the tell.",
      "EQUAL counts still break: the Mesmer wears one, the target wears one, and 'no more than' holds. The catalog's `count-at-most`, not the wiki's equaliser: there is no Energy in this skill in this build, and nothing is drawn as a comparison. One ring left standing, one gone.",
      "THE OTHER CASE: the Mesmer wears more than the target. Nothing happens on the wire but `skill-used`: the hit (emptyTarget) has `removed` 0 and the target's `enchantments` count, the caster's is not sent. The thread arrives, the beam fades, nothing breaks. Drawing the comparison is intent: cut.",
    ],
  });
}

// 5 Signet of Disenchantment -----------------------------------------------------------
{
  const rnd = prng(15);
  rows.push({
    name: "Signet of Disenchantment (signet, 0e, 1 s, 15 s): lose all your Energy; the target loses an enchantment. The spend",
    beats: [
      scene({
        actors: [casting(M, C.friend, 0.6), { ...plain(T), enchanted: true }],
        air: sealTo(M, ringPt(T, M)),
      }),
      scene({
        actors: [plain(M, C.friend), { ...plain(T), enchanted: true }],
        air: sealTo(M, ringPt(T, M), 0.6) + D.spend(M, rnd, 0.45),
      }),
      scene({
        actors: [plain(M, C.friend), plain(T)],
        air: D.discharge(T, rnd, 1.15) + D.spend(M, rnd, 1),
      }),
      scene({
        actors: [plain(M, C.friend), plain(T)],
        air: sealTo(M, D.head(T), 0.5) + D.spend(M, rnd, 0.9),
      }),
    ],
    captions: [
      "CAST, one second: the SEAL at the chest (a signet: no hand ring, no Energy) and the thread from the seal to the ring's point. The target wears one enchantment. The seal is the interrupts board's; nothing new at the Mesmer yet.",
      "THE SPEND: the Mesmer's own Energy, every point. Motes off its OWN head dropping straight down: nothing rides the thread, nothing goes to anyone. Keyed on the frame's `casterLost` (a boolean, no amount) at `frame.caster`, under `casterBounds` (#5403).",
      "THE BREAK: the discharge on the target, the ring cracking and dropping to dust, while the spent motes settle as dust at the Mesmer's feet. Two bodies, two piles of dust, nothing between them. The newest enchantment is the one that goes; the frame does not say which.",
      "THE OTHER CASE: a target with no enchantment. The Energy is lost all the same (`casterLost` whenever the Mesmer had a point to lose): the spend plays, nothing breaks at the target. At zero Energy already there is no event and no spend: seal and thread alone.",
    ],
  });
}

// 6 Expel Hexes ------------------------------------------------------------------------
{
  const rnd = prng(16);
  const ALLY = /** @type {Pt} */ ([168, 118]);
  /** Two panes at the slot, the second fanned. @param {Pt} b */
  const panes = (b, a = 1) =>
    D.A.pane(D.slot(b), 5.2, 7.2, 1, a, 0.25, rnd) +
    D.A.pane([D.slot(b)[0] - D.u(2.4), D.slot(b)[1] - D.u(2.6)], 5.2, 7.2, 1, a, 0.25, rnd);
  /** Two panes lifting and breaking at the slot, the second fanned. @param {Pt} b */
  const lift2 = (b, k = 1.35, n = 2) => {
    let s = D.lift(b, M, rnd, "hex", k);
    if (n > 1) {
      const p = D.slot(b);
      s += D.A.shards([p[0] - D.u(2.4), p[1] - D.u(2.6)], D.u(5), 5, rnd, k - 0.25);
    }
    return s;
  };
  rows.push({
    name: "Expel Hexes (elite spell, 5e, 1 s, 8 s): up to two hexes come off an ally. The mend with nothing taken",
    beats: [
      scene({
        actors: [
          { ...casting(M, C.friend, 0.6), elite: true },
          { ...plain(ALLY, C.friend), hexed: true },
        ],
        air: panes(ALLY) + castTo(M, ALLY, D.slot(ALLY), rnd),
      }),
      scene({
        actors: [{ ...plain(M, C.friend), elite: true }, plain(ALLY, C.friend)],
        air: lift2(ALLY) + D.dust(D.feet(ALLY), R * 0.9, rnd, 0.5),
      }),
      scene({
        actors: [{ ...plain(M, C.friend), elite: true }],
        air: lift2(M, 1.3),
      }),
      scene({
        actors: [{ ...plain(M, C.friend), elite: true }, plain(ALLY, C.friend)],
        air: lift2(ALLY, 1.35, 1),
      }),
    ],
    captions: [
      "CAST, one second, the elite's gold at the Mesmer's feet (the renderer's, #5274): the thread to the ALLY'S SLOT, where two panes hang under the renderer's violet halo. A thread to an ally: the steals board's mend, blue body, same slot.",
      "THE MEND: both panes lift off the slot and break, the shards falling to dust at the feet, the halo going out. No copy rides back, no motes form in the crack: nothing is taken and nothing is paid. Two panes because `removedHexes` is 2: the one count on the hit.",
      "ON YOURSELF: the hit is `frame.caster`, as the steals board found for Revealed Hex. The lift at the Mesmer's own slot, no thread at all (the shortest there is), gold at the feet. The art must not assume the hit and the caster differ.",
      "ONE HEX: `removedHexes` is 1, one pane lifts and breaks. None: the ally is the hit (emptyTarget, or `removalHits` with nothing counted) and the cast alone plays. Inspired Hex's mend is this with a pane riding back to the hand slot; this board sends nothing back.",
    ],
  });
}

// 7 Web of Disruption ------------------------------------------------------------------
{
  const rnd = prng(17);
  rows.push({
    name: "Web of Disruption (hex, 10e, 1/4 s, 15 s): interrupt the target; 10 s hexed, and when the hex ends it is interrupted again",
    beats: [
      scene({
        actors: [
          casting(M, C.friend, 0.8),
          wear({ ...casting(T, C.foe, 0.5), hexed: true }, over(D.web(T, { k: 0.6, rnd }))),
        ],
        air: D.castHex(M, T, rnd) + D.snap(T, M),
      }),
      scene({
        actors: [plain(M, C.friend), wear({ ...plain(T), hexed: true }, over(D.web(T, { rnd })))],
      }),
      scene({
        actors: [plain(M, C.friend), casting(T, C.foe, 0.45)],
        air: D.webEnd(T, M, rnd, 1.25),
      }),
      scene({
        actors: [plain(M, C.friend), wear(plain(T), over(D.web(T, { a: 0.3, rnd })))],
        air: D.dust(D.feet(T), R * 1.1, rnd, 0.8),
      }),
    ],
    captions: [
      "CAST, a quarter second: the thread to the SLOT and the pane forming there with the WEB on it; the foe was casting, so the SNAP at its hand (`interrupted` on the hit). On a foe not casting the pane forms and no snap (`interrupt-missed` is no hit). `applied` either way.",
      "WORN, 10 s: the webbed pane at the slot under the renderer's halo. Whole, not cocked: it does not spring on anything the foe does; its one trigger is its own end. Nothing else of ours is on the body.",
      "THE END, the foe casting: the pane shatters TOWARD THE HAND, shards flying from the slot to the hand point, and the snap there. Its own entry under the hex's id, the Mesmer as source, fired at the bearer on expiry, early removal and death alike. Nothing from the Mesmer.",
      "THE END, the foe idle: the trigger finds nothing to interrupt, logs `interrupt-missed`, no hit, no frame: nothing plays. The pane goes as every hex pane goes, dissolving to dust at the feet, off the snapshot. The webbed end shows only when a cast was cut.",
    ],
  });
}

// 8 Signet of Midnight -----------------------------------------------------------------
{
  const Mt = /** @type {Pt} */ ([112, 142]);
  const Tt = /** @type {Pt} */ ([166, 116]);
  rows.push({
    name: "Signet of Midnight (elite signet, 0e, 2 s, 10 s): touch; you and the foe are Blinded for 15 s. The dark seal",
    beats: [
      scene({
        actors: [{ ...casting(Mt, C.friend, 0.5), elite: true }, plain(Tt)],
        air: D.darkSeal(Mt, 0.5),
      }),
      scene({
        actors: [{ ...plain(Mt, C.friend), elite: true }, plain(Tt)],
        air: D.darkSeal(Mt, 1) + D.touch(Mt, Tt) + D.darken(Tt, 0.55) + D.darken(Mt, 0.55),
      }),
      scene({
        actors: [
          wear({ ...plain(Mt, C.friend), elite: true }, over(D.wisp(Mt, 1, S, 0.4))),
          wear(plain(Tt), over(D.wisp(Tt, 1, S, 2.2))),
        ],
      }),
      scene({
        actors: [
          { ...plain(M, C.friend), elite: true },
          wear(plain(T), over(D.wisp(T, 1, S, 1.1))),
        ],
      }),
    ],
    captions: [
      "CAST, two seconds at TOUCH reach, the elite's gold at the feet: the seal at the chest going from glass to NIGHT over the cast, the gold rim on it. A long signet, and the one on the Mesmer boards with no thread leaving it while it casts.",
      "THE TOUCH: a short dark thread, hand to the foe's head, and both heads go dark in one frame: the DARKEN, a night disc blooming over each head. The foe's is the hit (`applied` blind); the Mesmer's is drawn at `frame.caster` under `casterBounds`: see For the renderer.",
      "WORN, 15 s: Blind is body-conditions' cue, the wisp circling each head at HEAD_LIFT (drawn here as a stand-in), on the foe and on the Mesmer alike. Nothing of this board stays; the seal is gone with the cast. Two wisps where one skill was cast is the read.",
      "A BLIND FROM ELSEWHERE, to read apart: one wisp, on one body, no seal and no darken, the Mesmer clear. The darken and the dark seal are the only marks that say Midnight; after the frame, the wisps are anyone's.",
    ],
  });
}

// ---- floors, reads apart, the stack, the crowd ----------------------------------------

/** The kit on a floor: a spread landing, a webbed foe, a discharge, two wisps. @param {Rnd} rnd */
const kitOn = (rnd) => {
  const t = /** @type {Pt} */ ([64, 112]);
  const adj = /** @type {Pt[]} */ ([
    [104, 84],
    [110, 142],
  ]);
  const w = /** @type {Pt} */ ([176, 92]);
  const d = /** @type {Pt} */ ([228, 150]);
  const m = /** @type {Pt} */ ([160, 168]);
  return scene({
    actors: [
      ailing(t, BURN_BLEED),
      ...adj.map((p) => plain(p)),
      wear({ ...plain(w), hexed: true }, over(D.web(w, { rnd }))),
      plain(d),
      wear({ ...plain(m, C.friend), elite: true }, over(D.wisp(m, 1, S, 0.8))),
    ],
    air: D.spread(t, adj, rnd, BURN_BLEED, { k: 0.6 }) + D.discharge(d, rnd, 1.2),
  });
};

/** Epidemic, Extend Conditions and Fevered Dreams at game zoom, one above the other. @param {Rnd} rnd */
const movesClose = (rnd) => {
  const rowAt = (/** @type {number} */ y) =>
    /** @type {[Pt, Pt[]]} */ ([
      [70, y],
      [
        [120, y - 18],
        [124, y + 14],
      ],
    ]);
  const [t1, f1] = rowAt(44);
  const [t2, f2] = rowAt(112);
  const [t3, f3] = rowAt(180);
  return scene({
    Z: 1,
    actors: [
      ailing(t1, BURN_BLEED, D1),
      ...f1.map((p) => plain(p)),
      ailing(t2, BURN_BLEED, D1),
      ...f2.map((p) => plain(p)),
      wear(
        { ...ailing(t3, ["burning"], D1), hexed: true },
        over(D1.A.pane(D1.slot(t3), 5.2, 7.2, 1, 1, 0.25, rnd)),
      ),
      ...f3.map((p) => plain(p)),
    ],
    air:
      D1.spread(t1, f1, rnd, BURN_BLEED, { k: 0.6, ring: 0.3 }) +
      D1.stretch(t2, f2, rnd, { k: 0.6 }) +
      D1.fever(t3, f3, rnd, 0.6) +
      text(150, 48, "Epidemic: beads out, adjacent", 9, C.inkDim) +
      text(150, 116, "Extend Conditions: sheets, nearby", 9, C.inkDim) +
      text(150, 184, "Fevered Dreams: pink gain, a pane", 9, C.inkDim),
  });
};

/** The four strips at 1.6x: Mirror or Lyssa's, the Signet's, Air's, Inspired's. @param {Rnd} rnd */
const stripsClose = (rnd) => {
  const a = /** @type {Pt} */ ([44, 120]);
  const b = /** @type {Pt} */ ([104, 120]);
  const c = /** @type {Pt} */ ([164, 120]);
  const d = /** @type {Pt} */ ([222, 120]);
  return scene({
    Z: 1.6,
    actors: [plain(a), plain(b, C.friend), { ...plain(c), hexed: true }, plain(d)],
    air:
      D16.discharge(a, rnd, 1.2) +
      D16.spend(b, rnd, 0.7) +
      D16.brassBreak(c, rnd, 0.6) +
      D16.A.pane(D16.slot(c), 5.2, 7.2, 0.7, 1, 0.25, rnd) +
      D16.lift(d, [d[0], d[1] - 120], rnd, "enchantment", 1.3) +
      D16.pay([d[0], d[1] - R * 1.6], [d[0], d[1] - 130], rnd, 2, { k: 0.45 }),
  });
};

/** The stack at 2.4x: the web and another pane, two cues, the wisp, brass, the halo. @param {Rnd} rnd */
const stackClose = (rnd) => {
  const b = /** @type {Pt} */ ([125, 150]);
  return scene({
    Z: 2.4,
    actors: [
      wear(
        { ...plain(b), hexed: true, enchanted: true },
        over(
          D2.web(b, { rnd }) +
            D2.A.pane(
              [D2.slot(b)[0] - D2.u(2.4), D2.slot(b)[1] - D2.u(2.6)],
              5.2,
              7.2,
              1,
              1,
              0.25,
              rnd,
            ) +
            D2.cue(b, ["burning", "poisoned"]) +
            D2.wisp(b, 1, 2.4, 0.6),
        ),
      ),
    ],
  });
};

/** A 4v4 at game zoom. @param {Rnd} rnd */
const crowd = (rnd) => {
  const blue = /** @type {Pt[]} */ ([
    [40, 150],
    [66, 180],
    [92, 128],
    [60, 100],
  ]);
  const red = /** @type {Pt[]} */ ([
    [160, 96],
    [190, 78],
    [196, 122],
    [222, 150],
  ]);
  const t = red[0] ?? M;
  const adj = [red[1] ?? M, red[2] ?? M];
  const w = red[3] ?? M;
  const mes = blue[2] ?? M;
  const near = blue[3] ?? M;
  return scene({
    Z: 1,
    actors: [
      wear(plain(blue[0] ?? M, C.friend), over(D1.wisp(blue[0] ?? M, 1, 1, 0.3))),
      plain(blue[1] ?? M, C.friend),
      { ...casting(mes, C.friend, 0.7), elite: true },
      { ...plain(near, C.friend), enchanted: true },
      ailing(t, BURN_BLEED, D1),
      ...adj.map((p) => plain(p)),
      wear({ ...plain(w), hexed: true }, over(D1.web(w, { rnd }) + D1.wisp(w, 1, 1, 1.8))),
    ],
    air:
      D1.spread(t, adj, rnd, BURN_BLEED, { k: 0.6 }) +
      D1.handRing(mes, t, rnd) +
      D1.thread(D1.hand(mes, t), D1.head(t)) +
      D1.discharge(near, rnd, 1.25),
  });
};

// ---- the board -----------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 7;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["cast", "the land", "the pay / the same frame", "the end / the other case"];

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
  "Floors: the kit (a spread landing, a webbed foe, a discharge, a Mesmer blinded) on the palest and darkest shipped floors",
  [
    [
      kitOn(prng(201)),
      `heavenly ground ${HEAVENLY.fill}: the beads hold by their plum rims, not their colours (the dust and flake beads are near the floor's value); the web's pink and the adjacent ring read; the discharge's brass is the weak mark and leans on its dust.`,
      HEAVENLY,
    ],
    [
      kitOn(prng(202)),
      `wet sand ${WET_SAND.fill}: the weak floor for brass and for the crippled bead; both keep a plum rim for it. The wisp's smoke is the darkest thing on the panel and reads at once; the web's pink is the family's usual contrast.`,
      WET_SAND,
    ],
    [
      kitOn(prng(203)),
      `Training Ground grass ${TRAIN.fill}: the poisoned bead is nearest the floor and is the one bead that needs its rim; the burning and bleeding beads carry. The night of the wisp reads on green as a hole, which is right for a Blind.`,
      TRAIN,
    ],
    [
      kitOn(prng(204)),
      `the hall ${HALL.fill}, the darkest floor: glass on near-black at its best, and the one floor where the WISP needs its pale lead blob: the smoke trail alone would vanish. The beads are brightest here; the discharge's shards read whole.`,
      HALL,
    ],
  ],
);
{
  const rnd = prng(301);
  extraRow(
    rows.length + 1,
    "Reads apart: three moves between heads at game zoom, four strips at 1.6x, the stack at 2.4x, and a 4v4 at game zoom",
    [
      [
        movesClose(rnd),
        "At 1 px/unit, top to bottom: Epidemic's spread (beads, short threads to the adjacent foes, the ring), Extend Conditions' stretch (glass sheets, longer threads), Fevered Dreams' fever (a pink gain per thread, a pane on the bearer). Beads, sheets, pink: three travellers.",
        STUDY,
      ],
      [
        stripsClose(rnd),
        "At 1.6x, left to right: the DISCHARGE (Mirror, Lyssa's, the Signet's target: shards drop, nothing back); the SPEND (the Signet's Mesmer, its own motes dropping); Air's BREAK (pieces flung, a pane forming); the steals' LIFT with its pay riding back. Only the last pays.",
        STUDY,
      ],
      [
        stackClose(rnd),
        "The stack at 2.4x: the web at the slot with a second pane fanned behind it, two cues at the left flank, the wisp circling the head, brass at the feet, the halo over the bar. Left is conditions, right is hexes, the head is Blind's: three places, nothing shared.",
        STUDY,
      ],
      [
        crowd(rnd),
        "The 4v4 at 1 px/unit: a Mesmer casting Epidemic on a burning, bleeding foe with two adjacent (beads out), a webbed foe who is also blind, a blinded ally, a discharge on an ally's ring (Mirror from off-panel). The ring and the dark heads read at game zoom; the beads need not.",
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
    "#5273 Mesmer board B: the no-attribute skills. The bead, the spread, the gather, the discharge, the spend, the web",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups at 1.6, 2.4 and 3.6, the 4v4 at 1 px/unit. Numbers are the catalog's; floats and cues the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `glass ${ARCANE.glass} rims, the beam · pane ${ARCANE.pane} · plum ${ARCANE.plum} every edge · pink ${PINK} the web, the rings · mote ${ARCANE.mote} the spend · night ${D.NIGHT} the seal`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `beads in body-conditions' cue colours · gold ${GOLD} the elite's rim · brass ${BRASS} the renderer's ring · smoke ${D.SMOKE_EDGE} the wisp's lead · the halo the renderer's`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · cues at the head's left flank · the pane at the slot · adjacent 40 u, in the area 109 u · the web ends toward the hand · nothing rides back`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-arcane-mischief-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
