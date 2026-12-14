// Study (#5235): can the skill icons reach the Character 2.0 / Map 2.0 bar
// (code-drawn, lit from the north-west, layered) without losing what the
// composed system gives us? Four variants of the same 26 skills:
//
//   A  today's icon, the committed SVG, untouched
//   B  lit layers: the same plate, glyph and modifier, each given form under
//      the 315° sun (bevel, gradient, hard cast shadow)
//   C  2.5D glyph: the plate is a slab (lit top, bright lip, darker front
//      face) and the glyph a small extruded object on it, shadow south-east
//   D  illustrated: one richer hand-drawn look on four skills, to price it
//
//   company heavy node scripts/assets/5235-skill-icon-2-study.mjs
//
// Writes docs/art/skill-icon-2/*.png and prints the byte table study.md
// quotes. Reads icon-kit, glyph-table and skill-icon-table read-only;
// changes no shipped icon and nothing under apps/ or packages/.

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

import { GLYPHS, MODIFIERS } from "./glyph-table.mjs";
import { C } from "./icon-kit.mjs";
import { SKILL_ICONS } from "./skill-icon-table.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const iconsDir = join(root, "apps", "web", "public", "icons");
const outDir = join(root, "docs", "art", "skill-icon-2");
mkdirSync(outDir, { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), "5235-"));

// ---------------------------------------------------------------------------
// The representative set: every profession, the one common skill, every
// SkillType once, eight elites. Type and elite are copied from
// packages/game-core/src/skills/catalog/ (a study hardcodes; the pipeline
// would read the catalog).
// ---------------------------------------------------------------------------

/** @type {ReadonlyArray<{ id: string, type: string, elite: boolean }>} */
const SET = [
  { id: "warrior.frenzy", type: "stance", elite: false },
  { id: "warrior.hundred-blades", type: "skill", elite: true },
  { id: "warrior.charge", type: "shout", elite: true },
  { id: "ranger.brutal-strike", type: "pet-attack", elite: false },
  { id: "ranger.barbed-trap", type: "trap", elite: false },
  { id: "ranger.edge-of-extinction", type: "nature-ritual", elite: false },
  { id: "ranger.apply-poison", type: "preparation", elite: false },
  { id: "monk.orison-of-healing", type: "spell", elite: false },
  { id: "monk.protective-spirit", type: "enchantment", elite: false },
  { id: "necromancer.well-of-suffering", type: "well", elite: false },
  { id: "necromancer.plague-signet", type: "signet", elite: true },
  { id: "mesmer.empathy", type: "hex", elite: false },
  { id: "mesmer.energy-surge", type: "spell", elite: true },
  { id: "elementalist.fireball", type: "spell", elite: false },
  { id: "elementalist.glyph-of-lesser-energy", type: "glyph", elite: false },
  { id: "elementalist.ward-against-melee", type: "ward", elite: false },
  { id: "assassin.death-blossom", type: "attack", elite: false },
  { id: "assassin.way-of-the-assassin", type: "stance", elite: true },
  { id: "ritualist.splinter-weapon", type: "weapon-spell", elite: false },
  { id: "ritualist.union", type: "binding-ritual", elite: false },
  { id: "ritualist.protective-was-kaolai", type: "item-spell", elite: false },
  { id: "paragon.go-for-the-eyes", type: "shout", elite: false },
  { id: "paragon.aggressive-refrain", type: "echo", elite: false },
  { id: "paragon.defensive-anthem", type: "chant", elite: true },
  { id: "dervish.avatar-of-grenth", type: "form", elite: true },
  { id: "common.resurrection-signet", type: "signet", elite: false },
];

/** The eight on the bar mock: one per state, three elites among them. */
const BAR = [
  "elementalist.fireball",
  "warrior.hundred-blades",
  "monk.protective-spirit",
  "mesmer.empathy",
  "ranger.apply-poison",
  "assassin.death-blossom",
  "mesmer.energy-surge",
  "necromancer.plague-signet",
];

/** @type {Record<string, string>} */
const INITIAL = {
  warrior: "W",
  ranger: "R",
  monk: "Mo",
  necromancer: "N",
  mesmer: "Me",
  elementalist: "E",
  assassin: "A",
  ritualist: "Rt",
  paragon: "P",
  dervish: "D",
  common: "·",
};

/** @param {string} id */
const label = (id) => {
  const dot = id.indexOf(".");
  const name = id
    .slice(dot + 1)
    .split("-")
    .map((w) => (w[0] ?? "").toUpperCase() + w.slice(1))
    .join(" ");
  return `${name} (${INITIAL[id.slice(0, dot)] ?? "?"})`;
};

