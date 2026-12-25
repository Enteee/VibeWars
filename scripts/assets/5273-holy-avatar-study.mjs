// Holy avatar study (#5997): Mysticism board F of #5273, the five avatars
// and the four guards, on a Dervish. The renderer's generic form cue (#3229:
// the 1.35x body, the ash cape, the cold aura) is kept; the study says what
// tells the five gods apart on it (the god's SIGN beside the body, the god's ASH a tint on the cape
// worn twice in the aura at her sides), what the change and the return are
// (Holy's ray on her at the change, the signs going out upward at the end),
// what each god answers with when a Dervish enchantment ends on her (the
// signs flare; a gift lands on her, or the light leaves her from the aura's
// edge to the reach), and what the four guards are (the Monk's veil for Vow
// of Silence; three KNOTS on the brass ring for the interventions and
// Intimidating Aura). Every mark is `holy-avatar-vocab.mjs`, stacked on
// board E's zeal vocabulary, the Monk's vow and guard vocabularies and the
// scythe's grains.
//
// Rows 0 to 13 are four panels each: the change or the beat, worn (a 3.4x
// close-up), the answer or the end, and the same at game zoom (1 px per
// unit, bars on). Rows 14 and 15 put the kit on four floors.
//
//   node scripts/assets/5273-holy-avatar-study.mjs
//
// writes docs/art/5273-holy-avatar-study.png. Throws if a caption runs past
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
import { holyZealVocab } from "./holy-zeal-vocab.mjs";
import {
  FORM_SCALE,
  GODS,
  GOD_IDS,
  GUARDS,
  GUARD_IDS,
  holyAvatarVocab,
} from "./holy-avatar-vocab.mjs";

/** @typedef {[number, number]} Pt */
/** @typedef {ReturnType<typeof holyAvatarVocab>} Vocab */
/** @typedef {import("./holy-avatar-vocab.mjs").GodId} GodId */
/** @typedef {import("./holy-avatar-vocab.mjs").GuardId} GuardId */
/** @typedef {import("./holy-zeal-vocab.mjs").ZealId} ZealId */

const S = 1.4;
const PW = 250;
const PH = 220;
const V = holyAvatarVocab(S);
/** The close-up zoom and its vocabulary. */
const CZ = 3.4;
const VC = holyAvatarVocab(CZ);
const V1 = holyAvatarVocab(1);
/** E's zeals on a formed body: the slot ring follows the drawn radius. */
const zealsOn = (/** @type {number} */ Z) => holyZealVocab(Z * FORM_SCALE);
const { BODY, HOLY, TONE, TRAIN, HALL, SNOW, HEAVENLY, REACH } = V;
const R = BODY * S;
const BAR_BG = "#11161d";
const BAR_FILL = "#7ee787";
const CAST = "#ffd9a0";
const FLOAT_INFO = "#dfe7f1";
const FLOAT_HEAL = "#7ee787";
const FLOAT_DAMAGE = "#ff7b72";
const FLOAT_ENERGY = "#79c0ff";
/** The renderer's condition cues beside the bar. */
const CUE = { burning: TONE.ember, disease: "#8fae4a", bleeding: "#c0392b", weakness: "#8a8f98" };
const STUDY = { fill: C.floor, dark: C.floorDark, light: C.floorLight };
/** A team cape before the ash: the friend's blue, the foe's red. */
const CAPE = { friend: "#2f6fa8", foe: "#a0433c" };
const rnd = prng(5997);

// ---- the figure ------------------------------------------------------------------------
/**
 * @typedef {{ x: number, y: number, team: string, under?: string, over?: string, ring?: boolean,
 *   down?: boolean, real?: boolean, bar?: boolean, health?: number, fade?: number,
 *   form?: GodId | "plain", facing?: Pt, cape?: string, breath?: number, signA?: number,
 *   flare?: number, lift?: number, grow?: number }} Actor
 */
/**
 * The ground a figure really has (`paintFigureGround`, `body-painter.ts:148`):
 * no disc, only a half-black shadow off to the lower right. The marks lie over it.
 */
const realShadow = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ r) => {
  const pts = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return `${f(x + r * (0.24 + 0.95 * Math.cos(a)))},${f(y + r * (0.21 + 0.7 * Math.sin(a)))}`;
  });
  return `<polygon points="${pts.join(" ")}" fill="#000000" fill-opacity="0.5"/>`;
};
/** The sprite the scene draws over every mark: a stand-in, 0.9 r wide, standing on the body point, with the team ring. */
const realSprite = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {number} */ Z,
  /** @type {string} */ team,
) => {
  const w = 0.9 * r,
    top = y - 2 * r,
    bot = y + 0.35 * r;
  return (
    `<rect x="${f(x - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(bot - top)}" rx="${f(w / 2)}" fill="#3b3f47" stroke="#08080a" stroke-width="${f(Z)}"/>` +
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r + 1.5 * Z)}" fill="none" stroke="${team}" stroke-width="${f(2 * Z)}"/>`
  );
};
/** The renderer's brass ring at r+3.25 round a body of drawn radius `r`. */
const brassRing = (/** @type {Pt} */ c, /** @type {number} */ r, /** @type {number} */ Z) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r + 3.25 * Z)}" fill="none" stroke="${TONE.brass}" stroke-width="${f(1.5 * Z)}"/>`;
/**
 * Everything a body wears at `Z` px/unit, in draw order: the aura (a form's,
 * under everything), the cape, the marks under it, the body (1.35x in a
 * form, or the fallen pose), the marks over it, the brass ring, the signs,
 * the sprite, the bar. @param {Actor} o @param {number} Z
 */
