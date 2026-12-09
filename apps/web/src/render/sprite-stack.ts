import type { CreatureLook } from "@vibewars/game-core";
import type { FigureBody, Height } from "@vibewars/game-protocol";

import type { CapeLook } from "./cape-shape.js";
import { mixColour } from "./body-reactions.js";
import { VIEW_SQUASH } from "./camera.js";
import { AVERAGE_BODY, HEIGHT_SCALE, shapeParts, type BodyRegion } from "./figure-body.js";
import {
  bladesSlices,
  cowlSlices,
  hatSlices,
  mantleSlices,
  spikesSlices,
  wrapSkirtRadii,
} from "./outfits-necromancer-mesmer-assassin.js";
import {
  headdressSlices,
  spearsSlices,
  tabardSlices,
  turbanSlices,
} from "./outfits-ritualist-paragon-dervish.js";
import {
  PROFESSION_OUTFITS,
  WARRIOR_OUTFIT,
  type Accent,
  type BackKind,
  type HeadKind,
  type LegKind,
  type Outfit,
  type ShoulderKind,
  type TorsoKind,
} from "./profession-outfits.js";
import { beastSlices } from "./stack-beasts.js";
import { emblemCells, type StackEmblem } from "./stack-emblem.js";
import { minionSlices } from "./stack-minions.js";
import { ghostSpiritSlices, stagSpiritSlices } from "./stack-spirits.js";
import type { Point } from "./weapon-mark-geometry.js";

/**
 * A standing body as a stacked figure (ADR-0057, #4031): slices of a
 * caped figure in its profession's outfit (#4175), from the boots up,
 * each lifted `STACK_STEP` over the one below. The geometry is the
 * `gothic` preset's body slicer of the #3977 spike, in body radii, `x`
 * forward and `y` to the right, and the outfit study's for the outfits.
 * This file is the only source: the atlas bake draws these slices, and
 * nothing else keeps a copy of them.
 */

/** What colour a slice is painted in: resolved per look by `stackTones`. */
export type StackTone =
  | "boot"
  | "trouser"
  | "skin"
  | "belt"
  | "team"
  | "cape"
  | "trim"
  | "metal"
  | "visor"
  | "crest"
  | "cloth"
  | "leather"
  | "rope"
  | "hair"
  | "gold"
  | "bone"
  | "accent";

/**
 * One slice: its polygons, its tone (a body's named tone, or a creature's
 * fixed colour), how lit it is (1 full colour, less darker toward the
 * ground), its lift, how many `STACK_STEP`s a breath or a stride's bob
 * lifts it on top (#4060), and how opaque it is. The lift counts from 0
 * on the ground: a torso shares its shoulders' lift, and a prop held in
 * the hand restarts lower than the head listed before it (#4171).
 */
export interface StackSlice<Tone = StackTone> {
  readonly parts: readonly (readonly Point[])[];
  readonly tone: Tone;
  readonly light: number;
  readonly lift: number;
  readonly rise: number;
  readonly alpha: number;
}

/**
 * Standing, two breaths in (#4060), the four walk frames (a foot down,
 * passing, the other foot down, passing) and the cast lean.
 */
export const STACK_POSES = [
  "stand",
  "breath-a",
  "breath-b",
  "contact-a",
  "pass-a",
  "contact-b",
  "pass-b",
  "cast",
] as const;
export type StackPose = (typeof STACK_POSES)[number];

/**
 * A swing's wind-up and strike (#4920): baked only for a look drawn by
 * its character definition, whose weapon is part of its body.
 */
export const ATTACK_POSES = ["attack-a", "attack-b"] as const;
export type AttackPose = (typeof ATTACK_POSES)[number];

/**
 * Heading buckets a figure turns in: sixteen (#4060), as #4031's turning
 * sheet showed ADR-0057's eight step visibly.
 */
export const STACK_HEADINGS = 16;

/**
 * How far each slice rises over the one below, in body radii: the
 * preset's 1 px `step` on its 12 px body.
 */
export const STACK_STEP = 1 / 12;

/** Sides of a round slice (the preset's `seg`). */
export const STACK_SEGMENTS = 18;

/** How far lower slices darken: the preset's `contrast`. */
export const STACK_CONTRAST = 0.75;

/** The shadow under a figure's feet: the preset's ambient occlusion. */
export const STACK_SHADOW_ALPHA = 0.5;

/** The silhouette's outline: 1 px of near black (ADR-0057, Shading). */
export const STACK_OUTLINE = 0x08080a;
export const STACK_OUTLINE_WIDTH = 1;

/** The preset's fixed tones; the team's and the cape's come from the look. */
const BOOT = 0x1c1a1a;
const TROUSER = 0x2a2a30;
const SKIN = 0xb89a84;
const BELT = 0x3a2a20;
const STEEL = 0x9aa0a8;
const VISOR = 0x101014;

/** The outfits' fixed tones (#4175): a quiver's leather, a rope belt, hair, a circlet, bone spikes. */
const LEATHER = 0x5a4030;
const ROPE = 0xb8a070;
const HAIR = 0x2a2018;
const GOLD = 0xc9a24a;
const BONE = 0xd8d0b8;

/** An ellipse of `n` sides round `cx`, `cy`, turned `turn` radians. */
export function ellipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  n = STACK_SEGMENTS,
  turn = 0,
): Point[] {
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const px = rx * Math.cos(a);
    const py = ry * Math.sin(a);
    return { x: cx + px * cos - py * sin, y: cy + px * sin + py * cos };
  });
}

/**
 * How a pose moves the figure: how far it swings the legs and arms, leans
 * into a cast, lifts the torso and head (a breath) or the head alone
 * (a stride's bob), in `STACK_STEP`s. The cape is not in it: it is a
 * layer of its own, swung by its spring (#4312).
 */
interface PoseMotion {
  readonly stride: number;
  readonly lean: number;
  readonly rise: number;
  readonly bob: number;
}

const STILL: PoseMotion = { stride: 0, lean: 0, rise: 0, bob: 0 };

/**
 * The shapes the cape layer is baked in (#4312): hanging at rest, lifted
 * and trailing out behind at a walk and a run, and swung to the body's
 * left or right in a turn. The arena picks one by its spring and turns
 * and stretches it between them.
 */
export const CAPE_STATES = ["hang", "lift", "trail", "swing-left", "swing-right"] as const;

export type CapeState = (typeof CAPE_STATES)[number];

/** How far a cape state sways the hem out behind and to the body's right. */
interface CapeSway {
  readonly out: number;
  readonly side: number;
}

const CAPE_SWAY: Record<CapeState, CapeSway> = {
  hang: { out: 0, side: 0 },
  lift: { out: 1.2, side: 0 },
  trail: { out: 2.4, side: 0 },
  "swing-left": { out: 1.2, side: -1.5 },
  "swing-right": { out: 1.2, side: 1.5 },
};

function poseMotion(pose: StackPose): PoseMotion {
  switch (pose) {
    case "stand":
      return STILL;
    case "breath-a":
      return { ...STILL, rise: 0.5 };
    case "breath-b":
      return { ...STILL, rise: 1 };
    case "contact-a":
      return { ...STILL, stride: 1 };
    case "pass-a":
      return { ...STILL, bob: 1 };
    case "contact-b":
      return { ...STILL, stride: -1 };
    case "pass-b":
      return { ...STILL, bob: 1 };
    case "cast":
      return { ...STILL, lean: 1 };
  }
}

