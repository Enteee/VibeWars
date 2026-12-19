// The arcane mantra vocabulary: board C of the Mesmer Inspiration Magic slice
// (#5273, #5457), stacked on board B's steals (`arcane-steal-vocab.mjs`),
// which stack on board A's siphon and the interrupts board's lock. This is
// the family's first worn self-stance kit:
//
//   the hoop      Hex Breaker's glass hoop over the shoulders in the
//                 renderer's stance band r+0.5..r+2, two clasps. Every mantra
//                 wears it; the charm hung at its top says which.
//   the latch     the interrupt guards: a glass bar across the hoop's top,
//                 shut. Resolve's carries a mote: it costs Energy each time.
//   the lozenge   the element mantras: a diamond on the hoop in the Ether
//                 board's element colour. Quartered, all four muted, it is
//                 Elemental Resistance; steel, Physical Resistance.
//   the keeper    the skill keepers: a pane (a skill) hung on the hoop. A
//                 seal dot on it is Signets, two hairlines Inscriptions, a
//                 sheet drawn out long (board B's stretch: time) Persistence.
//   the break     Concentration's pay: the interrupt's cross lands on the
//                 latch, the latch flies open, the hoop flares pink and goes.
//   the toll      Resolve's pay: the latch holds; five motes fall off it
//                 down the hoop's sides and fade. Energy spent, not gained.
//   the light     an element mantra's pay: the element's hit stops at the
//                 hoop, the lozenge lights, two motes slide from it into
//                 the head (board A's gain, two).
//   the gleam     a keeper pane catching light while the bearer casts the
//                 kind of skill it keeps. No pay beat of its own.
//
// A mote is Energy, a pane is a skill, a sheet drawn out is time, steel is
// the body. Nothing shakes, nothing is red or blue. The hoop and its charm
// fade over 300 ms when the stance runs out; an early end flares and goes.
import { disc, line, poly } from "./skill-signature-study-lib.mjs";
import { arcaneVocab } from "./arcane-study-vocab.mjs";
import { arcaneStealVocab } from "./arcane-steal-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {{ under: string, over: string }} Mark */
/** @typedef {"fire" | "earth" | "frost" | "lightning"} Element */
/**
 * @typedef {"concentration" | "resolve" | Element | "signets" | "inscriptions" | "persistence" | "elemental" | "physical"} Mantra
 */

