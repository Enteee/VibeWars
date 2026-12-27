// Holy remnant study board for #5273 (#6104): the nineteen Monk skills no
// Holy board took: the cleanses, the signets, the three maintained bonds,
// the three resurrections and the seven Smiting skills slice 1 deferred.
// The board sets no new language: each skill borrows the light of the Holy
// board whose work it does, and the board proves the borrowing against the
// fields a frame really carries. Row 0 is the borrowed language; rows 1 to
// 14 the skills; row 15 the stack; row 16 what reads apart; row 17 game
// zoom, reduced motion and the edge cases; row 18 four floors.
//
//   node scripts/assets/5273-holy-remnant-study.mjs
//
// writes docs/art/5273-holy-remnant-study.png. 1.4 px per unit (bodies of
// radius 14 u), close-ups at 2.4x and 1.9x, game zoom at 1 px per unit.
// Every mark is `holy-remnant-vocab.mjs` over the vow chain.

import {
  C,
  body,
  disc,
  f,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { holyRemnantVocab } from "./holy-remnant-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */
/** @typedef {ReturnType<typeof holyRemnantVocab>} Vocab */

const S = 1.4;
const PW = 250;
const PH = 220;
const K = holyRemnantVocab(S);
const K2 = holyRemnantVocab(2.4); // the close-ups
const K19 = holyRemnantVocab(1.9); // the stack
const K1 = holyRemnantVocab(1); // game zoom

const { BODY, TAU, TRAIN, HALL, SNOW, HEAVENLY, HOLY, TONE, R, castGlow } = K;

const BRASS = TONE.brass;
const VIOLET = TONE.violet;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST_FILL = "#59c2ff";
const GOLD = "#ffd76a";
const FLOAT_HEAL = "#7ee787";
const FLOAT_DAMAGE = "#ff7b72";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
const rnd = prng(6104);

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, S: number, team: string, under?: string, over?: string,
 *   enchanted?: boolean, hexed?: boolean, bar?: boolean, cast?: number, health?: number, elite?: boolean,
 *   down?: boolean, flat?: string, real?: boolean, fade?: number }} Figure
 */

/** The ground a figure really has (`paintFigureGround`): no disc, a half-black shadow to the lower right. */
const realShadow = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ Z) => {
  const r = BODY * Z;
  const pts = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return `${f(x + r * (0.24 + 0.95 * Math.cos(a)))},${f(y + r * (0.21 + 0.7 * Math.sin(a)))}`;
  });
  return `<polygon points="${pts.join(" ")}" fill="#000000" fill-opacity="0.5"/>`;
};
/** The sprite stand-in, 0.9 r wide, on the body point, with the team ring. */
const realSprite = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ Z,
  /** @type {string} */ team,
) => {
  const r = BODY * Z;
  const w = 0.9 * r,
    top = y - 2 * r,
    bot = y + 0.35 * r;
  return (
    `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(bot - top)}" rx="${f(w / 2)}" fill="#3b3f47" stroke="#08080a" stroke-width="${f(Z)}"/>` +
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 1.5 * Z)}" fill="none" stroke="${team}" stroke-width="${f(2 * Z)}"/>`
  );
};
/** A corpse at any zoom: the fallen ellipse in corpse grey, the team ring dimmed. @param {Pt} d @param {string} team @param {number} Z */
const fallenAt = (d, team, Z) =>
  `<ellipse cx="${f(d[0])}" cy="${f(d[1] + 6 * Z)}" rx="${f(BODY * Z * 1.25)}" ry="${f(BODY * Z * 0.55)}" fill="#3a3a3a" fill-opacity="0.95" stroke="${team}" stroke-opacity="0.45" stroke-width="${f(2 * Z)}"/>`;

/**
 * Everything a body wears at `S` px/unit, in draw order: feet marks under
 * it, the body (or a fallen one, or a flat drawing), over-body marks, then
 * ring, bar, halo and cast bar on top. @param {Figure} o
 */
const figure = (o) => {
  const { x, y } = o;
  const Z = o.S;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += fallenAt([x, y], o.team, Z) + (o.over ?? "");
  else if (o.flat !== undefined) s += o.flat + (o.over ?? "");
  else {
    if (o.real) s += realShadow(x, y, Z) + realSprite(x, y, Z, o.team);
    else s += body(x, y, Z, o.team, BODY);
    s += o.over ?? "";
    if (o.enchanted)
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 3.25 * Z)}" fill="none" stroke="${BRASS}" stroke-width="${f(1.5 * Z)}"/>`;
    if (o.elite)
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 5 * Z)}" fill="none" stroke="${GOLD}" stroke-width="${f(1.2 * Z)}" stroke-opacity="0.7"/>`;
  }
  if (!o.down && (o.bar ?? true)) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.8))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.hexed && !o.down) {
    const cy = y - r - 13 * Z - 0.3 * r,
      pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + TAU / 12;
      pts.push([x + Math.cos(a) * r, cy + Math.sin(a) * 0.3 * r]);
    }
    s += `<polyline points="${pts
      .slice(0, 5)
      .map((p) => `${f(p[0])},${f(p[1])}`)
      .join(
        " ",
      )}" fill="none" stroke="${VIOLET}" stroke-width="${f(2 * Z)}" stroke-opacity="0.9" stroke-linecap="round"/>`;
  }
  if (o.cast !== undefined && !o.down) {
    const top = y - r - 19 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * o.cast)}" height="${f(h)}" fill="${CAST_FILL}"/>`;
  }
  if (o.fade !== undefined) return `<g opacity="${f(o.fade)}">${s}</g>`;
  return s;
};

/** @typedef {Omit<Figure, "S">} Actor */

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
/** Air art as a Mark on the body, so it sorts with it. @param {string} over @param {string} [under] */
const mark = (over, under = "") => /** @type {Mark} */ ({ under, over });

/** A friendly body at `b` with `health` wearing `marks`. @param {Pt} b @param {number} health @param {Mark[]} marks */
const ally = (b, health, ...marks) => wear({ x: b[0], y: b[1], team: C.friend, health }, ...marks);
/** An enchanted friendly body. @param {Pt} b @param {number} health @param {Mark[]} marks */
const ench = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, enchanted: true }, ...marks);
/** A hexed friendly body, enchanted or not. @param {Pt} b @param {number} health @param {boolean} enchanted @param {Mark[]} marks */
const hexed = (b, health, enchanted, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.friend, health, hexed: true, enchanted }, ...marks);
/** A foe wearing marks. @param {Pt} b @param {number} health @param {Mark[]} marks */
const foe = (b, health, ...marks) => wear({ x: b[0], y: b[1], team: C.foe, health }, ...marks);
/** A hexed foe (the renderer's violet arc over the bar). @param {Pt} b @param {number} health @param {Mark[]} marks */
const hexedFoe = (b, health, ...marks) =>
  wear({ x: b[0], y: b[1], team: C.foe, health, hexed: true }, ...marks);
/** The Monk mid-cast, glow on the hand toward `t`. @param {Pt} b @param {Pt} t @param {{ k?: number, elite?: boolean, signet?: boolean, health?: number, Z?: number }} [o] */
const monk = (b, t, o = {}) => {
  const k = o.k ?? 0.6;
  const KZ = (o.Z ?? S) === S ? K : holyRemnantVocab(o.Z ?? S);
  return /** @type {Actor} */ ({
    x: b[0],
    y: b[1],
    team: C.friend,
    cast: k,
    health: o.health ?? 0.9,
    elite: o.elite ?? false,
    over: o.signet ? KZ.sign(b, t, k) : KZ.castGlow(b, t, rnd),
  });
};
/** The Monk after the cast, no glow. @param {Pt} b @param {Mark[]} marks */
const monkIdle = (b, ...marks) =>
  wear(/** @type {Actor} */ ({ x: b[0], y: b[1], team: C.friend, health: 0.9 }), ...marks);
/** A corpse at `d`, with marks. @param {Pt} d @param {Mark[]} marks */
const corpse = (d, ...marks) =>
  wear(
    /** @type {Actor} */ ({ x: d[0], y: d[1], team: C.friend, down: true, bar: false }),
    ...marks,
  );
/**
 * The shipped vigil (`VIGIL_CAST`, `holy-party.ts:913`) on the Monk at `b`:
 * the cast frame has no target, so the motes fall from the Monk's hand onto
 * the floor at its hand reach (`vigilAt`, `:867`) and the pool gathers there.
 * The corpse wears nothing until the rise. @param {Pt} b @param {number} k
 */