/** Adds a slice at the lift the figure has reached. */
export type Push = (parts: Point[][], tone: StackTone, light: number, same?: boolean) => void;

/** A figure being built: where its slices go, and how its pose moves it. */
export interface Figure {
  readonly push: Push;
  /** Adds a cape slice, or only its lift when the figure wears none (#4171). */
  readonly cape: (parts: Point[][], light: number) => void;
  readonly motion: PoseMotion;
  /** How the cape's hem sways (#4312). */
  readonly sway: CapeSway;
  /** Shape the slices pushed from now on as `region` of the body (#4176). */
  readonly region: (region: BodyRegion) => void;
  /** Whether the arms are in the stack: a match bakes them apart (#4349). */
  readonly arms: boolean;
}

/** The cape's back at `hem` (1 at the hem, 0 at the shoulders), swayed. */
function capeBack(sway: CapeSway, x: number, rx: number, ry: number, hem: number): Point[] {
  return ellipse(x - 0.12 * sway.out * hem, 0.15 * sway.side * hem, rx, ry, 14);
}

/** The boots, striding. */
function bootSlices({ push, motion }: Figure): void {
  const f = 0.3 * motion.stride;
  for (let i = 0; i < 2; i += 1) {
    push(
      [ellipse(f + 0.05, -0.26, 0.26, 0.16, 10), ellipse(-f + 0.05, 0.26, 0.26, 0.16, 10)],
      "boot",
      0.5 + 0.2 * i,
    );
  }
}

/** The legs over the boots. */
function legSlices({ push, motion }: Figure, kind: LegKind): void {
  const f = 0.3 * motion.stride;
  for (let i = 0; i < 4; i += 1) {
    switch (kind) {
      case "trousers":
        push(
          [ellipse(f * 0.7, -0.24, 0.18, 0.17, 10), ellipse(-f * 0.7, 0.24, 0.18, 0.17, 10)],
          "trouser",
          0.55 + 0.08 * i,
        );
        break;
      case "robe":
        // A long skirt hides the legs: only a dark inner hem shows.
        push([ellipse(0, 0, 0.4, 0.4, 12)], "boot", 0.55 + 0.08 * i);
        break;
    }
  }
}

/**
 * The skirt's radii, hem first: a robe's long and wide, a coat's flared. A
 * robe is the study's narrowed so that its trimmed hem fits the frame.
 */
function skirtRadii(outfit: Outfit): readonly number[] {
  if (outfit.legs === "robe") {
    return [0.84, 0.8, 0.76, 0.7];
  }
  switch (outfit.torso) {
    case "coat":
      return [0.7, 0.66, 0.62, 0.58];
    case "plate":
    case "tabard":
    case "robe":
      return [0.62, 0.6, 0.58, 0.56];
    case "wrap":
      return wrapSkirtRadii();
  }
}

/**
 * The skirt, its cape behind it, then the belt: a robe's hem in its
 * cloth, a trim accent a ring under the hem, a belt accent over the belt.
 */
function skirtSlices(
  { push, cape, motion, sway }: Figure,
  outfit: Outfit,
  accent: Accent | undefined,
): void {
  const { lean } = motion;
  const robe = outfit.legs === "robe";
  skirtRadii(outfit).forEach((r, i) => {
    const x = 0.03 * lean * i;
    if (i === 0 && accent?.kind === "trim") {
      const k = robe ? 1.15 : 1.1;
      push([ellipse(x, 0, r * 0.72 * k, r * k)], "accent", 0.5, true);
    }
    if (i === 0 && robe) {
      push([ellipse(x, 0, r * 0.72 * 1.08, r * 1.08)], "cloth", 0.55, true);
    }
    const capeLength = robe ? 0.66 + 0.04 * (1 - i / 4) : 0.66;
    cape([capeBack(sway, -0.3 - 0.06 * lean, 0.32, capeLength, 1 - i / 11)], 0.5 + 0.06 * i);
    push([ellipse(x, 0, r * 0.72, r)], "team", 0.6 + 0.07 * i, true);
  });
  push(
    [ellipse(0.12 * lean, 0, 0.4, 0.56)],
    outfit.torso === "plate" || outfit.torso === "tabard" ? "belt" : "rope",
    0.9,
  );
  if (accent?.kind === "belt") {
    push([ellipse(0.12 * lean, 0, 0.44, 0.6)], "accent", 0.92, true);
  }
}

/** A torso's radii, waist up, and what its sleeves and hands are in. */
/** The tones of the sleeve and the hand an outfit's torso wears (#4349). */
export function armTones(outfit: Outfit): { readonly sleeve: StackTone; readonly hand: StackTone } {
  const { sleeve, hand } = torsoShape(outfit.torso);
  return { sleeve, hand };
}

function torsoShape(kind: TorsoKind): {
  readonly radii: readonly number[];
  readonly sleeve: StackTone;
  readonly hand: StackTone;
} {
  switch (kind) {
    case "plate":
    case "tabard":
      return { radii: [0.56, 0.6, 0.64, 0.68, 0.7], sleeve: "team", hand: "metal" };
    case "coat":
    case "wrap":
      return { radii: [0.56, 0.6, 0.64, 0.68, 0.7], sleeve: "cloth", hand: "skin" };
    case "robe":
      return { radii: [0.52, 0.54, 0.56, 0.58, 0.6], sleeve: "cloth", hand: "skin" };
  }
}

/** What is on the back at torso slice `i`, `x` behind its centre. */
function backSlices(figure: Figure, kind: BackKind | undefined, i: number, x: number): void {
  const { push } = figure;
  switch (kind) {
    case undefined:
      return;
    case "quiver":
      push([ellipse(x, 0.24, 0.1, 0.1, 8)], "leather", 0.5 + 0.08 * i, true);
      if (i === 6) {
        // The fletchings of two arrows.
        push([ellipse(x, 0.2, 0.05, 0.05, 6), ellipse(x, 0.3, 0.05, 0.05, 6)], "metal", 1, true);
      }
      return;
    case "blades":
      bladesSlices(figure, i, x);
      return;
    case "spears":
      spearsSlices(figure, i, x);
      return;
  }
}

/**
 * The torso, the cape behind it and the arms beside it: a sash accent
 * runs over it from the right shoulder to the left hip, and what the
 * outfit wears on its back stands behind it.
 */
function torsoSlices(figure: Figure, outfit: Outfit, accent: Accent | undefined): void {
  const { push, motion } = figure;
  const { stride, lean } = motion;
  const { radii, sleeve, hand } = torsoShape(outfit.torso);
  const arms = (i: number): Point[][] => {
    const swing = -0.22 * stride * (1 - i / 7);
    const reach = 0.25 * lean * (i / 7);
    return [
      ellipse(swing + reach, -0.66, 0.15, 0.14, 10),
      ellipse(-swing + reach, 0.66, 0.15, 0.14, 10),
    ];
  };
  for (let i = 0; i < 7; i += 1) {
    figure.cape([capeBack(figure.sway, -0.3, 0.3, 0.6 + 0.02 * i, (7 - i) / 11)], 0.6 + 0.05 * i);
    if (i >= 2) {
      const r = radii[Math.min(i - 2, 4)] ?? 0;
      const x = 0.06 + 0.2 * lean * (i / 7);
      push([ellipse(x, 0, r * 0.66, r)], "team", 0.74 + 0.04 * i, true);
      if (outfit.torso === "tabard") {
        tabardSlices(figure, i, x, r);
      }
      if (accent?.kind === "sash" && i >= 3) {
        push([ellipse(x, 0, 0.2, r * 1.12, 14, 0.5)], "accent", 0.82 + 0.04 * i, true);
      }
      backSlices(figure, outfit.back, i, x - 0.52);
    }
    if (figure.arms) {
      figure.region("arms");
      push(arms(i), i < 2 ? hand : sleeve, i < 2 ? 0.9 : 0.7 + 0.04 * i, true);
      figure.region("torso");
    }
  }
}

