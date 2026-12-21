// The Ranger's pounce vocabulary: board M of the Ranger slice of #5273
// (Pounce, Bestial Pounce, Savage Pounce, Predator's Pounce, Feral Lunge,
// Disrupting Lunge and Enraged Lunge, the seven Beast Mastery pet attacks
// named a Pounce or a Lunge). It stacks on board L's season kit
// (`steel-season-vocab.mjs`), through it on board K's wind kit and board J's
// ground ritual kit, and on boards A to I, down to `steel-study-vocab.mjs`.
//
// The one idea the seven share: THE BEAST SPRINGS. A pet attack is armed by
// the Ranger and landed by the pet, and only the landing reaches the client:
// the pet's own message, a hit with `damage` on the foe. The mark is the
// pet's blow arriving on the foe, ONE SPRING, TWO WAYS IN, one bold tawny
// silhouette that reads at 1 px/u, drawn entirely at the foe, inside r+8 and
// under the foe's bar line:
//   - the POUNCE, a short arched swoosh, the beast's back in flight, rising
//     off the foe's near side and coming down onto its near rim, ending in a
//     flat splash of dust under its feet: Pounce, Bestial Pounce, Savage
//     Pounce and Predator's Pounce;
//   - the LUNGE, a long low wedge driven straight into the foe's near rim at
//     belly height, no arc: Feral Lunge, Disrupting Lunge and Enraged Lunge,
//     the last heavier and gold-rimmed, the one elite.
// The near side is read once, on the first frame, from `hits[0].at` against
// `casterFeet`: west or east, never north or south, so the mark is one fixed
// shape and its mirror. Each rider is one bold thing at the landing:
//   - the KNOCK RING: the dust splash widened into a flat ring under the
//     fallen body, on `knocked` (the three knockdown pounces, one look);
//   - the LICK: a short tawny tongue of light rising off the pet's back, on
//     the pet's own hit with `healed` and no `damage` that is not hits[0]
//     (Predator's Pounce);
//   - board I's BLEED at the wound, on `applied` bleeding (Feral Lunge);
//   - board B's PIN spark without its arrow shaft, on `interrupted`
//     (Disrupting Lunge).
// Everything is in game units through `u`, so one kit draws every zoom.

import { steelInterruptVocab } from "./steel-interrupt-vocab.mjs";
import { steelSeasonVocab } from "./steel-season-vocab.mjs";

/** @typedef {[number, number]} Pt */

/**
 * The kit at `S` px per game unit.
 * @param {number} S
 */