const castVigil = (b, k, Z = S) => {
  const KZ = Z === S ? K : holyRemnantVocab(Z);
  const h = KZ.hand(b);
  return mark(KZ.vigil([h[0], b[1] - 6 * Z], k, rnd, h));
};
/** The rise at `d`, `k` 0..1 up, past 1 fading, as an actor drawn flat. @param {Pt} d @param {number} k @param {number} health @param {Mark[]} marks */
const rising = (d, k, health, ...marks) =>
  wear(
    /** @type {Actor} */ ({
      x: d[0],
      y: d[1],
      team: C.friend,
      health,
      bar: k >= 1,
      flat: K.rise(d, C.friend, k, rnd, 14),
    }),
    ...marks,
  );
/** A hit on a body: the renderer's generic strike, a white pin and a short ring. @param {Pt} b */
const hit = (b, Z = S) =>
  disc(b[0], b[1] - BODY * Z * 0.2, 3 * Z, "#ffffff", 0.9) +
  (Z === S ? K : holyRemnantVocab(Z)).shockRing(b, 12, 0.5);
/** The renderer's number over a head, as a Mark. @param {Pt} b @param {string} s */
const num = (b, s, fill = "#ffffff") => mark(K.figureText(b, s, fill));
/** A blow from `a` landing on `b`: the guard board's line. @param {Pt} a @param {Pt} b */
const blow = (a, b, Z = S) => (Z === S ? K : holyRemnantVocab(Z)).blowLine(a, b);
/** The renderer's violet hex pane in the slot, as a Mark. @param {Pt} b */
const paned = (b, n = 1, Z = S) => mark((Z === S ? K : holyRemnantVocab(Z)).paneLift(b, n, 0));

/** The dashed r+8 of a body and its bar band, #5652's `overBand`, boxed in red. @param {Pt} c */
const bands = (c, Z = S) => {
  const v = (/** @type {number} */ n) => n * Z;
  const lineY = c[1] - v(BODY + 8);
  const x0 = c[0] - v(BODY + 8);
  const x1 = c[0] + v(BODY + 8);
  return (
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(v(BODY + 8))}" fill="none" stroke="#e6e6e6" stroke-width="0.8" stroke-dasharray="3 3" stroke-opacity="0.75"/>` +
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(v(BODY + 6))}" fill="none" stroke="#e6e6e6" stroke-width="0.6" stroke-dasharray="2 3" stroke-opacity="0.5"/>` +
    `<path d="M${f(x0)} ${f(lineY - v(34))} V${f(lineY)} H${f(x1)} V${f(lineY - v(34))}" fill="#ffb3b3" fill-opacity="0.07" stroke="#ffb3b3" stroke-width="0.8" stroke-opacity="0.8"/>`
  );
};
const ctext = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {string} */ s,
  size = 9,
  fill = C.inkDim,
) => {
  const hw = (s.length * size * 0.55) / 2;
  const cx = Math.max(6 + hw, Math.min(PW - 6 - hw, x));
  return `<text x="${f(cx)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${f(size)}" fill="${fill}" text-anchor="middle">${s}</text>`;
};
/** A game-zoom label at 8 px: over 14 characters it breaks into two lines at the break nearest its middle. */
const zoomLabel = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) => {
  if (s.length <= 14) return ctext(x, y, s, 8);
  const mid = s.length / 2;
  let best = -1;
  for (const m of s.matchAll(/[,:]? /g)) {
    const at = m.index + m[0].length;
    if (best < 0 || Math.abs(at - mid) < Math.abs(best - mid)) best = at;
  }
  if (best < 0) return ctext(x, y, s, 8);
  return ctext(x, y, s.slice(0, best).trimEnd(), 8) + ctext(x, y + 10, s.slice(best), 8);
};
/** A hexed body's two conditions, the cleanse board's smudges, as a Mark. @param {Pt} b */
const conds = (/** @type {Pt} */ b, /** @type {number} */ n, Z = S, ember = -1) =>
  (Z === S ? K : holyRemnantVocab(Z)).conditions(b, n, rnd, ember >= 0 ? { ember } : {});

// ---- positions ---------------------------------------------------------------------

const CASTER = /** @type {Pt} */ ([58, 150]);
const ALLY = /** @type {Pt} */ ([138, 126]);
const ALLY2 = /** @type {Pt} */ ([205, 158]);
const ALLY3 = /** @type {Pt} */ ([104, 78]);
const FOE = /** @type {Pt} */ ([212, 98]);
const FOE2 = /** @type {Pt} */ ([160, 60]);
const D = /** @type {Pt} */ ([206, 172]); // the corpse
const D2 = /** @type {Pt} */ ([120, 178]); // the second corpse
const PILLAR = /** @type {Pt} */ ([160, 186]); // the foe under Signet of Judgment's pillar
const SMITER = /** @type {Pt} */ ([96, 192]); // the second Monk, casting Smite
const SMITTEN = /** @type {Pt} */ ([150, 168]); // Smite's foe

// ---- the rows ------------------------------------------------------------------------

/** @typedef {{ name: string, beats: string[], captions: string[] }} Row */
/** @type {Row[]} */
const rows = [];
const row = (
  /** @type {string} */ name,
  /** @type {string[]} */ beats,
  /** @type {string[]} */ captions,
) => rows.push({ name, beats, captions });

// 0 The borrowed language --------------------------------------------------------------
row(
  "The borrowed language: the wipe and the lift, the vigil and the rise, the kept and the hand mote, the brand and the beat",
  [
    scene({
      actors: [
        monkIdle(CASTER),
        ally(
          ALLY,
          0.7,
          K.wipe(ALLY, 1, 0.55, rnd, { remaining: 1 }),
          mark(K.paneLift(ALLY, 1, 0.5)),
        ),
        ally(ALLY3, 0.8),
      ],
      air:
        K.draw(ALLY3, CASTER, 2, 0.5, rnd) +
        ctext(125, 206, "Protection: the wipe, the lift, the draw", 8),
    }),
    scene({
      actors: [
        wear(monk(CASTER, D, { k: 0.7 }), castVigil(CASTER, 0.7)),
        corpse(D),
        rising(D2, 0.8, 0.25),
      ],
      air: ctext(125, 206, "the party board: the vigil at the Monk, then the rise", 8),
    }),
    scene({
      actors: [
        monkIdle(CASTER, mark(K.handMote(CASTER, 0.6))),
        ench(ALLY, 0.7, K.kept(ALLY)),
        foe(FOE, 0.8),
      ],
      air:
        blow(FOE, ALLY) +
        hit(ALLY) +
        ctext(125, 206, "the kept: knot and upkeep mote; Energy at the hand", 8),
    }),
    scene({
      actors: [ench(ALLY, 0.7, K.wrathThorns(ALLY)), hexedFoe(FOE, 0.8, K.zealBrand(FOE))],
      air:
        blow(FOE, ALLY) +
        hit(ALLY) +
        K.judge(FOE) +
        ctext(125, 206, "Smiting: the brand, the thorns, the judgement beat", 8),
    }),
  ],
  [
    "The twelve skills with no attribute are soft. The cleanses are Protection's: the wipe (a pale arc at r+1 lifting grey smudges off the left shoulder), the lift (the violet pane off the right, half a radius, no ray) and the draw (the one grey thread that crosses a floor). Nothing here is new.",
    "The resurrections are the party board's: the vigil (motes from the Monk's hand onto the floor at its reach, a pool gathering there, as the cast frame has no target) for the whole cast, then the rise on the corpse, a 14 u column that may stand above the bar. Resurrect, Light of Dwayna and Vengeance differ only in how many rise and what is worn after.",
    "The three maintained skills wear the bond board's knot and ride the renderer's upkeep mote. Energy is the hand's (vow board): one mote at the Monk's weapon hand, dropping in on `energy`, lifting off on `casterLost`. Never an amount, never a thread across the floor.",
    "The seven Smiting skills are edged: the statuses board's brand in the hex slot over the stain, the five worn places, the judgement beat (a 3.5 u ray on the offender's feet). What is new on this board is only the per-skill name inside those shapes.",
  ],
);