/** Over the shoulders, and the neck: a collar stands up round it, a mantle or spikes under it. */
function shoulderSlices(figure: Figure, kind: ShoulderKind): void {
  const { push, motion } = figure;
  const { lean } = motion;
  const neck = (tone: StackTone): void => {
    push([ellipse(0.06 + 0.3 * lean, 0, 0.16, 0.16, 10)], tone, 0.8);
  };
  switch (kind) {
    case "pauldrons":
      for (let i = 0; i < 2; i += 1) {
        push(
          [ellipse(0.25 * lean, -0.6, 0.3, 0.26, 12), ellipse(0.25 * lean, 0.6, 0.3, 0.26, 12)],
          "metal",
          0.85 + 0.15 * i,
        );
      }
      neck("skin");
      return;
    case "none":
      neck("skin");
      return;
    case "collar":
      neck("cloth");
      push([ellipse(0.3 * lean, 0, 0.3, 0.38, 14)], "cloth", 0.95);
      push([ellipse(0.3 * lean, 0, 0.26, 0.34, 14)], "cloth", 1);
      return;
    case "mantle":
      mantleSlices(figure);
      neck("skin");
      return;
    case "spikes":
      spikesSlices(figure);
      neck("skin");
      return;
  }
}

/** The head over the neck. */
function headSlices({ push, motion }: Figure, kind: HeadKind): void {
  const cx = 0.1 + 0.35 * motion.lean;
  /** A round head of `radii`, bottom up, `extra` adding to each slice. */
  const dome = (
    radii: readonly number[],
    tone: StackTone,
    extra?: (r: number, i: number) => void,
  ): void => {
    radii.forEach((r, i) => {
      push([ellipse(cx, 0, r * 1.05, r)], tone, 0.7 + 0.07 * i);
      extra?.(r, i);
    });
  };
  const hair = (ry: number): void => {
    push([ellipse(cx - 0.06, 0, 0.3, ry, 12)], "hair", 0.95);
  };
  switch (kind) {
    case "helm":
      // The visor at the helm's widest, the crest on top.
      dome([0.3, 0.36, 0.38, 0.38, 0.34, 0.26], "metal", (r, i) => {
        if (i === 2 || i === 3) {
          push(
            [
              [
                { x: cx + r * 0.55, y: -r * 0.7 },
                { x: cx + r * 1.1, y: -r * 0.35 },
                { x: cx + r * 1.1, y: r * 0.35 },
                { x: cx + r * 0.55, y: r * 0.7 },
              ],
            ],
            "visor",
            1,
            true,
          );
        }
        if (i === 5) {
          push([ellipse(cx - 0.05, 0, 0.32, 0.08, 8)], "crest", 1.05);
        }
      });
      return;
    case "hood":
      // The face shows at the hood's opening.
      dome([0.3, 0.36, 0.4, 0.4, 0.36, 0.28], "cloth", (r, i) => {
        if (i === 2 || i === 3) {
          push([ellipse(cx + r * 0.62, 0, 0.16, 0.2, 10)], "skin", 0.95, true);
        }
      });
      return;
    case "bare":
      dome([0.26, 0.3, 0.32, 0.32, 0.28, 0.22], "skin");
      hair(0.3);
      return;
    case "circlet":
      dome([0.26, 0.3, 0.32, 0.32, 0.28, 0.22], "skin", (r, i) => {
        if (i === 3) {
          push([ellipse(cx, 0, r * 1.15, r * 1.1)], "gold", 0.95, true);
        }
      });
      hair(0.28);
      return;
    case "cowl":
      cowlSlices(push, cx);
      return;
    case "hat":
      hatSlices(push, cx);
      return;
    case "turban":
      turbanSlices(push, cx);
      return;
    case "headdress":
      headdressSlices(push, cx);
      return;
  }
}

/**
 * The slices of a figure wearing `outfit` and `accent` in `pose`, boots
 * first (#4175), shaped to `body`'s build (#4176); its height is the
 * placing's (`stackLayers`). Without its cape (`caped` false) every other
 * slice keeps its lift, and without its `arms` the body's arms are left to
 * the arm layer (#4349). Its cape hangs, or sways as `sway` (#4312).
 */
export function stackSlices(
  pose: StackPose,
  outfit: Outfit,
  accent: Accent | undefined,
  body: FigureBody,
  caped = true,
  arms = true,
  sway: CapeState = "hang",
): readonly StackSlice[] {
  const motion = poseMotion(pose);
  const slices: StackSlice[] = [];
  let rise = 0;
  let lift = -1;
  let region: BodyRegion = "legs";
  const push: Push = (parts, tone, light, same = false) => {
    if (!same) {
      lift += 1;
    }
    const shaped = shapeParts(parts, region, body.build);
    slices.push({ parts: shaped, tone, light, lift, rise, alpha: 1 });
  };
  const figure: Figure = {
    motion,
    sway: CAPE_SWAY[sway],
    arms,
    push,
    region: (next) => {
      region = next;
    },
    cape: (parts, light) => {
      if (caped) {
        push(parts, "cape", light);
      } else {
        lift += 1;
      }
    },
  };
  bootSlices(figure);
  legSlices(figure, outfit.legs);
  region = "waist";
  skirtSlices(figure, outfit, accent);
  // A breath lifts the torso, and everything over it.
  rise = motion.rise;
  region = "torso";
  torsoSlices(figure, outfit, accent);
  region = "shoulders";
  shoulderSlices(figure, outfit.shoulders);
  // A stride bobs the head at its passing frames.
  rise = motion.rise + motion.bob;
  region = "head";
  headSlices(figure, outfit.head);
  return slices;
}

/**
 * The cape alone in `state` (#4312), each slice at the lift it has on
 * the whole figure: the cape layer, baked apart from a body baked without
 * it, so the arena can swing it on its spring.
 */
export function capeSlices(
  state: CapeState,
  outfit: Outfit,
  accent: Accent | undefined,
  body: FigureBody,
): readonly StackSlice[] {
  return stackSlices("stand", outfit, accent, body, true, false, state).filter(
    (slice) => slice.tone === "cape",
  );
}

/** How many lifts a figure has: its highest slice's, and every one under it. */
export function stackLifts(slices: readonly { readonly lift: number }[]): number {
  return slices.reduce((top, slice) => Math.max(top, slice.lift), -1) + 1;
}

/**
 * The most lifts any outfit stands in, which every pose shares: the
 * badge and the frame are sized to the tallest.
 */
export const STACK_SLICES = Math.max(
  ...[WARRIOR_OUTFIT, ...Object.values(PROFESSION_OUTFITS)].map((outfit) =>
    stackLifts(stackSlices("stand", outfit, undefined, AVERAGE_BODY)),
  ),
);

/** How far a figure's top rises over its feet, in body radii. */
export const STACK_HEIGHT = STACK_SLICES * STACK_STEP;