export const steelPounceVocab = (S) => {
  const K = steelSeasonVocab(S);
  // board B's lock pane, the renderer's skill-locks layer, for the stack and the foe's view
  const { pane } = steelInterruptVocab(S);
  const { u, BODY, TAU, RITUAL, add, ell, poly, polygon, dot } = K;

  /**
   * Board M's palette. The tawny is the pet's fur (`BEAST`, #8a7360,
   * stack-beasts.ts) made bright and warm, and never board L's paw tawny
   * (#c08a4a) nor the attack star's gold (#ffd23d); the dust is the pale
   * earth a landing throws; gold is the elite rim's alone.
   */
  const POUNCE = {
    tawny: "#ec9446",
    tawnyLit: "#ffd59e",
    tawnyDark: "#4e2a10",
    dust: "#d9c4a0",
    dustDark: "#5c4a32",
    lick: "#ffb766",
    lickCore: "#fff1d6",
    elite: RITUAL.elite,
  };
  /** The pet's drawn radius, creature-shape.ts CREATURE_DRAWN_RADIUS. */
  const PET_R = 10;
  /** The reach limit over a body, r+8, in u, a hair inside. */
  const REACH = BODY + 7.6;

  /**
   * The pet's side of the foe, read once on the first frame: +1 east, -1
   * west, from `hits[0].at` against `casterFeet` (the pet's feet). Only x:
   * north or south would lift the arch into the foe's bar band or bury it
   * under the body, and two mirrors keep the mark one fixed shape. A pet
   * straight north or south, or gone (`casterFeet` undefined), counts as
   * west, the lit side. @param {Pt} at @param {Pt | undefined} casterFeet
   */
  const sideOf = (at, casterFeet) => (casterFeet !== undefined && casterFeet[0] > at[0] ? 1 : -1);

  /**
   * A local point about the foe `t`, mirrored to side `s`, clamped inside
   * r+8 of the foe's centre. @param {Pt} t @param {number} s @param {number} x @param {number} y
   */
  const loc = (t, s, x, y) => {
    const d = Math.hypot(x, y);
    const k = d > REACH ? REACH / d : 1;
    return /** @type {Pt} */ ([t[0] + u(s * x * k), t[1] + u(y * k)]);
  };

  /** The pounce's flight, local u, side +1: off the near side, up, down onto the near rim. */
  const ARC = /** @type {[Pt, Pt, Pt]} */ ([
    [BODY + 7.5, 5],
    [BODY + 9, -26],
    [BODY - 2.5, -2],
  ]);
  /** @param {number} q */
  const arcAt = (q) => {
    const [a, b, c] = ARC;
    const m = 1 - q;
    return /** @type {Pt} */ ([
      m * m * a[0] + 2 * m * q * b[0] + q * q * c[0],
      m * m * a[1] + 2 * m * q * b[1] + q * q * c[1],
    ]);
  };

  /**
   * A tapered band along the pounce's flight from `q0` to `q1`, thin at the
   * tail and `w` u at the head, as a closed outline in local u. @param {number} q0 @param {number} q1 @param {number} w
   */
  const band = (q0, q1, w, n = 16) => {
    const top = /** @type {Pt[]} */ ([]),
      bot = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const q = q0 + ((q1 - q0) * i) / n;
      const p = arcAt(q);
      const e = arcAt(Math.min(1, q + 0.01));
      const b = arcAt(Math.max(0, q - 0.01));
      const tx = e[0] - b[0],
        ty = e[1] - b[1];
      const l = Math.hypot(tx, ty) || 1;
      const nx = -ty / l,
        ny = tx / l;
      const hw = (0.35 + (w / 2 - 0.35) * Math.pow(i / n, 0.8)) * 1;
      top.push([p[0] + nx * hw, p[1] + ny * hw]);
      bot.push([p[0] - nx * hw, p[1] - ny * hw]);
    }
    return { top, bot, head: arcAt(q1) };
  };

  /**
   * The pounce, the spring from above: a short arched swoosh, tawny with a
   * dark outline and a lit outer edge, its head travelling the flight over
   * `k` 0 to 0.35 and landing on the near rim, the tail thinning behind it;
   * held, it fades from 0.6. 400 ms. Over the body: it lands on the rim.
   * The flight tops out about 15 u above the foe's centre and stays inside r+8.
   * `rim` draws the elite's gold edge (unused on board M's pounces, kept for
   * the reads apart). @param {Pt} t the foe @param {number} s the pet's side
   */
  const pounceArc = (t, s, k = 0.5, o = /** @type {{ rim?: boolean, w?: number }} */ ({})) => {
    const head = Math.min(1, k / 0.35);
    const a = (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1) * 0.97;
    const q1 = 0.04 + 0.96 * head;
    const q0 = Math.max(0, q1 - 0.95);
    const { top, bot, head: hp } = band(q0, q1, o.w ?? 5);
    const outline = [...top, ...bot.reverse()].map((p) => loc(t, s, p[0], p[1]));
    const tip = loc(t, s, hp[0], hp[1]);
    let s1 = polygon(outline, POUNCE.tawny, POUNCE.tawnyDark, u(1.3), a);
    s1 += dot(tip, u((o.w ?? 5) * 0.55), POUNCE.tawnyDark, a);
    s1 += dot(tip, u((o.w ?? 5) * 0.42), POUNCE.tawny, a);
    // the lit outer edge, the north-west light on the beast's back
    s1 += poly(
      top.slice(3).map((p) => loc(t, s, p[0], p[1])),
      POUNCE.tawnyLit,
      u(0.9),
      0.9 * a,
    );
    if (o.rim) s1 += poly(outline, POUNCE.elite, u(0.8), a, true);
    return s1;
  };

  /**
   * The dust splash at the pounce's landing: a flat spray of pale dust
   * under the foe's near-rim feet, five puffs thrown sideways along the
   * ground, opening over `k` 0.3 to 0.6, fading from 0.65. Ground part,
   * under the body, inside r+8. @param {Pt} t @param {number} s
   */
  const splash = (t, s, k = 0.5) => {
    const open = Math.max(0, Math.min(1, (k - 0.25) / 0.35));
    if (open <= 0) return "";
    const a = (k > 0.65 ? 1 - (k - 0.65) / 0.35 : 1) * 0.95;
    let out = "";
    // a flat crescent of puffs on the ground round the near-lower rim, thrown out from 115 to 190 degrees
    for (const [deg, r] of /** @type {Array<[number, number]>} */ ([
      [112, 2.4],
      [138, 3.1],
      [164, 3.2],
      [190, 2.5],
    ])) {
      const th = (deg * Math.PI) / 180;
      const rr = BODY + 1.5 + 2.5 * open;
      const q = loc(t, s, -Math.cos(th) * rr, Math.sin(th) * rr * 0.6 + 6);
      const pr = r * (0.6 + 0.4 * open);
      out += ell(q, u(pr + 0.6), u((pr + 0.6) * 0.62), POUNCE.dustDark, a);
      out += ell(q, u(pr), u(pr * 0.62), POUNCE.dust, a);
    }
    return out;
  };

  /**
   * The knock ring, the knockdown rider, on `knocked`: the dust splash
   * widened into one flat ring under the fallen body (the renderer's lying
   * pose sits in it), widening from r+1 to r+6.5 across over `k` 0 to 0.4,
   * fading from 0.6. 500 ms. The slam's weight in dust, not the Warrior's
   * iron band and ticks. Ground part, inside r+8. @param {Pt} t
   */
  const knockRing = (t, k = 0.5) => {
    const open = Math.min(1, k / 0.4);
    const a = (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1) * 0.95;
    const c = /** @type {Pt} */ ([t[0], t[1] + u(6)]);
    const rx = BODY + 1 + 5.5 * open;
    const ry = rx * 0.4;
    const st = (/** @type {string} */ col, /** @type {number} */ w, /** @type {number} */ al) =>
      `<ellipse cx="${c[0].toFixed(2)}" cy="${c[1].toFixed(2)}" rx="${u(rx).toFixed(2)}" ry="${u(ry).toFixed(2)}" fill="none" stroke="${col}" stroke-width="${u(w).toFixed(2)}" stroke-opacity="${al.toFixed(2)}"/>`;
    let out = st(POUNCE.dustDark, 4.2, a) + st(POUNCE.dust, 2.6, a);
    for (let i = 0; i < 6; i++) {
      const th = (i / 6) * TAU + 0.3;
      const q = /** @type {Pt} */ ([c[0] + u(rx * Math.cos(th)), c[1] + u(ry * Math.sin(th))]);
      out += ell(q, u(1.9), u(1.2), POUNCE.dust, a);
    }
    return out;
  };

  /**
   * The lunge, the spring driven low: one long flat wedge, its broad back
   * out at r+8 on the pet's side and its point driven into the foe's near
   * rim at belly height, no arc. The point runs in over `k` 0 to 0.25, three
   * short lit ticks flare off it from 0.2, and it fades from 0.6. 350 ms.
   * `heavy` is Enraged Lunge's: a third broader and gold-rimmed.
   * @param {Pt} t the foe @param {number} s the pet's side
   */
  const lunge = (t, s, k = 0.5, heavy = false) => {
    const run = Math.min(1, k / 0.25);
    const a = (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1) * 0.97;
    const back = BODY + 7.4,
      tipX = back - (back - (BODY - 7)) * run,
      y = 2,
      hw = heavy ? 4 : 2.9;
    const pts = [
      loc(t, s, back + 0.6, y - hw),
      loc(t, s, back - 2.2, y),
      loc(t, s, back + 0.6, y + hw),
      loc(t, s, tipX, y + 0.5),
      loc(t, s, tipX, y - 0.5),
    ];
    let out = polygon(
      pts.map((p) => add(p, [0.6, 0.8], u(1.6))),
      K.TRAP.shadow,
      "none",
      0,
      0.4 * a,
    );
    out += polygon(pts, POUNCE.tawny, POUNCE.tawnyDark, u(heavy ? 1.6 : 1.3), a);
    out += poly([pts[0], pts[4]], POUNCE.tawnyLit, u(1), 0.9 * a);
    if (heavy) out += poly(pts, POUNCE.elite, u(1), a, true);
    if (k > 0.2) {
      const tip = loc(t, s, tipX, y);
      for (const th of [-0.7, 0, 0.7]) {
        const d = /** @type {Pt} */ ([-s * Math.cos(th), Math.sin(th)]);
        const p0 = add(tip, d, u(1.5)),
          p1 = add(tip, d, u(heavy ? 5.5 : 4.5));
        out += poly([p0, p1], POUNCE.tawnyDark, u(2), a) + poly([p0, p1], POUNCE.tawnyLit, u(1), a);
      }
    }
    return out;
  };

  /**
   * The lick, Predator's Pounce's feed, on the pet's own hit with `healed`
   * and no `damage` that is not hits[0]: a short tawny tongue of light
   * rising off the pet's back, flicked toward its head, rising 0 to 3 u over
   * `k` 0 to 0.5 and fading from 0.5. 400 ms. Over the pet, under its bar,
   * inside r+8 of the pet (top at about r+6). Not a paw print (board L's
   * feed at the lower rim), not a Monk's drop or hands.
   * @param {Pt} p the pet's feet @param {number} fx the pet's facing, +1 east
   */
  const lick = (p, fx = 1, k = 0.4) => {
    const rise = Math.min(1, k / 0.5) * 3;
    const a = (k > 0.5 ? 1 - (k - 0.5) / 0.5 : 1) * 0.95;
    const b = /** @type {Pt} */ ([p[0], p[1] - u(4 + rise)]);
    const q = (/** @type {number} */ x, /** @type {number} */ y) =>
      /** @type {Pt} */ ([b[0] + u(fx * x), b[1] + u(y)]);
    const tongue = [
      q(-4, 0),
      q(-2, -3),
      q(1, -6),
      q(4.5, -8.6),
      q(6, -7.4),
      q(3.8, -4.8),
      q(2.8, -2.2),
      q(2.6, 0),
      q(-0.6, 1),
    ];
    let out = polygon(tongue, POUNCE.lick, POUNCE.tawnyDark, u(1.1), a);
    out += polygon(
      [q(-1.6, -0.5), q(0.6, -3.4), q(3.8, -6.6), q(2.2, -2.6), q(1.4, -0.2)],
      POUNCE.lickCore,
      "none",
      0,
      0.9 * a,
    );
    return out;
  };

  return {
    ...K,
    POUNCE,
    PET_R,
    sideOf,
    pounceArc,
    splash,
    knockRing,
    lunge,
    lick,
    pane,
  };
};
