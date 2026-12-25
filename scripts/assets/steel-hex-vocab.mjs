// Steel hex vocabulary for the Deadly Arts board G study (#5965, epic
// #5273): the eleven Assassin hexes that do not step on cast. Stacks on
// the crit-ward vocabulary (E: the hone, its place, the seep and the
// halo) and borrows the palm from the thrown vocabulary (F). Nothing is
// copied: what G draws is new, what it draws on is theirs.
//
// The one shape is the scar: the seep's charcoal, shorter, laid along the
// foe's lower rim in fixed slots that run left from the seep's own place
// (slot 0 is Seeping Wound's, E's; G takes 1 to 4). Each hex is the scar
// with one tip, the thing it does:
//   shroud-of-silence   the seal, a bar across the leading end
//   expose-defenses     the scar parted, a gap at its middle
//   enduring-toxin      the drip tail, beads trailing; stretched while moving
//   mark-of-death       the cross-cut through its middle
//   siphon-speed        drawn thin, a grey streak pulled off its tail;
//                       her haste at her own left shoulder
//   assassins-promise   the hook, the leading end turned in on the body
//   shameful-fear       two ticks running off its tail; lit while moving
//   mark-of-insecurity  frayed, the scar in three dashes
//   augury-of-death     the point, steel at the leading end aimed at the body
//   siphon-strength     the edge turned, lit steel along its inner side
//   scorpion-wire       the wire, a thin line run off the cut's middle
//                       to a barb
// The elites (Shroud, Promise, Insecurity, Siphon Strength) carry E's
// hairline. Palette: E's charcoal and iron, with a thin rim of the motion
// grey round every charcoal piece so a cut holds on the hall and the grass
// (A's shadow rim, quieter), steel for the two blades and the turned edge,
// the motion grey for the stolen speed, nothing violet: the halo is the
// renderer's.
import { disc, line } from "./skill-signature-study-lib.mjs";
import { steelCritWardVocab } from "./steel-crit-ward-vocab.mjs";
import { steelThrownVocab } from "./steel-thrown-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {typeof DEADLY_HEXES[number]} HexId */

/** The eleven, in catalog order: a body's scars sit in this order. */
export const DEADLY_HEXES = /** @type {const} */ ([
  "shroud-of-silence",
  "expose-defenses",
  "enduring-toxin",
  "mark-of-death",
  "siphon-speed",
  "assassins-promise",
  "shameful-fear",
  "mark-of-insecurity",
  "augury-of-death",
  "siphon-strength",
  "scorpion-wire",
]);
/** The elites among them: the hairline. */
export const ELITE_HEXES = new Set([
  "shroud-of-silence",
  "assassins-promise",
  "mark-of-insecurity",
  "siphon-strength",
]);
/** How many scars a body shows: slots 1 to 4; a fifth hex is worn and not drawn. */
export const SCARS_MOST = 4;

/**
 * Which of G's hexes a body wears, in slot order, from the frame's `worn`
 * (every status id on the body): each art finds its own slot the same way,
 * so eleven arts agree with no neighbour named. @param {readonly string[]} worn
 */
export const scarsOf = (worn) =>
  DEADLY_HEXES.filter((id) => worn.includes(id)).slice(0, SCARS_MOST);

/**
 * @param {number} S px per unit
 */