/**
 * Stations from a lying figure's feet to its middle (#4286), the waist:
 * its frame is pivoted there, so it fits every heading in a square.
 */
export const LYING_PIVOT = 14;

/** The most lifts a lying figure has (#4286): its head, and the visor on it. */
export const LYING_LIFTS = 5;

/** Sides of each of a lying figure's ellipses (#4286). */
const LYING_SIDES = 14;

/** How much a lying region's top slice is shrunk, radii, against its bottom one (#4286). */
const LYING_SHRINK = 0.12;

/** One polygon of a standing slice: its lift, tone and box, and whether it is out at the side. */
interface StandingCell {
  readonly lift: number;
  readonly tone: StackTone;
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly limb: boolean;
}

/** Every polygon of `slices`, boxed. A limb (an arm, a pauldron) is centred over 0.5 out. */
function standingCells(slices: readonly StackSlice[]): StandingCell[] {
  return slices.flatMap((slice) =>
    slice.parts.map((part) => {
      const xs = part.map((p) => p.x);
      const ys = part.map((p) => p.y);
      const y0 = Math.min(...ys);
      const y1 = Math.max(...ys);
      return {
        lift: slice.lift,
        tone: slice.tone,
        x0: Math.min(...xs),
        x1: Math.max(...xs),
        y0,
        y1,
        limb: Math.abs((y0 + y1) / 2) > 0.5,
      };
    }),
  );
}

/**
 * The cape lying spread out under a figure (#4286): from its top to three
 * stations past, swelling in the middle, and a second 0.8× narrower on top,
 * the first in the hem's trim (`wornSlices`).
 */
function lyingCape(cells: readonly StandingCell[], station: number): StackSlice[] {
  const cape = cells.filter((cell) => cell.tone === "cape");
  if (cape.length === 0) {
    return [];
  }
  const k0 = Math.min(...cape.map((cell) => cell.lift));
  const k1 = Math.max(...cape.map((cell) => cell.lift)) + 3;
  const wide = Math.max(...cape.map((cell) => cell.y1)) * 1.25;
  const side: Point[] = [];
  for (let k = k0; k <= k1 + 1; k += 1) {
    const t = (k - k0) / (k1 + 1 - k0);
    side.push({ x: -k * station, y: wide * (0.8 + 0.2 * Math.sin(t * Math.PI)) });
  }
  const poly = [...side, ...side.map((p) => ({ x: p.x, y: -p.y })).reverse()];
  return [0.4, 0.5].map((light, i) => ({
    parts: [i === 0 ? poly : poly.map((p) => ({ x: p.x, y: p.y * 0.8 }))],
    tone: "cape",
    light,
    lift: 0,
    rise: 0,
    alpha: 1,
  }));
}

/**
 * A figure wearing `outfit` and `accent`, of `body`, lying on its back
 * (#4286, the lying study's option A): a low ellipse per body region,
 * every dimension read from its own standing slices, so a new outfit
 * needs no lying code. Its feet are at 0 and it lies toward -x, its head
 * away from its facing, one station (a standing lift, stretched by its
 * height) per standing lift; each region rises `n` slices, shrinking and
 * lighting toward its top, `LYING_LIFTS` at most. Only the look's own
 * tones, no new ones.
 */
export function lyingSlices(
  outfit: Outfit,
  accent: Accent | undefined,
  body: FigureBody,
): StackSlice[] {
  const cells = standingCells(stackSlices("stand", outfit, accent, body));
  const station = STACK_STEP * HEIGHT_SCALE[body.height];
  const at = (k: number): number => -k * station;
  const lifts = (cell: StandingCell): number => cell.lift;
  const arms = cells.filter((cell) => cell.limb && cell.lift < 18);
  const torsoStart = Math.min(...cells.filter((cell) => cell.tone === "team").map(lifts));
  const limbTop = Math.max(...arms.map(lifts));
  const limbLow = Math.min(...arms.map(lifts));
  const headStart = Math.min(
    ...cells.filter((cell) => cell.lift > limbTop && cell.y1 < 0.5).map(lifts),
  );
  const slices = lyingCape(cells, station);
  /** A region of `n` slices of the ellipses `[cx, cy, rx, ry]`, lit `lo` up to `hi`. */
  const region = (
    shapes: readonly (readonly [number, number, number, number])[],
    tone: StackTone,
    lo: number,
    hi: number,
    n: number,
  ): void => {
    for (let j = 0; j < n; j += 1) {
      const shrink = (j / n) * LYING_SHRINK;
      slices.push({
        parts: shapes.map(([cx, cy, rx, ry]) =>
          ellipse(cx, cy, Math.max(0.05, rx - shrink), Math.max(0.05, ry - shrink), LYING_SIDES),
        ),
        tone,
        light: lo + ((hi - lo) * j) / Math.max(1, n - 1),
        lift: j,
        rise: 0,
        alpha: 1,
      });
    }
  };
  // Legs: one each, as long as the standing legs are tall.
  const legs = cells.filter((cell) => cell.lift === 3 && !cell.limb);
  region(
    legs.map((cell) => [
      (at(1) + at(torsoStart)) / 2,
      (cell.y0 + cell.y1) / 2,
      Math.abs(at(1) - at(torsoStart)) / 2,
      (cell.y1 - cell.y0) / 2,
    ]),
    legs[0]?.tone ?? "trouser",
    0.55,
    0.8,
    3,
  );
  // Boots, toes up at the feet.
  const boots = cells.filter((cell) => cell.lift === 0 && cell.tone === "boot");
  region(
    boots.map((cell) => [at(0.2) - 0.08, (cell.y0 + cell.y1) / 2, 0.24, (cell.y1 - cell.y0) / 2]),
    "boot",
    0.7,
    1,
    4,
  );
  // Torso: the waist to the shoulders in the body colour, the belt across it.
  const torso = cells.filter(
    (cell) => cell.lift >= torsoStart && cell.lift <= limbTop && !cell.limb && cell.tone !== "cape",
  );
  const torsoWide = Math.max(...torso.map((cell) => cell.y1));
  const torsoMid = (at(torsoStart) + at(limbTop + 1)) / 2;
  const torsoHalf = Math.abs(at(torsoStart) - at(limbTop + 1)) / 2;
  region([[torsoMid, 0, torsoHalf, torsoWide]], "team", 0.6, 1, 5);
  const belt = torso.find((cell) => cell.tone === "belt" || cell.tone === "rope");
  if (belt !== undefined) {
    region([[at(belt.lift + 0.5), 0, 0.5 * station, belt.y1]], belt.tone, 0.8, 0.95, 5);
  }
  // Arms on the ground either side of the torso, the hands over them.
  const armTone = cells.find((cell) => cell.limb && cell.lift === limbLow)?.tone ?? "skin";
  const handTone = cells.find((cell) => cell.limb && cell.lift === limbTop)?.tone ?? armTone;
  const armY = torsoWide + 0.14;
  region(
    [-1, 1].map((side) => [torsoMid, side * armY, torsoHalf * 0.92, 0.17]),
    armTone,
    0.6,
    0.9,
    2,
  );
  region(
    [-1, 1].map((side) => [torsoMid - torsoHalf * 0.1, side * armY, torsoHalf * 0.75, 0.12]),
    handTone,
    0.85,
    1,
    1,
  );
  // Pauldrons across the top of the torso, on an outfit that has them.
  const shoulders = cells.filter(
    (cell) => cell.lift > limbTop && cell.lift < headStart && cell.y1 > 0.5 && !cell.limb,
  );
  const pauldron = shoulders[shoulders.length - 1];
  if (pauldron !== undefined) {
    region(
      [
        [
          at(limbTop + 1.5),
          0,
          0.22 * HEIGHT_SCALE[body.height],
          Math.max(...shoulders.map((cell) => cell.y1)),
        ],
      ],
      pauldron.tone,
      0.7,
      1,
      4,
    );
  }
  // Head: as deep as the standing head, long on the axis; a helmet's visor on top.
  const head = cells.filter((cell) => cell.lift >= headStart && cell.tone !== "cape" && !cell.limb);
  const headDeep = (Math.max(...head.map((c) => c.x1)) - Math.min(...head.map((c) => c.x0))) / 2;
  const headWide = (Math.max(...head.map((c) => c.y1)) - Math.min(...head.map((c) => c.y0))) / 2;
  const headMid = at(headStart) - headDeep * 0.9;
  const crown = head.find((cell) => cell.lift === headStart + 3) ?? head[0];
  region([[headMid, 0, headDeep, headWide]], crown?.tone ?? "skin", 0.6, 1.05, LYING_LIFTS);
  const visor = head.find((cell) => cell.tone === "visor");
  if (visor !== undefined) {
    slices.push({
      parts: [ellipse(headMid, 0, headDeep * 0.55, (visor.y1 - visor.y0) / 2, LYING_SIDES)],
      tone: "visor",
      light: 1,
      lift: LYING_LIFTS - 1,
      rise: 0,
      alpha: 1,
    });
  }
  return slices;
}