// 1 Remove Hex and Purge Conditions ----------------------------------------------------
row(
  "Remove Hex (5e, 1 s, 8 s) and Purge Conditions (5e, 1/4 s, 20 s): the lift and the wipe, each leaving the other kind",
  [
    scene({
      actors: [
        monk(CASTER, ALLY),
        hexed(ALLY, 0.6, false, conds(ALLY, 2), paned(ALLY)),
        foe(FOE, 0.8),
      ],
    }),
    scene({
      actors: [
        monkIdle(CASTER),
        ally(ALLY, 0.6, conds(ALLY, 2), mark(K.paneLift(ALLY, 1, 0.5))),
        foe(FOE, 0.8),
      ],
    }),
    scene({
      actors: [
        monkIdle(CASTER),
        hexed(ALLY, 0.6, false, K.wipe(ALLY, 2, 0.55, rnd), paned(ALLY)),
        foe(FOE, 0.8),
      ],
    }),
    scene({
      Z: 1,
      actors: [
        monkIdle([24, 118]),
        ally([64, 106], 0.6, conds([64, 106], 2, 1), mark(K1.paneLift([64, 106], 1, 0.5))),
        monkIdle([110, 118]),
        hexed([150, 106], 0.6, false, K1.wipe([150, 106], 2, 0.55, rnd), paned([150, 106], 1, 1)),
        ally([212, 106], 0.6),
      ],
      air:
        zoomLabel(44, 170, "Remove Hex: the lift") +
        zoomLabel(130, 170, "Purge Conditions: the wipe") +
        zoomLabel(212, 170, "both done: bare"),
    }),
  ],
  [
    "Remove Hex, the cast. The ally wears one hex (the renderer's violet halo over the bar and the pane in the slot) and two conditions (the smudges on the left shoulder). The Monk's glow is the plain Holy cast, 1 s.",
    "Remove Hex lands: a hit with `removedHexes` 1. The pane lifts half a radius and thins, the cleanse board's lift with no gilding. The halo is gone with it. The two smudges stay where they were: the wipe never plays, because `removed` is 0.",
    "Purge Conditions lands: `removed` 2, `removedHexes` 0. The wipe plays at n 2, both smudges lifting as grey motes under the pale arc; the pane and the halo stay. One art, `cleanse` (`holy-cleanse.ts:281`), parted by the two counts: the look the cleanse board already shipped.",
    "Game zoom, 1 px per unit. The lift and the wipe are body-scale: a pane rising on the right, smudges rising on the left. The bar names the skill; the side says which kind went. A body with both gone is bare, as the third.",
  ],
);

// 2 Signet of Removal -----------------------------------------------------------------
row(
  "Signet of Removal (elite, 0e, 1/4 s, 5 s): if the ally is enchanted, one hex and one condition; else the cast light only",
  [
    scene({
      actors: [
        monk(CASTER, ALLY, { k: 0.6, elite: true, signet: true }),
        hexed(ALLY, 0.6, true, conds(ALLY, 2), paned(ALLY)),
        foe(FOE, 0.8),
      ],
    }),
    scene({
      actors: [
        monkIdle(CASTER),
        ench(
          ALLY,
          0.6,
          K.wipe(ALLY, 1, 0.55, rnd, { remaining: 1 }),
          mark(K.paneLift(ALLY, 1, 0.5)),
        ),
        foe(FOE, 0.8),
      ],
    }),
    scene({
      actors: [monkIdle(CASTER), ench(ALLY, 0.6, conds(ALLY, 1)), foe(FOE, 0.8)],
    }),
    scene({
      actors: [
        monk(CASTER, ALLY, { k: 1, elite: true, signet: true }),
        hexed(ALLY, 0.6, false, conds(ALLY, 2), paned(ALLY)),
        foe(FOE, 0.8),
      ],
    }),
  ],
  [
    "The cast: a signet costs nothing, so the hand gathers no glow; the party board's sign, a soft circle drawn in the air over the weapon hand, closes as the quarter-second bar fills. The ally is enchanted (brass ring), hexed and wears two conditions.",
    "The land: two counts on one hit, `removedHexes` 1 and `removed` 1. The lift and the wipe play together on the same body, the pane up off the right shoulder and one smudge off the left while the other stays (`remaining` 1). The wiki's order, hex then condition, is one beat here.",
    'After. One smudge left, the halo gone, the ring still on. Nothing about "enchanted" is read from the snapshot: the enchantment is seen only through the two removals having happened.',
    "The unenchanted ally. The `if` skips at `simulation.ts:6444` and logs `effect-skipped`, which the wire drops (`wire.ts:482-484`): the client gets a bare `skill-used`, no hit. The sign closes and nothing happens on the ally, and that is the right look. No client test of the condition.",
  ],
);

// 3 Purge Signet -----------------------------------------------------------------------
row(
  "Purge Signet (0e, 2 s, 20 s): all hexes and all conditions, and the cost said once at the hand",
  [
    scene({
      actors: [
        monk(CASTER, ALLY, { k: 0.5, signet: true }),
        hexed(ALLY, 0.5, false, conds(ALLY, 2), paned(ALLY, 2)),
        foe(FOE, 0.8),
      ],
    }),
    scene({
      actors: [
        monkIdle(CASTER, mark(K.handMote(CASTER, 0.35, { lost: true }))),
        ally(ALLY, 0.5, K.wipe(ALLY, 2, 0.55, rnd), mark(K.paneLift(ALLY, 2, 0.5))),
        foe(FOE, 0.8),
      ],
    }),
    scene({
      actors: [
        monkIdle(CASTER, mark(K.handMote(CASTER, 0.9, { lost: true }))),
        ally(ALLY, 0.5, K.wipe(ALLY, 2, 1.1, rnd), mark(K.paneLift(ALLY, 2, 1))),
        foe(FOE, 0.8),
      ],
    }),
    scene({
      Z: 1,
      actors: [
        monkIdle([30, 124]),
        hexed([76, 110], 0.5, false, K1.wipe([76, 110], 2, 0.55, rnd), paned([76, 110], 1, 1)),
        monkIdle([150, 124], mark(K1.handMote([150, 124], 0.35, { lost: true }))),
        ally(
          [196, 110],
          0.5,
          K1.wipe([196, 110], 2, 0.55, rnd),
          mark(K1.paneLift([196, 110], 2, 0.5)),
        ),
      ],
      air:
        zoomLabel(56, 176, "Purge Conditions") +
        zoomLabel(176, 176, "Purge Signet: the mote leaves"),
    }),
  ],
  [
    "The cast, 2 s: the sign closing slowly over the hand. The ally wears two hexes (two panes stacked in the slot) and two conditions. The Monk's bar is not drawn blue for the coming cost: Energy is a number the bar owns.",
    "The land: `removed` 2, `removedHexes` 2, and `casterLost` on the frame, one flag for the 40 Energy. The wipe and the lift play at full count, and at the Monk's hand one mote lifts off and fades: the hand mote, lost. Ten per removal is an amount and is cut; the flag is drawn once.",
    "The end of the beat: the body bare, the last grey motes under the arc, the hand mote almost gone 3 u over the hand. Nothing crosses the floor between the two: the cost is the Monk's, the cleanse the ally's.",
    "Reads apart at game zoom: Purge Conditions (left) is the same wipe with a pane still in the slot and nothing at its Monk's hand; Purge Signet (right) empties the slot and its Monk's hand lets a mote go. The sign in the cast parts them a second earlier.",
  ],
);

// 4 Empathic Removal -------------------------------------------------------------------
row(
  "Empathic Removal (elite, 5e, 1 s, 7 s): you and the ally lose one condition and one hex, both healed 50",
  [
    scene({
      actors: [
        wear(monk(CASTER, ALLY, { elite: true }), conds(CASTER, 1), paned(CASTER)),
        hexed(ALLY, 0.5, false, conds(ALLY, 1), paned(ALLY)),
        foe(FOE, 0.8),
      ],
    }),
    scene({
      actors: [
        monkIdle(
          CASTER,
          K.wipe(CASTER, 1, 0.55, rnd),
          mark(K.paneLift(CASTER, 1, 0.5)),
          K.answer(CASTER, 50, 0.5, rnd),
          num(CASTER, "+50", FLOAT_HEAL),
        ),
        ally(
          ALLY,
          0.6,
          K.wipe(ALLY, 1, 0.55, rnd),
          mark(K.paneLift(ALLY, 1, 0.5)),
          K.answer(ALLY, 50, 0.5, rnd),
          num(ALLY, "+50", FLOAT_HEAL),
        ),
        foe(FOE, 0.8),
      ],
    }),
    (() => {
      const b = /** @type {Pt} */ ([125, 128]);
      return scene({
        Z: 2.4,
        actors: [
          monkIdle(
            b,
            K2.wipe(b, 1, 0.7, rnd),
            mark(K2.paneLift(b, 1, 0.7)),
            K2.answer(b, 50, 0.7, rnd),
          ),
        ],
        air: ctext(125, 206, "the Monk's own hit at 2.4x: targeted false", 8),
      });
    })(),
    scene({
      Z: 1,
      actors: [
        monkIdle(
          [70, 120],
          K1.wipe([70, 120], 1, 0.55, rnd),
          mark(K1.paneLift([70, 120], 1, 0.5)),
          K1.answer([70, 120], 50, 0.5, rnd),
        ),
        ally(
          [150, 108],
          0.6,
          K1.wipe([150, 108], 1, 0.55, rnd),
          mark(K1.paneLift([150, 108], 1, 0.5)),
          K1.answer([150, 108], 50, 0.5, rnd),
        ),
        foe([214, 96], 0.8),
      ],
      air: zoomLabel(110, 176, "two hits, one beat, the same three marks"),
    }),
  ],
  [
    "The cast: both bodies hexed and wearing a condition, the Monk included. The elite's gold r+5 ring is the renderer's (#5274). The plain Holy glow on the hand, 1 s.",
    "The land: two hits in one frame, the ally's (`targeted`) and the Monk's own (`targeted` false), each with `removed` 1, `removedHexes` 1, `healed` 1 and `healedFor` 50. Each body plays the wipe, the lift and the worn board's answer (a 6.8 u bloom at the chest for 50, no sky). `removalHits: true`: a full-Health Monk is a hit by its `status-removed`.",
    "The Monk's own hit at 2.4x. There is no second shape for \"on yourself\": the hit's `at` is the Monk's point and the three marks sit where they always sit. The answer's bloom is inside the rim, the pane and the smudge go no higher than r+6.",
    "Game zoom: the Monk and the ally mirror each other for one beat. Readable because both bodies do the same three things at once, which no other Monk skill makes happen.",
  ],
);

