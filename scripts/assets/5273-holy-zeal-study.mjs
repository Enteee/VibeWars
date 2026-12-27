// Holy zeal study (#5986): Mysticism board E of #5273, the zeals, the flash
// lights and what they give back, on a Dervish. The first Holy board on a
// Dervish: it says what Holy's light is when she wears it (the WASH, light
// with no outline round the body, and a TELL in a slot on it), what the
// flash is (the judgement ray on her own feet and the burst ring out to
// its reach), what an end that gives looks like (the light going out
// upward, motes for energy, the answer bloom for health, the burst ring
// again for an end that strikes), and what the engines answer with (the
// tell's flare). Every mark is `holy-zeal-vocab.mjs`, stacked on the
// Monk's worn, status and study vocabularies and the scythe's grains.
//
// Rows 0 to 13 are four panels each: the cast or the burst, worn (a 3.4x
// close-up), what it gives or how it ends, and the same at game zoom
// (1 px per unit, bars on). Rows 14 and 15 put the kit on four floors.
//
//   node scripts/assets/5273-holy-zeal-study.mjs
//
// writes docs/art/5273-holy-zeal-study.png. Throws if a caption runs past
// ten lines or a text past the right edge.

import {
  C,
  body,
  f,
  panel,
  prng,
  render,
  text,
  wrapCaption,
} from "./skill-signature-study-lib.mjs";
import { earthStatusVocab } from "./earth-status-vocab.mjs";
import { REACH, ZEALS, holyZealVocab } from "./holy-zeal-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof holyZealVocab>} Vocab */
/** @typedef {import("./holy-zeal-vocab.mjs").ZealId} ZealId */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = holyZealVocab(S);
/** The close-up zoom. */
const CZ = 3.4;
const VC = holyZealVocab(CZ);
const V1 = holyZealVocab(1);
const EARTH = earthStatusVocab(S);
const { BODY, HOLY, TONE, TRAIN, HALL, SNOW, HEAVENLY } = V;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_HEAL = "#7ee787";
const FLOAT_DAMAGE = "#ff7b72";
const FLOAT_ENERGY = "#79c0ff";
/** The renderer's condition cues as this board stands them in: Burning is Holy's ember, Disease a sick green. */
const CUE = { burning: TONE.ember, disease: "#8fae4a" };
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
const rnd = prng(5986);

// ---- the figure ------------------------------------------------------------------------
/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, ring?: boolean,
 *   down?: boolean, real?: boolean, bar?: boolean, health?: number, fade?: number }} Actor
 */
/**
 * The ground a figure really has (`paintFigureGround`, `body-painter.ts:148`):
 * no disc, only a half-black shadow off to the lower right, centre 0.24 r,
 * 0.21 r, half-axes 0.95 r and 0.70 r. The marks lie over it.
 */
const realShadow = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ Z) => {
  const r = BODY * Z;
  const pts = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return `${f(x + r * (0.24 + 0.95 * Math.cos(a)))},${f(y + r * (0.21 + 0.7 * Math.sin(a)))}`;
  });
  return `<polygon points="${pts.join(" ")}" fill="#000000" fill-opacity="0.5"/>`;
};
/**
 * The sprite the scene draws over every mark: not ours to draw, so a
 * stand-in, 0.9 r wide, standing on the body point, with the team ring.
 */
const realSprite = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ Z,
  /** @type {string} */ team,
) => {
  const r = BODY * Z;
  const w = 0.9 * r,
    top = y - 2 * r,
    bot = y + 0.35 * r;
  return (
    `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(bot - top)}" rx="${f(w / 2)}" fill="#3b3f47" stroke="#08080a" stroke-width="${f(Z)}"/>` +
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 1.5 * Z)}" fill="none" stroke="${team}" stroke-width="${f(2 * Z)}"/>`
  );
};
/**
 * Everything a body wears at `Z` px/unit, in draw order: the marks under
 * it, the body (or the fallen pose), the marks over it (the wash and the
 * tells sit inside the rim), the brass ring, the bar. @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const K = holyZealVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += K.fallen([x, y], o.team);
  else if (o.real) s += realShadow(x, y, Z);
  else s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.ring && !o.down) s += K.enchantRing([x, y]);
  if (o.real && !o.down) s += realSprite(x, y, Z, o.team);
  if (o.bar ?? true) {
    const top = y - r - 12 * Z,
      w = 34 * Z,
      h = 4 * Z;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>`;
    s += `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w * (o.health ?? 0.85))}" height="${f(h)}" fill="${BAR_FILL}"/>`;
  }
  if (o.fade !== undefined) return `<g opacity="${f(o.fade)}">${s}</g>`;
  return s;
};
/** A panel scene: ground art, bodies back to front, then air art. */
const scene = (/** @type {{ ground?: string, actors: Actor[], air?: string, Z?: number }} */ o) => {
  let s = o.ground ?? "";
  for (const a of [...o.actors].sort((p, q) => p.y - q.y)) s += figure(a, o.Z ?? S);
  s += o.air ?? "";
  return s;
};

// ---- positions ---------------------------------------------------------------------------
// Her in the panel's middle so the nearby ring (81 u) fits; two foes nearby
// (63 u and 55 u), one adjacent (30 u), one far off at the edge.
const ME = /** @type {Pt} */ ([112, 112]);
const NEAR_A = /** @type {Pt} */ ([196, 84]);
const NEAR_B = /** @type {Pt} */ ([48, 70]);
const ADJ = /** @type {Pt} */ ([152, 100]);
const ALLY = /** @type {Pt} */ ([44, 166]);
/**
 * The Dervish at `c` facing `t`, the scythe at rest, `mark` over the body
 * (the wash and the tells inside the rim; drawn before the scythe so the
 * haft lies over them, as the renderer layers a weapon). @param {Pt} c @param {Pt} t
 * @param {Partial<Actor>} [more]
 */
const her = (c, t, more = {}, K = V) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    ring: true,
    ...more,
    over: (more.over ?? "") + K.scythe(c, t),
  });
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** An ally at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const ally = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.friend, health: 0.7, ...more });

// ---- the renderer's pieces -------------------------------------------------------------
const float = (/** @type {Pt} */ t, /** @type {string} */ s, fill = FLOAT_INFO, Z = S, dy = 0) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z - 24 * Z + dy)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#0b0f14" stroke-width="${f(0.8 * Z)}" paint-order="stroke">${s}</text>`;
/** The renderer's cast bar under a body, `k` full. @param {Pt} c @param {number} k */
const castBar = (c, k, Z = S, fill = CAST) => {
  const w = 30 * Z,
    h = 3 * Z,
    top = c[1] + BODY * Z + 6 * Z;
  return (
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w * k)}" height="${f(h)}" fill="${fill}"/>`
  );
};
/** A condition's cue as the renderer stacks them, a small disc right of the bar. @param {Pt} t @param {string} fill */
const cue = (t, fill, Z = S, i = 0) =>
  `<circle cx="${f(t[0] + 20 * Z + i * 7 * Z)}" cy="${f(t[1] - BODY * Z - 10 * Z)}" r="${f(2.6 * Z)}" fill="${fill}" stroke="#0b0f14" stroke-width="${f(0.6 * Z)}"/>`;
/** The renderer's hex halo, violet, for a foe that wears one. @param {Pt} t */
const hexHalo = (t, Z = S) =>
  `<circle cx="${f(t[0])}" cy="${f(t[1])}" r="${f((BODY + 5.5) * Z)}" fill="none" stroke="${TONE.violet}" stroke-width="${f(1.2 * Z)}" stroke-opacity="0.85"/>`;
/**
 * The dashed r+8 of a body and its bar band, #5652's `overBand`: the column
 * r+8 either side over the r+8 line, open upward, boxed in red. @param {Pt} c
 */
