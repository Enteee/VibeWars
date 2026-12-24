// Study board for #5925: the Paragon's Leadership, board E, the chants and
// the echoes (Anthem of Flame, Defensive Anthem, Anthem of Fury, Aggressive
// Refrain, Blazing Finale, Burning Refrain, Enduring Harmony, Hasty Refrain,
// Soldier's Fury). It sits on board D (`5273-steel-chants-study.mjs`), whose
// held word, pair, double spine and break it takes unchanged; it adds,
// through `steel-echo-vocab.mjs`, the leader's crest on the plate, the echo
// arc (the far word that stays) and the ember at a burned foe's feet. Row 0
// is the family language, rows 1-3 the chants (slice 1), rows 4-9 the echoes
// (slice 2), then the floors, the reads apart, and the stack with reduced
// motion.
//
// The numbers on the board, checked at rank 12 against
// packages/game-core/src/skills/catalog/paragon.ts:
//
//   skill                       cost  cast  recharge  rank 12
//   Anthem of Flame             5e    1 s   10 s      earshot; next attack skill: Burning 4 s; 10 s
//   Defensive Anthem (elite)    15e   2 s   15 s      earshot; block 50%; ends on the bearer's attack skill hit; 8.8 s
//   Anthem of Fury (elite)      5e    1 s   10 s      earshot; next attack skill: +4.4 adrenaline; 10 s
//   Aggressive Refrain          15e   1 s   20 s      self; attack 25% faster, -20 armor, 21 s, renewed
//   Blazing Finale              5e    1 s   8 s       one ally; a word ending on it burns adjacent foes 4 s; 30 s
//   Burning Refrain             10e   1 s   10 s      one ally; its hits on a foe with more Health burn 3 s; 20 s, renewed
//   Enduring Harmony            5e    1 s   10 s      one ally; chants and shouts last 50% longer; 30 s
//   Hasty Refrain               5e    1 s   10 s      one ally, a spirit too; moves 25% faster; 17.6 s, renewed
//   Soldier's Fury (elite)      5e    1 s   5 s       self; under a word: attack 33% faster, +33% adrenaline; -20 armor; 30 s
//
// Output: docs/art/5273-steel-echoes-study.png. Run from the repo root:
// node scripts/assets/5273-steel-echoes-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over.

import {
  C,
  body,
  f,
  panel,
  poly,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { echoOwner, leadOwner, steelEchoVocab } from "./steel-echo-vocab.mjs";

/** @typedef {[number, number]} Pt */

const S = 2;
const PW = 250;
const PH = 220;
const L = steelEchoVocab(S);
const L2 = steelEchoVocab(2.6); // the close-ups
const L1 = steelEchoVocab(1); // game zoom
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, PARAGON, EMBER, dir, add, rot, on } = L;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const FLOAT_INFO = "#dfe7f1";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, band?: boolean,
 *   down?: boolean, bar?: boolean, health?: number, burning?: boolean, fade?: number }} Actor
 */

/** The renderer's Burning cue, a stand-in: four flames on the body's upper rim. @param {Pt} t @param {number} Z */
const flameCue = (t, Z) => {
  const V = steelEchoVocab(Z);
  let s = "";
  [-2.4, -1.8, -1.3, -0.7].forEach((a, i) => {
    const b = on(t, V.u(BODY - 1), a);
    const out = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
    const side = rot(out, Math.PI / 2);
    const h = V.u(4 + (i % 2) * 2);
    s +=
      poly([add(b, side, -V.u(1.6)), add(b, out, h), add(b, side, V.u(1.6))], C.fireLight, 0.95) +
      poly(
        [add(b, side, -V.u(0.7)), add(b, out, h * 0.5), add(b, side, V.u(0.7))],
        C.flameTip,
        0.95,
      );
  });
  return s;
};

/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body (or the renderer's lying pose), the stance band, the marks
 * over it, the bar on top.
 * @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelEchoVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += V.fallen([x, y], o.team);
  else s += body(x, y, Z, o.team, BODY);
  if (o.band && !o.down) s += V.band([x, y]);
  s += o.over ?? "";
  if (o.burning) s += flameCue([x, y], Z);
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.85))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.fade !== undefined) return `<g opacity="${f(o.fade)}">${s}</g>`;
  return s;
};

/** A panel scene: ground art, bodies back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure(a, o.Z ?? S);
  s += o.air ?? "";
  return s;
};

// ---- positions ---------------------------------------------------------------------

const ME = /** @type {Pt} */ ([70, 140]);
const FOE = /** @type {Pt} */ ([190, 108]);
const FACE = dir(ME, FOE);
// A party chant: the singer and two allies in earshot.
const SH = /** @type {Pt} */ ([62, 150]);
const A1 = /** @type {Pt} */ ([176, 186]);
const A2 = /** @type {Pt} */ ([192, 84]);
const SHF = /** @type {Pt} */ ([1, -0.2]);
const RIGHT = /** @type {Pt} */ ([1, 0]);
const MID = /** @type {Pt} */ ([125, 120]);
// A gift: the singer and the ally named.
const N = /** @type {Pt} */ ([188, 92]);
const P = /** @type {Pt} */ ([62, 146]);
const PN = dir(P, N);

