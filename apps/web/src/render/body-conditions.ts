import type { Vec2 } from "@vibewars/game-core";

import { ellipse } from "./sprite-stack.js";
import { VIEW_SQUASH } from "./camera.js";

/**
 * The cues a burning, bleeding or poisoned body shows (#1138,
 * docs/art/art-direction.md "Player mark"): flames flickering on its top
 * edge, drops falling from its bottom edge, bubbles rising from its upper
 * flanks. Shape tells them apart without the colour. At most two per
 * body; the effects monitors list every condition.
 *
 * Offsets from the body's centre, world units, y down. Everything stays
 * inside r + 6, the bodies' outer limit: clear of the target ring and
 * under the health bar. Under reduced motion each cue is the same marks, frozen.
 *
 * The other seven conditions (#4661, docs/art/condition-cues-study.md)
 * sit on the stacked figure itself: at its feet, torso, head or held
 * weapon, turning with its heading; see `figureCueMarks`.
 *
 * No Phaser here, so the geometry can be tested in Node.
 */

/** The cues round a body's disc (#1138). */
export type DiscCue = "burning" | "bleeding" | "poisoned";

/** The cues on the figure (#4661). */
export type FigureCue =
  "deep-wound" | "crippled" | "blind" | "dazed" | "diseased" | "weakened" | "cracked-armor";

export type ConditionCue = DiscCue | FigureCue;

/** At most this many cues per body, in `CUE_PRIORITY` order. */
export const MAX_CONDITION_CUES = 2;

const CUE_PRIORITY: readonly ConditionCue[] = [
  "burning",
  "bleeding",
  "poisoned",
  "deep-wound",
  "crippled",
  "blind",
  "dazed",
  "diseased",
  "weakened",
  "cracked-armor",
];

const CUE_BY_STATUS: ReadonlyMap<string, ConditionCue> = new Map([
  ["burning", "burning"],
  ["bleeding", "bleeding"],
  ["poison", "poisoned"],
  ["deep-wound", "deep-wound"],
  ["crippled", "crippled"],
  ["blind", "blind"],
  ["dazed", "dazed"],
  ["disease", "diseased"],
  ["weakness", "weakened"],
  ["cracked-armor", "cracked-armor"],
]);

const DISC_CUES: ReadonlySet<ConditionCue> = new Set<DiscCue>(["burning", "bleeding", "poisoned"]);

/** Whether `cue` is drawn round the disc (`conditionMarks`) rather than on the figure. */
export function isDiscCue(cue: ConditionCue): cue is DiscCue {
  return DISC_CUES.has(cue);
}

const NO_CUES: readonly ConditionCue[] = [];

/** The cues `statuses` call for, by priority, capped. A status with no cue is ignored. */
export function conditionCues(
  statuses: readonly { readonly id: string }[],
): readonly ConditionCue[] {
  let found: Set<ConditionCue> | undefined;
  for (const { id } of statuses) {
    const cue = CUE_BY_STATUS.get(id);
    if (cue !== undefined) {
      found ??= new Set();
      found.add(cue);
    }
  }
  if (found === undefined) {
    return NO_CUES;
  }
  const cues = found;
  return CUE_PRIORITY.filter((cue) => cues.has(cue)).slice(0, MAX_CONDITION_CUES);
}

/** A stable fraction in [0, 1) from the body's id (FNV-1a), so a burning team does not flicker in step. */
export function cuePhase(actorId: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < actorId.length; i += 1) {
    hash ^= actorId.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) / 2 ** 32;
}

export type CueMark =
  | {
      readonly kind: "flame";
      readonly points: readonly [Vec2, Vec2, Vec2];
      readonly colour: number;
    }
  | {
      readonly kind: "drop" | "bubble";
      readonly x: number;
      readonly y: number;
      readonly radius: number;
      readonly alpha: number;
      readonly colour: number;
    };

/** The `condition`, `damage` and `poison` palette colours. */
export const FLAME_COLOUR = 0xffa657;
export const DROP_COLOUR = 0xff7b72;
export const BUBBLE_COLOUR = 0xb4d62c;

