// Holy pious study (#6012): Mysticism board G of #5273, the nine Mysticism
// skills that are neither enchantments nor forms, on a Dervish: three steel
// attacks (the scythe's reap, its edge lit while she is enchanted, and a
// crescent of light alone), two touches (one that takes from both, one that
// gives), three stances on the Warrior's band edged in sand, and the held
// light of Extend Enchantments. Every mark is `holy-pious-vocab.mjs`,
// stacked on board E's zeals, the scythe's reap and release and the
// Warrior's stance marks.
//
// Row 0 is the marks; rows 1 to 9 one skill each: the plain case, the paid
// or enchanted one, a close-up or an end, and the same at game zoom (1 px
// per unit, bars on). Rows 10 to 12 are the stack, what reads apart and the
// load; row 13 the kit on four floors.
//
//   node scripts/assets/5273-holy-pious-study.mjs
//
// writes docs/art/5273-holy-pious-study.png. Throws if a caption runs past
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
import { arcaneTempoVocab } from "./arcane-tempo-vocab.mjs";
import { earthDustVocab } from "./earth-dust-vocab.mjs";
import { holyCleanseVocab } from "./holy-cleanse-vocab.mjs";
import { holyPiousVocab } from "./holy-pious-vocab.mjs";
import { spiritMendVocab } from "./spirit-mend-vocab.mjs";
import { steelReleaseVocab } from "./steel-release-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof holyPiousVocab>} Vocab */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = holyPiousVocab(S);
/** The close-up zoom. */
const CZ = 3.4;
const VC = holyPiousVocab(CZ);
const V1 = holyPiousVocab(1);
const V24 = holyPiousVocab(2.4);
const WIPE = holyCleanseVocab(S);
const REL = steelReleaseVocab(S);
const MEND = spiritMendVocab(S);
const TEMPO = arcaneTempoVocab(S);
const { BODY, HOLY, TONE, TRAIN, HALL, SNOW, HEAVENLY } = V;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_HEAL = "#7ee787";
const FLOAT_DAMAGE = "#ff7b72";
/** The renderer's condition cues as this board stands them in. */
const CUE = { bleeding: "#c0392b", cracked: "#b9bec6" };
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
const rnd = prng(6012);

// ---- the figure ------------------------------------------------------------------------
/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, ring?: boolean,
 *   down?: boolean, real?: boolean, front?: string, bar?: boolean, health?: number, fade?: number }} Actor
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
 * The sprite: not ours to draw, so a stand-in, 0.9 r wide, standing on the
 * body point, with the team ring. `front` marks (`paintOver`) lie over it.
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
  const K = holyPiousVocab(Z);
  const { x, y } = o;
  const r = BODY * Z;
  let s = o.under ?? "";
  if (o.down) s += K.fallen([x, y], o.team);
  else if (o.real) s += realShadow(x, y, Z);
  else s += body(x, y, Z, o.team, BODY);
  s += o.over ?? "";
  if (o.ring && !o.down) s += K.enchantRing([x, y]);
  if (o.real && !o.down) s += realSprite(x, y, Z, o.team);
  s += o.front ?? "";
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
const ME = /** @type {Pt} */ ([96, 118]);
/** A foe at melee range. */
const FOE = /** @type {Pt} */ ([150, 94]);
/** An ally across the panel, for the gift. */
const PAL = /** @type {Pt} */ ([196, 92]);
/** Four Dervishes, each with a foe on another side of her. @type {Array<[Pt, Pt]>} */
const QUAD = [
  [
    [52, 60],
    [90, 50],
  ],
  [
    [196, 60],
    [158, 50],
  ],
  [
    [52, 156],
    [86, 176],
  ],
  [
    [196, 156],
    [162, 176],
  ],
];
/** Board C's dust hem at `c`. @param {Pt} c @param {number} Z */
const hemAt = (c, Z) => earthDustVocab(Z).hem(c, rnd);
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

// ---- the close-up ------------------------------------------------------------------------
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

// ---- the figures this board repeats ------------------------------------------------------
/** The way she faces or runs in the stance panels. */
const EAST = /** @type {Pt} */ ([1, 0]);
/** A scythe attack as it lands: her with the swing, the scythe in it. @param {string} blow @param {{ ring?: boolean, under?: string, air?: string, foe?: Partial<Actor> }} [o] */
const blowPanel = (blow, o = {}) =>
  scene({
    ground: o.under ?? "",
    actors: [{ x: ME[0], y: ME[1], team: C.friend, ring: o.ring ?? false }, foe(FOE, o.foe ?? {})],
    air: blow + (o.air ?? ""),
  });
