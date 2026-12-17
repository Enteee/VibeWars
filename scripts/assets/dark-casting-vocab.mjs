// The Dark marks of the casting curses: Necromancer slice 3, board B of
// #5273, built on board A's `dark-curse-vocab.mjs` (the snap, the places of
// the attack curses) over the Dark hex of `dark-status-vocab.mjs` (the leech
// at the slot over a pool) and the Dark vocabulary of `dark-study-vocab.mjs`.
//
// A curse WAITS on the limb of the deed (board A). The casting curses wait
// where casting lives: the THROAT for the voice (the gag, the bell, the
// lungs), the BROW for the mind (the brow band, the rime's hood), the BELT
// for the energy (the vial, draining or cracked), the SLOT for what lands
// on the body (the spines under the leech), the CHEST for the soul (the
// knot, and the rime's spine beside it). The leech still says Dark hex; the
// mark says which curse, and where it sits says what it waits for.
//
// The answer is still the snap: the mark flashes lit, three deep cracks
// drive from it into the body, a dark pulse runs inside the rim, 300 ms.
// Soul Bind alone snaps on another body, the healer. Energy is the one new
// tone question of this board: GW1's energy is blue and blue is a team's,
// so the vial's fill is the pale pulse of #5332, the light tone Dark
// already has, and so are the rime's beads (cold is pale in every family).
// Nothing is drawn from the curse's caster and nothing goes past r+6.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { darkVocab } from "./dark-study-vocab.mjs";
import { darkCurseVocab } from "./dark-curse-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */

export const darkCastingVocab = (/** @type {number} */ S) => {
  const D = darkVocab(S);
  const K = darkCurseVocab(S);
  const { dir, step, perp } = D;
  const { u, BODY, TAU, DARK, PALE, ellipse, ring, sliver, chest, perch, snap } = K;
  const { R, LIT, paleBead, drips } = K;

  // ---- places --------------------------------------------------------------------

  /** The throat: under the chin, where a shout leaves. @param {Pt} b */
  const throat = (b) => /** @type {Pt} */ ([b[0], b[1] - R * 0.52]);
  /** The brow: the top of the head, where the mind is. @param {Pt} b */
  const brow = (b) => /** @type {Pt} */ ([b[0], b[1] - R * 0.8]);
  /** The belt: the hip on the shield side, where the energy hangs. @param {Pt} b */
  const belt = (b) => /** @type {Pt} */ ([b[0] + R * 0.38, b[1] + R * 0.42]);
  /** The nape, the top of the spine, behind the throat. @param {Pt} b */
  const nape = (b) => /** @type {Pt} */ ([b[0] + R * 0.2, b[1] - R * 0.62]);

  /** A lit upper edge along a horizontal span: the rule every mark on the body follows. */
  const litEdge = (/** @type {Pt} */ a, /** @type {Pt} */ b, w = 0.6, al = 1) =>
    line([a, b], LIT, u(w), 0.75 * al);

  // ---- the energy: the vial -------------------------------------------------------

  /**
   * The vial at the belt: a small smoke flask, deep, its neck and shoulder
   * lit, the energy inside a pale fill `fill` 0..1 high. `k` grows it in,
   * `tilt` (Depravity) leans it and cracks it. `a` fades it.
   * @param {Pt} b
   */
  const vial = (b, fill = 1, k = 1, tilt = 0, a = 1) => {
    const p = belt(b);
    const rx = u(2.4) * k,
      ry = u(3.1) * k;
    const c = /** @type {Pt} */ ([p[0] + tilt * u(1.2), p[1] + ry * 0.2]);
    const rot = tilt * 28;
    let s = `<g transform="rotate(${f(rot)} ${f(c[0])} ${f(c[1])})">`;
    s += ellipse(c, rx * 1.25, ry * 1.2, DARK.deep, 0.55 * a); // the shadow behind it
    s += ellipse(c, rx, ry, DARK.smoke, 0.95 * a);
    // the fill: a pale band in the lower `fill` of the flask
    if (fill > 0) {
      const top = c[1] + ry - 2 * ry * Math.min(1, fill);
      const h = c[1] + ry * 0.92 - top;
      if (h > 0) {
        const wAt = rx * 0.78;
        s += `<rect x="${f(c[0] - wAt)}" y="${f(top)}" width="${f(wAt * 2)}" height="${f(h)}" rx="${f(u(0.8))}" fill="${PALE}" fill-opacity="${f(0.8 * a)}"/>`;
        s += line(
          [
            [c[0] - wAt, top],
            [c[0] + wAt, top],
          ],
          "#ffffff",
          u(0.4),
          0.7 * a,
        );
      }
    }
    // the neck and the lit shoulder
    const nk = /** @type {Pt} */ ([c[0], c[1] - ry]);
    s += `<rect x="${f(nk[0] - rx * 0.38)}" y="${f(nk[1] - u(1.6) * k)}" width="${f(rx * 0.76)}" height="${f(u(1.8) * k)}" fill="${DARK.deep}" fill-opacity="${f(0.95 * a)}"/>`;
    s += litEdge([c[0] - rx * 0.7, c[1] - ry * 0.55], [c[0] - rx * 0.1, c[1] - ry * 0.92], 0.6, a);
    if (tilt > 0) {
      // Depravity's crack: a lit zigzag down the flask's lower side, a bead at its lip
      const z = /** @type {Pt[]} */ ([
        [c[0] + rx * 0.5, c[1] - ry * 0.1],
        [c[0] + rx * 0.2, c[1] + ry * 0.25],
        [c[0] + rx * 0.55, c[1] + ry * 0.55],
      ]);
      s += line(z, DARK.deep, u(1.2), 0.95 * a);
      s += line(z, LIT, u(0.45), 0.8 * tilt * a);
    }
    s += `</g>`;
    return s;
  };

  /**
   * The drip: a pale bead leaving the vial's foot and falling, `t` 0..1 of
   * its fall, thinning as it goes. Malaise's and Wither's constant drain.
   * @param {Pt} b
   */
  const vialDrip = (b, t = 0.5, a = 1) => {
    const p = belt(b);
    const y0 = p[1] + u(3.6),
      y1 = p[1] + u(8.5);
    const q = /** @type {Pt} */ ([p[0], y0 + (y1 - y0) * t]);
    return paleBead(q, 1.1 * (1 - t * 0.5), (1 - t * 0.6) * a);
  };

  /**
   * Depravity's spill: the cracked vial leaks a pale thread that drifts
   * off the body toward the near foe, `k` 0..1 its length, never past r+6.
   * @param {Pt} b
   */
  const spill = (b, k = 1, a = 1) => {
    const p = belt(b);
    const from = /** @type {Pt} */ ([p[0] + u(1.6), p[1] + u(1.2)]);
    const to = /** @type {Pt} */ ([b[0] + R + u(5.2), p[1] + u(1.8)]);
    const mid = /** @type {Pt} */ ([(from[0] + to[0]) / 2, from[1] + u(1.6)]);
    const end = K.lerp(from, to, k);
    let s = line([from, K.lerp(from, mid, k), end], DARK.deep, u(1.6), 0.6 * a);
    s += line([from, K.lerp(from, mid, k), end], PALE, u(0.6), 0.75 * a);
    s += paleBead(end, 1.0, a);
    return s;
  };

  /**
   * Wither's shrivel: three thin deep tendrils across the torso from the
   * chest, like dry cracks, faintly lit. `k` grows them.
   * @param {Pt} b
   */
  const shrivel = (b, k = 1, a = 1) => {
    const c = chest(b);
    let s = "";
    const arms = /** @type {Array<[number, number, number]>} */ ([
      [-0.55, 0.35, 0.78],
      [0.5, 0.25, 0.7],
      [-0.1, 0.72, 0.62],
    ]);
    for (const [dx, dy, L] of arms) {
      const d = dir(c, [c[0] + dx, c[1] + dy]);
      const n = perp(d);
      const pts = /** @type {Pt[]} */ ([c]);
      for (let i = 1; i <= 3; i++) {
        const q = step(c, d, (R * L * k * i) / 3);
        const wob = Math.sin(i * 2.3) * u(0.9);
        pts.push([q[0] + n[0] * wob, q[1] + n[1] * wob]);
      }
      s += line(pts, DARK.deep, u(1.7), 0.95 * a);
      s += line(pts, LIT, u(0.55), 0.8 * a);
    }
    return s;
  };

  /**
   * Wither's answer at energy 0: the vial bursts, three shards leave the
   * belt and the snap drives in from it, `k` 0..1. The hex ends with it.
   * @param {Pt} b
   */
  const vialBurst = (b, k = 0.5, a = 1) => {
    const p = belt(b);
    let s = snap(b, p, k, a);
    const fade = 1 - Math.max(0, k - 0.5) * 2;
    for (const an of [-0.9, -0.2, 0.6]) {
      const d = /** @type {Pt} */ ([Math.cos(an), Math.sin(an)]);
      const q = step(p, d, u(2) + k * u(5));
      s += sliver(q, d, u(2.2) * (1 - k * 0.4), 1.1, 0.9 * fade * a);
    }
    s += disc(p[0], p[1], u(2.2) * (1 - k), PALE, 0.9 * fade * a);
    return s;
  };

  // ---- the voice: the throat ----------------------------------------------------

  /**
   * Vocal Minority's gag: a smoke band across the mouth, lit along its top,
   * its ends curled back round the jaw. `k` grows it in.
   * @param {Pt} b
   */
  const gag = (b, k = 1, a = 1) => {
    const t = throat(b);
    const y = t[1] - u(1.2);
    const w = R * 0.78 * k;
    const h = u(2.6);
    let s = `<rect x="${f(b[0] - w)}" y="${f(y - h / 2)}" width="${f(w * 2)}" height="${f(h)}" rx="${f(h / 2)}" fill="${DARK.deep}" fill-opacity="${f(0.95 * a)}"/>`;
    s += `<rect x="${f(b[0] - w * 0.9)}" y="${f(y - h / 2 + u(0.5))}" width="${f(w * 1.8)}" height="${f(h * 0.5)}" rx="${f(h / 4)}" fill="${DARK.smoke}" fill-opacity="${f(0.9 * a)}"/>`;
    s += litEdge(
      [b[0] - w * 0.85, y - h / 2 + u(0.3)],
      [b[0] + w * 0.85, y - h / 2 + u(0.3)],
      0.55,
      a,
    );
    // the knot's ends, curled back at the jaw on the far side
    for (const sx of [-1, 1]) {
      const e = /** @type {Pt} */ ([b[0] + sx * w, y]);
      s += line(
        [e, [e[0] + sx * u(1.2), e[1] + u(1.6)], [e[0] + sx * u(0.4), e[1] + u(3)]],
        DARK.deep,
        u(1.1),
        0.9 * a,
      );
    }
    return s;
  };

  /**
   * Cacophony's bell: a small smoke bell hung at the throat, mouth down,
   * its shoulder lit, a deep clapper below. `crack` 0..1 is the shout: the
   * bell splits down the middle and the crack lights.
   * @param {Pt} b
   */
  const bell = (b, k = 1, crack = 0, a = 1) => {
    const t = throat(b);
    const c = /** @type {Pt} */ ([t[0], t[1] + u(0.6)]);
    const w = u(5.2) * k,
      h = u(6.0) * k;
    const gap = crack * u(0.9);
    let s = "";
    for (const sx of [-1, 1]) {
      const x0 = c[0] + sx * gap;
      const pts = /** @type {Pt[]} */ ([
        [x0, c[1] - h / 2],
        [x0 + sx * w * 0.32, c[1] - h / 2 + u(0.4)],
        [x0 + sx * w * 0.55, c[1] + h * 0.2],
        [x0 + sx * w, c[1] + h / 2 - u(0.4)],
        [x0 + sx * w, c[1] + h / 2],
        [x0, c[1] + h / 2],
      ]);
      s += poly(pts, DARK.deep, 0.95 * a);
      s += poly(
        pts.map((q) => /** @type {Pt} */ ([q[0] + sx * u(0.2), q[1] + u(0.3)])),
        DARK.smoke,
        0.5 * a,
      );
      if (sx < 0) s += line(pts.slice(0, 4), LIT, u(0.5), 0.8 * a);
    }
    s += litEdge(
      [c[0] - w * 0.3, c[1] - h / 2 + u(0.5)],
      [c[0] - gap, c[1] - h / 2 + u(0.15)],
      0.55,
      a,
    );
    // the hanger and the clapper
    s += line(
      [
        [c[0], c[1] - h / 2],
        [c[0], c[1] - h / 2 - u(1.4)],
      ],
      DARK.deep,
      u(0.9),
      0.9 * a,
    );
    s += disc(c[0], c[1] + h / 2 + u(0.4), u(1.2) * k, DARK.deep, 0.95 * a);
    if (crack > 0) {
      s += line(
        [
          [c[0], c[1] - h / 2],
          [c[0], c[1] + h / 2],
        ],
        LIT,
        u(0.5),
        0.9 * crack * a,
      );
      s += disc(c[0], c[1] + h / 2 + u(0.4), u(1.4) * crack, LIT, 0.8 * crack * a);
    }
    return s;
  };

  /**
   * Ulcerous Lungs: two deep smoke lobes on the chest either side of the
   * midline, lit along their tops, each flecked maroon. `k` grows them in,
   * `heave` 0..1 swells them at the cough.
   * @param {Pt} b
   */
  const lungs = (b, k = 1, heave = 0, a = 1) => {
    const c = chest(b);
    let s = "";
    for (const sx of [-1, 1]) {
      const lc = /** @type {Pt} */ ([c[0] + sx * u(2.9) * k, c[1] + u(0.8)]);
      const rx = (u(2.2) + heave * u(0.5)) * k,
        ry = (u(3.1) + heave * u(0.4)) * k;
      s += ellipse(lc, rx, ry, DARK.deep, 0.95 * a);
      s += ellipse([lc[0] + sx * u(0.2), lc[1] + u(0.5)], rx * 0.7, ry * 0.75, DARK.smoke, 0.7 * a);
      s += litEdge(
        [lc[0] - rx * 0.5, lc[1] - ry * 0.85],
        [lc[0] + rx * 0.5, lc[1] - ry * 0.85],
        0.5,
        a,
      );
      // the ulcers: two maroon flecks, a lit pinpoint on each
      for (const [fx, fy] of [
        [0.1, -0.2],
        [-0.3, 0.45],
      ]) {
        const q = /** @type {Pt} */ ([lc[0] + fx * rx, lc[1] + fy * ry]);
        s += disc(q[0], q[1], u(0.75) * k, DARK.maroon, 0.95 * a);
        s += disc(q[0] - u(0.2), q[1] - u(0.2), u(0.25), DARK.maroonLit, 0.9 * a);
      }
    }
    // the windpipe joins them to the throat
    s += line([[c[0], c[1] - u(1.4)], throat(b)], DARK.deep, u(1.2), 0.9 * a);
    return s;
  };

  /**
   * The cough: maroon drips from the mouth as the shout opens the ulcers,
   * the Bleeding going on. Reads with the lungs heaving. @param {Pt} b @param {Rnd} rnd
   */
  const cough = (b, rnd, a = 1) => {
    const t = throat(b);
    return drips([t[0] - u(1.2), t[1] + u(0.4)], 3, rnd, 5, 0.9 * a);
  };

  // ---- the mind: the brow -------------------------------------------------------------

  /**
   * Atrophy's brow band: a smoke band round the brow, lit along its top,
   * pinched tighter by `squeeze` 0..1 so the head looks held. `k` grows it.
   * @param {Pt} b
   */
  const browBand = (b, k = 1, squeeze = 0, a = 1) => {
    const p = brow(b);
    const rx = R * (0.74 - squeeze * 0.08) * k,
      ry = R * 0.2 * k;
    let s = ring(p, rx, ry, DARK.deep, u(2.6), 0.95 * a);
    s += ring(p, rx, ry, DARK.smoke, u(1.3), 0.9 * a);
    // the lit top: the front arc of the band
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 8; i++) {
      const an = Math.PI + (i / 8) * Math.PI;
      pts.push([p[0] + Math.cos(an) * rx, p[1] + Math.sin(an) * ry - u(1.1)]);
    }
    s += line(pts, LIT, u(0.55), 0.7 * a);
    if (squeeze > 0) {
      // the pinch: two deep dents where the band bites the temples
      for (const sx of [-1, 1]) {
        const q = /** @type {Pt} */ ([p[0] + sx * rx, p[1]]);
        s += disc(q[0], q[1], u(1.5) * squeeze, DARK.deep, 0.95 * a);
        s += disc(q[0], q[1] - u(0.5), u(0.6) * squeeze, LIT, 0.8 * a);
      }
    }
    return s;
  };

  /**
   * The rime of Spinal Shivers: five pale beads down the spine from the
   * nape to the waist over a thin deep line, cold sitting on the back.
   * `dread` (Shivers of Dread) hoods the brow with three more beads. `k`
   * grows it from the nape down.
   * @param {Pt} b
   */
  const rime = (b, k = 1, dread = false, a = 1) => {
    const n = nape(b);
    const w = /** @type {Pt} */ ([b[0] + R * 0.28, b[1] + R * 0.55]);
    const end = K.lerp(n, w, k);
    let s = line([n, end], DARK.deep, u(1.6), 0.9 * a);
    s += line(
      [
        [n[0] - u(0.3), n[1] - u(0.3)],
        [end[0] - u(0.3), end[1] - u(0.3)],
      ],
      DARK.smoke,
      u(0.6),
      0.8 * a,
    );
    const count = Math.max(1, Math.round(5 * k));
    for (let i = 0; i < count; i++) {
      const q = K.lerp(n, w, (i / 4) * k);
      s += paleBead(q, i % 2 === 0 ? 1.15 : 0.85, a);
    }
    if (dread) {
      const p = brow(b);
      for (const dx of [-0.42, 0, 0.42]) {
        const q = /** @type {Pt} */ ([p[0] + dx * R, p[1] - u(0.6) + Math.abs(dx) * R * 0.22]);
        s += paleBead(q, dx === 0 ? 1.15 : 0.9, a);
      }
    }
    return s;
  };

  /**
   * The shiver the frame cannot see today: the beads flash white and a
   * tremor of three short pale strokes leaves the spine, `k` 0..1. Drawn on
   * the board as what an `interrupted` hit would play. @param {Pt} b
   */
  const shiver = (b, k = 0.5, a = 1) => {
    const n = nape(b);
    const fade = 1 - Math.max(0, k - 0.5) * 2;
    let s = "";
    for (let i = 0; i < 3; i++) {
      const q = /** @type {Pt} */ ([n[0] + u(1.2), n[1] + (i + 0.5) * u(3.4)]);
      s += line([q, [q[0] + u(2.4) + k * u(2), q[1] - u(0.6)]], PALE, u(0.6), 0.85 * fade * a);
    }
    s += D.darkPulse(chest(b), 4 + k * 6, (1 - k * 0.6) * a);
    return s;
  };

  // ---- the soul: the chest and the slot ---------------------------------------------

  /**
   * Soul Bind's knot: two interlocked smoke rings at the chest, deep with
   * lit tops, and a loose cord-end lying up over the far shoulder, waiting
   * for a hand to take it. `k` grows it in.
   * @param {Pt} b
   */
  const knot = (b, k = 1, a = 1) => {
    const c = chest(b);
    const r0 = u(2.2) * k;
    let s = "";
    for (const sx of [-1, 1]) {
      const q = /** @type {Pt} */ ([c[0] + sx * r0 * 0.6, c[1] + sx * u(0.3)]);
      s += ring(q, r0, r0 * 0.85, DARK.deep, u(2), 0.95 * a);
      s += ring(q, r0, r0 * 0.85, DARK.smoke, u(0.9), 0.9 * a);
      s += line(
        [
          [q[0] - r0 * 0.6, q[1] - r0 * 0.8],
          [q[0] + r0 * 0.3, q[1] - r0 * 0.95],
        ],
        LIT,
        u(0.5),
        0.7 * a,
      );
    }
    // the cord-end: from the knot up over the far (perch) shoulder, its end free
    const pch = perch(b);
    const cord = /** @type {Pt[]} */ ([
      [c[0] - r0 * 1.2, c[1] - u(0.6)],
      [b[0] - R * 0.62, b[1] - R * 0.62],
      [pch[0] + u(1.2), pch[1] + u(1.2)],
      [pch[0] - u(0.6), pch[1] + u(2.6)],
    ]);
    const shown = cord.slice(0, Math.max(2, Math.round(cord.length * k)));
    s += line(shown, DARK.deep, u(1.5), 0.95 * a);
    s += line(shown, DARK.smoke, u(0.6), 0.85 * a);
    const tip = shown[shown.length - 1];
    s += disc(tip[0], tip[1], u(1), DARK.deep, 0.95 * a);
    s += disc(tip[0] - u(0.3), tip[1] - u(0.3), u(0.4), LIT, 0.8 * a);
    return s;
  };

  /**
   * The knot taking: Soul Bind's answer on the HEALER, not the bearer. The
   * knot forms at `p` (the healer's hand) and the snap drives in from it to
   * the healer's chest, `k` 0..1. @param {Pt} healer @param {Pt} p
   */
  const bindTake = (healer, p, k = 0.5, a = 1) => {
    const fade = 1 - Math.max(0, k - 0.5) * 2;
    const r0 = u(1.8) * Math.min(1, k * 2);
    let s = snap(healer, p, k, a);
    for (const sx of [-1, 1]) {
      const q = /** @type {Pt} */ ([p[0] + sx * r0 * 0.6, p[1]]);
      s += ring(q, r0, r0 * 0.85, DARK.deep, u(1.6), 0.95 * fade * a);
      s += ring(q, r0, r0 * 0.85, LIT, u(0.5), 0.8 * fade * a);
    }
    return s;
  };

  /**
   * Soul Barbs' spines: four deep thorns rising from the rim on the right
   * flank under the leech, where a new hex or enchantment lands, lit at
   * their tips by `flare` 0..1. `k` grows them in. Never past r+4.
   * @param {Pt} b
   */
  const spines = (b, k = 1, flare = 0, a = 1) => {
    let s = "";
    for (let i = 0; i < 4; i++) {
      const an = -TAU * 0.16 + (i / 3) * TAU * 0.2;
      const d = /** @type {Pt} */ ([Math.cos(an), Math.sin(an)]);
      const root = step(b, d, R - u(0.6));
      const len = u(3.4 + (i % 2) * 0.8) * k + flare * u(0.8);
      s += sliver(root, d, len, 1.7, 0.95 * a);
      s += line([step(root, perp(d), u(1.7)), step(root, d, len)], LIT, u(0.6), 0.9 * a);
      if (flare > 0) {
        const tip = step(root, d, len);
        s += disc(tip[0], tip[1], u(1.1) * flare, LIT, 0.9 * flare * a);
      }
    }
    return s;
  };

  /** The spines' answer: the flare, and the snap in from the slot's side of the rim. @param {Pt} b */
  const spineSnap = (b, k = 0.5, a = 1) => {
    const an = -TAU * 0.06;
    const p = step(b, [Math.cos(an), Math.sin(an)], R + u(1.5));
    return spines(b, 1, 1 - Math.max(0, k - 0.5) * 2, a) + snap(b, p, k, a);
  };

  return {
    ...K,
    throat,
    brow,
    belt,
    nape,
    vial,
    vialDrip,
    spill,
    shrivel,
    vialBurst,
    gag,
    bell,
    lungs,
    cough,
    browBand,
    rime,
    shiver,
    knot,
    bindTake,
    spines,
    spineSnap,
    BODY,
    u,
  };
};
