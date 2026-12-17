// The Holy marks of a cleanse, a pact and a recall: the Protection Prayers
// vocabulary for board C of Monk slice 4 of #5273, built on the bond
// vocabulary (`holy-bond-vocab.mjs`, and under it the guard, the worn, the
// mend and the status boards) and beside it the party vocabulary
// (`holy-party-vocab.mjs`: the vigil, the rise, the hollow, the spill).
//
// Smiting removes by burning: the statuses board's smudge is eaten from
// below by a white flash, the hex pane is rayed and shattered, and the
// foes around pay. Protection removes by wiping: a soft pale stroke of the
// palm passes over the shoulder, the smudge lifts and thins to grey motes
// that drift up and are gone, nothing flashes, nothing is edged, and the
// heal that follows is the mend board's pour sized by the ladder. The
// family rule holds: edged reads as damage, soft reads as help, and a
// cleanse is help.
//
// New on this board: the wipe (a condition lifting under the palm), the
// draw (conditions travelling from the ally's shoulder to the Monk's, as
// grey motes on a grey thread), the ember (Burning's smudge, lit orange at
// the heart, so Extinguish's one paid heal reads), the gilding (a hex pane
// turning gold as it lifts) and the tiles it leaves on the armor band
// (Convert Hexes), the binding (a pact: a soft gold ring holding a foe's
// weapon hand, the hand hushed inside it) and its snap, and the recall
// (Rebirth: the corpse fading where it lay while the rise stands beside
// the Monk).

import { disc, line, poly } from "./skill-signature-study-lib.mjs";
import { holyBondVocab } from "./holy-bond-vocab.mjs";
import { holyPartyVocab } from "./holy-party-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {import("./holy-status-vocab.mjs").Mark} Mark */

