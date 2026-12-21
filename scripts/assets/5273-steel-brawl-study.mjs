// Study board for #5637: the Warrior's no-attribute skills, board M, the
// brawl (Distracting Blow, Distracting Strike, Skull Crack, Wild Blow,
// Symbolic Strike, Grapple, Frenzied Defense, Flurry, "For Great Justice!",
// "Coward!", "You're All Alone!", "On Your Knees!"). It sits on board L's
// shouts (`5273-steel-shouts-study.mjs`) and every board under it, and adds,
// through `steel-brawl-vocab.mjs`, only four things: the feint (A's parry
// alone, clamped), the clinch (K's push, A's fall under the foe, K's
// self-fall under the Warrior), a seventh plate shape and a tenth guard
// shape. Row 0 is the family language, rows 1-12 the skills (slice 1 rows
// 1-6, slice 2 rows 7-12), then the floors, the reads apart in two rows, the
// stack in two rows with reduced motion, the r+8 clamps with the foe due
// north and a neighbour on every side, the foe due south, and the band
// turned (Frenzied Defense's guard against B's nicks).
//
// The numbers on the board, checked against
// packages/game-core/src/skills/catalog/warrior.ts and statuses/warrior.ts
// (no attribute: nothing scales with rank):
//
//   skill                       cost    act    recharge  what it does
//   Distracting Blow            5e      1/2 s  10 s      no damage; interrupts
//   Distracting Strike          5e      1/2 s  15 s      no damage; interrupts; on Cracked Armor, disable 30 s
//   Skull Crack (elite)         6 adr   1/4 s  0 s       interrupts; on a spell, Dazed 15 s
//   Wild Blow                   5e      0 s    8 s       always crits, unblockable; ends a stance; lose all adrenaline
//   Symbolic Strike             4 adr   0 s    0 s       +12 per signet on the bar (max 70)
//   Grapple                     5e      3/4 s  8 s       touch; foe and self knocked down; lose your stance
//   Frenzied Defense            5e      0 s    10 s      stance 8 s; 75% block all attacks; double damage taken
//   Flurry                      5e      0 s    5 s       stance 5 s; attacks 33% faster, 25% less weapon damage
//   "For Great Justice!"        5e      0 s    45 s      self, 8 s; +1 strike of adrenaline per hit
//   "Coward!" (elite)           4 adr   0 s    4 s       one foe; knocked down if moving
//   "You're All Alone!" (elite) 5e      0 s    10 s      one foe; with no ally near it, Crippled and Weakness 8 s
//   "On Your Knees!"            6 adr   0 s    0 s       lose all adrenaline; an adjacent foe down: stances recharge
//
// Output: docs/art/5273-steel-brawl-study.png. Run from the repo root:
// node scripts/assets/5273-steel-brawl-study.mjs
//
// Every caption is wrapped by the lib and must fit the CAPTION_LINES
// budget; the script throws when one runs over. It also checks the feint's
// clamp at every degree round the foe and the nicks against the guards at
// every tenth of a degree of facing, and prints what it found.

import {
  C,
  body,
  f,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { plateOwner, steelBrawlVocab } from "./steel-brawl-vocab.mjs";
import { steelInterruptVocab } from "./steel-interrupt-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {import("./steel-brawl-vocab.mjs").PlateKind} PlateKind */

const S = 2;
const PW = 250;
const PH = 220;
const M = steelBrawlVocab(S);
const M2 = steelBrawlVocab(2.6); // the close-ups
const M1 = steelBrawlVocab(1); // game zoom
const R2 = steelInterruptVocab(S); // Ranger B: the pin, the daze, the lock pane
const R1 = steelInterruptVocab(1);
const { BODY, STEEL, TRAIN, HALL, WET_SAND, HEAVENLY, dir, add } = M;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_HARM = "#ff7b72";
const FLOAT_INFO = "#dfe7f1";
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };

// ---- the body as the renderer draws it ---------------------------------------

/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, band?: boolean,
 *   down?: boolean, bar?: boolean, health?: number, fade?: number }} Actor
 */

/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body (or the renderer's lying pose), the stance band, the marks
 * over it, the bar on top.
 * @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const V = steelBrawlVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += V.fallen([x, y], o.team);
  else s += body(x, y, Z, o.team, BODY);
  if (o.band && !o.down) s += V.band([x, y]);
  s += o.over ?? "";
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

// A melee pair, for the blows (A's spacing, the foe a little lower so A's edge tip clears its bar band); the shouts reach further.
const ME = /** @type {Pt} */ ([70, 142]);
const FOE = /** @type {Pt} */ ([140, 126]);
const FAR = /** @type {Pt} */ ([190, 108]);
const FACE = dir(ME, FAR);
// Grapple is a touch skill: the foe stands adjacent.
const NEAR = /** @type {Pt} */ ([156, 118]);
const RIGHT = /** @type {Pt} */ ([1, 0]);
const UPV = /** @type {Pt} */ ([0, -1]);
const DOWNV = /** @type {Pt} */ ([0, 1]);

/**
 * The Warrior at `c` facing `t`, its weapon posed, `mark` over the body.
 * @param {Pt} c @param {Pt} t @param {"wind" | "strike" | "rest"} pose @param {string} mark
 * @param {Partial<Actor>} [more]
 */
const warrior = (c, t, pose, mark, more = {}, V = M) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ...more,
    over: V.weapon(c, t, pose) + mark + (more.over ?? ""),
  });
/** A body lying: the renderer's knockdown pose, no weapon, no band. @param {Pt} c @param {Partial<Actor>} [more] */
const lying = (c, more = {}) =>
  /** @type {Actor} */ ({ x: c[0], y: c[1], team: C.friend, down: true, ...more });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** A foe mid-swing at `t`, the blade out toward `c`. @param {Pt} t @param {Pt} c */
const swinging = (t, c, /** @type {Partial<Actor>} */ more = {}, V = M) =>
  foe(t, { ...more, over: (more.over ?? "") + V.weapon(t, c, "strike", true) });
/** A friend at `p`, with `mark` over it. @param {Pt} p @param {Partial<Actor>} [more] */
const ally = (p, mark = "", more = {}) =>
  /** @type {Actor} */ ({
    x: p[0],
    y: p[1],
    team: C.friend,
    ...more,
    over: mark + (more.over ?? ""),
  });

/** A float over a body, as combat-feedback draws it. @param {Pt} t @param {string} s */
const float = (t, s, fill = FLOAT_INFO, Z = S) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#000" stroke-width="${f(1.6 * Z)}" paint-order="stroke">${s}</text>`;

/** The plain run-out: the mark at the middle of B's or C2's 300 ms fade. @param {string} s */
const fading = (s) => `<g opacity="0.4">${s}</g>`;

/** A small note on a panel, the study's stand-in for a state the client holds. */
const note = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
  text(x, y, s, 9, C.ink);

/** The renderer's cast bar under a body, `k` full. @param {Pt} c @param {number} k */
const castBar = (c, k, Z = S, fill = CAST) => {
  const w = 30 * Z,
    h = 3 * Z,
    top = c[1] + BODY * Z + 6 * Z;
  return (
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w * k)}" height="${f(h)}" fill="${fill}"/>`
  );
};
/** The renderer's cast glow at the weapon hand. @param {Pt} c @param {Pt} t */
const castGlow = (c, t, V = M) => {
  const h = V.hand(c, t);
  return `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="${f(V.u(4.5))}" fill="${CAST}" fill-opacity="0.35"/>`;
};
/** A foe's spell cast the swing cut short: its bar stopped, dimmed (the renderer's). @param {Pt} t */
const cutCast = (t, Z = S) => `<g opacity="0.45">${castBar(t, 0.55, Z, "#b39ddb")}</g>`;

/** The shout going out: the renderer's ring and C2's bark on it, along `v`. @param {Pt} c @param {Pt} v */
const shout = (c, v, k = 0.35, V = M) => V.shoutRing(c, k) + V.bark(c, v, k);
/** The bark toward a named foe, L2's take's bark (elite hairline), on the ring. @param {Pt} c @param {Pt} t */
const aimed = (c, t, k = 0.35, V = M) => V.shoutRing(c, k) + V.takeBark(c, t, k);

/** A's blow on the foe: the edge, the bite and the stamp. @param {Pt} c @param {Pt} t */
const blow = (c, t, o = {}, V = M) => V.edge(c, t, o) + V.stamp(t, c, 1) + V.bite(t, c, 1);
/** Skull Crack: A's edge with the elite hairline, the stamp, the bite at head height. @param {Pt} c @param {Pt} t */
const crack = (c, t, V = M) =>
  V.edge(c, t, { elite: true }) + V.stamp(t, c, 1) + V.bite(t, c, 1, V.head(t));

/** @typedef {{ name: string, beats: [string, string, string, string], captions: [string, string, string, string] }} Row */
/** @type {Row[]} */
const rows = [];