/** Seconds per flicker; the three flames run a third of it apart. */
export const FLAME_PERIOD = 0.3;
/** Each flame's angle, and its height frozen under reduced motion. */
const FLAMES = [
  { angle: -Math.PI / 2 - 0.5, frozen: 4.5 },
  { angle: -Math.PI / 2, frozen: 6 },
  { angle: -Math.PI / 2 + 0.5, frozen: 4.5 },
] as const;
const FLAME_BASE = 3;
/** The base's middle, past which the flame overlaps the body's edge. */
const FLAME_BASE_INSET = 1;
const FLAME_MIN = 3;
const FLAME_MAX = 6;

/** Seconds per drop; one falls at a time, alternating sides. */
export const DROP_PERIOD = 0.4;
const DROP_RADIUS = 1.25;
const DROP_SIDE = 3;
const DROP_FALL = 4.75;
const DROP_FADED = 0.3;
const DROP_FROZEN_FALL = 3;

/** Seconds per bubble's rise; the two run half of it apart. */
export const BUBBLE_PERIOD = 1.2;
const BUBBLE_ANGLES = [-Math.PI / 2 - 1, -Math.PI / 2 + 1] as const;
const BUBBLE_RISE = 4;
const BUBBLE_RADIUS_FROM = 0.75;
const BUBBLE_RADIUS_TO = 1.5;
const BUBBLE_FROZEN_RISE = 2;
const BUBBLE_FROZEN_RADIUS = 1.25;

function fraction(value: number): number {
  return value - Math.floor(value);
}

/** 0 → 1 → 0 over one unit. */
function triangleWave(u: number): number {
  return 1 - Math.abs(2 * fraction(u) - 1);
}

function flame(radius: number, angle: number, height: number): CueMark {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const base = radius - FLAME_BASE_INSET;
  const half = FLAME_BASE / 2;
  return {
    kind: "flame",
    points: [
      { x: dx * base - dy * half, y: dy * base + dx * half },
      { x: dx * base + dy * half, y: dy * base - dx * half },
      { x: dx * (radius + height), y: dy * (radius + height) },
    ],
    colour: FLAME_COLOUR,
  };
}

/**
 * The marks of one cue on a body of `radius` at scene time `t`, seconds;
 * `phase` from `cuePhase`. `reducedMotion` gives the frozen form, which
 * does not depend on `t` or `phase`.
 */
export function conditionMarks(
  cue: DiscCue,
  radius: number,
  t: number,
  phase: number,
  reducedMotion: boolean,
): readonly CueMark[] {
  switch (cue) {
    case "burning":
      return FLAMES.map(({ angle, frozen }, i) => {
        const height = reducedMotion
          ? frozen
          : FLAME_MIN +
            (FLAME_MAX - FLAME_MIN) * triangleWave(t / FLAME_PERIOD + phase + i / FLAMES.length);
        return flame(radius, angle, height);
      });
    case "bleeding": {
      if (reducedMotion) {
        return [
          {
            kind: "drop",
            x: 0,
            y: radius + DROP_FROZEN_FALL,
            radius: DROP_RADIUS,
            alpha: 1,
            colour: DROP_COLOUR,
          },
        ];
      }
      const clock = t / DROP_PERIOD + phase;
      const u = fraction(clock);
      const side = Math.floor(clock) % 2 === 0 ? -DROP_SIDE : DROP_SIDE;
      return [
        {
          kind: "drop",
          x: side,
          y: radius + DROP_FALL * u,
          radius: DROP_RADIUS,
          alpha: 1 - (1 - DROP_FADED) * u,
          colour: DROP_COLOUR,
        },
      ];
    }
    case "poisoned":
      return BUBBLE_ANGLES.map((angle, i) => {
        const u = reducedMotion
          ? 0
          : fraction(t / BUBBLE_PERIOD + phase + i / BUBBLE_ANGLES.length);
        return {
          kind: "bubble",
          x: Math.cos(angle) * radius,
          y: Math.sin(angle) * radius - (reducedMotion ? BUBBLE_FROZEN_RISE : BUBBLE_RISE * u),
          radius: reducedMotion
            ? BUBBLE_FROZEN_RADIUS
            : BUBBLE_RADIUS_FROM + (BUBBLE_RADIUS_TO - BUBBLE_RADIUS_FROM) * u,
          alpha: reducedMotion ? 1 : 1 - u,
          colour: BUBBLE_COLOUR,
        };
      });
  }
}