/** Three small scenes at 1 px per unit, 76 px apart, `t` a foe or an ally at melee. @param {Array<{ me?: Partial<Actor>, them?: Partial<Actor> | null, rest?: boolean, ground?: (c: Pt, t: Pt) => string, air?: (c: Pt, t: Pt) => string, label: string }>} three */
const trio = (three, y = 112) =>
  scene({
    Z: 1,
    ground: three
      .map((e, i) => (e.ground ? e.ground([26 + i * 76, y], [64 + i * 76, y - 12]) : ""))
      .join(""),
    actors: three.flatMap((e, i) => {
      const c = /** @type {Pt} */ ([26 + i * 76, y]);
      const t = /** @type {Pt} */ ([c[0] + 38, y - 12]);
      const out = [
        (e.rest ?? true)
          ? her(c, t, { ring: false, ...(e.me ?? {}) }, V1)
          : /** @type {Actor} */ ({ x: c[0], y: c[1], team: C.friend, ...(e.me ?? {}) }),
      ];
      if (e.them !== null) out.push(foe(t, e.them ?? {}));
      return out;
    }),
    air: three
      .map((e, i) => {
        const c = /** @type {Pt} */ ([26 + i * 76, y]);
        return (
          (e.air ? e.air(c, [c[0] + 38, y - 12]) : "") + zoomLabel(44 + i * 76, y + 60, e.label)
        );
      })
      .join(""),
  });
/** What a stance puts on her: the renderer's band, and its mark over it. @param {Pt} c @param {string} mark */
const stanced = (c, mark, K = V) => K.band(c) + mark;
/** The spot in the three small scenes. @param {number} i */
const spot = (i) => /** @type {Pt} */ ([26 + i * 76, 112]);
/** The zeal she wears where a panel needs one. */
const PIOUS = "pious-renewal";

// ---- the rows ------------------------------------------------------------------------------
/** @type {Array<{ name: string, beats: string[], captions: string[] }>} */
const rows = [];
const row = (
  /** @type {string} */ name,
  /** @type {string[]} */ beats,
  /** @type {string[]} */ captions,
) => rows.push({ name, beats, captions });

// 0. the marks
row(
  "The marks: what the pious add to the scythe, the wash and the band",
  [
    scene({
      actors: [
        { x: 60, y: 66, team: C.friend, bar: false },
        { x: 112, y: 48, team: C.foe, bar: false },
        { x: 150, y: 150, team: C.friend, bar: false },
        { x: 202, y: 132, team: C.foe, bar: false },
      ],
      air:
        V.piousReap([60, 66], [[112, 48]], { lit: true }) +
        V.lightReap([150, 150], [[202, 132]]) +
        ctext(182, 60, "the lit edge", 8) +
        ctext(60, 168, "the light crescent", 8),
    }),
    scene({
      actors: [
        { x: 66, y: 108, team: C.foe, bar: false },
        { x: 178, y: 108, team: C.foe, bar: false },
      ],
      air:
        V.takenLight([66, 108], [20, 124], 0.15) +
        V.takenLight([178, 108], [132, 124], 0.7) +
        ctext(66, 156, "taken, at 0.1 s", 8) +
        ctext(178, 156, "going out upward", 8),
    }),
    scene({
      actors: [58, 128, 198].map((x) => ({
        x,
        y: 104,
        team: C.friend,
        bar: false,
        over: stanced(
          [x, 104],
          x === 58
            ? V.furyTeeth([x, 104], EAST)
            : V.hasteStride([x, 104], EAST, { run: x === 198 }),
        ),
      })),
      air:
        ctext(58, 156, "teeth, sand", 8) +
        ctext(128, 156, "stride, sand", 8) +
        ctext(198, 156, "the run, lit", 8),
    }),
    closeUp({
      me: { ring: false, over: VC.held(CU) },
      air: (c) => ctext(c[0], c[1] + VC.R + 24, "the held light, no edge, no heart", 8),
    }),
  ],
  [
    "The lit edge: A's crescent as it is, its outer edge in Holy's light #ffe9b0 over the warm edge #a87a2a where it is steel. The attack was struck by an enchanted Dervish. The light crescent: the same path, filled with light, no steel, no sand, no ghosts: a blow whose weapon does no damage.",
    "The taken light: a foe's enchantment going out. An arc of light on the rim away from her lifts 0.35 r and thins to nothing in 0.2 s, the way a zeal's light goes out on its own wearer. No sliver peeled (that is A's steel strip), no smudge wiped (that is the Monk's help).",
    "The Warrior's teeth and stride on the renderer's stance band, their lit edge in the Dervish's sand #e0a040 where the Warrior's is pale steel. Pious Haste paid with an enchantment has the same stride with its edge in Holy's light. Nothing else moves, so the shape still says swing or speed.",
    "The held light: a soft round glow 5.5 u across the chest, brightest at its middle, no white heart (that is a lamp), no outline (that is harm), inside the wash's inner edge so both can be worn. It is a light waiting, so it does not move until it is spent.",
  ],
);

