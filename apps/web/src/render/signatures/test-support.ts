/** What the signature tests share (#5330): recorders, frames and the helpers that read them. */

import { getSkill } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { ACTOR_RADIUS } from "../arena-snapshot.js";
import { signatureStrikeOf, type SignatureStrike } from "../combat-feedback.js";
import {
  ownStatusesOf,
  pulseTimes,
  signatureOf,
  type GroundPulseArt,
  type GroundPulseFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyArt,
  type OnBodyFrame,
  type Point,
  type ProjectileFrame,
  type SignaturePainter,
} from "../skill-signatures.js";

export const METEOR = "elementalist.meteor-shower";

/** A painter keeping each shape with the fill colour it was drawn in. */
export function recorder(): SignaturePainter & {
  shapes: { name: string; colour: number; args: number[] }[];
} {
  const shapes: { name: string; colour: number; args: number[] }[] = [];
  let colour = -1;
  const shape =
    (name: string) =>
    (...args: number[]): void => {
      shapes.push({ name, colour, args });
    };
  return {
    shapes,
    fillStyle: (fill: number) => {
      colour = fill;
    },
    fillCircle: shape("fillCircle"),
    fillPoints: (points: readonly unknown[]) => {
      shapes.push({ name: "fillPoints", colour, args: [points.length] });
    },
    strokePoints: () => undefined,
    fillTriangle: shape("fillTriangle"),
    lineStyle: () => undefined,
    lineBetween: shape("lineBetween"),
    strokeCircle: shape("strokeCircle"),
  };
}

export function meteorArt(): GroundPulseArt {
  const art = signatureOf(METEOR)?.groundPulse;
  if (art === undefined) {
    throw new Error("Meteor Shower has no pulse art");
  }
  return art;
}

/** A Meteor Shower that began at 10 s: strikes at 10, 13 and 16, over at 19. */
export function frame(clock: number, at: Partial<GroundPulseFrame> = {}): GroundPulseFrame {
  return {
    x: 200,
    y: 300,
    radius: 40,
    clock,
    startedAt: 10,
    endsAt: 19,
    pulses: [10, 13, 16],
    reducedMotion: false,
    seed: 7,
    ...at,
  };
}

/** A painter keeping each shape with the alpha it was drawn at, and its points. */
export function alphaRecorder(): SignaturePainter & {
  shapes: { name: string; alpha: number; args: number[] }[];
} {
  const shapes: { name: string; alpha: number; args: number[] }[] = [];
  let fill = 1;
  let line = 1;
  const filled =
    (name: string) =>
    (...args: number[]): void => {
      shapes.push({ name, alpha: fill, args });
    };
  const stroked =
    (name: string) =>
    (...args: number[]): void => {
      shapes.push({ name, alpha: line, args });
    };
  const points =
    (name: string, alpha: () => number) =>
    (list: readonly { x: number; y: number }[]): void => {
      shapes.push({ name, alpha: alpha(), args: list.flatMap((point) => [point.x, point.y]) });
    };
  return {
    shapes,
    fillStyle: (_colour: number, alpha: number) => {
      fill = alpha;
    },
    lineStyle: (_width: number, _colour: number, alpha: number) => {
      line = alpha;
    },
    fillCircle: filled("fillCircle"),
    fillTriangle: filled("fillTriangle"),
    fillPoints: points("fillPoints", () => fill),
    strokePoints: points("strokePoints", () => line),
    lineBetween: stroked("lineBetween"),
    strokeCircle: stroked("strokeCircle"),
  };
}

export type Shapes = ReturnType<typeof alphaRecorder>["shapes"];

/** The shapes `paint` draws that can be seen: any alpha above nothing. */
export function seen(paint: (painter: SignaturePainter) => void): Shapes {
  const painter = alphaRecorder();
  paint(painter);
  return painter.shapes.filter((shape) => shape.alpha > 0.001);
}

export function hit(at: Partial<ImpactHit> = {}): ImpactHit {
  return {
    at: { x: 300, y: 300 },
    tall: 28,
    facing: { x: 1, y: 0 },
    damage: 1,
    burned: false,
    healed: 0,
    healedFor: 0,
    removed: 0,
    removedHexes: 0,
    removedEnchantments: 0,
    removedIds: [],
    healthLost: 0,
    energyLost: 0,
    energyGained: false,
    applied: [],
    enchantments: 0,
    knocked: false,
    marked: false,
    interrupted: false,
    raised: false,
    targeted: false,
    blocked: false,
    critical: false,
    dead: false,
    firstCondition: undefined,
    summoned: false,
    ...at,
  };
}

