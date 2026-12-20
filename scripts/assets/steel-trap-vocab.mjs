// The Steel trap vocabulary: Ranger slice of #5273, board I, the traps:
// Barbed Trap, Flame Trap, Dust Trap, Spike Trap, Viper's Nest, Tripwire,
// Smoke Trap, Snare, Piercing Trap and Healing Spring. It stacks on board H's
// `steel-venom-vocab.mjs` (and through it board G's wild kit, board F's band
// marks, board E's spark take, board C's rim rule, boards A to D's arrow,
// smear, strike and pin).
//
// What the ten add, and where it sits: THE RANGER LEAVES SOMETHING ON THE
// GROUND, AND IT GOES OFF LATER, AWAY FROM THE RANGER.
// - the LAID TRAP, one small flat shape per trap, lit from the north-west
//   with a short shadow to the south-east, still: the coil (Barbed), the pot
//   (Flame), the bag (Dust), the board (Spike, gold-rimmed, elite), the nest
//   (Viper's Nest), the wire (Tripwire), the bomb (Smoke, gold band, elite),
//   the noose (Snare), the bodkin (Piercing). Healing Spring is a pulse area
//   and lays the WELL, a ring of stones round water. The laid trap is drawn
//   for the Ranger's own team only (a `groundAura`); a foe sees nothing.
// - the GATHER, the cast: four bits of the trap drawn in to the Ranger's feet
//   over `progress`, gone under the body at the release.
// - the SPRING, one per trap, at the trap's centre (the message's `area`),
//   over the renderer's area flash: the snap (barbs thrown out), the flare
//   (board H's tongues and embers), the billow (grit), the spikes (gold
//   ring), the lash (three venom serpents), the twang (the wire whipping),
//   the smoke (a dark ring, gold ring), the cinch (the noose drawn), the bolt
//   (one bodkin driven up), and Healing Spring's WELLING at each pulse.
// - the MARKS on each body the spring took, keyed on the hit's own fields,
//   each in the colour of the renderer's cue it hands over to: the NICK
//   (`damage`), the JAW (`applied` crippled, the cue's dust), the BLEED
//   (`applied` bleeding, the cue's drop red), the FANGS (`applied` poison,
//   board H's venom), the LICK (`burned`, board H's tongue), the VEIL
//   (`applied` blind, the cue's smoke, a pale star in it for `applied`
//   dazed), the HEAVE (Spike Trap's `knocked`), the TRIP (Tripwire's
//   `knocked`), the SNUFF (`interrupted`) and the RISE (`healed`).
// No amount drives any of it: no condition length, damage, heal, count of
// foes or time left on a trap.

import { disc, f, line, poly } from "./skill-signature-study-lib.mjs";
import { steelVenomVocab } from "./steel-venom-vocab.mjs";

/** @typedef {[number, number]} Pt */

/**
 * @param {number} S px per game unit
 */
