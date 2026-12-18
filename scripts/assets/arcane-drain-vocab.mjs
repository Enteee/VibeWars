// The Arcane marks of Energy taken: Mesmer slice 5 of #5273, Inspiration
// Magic board A, the nine energy drains (Power Drain, Power Leech, Energy
// Tap, Energy Drain, Ether Feast, Leech Signet, Waste Not Want Not, Tease,
// Feedback), built on the Arcane vocabulary of `arcane-study-vocab.mjs`
// (#5350's thread, motes, snap, seal, glyph ring, enchantment ring) and the
// hex board's `arcane-status-vocab.mjs` (the pane at the slot, the flash,
// the steal thread).
//
// Domination fixed the readings this board keeps: motes are Energy, one a
// point; motes rising off a head are Energy lost; motes falling into a head
// from above are Energy gained (Aneurysm); motes on a thread toward the
// caster are Energy received; the snap is an interrupt. This board adds:
//   the siphon    Energy moving from the foe to the Mesmer: the thread of
//                 thought from the caster's hand, and the motes travelling
//                 back along it, then falling into the caster's head. The
//                 whole family is this one shape, varied by where the motes
//                 start, how many, and what they become.
//   the source    a plain drain takes from the HEAD: motes leave the foe's
//                 head as Energy Burn's do, and the siphon carries them. An
//                 interrupt drain takes from the HAND: the snap, and the
//                 cast glow torn off into motes, which start at the hand.
//                 That is how Power Drain, Power Leech, Leech Signet and
//                 Tease read apart from Energy Tap, Energy Drain and Ether
//                 Feast at a glance.
//   the split     the ratio: past the thread's midpoint every mote is two
//                 (Energy Tap) or three (Energy Drain) sheets side by side.
//                 What leaves is what the foe lost; what arrives is what
//                 the Mesmer gained.
//   the flood     more than ten motes arriving fall as two columns.
//   the feast     Energy become Health: the motes turn to the health bar's
//                 green over the last stretch and fall into the CHEST, not
//                 the head (Ether Feast).
//   the still     the foe doing nothing: an empty grey ring at the hand, no
//                 glow, no arc (Waste Not, Want Not's test). The motes form
//                 along the thread from the air round the still foe, none
//                 off its head: the Mesmer gains, the foe loses nothing.
//   the leech     Power Leech's pane: the hex board's pane with a cup and
//                 two motes rising out of it, gold-edged (elite).
//   the strip     Feedback: the brass enchantment ring lifts, cracks and
//                 flies as shards, then the motes rise off the head and go
//                 nowhere: lost, not taken.
// Nothing shakes and nothing is red or blue. The thread, the motes and the
// snap are plum-edged, so they hold on pale floors; the glass carries them
// on dark ones.
import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { arcaneStatusVocab } from "./arcane-status-vocab.mjs";
import { arcaneVocab } from "./arcane-study-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {"head" | "hand"} Source */
/**
 * @typedef {{ k?: number, n?: number, from?: Source, split?: 1 | 2 | 3, a?: number, loose?: boolean }} SiphonOpts
 * `k` is how far along the thread the first mote has come (0 at the source, 1 at the caster's hand);
 * `n` the motes; `from` the source point; `split` the ratio past the midpoint; `loose` draws the
 * motes forming in the air at the source instead of leaving the body (a gain with no loss).
 */
/** @typedef {{ k?: number, a?: number, lit?: boolean, rnd?: Rnd, fan?: number, elite?: boolean }} LeechOpts */

