// Study (#5254): variant D of the skill icon 2.0 study (#5235), extended.
//
//   D   illustrated: a lit picture on B's plate. 47 skills: the #5235 set and
//       21 more, so every profession has at least four. Two ways to make one:
//       K  kit: composed from the table row alone. The glyph becomes a lit
//          material object (profession material, white rim, dark edge, hard
//          shadow) and the skill type adds its family dressing (dome, ring,
//          seal, arcs, pool, spikes, ...). No hand work per skill.
//       B  bespoke: a one-off drawing, where the kit does not reach.
//   D2  D with 2.5D depth: the picture stands on C's slab (lit top, north
//       lip, darker south face) and its object is extruded (stepped side
//       wall under the lit top) with a hard shadow south-east by the
//       north-west sun. No SVG filters or blur: Phaser bakes the same pixels.
//
//   node scripts/assets/5254-skill-icon-d-study.mjs
//
// Writes d-set.png, d-sizes.png, zoom-d2.png, zoom-d2-16.png, zoom-d-16.png,
// d-bar.png, d-colour-blind.png to docs/art/skill-icon-2/ and prints the
// byte table study.md quotes. Shares its helpers with #5235 through
// skill-icon-2-study-lib.mjs; reads the icon tables read-only and changes
// nothing under apps/ or packages/.

import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import {
  BAR,
  BG,
  C,
  DEUT,
  FONT,
  ILLUSTRATED,
  INITIAL,
  PLATE,
  PROT,
  SET,
  SHADOW,
  SHADOW_A,
  barPng,
  hueOf,
  icon,
  iconsDir,
  label,
  litPlate,
  magick,
  mix,
  outDir,
  owner,
  place,
  plateTint,
  publish,
  recolour,
  render,
  rowOf,
  shade,
  sheet,
  sunGrad,
  tmp,
} from "./skill-icon-2-study-lib.mjs";

/** @typedef {{ id: string, type: string, elite: boolean }} Entry */

// ---------------------------------------------------------------------------
// The set: #5235's 26 and 21 more, so every profession has four or more.
// The common pool has one implemented skill with an icon row, so it stays
// at one. Types and elite flags copied from packages/game-core/src/skills/.
// ---------------------------------------------------------------------------

/** @type {ReadonlyArray<Entry>} */
const EXTRA = [
  { id: "warrior.decapitate", type: "attack", elite: true },
  { id: "warrior.you-will-die", type: "shout", elite: false },
  { id: "monk.martyr", type: "spell", elite: true },
  { id: "monk.shield-guardian", type: "enchantment", elite: false },
  { id: "monk.reversal-of-damage", type: "enchantment", elite: false },
  { id: "necromancer.jaundiced-gaze", type: "enchantment", elite: false },
  { id: "necromancer.soul-leech", type: "hex", elite: true },
  { id: "mesmer.distortion", type: "stance", elite: false },
  { id: "mesmer.signet-of-midnight", type: "signet", elite: true },
  { id: "elementalist.invoke-lightning", type: "spell", elite: true },
  { id: "elementalist.obsidian-flame", type: "spell", elite: false },
  { id: "assassin.entangling-asp", type: "spell", elite: false },
  { id: "assassin.deadly-paradox", type: "stance", elite: false },
  { id: "ritualist.ancestors-rage", type: "skill", elite: false },
  { id: "ritualist.doom", type: "spell", elite: false },
  { id: "paragon.angelic-bond", type: "skill", elite: true },
  { id: "paragon.song-of-power", type: "chant", elite: false },
  { id: "dervish.radiant-scythe", type: "attack", elite: false },
  { id: "dervish.vow-of-silence", type: "enchantment", elite: true },
  { id: "dervish.mystic-healing", type: "spell", elite: false },
  { id: "dervish.twin-moon-sweep", type: "attack", elite: false },
];

const ORDER = Object.keys(INITIAL);
/** @type {ReadonlyArray<Entry>} */
const FULL = [...SET, ...EXTRA].sort(
  (a, b) => ORDER.indexOf(owner(a.id)) - ORDER.indexOf(owner(b.id)),
);
const TYPE_OF = new Map(FULL.map((e) => [e.id, e.type]));

// ---------------------------------------------------------------------------
// Materials: one per profession, light to dark along the sun. Chosen so the
// object reads as a thing (steel, wood, ivory, bone, silk, ember, jade,
// bronze, sandgold) and stays inside the profession's hue family.
// ---------------------------------------------------------------------------

const GREY = /** @type {const} */ (["#f4f6f9", "#6a7484"]);
/** @type {Record<string, readonly [string, string]>} */
const MATERIAL = {
  warrior: ["#fbfdff", "#6f7c8e"],
  ranger: ["#e2cc98", "#5a3f1e"],
  monk: ["#fff7d6", "#b58a2a"],
  necromancer: ["#eef3e2", "#4f7a4a"],
  mesmer: ["#ffdcf6", "#8d3f8c"],
  elementalist: ["#ffeaa8", "#c9391c"],
  assassin: ["#f3f6fb", "#5a2a3a"],
  ritualist: ["#e8fffb", "#2d8a82"],
  paragon: ["#ffe4b4", "#9a5a1e"],
  dervish: ["#fff3d2", "#a87838"],
  common: GREY,
};
/** @param {string} id */
const materialOf = (id) => MATERIAL[owner(id)] ?? GREY;

/** A sentinel colour a silhouette is drawn in, swapped per use. */
const SIL = "#010203";

// ---------------------------------------------------------------------------
// Family dressing by skill type: what tells an enchantment from a hex from a
// signet when the glyph alone does not. `under` goes beneath the object,
// `over` on top of it (a glass dome). Colours are the type colours of
// icon-kit, so they agree with the type badges.
// ---------------------------------------------------------------------------

/** A floor ellipse under the object. @param {string} stroke @param {number} fillA */
const floorRing = (stroke, fillA) =>
  `<ellipse cx="12" cy="19.2" rx="8.2" ry="2.1" fill="${stroke}" fill-opacity="${String(fillA)}" stroke="${stroke}" stroke-width="1.1"/>` +
  `<path d="M4.6 18.4A8.2 2.1 0 0 1 12 17.1" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="0.7" stroke-linecap="round"/>`;