// 5 Martyr -----------------------------------------------------------------------------
row(
  "Martyr (elite, 5e, 1/4 s, 10 s): every ally's conditions, with their durations, to you",
  [
    scene({
      actors: [
        monk(CASTER, ALLY, { elite: true, k: 0.8 }),
        ally(ALLY, 0.6, conds(ALLY, 2)),
        ally(ALLY2, 0.7, conds(ALLY2, 1, S, 0)),
        ally(ALLY3, 0.5, conds(ALLY3, 3)),
      ],
    }),
    scene({
      actors: [monkIdle(CASTER), ally(ALLY, 0.6), ally(ALLY2, 0.7), ally(ALLY3, 0.5)],
      air:
        K.draw(ALLY, CASTER, 2, 0.5, rnd) +
        K.draw(ALLY2, CASTER, 1, 0.5, rnd) +
        K.draw(ALLY3, CASTER, 3, 0.5, rnd),
    }),
    scene({
      actors: [
        monkIdle(CASTER, conds(CASTER, 3, S, 0)),
        ally(ALLY, 0.6),
        ally(ALLY2, 0.7),
        ally(ALLY3, 0.5),
      ],
      air:
        K.draw(ALLY, CASTER, 0, 1.05, rnd) +
        K.draw(ALLY2, CASTER, 0, 1.05, rnd) +
        K.draw(ALLY3, CASTER, 0, 1.05, rnd),
    }),
    scene({
      Z: 1,
      actors: [
        monkIdle([60, 130]),
        ally([120, 80], 0.6),
        ally([190, 110], 0.7),
        ally([150, 170], 0.5),
      ],
      air:
        K1.draw([120, 80], [60, 130], 2, 0.6, rnd) +
        K1.draw([190, 110], [60, 130], 1, 0.6, rnd) +
        K1.draw([150, 170], [60, 130], 3, 0.6, rnd) +
        zoomLabel(190, 190, "three threads to one hand"),
    }),
  ],
  [
    'The cast, a quarter second: three allies wearing two, one (Burning, the ember) and three conditions. Martyr takes the whole team at any distance (`area: { origin: "party" }`, catalog :2379); the wiki\'s party range is not read.',
    "The land: one hit per ally that gave (a `status-removed` each, `effects.ts:2622`), with `removed` and `removedIds`. Each plays the cleanse board's draw: smudges along a sagging grey thread to the Monk's shoulder. The givers need `removalHits: true` to be hits (`combat-feedback.ts:518`); a hit with `removed` 0 (the Monk, when Burning lands on it, `:452-454`) draws nothing.",
    "Landed: the threads fade and the smudges sit on the Monk, who wears three at most (`SMUDGE_MOST`, `holy-cleanse.ts:77`) though six came; the renderer's cue row says the rest. `casterApplied` holds what landed (`landOnTaker`, `effects.ts:1677`), so the Monk's end of the draw keys on a real field.",
    "Game zoom: three grey threads to one body read as Martyr from across the map, the only Holy skill that draws more than one. The ember's thread is the one with a warm head.",
  ],
);

// 6 Holy Veil --------------------------------------------------------------------------
row(
  "Holy Veil (5e, 1 s, 12 s, upkeep): the kept, worn; its end the mote first, then the one soft lift with no cast",
  [
    scene({
      actors: [monk(CASTER, ALLY), ench(ALLY, 0.7, K.knot(ALLY, { k: 0.5 })), foe(FOE, 0.8)],
      air: K.tie(CASTER, ALLY, rnd),
    }),
    scene({
      actors: [monkIdle(CASTER), hexed(ALLY, 0.7, true, K.kept(ALLY), paned(ALLY)), foe(FOE, 0.8)],
    }),
    (() => {
      const a = /** @type {Pt} */ ([68, 130]);
      const b = /** @type {Pt} */ ([182, 130]);
      return scene({
        Z: 2.4,
        actors: [
          hexed(a, 0.7, false, mark(K2.veilEnd(a, 0.25)), paned(a, 1, 2.4)),
          ally(b, 0.7, mark(K2.veilEnd(b, 0.75))),
        ],
        air:
          ctext(68, 206, "0.3 s: the mote goes", 8) + ctext(182, 206, "0.8 s: the pane lifts", 8),
      });
    })(),
    scene({
      Z: 1,
      actors: [
        ally([60, 110], 0.7, mark(K1.veilEnd([60, 110], 0.7))),
        monkIdle([150, 122]),
        ally([196, 110], 0.6, mark(K1.paneLift([196, 110], 1, 0.5))),
      ],
      air:
        zoomLabel(60, 176, "Holy Veil ends: mote, then lift, no Monk") +
        zoomLabel(176, 176, "Remove Hex: a Monk cast it"),
    }),
  ],
  [
    "The cast, 1 s: the statuses board's tie, a mote thread from the Monk's hand to the ally at the cast only, and the knot forming at the top rim. `onBody` begins with `endsAt` null: kept.",
    "Worn: the knot with the renderer's upkeep mote on the brass ring, one lap per 4 s. A hex has landed meanwhile (halo, pane): it took its caster twice as long, which is that caster's cast bar and is cut here. Nothing on the veil changes when a hex lands.",
    "The end at 2.4x. The Monk drops it: the mote leaves the ring first (left, 0.3 s), the statuses board's rule for a kept mark. Then the `monk.holy-veil` message (`triggers.ts:630`) lifts one pane off the bearer (right), the cleanse board's lift with no cast glow under it. The bearer needs `removalHits: true` to be its hit.",
    "Reads apart at game zoom: Holy Veil's end (left) has no Monk casting and the mote goes before the pane; Remove Hex (right) is a Monk's cast glow a second before the same lift. Same lift, two preambles.",
  ],
);

// 7 Essence Bond and Succor -------------------------------------------------------------
row(
  "Essence Bond (10e, 2 s, upkeep) and Succor (5e, 1 s, 10 s, upkeep): the kept, and the hand mote in or out",
  [
    scene({
      actors: [
        monkIdle(CASTER, mark(K.handMote(CASTER, 0.5))),
        ench(ALLY, 0.6, K.kept(ALLY), num(ALLY, "-24", FLOAT_DAMAGE)),
        foe(FOE, 0.8),
      ],
      air: blow(FOE, ALLY) + hit(ALLY),
    }),
    scene({
      actors: [
        monkIdle(CASTER, mark(K.handMote(CASTER, 0.5, { lost: true }))),
        wear(ench(ALLY2, 0.7, K.kept(ALLY2)), mark(castGlow(ALLY2, FOE, rnd))),
        foe(FOE, 0.8),
      ],
    }),
    scene({
      actors: [
        monkIdle(CASTER, mark(K.handMote(CASTER, 0.5))),
        monkIdle(ALLY3, mark(K.handMote(ALLY3, 0.5))),
        ench(ALLY, 0.6, K.kept(ALLY), mark(K.upkeep(ALLY, -TAU / 8 + 2.1).over)),
        foe(FOE, 0.8),
      ],
      air: blow(FOE, ALLY) + hit(ALLY),
    }),
    scene({
      Z: 1,
      actors: [
        monkIdle([30, 124], mark(K1.handMote([30, 124], 0.5))),
        ench([76, 110], 0.6, K1.kept([76, 110])),
        foe([112, 90], 0.8),
        monkIdle([150, 124], mark(K1.handMote([150, 124], 0.5, { lost: true }))),
        wear(
          ench([196, 110], 0.7, K1.kept([196, 110])),
          mark(K1.castGlow([196, 110], [230, 90], rnd)),
        ),
      ],
      air:
        blow([112, 90], [76, 110], 1) +
        hit([76, 110], 1) +
        zoomLabel(56, 176, "Essence Bond: a mote in") +
        zoomLabel(176, 176, "Succor: a mote out"),
    }),
  ],
  [
    "Essence Bond fires: the foe's blow lands on the bonded ally (physical or elemental, the status's own test). The trigger is a `monk.essence-bond` message with `energy` true and no hits (`combat-feedback.ts:468`): one mote drops into the Monk's weapon hand. The amount never reaches the frame, so one mote.",
    "Succor fires: the ally it is kept on casts (their glow), and the Monk loses one Energy: `casterLost` on a `monk.succor` message. The same mote lifts off the Monk's hand and fades. The +1 regen is the bar's and is cut. The knot and the mote on the ally never change at the beat.",
    "Two Monks keep Essence Bond on one ally: two motes on the ring (one per bond, each its own `onBody`), and when the foe hits, each Monk's own message brings one mote to that Monk's hand. Never a mote per body, never two for one message.",
    "Game zoom: Essence Bond (left) a mote dropping into the Monk's hand as the ally is hit; Succor (right) a mote leaving it as the ally casts. The knot is the same; the bond is read on the Monk.",
  ],
);