export const arcaneDrainVocab = (/** @type {number} */ S) => {
  const K = arcaneStatusVocab(S);
  const A = arcaneVocab(S);
  const {
    u,
    BODY,
    R,
    TAU,
    ARCANE,
    GOLD,
    hand,
    head,
    feet,
    slot,
    along,
    pane,
    thread,
    motes,
    snap,
    casting,
    swing,
    handRing,
    seal,
    glyphRing,
    spark,
    dust,
    flashAt,
    eliteSigil,
  } = K;
  const { sheet, chest, enchRing, shards, ering } = A;
  const HEAL = "#7ee787"; // the renderer's health bar and heal float (combat-feedback.ts)
  const PANE_W = 5.2;
  const PANE_H = 7.2;
  const TILT = 0.25;

  /** Where a drain takes from: the head (Energy) or the hand toward the caster (the cast). @param {Pt} foe @param {Pt} caster @param {Source} from */
  const source = (foe, caster, from) => (from === "hand" ? hand(foe, caster) : head(foe));

  /** One Energy mote at `c`, `m` sheets side by side across direction `d`. @param {Pt} c @param {Pt} d @param {number} m @param {number} a @param {number} [sz] */
  const mote = (c, d, m, a, sz = 2.8) => {
    let s = "";
    const nx = -d[1],
      ny = d[0];
    for (let j = 0; j < m; j++) {
      const off = (j - (m - 1) / 2) * u(sz * 1.15);
      const p = /** @type {Pt} */ ([c[0] + nx * off, c[1] + ny * off]);
      s += poly(sheet(p, u(sz), u(sz), 0, 1), ARCANE.plum, 0.7 * a);
      s += poly(sheet(p, u(sz), u(sz), 0, 0.7), ARCANE.mote, 0.95 * a);
    }
    return s;
  };

  /**
   * The siphon: the thread of thought from the caster's hand to the source,
   * and `n` motes travelling back along it toward the hand, the first `k` of
   * the way, the rest strung behind it. Past the midpoint each mote is
   * `split` sheets. A mote that has reached the hand is not drawn here: it
   * is in `arrive`.
   * @param {Pt} foe @param {Pt} caster @param {Rnd} rnd @param {SiphonOpts} [o]
   */
  const siphon = (foe, caster, rnd, o = {}) => {
    const { k = 0.5, n = 4, from = "head", split = 1, a = 1, loose = false } = o;
    const src = source(foe, caster, from);
    const to = hand(caster, foe);
    let s = thread(to, src, 0.45 * a);
    const len = Math.hypot(to[0] - src[0], to[1] - src[1]) || 1;
    const d = /** @type {Pt} */ ([(to[0] - src[0]) / len, (to[1] - src[1]) / len]);
    const gap = Math.min(0.13, 0.85 / Math.max(1, n));
    for (let i = 0; i < n; i++) {
      const t = k - i * gap;
      if (t >= 1) continue;
      if (t < 0) {
        if (!loose) continue;
        // forming in the air round the source: faint, scattered
        const c = /** @type {Pt} */ ([
          src[0] + (rnd() - 0.5) * u(9),
          src[1] - u(2) + (rnd() - 0.5) * u(7),
        ]);
        s += mote(c, d, 1, 0.7 * a, 2.4);
        continue;
      }
      const c = along(src, to, t, -u(3) * Math.sin(t * Math.PI));
      c[0] += (rnd() - 0.5) * u(1.2);
      c[1] += (rnd() - 0.5) * u(1.2);
      s += mote(c, d, t > 0.5 ? split : 1, a);
    }
    return s;
  };

  /**
   * The gain: `n` motes rising from the caster's hand (where the thread
   * ends) into the caster's head, the first `k` of the way, the rest strung
   * behind; a mote that has gone in is a soft lilac glow at the head.
   * Aneurysm's reading (motes into the head) kept under the bar at r+8.
   * More than ten is the flood: two streams side by side.
   * @param {Pt} caster @param {Pt} toward @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const arrive = (caster, toward, n, rnd, k = 0.6, a = 1) => {
    const from = hand(caster, toward);
    const to = head(caster);
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const d = /** @type {Pt} */ ([(to[0] - from[0]) / len, (to[1] - from[1]) / len]);
    const streams = n > 10 ? 2 : 1;
    const per = Math.ceil(n / streams);
    const gap = Math.min(0.14, 0.85 / Math.max(1, per));
    let s = "";
    let gone = 0;
    for (let i = 0; i < n; i++) {
      const st = i % streams;
      const t = k - Math.floor(i / streams) * gap;
      if (t >= 1) {
        gone++;
        continue;
      }
      if (t < 0) continue;
      const c = along(from, to, t, u(4) * Math.sin(t * Math.PI));
      const off = streams === 2 ? (st === 0 ? -1 : 1) * u(1.7) : 0;
      c[0] += -d[1] * off + (rnd() - 0.5) * u(1);
      c[1] += d[0] * off + (rnd() - 0.5) * u(1);
      s += mote(c, d, 1, a);
    }
    if (gone > 0) s += disc(to[0], to[1], u(3 + Math.min(3, gone * 0.25)), ARCANE.mote, 0.35 * a);
    return s;
  };

  /**
   * The loss at the source: motes rising off the foe's head (`from` head),
   * or the snap and the glow torn off the hand (`from` hand). `k` lifts the
   * head motes; the hand's tear is one frame. @param {Pt} foe @param {Pt} caster @param {Rnd} rnd @param {number} n @param {Source} [from] @param {number} [k] @param {number} [a]
   */
  const take = (foe, caster, rnd, n, from = "head", k = 0.5, a = 1) => {
    if (from === "head") return motes(head(foe), Math.min(n, 10), rnd, k, 1, a);
    const h = hand(foe, caster);
    let s = snap(foe, caster, a);
    // the glow torn: three glass slivers leaving the hand toward the caster
    const to = hand(caster, foe);
    for (let i = 0; i < 3; i++) {
      const c = along(h, to, 0.04 + i * 0.05, (rnd() - 0.5) * u(3));
      s += poly(sheet(c, u(2.2), u(1.2), 0.3, 1), ARCANE.castGlow, 0.8 * a);
    }
    return s;
  };

  /**
   * The feast: Energy become Health. `n` motes rising from the caster's
   * hand (where the thread ends) under the body's rim into the chest, lilac
   * at the hand and the health bar's green by the chest, where a soft green
   * flash sits. `k` is how far along.
   * @param {Pt} caster @param {Pt} toward @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const feast = (caster, toward, n, rnd, k = 0.6, a = 1) => {
    const from = hand(caster, toward);
    const ch = chest(caster);

    let s = disc(ch[0], ch[1], u(4.5) * Math.min(1, k + 0.3), HEAL, 0.3 * a * Math.min(1, k * 1.5));
    for (let i = 0; i < n; i++) {
      const t = Math.max(0, Math.min(1, k - i * 0.22));
      if (t <= 0 && i > 0) break;
      const c = along(from, ch, t, -u(3) * Math.sin(t * Math.PI));
      c[0] += (rnd() - 0.5) * u(1);
      c[1] += (rnd() - 0.5) * u(1);
      const col = t > 0.5 ? HEAL : ARCANE.mote;
      s += poly(sheet(c, u(3.4), u(3.4), 0, 1), ARCANE.plum, 0.7 * a);
      s += poly(sheet(c, u(3.4), u(3.4), 0, 0.7), col, 0.95 * a);
    }
    return s;
  };

  /** The still: the foe doing nothing, an empty grey ring at the hand, no glow, no arc. @param {Pt} foe @param {Pt} toward @param {number} [a] */
  const still = (foe, toward, a = 1) => {
    const h = hand(foe, toward);
    const ring = (/** @type {string} */ col, /** @type {number} */ w, /** @type {number} */ o) =>
      `<circle cx="${f(h[0])}" cy="${f(h[1])}" r="${f(u(3.4))}" fill="none" stroke="${col}" stroke-width="${f(u(w))}" stroke-opacity="${f(o * a)}"/>`;
    return ring(ARCANE.plum, 1.4, 0.7) + ring(ARCANE.weary, 0.6, 0.9);
  };

  /** The mind targeted: the glyph ring forming round the foe's head over a cast, `k` of the way. An instant never shows it. @param {Pt} foe @param {number} [k] @param {number} [a] */
  const target = (foe, k = 1, a = 1) => glyphRing(head(foe), 14, k, a, 5, 0.3);

  /** The leech glyph: a cup with two motes rising out of it, glass on the pane. @param {Pt} p @param {number} sc @param {number} a */
  const leechGlyph = (p, sc, a) => {
    const s0 = sc * u(1);
    const at = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([p[0] + x * s0, p[1] + y * s0]);
    let s = line(
      [at(-1.5, -0.2), at(-1.1, 1.6), at(1.1, 1.6), at(1.5, -0.2)],
      ARCANE.glass,
      u(0.55) * sc,
      0.95 * a,
    );
    s += poly(sheet(at(-0.6, -1.2), s0 * 0.9, s0 * 0.9, 0, 1), ARCANE.glass, 0.9 * a);
    s += poly(sheet(at(0.7, -2.3), s0 * 0.7, s0 * 0.7, 0, 1), ARCANE.glass, 0.75 * a);
    return s;
  };

  /**
   * Power Leech worn: the hex board's pane at the slot with the leech glyph,
   * gold-edged for the elite. `k` forms it, `lit` is the trigger's flash,
   * `fan` its place in a stack. @param {Pt} b @param {LeechOpts} [o]
   */
  const leechMark = (b, o = {}) => {
    const { k = 1, a = 1, lit = false, rnd = () => 0.5, fan = 0, elite = true } = o;
    const on = Math.min(k, 1);
    const sc = 0.3 + 0.7 * on;
    const p0 = slot(b);
    const p = /** @type {Pt} */ ([p0[0] - u(2.4) * fan, p0[1] - u(2.6) * fan]);
    let s = pane(p, PANE_W, PANE_H, on, a, TILT, rnd);
    if (elite)
      s += poly(
        sheet(p, u(PANE_W), u(PANE_H), TILT, sc * 1.12),
        "none",
        0,
        ` stroke="${GOLD}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(0.8 * a)}" stroke-linejoin="round"`,
      );
    s += leechGlyph(p, sc, a * on);
    if (lit) s += flashAt(p, 4.5, 0.7 * a);
    return /** @type {Mark} */ ({ under: "", over: s });
  };

  /**
   * The strip: the brass enchantment ring lifting and cracking (`k` 1 whole,
   * 1.4 lifted and cracked) and, past 1.2, flying as shards round the body.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const strip = (b, rnd, k = 1.4, a = 1) => {
    let s = enchRing(b, a * (k > 1.2 ? 0.6 : 1), k, rnd);
    if (k > 1.2)
      s += shards(/** @type {Pt} */ ([b[0], b[1] - R * 0.2]), R * 1.15, 10, rnd, k - 0.4, a);
    return s;
  };

  /** The area: a flat lilac ring on the ground, `r` units round `c` (Tease's "in the area"). @param {Pt} c @param {number} r @param {number} [a] */
  const area = (c, r, a = 1) =>
    ering(c, u(r), u(r) * 0.55, ARCANE.plum, u(1.6), 0.6 * a) +
    ering(c, u(r), u(r) * 0.55, ARCANE.pane, u(0.6), 0.7 * a);

  /**
   * Tease: every foe in the area snapped and its motes converging on the
   * caster's hand, `n` each. @param {Pt[]} foes @param {Pt} caster @param {Rnd} rnd @param {number} [k] @param {number} [n] @param {number} [a]
   */
  const converge = (foes, caster, rnd, k = 0.5, n = 4, a = 1) =>
    foes
      .map(
        (fo) =>
          take(fo, caster, rnd, n, "hand", k, a) +
          siphon(fo, caster, rnd, { k, n, from: "hand", a }),
      )
      .join("");

  return {
    u,
    BODY,
    R,
    TAU,
    ARCANE,
    GOLD,
    HEAL,
    TRAIN: K.TRAIN,
    HALL: K.HALL,
    WET_SAND: K.WET_SAND,
    HEAVENLY: K.HEAVENLY,
    hand,
    head,
    feet,
    chest,
    slot,
    along,
    thread,
    motes,
    snap,
    casting,
    swing,
    handRing,
    seal,
    glyphRing,
    spark,
    dust,
    flashAt,
    eliteSigil,
    enchRing,
    mark: K.mark,
    steal: K.steal,
    drain: K.drain,
    fallen: K.fallen,
    hexHalo: K.hexHalo,
    source,
    mote,
    siphon,
    arrive,
    take,
    feast,
    still,
    target,
    leechGlyph,
    leechMark,
    strip,
    area,
    converge,
  };
};