// ---- figures -----------------------------------------------------------------------

/**
 * The Warrior at `c` facing `t`, its weapon posed, `mark` over the body.
 * @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose @param {string} mark
 * @param {Partial<Actor>} [more]
 */
const warrior = (c, t, pose, mark, more = {}, V = L) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ...more,
    over: V.weapon(c, t, pose) + mark + (more.over ?? ""),
  });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A friend at `p`, with `mark` over it. @param {Pt} p @param {Partial<Actor>} [more] */
const ally = (p, mark = "", more = {}) =>
  /** @type {Actor} */ ({
    x: p[0],
    y: p[1],
    team: C.friend,
    ...more,
    over: mark + (more.over ?? ""),
  });
/** A friend with no bar, for keys and close-ups. @param {Pt} c @param {string} mark @param {Partial<Actor>} [more] */
const bare = (c, mark, more = {}) => ally(c, mark, { bar: false, ...more });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/** The plain run-out: the mark at the middle of C2's 300 ms fade. @param {string} s */
const fading = (s) => `<g opacity="0.4">${s}</g>`;

/** A small note on a panel, the study's stand-in for a state the client holds. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(x, y, s, 9, C.ink);

/** The renderer's chevrons over each body of the singer's side an event named. @param {Pt[]} ps */
const chevrons = (ps, V = L) => ps.map((p) => V.shoutChevron(p, 0.3)).join("");

/** A plain blow on the foe: the bite and the stamp, no weapon's edge. @param {Pt} c @param {Pt} t */
const blow = (c, t, V = L) => V.stamp(t, c, 1) + V.bite(t, c, 1);

/** The Paragon at `c` facing `t`, `mark` over the body. @param {Pt} c @param {Pt} t @param {string} [mark] @param {Partial<Actor>} [more] */
const paragon = (c, t, mark = "", more = {}, V = L) => warrior(c, t, "rest", mark, more, V);

/** One body alone at the middle, for the worn panels. @param {string} mark @param {string} s @param {Partial<Actor>} [more] */
const alone = (mark, s, more = {}) =>
  scene({ actors: [ally(MID, mark, more)], air: note(18, 206, s) });

/** The chant going out: the renderer's ring and the pair of barks on it. @param {Pt} c @param {Pt} v */
const sing = (c, v, k = 0.45, elite = false, V = L) =>
  V.shoutRing(c, k) + V.pair(c, v, k, { elite });

/** The renderer's cast bar over a body, `t` 0..1. @param {Pt} c @param {number} t */
const castBar = (c, t, Z = S) => {
  const w = 34 * Z,
    y = c[1] - BODY * Z - 18 * Z;
  return (
    `<rect x="${f(c[0] - w / 2)}" y="${f(y)}" width="${f(w)}" height="${f(3 * Z)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(c[0] - w / 2)}" y="${f(y)}" width="${f(w * t)}" height="${f(3 * Z)}" fill="${C.dangerHot}"/>`
  );
};

/** The Paragon singing alone, the word held at cast progress `t`. @param {number} t @param {string} s @param {{ sung?: boolean, elite?: boolean }} o */
const casting = (t, s, o) =>
  scene({
    ground: L.heldWord(MID, RIGHT, t, o),
    actors: [paragon(MID, add(MID, RIGHT, 60))],
    air: castBar(MID, t) + note(18, 206, s),
  });

/** A Leadership chant landing: the pair, and the crest plate on the singer and two hearers. @param {"flame" | "fury" | "guard"} kind */
const landed = (kind, elite = false) =>
  scene({
    ground: sing(SH, SHF, 0.45, elite),
    actors: [
      paragon(SH, add(SH, SHF, 60), L.lead(SH, SHF, kind, { elite })),
      ally(A1, L.lead(A1, dir(A1, SH), kind, { elite })),
      ally(A2, L.lead(A2, RIGHT, kind, { elite })),
    ],
    air: chevrons([SH, A1, A2]),
  });

/** An ally's attack skill spending its chant on the foe, who wears `more`. @param {string} air @param {Partial<Actor>} [more] */
const spend = (air, more = {}) =>
  scene({
    actors: [warrior(ME, FOE, "strike", L.anthemBreak(ME, FACE, 0.35)), foe(FOE, more)],
    air: blow(ME, FOE) + air,
  });