// 8 Resurrect --------------------------------------------------------------------------
row(
  "Resurrect (10e, 5 s, 8 s): the vigil at the Monk's hand for the whole cast, then the rise where it fell",
  [
    scene({
      actors: [wear(monk(CASTER, D, { k: 0.2 }), castVigil(CASTER, 0.2)), corpse(D), foe(FOE, 0.8)],
    }),
    scene({
      actors: [wear(monk(CASTER, D, { k: 0.9 }), castVigil(CASTER, 0.9)), corpse(D), foe(FOE, 0.8)],
    }),
    scene({
      actors: [monkIdle(CASTER), rising(D, 0.7, 0.25), foe(FOE, 0.8)],
    }),
    scene({
      Z: 1,
      actors: [
        wear(monk([50, 130], [110, 150], { k: 0.6, Z: 1 }), castVigil([50, 130], 0.6, 1)),
        corpse([110, 150]),
        wear(
          /** @type {Actor} */ ({
            x: 196,
            y: 130,
            team: C.friend,
            health: 0.25,
            flat: K1.rise([196, 130], C.friend, 1.3, rnd, 14),
          }),
        ),
      ],
      air: zoomLabel(50, 196, "the vigil, 5 s") + zoomLabel(196, 196, "the rise, 1.2 s"),
    }),
  ],
  [
    "The cast begins, 5 s. The vigil is the shipped `VIGIL_CAST` (`holy-party.ts:913`): motes from the Monk's hand onto the floor at its reach (`vigilAt`, `:867`), a 4 u pool there. The cast frame has no target (`skill-signatures.ts:117-138`), so the corpse is bare.",
    "The cast's end: the pool at 10 u beside the Monk, twelve motes in the air. The long cast is the look: a player sees the vigil for five seconds before anything is raised, and can stop it. The rise is what lands on the corpse.",
    "The land: a hit with `raised` (`combat-feedback.ts:476`). The rise is the party board's `rising()` (`holy-party.ts:1021`), built to be reused: the 14 u column, the ellipse fading as the body stands in it, the 11 u bloom, the settle. The 25% Health and 0 Energy are the bar's; nothing blue is drawn.",
    "Game zoom: the vigil's pool at the Monk and the column on the corpse are the two things that read, and both may stand above the bar because they are sky, as the party board set. The bar comes back with the body.",
  ],
);

// 9 Light of Dwayna --------------------------------------------------------------------
row(
  "Light of Dwayna (25e, 4 s, 20 s): one vigil at the Monk, then every dead party member in the area rises at once",
  [
    scene({
      Z: 1,
      actors: [
        wear(monk([125, 112], [60, 150], { k: 0.6, Z: 1 }), castVigil([125, 112], 0.6, 1)),
        corpse([60, 150]),
        corpse([190, 70]),
        corpse([232, 200]),
        foe([40, 50], 0.8),
      ],
      ground: K1.circle([125, 112], 109, 1, 0.5),
      air: zoomLabel(232, 170, "out of the area: dark"),
    }),
    scene({
      actors: [monkIdle(CASTER), rising(D, 0.6, 0.25), rising(D2, 0.6, 0.25)],
    }),
    scene({
      actors: [monkIdle(CASTER), rising(D, 1.3, 0.25), rising(D2, 1.3, 0.25), corpse(FOE)],
    }),
    scene({
      Z: 1,
      actors: [
        monkIdle([70, 130]),
        wear(
          /** @type {Actor} */ ({
            x: 140,
            y: 150,
            team: C.friend,
            health: 0.25,
            flat: K1.rise([140, 150], C.friend, 0.8, rnd, 14),
          }),
        ),
        wear(
          /** @type {Actor} */ ({
            x: 200,
            y: 90,
            team: C.friend,
            health: 0.25,
            flat: K1.rise([200, 90], C.friend, 0.8, rnd, 14),
          }),
        ),
      ],
      air: zoomLabel(125, 206, "two columns, one message"),
    }),
  ],
  [
    "The cast at game zoom: the area round the caster (`area`, 109 u, the party board's soft circle on the ground, drawn only here to show the reach) and one vigil at the Monk's hand reach, Resurrect's. The cast frame has no list of bodies, so no corpse is marked, inside the area or out. 4 s.",
    "The land: one `raised` hit per corpse, every rise in the same frame at the same beat. Two columns, two blooms, two settles; `hitBounds` (`skill-signatures.ts:502`) covers them all so the drawn box is the whole party.",
    "The column fading, both bodies standing at a quarter bar. A corpse that was not party (the foe's, right) stays down: the frame has no hit for it and the art draws nothing there.",
    "Game zoom: two columns in one message is Light of Dwayna; one is Resurrect. There is no other mark, and no number for the 25%.",
  ],
);

// 10 Vengeance -------------------------------------------------------------------------
row(
  "Vengeance (10e, 4 s, 30 s): the same vigil and rise, then the pool kept under the body until it dies",
  [
    scene({
      actors: [wear(monk(CASTER, D, { k: 0.5 }), castVigil(CASTER, 0.5)), corpse(D), foe(FOE, 0.8)],
    }),
    scene({
      actors: [monkIdle(CASTER), rising(D, 0.8, 1), foe(FOE, 0.8)],
    }),
    scene({
      actors: [
        monkIdle(CASTER),
        ench(ALLY, 1, mark("", K.poolKept(ALLY, 0.6))),
        ally(ALLY2, 0.25),
        foe(FOE, 0.8),
      ],
      air:
        ctext(96, 206, "Vengeance, 18 s left: the pool", 8) + ctext(214, 206, "Resurrect: bare", 8),
    }),
    scene({
      actors: [monkIdle(CASTER), corpse(ALLY), foe(FOE, 0.8)],
      air: ctext(138, 206, "30 s: the renderer's death, no mark", 8),
    }),
  ],
  [
    "The cast, 4 s: the vigil at the Monk's hand reach, the same as Resurrect's, the corpse bare. Nothing says Vengeance yet; the bar does.",
    "The land: `raised`, and `applied` holding `vengeance`, so the body comes up at a full bar (the bar's) and enchanted (the brass ring). The rise is the party board's, unchanged. Reads apart from Resurrect at the stand, not at the rise.",
    'Worn, `onBody` with `startedAt` and `endsAt` 30 s apart: the vigil\'s pool left under the body, 10 u wide at the start and dry at the end, the one Holy mark that uses the duration, and only as a fraction of the two timestamps the frame has. +25% damage and "full" are amounts: cut. Beside it a Resurrected ally is bare.',
    "The end: the body dies, a `death` under `skillId` undefined (`simulation.ts:6899-6910`). `OnBodyEnds.forget` runs for a dead actor (`arena-scene.ts:6317`), so no end beat plays, and none is asked for: the pool is dry and the renderer's death is the whole end. No death penalty is the server's.",
  ],
);