/**
 * @param {string} u
 * @param {string} hue
 * @param {string} type
 * @param {(dx: number, dy: number, opacity: number) => string} ghost a faint copy of the object
 */
const family = (u, hue, type, ghost) => {
  const light = shade(hue, 1.35);
  const arcs =
    `<g fill="none" stroke="${light}" stroke-linecap="round">` +
    `<path d="M16.5 5.5A4.5 4.5 0 0 1 18.5 9.5" stroke-width="1.2"/>` +
    `<path d="M18 3.5A7 7 0 0 1 21 9.5" stroke-width="1.1" stroke-opacity="0.65"/>` +
    `<path d="M19.6 1.6A9.5 9.5 0 0 1 23.2 9.4" stroke-width="1" stroke-opacity="0.35"/></g>`;
  switch (type) {
    case "enchantment":
      return {
        under: `<ellipse cx="12.6" cy="17.9" rx="8.4" ry="1.4" fill="${SHADOW}" fill-opacity="0.4"/>`,
        over:
          `<defs>${sunGrad(`fd${u}`, "#bff3f7", "#1b7f88", 6, 8, 18, 17)}</defs>` +
          `<path d="M4 17.2A8 8 0 0 1 20 17.2Z" fill="url(#fd${u})" fill-opacity="0.3" stroke="${C.enchantment}" stroke-width="1.2" stroke-linejoin="round"/>` +
          `<path d="M6 13.9A6.5 6.5 0 0 1 10.2 10" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="1" stroke-linecap="round"/>`,
      };
    case "hex":
      return {
        under:
          `<circle cx="12.8" cy="12.8" r="8.8" fill="none" stroke="${SHADOW}" stroke-opacity="${String(SHADOW_A)}" stroke-width="1.9" stroke-dasharray="4.2 3.2"/>` +
          `<circle cx="12" cy="12" r="8.8" fill="none" stroke="${C.hex}" stroke-width="1.9" stroke-dasharray="4.2 3.2"/>` +
          `<circle cx="11.7" cy="11.7" r="8.8" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="0.7" stroke-dasharray="4.2 3.2"/>`,
        over: "",
      };
    case "signet":
      return {
        under:
          `<defs><radialGradient id="fs${u}" gradientUnits="userSpaceOnUse" cx="9.5" cy="9.5" r="11"><stop offset="0" stop-color="#58606f"/><stop offset="1" stop-color="#1a1f27"/></radialGradient></defs>` +
          `<circle cx="12.9" cy="13.4" r="8.8" fill="${SHADOW}" fill-opacity="${String(SHADOW_A)}"/>` +
          `<circle cx="12" cy="12.5" r="8.8" fill="url(#fs${u})" stroke="${light}" stroke-width="0.9"/>` +
          `<circle cx="12" cy="12.5" r="7" fill="none" stroke="#fff" stroke-opacity="0.18" stroke-width="0.7"/>`,
        over: "",
      };
    case "shout":
    case "chant":
      return { under: arcs, over: "" };
    case "echo":
      return { under: ghost(-3, -2, 0.22) + ghost(-1.5, -1, 0.4) + arcs, over: "" };
    case "stance":
      return { under: floorRing(C.stance, 0.16), over: "" };
    case "ward":
    case "nature-ritual":
      return { under: floorRing(C.environment, 0.16), over: "" };
    case "binding-ritual":
      return {
        under:
          floorRing(C.ritualist, 0.14) +
          `<g fill="none" stroke="${C.ritualist}" stroke-linecap="round" stroke-opacity="0.7">` +
          `<path d="M4.5 15C4 13 5 11.5 4.5 9.5" stroke-width="0.9"/>` +
          `<path d="M19.5 15C20 13 19 11.5 19.5 9.5" stroke-width="0.9"/></g>`,
        over: "",
      };
    case "well":
      return {
        under:
          `<defs><radialGradient id="fw${u}" gradientUnits="userSpaceOnUse" cx="12" cy="17.5" r="9"><stop offset="0" stop-color="#2e6a52"/><stop offset="1" stop-color="#06120d"/></radialGradient></defs>` +
          `<ellipse cx="12" cy="18" rx="9.2" ry="3.4" fill="url(#fw${u})" stroke="${C.necromancer}" stroke-opacity="0.7" stroke-width="0.7"/>` +
          `<ellipse cx="12" cy="18" rx="5.5" ry="1.7" fill="none" stroke="${C.necromancer}" stroke-opacity="0.35" stroke-width="0.6"/>`,
        over: "",
      };
    case "spell":
      return {
        under:
          `<defs><radialGradient id="fg${u}" gradientUnits="userSpaceOnUse" cx="12" cy="12" r="10"><stop offset="0" stop-color="${light}" stop-opacity="0.45"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient></defs>` +
          `<circle cx="12" cy="12" r="10" fill="url(#fg${u})"/>` +
          `<g stroke="${light}" stroke-width="0.8" stroke-opacity="0.55" stroke-linecap="round">` +
          `<path d="M12 2.5V5.5M12 18.5V21.5M2.5 12H5.5M18.5 12H21.5M5.3 5.3L7.4 7.4M16.6 16.6L18.7 18.7M18.7 5.3L16.6 7.4M7.4 16.6L5.3 18.7"/></g>`,
        over: "",
      };
    case "attack":
    case "pet-attack":
      return {
        under:
          `<path d="M4.8 19.8A11 11 0 0 1 18.8 4.8" fill="none" stroke="${SHADOW}" stroke-opacity="${String(SHADOW_A)}" stroke-width="1.8" stroke-linecap="round" transform="translate(0.8,0.9)"/>` +
          `<path d="M4.8 19.8A11 11 0 0 1 18.8 4.8" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="1.6" stroke-linecap="round"/>`,
        over: "",
      };
    case "preparation":
      return {
        under:
          `<g fill="${C.preparation}" stroke="${C.bg}" stroke-width="0.5">` +
          `<path d="M6 17.5C6 19.5 4.5 20 4.5 21.3A1.5 1.5 0 0 0 7.5 21.3C7.5 20 6 19.5 6 17.5Z"/>` +
          `<path d="M18 17C18 19 16.5 19.5 16.5 20.8A1.5 1.5 0 0 0 19.5 20.8C19.5 19.5 18 19 18 17Z"/></g>`,
        over: "",
      };
    case "glyph":
      return {
        under:
          `<circle cx="12" cy="12" r="9.2" fill="none" stroke="${C.glyph}" stroke-width="0.9" stroke-dasharray="1.6 2.2"/>` +
          `<g stroke="${C.glyph}" stroke-width="1.2" stroke-linecap="round"><path d="M12 1.6V3.6M12 20.4V22.4M1.6 12H3.6M20.4 12H22.4"/></g>`,
        over: "",
      };
    case "weapon-spell":
      return {
        under:
          `<defs><radialGradient id="fv${u}" gradientUnits="userSpaceOnUse" cx="12" cy="12" r="10.5"><stop offset="0" stop-color="${C.weaponSpell}" stop-opacity="0.5"/><stop offset="1" stop-color="${C.weaponSpell}" stop-opacity="0"/></radialGradient></defs>` +
          `<circle cx="12" cy="12" r="10.5" fill="url(#fv${u})"/>` +
          `<g fill="#fff" fill-opacity="0.8"><circle cx="5" cy="7" r="0.9"/><circle cx="19.5" cy="17.5" r="0.7"/><circle cx="18" cy="5" r="0.6"/></g>`,
        over: "",
      };
    case "item-spell":
      return {
        under: `<g fill="#9aa4b2" fill-opacity="0.55"><circle cx="5" cy="19" r="2"/><circle cx="7.5" cy="20.5" r="1.4"/><circle cx="3.5" cy="16.5" r="1.1"/></g>`,
        over: "",
      };
    case "trap":
      return {
        under:
          `<defs>${sunGrad(`fp${u}`, "#e6ebf2", "#5a6676", 4, 17, 20, 22)}</defs>` +
          `<path d="M3 22L5 17.5L7 22ZM7.5 22L9.5 17.5L11.5 22ZM12.5 22L14.5 17.5L16.5 22ZM17 22L19 17.5L21 22Z" fill="url(#fp${u})" stroke="${C.bg}" stroke-width="0.5" stroke-linejoin="round"/>`,
        over: "",
      };
    case "form":
      return {
        under:
          `<defs><radialGradient id="ff${u}" gradientUnits="userSpaceOnUse" cx="12" cy="10" r="9"><stop offset="0" stop-color="#fff1b0" stop-opacity="0.5"/><stop offset="1" stop-color="#fff1b0" stop-opacity="0"/></radialGradient></defs>` +
          `<circle cx="12" cy="10" r="9" fill="url(#ff${u})"/>` +
          `<path d="M5 10.5A7 7 0 0 1 19 10.5" fill="none" stroke="#f1cf5a" stroke-width="1.6" stroke-linecap="round"/>` +
          `<path d="M6.2 9A6 6 0 0 1 10 6" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="0.8" stroke-linecap="round"/>`,
        over: "",
      };
    default:
      return { under: "", over: "" };
  }
};