// 0 Family language ------------------------------------------------------------------
{
  /** @type {PlateKind[]} */
  const kinds = ["watch", "charge", "retreat", "shields", "limit", "fear", "justice"];
  const names = ["Watch", "Charge", "Retreat", "Shields", "Limit", "Fear Me", "Justice"];
  const grid = kinds.map((_, i) =>
    i < 4 ? /** @type {Pt} */ ([36 + i * 60, 56]) : /** @type {Pt} */ ([66 + (i - 4) * 60, 150]),
  );
  const g = /** @type {Pt} */ ([125, 104]);
  const cl = M.clinch(ME, NEAR, prng(1));
  rows.push({
    name: "Steel, the brawl: the feint, the clinch, the seventh plate and the tenth guard; everything else is boards A to L",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE, { over: cutCast(FOE) })],
        air: M.feint(FOE, ME) + float(FOE, "Interrupted", FLOAT_INFO),
      }),
      scene({
        ground: cl.ground,
        actors: [lying(ME), lying(NEAR, { team: C.foe })],
        air: cl.air,
      }),
      scene({
        Z: 1.6,
        actors: grid.map((p, i) =>
          ally(p, steelBrawlVocab(1.6).plate7(p, RIGHT, kinds[i] ?? "watch"), { bar: false }),
        ),
        air: grid.map((p, i) => note(p[0] - 14, p[1] + 36, names[i] ?? "")).join(""),
      }),
      scene({
        Z: 2.6,
        actors: [ally(g, M2.frenziedGuard(g), { bar: false, band: true })],
        air: note(12, 206, "the swallowtail at J's three places, 2.6x"),
      }),
    ],
    captions: [
      "The feint: A's parry alone at the foe's hand, keyed on `interrupted`, for the two Distracting attacks. No edge, no bite, no stamp: the swing did no harm, it stopped a hand. The cut cast bar and the float are the renderer's.",
      "The clinch (Grapple): K's push from the hand onto the foe's near rim, A's fall under the foe on its `knocked`, K's self-fall under the Warrior on its own `knocked`, ticks away from the foe, both with K's clamp. No hairline: not an elite.",
      "The seventh plate: \"For Great Justice!\" on L's plate, at L's place on the rim, engraved with crossed blades (an X). L's six beside it: the eye, the chevron out and in, the bracket, the capped bar, the sawtooth. A study-zoom read only.",
      "The tenth guard: Frenzied Defense on J's guard, the same shape at J's three places in B's band (the two flanks, 0.3 rad above level, and the bottom): a swallowtail, a stud with a V cut into its outer side. Not an elite: no hairline.",
    ],
  });
}

// 1 Distracting Blow ------------------------------------------------------------------
{
  rows.push({
    name: "Distracting Blow (5e, 1/2 s, 10 s): any melee weapon; deals no damage and interrupts the foe's action. The feint",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE, { over: cutCast(FOE) })],
        air: M.feint(FOE, ME) + float(FOE, "Interrupted", FLOAT_INFO),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE)],
        air: note(18, 206, "idle foe: interrupt-missed, no hit"),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE, { over: cutCast(FOE) })],
        air:
          M.feint(FOE, ME) +
          float(FOE, "-5", FLOAT_HARM) +
          note(18, 206, "under Signet of Strength"),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE, { over: cutCast(FOE) })],
        air: float(FOE, "Blocked", FLOAT_INFO) + note(18, 206, "blocked or missed: no effect runs"),
      }),
    ],
    captions: [
      "The swing cut a cast: the foe is a hit with `interrupted` and `damage` 0. `struck` drops it (steel-blows.ts:148-150), so the feint reads every hit with `interrupted`, never `struck`: A's parry alone. No cast look: a 1/2 s attack, as A's Disarm.",
      "A foe doing nothing: the server sends `interrupt-missed` and no hit (effects.ts:2809-2813), so nothing draws. No `emptyTarget`: a whiff on an idle foe is the weapon pose's. A cast bar stopping is never read as an interrupt.",
      "Under Signet of Strength the packet is `0 * ... + damageDelta` (weapon-attack.ts:781-791): a small `damage` lands and the hit is `struck`. Still the feint and only the feint: no edge, no bite, whatever the number.",
      "Blocked or missed (blind, dodge): the effect never runs, so no `interrupted` and no feint. The renderer's float says it. The scythe splash is not modelled (catalog :171-172) and draws nothing. The cut skill's id is folded into the boolean.",
    ],
  });
}

// 2 Distracting Strike ----------------------------------------------------------------
{
  rows.push({
    name: "Distracting Strike (5e, 1/2 s, 15 s): no damage, interrupts; if the foe has Cracked Armor, the skill it cut is disabled 30 s",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE, { over: cutCast(FOE) })],
        air: M.feint(FOE, ME) + float(FOE, "Interrupted", FLOAT_INFO),
      }),
      scene({
        actors: [
          warrior(ME, FOE, "strike", ""),
          foe(FOE, { over: cutCast(FOE) + M.cracked(FOE, prng(21)) }),
        ],
        air: M.feint(FOE, ME) + R2.pane(FOE) + note(18, 206, "Cracked Armor: skill-disabled"),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE, { over: M.cracked(FOE, prng(22)) })],
        air: note(18, 206, "idle foe: nothing, no disable"),
      }),
      scene({
        actors: [
          warrior([56, 80], [132, 80], "strike", ""),
          foe([132, 80], { over: cutCast([132, 80]) }),
          warrior([56, 176], [132, 176], "strike", ""),
          foe([132, 176], { over: cutCast([132, 176]) }),
        ],
        air:
          M.feint([132, 80], [56, 80]) +
          M.feint([132, 176], [56, 176]) +
          note(170, 84, "Distracting Blow") +
          note(170, 180, "Distracting Strike"),
      }),
    ],
    captions: [
      "As Distracting Blow: the feint on the hit with `interrupted`, `damage` 0, read outside `struck`. The two Distracting attacks are one look; the skill bar says which.",
      "On Cracked Armor the cut skill is disabled: a `skill-disabled`, drawn by the lock layer (skill-locks.ts:191-200), here its grey pane at the hand slot. The Cracked Armor test is the server's (`target-has-status`, effects.ts:3454); the foe's cue is the renderer's.",
      "A foe doing nothing: `interrupt-missed`, no hit, no disable. The Cracked Armor cue stays the renderer's; nothing of ours. The 30 s is an amount and is never drawn.",
      "Side by side: the same feint, the same place. The study gives them no shape of their own: the difference is in data (the disable on Cracked Armor), and the lock layer already shows it.",
    ],
  });
}

// 3 Skull Crack -----------------------------------------------------------------------
{
  rows.push({
    name: "Skull Crack (elite, 6 adrenaline, 1/4 s): any melee; interrupts any action; if that was a spell, Dazed 15 s. The bite at head height",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "strike", ""), swinging(FOE, ME)],
        air: crack(ME, FOE) + M.feint(FOE, ME) + float(FOE, "-41", FLOAT_HARM),
      }),
      scene({
        actors: [
          warrior(ME, FOE, "strike", ""),
          foe(FOE, { over: cutCast(FOE) + M.dazed(FOE, 0.3) }),
        ],
        air: crack(ME, FOE) + M.feint(FOE, ME) + float(FOE, "-41", FLOAT_HARM),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE)],
        air:
          crack(ME, FOE) + float(FOE, "-41", FLOAT_HARM) + note(18, 206, "idle foe: the blow only"),
      }),
      scene({
        actors: [
          warrior(ME, FOE, "strike", ""),
          foe(FOE, { over: cutCast(FOE) + M.dazed(FOE, 0.3) }),
        ],
        air:
          crack(ME, FOE) +
          M.feint(FOE, ME) +
          R2.daze(FOE, ME, M.hand(FOE, ME)) +
          note(18, 206, "alternative: Ranger B's daze stars"),
      }),
    ],
    captions: [
      "A's blow at the skill id's weight: the edge with the elite's gold hairline, the stamp, and the bite at head height, as Headbutt's (`at: \"head\"`, steel-blows.ts:661-665); then the parry on `interrupted`, clamped as the feint is. A swing cut short.",
      "A spell cut short: `applied` holds `dazed` (the `interrupted-spell` test, effects.ts:3791-3795). The Dazed cue is the renderer's (`body-conditions.ts`), and nothing of ours keys on it, as board H decided for its Dazed. `critical` is the renderer's tint.",
      "A foe doing nothing: `interrupt-missed`, so no `interrupted` and no parry; the blow still lands (`damage`, struck). The adrenaline cost is not on the frame and changes nothing.",
      "The alternative (rejected): Ranger B's three daze stars thrown from the hand to the head, then the cue. A second profession's mark on a Warrior, for a fact the renderer's cue already carries.",
    ],
  });
}

// 4 Wild Blow ------------------------------------------------------------------------
{
  const tiger = M.teeth(FOE, dir(FOE, ME), { kind: "claw" });
  rows.push({
    name: "Wild Blow (5e, 8 s): any melee; always a critical hit, unblockable; ends the foe's stance; lose all adrenaline. E's crit mark and breaker",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE)],
        air: blow(ME, FOE) + M.crit(FOE, ME) + float(FOE, "-52", FLOAT_HARM),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE, { band: true, over: fading(tiger) })],
        air: blow(ME, FOE) + M.crit(FOE, ME) + M.unstance(FOE, ME) + float(FOE, "-52", FLOAT_HARM),
      }),
      scene({
        actors: [
          warrior(ME, FOE, "strike", ""),
          foe(FOE, { band: true, over: fading(M.frenziedGuard(FOE)) }),
        ],
        air: blow(ME, FOE) + M.crit(FOE, ME) + M.unstance(FOE, ME) + float(FOE, "-104", FLOAT_HARM),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE)],
        air: float(FOE, "Miss", FLOAT_INFO) + note(18, 206, "blind or dodged: no effect runs"),
      }),
    ],
    captions: [
      "A's plain blow, and E's crit mark on every hit: `criticalWhen: \"always\"` makes `critical` true each time (combat-feedback.ts:369). The lost adrenaline is not on the wire (`adrenaline-gained` is dropped, wire.ts:481-483; no loss event): cut.",
      "Into a foe in Tiger Stance: `removedIds` holds the stance on the struck hit (combat-feedback.ts:455-462), so E's breaker throws the ring's pieces along the swing, as Whirling Axe's (steel-sweeps.ts:240-253). A blow took the stance, so it breaks.",
      "Into Frenzied Defense: no block, because the swing simply lands (unblockable is on no frame field, as K's Soldier's Strike); the crit mark, the breaker, the guard's own plain end. The doubled hit is the bigger float, nothing more.",
      "A miss (blind, a dodge): the effect never runs, no stance ends, no mark. The renderer's float says it. K's Shove plays a plain end because its push is no blow; Wild Blow is a blow: the two rules agree.",
    ],
  });
}