export function strike(age: number, at: Partial<ImpactFrame> = {}): ImpactFrame {
  return {
    at: { x: 300, y: 300 },
    radius: 40,
    caster: { x: 200, y: 260 },
    casterFeet: { x: 200, y: 281 },
    hits: [hit()],
    energy: false,
    lengthened: false,
    burnSeconds: 3,
    casterPaid: 0,
    casterLost: false,
    casterApplied: [],
    casterRemoved: [],
    casterEnchantments: 0,
    spent: undefined,
    exploited: undefined,
    step: undefined,
    source: undefined,
    shoutedFrom: { at: { x: 200, y: 281 }, facing: { x: 1, y: 0 }, radius: ACTOR_RADIUS },
    casterWordSpent: false,
    casterWeapon: { tip: { x: 214, y: 251 }, grip: { x: 208, y: 268 } },
    casterDown: false,
    fallen: [],
    age,
    reducedMotion: false,
    seed: 5,
    ...at,
  };
}

export function shot(clock: number, at: Partial<ProjectileFrame> = {}): ProjectileFrame {
  return {
    from: { x: 0, y: 0 },
    to: { x: 200, y: 0 },
    at: { x: 100, y: 0 },
    heading: 0,
    t: 0.5,
    flightSeconds: 1,
    clock,
    reducedMotion: false,
    seed: 2,
    ...at,
  };
}

export const FIRE_AREAS = [
  "elementalist.fire-storm",
  "elementalist.lava-font",
  "elementalist.bed-of-coals",
  "elementalist.breath-of-fire",
  "elementalist.searing-heat",
  "elementalist.savannah-heat",
];

export function areaArt(id: string): GroundPulseArt {
  const art = signatureOf(id)?.groundPulse;
  if (art === undefined) {
    throw new Error(`${id} has no pulse art`);
  }
  return art;
}

/** `id`'s area as it lands at 10 s, its pulses and its end from the catalog. */
export function area(
  id: string,
  clock: number,
  at: Partial<GroundPulseFrame> = {},
): GroundPulseFrame {
  const skill = getSkill(id);
  const effect = skill?.effects.find((candidate) => candidate.kind === "create-ground-effect");
  const seconds =
    effect?.kind === "create-ground-effect" && "flat" in effect.durationSeconds
      ? effect.durationSeconds.flat
      : 0;
  return {
    ...frame(clock, { startedAt: 10, endsAt: 10 + seconds, radius: 40, seed: 11 }),
    pulses: skill === undefined ? [] : pulseTimes(skill, 10),
    ...at,
  };
}

/** Everything an area paints this frame while it lasts: its ground, its burst and what flies. */
export function areaShapes(art: GroundPulseArt, at: GroundPulseFrame): Shapes {
  return seen((painter) => {
    art.paintGround(painter, at);
    art.paintBurst(painter, at);
    art.paintAir(painter, at);
  });
}

/** The one status `skillId` applies whose look is its `onBody` art. */
export function statusOf(skillId: string): string {
  const skill = getSkill(skillId);
  const [status] = skill === undefined ? [] : ownStatusesOf(skill);
  if (status === undefined) {
    throw new Error(`${skillId} applies no status of its own`);
  }
  return status;
}

export function bodyArt(skillId: string): OnBodyArt {
  const art = signatureOf(skillId)?.onBody;
  if (art === undefined) {
    throw new Error(`${skillId} has no onBody art`);
  }
  return art;
}

/** A status applied at 10 s for 6 s, on a body of radius 14 standing at 200, 300. */
export function onBody(clock: number, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return {
    statusId: "test",
    at: { x: 200, y: 300 },
    tall: 14,
    radius: 14,
    moving: undefined,
    facing: { x: 1, y: 0 },
    clock,
    startedAt: 10,
    endsAt: 16,
    reducedMotion: false,
    guardBeat: undefined,
    turnBeat: undefined,
    worn: [],
    wornStartedAt: new Map(),
    castProgress: null,
    castType: null,
    castSkillId: null,
    backfiredAt: null,
    firedAt: null,
    renewedAt: null,
    spentBy: null,
    endedBySwing: false,
    health: 1,
    releasedBy: null,
    stoppedKnockdown: false,
    hexed: false,
    minion: undefined,
    bound: 0,
    tip: undefined,
    seed: 3,
    ...at,
  };
}

/** Where a mark's ink ends: a fill's points, or a stroke's flat-ended corners, half its width aside. */
export const inkOf = ({ name, width, points }: Mark): Point[] =>
  name.startsWith("fill")
    ? [...points]
    : points.slice(1).flatMap((to, i) => {
        const from = points[i] ?? to;
        const long = Math.hypot(to.x - from.x, to.y - from.y);
        const aside = {
          x: ((from.y - to.y) / long) * (width / 2),
          y: ((to.x - from.x) / long) * (width / 2),
        };
        return [from, to].flatMap((p) => [
          { x: p.x + aside.x, y: p.y + aside.y },
          { x: p.x - aside.x, y: p.y - aside.y },
        ]);
      });

export function bodyShapes(art: OnBodyArt, at: OnBodyFrame): Shapes {
  return seen((painter) => {
    art.paintUnder(painter, at);
    art.paintOver(painter, at);
  });
}