// 1. Mystic Sweep
row(
  "Mystic Sweep: the reap, its edge lit when she is enchanted",
  [
    blowPanel(V.piousReap(ME, [FOE]) + float(FOE, "-41", FLOAT_DAMAGE)),
    blowPanel(V.piousReap(ME, [FOE], { lit: true }) + float(FOE, "-51", FLOAT_DAMAGE), {
      ring: true,
    }),
    scene({
      Z: 2.4,
      actors: [
        { x: 78, y: 88, team: C.friend, ring: true, bar: false },
        { x: 176, y: 54, team: C.foe, bar: false },
      ],
      air: V24.piousReap([78, 88], [[176, 54]], { lit: true }),
    }),
    trio([
      { rest: false, air: (c, t) => V1.piousReap(c, [t]), label: "bare" },
      {
        rest: false,
        me: { ring: true },
        air: (c, t) => V1.piousReap(c, [t], { lit: true }),
        label: "enchanted",
      },
      {
        rest: false,
        me: { ring: true, over: V1.zeal(spot(2), PIOUS) },
        air: (c, t) => V1.piousReap(c, [t], { lit: true }),
        label: "in a zeal",
      },
    ]),
  ],
  [
    "No enchantment on her: A's reap and A's bite, nothing of Holy. The attack is melee class and not scythe class, but the crescent is drawn all the same, as Pious Assault and Twin Moon Sweep already are: the frame does not say what she holds, and one swing has one look.",
    "Enchanted by anyone (the condition is any enchantment, not a Dervish one): the crescent's outer edge is Holy's light. The bonus damage is inside the one red float, so the edge is the only thing that says it was paid. The enchantment stays on her: no grains leave.",
    "The lit edge at 2.4x. The light lies over the warm edge #a87a2a, so it carries on a pale floor; the crescent's body stays steel and the sand stays at its tail. It is the edge that landed, so it is gone with the crescent, 0.3 s.",
    "Game zoom: a grey crescent, a gold-edged one, and the same out of a zeal's wash. The edge is 2.4 u wide and reads as gold at this size. Needs the number of enchantments on the caster as the strike arrived, which the frame has for each hit and not yet for her.",
  ],
);

// 2. Banishing Strike
row(
  "Banishing Strike: a crescent of light, and the judgement on a summoned body",
  [
    blowPanel(V.lightReap(ME, [FOE]) + float(FOE, "-50", FLOAT_DAMAGE)),
    blowPanel(V.lightReap(ME, [FOE]) + float(FOE, "-100", FLOAT_DAMAGE), {
      under: V.judge(FOE),
    }),
    scene({
      Z: 2.4,
      actors: [
        { x: 78, y: 88, team: C.friend, bar: false },
        { x: 176, y: 54, team: C.foe, bar: false },
      ],
      air: V24.lightReap([78, 88], [[176, 54]]),
    }),
    trio([
      { rest: false, air: (c, t) => V1.lightReap(c, [t]), label: "a player" },
      {
        rest: false,
        ground: (_c, t) => V1.judge(t),
        air: (c, t) => V1.lightReap(c, [t]),
        label: "a minion, a spirit",
      },
      {
        rest: false,
        air: (c, t) => V1.piousReap(c, [t], { lit: true }),
        label: "a lit steel reap",
      },
    ]),
  ],
  [
    "The weapon does no damage; 50 holy does. So the crescent has no steel in it: A's path filled with light, its outer edge near white, its inner edge warm. No sand, no ghosts and no bite: no blade went in. The path is what keeps it a scythe's.",
    "On a summoned body, a minion or a binding spirit, the damage doubles and the judgement ray lands on its feet with its small ring: Smiting's own mark, once, from the sky. The ray is Holy judging the undead, the crescent is who called it. A Monk's smite has the ray and no crescent.",
    "The light crescent at 2.4x. Fill at 0.6 so the bodies under it stay readable; the edge #a87a2a at 0.9 u is what holds it on snow and cream. It lives as long as A's crescent, 0.3 s, and fades whole: light leaves no dust.",
    "Game zoom: on a player, on a minion, and beside Mystic Sweep's lit reap. Grey with a gold edge against gold all through: steel blessed against light alone. The ray at this size is the thin line over the foe. A hit does not say it is summoned yet: a gap.",
  ],
);

// 3. Aura Slicer
row(
  "Aura Slicer: the reap that bleeds, lit when it also cracks",
  [
    blowPanel(V.piousReap(ME, [FOE]) + float(FOE, "-31", FLOAT_DAMAGE) + cue(FOE, CUE.bleeding)),
    blowPanel(
      V.piousReap(ME, [FOE], { lit: true }) +
        float(FOE, "-31", FLOAT_DAMAGE) +
        cue(FOE, CUE.bleeding) +
        cue(FOE, CUE.cracked, S, 1),
      { ring: true },
    ),
    scene({
      actors: [her(ME, FOE, { ring: true }), foe(FOE)],
      air: cue(FOE, CUE.bleeding) + cue(FOE, CUE.cracked, S, 1),
    }),
    trio([
      {
        rest: false,
        air: (c, t) => V1.piousReap(c, [t]) + cue(t, CUE.bleeding, 1),
        label: "bleeding",
      },
      {
        rest: false,
        me: { ring: true },
        air: (c, t) =>
          V1.piousReap(c, [t], { lit: true }) + cue(t, CUE.bleeding, 1) + cue(t, CUE.cracked, 1, 1),
        label: "and cracked",
      },
      {
        me: { ring: true },
        air: (_c, t) => cue(t, CUE.bleeding, 1) + cue(t, CUE.cracked, 1, 1),
        label: "0.4 s later",
      },
    ]),
  ],
  [
    "Not enchanted: the reap and the bite, Bleeding for 13 s. The condition's look and its cue by the bar are the renderer's and the conditions'; the crescent adds no red. It costs adrenaline and has no recharge, so this can come more often than any other blow here.",
    "Enchanted: Cracked Armor as well, and the same lit edge as Mystic Sweep. One rule for both: gold on the edge means her enchantment paid. This one needs nothing new: the hit's applied list holds cracked-armor exactly when she was enchanted.",
    "After the blow: nothing of ours stays. The foe wears the two conditions in their own looks, and the Dervish keeps her enchantment and its brass ring. The two cues here stand in for the renderer's.",
    "Game zoom: the plain reap, the lit one, and what is left. Beside Mystic Sweep the look is the same on purpose: a second shape would teach a difference that the cues and the float already show.",
  ],
);