/**
 * A point of a figure cue: `x`, `y` in body radii round its anchor, x
 * along the heading and y to its right, as a stacked figure's slices
 * are; and how high it hangs (`FigureMark.anchor`).
 */
export interface FigurePoint {
  readonly x: number;
  readonly y: number;
  readonly lift: number;
}

/** One mark of a figure cue (#4661): a filled `blob` or `spark`, or a `crack` line. */
export interface FigureMark {
  readonly shape: "blob" | "spark" | "crack";
  readonly points: readonly FigurePoint[];
  /**
   * What its points hang from: the figure's axis over its feet, `lift`
   * of its height up (feet 0, head 0.85, top 1); or the held weapon's
   * tip, `lift` of the tip's height over the ground (tip 1, ground 0).
   */
  readonly anchor: "body" | "weapon";
  readonly colour: number;
  readonly alpha: number;
  /** Wider and brighter: a crack's flash. */
  readonly bright?: boolean;
  /**
   * Where it draws against the figure: always over it; always under it
   * (dust on the ground behind the feet); over it on the near half of a
   * turn round the head and under it on the far half, so it passes
   * behind; or on its chest or back, only while that side faces the
   * camera.
   */
  readonly depth: "over" | "under" | "circling" | "surface";
}

/** The study's tones (docs/art/condition-cues-study.md). */
export const MOTE_COLOUR = 0x8a7a2e;
const MOTE_DARK = 0x6f6a28;
export const SMOKE_COLOUR = 0x14141f;
const SMOKE_EDGE = 0x7d7d99;
const DULL_WEAPON = 0x7a8088;
export const FLAKE_COLOUR = 0xaab0b8;
export const CRACK_COLOUR = 0xf4f8ff;
export const WOUND_COLOUR = 0x7a1018;
export const WOUND_CORE = 0xc4242f;
export const DUST_COLOUR = 0xc9b48a;
export const SPARK_COLOUR = 0xfff3b0;

/** Each cue's own colour, the one a mark that hands over to it takes (#5378): the Dark clot's motes. */
const CUE_COLOUR: Readonly<Record<ConditionCue, number>> = {
  burning: FLAME_COLOUR,
  bleeding: DROP_COLOUR,
  poisoned: BUBBLE_COLOUR,
  "deep-wound": WOUND_CORE,
  crippled: DUST_COLOUR,
  blind: SMOKE_EDGE,
  dazed: SPARK_COLOUR,
  diseased: MOTE_COLOUR,
  weakened: FLAKE_COLOUR,
  "cracked-armor": CRACK_COLOUR,
};

/** The colour of the cue status `statusId` calls for, or `undefined` for a status with no cue. */
export function cueColourOf(statusId: string): number | undefined {
  const cue = CUE_BY_STATUS.get(statusId);
  return cue === undefined ? undefined : CUE_COLOUR[cue];
}

/** The heights a cue hangs at, of the figure's (#4661). */
export const TORSO_LIFT = 0.55;
export const HEAD_LIFT = 0.85;
/** Dazed sparks: over the head, under the badge. */
export const CROWN_LIFT = 1.02;

/** Seconds per mote's rise; five rise a fifth of it apart, from the hips to over the head. */
export const MOTE_PERIOD = 2.5;
const MOTES = 5;
const MOTE_FROM = 0.3;
const MOTE_TO = 1.05;
const MOTE_ROUND = 0.85;
const MOTE_SIZE = 0.16;

/** Seconds per turn of the smoke round the head. */
export const SMOKE_PERIOD = 2;
const SMOKE_BLOBS = 4;
const SMOKE_ROUND = 0.62;

/** Seconds per turn of the sparks over the head. */
export const SPARK_PERIOD = 1.2;
const SPARK_ROUND = 0.5;
const SPARK_SIZE = 0.2;