/**
 * A lying figure's `slices` (`lyingSlices`) of `height`, shaded in
 * `tones` and placed as `stackLayers` places a standing one's, but
 * relative to its middle, `LYING_PIVOT` stations behind its feet, where
 * its frame is pivoted (#4286). A lift counts a `STACK_STEP` at every
 * height: only its length grows.
 */
export function lyingLayers(
  slices: readonly StackSlice[],
  facing: number,
  r: number,
  tones: Record<StackTone, number>,
  height: Height,
): StackLayer[] {
  const middle = LYING_PIVOT * STACK_STEP * HEIGHT_SCALE[height];
  const pivoted = slices.map((slice) => ({
    ...slice,
    parts: slice.parts.map((part) => part.map((p) => ({ x: p.x + middle, y: p.y }))),
  }));
  const worn = wornSlices(pivoted, facing, tones, undefined);
  return placeSlices(worn.slices, worn.colours, facing, r, STACK_STEP);
}

/**
 * A lying figure's shadow (#4286), a body of radius `r` at `x`, `y`
 * facing `facing`: an ellipse 1.5 r long by 0.65 r along its body,
 * centred 1.2 r behind its feet, squashed onto the ground.
 */
export function lyingShadow(x: number, y: number, r: number, facing: number): Point[] {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  return ellipse(-1.2 * r, 0, 1.5 * r, 0.65 * r, STACK_SEGMENTS).map((p) => ({
    x: x + p.x * cos - p.y * sin,
    y: y + (p.x * sin + p.y * cos) * VIEW_SQUASH,
  }));
}

/** Seconds a knocked-down figure takes to tip over (#4286). */
export const KNOCKDOWN_FALL_SECONDS = 0.15;
/** Seconds a knocked-down figure takes to get up, at the end of its knockdown (#4286). */
export const KNOCKDOWN_RISE_SECONDS = 0.2;
/** How much longer than it lies the lying frame starts as it tips over (#4286). */
const KNOCKDOWN_STRETCH = 1.3;

/**
 * How a knocked-down figure shows (#4286), `remaining` seconds left of a
 * knockdown `total` long: the standing frame fading out over the fall as
 * the lying one fades in, stretched along its length from 1.3× to 1×,
 * and back over the rise. A knockdown too short for both shares itself
 * between them, so they meet. Reduced motion lies the whole time.
 */
export function knockdownBlend(
  remaining: number,
  total: number,
  reducedMotion: boolean,
): { readonly standingAlpha: number; readonly lyingAlpha: number; readonly lyingStretch: number } {
  const share = Math.min(1, total / (KNOCKDOWN_FALL_SECONDS + KNOCKDOWN_RISE_SECONDS));
  const fall = KNOCKDOWN_FALL_SECONDS * share;
  const rise = KNOCKDOWN_RISE_SECONDS * share;
  const elapsed = total - remaining;
  let lying = 1;
  if (!reducedMotion && elapsed < fall) {
    lying = Math.max(0, elapsed / fall);
  } else if (!reducedMotion && remaining < rise) {
    lying = Math.max(0, remaining / rise);
  }
  return {
    standingAlpha: 1 - lying,
    lyingAlpha: lying,
    lyingStretch: KNOCKDOWN_STRETCH - (KNOCKDOWN_STRETCH - 1) * lying,
  };
}

/** The bucket `facing` (radians) turns a figure into: the nearest of `STACK_HEADINGS`. */
export function headingBucket(facing: number): number {
  const turn = Math.round(facing / ((Math.PI * 2) / STACK_HEADINGS));
  return ((turn % STACK_HEADINGS) + STACK_HEADINGS) % STACK_HEADINGS;
}

/** The facing a bucket is drawn at. */
export function bucketFacing(bucket: number): number {
  return (bucket * Math.PI * 2) / STACK_HEADINGS;
}

/**
 * Every tone of one look: its body colour, and its cape's cloth and trim,
 * or the body colour darkened when it wears none (ADR-0057); its outfit's
 * cloth and its accent's tone, or the body colour when it has none. The
 * steel takes a quarter of the body colour, as the preset's takes of its
 * accent.
 */
export function stackTones(
  body: number,
  cape: CapeLook | undefined,
  outfit: Outfit,
  accent: Accent | undefined,
): Record<StackTone, number> {
  const cloth = cape === undefined ? mixColour(body, 0x000000, 0.4) : cape.main;
  return {
    boot: BOOT,
    trouser: TROUSER,
    skin: SKIN,
    belt: BELT,
    team: body,
    cape: cloth,
    trim: cape === undefined ? cloth : cape.trim,
    metal: mixColour(STEEL, body, 0.25),
    visor: VISOR,
    crest: cape === undefined ? body : cape.trim,
    cloth: outfit.cloth,
    leather: LEATHER,
    rope: ROPE,
    hair: HAIR,
    gold: GOLD,
    bone: BONE,
    accent: accent?.tone ?? body,
  };
}

/** `colour` lit to `light`: darker below 1 by `STACK_CONTRAST`, brighter above. */
export function stackShade(colour: number, light: number): number {
  const k = 1 - STACK_CONTRAST * (1 - Math.min(light, 1)) + Math.max(0, light - 1);
  const channel = (shift: number): number =>
    Math.min(255, Math.floor(((colour >> shift) & 0xff) * k)) << shift;
  return channel(16) | channel(8) | channel(0);
}

/** One polygon of a figure, placed: offset from its feet, lifted, coloured. */
export interface StackLayer {
  readonly points: readonly Point[];
  readonly colour: number;
  readonly alpha: number;
}

/**
 * The polygons of `slices`, slice `i` in `colours[i]`, turned to `facing`
 * at radius `r` and lifted, each lift `step` radii over the last,
 * relative to the centre of the feet: what the bake fills, bottom to
 * top. Slices go up by lift, those on one lift in list order, so a prop
 * restarting at the hand is painted under the head listed before it
 * (#4171).
 */