// 4. Rending Touch
row(
  "Rending Touch: her light goes, then the foe's",
  [
    scene({
      actors: [her(ME, FOE, { ring: false }), foe(FOE)],
      air: float(FOE, "-55", FLOAT_DAMAGE) + ctext(125, 200, "nothing worn: the cold alone", 8),
    }),
    scene({
      actors: [her(ME, FOE, { over: V.wash(ME, 0.5) }), foe(FOE, { ring: true })],
      air: V.release(ME, { k: 0.55, others: [FOE] }) + float(FOE, "-55", FLOAT_DAMAGE),
    }),
    scene({
      actors: [her(ME, FOE, { ring: false }), foe(FOE)],
      air: V.release(ME, { k: 0.9, others: [FOE] }) + V.takenLight(FOE, ME, 0.45),
    }),
    trio([
      { air: (_c, t) => float(t, "-55", FLOAT_DAMAGE, 1), label: "nothing worn" },
      {
        air: (c, t) => V1.release(c, { k: 0.8, others: [t] }),
        label: "foe had none",
      },
      {
        air: (c, t) => V1.release(c, { k: 0.8, others: [t] }) + V1.takenLight(t, c, 0.3),
        label: "both lose one",
      },
    ]),
  ],
  [
    "The 0.75 s cast is the renderer's bar. Nothing worn: 55 cold damage and no more. The float and the flash are the hit; the study adds no frost, since a Holy skill with a cold number is not Water's. The missing grains say the price was not paid.",
    "At 0 s of the land: her Dervish enchantment leaves. B's fourteen sand grains run off her, the same as on a scythe's hit, with no swing under them, and what she wore ends with no beat of its own. The sim removes hers first, so it is drawn first.",
    "At 0.1 s: the foe's enchantment goes out upward off its far rim. Both are done by 0.3 s. Two different marks, because they are two different things: she spent hers (grains, matter let go), the foe's was put out (light, gone up). The two strikes of adrenaline are the skill bar's.",
    "Game zoom, the three cases: the number alone; grains alone, when the foe wore nothing; grains and the light going out. The frame tells them apart by casterRemoved on her and removedEnchantments on the hit, and nothing else is read.",
  ],
);

// 5. Imbue Health
row(
  "Imbue Health: light from her body into an ally's",
  [
    scene({
      actors: [her(ME, PAL, { ring: false, over: V.giftFrom(ME, 0) }), ally(PAL, { health: 0.4 })],
      air: V.giftMotes(ME, PAL, 0.25),
    }),
    scene({
      actors: [
        her(ME, PAL, { ring: false, over: V.giftFrom(ME, 0.5) }),
        ally(PAL, { health: 0.4 }),
      ],
      air: V.giftMotes(ME, PAL, 0.8),
    }),
    scene({
      actors: [her(ME, PAL, { ring: false }), ally(PAL, { health: 0.8 })],
      air: V.giftBloom(PAL, 197, 0.9, rnd) + float(PAL, "+197", FLOAT_HEAL),
    }),
    scene({
      Z: 1,
      actors: [
        her([40, 112], [96, 88], { ring: false, over: V1.giftFrom([40, 112], 0.3) }, V1),
        ally([104, 84], { health: 0.5 }),
        ally([204, 104], { health: 0.9 }),
      ],
      air:
        V1.giftMotes([40, 112], [104, 84], 0.7) +
        V1.giftBloom([204, 104], 197, 0.9, rnd) +
        float([204, 104], "+197", FLOAT_HEAL, 1) +
        ctext(70, 160, "the crossing", 8) +
        ctext(204, 160, "the landing", 8),
    }),
  ],
  [
    "At 0 s, as the heal arrives: a wash lights in her, brighter than a worn zeal's, whether or not she wears one. The heal is a share of her own health, so the light is seen to come out of her body. Nothing falls from the sky and nothing is charged on the ground.",
    "To 0.2 s: seven motes cross from her chest to the ally's in a low arc as the wash goes out. It costs her no health, so nothing is torn, no red, and her bar does not move. A long throw takes the same 0.2 s: the motes only fly faster.",
    "At 0.2 s: the Monk's answer bloom on the ally's chest, sized by the heal (4 u and a unit per 18 health, at most 300 health). The bloom is borrowed because a heal received looks one way in this game; who sent it is told by where it came from.",
    "Game zoom: the crossing and the landing. On an ally already full the sim sends no event; the art plays anyway, at the smallest bloom, so a wasted cast is seen as a cast. A Monk's heal is the same bloom under a column from the sky: here there is no column.",
  ],
);