// 5 Symbolic Strike ------------------------------------------------------------------
{
  rows.push({
    name: "Symbolic Strike (4 adrenaline): any melee; +12 damage for each signet on the bar, at most 70. A's plain blow",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE)],
        air: blow(ME, FOE) + float(FOE, "-26", FLOAT_HARM) + note(18, 206, "no signet on the bar"),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE)],
        air:
          blow(ME, FOE) + float(FOE, "-62", FLOAT_HARM) + note(18, 206, "three signets on the bar"),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE)],
        air:
          blow(ME, FOE) +
          float(FOE, "-88", FLOAT_HARM) +
          note(18, 206, "a crit: the renderer's tint"),
      }),
      scene({
        actors: [warrior(ME, FOE, "strike", ""), foe(FOE)],
        air: float(FOE, "Blocked", FLOAT_INFO) + note(18, 206, "blocked: nothing"),
      }),
    ],
    captions: [
      "A's plain blow at one weight, from the skill id: the edge, the bite at the chest, the stamp. No signet on the bar: the bonus is 0 and the look is the same.",
      "Three signets on the bar: +36, and the same blow. The count (`bar-skills`) and the bonus are amounts and are on no frame; the float carries the number.",
      "A crit is `critical` on the hit and the renderer's crit tint and slide; Symbolic Strike has no crit of its own, so no crit mark (E's is for the skills that crit by rule). Nothing scales.",
      "Blocked or missed: no hit, no mark; the float says it.",
    ],
  });
}

// 6 Grapple --------------------------------------------------------------------------
{
  const both = M.clinch(ME, NEAR, prng(61));
  const foeOnly = M.clinch(ME, NEAR, prng(62), { selfDown: false });
  const none = M.clinch(ME, NEAR, prng(63), { foeDown: false, selfDown: false });
  const frenzy =
    M.teeth(NEAR, dir(NEAR, ME), { n: 3, kind: "tooth" }) + M.nicks(NEAR, dir(NEAR, ME));
  rows.push({
    name: "Grapple (5e, 3/4 s, 8 s): touch skill; the foe and the Warrior are knocked down, foe first; the Warrior loses its stance. The clinch",
    beats: [
      scene({
        actors: [warrior(ME, NEAR, "wind", "", { over: castGlow(ME, NEAR) }), foe(NEAR)],
        air: castBar(ME, 0.6),
      }),
      scene({
        ground: both.ground,
        actors: [lying(ME), lying(NEAR, { team: C.foe })],
        air: both.air,
      }),
      scene({
        ground: foeOnly.ground,
        actors: [
          warrior(ME, NEAR, "rest", fading(M.footing(ME, "balanced")), { band: true }),
          lying(NEAR, { team: C.foe, over: frenzy }),
        ],
        air: foeOnly.air + note(18, 206, "Balanced Stance: the Warrior stays up"),
      }),
      scene({
        ground: none.ground,
        actors: [
          warrior(ME, NEAR, "rest", fading(M.footing(ME, "balanced")), { band: true }),
          foe(NEAR, { band: true, over: M.footing(NEAR, "balanced") }),
        ],
        air: none.air + note(18, 206, "neither falls: the push alone"),
      }),
    ],
    captions: [
      "The cast, 3/4 s: a real cast bar and the renderer's glow at the hand, nothing of ours, as K's Shove's. An interrupted cast resolves nothing (`cancelCast`, effects.ts:1238-1249): no Grapple message, no impact.",
      "Both fall: each body is a hit with `knocked` (combat-feedback.ts:406-407, no caster check), the Warrior's at `casterFeet`. K's push onto the foe (never onto the Warrior's own hit), A's fall under it, K's self-fall under the Warrior; `hitBounds`.",
      "The Warrior in Balanced Stance, the foe in Frenzy: the foe falls, its Frenzy stays on (Grapple strips only the caster's). The Warrior stays up: no hit, so its `removedIds` is dropped, and Balanced's own plain end plays (a strip, `spentBy` null). No breaker.",
      "Neither can fall (a foe in Balanced Stance or already down): no `knocked` anywhere, so without `emptyTarget` nothing would play. With it the foe is a `targeted` hit and the push lands alone. The Warrior's lost stance still plays its own end.",
    ],
  });
}

// 7 Frenzied Defense ---------------------------------------------------------------
{
  const v = dir(ME, FOE);
  rows.push({
    name: "Frenzied Defense (5e, 10 s): stance, 8 s; 75% chance to block every attack; the Warrior takes double damage. The tenth guard",
    beats: [
      scene({
        actors: [warrior(ME, FOE, "rest", M.frenziedGuard(ME), { band: true }), foe(FOE)],
      }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", M.frenziedGuard(ME) + M.guardFlare(ME, v, [FOE]), {
            band: true,
          }),
          swinging(FOE, ME),
        ],
        air: float(ME, "Blocked", FLOAT_INFO),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", M.frenziedGuard(ME), { band: true }), swinging(FOE, ME)],
        air: float(ME, "-58", FLOAT_HARM) + note(18, 206, "a hit lands, doubled: the float"),
      }),
      scene({
        actors: [warrior(ME, FOE, "rest", fading(M.frenziedGuard(ME)), { band: true }), foe(FOE)],
        air: note(18, 206, "run out, or stripped"),
      }),
    ],
    captions: [
      "Worn: J's guard with its tenth outline, the swallowtail, at J's three places in B's band. At game zoom it reads as \"a guard stance\", as J's nine do; the icon names it. B's nicks for the doubled damage are dropped: they meet the flank guards (row 20).",
      "A block (`attack-blocked`) or a miss: `guardBeat` (skill-signatures.ts:535, 250 ms) and J's flare, A's guard unchanged, on the place nearest the facing whose spark and splinters clear every bar band. It never says which status took the block.",
      "A hit that lands is doubled (`damageTakenMultiplier: 2`): which hit was doubled is on no frame, and the ×2 is an amount. The float is bigger, nothing more. The 75% is never drawn.",
      "B's 300 ms fade when it runs out, is replaced, or is stripped (`spentBy` null). Grapple's own strip of it is the same plain end. Stances are one at a time: never with Flurry.",
    ],
  });
}

// 8 Flurry ---------------------------------------------------------------------------
{
  const run = /** @type {Pt} */ ([0.9, -0.44]);
  const mid = /** @type {Pt} */ ([120, 130]);
  rows.push({
    name: "Flurry (5e, 5 s): stance, 5 s; attacks 33% faster; 25% less weapon damage. B's plain tooth, no extra",
    beats: [
      scene({
        actors: [
          warrior(ME, FOE, "rest", M.teeth(ME, FACE, { kind: "tooth" }), { band: true }),
          foe(FOE),
        ],
      }),
      scene({
        actors: [
          ally(mid, M.streaks(mid, run) + M.teeth(mid, run, { kind: "tooth" }), { band: true }),
        ],
        air: note(18, 206, "moving: the renderer's streaks"),
      }),
      scene({
        actors: [
          warrior([64, 92], [184, 92], "rest", M.teeth([64, 92], RIGHT, { kind: "tooth" }), {
            band: true,
            bar: false,
          }),
          warrior(
            [64, 178],
            [184, 178],
            "rest",
            M.teeth([64, 178], RIGHT, { kind: "tooth" }) + M.nicks([64, 178], RIGHT),
            { band: true, bar: false },
          ),
        ],
        air: note(118, 96, "Flurry") + note(118, 182, "B2's Frenzy: teeth and nicks"),
      }),
      scene({
        actors: [
          warrior(ME, FOE, "rest", fading(M.teeth(ME, FACE, { kind: "tooth" })), { band: true }),
          foe(FOE),
        ],
        air: note(18, 206, "run out"),
      }),
    ],
    captions: [
      'Worn: B\'s teeth, the plain steel tooth with no extra: `steelStance({ teeth: "tooth", elite: false })` (steel-stances.ts:477), a combination no shipped stance uses. It needs no new code. The 33% and the 25% are amounts.',
      "Moving: the renderer's speed streaks behind a stanced body (arena-scene.ts:6366); `moving` and `facing` place the teeth, as for every B stance. The faster swing is the renderer's weapon pose.",
      'Flurry against B2\'s Frenzy: the same teeth; Frenzy adds the nicks. At game zoom Flurry is "an attack-speed stance", as Frenzy, Tiger and Burst of Aggression are; the icon says which.',
      "B's 300 ms fade when it runs out or is replaced; a strip (Grapple, Wild Blow's breaker) is the plain end or E's breaker, as the boards before rule.",
    ],
  });
}