function placeSlices<Tone>(
  slices: readonly StackSlice<Tone>[],
  colours: readonly number[],
  facing: number,
  r: number,
  step: number,
): StackLayer[] {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  const order = slices.map((slice, i) => ({ slice, colour: colours[i] ?? STACK_OUTLINE }));
  order.sort((a, b) => a.slice.lift - b.slice.lift);
  const layers: StackLayer[] = [];
  for (const { slice, colour } of order) {
    const lift = (slice.lift + 1) * step * r;
    const rise = slice.rise * step * r;
    for (const part of slice.parts) {
      layers.push({
        points: part.map((p) => ({
          x: (p.x * cos - p.y * sin) * r,
          y: (p.x * sin + p.y * cos) * r * VIEW_SQUASH - lift - rise,
        })),
        colour,
        alpha: slice.alpha,
      });
    }
  }
  return layers;
}

/**
 * How far past a side heading a figure turns away before its cape's back,
 * and the emblem on it, faces the camera: the sine of its facing.
 */
const EMBLEM_AWAY = 0.1;

/**
 * A body's `slices` shaded in `tones`, each cape slice followed, facing
 * away, by the cells of `emblem` (#4308) on it, lit as it is; and which
 * of them are cells.
 */
function wornSlices(
  slices: readonly StackSlice[],
  facing: number,
  tones: Record<StackTone, number>,
  emblem: StackEmblem | undefined,
): {
  readonly slices: readonly StackSlice[];
  readonly colours: readonly number[];
  readonly cells: readonly number[];
} {
  let cape = 0;
  const colours = slices.map((slice) => {
    let tone = slice.tone;
    if (tone === "cape") {
      // The hem is in the trim, as a flat cape's trim runs along it.
      tone = cape === 0 ? "trim" : "cape";
      cape += 1;
    }
    return stackShade(tones[tone], slice.light);
  });
  if (emblem === undefined || Math.sin(facing) > -EMBLEM_AWAY) {
    return { slices, colours, cells: [] };
  }
  const capes = slices.filter((slice) => slice.tone === "cape");
  const cells = emblemCells(
    capes.map((slice) => slice.parts[0] ?? []),
    emblem,
  );
  const worn: StackSlice[] = [];
  const wornColours: number[] = [];
  const wornCells: number[] = [];
  cape = 0;
  slices.forEach((slice, i) => {
    worn.push(slice);
    wornColours.push(colours[i] ?? STACK_OUTLINE);
    if (slice.tone === "cape") {
      for (const cell of cells[cape] ?? []) {
        worn.push({ ...slice, parts: [cell.points] });
        wornColours.push(stackShade(cell.colour, slice.light));
        wornCells.push(worn.length - 1);
      }
      cape += 1;
    }
  });
  return { slices: worn, colours: wornColours, cells: wornCells };
}

/**
 * A body's `slices`, shaded in `tones`, placed (`placeSlices`) as high as
 * its `height` stacks them (#4176); facing away, its cape wears `emblem`
 * (#4308), each cape slice's cells lit as the slice is and painted over it.
 */
export function stackLayers(
  slices: readonly StackSlice[],
  facing: number,
  r: number,
  tones: Record<StackTone, number>,
  height: Height,
  emblem?: StackEmblem,
): StackLayer[] {
  const worn = wornSlices(slices, facing, tones, emblem);
  return placeSlices(worn.slices, worn.colours, facing, r, STACK_STEP * HEIGHT_SCALE[height]);
}

/** The box a figure's layers stay inside at any facing, relative to the centre of its feet. */
export interface StackBounds {
  /** How far either side of the feet. */
  readonly across: number;
  readonly top: number;
  readonly bottom: number;
}

/**
 * The box `slices`, as tall as `height` stacks them, stay inside at every
 * facing (#4312): each point turns on a circle round the feet, so it
 * reaches as far across as that circle and as far up and down as the
 * circle squashed. As cheap as a look of the slices, where placing them
 * at every heading is a bake's work. An emblem's cells lie on the cape
 * slices they are cut from, so they stay inside too.
 */
export function stackBounds(slices: readonly StackSlice[], r: number, height: Height): StackBounds {
  const step = STACK_STEP * HEIGHT_SCALE[height];
  let across = 0;
  let top = 0;
  let bottom = 0;
  for (const slice of slices) {
    const up = (slice.lift + 1 + slice.rise) * step * r;
    for (const part of slice.parts) {
      for (const p of part) {
        const reach = Math.hypot(p.x, p.y) * r;
        across = Math.max(across, reach);
        top = Math.min(top, -reach * VIEW_SQUASH - up);
        bottom = Math.max(bottom, reach * VIEW_SQUASH - up);
      }
    }
  }
  return { across, top, bottom };
}

/**
 * Where the cape of `slices` hangs from at `facing` (#4312), relative to
 * the centre of the feet: the middle of its top slice, placed as
 * `stackLayers` places it. The cape layer turns and stretches about it.
 */
export function capeShoulder(
  slices: readonly StackSlice[],
  facing: number,
  r: number,
  height: Height,
): Point {
  const top = slices.reduce<StackSlice | undefined>(
    (high, slice) =>
      slice.tone === "cape" && (high === undefined || slice.lift > high.lift) ? slice : high,
    undefined,
  );
  if (top === undefined) {
    return { x: 0, y: 0 };
  }
  const points = placeSlices([top], [], facing, r, STACK_STEP * HEIGHT_SCALE[height]).flatMap(
    (layer) => layer.points,
  );
  return {
    x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
    y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
  };
}

/** A creature's `slices`, shaded in their own colours, placed (`placeSlices`). */
export function creatureLayers(
  slices: readonly StackSlice<number>[],
  facing: number,
  r: number,
): StackLayer[] {
  const colours = slices.map((slice) => stackShade(slice.tone, slice.light));
  return placeSlices(slices, colours, facing, r, STACK_STEP);
}

/**
 * World units walked over one whole walk cycle, its four frames (#4060):
 * the 0.36 s cycle #4031 strode in, at the 180 units a second of a run.
 * The cycle follows the distance, so a snare slows it and a boost speeds it.
 */
export const STACK_STRIDE_UNITS = 64;

/** The walk frames, in the order a stride goes through them. */
const WALK: readonly StackPose[] = ["contact-a", "pass-a", "contact-b", "pass-b"];

/**
 * How much of a stride each walk frame holds under a limp (#4728): planted
 * long on the bad leg (contact-a), a short quick step on the good one.
 */
const LIMP_SHARES: readonly number[] = [0.45, 0.2, 0.15, 0.2];

/** How far a limping figure sinks onto its bad leg, world units at a radius of 12 (#4728). */
export const LIMP_DIP = 3;

/** Seconds a cape takes to settle once its body stops (#4060). */
export const STACK_CAPE_SETTLE_SECONDS = 0.4;

/** One breath in and out of a standing body, seconds (#4060). */
export const STACK_BREATH_SECONDS = 3;

/** What picks a body's pose (`stackPose`). */
export interface StackPoseState {
  readonly casting: boolean;
  /** World units it has walked, all told: where it is in its stride. */
  readonly walked: number;
  /** Seconds since it stopped walking; 0 or less while it walks. */
  readonly stoppedFor: number;
  readonly now: number;
  /** Its own offset into a breath, 0 to 1, so a crowd does not breathe in step. */
  readonly phase: number;
  readonly reducedMotion: boolean;
  /** Crippled (#4728): it limps, its stride uneven. */
  readonly limping: boolean;
}