// 6. Heart of Fury
row(
  "Heart of Fury: three teeth, edged in sand",
  [
    scene({
      actors: [her(ME, FOE, { ring: false, over: stanced(ME, V.furyTeeth(ME, EAST)) }), foe(FOE)],
    }),
    closeUp({
      me: { ring: false, over: stanced(CU, VC.furyTeeth(CU, EAST), VC) },
    }),
    scene({
      actors: [
        her([70, 116], [130, 116], {
          ring: false,
          over: stanced([70, 116], V.furyTeeth([70, 116], EAST)),
        }),
        {
          x: 180,
          y: 116,
          team: C.friend,
          over: stanced([180, 116], V.warriorTeeth([180, 116], EAST)),
        },
      ],
      air: ctext(70, 170, "Dervish", 8) + ctext(180, 170, "Warrior", 8),
    }),
    trio([
      {
        me: { over: stanced(spot(0), V1.furyTeeth(spot(0), EAST), V1) },
        label: "heart of fury",
      },
      {
        me: { over: stanced(spot(1), V1.furyTeeth(spot(1), EAST), V1) },
        rest: false,
        air: (c, t) => V1.piousReap(c, [t]),
        label: "a swing in it",
      },
      {
        me: { ring: true, over: stanced(spot(2), V1.furyTeeth(spot(2), EAST), V1) },
        label: "and enchanted",
      },
    ]),
  ],
  [
    "Taken with no cast, 4 adrenaline: the band and three teeth at once, with the Warrior board's one pale ring leaving the band. Attacks 25% faster for 8 s. The band is the renderer's; the teeth stand off its front, toward where she faces, and turn with her.",
    "Worn, 3.4x: the Warrior's plain teeth, iron outline and steel fill, with the lit side in sand #e0a040. The sand is the Dervish's accent on her scythe, so the mark belongs to her weapon. No Holy light: the skill has none in it.",
    "Beside a Warrior's Frenzy or Flail teeth: the same shape for the same thing, faster swings, so a player who has learned one reads the other. The Warrior's extras (nicks, drag, claws) are not here, because she pays none of those prices.",
    "Game zoom: worn, with a swing over it, and with the brass ring outside the band. The end is the stances' plain fade, 0.3 s, whether it runs out or another stance takes its place: the wire says nothing about the second.",
  ],
);

// 7. Pious Haste
row(
  "Pious Haste: the stride, lit when an enchantment paid for it",
  [
    scene({
      actors: [
        {
          x: 140,
          y: 112,
          team: C.friend,
          over: V.streaks([140, 112], EAST) + stanced([140, 112], V.hasteStride([140, 112], EAST)),
        },
      ],
    }),
    scene({
      actors: [
        {
          x: 140,
          y: 112,
          team: C.friend,
          over:
            V.streaks([140, 112], EAST) +
            stanced([140, 112], V.hasteStride([140, 112], EAST, { run: true })),
        },
      ],
      air: V.release([140, 112], { k: 0.7 }),
    }),
    closeUp({
      me: {
        ring: false,
        over: stanced(CU, VC.hasteStride(CU, EAST, { run: true }), VC),
      },
      facing: [230, 60],
    }),
    trio([
      {
        them: null,
        me: { over: stanced(spot(0), V1.hasteStride(spot(0), EAST), V1) },
        label: "a quarter faster",
      },
      {
        them: null,
        me: { over: stanced(spot(1), V1.hasteStride(spot(1), EAST, { run: true }), V1) },
        air: (c) => V1.release(c, { k: 0.7 }),
        label: "paid: half faster",
      },
      {
        them: null,
        me: {
          over: stanced(spot(2), V1.hasteStride(spot(2), EAST, { run: true, moving: false }), V1),
        },
        label: "paid, standing",
      },
    ]),
  ],
  [
    "Nothing to lose: 25% faster for 5.8 s. The Warrior's stride at the band's back, edged sand, pointing the way she runs, over the renderer's streaks. It turns with the walk, never with the facing.",
    "A Dervish enchantment lost: 50% faster. The same grains as any spend run off her as the stance is taken, with no swing and no cast, and the stride's edge is Holy's light for as long as it lasts: the light she gave up is what carries her.",
    "The run at 3.4x: light #ffe9b0 on the two spurs' leading edges, steel inside, iron round it. One mark for two statuses: the sim puts the base stance on and then the run over it in one message, and the client only ever sees the second one worn.",
    "Game zoom: sand, light, and the lit stride folded to one spur while she stands. The two speeds tell themselves by the running; the edge says why. A foe reading it knows an enchantment is gone and how long the chase will be.",
  ],
);