// 11 Judge's Insight and Holy Wrath ---------------------------------------------------
row(
  "Judge's Insight (10e, 2 s, 10 s; 17.6 s) and Holy Wrath (10e, 1 s, 10 s; 26 s, 8 hits): the blade hand and the four thorns",
  [
    scene({
      actors: [
        monkIdle(CASTER),
        ench(ALLY, 0.7, K.bladeHand(ALLY)),
        foe(FOE, 0.8, num(FOE, "-28", FLOAT_DAMAGE)),
      ],
      air: blow(ALLY, FOE) + hit(FOE),
    }),
    scene({
      actors: [
        monkIdle(CASTER),
        ench(ALLY, 0.7, K.wrathThorns(ALLY), num(ALLY, "-30", FLOAT_DAMAGE)),
        foe(FOE, 0.7, num(FOE, "-20", FLOAT_DAMAGE)),
      ],
      air: blow(FOE, ALLY) + hit(ALLY) + K.judge(FOE),
    }),
    scene({
      actors: [
        monkIdle(CASTER),
        ally(ALLY, 0.6, K.wrathThorns(ALLY, 1, 0.5), mark(K.leaving(ALLY, 0.5, rnd))),
        foe(FOE, 0.6, num(FOE, "-20", FLOAT_DAMAGE)),
      ],
      air: blow(FOE, ALLY) + hit(ALLY) + K.judge(FOE),
    }),
    scene({
      Z: 1,
      actors: [
        ench([40, 110], 0.7, K1.bladeHand([40, 110])),
        ench([120, 110], 0.7, K1.wrathThorns([120, 110])),
        foe([160, 90], 0.7),
        ench([212, 110], 0.7, K1.thorns([212, 110]), K1.upkeep([212, 110])),
      ],
      air:
        blow([160, 90], [120, 110], 1) +
        hit([120, 110], 1) +
        K1.judge([160, 90]) +
        zoomLabel(40, 176, "Judge's Insight") +
        zoomLabel(120, 176, "Holy Wrath: four") +
        zoomLabel(212, 176, "Retribution: eight, kept"),
    }),
  ],
  [
    "Judge's Insight worn: the statuses board's hand disc with a 7 u blade of light standing off it, edged. The ally swings: the hit's `damage` carries amount and crit only (`wire.ts:360-367`), no type, so the blade never flares and no swing is tinted. The worn mark alone says the attacks are holy. Timed: no upkeep mote; `startedAt` forms it.",
    "Holy Wrath fires: an attack lands on the bearer and the reflect is a `monk.holy-wrath` message (`triggers.ts:551`) with a `damage` hit on the attacker. The judgement ray on the attacker's feet is the whole beat: the frame holds the Monk and the attacker, not the bearer, so no thorn flares. Four broad thorns where Retribution has eight thin ones.",
    "The eighth hit: the same beat, and the message adds a `status-expired`, so `spentBy` is set on the body's end: the thorns fade with the statuses board's leaving motes, no higher than r+6. The count, the 66% and the 41 are amounts and never drawn; only the last beat looks different, and only because the mark goes.",
    "Reads apart at game zoom: the blade hand (left) is the only worn mark at the hand with a line standing off it; Holy Wrath's four (middle) answer a hit with a ray; Retribution's eight (right) are thinner and ride the upkeep mote, because it is kept.",
  ],
);

// 12 Judge's Intervention and Balthazar's Pendulum ------------------------------------
row(
  "Judge's Intervention (5e, 1/4 s, 8 s; 10 s) and Balthazar's Pendulum (elite, 5e, 1/4 s, 5 s; 21 s): the tall pane and the pendulum",
  [
    scene({
      actors: [
        monkIdle(CASTER),
        ench(ALLY, 0.08, K.tallPane(ALLY, 1, 1)),
        foe(FOE, 0.6, num(FOE, "-150", FLOAT_DAMAGE)),
        foe(FOE2, 0.8),
      ],
      air: blow(FOE, ALLY) + K.judge(FOE),
    }),
    scene({
      actors: [
        monkIdle(CASTER),
        ally(ALLY, 0.08, K.tallPane(ALLY, 1, 0, 0.5, rnd)),
        foe(FOE, 0.6),
        foe(FOE2, 0.8),
      ],
      air: K.judge(FOE, 1.6),
    }),
    scene({
      actors: [
        monkIdle(CASTER),
        ench(ALLY, 0.7, K.pendulum(ALLY, 1, 1, 1)),
        wear(
          /** @type {Actor} */ ({
            x: FOE[0],
            y: FOE[1],
            team: C.foe,
            health: 0.8,
            flat: K.knockedDown(FOE, C.foe),
          }),
        ),
      ],
      air: blow(FOE, ALLY) + K.judge(FOE) + K.shockRing(FOE, 12, 0.6),
    }),
    scene({
      Z: 1,
      actors: [
        ench([40, 110], 0.7, K1.tallPane([40, 110])),
        ench([120, 110], 0.7, K1.pendulum([120, 110])),
        ench([212, 110], 0.7, K1.hook([212, 110])),
      ],
      air:
        zoomLabel(40, 176, "Judge's Intervention") +
        zoomLabel(120, 176, "Balthazar's Pendulum") +
        zoomLabel(212, 176, "the bond board's hook"),
    }),
  ],
  [
    "Judge's Intervention fires: the fatal blow is negated, no event, so the bar does not empty. The message's `damage` hit is on the attacker, `source-on-offender` (`statuses/monk.ts:427-447`): the ray lands at its feet, nowhere when no foe dealt the blow. 150 is the float's.",
    "The spend: the `status-expired` rides the killing blow's message (`effects.ts:565-580`), so the end has `spentBy` the foe's skill, or `endedBySwing` (`guard-beats.ts:198-210`). On either the pane whites, then five splinters as the ray dims. On end 0.25 r by 0.5 r; Reversal's lies flat.",
    "Balthazar's Pendulum turns: a foe's skill would knock the ally down and is knocked down instead. The end field is `stoppedKnockdown` (`guard-beats.ts:399-430`), never `spentBy`: the stop is a `status-removed` in the knocker's message, counted only for a skill's knockdown. The bob flares and swings over; the ray lands on the knocker.",
    "Reads apart at game zoom: the tall pane (left) is upright; the pendulum (middle) hangs from over the head to a bob at a shoulder, edged; the bond board's hook (right) curls inward to a soft drop and is Protection's. A pendulum is never soft and never curls.",
  ],
);

// 13 Defender's Zeal -------------------------------------------------------------------
row(
  "Defender's Zeal (elite, 5e, 1 s, 5 s; hex 26 s): the brand on the foe, the hand mote when the foe hits",
  [
    scene({
      actors: [
        monk(CASTER, FOE, { elite: true }),
        ally(ALLY, 0.7),
        hexedFoe(FOE, 0.8, K.zealBrand(FOE, 0.5)),
      ],
    }),
    scene({
      actors: [monkIdle(CASTER), ally(ALLY, 0.7), hexedFoe(FOE, 0.8, K.zealBrand(FOE))],
    }),
    scene({
      actors: [
        monkIdle(CASTER, mark(K.handMote(CASTER, 0.5))),
        ally(ALLY, 0.6, num(ALLY, "-24", FLOAT_DAMAGE)),
        hexedFoe(FOE, 0.8, K.zealBrand(FOE)),
      ],
      air: blow(FOE, ALLY) + hit(ALLY),
    }),
    scene({
      Z: 1,
      actors: [
        monkIdle([40, 124], mark(K1.handMote([40, 124], 0.5))),
        ally([110, 112], 0.6),
        hexedFoe([170, 96], 0.8, K1.zealBrand([170, 96])),
        hexedFoe([226, 130], 0.8, K1.scourge([226, 130], "healing")),
      ],
      air:
        blow([170, 96], [110, 112], 1) +
        hit([110, 112], 1) +
        zoomLabel(170, 176, "Defender's Zeal") +
        zoomLabel(226, 190, "a Scourge"),
    }),
  ],
  [
    "The cast, 1 s: the brand forming from the slot's centre on the foe, the statuses board's hex: a stain under the feet, a glyph in the right shoulder slot. The glyph is a chevron pointing up with a mote over it, Energy going up to the Monk. The violet halo over the bar is the renderer's \"hexed\".",
    "Worn, 26 s, `onBody` on the foe. Gold on a red ring is the family's, not a friend colour: small, edged, never a ring round the body. Timed, so no mote on the foe; its end is the statuses board's leaving.",
    "The foe hits anyone: a `monk.defenders-zeal` message with `energy` true and no hits (`statuses/monk.ts:1018-1028`). One mote drops into the Monk's hand, `energyOnly: true` so `playsAtCaster` (`combat-feedback.ts:261`) takes a frame with no hits. No flare on the brand (the frame holds the Monk alone) and no ray: nothing was done to the foe.",
    "Game zoom: a mote arriving at a Monk's hand while a branded foe swings is Defender's Zeal; the Scourges beside it have other glyphs and answer with a ray. Readable because the hand mote is the only Holy thing that happens on the Monk when a foe acts.",
  ],
);