/** How far into its stride `walked` units are, 0 to 1. */
function strideAt(walked: number): number {
  const at = walked / STACK_STRIDE_UNITS;
  return at - Math.floor(at);
}

/** The walk frame `walked` units into a stride, unevenly under a limp (#4728). */
function walkFrame(walked: number, limping: boolean): number {
  const at = strideAt(walked);
  if (!limping) {
    return Math.min(Math.floor(at * WALK.length), WALK.length - 1);
  }
  let end = 0;
  for (const [frame, share] of LIMP_SHARES.entries()) {
    end += share;
    if (at < end) {
      return frame;
    }
  }
  return WALK.length - 1;
}

/**
 * How many world units lower a limping figure of radius `r` is drawn (#4728): 0
 * off its bad leg, sinking to `LIMP_DIP` at the middle of contact-a and
 * rising again. None unless it walks in that frame, so never under
 * reduced motion, casting or standing.
 */
export function limpDip(state: StackPoseState, r: number): number {
  if (!state.limping || stackPose(state) !== "contact-a" || state.stoppedFor > 0) {
    return 0;
  }
  const share = LIMP_SHARES[0] ?? 1;
  return LIMP_DIP * (r / 12) * Math.sin((Math.PI * strideAt(state.walked)) / share);
}

/**
 * The pose a body stands in (#4060): leaning into a cast; while it walks,
 * the walk frame its distance reaches; for the first half of its cape's
 * settling, the passing frame next in its stride, the cape still out;
 * else breathing, in, held and out, every `STACK_BREATH_SECONDS`. Under
 * reduced motion it never strides, sways, breathes or leans: only its
 * heading turns it, which is state, not motion (ADR-0057).
 */
export function stackPose(state: StackPoseState): StackPose {
  if (state.reducedMotion) {
    return "stand";
  }
  if (state.casting) {
    return "cast";
  }
  const frame = walkFrame(state.walked, state.limping);
  if (state.stoppedFor <= 0) {
    return WALK[frame] ?? "stand";
  }
  if (state.stoppedFor < STACK_CAPE_SETTLE_SECONDS / 2) {
    return WALK[frame | 1] ?? "stand";
  }
  const breath = (1 - Math.cos(2 * Math.PI * (state.now / STACK_BREATH_SECONDS + state.phase))) / 2;
  return breath < 1 / 3 ? "stand" : breath < 2 / 3 ? "breath-a" : "breath-b";
}

/** Seconds a figure takes to turn to a new heading (#4060). */
export const STACK_TURN_SECONDS = 0.12;

/** A figure's heading as it turns: the bucket drawn, and the turn it is in. */
export interface StackTurn {
  readonly drawn: number;
  readonly from: number;
  readonly to: number;
  readonly startedAt: number;
}

const bucketOf = (turn: number): number =>
  ((turn % STACK_HEADINGS) + STACK_HEADINGS) % STACK_HEADINGS;

/** Buckets from `from` to `to` the short way round: negative turns back. */
export function shortTurn(from: number, to: number): number {
  const ahead = bucketOf(to - from);
  return ahead > STACK_HEADINGS / 2 ? ahead - STACK_HEADINGS : ahead;
}

/**
 * `turn` a frame on at `now`, towards bucket `target` (#4060): a new
 * heading starts a turn from the bucket drawn, which eases there over
 * `STACK_TURN_SECONDS` through the buckets between, the short way, never
 * more than one bucket a frame. The first frame stands at `target`.
 */
export function stepTurn(turn: StackTurn | undefined, target: number, now: number): StackTurn {
  if (turn === undefined) {
    return { drawn: target, from: target, to: target, startedAt: now };
  }
  const restart = target !== turn.to;
  const from = restart ? turn.drawn : turn.from;
  const startedAt = restart ? now : turn.startedAt;
  const t = Math.min(1, Math.max(0, (now - startedAt) / STACK_TURN_SECONDS));
  const want = bucketOf(from + Math.round(shortTurn(from, target) * t * t * (3 - 2 * t)));
  const step = Math.max(-1, Math.min(1, shortTurn(turn.drawn, want)));
  return { drawn: bucketOf(turn.drawn + step), from, to: target, startedAt };
}

/**
 * The buckets the atlas bakes (#4060): those facing left of the screen,
 * a quarter turn either side of straight left, both ends included.
 */
export const STACK_BAKED_HEADINGS: readonly number[] = Array.from(
  { length: STACK_HEADINGS / 2 + 1 },
  (_, i) => STACK_HEADINGS / 4 + i,
);

/**
 * The buckets a look with an emblem bakes as well (#4308): those facing
 * away right of the screen, whose mirror would show its emblem flipped.
 * The side bucket shows no emblem, so it stays a mirror.
 */
export const STACK_EMBLEM_HEADINGS: readonly number[] = Array.from(
  { length: STACK_HEADINGS / 4 - 1 },
  (_, i) => (STACK_HEADINGS * 3) / 4 + 1 + i,
);

/** A pose seen in a mirror: the other foot leads. */
function mirroredPose(pose: StackPose): StackPose {
  switch (pose) {
    case "contact-a":
      return "contact-b";
    case "contact-b":
      return "contact-a";
    case "pass-a":
      return "pass-b";
    case "pass-b":
      return "pass-a";
    default:
      return pose;
  }
}

/** A cape state seen in a mirror: a swing goes the other way. */
function mirroredCape(state: CapeState): CapeState {
  switch (state) {
    case "swing-left":
      return "swing-right";
    case "swing-right":
      return "swing-left";
    default:
      return state;
  }
}

/** The bucket `bucket` is baked as, and whether it is its mirror (`bakedFrame`). */
function bakedHeading(
  bucket: number,
  emblem: boolean,
): { readonly bucket: number; readonly flipped: boolean } {
  if (STACK_BAKED_HEADINGS.includes(bucket) || (emblem && STACK_EMBLEM_HEADINGS.includes(bucket))) {
    return { bucket, flipped: false };
  }
  return { bucket: bucketOf(STACK_HEADINGS / 2 - bucket), flipped: true };
}

/**
 * Where a figure at `bucket` in `pose` is in the atlas (#4060). A figure
 * is the same both sides of its spine, so one facing right of the screen
 * is the one facing as far left, in the mirrored pose, flipped: the atlas
 * bakes only `STACK_BAKED_HEADINGS`.
 */
export function bakedFrame(
  bucket: number,
  pose: StackPose,
): { readonly bucket: number; readonly pose: StackPose; readonly flipped: boolean } {
  const baked = bakedHeading(bucket, false);
  return { ...baked, pose: baked.flipped ? mirroredPose(pose) : pose };
}

/**
 * Where a figure at `bucket` in a swing's `pose` is in the atlas
 * (#4920): mirrored as `bakedFrame`, the pose kept, as a swing has no
 * left and right foot to swap.
 */
export function bakedAttack(
  bucket: number,
  pose: AttackPose,
): { readonly bucket: number; readonly pose: AttackPose; readonly flipped: boolean } {
  return { ...bakedHeading(bucket, false), pose };
}

/**
 * Where a cape at `bucket` in `state` is in the atlas (#4312), mirrored
 * as its figure is (`bakedFrame`); for a cape with an `emblem`, whose
 * mirror would flip it, `STACK_EMBLEM_HEADINGS` are baked too (#4308).
 */
