// The Steel axe vocabulary: Axe Mastery board D (#5507, the Deep Wound and
// bleed chops) on top of board A's Steel shapes (`steel-study-vocab.mjs`).
// The axe is board A's blade made short, bearded and heavy: the chop comes
// down from over the shoulder on a short steep arc and stops in the body,
// where the Strength edge sweeps past it. Its bite is a wedge driven in, not
// a chevron going through. Its grammar is the wound: an opener leaves the
// cut held open on the near rim; a cash-in works the axe into the stain the
// renderer already draws at the body's centre, and its payoff tell (the
// twist, the rake, the wrench) is the only thing that differs. Axe board E
// and the Swordsmanship bleed board (H) chain on this file.
//
// What the axe stays apart from: the renderer's Deep Wound cue is a round
// stain at the centre (body-conditions.ts); the opener is a long slash on
// the near rim, lit on both lips, so the two are never one mark. The
// renderer's Bleeding is a falling coral drop; the laceration is three short
// nicks along the chop. Board A's stamp stays the weight, at the same sizes.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelVocab } from "./steel-study-vocab.mjs";

/** @typedef {[number, number]} Pt */

export const steelAxeVocab = (/** @type {number} */ S) => {
  const V = steelVocab(S);
  const { u, BODY, STEEL, TAU, lerp, dir, rot, add, on, hand, chest, head, star } = V;

  // The axe's own colours. `haft` is the wooden handle, the one warm brown
  // in the family; `nick` the laceration's lighter red, read apart from the
  // opener's wound red and the renderer's coral drop; `drain` the Energy
  // Decapitate spends, the client's Energy blue dimmed as it falls; `dull`
  // and `flake` and `dust` and `drop` the renderer's own Weakness, Crippled
  // and Bleeding cues, drawn for context only.
  const AXE = {
    haft: "#7a5a3a",
    nick: "#e5534b",
    drain: "#5a8fc4",
    crit: "#fffbe8",
    dull: "#7a8088",
    flake: "#aab0b8",
    dust: "#c9b48a",
    drop: "#ff7b72",
  };

  const ang = (/** @type {Pt} */ v) => Math.atan2(v[1], v[0]);
  /** The pivot a chop swings round: the caster's shoulder, raised, so the arc comes down. @param {Pt} c */
  const shoulder = (c) => add(c, [0, -1], u(8));

  /**
   * The axe in the hand, the study's stand-in for weapon-pose.ts's weapon:
   * a short brown haft, iron-outlined, and a bearded head on its far end,
   * the blade's lit crescent facing the swing. @param {Pt} c @param {Pt} t
   * @param {"wind" | "strike" | "rest" | "low"} pose
   */
  const axe = (c, t, pose, dim = false) => {
    const h = hand(c, t);
    const d = dir(c, t);
    const a =
      pose === "wind"
        ? rot(/** @type {Pt} */ ([0, -1]), -0.35 * Math.sign(d[0] || 1))
        : pose === "strike"
          ? rot(d, -0.1)
          : pose === "low"
            ? rot(d, 0.55)
            : rot(d, -1.0);
    const top = add(h, a, u(13));
    const face = rot(a, Math.PI / 2);
    const back = add(top, face, -u(2));
    const beard = add(add(top, face, u(6)), a, -u(3.5));
    const toe = add(add(top, face, u(5)), a, u(2.5));
    const head = [add(top, a, u(1.5)), toe, beard, add(top, a, -u(3)), back];
    return (
      line([h, top], STEEL.iron, u(3.2), 1) +
      line([h, top], AXE.haft, u(1.8), 1) +
      poly(
        head,
        dim ? STEEL.foeSteel : STEEL.steel,
        1,
        `stroke="${STEEL.iron}" stroke-width="${f(u(1))}" stroke-linejoin="round"`,
      ) +
      (dim ? "" : line([toe, beard], STEEL.edge, u(0.8), 1)) +
      disc(h[0], h[1], u(1.6), STEEL.iron, 1)
    );
  };

  /**
   * The chop: the axe's swing, drawn once. A short, steep fan round the
   * raised shoulder that comes down onto the foe and stops in the body
   * (board A's edge sweeps past it, flat at chest height). Thick at the
   * heel (7 u), it ends in the beard: the lit arc hooks back at the tip
   * where the head bit. `low` brings it down onto a body on the floor,
   * `quick` is the short light chop, `heavy` thickens it, `elite` runs the
   * gold hairline, `high` lifts the pivot for the overhead execution, `stop`
   * ends it early, the chop caught. @param {Pt} c @param {Pt} t
   * @param {{ low?: boolean, quick?: boolean, heavy?: boolean, elite?: boolean, high?: boolean, stop?: number }} [o]
   */
  const chop = (c, t, o = {}) => {
    const p = add(shoulder(c), [0, -1], o.high ? u(10) : 0);
    const aim = o.low ? add(t, [0, 1], u(7)) : chest(t, c);
    const d = dir(p, aim);
    const R1 = Math.hypot(aim[0] - p[0], aim[1] - p[1]) + u(3);
    const R0 = R1 * 0.42;
    const a0 = ang(d);
    const heel = a0 - (o.quick ? 0.55 : 0.85) - (o.high ? 0.25 : 0);
    const tip = a0 + 0.12 * (o.stop ?? 1) - (1 - (o.stop ?? 1)) * 0.55;
    const n = 14;
    const outer = /** @type {Pt[]} */ ([]);
    const inner = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= n; i++) {
      const a = heel + (tip - heel) * (i / n);
      outer.push(on(p, R1, a));
      inner.push(on(p, R0 + (R1 - R0) * 0.55 * (i / n), a));
    }
    const fan = [...inner, ...outer.slice().reverse()];
    const end = outer[n];
    const beard = add(end, dir(end, p), u(4.5));
    const hook = add(beard, rot(dir(p, end), -Math.PI / 2), u(2.5));
    const w = o.heavy ? 1.3 : o.quick ? 0.8 : 1;
    const hair = outer.map((q) => add(q, dir(p, q), -u(2.8)));
    return (
      poly(
        fan,
        STEEL.steel,
        0.26,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.8))}" stroke-opacity="0.7" stroke-linejoin="round"`,
      ) +
      line([...outer, beard, hook], STEEL.iron, u(5) * w, 0.95) +
      line([...outer, beard, hook], STEEL.steel, u(3.2) * w, 1) +
      line(outer.slice(2), STEEL.edge, u(1.3) * w, 1) +
      (o.elite ? line(hair.slice(1, n), STEEL.eliteGold, u(0.8), 1) : "")
    );
  };

  /**
   * The notch: the axe's bite. The renderer's gold star, then an iron wedge
   * driven into the near rim along the chop, lit on its upper face: board A's
   * chevron goes through, the wedge stays in. `k` scales it.
   * @param {Pt} t @param {Pt} c
   */
  const notch = (t, c, k = 1, at = chest(t, c)) => {
    const d = dir(shoulder(c), at);
    const side = rot(d, Math.PI / 2);
    const tipP = add(at, d, u(3) * k);
    const b1 = add(add(at, d, -u(4) * k), side, u(3) * k);
    const b2 = add(add(at, d, -u(4) * k), side, -u(3) * k);
    return (
      star(at, u(4.5) * k, STEEL.gold, 0.9) +
      poly(
        [b1, tipP, b2],
        STEEL.ironDark,
        1,
        `stroke="${STEEL.iron}" stroke-width="${f(u(1) * k)}"`,
      ) +
      line([b2, tipP], STEEL.edge, u(1.1) * k, 1)
    );
  };

  /**
   * The opener: the Deep Wound the chop opened, board A's gash deepened and
   * held. A long cut on the near rim along the chop, its two lips lit and
   * pried apart, and three dark drops thrown on past the body. It sits on
   * the rim, never the centre, where the renderer's stain is.
   * @param {Pt} t @param {Pt} c
   */
  const opener = (t, c, hold = 1) => {
    const at = chest(t, c);
    const d = dir(shoulder(c), at);
    const side = rot(d, Math.PI / 2);
    const top = add(at, d, -u(7));
    const bot = add(at, d, u(6));
    const mid = add(lerp(top, bot, 0.5), side, u(1.2));
    let s =
      line([top, mid, bot], STEEL.stain, u(4.4), hold) +
      line([top, mid, bot], STEEL.wound, u(2.2), hold) +
      line([add(top, side, -u(1.9)), add(mid, side, -u(1.9))], STEEL.edge, u(0.7), 0.9 * hold) +
      line([add(mid, side, u(1.9)), add(bot, side, u(1.9))], STEEL.edge, u(0.7), 0.9 * hold);
    for (let i = 0; i < 3; i++) {
      const p = add(add(bot, d, u(4 + i * 3.5)), side, u(i - 1) * 1.5);
      s += disc(p[0], p[1], u(1.4 - i * 0.3), STEEL.stain, 0.95 * hold);
    }
    return s;
  };

  /**
   * The lodged head: a cash-in's axe sunk into the stain the renderer
   * already draws at the centre, its haft out toward the Warrior.
   * @param {Pt} t @param {Pt} c
   */
  const lodged = (t, c) => {
    const core = /** @type {Pt} */ ([t[0], t[1] - u(2)]);
    const d = dir(core, hand(c, t));
    const side = rot(d, Math.PI / 2);
    const out = add(core, d, u(10));
    const b1 = add(core, side, u(3.5));
    const b2 = add(core, side, -u(3.5));
    return (
      line([core, out], STEEL.iron, u(3), 1) +
      line([core, out], AXE.haft, u(1.6), 1) +
      poly(
        [b1, add(core, d, u(2.5)), b2, add(core, d, -u(1.5))],
        STEEL.steel,
        1,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.9))}"`,
      )
    );
  };

  /**
   * The twist (Axe Twist's Weakness): the lodged head turned, a three-quarter
   * steel turn round it with a lit head on its end. @param {Pt} t @param {Pt} c
   */
  const twist = (t, c) => {
    const core = /** @type {Pt} */ ([t[0], t[1] - u(2)]);
    const a0 = ang(dir(core, hand(c, t)));
    const pts = /** @type {Pt[]} */ ([]);
    for (let i = 0; i <= 16; i++) pts.push(on(core, u(7.5), a0 + 0.4 + (i / 16) * TAU * 0.72));
    const end = pts[16];
    const prev = pts[14];
    const fwd = dir(prev, end);
    const side = rot(fwd, Math.PI / 2);
    return (
      line(pts, STEEL.iron, u(3), 0.95) +
      line(pts, STEEL.edge, u(1.4), 1) +
      poly(
        [add(end, fwd, u(3)), add(end, side, u(2.4)), add(end, side, -u(2.4))],
        STEEL.edge,
        1,
        `stroke="${STEEL.iron}" stroke-width="${f(u(0.7))}"`,
      )
    );
  };

  /**
   * The rake (Axe Rake's Crippled): the head dragged out of the stain and down
   * the body to the feet, three parallel score lines ending in a scuff on the
   * floor. @param {Pt} t @param {Pt} c
   */
  const rake = (t, c) => {
    const core = /** @type {Pt} */ ([t[0], t[1] - u(2)]);
    const d = dir(t, c);
    const side = rot([0, 1], Math.PI / 2);
    let s = "";
    for (let i = -1; i <= 1; i++) {
      const p0 = add(core, side, u(2.6) * i);
      const p1 = add(add(p0, [0, 1], u(BODY + 3)), d, u(3));
      s += line([p0, p1], STEEL.iron, u(2.2), 0.95) + line([p0, p1], STEEL.edge, u(0.9), 1);
    }
    const feet = add(add(t, [0, 1], u(BODY + 4)), d, u(3));
    s += `<ellipse cx="${f(feet[0])}" cy="${f(feet[1])}" rx="${f(u(7))}" ry="${f(u(2.2))}" fill="${STEEL.ironDark}" fill-opacity="0.85" stroke="${STEEL.stance}" stroke-width="${f(u(0.9))}" stroke-opacity="0.8"/>`;
    return s;
  };

  /**
   * The wrench (Agonizing Chop's interrupt): the lodged haft levered back
   * toward the Warrior, two jolt ticks at its bend, and board A's six-point
   * spark at the foe's hand where what it was doing broke. No crossed blades:
   * that is the parry, an attack cut short by Disarm. @param {Pt} t @param {Pt} c
   */
  const wrench = (t, c) => {
    const core = /** @type {Pt} */ ([t[0], t[1] - u(2)]);
    const h = hand(t, c);
    const d = dir(core, hand(c, t));
    const bend = add(core, rot(d, 0.5), u(11));
    const side = rot(d, Math.PI / 2);
    return (
      line([add(bend, side, u(2)), add(add(bend, side, u(6)), d, u(3))], STEEL.iron, u(2.6), 1) +
      line([add(bend, side, u(2)), add(add(bend, side, u(6)), d, u(3))], STEEL.edge, u(1.3), 1) +
      line([add(bend, side, -u(2)), add(add(bend, side, -u(6)), d, u(3))], STEEL.iron, u(2.6), 1) +
      line([add(bend, side, -u(2)), add(add(bend, side, -u(6)), d, u(3))], STEEL.edge, u(1.3), 1) +
      line([core, bend], STEEL.iron, u(1.4), 0.7) +
      star(h, u(6.5), STEEL.iron, 0.9, 6) +
      star(h, u(5.5), STEEL.spark, 1, 6) +
      star(h, u(2.4), STEEL.edge, 1, 4)
    );
  };

  /**
   * The laceration (Lacerating Chop's Bleeding): three short light-red nicks
   * across the chop's line on a fallen body, a bleed rather than a wound.
   * @param {Pt} t @param {Pt} c
   */
  const lacerate = (t, c) => {
    const at = add(t, [0, 1], u(6));
    const d = dir(shoulder(c), at);
    const side = rot(d, Math.PI / 2);
    let s = "";
    for (let i = -1; i <= 1; i++) {
      const m = add(at, d, u(4) * i);
      const p0 = add(m, side, -u(3.2));
      const p1 = add(m, side, u(3.2));
      s += line([p0, p1], STEEL.stain, u(2.2), 1) + line([p0, p1], AXE.nick, u(1.1), 1);
    }
    return s;
  };

  /**
   * The headsman's line: Decapitate's fixed critical, drawn on every hit
   * because the catalog makes it always critical. A level lit cut across the
   * neck, between the chest and the head, under a pale six-point flash at
   * its near end. `dead` runs it clean through the body both sides.
   * @param {Pt} t @param {Pt} c
   */
  const headsman = (t, c, dead = false) => {
    const neck = lerp(chest(t, c), head(t), 0.55);
    const d = dir(c, t);
    const near = add(neck, d, -u(dead ? 12 : 8));
    const far = add(neck, d, u(dead ? 22 : 6));
    return (
      line([near, far], STEEL.iron, u(3.6), 1) +
      line([near, far], STEEL.edge, u(1.6), 1) +
      line([near, far], STEEL.eliteGold, u(0.6), 0.9) +
      star(near, u(6), AXE.crit, 0.95, 6)
    );
  };

  /**
   * The weakened bystander (Decapitate's kill): an iron thread from the dead
   * foe out to a foe the kill weakened, ending in a dull notch at its weapon
   * hand; one per `targeted: false` hit, never a ring. @param {Pt} from @param {Pt} to @param {Pt} c
   */
  const bystander = (from, to, c) => {
    const h = hand(to, c);
    const p0 = add(from, dir(from, h), u(BODY));
    const side = rot(dir(p0, h), Math.PI / 2);
    return (
      line([p0, h], STEEL.iron, u(1.4), 0.75) +
      line(
        [add(h, side, -u(2.5)), add(h, dir(p0, h), u(2)), add(h, side, u(2.5))],
        STEEL.iron,
        u(1.8),
        1,
      ) +
      disc(h[0], h[1], u(1.6), AXE.dull, 1)
    );
  };

  /**
   * The drain (Decapitate's Energy, `casterLost`): three dim-blue motes
   * falling off the Warrior's hand to the floor, the price paid.
   * @param {Pt} c @param {Pt} t
   */
  const drain = (c, t) => {
    const h = hand(c, t);
    let s = "";
    for (let i = 0; i < 3; i++) {
      const p = add(add(h, [0, 1], u(4 + i * 5)), [1, 0], u((i - 1) * 2));
      s += disc(p[0], p[1], u(1.8 - i * 0.35), AXE.drain, 0.95 - i * 0.2);
    }
    return s + star(h, u(3.2), STEEL.energy, 0.6);
  };

  // ---- the renderer's cues, for context ---------------------------------------

  /** The renderer's Bleeding cue: one coral drop falling beside the body. @param {Pt} t */
  const bleedDrop = (t) => disc(t[0] + u(3), t[1] + u(BODY) + u(3), u(1.6), AXE.drop, 1);
  /** The renderer's Weakness cue: the weapon dull grey, a flake peeling off. @param {Pt} t @param {Pt} c */
  const weakWeapon = (t, c) => {
    const h = hand(t, c);
    return (
      disc(h[0], h[1], u(3), AXE.dull, 0.9) + disc(h[0] + u(2), h[1] + u(4), u(1), AXE.flake, 0.8)
    );
  };
  /** The renderer's Crippled cue: dust kicked up behind moving feet. @param {Pt} t @param {Pt} away */
  const crippleDust = (t, away) => {
    let s = "";
    for (let i = 0; i < 3; i++) {
      const p = add(add(t, [0, 1], u(BODY) * 0.8), away, -u(8 + i * 5));
      s += `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(u(2.5 + i))}" ry="${f(u(1.8 + i * 0.6))}" fill="${AXE.dust}" fill-opacity="${f(0.8 - i * 0.25)}"/>`;
    }
    return s;
  };

  return {
    ...V,
    AXE,
    shoulder,
    axe,
    chop,
    notch,
    opener,
    lodged,
    twist,
    rake,
    wrench,
    lacerate,
    headsman,
    bystander,
    drain,
    bleedDrop,
    weakWeapon,
    crippleDust,
  };
};