// ---------------------------------------------------------------------------
// The kit object: the row's glyph as a lit material thing. Shadow, dark edge
// to the south-east, white rim to the north-west, sun gradient on top.
// ---------------------------------------------------------------------------

/** @param {string} glyph @param {string} u @param {readonly [string, string]} mat */
const materialDefs = (glyph, u, mat) =>
  `<defs>${sunGrad(`m${u}`, mat[0], mat[1], 5, 5, 19, 19)}` +
  `<radialGradient id="bt${u}" gradientUnits="userSpaceOnUse" cx="17.5" cy="16.5" r="6"><stop offset="0" stop-color="#2a313c"/><stop offset="1" stop-color="${C.bg}"/></radialGradient></defs>` +
  (glyph === "" ? "" : "");

/** The lit top of a silhouette: dark edge, white rim, gradient. @param {string} sil @param {string} u @param {readonly [string, string]} mat */
const litTop = (sil, u, mat) =>
  `<g transform="translate(0.5,0.5)">${sil.replaceAll(SIL, mix(mat[1], "#000000", 0.45))}</g>` +
  `<g opacity="0.75" transform="translate(-0.4,-0.4)">${sil.replaceAll(SIL, "#ffffff")}</g>` +
  sil.replaceAll(SIL, `url(#m${u})`);

/** B's raised modifier button. @param {string} u @param {string | undefined} modifier */
const button = (u, modifier) =>
  modifier === undefined
    ? ""
    : `<circle cx="19.8" cy="18.8" r="4.6" fill="${SHADOW}" fill-opacity="${String(SHADOW_A)}"/>` +
      `<circle cx="19" cy="18" r="4.6" fill="url(#bt${u})"/>` +
      `<circle cx="19" cy="18" r="4.6" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="0.6"/>` +
      modifier.replaceAll(C.ink, `url(#m${u})`);

/** C's raised button on a slab. @param {string} u @param {string | undefined} modifier @param {number} off */
const slabButton = (u, modifier, off) =>
  modifier === undefined
    ? ""
    : `<ellipse cx="${(19 + off).toFixed(2)}" cy="${(19 + off).toFixed(2)}" rx="4.6" ry="4.6" fill="${SHADOW}" fill-opacity="${String(SHADOW_A)}"/>` +
      `<rect x="14.4" y="18" width="9.2" height="1" fill="${shade(C.bg, 0.7)}"/>` +
      `<circle cx="19" cy="19" r="4.6" fill="${shade(C.bg, 0.7)}"/>` +
      `<circle cx="19" cy="18" r="4.6" fill="url(#bt${u})"/>` +
      `<path d="M15.2 16.2A4.6 4.6 0 0 1 19 13.4" fill="none" stroke="#fff" stroke-opacity="0.25" stroke-width="0.8"/>` +
      `<g transform="translate(0.4,0.4)" opacity="${String(SHADOW_A)}">${recolour(modifier, SHADOW, SHADOW)}</g>` +
      modifier.replaceAll(C.ink, `url(#m${u})`);

// ---------------------------------------------------------------------------
// Depth (D2): C's slab, and an extrusion of any silhouette drawn in SIL.
// ---------------------------------------------------------------------------