// 8. Pious Fury
row(
  "Pious Fury: two teeth, and the grains that made it long",
  [
    scene({
      actors: [
        her(ME, FOE, { ring: false, over: stanced(ME, V.furyTeeth(ME, EAST, 2)) }),
        foe(FOE),
      ],
      air: ctext(125, 200, "nothing worn: 4 s", 8),
    }),
    scene({
      actors: [
        her(ME, FOE, { ring: false, over: stanced(ME, V.furyTeeth(ME, EAST, 2)) }),
        foe(FOE),
      ],
      air:
        V.release(ME, { k: 0.7, others: [FOE] }) + ctext(125, 200, "an enchantment lost: 8 s", 8),
    }),
    closeUp({
      me: { ring: false, over: stanced(CU, VC.furyTeeth(CU, EAST, 2), VC) },
    }),
    trio([
      {
        me: { over: stanced(spot(0), V1.furyTeeth(spot(0), EAST, 2), V1) },
        label: "pious fury",
      },
      {
        me: { over: stanced(spot(1), V1.furyTeeth(spot(1), EAST, 2), V1) },
        air: (c, t) => V1.release(c, { k: 0.7, others: [t] }),
        label: "paid at the taking",
      },
      {
        me: { over: stanced(spot(2), V1.furyTeeth(spot(2), EAST), V1) },
        label: "heart of fury",
      },
    ]),
  ],
  [
    "Nothing to lose: attacks 25% faster for 4 s. Two teeth where Heart of Fury has three: the same speed, but the smaller stance. The count is a detail for a close look; both are read as sand teeth, faster swings.",
    "A Dervish enchantment lost: the same stance for 8 s. B's grains leave her at the taking, and that is the whole tell. The long form is not marked on the band: it does the same thing at the same strength, and the time left is no foe's to read off a mark.",
    "Worn, 3.4x: two teeth 0.45 rad apart, centred on the front as the three are. Not lit in Holy's light as the run is: the run is a different strength and this is not, and a lit edge that meant only 'longer' would teach the wrong lesson.",
    "Game zoom: the short one, the paid one at its first tenth of a second, and Heart of Fury's three. The payoff of what she lost (Pious Renewal's energy and health, say) arrives in its own message and is E's to draw.",
  ],
);

// 9. Extend Enchantments
row(
  "Extend Enchantments: a light held, and let into the next prayer",
  [
    scene({ actors: [her(ME, FOE, { ring: false, over: V.held(ME) }), foe(FOE)] }),
    scene({
      actors: [her(ME, FOE, { ring: false, over: V.heldSpend(ME, 0.6) }), foe(FOE)],
      air: castBar(ME, 0.1),
    }),
    closeUp({ me: { ring: true, over: VC.zeal(CU, PIOUS) + VC.held(CU) } }),
    trio([
      { them: null, me: { over: V1.held(spot(0)) }, label: "held" },
      {
        them: null,
        me: { over: V1.heldSpend(spot(1), 0.6) },
        air: (c) => castBar(c, 0.1, 1),
        label: "spent as a cast starts",
      },
      { them: null, me: { ring: true, over: V1.zeal(spot(2), PIOUS) }, label: "the prayer worn" },
    ]),
  ],
  [
    "Worn up to 10 s: a soft light held at the chest. It opens from nothing in 0.2 s and stays still. No brass ring: this is a skill effect and not an enchantment, so nothing can strip it, and the picture does not promise that it can.",
    "Spent: the light runs out from the chest into the rim, 0.3 s, and goes. It happens as the next Dervish enchantment's cast starts, since the sim takes the charge with the cost. The wash of the prayer then lights where the held light went. Interrupted, the charge is gone all the same.",
    "Held beside a zeal at 3.4x: the glow fills the middle, the wash the rim, the tells their slots, and the dark between them keeps the three apart. An enchantment she already wore spends nothing; only the next one does.",
    "Game zoom: held, spent, and the prayer it lengthened. The enchantment looks as it always does: longer is not a look. If the charge runs out unused, it fades where it is in 0.3 s and never reaches the rim: spentBy is null.",
  ],
);

// 10. the stack
row(
  "The stack: held light, wash, hem, band and a Monk's lamp on one Dervish",
  [
    closeUp({
      me: {
        over:
          VC.wash(CU) +
          VC.tell(CU, "pious-renewal") +
          VC.tell(CU, "mystic-vigor") +
          VC.held(CU) +
          stanced(CU, VC.furyTeeth(CU, EAST), VC),
      },
    }),
    closeUp({
      me: {
        over:
          VC.lamp(CU, "spark").over +
          VC.held(CU) +
          stanced(CU, VC.hasteStride(CU, EAST, { run: true }), VC),
      },
      facing: [230, 60],
    }),
    closeUp({
      me: {
        over: hemAt(CU, CZ) + VC.held(CU) + stanced(CU, VC.furyTeeth(CU, EAST, 2), VC),
        bar: true,
      },
    }),
    scene({
      actors: [
        {
          x: ME[0],
          y: ME[1],
          team: C.friend,
          ring: true,
          over: V.zeal(ME, PIOUS) + V.held(ME) + stanced(ME, V.furyTeeth(ME, EAST)),
        },
        foe(FOE),
      ],
      air: V.piousReap(ME, [FOE], { lit: true }),
    }),
  ],
  [
    "Pious Renewal, Mystic Vigor, the held light and Heart of Fury: the light at the middle, the wash at the rim, the tells in their slots, the band and its teeth outside, the brass ring over all. Every layer has a radius of its own.",
    "A D/Mo with Vigorous Spirit's lamp, the held light and the run. The lamp sits at the heart side with a white heart and a star; the held light is under it, wider and dimmer, with neither. One light with a heart is a Monk's; one without is hers.",
    "Over board C's dust hem: earth low on the rim, light in the chest, teeth in front of the band. Matter low, light inside, steel out: the three families of a Dervish never share a place.",
    "The busiest moment: a zeal, the held light, Heart of Fury and Mystic Sweep's lit reap. The crescent is over everything for 0.3 s and the rest is worn under it. The lit edge is out at the foe and the worn lights are in her body.",
  ],
);