const figure = (o, Z) => {
  const K = holyAvatarVocab(Z);
  const { x, y } = o;
  const c = /** @type {Pt} */ ([x, y]);
  const formed = o.form !== undefined && !o.down;
  const scale = formed ? 1 + (FORM_SCALE - 1) * (o.grow ?? 1) : 1;
  const r = BODY * Z * scale;
  const facing = o.facing ?? /** @type {Pt} */ ([x + 10, y - 4]);
  let s = "";
  if (formed) s += K.formAura(c, o.breath ?? 1, r);
  if (formed)
    s += K.ashCape(
      c,
      facing,
      o.form === "plain" ? undefined : o.form,
      o.cape ?? (o.team === C.foe ? CAPE.foe : CAPE.friend),
      r,
    );
  else if (o.cape && !o.down) s += K.cape(c, facing, o.cape, r);
  s += o.under ?? "";
  if (o.down) s += K.fallen(c, o.team);
  else if (o.real) s += realShadow(x, y, r);
  else s += body(x, y, Z, o.team, BODY * scale);
  s += o.over ?? "";
  if (o.ring && !o.down) s += brassRing(c, r, Z);
  if (formed && o.form !== "plain")
    s += K.signs(c, o.form, o.signA ?? 1, o.flare ?? 0, o.lift ?? 0, r);
  if (o.real && !o.down) s += realSprite(x, y, r, Z, o.team);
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
// (63 u and 55 u), one adjacent (34 u), an ally lower left.
const ME = /** @type {Pt} */ ([112, 112]);
const NEAR_A = /** @type {Pt} */ ([200, 84]);
const NEAR_B = /** @type {Pt} */ ([44, 66]);
const ADJ = /** @type {Pt} */ ([158, 108]);
const ALLY = /** @type {Pt} */ ([44, 170]);
/**
 * The Dervish at `c` facing `t`, the scythe at rest over the marks. `K` the
 * vocabulary at the panel's zoom. @param {Pt} c @param {Pt} t @param {Partial<Actor>} [more]
 */
const her = (c, t, more = {}, K = V) =>
  /** @type {Actor} */ ({
    x: c[0],
    y: c[1],
    team: C.friend,
    facing: t,
    ...more,
    over: (more.over ?? "") + K.scythe(c, t),
  });
/** A formed Dervish at `c` facing `t`. @param {Pt} c @param {Pt} t @param {GodId} god @param {Partial<Actor>} [more] */
const avatar = (c, t, god, more = {}, K = V) => her(c, t, { form: god, ...more }, K);
/** A foe at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const foe = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.foe, health: 0.8, ...more });
/** An ally at `t`. @param {Pt} t @param {Partial<Actor>} [more] */
const ally = (t, more = {}) =>
  /** @type {Actor} */ ({ x: t[0], y: t[1], team: C.friend, health: 0.7, ...more });

// ---- the renderer's pieces -------------------------------------------------------------
const float = (
  /** @type {Pt} */ t,
  /** @type {string} */ s,
  fill = FLOAT_INFO,
  Z = S,
  dy = 0,
  scale = 1,
) =>
  `<text x="${f(t[0])}" y="${f(t[1] - BODY * Z * scale - 24 * Z + dy)}" font-family="DejaVu Sans" font-size="${f(9 * Z)}" font-weight="bold" fill="${fill}" text-anchor="middle" stroke="#0b0f14" stroke-width="${f(0.8 * Z)}" paint-order="stroke">${s}</text>`;
/** The renderer's cast bar under a body, `k` full; a cancelled one is empty. @param {Pt} c @param {number} k */
const castBar = (c, k, Z = S, fill = CAST, scale = 1) => {
  const w = 30 * Z,
    h = 3 * Z,
    top = c[1] + BODY * Z * scale + 6 * Z;
  return (
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${BAR_BG}"/>` +
    `<rect x="${f(c[0] - w / 2)}" y="${f(top)}" width="${f(w * k)}" height="${f(h)}" fill="${fill}"/>`
  );
};
/** A condition's cue as the renderer stacks them, a small disc right of the bar. @param {Pt} t @param {string} fill */
const cue = (t, fill, Z = S, i = 0, scale = 1, a = 1) =>
  `<circle cx="${f(t[0] + 20 * Z + i * 7 * Z)}" cy="${f(t[1] - BODY * Z * scale - 10 * Z)}" r="${f(2.6 * Z)}" fill="${fill}" fill-opacity="${f(a)}" stroke="#0b0f14" stroke-width="${f(0.6 * Z)}" stroke-opacity="${f(a)}"/>`;
/** The renderer's hex halo, violet, scaled with the body in a form (`3191-skill-visuals.md:40`). @param {Pt} t */
const hexHalo = (t, Z = S, scale = 1) =>
  `<circle cx="${f(t[0])}" cy="${f(t[1])}" r="${f((BODY + 5.5) * Z * scale)}" fill="none" stroke="${TONE.violet}" stroke-width="${f(1.2 * Z)}" stroke-opacity="0.85"/>`;
/** The dashed r+8 of a body and its bar band, #5652's `overBand`, on a body of drawn radius `r`. @param {Pt} c @param {number} r */
const bands = (c, r, Z = S) => {
  const lineY = c[1] - r - 8 * Z;
  const x0 = c[0] - r - 8 * Z;
  const x1 = c[0] + r + 8 * Z;
  return (
    `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r + 8 * Z)}" fill="none" stroke="#e6e6e6" stroke-width="0.8" stroke-dasharray="3 3" stroke-opacity="0.75"/>` +
    `<path d="M${f(x0)} ${f(lineY - 34 * Z)} V${f(lineY)} H${f(x1)} V${f(lineY - 34 * Z)}" fill="#ffb3b3" fill-opacity="0.07" stroke="#ffb3b3" stroke-width="0.8" stroke-opacity="0.8"/>`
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
/** A dashed place marker. @param {Pt} c @param {number} r */
const place = (c, r, label = "", Z = S) =>
  `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" fill="none" stroke="#e6e6e6" stroke-width="0.7" stroke-dasharray="2 2" stroke-opacity="0.6"/>` +
  (label ? ctext(c[0], c[1] - r - 3 * Z, label, 7) : "");

// ---- the zoom rows -----------------------------------------------------------------------
/**
 * Three Dervishes at game zoom in one panel, 78 px apart, each with what she
 * wears, what is in the air, and a label; a foe beside her when asked.
 * @param {Array<{ me?: Partial<Actor>, them?: Partial<Actor> | null, air?: (c: Pt, t: Pt, K: Vocab) => string, label: string }>} three
 */
const zoomRow = (three, y = 118) =>
  scene({
    Z: 1,
    actors: three.flatMap((e, i) => {
      const c = /** @type {Pt} */ ([30 + i * 78, y]);
      const t = /** @type {Pt} */ ([c[0] + 48, y - 14]);
      const out = [her(c, t, { bar: true, ...(e.me ?? {}) }, V1)];
      if (e.them !== null) out.push(foe(t, { bar: true, ...(e.them ?? {}) }));
      return out;
    }),
    air: three
      .map((e, i) => {
        const c = /** @type {Pt} */ ([30 + i * 78, y]);
        const t = /** @type {Pt} */ ([c[0] + 48, y - 14]);
        return (e.air ? e.air(c, t, V1) : "") + zoomLabel(54 + i * 78, y + 50, e.label);
      })
      .join(""),
  });
/** A close-up at CZ, facing up-left so the scythe lies off the right sign and the slots. */
const CU = /** @type {Pt} */ ([125, 122]);
const closeUp = (
  /** @type {{ me?: Partial<Actor>, air?: (c: Pt, K: Vocab) => string, ground?: (c: Pt, K: Vocab) => string, facing?: Pt, bar?: boolean, who?: (c: Pt, t: Pt, more: Partial<Actor>) => Actor }} */ o = {},
) => {
  const c = CU;
  const t = o.facing ?? /** @type {Pt} */ ([40, 30]);
  const who = o.who ?? ((cc, tt, more) => her(cc, tt, more, VC));
  return scene({
    Z: CZ,
    ground: o.ground ? o.ground(c, VC) : "",
    actors: [who(c, t, { bar: o.bar ?? false, ...(o.me ?? {}) })],
    air: o.air ? o.air(c, VC) : "",
  });
};

// ---- per-god panels -----------------------------------------------------------------------
/** What each god's answer is, for the panels. @type {Record<GodId, { gift?: string, strike?: keyof typeof REACH, cue?: keyof typeof CUE }>} */
const ANSWER = {
  melandru: { gift: "two conditions cured" },
  dwayna: { gift: "+41" },
  balthazar: { strike: "nearby", cue: "burning" },
  grenth: { strike: "adjacent", cue: "disease" },
  lyssa: { strike: "nearby" },
};
/** The change: the cast bar just emptied, Holy's ray on her feet, the body grown, the signs lighting. @param {GodId} god */
const changePanel = (god, k = 0.85) =>
  scene({
    ground: V.holyRay([ME[0], ME[1] + R * FORM_SCALE * 0.85], 3.5, 60, k),
    actors: [avatar(ME, NEAR_A, god, { signA: Math.min(1, (k - 0.6) / 0.4) }), foe(NEAR_A)],
    air: castBar(ME, 1, S, CAST, FORM_SCALE),
  });
/** Worn: a close-up of the avatar, the scythe at rest. @param {GodId} god */
const wornPanel = (
  god,
  /** @type {Partial<Actor>} */ more = {},
  /** @type {((c: Pt, K: Vocab) => string) | undefined} */ air,
) => closeUp({ who: (c, t, m) => avatar(c, t, god, { ...m, ...more }, VC), air });
/**
 * The answer: a Dervish enchantment (Heart of Holy Flame) ends on her, its
 * light going out upward; the signs flare; the god gives or strikes.
 * @param {GodId} god
 */
const answerPanel = (god) => {
  const ZF = zealsOn(S);
  const an = ANSWER[god];
  const endArt = ZF.zealEnd(ME, "heart-of-holy-flame", 0.5);
  /** @type {Actor[]} */
  const actors = [avatar(ME, NEAR_A, god, { flare: 1, over: endArt })];
  let ground = "";
  let air = "";
  if (god === "melandru") {
    const K = holyAvatarVocab(S * FORM_SCALE);
    air += K.cure(ME, 0.55, rnd) + K.cure(ME, 0.9, rnd);
    air +=
      cue(ME, CUE.bleeding, S, 0, FORM_SCALE, 0.35) + cue(ME, CUE.weakness, S, 1, FORM_SCALE, 0.35);
    actors.push(foe(NEAR_A));
  } else if (god === "dwayna") {
    air += V.payBloom(ME, 41, 0.8, rnd) + float(ME, "+41", FLOAT_HEAL, S, 0, FORM_SCALE);
    actors.push(foe(NEAR_A));
  } else if (an.strike) {
    const reach = REACH[an.strike];
    ground += V.godRing(ME, reach, 0.9);
    const struck = an.strike === "adjacent" ? [ADJ] : [NEAR_A, NEAR_B];
    for (const t of struck) {
      actors.push(foe(t));
      if (an.cue) air += cue(t, CUE[an.cue]);
      if (god === "lyssa") air += float(t, "-1", FLOAT_ENERGY);
    }
    if (an.strike === "adjacent") actors.push(foe(NEAR_B));
    if (god === "lyssa")
      air += V.godMotes(ME, rnd, 0.6) + float(ME, "+2", FLOAT_ENERGY, S, 0, FORM_SCALE);
  }
  return scene({ ground, actors, air });
};
/** The god's row at game zoom: the change, worn, the answer. @param {GodId} god */
const godZoom = (god) => {
  const an = ANSWER[god];
  const Z1 = zealsOn(1);
  return zoomRow([
    {
      me: { form: god, signA: 0.7, facing: [78, 104] },
      air: (c, _t, K) => K.holyRay(K.feet(c), 3.5, 60, 0.9),
      label: "the change: ray, signs",
    },
    { me: { form: god }, label: `worn: ${GODS[god].sign}s, ${GODS[god].ashName}` },
    {
      me: { form: god, flare: 1, over: Z1.zealEnd([186, 118], "heart-of-holy-flame", 0.5) },
      them: an.strike ? { over: an.cue ? cue([234, 104], CUE[an.cue], 1) : "" } : null,
      air: (c, t, K) =>
        (an.strike ? K.godRing(c, REACH[an.strike] * 0.5, 0.9) : "") +
        (god === "dwayna" ? K.payBloom(c, 41, 0.8, rnd) : "") +
        (god === "melandru" ? holyAvatarVocab(FORM_SCALE).cure(c, 0.7, rnd) : "") +
        (god === "lyssa" ? K.godMotes(c, rnd, 0.6) + float(t, "-1", FLOAT_ENERGY, 1) : ""),
      label: an.strike ? `answer: ring to ${an.strike}` : `answer: ${an.gift ?? ""}`,
    },
  ]);
};

// ---- per-guard panels ----------------------------------------------------------------------
/** The guard's cast: the wash arriving and the knot (or the veil) lighting under the cast bar. @param {GuardId} id */
const guardCast = (id, k = 0.8) =>
  scene({
    actors: [her(ME, NEAR_A, { ring: true, over: V.guardWorn(ME, id, k) }), foe(NEAR_A)],
    air: castBar(ME, 1),
  });
/** The guard worn, a close-up. @param {GuardId} id */
const guardWornPanel = (
  id,
  more = "",
  /** @type {((c: Pt, K: Vocab) => string) | undefined} */ air,
) => closeUp({ me: { ring: true, over: VC.guardWorn(CU, id) + more }, air });

// ---- the rows -------------------------------------------------------------------------------
/** @type {Array<{ name: string, beats: string[], captions: string[] }>} */
const rows = [];
const row = (
  /** @type {string} */ name,
  /** @type {string[]} */ beats,
  /** @type {string[]} */ captions,
) => rows.push({ name, beats, captions });

// 0. the god on the body
const legend = () => {
  const K = holyAvatarVocab(5);
  const y = 58;
  const xs = [30, 78, 126, 174, 222];
  let s = ctext(125, 18, "the five signs, 6 u, at 5 px/unit; the ashes", 8);
  GOD_IDS.forEach((g, i) => {
    s += K.sign([xs[i], y], g, 1);
    s += ctext(xs[i], y + 34, GODS[g].god, 8);
    s += ctext(xs[i], y + 45, GODS[g].sign, 8);
    // the god's ash, then what the renderer draws: 0.7 of it over the friend's blue and over the foe's red
    [GODS[g].ash, K.mixAsh(CAPE.friend, GODS[g].ash), K.mixAsh(CAPE.foe, GODS[g].ash)].forEach(
      (tone, k) => {
        s += `<rect x="${f(xs[i] - 12 + k * 8)}" y="${f(y + 52)}" width="8" height="10" fill="${tone}"/>`;
      },
    );
    s += `<rect x="${f(xs[i] - 12)}" y="${f(y + 52)}" width="24" height="10" fill="none" stroke="#08080a" stroke-width="0.6"/>`;
    s += ctext(xs[i], y + 72, GODS[g].ashName, 7);
  });
  s += ctext(125, y + 82, "ash · over blue · over red: a tint; the sign is the tell", 7);
  const y2 = 166;
  /** A knot drawn at `p` itself: the body it would hang on is back along its angle. @param {Pt} p @param {GuardId} id */
  const knotAt = (p, id) => {
    const a = GUARDS[id].angle;
    const d = 14 * 5 + 3.25 * 5;
    return K.knot([p[0] - Math.cos(a) * d, p[1] - Math.sin(a) * d], id);
  };
  /** Two short label lines under a piece. @param {number} x @param {string} top @param {string} bottom */
  const two = (x, top, bottom) => ctext(x, y2 + 32, top, 7) + ctext(x, y2 + 41, bottom, 7);
  s +=
    holyAvatarVocab(3.4).sign([xs[0], y2], "grenth", 1, 1, 1) + two(xs[0], "flared:", "answered");
  s += knotAt([xs[1], y2], "intimidating-aura") + two(xs[1], "post:", "more");
  s += knotAt([xs[2], y2], "faithful-intervention") + two(xs[2], "bar:", "held");
  s += knotAt([xs[3], y2], "watchful-intervention") + two(xs[3], "hearted:", "for another");
  s += `<rect x="${f(xs[4] - 12)}" y="${f(y2 - 8)}" width="24" height="10" fill="#7a7672" stroke="#08080a" stroke-width="0.6"/>`;
  s += two(xs[4], "today's ash", "#7a7672");
  return s;
};
row(
  "The god on the body: #3229's cue kept, the god's ash on the cape, the god's sign at her sides",
  [
    closeUp({
      who: (c, t, m) => avatar(c, t, "melandru", { ...m, form: "plain" }, VC),
      air: (c, K) =>
        K.signPoints(c)
          .map((p) => place(p, 3.4 * CZ))
          .join("") +
        place(K.heartSide(c), 0.22 * K.R) +
        place(K.slot(c), 0.3 * K.R, "brand") +
        place(K.brow(c), 0.18 * K.R) +
        ctext(c[0], 14, "today: 1.35x, one ash, the cold aura", 8) +
        ctext(c[0], 26, "dashed: the sign's place; lamp, brow, brand", 8),
    }),
    legend(),
    wornPanel("dwayna", {}, (c, _K) => ctext(c[0], 14, "Avatar of Dwayna: dove ash, two wings", 8)),
    scene({
      Z: 1,
      actors: [
        ...GOD_IDS.map((g, i) =>
          avatar(
            [30 + i * 46.5, i % 2 ? 100 : 76],
            [60 + i * 46.5, i % 2 ? 76 : 52],
            g,
            { bar: true },
            V1,
          ),
        ),
        ...GOD_IDS.map((g, i) =>
          avatar(
            [30 + i * 46.5, i % 2 ? 182 : 158],
            [60 + i * 46.5, i % 2 ? 158 : 134],
            g,
            { bar: true, team: C.foe },
            V1,
          ),
        ),
      ],
      air:
        GOD_IDS.map((g, i) => ctext(30 + i * 46.5, 40, GODS[g].god, 8)).join("") +
        ctext(125, 214, "a foe's five, over red: the tint moves, the sign stays", 7),
    }),
  ],
  [
    "What exists today (#3229): every form is the body at FORM_SCALE 1.35, the cape toned 0.7 to one ash #7a7672, no emblem frame, and the cold aura #c8def2 under the disc in two steps (7 u at 0.12, 3.5 u at 0.18), breathing. Nothing says which god. F keeps all three; the aura stays cold: the cue every form shares, and a hue there would be a side's or the hex's for three gods of five.",
    "What F adds. The ash: each god's own (moss, dove, ember, bone, violet), mixed 0.7 into the player's cape: a tint that leans, never the tell (swatches: ash, over blue, over red). The sign: a 6 u Holy-gold glyph in the aura at her right and left, r+3 to r+9, on the body's centre line, in a soft seat so it carries on pale floors: leaf, wing, sword, skull, twins.",
    "Avatar of Dwayna worn at 3.4x: the grown body, the dove ash cape, the aura, two wings at her sides, nothing on the body itself: a form is no enchantment, so no brass ring, no wash, no tell, no mark in any Monk place. The sign is Holy's gold, not elite gold: it stands on the cold aura, not on the body's dark, and every form is an elite already by its size.",
    "Game zoom, 1 px per unit, bars on: the five side by side. At a glance a form is the big body with the pale aura; which god is the pair of gold points at its sides; at a zoom the glyph. The tint over blue, and over red on the foes below, only confirms it. Dwayna and Balthazar both deal holy: wing against sword, and a heal on her against Burning on the foes when a zeal ends.",
  ],
);

// 1..5 the gods
const GOD_CAPTIONS = /** @type {Record<GodId, string[]>} */ ({
  melandru: [
    "The change: a 2 s cast, then the release. Holy's ray lands on HER feet, 3.5 u wide as every judgement: the god comes down on her. No ring: nothing goes out. The body is grown at once (FORM_SCALE applies at the frame), the cape falls to moss ash, the aura comes in, the two leaves light from 0.6 of a 0.3 s arrival. The 45 s disabled is the bar's alone.",
    "Worn, 74 s: moss ash, two leaves. +100 Health is in her bar's length, +30 armor against elemental in smaller floats, earth damage on her attacks is nothing on the steel (A's Decision 2: no damage-type tint). Only the form's 74 s or her death end it: no scythe spends a form and no strip takes it.",
    "The answer: Heart of Holy Flame ends on her (E's light going out upward, its own beat). The same tick, in Melandru's own message: two conditions removed from her. The leaves flare white for 0.4 s and Holy's removal beat plays once per status-removed: the smudge burning off her shoulder, E's cure on her own body. With no condition on her there is no hit and nothing plays.",
    "Game zoom: the ray on a grown body with its signs lighting; worn; the answer, flared leaves and the smudge off her shoulder. The renderer keys the cure on her own hit's removedIds under avatar-of-melandru, which needs removalHits: a removal makes no hit without it.",
  ],
  dwayna: [
    "The change, as every god's: the ray on her, the body grown, the cape to dove ash, the two wings lighting. The cue the gods share is one cue; the god is only ever in the ash and the sign.",
    "Worn, 74 s: dove ash, the palest of the five, and two wings. Holy damage on her attacks: nothing on the steel. Her other answer fires on bearer-uses-skill (a Dervish attack skill): one hex removed from her, in its own message under this id. The hex is lifted off her, Holy's hexLift, the wings flaring with it; the halo the renderer drew is gone the same frame.",
    "The answer at a zeal's end: 41 Health to her, in Dwayna's message. The wings flare and the Monk's answer bloom opens on her chest, 4 u and a unit per 18 health: 6.3 u. healedFor is on the wire, so the bloom is sized; the float is the renderer's. Beside E's end on the same body the bloom is the thing that is new: E's plain end never heals.",
    "Game zoom: the change; worn; the answer, a bloom on a flared body. Keyed on healed on her own hit under avatar-of-dwayna; the hex strip on removedIds holding a hex id, which needs removalHits too.",
  ],
  balthazar: [
    "The change: the ray, the grown body, the ember ash, the two swords lighting. Ember ash is a warm dark grey, not red: the foe's team red is saturated, this is not, and the aura round it stays cold.",
    "Worn, 74 s: ember ash and two swords, points up. +20 armor against physical, adrenaline 25% faster, holy damage: bar, floats and nothing on the steel. The swords are the one sign with an edge drawn, and still a soft mark: a form helps her; it is the answer that strikes.",
    "The answer: the light leaves her. From the aura's edge, r+7, Holy's ring runs out to nearby, 81 u, in 0.3 s, no ray (a ray means a cast); each foe it reaches takes Burning 3 s, its own cue. The swords flare. Heart of Holy Flame's own end ring runs the same second from the rim: two rings 7 u apart read as one, rightly, they say one thing; the flared swords say the god answered.",
    "Game zoom: the ring with no ray from a flared body, the foe's Burning cue. Keyed on hits carrying applied with burning under avatar-of-balthazar; with no foe nearby there is no hit and nothing plays, as E's end ring.",
  ],
  grenth: [
    "The change: the ray, the grown body, bone ash (the darkest), two skulls. The wiki gives Grenth the skull: a man's body with a beast's skull, and a skull in the chest of the one unique model the form has.",
    "Worn, 74 s: bone ash and two skulls. Dark damage with the scythe, immune to Disease: nothing on the steel, no cue. Every scythe hit steals 10 Health inside the swing's message (life-stolen is the foe's damage, her heal another event): the floats carry it, the reap is A's, unchanged; the skull does not flare on it, because the hit is another skill's message (B's Decision 8).",
    "The answer: the light leaves her to adjacent only, 40 u from the aura's edge, visibly half Balthazar's: every adjacent foe takes Disease 3 s, its own cue; a nearby foe is untouched. The skulls flare. She is immune to the Disease she spreads, and nothing of it is drawn on her.",
    "Game zoom: the short ring from a flared body, the adjacent foe's Disease cue. Keyed on hits carrying applied with disease under avatar-of-grenth.",
  ],
  lyssa: [
    "The change: the ray, the grown body, violet ash, the twins. Violet ash is a grey; the hex halo's violet #a77bff is saturated and outside a foe's rim, and nothing of Lyssa is either.",
    "Worn, 74 s: violet ash and two pairs of crescents, the twins in their dance. Dervish enchantments recharge 50% faster (the bar's) and chaos damage (nothing on the steel). The form that makes the most ends happen is the one whose answer is the smallest.",
    "The answer: the light leaves her to nearby and takes 1 Energy from each foe it reaches; she gains what they lost. Not silent: a foe's energy-loss is its hit's energyLost, her energy-gain the frame's energy flag (combat-feedback.ts:412, :446). The twins flare, three motes rise off each sign (energy back, E's rule, whatever the amount); floats are the renderer's.",
    "Game zoom: the ring, the flared twins, the motes, a foe's -1. Keyed under avatar-of-lyssa on hits with energyLost for the ring and energy for the motes; the message has no hits of its own: energy-steal emits only energy-loss and energy-gain, and a drained body becomes a hit only when the art sets energyLossHits: true (ImpactArt, #5426). Without it nothing draws.",
  ],
});
for (const god of GOD_IDS) {
  row(
    `${GODS[god].name}: the change, worn, the answer`,
    [changePanel(god), wornPanel(god), answerPanel(god), godZoom(god)],
    GOD_CAPTIONS[god],
  );
}

// 6. the return
row(
  "The return: the end at 74 s, the end by death, the body back",
  [
    scene({
      actors: [
        avatar(ME, NEAR_A, "balthazar", { breath: 0.5, signA: 0.5, lift: 0.125 }),
        foe(NEAR_A),
      ],
      air: castBar(ME, 0, S, CAST, FORM_SCALE),
    }),
    closeUp({
      who: (c, t, m) =>
        avatar(c, t, "balthazar", { ...m, breath: 0.3, signA: 0.3, lift: 0.175 }, VC),
    }),
    scene({
      actors: [her(ME, NEAR_A, { down: true, bar: false }), foe(NEAR_A)],
      air: ctext(ME[0], ME[1] + 40, "dead: no form, no sign, nothing rises", 8),
    }),
    zoomRow([
      { me: { form: "balthazar" }, them: null, label: "worn, 74 s" },
      {
        me: { form: "balthazar", breath: 0.5, signA: 0.5, lift: 0.125 },
        them: null,
        air: (c) => castBar(c, 0, 1, CAST, FORM_SCALE),
        label: "the end: out upward",
      },
      { me: { cape: CAPE.friend }, them: null, label: "back: her own body" },
    ]),
  ],
  [
    "The end, 0.6 s, from the last worn frame (OnBodyEnd): the signs go out upward, Holy's way, rising a quarter radius and fading, no motes, no ring: a form's end pays nothing and strikes nobody (the gods answer enchantments ending, never their own). The aura dims with them. #endForm cancels her action and stops her input the same tick: the cast bar empties, the renderer's.",
    "Close-up, 0.7 of the end: the swords two thirds gone, the aura at a third. The body drops back to its own radius and the cape to its colours on the next frame (both are the snapshot's, not this study's); the signs leaving upward are the one thing the end adds, and they alone say 'the god left' rather than 'she died'.",
    "Her death ends the form with her: the fallen pose, no aura, no sign, no rise. A corpse has no upward light. Nothing of the god lingers over a body, and no answer fires: the status-removed of her enchantments at death is the sim's, and the form is gone before it.",
    "Game zoom: worn, the end with the empty cast bar, her own body back with its team cape. A form that ends is never a spend: no grains, no releasedBy; the end plays on every end but her death, where the fallen pose takes everything and nothing rises.",
  ],
);

// 7. the one second
const ONE = /** @type {Pt} */ ([112, 118]);
row(
  "The one second: B's spend, E's payoff, the god's answer, on one body",
  [
    scene({
      actors: [
        avatar(ONE, NEAR_A, "grenth", { over: zealsOn(S).spend(ONE, 0.6) }),
        foe(NEAR_A),
        foe(ADJ),
      ],
      air: ctext(ONE[0], ONE[1] + 56, "1. the swing's message: grains, casterRemoved", 8),
    }),
    scene({
      actors: [avatar(ONE, NEAR_A, "grenth"), foe(NEAR_A), foe(ADJ)],
      air:
        zealsOn(S).payMotes(ONE, "pious-renewal", rnd, 0.6) +
        V.payBloom(ONE, 24, 0.8, rnd) +
        float(ONE, "+24", FLOAT_HEAL, S, 0, FORM_SCALE) +
        ctext(ONE[0], ONE[1] + 56, "2. Pious Renewal's message: motes, bloom", 8),
    }),
    scene({
      ground: V.godRing(ONE, REACH.adjacent, 0.9),
      actors: [avatar(ONE, NEAR_A, "grenth", { flare: 1 }), foe(NEAR_A), foe(ADJ)],
      air:
        cue(ADJ, CUE.disease) +
        ctext(ONE[0], ONE[1] + 56, "3. Grenth's message: flare, ring to adjacent", 8),
    }),
    zoomRow([
      {
        me: { form: "grenth", flare: 1, over: zealsOn(1).spend([30, 118], 0.6) },
        them: { over: cue([78, 104], CUE.disease, 1) },
        air: (c, _t, K) =>
          K.godRing(c, REACH.adjacent, 0.9) +
          zealsOn(1).payMotes(c, "pious-renewal", rnd, 0.6) +
          K.payBloom(c, 24, 0.8, rnd),
        label: "one tick, three looks",
      },
      {
        me: { form: "grenth", over: zealsOn(1).zealEnd([108, 118], "mystic-vigor", 0.5) },
        them: null,
        label: "a strip: plain end",
      },
      {
        me: { form: "grenth", flare: 1 },
        them: null,
        air: (c, _t, K) => K.godRing(c, REACH.adjacent, 0.9),
        label: "a zeal stripped: god answers",
      },
    ]),
  ],
  [
    "A B scythe (Eremite's Attack) ends Pious Renewal on an Avatar of Grenth. First message, the swing's: her status-removed, casterRemoved holding the id, B's fourteen grains leaving her. Pious Renewal's own end declines on OnBodyFrame.releasedBy (C1's field), as E says. The skulls do not flare: the god has not spoken yet.",
    "Second message, Pious Renewal's: +4 energy and +24 health, three motes off the slot and the answer bloom on her chest, as when it ran out. E's beat, unchanged by the form; the slots follow the grown rim (here drawn at the formed radius).",
    "Third message, Grenth's: the god answers the enchantment's end. The skulls flare and the light leaves her from the aura's edge to adjacent, the one foe there taking Disease. Three messages, three beats, three places: grains off the rim, motes and bloom on the body, the god's ring outside the aura. The art never staggers them; the places keep them apart.",
    "Game zoom: the three in one frame. Then a foe's strip of a zeal: the plain end beat under the foe's skill, no grains, and the god answers all the same (bearer-loses-enchantment does not ask who ended it): a strip on an avatar is a ring. Then the same with the zeal's end already gone: the ring and the flare alone.",
  ],
);

// 8. Vow of Silence
row(
  "Vow of Silence: the veil on a Dervish, the cast that never lands",
  [
    guardCast("vow-of-silence", 0.75),
    guardWornPanel(
      "vow-of-silence",
      "",
      (c, K) =>
        place(K.brow(c), 0.18 * K.R, "brow") +
        ctext(c[0], c[1] + K.R + 40, "the Monk's veil, hem in elite gold, on the wash", 8),
    ),
    scene({
      actors: [
        her(ME, NEAR_A, { ring: true, over: V.vow(ME) }),
        ally(ALLY, { over: "" }),
        foe(NEAR_A),
      ],
      air:
        castBar(ALLY, 0.6) +
        `<line x1="${f(ALLY[0] + 12)}" y1="${f(ALLY[1] - 10)}" x2="${f(ME[0] - 22)}" y2="${f(ME[1] + 8)}" stroke="#e6e6e6" stroke-width="0.8" stroke-dasharray="2 3" stroke-opacity="0.5"/>` +
        ctext(ME[0] + 42, ME[1] + 62, "a Monk's cast at her: refused, no event", 8) +
        ctext(ME[0] + 42, ME[1] + 74, "nothing drawn; the veil was the message", 8),
    }),
    zoomRow([
      { me: { ring: true, over: V1.vow([30, 118]) }, label: "worn, 9 s" },
      {
        me: { ring: true, over: V1.vow([108, 118]) },
        them: { over: hexHalo([156, 104], 1) },
        label: "no hex lands, none leaves",
      },
      {
        me: { ring: true, over: V1.vowEnd([186, 118], 0.5) },
        them: null,
        label: "end: the veil lifts",
      },
    ]),
  ],
  [
    "The cast, 0.25 s: the wash arrives (a Mysticism enchantment, E's rule) and the veil forms over the upper body from the top of the skin down to its hem, the Monk's Spell Breaker veil (5273-holy-vow-study.md): no spell finds the face under it. The hem is elite gold #d4a72c: Vow of Silence is an elite, and no other elite stacks with it.",
    "Worn, 9 s, at 3.4x: a pale cap at 0.2 inside 0.94 r, the hem 0.15 r above the centre, the wash under it. In play the sprite covers the cap and the hem's middle; the hem's two ends show beside it, as the Monk's do. Nothing in a slot: a vow says nothing of harm, energy, health or removal, so it has no tell; its place is the Monk's veil's, and the two never share a body.",
    "The refusal: a Monk casts at her, or she casts a spell herself: activation.ts refuses it before any event (invalid-target-untargetable), no message, no float, nothing on the wire. There is nothing to draw and the study draws nothing: the veil, worn, is the whole message to the Monk about to waste a cast. The dashed line is the study's, not the renderer's.",
    "Game zoom: the veil's hem on a bare body; a hexed foe beside her who cannot hex her (and whom she cannot hex); the end, the veil lifting off the top of the skin and the wash going out upward. No impact hook exists for this id, because nothing under it ever fires.",
  ],
);

// 9. Intimidating Aura
row(
  "Intimidating Aura: the post on the ring, silent for sixty seconds",
  [
    guardCast("intimidating-aura", 0.8),
    guardWornPanel(
      "intimidating-aura",
      "",
      (c, K) =>
        place(K.knotAt(c, "intimidating-aura"), 2.6 * CZ) +
        ctext(c[0], c[1] + K.R + 40, "the post: a bar standing on the ring at the bottom", 8),
    ),
    scene({
      actors: [
        her(ME, NEAR_A, { ring: true, over: V.guardEnd(ME, "intimidating-aura", 0.5) }),
        foe(NEAR_A),
      ],
      air: float(ME, "-12", FLOAT_DAMAGE),
    }),
    zoomRow([
      {
        me: { ring: true, over: V1.guardWorn([30, 118], "intimidating-aura") },
        label: "worn: the post",
      },
      {
        me: { ring: true, over: V1.guardWorn([108, 118], "intimidating-aura") },
        air: (c, t) => float(t, "-9", FLOAT_DAMAGE, 1) + float(c, "-12", FLOAT_DAMAGE, 1),
        label: "a weaker foe hits smaller",
      },
      {
        me: { ring: true, over: V1.guardEnd([186, 118], "intimidating-aura", 0.5) },
        them: null,
        label: "end: out upward",
      },
    ]),
  ],
  [
    "The cast, 0.75 s: the wash arrives and the post lights at 0.6 of it. The three guards that are not the vow live on the brass ring at r+3.25, where the Monk's upkeep mote parks: outside the rim, below the sprite in play, clear of E's slots inside and of the Monk's places above. A place of their own, as E allowed: E's nine slots are full, and half-steps would put pieces 0.5 u apart.",
    "Worn, 60 s: the post, a 3 u bar standing on the ring at the bottom (90 degrees), in a seat, gold on light. A bar is health (E's piece); a bar standing is health standing higher: +88 max Health, which is the bar's length and nothing else drawn. Told from Faithful's bar by its direction at any zoom, not by size.",
    "The end: the post goes out upward, no payoff: Intimidating Aura gives nothing when it ends. Its other half is silent for sixty seconds: a foe with less Health than her hits 8 smaller, and that is only ever the float. No impact hook: nothing under this id fires.",
    "Game zoom: the post on the ring; a weaker foe's smaller float beside her own; the end. A post, a bar and a hearted bar can all sit on one ring, 22.5 degrees apart, as three of E's one-piece tells do inside it.",
  ],
);

// 10. Faithful Intervention
row(
  "Faithful Intervention: the bar held on the ring, the end that heals",
  [
    guardCast("faithful-intervention", 0.8),
    guardWornPanel(
      "faithful-intervention",
      "",
      (c, K) =>
        place(K.knotAt(c, "faithful-intervention"), 2.6 * CZ) +
        ctext(c[0], c[1] + K.R + 40, "the bar held: health that will come back", 8),
    ),
    scene({
      actors: [
        her(ME, NEAR_A, {
          ring: true,
          health: 0.48,
          over: V.guardEnd(ME, "faithful-intervention", 0.5),
        }),
        foe(NEAR_A),
      ],
      air: V.payBloom(ME, 126, 0.8, rnd) + float(ME, "+126", FLOAT_HEAL),
    }),
    zoomRow([
      {
        me: { ring: true, over: V1.guardWorn([30, 118], "faithful-intervention") },
        label: "worn, no clock",
      },
      {
        me: {
          ring: true,
          health: 0.48,
          over: V1.guardEnd([108, 118], "faithful-intervention", 0.5),
        },
        air: (c, _t, K) => K.payBloom(c, 126, 0.8, rnd),
        label: "under half: bar up, bloom",
      },
      {
        me: { ring: false, over: V1.spend([186, 118], 0.6) },
        them: null,
        air: (c, _t, K) => K.payBloom(c, 126, 0.6, rnd),
        label: "a B scythe spends it: grains, bloom",
      },
    ]),
  ],
  [
    "The cast, 2 s: the wash and the bar lighting on the ring at 67.5 degrees, right of the bottom. No duration: it has no clock, and endsAt is null on its frame; the mark counts nothing down. A bar lying along the ring is E's bar, health back, held outside the rim: a heal that is waiting.",
    "Worn: the bar on the ring, 2.6 u, in a seat. It ends when damage drops her under half, or on any end at all: a foe's strip, a B scythe's spend, a Signet of Pious Light. Every end heals 126 (rank 12; 30 at rank 0), in its own message under this id: status-removed on her, then healed on her own hit with healedFor.",
    "The end at half health: the bar goes out upward (OnBodyEnd), and the heal is the Monk's answer bloom on her chest, 4 u and a unit per 18: 11.0 u for 126, under the renderer's float. The bloom is an impact under this id on healed; the rise is the body's end; two hooks, one second.",
    "Game zoom: worn; the end under half; spent by a B scythe: fourteen grains leaving her under B's ring, the bar's own end declining on releasedBy, and the bloom all the same, because the heal fires on any end. A strip by a foe: no grains, the bar rises, the bloom plays: a strip of Faithful Intervention heals her, and the art shows it.",
  ],
);

// 11. Watchful Intervention
row(
  "Watchful Intervention: the hearted bar on the ally's ring, her as source",
  [
    scene({
      actors: [
        her(ME, ALLY, { ring: false }),
        ally(ALLY, { ring: true, over: V.guardWorn(ALLY, "watchful-intervention", 0.8) }),
        foe(NEAR_A),
      ],
      air: castBar(ME, 1),
    }),
    closeUp({
      who: (c, t, m) =>
        ally([c[0], c[1]], { ...m, ring: true, over: VC.guardWorn(c, "watchful-intervention") }),
      air: (c, K) =>
        place(K.knotAt(c, "watchful-intervention"), 2.6 * CZ) +
        ctext(
          c[0],
          c[1] + K.R + 40,
          "on the ally: the bar with a white heart, left of the bottom",
          8,
        ),
    }),
    scene({
      actors: [
        her(ME, ALLY, { ring: false }),
        ally(ALLY, {
          ring: true,
          health: 0.22,
          over: V.guardEnd(ALLY, "watchful-intervention", 0.5),
        }),
        foe(NEAR_A),
      ],
      air: V.payBloom(ALLY, 170, 0.8, rnd) + float(ALLY, "+170", FLOAT_HEAL),
    }),
    zoomRow([
      {
        me: { ring: false },
        them: {
          team: C.friend,
          health: 0.7,
          ring: true,
          over: V1.guardWorn([78, 104], "watchful-intervention"),
        },
        label: "cast on an ally",
      },
      {
        me: {
          ring: true,
          over:
            V1.guardWorn([108, 118], "faithful-intervention") +
            V1.guardWorn([108, 118], "watchful-intervention"),
        },
        them: null,
        label: "both on one body: two bars",
      },
      {
        me: { ring: false },
        them: {
          team: C.friend,
          health: 0.22,
          ring: true,
          over: V1.guardEnd([234, 104], "watchful-intervention", 0.5),
        },
        air: (_c, t, K) => K.payBloom(t, 170, 0.8, rnd),
        label: "under a quarter: the ally blooms",
      },
    ]),
  ],
  [
    "The cast, 1 s, single-ally: the wash and the hearted bar arrive on the ALLY's ring, at 112.5 degrees, left of the bottom. The ally's onBody carries it: ownStatusesOf finds the status for her skill, the ally's frame has the statusId, and the Dervish as source is nothing on her own body. The ally wears Holy's wash whatever their profession: it is her Mysticism on them.",
    "Worn 60 s on the ally: Faithful's bar with a white heart, the lamp's heart, help given to another. Watchful and Faithful can share one body (a Dervish may cast it on herself, or on a Dervish wearing Faithful), so they differ in two ways: the heart and the side of the bottom. No other pair of the four can be told by place alone: all four can stack, so all four differ.",
    "The end under a quarter: the hearted bar goes out upward off the ally's ring and the bloom opens on the ally's chest, 13.4 u for 170, under the float. The impact's hit is the ally (healed, healedFor), casterFeet is hers and unused: nothing travels from her to them. The same on any strip or spend of it, as Faithful.",
    "Game zoom: cast on an ally; both interventions on one Dervish, two bars on one ring; the ally's end. A non-Dervish ally with the hearted bar is the one body on this board that wears Holy's wash without a scythe; the ring and the knot say whose.",
  ],
);

// 12. the stack
const STACK = /** @type {ZealId[]} */ (["pious-renewal", "mystic-vigor"]);
row(
  "The stack: an avatar wearing two zeals, a crust and a bar; the same hexed; a D/Mo's lamp; two gods beside each other",
  [
    closeUp({
      who: (c, t, m) =>
        avatar(
          c,
          t,
          "melandru",
          {
            ...m,
            ring: true,
            over:
              STACK.map((id) => zealsOn(CZ).zeal(c, id)).join("") +
              earthStatusVocab(CZ * FORM_SCALE).earthPlates(c, rnd).over +
              VC.knot(c, "faithful-intervention", 1, 0, 0, VC.formR),
          },
          VC,
        ),
    }),
    closeUp({
      who: (c, t, m) =>
        avatar(
          c,
          t,
          "melandru",
          {
            ...m,
            ring: true,
            over:
              STACK.map((id) => zealsOn(CZ).zeal(c, id)).join("") +
              VC.knot(c, "faithful-intervention", 1, 0, 0, VC.formR),
          },
          VC,
        ),
      air: (c) => hexHalo(c, CZ, FORM_SCALE),
    }),
    closeUp({
      who: (c, t, m) =>
        avatar(
          c,
          t,
          "lyssa",
          {
            ...m,
            ring: true,
            over:
              zealsOn(CZ).zeal(c, "heart-of-holy-flame") +
              holyAvatarVocab(CZ * FORM_SCALE).lamp(c, "spark").over +
              holyAvatarVocab(CZ * FORM_SCALE).guard(c, 0.5).over,
          },
          VC,
        ),
    }),
    scene({
      Z: 1,
      actors: [
        avatar([48, 112], [100, 90], "balthazar", { bar: true }, V1),
        avatar(
          [128, 112],
          [180, 90],
          "dwayna",
          { bar: true, ring: true, over: zealsOn(1).zeal([128, 112], "pious-renewal") },
          V1,
        ),
        her(
          [208, 112],
          [240, 90],
          { bar: true, ring: true, over: V1.zeal([208, 112], "pious-renewal") },
          V1,
        ),
      ],
      air:
        bands([128, 112], BODY * FORM_SCALE, 1) +
        zoomLabel(48, 162, "Balthazar") +
        zoomLabel(128, 162, "Dwayna, a zeal, r+8") +
        zoomLabel(208, 162, "no form, the same zeal"),
    }),
  ],
  [
    "An Avatar of Melandru wearing Pious Renewal and Mystic Vigor (E's washes summed, the tells in their slots on the grown rim), board C's Dust Cloak (the crust standing in) and Faithful Intervention's bar on the brass ring at the grown r+3.25. Inside the rim is E's and C's; the ring is the guards'; the aura is the god's. Nothing sits on anything.",
    "The same under a hex: the halo scales with the body (1.35x, 3191-skill-visuals.md:40) and floats above the bar; the signs are on the centre line, 1.5 r below the halo's top and outside the ring. Violet outside, gold on the sides, brass between, gold inside: four radii, four meanings.",
    "A D/Mo as Avatar of Lyssa with a Monk's lamp at the heart side, a guard arc on the top rim and Heart of Holy Flame's tongue: the Monk's places are the Monk's, scaled with the body; the twins are in the aura and touch none of them. The Monk's arc and the sign are both soft gold; the arc is on the rim's top, the sign at the sides, and a Dervish is never confused with a Monk.",
    "Game zoom: Avatar of Balthazar and Avatar of Dwayna side by side, then a plain Dervish wearing the same zeal as Dwayna. Two gods are told by their sign pairs, never by the cape's tint or a hue in the light. The dashed r+8 and the bar's column on the grown body: the signs at r+3 to r+9 lie on the centre line, below the r+8 line and outside the column.",
  ],
);

// 13. reads apart and load
const CROWD = (() => {
  const Z = 1;
  /** @type {Actor[]} */
  const actors = [];
  let air = "";
  let ground = "";
  const gods = /** @type {GodId[]} */ (["grenth", "balthazar", "lyssa", "melandru"]);
  for (let i = 0; i < 8; i++) {
    const c = /** @type {Pt} */ ([28 + (i % 4) * 56, 60 + Math.floor(i / 4) * 92]);
    const t = /** @type {Pt} */ ([c[0] + 40, c[1] + 10]);
    const god = i < 4 ? gods[i] : undefined;
    if (god) {
      actors.push(avatar(c, t, god, { bar: true, flare: i === 1 || i === 2 ? 1 : 0 }, V1));
      if (i === 1) ground += V1.godRing(c, REACH.nearby * 0.5, 0.9);
      if (i === 2) ground += V1.godRing(c, REACH.nearby * 0.5, 0.9) + V1.godMotes(c, rnd, 0.6);
    } else
      actors.push(
        her(
          c,
          t,
          { bar: true, ring: i % 2 === 0, over: i === 4 ? V1.zeal(c, "mystic-vigor") : "" },
          V1,
        ),
      );
    const fc = /** @type {Pt} */ ([c[0] + 28, c[1] + 46]);
    actors.push(foe(fc, { bar: true, over: i === 1 ? cue(fc, CUE.burning, 1) : "" }));
  }
  air += ctext(125, 210, "8v8: four avatars up, two answering, at 1 px per unit", 8);
  return scene({ Z, ground, actors, air });
})();
row(
  "Reads apart and load: the facings, the sign against the Monk's marks, an 8v8 with four gods up, reduced motion",
  [
    scene({
      Z: 1,
      actors: Array.from({ length: 8 }, (_, i) => {
        const c = /** @type {Pt} */ ([32 + (i % 4) * 62, 70 + Math.floor(i / 4) * 90]);
        const ang = (i * Math.PI) / 4;
        const t = /** @type {Pt} */ ([c[0] + Math.cos(ang) * 30, c[1] + Math.sin(ang) * 30]);
        return avatar(c, t, "dwayna", { bar: false }, V1);
      }),
      air: ctext(125, 206, "eight facings: the wings stay at the sides; the haft covers one", 8),
    }),
    closeUp({
      who: (c, t, m) =>
        avatar(
          c,
          t,
          "grenth",
          {
            ...m,
            ring: true,
            over:
              zealsOn(CZ).zeal(c, "mystic-corruption") +
              holyAvatarVocab(CZ * FORM_SCALE).upkeep(c).over +
              holyAvatarVocab(CZ * FORM_SCALE).lamp(c, "spark").over,
          },
          VC,
        ),
      air: (c, _K) =>
        ctext(c[0], 14, "skull in the aura; lamp, upkeep mote, hollow on the body", 8),
    }),
    CROWD,
    scene({
      ground: V.godRing(ME, REACH.nearby, 1),
      actors: [avatar(ME, NEAR_A, "lyssa", { flare: 1, breath: 1 }), foe(NEAR_A), foe(NEAR_B)],
      air:
        V.godMotes(ME, rnd, 0.6) +
        float(NEAR_A, "-1", FLOAT_ENERGY) +
        float(NEAR_B, "-1", FLOAT_ENERGY) +
        ctext(ME[0], ME[1] + 56, "reduced motion: ring at rest, flare still, motes still", 8),
    }),
  ],
  [
    "Eight facings of Avatar of Dwayna at game zoom: the signs are fixed in view coordinates, right and left, like E's slots and the Monk's places; the scythe's haft lies over whichever side she faces, and the other wing shows. That is why the sign is worn twice, and why it is never one glyph at the crown: the crown is under the sprite in play.",
    "The sign against the Monk's marks on one body (a D/Mo as Avatar of Grenth): the lamp at the heart side (a disc with a heart, inside), the upkeep mote on the ring (a mote with the warm edge, upper right), Mystic Corruption's hollow (a ring of gold, inside, lower half) and the skull (a glyph in the aura, outside, at the sides). Four places, four shapes; nothing here is violet or edged.",
    "Load: an 8v8 with four avatars up. Each costs what #3229 already draws plus two static glyphs; an answer is one ring for 0.3 s and one flare for 0.4 s, a few times in ten seconds across the field. Four forms each losing an enchantment every 5 s is 48 rings a minute across the field, 0.3 s each: a ring is on screen for 14 s of every 60, under one at a time on average.",
    "Reduced motion: the aura still and full (formAuraBreath returns 1 today), the signs laid whole at the change and dimming in place at the end with no rise, the answer ring at rest at its reach for 0.3 s, the flare a still white core for 0.4 s, the motes standing at the signs, the bloom open at full size. The veil formed whole; the knots lit at once.",
  ],
);

// ---- the board ----------------------------------------------------------------------------
const LEFT = 20;
const TOP = 64;
const GAP = 12;
const CAPTION_LINES = 10;
const ROW_H = 18 + PH + Math.ceil(CAPTION_LINES * 13.2 + 4) + 12;
const W = LEFT * 2 + 4 * (PW + GAP) - GAP;
const EXTRA_ROWS = 2;
const H = TOP + (rows.length + EXTRA_ROWS) * ROW_H + 52;
const HEADS = ["the change, or the beat", "worn", "the answer, or the end", "at game zoom"];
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
/** The kit on a floor: an avatar answering, a Dervish with a vow, an ally with the hearted bar, all at study zoom. */
const kitOn = () => {
  const a = /** @type {Pt} */ ([70, 92]);
  const b = /** @type {Pt} */ ([186, 70]);
  const c = /** @type {Pt} */ ([64, 184]);
  const d = /** @type {Pt} */ ([196, 170]);
  return scene({
    ground: V.godRing(a, REACH.adjacent, 0.9),
    actors: [
      avatar(a, b, "balthazar", { flare: 1 }),
      her(b, d, { ring: true, over: V.vow(b) }),
      ally(c, {
        ring: true,
        over: V.guardWorn(c, "watchful-intervention") + V.guardWorn(c, "intimidating-aura"),
      }),
      foe(d, { over: cue(d, CUE.burning) }),
    ],
  });
};
/** The ladder on a floor at the close-up zoom, on the ground a figure really has: an avatar with its signs and two knots. */
const ladderOn = () =>
  closeUp({
    who: (c, t, m) =>
      avatar(
        c,
        t,
        "grenth",
        {
          ...m,
          real: true,
          ring: true,
          over:
            zealsOn(CZ).wash(c) +
            VC.knot(c, "faithful-intervention", 1, 0, 0, VC.formR) +
            VC.knot(c, "intimidating-aura", 1, 0, 0, VC.formR),
        },
        VC,
      ),
  });
extraRow(rows.length, "Floors: the kit on grass, hall, snow and the heavenly floor", [
  [
    kitOn(),
    "Grass (Training Ground): the cold aura is a pale ring on dark olive, the signs gold on it in their seats; the veil's elite hem and the knots are gold on the wash and the brass ring; the god's ring is Holy's line over the warm edge.",
    TRAIN,
  ],
  [
    kitOn(),
    "Hall: the same on warm grey. The aura is the one cold thing on a body here and says 'a form' by itself; the cape's tint leans the god's way against the grey, 0.3 of it still the player's blue: a hint, not a read; the sign is the read.",
    HALL,
  ],
  [
    kitOn(),
    "Snow: the aura #c8def2 is nearly the floor's tone and goes; the grown body and the signs carry 'a form'. The seats carry the signs and the knots on grey; the ring's warm edge carries, as every Holy ring. Dove ash is close to the floor; its wings are the read.",
    SNOW,
  ],
  [
    kitOn(),
    "The heavenly floor, pale cream, the worst case: the aura is gone, the veil's cap is gone, the wash is gone off the sprite. What stays: the body's size, the toned cape (darker than cream), the signs and the knots in their seats, the elite hem, the ring's warm edge. The god is still read.",
    HEAVENLY,
  ],
]);
extraRow(
  rows.length + 1,
  "Floors: an avatar at 3.4x on the ground a figure really has: no disc, the shadow lower right, the sprite over the marks",
  [
    [
      ladderOn(),
      "Grass: no disc. The shadow (half black, lower right) and the stand-in sprite, 0.9 r wide and 2 r tall, over the body: the signs at the sides are clear of it on every facing, the two knots below the ring are clear of it, the wash shows on the shadow and faintly off it.",
      TRAIN,
    ],
    [
      ladderOn(),
      "Hall: the same. The aura's inner step shows round the sprite's foot; the skulls sit in their seats on the aura; the cape toned to bone is the darkest thing behind the sprite.",
      HALL,
    ],
    [
      ladderOn(),
      "Snow: the aura is gone off the shadow; the body's size, the skulls in their seats and the knots on the ring say form, god and guards. The seats are the one thing that keeps a 6 u gold glyph on pale grey.",
      SNOW,
    ],
    [
      ladderOn(),
      "Heavenly: the aura gone, the wash gone, the seats carrying skulls and knots on cream, the ring's warm edge carrying. Accepted as E accepted the wash: the aura is a form's colour, never a god's only tell, and every god keeps its seated signs.",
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
    "Holy avatar study (#5997): Mysticism board F, the five gods on the body, their answers and the four guards (Dervish, epic #5273)",
    15,
  ) +
  text(
    LEFT,
    44,
    `${f(S)} px/unit (bodies ${f(R)} px, formed ${f(R * FORM_SCALE)} px); close-ups 3.4x, game 1 px/unit. F1: the gods, the change, the return, the answers; F2: the guards. Aura, scale, ring, floats, cues, bars, halo: the renderer's`,
    10,
    C.inkDim,
  ) +
  HEADS.map((h, i) => text(LEFT + i * (PW + GAP), 58, h, 9, C.inkDim)).join("") +
  boardBody +
  text(
    LEFT,
    H - 30,
    `signs: gold ${HOLY.gold}, flared ${HOLY.core}, 6 u at r+3 to r+9 · ashes, 0.7 into the cape, ${GOD_IDS.map((g) => GODS[g].ash).join(" ")} · aura ${V.AURA.colour} unchanged · knots on the ring at r+3.25 · vow hem ${HOLY.eliteGold}`,
    10,
    C.inkDim,
  ) +
  text(
    LEFT,
    H - 14,
    `leaf, wing, sword, skull, twins: the gods · bar: Faithful · hearted bar: Watchful · post: Intimidating Aura · veil: Vow of Silence · a ray means she changed; a ring from the aura's edge, the god answered · ${String(GUARD_IDS.length + GOD_IDS.length)} skills`,
    10,
    C.inkDim,
  ) +
  "</svg>";
const { out, bytes } = render("5273-holy-avatar-study", svg, W);
console.log(
  `${out}: ${String(Math.round(bytes / 1024))} KB, ${String(W)}x${String(H)} (svg ${String(svg.length)} bytes)`,
);