const D2H = 2.2;
const SHADOW_OFF = 0.84 * D2H;

/** @param {string} u @param {string} hue */
const slab = (u, hue) => {
  const tint = plateTint(hue);
  const top = shade(tint, 1.18);
  const face = shade(tint, 0.45);
  return (
    `<defs>${sunGrad(`ps${u}`, shade(top, 1.12), shade(top, 0.88))}` +
    `<clipPath id="cs${u}"><rect ${PLATE}/></clipPath></defs>` +
    `<rect ${PLATE} fill="${face}"/>` +
    `<g clip-path="url(#cs${u})"><rect x="1" y="1" width="22" height="19" rx="3.5" fill="url(#ps${u})"/>` +
    `<path d="M4.5 1.5H19.5" stroke="#fff" stroke-opacity="0.4" stroke-width="1" stroke-linecap="round"/>` +
    `<path d="M1.5 4.5V18" stroke="#fff" stroke-opacity="0.12" stroke-width="1" stroke-linecap="round"/></g>` +
    `<rect ${PLATE} fill="none" stroke="${hue}" stroke-width="1"/>`
  );
};

/** Stepped copies south, in the side colour. @param {string} sil @param {string} side */
const walls = (sil, side) => {
  let out = "";
  for (let t = D2H; t > 0; t -= 0.4) {
    out += `<g transform="translate(0,${t.toFixed(2)})">${sil.replaceAll(SIL, side)}</g>`;
  }
  return out;
};

/** The hard shadow of a standing object. @param {string} sil */
const dropShadow = (sil) =>
  `<g opacity="${String(SHADOW_A)}" transform="translate(${SHADOW_OFF.toFixed(2)},${(D2H + SHADOW_OFF).toFixed(2)})">${sil.replaceAll(SIL, SHADOW)}</g>`;

/** The flat shadow of a lying object (D). @param {string} sil */
const flatShadow = (sil) =>
  `<g opacity="${String(SHADOW_A)}" transform="translate(1.2,1.4)">${sil.replaceAll(SIL, SHADOW)}</g>`;

// ---------------------------------------------------------------------------
// Bespoke drawings. `sil` is the silhouette in SIL (what stands up in D2),
// `body` the picture without plate or shadow. The four of #5235 are reused
// as they are: their picture is the committed function minus its plate, and
// they carry their own shadows.
// ---------------------------------------------------------------------------

/** @typedef {{ sil: string, body: (u: string) => string, own?: true }} Bespoke */

const cased = (/** @type {string} */ d, /** @type {string} */ fill) =>
  `<path d="${d}" fill="${fill}" stroke="${C.bg}" stroke-width="0.8" stroke-linejoin="round"/>`;
const solid = (/** @type {string} */ d) => `<path d="${d}" fill="${SIL}"/>`;
const line = (/** @type {string} */ d, /** @type {number} */ w) =>
  `<path d="${d}" fill="none" stroke="${SIL}" stroke-width="${String(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** #5235's picture without its plate. @param {string} id */
const inherited = (id) => (/** @type {string} */ u) => {
  const art = ILLUSTRATED[id];
  if (art === undefined) throw new Error(`${id}: not illustrated in #5235`);
  return art(u).slice(litPlate(u, hueOf(id)).length);
};

const FB_TAIL = "M11 12.5C8.5 14 6 16.5 3.5 20.5C7 19 9.5 17 12.5 14.5Z";
const FB_TAIL2 = "M9.5 9.5C7 10 5 11 3 12.5C5.5 12.5 7.5 12 9.8 11Z";
const FB_ORB = "M15 9m-5.4 0a5.4 5.4 0 1 0 10.8 0a5.4 5.4 0 1 0 -10.8 0";
const PS_FIGURE =
  "M12 9.2m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M8.4 16.5C8.4 12.6 15.6 12.6 15.6 16.5Z";
const EM_FIGURE = "M12 8.2m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M8.4 16C8.4 11.8 15.6 11.8 15.6 16Z";
const EM_SPARK =
  "M14.5 2.5L17.5 7L21 6L18.5 10L21.5 12.5L17 12L15.5 15.5L14.3 11.5L10 11.8L13.3 9.3L11.5 5.3L15 7Z";
const HB_BLADES = [-52, -26, 0, 26, 52]
  .map((deg) => {
    const a = ((deg - 90) * Math.PI) / 180;
    const w = 1.5;
    /** @type {[number, number]} */
    const tip = [12 + 9.5 * Math.cos(a), 17.5 + 9.5 * Math.sin(a)];
    /** @type {[number, number]} */
    const n = [Math.cos(a + Math.PI / 2) * w, Math.sin(a + Math.PI / 2) * w];
    /** @type {[number, number]} */
    const base = [12 + 2 * Math.cos(a), 17.5 + 2 * Math.sin(a)];
    return `M${(base[0] - n[0]).toFixed(2)} ${(base[1] - n[1]).toFixed(2)}L${tip[0].toFixed(2)} ${tip[1].toFixed(2)}L${(base[0] + n[0]).toFixed(2)} ${(base[1] + n[1]).toFixed(2)}Z`;
  })
  .join("");

// New drawings. Each is an original from the same vocabulary as the glyphs.
const TRAP_BAR = "M3.5 15.5h17v2.4h-17z";
const TRAP_SPIKES = [5.5, 8.75, 12, 15.25, 18.5]
  .map(
    (x) =>
      `M${(x - 1.3).toFixed(2)} 15.5L${x.toFixed(2)} 9.5L${(x + 1.3).toFixed(2)} 15.5Z` +
      `M${x.toFixed(2)} 11.2l1.5 -0.4l-1.1 1.4Z`,
  )
  .join("");
const WELL_SKULL = "M12 10.5m-4.6 0a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0M9 13.3h6v2.8H9z";
const LIGHT_CLOUD =
  "M7.5 7.5m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M12 5.8m-3.8 0a3.8 3.8 0 1 0 7.6 0a3.8 3.8 0 1 0 -7.6 0M16.5 7.5m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M4.5 7.5h15v2.6h-15z";