// 11. reads apart, the touches and the lights
row(
  "Reads apart: whose light, whose removal, whose heal",
  [
    scene({
      actors: [
        { x: 48, y: 104, team: C.foe, bar: false },
        { x: 125, y: 104, team: C.foe, bar: false },
        { x: 202, y: 104, team: C.friend, bar: false },
      ],
      air:
        V.takenLight([48, 104], [2, 120], 0.35) +
        REL.strip([125, 104], [79, 120]) +
        WIPE.paneLift([202, 104], 1, 0.5) +
        ctext(48, 156, "Rending Touch", 8) +
        ctext(125, 156, "Rending Sweep", 8) +
        ctext(202, 156, "Monk, a hex lifted", 8),
    }),
    (() => {
      const monk = V.heal([125, 112], 197, 0.9, rnd);
      return scene({
        ground: monk.under,
        actors: [
          ally([48, 112], { bar: false }),
          ally([125, 112], { bar: false }),
          ally([202, 112], { bar: false }),
        ],
        air:
          V.giftMotes([2, 140], [48, 112], 0.95) +
          V.giftBloom([48, 112], 197, 0.6, rnd) +
          monk.over +
          MEND.mend([202, 112], 0.8, rnd) +
          ctext(48, 166, "Imbue Health", 8) +
          ctext(125, 166, "a Monk's heal", 8) +
          ctext(202, 166, "a Ritualist's", 8),
      });
    })(),
    (() => {
      const echo = TEMPO.tempo([125, 112], "echo");
      const lamp = V.lamp([202, 112], "spark");
      return scene({
        actors: [
          { x: 48, y: 112, team: C.friend, bar: false, over: V.held([48, 112]) },
          { x: 125, y: 112, team: C.friend, bar: false, under: echo.under, over: echo.over },
          { x: 202, y: 112, team: C.friend, bar: false, under: lamp.under, over: lamp.over },
        ],
        air:
          ctext(48, 166, "Extend Ench.", 8) +
          ctext(125, 166, "Mesmer's Echo", 8) +
          ctext(202, 166, "a Monk's lamp", 8),
      });
    })(),
    closeUp({
      me: {
        over: VC.held(CU) + stanced(CU, VC.furyTeeth(CU, EAST), VC),
        bar: true,
      },
      air: (c) => bands(c, CZ) + VC.release(c, { k: 1 }) + castBar(c, 0.7, CZ),
    }),
  ],
  [
    "Three things taken off a body. Rending Touch: light going up off the rim. A scythe's Rending Sweep: a steel sliver peeled, a notch left. The Monk lifting a hex: a violet pane rising off the shoulder of a friend. Two on foes, and the material says which skill did it.",
    "Three heals. Imbue Health: motes in from the side, a bloom. The Monk's: a column from the sky, a bloom, a pool. The Ritualist's: ash climbing from the ground. From her, from above, from below: the direction is the tell and it survives game zoom.",
    "Three things kept for later. Hers: a glow inside the chest, no shape. The Mesmer's Echo: a pink charm with a drawn figure, outside the body over its top. The Monk's lamp: at the heart side, white in the middle. Inside against outside, plain against figured.",
    "The bands (#5883): the held light and its spend stay inside r. The teeth reach r+6.6 at the front, the Warrior's own figure. The grains run to B's reach and are cut where the bar's column is, as on B. The bar, the cast bar and the floats are the renderer's.",
  ],
);