/** Seconds per flake's fall from the weapon; three fall a third of it apart. */
export const WEAK_FLAKE_PERIOD = 1.5;
const WEAK_FLAKES = 3;
const DULL_SIZE = 0.2;

/** Seconds between a crack's flashes, and how much of it the flash lasts. */
export const CRACK_PERIOD = 1.5;
const CRACK_FLASH = 0.3;
/** The crack down the breast plate, collar to belt: x out of the chest, y across, lift. */
const CRACK: readonly { readonly y: number; readonly lift: number }[] = [
  { y: -0.05, lift: 0.7 },
  { y: 0.12, lift: 0.64 },
  { y: -0.08, lift: 0.57 },
  { y: 0.14, lift: 0.5 },
  { y: 0.0, lift: 0.43 },
];
/** Its branch off the second bend. */
const CRACK_BRANCH: readonly { readonly y: number; readonly lift: number }[] = [
  { y: 0.12, lift: 0.64 },
  { y: 0.3, lift: 0.6 },
];
const CHEST_OUT = 0.62;
const CHIPS = 3;

/** Seconds per heartbeat: ~1.2 a second. */
export const WOUND_BEAT = 1 / 1.2;
/** Seconds per drop from the wound; one at a time. */
export const WOUND_DROP_PERIOD = 2.4;
const WOUND_STAIN = { rx: 0.22, ry: 0.36 };
const WOUND_CORE_SIZE = { rx: 0.1, ry: 0.22 };
const WOUND_HALO = 0.75;

/** Seconds per scuff of dust; three kick up a third of it apart. */
export const DUST_PERIOD = 0.6;

function blob(
  x: number,
  y: number,
  rx: number,
  ry: number,
  lift: number,
  colour: number,
  alpha: number,
  depth: FigureMark["depth"] = "over",
  anchor: FigureMark["anchor"] = "body",
): FigureMark {
  const points = ellipse(x, y, rx, ry, 8).map((p) => ({ ...p, lift }));
  return { shape: "blob", points, anchor, colour, alpha, depth };
}

function spark(x: number, y: number, lift: number, alpha: number): FigureMark {
  const s = SPARK_SIZE;
  const w = s * 0.3;
  return {
    shape: "spark",
    points: [
      { x: x + s, y, lift },
      { x: x + w, y: y + w, lift },
      { x, y: y + s, lift },
      { x: x - w, y: y + w, lift },
      { x: x - s, y, lift },
      { x: x - w, y: y - w, lift },
      { x, y: y - s, lift },
      { x: x + w, y: y - w, lift },
    ],
    anchor: "body",
    colour: SPARK_COLOUR,
    alpha,
    depth: "circling",
  };
}

/**
 * Chest and back, x out of each: the study draws each mark on both, so
 * the overhead camera sees one whatever the heading.
 */
const PLATES = [1, -1] as const;

/**
 * The marks of a figure cue at scene time `t`, seconds; `phase` from
 * `cuePhase`. `reducedMotion` gives the study's still form, which does
 * not depend on `t` or `phase`; for crippled, nothing: its dust shows a
 * moving body (`moving`), and stands still under reduced motion.
 */