export const steelTrapVocab = (S) => {
  const V = steelVenomVocab(S);
  const { u, BODY, STEEL, ARROW, VENOM, rot, add, on, dir, unit } = V;
  const TAU = Math.PI * 2;
  const clamp = (/** @type {number} */ k) => Math.max(0, Math.min(1, k));

  /**
   * Board I's colours. The cue colours are the renderer's own
   * (body-conditions.ts): crippled's dust, bleeding's drop, blind's smoke and
   * its edge, dazed's spark. Fire and venom are board H's, never copied.
   */
  const TRAP = {
    wood: "#7a5a36",
    woodLit: "#a8845a",
    woodDark: "#3a2a18",
    clay: "#6a4030",
    clayLit: "#9a6444",
    rope: "#c8a874",
    ropeDark: "#5e4a2c",
    grit: "#a39478",
    gritLit: "#c4b698",
    gritDark: "#4a4234",
    bomb: "#2c2c36",
    bombLit: "#5a5a6a",
    twig: "#6e5432",
    dust: ARROW.dust,
    drop: ARROW.drop,
    smoke: "#14141f",
    smokeEdge: "#7d7d99",
    spark: STEEL.dazed,
    energy: STEEL.energy,
    water: "#9fe0d6",
    waterDeep: "#2e6e68",
    stone: "#9a958a",
    stoneDark: "#45413a",
    shadow: "#000000",
    gold: STEEL.eliteGold,
  };

  /** An ellipse. @param {Pt} p @param {number} rx @param {number} ry @param {string} fill */
  const ell = (p, rx, ry, fill, a = 1, extra = "") =>
    `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" fill-opacity="${f(a)}"${extra}/>`;
  /** A ring. @param {Pt} p @param {number} r @param {string} stroke @param {number} w */
  const ring = (p, r, stroke, w, a = 1, extra = "") =>
    `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(r)}" fill="none" stroke="${stroke}" stroke-width="${f(w)}" stroke-opacity="${f(a)}"${extra}/>`;
  /** The short south-east shadow every laid thing casts, `rx` u wide. @param {Pt} p @param {number} rx */
  const shadow = (p, rx, ry = rx * 0.7, a = 1) =>
    ell(add(p, [0.6, 0.8], u(1.4)), u(rx), u(ry), TRAP.shadow, 0.35 * a);
  /** An upright point standing `h` u off its foot `b`, `w` u wide, iron-edged, lit on its west face. @param {Pt} b @param {number} h */
  const point = (b, h, w = 1.6, a = 1, gold = false) => {
    const tip = add(b, [0, -1], u(h));
    const l = add(b, [1, 0], -u(w)),
      r = add(b, [1, 0], u(w));
    return (
      poly(
        [l, tip, r],
        STEEL.iron,
        a,
        `stroke="${STEEL.ironDark}" stroke-width="${f(u(0.6))}" stroke-linejoin="round" stroke-opacity="${f(a)}"`,
      ) +
      poly([add(b, [1, 0], -u(w * 0.75)), tip, b], gold ? TRAP.gold : STEEL.steel, a) +
      line([add(tip, [0, 1], u(h * 0.4)), tip], STEEL.edge, u(0.6), a)
    );
  };

  // ---- the laid traps: small, flat, lit, still ----------------------------------------

  /**
   * The coil: Barbed Trap. An iron ring r 6.5 u with eight barbs out, the
   * north-west arc lit. @param {Pt} p
   */
  const coil = (p, a = 1) => {
    let s = shadow(p, 7.5, 6, a) + ring(p, u(6.5), STEEL.ironDark, u(2.4), a);
    for (let i = 0; i < 8; i++) {
      const th = (i * TAU) / 8 + 0.2;
      const b = on(p, u(6.5), th);
      const o = unit(th);
      const side = rot(o, Math.PI / 2);
      s += poly([add(b, side, u(1.1)), add(b, o, u(3)), add(b, side, -u(1.1))], STEEL.iron, a);
      s += line([b, add(b, o, u(2.6))], STEEL.steel, u(0.6), a);
    }
    s += ring(p, u(6.5), STEEL.steel, u(1.1), a);
    s += `<path d="M ${f(on(p, u(6.5), Math.PI * 0.95)[0])} ${f(on(p, u(6.5), Math.PI * 0.95)[1])} A ${f(u(6.5))} ${f(u(6.5))} 0 0 1 ${f(on(p, u(6.5), Math.PI * 1.55)[0])} ${f(on(p, u(6.5), Math.PI * 1.55)[1])}" fill="none" stroke="${STEEL.edge}" stroke-width="${f(u(0.7))}" stroke-opacity="${f(a)}"/>`;
    return s;
  };

  /** The pot: Flame Trap. A clay pot r 5.5 u seen from above, its lid split by an ember cross. @param {Pt} p */
  const pot = (p, a = 1) =>
    shadow(p, 6.5, 5, a) +
    disc(p[0], p[1], u(5.8), TRAP.clay, a) +
    disc(p[0] - u(1.2), p[1] - u(1.2), u(3.6), TRAP.clayLit, a) +
    ring(p, u(5.8), TRAP.woodDark, u(0.8), a) +
    line([add(p, [1, 0], -u(2.8)), add(p, [1, 0], u(2.8))], VENOM.char, u(1.8), a) +
    line([add(p, [0, 1], -u(2.8)), add(p, [0, 1], u(2.8))], VENOM.char, u(1.8), a) +
    line([add(p, [1, 0], -u(2.4)), add(p, [1, 0], u(2.4))], VENOM.ember, u(0.9), a) +
    line([add(p, [0, 1], -u(2.4)), add(p, [0, 1], u(2.4))], VENOM.ember, u(0.9), a) +
    disc(p[0], p[1], u(0.9), VENOM.emberTip, a);

  /** The bag: Dust Trap. A lumpy grit sack, its neck tied north. @param {Pt} p */
  const bag = (p, a = 1) => {
    const lumps = /** @type {Array<[number, number, number]>} */ ([
      [-2.4, 1, 4],
      [2.4, 1.2, 3.8],
      [0, -1, 4.2],
    ]);
    let s = shadow(p, 7, 5, a);
    for (const [dx, dy, r] of lumps)
      s += disc(p[0] + u(dx), p[1] + u(dy), u(r + 0.6), TRAP.gritDark, a);
    for (const [dx, dy, r] of lumps) s += disc(p[0] + u(dx), p[1] + u(dy), u(r), TRAP.grit, a);
    s += disc(p[0] - u(1.4), p[1] - u(1.6), u(2.2), TRAP.gritLit, a);
    const neck = add(p, [0, -1], u(4.8));
    s += line([add(neck, [1, 0], -u(1.6)), add(neck, [1, 0], u(1.6))], TRAP.ropeDark, u(1.6), a);
    s += poly(
      [
        add(neck, [1, 0], -u(1.8)),
        add(neck, [0.4, -1], u(3)),
        add(neck, [-0.4, -1], u(3)),
        add(neck, [1, 0], u(1.8)),
      ],
      TRAP.grit,
      a,
    );
    return s;
  };

  /**
   * The board: Spike Trap, the elite. A plank 12 u square, gold-rimmed, a
   * three by three grid of short points standing on it. @param {Pt} p
   */
  const board = (p, a = 1) => {
    const h = u(6);
    const sq = /** @type {Pt[]} */ ([
      [p[0] - h, p[1] - h * 0.8],
      [p[0] + h, p[1] - h * 0.8],
      [p[0] + h, p[1] + h * 0.8],
      [p[0] - h, p[1] + h * 0.8],
    ]);
    let s = shadow(p, 7.5, 5.5, a) + poly(sq, TRAP.woodDark, a);
    s += poly(
      sq.map(
        ([x, y]) =>
          /** @type {Pt} */ ([
            x + (x < p[0] ? u(0.8) : -u(0.8)),
            y + (y < p[1] ? u(0.8) : -u(0.8)),
          ]),
      ),
      TRAP.wood,
      a,
    );
    s += line([...sq, sq[0]], TRAP.gold, u(0.8), a);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        s += point([p[0] + i * u(3.6), p[1] + j * u(3) + u(1)], 2.8, 0.9, a);
    return s;
  };

  /**
   * The nest: Viper's Nest. A ring of twigs r 7 u, a venom-green coil inside
   * it, the head at the middle: board H's venom on the ground. @param {Pt} p
   */
  const nest = (p, a = 1) => {
    let s = shadow(p, 8, 6, a);
    for (let i = 0; i < 11; i++) {
      const th = (i * TAU) / 11;
      const q = on(p, u(6.8), th);
      const tan = rot(unit(th), Math.PI / 2 + 0.3);
      s += line([add(q, tan, -u(2.6)), add(q, tan, u(2.6))], TRAP.woodDark, u(1.6), a);
      s += line(
        [add(q, tan, -u(2.2)), add(q, tan, u(2.2))],
        i % 3 === 0 ? TRAP.woodLit : TRAP.twig,
        u(0.9),
        a,
      );
    }
    /** @type {Pt[]} */
    const coilPts = [];
    for (let k = 0; k <= 26; k++) {
      const th = k * 0.42;
      coilPts.push(on(p, u(4.6 - k * 0.15), th));
    }
    s += line(coilPts, VENOM.venomDark, u(2.4), a);
    s += line(coilPts, VENOM.venom, u(1.4), a);
    s += disc(
      coilPts[coilPts.length - 1][0],
      coilPts[coilPts.length - 1][1],
      u(1.3),
      VENOM.venom,
      a,
    );
    return s;
  };

  /** The way Tripwire's wire runs on screen: a little off level, so it is never read as a bar. */
  const WIRE = unit(-0.32);
  /** A peg seen from above: a dark disc, a lit cap. @param {Pt} q */
  const peg = (q, a = 1) =>
    shadow(q, 2, 1.6, a) +
    disc(q[0], q[1], u(1.9), TRAP.woodDark, a) +
    disc(q[0] - u(0.4), q[1] - u(0.4), u(1.2), TRAP.woodLit, a);
  /** The wire: Tripwire. Two pegs 16 u apart and a taut steel line between them. @param {Pt} p */
  const wire = (p, a = 1) => {
    const l = add(p, WIRE, -u(8)),
      r = add(p, WIRE, u(8));
    return (
      line([add(l, [0.6, 0.8], u(1)), add(r, [0.6, 0.8], u(1))], TRAP.shadow, u(0.8), 0.35 * a) +
      peg(l, a) +
      peg(r, a) +
      line([l, r], STEEL.ironDark, u(1.1), a) +
      line([l, r], STEEL.edge, u(0.5), a)
    );
  };

  /**
   * The bomb: Smoke Trap, the elite. A dark clay ball r 5 u under a gold
   * band, a short fuse off it, unlit: nothing on it moves. @param {Pt} p
   */
  const bomb = (p, a = 1) => {
    const fuseAt = on(p, u(5), -Math.PI / 4);
    return (
      shadow(p, 6, 4.6, a) +
      disc(p[0], p[1], u(5.2), TRAP.bomb, a) +
      disc(p[0] - u(1.5), p[1] - u(1.5), u(2.2), TRAP.bombLit, a) +
      ring(p, u(3.6), TRAP.gold, u(0.8), a) +
      line(
        [fuseAt, add(fuseAt, unit(-1.1), u(3.2)), add(fuseAt, unit(-0.4), u(4.6))],
        TRAP.ropeDark,
        u(1),
        a,
      )
    );
  };

  /** The noose: Snare. A rope loop r 5.5 u and its tail to a peg. @param {Pt} p */
  const noose = (p, a = 1) => {
    const knot = on(p, u(5.5), 0.3);
    const pg = add(knot, unit(0.3), u(6));
    return (
      shadow(p, 6.5, 5, a) +
      ring(p, u(5.5), TRAP.ropeDark, u(2.4), a) +
      ring(p, u(5.5), TRAP.rope, u(1.3), a) +
      line([knot, pg], TRAP.ropeDark, u(2.2), a) +
      line([knot, pg], TRAP.rope, u(1.1), a) +
      disc(knot[0], knot[1], u(1.5), TRAP.rope, a) +
      peg(pg, a)
    );
  };

  /** The bodkin: Piercing Trap. One long steel point standing 8 u on an iron plate r 4.5 u. @param {Pt} p */
  const bodkin = (p, a = 1) =>
    shadow(p, 5.5, 4, a) +
    ell(p, u(4.6), u(3.4), STEEL.ironDark, a) +
    ell(add(p, [-1, -1], u(0.5)), u(3.6), u(2.5), STEEL.iron, a) +
    point(add(p, [0, 1], u(0.8)), 8, 2, a);

  /** Where the well's stones sit: outside the 22 u icon a pulse area keeps at its centre. */
  const WELL_R = 15;
  /**
   * The well: Healing Spring. A ring of water r 12 to 15 u and ten stones on
   * it, round the renderer's icon, which a pulse area keeps at its centre.
   * @param {Pt} p
   */
  const well = (p, a = 1) => {
    let s = ring(add(p, [0.6, 0.8], u(1.4)), u(WELL_R), TRAP.shadow, u(4), 0.3 * a);
    s += ring(p, u(WELL_R - 1.5), TRAP.waterDeep, u(4), a);
    s += ring(p, u(WELL_R - 2), TRAP.water, u(1.6), a * 0.85);
    for (let i = 0; i < 10; i++) {
      const q = on(p, u(WELL_R), (i * TAU) / 10 + 0.3);
      s +=
        disc(q[0], q[1], u(2.2), TRAP.stoneDark, a) +
        disc(q[0] - u(0.4), q[1] - u(0.5), u(1.5), TRAP.stone, a);
    }
    return s;
  };

  /** Each skill's laid thing. @type {Record<string, (p: Pt, a?: number) => string>} */
  const LAID = {
    "barbed-trap": coil,
    "flame-trap": pot,
    "dust-trap": bag,
    "spike-trap": board,
    "vipers-nest": nest,
    tripwire: wire,
    "smoke-trap": bomb,
    snare: noose,
    "piercing-trap": bodkin,
    "healing-spring": well,
  };
  /** The laid thing for `id`, at `p`. @param {string} id @param {Pt} p */
  const laid = (id, p, a = 1) => LAID[id]?.(p, a) ?? "";

  // ---- the gather: the cast --------------------------------------------------------

  /** One bit of each trap, drawn in by the gather. @type {Record<string, (p: Pt, d: Pt, a: number) => string>} */
  const BIT = {
    "barbed-trap": (p, d, a) =>
      poly(
        [add(p, rot(d, 1.6), u(1.3)), add(p, d, -u(2.8)), add(p, rot(d, 1.6), -u(1.3))],
        STEEL.steel,
        a,
      ),
    "flame-trap": (p, _d, a) => V.ember(p, 1.3, a),
    "dust-trap": (p, _d, a) =>
      disc(p[0], p[1], u(2), TRAP.gritDark, a) + disc(p[0], p[1], u(1.4), TRAP.grit, a),
    "spike-trap": (p, _d, a) => point(add(p, [0, 1], u(1.2)), 3, 1, a),
    "vipers-nest": (p, d, a) => V.drop(p, rot(d, Math.PI), 2.4, 1.1, a),
    tripwire: (p, _d, a) => peg(p, a),
    "smoke-trap": (p, _d, a) =>
      disc(p[0], p[1], u(1.8), TRAP.bomb, a) + disc(p[0], p[1], u(0.8), TRAP.gold, a),
    snare: (p, _d, a) => ring(p, u(1.6), TRAP.rope, u(0.9), a),
    "piercing-trap": (p, _d, a) => point(add(p, [0, 1], u(1.6)), 4, 1.1, a),
    "healing-spring": (p, _d, a) =>
      disc(p[0], p[1], u(1.7), TRAP.stoneDark, a) + disc(p[0], p[1], u(1.1), TRAP.water, a),
  };

  /**
   * The gather: a trap's cast. Four bits of it drawn in from r+14 to the
   * body's rim at the four diagonals over `progress` `k`, where they go
   * under the body: the trap lies at the caster's feet, under it. The
   * release fades them in 0.15 s; stopped draws nothing.
   * @param {string} id @param {Pt} c the feet
   */
  const gather = (id, c, k = 0.6, a = 1) => {
    const bit = BIT[id];
    if (bit === undefined) return "";
    let s = "";
    for (let i = 0; i < 4; i++) {
      const th = Math.PI / 4 + (i * Math.PI) / 2;
      const d = unit(th);
      const p = on(c, u(BODY + 14 - 13 * clamp(k)), th);
      s += disc(p[0] + u(0.8), p[1] + u(1.1), u(3.2), TRAP.shadow, 0.3 * a);
      s += `<g transform="translate(${f(p[0])} ${f(p[1])}) scale(1.6) translate(${f(-p[0])} ${f(-p[1])})">${bit(p, d, a * (0.6 + 0.4 * clamp(k)))}</g>`;
    }
    return s;
  };

  // ---- the springs: at the trap's centre, over the area flash -------------------------

  /** A soft cloud of four discs, `r` u, edged dark. @param {Pt} p @param {number} r @param {string} fill @param {string} dark */
  const cloud = (p, r, fill, dark, a = 1) => {
    const parts = /** @type {Array<[number, number, number]>} */ ([
      [-0.75, 0.2, 0.7],
      [0.75, 0.25, 0.65],
      [0, -0.3, 1],
      [0, 0.45, 0.6],
    ]);
    let s = "";
    for (const [dx, dy, k] of parts)
      s += disc(p[0] + u(r * dx), p[1] + u(r * dy), u(r * k + 0.6), dark, a * 0.9);
    for (const [dx, dy, k] of parts)
      s += disc(p[0] + u(r * dx), p[1] + u(r * dy), u(r * k), fill, a);
    return s;
  };

  /**
   * The snap: Barbed Trap's spring. The coil breaks open; its eight barbs
   * are thrown out flat along the ground, 7 to 17 u, with four bleeding
   * flecks; `k` 0..1 of 400 ms. Ground. @param {Pt} p
   */
  const snap = (p, k = 0.5, a = 1) => {
    const fade = a * (1 - 0.5 * k);
    let s = ring(p, u(4 + 3 * k), STEEL.iron, u(1.4), fade * 0.8);
    for (let i = 0; i < 8; i++) {
      const th = (i * TAU) / 8 + 0.2 + 0.25 * k;
      const o = unit(th);
      const b = on(p, u(7 + 10 * k), th);
      const side = rot(o, Math.PI / 2);
      s += line([add(b, o, -u(3.5)), b], STEEL.steel, u(0.7), fade * 0.6);
      s += poly([add(b, side, u(1.2)), add(b, o, u(3)), add(b, side, -u(1.2))], STEEL.steel, fade);
    }
    for (let i = 0; i < 4; i++) {
      const q = on(p, u(4 + 7 * k), (i * TAU) / 4 + 0.7);
      s += disc(q[0], q[1], u(1.1), TRAP.drop, fade);
    }
    return s;
  };

  /**
   * The flare: Flame Trap's spring and each later pulse, the same strike.
   * Board H's tongue three times off the pot, 9 to 15 u up, and six of its
   * embers rising to 19 u; `k` 0..1 of 450 ms. Air.
   * @param {Pt} p
   */
  const flare = (p, k = 0.5, a = 1) => {
    const h = 9 + 6 * Math.sin(Math.PI * clamp(k));
    const fade = a * (1 - 0.4 * k);
    let s = disc(p[0], p[1], u(7), VENOM.ember, 0.25 * fade);
    s += V.tongue(add(p, [1, 0], -u(3)), unit(-Math.PI / 2 - 0.25), h * 0.75, 2.2, fade);
    s += V.tongue(add(p, [1, 0], u(3)), unit(-Math.PI / 2 + 0.25), h * 0.75, 2.2, fade);
    s += V.tongue(p, [0, -1], h, 2.8, fade);
    for (let i = 0; i < 6; i++) {
      const q = add(add(p, [1, 0], u((i - 2.5) * 2.6)), [0, -1], u(6 + 10 * k + (i % 2) * 3));
      s += V.ember(q, 1.1, fade * (1 - 0.4 * k));
    }
    return s;
  };

  /**
   * The billow: Dust Trap's spring and each later pulse. Eight grit clouds
   * rolling out low from the bag to `0.45 R`, flattening; `k` 0..1 of
   * 500 ms. Ground: the bodies stay on top. @param {Pt} p @param {number} R the area, px
   */
  const billow = (p, R, k = 0.5, a = 1) => {
    const fade = a * (1 - 0.55 * k);
    let s = cloud(p, 4.5, TRAP.gritLit, TRAP.gritDark, fade);
    for (let i = 0; i < 8; i++) {
      const q = on(p, u(6) + (R * 0.45 - u(6)) * clamp(k), (i * TAU) / 8 + 0.4);
      s += cloud([q[0], q[1] * 1], 2.6 + 1.6 * k, TRAP.grit, TRAP.gritDark, fade * 0.85);
    }
    return s;
  };

  /**
   * The spikes: Spike Trap's spring and its later pulse, the same strike.
   * Seven steel points thrust up off the board, 9 to 15 u, round the
   * elite's gold ring; `k` 0..1 of 350 ms. Air. @param {Pt} p
   */
  const spikes = (p, k = 0.5, a = 1) => {
    const up = k < 0.25 ? clamp(k) / 0.25 : 1 - (0.3 * (clamp(k) - 0.25)) / 0.75;
    const fade = a * (1 - 0.3 * k);
    let s = ring(p, u(8), TRAP.gold, u(0.9), 0.9 * fade);
    const spots = /** @type {Array<[number, number, number]>} */ ([
      [-7, 1, 9],
      [-3.5, -2.5, 12],
      [0, 2, 15],
      [3.5, -2.5, 12.5],
      [7, 1, 9.5],
      [-3, 5, 10],
      [3.5, 5.5, 10.5],
    ]);
    for (const [dx, dy, h] of spots)
      s += point([p[0] + u(dx), p[1] + u(dy)], h * Math.max(0.2, up), 2.1, fade);
    return s;
  };

  /** A serpent's S-curve from `p` along `d`, `len` u, venom green, its head a drop. @param {Pt} p @param {Pt} d */
  const serpentLine = (p, d, len, a = 1) => {
    const side = rot(d, Math.PI / 2);
    /** @type {Pt[]} */
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      pts.push(add(add(p, d, u(len * t)), side, u(2.4 * Math.sin(t * TAU * 1.1) * (1 - 0.4 * t))));
    }
    const head = pts[pts.length - 1];
    return (
      line(pts, VENOM.venomDark, u(2.6), a) +
      line(pts, VENOM.venom, u(1.5), a) +
      V.drop(head, d, 2.2, 1.5, a) +
      disc(head[0], head[1], u(0.5), VENOM.char, a)
    );
  };
  /**
   * The lash: Viper's Nest's spring. Three venom serpents strike out of the
   * nest along the ground, 6 to 24 u, a third of a turn apart; `k` 0..1 of
   * 450 ms. Ground. @param {Pt} p
   */
  const lash = (p, k = 0.5, a = 1) => {
    const fade = a * (1 - 0.45 * k);
    let s = disc(p[0], p[1], u(4), VENOM.venomDark, 0.6 * fade);
    for (let i = 0; i < 3; i++)
      s += serpentLine(p, unit(-Math.PI / 2 + 0.5 + (i * TAU) / 3), 6 + 18 * clamp(k), fade);
    return s;
  };

  /**
   * The twang: Tripwire's spring. The wire parts at its middle and each half
   * whips back to its peg, curling; two steel flicks off the break; `k`
   * 0..1 of 300 ms. Ground. @param {Pt} p
   */
  const twang = (p, k = 0.5, a = 1) => {
    const fade = a * (1 - 0.4 * k);
    const l = add(p, WIRE, -u(8)),
      r = add(p, WIRE, u(8));
    const side = rot(WIRE, Math.PI / 2);
    const reach = 8 * (1 - 0.45 * clamp(k));
    let s = peg(l, a) + peg(r, a);
    for (const [end, sg] of /** @type {Array<[Pt, number]>} */ ([
      [l, 1],
      [r, -1],
    ])) {
      const tip = add(add(end, WIRE, sg * u(reach)), side, -u(7 * k));
      const mid = add(add(end, WIRE, sg * u(reach * 0.6)), side, u(4 * k));
      const d = `M ${f(end[0])} ${f(end[1])} Q ${f(mid[0])} ${f(mid[1])} ${f(tip[0])} ${f(tip[1])}`;
      s += `<path d="${d}" fill="none" stroke="${STEEL.ironDark}" stroke-width="${f(u(1.8))}" stroke-linecap="round" stroke-opacity="${f(fade)}"/>`;
      s += `<path d="${d}" fill="none" stroke="${STEEL.edge}" stroke-width="${f(u(0.9))}" stroke-linecap="round" stroke-opacity="${f(fade)}"/>`;
      s += V.star(tip, u(2.2), STEEL.spark, fade);
    }
    for (const sg of [-1, 1]) {
      const q = add(add(p, side, -u(3 + 6 * k)), WIRE, sg * u(2.5));
      s += line([add(q, side, u(3)), q], STEEL.edge, u(0.8), fade);
    }
    return s;
  };

  /**
   * The smoke: Smoke Trap's spring, the widest of the ten. A ring of dark
   * clouds in the renderer's blind smoke, edged in its blind edge, rolling
   * out low to `0.5 R`, round the elite's gold ring; `k` 0..1 of 500 ms.
   * Ground: the bodies in it stay on top. @param {Pt} p @param {number} R
   */
  const smoke = (p, R, k = 0.5, a = 1) => {
    const fade = a * (1 - 0.5 * k);
    let s = ring(p, u(7), TRAP.gold, u(0.9), 0.9 * fade);
    s += cloud(p, 5, TRAP.smoke, TRAP.smokeEdge, fade * 0.95);
    for (let i = 0; i < 10; i++) {
      const q = on(p, u(8) + (R * 0.5 - u(8)) * clamp(k), (i * TAU) / 10);
      s += cloud(q, 3 + 2 * k, TRAP.smoke, TRAP.smokeEdge, fade * 0.8);
    }
    return s;
  };

  /**
   * The cinch: Snare's spring. The noose drawn tight, r 6 to 2 u, the rope
   * pulled taut to its peg with four lash ticks; `k` 0..1 of 300 ms. Ground.
   * @param {Pt} p
   */
  const cinch = (p, k = 0.5, a = 1) => {
    const r = u(6 - 4 * clamp(k));
    const fade = a * (1 - 0.3 * k);
    const knot = on(p, r, 0.3);
    const pg = add(on(p, u(5.5), 0.3), unit(0.3), u(6));
    let s =
      peg(pg, a) + ring(p, r, TRAP.ropeDark, u(2.4), fade) + ring(p, r, TRAP.rope, u(1.3), fade);
    s += line([knot, pg], TRAP.ropeDark, u(2.2), fade) + line([knot, pg], TRAP.rope, u(1.1), fade);
    for (let i = 0; i < 4; i++) {
      const th = (i * TAU) / 4 + 0.9;
      s += line([on(p, r + u(2), th), on(p, r + u(5), th)], TRAP.rope, u(0.8), fade * 0.8);
    }
    return s;
  };

  /**
   * The bolt: Piercing Trap's spring. The one bodkin driven up off its
   * plate, its tip to 16.8 u, a spark at its tip and two shards thrown off to about 20 u;
   * `k` 0..1 of 300 ms. Air. @param {Pt} p
   */
  const bolt = (p, k = 0.5, a = 1) => {
    const h = 8 + 8 * Math.sin((Math.PI / 2) * Math.min(1, clamp(k) * 1.6));
    const fade = a * (1 - 0.3 * k);
    const tip = add(p, [0, -1], u(h + 0.8));
    return (
      ell(p, u(4.6), u(3.4), STEEL.ironDark, fade) +
      point(add(p, [0, 1], u(0.8)), h, 2.2, fade) +
      V.star(tip, u(3.4), STEEL.spark, fade) +
      line([add(tip, unit(-2.4), u(2)), add(tip, unit(-2.4), u(5))], STEEL.edge, u(0.7), fade) +
      line([add(tip, unit(-0.7), u(2)), add(tip, unit(-0.7), u(5))], STEEL.edge, u(0.7), fade)
    );
  };

  /**
   * The welling: Healing Spring at each pulse, on its schedule. Water rising
   * off the well, a dome of six drops 3 to 8 u up, and one ripple ring
   * running out to the area's edge; `k` 0..1 of 600 ms. Ground and air.
   * @param {Pt} p @param {number} R the area, px
   */
  const welling = (p, R, k = 0.5, a = 1) => {
    const fade = a * (1 - 0.6 * k);
    const r0 = u(WELL_R);
    let s = ring(p, r0 + (R - r0) * clamp(k), TRAP.water, u(1.2), fade * 0.85);
    s += ring(p, r0 + (R - r0) * 0.6 * clamp(k), TRAP.water, u(0.7), fade * 0.5);
    s += ring(p, u(WELL_R - 1.5), TRAP.water, u(3), 0.6 * fade);
    for (let i = 0; i < 6; i++) {
      const th = (i * TAU) / 6 + 0.55;
      const q = add(on(p, u(WELL_R - 1.5), th), [0, -1], u(2 + 4 * Math.sin(Math.PI * clamp(k))));
      s +=
        disc(q[0], q[1], u(1.3), TRAP.waterDeep, fade) +
        disc(q[0], q[1], u(0.85), TRAP.water, fade);
    }
    return s;
  };

  /** Each skill's spring, at the centre of `area`. @type {Record<string, (p: Pt, R: number, k?: number, a?: number) => string>} */
  const SPRING = {
    "barbed-trap": (p, _R, k, a) => snap(p, k, a),
    "flame-trap": (p, _R, k, a) => flare(p, k, a),
    "dust-trap": (p, R, k, a) => billow(p, R, k, a),
    "spike-trap": (p, _R, k, a) => spikes(p, k, a),
    "vipers-nest": (p, _R, k, a) => lash(p, k, a),
    tripwire: (p, _R, k, a) => twang(p, k, a),
    "smoke-trap": (p, R, k, a) => smoke(p, R, k, a),
    snare: (p, _R, k, a) => cinch(p, k, a),
    "piercing-trap": (p, _R, k, a) => bolt(p, k, a),
    "healing-spring": (p, R, k, a) => welling(p, R, k, a),
  };
  /** The spring for `id`. @param {string} id @param {Pt} p @param {number} R */
  const spring = (id, p, R, k = 0.5, a = 1) => SPRING[id]?.(p, R, k, a) ?? "";

  // ---- the marks on each body the spring took ---------------------------------------

  /** The body's rim point facing the trap, a little low: where the ground bit it. @param {Pt} t @param {Pt} c */
  const bitten = (t, c) => add(add(t, dir(t, c), u(BODY - 1)), [0, 1], u(3));
  /** The legs: the body's south rim, where its disc meets the ground. @param {Pt} t */
  const legs = (t) => /** @type {Pt} */ ([t[0], t[1] + u(BODY)]);

  /**
   * The nick: `damage`. A steel chevron on the rim facing the trap, pointing
   * up out of the ground, iron-edged, and a spark; one whatever the count.
   * 400 ms. @param {Pt} t @param {Pt} c the trap
   */
  const nick = (t, c, a = 1) => {
    const b = bitten(t, c);
    const pts = /** @type {Pt[]} */ ([
      add(b, [-1, 0.7], u(3.6)),
      add(b, [0, -1], u(2.4)),
      add(b, [1, 0.7], u(3.6)),
    ]);
    return (
      line(pts, STEEL.ironDark, u(2.6), a) +
      line(pts, STEEL.edge, u(1.3), a) +
      V.star(add(b, [0, -1], u(3.4)), u(2.8), STEEL.spark, a * 0.95)
    );
  };

  /**
   * The jaw: `applied` crippled. Two steel jaws closing on the body's south
   * rim like a clamp, iron-edged, and two puffs of the crippled cue's dust
   * on the ground beside them, the colour it hands over to. 500 ms.
   * @param {Pt} t
   */
  const jaw = (t, a = 1) => {
    const l = legs(t);
    let s = disc(l[0] - u(8.5), l[1] + u(1.6), u(2.4), TRAP.dust, 0.8 * a);
    s += disc(l[0] + u(8.5), l[1] + u(1.8), u(2.1), TRAP.dust, 0.7 * a);
    for (const sg of [-1, 1]) {
      const pts = /** @type {Pt[]} */ ([
        add(add(l, [1, 0], sg * u(6)), [0, -1], u(3)),
        add(add(l, [1, 0], sg * u(4.2)), [0, 1], u(1.4)),
        add(add(l, [1, 0], sg * u(1)), [0, 1], u(2)),
      ]);
      s += line(pts, STEEL.ironDark, u(2.8), a) + line(pts, STEEL.steel, u(1.4), a);
      for (const q of [pts[0], pts[1]]) s += disc(q[0], q[1] - u(0.2), u(0.6), STEEL.edge, a);
    }
    return s;
  };

  /** The bleed: `applied` bleeding. Two drops in the cue's red falling off the jaw onto the ground. 500 ms. @param {Pt} t */
  const bleed = (t, a = 1) => {
    const l = legs(t);
    let s = "";
    for (const [dx, dy, r] of /** @type {Array<[number, number, number]>} */ ([
      [3.4, 5.6, 1.5],
      [-3, 6.6, 1.3],
    ])) {
      const q = /** @type {Pt} */ ([l[0] + u(dx), l[1] + u(dy)]);
      s += disc(q[0], q[1], u(r + 0.6), "#3a0e0c", a * 0.8);
      s += poly(
        [add(q, [0, -1], u(r * 2.4)), add(q, [1, 0], u(r)), add(q, [1, 0], -u(r))],
        TRAP.drop,
        a,
      );
      s += disc(q[0], q[1], u(r), TRAP.drop, a);
    }
    return s;
  };

  /**
   * The fangs: `applied` poison. Two punctures on the body's south rim and
   * two of board H's venom drops rising off them up the body, the poison
   * come up out of the ground. 500 ms. @param {Pt} t
   */
  const fangs = (t, k = 0.5, a = 1) => {
    const l = legs(t);
    let s = "";
    for (const sg of [-1, 1]) {
      const p = add(add(l, [1, 0], sg * u(3)), [0, -1], u(1));
      s += disc(p[0], p[1], u(1.9), VENOM.venomDark, a) + disc(p[0], p[1], u(1), VENOM.char, a);
      s += V.drop(add(p, [0, -1], u(4 + 3 * k)), [0, -1], 2.8, 1.6, a * (1 - 0.25 * k));
    }
    return s;
  };

  /** The lick: `burned`. Two of board H's tongues off the legs and an ember. 450 ms. @param {Pt} t */
  const lick = (t, k = 0.5, a = 1) => {
    const l = legs(t);
    const h = 5 + 3 * Math.sin(Math.PI * clamp(k));
    return (
      V.tongue(add(l, [1, 0], -u(3)), [0, -1], h, 1.8, a) +
      V.tongue(add(l, [1, 0], u(2.6)), [0, -1], h * 0.8, 1.6, a) +
      V.ember(add(l, [0.2, -1], u(h + 1)), 1, a)
    );
  };

  /**
   * The veil: `applied` blind. A band of the renderer's blind smoke drawn
   * across the head, edged in the cue's own edge; with `dazed` a pale spark
   * at its end, never the cue's circling pair. 500 ms. @param {Pt} t
   */
  const veil = (t, dazed = false, a = 1) => {
    const h = add(V.head(t), [0, 1], u(2));
    const pts = /** @type {Pt[]} */ ([
      [h[0] - u(8.5), h[1] + u(1)],
      [h[0], h[1] - u(0.5)],
      [h[0] + u(8.5), h[1] + u(1)],
    ]);
    let s = line(pts, TRAP.smokeEdge, u(4.6), 0.9 * a) + line(pts, TRAP.smoke, u(3.2), 0.95 * a);
    if (dazed) s += V.star([h[0] + u(9.5), h[1] + u(0.5)], u(2.8), TRAP.spark, a);
    return s;
  };

  /**
   * The heave: Spike Trap's `knocked`. Three points standing up under the
   * renderer's lying body along its south edge, as the board threw it.
   * 400 ms. @param {Pt} t the body's centre
   */
  const heave = (t, a = 1) => {
    let s = "";
    for (const dx of [-7, 0, 7])
      s += point([t[0] + u(dx), t[1] + u(12.5)], dx === 0 ? 6 : 4.5, 1.3, a);
    return s;
  };

  /**
   * The trip: Tripwire's `knocked`. The wire taut across the shins of the
   * renderer's lying body, at the wire's own slant, two flicks off it.
   * 400 ms. @param {Pt} t the body's centre
   */
  const trip = (t, a = 1) => {
    const m = add(t, [0, 1], u(7));
    const l = add(m, WIRE, -u(17)),
      r = add(m, WIRE, u(17));
    return (
      line([l, r], STEEL.ironDark, u(1.4), a) +
      line([l, r], STEEL.edge, u(0.7), a) +
      line([add(l, [0, -1], u(1)), add(l, [-0.4, -1], u(4))], STEEL.edge, u(0.6), a) +
      line([add(r, [0, -1], u(1)), add(r, [0.4, -1], u(4))], STEEL.edge, u(0.6), a)
    );
  };

  /**
   * The snuff: `interrupted`. At the foe's near hand, the hand that cast, a
   * small Energy-blue spark half put out under a cap of the blind smoke.
   * Not board B's steel pin, not board H's grey-green puff. 400 ms.
   * @param {Pt} t @param {Pt} c the trap
   */
  const snuff = (t, c, a = 1) => {
    const h = add(V.nearHand(t, c), [0, 1], u(1));
    const cap = add(h, [0, -1], u(2.2));
    return (
      V.star(h, u(5), TRAP.energy, 0.9 * a) +
      disc(h[0], h[1], u(1.2), STEEL.edge, a) +
      ell(
        cap,
        u(4.6),
        u(2.4),
        TRAP.smoke,
        0.95 * a,
        ` stroke="${TRAP.smokeEdge}" stroke-width="${f(u(0.8))}" stroke-opacity="${f(a)}"`,
      )
    );
  };
  /**
   * The rise: `healed`. A pale water ring at the body's feet and three drops
   * rising up its south side, under its top; never the amount. 600 ms.
   * @param {Pt} t
   */
  const rise = (t, k = 0.5, a = 1) => {
    const l = add(legs(t), [0, 1], u(2));
    let s = `<ellipse cx="${f(l[0])}" cy="${f(l[1])}" rx="${f(u(7 + 3 * k))}" ry="${f(u(2.6 + k))}" fill="none" stroke="${TRAP.water}" stroke-width="${f(u(1))}" stroke-opacity="${f(0.9 * a * (1 - 0.4 * k))}"/>`;
    for (const [dx, dy] of /** @type {Array<[number, number]>} */ ([
      [-5, 2],
      [0, 5],
      [5, 3],
    ])) {
      const q = [l[0] + u(dx), l[1] - u(dy + 6 * k)];
      s += disc(q[0], q[1], u(1.3), TRAP.waterDeep, a) + disc(q[0], q[1], u(0.85), TRAP.water, a);
    }
    return s;
  };

  /**
   * Every mark one hit earns, from its fields alone, in draw order. `hit` is
   * the study's stand-in for `ImpactHit`: `damage` > 0, `applied`, `burned`,
   * `knocked`, `interrupted`, `healed` > 0. Which knockdown is the trap's:
   * Spike Trap heaves, Tripwire trips.
   * @param {string} id @param {Pt} t @param {Pt} c the trap
   * @param {{ damage?: number, applied?: string[], burned?: boolean, knocked?: boolean, interrupted?: boolean, healed?: number }} hit
   */
  const marks = (id, t, c, hit, k = 0.5) => {
    const ap = hit.applied ?? [];
    let s = "";
    if (hit.knocked) s += id === "tripwire" ? trip(t) : heave(t);
    if ((hit.damage ?? 0) > 0 && !hit.knocked) s += nick(t, c);
    if (ap.includes("crippled")) s += jaw(t);
    if (ap.includes("bleeding")) s += bleed(t);
    if (ap.includes("poison")) s += fangs(t, k);
    if (hit.burned) s += lick(t, k);
    if (ap.includes("blind")) s += veil(t, ap.includes("dazed"));
    if (hit.interrupted) s += snuff(t, c);
    if ((hit.healed ?? 0) > 0) s += rise(t, k);
    return s;
  };

  return {
    ...V,
    TRAP,
    TAU,
    WIRE,
    WELL_R,
    ell,
    ring,
    shadow,
    point,
    coil,
    pot,
    bag,
    board,
    nest,
    wire,
    bomb,
    noose,
    bodkin,
    well,
    peg,
    LAID,
    laid,
    gather,
    cloud,
    snap,
    flare,
    billow,
    spikes,
    lash,
    twang,
    smoke,
    cinch,
    bolt,
    welling,
    SPRING,
    spring,
    nick,
    jaw,
    bleed,
    fangs,
    lick,
    veil,
    heave,
    trip,
    snuff,
    rise,
    marks,
  };
};