/** A gift landing: C's call to the ally named, no ring, and the echo arc on it. @param {"finale" | "brand" | "harmony" | "haste"} kind @param {string} s */
const given = (kind, s) =>
  scene({
    ground: L.callBark(P, PN, 0.45),
    actors: [paragon(P, N), ally(N, L.echo(N, RIGHT, kind))],
    air: note(18, 206, s),
  });

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  const k = [46, 125, 204].map((x) => /** @type {Pt} */ ([x, 118]));
  const K = steelEchoVocab(7);
  const key = (/** @type {"flame" | "fury" | "guard"} */ kind, /** @type {number} */ x) =>
    K.crest(kind, [x, 42], [0, -1], [1, 0]);
  const e1 = /** @type {Pt} */ ([66, 104]),
    e2 = /** @type {Pt} */ ([184, 104]);
  const w1 = /** @type {Pt} */ ([58, 150]),
    w2 = /** @type {Pt} */ ([186, 76]);
  const fe = /** @type {Pt} */ ([125, 104]);
  rows.push({
    name: "Steel, the leader's word: the crest on D's plate, the far word worn as an echo, and the one ember a Steel board allows",
    beats: [
      scene({
        Z: 2.6,
        actors: [
          bare(k[0] ?? MID, L2.lead(k[0] ?? MID, RIGHT, "fury", { elite: true })),
          bare(k[1] ?? MID, L2.lead(k[1] ?? MID, RIGHT, "flame")),
          bare(k[2] ?? MID, L2.lead(k[2] ?? MID, RIGHT, "guard", { elite: true })),
        ],
        air:
          key("fury", 46) +
          key("flame", 125) +
          key("guard", 204) +
          note(30, 188, "Fury: bare") +
          note(100, 188, "Flame: hot tip") +
          note(170, 188, "Defensive: walled"),
      }),
      scene({
        Z: 2.6,
        actors: [bare(e1, L2.echo(e1, RIGHT, "brand")), bare(e2, L2.echo(e2, RIGHT, "rhythm"))],
        air: note(28, 170, "a gift: closed") + note(140, 170, "a rhythm: cut open"),
      }),
      scene({
        ground: sing(w1, RIGHT, 0.45),
        actors: [
          paragon(w1, add(w1, RIGHT, 60), "", { bar: false }),
          bare(w2, L.echo(w2, RIGHT, "harmony")),
        ],
        air: note(150, 40, "the far word, worn") + note(18, 206, "the pair: near and far"),
      }),
      scene({
        Z: 2.6,
        ground: L2.ember(fe, 0.3),
        actors: [bare(fe, "", { burning: true })],
        air: note(18, 206, "a foe set alight: the ember, then the cue"),
      }),
    ],
    captions: [
      "The crest, 2.6x: Leadership's shape on D's plate, where Command cuts its strike. The Paragon's spearhead, a filled iron diamond over the double spine: bare for Anthem of Fury, hot-tipped for Anthem of Flame, between two posts for Defensive Anthem.",
      "The echo arc, 2.6x: D's far word, worn. The same gold-spined steel arc astern on the spear side, off the rim, the mirror of the refrain's edge. Closed for a gift on an ally; cut open on the singer for a rhythm, who gives up armor for it. D's pulse runs along it on a renewal.",
      "Why an arc: a chant is two words, near and far, and the far one is the one that stays. An echo is a word kept on the body after the singing. It is held where the pair went out, outside the rim, so a body wears a plate and an echo both.",
      "The ember: the one Fire bit on a Steel board. A hot dot just below a burned foe's feet, 8 u clear of the body, 300 ms, set by Blazing Finale or Burning Refrain. The flames on the body are the renderer's Burning cue. Never a Fire impact, never on the singer.",
    ],
  });
}

// 1 Anthem of Flame -----------------------------------------------------------------
rows.push({
  name: "Anthem of Flame (5e, 1 s cast, 10 s): each earshot ally's next attack skill also causes Burning, 4 s; 10 s to use it",
  beats: [
    casting(0.55, "casting, 0.55 of 1 s", { sung: true }),
    landed("flame"),
    spend(note(18, 206, "the next attack skill: spent, the foe alight"), { burning: true }),
    scene({
      actors: [
        warrior(ME, FOE, "strike", L.anthemBreak(ME, FACE, 0.35)),
        foe(FOE, { health: 0.8 }),
      ],
      air: note(18, 206, "a bow: spent at the release, alight at the hit"),
    }),
  ],
  captions: [
    "D's held word, sung: two arcs, the second over the last third. Leadership's chants cast like Command's; nothing on the cast says which line.",
    "The song lands as the cast ends: the ring, the pair, a chevron and the flame crest on every ally in earshot, the Paragon too. The hot tip is the only fire on the plate.",
    "Each bearer spends its own: D's break on the attacker, and the renderer's Burning cue on the foe. No ember: the fire rides inside the ally's blow, like Weariness in D, not a word ending. A plain attack spends nothing.",
    "A ranged attack skill spends the anthem at the release, before the shot lands: the break plays then, the Burning lands with the arrow. Both are in the ally's own messages. Not used: the 300 ms fade at 10 s.",
  ],
});