export function figureCueMarks(
  cue: FigureCue,
  t: number,
  phase: number,
  reducedMotion: boolean,
  moving: boolean,
): readonly FigureMark[] {
  switch (cue) {
    case "diseased": {
      // Olive motes spiralling up round the body, fading as they rise.
      const rises = reducedMotion ? [0.3, 0.65] : moteRises(t, phase);
      return rises.map((u, i) => {
        const a = i * 2.4 + u * 3;
        const size = MOTE_SIZE * (1 - u * 0.35);
        return blob(
          Math.cos(a) * MOTE_ROUND,
          Math.sin(a) * MOTE_ROUND,
          size,
          size,
          MOTE_FROM + (MOTE_TO - MOTE_FROM) * u,
          i % 2 === 0 ? MOTE_DARK : MOTE_COLOUR,
          1 - u * 0.85,
        );
      });
    }
    case "blind": {
      // A wisp of four fading blobs, its pale head leading, round the head.
      const turn = reducedMotion ? Math.PI / 2 : (t / SMOKE_PERIOD + phase) * Math.PI * 2;
      return Array.from({ length: SMOKE_BLOBS }, (_, k) => {
        const a = turn - k * 0.5;
        return blob(
          Math.cos(a) * SMOKE_ROUND,
          Math.sin(a) * SMOKE_ROUND,
          0.3 - k * 0.05,
          0.2 - k * 0.04,
          HEAD_LIFT,
          k === 0 ? SMOKE_EDGE : SMOKE_COLOUR,
          0.95 - k * 0.22,
          "circling",
        );
      });
    }
    case "dazed": {
      // Two pale sparks a half turn apart, over the head.
      const turn = reducedMotion ? Math.PI / 2 : (t / SPARK_PERIOD + phase) * Math.PI * 2;
      return [0, 1].map((i) => {
        const a = turn + i * Math.PI;
        return spark(
          Math.cos(a) * SPARK_ROUND,
          Math.sin(a) * SPARK_ROUND,
          CROWN_LIFT,
          reducedMotion ? 1 : 0.75 + 0.25 * Math.sin(a),
        );
      });
    }
    case "weakened": {
      // The weapon dull grey, flakes peeling off it and falling.
      const dull = blob(0, 0, DULL_SIZE, DULL_SIZE, 1, DULL_WEAPON, 0.9, "over", "weapon");
      if (reducedMotion) {
        return [dull];
      }
      return [
        dull,
        ...Array.from({ length: WEAK_FLAKES }, (_, i) => {
          const u = fraction(t / WEAK_FLAKE_PERIOD + phase + i / WEAK_FLAKES);
          return blob(
            (i - 1) * 0.12,
            0.05 * i,
            0.12,
            0.12,
            1 - u,
            FLAKE_COLOUR,
            1 - u * 0.9,
            "over",
            "weapon",
          );
        }),
      ];
    }
    case "cracked-armor": {
      // A crack down the breast plate and the back plate that stays; it
      // flashes, and plate chips fall, every CRACK_PERIOD.
      const u = reducedMotion ? 1 : fraction(t / CRACK_PERIOD + phase);
      const flash = u < CRACK_FLASH ? 1 - u / CRACK_FLASH : 0;
      const marks: FigureMark[] = [];
      for (const plate of PLATES) {
        for (const line of [CRACK, CRACK_BRANCH]) {
          marks.push({
            shape: "crack",
            points: line.map(({ y, lift }) => ({ x: CHEST_OUT * plate, y: y * plate, lift })),
            anchor: "body",
            colour: CRACK_COLOUR,
            alpha: 0.8 + 0.2 * flash,
            bright: flash > 0,
            depth: "surface",
          });
        }
      }
      if (flash > 0) {
        for (let i = 0; i < CHIPS; i += 1) {
          for (const plate of PLATES) {
            marks.push(
              blob(
                (CHEST_OUT + 0.15 * (1 - flash)) * plate,
                (i - 1) * 0.25,
                0.1,
                0.1,
                TORSO_LIFT - 0.25 * (1 - flash) - 0.05 * i,
                FLAKE_COLOUR,
                0.5 + 0.5 * flash,
                "surface",
              ),
            );
          }
        }
      }
      return marks;
    }
    case "deep-wound": {
      // A dark stain on chest and back with a red core beating ~1.2 a
      // second, a halo past the silhouette at the beat's peak; now and
      // then a dark drop falls from it.
      const beat = reducedMotion ? 0.5 : heartbeat(t / WOUND_BEAT + phase);
      const marks: FigureMark[] = [];
      for (const plate of PLATES) {
        const x = CHEST_OUT * plate;
        if (beat > 0.6) {
          marks.push(
            blob(
              x,
              0,
              WOUND_HALO,
              WOUND_HALO,
              TORSO_LIFT,
              WOUND_CORE,
              (beat - 0.6) * 0.75,
              "surface",
            ),
          );
        }
        marks.push(
          blob(x, 0, WOUND_STAIN.rx, WOUND_STAIN.ry, TORSO_LIFT, WOUND_COLOUR, 0.95, "surface"),
        );
        const grow = 1 + 0.35 * beat;
        marks.push(
          blob(
            x,
            0,
            WOUND_CORE_SIZE.rx * grow,
            WOUND_CORE_SIZE.ry * grow,
            TORSO_LIFT,
            WOUND_CORE,
            0.7 + 0.3 * beat,
            "surface",
          ),
        );
      }
      if (!reducedMotion) {
        const u = fraction(t / WOUND_DROP_PERIOD + phase);
        // Falls in the first half of its period, gone in the second: occasional.
        if (u < 0.5) {
          const fall = u * 2;
          for (const plate of PLATES) {
            marks.push(
              blob(
                (CHEST_OUT + 0.1) * plate,
                0.05,
                0.1,
                0.13,
                (TORSO_LIFT - 0.1) * (1 - fall),
                WOUND_COLOUR,
                1 - fall * 0.5,
                "surface",
              ),
            );
          }
        }
      }
      return marks;
    }
    case "crippled": {
      // Dust kicked up at the feet, trailing behind as it goes.
      if (reducedMotion || !moving) {
        return [];
      }
      return [0, 1, 2].map((i) => {
        const u = fraction(t / DUST_PERIOD + phase + i / 3);
        return blob(
          -0.6 - u * 0.5,
          (i - 1) * 0.22,
          0.18 + u * 0.16,
          0.14 + u * 0.12,
          u * 0.08,
          DUST_COLOUR,
          0.85 - u * 0.8,
          "under",
        );
      });
    }
  }
}