const LIGHT_BOLT = "M14.6 9L8.6 15.8H12.2L9.6 22.2L17.4 13.6H13.6L16.8 9Z";
const BLOSSOM_PETALS = [0, 72, 144, 216, 288]
  .map(
    (r) => `<ellipse cx="12" cy="8.6" rx="2.1" ry="4.1" transform="rotate(${String(r)} 12 12.5)"/>`,
  )
  .join("");
const BLADE_A = "M5 19.5L18.2 6.3";
const BLADE_B = "M6 6.3L19.2 19.5";
const UNION_BODY =
  "M12 4.5C8.6 8.6 7 11.8 7 15.3C7 18.4 9.4 20.2 12 20.2C14.6 20.2 17 18.4 17 15.3C17 11.8 15.4 8.6 12 4.5Z";
const ANTHEM_SHIELD = "M10.5 13.5m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0";
const NOTE_HEAD = (/** @type {number} */ x, /** @type {number} */ y) =>
  `M${String(x)} ${String(y)}m-1.7 0a1.7 1.25 -20 1 0 3.4 0a1.7 1.25 -20 1 0 -3.4 0`;
const GRENTH_BODY = "M12 4.2L6.4 21.2H17.6Z";
const GRENTH_BLADE = "M17.6 6.4C21.6 8 22.6 12.2 20.4 16C21 11.3 19.4 8.6 15 7.6Z";
const GRENTH_STAFF = "M5 21.2L17.8 6.2";
const RES_DISC = "M12 12.5m-8.6 0a8.6 8.6 0 1 0 17.2 0a8.6 8.6 0 1 0 -17.2 0";
const ANKH = "M12 11.8V18.6M8.6 13.2H15.4";
const ANKH_LOOP = "M12 8.8m-2.4 0a2.4 3 0 1 0 4.8 0a2.4 3 0 1 0 -4.8 0";