// 2 Defensive Anthem ----------------------------------------------------------------
rows.push({
  name: "Defensive Anthem (elite, 15e, 2 s cast, 15 s): earshot allies block 50%, 8.8 s; it ends on a member when their attack skill hits",
  beats: [
    casting(0.9, "casting, 1.8 of 2 s", { sung: true, elite: true }),
    landed("guard", true),
    scene({
      actors: [warrior(ME, FOE, "rest", L.lead(ME, FACE, "guard", { elite: true })), foe(FOE)],
      air: float(ME, "block") + note(18, 206, "a blow turned: the plate stays"),
    }),
    spend(note(18, 206, "the bearer's own attack skill hits: the end")),
  ],
  captions: [
    "The longest Leadership cast: both arcs grow with the bar, the elite hairline on the near arc. Interrupted, both go at once and no bark leaves.",
    "The landing with the elite hairline on the pair and the plate's inner edge, and the walled crest: the spearhead between two posts. Against L's guard plates (an open bracket) it is a solid head with a post each side.",
    "The block is the renderer's: the float and the sound. The plate neither flares nor changes; it is not a stance, and the status icon stays. Half the blows get through and the plate stays for those too.",
    "The one anthem with no next-attack rider ends on the bearer's own attack skill hitting. That end rides the attack's own message, so D's break plays as for the others. Ending early is the price of the swing.",
  ],
});

// 3 Anthem of Fury ------------------------------------------------------------------
rows.push({
  name: "Anthem of Fury (elite, 5e, 1 s cast, 10 s): each earshot party member gains 4.4 adrenaline on their next attack skill; 10 s",
  beats: [
    casting(0.75, "casting, 0.75 of 1 s", { sung: true, elite: true }),
    landed("fury", true),
    spend(note(18, 206, "spent: the break; the adrenaline is unseen")),
    alone(fading(L.lead(MID, RIGHT, "fury", { elite: true })), "10 s with no attack skill"),
  ],
  captions: [
    "As Defensive Anthem: the hairline on the near arc from the start. A 1 s cast, so the second arc stands only over the last third of a second.",
    "The same landing; the bare spearhead, nothing on it: the hardest-hitting of the three, the one that pays in adrenaline. Three plates, three states, one body each.",
    "The spend is its own message, under the chant's id with the bearer as the source, as Anthem of Guidance's in D: the break keys on that id, never on the attack's. Nothing else is drawn: adrenaline is on no other player's wire.",
    "Not used: the fade. The energy the Paragon gets back for every ally hit, Leadership's own rule, is the caster's number and is left to the bar.",
  ],
});

// 4 Aggressive Refrain --------------------------------------------------------------
rows.push({
  name: "Aggressive Refrain (echo, 15e, 1 s cast, 20 s): you attack 25% faster, -20 armor, 21 s; renewed each time a chant or shout ends on you",
  beats: [
    casting(1, "one arc: a word to yourself", {}),
    alone(L.echo(MID, RIGHT, "rhythm"), "no bark: nobody else is named"),
    scene({
      actors: [
        warrior(
          ME,
          FOE,
          "strike",
          L.anthemBreak(ME, FACE, 0.35) + L.echo(ME, FACE, "rhythm", { pulse: 0.5 }),
        ),
        foe(FOE),
      ],
      air: blow(ME, FOE) + note(18, 206, "an anthem spent on you: the rhythm renewed"),
    }),
    alone(fading(L.echo(MID, RIGHT, "rhythm")), "21 s with no word ending"),
  ],
  captions: [
    "The held word with no second arc: an echo is not a chant. It is one word, and this one is said to the singer alone.",
    "Nothing goes out: no ring, no bark, as Can't Touch This! in C, because no other body is reached. The open arc appears astern on the spear side: the far word kept, with its steel cut through. The gold runs on across the cut: faster, and exposed.",
    "The pay: any chant or shout ending on the bearer, spent or run out, renews the 21 s, and a bright run goes along the spine, 300 ms. D's refrain pulse, on E's mark. The faster swing is the swing's own; -20 armor is inside the damage.",
    "Left alone, the fade. The open arc stands apart from the plate and from the refrain's edge, so a Paragon wears all three at once (row 12).",
  ],
});

