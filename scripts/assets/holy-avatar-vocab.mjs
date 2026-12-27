// Holy avatar vocabulary (#5997): Mysticism board F of #5273, the five
// avatars and the four guards, on a Dervish. Stacked on board E's zeal
// vocabulary (`holy-zeal-vocab.mjs`: the wash, the slots, the tell's four
// pieces, the flash, the end going out upward, the motes and the bloom),
// on the Monk's vow vocabulary for the veil and on its guard vocabulary
// for the arc the veil is read beside. Nothing is copied.
//
// What this file adds:
//   - the renderer's generic form cue as a stand-in: the 1.35x body, the
//     cold aura in its two steps, the cape toned to ash (`formAura`,
//     `ashCape`), so a panel can show what #3229 already draws;
//   - THE GOD'S ASH: one ash per god, mixed `ASH_SHARE` into the player's cape (`mixAsh`), a tint and not a tell;
//   - THE SIGN: a 6 u Holy-gold glyph per god, worn twice, in the cold
//     aura at her right and left (`sign`, `signs`), its flare on an answer,
//     its rise at the end (`signsEnd`), its lighting at the change (`arrive`);
//   - the god's answer that strikes: the ring from the aura's edge to the
//     reach (`godRing`), and the one that gives energy (`godMotes`);
//   - the guards: Vow of Silence's veil on a Dervish (`vow`), and the three
//     KNOTS on the brass ring at r+3.25 (`knot`, `guardWorn`, `guardEnd`):
//     the bar (Faithful), the bar with a heart (Watchful), the post
//     (Intimidating Aura).

import { disc, f, line } from "./skill-signature-study-lib.mjs";
import { holyZealVocab } from "./holy-zeal-vocab.mjs";
import { holyVowVocab } from "./holy-vow-vocab.mjs";
import { holyGuardVocab } from "./holy-guard-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {() => number} Rnd */
/** @typedef {"melandru" | "dwayna" | "balthazar" | "grenth" | "lyssa"} GodId */
/** @typedef {"vow-of-silence" | "intimidating-aura" | "faithful-intervention" | "watchful-intervention"} GuardId */

/** The renderer's form scale (`arena-snapshot.ts:1045`). */
export const FORM_SCALE = 1.35;
/** The renderer's cold aura (`body-painter.ts:235-244`): colour, steps past the edge, the breath's low. */
export const AURA = {
  colour: "#c8def2",
  steps: [
    { reach: 7, alpha: 0.12 },
    { reach: 3.5, alpha: 0.18 },
  ],
  breathLow: 0.6,
  breathSeconds: 2.6,
};
/** The renderer's one ash today (`body-painter.ts:279`) and its share. */
export const ASH = "#7a7672";
export const ASH_SHARE = 0.7;
/**
 * The renderer's `towardsAsh` (`body-painter.ts`): `wear`, the cape the
 * player picked, moved `ASH_SHARE` of the way to `ash`. The other 0.3 stays
 * the player's, so the result is a tint of their cape and never a tell of the
 * god on its own. @param {string} wear @param {string} ash
 */
export const mixAsh = (wear, ash, share = ASH_SHARE) => {
  const ch = (/** @type {string} */ h, /** @type {number} */ i) =>
    parseInt(h.slice(1 + i, 3 + i), 16);
  const hex = (/** @type {number} */ v) => Math.round(v).toString(16).padStart(2, "0");
  return `#${[0, 2, 4].map((i) => hex(ch(wear, i) + (ch(ash, i) - ch(wear, i)) * share)).join("")}`;
};

/**
 * The five gods in catalog order: the god's name, the sign at her sides,
 * the ash the cape takes, and the reach the answer strikes at, if it does.
 * Every ash is a grey leaning the god's way: none has a team colour's
 * saturation, so none reads as a side.
 */
export const GODS = /** @type {const} */ ({
  melandru: {
    name: "Avatar of Melandru",
    god: "Melandru",
    sign: "leaf",
    ash: "#6e7a5e",
    ashName: "moss ash",
  },
  dwayna: {
    name: "Avatar of Dwayna",
    god: "Dwayna",
    sign: "wing",
    ash: "#b4b9bf",
    ashName: "dove ash",
  },
  balthazar: {
    name: "Avatar of Balthazar",
    god: "Balthazar",
    sign: "sword",
    ash: "#8a625a",
    ashName: "ember ash",
    reach: "nearby",
  },
  grenth: {
    name: "Avatar of Grenth",
    god: "Grenth",
    sign: "skull",
    ash: "#4a4b52",
    ashName: "bone ash",
    reach: "adjacent",
  },
  lyssa: {
    name: "Avatar of Lyssa",
    god: "Lyssa",
    sign: "twins",
    ash: "#86728f",
    ashName: "violet ash",
    reach: "nearby",
  },
});
/** @type {GodId[]} */
export const GOD_IDS = ["melandru", "dwayna", "balthazar", "grenth", "lyssa"];