/** @type {Record<string, Bespoke>} */
const BESPOKE = {
  "elementalist.fireball": {
    sil: solid(FB_ORB + FB_TAIL + FB_TAIL2),
    body: inherited("elementalist.fireball"),
    own: true,
  },
  "monk.protective-spirit": {
    sil: solid(PS_FIGURE),
    body: inherited("monk.protective-spirit"),
    own: true,
  },
  "mesmer.empathy": {
    sil:
      `<circle cx="12" cy="12" r="9" fill="none" stroke="${SIL}" stroke-width="2" stroke-dasharray="4.4 3.4"/>` +
      solid(EM_FIGURE) +
      solid(EM_SPARK),
    body: inherited("mesmer.empathy"),
    own: true,
  },
  "warrior.hundred-blades": {
    sil: solid(HB_BLADES + "M7.5 17h9v1.8h-9z" + "M11 18.8h2v3.2h-2z"),
    body: inherited("warrior.hundred-blades"),
    own: true,
  },
  "ranger.barbed-trap": {
    sil: solid(TRAP_BAR + TRAP_SPIKES),
    body: (u) =>
      `<defs>${sunGrad(`tb${u}`, "#8d9aab", "#2e3640", 4, 15, 20, 18)}${sunGrad(`ts${u}`, "#fbfdff", "#7e8a9b", 5, 9, 19, 16)}</defs>` +
      `<path d="M2.5 20.6L21.5 19.4" stroke="#b9c58a" stroke-opacity="0.8" stroke-width="0.7"/>` +
      cased(TRAP_BAR, `url(#tb${u})`) +
      cased(TRAP_SPIKES, `url(#ts${u})`) +
      `<path d="M3.5 15.5H20.5" stroke="#fff" stroke-opacity="0.45" stroke-width="0.6"/>`,
  },
  "necromancer.well-of-suffering": {
    sil: solid(WELL_SKULL),
    body: (u) =>
      `<defs>${sunGrad(`wb${u}`, "#f4f6e8", "#8a9a7a", 8, 6, 16, 15)}` +
      `<radialGradient id="wp${u}" gradientUnits="userSpaceOnUse" cx="12" cy="17.5" r="9.5"><stop offset="0" stop-color="#2e6a52"/><stop offset="1" stop-color="#06120d"/></radialGradient></defs>` +
      `<ellipse cx="12" cy="18" rx="9.4" ry="3.6" fill="url(#wp${u})" stroke="${C.necromancer}" stroke-opacity="0.7" stroke-width="0.7"/>` +
      `<ellipse cx="12" cy="18.2" rx="6" ry="1.9" fill="none" stroke="${C.necromancer}" stroke-opacity="0.35" stroke-width="0.6"/>` +
      cased(WELL_SKULL, `url(#wb${u})`) +
      `<g fill="#06120d"><circle cx="10.3" cy="10.2" r="1.3"/><circle cx="13.7" cy="10.2" r="1.3"/><path d="M12 11.8l-0.8 1.5h1.6z"/></g>` +
      `<g stroke="#06120d" stroke-width="0.5"><path d="M10.2 13.6v2.2M12 13.6v2.2M13.8 13.6v2.2"/></g>` +
      `<path d="M8.8 8.6A4.2 4.2 0 0 1 12 6.4" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="0.7" stroke-linecap="round"/>`,
  },
  "elementalist.invoke-lightning": {
    sil: solid(LIGHT_CLOUD) + solid(LIGHT_BOLT),
    body: (u) =>
      `<defs>${sunGrad(`lc${u}`, "#dbe4f0", "#5c6c84", 5, 2, 17, 10)}${sunGrad(`lb${u}`, "#fffbd0", "#ffa000", 10, 10, 15, 22)}` +
      `<radialGradient id="lg${u}" gradientUnits="userSpaceOnUse" cx="11.5" cy="21" r="6"><stop offset="0" stop-color="#ffe680" stop-opacity="0.7"/><stop offset="1" stop-color="#ffe680" stop-opacity="0"/></radialGradient></defs>` +
      `<ellipse cx="11.5" cy="21" rx="6" ry="2" fill="url(#lg${u})"/>` +
      cased(LIGHT_CLOUD, `url(#lc${u})`) +
      `<path d="M6 7.2A2.6 2.6 0 0 1 8.6 5.6M10 4.4A3.4 3.4 0 0 1 13 3.3" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="0.8" stroke-linecap="round"/>` +
      cased(LIGHT_BOLT, `url(#lb${u})`) +
      `<path d="M14 10L10.8 13.8" stroke="#fff" stroke-opacity="0.85" stroke-width="0.7" stroke-linecap="round"/>`,
  },
  "assassin.death-blossom": {
    sil: `<g fill="${SIL}">${BLOSSOM_PETALS}</g>` + line(BLADE_A, 2.2) + line(BLADE_B, 2.2),
    body: (u) =>
      `<defs>${sunGrad(`bp${u}`, "#f08aa0", "#6e1a2c", 7, 6, 17, 19)}${sunGrad(`bs${u}`, "#fbfdff", "#7e8a9b", 6, 6, 18, 18)}</defs>` +
      `<g fill="url(#bp${u})" stroke="${C.bg}" stroke-width="0.6">${BLOSSOM_PETALS}</g>` +
      `<circle cx="12" cy="12.5" r="1.7" fill="#f1cf5a" stroke="${C.bg}" stroke-width="0.5"/>` +
      `<g fill="none" stroke="${C.bg}" stroke-width="3.2" stroke-linecap="round"><path d="${BLADE_A}"/><path d="${BLADE_B}"/></g>` +
      `<g fill="none" stroke="url(#bs${u})" stroke-width="2" stroke-linecap="round"><path d="${BLADE_A}"/><path d="${BLADE_B}"/></g>` +
      `<g fill="none" stroke="#3a2a1c" stroke-width="2.4" stroke-linecap="round"><path d="M5 19.5l2.2-2.2M6 6.3l2.2 2.2"/></g>` +
      `<g fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="0.5"><path d="M8 16.5L17.2 7.3M8.9 9.2L18.1 18.4"/></g>`,
  },
  "ritualist.union": {
    sil:
      solid(UNION_BODY) +
      `<g fill="none" stroke="${SIL}" stroke-width="1.3"><circle cx="4.6" cy="13" r="2.4"/><circle cx="19.4" cy="13" r="2.4"/></g>`,
    body: (u) =>
      `<defs>${sunGrad(`ub${u}`, "#eafffb", "#2d8a82", 8, 6, 16, 19)}</defs>` +
      `<ellipse cx="12" cy="20.6" rx="6" ry="1.3" fill="${C.ritualist}" fill-opacity="0.35"/>` +
      `<g fill="none" stroke="${C.ritualist}" stroke-width="1.3"><circle cx="4.6" cy="13" r="2.4"/><circle cx="19.4" cy="13" r="2.4"/><path d="M7 13H8.2M15.8 13H17" stroke-width="1"/></g>` +
      cased(UNION_BODY, `url(#ub${u})`) +
      `<path d="M12 7.5C10.6 9.6 9.8 11.4 9.8 13.2" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="0.8" stroke-linecap="round"/>` +
      `<g fill="#0e1116" fill-opacity="0.75"><ellipse cx="11" cy="12.4" rx="0.7" ry="1"/><ellipse cx="13" cy="12.4" rx="0.7" ry="1"/></g>`,
  },
  "paragon.defensive-anthem": {
    sil:
      solid(ANTHEM_SHIELD) +
      solid(NOTE_HEAD(17.6, 9) + NOTE_HEAD(20.6, 13.2)) +
      line("M19.2 8.6V3.6M22.2 12.8V7.8", 1),
    body: (u) =>
      `<defs>${sunGrad(`ab${u}`, "#ffe4b4", "#7a4512", 5, 8, 16, 19)}</defs>` +
      `<path d="M15.5 5.5A6 6 0 0 1 21 9" fill="none" stroke="#ffe4b4" stroke-opacity="0.35" stroke-width="1" stroke-linecap="round"/>` +
      cased(ANTHEM_SHIELD, `url(#ab${u})`) +
      `<circle cx="10.5" cy="13.5" r="5.2" fill="none" stroke="#3a2210" stroke-opacity="0.6" stroke-width="0.7"/>` +
      `<circle cx="10.5" cy="13.5" r="2" fill="#fff0c8" stroke="#3a2210" stroke-width="0.5"/>` +
      `<path d="M5.4 10.4A6 6 0 0 1 9 7.6" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="0.9" stroke-linecap="round"/>` +
      `<g fill="#fff3d2" stroke="${C.bg}" stroke-width="0.5"><path d="${NOTE_HEAD(17.6, 9)}"/><path d="${NOTE_HEAD(20.6, 13.2)}"/></g>` +
      `<g fill="none" stroke="#fff3d2" stroke-width="1" stroke-linecap="round"><path d="M19.2 8.6V3.6M22.2 12.8V7.8"/><path d="M19.2 3.6C20.6 4.4 20.8 5.8 19.8 7" stroke-width="0.9"/></g>`,
  },
  "dervish.avatar-of-grenth": {
    sil: solid(GRENTH_BODY) + solid(GRENTH_BLADE) + line(GRENTH_STAFF, 1.4),
    body: (u) =>
      `<defs>${sunGrad(`gb${u}`, "#9c7a52", "#2b1d12", 8, 6, 16, 20)}${sunGrad(`gs${u}`, "#f4fbff", "#6f8a95", 15, 7, 22, 15)}` +
      `<radialGradient id="gh${u}" gradientUnits="userSpaceOnUse" cx="12" cy="10" r="8.5"><stop offset="0" stop-color="#bfeedd" stop-opacity="0.55"/><stop offset="1" stop-color="#bfeedd" stop-opacity="0"/></radialGradient></defs>` +
      `<circle cx="12" cy="10" r="8.5" fill="url(#gh${u})"/>` +
      cased(GRENTH_BODY, `url(#gb${u})`) +
      `<ellipse cx="12" cy="8.6" rx="1.9" ry="2.5" fill="#0a0c0f"/>` +
      `<g fill="#9ff0c8"><circle cx="11.3" cy="8.4" r="0.45"/><circle cx="12.7" cy="8.4" r="0.45"/></g>` +
      `<path d="M11.2 5.6L7.6 16.5" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="0.7" stroke-linecap="round"/>` +
      `<path d="${GRENTH_STAFF}" fill="none" stroke="${C.bg}" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="${GRENTH_STAFF}" fill="none" stroke="#6b4a2c" stroke-width="1.3" stroke-linecap="round"/>` +
      cased(GRENTH_BLADE, `url(#gs${u})`) +
      `<path d="M18.4 7.2C20.6 8.4 21.4 10.6 21 13" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="0.6" stroke-linecap="round"/>`,
  },
  "common.resurrection-signet": {
    sil: solid(RES_DISC) + line(ANKH, 1.8) + line(ANKH_LOOP, 1.6),
    body: (u) =>
      `<defs><radialGradient id="rd${u}" gradientUnits="userSpaceOnUse" cx="9" cy="9" r="12"><stop offset="0" stop-color="#58606f"/><stop offset="1" stop-color="#1a1f27"/></radialGradient>` +
      `${sunGrad(`rg${u}`, "#fff2b0", "#b8860b", 9, 6, 15, 18)}</defs>` +
      `<path d="${RES_DISC}" fill="url(#rd${u})" stroke="#9aa4b2" stroke-width="0.8"/>` +
      `<circle cx="12" cy="12.5" r="7" fill="none" stroke="#fff" stroke-opacity="0.15" stroke-width="0.7"/>` +
      `<g fill="none" stroke="${C.bg}" stroke-width="2.8" stroke-linecap="round"><path d="${ANKH}"/><path d="${ANKH_LOOP}"/></g>` +
      `<g fill="none" stroke="url(#rg${u})" stroke-width="1.7" stroke-linecap="round"><path d="${ANKH}"/><path d="${ANKH_LOOP}"/></g>` +
      `<path d="M10.2 7.6A2 2.4 0 0 1 12 6.1" fill="none" stroke="#fff" stroke-opacity="0.75" stroke-width="0.6" stroke-linecap="round"/>` +
      `<path d="M17 5l0.5 1.3L18.8 6.8L17.5 7.3L17 8.6L16.5 7.3L15.2 6.8L16.5 6.3Z" fill="#fff" fill-opacity="0.9"/>`,
  },
};