export function steelHexVocab(S) {
  const W = steelCritWardVocab(S);
  const T = steelThrownVocab(S);
  const { u, BODY, STEEL, SHADOW, rot, add, HONE_OUT } = W;

  // ---- numbers ------------------------------------------------------------------------------

  /** Slot 1 sits straight under the body; each further slot this much further round to the left, rad. */
  const SCAR_AT = Math.PI / 2;
  const SCAR_STEP = 0.45;
  /** The scar's length, u: a cut, shorter than the hone's 7.5, so four fit the lower left quarter 2.4 u apart. */
  const SCAR_LEN = 6;
  /** The charcoal's width and the iron line on it, u: the seep's. */
  const CHAR_W = 2.9;
  const IRON_W = 0.6;
  /**
   * The rim round every charcoal piece: the motion grey, 0.5 u, 0.9 alpha.
   * The charcoal is 1.3 against the hall and the grass and the iron line
   * 1.05 against the charcoal, so on the two dark floors a cut without it
   * is a halo and nothing else; the rim is 4.5 against both floors and 6
   * against the charcoal. Quieter than the lit tips, which keep the edge
   * white (A's shadow has the edge itself, as a wide dark shape alone).
   */
  const RIM = STEEL.motion;
  const RIM_W = 0.5;
  const RIM_A = 0.9;
  /**
   * What a scar is drawn in: every rim, then every charcoal, then the iron
   * lines, the hairline and the lit parts, so no rim crosses a joint.
   * @typedef {{ rim: string, cast: string, top: string }} Layers
   */
  /** @param {Partial<Layers>[]} ls @returns {Layers} */
  const merge = (...ls) => ({
    rim: ls.map((l) => l.rim ?? "").join(""),
    cast: ls.map((l) => l.cast ?? "").join(""),
    top: ls.map((l) => l.top ?? "").join(""),
  });
  /** @param {string} s @returns {Layers} */
  const lay = (s) => ({ rim: "", cast: "", top: s });
  /**
   * Charcoal pieces with their rims: polylines with their widths, u.
   * @param {Array<[Pt[], number]>} parts @param {"round" | "butt"} [cap]
   * @returns {Layers}
   */
  const charcoal = (parts, a = 1, cap = "round") => ({
    rim: parts.map(([pts, w]) => line(pts, RIM, u(w + 2 * RIM_W), RIM_A * a, "", cap)).join(""),
    cast: parts.map(([pts, w]) => line(pts, SHADOW.cast, u(w), a, "", cap)).join(""),
    top: "",
  });
  /**
   * The haste on the Assassin: her left shoulder, up-screen of the scars'
   * quarter. Her lower rim is what foes write on (E's seep at slot 0,
   * G's scars 1 to 4) and E1's worn marks sit inside it at the lower
   * left; what is hers goes up and away from all of it.
   */
  const HASTE_AT = Math.PI + 0.6;
  const HASTE_LEN = 7;

  /** The wire's line off a place: outward and forward, 0.4 rad off the normal; back would end it in the trailing motion streak. @param {{ n: Pt }} P */
  const WIRE_D = (P) => rot(P.n, -0.4);
  /** Where the wire leaves its cut: the middle, 0.3 u out, so the junction with the slot before stays bare. @param {{ p: Pt, n: Pt }} P */
  const wireRoot = (P) => add(P.p, P.n, u(0.3));
  /** @param {Pt} c @param {number} r @param {number} a */
  const on = (c, r, a) => /** @type {Pt} */ ([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]);

  /**
   * Where scar slot `i` (1..4) of a body at `t` sits: its middle, the
   * tangent (leading end clockwise, toward the seep's slot) and the
   * outward normal. Screen-fixed, as E's hones: the frame names no
   * neighbour, nothing slides for a stranger. @param {Pt} t @param {number} i
   * @returns {{ p: Pt, t: Pt, n: Pt, a: number }}
   */
  const scarPlace = (t, i = 1) => {
    const a = SCAR_AT + (i - 1) * SCAR_STEP;
    const p = on(t, u(BODY + HONE_OUT), a);
    const n = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
    return { p, t: rot(n, -Math.PI / 2), n, a };
  };

  /**
   * A straight run along a place: from `from` to `to` along the tangent (u,
   * signed from the middle), `out` u off the rim, width `w` u.
   * @param {{ p: Pt, t: Pt, n: Pt }} P
   */
  const run = (
    P,
    /** @type {number} */ from,
    /** @type {number} */ to,
    /** @type {number} */ out,
    /** @type {string} */ fill,
    /** @type {number} */ w,
    a = 1,
    /** @type {"round" | "butt"} */ cap = "round",
  ) => {
    const m = add(P.p, P.n, u(out));
    return line([add(m, P.t, u(from)), add(m, P.t, u(to))], fill, u(w), a, "", cap);
  };

  /**
   * The scar's body: charcoal with the iron line, in `pieces` (pairs of
   * signed tangent offsets, u), the elite hairline over the whole length.
   * @param {{ p: Pt, t: Pt, n: Pt }} P @param {number[][]} pieces
   */
  const scarBody = (P, pieces, elite = false, a = 1, w = CHAR_W) => {
    // A whole cut is a pill: round ends, inset by the half width so its 6 u
    // include them and neighbouring cuts, 2.4 u apart, never join (uninset,
    // the caps ran 1.45 u past each end and four scars read as one arc).
    // A cut in pieces (Expose, Insecurity) is square at every end: a round
    // end 2.9 u wide is a disc spanning 2.9 of a 2.1 u half, so under round
    // caps Expose's halves were two dots with a 0.2 u gap and Insecurity's
    // dashes one bar, and both drew as plain scars. Square, the gap drawn
    // is the gap seen, and the square edges are the break. The renderer:
    // lineCap "round" for one piece, "butt" for several.
    const lo = Math.min(...pieces.map((p) => p[0]));
    const hi = Math.max(...pieces.map((p) => p[1]));
    const whole = pieces.length === 1;
    const cap = whole ? "round" : "butt";
    const m = add(P.p, P.n, u(0.3));
    /** @type {Array<[Pt[], number]>} */
    const parts = [];
    for (const [x0 = 0, x1 = 0] of pieces) {
      let from = whole ? x0 + w / 2 : x0;
      let to = whole ? x1 - w / 2 : x1;
      if (from > to) from = to = (from + to) / 2;
      parts.push([[add(m, P.t, u(from)), add(m, P.t, u(to))], w]);
    }
    // the rim of a pieced cut is butt as its pieces: along the sides only,
    // so the gaps stay the gaps drawn
    const L = charcoal(parts, a, cap);
    for (const [pts] of parts) L.top += line(pts, STEEL.ironDark, u(IRON_W), 0.9 * a, "", cap);
    // the hairline outside the rim (the rim's outer edge is 1.95 u out)
    if (elite) L.top += run(P, lo + w / 2, hi - w / 2, 2.2, STEEL.eliteGold, 0.35, a);
    return L;
  };

  /** A charcoal bead, rimmed. @param {Pt} p @param {number} r @returns {Layers} */
  const bead = (p, r, a = 1) => ({
    rim: disc(p[0], p[1], u(r + RIM_W), RIM, RIM_A * a),
    cast: disc(p[0], p[1], u(r), SHADOW.cast, a),
    top: "",
  });

  // ---- the tips -----------------------------------------------------------------------------

  /**
   * The tip of hex `id` on a scar at `P` whose half length is `h`:
   * `moving` is the frame's vector or undefined; `lit` 0..1 a tip's flare.
   * @param {HexId} id @param {{ p: Pt, t: Pt, n: Pt }} P @param {number} h
   * @param {{ moving?: Pt, lit?: number, a?: number }} o @returns {Layers}
   */
  const tip = (id, P, h, o) => {
    const a = o.a ?? 1;
    const lead = add(add(P.p, P.t, u(h)), P.n, u(0.3));
    const tail = add(add(P.p, P.t, -u(h)), P.n, u(0.3));
    const inward = /** @type {Pt} */ ([-P.n[0], -P.n[1]]);
    switch (id) {
      case "shroud-of-silence": {
        // the seal: a bar across the leading end
        const c = add(lead, P.t, u(0.4));
        return charcoal([[[add(c, P.n, u(1.9)), add(c, P.n, -u(1.5))], 1.4]], a);
      }
      case "enduring-toxin": {
        // the drip tail: beads dripping off the tail end, outward off the
        // rim and a little back, longer while the foe moves. Off the rim so
        // the next slot's cut, 2.4 u on, is never under a bead.
        const gap = o.moving ? 2.6 : 1.5;
        const drift = o.moving ? 0.45 : 0.3;
        const n = o.moving ? 4 : 3;
        /** @type {Layers[]} */
        const beads = [];
        for (let i = 0; i < n; i += 1) {
          const p = add(add(tail, P.n, u(1.2 + gap * i)), P.t, -u(drift * i));
          beads.push(bead(p, 1.05 - i * 0.2, a));
        }
        return merge(...beads);
      }
      case "mark-of-death": {
        // the cross-cut through the middle
        const c = add(P.p, P.n, u(0.3));
        return charcoal([[[add(c, P.n, u(2.1)), add(c, P.n, -u(1.6))], 1.3]], a);
      }
      case "siphon-speed": {
        // the streak pulled off the tail: outward and back off the rim,
        // 0.6 rad off the normal, so it ends short of the next slot's cut
        const m = add(tail, P.t, -u(0.2));
        return lay(line([m, add(m, rot(P.n, 0.6), u(4.2))], STEEL.motion, u(1.1), 0.85 * a));
      }
      case "assassins-promise": {
        // the hook: the leading end turned in on the body
        const c = add(lead, P.t, u(0.2));
        const e = add(c, inward, u(2.6));
        return merge(
          charcoal([[[c, e], CHAR_W * 0.8]], a),
          lay(line([c, e], STEEL.ironDark, u(IRON_W), 0.9 * a)),
        );
      }
      case "shameful-fear": {
        // two ticks running off the tail, lit while the foe moves
        const w = o.moving ? 1.0 : 1.2;
        /** @type {Array<[Pt[], number]>} */
        const ticks = [];
        // both leave the tail a full unit off the rim, splayed outward and a
        // little back, so neither lies on the next slot's cap (its end is
        // 2.6 u on, 1.45 u wide): the far tick ends 1.1 u clear of it
        for (const [k, turn] of [
          [0.3, 0.15],
          [1.0, 0.55],
        ]) {
          const r = add(add(tail, P.t, -u(k)), P.n, u(0.7));
          ticks.push([[r, add(r, rot(P.n, turn), u(1.7))], w]);
        }
        if (!o.moving) return charcoal(ticks, a);
        return lay(ticks.map(([pts]) => line(pts, STEEL.edge, u(w), a)).join(""));
      }
      case "augury-of-death": {
        // the point: steel at the leading end, aimed at the body
        const c = add(lead, P.t, u(0.2));
        const e = add(c, inward, u(2.8));
        return lay(
          line([c, e], STEEL.steel, u(1.2), a) +
            line([c, e], STEEL.edge, u(0.5), a) +
            disc(e[0], e[1], u(0.5), STEEL.edge, a),
        );
      }
      case "siphon-strength": {
        // the edge turned: lit steel along the inner side
        return lay(run(P, -h + 0.4, h - 0.4, -1.0, STEEL.edge, 0.8, a));
      }
      case "scorpion-wire": {
        // the wire: a thin line run off the cut's middle to a barb, outward
        // and forward off the rim (0.4 rad off the normal): nothing of it at
        // either end, so the slot before and the seep never touch it
        const root = wireRoot(P);
        const e = add(root, WIRE_D(P), u(5.2));
        const barb = add(e, rot(WIRE_D(P), 2.3), u(1.6));
        return merge(
          charcoal(
            [
              [[root, e], 0.6],
              [[e, barb], 0.9],
            ],
            a,
          ),
          lay(disc(e[0], e[1], u(0.45), STEEL.ironDark, a)),
        );
      }
      default:
        return lay("");
    }
  };

  /**
   * The scar of hex `id` on the foe at `t`, in `slot` (1..4): `k` 0..1 is
   * the landing, the cut drawn out from nothing along the rim, its tip last;
   * `moving` the frame's vector; `lit` a tip's flare; `a` the fade.
   * @param {Pt} t @param {HexId} id
   * @param {{ slot?: number, k?: number, moving?: Pt, lit?: number, a?: number }} [o]
   */
  const scar = (t, id, o = {}) => {
    const P = scarPlace(t, o.slot ?? 1);
    const k = o.k ?? 1;
    const a = o.a ?? 1;
    const h = (SCAR_LEN / 2) * Math.max(0.1, Math.min(1, k * 1.25));
    const elite = ELITE_HEXES.has(id);
    /** @type {number[][]} */
    let pieces = [[-h, h]];
    if (id === "expose-defenses")
      pieces = [
        [-h, -0.9],
        [0.9, h],
      ];
    if (id === "mark-of-insecurity")
      pieces = [
        [-h, -0.6 * h],
        [-0.2 * h, 0.2 * h],
        [0.6 * h, h],
      ];
    const w = id === "siphon-speed" ? CHAR_W * 0.6 : CHAR_W;
    const body = scarBody(P, pieces, elite, a, w);
    const L =
      k >= 0.8 ? merge(body, tip(id, P, h, { ...o, a: a * Math.min(1, (k - 0.8) / 0.2) })) : body;
    return L.rim + L.cast + L.top;
  };

  /**
   * Every scar a foe at `t` wears, `ids` in slot order (`scarsOf(worn)`).
   * @param {Pt} t @param {readonly string[]} ids @param {{ moving?: Pt, a?: number }} [o]
   */
  const scars = (t, ids, o = {}) =>
    ids.map((id, i) => scar(t, /** @type {HexId} */ (id), { ...o, slot: i + 1 })).join("");

  // ---- what fires ---------------------------------------------------------------------------

  /**
   * Augury of Death fired: the point drives in. `k` 0..1 over the strike:
   * the steel runs from the scar through the rim and a spark sits where it
   * crosses; the scar is ending (`status-expired`), so it fades under it.
   * @param {Pt} t @param {number} slot @param {number} k
   */
  const auguryStrike = (t, slot, k = 0.5) => {
    const P = scarPlace(t, slot);
    const lead = add(add(P.p, P.t, u(SCAR_LEN / 2)), P.n, u(0.3));
    const inward = /** @type {Pt} */ ([-P.n[0], -P.n[1]]);
    const len = 2.8 + 5.2 * Math.min(1, k * 2);
    const e = add(lead, inward, u(len));
    const rim = add(lead, inward, u(HONE_OUT + 0.3));
    const a = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
    return (
      scar(t, "augury-of-death", { slot, a: Math.max(0.15, a) }) +
      line([lead, e], STEEL.steel, u(1.4), 1) +
      line([lead, e], STEEL.edge, u(0.55), 1) +
      (k >= 0.3 ? disc(rim[0], rim[1], u(1.4), STEEL.spark, Math.min(1, a + 0.3)) : "")
    );
  };

  /**
   * Scorpion Wire fired: the wire goes taut and lit, then snaps, two short
   * ends left; the body's fall is the renderer's pose. `k` 0..1.
   * @param {Pt} t @param {number} slot @param {number} k
   */
  const wireSnap = (t, slot, k = 0.5) => {
    const P = scarPlace(t, slot);
    const lead = wireRoot(P);
    const d = WIRE_D(P);
    const e = add(lead, d, u(5.2));
    const a = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
    let s = scar(t, "scorpion-wire", { slot, a: Math.max(0.15, a) });
    if (k < 0.35) {
      s += line([lead, e], STEEL.edge, u(0.7), 1);
    } else {
      const mid = add(lead, d, u(2.6));
      s += line([lead, add(mid, d, -u(0.9))], STEEL.edge, u(0.7), a);
      s += line([add(mid, d, u(0.9)), e], STEEL.edge, u(0.7), a);
      s += disc(mid[0], mid[1], u(1.5), STEEL.spark, a);
    }
    return s;
  };

  // ---- hers ---------------------------------------------------------------------------------

  /** The place of what she takes: her left shoulder, 4.6 u out. @param {Pt} c */
  const hastePlace = (c) => {
    const p = on(c, u(BODY + HONE_OUT), HASTE_AT);
    const n = /** @type {Pt} */ ([Math.cos(HASTE_AT), Math.sin(HASTE_AT)]);
    return { p, t: rot(n, -Math.PI / 2), n, a: HASTE_AT };
  };

  /**
   * Siphon Speed's haste worn by the Assassin: a grey streak at her left
   * shoulder with a steel head at its leading end, the speed she drew off.
   * `k` 0..1 draws it in. @param {Pt} c @param {{ k?: number, a?: number }} [o]
   */
  const haste = (c, o = {}) => {
    const P = hastePlace(c);
    const k = o.k ?? 1;
    const a = o.a ?? 1;
    const h = (HASTE_LEN / 2) * Math.max(0.1, k);
    const head = add(add(P.p, P.t, u(h)), P.n, u(0.3));
    return (
      run(P, -h, h, 0.3, STEEL.motion, 1.2, 0.9 * a) +
      run(P, -h, h * 0.4, 0.3, SHADOW.cast, 0.5, 0.6 * a) +
      disc(head[0], head[1], u(0.9), STEEL.steel, a)
    );
  };

  /**
   * Assassin's Promise paid: the hook comes to her, at the haste's place,
   * in the energy blue going to spark, 300 ms. `k` 0..1.
   * @param {Pt} c @param {number} k
   */
  const promiseSpark = (c, k = 0.5) => {
    const P = hastePlace(c);
    const a = k < 0.4 ? 1 : 1 - (k - 0.4) / 0.6;
    const lead = add(add(P.p, P.t, u(2.4)), P.n, u(0.3));
    const inward = /** @type {Pt} */ ([-P.n[0], -P.n[1]]);
    return (
      run(P, -2.4, 2.4, 0.3, STEEL.energy, 1.4, a) +
      line([lead, add(lead, inward, u(2.6))], STEEL.energy, u(1.4), a) +
      disc(lead[0], lead[1], u(1.4 + 1.2 * k), STEEL.spark, 0.8 * a)
    );
  };

  return {
    ...W,
    palmLand: T.palmLand,
    SCAR_AT,
    SCAR_STEP,
    SCAR_LEN,
    HASTE_AT,
    scarPlace,
    scar,
    scars,
    auguryStrike,
    wireSnap,
    hastePlace,
    haste,
    promiseSpark,
  };
}
