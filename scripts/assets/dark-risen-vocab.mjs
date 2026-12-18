// The Dark vocabulary, continued for Death Magic's risen (#5273, Necromancer
// slice 4, board A): the minion figures as schematic silhouettes, the call
// from the master's hand to a corpse, the rise out of the ground, the
// exploited corpse, the tethers between master and minion (life in, life
// out, smoke along the ground), the rot, and the worn marks of the master's
// care: the crown, the band, the stub and the spurs. Everything composes
// dark-wells-vocab.mjs, so the pool, the heart, the threads and the cues
// are the same shapes as boards A to D of Curses.
//
// Palette: bone #d8d0bc and flesh #b9a58f are visual-style.md §15's minion
// colours; the vampiric glow #7a1f2b is the same page's. The exploited
// corpse is the renderer's EXPLOITED_CORPSE_COLOUR (#262b33) over the
// fallen body. Nothing here is red or blue at size: the team plate under a
// figure is the renderer's own.

import { C, f } from "./skill-signature-study-lib.mjs";
import { darkVocab } from "./dark-study-vocab.mjs";
import { darkWellsVocab, CUE } from "./dark-wells-vocab.mjs";

export { CUE };

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"minion" | "horror" | "fiend" | "vampiric" | "shambling" | "jagged" | "golem"} Kind */

export const BONE = "#d8d0bc";
export const BONE_SHADE = "#9a927f";
export const GAP = "#2a2230";
export const FLESH = "#b9a58f";
export const FLESH_SHADE = "#8c7a66";
export const SEAM = "#4a3a30";
export const VAMP = "#7a1f2b";
export const EXPLOITED = "#262b33";
export const DEAD = "#4a5464";

/**
 * Figure sizes in units: `h` the standing height above the plate, `w` the
 * half-width of the ribs, `plate` the plate's half-width. The renderer's
 * stacked figures are taller than a body is wide; the study keeps the
 * order (minion smallest, golem widest and tallest), not the pixels.
 * @type {Record<Kind, { h: number, w: number, plate: number }>}
 */
export const KINDS = {
  minion: { h: 15, w: 5, plate: 8 },
  horror: { h: 21, w: 7, plate: 10 },
  fiend: { h: 21, w: 7, plate: 10 },
  vampiric: { h: 21, w: 7, plate: 10 },
  shambling: { h: 19, w: 7, plate: 10 },
  jagged: { h: 20, w: 7, plate: 10 },
  golem: { h: 27, w: 10, plate: 13 },
};