const isBespoke = (/** @type {string} */ id) => BESPOKE[id] !== undefined;

// ---------------------------------------------------------------------------
// D and D2, kit and bespoke.
// ---------------------------------------------------------------------------

/** @param {string} id @param {string} u */
const kitD = (id, u) => {
  const hue = hueOf(id);
  const mat = materialOf(id);
  const { glyph, modifier } = rowOf(id);
  const sil = recolour(glyph, SIL, SIL);
  const fam = family(
    u,
    hue,
    TYPE_OF.get(id) ?? "skill",
    (dx, dy, o) =>
      `<g opacity="${String(o)}" transform="translate(${String(dx)},${String(dy)})">${sil.replaceAll(SIL, mat[1])}</g>`,
  );
  return (
    litPlate(u, hue) +
    materialDefs(glyph, u, mat) +
    fam.under +
    flatShadow(sil) +
    litTop(sil, u, mat) +
    fam.over +
    button(u, modifier)
  );
};

/** @param {string} id @param {string} u */
const kitD2 = (id, u) => {
  const hue = hueOf(id);
  const mat = materialOf(id);
  const { glyph, modifier } = rowOf(id);
  const sil = recolour(glyph, SIL, SIL);
  const side = mix(mat[1], "#000000", 0.45);
  const fam = family(
    u,
    hue,
    TYPE_OF.get(id) ?? "skill",
    (dx, dy, o) =>
      `<g opacity="${String(o)}" transform="translate(${String(dx)},${String(dy)})">${sil.replaceAll(SIL, mat[1])}</g>`,
  );
  return (
    slab(u, hue) +
    materialDefs(glyph, u, mat) +
    fam.under +
    `<g transform="translate(0,-1)">${dropShadow(sil)}${walls(sil, side)}${litTop(sil, u, mat)}</g>` +
    fam.over +
    slabButton(u, modifier, SHADOW_OFF)
  );
};

/** @param {string} id @param {string} u */
const bespokeD = (id, u) => {
  const b = BESPOKE[id];
  if (b === undefined) throw new Error(`${id}: no bespoke drawing`);
  return litPlate(u, hueOf(id)) + (b.own === true ? "" : flatShadow(b.sil)) + b.body(u);
};

/** @param {string} id @param {string} u */
const bespokeD2 = (id, u) => {
  const b = BESPOKE[id];
  if (b === undefined) throw new Error(`${id}: no bespoke drawing`);
  const mat = materialOf(id);
  const side = mix(mat[1], "#000000", 0.5);
  return (
    slab(u, hueOf(id)) +
    `<defs>${sunGrad(`ib${u}`, "#ffffff", "#8e9bab", 4, 4, 20, 20)}</defs>` +
    `<g transform="translate(0,-1)">${dropShadow(b.sil)}${walls(b.sil, side)}${b.body(u)}</g>`
  );
};

/** @param {string} id @param {string} u */
const drawD = (id, u) => (isBespoke(id) ? bespokeD(id, u) : kitD(id, u));
/** @param {string} id @param {string} u */
const drawD2 = (id, u) => (isBespoke(id) ? bespokeD2(id, u) : kitD2(id, u));

// ---------------------------------------------------------------------------
// Sheets.
// ---------------------------------------------------------------------------

const TAG_K = C.inkDim;
const TAG_B = "#f1cf5a";

// d-set.png: every skill, D beside D2, at 48 px; K or B after the name.
{
  const cell = 48;
  const gap = 4;
  const cols = 6;
  const pitchX = 2 * cell + gap + 14;
  const rowH = cell + 22;
  const rows = Math.ceil(FULL.length / cols);
  const w = 8 + cols * pitchX - 14 + 8;
  const h = 26 + rows * rowH;
  let body = `<text x="8" y="15" font-size="11" ${FONT}>D (left) and D2 (right) at 48 px · <tspan fill="${TAG_K}">K</tspan> kit, composed from the table row · <tspan fill="${TAG_B}">B</tspan> bespoke drawing</text>`;
  FULL.forEach((e, i) => {
    const x = 8 + (i % cols) * pitchX;
    const y = 26 + Math.floor(i / cols) * rowH;
    body += place(x, y, cell, icon(drawD, e.id));
    body += place(x + cell + gap, y, cell, icon(drawD2, e.id));
    const tag = isBespoke(e.id) ? "B" : "K";
    body += `<text x="${String(x)}" y="${String(y + cell + 11)}" font-size="7.2" ${FONT}>${label(e.id)} <tspan font-weight="bold" fill="${isBespoke(e.id) ? TAG_B : TAG_K}">${tag}</tspan></text>`;
  });
  publish(render("d-set", sheet(w, h, body), w), "d-set.png");
}