// 9 "For Great Justice!" -------------------------------------------------------------
{
  const v = FACE;
  const drill = M.drill(ME, dir(ME, FOE), "teeth", { lit: true });
  rows.push({
    name: '"For Great Justice!" (5e, 45 s): self shout; for 8 s each hit with an attack gives 1 more strike of adrenaline. The seventh plate',
    beats: [
      scene({
        ground: shout(ME, v),
        actors: [warrior(ME, FAR, "rest", M.plate7(ME, v, "justice")), foe(FAR)],
        air: M.shoutChevron(ME, 0.3),
      }),
      scene({
        actors: [
          warrior(
            ME,
            FOE,
            "strike",
            drill + M.plateFor(ME, dir(ME, FOE), ["for-great-justice", "soldiers-stance"]),
            {
              band: true,
            },
          ),
          foe(FOE),
        ],
        air:
          blow(ME, FOE) +
          float(FOE, "-30", FLOAT_HARM) +
          note(18, 206, "Soldier's Stance: the drill lit"),
      }),
      scene({
        actors: [
          warrior(ME, FAR, "rest", M.plateFor(ME, v, ["charge", "for-great-justice"])),
          foe(FAR),
        ],
        air: note(
          18,
          206,
          `with "Charge!": owner ${plateOwner(["charge", "for-great-justice"]) ?? ""}`,
        ),
      }),
      scene({
        actors: [warrior(ME, FAR, "rest", fading(M.plate7(ME, v, "justice"))), foe(FAR)],
        air: note(18, 206, "run out, no other plate worn"),
      }),
    ],
    captions: [
      "The shout: C2's bark along the facing on the renderer's ring and its chevron, and the seventh plate on the shouter alone: `casterApplied`, or the shouter as a `marked` hit once the status has an `onBody` (combat-feedback.ts:400-402, :510).",
      "Worn, with K's drill: a `shout`-category status lights Soldier's Stance's teeth, and the plate beside them keeps L's rule that a lit drill has a shout mark. Every strike is dropped (wire.ts:481-483): nothing says a hit paid more.",
      "With a neighbour's \"Charge!\": one plate, Charge's, because `charge` sorts first in `worn`. `for-great-justice` sorts after `fear-me` and before `retreat`, so it owns the plate only without those two. L's rally list becomes seven ids, in one place.",
      "Run out: C2's 300 ms fade, and only when no other plate status is left in the last worn frame (L's end rule); otherwise the next owner takes the plate on the next frame. The 8 s is an amount.",
    ],
  });
}

// 10 "Coward!" ----------------------------------------------------------------------
{
  // The foe close enough that its fall stays in the panel.
  const CF = /** @type {Pt} */ ([166, 106]);
  const runV = /** @type {Pt} */ ([-1, 0.3]);
  rows.push({
    name: '"Coward!" (elite, 4 adrenaline, 4 s): shout at one foe; if it is moving, it is knocked down. The bark to it, L\'s sweep on one foe',
    beats: [
      scene({
        ground: aimed(ME, CF) + M.sweep(ME, CF, prng(101), [ME]),
        actors: [warrior(ME, CF, "rest", ""), lying(CF, { team: C.foe })],
      }),
      scene({
        ground: aimed(ME, CF),
        actors: [warrior(ME, CF, "rest", ""), foe(CF)],
        air: note(18, 206, "standing: the bark to it only"),
      }),
      scene({
        ground: aimed(ME, CF),
        actors: [
          warrior(ME, CF, "rest", ""),
          foe(CF, { band: true, over: M.footing(CF, "balanced") + M.streaks(CF, runV) }),
        ],
        air: note(18, 206, "running in Balanced Stance: no fall"),
      }),
      scene({
        ground: aimed(ME, CF),
        actors: [warrior(ME, CF, "rest", ""), lying(CF, { team: C.foe })],
        air: note(18, 206, "already down: the bark only"),
      }),
    ],
    captions: [
      "A running foe: the bark toward it with the elite's hairline (`emptyTarget`, `targeted`, as L2's Victory Is Mine!), then L's sweep under it on `knocked`: A's fall, its ticks thrown away from `shoutedFrom.at`, K's clamp. No bite, no edge.",
      'A standing foe: the splash sends nothing, so without `emptyTarget` the impact would play nothing at all. With it the foe is always a `targeted` hit, and the bark turns to it. "Moving" (`target-moving`) is the server\'s and is never guessed.',
      "A running foe in Balanced Stance: the knockdown is stopped with no event (`preventsKnockdown`, effects.ts:2825): the bark to it only. The streaks and the sole are the renderer's and K's.",
      "A foe already down: no knockdown (`canBeKnockedDown`, effects.ts:1187), no `knocked`: the bark only. The frame has no `area`, so its `at` is the first hit; the bark rides `shoutedFrom` either way.",
    ],
  });
}

// 11 "You're All Alone!" -----------------------------------------------------------
{
  const pet = /** @type {Pt} */ ([212, 170]);
  const cues = M.crippleDust(FAR, [1, 0]) + M.weakWeapon(FAR, ME);
  rows.push({
    name: '"You\'re All Alone!" (elite, 5e, 10 s): shout at one foe; if no ally of it is near, Crippled and Weakness 8 s. The bark to it alone',
    beats: [
      scene({
        ground: aimed(ME, FAR),
        actors: [warrior(ME, FAR, "rest", ""), foe(FAR, { over: cues })],
      }),
      scene({
        ground: aimed(ME, FAR),
        actors: [warrior(ME, FAR, "rest", ""), foe(FAR), foe(pet, { bar: false })],
        air: note(18, 206, "a pet beside it: the bark only"),
      }),
      scene({
        ground: aimed(ME, FAR, 0.35),
        actors: [warrior(ME, FAR, "rest", ""), foe(FAR, { over: cues })],
        air: M.hamstring(ME, FAR) + note(18, 206, "alternative: H's hamstring, rejected"),
      }),
      scene({
        actors: [warrior(ME, FAR, "rest", ""), foe(FAR, { over: fading(cues) })],
        air: note(18, 206, "8 s later: the cues' own end"),
      }),
    ],
    captions: [
      "A lone foe: the bark toward it with the elite's hairline (`emptyTarget`, `targeted`), then only the renderer's Crippled and Weakness cues on `applied` (combat-feedback.ts:362, :403-405). Nothing of ours on the foe.",
      'A foe with company (here its pet, which counts as an ally): "alone" (`target-alone`, effects.ts:3413-3420) is the server\'s test over `surroundings` and is on no frame; nothing comes, and the bark to it is the whole look. Never guessed from positions.',
      "The alternative (rejected): H's hamstring under the cues. H's is a blade's cut; this is a shout, and nothing struck the foe. The cues already say Crippled and Weakness.",
      "The conditions run out on their own: the cues' end, the renderer's. The 8 s is an amount and is never drawn.",
    ],
  });
}

// 12 "On Your Knees!" ----------------------------------------------------------------
{
  const adj = /** @type {Pt} */ ([142, 120]);
  rows.push({
    name: '"On Your Knees!" (6 adrenaline): self shout; lose all adrenaline; if any adjacent foe is knocked down, all your stances recharge',
    beats: [
      scene({
        ground: shout(ME, FACE),
        actors: [warrior(ME, adj, "rest", ""), lying(adj, { team: C.foe })],
        air: M.shoutChevron(ME, 0.3) + note(18, 206, "a foe down beside it"),
      }),
      scene({
        ground: shout(ME, FACE),
        actors: [warrior(ME, adj, "rest", ""), foe(adj)],
        air: M.shoutChevron(ME, 0.3) + note(18, 206, "nobody down: the same bark"),
      }),
      scene({
        ground: shout(ME, FACE),
        actors: [warrior(ME, adj, "rest", "", { band: true }), lying(adj, { team: C.foe })],
        air:
          M.shoutChevron(ME, 0.3) +
          `<circle cx="${f(ME[0])}" cy="${f(ME[1])}" r="${f(M.u(BODY + 30))}" fill="none" stroke="#ff7b72" stroke-width="1.5" stroke-dasharray="4 3"/>` +
          note(18, 206, "alternative: an adjacent read, rejected"),
      }),
      scene({
        actors: [warrior(ME, adj, "rest", ""), lying(adj, { team: C.foe })],
        air: note(18, 206, "the recharge: the skill bar's"),
      }),
    ],
    captions: [
      "The bark along the facing on the renderer's ring and its chevron, every time. A foe down beside it: the stances recharge, but `recharge-others` pushes no event (effects.ts:4247-4248), so nothing more draws here.",
      "Nobody down: the same bark. The use is `onCaster` with no hit, so the art plays at the caster (`playsAtCaster`). The adjacency test (`foes-within`, `AREA_ADJACENT`, `knockedDown: true`) is the server's.",
      "The alternative (rejected): a render-only read of a fallen foe within adjacent range from the snapshot. Its distance test can disagree with the server's `AREA_ADJACENT` at the edge (dashed), and the payoff, stances recharged, is the skill bar's.",
      "The recharge shows on the skill bar; the lost adrenaline is not on the wire. Nothing worn, so no end.",
    ],
  });
}

// ---- the board -------------------------------------------------------------------------

const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 7; // the longest caption on this board; a line past the budget lands on the next row's title
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 8;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the swing, the cast or the shout",
  "worn, or the payoff",
  "the other case",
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

/** The kit on a floor: the feint, the clinch, the seventh plate, the tenth guard. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([36, 58]),
    b = /** @type {Pt} */ ([112, 40]),
    c = /** @type {Pt} */ ([40, 172]),
    d = /** @type {Pt} */ ([112, 160]),
    e = /** @type {Pt} */ ([198, 58]),
    g = /** @type {Pt} */ ([198, 168]);
  const cl = M1.clinch(c, d, prng(5));
  return scene({
    Z: 1.4,
    ground: cl.ground,
    actors: [
      warrior(a, b, "strike", "", { bar: false }, steelBrawlVocab(1.4)),
      foe(b, { bar: false }),
      lying(c, { bar: false }),
      lying(d, { team: C.foe, bar: false }),
      ally(e, steelBrawlVocab(1.4).plate7(e, RIGHT, "justice"), { bar: false }),
      ally(g, steelBrawlVocab(1.4).frenziedGuard(g), { bar: false, band: true }),
    ],
    air: steelBrawlVocab(1.4).feint(b, a) + cl.air,
  });
};