/** The four guards: the knot on the ring, or the veil, and the knot's angle on the ring (0 right, TAU/4 down). */
export const GUARDS = /** @type {const} */ ({
  "vow-of-silence": { name: "Vow of Silence", knot: "veil", angle: 0 },
  "faithful-intervention": { name: "Faithful Intervention", knot: "bar", angle: (3 * Math.PI) / 8 },
  "intimidating-aura": { name: "Intimidating Aura", knot: "post", angle: Math.PI / 2 },
  "watchful-intervention": {
    name: "Watchful Intervention",
    knot: "heartBar",
    angle: (5 * Math.PI) / 8,
  },
});
/** @type {GuardId[]} */
export const GUARD_IDS = [
  "vow-of-silence",
  "intimidating-aura",
  "faithful-intervention",
  "watchful-intervention",
];

export const holyAvatarVocab = (/** @type {number} */ S) => {
  const V = holyZealVocab(S);
  const W = holyVowVocab(S);
  const G = holyGuardVocab(S);
  const { u, BODY, TAU, HOLY, R, feet, holyRay, holyMotes, reachRing, wash, seat, add, ray } = V;

  /** The drawn radius of a formed body at this zoom. */
  const formR = R * FORM_SCALE;
  /** The sign: its inner edge past the rim, u, and its extent, u. */
  const SIGN_IN = 3;
  const SIGN = 6;
  /** The knots sit on the brass ring, where the upkeep mote parks (`holy-status-vocab.mjs`, 3.25 u out). */
  const KNOT_OUT = 3.25;
  /** The aura's outer edge past the rim, u: where a god's ring starts. */
  const AURA_OUT = AURA.steps[0].reach;

  // ---- the renderer's generic cue, as a stand-in ---------------------------------------
  /**
   * The cold aura (#3229): two soft steps past the edge of a body of drawn
   * radius `r`, `breath` 0.6..1, drawn under every disc. @param {Pt} b
   */
  const formAura = (b, breath = 1, r = formR) =>
    AURA.steps
      .map((st) => disc(b[0], b[1], r + u(st.reach), AURA.colour, st.alpha * breath))
      .join("");
  /**
   * The cape as a stand-in, under the disc which covers its root
   * (`body-painter.ts:162`): a tab behind the body, away from `t`, 1.2 r
   * wide, out to 0.55 r past the rim, in `tone`. A form tones it to ash.
   * @param {Pt} b @param {Pt} t @param {string} tone
   */
  const cape = (b, t, tone, r = R, a = 0.95) => {
    const d = /** @type {Pt} */ ([t[0] - b[0], t[1] - b[1]]);
    const n = Math.hypot(d[0], d[1]) || 1;
    const back = /** @type {Pt} */ ([-d[0] / n, -d[1] / n]);
    const side = /** @type {Pt} */ ([-back[1], back[0]]);
    const root = add(b, back, r * 0.2);
    const hem = add(b, back, r * 1.55);
    const w = r * 0.6;
    const p = (/** @type {Pt} */ c, /** @type {number} */ k) =>
      `${f(c[0] + side[0] * k)} ${f(c[1] + side[1] * k)}`;
    return `<path d="M${p(root, -w)} L${p(hem, -w * 0.8)} Q${p(add(hem, back, r * 0.12), 0)} ${p(hem, w * 0.8)} L${p(root, w)} Z" fill="${tone}" fill-opacity="${f(a)}" stroke="#08080a" stroke-width="${f(0.6 * S)}" stroke-opacity="${f(0.6 * a)}"/>`;
  };
  /** The ash cape of a formed body: `wear`, the player's cape, toned `ASH_SHARE` to the god's ash, or to the renderer's one ash today. @param {Pt} b @param {Pt} t @param {GodId | undefined} god @param {string} wear */
  const ashCape = (b, t, god, wear, r = formR) =>
    cape(b, t, mixAsh(wear, god ? GODS[god].ash : ASH), r);

  // ---- the sign --------------------------------------------------------------------------
  /** A soft halo under a glyph, Holy's light, no edge. @param {Pt} c */
  const glow = (c, r, a = 1, flare = 0) =>
    disc(c[0], c[1], r * (1.3 + 0.5 * flare), HOLY.light, (0.28 + 0.42 * flare) * a);
  /** The glyph's own tone: gold, white at the flare's peak. */
  const toneOf = (/** @type {number} */ flare) => (flare > 0.5 ? HOLY.core : HOLY.gold);

  /** Melandru's leaf: a pointed leaf lying along the radial, its midrib in light. @param {Pt} c */
  /** @param {Pt} c @param {number} side @param {number} a @param {number} flare */
  const leaf = (c, side, a, flare) => {
    const h = u(SIGN / 2);
    const w = u(1.5);
    const tip = /** @type {Pt} */ ([c[0], c[1] - h]);
    const base = /** @type {Pt} */ ([c[0], c[1] + h]);
    const d = `M${f(base[0])} ${f(base[1])} Q${f(c[0] + side * w * 1.6)} ${f(c[1] + h * 0.1)} ${f(tip[0])} ${f(tip[1])} Q${f(c[0] - side * w * 1.1)} ${f(c[1] - h * 0.1)} ${f(base[0])} ${f(base[1])} Z`;
    return (
      `<path d="${d}" fill="${toneOf(flare)}" fill-opacity="${f(0.95 * a)}"/>` +
      line([base, tip], HOLY.light, u(0.4), 0.8 * a)
    );
  };
  /** Dwayna's wing: three feathers fanning outward and up from the inner root. @param {Pt} c */
  /** @param {Pt} c @param {number} side @param {number} a @param {number} flare */
  const wing = (c, side, a, flare) => {
    const root = /** @type {Pt} */ ([c[0] - side * u(2.4), c[1] + u(2)]);
    let s = "";
    for (let i = 0; i < 3; i++) {
      const ang = -TAU / 4 + side * (0.35 + i * 0.42);
      const len = u(SIGN) * (1 - i * 0.14);
      const tip = /** @type {Pt} */ ([
        root[0] + Math.cos(ang) * len,
        root[1] + Math.sin(ang) * len,
      ]);
      const mid = /** @type {Pt} */ ([
        root[0] + Math.cos(ang - side * 0.25) * len * 0.55,
        root[1] + Math.sin(ang - side * 0.25) * len * 0.55,
      ]);
      s += `<path d="M${f(root[0])} ${f(root[1])} Q${f(mid[0])} ${f(mid[1])} ${f(tip[0])} ${f(tip[1])}" fill="none" stroke="${toneOf(flare)}" stroke-width="${f(u(1.0 - i * 0.15))}" stroke-opacity="${f(0.95 * a)}" stroke-linecap="round"/>`;
    }
    return s;
  };
  /** Balthazar's sword: a blade point up, a crossguard a third up, a pommel bead. @param {Pt} c */
  /** @param {Pt} c @param {number} _side @param {number} a @param {number} flare */
  const sword = (c, _side, a, flare) => {
    const h = u(SIGN / 2);
    const tone = toneOf(flare);
    const tip = /** @type {Pt} */ ([c[0], c[1] - h]);
    const guardY = c[1] + h * 0.3;
    return (
      line(
        [
          [c[0], c[1] + h * 0.55],
          [c[0], c[1] - h * 0.75],
        ],
        tone,
        u(1.0),
        0.95 * a,
        "",
        "butt",
      ) +
      `<polygon points="${f(c[0] - u(0.5))},${f(c[1] - h * 0.75)} ${f(c[0] + u(0.5))},${f(c[1] - h * 0.75)} ${f(tip[0])},${f(tip[1])}" fill="${tone}" fill-opacity="${f(0.95 * a)}"/>` +
      line(
        [
          [c[0] - u(1.7), guardY],
          [c[0] + u(1.7), guardY],
        ],
        tone,
        u(0.8),
        0.95 * a,
      ) +
      disc(c[0], c[1] + h * 0.85, u(0.6), tone, 0.95 * a)
    );
  };
  /** Grenth's skull: a dome with two dark hollows and a jaw. @param {Pt} c */
  /** @param {Pt} c @param {number} _side @param {number} a @param {number} flare */
  const skull = (c, _side, a, flare) => {
    const tone = toneOf(flare);
    const r = u(2.1);
    const cy = c[1] - u(0.5);
    return (
      disc(c[0], cy, r, tone, 0.95 * a) +
      `<rect x="${f(c[0] - u(1.3))}" y="${f(cy + r * 0.6)}" width="${f(u(2.6))}" height="${f(u(1.6))}" rx="${f(u(0.4))}" fill="${tone}" fill-opacity="${f(0.95 * a)}"/>` +
      disc(c[0] - u(0.85), cy - u(0.1), u(0.62), "#000000", 0.85 * a) +
      disc(c[0] + u(0.85), cy - u(0.1), u(0.62), "#000000", 0.85 * a) +
      line(
        [
          [c[0] - u(0.6), cy + r * 0.95],
          [c[0] + u(0.6), cy + r * 0.95],
        ],
        "#000000",
        u(0.3),
        0.6 * a,
      )
    );
  };
  /** Lyssa's twins: two crescents facing each other, entwined at the top. @param {Pt} c */
  /** @param {Pt} c @param {number} _side @param {number} a @param {number} flare */
  const twins = (c, _side, a, flare) => {
    const tone = toneOf(flare);
    const h = u(SIGN / 2);
    const crescent = (/** @type {number} */ sx) => {
      const x = c[0] + sx * u(1.3);
      return `<path d="M${f(x)} ${f(c[1] - h)} Q${f(x + sx * u(2.2))} ${f(c[1])} ${f(x)} ${f(c[1] + h)}" fill="none" stroke="${tone}" stroke-width="${f(u(1.0))}" stroke-opacity="${f(0.95 * a)}" stroke-linecap="round"/>`;
    };
    return crescent(-1) + crescent(1) + disc(c[0], c[1] - h * 0.9, u(0.55), tone, 0.95 * a);
  };

  /**
   * A god's sign at `c`, `side` +1 at her right and -1 at her left (the
   * wing and the leaf turn outward), in its seat and glow, `a` its alpha,
   * `flare` 0..1 the answer (glow swollen, glyph white).
   * @param {Pt} c @param {GodId} god
   */
  const sign = (c, god, side = 1, a = 1, flare = 0) => {
    const draw = { leaf, wing, sword, skull, twins }[GODS[god].sign];
    return (
      seat(c, u(SIGN / 2 + 0.4), 0.55 * a) +
      glow(c, u(SIGN / 2), a, flare) +
      draw(c, side, a, flare)
    );
  };
  /** The two points a formed body of drawn radius `r` wears its signs at: right and left, in the aura. @param {Pt} b */
  const signPoints = (b, r = formR) => {
    const d = r + u(SIGN_IN + SIGN / 2);
    return /** @type {[Pt, Pt]} */ ([
      [b[0] + d, b[1]],
      [b[0] - d, b[1]],
    ]);
  };
  /**
   * The god on a body: the sign worn twice, `lift` the end beat's rise in
   * radii. @param {Pt} b @param {GodId} god
   */
  const signs = (b, god, a = 1, flare = 0, lift = 0, r = formR) => {
    const [right, left] = signPoints(b, r);
    return (
      sign([right[0], right[1] - R * lift], god, 1, a, flare) +
      sign([left[0], left[1] - R * lift], god, -1, a, flare)
    );
  };
  /**
   * The change: Holy's ray on HER feet (3.5 u, as every judgement; the god
   * lands on her, nothing goes out, so no ring), the signs lighting from
   * 0.6 of the arrival. `k` 0..1. @param {Pt} b @param {GodId} god
   */
  const arrive = (b, god, k = 1, r = formR) =>
    holyRay(feet(b), 3.5, 60, k) +
    (k >= 0.6 ? signs(b, god, Math.min(1, (k - 0.6) / 0.4), 0, 0, r) : "");
  /** The return: the signs go out upward, Holy's way: rising 0.25 r, fading. `t` 0..1. @param {Pt} b @param {GodId} god */
  const signsEnd = (b, god, t, r = formR) => signs(b, god, 1 - t, 0, 0.25 * t, r);
  /**
   * The god's answer that strikes: the light leaving her from the aura's
   * edge (r+7) out to `reach` u, `k` of the way, above 1 fading. No ray.
   * Beside E's end ring (from the rim) it starts 7 u further out; what
   * tells it is the flared signs. @param {Pt} b
   */
  const godRing = (b, reach, k = 1, r = formR) => {
    const on = Math.min(1, k);
    const fade = k > 1 ? Math.max(0, 1 - (k - 1) * 2) : Math.min(1, 0.4 + on);
    const from = (r + u(AURA_OUT)) / S;
    return reachRing(b, from + (reach - from) * on, 0.85 * fade, 1.8);
  };
  /** Energy back from a god (Lyssa): three motes rising off each sign, whatever the amount. @param {Pt} b @param {Rnd} rnd */
  const godMotes = (b, rnd, k = 0.6, r = formR) =>
    signPoints(b, r)
      .map((p) => holyMotes(p, 3, 6, rnd, k, 1))
      .join("");

  // ---- the guards -------------------------------------------------------------------------
  /** A knot's centre on the brass ring of a body of drawn radius `r`. @param {Pt} b @param {GuardId} id */
  const knotAt = (b, id, r = R) => add(b, ray(GUARDS[id].angle), r + u(KNOT_OUT));
  /**
   * A knot on the ring: the bar (Faithful, health that will come back),
   * the bar with a white heart (Watchful, the same held for another), the
   * post (Intimidating Aura, a bar standing: health standing higher).
   * @param {Pt} b @param {GuardId} id
   */
  const knot = (b, id, a = 1, flare = 0, lift = 0, r = R) => {
    const kind = GUARDS[id].knot;
    if (kind === "veil") return "";
    const out = ray(GUARDS[id].angle);
    const tan = /** @type {Pt} */ ([-out[1], out[0]]);
    const c0 = knotAt(b, id, r);
    const c = /** @type {Pt} */ ([c0[0], c0[1] - R * lift]);
    const along = kind === "post" ? out : tan;
    const half = kind === "post" ? u(1.5) : u(1.3);
    const p = /** @type {Pt[]} */ ([add(c, along, -half), add(c, along, half)]);
    const tone = flare > 0.5 ? HOLY.core : HOLY.gold;
    return (
      seat(c, u(1.6), 0.5 * a) +
      line(p, HOLY.light, u(1.0) * (1.8 + flare), (0.3 + 0.4 * flare) * a) +
      line(p, tone, u(1.0), 0.95 * a) +
      (kind === "heartBar" ? disc(c[0], c[1], u(0.5), HOLY.core, 0.95 * a) : "")
    );
  };
  /**
   * Vow of Silence on a Dervish: the wash (a Mysticism enchantment) and
   * the Monk's veil (Spell Breaker's: no spell finds the face under it,
   * `holy-vow-vocab.mjs`), its hem in elite gold. `k` the arrival. @param {Pt} b
   */
  const vow = (b, k = 1, a = 1) => {
    const rr = R * 0.94;
    const y0 = b[1] - R * (0.94 - 0.79 * Math.min(1, k));
    const dy = y0 - b[1];
    const half = Math.sqrt(Math.max(0, rr * rr - dy * dy));
    return (
      wash(b, a, k) +
      W.veil(b, Math.min(1, k), a) +
      line(
        [
          [b[0] - half, y0],
          [b[0] + half, y0],
        ],
        HOLY.eliteGold,
        u(0.55),
        0.9 * a,
      )
    );
  };
  /** The veil lifting: the cap and the hem rise off the top of the skin and fade. `t` 0..1. @param {Pt} b */
  const vowEnd = (b, t) =>
    wash(b, 1 - t) + `<g transform="translate(0 ${f(-R * 0.3 * t)})">${W.veil(b, 1, 1 - t)}</g>`;
  /**
   * A guard worn: the wash and its knot, the knot lit from 0.6 of the
   * arrival, as a zeal's tell. Vow of Silence is `vow`. @param {Pt} b @param {GuardId} id
   */
  const guardWorn = (b, id, k = 1, flare = 0, r = R) =>
    id === "vow-of-silence"
      ? vow(b, k)
      : wash(b, 1, k) + (k >= 0.6 ? knot(b, id, Math.min(1, (k - 0.6) / 0.4), flare, 0, r) : "");
  /** A guard's end: the light going out upward, the knot rising 0.25 r and fading. `t` 0..1. @param {Pt} b @param {GuardId} id */
  const guardEnd = (b, id, t, r = R) =>
    id === "vow-of-silence" ? vowEnd(b, t) : wash(b, 1 - t) + knot(b, id, 1 - t, 0, 0.25 * t, r);

  return {
    ...V,
    veil: W.veil,
    guard: G.guard,
    FORM_SCALE,
    AURA,
    ASH,
    GODS,
    GOD_IDS,
    GUARDS,
    GUARD_IDS,
    SIGN_IN,
    SIGN,
    KNOT_OUT,
    AURA_OUT,
    formR,
    formAura,
    cape,
    ashCape,
    mixAsh,
    sign,
    signPoints,
    signs,
    arrive,
    signsEnd,
    godRing,
    godMotes,
    knotAt,
    knot,
    vow,
    vowEnd,
    guardWorn,
    guardEnd,
    BODY,
    TAU,
    u,
  };
};