export const darkRisenVocab = (/** @type {number} */ S) => {
  const K = darkWellsVocab(S);
  const D = darkVocab(S);
  const {
    u,
    BODY,
    DARK,
    TAU,
    dir,
    step,
    perp,
    along,
    hand,
    feet,
    chest,
    tendril,
    wavePath,
    droplet,
    darkSmoke,
    smokePool,
    darkPulse,
    lifeThread,
  } = D;
  const R = u(BODY);

  /** @param {number} x @param {number} y @param {number} r @param {string} col @param {number} [a] */
  const disc = (x, y, r, col, a = 1) =>
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(Math.max(0.1, r))}" fill="${col}" fill-opacity="${f(a)}"/>`;
  /** @param {Pt[]} pts @param {string} col @param {number} w @param {number} [a] */
  const stroke = (pts, col, w, a = 1) =>
    `<polyline points="${pts.map((p) => `${f(p[0])},${f(p[1])}`).join(" ")}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-opacity="${f(a)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  /** @param {Pt[]} pts @param {string} col @param {number} [a] */
  const poly = (pts, col, a = 1) =>
    `<polygon points="${pts.map((p) => `${f(p[0])},${f(p[1])}`).join(" ")}" fill="${col}" fill-opacity="${f(a)}"/>`;

  // ---- the figure ----------------------------------------------------------------

  /** The plate a figure stands on: the team's, as the renderer's. @param {Pt} b @param {Kind} kind @param {string} team @param {number} [a] */
  const plate = (b, kind, team, a = 1) => {
    const g = KINDS[kind];
    return (
      `<ellipse cx="${f(b[0])}" cy="${f(b[1])}" rx="${f(u(g.plate))}" ry="${f(u(g.plate) * 0.42)}" fill="${team}" fill-opacity="${f(0.85 * a)}"/>` +
      `<ellipse cx="${f(b[0])}" cy="${f(b[1])}" rx="${f(u(g.plate) * 0.72)}" ry="${f(u(g.plate) * 0.3)}" fill="${GAP}" fill-opacity="${f(0.6 * a)}"/>`
    );
  };

  /**
   * The skeleton figure: three rib rings in bone round dark gaps, a skull
   * on top with two dark eye points, standing on `b` (the plate centre).
   * `kind` adds its cue: the fiend's back spike, the vampiric glow over the
   * ribs, the shambling stoop with one arm hanging, the jagged spurs. The
   * golem is a flesh mass with stitched seams, a fist each side, a small
   * head. `k` 0..1 scales the figure up from the plate (the rise), `a` fades it.
   * @param {Pt} b @param {Kind} kind @param {number} [k] @param {number} [a]
   */
  const figure = (b, kind, k = 1, a = 1) => {
    const g = KINDS[kind];
    const [x, y] = b;
    const H = u(g.h) * k,
      w = u(g.w) * Math.sqrt(k);
    if (k <= 0.02) return "";
    let s = "";
    if (kind === "golem") {
      const top = y - H;
      s += `<rect x="${f(x - w)}" y="${f(top + u(4) * k)}" width="${f(2 * w)}" height="${f(H - u(4) * k)}" rx="${f(w * 0.55)}" fill="${FLESH}" fill-opacity="${f(a)}"/>`;
      s += `<rect x="${f(x - w)}" y="${f(top + u(4) * k)}" width="${f(w * 0.5)}" height="${f(H - u(4) * k)}" rx="${f(w * 0.3)}" fill="${FLESH_SHADE}" fill-opacity="${f(0.5 * a)}"/>`;
      for (let i = 0; i < 2; i++) {
        const sy = top + H * (0.42 + i * 0.26);
        s += stroke(
          [
            [x - w * 0.8, sy],
            [x + w * 0.8, sy + u(1.2)],
          ],
          SEAM,
          u(1.1),
          0.85 * a,
        );
        for (let j = 0; j < 3; j++) {
          const sx = x - w * 0.6 + (j / 2) * w * 1.2;
          s += stroke(
            [
              [sx, sy - u(1.2)],
              [sx, sy + u(2.2)],
            ],
            SEAM,
            u(0.8),
            0.7 * a,
          );
        }
      }
      s +=
        disc(x - w - u(1.8), y - H * 0.42, u(3.2) * k, FLESH, a) +
        disc(x + w + u(1.8), y - H * 0.42, u(3.2) * k, FLESH, a);
      s +=
        disc(x, top + u(2.5) * k, u(3) * k, FLESH, a) +
        disc(x - u(1), top + u(2.2) * k, u(0.7), GAP, a) +
        disc(x + u(1), top + u(2.2) * k, u(0.7), GAP, a);
      return s;
    }
    const stoop = kind === "shambling" ? u(2.5) * k : 0;
    const ribs = kind === "minion" ? 3 : 4;
    const ribH = (H - u(5) * k) / ribs;
    for (let i = 0; i < ribs; i++) {
      const cy = y - ribH * (i + 0.5),
        rw = w * (1 - i * 0.07),
        cx = x + stoop * (i / ribs);
      s += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rw)}" ry="${f(ribH * 0.46)}" fill="${GAP}" fill-opacity="${f(0.9 * a)}" stroke="${BONE}" stroke-width="${f(u(1.3))}" stroke-opacity="${f(a)}"/>`;
    }
    if (kind === "vampiric")
      s +=
        disc(x, y - H * 0.5, w * 0.95, VAMP, 0.55 * a) +
        disc(x, y - H * 0.5, w * 0.5, "#b03a48", 0.35 * a);
    if (kind === "shambling")
      s += stroke(
        [
          [x - w * 0.9, y - H * 0.55],
          [x - w * 1.25, y - u(3)],
        ],
        BONE,
        u(1.3),
        a,
      );
    if (kind === "fiend")
      s +=
        stroke(
          [
            [x + w * 0.5, y - H * 0.6],
            [x + w * 1.6, y - H - u(4) * k],
          ],
          BONE,
          u(1.5),
          a,
        ) + disc(x + w * 1.6, y - H - u(4) * k, u(1), BONE, a);
    if (kind === "jagged") {
      s += poly(
        [
          [x - w * 1.1, y - H * 0.78],
          [x - w * 1.9, y - H - u(1)],
          [x - w * 0.5, y - H * 0.9],
        ],
        BONE,
        a,
      );
      s += poly(
        [
          [x + w * 1.1, y - H * 0.78],
          [x + w * 1.9, y - H - u(1)],
          [x + w * 0.5, y - H * 0.9],
        ],
        BONE,
        a,
      );
    }
    const hx = x + stoop,
      hy = y - H + u(2.4) * k;
    s += disc(hx, hy, u(2.8) * k, BONE, a);
    s += disc(hx - u(1), hy, u(0.7) * k, GAP, a) + disc(hx + u(1), hy, u(0.7) * k, GAP, a);
    return s;
  };

  /** A standing minion: plate, figure. @param {Pt} b @param {Kind} kind @param {string} team @param {number} [a] */
  const minion = (b, kind, team, a = 1) => plate(b, kind, team, a) + figure(b, kind, 1, a);

  /** The figure's chest point, where threads to and from a minion land. @param {Pt} b @param {Kind} kind */
  const ribs = (b, kind) => /** @type {Pt} */ ([b[0], b[1] - u(KINDS[kind].h) * 0.5]);
  /** A minion's narrower bar top, for the script's bar. @param {Kind} kind */
  const barTop = (kind) => u(KINDS[kind].h) + u(8);

  // ---- the corpse and the call ---------------------------------------------------

  /** An exploited corpse: the fallen body under the renderer's darker ink. @param {Pt} d @param {string} team @param {number} [k] */
  const exploited = (d, team, k = 1) =>
    D.fallen(d, team) +
    `<ellipse cx="${f(d[0])}" cy="${f(d[1] + u(6))}" rx="${f(R * 1.25)}" ry="${f(R * 0.55)}" fill="${EXPLOITED}" fill-opacity="${f(0.75 * k)}"/>`;

  /**
   * The call: a smoke tendril from the master's hand along the ground to
   * the corpse, `k` how far it has reached, the dark pulse on the corpse
   * once it has. The corpse is what the call picks: the nearest fresh one.
   * @param {Pt} c @param {Pt} corpse @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const call = (c, corpse, rnd, k = 1, a = 1) => {
    const h = hand(c, corpse);
    const lie = /** @type {Pt} */ ([corpse[0], corpse[1] + u(6)]);
    const pts = wavePath(h, lie, 3, 6, rnd, k);
    let s = tendril(pts, 2.4, a, true);
    s +=
      disc(h[0], h[1], u(2.6), DARK.deep, 0.85 * a) + disc(h[0], h[1], u(1.2), DARK.pulse, 0.8 * a);
    if (k >= 1) s += darkPulse(lie, 6, a);
    return s;
  };

  /**
   * The rise: the figure comes up out of the corpse through smoke that
   * curls down off it, with bone splinters flung up. `t` 0..1 is the rise:
   * at 0 the corpse darkens and the smoke pools, at 1 the figure stands.
   * @param {Pt} c @param {Kind} kind @param {string} team @param {number} t @param {Rnd} rnd
   */
  const rise = (c, kind, team, t, rnd) => {
    const g = KINDS[kind];
    const kFig = Math.max(0, Math.min(1, (t - 0.15) / 0.75));
    let s = smokePool(c, 6 + 8 * Math.min(1, t * 1.4), 0.9 * (1 - t * 0.4), true);
    s += plate(c, kind, team, Math.min(1, t * 2));
    const smokeK = t < 0.5 ? 0.5 + t : 1.5 - t;
    s += darkSmoke(
      [c[0], c[1] - u(g.h) * kFig * 0.6],
      4,
      c[1] + u(2),
      rnd,
      smokeK,
      true,
      Math.min(1, 1.6 - t * 1.2) * 0.7,
    );
    s += figure(c, kind, kFig, 1);
    if (t > 0.2 && t < 0.95) {
      const n = 5;
      for (let i = 0; i < n; i++) {
        const a0 = -TAU / 4 + (i - (n - 1) / 2) * 0.5;
        const d = /** @type {Pt} */ ([Math.cos(a0), Math.sin(a0)]);
        const far = u(10 + 14 * t) + rnd() * u(4);
        const p = step(c, d, far),
          q = step(p, d, u(2.5));
        s += stroke([p, q], BONE, u(1.2), 0.9 * (1 - t));
      }
    }
    return s;
  };

  /** The end of a minion: it vanishes into smoke that curls down, no corpse left. @param {Pt} b @param {Kind} kind @param {string} team @param {number} t @param {Rnd} rnd */
  const vanish = (b, kind, team, t, rnd) =>
    plate(b, kind, team, 1 - t) +
    figure(b, kind, 1 - t * 0.6, 1 - t) +
    darkSmoke(
      [b[0], b[1] - u(KINDS[kind].h) * 0.5 * (1 - t * 0.6)],
      3,
      b[1] + u(2),
      rnd,
      0.4 + t * 0.8,
      true,
      1 - t * 0.5,
    );

  /** The golem's corpse: a wider fallen flesh mass with its seams, exploitable. @param {Pt} d @param {string} team @param {boolean} [spent] */
  const golemCorpse = (d, team, spent = false) =>
    `<ellipse cx="${f(d[0])}" cy="${f(d[1] + u(6))}" rx="${f(R * 1.5)}" ry="${f(R * 0.62)}" fill="${FLESH}" fill-opacity="0.95" stroke="${team}" stroke-width="${f(u(2))}"/>` +
    stroke(
      [
        [d[0] - R * 0.9, d[1] + u(5)],
        [d[0] + R * 0.9, d[1] + u(7)],
      ],
      SEAM,
      u(1),
      0.8,
    ) +
    (spent
      ? `<ellipse cx="${f(d[0])}" cy="${f(d[1] + u(6))}" rx="${f(R * 1.5)}" ry="${f(R * 0.62)}" fill="${EXPLOITED}" fill-opacity="0.75"/>`
      : "");

  // ---- the rot -------------------------------------------------------------------

  /** The rot: `n` smoke drips off the ribs onto the plate, one more every 20 s. @param {Pt} b @param {Kind} kind @param {number} n @param {Rnd} rnd */
  const rot = (b, kind, n, rnd) => {
    let s = "";
    const g = KINDS[kind];
    for (let i = 0; i < n; i++) {
      const x = b[0] + (rnd() - 0.5) * u(g.w) * 1.6;
      const y0 = b[1] - u(g.h) * (0.35 + rnd() * 0.3);
      for (let j = 0; j < 4; j++) {
        const t = j / 4;
        s += disc(
          x + Math.sin(t * 5 + i) * u(0.8),
          y0 + (b[1] - y0) * t,
          u(1.4) * (1 - t * 0.5),
          DARK.smoke,
          0.8 - t * 0.4,
        );
      }
    }
    return s;
  };

  // ---- the tethers ---------------------------------------------------------------

  /** Life flowing minion → master (Taste of Death, the vampiric bite's share): the Dark life thread, from the ribs to the hand. @param {Pt} m @param {Kind} kind @param {Pt} master @param {Rnd} rnd @param {{ k?: number, thick?: boolean, a?: number }} [o] */
  const feed = (m, kind, master, rnd, o = {}) =>
    lifeThread(ribs(m, kind), hand(master, m), rnd, { ...o, rimmed: true });

  /**
   * Life flowing master → minion (Blood of the Master): the same thread
   * the other way, its droplets leaving the hand, the pulse on the ribs.
   * @param {Pt} master @param {Pt} m @param {Kind} kind @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const give = (master, m, kind, rnd, k = 1, a = 1) =>
    lifeThread(hand(master, m), ribs(m, kind), rnd, { k, a, rimmed: true });

  /**
   * Smoke along the ground from a spent minion to another (Feast for the
   * Dead): a low tendril that hugs the floor, thin discs riding it.
   * @param {Pt} from @param {Pt} to @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const groundSmoke = (from, to, rnd, k = 1, a = 1) => {
    const pts = wavePath(from, to, 2.5, 4, rnd, k);
    let s = tendril(pts, 3, 0.8 * a, true);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) / n) * k;
      const p = along(from, to, t, Math.sin(t * TAU) * u(1.5));
      s +=
        disc(p[0], p[1], u(2.2) * (1 - t * 0.4), DARK.smoke, 0.8 * a) +
        disc(p[0] - u(0.6), p[1] - u(0.6), u(0.9), DARK.rim, 0.35 * a);
    }
    if (k >= 1) s += darkPulse(to, 4, a);
    return s;
  };

  /** A minion's regeneration (Verata's Sacrifice): two pale maroon arcs rising round the ribs, `k` their phase. @param {Pt} m @param {Kind} kind @param {number} [k] @param {number} [a] */
  const mend = (m, kind, k = 0.5, a = 1) => {
    const g = KINDS[kind];
    let s = "";
    for (let i = 0; i < 2; i++) {
      const ph = (k + i * 0.5) % 1;
      const y = m[1] - u(g.h) * (0.15 + ph * 0.75);
      const rw = u(g.w) * 1.5;
      s += `<path d="M ${f(m[0] - rw)} ${f(y + u(2))} Q ${f(m[0])} ${f(y - u(2))} ${f(m[0] + rw)} ${f(y + u(2))}" fill="none" stroke="${DARK.maroonLit}" stroke-width="${f(u(1.4))}" stroke-opacity="${f((1 - ph) * a)}"/>`;
    }
    return s;
  };

  // ---- the master's worn marks ---------------------------------------------------

  /**
   * The crown (Aura of the Lich): three bone points on the top rim with
   * smoke curling down between them, inside r+6. `k` 0..1 grows it in.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const crown = (b, k = 1, a = 1) => {
    let s = "";
    const top = -TAU / 4;
    for (let i = -1; i <= 1; i++) {
      const ang = top + i * 0.42;
      const base = step(b, [Math.cos(ang), Math.sin(ang)], R + u(0.5));
      const tip = step(b, [Math.cos(ang), Math.sin(ang)], R + u(5.5) * k);
      const pd = perp([Math.cos(ang), Math.sin(ang)]);
      s += poly([step(base, pd, u(1.6)), tip, step(base, pd, -u(1.6))], BONE, 0.95 * a);
    }
    for (let i = 0; i < 2; i++) {
      const ang = top + (i === 0 ? -0.21 : 0.21);
      const p = step(b, [Math.cos(ang), Math.sin(ang)], R + u(3.5) * k);
      s +=
        disc(p[0], p[1], u(2) * k, DARK.smoke, 0.8 * a) +
        disc(p[0], p[1] + u(2) * k, u(1.4) * k, DARK.smoke, 0.5 * a);
    }
    return s;
  };

  /**
   * The band (Order of Undeath): a dark band across the chest with one
   * maroon bead at its middle, the price each minion hit draws. `k` grows it.
   * @param {Pt} b @param {number} [k] @param {number} [a]
   */
  const band = (b, k = 1, a = 1) => {
    const c = chest(b);
    const hw = R * 0.8 * k;
    return (
      `<path d="M ${f(c[0] - hw)} ${f(c[1])} Q ${f(c[0])} ${f(c[1] + u(3))} ${f(c[0] + hw)} ${f(c[1])}" fill="none" stroke="${DARK.deep}" stroke-width="${f(u(3.2))}" stroke-opacity="${f(0.9 * a)}"/>` +
      `<path d="M ${f(c[0] - hw)} ${f(c[1])} Q ${f(c[0])} ${f(c[1] + u(3))} ${f(c[0] + hw)} ${f(c[1])}" fill="none" stroke="${DARK.rim}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(0.5 * a)}"/>` +
      droplet([c[0], c[1] + u(1.5)], 1.6 * k, [0, 1], 0, a)
    );
  };

  /** The price of a minion's hit under the Order: one droplet off the master's chest, and the dark edge on the hit. @param {Pt} master @param {Pt} hit @param {number} [k] */
  const orderHit = (master, hit, k = 1) =>
    droplet([master[0] + u(2), chest(master)[1] + u(4) + u(6) * k], 1.4, [0, 1], 0.5 * k) +
    disc(hit[0], hit[1], u(5) * k, DARK.deep, 0.7) +
    disc(hit[0], hit[1], u(2.5) * k, DARK.pulse, 0.7);

  /**
   * The stub (Infuse Condition): a short smoke thread off the master's cue
   * slot toward the nearest minion, a cue-coloured bead at its tip: the
   * door a condition leaves by. `toward` is where the nearest minion is.
   * @param {Pt} b @param {Pt} toward @param {number} [k] @param {number} [a]
   */
  const stub = (b, toward, k = 1, a = 1) => {
    const slot = /** @type {Pt} */ ([b[0] + R * 1.05, b[1] - R * 0.95]); // the cue slot, dark-status-vocab's
    const d = dir(slot, toward);
    const tip = step(slot, d, u(7) * k);
    return (
      tendril([slot, along(slot, tip, 0.5, u(1)), tip], 2, 0.9 * a, true) +
      disc(tip[0], tip[1], u(1.8), DARK.pulse, 0.9 * a)
    );
  };

  /** The spurs (Jagged Bones): two more bone spurs at a minion's shoulders, pale, `k` grown. @param {Pt} m @param {Kind} kind @param {number} [k] @param {number} [a] */
  const spurs = (m, kind, k = 1, a = 1) => {
    const g = KINDS[kind];
    const w = u(g.w),
      H = u(g.h);
    return (
      poly(
        [
          [m[0] - w * 1.05, m[1] - H * 0.7],
          [m[0] - w * 1.05 - u(4) * k, m[1] - H * 0.9 - u(3) * k],
          [m[0] - w * 0.6, m[1] - H * 0.82],
        ],
        BONE,
        0.95 * a,
      ) +
      poly(
        [
          [m[0] + w * 1.05, m[1] - H * 0.7],
          [m[0] + w * 1.05 + u(4) * k, m[1] - H * 0.9 - u(3) * k],
          [m[0] + w * 0.6, m[1] - H * 0.82],
        ],
        BONE,
        0.95 * a,
      )
    );
  };

  /** The fiend's shot: a bone dart with a thin smoke trail, `k` along its flight. @param {Pt} from @param {Pt} to @param {number} [k] */
  const dart = (from, to, k = 0.6) => {
    const p = along(from, to, k),
      d = dir(from, to);
    const tail = step(p, d, -u(5)),
      tip = step(p, d, u(2));
    return (
      stroke([step(p, d, -u(12)), tail], DARK.smoke, u(2), 0.5) +
      stroke([tail, tip], BONE, u(1.6), 1) +
      disc(tip[0], tip[1], u(0.9), BONE, 1)
    );
  };

  return {
    ...K,
    D,
    R,
    BONE,
    FLESH,
    VAMP,
    EXPLOITED,
    DEAD,
    KINDS,
    disc,
    stroke,
    poly,
    plate,
    figure,
    minion,
    ribs,
    barTop,
    exploited,
    call,
    rise,
    vanish,
    golemCorpse,
    rot,
    feed,
    give,
    groundSmoke,
    mend,
    crown,
    band,
    orderHit,
    stub,
    spurs,
    dart,
    feet,
    hand,
    chest,
    darkSmoke,
    smokePool,
    darkPulse,
    droplet,
    sacrifice: D.sacrifice,
    castSmoke: D.castSmoke,
    fallenBody: D.fallen,
    C,
  };
};