extraRow(
  rows.length,
  "Floors: the kit (the feint, the clinch, the seventh plate, the tenth guard) on the palest and darkest shipped floors",
  [
    [
      kitOn(),
      `heavenly ground ${HEAVENLY.fill}: pale steel on pale stone is the family's risk. The parry's blades and the plate and guard keep A's iron outline; the falls' iron-dark rings are the strongest thing here.`,
      HEAVENLY,
    ],
    [
      kitOn(),
      `wet sand ${WET_SAND.fill}: the plate is inside the body's own disc, so the floor never touches it. The guard sits in the band on the floor's side of the edge and holds by its outline; the parry's spark is the brightest mark.`,
      WET_SAND,
    ],
    [
      kitOn(),
      `Training Ground grass ${TRAIN.fill}: the steel and the lit edges carry everything; the falls' pale rims hold the rings on the grass (the dark-decals rule, #5273 QA). The push's chevrons hold on the green.`,
      TRAIN,
    ],
    [
      kitOn(),
      `the hall ${HALL.fill}, the darkest floor: the family's best. The parry's spark and the plate's lit edge are the brightest things; no warm note but the elite gold, which M uses only on its three elites.`,
      HALL,
    ],
  ],
);

// Reads apart, the steel ---------------------------------------------------------------
{
  const cells = /** @type {Array<[Pt, Pt]>} */ ([
    [
      [40, 66],
      [75, 58],
    ],
    [
      [160, 66],
      [195, 58],
    ],
    [
      [40, 172],
      [75, 164],
    ],
    [
      [160, 172],
      [195, 164],
    ],
  ]);
  const cell = (/** @type {number} */ i) => cells[i] ?? [ME, FOE];
  const [a0, b0] = cell(0);
  const [a1, b1] = cell(1);
  const [a2, b2] = cell(2);
  const [a3, b3] = cell(3);
  const lbl = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
    text(x, y, s, 9, C.ink);
  const W1 = (/** @type {Pt} */ c, /** @type {Pt} */ t, pose = /** @type {const} */ ("strike")) =>
    warrior(c, t, pose, "", { bar: false }, M1);

  // The feint against A's Disarm, E's axe interrupt and Ranger B's pin.
  const feints = scene({
    Z: 1,
    actors: [
      W1(a0, b0),
      foe(b0, { bar: false }),
      W1(a1, b1),
      foe(b1, { bar: false }),
      W1(a2, b2),
      foe(b2, { bar: false }),
      foe(b3, { bar: false }),
    ],
    air:
      M1.feint(b0, a0) +
      blow(a1, b1, {}, M1) +
      M1.feint(b1, a1) +
      M1.chop(a2, b2) +
      M1.breakCast(b2, a2) +
      R1.pin(b3, a3) +
      lbl(14, 100, "M feint") +
      lbl(134, 100, "A Disarm") +
      lbl(14, 206, "E axe interrupt") +
      lbl(134, 206, "Ranger B pin"),
  });

  // Skull Crack against A's Headbutt and a plain blow; and the elite hairline.
  const crackR = scene({
    Z: 1,
    actors: [
      W1(a0, b0),
      foe(b0, { bar: false }),
      W1(a1, b1, "rest"),
      foe(b1, { bar: false }),
      W1(a2, b2),
      foe(b2, { bar: false }),
      W1(a3, b3),
      foe(b3, { bar: false }),
    ],
    air:
      crack(a0, b0, M1) +
      M1.feint(b0, a0) +
      M1.brow(a1, b1) +
      M1.stamp(b1, a1, 1.4) +
      M1.bite(b1, a1, 1, M1.head(b1)) +
      blow(a2, b2, {}, M1) +
      crack(a3, b3, M1) +
      lbl(14, 100, "M Skull Crack") +
      lbl(134, 100, "A Headbutt") +
      lbl(14, 206, "a plain blow") +
      lbl(134, 206, "Skull Crack, idle foe"),
  });

  // Wild Blow against E's Whirling Axe and K's Shove on a foe in a stance.
  const tooth = (/** @type {Pt} */ t, /** @type {Pt} */ c) =>
    M1.teeth(t, dir(t, c), { kind: "claw" });
  const wild = scene({
    Z: 1,
    ground: M1.fall(b2, a2, prng(141), [a2]),
    actors: [
      W1(a0, b0),
      foe(b0, { bar: false, band: true, over: fading(tooth(b0, a0)) }),
      W1(a1, b1),
      foe(b1, { bar: false, band: true, over: fading(tooth(b1, a1)) }),
      W1(a2, b2, "rest"),
      lying(b2, { team: C.foe, bar: false }),
      W1(a3, b3),
      foe(b3, { bar: false }),
    ],
    air:
      blow(a0, b0, {}, M1) +
      M1.crit(b0, a0) +
      M1.unstance(b0, a0) +
      M1.chop(a1, b1) +
      M1.crit(b1, a1) +
      M1.unstance(b1, a1) +
      M1.push(a2, b2) +
      blow(a3, b3, {}, M1) +
      M1.crit(b3, a3) +
      lbl(14, 100, "M Wild Blow, stance") +
      lbl(134, 100, "E Whirling Axe") +
      lbl(14, 206, "K Shove: plain end") +
      lbl(134, 206, "Wild Blow, no stance"),
  });

  // The clinch against K's Shove and K's self-fall.
  const c0 = M1.clinch(a0, b0, prng(151));
  const c3 = M1.clinch(a3, b3, prng(154), { foeDown: false, selfDown: false });
  const clinchR = scene({
    Z: 1,
    ground: c0.ground + M1.fall(b1, a1, prng(152), [a1]) + M1.selfFall(a2, b2, prng(153)),
    actors: [
      lying(a0, { bar: false }),
      lying(b0, { team: C.foe, bar: false }),
      W1(a1, b1, "rest"),
      lying(b1, { team: C.foe, bar: false }),
      lying(a2, { bar: false }),
      foe(b2, { bar: false }),
      W1(a3, b3, "rest"),
      foe(b3, { bar: false }),
    ],
    air:
      c0.air +
      M1.push(a1, b1) +
      M1.stamp(b2, a2, 1.4) +
      M1.bite(b2, a2, 1.2) +
      c3.air +
      lbl(14, 100, "M clinch") +
      lbl(134, 100, "K Shove") +
      lbl(14, 206, "K self-fall") +
      lbl(134, 206, "clinch, nobody falls"),
  });

  extraRow(
    rows.length + 1,
    "Reads apart, the steel: the feint, Skull Crack, Wild Blow and the clinch against their neighbours, all at game zoom, 1 px/unit",
    [
      [
        feints,
        "The feint is the parry alone: two blades crossing at the foe's hand and a spark, nothing at the chest. A's Disarm adds the edge and the bite; E's axe interrupt is the chop with its spark and shards; Ranger B's pin is a shaft through the hand.",
        STUDY,
      ],
      [
        crackR,
        "Skull Crack: the edge (gold-haired) and the bite at head height, the parry at the hand. Headbutt has no edge, only the brow over the caster's head; a plain blow bites at the chest. The bite's height is the body-scale read.",
        STUDY,
      ],
      [
        wild,
        "Wild Blow on a stance: A's blow, the crit flash and E's breaker; Whirling Axe is the same break under an axe's chop. K's Shove takes a stance with a push and lets it fade: no breaker. With no stance, Wild Blow is the blow and the crit flash.",
        STUDY,
      ],
      [
        clinchR,
        "The clinch: the push and two falls, one under each body. K's Shove: the push and one fall, under the foe. K's self-fall: a fall under the Warrior and a heavy blow on the foe. Nobody falls: the push alone, Shove's look without its gold hairline.",
        STUDY,
      ],
    ],
  );
}

