// The D2 skill icon kit (#5257, study: docs/art/skill-icon-2/study.md
// §"D extended"). Nothing is drawn per skill: an icon is composed from the
// row's glyph, the profession's material and the catalog's skill type.
//
//   slab          C's lit slab: lit top, bright north lip, darker south face
//   dressing      what the skill type adds, under the object or over it
//   object        the glyph as a lit material thing standing HEIGHT units
//                 up: a hard shadow south-east, stepped walls south, then
//                 the lit top (dark edge, white rim, sun gradient)
//   button        C's raised modifier button, in the same material
//
// Without depth (#5258) the same kit draws plain D, the small set for 20 px
// and below, where D2's walls fill the glyph in: B's flat lit plate, the
// object lying on it with a short flat shadow, B's flat button.
//
// No filter and no blur: gradients and copies only. The
// silhouette is defined once (`<g id="o">`, every colour `currentColor`)
// and every single-colour copy is a `<use>` with its own `color`.

import { C, GREY_MATERIAL, mix, plateTint, shade } from "./icon-kit.mjs";

/** @typedef {import("./icon-kit.mjs").Material} Material */
/** @typedef {import("../../packages/game-core/src/skills/types.ts").SkillType} SkillType */

const SHADOW = "#080b10";
const SHADOW_A = "0.55";
/** How far the object stands up, in grid units. */
const HEIGHT = 2.2;
/** The hard shadow's offset for the 50° sun: clears the front face. */
const SHADOW_OFF = 0.84 * HEIGHT;
const PLATE = `x="1" y="1" width="22" height="22" rx="3.5"`;

/** @param {number} v */
const n = (v) => String(Math.round(v * 100) / 100);

/**
 * A linear gradient along the sun, in user units of the 24 grid.
 * @param {string} id @param {string} light @param {string} dark
 */