// 5 Blazing Finale ------------------------------------------------------------------
{
  const B = /** @type {Pt} */ ([125, 134]);
  const F1 = /** @type {Pt} */ ([54, 104]),
    F2 = /** @type {Pt} */ ([196, 104]);
  rows.push({
    name: "Blazing Finale (echo, 5e, 1 s cast, 8 s): whenever a chant or shout ends on one ally, foes adjacent to it Burn 4 s; 30 s, not renewed",
    beats: [
      casting(1, "one arc: said to one ally", {}),
      given("finale", "the arc with two embers, laid"),
      scene({
        ground: L.embers([F1, F2], 0.3),
        actors: [
          ally(B, L.anthemBreak(B, dir(B, F1), 0.35) + L.echo(B, dir(B, F1), "finale")),
          foe(F1, { burning: true }),
          foe(F2, { burning: true }),
        ],
        air: note(18, 206, "a word ends on the bearer: both foes alight"),
      }),
      scene({
        actors: [ally(B, L.anthemBreak(B, RIGHT, 0.35) + L.echo(B, RIGHT, "finale"))],
        air: note(18, 206, "no foe adjacent: no message, nothing drawn"),
      }),
    ],
    captions: [
      "As every gift: one held arc, C's call turned to the ally named, no ring. Blazing Finale is the one echo that fires instead of renewing, so its arc is laid with an ember at each end: the pyre set, waiting.",
      "Worn, the closed arc on the ally, two embers. It is not a rhythm: the bearer gives up nothing, so the steel is whole. 30 s and no renewal; a second cast moves the end and pulses once (gap 2's rule).",
      "The fire beat: each time a chant or shout ends on the bearer, every adjacent foe gets the Burning cue, and an ember on the ground just below its feet, 300 ms. The embers ring the bearer because the foes do. The arc itself does not flash; the call is the cast's only.",
      "With no foe adjacent nothing is sent, so nothing is drawn: the fire happened to nobody. The one message names the Paragon who cast the finale and the foes it burned, not the bearer, so the beat is at the foes (gap 3).",
    ],
  });
}

// 6 Burning Refrain -----------------------------------------------------------------
rows.push({
  name: "Burning Refrain (echo, 10e, 1 s cast, 10 s): one ally's hits on a foe with more Health set it on fire 3 s; 20 s, renewed",
  beats: [
    casting(1, "one arc: said to one ally", {}),
    given("brand", "the arc with one ember, at the tip"),
    scene({
      ground: L.ember(FOE, 0.3),
      actors: [
        warrior(ME, FOE, "strike", L.echo(ME, FACE, "brand")),
        foe(FOE, { health: 1, burning: true }),
      ],
      air: blow(ME, FOE) + note(18, 206, "a hit on a foe with more Health: alight"),
    }),
    scene({
      actors: [warrior(ME, FOE, "strike", L.echo(ME, FACE, "brand")), foe(FOE, { health: 0.4 })],
      air: blow(ME, FOE) + note(18, 206, "a foe with less Health: the plain blow"),
    }),
  ],
  captions: [
    "The held arc, the call. The brand is a gift with a renewal, like Hasty Refrain, and a fire, like the finale: one ember, at the arc's leading tip, where the blow goes.",
    "Worn, the closed arc with its one ember. Any hit counts, a plain swing too, not only attack skills. 20 s, renewed on any word ending on the bearer, with D's pulse.",
    "The fire beat on a hit: the Burning cue on the foe and the ember just below its feet, 300 ms; no call. It comes in a message of its own under the refrain's id with the ally as source, after the blow's, so the ember follows the bite by a frame.",
    "The test is the server's: a foe with less Health than the bearer takes the plain blow and no fire. Nothing on the arc says which foes qualify; the player reads the bars.",
  ],
});

// 7 Enduring Harmony ----------------------------------------------------------------
rows.push({
  name: "Enduring Harmony (echo, 5e, 1 s cast, 10 s): chants and shouts last 50% longer on one ally; 30 s, not renewed",
  beats: [
    casting(1, "one arc: said to one ally", {}),
    given("harmony", "the long arc: the words held longer"),
    scene({
      ground: sing(SH, SHF, 0.45),
      actors: [
        paragon(SH, add(SH, SHF, 60), L.lead(SH, SHF, "flame")),
        ally(A1, L.lead(A1, dir(A1, SH), "flame") + L.echo(A1, dir(A1, SH), "harmony")),
        ally(A2, L.lead(A2, RIGHT, "flame")),
      ],
      air: chevrons([SH, A1, A2]) + note(18, 18, "one anthem: 10 s on two, 15 s on the bearer"),
    }),
    alone(fading(L.echo(MID, RIGHT, "harmony")), "30 s: the fade"),
  ],
  captions: [
    "The held arc, the call, as every gift. Enduring Harmony is the echo on which nothing ever happens: no renewal, no fire, no spend.",
    "So its mark is the quietest: the closed arc at one and a half times the span, nothing on it. Longer words, a longer arc. It is the one echo told from the others by its size alone.",
    "What it does shows elsewhere: an anthem landing on the bearer lasts 15 s instead of 10 s, which only the status icon's timer tells. The plate is the same plate. No tell is added for the longer word.",
    "At 30 s, the fade. A recast on the same ally moves the end forward and pulses once, as any echo does; that is the only time the long arc lights.",
  ],
});