const bands = (c, Z = S) => {
  const u = (/** @type {number} */ n) => n * Z;
  const lineY = c[1] - u(BODY + 8);
  const x0 = c[0] - u(BODY + 8);
  const x1 = c[0] + u(BODY + 8);
  return (
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(BODY + 8))}" fill="none" stroke="#e6e6e6" stroke-width="0.8" stroke-dasharray="3 3" stroke-opacity="0.75"/>` +
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(u(BODY + 6))}" fill="none" stroke="#e6e6e6" stroke-width="0.6" stroke-dasharray="2 3" stroke-opacity="0.5"/>` +
    `<path d="M${f(x0)} ${f(lineY - u(34))} V${f(lineY)} H${f(x1)} V${f(lineY - u(34))}" fill="#ffb3b3" fill-opacity="0.07" stroke="#ffb3b3" stroke-width="0.8" stroke-opacity="0.8"/>`
  );
};
const ctext = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {string} */ s,
  size = 9,
  fill = C.inkDim,
) => {
  const hw = (s.length * size * 0.55) / 2;
  const cx = Math.max(6 + hw, Math.min(PW - 6 - hw, x));
  return `<text x="${f(cx)}" y="${f(y)}" font-family="DejaVu Sans" font-size="${f(size)}" fill="${fill}" text-anchor="middle">${s}</text>`;
};
/** A game-zoom label at 8 px: over 14 characters it breaks into two lines at the break nearest its middle. */
const zoomLabel = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ s) => {
  if (s.length <= 14) return ctext(x, y, s, 8);
  const mid = s.length / 2;
  let best = -1;
  for (const m of s.matchAll(/[,:]? /g)) {
    const at = m.index + m[0].length;
    if (best < 0 || Math.abs(at - mid) < Math.abs(best - mid)) best = at;
  }
  if (best < 0) return ctext(x, y, s, 8);
  return ctext(x, y, s.slice(0, best).trimEnd(), 8) + ctext(x, y + 10, s.slice(best), 8);
};
/** A dashed place marker, for the places the wash leaves to others. @param {Pt} c @param {number} r */
const place = (c, r, label = "", Z = S) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="#e6e6e6" stroke-width="0.7" stroke-dasharray="2 2" stroke-opacity="0.6"/>` +
  (label ? ctext(c[0], c[1] - r - 3 * Z, label, 7) : "");

// ---- the zoom rows -----------------------------------------------------------------------
/**
 * Three Dervishes at game zoom in one panel, 74 px apart, each with what
 * she wears, what is in the air, and a label; a foe beside her when asked.
 * @param {Array<{ me?: Partial<Actor>, them?: Partial<Actor> | null, air?: (c: Pt, t: Pt, K: Vocab) => string, label: string }>} three
 */
const zoomRow = (three, y = 118) =>
  scene({
    Z: 1,
    actors: three.flatMap((e, i) => {
      const c = /** @type {Pt} */ ([32 + i * 74, y]);
      const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
      const out = [her(c, t, { bar: true, ...(e.me ?? {}) }, V1)];
      if (e.them !== null) out.push(foe(t, { bar: true, ...(e.them ?? {}) }));
      return out;
    }),
    air: three
      .map((e, i) => {
        const c = /** @type {Pt} */ ([32 + i * 74, y]);
        const t = /** @type {Pt} */ ([c[0] + 38, y - 9]);
        return (e.air ? e.air(c, t, V1) : "") + zoomLabel(51 + i * 74, y + 46, e.label);
      })
      .join(""),
  });
/** A close-up of her at CZ, facing up-left so the scythe lies off the slots, the scythe at rest. */
const CU = /** @type {Pt} */ ([125, 118]);
const closeUp = (
  /** @type {{ me?: Partial<Actor>, air?: (c: Pt, K: Vocab) => string, ground?: (c: Pt, K: Vocab) => string, facing?: Pt, bar?: boolean }} */ o = {},
) => {
  const c = CU;
  const t = o.facing ?? /** @type {Pt} */ ([40, 30]);
  return scene({
    Z: CZ,
    ground: o.ground ? o.ground(c, VC) : "",
    actors: [her(c, t, { bar: o.bar ?? false, ...(o.me ?? {}) }, VC)],
    air: o.air ? o.air(c, VC) : "",
  });
};

// ---- per-skill facts ----------------------------------------------------------------------
/**
 * What the board needs of each skill: its slot id, its name, whether its
 * cast bursts and to what reach, what the foes get, what the end does.
 * @type {Record<ZealId, { name: string, short: string, flash?: keyof typeof REACH, foes?: string,
 *   cue?: keyof typeof CUE, endRing?: boolean, cast: number }>}
 */
const SKILL = {
  "heart-of-holy-flame": {
    name: "Heart of Holy Flame",
    short: "holy flame",
    flash: "nearby",
    foes: "-25",
    endRing: true,
    cue: "burning",
    cast: 0,
  },
  "balthazars-rage": {
    name: "Balthazar's Rage",
    short: "b. rage",
    flash: "nearby",
    cue: "burning",
    cast: 0,
  },
  "zealous-renewal": {
    name: "Zealous Renewal",
    short: "zealous r.",
    flash: "nearby",
    foes: "-25",
    cast: 0,
  },
  "mystic-corruption": {
    name: "Mystic Corruption",
    short: "m. corruption",
    flash: "adjacent",
    cue: "disease",
    cast: 0,
  },
  "pious-renewal": { name: "Pious Renewal", short: "pious r.", cast: 0 },
  "eremites-zeal": { name: "Eremite's Zeal", short: "eremite's", cast: 0.25 },
  meditation: { name: "Meditation", short: "meditation", cast: 0.25 },
  "arcane-zeal": { name: "Arcane Zeal", short: "arcane zeal", cast: 1 },
  "mystic-vigor": { name: "Mystic Vigor", short: "m. vigor", cast: 0.25 },
};

/** The cast panel of a skill: a flash light's ray and ring with the foes it reaches, or an enchantment's cast bar and the wash arriving. @param {ZealId} id */
const castPanel = (id, k = 1) => {
  const sk = SKILL[id];
  if (sk.flash) {
    const reach = REACH[sk.flash];
    const struck = sk.flash === "adjacent" ? [ADJ] : [NEAR_A, NEAR_B];
    return scene({
      ground: V.flash(ME, reach, k),
      actors: [
        her(ME, NEAR_A, { over: V.zeal(ME, id, 0.8) }),
        ...struck.map((t) => foe(t)),
        ...(sk.flash === "adjacent" ? [foe(NEAR_B)] : []),
      ],
      air: struck
        .map(
          (t, i) =>
            (sk.foes ? float(t, sk.foes, FLOAT_DAMAGE) : "") +
            (sk.cue ? cue(t, CUE[sk.cue]) : "") +
            (sk.foes && sk.cue && i === 0 ? "" : ""),
        )
        .join(""),
    });
  }
  return scene({
    actors: [her(ME, NEAR_A, { over: V.zeal(ME, id, 0.7) }), foe(NEAR_A)],
    air:
      castBar(ME, sk.cast === 1 ? 0.9 : 1) +
      (id === "eremites-zeal" ? V.payMotes(ME, id, rnd, 0.5) + float(ME, "+3", FLOAT_ENERGY) : ""),
  });
};
/** The worn panel: a close-up of her wearing `id`, `k` its life, with anything over. @param {ZealId} id */
const wornPanel = (id, more = "", /** @type {((c: Pt, K: Vocab) => string) | undefined} */ air) =>
  closeUp({ me: { over: VC.zeal(CU, id) + more }, air });
/** The end panel: her light going out, `t` of the way, with the payoff. @param {ZealId} id @param {number} t */
const endPanel = (
  id,
  t,
  /** @type {(c: Pt, K: Vocab) => string} */ pay,
  actors = /** @type {Actor[]} */ ([]),
) =>
  scene({
    ground: SKILL[id].endRing ? V.endRing(ME, REACH.nearby, Math.min(1.4, t + 0.5)) : "",
    actors: [her(ME, NEAR_A, { over: V.zealEnd(ME, id, t) }), ...actors],
    air: pay(ME, V),
  });

// ---- the rows -------------------------------------------------------------------------------
/** @type {Array<{ name: string, beats: string[], captions: string[] }>} */
const rows = [];
const row = (
  /** @type {string} */ name,
  /** @type {string[]} */ beats,
  /** @type {string[]} */ captions,
) => rows.push({ name, beats, captions });

// 0. the wash and the tells
const legend = () => {
  const K = holyZealVocab(5);
  const y = 96;
  const xs = [34, 95, 156, 217];
  const out = /** @type {Pt} */ ([0, -1]);
  const tan = /** @type {Pt} */ ([1, 0]);
  let s = "";
  s +=
    K.tongue([xs[0], y], out) +
    ctext(xs[0], y + 40, "tongue", 8) +
    ctext(xs[0], y + 51, "harm out", 8);
  s +=
    K.bead([xs[1], y]) + ctext(xs[1], y + 40, "bead", 8) + ctext(xs[1], y + 51, "energy back", 8);
  s +=
    K.bar([xs[2], y], tan) +
    ctext(xs[2], y + 40, "bar", 8) +
    ctext(xs[2], y + 51, "health back", 8);
  s +=
    K.hollow([xs[3], y]) + ctext(xs[3], y + 40, "hollow", 8) + ctext(xs[3], y + 51, "a removal", 8);
  s += K.bead([xs[1], y + 86], HOLY.eliteGold) + ctext(xs[1], y + 112, "elite gold", 8);
  s += K.bead([xs[2], y + 86], HOLY.gold, 1, 1) + ctext(xs[2], y + 112, "flared: paid", 8);
  s += ctext(125, 24, "the four pieces at 5 px/unit, 2.6 u at most along the rim", 8);
  return s;
};
row(
  "The wash and the tells: Holy worn round a Dervish",
  [
    closeUp({
      me: { over: VC.wash(CU) },
      air: (c, K) =>
        ZEALS.map((_, i) => place(K.slotAt(c, i), 2.3 * CZ)).join("") +
        place(K.heartSide(c), 0.22 * K.R) +
        place(K.slot(c), 0.3 * K.R, "brand") +
        place(K.brow(c), 0.18 * K.R) +
        place(K.shoulders(c)[0], 0.3 * K.R) +
        place(K.shoulders(c)[1], 0.3 * K.R) +
        ctext(c[0], c[1] + K.R + 24, "the wash alone: light in, nothing out", 8) +
        ctext(c[0], c[1] + K.R + 36, "dashed: nine slots below; lamp, brow, crust above", 8),
    }),
    closeUp({ me: { over: VC.wash(CU) + ZEALS.map((id) => VC.tell(CU, id)).join("") } }),
    legend(),
    zoomRow([
      { me: { over: V1.zeal([32, 118], "pious-renewal") }, them: null, label: "one zeal" },
      {
        me: {
          over: ["pious-renewal", "heart-of-holy-flame", "mystic-vigor"]
            .map((id) => V1.zeal([106, 118], /** @type {ZealId} */ (id)))
            .join(""),
        },
        them: null,
        label: "three zeals",
      },
      {
        me: { over: ZEALS.map((id) => V1.zeal([180, 118], id)).join("") },
        them: null,
        label: "all nine",
      },
    ]),
  ],
  [
    "The wash: a Dervish's Mysticism enchantment is light with no outline worn round the body (Q352): the rim lit from inside, r-3.5 to r, Holy's light #ffe9b0 fading inward, 0.36 at the rim. No heart (that is a lamp), no edge (that is harm), nothing past the rim: under the brass ring and the crust, clear of the Monk's lamp, brand and brow. Dashed: the slots and the others' places.",
    "The nine tells: slots 22.5 degrees apart from the right (0) over the bottom to the left (8), 2.2 u in, fixed in view coordinates. Right to left: Balthazar's Rage (2 tongues), Heart of Holy Flame (tongue), Zealous Renewal (tongue, bead), Mystic Corruption (hollow), Pious Renewal (bead, bar), Mystic Vigor (bar), Eremite's Zeal (2 beads), Arcane Zeal (bead), Meditation (hollow, bead).",
    "Four pieces make every tell, soft gold #e8c060 on a light halo, no edge: the tongue (a flame licking out: harm goes out), the bead (energy back), the bar (health back), the hollow (a light with a hole: a removal). Two-piece tells never neighbour. Only the elites are elite gold #d4a72c; they never stack. An engine's answer is the tell flared: halo swollen, core white.",
    "Game zoom, 1 px per unit, bars on: one zeal, three, all nine. Every zeal lays its own wash; the washes sum (one 0.36, three 0.74 at the rim), never to a line. The tells are gold points on the lower rim: how many she wears reads at a glance, which at a zoom. The brass ring says enchanted, the wash says Holy, a point low inside the rim says Mysticism. No Monk mark sits there.",
  ],
);

// 1. Heart of Holy Flame
row(
  "Heart of Holy Flame: the flash, the flame, the end that burns",
  [
    castPanel("heart-of-holy-flame"),
    wornPanel("heart-of-holy-flame"),
    endPanel(
      "heart-of-holy-flame",
      0.55,
      () => cue(NEAR_A, CUE.burning) + cue(NEAR_B, CUE.burning),
      [foe(NEAR_A), foe(NEAR_B)],
    ),
    zoomRow([
      {
        me: { over: V1.zeal([32, 118], "heart-of-holy-flame", 0.8) },
        air: (c, t, K) => K.flash(c, REACH.nearby * 0.5, 1) + float(t, "-25", FLOAT_DAMAGE, 1),
        label: "cast: ray and ring",
      },
      { me: { over: V1.zeal([106, 118], "heart-of-holy-flame") }, label: "worn: the tongue" },
      {
        me: { over: V1.zealEnd([180, 118], "heart-of-holy-flame", 0.5) },
        air: (c, t, K) => K.endRing(c, REACH.nearby * 0.5, 1) + cue(t, CUE.burning, 1),
        label: "end: ring, burning",
      },
    ]),
  ],
  [
    "The cast, a flash (0 s): Holy's judgement ray lands on HER feet, 3.5 u wide as every judgement, and the burst ring runs from her feet out to nearby, 81 u, in 0.3 s. No ray on the foes: the 25 holy damage is their float. The ray is what says a light was cast here; the ring is its reach. The wash arrives under it, growing in from the rim, the tongue lighting at 0.6 of the arrival.",
    "Worn, 30 s: the wash and one tongue in slot 1, a flame licking out toward the rim. Her attacks deal holy damage (attackDamageType holy): the tongue says harm goes out through her, the scythe's own look does not change. No mark on the weapon hand: the Monk's hand lamp and covenant ring live there.",
    "The end, 0.6 s: the light goes out upward, Holy's way: the wash fades, the tongue rises a quarter radius and fades, no motes: this end pays no energy. It strikes (Burning 4 s on every nearby foe, its own message under this id), so the burst ring runs out once more, from the rim, with no ray: the light leaving her. The foes' Burning is the condition's own look and cue.",
    "Game zoom: the cast is a ray on her with a ring; worn is a wash with a point; the end is a ring with no ray. The cast and the end are the same ring under the same id, told apart by the ray: a ray means she cast, no ray means it ended. The renderer keys the cast on applied holding this id with casterFeet as the ray's foot, the end on OnBodyEnd.",
  ],
);

// 2. Balthazar's Rage
row(
  "Balthazar's Rage: the flash that burns, the end the client never sees",
  [
    castPanel("balthazars-rage"),
    wornPanel("balthazars-rage"),
    endPanel("balthazars-rage", 0.55, () => ""),
    zoomRow([
      {
        me: { over: V1.zeal([32, 118], "balthazars-rage", 0.8) },
        air: (c, t, K) => K.flash(c, REACH.nearby * 0.5, 1) + cue(t, CUE.burning, 1),
        label: "cast: ring, burning",
      },
      { me: { over: V1.zeal([106, 118], "balthazars-rage") }, label: "worn: two tongues" },
      {
        me: { over: V1.zealEnd([180, 118], "balthazars-rage", 0.5) },
        label: "end: light alone",
      },
    ]),
  ],
  [
    "The cast: the same ray on her feet and the same ring to nearby, 81 u; what the foes get is Burning 2.6 s, their cue, and no float. Two tongues in slot 0, the fire god's: twice Heart of Holy Flame's one in slot 1, so the pair reads two-and-one, 4.6 u apart.",
    "Worn, 20 s: the wash and two tongues at the right. No bead: nothing comes back to her that the client could show. Beside Heart of Holy Flame (slot 1, one tongue) the pair reads as three tongues in a row, two and one, 4.6 u apart.",
    "The end pays 1.8 strikes of adrenaline if a foe is in earshot, and the wire drops adrenaline-gained (wire.ts:482): the client sees status-expired and nothing else. Decision: the light alone. The end beat plays as every zeal's, wash out, tongues up, and no motes: motes mean energy and there was none. A wire field for it would be a game-core card; not asked for.",
    "Game zoom: the cast's ring with the Burning cue on the foe; worn, two points; the end, the light going up and nothing else. A player who knows the skill knows the adrenaline came; the bar's own adrenaline fill is the only true cue and stays the renderer's.",
  ],
);

// 3. Zealous Renewal
row(
  "Zealous Renewal: the flash that feeds her per hit, and its early end",
  [
    castPanel("zealous-renewal"),
    wornPanel(
      "zealous-renewal",
      "",
      (c, K) => K.payMotes(c, "zealous-renewal", rnd, 0.6) + float(c, "+1", FLOAT_ENERGY, CZ),
    ),
    scene({
      actors: [her(ME, NEAR_A, { over: V.zealEnd(ME, "zealous-renewal", 0.4) }), foe(NEAR_A)],
      air:
        V.payMotes(ME, "zealous-renewal", rnd, 0.7) +
        float(ME, "+4", FLOAT_ENERGY) +
        V.spend(ME, 0.6, [NEAR_A]),
    }),
    zoomRow([
      {
        me: { over: V1.zeal([32, 118], "zealous-renewal", 0.8) },
        air: (c, t, K) => K.flash(c, REACH.nearby * 0.5, 1) + float(t, "-25", FLOAT_DAMAGE, 1),
        label: "cast: ray and ring",
      },
      {
        me: { over: V1.zeal([106, 118], "zealous-renewal") },
        air: (c, t, K) => K.payMotes(c, "zealous-renewal", rnd, 0.6),
        label: "a hit: motes",
      },
      {
        me: { over: V1.zealEnd([180, 118], "zealous-renewal", 0.5) },
        air: (c, t, K) => K.payMotes(c, "zealous-renewal", rnd, 0.7),
        label: "spent: motes",
      },
    ]),
  ],
  [
    "The cast: ray on her, ring to nearby, 25 holy on each foe it reaches, as Heart of Holy Flame's. Harm and help in one skill are held in one tell: the tongue for the harm going out, the bead beside it for the energy coming back, slot 2.",
    "Worn, 21 s, at -1 energy regeneration (the bar's pips, no mark): every hit she lands pays +1 energy, a message of its own under this id (triggers.ts:325), never in the swing's; energy is a flag on it (energyOnly). The answer: three 1 u motes off the bead, whatever the amount (arcane-tempo.ts:21). The steel is at the foe, the motes at her rim.",
    "Ended early, by a B scythe, a signet or a strip: +4 energy, ends-early under this id. The grains leave her (B's release, Decision 7), the zeal has no end beat of its own under the ring (releasedBy set; spentBy never is, a spend is status-removed), and the payoff still plays: motes off where the bead was. Run out at 21 s, nothing is paid and the plain end beat plays.",
    "Game zoom: the cast as Heart of Holy Flame's, told apart worn by the bead beside the tongue; a hit, three motes at her lower rim; spent, motes without a wash. At 1 px per unit a mote is a dot: three dots rising from a Dervish are energy back, from any of these.",
  ],
);

// 4. Mystic Corruption
row(
  "Mystic Corruption: the adjacent flash, the hollow, the cure at the end",
  [
    castPanel("mystic-corruption"),
    wornPanel("mystic-corruption"),
    endPanel("mystic-corruption", 0.5, (c, K) => K.cure(ALLY, 0.7, rnd) + K.cure(c, 0.7, rnd), [
      ally(ALLY, { over: "" }),
    ]),
    zoomRow([
      {
        me: { over: V1.zeal([32, 118], "mystic-corruption", 0.8) },
        air: (c, t, K) => K.flash(c, REACH.adjacent, 1) + cue(t, CUE.disease, 1),
        label: "cast: adjacent ring",
      },
      { me: { over: V1.zeal([106, 118], "mystic-corruption") }, label: "worn: the hollow" },
      {
        me: { over: V1.zealEnd([180, 118], "mystic-corruption", 0.5) },
        them: null,
        air: (c, t, K) => K.cure(c, 0.7, rnd),
        label: "end: the cure",
      },
    ]),
  ],
  [
    "The cast: the ray on her feet and the ring to adjacent, 40 u, half the nearby ring: the one zeal whose reach is short, and the ring says so. The adjacent foe takes Disease, 10.4 s if she was enchanted when she cast it, 5.2 s if not (two branches in the catalogue, one look): its cue. The foe 55 u off is outside and gets nothing.",
    "Worn, 20 s: the wash and the hollow in slot 3, a light with a hole. Nothing comes back while it is worn: the hollow is the promise of a removal at the end, the one tell with no bead and no tongue.",
    "The end: Disease removed from everyone in earshot, party and self, a status-removed per cured body. On each, Holy's own removal beat, the smudge burning off the shoulder (the Smite Condition beat), under this id; nothing on a body that had none. Her light goes out as every zeal's. An end that cures reads apart from one that burns (row 1): smudges lifting, no ring.",
    "Game zoom: the adjacent ring is visibly half the nearby one; worn, a single point; the end, a smudge lifting off her and off any ally in earshot who was Diseased. The renderer keys the cures on the status-removed events in the end's message, one per body, and declines the message when none is in it.",
  ],
);

// 5. Pious Renewal
row(
  "Pious Renewal (elite): the eight-second light whose end pays twice",
  [
    castPanel("pious-renewal"),
    wornPanel("pious-renewal"),
    endPanel(
      "pious-renewal",
      0.5,
      (c, K) =>
        K.payMotes(c, "pious-renewal", rnd, 0.6) +
        K.payBloom(c, 24, 0.8, rnd) +
        float(c, "+4", FLOAT_ENERGY) +
        float(c, "+24", FLOAT_HEAL, S, -13 * S),
    ),
    zoomRow([
      {
        me: { over: V1.zeal([32, 118], "pious-renewal", 0.7) },
        them: null,
        air: (c) => castBar(c, 1, 1),
        label: "cast: no ring",
      },
      {
        me: { over: V1.zeal([106, 118], "pious-renewal") },
        them: null,
        label: "worn: bead and bar",
      },
      {
        me: { over: V1.zealEnd([180, 118], "pious-renewal", 0.5) },
        them: null,
        air: (c, t, K) => K.payMotes(c, "pious-renewal", rnd, 0.6) + K.payBloom(c, 24, 0.8, rnd),
        label: "end: motes, bloom",
      },
    ]),
  ],
  [
    "The cast, a flash with nothing to strike: no ray and no ring, because a ray is a light that lands on something. The wash arrives, the tell lights: bead and bar in elite gold at the bottom, slot 4. Pious Renewal is the one zeal a Dervish recasts every 8 s for its end, so its cast is the cheapest thing on this board.",
    "Worn, 8 s: elite gold bead and bar at the bottom of the rim. Elite gold is reserved for the two elites, which never stack; it tells the two promises apart from Eremite's two beads and Mystic Vigor's bar beside them in slots 6 and 5.",
    "The end: recharge-reset (an effect, no event: the bar is the cue), +4 energy and +24 health on her, all in one message under this id. The light goes out upward; three motes off the bead; the Monk's answer bloom on her chest, 4 u and a unit per 18 health (healedFor is on the wire): 5.3 u. The energy float and the heal float are the renderer's.",
    "Game zoom: the cast is a wash arriving and a cast bar, no ring; worn, two points at the bottom; the end, motes and a bloom. The end reads apart from the engines (rows 7 to 9) by the wash going out with it: a payoff on a body that keeps its wash is an engine, on a body losing it is an end.",
  ],
);

// 6. Eremite's Zeal
row(
  "Eremite's Zeal: energy per foe in earshot, now and at the end",
  [
    castPanel("eremites-zeal"),
    wornPanel("eremites-zeal"),
    endPanel(
      "eremites-zeal",
      0.5,
      (c, K) => K.payMotes(c, "eremites-zeal", rnd, 0.6) + float(c, "+8", FLOAT_ENERGY),
    ),
    zoomRow([
      {
        me: { over: V1.zeal([32, 118], "eremites-zeal", 0.7) },
        air: (c, t, K) => castBar(c, 1, 1) + K.payMotes(c, "eremites-zeal", rnd, 0.5),
        label: "cast: motes",
      },
      { me: { over: V1.zeal([106, 118], "eremites-zeal") }, label: "worn: two beads" },
      {
        me: { over: V1.zealEnd([180, 118], "eremites-zeal", 0.5) },
        air: (c, t, K) => K.payMotes(c, "eremites-zeal", rnd, 0.6),
        label: "end: motes",
      },
    ]),
  ],
  [
    "The cast, 0.25 s: 2.6 energy per foe in earshot (350 u, off every panel), at most 8, paid in the cast's message; then the wash arrives. The cue is the one energy cue: three motes off the tell, whatever the count. A count per foe is an amount, and amounts never drive a look.",
    "Worn, 10 s: two beads in slot 6, the promise paid twice. Nothing else happens while it is worn; it is the shortest plain enchantment here and a Dervish casts it for its ends.",
    "The end: the same per-foe energy under this id, the same three motes, with the light going out. With no foe in earshot the sim pays nothing and sends no energy-gain: then no motes, only the end beat. The renderer keys the motes on energy in the message (ImpactFrame.energy, a flag), never on the status leaving.",
    "Game zoom: the cast bar with motes, two points worn, motes at the end. Eremite's Zeal and Pious Renewal both end in motes; the bloom and the elite gold are Pious Renewal's, the second bead is Eremite's, and a build with both (an elite and a non-elite) wears them in slots 4 and 6 with Mystic Vigor's slot 5 between.",
  ],
);

// 7. Meditation
row(
  "Meditation: energy whenever an enchantment ends",
  [
    castPanel("meditation"),
    wornPanel("meditation"),
    scene({
      actors: [
        her(ME, NEAR_A, {
          over:
            V.zeal(ME, "meditation", 1, 0.8) +
            V.zeal(ME, "heart-of-holy-flame") +
            V.zealEnd(ME, "pious-renewal", 0.5),
        }),
        foe(NEAR_A),
      ],
      air: V.payMotes(ME, "meditation", rnd, 0.6) + float(ME, "+3", FLOAT_ENERGY),
    }),
    zoomRow([
      {
        me: { over: V1.zeal([32, 118], "meditation", 0.7) },
        air: (c) => castBar(c, 1, 1),
        label: "cast, adrenaline gone",
      },
      { me: { over: V1.zeal([106, 118], "meditation") }, label: "worn: hollow, bead" },
      {
        me: {
          over:
            V1.zeal([180, 118], "meditation", 1, 0.8) +
            V1.zealEnd([180, 118], "eremites-zeal", 0.5),
        },
        air: (c, t, K) => K.payMotes(c, "meditation", rnd, 0.6),
        label: "an end: flare, motes",
      },
    ]),
  ],
  [
    "The cast, 0.25 s, and she loses all adrenaline (losesAllAdrenaline, the bar's own fill emptying, no mark). The wash arrives with the hollow and the bead in slot 8, at the left: an ending, and what it pays.",
    "Worn, 20 s: hollow and bead at the left end of the ladder, farthest from the two tongues at the right. Meditation's own end pays nothing (statuses/dervish.ts:940): it ends like every zeal, light up and gone, no motes.",
    "The engine: another enchantment ends on her (here Pious Renewal, running out while Heart of Holy Flame stays) and bearer-loses-enchantment pays +3.4 energy, a message under Meditation's id. The answer: Meditation's tell flares, halo swollen and core white for 0.4 s, and three motes leave it. The ending zeal's own beat plays in its own slot: one light going out, one answering.",
    "Game zoom: a brighter point at the left of the rim with three dots rising, while another point on the rim rises and fades. The renderer draws the flare from an impact under Meditation's id with energy set (a firedAt-style hook on its own message); the other zeal's end is that zeal's OnBodyEnd. Meditation never reads another zeal's frame: its own message is the trigger.",
  ],
);

// 8. Arcane Zeal
row(
  "Arcane Zeal (elite): energy per enchantment whenever she casts",
  [
    castPanel("arcane-zeal"),
    wornPanel("arcane-zeal"),
    scene({
      actors: [
        her(ME, NEAR_A, {
          over:
            V.zeal(ME, "arcane-zeal", 1, 0.8) +
            V.zeal(ME, "heart-of-holy-flame") +
            V.zeal(ME, "mystic-vigor"),
        }),
        foe(NEAR_A),
      ],
      air:
        castBar(ME, 0.4) + V.payMotes(ME, "arcane-zeal", rnd, 0.6) + float(ME, "+6", FLOAT_ENERGY),
    }),
    zoomRow([
      {
        me: { over: V1.zeal([32, 118], "arcane-zeal", 0.7) },
        air: (c) => castBar(c, 0.6, 1),
        label: "cast, 1 s",
      },
      { me: { over: V1.zeal([106, 118], "arcane-zeal") }, label: "worn: elite bead" },
      {
        me: {
          over: V1.zeal([180, 118], "arcane-zeal", 1, 0.8) + V1.zeal([180, 118], "mystic-vigor"),
        },
        air: (c, t, K) => castBar(c, 0.4, 1) + K.payMotes(c, "arcane-zeal", rnd, 0.6),
        label: "a spell: flare, motes",
      },
    ]),
  ],
  [
    "The cast, 1 s, the longest here: the cast bar fills, then the wash arrives with one elite gold bead in slot 7. Nothing bursts; an engine is laid, not fired.",
    "Worn, 10 s: one elite bead, next to Meditation's hollow-and-bead at the left. It never shares a body with Pious Renewal (both elite), so elite gold at the bottom is Pious Renewal and elite gold at the left is Arcane Zeal, and no build has to tell them apart.",
    "The engine: every spell she casts pays 2 energy per enchantment she wears, at most 6, bearer-casts-spell under this id, its own message as the cast begins. The answer: the elite bead flares and three motes leave it, the same three for 2 or 6, while the spell's cast bar fills under her. The count is an amount; the wash's brightness already says how many she wears.",
    "Game zoom: a flared point at the left with motes while a cast bar fills. Apart from Meditation's answer by where on the rim (slot 7, not 8) and by the cast bar: Arcane Zeal pays when she acts, Meditation when something ends.",
  ],
);

// 9. Mystic Vigor
row(
  "Mystic Vigor: health per enchantment on every hit",
  [
    castPanel("mystic-vigor"),
    wornPanel("mystic-vigor"),
    scene({
      actors: [
        her(ME, ADJ, {
          over: V.zeal(ME, "mystic-vigor", 1, 0.8) + V.zeal(ME, "heart-of-holy-flame"),
        }),
        foe(ADJ, { health: 0.6 }),
      ],
      air:
        V.payBloom(ME, 25, 0.8, rnd) +
        float(ME, "+25", FLOAT_HEAL) +
        float(ADJ, "-31", FLOAT_DAMAGE) +
        V.swingFlash(ME, ADJ),
    }),
    zoomRow([
      {
        me: { over: V1.zeal([32, 118], "mystic-vigor", 0.7) },
        air: (c) => castBar(c, 1, 1),
        label: "cast",
      },
      { me: { over: V1.zeal([106, 118], "mystic-vigor") }, label: "worn: the bar" },
      {
        me: { over: V1.zeal([180, 118], "mystic-vigor", 1, 0.8) },
        air: (c, t, K) => K.payBloom(c, 25, 0.8, rnd) + float(t, "-31", FLOAT_DAMAGE, 1),
        label: "a hit: flare, bloom",
      },
    ]),
  ],
  [
    "The cast, 0.25 s: the wash arrives with the bar in slot 5, health to come. Nothing bursts.",
    "Worn, 20 s: the bar, the one plain bar on the ladder, between Pious Renewal's elite pair and Eremite's two beads. Health back on a hit, the thing a scythe build wears it for.",
    "The engine: every hit she lands heals her 13 per enchantment, at most 25, a heal on herself in a message of its own under this id (triggers.ts:325; healed, healedFor on her own hit), nothing in the swing's. The answer: the bar flares and the answer bloom opens on her chest, 4 u and a unit per 18 health: 4.7 u for 13, 5.4 u for 25. Steel at the foe, bloom at her chest.",
    "Game zoom: a flared point at the bottom right and a soft bloom on her while the foe takes the hit. The bloom is the Monk's, sized by healedFor, so a Dervish healing herself and a Monk's lamp answering look the same at the chest and differ at the rim: a flared point there is a zeal, a flared lamp at the heart side is Healing Prayers.",
  ],
);

// 10. the stack
const STACK = /** @type {ZealId[]} */ (["pious-renewal", "heart-of-holy-flame", "mystic-vigor"]);
row(
  "The stack: three zeals, a crust, a brass ring; a Monk's lamp; two flashes",
  [
    closeUp({
      me: {
        over:
          STACK.map((id) => VC.zeal(CU, id)).join("") +
          earthStatusVocab(CZ).earthPlates(CU, rnd).over,
      },
    }),
    closeUp({
      me: {
        over:
          VC.zeal(CU, "heart-of-holy-flame") +
          VC.lamp(CU, "spark").over +
          VC.breath(CU, 4, rnd).over,
      },
    }),
    closeUp({
      me: {
        over:
          VC.zeal(CU, "zealous-renewal") +
          VC.zeal(CU, "heart-of-holy-flame") +
          VC.zeal(CU, "balthazars-rage"),
      },
    }),
    zoomRow([
      {
        me: {
          over:
            STACK.map((id) => V1.zeal([32, 118], id)).join("") +
            earthStatusVocab(1).earthPlates([32, 118], rnd).over,
        },
        them: null,
        label: "three and a crust",
      },
      {
        me: {
          over: V1.zeal([106, 118], "heart-of-holy-flame") + V1.lamp([106, 118], "spark").over,
        },
        them: null,
        label: "zeal and lamp",
      },
      {
        me: {
          over:
            V1.zeal([180, 118], "zealous-renewal") +
            V1.zeal([180, 118], "heart-of-holy-flame") +
            V1.zeal([180, 118], "balthazars-rage"),
        },
        them: null,
        label: "three flashes",
      },
    ]),
  ],
  [
    "The stack the issue names: Pious Renewal, Heart of Holy Flame and Mystic Vigor (one wash summed to 0.74, tells in slots 4, 1 and 5), Earth's crust on shoulders, chest and nape (board C's Dust Cloak is not drawn yet; Armor of Earth's plates stand in), the brass ring at r+2.5. The crust is matte ochre over the wash, clear of the slots: a lit body under armour.",
    "A D/Mo: Heart of Holy Flame's wash and tongue with a Monk's lamp at the heart side (Vigorous Spirit's spark) and its breath. The lamp has a white heart and sits in the upper left; the wash has none and sits on the rim all round; the tongue is lower right. Soft is help on both; a Dervish's own Holy is told from a Monk's by where it is, not by edge.",
    "Zealous Renewal, Heart of Holy Flame, Balthazar's Rage: tongue-and-bead, tongue, two tongues, slots 2, 1, 0, 4.6 u apart, five tongues and a bead along the lower right with 1.0 u between neighbouring pieces at the least. The three flash lights a Dervish chains read as one lit quarter with a bead at its end: the bead is Zealous Renewal's, the only one on this side.",
    "Game zoom: the stack with its crust, the D/Mo, the three flashes. At 1 px per unit a crust reads as dark lumps on a lit rim, a lamp as a white point upper left, the zeals as gold points lower right. The wash at three is plain on the grass floor; row 14 checks the pale ones.",
  ],
);

// 11. the spend
row(
  "The spend: a B scythe or a signet ends a zeal early, and the payoff still fires",
  [
    scene({
      actors: [
        her(ME, ADJ, { over: V.wash(ME, 0.3) + V.tell(ME, "pious-renewal", 0.3) }),
        foe(ADJ, { health: 0.5 }),
      ],
      air: V.spend(ME, 0.7, [ADJ]) + V.swingFlash(ME, ADJ) + float(ADJ, "-48", FLOAT_DAMAGE),
    }),
    scene({
      actors: [her(ME, ADJ, { over: V.payBloom(ME, 24, 0.9, rnd) }), foe(ADJ, { health: 0.5 })],
      air:
        V.payMotes(ME, "pious-renewal", rnd, 0.7) +
        float(ME, "+4", FLOAT_ENERGY) +
        float(ME, "+24", FLOAT_HEAL, S, -13 * S),
    }),
    scene({
      actors: [
        her(ME, NEAR_A, { over: V.wash(ME, 0.3) + V.tell(ME, "eremites-zeal", 0.3) }),
        foe(NEAR_A),
      ],
      air:
        V.spend(ME, 0.7, [NEAR_A]) +
        castBar(ME, 1) +
        V.payMotes(ME, "eremites-zeal", rnd, 0.7) +
        float(ME, "+5", FLOAT_ENERGY),
    }),
    zoomRow([
      {
        me: { over: V1.wash([32, 118], 0.3) },
        air: (c, t, K) => K.spend(c, 0.7, [t]),
        label: "spent: grains, no beat",
      },
      {
        me: {},
        air: (c, t, K) => K.payMotes(c, "pious-renewal", rnd, 0.7) + K.payBloom(c, 24, 0.9, rnd),
        label: "then: the payoff",
      },
      {
        me: { over: V1.wash([180, 118], 0.3) },
        air: (c, t, K) => K.spend(c, 0.7, [t]) + castBar(c, 1, 1),
        label: "a signet spends",
      },
    ]),
  ],
  [
    "A B scythe (Mystic Sweep, Eremite's Attack) ends Pious Renewal early: the swing's message carries her status-removed, casterRemoved holds the id, B's release plays: fourteen grains leaving her. The end beat declines on OnBodyFrame.releasedBy (board C's field, C1); spentBy reads only status-expired and stays null. Wash and tell go with the strike.",
    "The next message, under Pious Renewal's id: its end payoff, +4 energy and +24 health, exactly as when it runs out. Three motes off where the bead was, the answer bloom on her chest. The spend and the payoff are two messages, and the art is two beats: grains, then motes and bloom. Nothing is lost by the early end; that is the skill's whole point.",
    "Signet of Pious Light, Pious Haste or Pious Fury spending Eremite's Zeal: no scythe, the same casterRemoved, the same grains (B's ring is the spend, whoever spends), the signet's cast bar, and Eremite's payoff in its own message: motes. A foe's strip is the same status-removed in the foe's message: releasedBy null, no grains, the plain end beat.",
    "Game zoom: grains leaving a body whose wash is fading, then motes and a bloom on a bare body, then the same under a cast bar. OnBodyEnd with releasedBy set declines (returns at once); with it null it plays the end beat. The payoff is an impact under the zeal's id and never looks at releasedBy.",
  ],
);

// 12. reads apart
row(
  "Reads apart: light against dust, the end against the cast, the facings, the bands",
  [
    scene({
      ground:
        V.flash(ME, REACH.nearby * 0.72, 1) +
        EARTH.dustRing(V.feet([200, 150]), 36 * S, rnd, 0.8, true),
      actors: [
        her(ME, NEAR_B, { over: V.zeal(ME, "heart-of-holy-flame", 0.8) }),
        ally([200, 150], { over: EARTH.earthPlates([200, 150], rnd, { k: 0.8 }).over }),
        foe(NEAR_B),
      ],
      air: float(NEAR_B, "-25", FLOAT_DAMAGE),
    }),
    scene({
      Z: 1.6,
      actors: /** @type {Array<[number, number, number, number]>} */ ([
        [48, 70, 1, 0],
        [138, 60, 0, 1],
        [60, 160, -1, 0],
        [170, 150, -0.7, -0.7],
      ]).map(([x, y, dx, dy]) =>
        her(
          [x, y],
          [x + dx * 40, y + dy * 40],
          { over: holyZealVocab(1.6).zeal([x, y], "zealous-renewal"), bar: false },
          holyZealVocab(1.6),
        ),
      ),
    }),
    scene({
      ground:
        V.flash([62, 112], REACH.nearby * 0.5, 1) + V.endRing([180, 112], REACH.nearby * 0.5, 1),
      actors: [
        her([62, 112], [120, 90], { over: V.zeal([62, 112], "heart-of-holy-flame", 0.8) }),
        her([180, 112], [240, 90], {
          over: V.zealEnd([180, 112], "heart-of-holy-flame", 0.5),
        }),
      ],
      air: ctext(62, 200, "the cast: ray and ring", 8) + ctext(180, 200, "the end: ring alone", 8),
    }),
    closeUp({
      me: { over: STACK.map((id) => VC.zeal(CU, id)).join(""), bar: true },
      air: (c) => bands(c, CZ) + float(c, "+24", FLOAT_HEAL, CZ) + castBar(c, 0.7, CZ),
    }),
  ],
  [
    "Light against dust, the same second: Heart of Holy Flame's ring, gold and thin, running out from a ray, and a dust ring (standing in for board C's Dust Cloak) settling round a Dervish gathering her crust. Holy's ring is one line of light gone in 0.3 s; Earth's is ochre grains that settle and stay. Nothing of Holy touches the ground but the ring; nothing of Earth leaves it.",
    "Four facings (right, down, left, up-left) at 1.6x with Zealous Renewal: the wash and the slot stay where they are in view coordinates; only the scythe turns, and its haft lies over whichever slot it crosses (facing down it crosses slot 2). A tell under the haft is a tell behind a weapon, as a brand behind a Monk's staff is; the wash still says Holy, and a facing lasts a second.",
    "The end against the cast, under one id: Heart of Holy Flame's cast has the ray on her feet and the ring; its end has the ring from the rim and no ray, with the tongue rising. A ray means she cast; no ray means it ended. A B scythe can spend it the second after the cast, so timing tells nothing; the ray does, every time.",
    "The bands (#5883, #5652): the wash and the tells are inside r; nothing of a zeal reaches r+6; the energy motes rise off the slot at the lower rim and are gone by r+4; the answer bloom is on the chest. The bar line at r+8, the cast bar under the feet, the floats above the bar: all the renderer's, and nothing here enters the band over the bar.",
  ],
);

// 13. game zoom and load
row(
  "Game zoom: eight-versus-eight load, all nine, the stack, reduced motion",
  [
    scene({
      Z: 1,
      actors: [
        her([40, 70], [80, 60], { over: V1.zeal([40, 70], "pious-renewal", 0.7), bar: true }, V1),
        her(
          [120, 96],
          [160, 86],
          {
            over: V1.zeal([120, 96], "pious-renewal") + V1.zeal([120, 96], "heart-of-holy-flame"),
            bar: true,
          },
          V1,
        ),
        her(
          [200, 70],
          [240, 60],
          { over: V1.zealEnd([200, 70], "pious-renewal", 0.5), bar: true },
          V1,
        ),
        her(
          [60, 160],
          [100, 150],
          { over: V1.zeal([60, 160], "mystic-vigor", 1, 0.8), bar: true },
          V1,
        ),
        foe([150, 170], { bar: true }),
        foe([220, 150], { bar: true, over: hexHalo([220, 150], 1) }),
        ally([90, 200], { bar: true }),
      ],
      air:
        castBar([40, 70], 1, 1) +
        V1.payMotes([200, 70], "pious-renewal", rnd, 0.6) +
        V1.payBloom([200, 70], 24, 0.8, rnd) +
        V1.payBloom([60, 160], 25, 0.8, rnd) +
        float([200, 70], "+24", FLOAT_HEAL, 1) +
        ctext(125, 20, "three Dervishes on an 8 s Pious Renewal cycle", 8),
    }),
    scene({
      Z: 1,
      actors: ZEALS.map((id, i) =>
        her(
          [32 + (i % 4) * 62, 44 + Math.floor(i / 4) * 62],
          [60 + (i % 4) * 62, 38 + Math.floor(i / 4) * 62],
          { over: V1.zeal([32 + (i % 4) * 62, 44 + Math.floor(i / 4) * 62], id), bar: true },
          V1,
        ),
      ),
      air: ZEALS.map((id, i) =>
        zoomLabel(32 + (i % 4) * 62, 78 + Math.floor(i / 4) * 62, SKILL[id].short),
      ).join(""),
    }),
    zoomRow([
      {
        me: {
          over:
            STACK.map((id) => V1.zeal([32, 118], id)).join("") +
            earthStatusVocab(1).earthPlates([32, 118], rnd).over,
        },
        label: "stack and crust",
      },
      {
        me: { over: STACK.map((id) => V1.zeal([106, 118], id)).join("") },
        them: { over: hexHalo([144, 109], 1) },
        label: "stack, hexed foe",
      },
      {
        me: {
          over: V1.zeal([180, 118], "heart-of-holy-flame") + V1.lamp([180, 118], "spark").over,
        },
        label: "zeal and lamp",
      },
    ]),
    zoomRow([
      {
        me: { over: V1.zeal([32, 118], "heart-of-holy-flame") },
        air: (c, t, K) => K.flash(c, REACH.nearby * 0.5, 1),
        label: "cast: ring at rest",
      },
      { me: { over: V1.zeal([106, 118], "heart-of-holy-flame") }, label: "worn: laid whole" },
      {
        me: { over: V1.wash([180, 118], 0.5) + V1.tell([180, 118], "heart-of-holy-flame", 0.5) },
        air: (c, t, K) => K.endRing(c, REACH.nearby * 0.5, 1),
        label: "end: dims in place",
      },
    ]),
  ],
  [
    "Load: an 8v8 with three Dervishes on Pious Renewal every 8 s. Per cycle each costs a wash arriving (one gradient fill), an end beat (a fading fill, a tell moving, three motes) and a bloom: a few sprites a second across the team. Mystic Vigor on a scythe at 1.33 swings a second is a flare and a bloom per hit, the dearest thing here, and still one bloom. Nothing on the ground persists.",
    "All nine at 1 px per unit on nine Dervishes, each with her bar. What reads at this size: the wash (lit rim), a point or two on the lower rim, elite gold against gold at the bottom and the left, and a tongue's length against a bead's roundness where the pieces are two. Which of the nine is a zoom question; that she wears Mysticism and how much is not.",
    "The stack with its crust; the stack beside a hexed foe (the renderer's violet halo is the hex's, on the foe, outside its rim; nothing of a zeal is violet or outside a rim); the D/Mo. Three ways a lit Dervish stands next to something else that is a ring or a light, and the zeal is the one inside the rim, lower half.",
    "Reduced motion: the wash laid whole at the cast, the burst ring at rest at its full reach for 0.3 s, the tell lit at once; the end dims in place, wash and tell fading together, no rise, no motes; an end that strikes shows its ring at rest at the reach; an engine's flare is a still white core for 0.4 s; the bloom opens at full size. Floats, cues and bars are the renderer's, already still.",
  ],
);

// ---- layout ---------------------------------------------------------------------------------
const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["the cast, or the burst", "worn", "what it gives, or the end", "at game zoom"];
/** @type {string[]} */
const longCaptions = [];
const checkCaption = (
  /** @type {number} */ ri,
  /** @type {number} */ bi,
  /** @type {string} */ cap,
) => {
  const n = wrapCaption(cap, PW, 11).length;
  if (n > CAPTION_LINES)
    longCaptions.push(
      `row ${String(ri)} panel ${String(bi)}: ${String(n)} lines: ${cap.slice(0, 48)}`,
    );
};
let boardBody = "";
rows.forEach((r, ri) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${r.name}`, 13, "#d8dde3");
  r.beats.forEach((art, bi) => {
    checkCaption(ri, bi, r.captions[bi]);
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, r.captions[bi], ri * 100 + bi, STUDY)}</g>`;
  });
});
/**
 * A row past the main ones, each panel on its own floor.
 * @param {number} ri @param {string} title
 * @param {Array<[string, string, { fill: string, dark: string, light: string }]>} extras
 */
const extraRow = (ri, title, extras) => {
  const y = TOP + ri * ROW_H;
  boardBody += text(LEFT, y + 12, `${String(ri)}. ${title}`, 13, "#d8dde3");
  extras.forEach(([art, cap, floor], bi) => {
    checkCaption(ri, bi, cap);
    const x = LEFT + bi * (PW + GAP);
    boardBody += `<g transform="translate(${f(x)} ${f(y + 18)})">${panel(0, 0, PW, PH, art, cap, ri * 100 + bi, floor)}</g>`;
  });
};
/** The kit on a floor: the stack worn, a flash cast beside it, an end with its payoff, all at study zoom. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([52, 96]);
  const b = /** @type {Pt} */ ([150, 76]);
  const c = /** @type {Pt} */ ([80, 180]);
  const d = /** @type {Pt} */ ([190, 160]);
  return scene({
    ground: V.flash(b, REACH.adjacent, 1),
    actors: [
      her(a, b, { over: STACK.map((id) => V.zeal(a, id)).join("") }),
      her(b, d, { over: V.zeal(b, "mystic-corruption", 0.9) }),
      her(c, d, { over: V.zealEnd(c, "pious-renewal", 0.5) }),
      foe(d, { over: cue(d, CUE.disease) }),
    ],
    air: V.payMotes(c, "pious-renewal", rnd, 0.6) + V.payBloom(c, 24, 0.8, rnd),
  });
};
/** The ladder on a floor at the close-up zoom: all nine tells on one body. */
const ladderOn = () =>
  closeUp({ me: { real: true, over: VC.wash(CU) + ZEALS.map((id) => VC.tell(CU, id)).join("") } });
extraRow(rows.length, "Floors: the kit on grass, hall, snow and the heavenly floor", [
  [
    kitOn(),
    "Grass (Training Ground): the wash's light sits on a dark olive; the tells are gold on it; the ring is gold on green.",
    TRAIN,
  ],
  [
    kitOn(),
    "Hall: the same on warm grey. The brass ring and the wash are the two warm things on a body here, one outside the rim, one inside.",
    HALL,
  ],
  [
    kitOn(),
    "Snow: a pale floor. In play there is no disc under her: the wash goes where no sprite covers it, and each tell sits in a seat of the body's dark, so it carries on grey; the ring's warm edge carries on white, as every Holy ring.",
    SNOW,
  ],
  [
    kitOn(),
    "The heavenly floor, pale cream: the worst case. The wash is lost off the sprite here; the seats carry the tells (gold against its seat 8.0, the elite's 6.1; bare, 1.3 and 1.7) and the ring keeps its warm edge #a87a2a outside the light. The motes are 1 u and few.",
    HEAVENLY,
  ],
]);
extraRow(
  rows.length + 1,
  "Floors: the ladder at 3.4x on the ground a figure really has: no disc, the shadow lower right, the sprite over the marks",
  [
    [
      ladderOn(),
      "Grass: no disc. The shadow (half black; centre 0.24 r, 0.21 r; half-axes 0.95 r, 0.70 r) lies lower right, and the sprite, a stand-in 0.9 r wide, covers the slots under it. Nine tells, each in its seat.",
      TRAIN,
    ],
    [
      ladderOn(),
      "Hall: the same. Slots 6 to 8 lie on bare floor and slot 5 on the shadow's edge; the seats carry them, and on the shadow they vanish into it.",
      HALL,
    ],
    [
      ladderOn(),
      "Snow: the wash shows on the shadow and faintly on the grey; off the sprite it is nearly gone. The seats carry the tells where the floor is bare.",
      SNOW,
    ],
    [
      ladderOn(),
      "Heavenly: the wash is gone off the sprite. A tell on bare cream sits on its seat and reads, the elite's darker gold too; the ring's warm edge carries on cream.",
      HEAVENLY,
    ],
  ],
);
if (longCaptions.length > 0) {
  throw new Error(`captions over ${String(CAPTION_LINES)} lines:\n  ${longCaptions.join("\n  ")}`);
}
const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(W)}" height="${String(H)}" viewBox="0 0 ${String(W)} ${String(H)}">` +
  `<rect width="100%" height="100%" fill="${C.bg}"/>` +
  text(
    LEFT,
    26,
    "Holy zeal study (#5986): Mysticism board E, the zeals, the flash lights and what they give back (Dervish, epic #5273)",
    15,
  ) +
  text(
    LEFT,
    44,
    `${f(S)} px/unit (bodies ${f(R)} px); close-ups 3.4x, game 1 px/unit. E1: the wash, the tells, the four flashes and their ends; E2: the engines and the payoffs. Ring, floats, cues, bars, halo: the renderer's`,
    10,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 58, h, 9, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 30,
    `wash: light ${HOLY.light} at 0.36, r-3.5 to r · tells: gold ${HOLY.gold}, elite ${HOLY.eliteGold}, flared ${HOLY.core} · motes ${HOLY.mote} · ring: light over edge ${HOLY.edge} · brass ${TONE.brass}: the renderer's`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 14,
    "tongue: harm out · bead: energy back · bar: health back · hollow: a removal · slots 0 to 8 right to left over the bottom · a ray means she cast, a ring with no ray means it ended",
    10,
    C.inkDim,
  ) +
  "</svg>";
const { out, bytes } = render("5273-holy-zeal-study", svg, W);
console.log(
  `${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)} (svg ${String(svg.length)} bytes)`,
);