export const arcaneMantraVocab = (/** @type {number} */ S) => {
  const D = arcaneStealVocab(S);
  const A = arcaneVocab(S);
  const { sheet } = A;
  const { u, BODY, TAU, ARCANE, head, along, flashAt, band } = D;
  const R = BODY * S;
  const STEEL = "#dfe7f1"; // the renderer's stance band: the body's own guard
  /** The Ether board's element colours (`ether-study-vocab.mjs`); lightning is Air's deep, not the hex halo's lilac. */
  const ELEMENT = /** @type {Record<Element, string>} */ ({
    fire: "#ff8a3d",
    earth: "#c8a26a",
    frost: "#7fd0ff",
    lightning: "#6f55c4",
  });
  const ELEMENT_CORE = /** @type {Record<Element, string>} */ ({
    fire: "#ffd9a8",
    earth: "#f1e4c4",
    frost: "#eef7f8",
    lightning: "#ffffff",
  });
  const HOOP = R + u(1.25);

  /** The top of the hoop, where the charm hangs. @param {Pt} b */
  const charmPoint = (b) => /** @type {Pt} */ ([b[0], b[1] - HOOP]);

  /** A glass square with a plum edge: one mote. @param {Pt} c @param {number} sz @param {number} a */
  const moteAt = (c, sz, a) =>
    poly(sheet(c, u(sz), u(sz), 0, 1), ARCANE.plum, 0.7 * a) +
    poly(sheet(c, u(sz), u(sz), 0, 0.7), ARCANE.mote, 0.95 * a) +
    disc(c[0] - u(0.4), c[1] - u(0.4), u(0.45), ARCANE.glass, 0.95 * a);

  /**
   * The latch: a glass bar standing on the hoop's top, radial, shut. `open`
   * 0..1 swings its two halves apart; `mote` sits one on it (Resolve);
   * `lit` is the break's pink.
   * @param {Pt} b @param {{ a?: number, lit?: boolean, open?: number, mote?: boolean }} [o]
   */
  const latch = (b, o = {}) => {
    const { a = 1, lit = false, open = 0, mote = false } = o;
    const c = charmPoint(b);
    const foot = /** @type {Pt} */ ([c[0], c[1] + u(1.0)]);
    const len = u(4.6);
    let s = "";
    const halves = open > 0 ? [-1, 1] : [0];
    for (const side of halves) {
      const th = -TAU / 4 + side * open * (TAU / 7);
      const tip = /** @type {Pt} */ ([foot[0] + Math.cos(th) * len, foot[1] + Math.sin(th) * len]);
      const base = /** @type {Pt} */ ([foot[0] + side * u(0.6), foot[1]]);
      s += line([base, tip], ARCANE.plum, u(2.4), 0.9 * a);
      s += line([base, tip], lit ? ARCANE.pink : ARCANE.pane, u(1.2), 0.95 * a);
      s += line([base, tip], ARCANE.glass, u(0.45), 0.8 * a);
      s += disc(tip[0], tip[1], u(0.9), ARCANE.plum, 0.9 * a);
      s += disc(tip[0], tip[1], u(0.5), ARCANE.glass, 0.95 * a);
    }
    if (mote && open === 0) s += moteAt([c[0], c[1] - len - u(1.6)], 2.4, a);
    return s;
  };

  /**
   * The lozenge: a diamond hung on the hoop's top, r+0.6 to r+6, in one
   * element's colour. `quarters` splits it into the four, muted
   * (Elemental Resistance). `lit` 0..1 is the pay's flash.
   * @param {Pt} b @param {string} fill @param {{ a?: number, lit?: number, quarters?: boolean, core?: string, fork?: boolean }} [o]
   */
  const lozenge = (b, fill, o = {}) => {
    const { a = 1, lit = 0, quarters = false, core = ARCANE.glass, fork = false } = o;
    const c = charmPoint(b);
    const top = /** @type {Pt} */ ([c[0], c[1] - u(5.6)]);
    const bot = /** @type {Pt} */ ([c[0], c[1] + u(0.8)]);
    const my = c[1] - u(2.4);
    const left = /** @type {Pt} */ ([c[0] - u(2.6), my]);
    const right = /** @type {Pt} */ ([c[0] + u(2.6), my]);
    const mid = /** @type {Pt} */ ([c[0], my]);
    const inner = (/** @type {Pt} */ p) =>
      /** @type {Pt} */ ([mid[0] + (p[0] - mid[0]) * 0.7, mid[1] + (p[1] - mid[1]) * 0.7]);
    let s = "";
    if (lit > 0) s += flashAt(mid, 5, 0.8 * lit * a);
    s += poly([top, right, bot, left], ARCANE.plum, 0.92 * a);
    if (quarters) {
      const cols = [ELEMENT.fire, ELEMENT.lightning, ELEMENT.frost, ELEMENT.earth];
      const ring = [top, right, bot, left].map(inner);
      for (let i = 0; i < 4; i++) {
        s += poly([mid, ring[i], ring[(i + 1) % 4]], cols[i], 0.55 * a);
      }
    } else {
      s += poly([top, right, bot, left].map(inner), fill, 0.95 * a);
    }
    if (fork) {
      const z = /** @type {Pt[]} */ ([
        [c[0] + u(0.6), c[1] - u(4.4)],
        [c[0] - u(0.5), c[1] - u(2.6)],
        [c[0] + u(0.5), c[1] - u(2.2)],
        [c[0] - u(0.6), c[1] - u(0.4)],
      ]);
      s += line(z, core, u(0.55), 0.95 * a);
    } else {
      s += disc(c[0] - u(0.8), c[1] - u(3.4), u(0.55), core, 0.9 * a);
    }
    return s;
  };

  /**
   * The keeper: a small pane (a skill) hung on the hoop's top. `which` marks
   * it: a seal dot (Signets), two hairlines (Inscriptions), or a sheet drawn
   * out long (Persistence: time). `lit` 0..1 is the gleam.
   * @param {Pt} b @param {"signets" | "inscriptions" | "persistence"} which @param {{ a?: number, lit?: number }} [o]
   */
  const keeper = (b, which, o = {}) => {
    const { a = 1, lit = 0 } = o;
    const c = charmPoint(b);
    const mid = /** @type {Pt} */ ([c[0], c[1] - u(2.6)]);
    let s = "";
    if (lit > 0) s += flashAt(mid, 4.5, 0.8 * lit * a);
    if (which === "persistence") {
      const pts = sheet(mid, u(2.2), u(7.4), 0, 1);
      s += poly(pts, ARCANE.plum, 0.8 * a);
      s += poly(sheet(mid, u(2.2), u(7.4), 0, 0.7), ARCANE.glass, 0.9 * a);
      s += line(
        [
          [mid[0], mid[1] - u(3.2)],
          [mid[0], mid[1] + u(3.2)],
        ],
        ARCANE.mote,
        u(0.5),
        0.9 * a,
      );
      return s;
    }
    s += poly(sheet(mid, u(3.8), u(5.0), 0, 1), ARCANE.plum, 0.85 * a);
    s += poly(sheet(mid, u(3.8), u(5.0), 0, 0.72), ARCANE.pane, 0.9 * a);
    s += poly(sheet(mid, u(3.8), u(5.0), 0, 0.4), ARCANE.glass, 0.75 * a);
    if (which === "signets") {
      s += disc(mid[0], mid[1], u(1.1), ARCANE.plum, 0.9 * a);
      s += disc(mid[0], mid[1], u(0.65), ARCANE.glass, 0.95 * a);
    } else {
      for (const dy of [-0.9, 0.9]) {
        s += line(
          [
            [mid[0] - u(1.2), mid[1] + u(dy)],
            [mid[0] + u(1.2), mid[1] + u(dy)],
          ],
          ARCANE.plum,
          u(0.5),
          0.9 * a,
        );
      }
    }
    return s;
  };

  /**
   * A mantra worn: the hoop with its charm. `k` is the forming beat (the hoop
   * grows from the top, the charm comes last), `lit` the pay's flash, `open`
   * the latch flying.
   * @param {Pt} b @param {Mantra} kind @param {{ k?: number, a?: number, lit?: number, open?: number, t?: number }} [o]
   */
  const worn = (b, kind, o = {}) => {
    const { k = 1, a = 1, lit = 0, open = 0, t = 1 } = o;
    const hoop = band(b, { k: Math.min(1, k / 0.7), a, t, lit: open > 0 && lit > 0.5 });
    const ca = a * Math.max(0, Math.min(1, (k - 0.55) / 0.45));
    let charm = "";
    if (ca > 0) {
      switch (kind) {
        case "concentration":
          charm = latch(b, { a: ca, lit: lit > 0.5, open });
          break;
        case "resolve":
          charm = latch(b, { a: ca, lit: lit > 0.5, open, mote: true });
          break;
        case "fire":
        case "earth":
        case "frost":
        case "lightning":
          charm = lozenge(b, ELEMENT[kind], {
            a: ca,
            lit,
            core: ELEMENT_CORE[kind],
            fork: kind === "lightning",
          });
          break;
        case "elemental":
          charm = lozenge(b, ARCANE.glass, { a: ca, lit, quarters: true });
          break;
        case "physical":
          charm = lozenge(b, STEEL, { a: ca, lit, core: "#ffffff" });
          break;
        default:
          charm = keeper(b, kind, { a: ca, lit });
      }
    }
    return /** @type {Mark} */ ({ under: "", over: hoop.over + charm });
  };

  /** The interrupt's cross at `p`: two glass hairlines, pink over plum. @param {Pt} p @param {number} r @param {number} [a] */
  const cross = (p, r, a = 1) => {
    let s = "";
    for (const [sx, sy] of [
      [1, 1],
      [1, -1],
    ]) {
      const p0 = /** @type {Pt} */ ([p[0] - u(r) * sx, p[1] - u(r) * sy]);
      const p1 = /** @type {Pt} */ ([p[0] + u(r) * sx, p[1] + u(r) * sy]);
      s += line([p0, p1], ARCANE.plum, u(1.8), 0.8 * a);
      s += line([p0, p1], ARCANE.pink, u(0.7), 0.95 * a);
    }
    return s;
  };

  /**
   * Shards thrown out of `p`, up and away from the body (a guard throws
   * out; a hex trigger throws in). `k` is how far they have flown.
   * @param {Pt} p @param {number} n @param {Rnd} rnd @param {number} k @param {number} a
   */
  const shardsOut = (p, n, rnd, k, a) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const th = -TAU / 4 + (rnd() - 0.5) * (TAU / 2.2);
      const dist = u(3 + 12 * k) * (0.6 + rnd() * 0.6);
      const c = /** @type {Pt} */ ([p[0] + Math.cos(th) * dist, p[1] + Math.sin(th) * dist]);
      const sz = u(1.2 + rnd() * 1.4);
      const pts = /** @type {Pt[]} */ ([
        [c[0], c[1] - sz],
        [c[0] + sz * 0.5, c[1] + sz * 0.3],
        [c[0] - sz * 0.4, c[1] + sz * 0.5],
      ]);
      s += poly(pts, ARCANE.plum, 0.8 * a * (1 - 0.5 * k));
      s += poly(
        pts.map(
          (q) => /** @type {Pt} */ ([c[0] + (q[0] - c[0]) * 0.6, c[1] + (q[1] - c[1]) * 0.6]),
        ),
        ARCANE.glass,
        0.9 * a * (1 - 0.5 * k),
      );
    }
    return s;
  };

  /**
   * The break: Concentration's pay. The interrupt's cross lands on the
   * latch, the latch flies open, shards go out, the hoop flares pink.
   * Drawn in the air over a body worn with `open`/`lit`. `k` is the beat.
   * `at` is where the interrupt met the hoop; the latch at the top.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a] @param {Pt} [at]
   */
  const guardBreak = (b, rnd, k = 0.5, a = 1, at = charmPoint(b)) => {
    const c = charmPoint(b);
    let s = flashAt(at, 5, a * Math.max(0, 1 - k));
    s += cross(at, 3.6, a * Math.max(0, 1.1 - k));
    s += shardsOut([c[0], c[1] - u(2.4)], 8, rnd, k, a);
    return s;
  };

  /**
   * The toll: Resolve's pay. `n` motes fall off the latch down both sides
   * of the hoop and fade before the feet. `k` is how far they have fallen.
   * @param {Pt} b @param {number} n @param {Rnd} rnd @param {number} [k] @param {number} [a] @param {Pt} [at]
   */
  const toll = (b, n, rnd, k = 0.5, a = 1, at = charmPoint(b)) => {
    let s = "";
    for (let i = 0; i < n; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const t = Math.max(0, Math.min(1, k - i * 0.08));
      const th = -TAU / 4 + side * t * (TAU / 3.2);
      const rr = HOOP + u(3.2) + u(2) * t;
      const p = /** @type {Pt} */ ([
        b[0] + Math.cos(th) * rr + (rnd() - 0.5) * u(1.5),
        b[1] + Math.sin(th) * rr,
      ]);
      s += moteAt(p, 2.6, a * (1 - 0.8 * t));
    }
    s += cross(at, 3.2, a * Math.max(0, 0.8 - k));
    return s;
  };

  /**
   * An element's hit stopping at the hoop: a streak in its colour from
   * `from` that ends at r+2 on that side, a flash where it stops. `k` is
   * the beat (the streak shortens as it lands).
   * @param {Pt} b @param {Pt} from @param {Element | "steel"} el @param {number} [k] @param {number} [a]
   */
  const hitAt = (b, from, el, k = 0.5, a = 1) => {
    const col = el === "steel" ? STEEL : ELEMENT[el];
    const core = el === "steel" ? "#ffffff" : ELEMENT_CORE[el];
    const dx = b[0] - from[0],
      dy = b[1] - from[1];
    const len = Math.hypot(dx, dy);
    const stop = /** @type {Pt} */ ([
      b[0] - (dx / len) * (HOOP + u(1)),
      b[1] - (dy / len) * (HOOP + u(1)),
    ]);
    const tail = /** @type {Pt} */ ([
      stop[0] - (dx / len) * u(14) * (1 - 0.5 * k),
      stop[1] - (dy / len) * u(14) * (1 - 0.5 * k),
    ]);
    let s = line([tail, stop], col, u(2.6), 0.85 * a);
    s += line([along(tail, stop, 0.3, 0), stop], core, u(0.9), 0.9 * a);
    s += disc(stop[0], stop[1], u(2.2) * (0.6 + k), col, 0.35 * a * (1 - 0.4 * k));
    return s;
  };

  /**
   * The light: two motes slide from the lozenge into the head, a lilac glow
   * there (board A's gain, two). `k` is how far.
   * @param {Pt} b @param {Rnd} rnd @param {number} [k] @param {number} [a]
   */
  const gainTwo = (b, rnd, k = 0.6, a = 1) => {
    const c = charmPoint(b);
    const from = /** @type {Pt} */ ([c[0], c[1] - u(2.4)]);
    const hd = head(b);
    let s = disc(
      hd[0],
      hd[1],
      u(3.2) * Math.min(1, k + 0.3),
      ARCANE.hexHalo,
      0.25 * a * Math.min(1, k * 1.5),
    );
    for (let i = 0; i < 2; i++) {
      const t = Math.max(0, Math.min(1, k - i * 0.3));
      const p = along(from, hd, t, -u(2) * Math.sin(t * Math.PI));
      p[0] += (i === 0 ? -1 : 1) * u(1.4) + (rnd() - 0.5) * u(0.6);
      s += moteAt(p, 2.8, a * (1 - 0.3 * t));
    }
    return s;
  };

  /** The gleam: a keeper pane catching light. @param {Pt} b @param {number} [k] @param {number} [a] */
  const gleam = (b, k = 0.3, a = 1) => {
    const c = charmPoint(b);
    return flashAt([c[0], c[1] - u(2.6)], 4.5, a * Math.max(0, 1 - k));
  };

  return {
    ...D,
    STEEL,
    ELEMENT,
    ELEMENT_CORE,
    HOOP,
    charmPoint,
    moteAt,
    latch,
    lozenge,
    keeper,
    worn,
    cross,
    shardsOut,
    guardBreak,
    toll,
    hitAt,
    gainTwo,
    gleam,
  };
};
