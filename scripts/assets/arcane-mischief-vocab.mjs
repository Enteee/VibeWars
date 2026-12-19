// The arcane mischief vocabulary: board B of the Mesmer no-attribute and
// Fast Casting pair (#5273, #5470), stacked on Fast Casting board A
// (`arcane-tempo-vocab.mjs`) and through it on the whole Mesmer kit: the
// steals' lift, discharge and stretch, the hex board's pane, shards and
// dust, the interrupts board's snap and seal. It borrows three marks from
// the Illusion line (`arcane-misstep-vocab.mjs`): Fevered Dreams' thread,
// Air of Disenchantment's brass break, and the board stand-in for Blind.
//
// The family's job here: the Mesmer making mischief with what is already
// on bodies. Nothing here is the Mesmer's own Energy or the Mesmer's own
// skill: conditions move between foes, enchantments and hexes come off,
// a web closes, two bodies go dark. This board adds:
//   the cue      body-conditions' own marks standing in: a bead of the
//                condition's colour at the head's left flank, one per
//                condition. The renderer draws the real ones.
//   the bead     a condition on the move: a disc of the condition's colour
//                with the family's plum rim and a glass glint, riding a
//                thread head to head. A mote is Energy, a pane a skill, a
//                sheet is time, a bead is a condition.
//   the spread   Epidemic: from the target's head short threads to each
//                ADJACENT foe's head, beads riding OUT, the adjacent ring
//                flat under the target once.
//   the gather   Hypochondria: from each foe's head in the area a thread
//                to the target's head, beads riding IN, the in-the-area
//                ring under the target once; the cues go out on the
//                sources as they arrive.
//   the balance  Lyssa's Balance: a level glass beam with two tiny pans,
//                riding the cast's thread. It never tips: the counts are
//                not on the frame.
//   the spend    Signet of Disenchantment: the Mesmer's own Energy, motes
//                off its own head dropping straight down to dust at its
//                feet. Nothing travels; it is thrown away.
//   the web      Web of Disruption: the hex board's pane with a web of pink
//                hairlines on it. It ends by shattering toward the HAND,
//                where the snap is, not toward the head.
//   the dark     Signet of Midnight: the seal gone night with the elite's
//   seal         gold rim, a short dark touch hand to head, and both heads
//                going dark in one frame (the darken). Blind itself is
//                body-conditions' wisp, drawn here as a stand-in.
// Nothing shakes, nothing is red or blue. Nothing is paid to the Mesmer.
import { disc, line, poly } from "./skill-signature-study-lib.mjs";
import { arcaneVocab } from "./arcane-study-vocab.mjs";
import { arcaneTempoVocab } from "./arcane-tempo-vocab.mjs";
import { arcaneMisstepVocab } from "./arcane-misstep-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {"burning" | "bleeding" | "poisoned" | "deep-wound" | "crippled" | "blind" | "dazed" | "diseased" | "weakened" | "cracked-armor"} Cue */
/** @typedef {{ k?: number, a?: number, ring?: number }} MoveOpts */
/** @typedef {{ k?: number, a?: number, lit?: boolean, crack?: number, rnd?: Rnd }} WebOpts */

/** body-conditions.ts' cue colours, as hex strings (CUE_COLOUR there). */
export const CUE = /** @type {Readonly<Record<Cue, string>>} */ ({
  burning: "#ffa657",
  bleeding: "#ff7b72",
  poisoned: "#b4d62c",
  "deep-wound": "#c4242f",
  crippled: "#c9b48a",
  blind: "#7d7d99",
  dazed: "#fff3b0",
  diseased: "#8a7a2e",
  weakened: "#aab0b8",
  "cracked-armor": "#f4f8ff",
});