// ---------------------------------------------------------------------------
// Colour helpers. The sun is from the north-west (visual-style §2), so every
// gradient runs light top-left to dark bottom-right and every shadow falls
// to the south-east, hard-edged, 55% of `#080b10` (§3).
// ---------------------------------------------------------------------------

const SHADOW = "#080b10";
const SHADOW_A = 0.55;

/** @param {string} h */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** @param {number[]} v */
const hex = (v) =>
  `#${v
    .map((x) =>
      Math.max(0, Math.min(255, Math.round(x)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
/** @param {string} a @param {string} b @param {number} t */
const mix = (a, b, t) => {
  const A = rgb(a);
  const B = rgb(b);
  return hex(A.map((v, i) => v + ((B[i] ?? 0) - v) * t));
};
/** Lighter (k > 1) or darker (k < 1). @param {string} h @param {number} k */
const shade = (h, k) => (k < 1 ? mix(h, "#000000", 1 - k) : mix(h, "#ffffff", k - 1));
/** The plate tint today: the hue 30% over `plate`. @param {string} hue */
const plateTint = (hue) => mix(C.plate, hue, 0.3);

/** The markup inside a committed icon's root element. @param {string} file */
const inner = (file) =>
  readFileSync(file, "utf8")
    .replace(/^[\s\S]*?<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "");

/** @param {string} id */
const owner = (id) => id.slice(0, id.indexOf("."));
/** The palette as an open map, so an unknown owner falls back. */
const HUES = /** @type {Record<string, string | undefined>} */ (C);
/** @param {string} id */
const hueOf = (id) => (owner(id) === "common" ? C.inkDim : (HUES[owner(id)] ?? C.inkDim));
/** The profession silhouette, from its committed icon. @param {string} id */
const watermark = (id) =>
  owner(id) === "common" ? "" : inner(join(iconsDir, "profession", `${owner(id)}.svg`));

/** @param {string} id */
const rowOf = (id) => {
  const row = SKILL_ICONS[id];
  if (row === undefined) throw new Error(`${id}: no icon row`);
  const glyph = GLYPHS[row.glyph];
  if (glyph === undefined) throw new Error(`${id}: no glyph ${row.glyph}`);
  const modifier = row.modifier === undefined ? undefined : MODIFIERS[row.modifier];
  return { glyph: glyph.draw(), modifier: modifier?.draw() };
};

/** Every ink and casing colour in a glyph's markup swapped. @param {string} m @param {string} ink @param {string} casing */
const recolour = (m, ink, casing) => m.replaceAll(C.ink, ink).replaceAll(C.bg, casing);

/** A linear gradient along the sun, in user units of the 24 grid. */
const sunGrad = (
  /** @type {string} */ id,
  /** @type {string} */ light,
  /** @type {string} */ dark,
  x1 = 1,
  y1 = 1,
  x2 = 23,
  y2 = 23,
) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${String(x1)}" y1="${String(y1)}" x2="${String(x2)}" y2="${String(y2)}"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`;

const PLATE = `x="1" y="1" width="22" height="22" rx="3.5"`;

// ---------------------------------------------------------------------------
// A: today.
// ---------------------------------------------------------------------------

/** @param {string} id */
const variantA = (id) => inner(join(iconsDir, "skill", `${id}.svg`));

// ---------------------------------------------------------------------------
// B: lit layers. Same composition; the plate gets a sun gradient, a light
// lip top-left and a dark lip bottom-right (two clipped copies of itself),
// the watermark is stamped in, the glyph throws a hard shadow one unit
// south-east and is lit along the sun, the modifier disc is a lit disc.
// ---------------------------------------------------------------------------

/** The lit plate shared by B and D. @param {string} u @param {string} hue */
const litPlate = (u, hue) => {
  const tint = plateTint(hue);
  return (
    `<defs>${sunGrad(`pb${u}`, shade(tint, 1.4), shade(tint, 0.66))}` +
    sunGrad(`ib${u}`, "#ffffff", "#8e9bab", 4, 4, 20, 20) +
    `<clipPath id="cb${u}"><rect ${PLATE}/></clipPath></defs>` +
    `<rect ${PLATE} fill="${shade(tint, 0.42)}"/>` +
    `<g clip-path="url(#cb${u})">` +
    `<rect ${PLATE} transform="translate(-1,-1)" fill="${shade(tint, 1.8)}"/>` +
    `<rect ${PLATE} transform="translate(1,1)" fill="url(#pb${u})"/></g>` +
    `<rect ${PLATE} fill="none" stroke="${hue}" stroke-width="1"/>`
  );
};