/** @param {number} S px per unit */
export const holyCleanseVocab = (S) => {
  const P = holyPartyVocab(S);
  const K = holyBondVocab(S);
  const { u, TAU, HOLY, TONE, R, UP, arcPts, softArc, HUSH, holyMotes } = K;
  const { vigil, rise, hollow, spill } = P;

  /** Points scaled toward their centre by `k`. @param {Pt[]} pts @param {number} k */
  const shrink = (pts, k) => {
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
    const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    return pts.map((p) => /** @type {Pt} */ ([cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]));
  };

  /** A mark from an over string. @param {string} over */
  const over = (over) => /** @type {Mark} */ ({ under: "", over });

  /** @param {Pt} a @param {Pt} b @param {number} t */
  const lerp = (a, b, t) =>
    /** @type {Pt} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);

  // ---- conditions on a body ----------------------------------------------------------

  /**
   * Where the `i`th condition sits: the statuses board's smudge slot on the
   * left shoulder, the next ones outward along it, the third still inside
   * r+6.
   * @param {Pt} b @param {number} i
   */
  const smudgeSlot = (b, i) =>
    /** @type {Pt} */ ([b[0] - R * (0.55 + 0.3 * i), b[1] - R * (0.75 - 0.1 * i)]);

  /**
   * One smudge: the condition cue's four grey-brown discs curling up,
   * `lift` radii higher and thinner, `a` its alpha. `ember` lights it
   * orange at the heart: Burning.
   * @param {Pt} c @param {Rnd} rnd @param {number} [lift] @param {number} [a] @param {boolean} [ember]
   */
  const smudge = (c, rnd, lift = 0, a = 1, ember = false) => {
    let s = "";
    for (let i = 0; i < 4; i++) {
      const p = /** @type {Pt} */ ([
        c[0] + (i - 1.5) * R * 0.15 + (rnd() - 0.5) * u(1.6),
        c[1] - R * lift - i * R * 0.11 * (1 + lift),
      ]);
      s += disc(
        p[0],
        p[1],
        R * (0.19 - i * 0.03) * (1 - lift * 0.3),
        i % 2 ? TONE.smudge : TONE.smudgeLit,
        a * 0.85 * (1 - i * 0.12),
      );
    }
    if (ember) {
      s += disc(c[0], c[1] - R * lift, R * 0.13, TONE.ember, a * 0.95);
      s += disc(c[0], c[1] - R * lift, R * 0.06, HOLY.core, a * 0.9);
      s += disc(c[0] + R * 0.1, c[1] - R * (lift + 0.22), u(0.7), TONE.ember, a * 0.8);
    }
    return s;
  };

  /**
   * `n` conditions worn on the left shoulder, still. `ember` is the index
   * of the one that is Burning, if any.
   * @param {Pt} b @param {number} n @param {Rnd} rnd @param {{ ember?: number }} [o]
   */
  const conditions = (b, n, rnd, o = {}) => {
    let s = "";
    for (let i = 0; i < n; i++) s += smudge(smudgeSlot(b, i), rnd, 0, 1, o.ember === i);
    return over(s);
  };

  // ---- the wipe -----------------------------------------------------------------------

  /**
   * The palm's stroke: a soft pale gold arc at r+1 sweeping over the left
   * shoulder from the heart side outward, `k` 0..1 how far it has gone,
   * past 1 fading. No edge, no flash: this is help.
   * @param {Pt} b @param {number} k
   */
  const palmStroke = (b, k) => {
    const on = Math.min(1, k);
    const a = k > 1 ? Math.max(0, 1 - (k - 1) * 1.5) : 1;
    if (a <= 0 || on <= 0) return "";
    const a0 = UP - TAU * 0.06;
    const a1 = UP - TAU * (0.06 + 0.17 * on);
    return softArc(arcPts(b, R + u(1), a1, a0), u(2.2), a * (0.6 + 0.4 * on), 0);
  };

  /**
   * The wipe: `n` conditions lifting under the palm, `k` 0..1 the lift
   * (the smudges rise a third of a radius, thin, and give up grey motes
   * that drift up no higher than r+6), past 1 everything is gone but the
   * last motes. `remaining` conditions stay still beside them, outward,
   * so what is left reads next to what goes.
   * @param {Pt} b @param {number} n @param {number} k @param {Rnd} rnd
   * @param {{ remaining?: number, ember?: number }} [o]
   */
  const wipe = (b, n, k, rnd, o = {}) => {
    const on = Math.min(1, k);
    let s = palmStroke(b, k * 1.2);
    for (let i = 0; i < n; i++) {
      const c = smudgeSlot(b, i);
      if (k < 1) s += smudge(c, rnd, on * 0.35, 1 - on * 0.85, o.ember === i);
      if (on > 0.3) {
        const t = Math.min(1, (k - 0.3) / 0.9);
        for (let m = 0; m < 4; m++) {
          const p = /** @type {Pt} */ ([
            c[0] + (rnd() - 0.5) * R * 0.5,
            c[1] - R * (0.3 + t * 0.55) - m * u(1.1) * t,
          ]);
          s += disc(p[0], p[1], u(0.8), m % 2 ? TONE.smudgeLit : HOLY.light, (1 - t) * 0.8);
        }
      }
    }
    const rem = o.remaining ?? 0;
    for (let i = 0; i < rem; i++) s += smudge(smudgeSlot(b, n + i), rnd, 0, 1, o.ember === n + i);
    return over(s);
  };

  // ---- the draw -----------------------------------------------------------------------

  /**
   * The draw: `n` conditions travelling from the ally's shoulder to the
   * Monk's along a sagging grey thread, `k` 0..1 how far, past 1 the
   * thread fades and the smudges sit on the Monk. Air art between two
   * bodies, the only grey thing that crosses the floor on a Holy board.
   * @param {Pt} ally @param {Pt} monk @param {number} n @param {number} k @param {Rnd} rnd
   */
  const draw = (ally, monk, n, k, rnd) => {
    const on = Math.min(1, k);
    const a = k > 1 ? Math.max(0, 1 - (k - 1) * 2) : 1;
    let s = "";
    for (let i = 0; i < n; i++) {
      const from = smudgeSlot(ally, i);
      const to = smudgeSlot(monk, i);
      if (a > 0) {
        const pts = /** @type {Pt[]} */ ([]);
        for (let j = 0; j <= 10; j++) {
          const t = j / 10;
          const p = lerp(from, to, t);
          pts.push([p[0], p[1] + Math.sin(t * Math.PI) * R * 0.35]);
        }
        s += line(pts, TONE.smudge, u(0.8), 0.45 * a);
        for (let j = 0; j < 5; j++) {
          const t = Math.min(1, Math.max(0, on - (j + 1) * 0.08));
          const p = lerp(from, to, t);
          s += disc(
            p[0],
            p[1] + Math.sin(t * Math.PI) * R * 0.35,
            u(0.9),
            j % 2 ? TONE.smudgeLit : TONE.smudge,
            a * 0.9 * (1 - j * 0.15),
          );
        }
      }
      if (k < 0.9) {
        const p = lerp(from, to, on);
        s += smudge([p[0], p[1] + Math.sin(on * Math.PI) * R * 0.35], rnd, 0, 0.9, false);
      } else s += smudge(to, rnd, 0, 1, false);
    }
    return s;
  };

  // ---- hexes: the gilding and the tiles ----------------------------------------------

  /**
   * Where the `i`th hex pane sits: the statuses board's hex slot on the
   * right shoulder, the next ones outward and a little up.
   * @param {Pt} b @param {number} i
   */
  const paneBase = (b, i) => /** @type {Pt} */ ([b[0] + R * 0.26 * i, b[1] - R * 0.1 * i]);

  /**
   * The renderer's hex pane, the statuses board's shape without its ray: a
   * violet slab in the hex slot, `a` its alpha.
   * @param {Pt} c @param {number} [a]
   */
  const hexPane = (c, a = 1) => {
    const w = R * 0.3,
      h = R * 0.36;
    const pts = /** @type {Pt[]} */ ([
      [c[0] - w, c[1] + h * 0.3],
      [c[0] + w * 0.2, c[1] - h],
      [c[0] + w, c[1] - h * 0.2],
      [c[0] - w * 0.2, c[1] + h],
    ]);
    return poly(pts, TONE.violetDeep, a) + poly(shrink(pts, 0.7), TONE.violet, a);
  };

  /**
   * `n` hex panes lifting softly off the right shoulder, `k` 0..1 the lift
   * (half a radius, no ray, this is not Smiting), thinning as they go.
   * `gild` 0..1 turns them gold as they rise: Convert Hexes making armor of
   * them. Past `k` 1 they are gone.
   * @param {Pt} b @param {number} n @param {number} k @param {number} [gild]
   */
  const paneLift = (b, n, k, gild = 0) => {
    const on = Math.min(1, k);
    if (k >= 1) return "";
    let s = "";
    for (let i = 0; i < n; i++) {
      const base = paneBase(b, i);
      const c = K.slot(base);
      s += hexPane([c[0], c[1] - R * on * 0.5], 1 - on * 0.7);
      if (gild > 0) {
        s += disc(c[0], c[1] - R * on * 0.5, R * 0.38, HOLY.gold, gild * 0.85 * (1 - on * 0.4));
        s += disc(c[0], c[1] - R * on * 0.5, R * 0.14, HOLY.core, gild * 0.9 * (1 - on * 0.4));
      }
    }
    return s;
  };

  /**
   * The tiles: Convert Hexes' armor, `n` deeper-gold squares on the armor
   * band's radius (r−1.5) along the right shoulder, one per Necromancer
   * hex turned, `k` 0..1 how lit. Inside the rim like every armor on
   * these boards, several where Reverse Hex's patch is one and on the rim.
   * @param {Pt} b @param {number} n @param {number} [k]
   */
  const tiles = (b, n, k = 1) => {
    let s = "";
    const side = u(3);
    for (let i = 0; i < n; i++) {
      const ang = UP + TAU * (0.07 + 0.055 * i);
      const c = /** @type {Pt} */ ([
        b[0] + Math.cos(ang) * (R - u(1.5)),
        b[1] + Math.sin(ang) * (R - u(1.5)),
      ]);
      s += `<rect x="${(c[0] - side / 2).toFixed(2)}" y="${(c[1] - side / 2).toFixed(2)}" width="${side.toFixed(2)}" height="${side.toFixed(2)}" rx="${u(0.3).toFixed(2)}" fill="${HOLY.gold}" opacity="${(0.95 * k).toFixed(2)}" transform="rotate(${((ang / TAU) * 360 + 90).toFixed(1)} ${c[0].toFixed(2)} ${c[1].toFixed(2)})"/>`;
      s += disc(c[0], c[1], u(0.8), HOLY.core, 0.9 * k);
    }
    return over(s);
  };

  // ---- the pact ------------------------------------------------------------------------

  /** A foe's weapon hand, where the statuses board's honor disc sits. @param {Pt} b */
  const weaponHand = (b) => /** @type {Pt} */ ([b[0] + R * 0.85, b[1] + R * 0.1]);

  /**
   * The binding: a pact worn by a foe. A soft gold ring, 0.32 r, round the
   * weapon hand, the hand hushed grey inside it and a white point at the
   * ring's top. Smiting's honor lights the hand and throws motes off it;
   * the pact holds it, closed and still. `k` 0..1 how lit (the cast draws
   * it closed), `snap` 0..1 the break: the ring parts into two arcs that
   * fly off and fade, a white point where it was.
   * @param {Pt} b @param {number} [k] @param {number} [snap]
   */
  const binding = (b, k = 1, snap = 0) => {
    const h = weaponHand(b);
    const r = R * 0.32;
    let s = "";
    if (snap > 0) {
      const a = Math.max(0, 1 - snap);
      const off = R * 0.4 * snap;
      s += softArc(
        arcPts([h[0] - off, h[1] + off * 0.3], r, UP + 0.2, UP + Math.PI - 0.2),
        u(1.2),
        a,
        0,
      );
      s += softArc(
        arcPts([h[0] + off, h[1] - off * 0.3], r, UP + Math.PI + 0.2, UP + TAU - 0.2),
        u(1.2),
        a,
        0,
      );
      s += disc(h[0], h[1], u(2.4) * (1 + snap), HOLY.core, 0.9 * a);
      return over(s);
    }
    s += disc(h[0], h[1], R * 0.17, HUSH, 0.85 * k);
    s += disc(h[0], h[1], R * 0.08, "#2a2f36", 0.8 * k);
    s += softArc(arcPts(h, r, 0, TAU * Math.min(1, k) - 0.001), u(1.2), 0.6 + 0.4 * k, 0);
    if (k >= 1) s += disc(h[0], h[1] - r, u(1), HOLY.core, 0.95);
    return over(s);
  };

  /**
   * Amity's reach: the adjacent ring, a soft gold ring at `r` units from
   * the Monk flashing out at the cast's end, `k` 0..1 running out, past 1
   * fading. Soft, where Smiting's bursts are edged.
   * @param {Pt} b @param {number} r @param {number} [k]
   */
  const pactRing = (b, r, k = 1) => {
    const on = Math.min(1, k);
    const a = k > 1 ? Math.max(0, 1 - (k - 1) * 1.5) : 1;
    if (a <= 0) return "";
    return softArc(arcPts(b, u(r) * on, 0, TAU - 0.001), u(1.6), a * 0.7, 0);
  };

  // ---- the recall --------------------------------------------------------------------------

  /** The corpse fading where it lay, `k` 0..1 gone. @param {Pt} d @param {string} team @param {number} k */
  const corpseFading = (d, team, k) =>
    `<g opacity="${Math.max(0, 1 - k).toFixed(2)}">${K.fallen(d, team)}</g>`;

  /**
   * The recall: Rebirth's teleport, motes leaving the corpse along a high
   * arc to where the rise stands by the Monk, `k` 0..1 how far the head
   * has gone, past 1 the tail fades.
   * @param {Pt} d @param {Pt} to @param {number} k @param {Rnd} rnd
   */
  const recall = (d, to, k, rnd) => {
    const on = Math.min(1, k);
    const a = k > 1 ? Math.max(0, 1 - (k - 1) * 1.6) : 1;
    if (a <= 0) return "";
    let s = "";
    const h = R * 1.6;
    for (let j = 0; j < 9; j++) {
      const t = Math.max(0, on - j * 0.07);
      if (t <= 0) break;
      const p = lerp(d, to, t);
      const q = /** @type {Pt} */ ([p[0] + (rnd() - 0.5) * u(2), p[1] - Math.sin(t * Math.PI) * h]);
      s += disc(
        q[0],
        q[1],
        u(1.2 - j * 0.08),
        j % 3 ? HOLY.mote : HOLY.core,
        a * (0.95 - j * 0.09),
      );
    }
    return s;
  };

  return {
    ...K,
    vigil,
    rise,
    hollow,
    spill,
    holyMotes,
    smudgeSlot,
    smudge,
    conditions,
    palmStroke,
    wipe,
    draw,
    paneLift,
    tiles,
    hexPane,
    weaponHand,
    binding,
    pactRing,
    corpseFading,
    recall,
  };
};