// Reads apart, the voice and the stance ------------------------------------------------
{
  const lbl = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) =>
    text(x, y, s, 9, C.ink);
  const W1 = (/** @type {Pt} */ c, /** @type {Pt} */ t, pose = /** @type {const} */ ("rest")) =>
    warrior(c, t, pose, "", { bar: false }, M1);
  const aim1 = (/** @type {Pt} */ c, /** @type {Pt} */ t) =>
    M1.shoutRing(c, 0.3) + M1.takeBark(c, t, 0.3);
  const bark1 = (/** @type {Pt} */ c, /** @type {Pt} */ v, rise = false) =>
    M1.shoutRing(c, 0.3) + M1.bark(c, v, 0.3, { rise });

  // "Coward!" against "None Shall Pass!" and F's knockdown.
  const p = /** @type {Array<[Pt, Pt]>} */ ([
    [
      [26, 62],
      [92, 44],
    ],
    [
      [150, 62],
      [216, 44],
    ],
    [
      [26, 168],
      [92, 150],
    ],
    [
      [150, 168],
      [216, 150],
    ],
  ]);
  const at = (/** @type {number} */ i) => p[i] ?? [ME, FOE];
  const [a0, b0] = at(0);
  const [a1, b1] = at(1);
  const [a2, b2] = at(2);
  const [a3, b3] = at(3);
  const coward = scene({
    Z: 1,
    ground:
      aim1(a0, b0) +
      M1.sweep(a0, b0, prng(161)) +
      bark1(a1, RIGHT) +
      M1.sweep(a1, b1, prng(162)) +
      M1.slam(b2, a2, prng(163)),
    actors: [
      W1(a0, b0),
      lying(b0, { team: C.foe, bar: false }),
      W1(a1, add(a1, RIGHT, 40)),
      lying(b1, { team: C.foe, bar: false }),
      W1(a2, b2, "strike"),
      lying(b2, { team: C.foe, bar: false }),
      W1(a3, b3),
      foe(b3, { bar: false }),
    ],
    air:
      M1.smash(a2, b2) +
      M1.print(b2, a2) +
      aim1(a3, b3) +
      lbl(14, 100, "M Coward!, running") +
      lbl(134, 100, "L None Shall Pass!") +
      lbl(14, 206, "F knockdown") +
      lbl(134, 206, "M Coward!, standing"),
  });

  // "You're All Alone!" against Victory Is Mine! and You Will Die; "On Your Knees!" against I Meant to Do That!.
  const alone = scene({
    Z: 1,
    ground: aim1(a0, b0) + aim1(a1, b1) + bark1(a2, RIGHT) + bark1(a3, RIGHT, true),
    actors: [
      W1(a0, b0),
      foe(b0, { bar: false, over: M1.crippleDust(b0, [1, 0]) + M1.weakWeapon(b0, a0) }),
      W1(a1, b1, "rest"),
      foe(b1, { bar: false }),
      W1(a2, add(a2, RIGHT, 40)),
      lying(add(a2, RIGHT, 32), { team: C.foe, bar: false }),
      lying(a3, { bar: false }),
    ],
    air:
      M1.take(a1, b1, { healed: true, energy: true }) +
      lbl(14, 100, "M All Alone!") +
      lbl(134, 100, "L Victory Is Mine!") +
      lbl(14, 206, "M On Your Knees!") +
      lbl(134, 206, "C2 I Meant to Do That!"),
  });

  // The seventh plate against L's six, at game zoom, and the drill pairing.
  /** @type {PlateKind[]} */
  const kinds = ["watch", "charge", "retreat", "shields", "limit", "fear", "justice"];
  const spots = kinds.map((_, i) =>
    i < 4 ? /** @type {Pt} */ ([36 + i * 60, 48]) : /** @type {Pt} */ ([66 + (i - 4) * 60, 118]),
  );
  const lit = /** @type {Pt} */ ([66, 184]),
    dim = /** @type {Pt} */ ([186, 184]);
  const plates = scene({
    Z: 1,
    actors: [
      ...spots.map((q, i) => ally(q, M1.plate7(q, RIGHT, kinds[i] ?? "watch"), { bar: false })),
      ally(lit, M1.drill(lit, UPV, "teeth", { lit: true }) + M1.plate7(lit, UPV, "justice"), {
        bar: false,
        band: true,
      }),
      ally(dim, M1.drill(dim, UPV, "teeth", { lit: false }), { bar: false, band: true }),
    ],
    air:
      spots
        .map((q, i) =>
          lbl(
            q[0] - 12,
            q[1] + 26,
            ["watch", "charge", "retreat", "shields", "limit", "fear", "justice"][i] ?? "",
          ),
        )
        .join("") +
      lbl(lit[0] - 30, 214, "lit + Justice's plate") +
      lbl(dim[0] - 18, 214, "dim, none"),
  });

  // Frenzied Defense against J's nine and Frenzy; Flurry against Frenzy, Burst and Soldier's Stance.
  /** @type {Array<import("./steel-block-vocab.mjs").GuardKind>} */
  const nine = ["stud", "wedge", "buckler", "bars", "bell", "lens", "lozenge", "slant", "hook"];
  const gs = nine.map((_, i) => /** @type {Pt} */ ([28 + (i % 5) * 48, i < 5 ? 34 : 84]));
  const fd = /** @type {Pt} */ ([220, 84]);
  const row3 = [30, 92, 156, 218].map((x) => /** @type {Pt} */ ([x, 168]));
  const r3 = (/** @type {number} */ i) => row3[i] ?? ME;
  const stances = scene({
    Z: 1,
    actors: [
      ...gs.map((q, i) => ally(q, M1.guardMark(q, nine[i] ?? "stud"), { bar: false, band: true })),
      ally(fd, M1.frenziedGuard(fd), { bar: false, band: true }),
      ally(r3(0), M1.teeth(r3(0), UPV, { kind: "tooth" }), { bar: false, band: true }),
      ally(r3(1), M1.teeth(r3(1), UPV, { kind: "tooth" }) + M1.nicks(r3(1), UPV), {
        bar: false,
        band: true,
      }),
      ally(r3(2), M1.teeth(r3(2), UPV, { kind: "short" }), { bar: false, band: true }),
      ally(r3(3), M1.drill(r3(3), UPV, "teeth", { lit: false }), { bar: false, band: true }),
    ],
    air:
      lbl(fd[0] - 14, 112, "M FD") +
      lbl(10, 124, "J's nine guards and M's tenth (right)") +
      lbl(r3(0)[0] - 14, 200, "Flurry") +
      lbl(r3(1)[0] - 14, 200, "Frenzy") +
      lbl(r3(2)[0] - 12, 200, "Burst") +
      lbl(r3(3)[0] - 22, 200, "K Soldier's"),
  });

  extraRow(
    rows.length + 2,
    "Reads apart, the voice and the stance: the aimed shouts, the bark alone, the seventh plate, the tenth guard and Flurry, at 1 px/unit",
    [
      [
        coward,
        '"Coward!": the bark turned to one foe and one fall under it. "None Shall Pass!": the bark along the facing and a fall under each runner. F\'s knockdown has the smash\'s run and the print. Standing, "Coward!" is the aimed bark alone.',
        STUDY,
      ],
      [
        alone,
        '"You\'re All Alone!": the aimed bark and the renderer\'s cues on the foe. Victory Is Mine!: the same bark, then breath and glint at the Warrior. "On Your Knees!" is the bark along the facing; I Meant to Do That!\'s rises as a wedge off a fallen Warrior.',
        STUDY,
      ],
      [
        plates,
        'The seven shapes do not hold apart at 1 px/unit: one plate, "under a shout"; the icon names it. Bottom: Soldier\'s Stance lit under "For Great Justice!" has its plate beside it, so L\'s drill rule holds; dim, no plate.',
        STUDY,
      ],
      [
        stances,
        "The tenth guard is one more 2-3 px nub at J's places: \"a guard stance\", as J's nine; the icon names it. Flurry is B's plain tooth: Frenzy adds the nicks, Burst is a stub, K's Soldier's Stance carries a gold middle tooth and dims without a shout.",
        STUDY,
      ],
    ],
  );
}

// The stack ---------------------------------------------------------------------------
{
  // Distracting Blow three ways.
  const d = /** @type {Array<[Pt, Pt]>} */ ([
    [
      [36, 46],
      [106, 30],
    ],
    [
      [36, 118],
      [106, 102],
    ],
    [
      [36, 190],
      [106, 174],
    ],
  ]);
  const dd = (/** @type {number} */ i) => d[i] ?? [ME, FOE];
  const V14 = steelBrawlVocab(1.4);
  const distract = scene({
    Z: 1.4,
    actors: [0, 1, 2].flatMap((i) => {
      const [c, t] = dd(i);
      return [
        warrior(c, t, "strike", "", { bar: false }, V14),
        foe(t, { bar: false, over: i === 1 ? "" : cutCast(t, 1.4) }),
      ];
    }),
    air:
      V14.feint(dd(0)[1], dd(0)[0]) +
      V14.feint(dd(2)[1], dd(2)[0]) +
      note(140, 40, "a caster: the feint") +
      note(140, 112, "idle: nothing") +
      note(140, 184, "Signet of Strength: -5,") +
      note(140, 196, "still the feint, no bite"),
  });

  // Grapple: the Warrior in Balanced Stance, the foe in Frenzy.
  const frenzy = M.teeth(NEAR, dir(NEAR, ME), { kind: "tooth" }) + M.nicks(NEAR, dir(NEAR, ME));
  const g1 = M.clinch(ME, NEAR, prng(171), { selfDown: false });
  const grapple = scene({
    ground: g1.ground,
    actors: [
      warrior(ME, NEAR, "rest", fading(M.footing(ME, "balanced")), { band: true }),
      lying(NEAR, { team: C.foe, over: frenzy }),
    ],
    air: g1.air,
  });
  const g2 = M.clinch(ME, NEAR, prng(172), { foeDown: false, selfDown: false });
  const grappleNone = scene({
    ground: g2.ground,
    actors: [
      warrior(ME, NEAR, "rest", fading(M.footing(ME, "balanced")), { band: true }),
      foe(NEAR, { band: true, over: M.footing(NEAR, "balanced") }),
    ],
    air: g2.air,
  });

  // Wild Blow on a foe in Frenzied Defense.
  const wild = scene({
    actors: [
      warrior(ME, FOE, "strike", ""),
      foe(FOE, { band: true, over: fading(M.frenziedGuard(FOE)) }),
    ],
    air: blow(ME, FOE) + M.crit(FOE, ME) + M.unstance(FOE, ME) + float(FOE, "-104", FLOAT_HARM),
  });

  extraRow(
    rows.length + 3,
    "The stack: Distracting Blow three ways, Grapple from Balanced Stance into Frenzy, Grapple with nobody falling, Wild Blow into Frenzied Defense",
    [
      [
        distract,
        "Distracting Blow on a caster (the feint), on an idle foe (`interrupt-missed`: nothing), and on a caster under Signet of Strength (a small `damage` lands, the hit is `struck`, and it is still the feint alone: no edge, no bite).",
        STUDY,
      ],
      [
        grapple,
        "A Warrior in Balanced Stance Grapples a foe in Frenzy: the push, A's fall under the foe, and its Frenzy stays on (Grapple strips only the caster's). The Warrior stays up: no hit, `removedIds` dropped; Balanced's own plain end plays.",
        STUDY,
      ],
      [
        grappleNone,
        "A Grapple where neither body can fall (both in Balanced Stance): no `knocked`, no hit at all, so without `emptyTarget` the impact plays nothing. With it the foe is `targeted` and the push lands alone. The Warrior's Balanced still ends, plainly.",
        STUDY,
      ],
      [
        wild,
        "Wild Blow into Frenzied Defense: the crit mark, the breaker, and no block, because unblockable is on no field and the swing simply lands. The guard's own plain end runs under the breaker; the doubled damage is the float.",
        STUDY,
      ],
    ],
  );
}