// d-sizes.png: D and D2 at 24 px and 16 px, real size, 24 icons a line.
{
  const labelW = 64;
  const perLine = 24;
  const pitch24 = 26;
  const pitch16 = 18;
  const w = labelW + perLine * pitch24 + 8;
  let y = 6;
  let body = "";
  for (const [title, draw] of /** @type {const} */ ([
    ["D · 24", drawD],
    ["D · 16", drawD],
    ["D2 · 24", drawD2],
    ["D2 · 16", drawD2],
  ])) {
    const s = title.endsWith("24") ? 24 : 16;
    const pitch = s === 24 ? pitch24 : pitch16;
    body += `<text x="8" y="${String(y + s / 2 + 4)}" font-size="10" ${FONT}>${title}</text>`;
    FULL.forEach((e, i) => {
      body += place(
        labelW + (i % perLine) * pitch,
        y + Math.floor(i / perLine) * pitch,
        s,
        icon(draw, e.id),
      );
    });
    y += 2 * pitch + 6;
  }
  publish(render("d-sizes", sheet(w, y, body), w), "d-sizes.png");
}

// zoom sheets: a 1× grid blown up 4× with point sampling, label above.
/**
 * @param {string} title
 * @param {(id: string, u: string) => string} draw
 * @param {number} s
 * @param {string} name
 */
const zoomSheet = (title, draw, s, name) => {
  const cols = 7;
  const pitch = s + 2;
  const rows = Math.ceil(FULL.length / cols);
  let body = "";
  FULL.forEach((e, i) => {
    body += place(1 + (i % cols) * pitch, 1 + Math.floor(i / cols) * pitch, s, icon(draw, e.id));
  });
  const w = cols * pitch + 2;
  const g = render(`${name}-1x`, sheet(w, rows * pitch + 2, body), w);
  const big = join(tmp, `${name}-4x.png`);
  magick([g, "-filter", "point", "-resize", "400%", big]);
  const out = join(tmp, `${name}.png`);
  magick([
    "-background",
    BG,
    "-fill",
    C.inkDim,
    "-font",
    "DejaVu-Sans",
    "-pointsize",
    "14",
    `label:${title}`,
    big,
    "-gravity",
    "west",
    "-append",
    out,
  ]);
  publish(out, `${name}.png`);
};
zoomSheet("D2 · 24 px at 4×", drawD2, 24, "zoom-d2");
zoomSheet("D2 · 16 px at 4×", drawD2, 16, "zoom-d2-16");
zoomSheet("D · 16 px at 4×", drawD, 16, "zoom-d-16");

// d-bar.png and d-colour-blind.png: the HUD bar mock of #5235 with D and D2.
{
  const d = barPng("D · illustrated", drawD, "dbar-d");
  const d2 = barPng("D2 · illustrated, 2.5D", drawD2, "dbar-d2");
  const out = join(tmp, "d-bar.png");
  magick([d, d2, "-append", out]);
  publish(out, "d-bar.png");

  /** @type {string[]} */
  const cb = [];
  for (const [title, draw, k] of /** @type {const} */ ([
    ["D", drawD, "d"],
    ["D2", drawD2, "d2"],
  ])) {
    for (const [sim, m] of /** @type {const} */ ([
      ["deuteranopia", DEUT],
      ["protanopia", PROT],
    ])) {
      const src = barPng(`${title} · ${sim}`, draw, `dcb-${k}-${sim}`);
      const dst = join(tmp, `dcb-${k}-${sim}-m.png`);
      magick([src, "-color-matrix", m, dst]);
      cb.push(dst);
    }
  }
  const out2 = join(tmp, "d-colour-blind.png");
  magick([...cb, "-append", out2]);
  publish(out2, "d-colour-blind.png");
}

// ---------------------------------------------------------------------------
// Bytes, as #5235 measured them: raw and gzipped SVG, per icon, times 1237.
// ---------------------------------------------------------------------------
{
  const total = 1237;
  const wrap = (/** @type {string} */ body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">${body}</svg>\n`;
  const kit = FULL.filter((e) => !isBespoke(e.id));
  const bespoke = FULL.filter((e) => isBespoke(e.id));
  console.log(`bespoke (${String(bespoke.length)}): ${bespoke.map((e) => e.id).join(", ")}`);
  console.log(
    `kit (${String(kit.length)}); skills in the set: ${String(FULL.length)}; bar: ${BAR.join(", ")}`,
  );
  console.log("| Variant | icons | per icon raw | per icon gzip | ×1237 raw | ×1237 gzip |");
  console.log("| --- | --- | --- | --- | --- | --- |");
  /** @type {ReadonlyArray<[string, ReadonlyArray<Entry>, ((id: string, u: string) => string) | undefined]>} */
  const rows = [
    ["A · today", FULL, undefined],
    ["D · kit", kit, kitD],
    ["D · bespoke", bespoke, bespokeD],
    ["D2 · kit", kit, kitD2],
    ["D2 · bespoke", bespoke, bespokeD2],
  ];
  const kb = (/** @type {number} */ b) => `${(b / 1024).toFixed(1)} KB`;
  for (const [title, ids, draw] of rows) {
    let raw = 0;
    let gz = 0;
    for (const e of ids) {
      const svg =
        draw === undefined
          ? readFileSync(join(iconsDir, "skill", `${e.id}.svg`))
          : Buffer.from(wrap(icon(draw, e.id)));
      raw += svg.length;
      gz += gzipSync(svg, { level: 9 }).length;
    }
    const n = ids.length;
    console.log(
      `| ${title} | ${String(n)} | ${String(Math.round(raw / n))} B | ${String(Math.round(gz / n))} B | ${kb((raw / n) * total)} | ${kb((gz / n) * total)} |`,
    );
  }
}

rmSync(tmp, { recursive: true, force: true });
console.log(`wrote ${outDir}`);