// 12. facings, load, reduced motion
row(
  "The facings, the load and reduced motion",
  [
    scene({
      Z: 1,
      actors: Array.from({ length: 8 }, (_, i) => {
        const c = /** @type {Pt} */ ([36 + (i % 4) * 59, 70 + Math.floor(i / 4) * 80]);
        const a = (i * Math.PI) / 4;
        const v = /** @type {Pt} */ ([Math.cos(a), Math.sin(a)]);
        const mark = i % 2 === 0 ? V1.furyTeeth(c, v) : V1.hasteStride(c, v, { run: i % 4 === 1 });
        return her(
          c,
          [c[0] + v[0] * 40, c[1] + v[1] * 40],
          { ring: false, over: V1.held(c) + stanced(c, mark, V1) },
          V1,
        );
      }),
    }),
    scene({
      Z: 1,
      actors: QUAD.flatMap(([c, t]) => [
        { x: c[0], y: c[1], team: C.friend, ring: true, health: 0.85 },
        foe(t),
      ]),
      air: QUAD.map(([c, t]) => V1.piousReap(c, [t], { lit: true })).join(""),
    }),
    scene({
      Z: 1,
      actors: [
        her(
          [40, 66],
          [80, 60],
          {
            ring: false,
            over: V1.held([40, 66]) + stanced([40, 66], V1.furyTeeth([40, 66], EAST), V1),
          },
          V1,
        ),
        her(
          [40, 160],
          [90, 150],
          {
            ring: false,
            over:
              V1.heldSpend([40, 160], 0.5) + stanced([40, 160], V1.furyTeeth([40, 160], EAST), V1),
          },
          V1,
        ),
        {
          x: 128,
          y: 112,
          team: C.friend,
          ring: true,
          over:
            V1.zeal([128, 112], PIOUS) + stanced([128, 112], V1.furyTeeth([128, 112], EAST), V1),
        },
        foe([168, 100]),
        foe([214, 160], { over: hexHalo([214, 160], 1) }),
        ally([204, 52], { health: 0.6 }),
      ],
      air:
        V1.piousReap([128, 112], [[168, 100]], { lit: true }) +
        V1.giftMotes([40, 66], [204, 52], 0.8) +
        V1.giftBloom([204, 52], 197, 0.7, rnd),
    }),
    trio([
      {
        rest: false,
        me: { ring: true },
        air: (c, t) => V1.reap(c, [t], { k: 0.5 }) + V1.piousReap(c, [t], { lit: true }),
        label: "the reap, a still",
      },
      {
        air: (c, t) => V1.release(c, { k: 1, others: [t] }) + V1.takenLight(t, c, 0.1),
        label: "grains and light at rest",
      },
      { them: null, me: { over: V1.held(spot(2), 0.5) }, label: "spent: fades in place" },
    ]),
  ],
  [
    "Eight facings at game zoom, teeth and strides by turns, the held light in each. Teeth follow the facing, strides the walk; the held light does not turn. Facing up, the teeth stand under the bar at r+6.6, below its line at r+8, as the Warrior's do.",
    "The lit reap on four sides of her. The crescent takes A's own way round, the side with the most of it clear of the health bars, and the light lies on whatever part is drawn: where the reap breaks for a bar, the lit edge breaks too.",
    "Load: three Dervishes in Heart of Fury, one reaping, one spending the held light, one giving to an ally. Worn: a glow of four discs and three teeth each. In flight: seven motes, a bloom, a crescent with two more strokes. Nothing lies on the ground.",
    "Reduced motion: the crescent whole for its life, fading; the grains at rest where they would end; the taken light still, on the rim; no motes for Imbue Health, the wash and the bloom together; the held light spent by fading in place. Bands and marks never moved.",
  ],
);

// ---- layout ---------------------------------------------------------------------------------
const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 1;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = [
  "the plain case",
  "paid, or the next beat",
  "close, or what follows",
  "at game zoom",
];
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
/** The kit on a floor: a lit reap, a light crescent, a held light in a stance, a taken light. */
const kitOn = () =>
  scene({
    actors: [
      { x: 46, y: 66, team: C.friend, ring: true, real: true },
      foe([98, 48], { real: true }),
      { x: 150, y: 74, team: C.friend, real: true },
      foe([202, 56], { real: true }),
      {
        x: 60,
        y: 168,
        team: C.friend,
        real: true,
        over: stanced([60, 168], V.furyTeeth([60, 168], EAST)),
        front: V.held([60, 158]),
      },
      foe([130, 168], { real: true, over: V.takenLight([130, 168], [80, 176], 0.2) }),
      {
        x: 204,
        y: 168,
        team: C.friend,
        real: true,
        over: stanced([204, 168], V.hasteStride([204, 168], EAST, { run: true })),
      },
    ],
    air: V.piousReap([46, 66], [[98, 48]], { lit: true }) + V.lightReap([150, 74], [[202, 56]]),
  });
extraRow(
  rows.length,
  "Floors: the kit on grass, hall, snow and the heavenly floor, on the ground a figure really has",
  [
    [
      kitOn(),
      "Grass (Training Ground), no disc, the sprite a stand-in: the lit reap, the light crescent, the held light with teeth, the taken light, the run. All of it is light or steel on a dark olive.",
      TRAIN,
    ],
    [
      kitOn(),
      "Hall: the same on warm grey. The two crescents still part by their fill, grey steel against light.",
      HALL,
    ],
    [
      kitOn(),
      "Snow: the crescents and the run stand on their edges, warm or iron. The held light is painted over the figure, on its chest, so the figure is its ground on any floor.",
      SNOW,
    ],
    [
      kitOn(),
      "The heavenly floor, pale cream, the worst case: the light crescent is its warm edge, the taken light its #a87a2a under-stroke. The held light is on the figure's chest and does not meet the cream.",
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
    "Holy pious study (#6012): Mysticism board G, the attacks, the touches, the stances and the held charge (Dervish, epic #5273)",
    15,
  ) +
  text(
    LEFT,
    44,
    `${f(S)} px/unit (bodies ${f(R)} px); close-ups 3.4x, game 1 px/unit. G1: rows 1 to 3; G2: rows 4 and 5; G3: rows 6 to 9. Band, streaks, ring, floats, cues, bars, halo: the renderer's`,
    10,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 58, h, 9, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 30,
    `light ${HOLY.light} over the edge ${HOLY.edge} · core ${HOLY.core} · motes ${HOLY.mote} · sand ${V.DERVISH.accent} on the teeth and the stride · brass ${TONE.brass}: the renderer's`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 14,
    "a lit edge: her enchantment paid · a crescent of light: no weapon damage · grains: she spent one · light going up: a foe lost one · a glow at the chest: held for the next prayer",
    10,
    C.inkDim,
  ) +
  "</svg>";
const { out, bytes } = render("5273-holy-pious-study", svg, W);
console.log(
  `${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)} (svg ${String(svg.length)} bytes)`,
);