// The stack, continued, and reduced motion ---------------------------------------------
{
  const nb = /** @type {Pt} */ ([86, 66]);
  // "For Great Justice!" with a neighbour's "Charge!" and Soldier's Stance, and alone.
  const justice = scene({
    actors: [
      warrior(
        [64, 150],
        [184, 150],
        "rest",
        M.drill([64, 150], RIGHT, "teeth", { lit: true }) +
          M.plateFor([64, 150], RIGHT, ["charge", "for-great-justice", "soldiers-stance"]),
        { band: true },
      ),
      warrior(
        [186, 150],
        [240, 150],
        "rest",
        M.drill([186, 150], RIGHT, "teeth", { lit: true }) +
          M.plateFor([186, 150], RIGHT, ["for-great-justice", "soldiers-stance"]),
        { band: true },
      ),
      ally(nb, M.plate7(nb, RIGHT, "charge")),
    ],
    air: note(18, 206, "Charge's plate (first id)") + note(146, 206, "Justice alone: X"),
  });
  // "Coward!" on a running foe and a standing one.
  const c1 = /** @type {Pt} */ ([54, 66]),
    t1 = /** @type {Pt} */ ([190, 50]),
    c2 = /** @type {Pt} */ ([54, 166]),
    t2 = /** @type {Pt} */ ([190, 150]);
  const coward = scene({
    ground: aimed(c1, t1) + M.sweep(c1, t1, prng(181), [c1]) + aimed(c2, t2),
    actors: [
      warrior(c1, t1, "rest", "", { bar: false }),
      lying(t1, { team: C.foe, bar: false }),
      warrior(c2, t2, "rest", "", { bar: false }),
      foe(t2, { bar: false }),
    ],
    air: note(18, 104, "running: the fall") + note(18, 206, "standing: the bark to it"),
  });
  // "You're All Alone!" lone and with a pet; "On Your Knees!" beside a fallen foe and beside none.
  const V1 = M1;
  const q = /** @type {Pt[]} */ ([
    [30, 54],
    [92, 40],
    [150, 54],
    [212, 40],
    [30, 160],
    [80, 160],
    [150, 160],
    [200, 160],
  ]);
  const Q = (/** @type {number} */ i) => q[i] ?? ME;
  const pet = /** @type {Pt} */ ([232, 70]);
  const voices = scene({
    Z: 1,
    ground:
      aimed(Q(0), Q(1), 0.3, V1) +
      aimed(Q(2), Q(3), 0.3, V1) +
      shout(Q(4), RIGHT, 0.3, V1) +
      shout(Q(6), RIGHT, 0.3, V1),
    actors: [
      warrior(Q(0), Q(1), "rest", "", { bar: false }, V1),
      foe(Q(1), { bar: false, over: V1.crippleDust(Q(1), [1, 0]) + V1.weakWeapon(Q(1), Q(0)) }),
      warrior(Q(2), Q(3), "rest", "", { bar: false }, V1),
      foe(Q(3), { bar: false }),
      foe(pet, { bar: false }),
      warrior(Q(4), Q(5), "rest", "", { bar: false }, V1),
      lying(Q(5), { team: C.foe, bar: false }),
      warrior(Q(6), Q(7), "rest", "", { bar: false }, V1),
      foe(Q(7), { bar: false }),
    ],
    air:
      note(10, 92, "All Alone!: lone") +
      note(134, 92, "beside its pet") +
      note(10, 196, "Knees!: a foe down") +
      note(134, 196, "beside none"),
  });
  // Reduced motion: one frame held.
  const s0 = /** @type {Pt} */ ([36, 70]),
    t0 = /** @type {Pt} */ ([102, 54]),
    s1 = /** @type {Pt} */ ([150, 70]),
    t1b = /** @type {Pt} */ ([200, 80]),
    s2 = /** @type {Pt} */ ([60, 170]),
    s3 = /** @type {Pt} */ ([190, 170]);
  const cl = M1.clinch(s1, t1b, prng(191));
  const stills = scene({
    Z: 1,
    ground: cl.ground + V1.shoutRing(s3, 0.5) + V1.bark(s3, RIGHT, 0.5),
    actors: [
      warrior(s0, t0, "strike", "", { bar: false }, V1),
      foe(t0, { bar: false }),
      lying(s1, { bar: false }),
      lying(t1b, { team: C.foe, bar: false }),
      ally(s2, V1.frenziedGuard(s2) + V1.guardFlare(s2, RIGHT), { bar: false, band: true }),
      ally(s3, V1.plate7(s3, RIGHT, "justice"), { bar: false }),
    ],
    air:
      V1.feint(t0, s0) +
      cl.air +
      note(14, 110, "the feint") +
      note(140, 110, "the clinch") +
      note(30, 210, "the guard, flare") +
      note(160, 210, "the bark, the plate"),
  });

  extraRow(
    rows.length + 4,
    'The stack, continued: "For Great Justice!" with "Charge!", the aimed shouts both ways, "On Your Knees!" both ways; reduced motion',
    [
      [
        justice,
        'Under "For Great Justice!" and a neighbour\'s "Charge!", with Soldier\'s Stance: one plate, Charge\'s (`charge` sorts first), the teeth lit. Right: "For Great Justice!" alone, the crossed blades, the teeth lit. A lit drill always has a plate beside it.',
        STUDY,
      ],
      [
        coward,
        '"Coward!" on a running foe: the bark to it and L\'s sweep. On a standing one: the bark to it only, every time, through `emptyTarget`. The client never tests "moving"; the fall is the server\'s `knocked`.',
        STUDY,
      ],
      [
        voices,
        '"You\'re All Alone!" on a lone foe (the bark, the renderer\'s two cues) and on a foe beside its pet (the bark only). "On Your Knees!" beside a fallen foe and beside none: the same bark each time.',
        STUDY,
      ],
      [
        stills,
        "Reduced motion: one frame held, as on boards A to L. The feint is the crossed blades at once; the clinch the push and both falls at once, ticks out; the flare A's guard, held; the bark C2's still bark at half earshot, 0.5 s; the plate still; fades skipped.",
        STUDY,
      ],
    ],
  );
}

// The r+8 clamps, the hard way -------------------------------------------------------
{
  const wc = /** @type {Pt} */ ([124, 176]),
    nt = /** @type {Pt} */ ([124, 96]);
  const bars = (/** @type {Pt[]} */ ps, V = M) => ps.map((p) => V.barLine(p)).join("");
  const feintN = scene({
    actors: [warrior(wc, nt, "strike", ""), foe(nt)],
    air: M.feint(nt, wc) + bars([wc, nt]),
  });
  const cl = M.clinch(wc, nt, prng(201));
  const clinchN = scene({
    ground: cl.ground,
    actors: [lying(wc), lying(nt, { team: C.foe })],
    air: cl.air + bars([wc, nt]),
  });
  // At game zoom, a foe on every side; the Warrior Grapples the one due north.
  const hc = /** @type {Pt} */ ([124, 112]);
  const ring = /** @type {Pt[]} */ (
    [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = (i * Math.PI) / 4;
      return [
        hc[0] + Math.cos(a) * 46 * (i % 2 ? 1.15 : 1),
        hc[1] + Math.sin(a) * 46 * (i % 2 ? 0.95 : 1),
      ];
    })
  );
  const north = ring[6] ?? FOE;
  const rest = ring.filter((p) => p !== north);
  const ca = M1.clinch(hc, north, prng(202), { others: rest });
  const clinchAll = scene({
    Z: 1,
    ground: ca.ground,
    actors: [lying(hc), lying(north, { team: C.foe }), ...rest.map((p) => foe(p))],
    air: ca.air + bars([hc, ...ring], M1),
  });
  const worn = ["charge", "fear-me", "for-great-justice", "i-will-survive", "watch-yourself"];
  const guardN = scene({
    actors: [
      warrior(
        wc,
        nt,
        "rest",
        M.frenziedGuard(wc) +
          M.guardFlare(wc, UPV, [nt]) +
          M.stitches(wc, UPV, 3) +
          M.plateFor(wc, UPV, worn),
        { band: true },
      ),
      swinging(nt, wc),
    ],
    air: bars([wc, nt]),
  });
  extraRow(
    rows.length + 5,
    "The r+8 clamps, the hard way: the foe due north, a foe on every side, the worst-case rim and band (dashed: each body's bar line)",
    [
      [
        feintN,
        "The feint, the foe due north: A's parry as A draws it puts the foe's hand in the Warrior's bar band, so the feint keeps K's rule: mirrored, squashed toward level and stepped up the foe's rim until it clears. A's parry has no clamp of its own.",
        STUDY,
      ],
      [
        clinchN,
        "The clinch, the foe due north: the push rides H's slash line at the foe's chest and rises 3 u where its palm would dip into the Warrior's band; the foe's fall flattens to clear the Warrior's line; the self-fall's ticks go down, away from the foe.",
        STUDY,
      ],
      [
        clinchAll,
        "At 1 px/unit with a foe on every side: the Warrior Grapples the one due north. The push threads between the bands; each fall flattens, then is cut where a neighbour's band would hold it. Much is cut, and that is K's clamp working.",
        STUDY,
      ],
      [
        guardN,
        "The worst rim and band, a Warrior facing north under four plate shouts with C2's stitches, in Frenzied Defense, blocking: one plate, the guards in the band, the flare on the place that clears. Nothing reaches the dashed line; the chevron at r+14 is the renderer's.",
        STUDY,
      ],
    ],
  );
}