// 8 Hasty Refrain -------------------------------------------------------------------
rows.push({
  name: "Hasty Refrain (echo, 5e, 1 s cast, 10 s): one ally moves 25% faster, 17.6 s; renewed each time a chant or shout ends on it. A spirit may wear it",
  beats: [
    casting(1, "one arc: said to one ally", {}),
    given("haste", "the arc, plain while the body stands"),
    scene({
      actors: [
        ally(ME, L.echo(ME, FACE, "haste", { moving: true, pulse: 0.5 })),
        ally(add(ME, FACE, 24), "", { fade: 0.3, bar: false }),
      ],
      air: note(18, 206, "moving: the outer edge lit; a word ends: the run"),
    }),
    alone(fading(L.echo(MID, RIGHT, "haste")), "17.6 s with no word ending"),
  ],
  captions: [
    "The held arc, the call. Hasty Refrain is Make Haste! sung on: a gift that keeps renewing while the Paragon keeps talking.",
    "Worn still, the closed arc with nothing on it: a plain gift. A spirit can wear it, the one echo that may; the arc sits off the rim at the same place, as the spirit has no facing to speak of.",
    "Moving lights the arc's outer edge spark-white, exactly Make Haste!'s rule on its plate, off `moving` on the frame; standing still, it goes plain. A renewal's run along the spine comes on top. Both at once here.",
    "Left alone, the fade. The speed itself is the body's. Hasty Refrain and Make Haste! on one body are the lit arc astern and the lit plate in front: two marks, two places.",
  ],
});

// 9 Soldier's Fury ------------------------------------------------------------------
rows.push({
  name: "Soldier's Fury (elite echo, 5e, 1 s cast, 5 s): under a chant or shout you attack 33% faster and gain 33% more adrenaline; -20 armor; 30 s, not renewed",
  beats: [
    casting(1, "one arc, the hairline on it", { elite: true }),
    alone(
      L.echo(MID, RIGHT, "rhythm", { elite: true, dim: true }),
      "worn with no word on you: dim",
    ),
    scene({
      ground: sing(SH, SHF, 0.45),
      actors: [
        paragon(
          SH,
          add(SH, SHF, 60),
          L.lead(SH, SHF, "fury", { elite: true }) +
            L.echo(SH, SHF, "rhythm", { elite: true, lit: true }),
        ),
        ally(A1, L.lead(A1, dir(A1, SH), "fury", { elite: true })),
        ally(A2, L.lead(A2, RIGHT, "fury", { elite: true })),
      ],
      air: chevrons([SH, A1, A2]) + note(18, 206, "an anthem on the bearer: lit"),
    }),
    alone(
      L.anthemBreak(MID, RIGHT, 0.35) + L.echo(MID, RIGHT, "rhythm", { elite: true, dim: true }),
      "the word spent: dim again, no run",
    ),
  ],
  captions: [
    "The held arc with the elite hairline. The second self echo: a rhythm, so the same open arc as Aggressive Refrain, with the hairline outside it.",
    "Worn with no chant or shout on the bearer the arc is dim, at half: the fury is there and not working. The client knows, since the bearer's own statuses are in the snapshot and each has a category.",
    "A chant or shout on the bearer lights the spine the whole length, held, as long as any such word is worn. That is a state, not a beat: it comes from `worn`, as Soldier's Defense's guard does in J.",
    "The word ends, the arc dims. Soldier's Fury is not renewed, so no run plays with the break. -20 armor whether lit or dim: the cut in the steel is there in both states.",
  ],
});

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 3;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the cast",
  "the word lands",
  "the spend, the renewal or the fire",
  "the end, or the case left",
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

/** The kit on a floor: a singer with the pair, the crest plate, the break, the two arcs, an ember at a foe's feet. */
const kitOn = () => {
  const p = /** @type {Pt} */ ([52, 66]),
    q = /** @type {Pt} */ ([190, 60]),
    a = /** @type {Pt} */ ([44, 172]),
    b = /** @type {Pt} */ ([120, 172]),
    c = /** @type {Pt} */ ([196, 172]);
  return scene({
    ground: sing(p, RIGHT, 0.45, true) + L.ember(q, 0.3),
    actors: [
      paragon(p, add(p, RIGHT, 60), L.lead(p, RIGHT, "fury", { elite: true }), { bar: false }),
      foe(q, { bar: false, burning: true }),
      bare(a, L.lead(a, RIGHT, "flame") + L.echo(a, RIGHT, "finale")),
      bare(b, L.anthemBreak(b, RIGHT, 0.35) + L.echo(b, RIGHT, "rhythm", { pulse: 0.5 })),
      bare(c, L.lead(c, RIGHT, "guard", { elite: true }) + L.echo(c, RIGHT, "harmony")),
    ],
  });
};