const sunGrad = (id, light, dark, x1 = 1, y1 = 1, x2 = 23, y2 = 23) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`;

/**
 * Every ink and casing colour in a glyph's markup swapped.
 * @param {string} m @param {string} ink @param {string} casing
 */
const recolour = (m, ink, casing) => m.replaceAll(C.ink, ink).replaceAll(C.bg, casing);

/**
 * A copy of the object's silhouette, moved by (dx, dy), in `colour` or in
 * the colour of the group it sits in.
 * @param {number} dx @param {number} dy @param {string} [colour] @param {string} [opacity]
 */
const copy = (dx, dy, colour, opacity) =>
  `<use href="#o"${dx === 0 ? "" : ` x="${n(dx)}"`}${dy === 0 ? "" : ` y="${n(dy)}"`}${colour === undefined ? "" : ` color="${colour}"`}${opacity === undefined ? "" : ` opacity="${opacity}"`}/>`;

/** The SVG default of each presentation attribute `compact` may hoist. */
const DEFAULT = {
  fill: "#000",
  stroke: "none",
  "fill-rule": "nonzero",
  "stroke-width": "1",
  "stroke-linecap": "butt",
  "stroke-linejoin": "miter",
};
const HOISTED = /** @type {(keyof typeof DEFAULT)[]} */ (Object.keys(DEFAULT));
const SHAPE = /<(path|circle|rect|ellipse|line|polygon|polyline)\b([^>]*?)(\/?>)/g;

/**
 * The same picture in fewer bytes. For each presentation attribute, the
 * commonest effective value among the shapes it matters to (a stroke
 * attribute matters only to a stroked shape, `fill-rule` only to a filled
 * one) moves to an enclosing group; a shape that agreed drops its own, a
 * shape that disagreed keeps its own or spells out the default it relied
 * on, and a shape it does not matter to drops it. Only when that saves
 * bytes, and only when no inner group sets any of these, so every shape's
 * effective value is what it said or the default.
 * @param {string} markup
 */
const compact = (markup) => {
  if (
    [...markup.matchAll(/<g\b([^>]*)>/g)].some((m) =>
      / (fill|stroke|fill-rule|stroke-width|stroke-linecap|stroke-linejoin)=/.test(m[1] ?? ""),
    )
  )
    return markup;
  const shapes = [...markup.matchAll(SHAPE)].map((m) => {
    /** @type {Map<string, string>} */
    const own = new Map();
    for (const a of (m[2] ?? "").matchAll(/ ([\w-]+)="([^"]*)"/g)) own.set(a[1] ?? "", a[2] ?? "");
    return { own, tag: m[1] ?? "", close: m[3] ?? "" };
  });
  if (shapes.length === 0) return markup;
  /** @param {(typeof shapes)[number]} shape @param {keyof typeof DEFAULT} name */
  const effective = (shape, name) => shape.own.get(name) ?? DEFAULT[name];
  /** @param {(typeof shapes)[number]} shape @param {keyof typeof DEFAULT} name */
  const matters = (shape, name) =>
    name.startsWith("stroke-")
      ? effective(shape, "stroke") !== "none"
      : name === "fill-rule"
        ? effective(shape, "fill") !== "none"
        : true;
  /** @param {string} name @param {string} value */
  const len = (name, value) => name.length + value.length + 4;
  /** @type {Map<string, string>} */
  const hoisted = new Map();
  /** @type {Map<(typeof shapes)[number], Map<string, string | undefined>>} own attributes after: undefined deletes */
  const edits = new Map(shapes.map((shape) => [shape, new Map()]));
  for (const name of HOISTED) {
    /** @type {Map<string, number>} */
    const count = new Map();
    for (const shape of shapes) {
      if (!matters(shape, name)) continue;
      const v = effective(shape, name);
      count.set(v, (count.get(v) ?? 0) + 1);
    }
    const [top] = [...count].sort((a, b) => b[1] - a[1]);
    if (top === undefined) continue;
    const [value] = top;
    let saving = -len(name, value);
    /** @type {Map<(typeof shapes)[number], string | undefined>} */
    const plan = new Map();
    for (const shape of shapes) {
      const own = shape.own.get(name);
      if (!matters(shape, name) || effective(shape, name) === value) {
        if (own !== undefined) {
          saving += len(name, own);
          plan.set(shape, undefined);
        }
      } else if (own === undefined) {
        saving -= len(name, DEFAULT[name]);
        plan.set(shape, DEFAULT[name]);
      }
    }
    if (saving <= 0) continue;
    hoisted.set(name, value);
    for (const [shape, v] of plan) edits.get(shape)?.set(name, v);
  }
  if (hoisted.size === 0) return markup;
  let i = 0;
  const out = markup.replace(SHAPE, () => {
    const shape = shapes[i++];
    if (shape === undefined) return "";
    const attrs = new Map(shape.own);
    for (const [name, v] of edits.get(shape) ?? []) {
      if (v === undefined) attrs.delete(name);
      else attrs.set(name, v);
    }
    return `<${shape.tag}${[...attrs].map(([k, v]) => ` ${k}="${v}"`).join("")}${shape.close}`;
  });
  return `<g${[...hoisted].map(([k, v]) => ` ${k}="${v}"`).join("")}>${out}</g>`;
};

/** C's slab: the plate stands HEIGHT units up, its south face in shadow. @param {string} hue */
const slab = (hue) => {
  const tint = plateTint(hue);
  const top = shade(tint, 1.18);
  const face = shade(tint, 0.45);
  // The top face: the plate's rounded top corners, a straight edge at 20
  // where the south face begins.
  return (
    `<defs>${sunGrad("p", shade(top, 1.12), shade(top, 0.88))}</defs>` +
    `<rect ${PLATE} fill="${face}"/>` +
    `<path d="M4.5 1H19.5A3.5 3.5 0 0 1 23 4.5V20H1V4.5A3.5 3.5 0 0 1 4.5 1Z" fill="url(#p)"/>` +
    `<path d="M4.5 1.5H19.5" stroke="#fff" stroke-opacity="0.4" stroke-width="1" stroke-linecap="round"/>` +
    `<path d="M1.5 4.5V18" stroke="#fff" stroke-opacity="0.12" stroke-width="1" stroke-linecap="round"/>` +
    `<rect ${PLATE} fill="none" stroke="${hue}" stroke-width="1"/>`
  );
};

/** B's flat lit plate, plain D's (#5258): a lit north-west rim inside the edge. @param {string} hue */
const plate = (hue) => {
  const tint = plateTint(hue);
  return (
    `<defs>${sunGrad("p", shade(tint, 1.4), shade(tint, 0.66))}<clipPath id="c"><rect ${PLATE}/></clipPath></defs>` +
    `<rect ${PLATE} fill="${shade(tint, 0.42)}"/>` +
    `<g clip-path="url(#c)"><rect ${PLATE} transform="translate(-1,-1)" fill="${shade(tint, 1.8)}"/>` +
    `<rect ${PLATE} transform="translate(1,1)" fill="url(#p)"/></g>` +
    `<rect ${PLATE} fill="none" stroke="${hue}" stroke-width="1"/>`
  );
};

/** A floor ellipse under the object. @param {string} stroke @param {number} fillA */
const floorRing = (stroke, fillA) =>
  `<ellipse cx="12" cy="19.2" rx="8.2" ry="2.1" fill="${stroke}" fill-opacity="${n(fillA)}" stroke="${stroke}" stroke-width="1.1"/>` +
  `<path d="M4.6 18.4A8.2 2.1 0 0 1 12 17.1" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="0.7" stroke-linecap="round"/>`;

/**
 * The family dressing: what tells an enchantment from a hex from a signet
 * when the glyph alone does not. `under` goes beneath the object, `over`
 * on top of it (a glass dome). The colours are the type colours of
 * icon-kit, so they agree with the type badges the UI draws.
 * @param {SkillType} type
 * @param {string} hue
 * @param {(dx: number, dy: number, opacity: string) => string} ghost a faint copy of the object
 * @returns {{ under: string, over: string }}
 */
const dressing = (type, hue, ghost) => {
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
          `<defs>${sunGrad("d", "#bff3f7", "#1b7f88", 6, 8, 18, 17)}</defs>` +
          `<path d="M4 17.2A8 8 0 0 1 20 17.2Z" fill="url(#d)" fill-opacity="0.3" stroke="${C.enchantment}" stroke-width="1.2" stroke-linejoin="round"/>` +
          `<path d="M6 13.9A6.5 6.5 0 0 1 10.2 10" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="1" stroke-linecap="round"/>`,
      };
    case "hex":
      return {
        under:
          `<circle cx="12.8" cy="12.8" r="8.8" fill="none" stroke="${SHADOW}" stroke-opacity="${SHADOW_A}" stroke-width="1.9" stroke-dasharray="4.2 3.2"/>` +
          `<circle cx="12" cy="12" r="8.8" fill="none" stroke="${C.hex}" stroke-width="1.9" stroke-dasharray="4.2 3.2"/>` +
          `<circle cx="11.7" cy="11.7" r="8.8" fill="none" stroke="#fff" stroke-opacity="0.35" stroke-width="0.7" stroke-dasharray="4.2 3.2"/>`,
        over: "",
      };
    case "signet":
      return {
        under:
          `<defs><radialGradient id="d" gradientUnits="userSpaceOnUse" cx="9.5" cy="9.5" r="11"><stop offset="0" stop-color="#58606f"/><stop offset="1" stop-color="#1a1f27"/></radialGradient></defs>` +
          `<circle cx="12.9" cy="13.4" r="8.8" fill="${SHADOW}" fill-opacity="${SHADOW_A}"/>` +
          `<circle cx="12" cy="12.5" r="8.8" fill="url(#d)" stroke="${light}" stroke-width="0.9"/>` +
          `<circle cx="12" cy="12.5" r="7" fill="none" stroke="#fff" stroke-opacity="0.18" stroke-width="0.7"/>`,
        over: "",
      };
    case "shout":
    case "chant":
      return { under: arcs, over: "" };
    case "echo":
      return { under: ghost(-3, -2, "0.22") + ghost(-1.5, -1, "0.4") + arcs, over: "" };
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
          `<defs><radialGradient id="d" gradientUnits="userSpaceOnUse" cx="12" cy="17.5" r="9"><stop offset="0" stop-color="#2e6a52"/><stop offset="1" stop-color="#06120d"/></radialGradient></defs>` +
          `<ellipse cx="12" cy="18" rx="9.2" ry="3.4" fill="url(#d)" stroke="${C.necromancer}" stroke-opacity="0.7" stroke-width="0.7"/>` +
          `<ellipse cx="12" cy="18" rx="5.5" ry="1.7" fill="none" stroke="${C.necromancer}" stroke-opacity="0.35" stroke-width="0.6"/>`,
        over: "",
      };
    case "spell":
      return {
        under:
          `<defs><radialGradient id="d" gradientUnits="userSpaceOnUse" cx="12" cy="12" r="10"><stop offset="0" stop-color="${light}" stop-opacity="0.45"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient></defs>` +
          `<circle cx="12" cy="12" r="10" fill="url(#d)"/>` +
          `<g stroke="${light}" stroke-width="0.8" stroke-opacity="0.55" stroke-linecap="round">` +
          `<path d="M12 2.5V5.5M12 18.5V21.5M2.5 12H5.5M18.5 12H21.5M5.3 5.3L7.4 7.4M16.6 16.6L18.7 18.7M18.7 5.3L16.6 7.4M7.4 16.6L5.3 18.7"/></g>`,
        over: "",
      };
    case "attack":
    case "pet-attack":
      return {
        under:
          `<path d="M4.8 19.8A11 11 0 0 1 18.8 4.8" fill="none" stroke="${SHADOW}" stroke-opacity="${SHADOW_A}" stroke-width="1.8" stroke-linecap="round" transform="translate(0.8,0.9)"/>` +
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
          `<defs><radialGradient id="d" gradientUnits="userSpaceOnUse" cx="12" cy="12" r="10.5"><stop offset="0" stop-color="${C.weaponSpell}" stop-opacity="0.5"/><stop offset="1" stop-color="${C.weaponSpell}" stop-opacity="0"/></radialGradient></defs>` +
          `<circle cx="12" cy="12" r="10.5" fill="url(#d)"/>` +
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
          `<defs>${sunGrad("d", "#e6ebf2", "#5a6676", 4, 17, 20, 22)}</defs>` +
          `<path d="M3 22L5 17.5L7 22ZM7.5 22L9.5 17.5L11.5 22ZM12.5 22L14.5 17.5L16.5 22ZM17 22L19 17.5L21 22Z" fill="url(#d)" stroke="${C.bg}" stroke-width="0.5" stroke-linejoin="round"/>`,
        over: "",
      };
    case "form":
      return {
        under:
          `<defs><radialGradient id="d" gradientUnits="userSpaceOnUse" cx="12" cy="10" r="9"><stop offset="0" stop-color="#fff1b0" stop-opacity="0.5"/><stop offset="1" stop-color="#fff1b0" stop-opacity="0"/></radialGradient></defs>` +
          `<circle cx="12" cy="10" r="9" fill="url(#d)"/>` +
          `<path d="M5 10.5A7 7 0 0 1 19 10.5" fill="none" stroke="#f1cf5a" stroke-width="1.6" stroke-linecap="round"/>` +
          `<path d="M6.2 9A6 6 0 0 1 10 6" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="0.8" stroke-linecap="round"/>`,
        over: "",
      };
    case "skill":
      return { under: "", over: "" };
  }
};

/**
 * The object: its hard shadow, its stepped walls south in the side colour,
 * then the lit top (dark edge south-east, white rim north-west, the sun
 * gradient of the material). Lifted one unit, as the slab's top is.
 * @param {string} glyph @param {Material} material
 */
const object = (glyph, material) => {
  const side = mix(material[1], "#000000", 0.45);
  let walls = "";
  for (let i = 0; i < 6; i++) walls += copy(0, HEIGHT - 0.4 * i);
  return (
    `<g transform="translate(0,-1)">` +
    copy(SHADOW_OFF, HEIGHT + SHADOW_OFF, SHADOW, SHADOW_A) +
    `<g color="${side}">${walls}${copy(0.5, 0.5)}</g>` +
    copy(-0.4, -0.4, "#fff", "0.75") +
    compact(recolour(glyph, "url(#m)", "url(#m)")) +
    `</g>`
  );
};

/**
 * Plain D's object (#5258): the same lit top, lying on the plate, its
 * short flat shadow south-east.
 * @param {string} glyph @param {Material} material
 */
const flatObject = (glyph, material) =>
  copy(1.2, 1.4, SHADOW, SHADOW_A) +
  copy(0.5, 0.5, mix(material[1], "#000000", 0.45)) +
  copy(-0.4, -0.4, "#fff", "0.75") +
  compact(recolour(glyph, "url(#m)", "url(#m)"));

/**
 * C's raised modifier button, bottom right, its mark in the material's
 * dark end (where the sun gradient has got to by the corner). Without
 * depth it is B's: a disc a little raised, no south face.
 * @param {string | undefined} modifier @param {Material} material @param {boolean} depth
 */
const button = (modifier, material, depth) =>
  modifier === undefined
    ? ""
    : `<defs><radialGradient id="b" gradientUnits="userSpaceOnUse" cx="17.5" cy="16.5" r="6"><stop offset="0" stop-color="#2a313c"/><stop offset="1" stop-color="${C.bg}"/></radialGradient>` +
      `<g id="k">${compact(recolour(modifier, "currentColor", "currentColor"))}</g></defs>` +
      (depth
        ? `<circle cx="${n(19 + SHADOW_OFF)}" cy="${n(19 + SHADOW_OFF)}" r="4.6" fill="${SHADOW}" fill-opacity="${SHADOW_A}"/>` +
          `<circle cx="19" cy="19" r="4.6" fill="${shade(C.bg, 0.7)}"/>` +
          `<circle cx="19" cy="18" r="4.6" fill="url(#b)"/>` +
          `<path d="M15.2 16.2A4.6 4.6 0 0 1 19 13.4" fill="none" stroke="#fff" stroke-opacity="0.25" stroke-width="0.8"/>` +
          `<use href="#k" x="0.4" y="0.4" color="${SHADOW}" opacity="${SHADOW_A}"/>`
        : `<circle cx="19.8" cy="18.8" r="4.6" fill="${SHADOW}" fill-opacity="${SHADOW_A}"/>` +
          `<circle cx="19" cy="18" r="4.6" fill="url(#b)"/>` +
          `<circle cx="19" cy="18" r="4.6" fill="none" stroke="#000" stroke-opacity="0.35" stroke-width="0.6"/>`) +
      `<use href="#k" color="${material[1]}"/>`;

/**
 * The markup inside a skill icon's root element: D2, or plain D without
 * `depth` (#5258).
 * @param {{ hue: string, material: Material, glyph: string, modifier: string | undefined, type: SkillType, depth: boolean }} icon
 *   `hue` the plate's colour, `glyph` and `modifier` the row's markup in `ink` and `bg`
 */
export const skillIconD2 = ({ hue, material, glyph, modifier, type, depth }) => {
  const fam = dressing(type, hue, (dx, dy, o) => copy(dx, dy, material[1], o));
  return (
    (depth ? slab(hue) : plate(hue)) +
    `<defs>${sunGrad("m", material[0], material[1], 5, 5, 19, 19)}<g id="o">${compact(recolour(glyph, "currentColor", "currentColor"))}</g></defs>` +
    fam.under +
    (depth ? object(glyph, material) : flatObject(glyph, material)) +
    fam.over +
    button(modifier, material, depth)
  );
};

/** A question mark in `ink`, the object of the unknown icon. */
const QUESTION =
  `<path d="M8 8.5C8 3.5 16.5 3 16.5 8.5C16.5 12.5 12 12 12 16" fill="none" stroke="${C.ink}" stroke-width="2.6" stroke-linecap="round"/>` +
  `<circle cx="12" cy="20" r="1.8" fill="${C.ink}"/>`;

/** What a skill id this client does not know shows: the neutral plate and a `?`. @param {boolean} depth */
export const unknownIconD2 = (depth) =>
  skillIconD2({
    hue: C.inkDim,
    material: GREY_MATERIAL,
    glyph: QUESTION,
    modifier: undefined,
    type: "skill",
    depth,
  });
