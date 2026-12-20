// The Steel wild vocabulary: Ranger slice of #5273, Wilderness Survival board
// G, the stances and the self skills: Natural Stride, Serpent's Quickness,
// Storm Chaser, Melandru's Resilience, Dryder's Defenses, Storm's Embrace,
// Troll Unguent, Scavenger's Focus, and Archer's Signet, the ninth. It stacks
// on board F's `steel-footwork-vocab.mjs` (the vane, the take ring, the fade,
// and through it board E's quiver fletch, boards A to D and the Warrior's
// stance band) and takes board C's rim rule for a worn mark that is not a
// stance (`steel-signets.ts`: r-4.5..r-0.5, the rim's top kept free).
//
// What the nine add, and where it sits: THE RANGER WEATHERS THE WILD. Each
// one is about what lands on the Ranger, and the look is what the wild left
// on it. Where board F's vanes STAND OFF the band, green, board G's marks LIE
// ALONG it, bark and weather: a mark that curves with the band is never a
// vane, at any zoom. Where a mark lies still says what the stance does,
// board F's grammar kept:
// - the hedge, along the band's front: a bark arc with thorns standing off
//   it toward `facing`, the attack turned. Three thorns on one arc is
//   Natural Stride's half guard; five on a doubled arc is Dryder's Defenses';
// - the runner, off the band's back: a bark tendril trailing along `moving`
//   while the body moves, coiled to a curl behind `facing` while it stands.
//   The three movers: Natural Stride plain, Storm Chaser's tipped with a
//   storm fork, Storm's Embrace's wrapped in a storm cloud along the back;
// - the serpent, along the off-hand flank: an olive snake, head to the
//   front. Serpent's Quickness;
// - the roots, under the band: three bark roots down to the floor, gold
//   tipped. Melandru's Resilience, the elite, facing nowhere.
// Not stances, so no band: Troll Unguent's salve is three dabs on the
// renderer's brass ring (it is an enchantment); Scavenger's Focus's beak and
// Archer's Signet's seal are rim tokens, board C's place, inside the body's
// edge, the rim's top kept free. The band's top is not kept free, as board
// F's doc says: the marks key on facing, and the roots on screen-down.
//
// The beats: the take is board F's 150 ms pale ring (`taken`); Troll Unguent
// and Archer's Signet take on their cast instead, a salve pot and a seal in
// the hand. The ends: Natural Stride broken by a gained hex or enchantment
// (`spentBy`, a rider's hex included) WITHERS, the mark dropping to the floor,
// curling, 250 ms; Serpent's Quickness's break is its own message, the
// serpent SNAPPED in two at the Ranger, played with the plain fade; every
// other end is board F's 300 ms fade. The feeds are their own messages with
// one `energy-gain` (`energyOnly`, at the caster): Storm Chaser's CATCH, a
// fork striking the runner's tip and one Energy bead rising, and Scavenger's
// Focus's PECK, the beak closing on two Energy beads. Storm's Embrace's
// renew is the take ring replayed from the moved `startedAt`: no look of
// its own. Melandru's pips, Dryder's armour, Serpent's recharge, Archer's
// longer conditions, every block: amounts, never drawn.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelFootworkVocab } from "./steel-footwork-vocab.mjs";

/** @typedef {[number, number]} Pt */

/**
 * @param {number} S px per game unit
 */