extraRow(
  rows.length,
  "Floors: the kit (the pair, the three crests, the break, the closed and the open arc, a renewal, an ember) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: the ember is the risk, orange on cream; its hot core holds it. The far bark keeps D's 0.6 floor. The arcs' iron outline carries them as the edge's does.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the ember and the sand are near in hue; the hot core and the glow's two steps keep it a thing on the ground, not a stain. The crests read by their iron.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the ember is the brightest thing on the ground for its 300 ms, as a fire beat should be. The two arcs are grey on green, as the edge is.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the ember carries its own light. The gold line on the arc is what reads at a glance; the open cut shows as a break in the steel either side of it.`,
      HALL,
    ],
  ],
);

{
  const v = /** @type {Pt} */ ([0.94, -0.34]);
  const label = (/** @type {Pt} */ c, /** @type {string} */ s) =>
    text(c[0] - s.length * 2.5, c[1] + 30, s, 9, C.ink);
  const cell = (/** @type {number} */ i) =>
    /** @type {Pt} */ ([42 + (i % 3) * 82, 44 + Math.floor(i / 3) * 68]);
  const grid = /** @type {Array<[string, string]>} */ ([
    ["C strike", L1.command(cell(0), v, "strike")],
    ["D anthem", L1.anthem(cell(0), v)],
    ["E fury", L1.lead(cell(0), v, "fury")],
    ["E flame", L1.lead(cell(0), v, "flame")],
    ["E guard", L1.lead(cell(0), v, "guard")],
    ["L guard", L1.command(cell(0), v, "guard")],
    ["gift arc", L1.echo(cell(0), v, "brand")],
    ["rhythm arc", L1.echo(cell(0), v, "rhythm")],
    ["D edge", L1.refrain(cell(0), v)],
  ]);
  const marks = scene({
    Z: 1,
    actors: grid.map((_, i) => bare(cell(i), "")),
    air: grid
      .map(([s, m], i) => {
        const c = cell(i);
        const dx = c[0] - cell(0)[0],
          dy = c[1] - cell(0)[1];
        return `<g transform="translate(${f(dx)} ${f(dy)})">${m}</g>` + label(c, s);
      })
      .join(""),
  });
  const g1 = /** @type {Pt} */ ([48, 110]),
    g2 = /** @type {Pt} */ ([125, 110]),
    g3 = /** @type {Pt} */ ([202, 110]);
  const sides = scene({
    actors: [
      bare(g1, L.guardMark(g1, "slant"), { band: true }),
      bare(g2, L.refrain(g2, v) + L.echo(g2, v, "brand")),
      bare(
        g3,
        L.lead(g3, v, "guard", { elite: true }) + L.refrain(g3, v) + L.echo(g3, v, "rhythm"),
      ),
    ],
    air: note(26, 170, "J guard") + note(90, 170, "edge + arc") + note(170, 170, "all three"),
  });
  const fx = /** @type {Pt} */ ([48, 96]),
    fy = /** @type {Pt} */ ([125, 96]),
    fz = /** @type {Pt} */ ([202, 96]);
  const fires = scene({
    ground: L.ember(fx, 0.3) + L.ember(fy, 0.3),
    actors: [
      foe(fx, { burning: true, bar: false }),
      foe(fy, { bar: false }),
      foe(fz, { burning: true, bar: false }),
    ],
    air: note(14, 170, "ember + cue") + note(96, 170, "ember alone") + note(176, 170, "cue alone"),
  });
  const k1 = /** @type {Pt} */ ([66, 104]),
    k2 = /** @type {Pt} */ ([184, 104]);
  const kept = scene({
    Z: 2.6,
    actors: [bare(k1, L2.sungPlate(k1, v)), bare(k2, L2.echo(k2, v, "harmony"))],
    air: note(20, 170, "the plate, bare") + note(144, 170, "the arc, bare"),
  });

  extraRow(
    rows.length + 1,
    "Reads apart: the crest against C, D and L (game zoom, 1 px/unit), the arcs against the edge and J's guard, the ember against the cue, what Motivation keeps",
    [
      [
        marks,
        "At 1 px/unit the crest is a dark fleck on the gold as C's strike is; bare, hot or walled is under a pixel and the icon names the chant. The gift arc and the open arc read as one grey arc astern; the edge as a blade on the other side.",
        STUDY,
      ],
      [
        sides,
        "J's guard is three marks round the band; the edge one blade on the shield side; the arc one arc on the spear side. A Paragon wearing Defensive Anthem, Bladeturn Refrain and Aggressive Refrain shows three marks in three places, never two in one.",
        STUDY,
      ],
      [
        fires,
        "The ember is a dot on the ground for 300 ms and the cue is flames on the body for the burn's length. A Steel board gets the dot only when a word or a refrain lit the fire; the Elementalist's fire pools, licks and bursts are never borrowed.",
        STUDY,
      ],
      [
        kept,
        "Kept for Motivation (G, H): D's bare plate for its chants and the bare arc for its echoes. The crest, the open cut and the embers are Leadership's. G and H bring their own shape to the plate and their own mark onto the arc.",
        STUDY,
      ],
    ],
  );

  // The stack and reduced motion ---------------------------------------------------------
  const big = /** @type {Pt} */ ([125, 104]);
  const words = ["anthem-of-fury", "anthem-of-guidance", "go-for-the-eyes", "watch-yourself"];
  const owner = leadOwner(words);
  if (owner !== "anthem-of-fury")
    throw new Error(`the stack panel draws Anthem of Fury, not ${String(owner)}`);
  const echoes = ["soldiers-fury", "aggressive-refrain", "hasty-refrain"];
  const echoed = echoOwner(echoes);
  if (echoed !== "aggressive-refrain")
    throw new Error(`the stack panel draws Aggressive Refrain, not ${String(echoed)}`);
  const team = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2;
    return /** @type {Pt} */ (
      i === 7 ? [125, 112] : [125 + Math.cos(a) * 82, 112 + Math.sin(a) * 66]
    );
  });
  const self = team[7] ?? ME;
  const turns = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return {
      c: /** @type {Pt} */ ([36 + (i % 4) * 60, i < 4 ? 66 : 160]),
      v: /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]),
    };
  });
  extraRow(
    rows.length + 2,
    "The stack: three words and three echoes on one body, a team of eight, eight facings; reduced motion",
    [
      [
        scene({
          Z: 2.6,
          actors: [
            bare(
              big,
              L2.stitches(big, v, 2) +
                L2.pennant(big, v) +
                L2.lead(big, v, "fury", { elite: true }) +
                L2.refrain(big, v) +
                L2.echo(big, v, "rhythm"),
            ),
          ],
          air: note(12, 206, "four words: one plate; three echoes: one arc"),
        }),
        "One plate a body, the first worn id sorted over the Warrior's, C's, D's and E's words: Anthem of Fury here over Guidance, Go for the Eyes! and Watch Yourself!. One arc a body the same way: Aggressive Refrain over Hasty Refrain and Soldier's Fury.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          ground: sing(self, v, 0.45, false, L1),
          actors: team.map((p, i) =>
            bare(
              p,
              L1.lead(p, v, "flame") +
                (i === 2 || i === 7 ? L1.echo(p, v, i === 7 ? "rhythm" : "finale") : "") +
                (i === 4 ? L1.refrain(p, v) : ""),
            ),
          ),
          air: chevrons(team, L1),
        }),
        "Anthem of Flame over a team of eight, game zoom: one ring, one pair, eight chevrons, eight plates, two arcs, one edge. Under A's MAX_SHOUT_MARKS nothing here is per hit: the pair is painted once, the embers only when a fire is set.",
        STUDY,
      ],
      [
        scene({
          Z: 1,
          actors: turns.map(({ c, v: w }) =>
            bare(
              c,
              L1.weapon(c, add(c, w, 40), "rest") +
                L1.lead(c, w, "guard") +
                L1.refrain(c, w) +
                L1.echo(c, w, "brand"),
            ),
          ),
          air: note(18, 206, "eight facings, game zoom"),
        }),
        "The three places turn with the body: the plate in L's free run past the front, the edge astern on the shield side, the arc astern on the spear side, both slid off the top so the health bar stays clear. They never meet.",
        STUDY,
      ],
      [
        scene({
          ground: sing(SH, SHF, 0.5) + L.ember(A2, 0.15),
          actors: [
            paragon(SH, add(SH, SHF, 60), L.lead(SH, SHF, "flame")),
            ally(
              A1,
              L.lead(A1, dir(A1, SH), "flame") + L.echo(A1, dir(A1, SH), "brand", { lit: true }),
            ),
            foe(A2, { burning: true }),
          ],
          air: note(18, 18, "held"),
        }),
        "Reduced motion: the held word stands at full size through the cast; the pair is held at half earshot on the still ring, 0.5 s. A renewal lights the whole arc, still, 300 ms. The ember stands at its first size, still, 300 ms. A break is the plain fade.",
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
    "#5273 Paragon slice, Leadership board E: the chants and the echoes. The crest on D's plate, and the far word worn as an echo",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice 1: rows 1-3 (the chants); slice 2: rows 4-9 (the echoes). Rank 12. Ring, chevrons, bar, Burning cue: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} (the plate, the crest, the arc) · spark ${STEEL.spark} (the renewal, the lit arc) · elite ${STEEL.eliteGold} (the three elites) · Paragon gold ${PARAGON.gold} (every spine)`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `ember ${EMBER.glow} with core ${EMBER.core}, the lib's §1 fire pair (the finale, the brand) · shout ${L.SHOUT} is the renderer's ring and chevron · floats, the Burning cue, icons: existing looks · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · crest in L's glyph scale · echo arc at r+4.8, 2.2 rad off the facing on the spear side, half-span 0.34 rad (Harmony 0.51) · ember r 2.6 u growing to 4.2 u, 300 ms`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-echoes-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