/**
 * A weapon mark for a body with no weapon tip (a creature, a knocked-down
 * or unarmed body): hung from the body instead, the tip at its torso and
 * the ground at its feet, so weakness still shows.
 */
export function hangFromBody(mark: FigureMark): FigureMark {
  if (mark.anchor === "body") {
    return mark;
  }
  const points = mark.points.map((p) => ({ ...p, lift: p.lift * TORSO_LIFT }));
  return { ...mark, points, anchor: "body" };
}

function moteRises(t: number, phase: number): number[] {
  return Array.from({ length: MOTES }, (_, i) => fraction(t / MOTE_PERIOD + phase + i / MOTES));
}

/** A heartbeat over one unit: a sharp rise to 1 and a slower fall, then rest. */
function heartbeat(u: number): number {
  const v = fraction(u);
  if (v < 0.15) {
    return v / 0.15;
  }
  if (v < 0.55) {
    return 1 - (v - 0.15) / 0.4;
  }
  return 0;
}

/** A figure mark on screen: its points, px from where it hangs, and whether it draws under the figure. */
export interface PlacedMark {
  readonly points: readonly Vec2[];
  readonly behind: boolean;
}

/**
 * `mark` on screen, as a figure facing `facing` of radius `r` and
 * `tall` px places its slices (`placeSlices`): offsets from its feet,
 * or for a weapon mark from the tip, `tipRise` px over the ground.
 * `undefined` for a surface mark on the side turned away, which the
 * figure hides.
 */
export function placeFigureMark(
  mark: FigureMark,
  facing: number,
  r: number,
  tall: number,
  tipRise: number,
): PlacedMark | undefined {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  let near = 0;
  let out = 0;
  const points = mark.points.map((p) => {
    const depth = p.x * sin + p.y * cos;
    near += depth;
    out += p.x;
    const rise = mark.anchor === "body" ? p.lift * tall : (p.lift - 1) * tipRise;
    return { x: (p.x * cos - p.y * sin) * r, y: depth * r * VIEW_SQUASH - rise };
  });
  // Toward the camera is down the screen: the points' middle, nearer or farther than the axis.
  const towards = near / Math.max(mark.points.length, 1);
  switch (mark.depth) {
    case "over":
      return { points, behind: false };
    case "under":
      return { points, behind: true };
    case "circling":
      return { points, behind: towards < 0 };
    case "surface": {
      // Chest (x out ahead) or back, by which way it faces; side on, the chest.
      const facesCamera = out * sin;
      const shown = facesCamera > SIDE_ON || (Math.abs(facesCamera) <= SIDE_ON && out > 0);
      return shown ? { points, behind: false } : undefined;
    }
  }
}

/** How near side on a figure turns before its chest or back faces the camera. */
const SIDE_ON = 1e-6;