/** @param {string} id @param {string} u */
const variantB = (id, u) => {
  const hue = hueOf(id);
  const { glyph, modifier } = rowOf(id);
  const mark = watermark(id);
  const stamped =
    mark === ""
      ? ""
      : `<g opacity="0.35" transform="translate(3.5,3.5) scale(0.75)">${mark.replaceAll(hue, SHADOW)}</g>` +
        `<g opacity="0.2" transform="translate(3,3) scale(0.75)">${mark}</g>`;
  const glyphShadow = `<g opacity="${String(SHADOW_A)}" transform="translate(2.2,2.2) scale(0.88)">${recolour(glyph, SHADOW, SHADOW)}</g>`;
  const glyphRim = `<g opacity="0.9" transform="translate(0.7,0.7) scale(0.88)">${recolour(glyph, "#ffffff", shade(C.bg, 1.6))}</g>`;
  const glyphLit = `<g transform="translate(1.2,1.2) scale(0.88)">${glyph.replaceAll(C.ink, `url(#ib${u})`)}</g>`;
  const mod =
    modifier === undefined
      ? ""
      : `<circle cx="19.8" cy="18.8" r="4.6" fill="${SHADOW}" fill-opacity="${String(SHADOW_A)}"/>` +
        `<circle cx="19" cy="18" r="4.6" fill="url(#db${u})"/>` +
        `<circle cx="19" cy="18" r="4.6" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="0.6"/>` +
        modifier.replaceAll(C.ink, `url(#ib${u})`);
  return (
    litPlate(u, hue) +
    `<defs><radialGradient id="db${u}" gradientUnits="userSpaceOnUse" cx="17.5" cy="16.5" r="6"><stop offset="0" stop-color="#2a313c"/><stop offset="1" stop-color="${C.bg}"/></radialGradient></defs>` +
    stamped +
    glyphShadow +
    glyphRim +
    glyphLit +
    mod
  );
};

// ---------------------------------------------------------------------------
// C: 2.5D glyph. The plate is a slab seen from the game's view: a lit top,
// a bright lip along the north edge, a darker front face along the south
// edge (visual-style §3: lip > top > face). The glyph is extruded by
// `H` units (copies stepped south in the face colour under a lit top copy)
// and throws a hard shadow south-east by the sun at 50° (0.84·H, so the
// shadow starts past the front face). The modifier disc is a raised button.
// ---------------------------------------------------------------------------

const H = 2.4;
const STEP = 0.4;
const FACE_T = 0.42;

/** @param {string} m markup in ink @param {string} face colour of the sides @param {string} casing */
const extrude = (m, face, casing) => {
  let out = "";
  for (let t = H; t > 0; t -= STEP) {
    out += `<g transform="translate(0,${t.toFixed(2)})">${recolour(m, face, casing)}</g>`;
  }
  return out;
};

/** @param {string} id @param {string} u */
const variantC = (id, u) => {
  const hue = hueOf(id);
  const tint = plateTint(hue);
  const top = shade(tint, 1.18);
  const face = shade(tint, 0.45);
  const { glyph, modifier } = rowOf(id);
  const mark = watermark(id);
  const carved =
    mark === ""
      ? ""
      : `<g opacity="0.3" transform="translate(2.6,2.6) scale(0.75)">${mark.replaceAll(hue, SHADOW)}</g>` +
        `<g opacity="0.14" transform="translate(3.4,3.4) scale(0.75)">${mark.replaceAll(hue, "#ffffff")}</g>` +
        `<g opacity="0.18" transform="translate(3,3) scale(0.75)">${mark}</g>`;
  const inkFace = mix(shade(C.ink, FACE_T), hue, 0.35);
  const g = (/** @type {string} */ body, dx = 0, dy = 0) =>
    `<g transform="translate(${(1.2 + dx).toFixed(2)},${(1.2 + dy).toFixed(2)}) scale(0.88)">${body}</g>`;
  const shadowOff = 0.84 * H;
  const glyphShadow = `<g opacity="${String(SHADOW_A)}">${g(recolour(glyph, SHADOW, SHADOW), shadowOff, H + shadowOff)}</g>`;
  const glyphSides = g(extrude(glyph, inkFace, shade(C.bg, 0.8)));
  const glyphTop = g(glyph.replaceAll(C.ink, `url(#ic${u})`));
  const mod =
    modifier === undefined
      ? ""
      : `<ellipse cx="${(19 + shadowOff).toFixed(2)}" cy="${(18 + 1 + shadowOff).toFixed(2)}" rx="4.6" ry="4.6" fill="${SHADOW}" fill-opacity="${String(SHADOW_A)}"/>` +
        `<rect x="14.4" y="18" width="9.2" height="1" fill="${shade(C.bg, 0.7)}"/>` +
        `<circle cx="19" cy="19" r="4.6" fill="${shade(C.bg, 0.7)}"/>` +
        `<circle cx="19" cy="18" r="4.6" fill="url(#dc${u})"/>` +
        `<path d="M15.2 16.2A4.6 4.6 0 0 1 19 13.4" fill="none" stroke="#fff" stroke-opacity="0.25" stroke-width="0.8"/>` +
        `<g transform="translate(0.4,0.4)" opacity="${String(SHADOW_A)}">${recolour(modifier, SHADOW, SHADOW)}</g>` +
        modifier.replaceAll(C.ink, `url(#ic${u})`);
  return (
    `<defs>${sunGrad(`pc${u}`, shade(top, 1.12), shade(top, 0.88))}` +
    sunGrad(`ic${u}`, "#ffffff", "#aab6c4", 4, 4, 20, 20) +
    `<radialGradient id="dc${u}" gradientUnits="userSpaceOnUse" cx="17.5" cy="16.5" r="6"><stop offset="0" stop-color="#2a313c"/><stop offset="1" stop-color="${C.bg}"/></radialGradient>` +
    `<clipPath id="cc${u}"><rect ${PLATE}/></clipPath></defs>` +
    // The slab: front face, then the top two units shorter, then the lip.
    `<rect ${PLATE} fill="${face}"/>` +
    `<g clip-path="url(#cc${u})"><rect x="1" y="1" width="22" height="19" rx="3.5" fill="url(#pc${u})"/>` +
    `<path d="M4.5 1.5H19.5" stroke="#fff" stroke-opacity="0.4" stroke-width="1" stroke-linecap="round"/>` +
    `<path d="M1.5 4.5V18" stroke="#fff" stroke-opacity="0.12" stroke-width="1" stroke-linecap="round"/></g>` +
    `<rect ${PLATE} fill="none" stroke="${hue}" stroke-width="1"/>` +
    carved +
    glyphShadow +
    glyphSides +
    glyphTop +
    mod
  );
};

// ---------------------------------------------------------------------------
// D: illustrated, four skills, on the lit plate of B. Original pictures from
// the same vocabulary (orb and tail, figure under a dome, figure in a broken
// ring, a fan of blades): nothing copied. Each is a one-off drawing.
// ---------------------------------------------------------------------------

const cased = (/** @type {string} */ d, /** @type {string} */ fill) =>
  `<path d="${d}" fill="${fill}" stroke="${C.bg}" stroke-width="0.8" stroke-linejoin="round"/>`;
const shadowOf = (/** @type {string} */ d, dx = 1, dy = 1) =>
  `<path d="${d}" transform="translate(${String(dx)},${String(dy)})" fill="${SHADOW}" fill-opacity="${String(SHADOW_A)}"/>`;

/** @type {Record<string, (u: string) => string>} */
const ILLUSTRATED = {
  "elementalist.fireball": (u) => {
    const tail = "M11 12.5C8.5 14 6 16.5 3.5 20.5C7 19 9.5 17 12.5 14.5Z";
    const tail2 = "M9.5 9.5C7 10 5 11 3 12.5C5.5 12.5 7.5 12 9.8 11Z";
    const orb = "M15 9m-5.4 0a5.4 5.4 0 1 0 10.8 0a5.4 5.4 0 1 0 -10.8 0";
    return (
      litPlate(u, C.elementalist) +
      `<defs><radialGradient id="fo${u}" gradientUnits="userSpaceOnUse" cx="13.3" cy="7.3" r="7.5"><stop offset="0" stop-color="#fff8d0"/><stop offset="0.35" stop-color="#ffc247"/><stop offset="0.75" stop-color="#f05a22"/><stop offset="1" stop-color="#8a1e12"/></radialGradient>` +
      `${sunGrad(`ft${u}`, "#ffb347", "#c22f14", 12, 12, 3, 20)}</defs>` +
      shadowOf(orb + tail + tail2, 1.1, 1.2) +
      cased(tail2, `url(#ft${u})`) +
      cased(tail, `url(#ft${u})`) +
      cased(orb, `url(#fo${u})`) +
      `<path d="M11.4 6.2A4 4 0 0 1 14.6 4.6" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="0.9" stroke-linecap="round"/>`
    );
  },
  "monk.protective-spirit": (u) => {
    const dome = "M4 16.5A8 8 0 0 1 20 16.5Z";
    const figure =
      "M12 9.2m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M8.4 16.5C8.4 12.6 15.6 12.6 15.6 16.5Z";
    return (
      litPlate(u, C.monk) +
      `<defs>${sunGrad(`pd${u}`, "#9fe9ef", "#1b7f88", 6, 8, 18, 17)}</defs>` +
      `<ellipse cx="12.6" cy="17.6" rx="8.4" ry="1.5" fill="${SHADOW}" fill-opacity="0.45"/>` +
      `<path d="M4 16.5A8 8 0 0 1 20 16.5Z" fill="${SHADOW}" fill-opacity="0.3" transform="translate(0.8,0.9)"/>` +
      `<path d="${figure}" transform="translate(0.7,0.7)" fill="${SHADOW}" fill-opacity="${String(SHADOW_A)}"/>` +
      cased(figure, `url(#ib${u})`) +
      `<path d="${dome}" fill="url(#pd${u})" fill-opacity="0.38" stroke="${C.enchantment}" stroke-width="1.4" stroke-linejoin="round"/>` +
      `<path d="M6 13.2A6.5 6.5 0 0 1 10.2 9.3" fill="none" stroke="#fff" stroke-opacity="0.75" stroke-width="1" stroke-linecap="round"/>` +
      `<path d="M4 16.5H20" stroke="#fff" stroke-opacity="0.35" stroke-width="0.8"/>`
    );
  },
  "mesmer.empathy": (u) => {
    const figure = "M12 8.2m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M8.4 16C8.4 11.8 15.6 11.8 15.6 16Z";
    const spark =
      "M14.5 2.5L17.5 7L21 6L18.5 10L21.5 12.5L17 12L15.5 15.5L14.3 11.5L10 11.8L13.3 9.3L11.5 5.3L15 7Z";
    return (
      litPlate(u, C.mesmer) +
      `<defs><radialGradient id="sk${u}" gradientUnits="userSpaceOnUse" cx="16" cy="8.5" r="6"><stop offset="0" stop-color="#fff3a8"/><stop offset="0.5" stop-color="#ff9d3b"/><stop offset="1" stop-color="#c8341f"/></radialGradient></defs>` +
      `<circle cx="12.8" cy="12.8" r="9" fill="none" stroke="${SHADOW}" stroke-opacity="${String(SHADOW_A)}" stroke-width="2" stroke-dasharray="4.4 3.4"/>` +
      `<circle cx="12" cy="12" r="9" fill="none" stroke="${C.hex}" stroke-width="2" stroke-dasharray="4.4 3.4"/>` +
      `<circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="0.7" stroke-dasharray="4.4 3.4" transform="translate(-0.3,-0.3)"/>` +
      `<path d="${figure}" transform="translate(0.8,0.8)" fill="${SHADOW}" fill-opacity="${String(SHADOW_A)}"/>` +
      cased(figure, `url(#ib${u})`) +
      shadowOf(spark, 0.9, 0.9) +
      cased(spark, `url(#sk${u})`)
    );
  },
  "warrior.hundred-blades": (u) => {
    const blades = [-52, -26, 0, 26, 52]
      .map((deg) => {
        const a = ((deg - 90) * Math.PI) / 180;
        /** @type {[number, number]} */
        const tip = [12 + 9.5 * Math.cos(a), 17.5 + 9.5 * Math.sin(a)];
        const w = 1.5;
        /** @type {[number, number]} */
        const n = [Math.cos(a + Math.PI / 2) * w, Math.sin(a + Math.PI / 2) * w];
        /** @type {[number, number]} */
        const base = [12 + 2 * Math.cos(a), 17.5 + 2 * Math.sin(a)];
        return `M${(base[0] - n[0]).toFixed(2)} ${(base[1] - n[1]).toFixed(2)}L${tip[0].toFixed(2)} ${tip[1].toFixed(2)}L${(base[0] + n[0]).toFixed(2)} ${(base[1] + n[1]).toFixed(2)}Z`;
      })
      .join("");
    const guard = "M7.5 17h9v1.8h-9z";
    const grip = "M11 18.8h2v3.2h-2z";
    return (
      litPlate(u, C.warrior) +
      `<defs>${sunGrad(`st${u}`, "#f6f8fb", "#7e8a9b", 6, 6, 18, 16)}${sunGrad(`au${u}`, "#f1cf5a", "#8a6410", 7, 16, 17, 20)}</defs>` +
      shadowOf(blades + guard + grip, 1, 1.2) +
      cased(blades, `url(#st${u})`) +
      `<path d="M12 8.2V17.5" stroke="#fff" stroke-opacity="0.6" stroke-width="0.5"/>` +
      cased(guard, `url(#au${u})`) +
      cased(grip, "#3a2a1c") +
      `<circle cx="12" cy="22" r="1" fill="url(#au${u})" stroke="${C.bg}" stroke-width="0.6"/>`
    );
  },
};

const VARIANTS = /** @type {const} */ ([
  ["a", "A · today", (/** @type {string} */ id) => variantA(id)],
  ["b", "B · lit layers", variantB],
  ["c", "C · 2.5D glyph", variantC],
  [
    "d",
    "D · illustrated (4)",
    (/** @type {string} */ id, /** @type {string} */ u) => ILLUSTRATED[id]?.(u),
  ],
]);

// ---------------------------------------------------------------------------
// Sheets. Every icon is a nested <svg> on the 24 grid; gradient ids carry a
// unique suffix so one sheet can hold hundreds.
// ---------------------------------------------------------------------------

let uid = 0;
/** @param {(id: string, u: string) => string | undefined} draw @param {string} id */
const icon = (draw, id) => draw(id, `-${String(++uid)}`);

const BG = "#0e1116";
const FONT = `font-family="DejaVu Sans" fill="${C.inkDim}"`;

/** @param {number} x @param {number} y @param {number} s @param {string | undefined} body */
const place = (x, y, s, body) =>
  body === undefined
    ? `<text x="${String(x + s / 2)}" y="${String(y + s / 2 + 3)}" text-anchor="middle" font-size="9" ${FONT}>—</text>`
    : `<svg x="${String(x)}" y="${String(y)}" width="${String(s)}" height="${String(s)}" viewBox="0 0 24 24">${body}</svg>`;

/** @param {number} w @param {number} h @param {string} body */
const sheet = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${String(w)}" height="${String(h)}" viewBox="0 0 ${String(w)} ${String(h)}"><rect width="100%" height="100%" fill="${BG}"/>${body}</svg>`;

/** @param {string} name @param {string} svg @param {number} w */
const render = (name, svg, w) => {
  const src = join(tmp, `${name}.svg`);
  const png = join(tmp, `${name}.png`);
  writeFileSync(src, svg);
  execFileSync("inkscape", [src, "-w", String(w), "-o", png], { stdio: "ignore" });
  return png;
};

/** @param {string[]} args */
const magick = (args) => execFileSync("magick", args, { stdio: "ignore" });

/** @param {string} png @param {string} name */
const publish = (png, name) => {
  const out = join(outDir, name);
  magick([png, "-strip", "-define", "png:compression-level=9", out]);
  return out;
};

// variants.png: the set at 48 px, two half-columns, A B C D.
{
  const half = 13;
  const cell = 48;
  const gap = 6;
  const labelW = 150;
  const colW = labelW + 4 * (cell + gap) + 8;
  const top = 22;
  const rowH = cell + gap;
  let body = "";
  SET.forEach((s, i) => {
    const col = Math.floor(i / half);
    const row = i % half;
    const x0 = 8 + col * colW;
    const y = top + row * rowH;
    body += `<text x="${String(x0)}" y="${String(y + cell / 2 + 4)}" font-size="11" ${FONT}>${label(s.id)}</text>`;
    VARIANTS.forEach(([, , draw], v) => {
      body += place(x0 + labelW + v * (cell + gap), y, cell, icon(draw, s.id));
    });
  });
  for (const col of [0, 1]) {
    VARIANTS.forEach(([k], v) => {
      body += `<text x="${String(8 + col * colW + labelW + v * (cell + gap) + cell / 2)}" y="14" text-anchor="middle" font-size="11" font-weight="bold" ${FONT}>${k.toUpperCase()}</text>`;
    });
  }
  const w = 2 * colW + 8;
  const h = top + half * rowH + 4;
  publish(render("variants", sheet(w, h, body), w), "variants.png");
}

// sizes.png: every variant at 24 px and 16 px, real size, in one row each.
{
  const labelW = 116; // 116 + 26 · 26 + 8 = 800, the sheet cap
  const pitch24 = 24 + 2;
  const pitch16 = 16 + 2;
  let y = 6;
  let body = "";
  for (const [, title, draw] of VARIANTS) {
    body += `<text x="8" y="${String(y + 17)}" font-size="11" ${FONT}>${title}</text>`;
    SET.forEach((s, i) => {
      body += place(labelW + i * pitch24, y, 24, icon(draw, s.id));
    });
    y += pitch24 + 2;
    SET.forEach((s, i) => {
      body += place(labelW + i * pitch16, y, 16, icon(draw, s.id));
    });
    y += pitch16 + 8;
  }
  const w = labelW + SET.length * pitch24 + 8;
  publish(render("sizes", sheet(w, y, body), w), "sizes.png");
}

// zoom-<v>.png: 24 px and 16 px grids rendered at 1× and blown up 4× with
// no filtering, so what is shown is the real raster.
for (const [k, title, draw] of VARIANTS) {
  const ids = k === "d" ? SET.filter((s) => ILLUSTRATED[s.id] !== undefined) : SET;
  const cols = 7;
  const grid = (/** @type {number} */ s, /** @type {number} */ pitch) => {
    const rows = Math.ceil(ids.length / cols);
    let body = "";
    ids.forEach((sk, i) => {
      body += place(1 + (i % cols) * pitch, 1 + Math.floor(i / cols) * pitch, s, icon(draw, sk.id));
    });
    const w = cols * pitch + 2;
    const h = rows * pitch + 2;
    return render(`zoom-${k}-${String(s)}`, sheet(w, h, body), w);
  };
  const g24 = grid(24, 26);
  const g16 = grid(16, 18);
  const big24 = join(tmp, `zoom-${k}-24x4.png`);
  const big16 = join(tmp, `zoom-${k}-16x4.png`);
  magick([g24, "-filter", "point", "-resize", "400%", big24]);
  magick([g16, "-filter", "point", "-resize", "400%", big16]);
  const out = join(tmp, `zoom-${k}.png`);
  magick([
    "-background",
    BG,
    "-fill",
    C.inkDim,
    "-font",
    "DejaVu-Sans",
    "-pointsize",
    "14",
    `label:${title} · 24 px at 4×`,
    big24,
    `label:${title} · 16 px at 4×`,
    big16,
    "-gravity",
    "west",
    "-append",
    out,
  ]);
  publish(out, `zoom-${k}.png`);
}

// bar.png and colour-blind.png: eight HUD slots per variant with the real
// overlay look (styles.css .hud-skill and friends, 48 px, 6 px gap).
const STATES = [
  "ready",
  "elite",
  "recharge 7 s",
  "no energy",
  "casting",
  "hover",
  "elite · 3 s",
  "adrenaline",
];

/** @param {number} i @param {string} u @param {string | undefined} body */
const slot = (i, u, body) => {
  const s = 48;
  const x = 8 + i * (s + 6);
  const y = 6;
  const elite = i === 1 || i === 6;
  const hover = i === 5;
  const border = elite
    ? `<rect x="${String(x + 0.5)}" y="${String(y + 0.5)}" width="47" height="47" fill="none" stroke="#d4a72c" stroke-width="1"/>` +
      `<rect x="${String(x + 2.5)}" y="${String(y + 2.5)}" width="43" height="43" fill="none" stroke="#d4a72c" stroke-width="1"/>`
    : `<rect x="${String(x + 0.5)}" y="${String(y + 0.5)}" width="47" height="47" fill="none" stroke="${hover ? "#59c2ff" : C.line}" stroke-width="1"/>`;
  const inset = elite ? 3 : 1;
  const innerS = s - 2 * inset;
  let over = "";
  // Recharge wipe: conic from 12 o'clock, the shaded remainder clockwise to 12.
  const wipe = (/** @type {number} */ r) => {
    const a0 = (1 - r) * 2 * Math.PI - Math.PI / 2;
    const cx = x + s / 2;
    const cy = y + s / 2;
    const R = s;
    const sx = cx + R * Math.cos(a0);
    const sy = cy + R * Math.sin(a0);
    const large = r > 0.5 ? 1 : 0;
    return `<path d="M${String(cx)} ${String(cy)}L${sx.toFixed(1)} ${sy.toFixed(1)}A${String(R)} ${String(R)} 0 ${String(large)} 1 ${String(cx)} ${String(cy - R)}Z" fill="#000" fill-opacity="0.55" clip-path="url(#sl${u})"/>`;
  };
  if (i === 2 || i === 6) {
    over += wipe(i === 2 ? 0.6 : 0.3);
    over += `<text x="${String(x + s / 2)}" y="${String(y + s / 2 + 5)}" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="15" fill="${C.ink}" stroke="${C.bg}" stroke-width="2" paint-order="stroke">${i === 2 ? "7" : "3"}</text>`;
  }
  if (i === 4) {
    over += `<rect x="${String(x + inset)}" y="${String(y + inset + innerS * 0.6)}" width="${String(innerS)}" height="${String(innerS * 0.4)}" fill="${C.ink}" fill-opacity="0.18"/>`;
    over += `<rect x="${String(x + inset + 1)}" y="${String(y + inset + 1)}" width="${String(innerS - 2)}" height="${String(innerS - 2)}" fill="none" stroke="${C.ink}" stroke-width="2"/>`;
  }
  if (i === 7) {
    const level = 0.4;
    const top = y + inset + innerS * (1 - level);
    over += `<rect x="${String(x + inset)}" y="${String(y + inset)}" width="${String(inner)}" height="${String(innerS * (1 - level) - 2)}" fill="#000" fill-opacity="0.65"/>`;
    over += `<rect x="${String(x + inset)}" y="${String(top - 2)}" width="${String(innerS)}" height="2" fill="${C.ink}"/>`;
  }
  const badgeType = SET.find((sk) => sk.id === BAR[i])?.type ?? "skill";
  const badge = `<svg x="${String(x + s - 4 - 14)}" y="${String(y + 4)}" width="14" height="14" viewBox="0 0 24 24">${inner(join(iconsDir, "skill-type", `${badgeType}.svg`))}</svg>`;
  const key = `<rect x="${String(x + 1)}" y="${String(y + 1)}" width="11" height="14" fill="${C.bg}"/><text x="${String(x + 6.5)}" y="${String(y + 12)}" text-anchor="middle" font-family="DejaVu Sans" font-weight="bold" font-size="12" fill="#59c2ff">${String(i + 1)}</text>`;
  const content =
    `<defs><clipPath id="sl${u}"><rect x="${String(x)}" y="${String(y)}" width="${String(s)}" height="${String(s)}"/></clipPath></defs>` +
    `<rect x="${String(x)}" y="${String(y)}" width="${String(s)}" height="${String(s)}" fill="${C.plate}"/>` +
    place(x + inset, y + inset, innerS, body) +
    over +
    border +
    badge +
    key;
  const state = `<text x="${String(x + s / 2)}" y="${String(y + s + 13)}" text-anchor="middle" font-size="9" ${FONT}>${STATES[i] ?? ""}</text>`;
  return (i === 3 ? `<g opacity="0.45">${content}</g>` : content) + state;
};

/** @param {string} title @param {(id: string, u: string) => string | undefined} draw @param {string} name */
const barPng = (title, draw, name) => {
  const w = 8 + 8 * 54 + 2 + 200;
  const h = 6 + 48 + 18;
  let body = `<text x="${String(8 + 8 * 54 + 6)}" y="${String(6 + 28)}" font-size="11" ${FONT}>${title}</text>`;
  BAR.forEach((id, i) => {
    body += slot(i, `-${String(++uid)}`, icon(draw, id));
  });
  return render(name, sheet(w, h, body), w);
};

{
  const rows = VARIANTS.filter(([k]) => k !== "d").map(([k, title, draw]) =>
    barPng(title, draw, `bar-${k}`),
  );
  // D has four icons only: the bar shows them in the first four slots, A in the rest.
  rows.push(
    barPng("D · illustrated (4) + A", (id, u) => ILLUSTRATED[id]?.(u) ?? variantA(id), "bar-d"),
  );
  const out = join(tmp, "bar.png");
  magick([...rows, "-append", out]);
  publish(out, "bar.png");

  const DEUT = "0.367322 0.860646 -0.227968 0.280085 0.672501 0.047413 -0.011820 0.042940 0.968881";
  const PROT =
    "0.152286 1.052583 -0.204868 0.114503 0.786281 0.099216 -0.003882 -0.048116 1.051998";
  /** @type {string[]} */
  const cb = [];
  VARIANTS.filter(([k]) => k !== "d").forEach(([k, title, draw]) => {
    for (const [sim, m] of /** @type {const} */ ([
      ["deuteranopia", DEUT],
      ["protanopia", PROT],
    ])) {
      const src = barPng(`${title} · ${sim}`, draw, `cb-${k}-${sim}`);
      const dst = join(tmp, `cb-${k}-${sim}-m.png`);
      magick([src, "-color-matrix", m, dst]);
      cb.push(dst);
    }
  });
  const out2 = join(tmp, "colour-blind.png");
  magick([...cb, "-append", out2]);
  publish(out2, "colour-blind.png");
}

// ---------------------------------------------------------------------------
// Bytes: each variant's SVG for the set, raw and gzipped, extrapolated to the
// 1237 committed icons; A is the committed files themselves.
// ---------------------------------------------------------------------------
{
  const total = 1237;
  const wrap = (/** @type {string} */ body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">${body}</svg>\n`;
  console.log(
    "| Variant | set raw | set gzip | per icon raw | per icon gzip | ×1237 raw | ×1237 gzip |",
  );
  console.log("| --- | --- | --- | --- | --- | --- | --- |");
  for (const [k, title, draw] of VARIANTS) {
    const ids = k === "d" ? SET.filter((s) => ILLUSTRATED[s.id] !== undefined) : SET;
    let raw = 0;
    let gz = 0;
    for (const s of ids) {
      const svg =
        k === "a"
          ? readFileSync(join(iconsDir, "skill", `${s.id}.svg`))
          : Buffer.from(wrap(icon(draw, s.id) ?? ""));
      raw += svg.length;
      gz += gzipSync(svg, { level: 9 }).length;
    }
    const n = ids.length;
    const kb = (/** @type {number} */ b) => `${(b / 1024).toFixed(1)} KB`;
    console.log(
      `| ${title} | ${kb(raw)} | ${kb(gz)} | ${String(Math.round(raw / n))} B | ${String(Math.round(gz / n))} B | ${kb((raw / n) * total)} | ${kb((gz / n) * total)} |`,
    );
  }
}

rmSync(tmp, { recursive: true, force: true });
console.log(`wrote ${outDir}`);