/** `colour`'s HSL hue, degrees, and saturation, 0..1. */
export function hueOf(colour: number): { hue: number; saturation: number } {
  const r = ((colour >> 16) & 0xff) / 255;
  const g = ((colour >> 8) & 0xff) / 255;
  const b = (colour & 0xff) / 255;
  const most = Math.max(r, g, b);
  const least = Math.min(r, g, b);
  const chroma = most - least;
  const light = (most + least) / 2;
  if (chroma === 0) {
    return { hue: 0, saturation: 0 };
  }
  const saturation = chroma / (1 - Math.abs(2 * light - 1));
  const sector =
    most === r ? ((g - b) / chroma) % 6 : most === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
  return { hue: (sector * 60 + 360) % 360, saturation };
}

/** A painter keeping each fill's colour, alpha and size: a circle's radius, a shape's half extent. */
export function fillRecorder(): SignaturePainter & {
  fills: { colour: number; alpha: number; size: number }[];
} {
  const fills: { colour: number; alpha: number; size: number }[] = [];
  let colour = 0;
  let alpha = 1;
  const extent = (xs: number[], ys: number[]): number =>
    Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2;
  return {
    fills,
    fillStyle: (fill: number, at: number) => {
      colour = fill;
      alpha = at;
    },
    fillCircle: (_x: number, _y: number, radius: number) => {
      fills.push({ colour, alpha, size: radius });
    },
    fillPoints: (points: readonly { x: number; y: number }[]) => {
      const size = extent(
        points.map((point) => point.x),
        points.map((point) => point.y),
      );
      fills.push({ colour, alpha, size });
    },
    fillTriangle: (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) => {
      fills.push({ colour, alpha, size: extent([x0, x1, x2], [y0, y1, y2]) });
    },
    strokePoints: () => undefined,
    lineStyle: () => undefined,
    lineBetween: () => undefined,
    strokeCircle: () => undefined,
  };
}

/** One stroke or fill: its kind, width, colour and alpha, and the points it touches. */
export interface Mark {
  readonly name: string;
  readonly width: number;
  readonly colour: number;
  readonly alpha: number;
  readonly points: readonly Point[];
}

/** A painter keeping every seen shape with its style and points; a circle by its four extremes. */
export function marks(paint: (painter: SignaturePainter) => void): Mark[] {
  const out: Mark[] = [];
  let fill = { colour: 0, alpha: 1 };
  let line = { width: 1, colour: 0, alpha: 1 };
  const circle = (x: number, y: number, r: number): Point[] => [
    { x: x - r, y },
    { x: x + r, y },
    { x, y: y - r },
    { x, y: y + r },
  ];
  const painter: SignaturePainter = {
    fillStyle: (colour, alpha) => {
      fill = { colour, alpha };
    },
    lineStyle: (width, colour, alpha) => {
      line = { width, colour, alpha };
    },
    fillCircle: (x, y, r) => {
      out.push({ name: "fillCircle", width: r, ...fill, points: circle(x, y, r) });
    },
    fillTriangle: (x0, y0, x1, y1, x2, y2) => {
      out.push({
        name: "fillTriangle",
        width: 0,
        ...fill,
        points: [
          { x: x0, y: y0 },
          { x: x1, y: y1 },
          { x: x2, y: y2 },
        ],
      });
    },
    fillPoints: (points) => {
      out.push({ name: "fillPoints", width: 0, ...fill, points: [...points] });
    },
    strokePoints: (points) => {
      out.push({ name: "strokePoints", ...line, points: [...points] });
    },
    lineBetween: (x0, y0, x1, y1) => {
      out.push({
        name: "lineBetween",
        ...line,
        points: [
          { x: x0, y: y0 },
          { x: x1, y: y1 },
        ],
      });
    },
    strokeCircle: (x, y, r) => {
      out.push({ name: "strokeCircle", ...line, points: circle(x, y, r) });
    },
  };
  paint(painter);
  return out.filter((mark) => mark.alpha > 0.001);
}

/**
 * What `art` paints within `reach` px of its caster's hand in `frame` (#5403):
 * how many points, and those its `casterBounds` leaves out.
 */
export function nearCaster(
  art: ImpactArt,
  frame: ImpactFrame,
  reach: number,
): { near: number; outside: Point[] } {
  const hand = frame.caster;
  if (hand === undefined || art.casterBounds === undefined) {
    throw new Error("a caster-drawn strike needs a hand and casterBounds");
  }
  const box = art.casterBounds(hand);
  const near = marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  })
    .flatMap((mark) => mark.points)
    .filter((point) => Math.hypot(point.x - hand.x, point.y - hand.y) <= reach);
  const outside = near.filter(
    (point) =>
      point.x < box.left || point.x > box.right || point.y < box.top || point.y > box.bottom,
  );
  return { near: near.length, outside };
}

/** The strike `skillId` makes of `events`, cast by `me`; `undefined` when its art declines them (#5935). */
export function strikeSent(
  skillId: string,
  events: CombatMessage["events"],
): SignatureStrike | undefined {
  return signatureStrikeOf({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });
}

/** One event of a blow on `targetId`. */
export function blowOn(targetId: string): CombatMessage["events"][number] {
  return { kind: "damage", targetId, amount: 20, unreduced: 20, critical: false };
}