export function bakedCape(
  bucket: number,
  state: CapeState,
  emblem: boolean,
): { readonly bucket: number; readonly state: CapeState; readonly flipped: boolean } {
  const baked = bakedHeading(bucket, emblem);
  return { ...baked, state: baked.flipped ? mirroredCape(state) : state };
}

/**
 * The profession badge on top of a figure (ADR-0057): a dark disc with a
 * rim, the glyph on it in `professionGlyphTint`.
 */
export const STACK_BADGE_RIM = 0x14100c;
export const STACK_BADGE_FILL = 0x2c2620;

/**
 * The badge disc on top of a figure of body radius `r`, `tall` radii
 * high, a body's unless a creature's (#4172): its radius, and how far its
 * centre stands over the feet, just clear of the crest (the preset's
 * badge, grown to fit today's glyph).
 */
export function stackBadge(
  r: number,
  tall = STACK_HEIGHT,
): { readonly radius: number; readonly rise: number } {
  const radius = Math.max(5, r * 0.6);
  return { radius, rise: tall * r + r * 0.1 + radius * 0.6 };
}

/**
 * How much higher than over a flat disc the things over a figure's head
 * stand: from its edge, `r` over the feet, to the top of its badge's rim,
 * on a figure `tall` radii high.
 */
export function stackOverheadRise(r: number, tall = STACK_HEIGHT): number {
  const badge = stackBadge(r, tall);
  return badge.rise + badge.radius + 1 - r;
}

/**
 * The poses a creature's figure stands in (#4171): still, and the two
 * feet of a stride. A creature does not breathe or lean into a cast.
 */
export type CreaturePose = "stand" | "stride-a" | "stride-b";

/** How a stacked creature turns and moves: its heading buckets and its poses. */
export interface CreatureStack {
  readonly headings: number;
  readonly poses: readonly CreaturePose[];
}

/** A creature that turns in 8 headings and walks. */
const WALKER: CreatureStack = { headings: 8, poses: ["stand", "stride-a", "stride-b"] };

/**
 * The creature looks drawn as figures (#4171), the rest keep their disc.
 * A spirit stands and turns in every heading a body does: a binding
 * spirit's ghost (#4428) its reaching arm, a nature spirit's stag (#4430)
 * its antlers. Pets and NPCs (#4173) turn and walk.
 */
const CREATURE_STACKS: Readonly<Partial<Record<CreatureLook, CreatureStack>>> = {
  "nature-spirit": { headings: STACK_HEADINGS, poses: ["stand"] },
  "binding-spirit": { headings: STACK_HEADINGS, poses: ["stand"] },
  "ghostly-hero": WALKER,
  beast: WALKER,
  rat: WALKER,
  guard: WALKER,
  priest: WALKER,
  "guild-lord": WALKER,
  "bone-minion": WALKER,
  "bone-horror": WALKER,
  "bone-fiend": WALKER,
  "vampiric-horror": WALKER,
  "shambling-horror": WALKER,
  "jagged-horror": WALKER,
  "flesh-golem": WALKER,
};

/** How `look` turns and moves as a figure, or `undefined` when it stays a disc. */
export function creatureStack(look: CreatureLook): CreatureStack | undefined {
  return CREATURE_STACKS[look];
}

/**
 * The pose of `stack` a body's `pose` is: a stride's contact frames
 * stride, the rest stand, and a creature that does not walk always stands.
 */
export function creaturePose(stack: CreatureStack, pose: StackPose): CreaturePose {
  const moved = pose === "contact-a" ? "stride-a" : pose === "contact-b" ? "stride-b" : "stand";
  return stack.poses.includes(moved) ? moved : "stand";
}

/** The bucket of `stack`'s headings nearest a body's heading `bucket`. */
export function creatureBucket(stack: CreatureStack, bucket: number): number {
  return Math.round((bucket * stack.headings) / STACK_HEADINGS) % stack.headings;
}

/** The facing a creature's heading bucket is drawn at. */
export function creatureFacing(stack: CreatureStack, bucket: number): number {
  return (bucket * Math.PI * 2) / stack.headings;
}

/** A ghostly hero's tones: a body's, desaturated blue-grey, its axe's haft and head. */
const GHOST_BODY = 0x8fa3b8;
const GHOST_TONES: Record<StackTone, number> = {
  ...stackTones(GHOST_BODY, undefined, WARRIOR_OUTFIT, undefined),
  trouser: 0x6a7a8e,
  metal: 0xaebdcf,
  crest: 0xdfe9f5,
};
const GHOST_HAFT = 0x6a4a2c;
const GHOST_BLADE = 0xdfe9f5;
const GHOST_ALPHA = 0.75;
/** The lift the axe's haft starts on: the hand's, not over the helmet. */
const GHOST_HAND_LIFT = 8;

/**
 * A spectral warrior: a body without its cape in the ghost's tones, every
 * slice at `GHOST_ALPHA`, and an axe in the right hand, its haft rising
 * from the hand to a wedge head.
 */
function ghostSlices(pose: CreaturePose): readonly StackSlice<number>[] {
  const stride = pose === "stride-a" ? 1 : pose === "stride-b" ? -1 : 0;
  const body = stackSlices(
    pose === "stride-a" ? "contact-a" : pose === "stride-b" ? "contact-b" : "stand",
    WARRIOR_OUTFIT,
    undefined,
    AVERAGE_BODY,
    false,
  );
  const slices: StackSlice<number>[] = body.map((slice) => ({
    ...slice,
    tone: GHOST_TONES[slice.tone],
    alpha: GHOST_ALPHA,
  }));
  const x = 0.2 - 0.1 * stride;
  const y = 0.7;
  for (let i = 0; i < 8; i += 1) {
    slices.push({
      parts: [ellipse(x, y, 0.1, 0.1, 6)],
      tone: GHOST_HAFT,
      light: 0.8 + 0.2 * (i / 8),
      lift: GHOST_HAND_LIFT + i,
      rise: 0,
      alpha: GHOST_ALPHA,
    });
  }
  for (let i = 0; i < 3; i += 1) {
    slices.push({
      parts: [
        [
          { x, y },
          { x: x + 0.35, y: 0.95 - 0.05 * i },
          { x: x + 0.35, y: 0.45 + 0.05 * i },
        ],
      ],
      tone: GHOST_BLADE,
      light: 0.9 + 0.05 * i,
      lift: GHOST_HAND_LIFT + 8 + i,
      rise: 0,
      alpha: GHOST_ALPHA,
    });
  }
  return slices;
}

/**
 * The slices of creature `look` in `pose` (#4171), ground first, in their
 * own colours: no team is baked in, the plate under the figure carries it.
 * `undefined` for a look still drawn as a disc.
 */
export function creatureSlices(
  look: CreatureLook,
  pose: CreaturePose,
): readonly StackSlice<number>[] | undefined {
  switch (look) {
    case "nature-spirit":
      return stagSpiritSlices();
    case "binding-spirit":
      return ghostSpiritSlices();
    case "ghostly-hero":
      return ghostSlices(pose);
    case "beast":
    case "rat":
    case "guard":
    case "priest":
    case "guild-lord":
      return beastSlices(look, pose);
    case "bone-minion":
    case "bone-horror":
    case "bone-fiend":
    case "vampiric-horror":
    case "shambling-horror":
    case "jagged-horror":
    case "flesh-golem":
      return minionSlices(look, pose);
    default:
      return undefined;
  }
}