// 14 Signet of Mystic Wrath and Signet of Rage ----------------------------------------
row(
  "Signet of Mystic Wrath (0e, 2 s, 20 s; 25 per enchantment on you) and Signet of Rage (0e, 1 s, 20 s; 41): the counted rays and the ray",
  [
    scene({
      actors: [monk(CASTER, FOE, { k: 1, signet: true }), foe(FOE, 0.8)],
      air: ctext(212, 206, "0 enchantments: no damage event", 8),
    }),
    scene({
      actors: [
        wear(monk(CASTER, FOE, { k: 1, signet: true }), K.kept(CASTER)),
        foe(FOE, 0.7, num(FOE, "-50", FLOAT_DAMAGE)),
      ],
      air: K.countedRays(FOE, 2),
    }),
    scene({
      actors: [
        wear(monk(CASTER, FOE, { k: 1, signet: true }), K.kept(CASTER), mark(K.vow(CASTER))),
        foe(FOE, 0.6, num(FOE, "-100", FLOAT_DAMAGE)),
        foe(PILLAR, 0.6),
      ],
      air:
        K.countedRays(FOE, 4) +
        K.pillar(PILLAR, 8, 60, 14, rnd, 0.5) +
        ctext(60, 206, "Signet of Judgment, beside", 8),
    }),
    scene({
      actors: [
        monk(CASTER, FOE, { k: 1, signet: true }),
        foe(FOE, 0.7, num(FOE, "-41", FLOAT_DAMAGE)),
        monk(SMITER, SMITTEN, { k: 1 }),
        foe(SMITTEN, 0.7, num(SMITTEN, "-45", FLOAT_DAMAGE)),
      ],
      air:
        K.holyRay(FOE, 6, 50) +
        K.holyRay(SMITTEN, 6, 50) +
        ctext(212, 206, "Signet of Rage", 8) +
        ctext(150, 206, "Smite", 8),
    }),
  ],
  [
    "Mystic Wrath on a Monk with no enchantment: the effect returns before any event (`if (amount <= 0) return events`, `effects.ts:2167-2169`), so the frame has no `damage` hit and there is no impact at all. The sign closes over the hand and nothing lands. Not the plain strike: nothing.",
    "Two enchantments on the Monk (the kept and the ring): `casterEnchantments` 2 on the frame, a count from the snapshot (`skill-signatures.ts:403-408`), and the `damage` hit. Two 3.5 u rays land in a fan round the foe's feet with one flash ring: the counted rays, the judgement ray's width, one per enchantment.",
    "Four: the fan is full at 4 and never grows past it; the count is layout, never read as damage (the float is). Beside it Signet of Judgment's 8 u pillar on another foe: one broad steady column against several thin ones. The max (102) is the server's.",
    "Signet of Rage (left) is Smite's 6 u ray with a signet's cast: the sign instead of the glow, a second earlier. The +9 per adrenaline skill is the server's count and is cut; at the land the two are one strike. Reads apart only by the cast, and that is accepted: both are \"holy damage, now\".",
  ],
);

// 15 The stack -------------------------------------------------------------------------
{
  const A = /** @type {Pt} */ ([88, 128]);
  const F = /** @type {Pt} */ ([200, 112]);
  row(
    "The stack: the five Smiting worn marks at 1.9x, each firing, the three kept bonds on one ally, and r+8 kept",
    [
      scene({
        Z: 1.9,
        actors: [
          ench(A, 0.7, K19.bladeHand(A), K19.wrathThorns(A), K19.tallPane(A), K19.pendulum(A)),
          hexedFoe(F, 0.8, K19.zealBrand(F)),
        ],
        air: ctext(88, 206, "hand, rim, chest, top rim; the slot on the foe", 8),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(
            A,
            0.7,
            K19.bladeHand(A),
            K19.wrathThorns(A),
            K19.tallPane(A, 1, 1),
            K19.pendulum(A, 1, 1, 1),
          ),
          hexedFoe(F, 0.8, K19.zealBrand(F)),
        ],
        air:
          blow(F, A, 1.9) +
          K19.judge(F) +
          ctext(88, 206, "a hit from the foe: the two ends and the ray at once", 8),
      }),
      scene({
        Z: 1.9,
        actors: [
          ench(
            A,
            0.7,
            K19.kept(A),
            mark(K19.upkeep(A, -TAU / 8 + 2.1).over),
            mark(K19.upkeep(A, -TAU / 8 + 4.2).over),
          ),
          monkIdle(F, mark(K19.handMote(F, 0.5))),
        ],
        air: ctext(88, 206, "Holy Veil, Essence Bond, Succor: one knot, three motes", 8),
      }),
      scene({
        Z: 1,
        actors: [
          ench(
            [70, 120],
            0.7,
            K1.bladeHand([70, 120]),
            K1.wrathThorns([70, 120]),
            K1.tallPane([70, 120], 1, 1),
            K1.pendulum([70, 120], 1, 1, 1),
          ),
          ench(
            [180, 120],
            0.7,
            K1.kept([180, 120]),
            mark(K1.upkeep([180, 120], -TAU / 8 + 2.1).over),
          ),
        ],
        air:
          bands([70, 120], 1) +
          bands([180, 120], 1) +
          zoomLabel(70, 186, "the five, firing") +
          zoomLabel(180, 186, "the kept"),
      }),
    ],
    [
      "The five Smiting marks at 1.9x on one ally and its foe: the blade hand at the weapon hand, the four thorns on the rim, the tall pane at the chest, the pendulum from a pivot over the head to a bob over the left shoulder, and the brand in the foe's slot. Five places, as the statuses board set; the shoulders and the feet are left to Shield of Judgment and the wheels.",
      "Every answer at once: the pane white as its end begins, the bob white and swung at its end, one judgement ray on the foe. The thorns and the brand do not change: a trigger's frame never holds the bearer, so only an end beat, the bearer's own frame, may flare. None crowds another; nothing reaches r+6.",
      "The three kept bonds on one ally: one knot (the bond board's, the same for all three) and three upkeep motes on the ring, one per bond. The knot is not repeated. The Monk's hand mote, 1.9x: 2.2 u, a glow and a white heart, 3 u of travel at most.",
      "Game zoom with #5652's bands: the dashed r+6 and r+8, the red column over the bar. The thorns reach r+5, the pendulum's pivot sits at 1.2 r and its bob inside the rim, the pane and the blade hand are inside the rim, the motes on the ring at r+3.25. Nothing enters the column; the hand mote at its highest is 3 u over a hand that sits at 0.5 r.",
    ],
  );
}

// 16 Reads apart ------------------------------------------------------------------------
{
  const a = /** @type {Pt} */ ([68, 130]);
  const b = /** @type {Pt} */ ([182, 130]);
  row(
    "Reads apart: Vengeance and Resurrect at the stand, the pendulum and the hook, the two panes, the two hands",
    [
      scene({
        Z: 2.4,
        actors: [ench(a, 1, mark("", K2.poolKept(a, 0.8))), ally(b, 0.25)],
        air: ctext(68, 206, "Vengeance: the pool", 8) + ctext(182, 206, "Resurrect: bare", 8),
      }),
      scene({
        Z: 2.4,
        actors: [
          ench(a, 0.7, K2.pendulum(a, 1, 1, 1)),
          ench(b, 0.7, K2.hook(b, { flare: 1 }), K2.turn(b, 60, 0.5, rnd)),
        ],
        air:
          ctext(68, 206, "pendulum: edged, swung", 8) + ctext(182, 206, "hook: soft, a bloom", 8),
      }),
      scene({
        Z: 2.4,
        actors: [ench(a, 0.7, K2.tallPane(a)), ench(b, 0.7, K2.pane(b))],
        air: ctext(68, 206, "Intervention: on end", 8) + ctext(182, 206, "Reversal: flat", 8),
      }),
      scene({
        Z: 2.4,
        actors: [
          ench(a, 0.7, K2.bladeHand(a)),
          ench(b, 0.7, K2.honorHand(b, 1, 0, rnd), K2.upkeep(b)),
        ],
        air: ctext(68, 206, "Insight: blade, timed", 8) + ctext(182, 206, "Honor: motes, kept", 8),
      }),
    ],
    [
      "After the rise, 2.4x. Vengeance's body wears the brass ring, a full bar and the pool draining under its feet; Resurrect's stands at a quarter bar with nothing under it. The rises were the same; the stand says which.",
      "The turn, 2.4x. The pendulum's bob is edged gold and swings to the far side with a white flare; the bond board's hook is soft, curls inward and opens as a bloom on the chest. Smiting turns a blow back, Protection takes it: edged against soft, the family's one rule.",
      "The two panes, 2.4x. On end for Judge's Intervention, flat for Reversal of Damage, the same gold, edge and glint. Both shatter when spent. At game zoom the proportion still reads: tall against wide at the chest.",
      "The two hands, 2.4x. The blade hand has a 7 u line standing off the disc and never a mote or a flare; the honor disc has three motes rising and flares on every melee hit, and rides the upkeep mote because it is kept. A player who sees a hand flare knows it is not Judge's Insight.",
    ],
  );
}