export const steelWildVocab = (S) => {
  const F = steelFootworkVocab(S);
  const { u, BODY, STEEL, OUT, rot, add, on, star, hand } = F;
  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  const unit = (/** @type {number} */ a) => /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);

  /** The wild's colours: bark and its dark edge, thorn-lit; the serpent; the storm; the salve; bone; gold for elites. */
  const WILD = {
    bark: "#7a5634",
    barkDark: "#3a2614",
    barkLit: "#c49a62",
    serpent: "#a3b24e",
    serpentDark: "#45501c",
    bolt: STEEL.edge,
    boltEdge: STEEL.energy,
    cloud: "#8a96ab",
    cloudDark: "#39404f",
    salve: "#a9c95a",
    salveDark: "#4f6a24",
    clay: "#a0673a",
    bone: "#e6dcc4",
    boneDark: "#5a4a34",
    gold: STEEL.eliteGold,
    energy: STEEL.energy,
  };

  /** An arc of points on the circle round `c`. @param {Pt} c @param {number} r @param {number} a0 @param {number} a1 */
  const arc = (c, r, a0, a1, n = 10) => {
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(on(c, r, a0 + ((a1 - a0) * i) / n));
    return pts;
  };

  /** A bark stroke: the dark edge under, the bark over, so it holds on grass and on stone. @param {Pt[]} pts */
  const barkLine = (pts, w = 1.3, a = 1) =>
    line(pts, WILD.barkDark, u(w + 0.8), a, `stroke-linecap="round" stroke-linejoin="round"`) +
    line(pts, WILD.bark, u(w), a, `stroke-linecap="round" stroke-linejoin="round"`);

  // ---- board C's rim rule ----------------------------------------------------------

  /** The rim band a worn token rides: inside the body's edge, under the band (board C). */
  const RIM_IN = BODY - 4.5;
  const RIM_OUT = BODY - 0.5;
  /** The rim's top, in screen space, stays free: this many rad each side of screen-up. */
  const TOP_FREE = 0.5;
  const UP = -Math.PI / 2;
  /** A signed angle wrapped to (-π, π]. @param {number} a */
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  /**
   * Board C's rule (`steel-signets.ts`): a rim mark of half-width `half`
   * centred on `a` slides round the nearer way until it clears the top.
   * @param {number} a @param {number} half
   */
  const offTop = (a, half) => {
    const d = wrap(a - UP);
    const keep = TOP_FREE + half;
    if (Math.abs(d) >= keep) return a;
    return UP + (d > -1e-9 ? keep : -keep);
  };

  // ---- the marks on the band --------------------------------------------------------

  /**
   * The hedge: a bark arc lying along the band's front, centred on `v`, with
   * `n` thorns standing 2.2 u off it, the attack turned. `double` adds the
   * second arc 1.6 u out, the thorns on it: Dryder's Defenses' shell.
   * @param {Pt} c @param {Pt} v the facing
   * @param {{ n?: number, spread?: number, double?: boolean, a?: number }} [o]
   */
  const hedge = (c, v, o = {}) => {
    const n = o.n ?? 3;
    const spread = o.spread ?? 1.3;
    const a0 = ang(v);
    const r1 = OUT + 0.6;
    const rT = o.double ? r1 + 1.6 : r1;
    let s = barkLine(arc(c, u(r1), a0 - spread / 2, a0 + spread / 2), 1.3, o.a);
    if (o.double) s += barkLine(arc(c, u(rT), a0 - spread * 0.42, a0 + spread * 0.42), 1.1, o.a);
    const tSpread = o.double ? spread * 0.8 : spread * 0.84;
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1) - 0.5;
      const a = a0 + t * tSpread;
      const d = unit(a);
      const side = rot(d, Math.PI / 2);
      const b = on(c, u(rT + 0.4), a);
      const tip = add(b, d, u(2.2 - Math.abs(t) * 0.5));
      s += poly([add(b, side, u(0.75)), tip, add(b, side, -u(0.75))], WILD.barkLit, o.a ?? 1);
      s += line(
        [add(b, side, u(0.75)), tip, add(b, side, -u(0.75))],
        WILD.barkDark,
        u(0.4),
        o.a ?? 1,
      );
    }
    return s;
  };

  /**
   * The runner: the speed mark, a bark tendril off the band's back. Moving,
   * it trails 4 u along `v`, the way the body goes, in one slow S, with a
   * curl at its tip; standing, it lies coiled behind `facing`, a curl on the
   * band. Returns the mark and the tip, where Storm Chaser's fork sits.
   * @param {Pt} c @param {Pt} v the facing, or the way it moves
   * @param {{ moving?: boolean, a?: number }} [o]
   * @returns {{ svg: string, tip: Pt }}
   */
  const runnerOf = (c, v, o = {}) => {
    const back = /** @type {Pt} */ ([-v[0], -v[1]]);
    const side = rot(back, Math.PI / 2);
    const root = add(c, back, u(OUT));
    if (!(o.moving ?? true)) {
      const k = add(root, back, u(1.6));
      /** @type {Pt[]} */
      const coil = [root];
      for (let i = 0; i <= 12; i++) {
        const a = ang(back) + Math.PI + (i / 12) * Math.PI * 1.7;
        coil.push(on(k, u(1.6 - i * 0.07), a));
      }
      return { svg: barkLine(coil, 1.1, o.a), tip: on(k, u(1.6), ang(back)) };
    }
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      pts.push(add(add(root, back, u(4 * t)), side, u(Math.sin(t * Math.PI * 1.5) * 1.3)));
    }
    const tip = pts[pts.length - 1] ?? root;
    for (let i = 1; i <= 5; i++) {
      const a = ang(side) + (i / 5) * Math.PI * 1.2;
      pts.push(add(add(tip, side, -u(0.8)), unit(a), u(0.8)));
    }
    return { svg: barkLine(pts, 1.1, o.a), tip };
  };
  /** The runner's mark alone. @param {Pt} c @param {Pt} v */
  const runner = (c, v, /** @type {{ moving?: boolean, a?: number }} */ o = {}) =>
    runnerOf(c, v, o).svg;

  /**
   * The fork: a 3 u storm-white zig at the runner's tip, edged Energy blue,
   * pointing back along the runner, so nothing reaches r+8. Storm Chaser:
   * the Ranger runs after the storm. @param {Pt} tip @param {Pt} d the way
   * it points
   */
  const fork = (tip, d, a = 1, len = 3) => {
    const side = rot(d, Math.PI / 2);
    const pts = [
      tip,
      add(add(tip, d, u(len * 0.35)), side, u(0.9)),
      add(add(tip, d, u(len * 0.6)), side, -u(0.7)),
      add(tip, d, u(len)),
    ];
    return (
      line(pts, WILD.boltEdge, u(1.3), a, `stroke-linejoin="miter"`) +
      line(pts, WILD.bolt, u(0.6), a)
    );
  };

  /**
   * The cloud: a storm-grey arc wound along the band's back, 1.6 rad, thick
   * and soft-edged, lying on the band: Storm's Embrace holds the storm.
   * @param {Pt} c @param {Pt} v the facing
   */
  const cloud = (c, v, a = 1) => {
    const b = ang(v) + Math.PI;
    const pts = arc(c, u(OUT + 0.4), b - 0.8, b + 0.8);
    let s = line(pts, WILD.cloudDark, u(3.2), a, `stroke-linecap="round"`);
    s += line(pts, WILD.cloud, u(2.2), a, `stroke-linecap="round"`);
    for (const t of [-0.45, 0, 0.45]) {
      const p = on(c, u(OUT + 1.2), b + t);
      s += disc(p[0], p[1], u(1.15), WILD.cloud, a);
    }
    return s;
  };

  /**
   * The serpent: an olive snake lying along the band's off-hand flank
   * (`facing` turned -1.3 rad), 1.2 rad long, waving across the band, its
   * head toward the front with a gold eye. Serpent's Quickness.
   * @param {Pt} c @param {Pt} v
   * @param {{ a?: number, from?: number, to?: number, at?: Pt }} [o] `from`..`to` of its length (0..1), for the snap
   */
  const serpent = (c, v, o = {}) => {
    const mid = ang(v) - 1.3;
    const from = o.from ?? 0;
    const to = o.to ?? 1;
    /** @type {Pt[]} */
    const pts = [];
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = from + ((to - from) * i) / steps;
      const a = mid - 0.6 + 1.2 * t;
      pts.push(on(c, u(OUT + 1.1 + Math.sin(t * Math.PI * 3) * 0.9), a));
    }
    const a1 = o.a ?? 1;
    let s = line(
      pts,
      WILD.serpentDark,
      u(2.1),
      a1,
      `stroke-linecap="round" stroke-linejoin="round"`,
    );
    s += line(pts, WILD.serpent, u(1.3), a1, `stroke-linecap="round" stroke-linejoin="round"`);
    if (to >= 1) {
      const h = pts[pts.length - 1] ?? c;
      s += disc(h[0], h[1], u(1.35), WILD.serpentDark, a1);
      s += disc(h[0], h[1], u(0.95), WILD.serpent, a1);
      s += disc(h[0], h[1], u(0.38), WILD.gold, a1);
    }
    return s;
  };

  /**
   * The roots: three bark roots from the band's bottom down toward the floor,
   * screen-down, crooked, gold at the tips: Melandru's Resilience, the body
   * rooted in the wild whatever it suffers. Facing nowhere, so no facing
   * puts them over the bar. @param {Pt} c
   */
  const roots = (c, a = 1) => {
    let s = "";
    for (const [da, len] of /** @type {Array<[number, number]>} */ ([
      [-0.5, 4.2],
      [0, 5.4],
      [0.5, 4.2],
    ])) {
      const at = Math.PI / 2 + da;
      const b = on(c, u(OUT - 0.4), at);
      const mid = add(on(c, u(OUT + len * 0.5), at), [1, 0], u(da === 0 ? 0.7 : -da * 1.2));
      const tip = on(c, u(OUT + len), at + da * 0.25);
      s += barkLine([b, mid, tip], 1.0, a);
      s += disc(tip[0], tip[1], u(0.75), WILD.gold, a);
    }
    return s;
  };

  // ---- the tokens that are not stances -------------------------------------------------

  /**
   * The salve: three dabs of troll unguent on the renderer's brass ring
   * (r+3.25), at the bow-hand side, `facing` turned 0.9 rad. Troll Unguent
   * is an enchantment, so the brass is the renderer's and the salve sits on
   * it, not on the band. @param {Pt} c @param {Pt} v
   */
  const salve = (c, v, a = 1) => {
    const a0 = ang(v) + 0.9;
    let s = "";
    for (const [d, r] of /** @type {Array<[number, number]>} */ ([
      [-0.28, 1.2],
      [0, 1.55],
      [0.28, 1.2],
    ])) {
      const p = on(c, u(BODY + 3.25), a0 + d);
      s += disc(p[0], p[1], u(r + 0.45), WILD.salveDark, a);
      s += disc(p[0], p[1], u(r), WILD.salve, a);
    }
    return s;
  };

  /**
   * The beak: a hooked bone beak on the body's rim at the front, 0.2 rad off
   * `facing` and slid off the rim's top (board C's place), gold-edged, the
   * elite's. Scavenger's Focus. `open` 0..1 parts it, for the peck.
   * @param {Pt} c @param {Pt} v
   */
  const beak = (c, v, a = 1, open = 0) => {
    const a0 = offTop(ang(v) - 0.2, 0.3);
    const d = unit(a0);
    const side = rot(d, Math.PI / 2);
    const base = on(c, u(RIM_IN + 0.3), a0);
    const tip = on(c, u(RIM_OUT + 0.2), a0 + 0.06);
    const hook = add(tip, side, u(0.9));
    const upper = [
      add(base, side, -u(1.5 + open)),
      add(tip, side, -u(0.3)),
      hook,
      add(base, side, u(0.4)),
    ];
    const lower = [
      add(base, side, u(0.4)),
      add(add(tip, d, -u(1.3)), side, u(0.6 + open)),
      add(base, side, u(1.5 + open)),
    ];
    let s = poly(lower, WILD.boneDark, a);
    s += poly(upper, WILD.bone, a, `stroke="${WILD.boneDark}" stroke-width="${f(u(0.4))}"`);
    s += line([upper[0] ?? base, upper[1] ?? tip, hook], WILD.gold, u(0.5), a);
    return s;
  };

  /**
   * The seal: Archer's Signet worn, a round gold seal on the body's rim at
   * the off-hand side (`facing` turned -1.7 rad, slid off the top), an iron
   * face with a steel bow on it. A disc, where the beak is a hook.
   * @param {Pt} c @param {Pt} v
   */
  const seal = (c, v, a = 1) => {
    const a0 = offTop(ang(v) - 1.7, 0.22);
    const p = on(c, u((RIM_IN + RIM_OUT) / 2), a0);
    return sealAt(p, a);
  };
  /** The seal's face at `p`, for the worn token and the cast. @param {Pt} p */
  const sealAt = (p, a = 1, k = 1) => {
    let s = disc(p[0], p[1], u(2.1), WILD.gold, a);
    s += disc(p[0], p[1], u(1.4), STEEL.iron, a);
    if (k >= 1) {
      const bowPts = arc(p, u(0.95), -Math.PI / 2 - 1.0, -Math.PI / 2 + 1.0, 6).map(
        (q) => /** @type {Pt} */ ([q[0], q[1] + u(0.55)]),
      );
      s += line(bowPts, STEEL.steel, u(0.45), a);
      const e0 = bowPts[0] ?? p;
      const e1 = bowPts[bowPts.length - 1] ?? p;
      s += line([e0, e1], STEEL.steel, u(0.25), a);
    }
    return s;
  };

  // ---- the beats -----------------------------------------------------------------------

  /**
   * The set: board C's take for a timed buff that is not a stance, an iron
   * ring closing from r+4 onto the rim, 150 ms from `startedAt`. Scavenger's
   * Focus's take; the 1 s casts take on the cast instead. @param {Pt} c
   */
  const setRing = (c, k = 0.5) =>
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(RIM_OUT + 4 * (1 - k)))}" fill="none" stroke="${STEEL.iron}" stroke-width="${f(u(1.2))}" stroke-opacity="${f(0.95 - k * 0.4)}"/>`;

  /**
   * The wither: Natural Stride broken by a hex or enchantment gained (`spentBy`
   * at the end beat; a gain in a degeneration, zone or beacon message sets
   * no field and is the fade). The whole mark drops 1 to 6 u
   * straight down and shrinks to 0.7, fading, two bark flecks falling ahead
   * of it, 250 ms. Not board F's shed: nothing the Ranger did threw it; the
   * wild left it. @param {Pt} c @param {string} mark @param {number} k
   */
  const wither = (c, mark, k = 0.5) => {
    const sc = 1 - 0.3 * k;
    const dy = u(1 + 5 * k);
    let s = `<g opacity="${f(1 - k * 0.8)}" transform="translate(${f(c[0])} ${f(c[1] + dy)}) scale(${f(sc)}) translate(${f(-c[0])} ${f(-c[1])})">${mark}</g>`;
    for (const sx of [-1, 1]) {
      const p = add(c, [sx * u(BODY * 0.7), 0], 0);
      const q = /** @type {Pt} */ ([p[0], p[1] + u(OUT * 0.4 + 7 * k)]);
      s += barkLine([q, add(q, [sx * 0.6, 1], u(1.4))], 0.7, 0.85 * (1 - k * 0.5));
    }
    return s;
  };

  /**
   * The snap: Serpent's Quickness's break, its own message, an `impact` on
   * the Ranger. The serpent in two halves, each turned away from the break
   * and slid 1 to 4 u apart, a bark-lit star at the break, 250 ms, played
   * with the plain fade, never doubled with it. @param {Pt} c @param {Pt} v @param {number} k
   */
  const snap = (c, v, k = 0.5) => {
    const mid = ang(v) - 1.3;
    const brk = on(c, u(OUT + 1.1), mid);
    const tangent = unit(mid + Math.PI / 2);
    const a = 1 - k * 0.7;
    const off = u(1 + 3 * k);
    const turn = 0.35 * k;
    const half = (/** @type {number} */ sgn, /** @type {string} */ svg) => {
      const p = add([0, 0], tangent, sgn * off);
      return `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f((sgn * turn * 180) / Math.PI)} ${f(brk[0])} ${f(brk[1])})">${svg}</g>`;
    };
    return (
      half(-1, serpent(c, v, { from: 0, to: 0.47, a })) +
      half(1, serpent(c, v, { from: 0.53, to: 1, a })) +
      star(brk, u(2.6 * (1 - k * 0.4)), WILD.barkLit, 1 - k * 0.5, 4)
    );
  };

  /**
   * The catch: Storm Chaser's feed, its own message with one `energy-gain`
   * on the Ranger, at the caster (`energyOnly`), drawn only when
   * `frame.energy`, never on its own cast message. A fork strikes the runner's
   * tip from beside it and one Energy bead rises from the tip into the band,
   * 250 ms. Never the 4. @param {Pt} c @param {Pt} v @param {boolean} moving @param {number} k
   */
  const catchOf = (c, v, moving, k = 0.4) => {
    const { tip } = runnerOf(c, v, { moving });
    const back = /** @type {Pt} */ ([-v[0], -v[1]]);
    const side = rot(back, Math.PI / 2);
    const from = add(tip, side, u(5));
    const bead = F.lerp(tip, on(c, u(OUT), ang(back)), k);
    return (
      fork(from, /** @type {Pt} */ ([-side[0], -side[1]]), 1 - k * 0.6, 5) +
      star(tip, u(1.8), WILD.bolt, 1 - k * 0.5, 4) +
      disc(bead[0], bead[1], u(1.4), WILD.energy, 0.95)
    );
  };

  /**
   * The peck: Scavenger's Focus's feed, the rider's own message with one
   * `energy-gain` (`energyOnly`, at the caster), drawn only when
   * `frame.energy`, never on the self cast's own message. The beak opens and two
   * Energy beads are drawn into it from in front, the nearer the brighter,
   * 250 ms. Never the 10.2. @param {Pt} c @param {Pt} v @param {number} k
   */
  const peck = (c, v, k = 0.5) => {
    const a0 = offTop(ang(v) - 0.2, 0.3);
    const tip = on(c, u(RIM_OUT + 0.2), a0);
    const d = unit(a0);
    const m1 = add(tip, d, u(2 + 4 * (1 - k)));
    const m2 = add(tip, d, u(6 + 5 * (1 - k)));
    return (
      beak(c, v, 1, 0.6 * (1 - k)) +
      disc(m1[0], m1[1], u(1.4), WILD.energy, 0.95) +
      disc(m2[0], m2[1], u(1.05), WILD.energy, 0.55)
    );
  };

  /**
   * Troll Unguent's cast: a squat clay pot in the hand, the salve rising to
   * its lip over `k` of the 3 s cast. `stopped` draws nothing.
   * @param {Pt} c @param {Pt} t @param {number} k
   */
  const pot = (c, t, k = 0.6) => {
    const h = hand(c, t);
    const w = u(2.4);
    const top = h[1] - u(1.6);
    let s = poly(
      [
        [h[0] - w, top],
        [h[0] + w, top],
        [h[0] + w * 0.8, h[1] + u(1.8)],
        [h[0] - w * 0.8, h[1] + u(1.8)],
      ],
      WILD.clay,
      0.95,
      `stroke="${WILD.barkDark}" stroke-width="${f(u(0.5))}"`,
    );
    const lvl = h[1] + u(1.4) - u(2.8) * k;
    s += poly(
      [
        [h[0] - w * 0.82, lvl],
        [h[0] + w * 0.82, lvl],
        [h[0] + w * 0.78, h[1] + u(1.4)],
        [h[0] - w * 0.78, h[1] + u(1.4)],
      ],
      WILD.salve,
      0.95,
    );
    s += line(
      [
        [h[0] - w * 1.05, top],
        [h[0] + w * 1.05, top],
      ],
      WILD.barkDark,
      u(0.8),
      0.95,
    );
    return s;
  };

  /**
   * Archer's Signet's cast: the gold seal in the hand, its gold rim closing
   * round over `k` of the 1 s cast; the bow on its face at the end. `stopped`
   * draws nothing. @param {Pt} c @param {Pt} t @param {number} k
   */
  const sealCast = (c, t, k = 0.6) => {
    const h = hand(c, t);
    if (k >= 1) return sealAt(h, 1, 1);
    const pts = arc(h, u(1.75), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k, 16);
    return disc(h[0], h[1], u(1.4), STEEL.iron, 0.95) + line(pts, WILD.gold, u(0.7), 0.95);
  };

  // ---- the table ---------------------------------------------------------------------------

  /**
   * Each stance's worn mark on the band, `(c, v, moving)`: `v` is the facing,
   * or the way the body moves while `moving`.
   * @type {Record<string, (c: Pt, v: Pt, moving?: boolean, a?: number) => string>}
   */
  const MARK = {
    "natural-stride": (c, v, m, a) => hedge(c, v, { a }) + runner(c, v, { moving: m, a }),
    "serpents-quickness": (c, v, _m, a) => serpent(c, v, { a }),
    "storm-chaser": (c, v, m, a) => {
      const r = runnerOf(c, v, { moving: m, a });
      return r.svg + fork(r.tip, /** @type {Pt} */ (v), a ?? 1);
    },
    "melandrus-resilience": (_c, _v, _m, a) => roots(_c, a),
    "dryders-defenses": (c, v, _m, a) => hedge(c, v, { n: 5, spread: 2.2, double: true, a }),
    "storms-embrace": (c, v, m, a) => cloud(c, v, a ?? 1) + runner(c, v, { moving: m, a }),
  };

  /**
   * The worn tokens that are not stances, `(c, v)`: the salve on the brass
   * ring, the beak and the seal on the rim.
   * @type {Record<string, (c: Pt, v: Pt, a?: number) => string>}
   */
  const WORN = {
    "troll-unguent": (c, v, a) => salve(c, v, a),
    "scavengers-focus": (c, v, a) => beak(c, v, a),
    "archers-signet": (c, v, a) => seal(c, v, a),
  };

  return {
    ...F,
    WILD,
    RIM_IN,
    RIM_OUT,
    arc,
    barkLine,
    offTop,
    hedge,
    runnerOf,
    runner,
    fork,
    cloud,
    serpent,
    roots,
    salve,
    beak,
    seal,
    sealAt,
    setRing,
    wither,
    snap,
    catchOf,
    peck,
    pot,
    sealCast,
    MARK: { ...MARK },
    FOOTWORK: F.MARK,
    WORN,
  };
};