// The foe due south -----------------------------------------------------------------
{
  const wc = /** @type {Pt} */ ([124, 92]),
    st = /** @type {Pt} */ ([124, 172]);
  const bars = (/** @type {Pt[]} */ ps) => ps.map((p) => M.barLine(p)).join("");
  const feintS = scene({
    actors: [warrior(wc, st, "strike", ""), foe(st)],
    air: M.feint(st, wc) + bars([wc, st]),
  });
  const cl = M.clinch(wc, st, prng(211));
  const clinchS = scene({
    ground: cl.ground,
    actors: [lying(wc), lying(st, { team: C.foe })],
    air: cl.air + bars([wc, st]),
  });
  const cowardS = scene({
    ground: aimed(wc, st) + M.sweep(wc, st, prng(212), [wc]),
    actors: [warrior(wc, st, "rest", ""), lying(st, { team: C.foe })],
    air: bars([wc, st]),
  });
  const guardS = scene({
    actors: [
      warrior(wc, st, "rest", M.frenziedGuard(wc) + M.guardFlare(wc, DOWNV, [st]), { band: true }),
      swinging(st, wc),
    ],
    air: bars([wc, st]),
  });
  extraRow(
    rows.length + 6,
    "The foe due south: the Warrior over a body's head, at melee range (dashed: each body's health bar line)",
    [
      [
        feintS,
        "The feint on a foe due south: the parry lies at the foe's hand on its upper rim, under the foe's own line; mirrored where A's knocked-wide blade would rise into it. Nothing of ours crosses a dashed line.",
        STUDY,
      ],
      [
        clinchS,
        "The clinch on a foe due south: the push in at the foe's chest from the Warrior's side, the foe's fall under it, ticks down; the Warrior's self-fall under its own feet, ticks up, flattened under the foe's line.",
        STUDY,
      ],
      [
        cowardS,
        '"Coward!" on a running foe due south: the bark on the ground toward it, L\'s sweep under it, its ticks thrown down, away from the shouter.',
        STUDY,
      ],
      [
        guardS,
        "Frenzied Defense facing south, blocking a foe below: the flare takes the place nearest the facing that clears both bands, here the bottom one is under the foe's line, so a flank. The guards stay in the band.",
        STUDY,
      ],
    ],
  );
}

// The band turned: Frenzied Defense's guards against B's nicks -------------------------
{
  const spots = /** @type {Pt[]} */ ([
    [64, 58],
    [186, 58],
    [64, 158],
    [186, 158],
  ]);
  /** @param {number} d */
  const unit = (d) =>
    /** @type {Pt} */ ([Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)]);
  /**
   * Four bodies at `degs` (screen degrees, y down), each wearing `mark`.
   * @param {number[]} degs @param {(c: Pt, v: Pt) => string} mark
   */
  const turning = (degs, mark, band = true) => {
    let labels = "";
    const actors = degs.map((d, i) => {
      const c = spots[i] ?? ME;
      const v = unit(d);
      const s = `${String(d)}°`;
      labels += text(c[0] - s.length * 3, c[1] + 44, s, 11, C.ink);
      return warrior(c, [c[0] + v[0] * 40, c[1] + v[1] * 40], "rest", mark(c, v), {
        bar: false,
        band,
      });
    });
    return scene({ actors, air: labels });
  };
  const degs = [90, 270, 0, 135];
  extraRow(
    rows.length + 7,
    "The band turned: Frenzied Defense's guard alone (the decision), B's nicks yielding, B's nicks as Frenzy draws them, and the seventh plate",
    [
      [
        turning(degs, (c) => M.frenziedGuard(c)),
        "The decision: J's guard alone, the swallowtail at J's three places, the same at every facing. J's places are fixed on screen; nothing in the band moves as the body turns, so nothing can meet.",
        STUDY,
      ],
      [
        turning(degs, (c, v) => M.frenziedGuard(c) + M.yieldingNicks(c, v)),
        "The rejected alternative: B's nicks giving way, each faded out as it nears a guard. Facing south (90°) both sit on the flank guards and both are gone; one is gone at 64% of facings. The doubled damage flickers in and out as the body turns.",
        STUDY,
      ],
      [
        turning(degs, (c, v) => M.frenziedGuard(c) + M.nicks(c, v)),
        "B's nicks as Frenzy draws them (NICK_TURN, ±(π/2 + 0.15) off the facing): they turn with the body and the guards do not, so every nick crosses every guard once a turn. Facing south both cut through the flank guards.",
        STUDY,
      ],
      [
        turning(
          [90, 270, 75, 190],
          (c, v) => M.yoke(c, v) + M.sliver(c, v) + M.pennant(c, v) + M.plate7(c, v, "justice"),
          false,
        ),
        "The seventh plate at L's place, through L's two fades (near 75° and 190°) and C's flips, with C's yoke and sliver and C2's pennant on: the crossed blades take L's `rallyPlaces` unchanged, so they never touch C's marks.",
        STUDY,
      ],
    ],
  );
}

// The checks -------------------------------------------------------------------------
// The feint's clamp at every degree round the foe, at melee distances 30 to 70 u:
// how often A's parry is drawn as A draws it, moved, or left out.
let feintAsIs = 0,
  feintMoved = 0,
  feintOut = 0;
/** @type {string[]} */
const outAt = [];
for (const D of [30, 34, 38, 42, 46, 50, 60, 70]) {
  for (let deg = 0; deg < 360; deg += 1) {
    const a = (deg * Math.PI) / 180;
    const t = /** @type {Pt} */ ([0, 0]);
    const c = /** @type {Pt} */ ([Math.cos(a) * M.u(D), Math.sin(a) * M.u(D)]);
    const p = M.feintPlace(t, c);
    if (p === null) {
      feintOut += 1;
      outAt.push(`${String(D)}u@${String(deg)}°`);
    } else if (p.k === 1 && p.dy === 0 && !p.m) feintAsIs += 1;
    else feintMoved += 1;
  }
}
// The nicks against the guards at every tenth of a degree of facing.
let oneGone = 0,
  bothGone = 0,
  steps = 0;
/** @type {number[]} */
const bothAt = [];
for (let tenth = 0; tenth < 3600; tenth += 1) {
  const a = (tenth / 10) * (Math.PI / 180);
  const [l, r] = M.nickShares([Math.cos(a), Math.sin(a)]);
  steps += 1;
  if ((l ?? 0) === 0 || (r ?? 0) === 0) oneGone += 1;
  if ((l ?? 0) === 0 && (r ?? 0) === 0) {
    bothGone += 1;
    if (tenth % 10 === 0) bothAt.push(tenth / 10);
  }
}
const pct = (/** @type {number} */ n, /** @type {number} */ of) =>
  `${((100 * n) / of).toFixed(1)}%`;
const feintAll = feintAsIs + feintMoved + feintOut;
console.log(
  `feint: as A draws it ${pct(feintAsIs, feintAll)}, moved ${pct(feintMoved, feintAll)}, left out ${pct(feintOut, feintAll)}${outAt.length > 0 ? ` (${outAt[0] ?? ""} .. ${outAt[outAt.length - 1] ?? ""})` : ""}`,
);
console.log(
  `nicks beside the guards: one gone at ${pct(oneGone, steps)} of facings, both at ${pct(bothGone, steps)} (${String(bothAt[0] ?? "-")}°..${String(bothAt[bothAt.length - 1] ?? "-")}°)`,
);

if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    22,
    "#5273 Warrior slice, board M: the no-attribute skills. The brawl: a feint, a clinch, a seventh plate, a tenth guard; the rest is A to L",
    16,
    "#f0f3f6",
  ) +
  text(
    LEFT,
    40,
    `study at ${f(S)} px/unit (bodies ${f(R)} px); close-ups 2.6x, game zoom 1 px/unit. Slice 1: rows 1-6 (the steel); slice 2: rows 7-12 (stance, voice). Ring, chevrons, floats: the renderer's.`,
    11,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 56, h, 10, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 36,
    `steel ${STEEL.steel} · edge ${STEEL.edge} · iron ${STEEL.iron} (the parry, the plate, the guard, the bark) · iron dark ${STEEL.ironDark} (the falls) · spark ${STEEL.spark} (the parry's cross) · elite ${STEEL.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 22,
    `shout ${M.SHOUT} is the renderer's ring and chevron · pale steel ${STEEL.stance} the stance band and the falls' rims · floats, condition cues, the lock pane, icons: the renderer's · no new hex`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 8,
    `bodies ${String(BODY)} u · plate r-4.5..r-0.5, ±0.24 rad, at L's rallyPlaces · guard at r+1.85, J's places (flanks 0.3 rad above level, bottom) · bar band: r+8 up 16 u, r+7 either side`,
    10,
    C.inkDim,
  ) +
  `</svg>`;

const { out, bytes } = render("5273-steel-brawl-study", svg, W);
console.log(
  `${out}: ${String(bytes)} bytes, ${String(W)}×${String(H)}, ${String(R)} px body radius`,
);