// 17 Game zoom, reduced motion, edge cases ------------------------------------------------
row(
  "A 4v4 at game zoom; reduced motion; the edge cases: no caster in view, a dead target, a bearer on another layer",
  [
    scene({
      Z: 1,
      actors: [
        monkIdle([36, 150], mark(K1.handMote([36, 150], 0.5))),
        ench([84, 120], 0.6, K1.kept([84, 120])),
        ench([70, 70], 0.7, K1.wrathThorns([70, 70])),
        wear(
          /** @type {Actor} */ ({
            x: 40,
            y: 200,
            team: C.friend,
            health: 0.25,
            flat: K1.rise([40, 200], C.friend, 0.9, rnd, 14),
          }),
        ),
        foe([120, 56], 0.7),
        hexedFoe([150, 110], 0.8, K1.zealBrand([150, 110])),
        foe([206, 90], 0.6),
        foe([196, 160], 0.8),
      ],
      air:
        blow([150, 110], [84, 120], 1) +
        hit([84, 120], 1) +
        blow([120, 56], [70, 70], 1) +
        hit([70, 70], 1) +
        K1.judge([120, 56]) +
        K1.countedRays([206, 90], 3),
    }),
    scene({
      actors: [
        monkIdle(CASTER, mark(K.handMote(CASTER, 1)), conds(CASTER, 2)),
        ally(ALLY, 0.6, K.wipe(ALLY, 2, 1, rnd), mark(K.paneLift(ALLY, 1, 1))),
        wear(
          /** @type {Actor} */ ({
            x: D[0],
            y: D[1],
            team: C.friend,
            health: 0.25,
            flat: K.rise(D, C.friend, 1, rnd, 14),
          }),
        ),
        foe(FOE, 0.7),
      ],
      air: K.countedRays(FOE, 2, 1) + ctext(125, 206, "reduced motion: whole, held, no travel", 8),
    }),
    scene({
      actors: [
        ally(ALLY, 0.6, K.wipe(ALLY, 2, 0.55, rnd)),
        foe(FOE, 0.7, num(FOE, "-50", FLOAT_DAMAGE)),
      ],
      air:
        K.holyRay(FOE, 6, 50) +
        ctext(125, 206, "no caster in view: no hand mote; the plain strike", 8),
    }),
    scene({
      actors: [
        monk(CASTER, D, { k: 1, signet: true }),
        corpse(D),
        { ...ench(ALLY, 0.7, K.kept(ALLY)), fade: 0.45 },
        foe(FOE, 0.8),
      ],
      air:
        ctext(206, 206, "a cleanse on a corpse: no hit", 8) +
        ctext(138, 60, "another layer: the renderer fades the whole body", 8),
    }),
  ],
  [
    "A 4v4 at 1 px per unit: a kept ally hit, the Monk's hand mote, Holy Wrath's ray on the attacker, Defender's Zeal's mote at a Monk's hand, three counted rays on another, a rise at the edge. Each is one of the family's shapes at body scale; the bar names the skill.",
    "Reduced motion: every mark laid whole and held 300 ms, no travel. The wipe at its end, the pane at its top, the hand mote at the hand with no drop, the rays at full with no gather, the rise at its stand. Martyr's draw has no thread: the smudges are on the Monk at once.",
    "No caster in view: `caster` and `casterFeet` undefined (`arena-scene.ts:5589`). The hand beats (Purge Signet's cost, Essence Bond's, Succor's, Defender's Zeal's) are skipped; the ally's wipe plays alone. Mystic Wrath with the caster unseen has `casterEnchantments` 0 and a `damage` hit: the plain 6 u strike, no fan.",
    "A cleanse cast on a corpse: no hit (a dead body holds no status), the sign closes and nothing else happens; only Resurrect, Light of Dwayna and Vengeance have anything for the dead. A bearer on another layer: the renderer fades the whole body, marks included; the marks are not redrawn for the layer.",
  ],
);

// ---- layout ---------------------------------------------------------------------------------
const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 1;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the cast, or the worn",
  "the land, or the beat",
  "close, or what follows",
  "at game zoom, or beside",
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
rows.forEach((r, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${r.name}`, 13, "#d8dde3");
  r.beats.forEach((art, bi) => {
    checkCaption(ri, bi, r.captions[bi]);
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, r.captions[bi], ri * 100 + bi, STUDY)}</g>`;
  });
});
/**
 * A row past the main ones, each panel on its own floor.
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
/**
 * The kit on a floor, three rows of real figures: the hand mote, the kept,
 * the wipe and the lift, the brand; the pendulum with the thorns, the tall
 * pane, the blade hand, the counted rays; the pool full and nearly dry, a
 * rise.
 */
const kitOn = () =>
  scene({
    actors: [
      { ...monkIdle([36, 58], mark(K.handMote([36, 58], 0.5))), real: true },
      { ...ench([94, 54], 0.6, K.kept([94, 54])), real: true },
      {
        ...ally(
          [150, 58],
          0.6,
          K.wipe([150, 58], 2, 0.55, rnd),
          mark(K.paneLift([150, 58], 1, 0.5)),
        ),
        real: true,
      },
      { ...hexedFoe([206, 54], 0.8, K.zealBrand([206, 54])), real: true },
      {
        ...ench([44, 122], 0.7, K.pendulum([44, 122], 1, 1, 1), K.wrathThorns([44, 122])),
        real: true,
      },
      { ...ench([108, 122], 0.7, K.tallPane([108, 122])), real: true },
      { ...ench([184, 122], 0.7, K.bladeHand([184, 122])), real: true },
      { ...ench([40, 184], 1, mark("", K.poolKept([40, 184]))), real: true },
      { ...ench([112, 184], 0.25, mark("", K.poolKept([112, 184], 0.15))), real: true },
      wear(
        /** @type {Actor} */ ({
          x: 160,
          y: 184,
          team: C.friend,
          health: 0.25,
          flat: K.rise([160, 184], C.friend, 0.85, rnd, 14),
        }),
      ),
      { ...foe([230, 178], 0.6), real: true },
    ],
    air: blow([206, 54], [94, 54]) + hit([94, 54]) + K.countedRays([230, 178], 3),
  });
extraRow(
  rows.length,
  "Floors: the kit on grass, hall, snow and the heavenly floor, on the ground a figure really has",
  [
    [
      kitOn(),
      "Grass (Training Ground), no disc, the sprite a stand-in, marks over it as the renderer paints them: the hand mote, the kept, the wipe and the lift, the brand; the pendulum and the thorns, the tall pane, the blade hand, the counted rays; the pool full and nearly dry, a rise. Light on dark olive: every mark reads by its light, the smudges by their grey.",
      TRAIN,
    ],
    [
      kitOn(),
      "Hall: the same on warm grey. The smudges are the one grey thing and still part from the floor by their curl and their shadow; the edged marks part by the warm edge.",
      HALL,
    ],
    [
      kitOn(),
      "Snow: the soft marks (wipe, mote, rise) lose some of their light against the cool grey and keep their shape; the thorns, pane, blade, brand and pendulum stand on the warm edge. The pool kept is glow and edge when full; nearly dry it is a small warm oval at the feet, inside the ring: faint, but there, and it is the thirty seconds' only warning.",
      SNOW,
    ],
    [
      kitOn(),
      "The heavenly floor, pale cream, the worst case: the pale arc of the wipe and the rise's column are nearly the floor's colour and read by the smudges, the pane and the body inside them; the thorns, pane, blade, brand and pendulum read by the #a87a2a edge; the rays by their flash ring. The pool's glow is gone here and its edge alone carries it, full and nearly dry.",
      HEAVENLY,
    ],
  ],
);
if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    26,
    "Holy remnant study (#6104): the cleanses, the signets and the rest, 19 Monk skills (Monk slice 6, epic #5273)",
    15,
  ) +
  text(
    LEFT,
    44,
    `${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.4x and 1.9x, game 1 px/unit. A: rows 1 to 5; B: rows 6 to 10; C: rows 11 to 14. Rings, bars, halos, floats: the renderer's`,
    10,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 58, h, 9, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 30,
    `heart ${HOLY.core} · light ${HOLY.light} · gold ${HOLY.gold} · edge ${HOLY.edge} · motes ${HOLY.mote} · smudge ${TONE.smudge} · hex ${VIOLET} and brass ${BRASS}: the renderer's`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 14,
    "soft is help, edged is harm · a mote at the hand: Energy, in or out · a knot with a mote: kept · a column: a rise · the remnant borrows, it does not invent",
    10,
    C.inkDim,
  ) +
  "</svg>";
const { out, bytes } = render("5273-holy-remnant-study", svg, W);
console.log(
  `${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)} (svg ${String(svg.length)} bytes)`,
);