export const arcaneMischiefVocab = (/** @type {number} */ S) => {
  const D = arcaneTempoVocab(S);
  const Mm = arcaneMisstepVocab(S);
  const A = arcaneVocab(S);
  const { u, R, TAU, ARCANE, GOLD, head, feet, chest, hand, slot, thread, along, flashAt } = D;
  const PINK = ARCANE.pink;
  const PLUM = ARCANE.plum;
  const NIGHT = "#17131c";
  const SMOKE = "#14141f";
  const SMOKE_EDGE = "#7d7d99";
  const ADJACENT = R * 2.9; // RANGE_MELEE, 40 u, on a 14 u body
  const IN_THE_AREA = R * 7.8; // AREA_IN_THE_AREA, 109 u
  const PANE_W = 5.2;
  const PANE_H = 7.2;

  // ---- conditions ------------------------------------------------------------------

  /**
   * body-conditions' cues standing in: one bead per condition at the head's
   * left flank (the hex slot is on the right), stacked up. The renderer draws
   * flames, drops and bubbles; the board only says where a condition sits.
   * @param {Pt} b @param {Cue[]} kinds @param {number} [a] @param {number} [Z]
   */
  const cue = (b, kinds, a = 1, Z = S) => {
    const r = 14 * Z;
    let s = "";
    kinds.forEach((kind, i) => {
      const x = b[0] - r * 0.95 - 1.2 * Z;
      const y = b[1] - r * 0.55 - 3.4 * Z * i;
      s += disc(x, y, 1.9 * Z, PLUM, 0.7 * a);
      s += disc(x, y, 1.3 * Z, CUE[kind], 0.95 * a);
    });
    return s;
  };

  /**
   * A condition on the move: a disc of its colour, plum rimmed, with a glass
   * glint. @param {Pt} p @param {Cue} kind @param {number} [a] @param {number} [sc]
   */
  const bead = (p, kind, a = 1, sc = 1) =>
    disc(p[0], p[1], u(2.3) * sc, PLUM, 0.85 * a) +
    disc(p[0], p[1], u(1.6) * sc, CUE[kind], 0.95 * a) +
    disc(p[0] - u(0.6) * sc, p[1] - u(0.6) * sc, u(0.45) * sc, ARCANE.glass, 0.9 * a);

  /**
   * Beads riding a thread from `from` to `to`, the first `k` of the way, one
   * per condition, spaced back along it. @param {Pt} from @param {Pt} to @param {Cue[]} kinds @param {number} k @param {Rnd} rnd @param {number} [a]
   */
  const ride = (from, to, kinds, k, rnd, a = 1) => {
    let s = "";
    kinds.forEach((kind, i) => {
      const t = Math.max(0.04, Math.min(0.96, k - i * 0.16));
      const c = along(from, to, t, -u(2.5) * Math.sin(t * Math.PI));
      c[0] += (rnd() - 0.5) * u(1);
      s += bead(c, kind, a);
    });
    return s;
  };

  /**
   * The spread: Epidemic. From the target's head a short thread to each
   * adjacent foe's head, the beads riding OUT `k` of the way, the adjacent
   * ring flat under the target. `ring` fades it (0 none). @param {Pt} target @param {Pt[]} foes @param {Rnd} rnd @param {Cue[]} kinds @param {MoveOpts} [o]
   */
  const spread = (target, foes, rnd, kinds, o = {}) => {
    const { k = 0.6, a = 1, ring = 0.35 } = o;
    const from = head(target);
    let s = ring > 0 ? A.groundRing(target, ADJACENT, PINK, u(1), ring * a) : "";
    for (const fo of foes) {
      const to = head(fo);
      s += thread(from, to, 0.5 * a);
      s += ride(from, to, kinds, k, rnd, a);
    }
    return s;
  };

  /**
   * The gather: Hypochondria. From each foe's head in the area a thread to
   * the target's head, the beads riding IN `k` of the way, the in-the-area
   * ring flat under the target. @param {Pt} target @param {Pt[]} foes @param {Rnd} rnd @param {Cue[][]} kinds one list per foe @param {MoveOpts} [o]
   */
  const gather = (target, foes, rnd, kinds, o = {}) => {
    const { k = 0.6, a = 1, ring = 0.3 } = o;
    const to = head(target);
    let s = ring > 0 ? A.groundRing(target, IN_THE_AREA, PINK, u(1), ring * a) : "";
    foes.forEach((fo, i) => {
      const from = head(fo);
      s += thread(from, to, 0.5 * a);
      s += ride(from, to, kinds[i] ?? [], k, rnd, a);
    });
    return s;
  };

  // ---- the strips ------------------------------------------------------------------

  /**
   * Lyssa's level beam: a glass beam with two tiny pans hanging level, plum
   * edged, `sc` its size. It never tips. @param {Pt} p @param {number} [sc] @param {number} [a]
   */
  const balance = (p, sc = 1, a = 1) => {
    const w = u(4.2) * sc;
    const drop = u(1.8) * sc;
    let s = line(
      [
        [p[0] - w, p[1]],
        [p[0] + w, p[1]],
      ],
      PLUM,
      u(1.4) * sc,
      0.9 * a,
    );
    s += line(
      [
        [p[0] - w, p[1]],
        [p[0] + w, p[1]],
      ],
      ARCANE.glass,
      u(0.6) * sc,
      0.95 * a,
    );
    s += line(
      [
        [p[0], p[1] - u(1.2) * sc],
        [p[0], p[1] + u(0.6) * sc],
      ],
      PLUM,
      u(0.8) * sc,
      0.9 * a,
    );
    for (const side of [-1, 1]) {
      const x = p[0] + side * w * 0.8;
      s += line(
        [
          [x, p[1]],
          [x, p[1] + drop],
        ],
        PLUM,
        u(0.5) * sc,
        0.8 * a,
      );
      s += A.ering([x, p[1] + drop], u(1.3) * sc, u(0.55) * sc, PINK, u(0.6) * sc, 0.9 * a);
    }
    return s;
  };

  /**
   * The spend: `n` of the Mesmer's own motes dropping off its head straight
   * down, `k` 0 at the head, 1 at the feet as dust. Nothing rides anywhere.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a] @param {number} [n]
   */
  const spend = (b, rnd, k = 0.5, a = 1, n = 5) => {
    const hd = head(b);
    const ft = feet(b);
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = hd[0] + (i - (n - 1) / 2) * u(2.6) + (rnd() - 0.5) * u(1.2);
      const t = Math.max(0, Math.min(1, k - i * 0.08));
      const y = hd[1] - u(3) + (ft[1] - hd[1] + u(3)) * t * t;
      const sz = u(1.6) * (1 - 0.35 * t);
      s += disc(x, y, sz * 1.35, PLUM, 0.7 * a * (1 - 0.5 * t));
      s += disc(x, y, sz, ARCANE.mote, 0.95 * a * (1 - 0.4 * t));
    }
    if (k > 0.8) s += A.dust(ft, R * 1.1, rnd, a * Math.min(1, (k - 0.8) * 4));
    return s;
  };

  // ---- the web ---------------------------------------------------------------------

  const GLYPH = {
    ...D.GLYPH,
    ...Mm.GLYPH,
    /** The web: six pink hairlines from a point with two arcs across them. @param {Pt} p @param {number} sc @param {number} a */
    web: (p, sc, a) => {
      let s = "";
      const r = u(2.6) * sc;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * TAU + TAU / 12;
        s += line(
          [p, [p[0] + Math.cos(ang) * r, p[1] + Math.sin(ang) * r]],
          PINK,
          u(0.5) * sc,
          0.9 * a,
        );
      }
      for (const rr of [0.45, 0.85]) {
        const pts = /** @type {Pt[]} */ ([]);
        for (let i = 0; i <= 6; i++) {
          const ang = (i / 6) * TAU + TAU / 12;
          pts.push([p[0] + Math.cos(ang) * r * rr, p[1] + Math.sin(ang) * r * rr]);
        }
        s += line(pts, PINK, u(0.45) * sc, 0.85 * a);
      }
      return s;
    },
    /** The balance, as a glyph. @param {Pt} p @param {number} sc @param {number} a */
    balance: (p, sc, a) => balance(p, sc * 0.55, a),
  };

  /**
   * The webbed pane at the slot: the hex board's pane with the web on it.
   * `k` forms it, `lit` flashes it, `crack` cracks it. @param {Pt} b @param {WebOpts} [o]
   */
  const web = (b, o = {}) => {
    const { k = 1, a = 1, lit = false, crack = 0, rnd = () => 0.5 } = o;
    const on = Math.min(k, 1);
    const sc = 0.3 + 0.7 * on;
    const p = slot(b);
    let s = A.pane(p, PANE_W, PANE_H, on, a, 0.25, rnd);
    if (crack > 0)
      s += A.cracks(
        p,
        u(PANE_W) * sc * 0.5,
        u(PANE_H) * sc * 0.5,
        Math.min(6, Math.ceil(crack) + 1),
        rnd,
        a,
      );
    s += GLYPH.web(p, sc, a * on);
    if (lit) s += flashAt(p, 5, 0.6 * a);
    return s;
  };

  /**
   * The web's end with a cast under it: the pane shatters toward the HAND
   * (the shards fly from the slot to the hand point, not the head) and the
   * snap is at the hand. `k` 1.1 the flash, 1.5 the shards gone. @param {Pt} b @param {Pt} toward where the cast was aimed @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const webEnd = (b, toward, rnd, k = 1.3, a = 1) => {
    const p = slot(b);
    const h = hand(b, toward);
    let s = "";
    const t = Math.min(1, Math.max(0, (k - 1) / 0.5));
    for (let i = 0; i < 6; i++) {
      const tt = Math.max(0.05, Math.min(0.95, t - i * 0.08));
      const c = along(p, h, tt, (rnd() - 0.5) * u(3));
      const len = u(3.5 + rnd() * 3) * (1.1 - 0.5 * t);
      const ang = Math.atan2(h[1] - p[1], h[0] - p[0]) + (rnd() - 0.5) * 0.8;
      const tip = /** @type {Pt} */ ([c[0] + Math.cos(ang) * len, c[1] + Math.sin(ang) * len]);
      const wd = len * 0.4;
      const l = /** @type {Pt} */ ([c[0] - Math.sin(ang) * wd, c[1] + Math.cos(ang) * wd]);
      const rr = /** @type {Pt} */ ([c[0] + Math.sin(ang) * wd, c[1] - Math.cos(ang) * wd]);
      s += poly([tip, l, rr], ARCANE.pane, 0.9 * a * (1 - 0.6 * t));
      s += line([l, tip], PLUM, u(0.5), 0.8 * a * (1 - 0.6 * t));
    }
    if (k < 1.3) s += flashAt(p, 4, 0.7 * a * (1.3 - k) * 3);
    s += D.snap(b, toward, a);
    return s;
  };

  // ---- the dark seal ---------------------------------------------------------------

  /**
   * Signet of Midnight's seal: the square seal at the chest gone night, the
   * elite's gold rim on it, a dim glint. `k` 0 glass, 1 full night.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const darkSeal = (b, k = 1, a = 1) => {
    const c = chest(b);
    const r = u(5.6);
    let s = poly(A.sheet(c, r * 2, r * 2, 0, 1), GOLD, 0.9 * a);
    s += poly(A.sheet(c, r * 2, r * 2, 0, 0.84), PLUM, 0.95 * a);
    s += poly(A.sheet(c, r * 2, r * 2, 0, 0.7), NIGHT, 0.95 * a * k);
    s += poly(A.sheet(c, r * 2, r * 2, 0, 0.7), ARCANE.pane, 0.9 * a * (1 - k));
    s += poly(
      [
        [c[0], c[1] - r * 0.5],
        [c[0] + r * 0.5, c[1]],
        [c[0], c[1] + r * 0.5],
        [c[0] - r * 0.5, c[1]],
      ],
      SMOKE_EDGE,
      0.9 * a,
    );
    s += disc(c[0] - r * 0.35, c[1] - r * 0.35, u(0.8), ARCANE.glass, 0.6 * a);
    return s;
  };

  /**
   * The touch: the thread's length at melee reach, dark: night under a weary
   * rim, hand to the foe's head. @param {Pt} c @param {Pt} t @param {number} [a]
   */
  const touch = (c, t, a = 1) => {
    const from = hand(c, t);
    const to = head(t);
    return (
      line([from, to], SMOKE_EDGE, u(2.2), 0.6 * a) +
      line([from, to], NIGHT, u(1.1), 0.95 * a) +
      disc(to[0], to[1], u(1.6), NIGHT, 0.9 * a)
    );
  };

  /**
   * The darken: a head going dark, a night disc blooming over it with a
   * weary rim, `k` 0..1 its bloom, fading past 0.6. @param {Pt} b @param {number} [k] @param {number} [a] @param {number} [Z]
   */
  const darken = (b, k = 0.6, a = 1, Z = S) => {
    const hd = /** @type {Pt} */ ([b[0], b[1] - 18 * Z]);
    const r = 14 * Z * (0.35 + 0.65 * k);
    const fa = a * (k < 0.6 ? 1 : 1 - (k - 0.6) * 2.5);
    return (
      disc(hd[0], hd[1], r, NIGHT, 0.85 * Math.max(0, fa)) +
      A.ering(hd, r, r, SMOKE_EDGE, 1 * Z, 0.8 * Math.max(0, fa))
    );
  };

  /**
   * body-conditions' Blind standing in: four fading blobs circling the head
   * at HEAD_LIFT, the lead pale, the trail smoke. `phase` turns it.
   * @param {Pt} b @param {number} [a] @param {number} [Z] @param {number} [phase]
   */
  const wisp = (b, a = 1, Z = S, phase = 0) => {
    const r = 14 * Z;
    const cy = b[1] - r * 0.85 - 4 * Z;
    let s = "";
    for (let i = 0; i < 4; i++) {
      const ang = phase + (i / 4) * 1.6;
      const x = b[0] + Math.cos(ang) * r * 0.95;
      const y = cy + Math.sin(ang) * r * 0.35;
      const col = i === 0 ? SMOKE_EDGE : SMOKE;
      s += disc(x, y, (2.6 - i * 0.45) * Z, col, (0.9 - i * 0.18) * a);
    }
    return s;
  };

  return {
    ...D,
    GLYPH,
    CUE,
    NIGHT,
    SMOKE_EDGE,
    ADJACENT,
    IN_THE_AREA,
    fever: Mm.fever,
    brassBreak: Mm.brassBreak,
    cue,
    bead,
    ride,
    spread,
    gather,
    balance,
    spend,
    web,
    webEnd,
    darkSeal,
    touch,
    darken,
    wisp,
  };
};
