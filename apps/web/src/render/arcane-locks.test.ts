import { describe, expect, it } from "vitest";
import {
  CLEAR_SECONDS,
  ELITE_SECONDS,
  LOCK,
  SHUTTER_WIDE,
  TRAVEL_SECONDS,
  handSlotOf,
  lockBounds,
  paintCopyTravel,
  paintLocks,
  type LockBody,
} from "./arcane-locks.js";
import { RING_BRASS } from "./arcane-statuses.js";
import { ARCANE_PINK, ARCANE_VIOLET, ARCANE_WEARY } from "./arcane-vocab.js";
import { ELITE_GOLD } from "./elite-moments.js";
import type { LockEntry, LockShape } from "./skill-locks.js";
import type { Point, SignaturePainter } from "./skill-signatures.js";

/** One primitive a painter was asked for: its kind, its colour and alpha, and its points. */
interface Drawn {
  readonly name: string;
  readonly colour: number;
  readonly alpha: number;
  readonly points: readonly Point[];
}

/** A painter keeping every primitive with the style it was drawn in, its points copied. */
function drawn(paint: (painter: SignaturePainter) => void): Drawn[] {
  const shapes: Drawn[] = [];
  let fill = { colour: 0, alpha: 1 };
  let line = { colour: 0, alpha: 1 };
  const copy = (points: readonly Point[]): Point[] => points.map(({ x, y }) => ({ x, y }));
  paint({
    fillStyle: (colour, alpha) => {
      fill = { colour, alpha };
    },
    lineStyle: (_width, colour, alpha) => {
      line = { colour, alpha };
    },
    fillCircle: (x, y, r) => {
      shapes.push({
        name: "fillCircle",
        ...fill,
        points: [
          { x: x - r, y: y - r },
          { x: x + r, y: y + r },
        ],
      });
    },
    strokeCircle: (x, y, r) => {
      shapes.push({
        name: "strokeCircle",
        ...line,
        points: [
          { x: x - r, y: y - r },
          { x: x + r, y: y + r },
        ],
      });
    },
    fillPoints: (points) => {
      shapes.push({ name: "fillPoints", ...fill, points: copy(points) });
    },
    strokePoints: (points) => {
      shapes.push({ name: "strokePoints", ...line, points: copy(points) });
    },
    fillTriangle: (x0, y0, x1, y1, x2, y2) => {
      shapes.push({
        name: "fillTriangle",
        ...fill,
        points: [
          { x: x0, y: y0 },
          { x: x1, y: y1 },
          { x: x2, y: y2 },
        ],
      });
    },
    lineBetween: (x0, y0, x1, y1) => {
      shapes.push({
        name: "lineBetween",
        ...line,
        points: [
          { x: x0, y: y0 },
          { x: x1, y: y1 },
        ],
      });
    },
  });
  return shapes.filter((shape) => shape.alpha > 0.001);
}

const BODY: LockBody = { at: { x: 200, y: 300 }, tall: 14, radius: 14 };
const TALL: LockBody = { at: { x: 200, y: 300 }, tall: 42, radius: 14 };

function entry(shape: LockShape, at: Partial<LockEntry> = {}): LockEntry {
  return {
    actorId: "them",
    skillId: "mesmer.power-lock",
    startedAt: 10,
    endsAt: 20,
    shape,
    snap: false,
    ticks: 0,
    elite: false,
    ...(shape === "borrowed" ? { borrowedFrom: "foe" } : {}),
    ...at,
  };
}

const TEAM = 0x123456;
const AGAINST = 0x654321;

function locks(
  entries: readonly LockEntry[],
  clock: number,
  reducedMotion = false,
  body = BODY,
): Drawn[] {
  return drawn((painter) => {
    paintLocks(
      painter,
      body,
      entries,
      clock,
      reducedMotion,
      () => TEAM,
      () => AGAINST,
    );
  });
}

const SHAPES: readonly LockShape[] = ["lock", "fan", "shutter", "notched", "borrowed", "sealed"];

/** The first filled pane: its width and height, and its centre. */
function firstPane(shapes: readonly Drawn[]): { wide: number; tall: number; centre: Point } {
  const pane = shapes.find((shape) => shape.name === "fillPoints");
  if (pane === undefined) {
    throw new Error("no pane");
  }
  const xs = pane.points.map((point) => point.x);
  const ys = pane.points.map((point) => point.y);
  return {
    wide: Math.max(...xs) - Math.min(...xs),
    tall: Math.max(...ys) - Math.min(...ys),
    centre: {
      x: (Math.max(...xs) + Math.min(...xs)) / 2,
      y: (Math.max(...ys) + Math.min(...ys)) / 2,
    },
  };
}

describe("the lock layer's marks (#5373)", () => {
  it("hangs a lock at the hand slot: 0.82 r left of the body's centre and 0.1 r down", () => {
    expect(handSlotOf(BODY)).toEqual({ x: 200 - 0.82 * 14, y: 300 + 0.1 * 14 });
  });

  it.each(SHAPES)("%s: stands upright and whole at the hand slot once formed", (shape) => {
    // The fan's front lock is its last grey pane, drawn over the two behind it.
    const shapes = locks([entry(shape)], 12);
    const greys = shapes.filter((each) => each.name === "fillPoints");
    const pane = firstPane(shape === "fan" ? greys.slice(-2) : shapes);
    const slot = handSlotOf(BODY);
    const wide = shape === "shutter" || shape === "notched" ? SHUTTER_WIDE : LOCK;
    expect(pane.wide).toBeCloseTo(wide);
    expect(pane.tall).toBeCloseTo(LOCK);
    expect(pane.centre.x).toBeCloseTo(slot.x);
    expect(pane.centre.y).toBeCloseTo(slot.y);
  });

  it("paints a lock grey, thinning toward clear glass as it runs out", () => {
    const grey = (clock: number): number =>
      locks([entry("lock")], clock).find((shape) => shape.colour === ARCANE_WEARY)?.alpha ?? 0;
    expect(grey(11)).toBeGreaterThan(grey(15));
    expect(grey(15)).toBeGreaterThan(grey(19.5));
    // Held still, the grey still says the time left.
    const still = (clock: number): number =>
      locks([entry("lock")], clock, true).find((shape) => shape.colour === ARCANE_WEARY)?.alpha ??
      0;
    expect(still(11)).toBeGreaterThan(still(19.5));
  });

  it("freezes the snap in a lock only when an interrupt put it there", () => {
    const pink = (snap: boolean): number =>
      locks([entry("lock", { snap })], 12).filter((shape) => shape.colour === ARCANE_PINK).length;
    expect(pink(true)).toBe(2);
    expect(pink(false)).toBe(0);
  });

  it("draws the fan as the lock with two smaller behind it, up and left", () => {
    const fills = (shape: LockShape): Drawn[] =>
      locks([entry(shape)], 12).filter(
        (each) => each.name === "fillPoints" && each.colour === ARCANE_WEARY,
      );
    expect(fills("lock")).toHaveLength(1);
    const fan = fills("fan");
    expect(fan).toHaveLength(3);
    const [back, middle, front] = fan.map((each) => firstPane([each]));
    expect(back?.wide).toBeCloseTo(LOCK * 0.8);
    expect(back?.centre.x).toBeLessThan(middle?.centre.x ?? 0);
    expect(back?.centre.y).toBeLessThan(middle?.centre.y ?? 0);
    expect(middle?.centre.y).toBeLessThan(front?.centre.y ?? 0);
  });

  it("slats the shutter, and gives the notched one its gold for good", () => {
    const gold = (shape: LockShape, clock: number): number =>
      locks([entry(shape)], clock).filter((each) => each.colour === ELITE_GOLD).length;
    expect(gold("shutter", 19)).toBe(0);
    expect(gold("notched", 19)).toBeGreaterThan(0);
  });

  it("seals Humility's lock: gold edged its whole life, the seal's diamond and no snap (#5466)", () => {
    const sealed = (clock: number): Drawn[] => locks([entry("sealed")], clock);
    for (const clock of [10.5, 12, 19]) {
      expect(sealed(clock).filter((each) => each.colour === ELITE_GOLD)).toHaveLength(1);
      expect(sealed(clock).some((each) => each.colour === ARCANE_VIOLET)).toBe(true);
      expect(sealed(clock).some((each) => each.colour === ARCANE_PINK)).toBe(false);
    }
    expect(locks([entry("lock")], 12).some((each) => each.colour === ARCANE_VIOLET)).toBe(false);
  });

  it("ticks a lock's top edge, one per count", () => {
    const ticks = (count: number): number =>
      locks([entry("lock", { ticks: count })], 12).filter((each) => each.name === "lineBetween")
        .length;
    expect(ticks(3) - ticks(0)).toBe(6);
  });

  it("edges an elite's mark in gold for its first second only", () => {
    const gold = (clock: number): number =>
      locks([entry("lock", { elite: true })], clock).filter((each) => each.colour === ELITE_GOLD)
        .length;
    expect(gold(10.5)).toBe(1);
    expect(gold(10 + ELITE_SECONDS + 0.01)).toBe(0);
  });

  it("dots the borrowed pane with the robbed foe's team colour", () => {
    expect(locks([entry("borrowed")], 12).some((each) => each.colour === TEAM)).toBe(true);
  });

  it("hairlines a steal's held copy by what it took, dotted with the team against its wearer (#5455)", () => {
    const steal = (stolen: "enchantment" | "hex"): LockEntry => {
      const { borrowedFrom: _, ...rest } = entry("borrowed", { skillId: "mesmer.inspired-hex" });
      return { ...rest, stolen };
    };
    for (const [stolen, colour] of [
      ["enchantment", RING_BRASS],
      ["hex", ARCANE_VIOLET],
    ] as const) {
      const shapes = locks([steal(stolen)], 12);
      const hairline = shapes.filter(
        (each) => each.name === "lineBetween" && each.colour === colour,
      );
      expect(hairline.length, stolen).toBe(1);
      const [from, to] = hairline[0]?.points ?? [];
      expect(from?.y).toBeCloseTo(to?.y ?? 0);
      // Under the pane, where nothing else goes.
      expect(from?.y ?? 0).toBeGreaterThan(firstPane(shapes).centre.y);
      expect(shapes.some((each) => each.colour === AGAINST)).toBe(true);
      expect(shapes.some((each) => each.colour === TEAM)).toBe(false);
    }
    // The thieveries' pane has no hairline.
    expect(locks([entry("borrowed")], 12).some((each) => each.colour === RING_BRASS)).toBe(false);
  });

  it("shows a steal's copy only once it has landed (#5455)", () => {
    const riding = entry("borrowed", { stolen: "hex", startedAt: 12.4 });
    expect(locks([riding], 12)).toEqual([]);
    expect(locks([riding], 12.5).length).toBeGreaterThan(0);
  });

  it("ends a lock by clearing: a widening glint, no shards and no dust", () => {
    const end = locks([entry("lock")], 20 - CLEAR_SECONDS / 2);
    expect(end.some((each) => each.name === "strokeCircle")).toBe(true);
    expect(end.filter((each) => each.name === "fillTriangle")).toEqual([]);
    expect(
      locks([entry("lock")], 20 - CLEAR_SECONDS / 2, true).some(
        (each) => each.name === "strokeCircle",
      ),
    ).toBe(false);
  });

  it("holds still under reduced motion: no forming flash, no glint, the same frame", () => {
    const still = (clock: number): Drawn[] =>
      locks([entry("lock", { snap: true })], clock, true).map((each) => ({
        ...each,
        alpha: 0,
      }));
    expect(still(10.5)).toEqual(still(19.9));
    expect(still(10.05)).toEqual(still(10.2));
  });

  it("fans marks from separate messages up and left, the newest in front at the slot", () => {
    const stack = locks(
      [entry("lock", { startedAt: 9 }), entry("shutter", { startedAt: 10 }), entry("borrowed")],
      12,
    );
    const centres = stack
      .filter((each) => each.name === "fillPoints" && each.colour === ARCANE_WEARY)
      .map((each) => firstPane([each]).centre);
    const slot = handSlotOf(BODY);
    // The older lock a step behind, the newer shutter at the slot, drawn last.
    expect(centres).toHaveLength(2);
    expect(centres[0]?.x).toBeCloseTo(slot.x - 2.4);
    expect(centres[0]?.y).toBeCloseTo(slot.y - 2.6);
    expect(centres[1]?.x).toBeCloseTo(slot.x);
    expect(centres[1]?.y).toBeCloseTo(slot.y);
    // The copy behind them both.
    const dot = stack.find((each) => each.colour === TEAM);
    expect(dot?.points[0]?.x ?? 0).toBeLessThan(slot.x - 2.4 * 2 + 1);
  });

  it.each([BODY, TALL])("reaches no higher than r+6, and stays in its bounds", (body) => {
    const top = body.at.y - body.tall;
    const box = lockBounds(body.at.x, body.at.y, body.tall, body.radius);
    for (const clock of [10.05, 10.5, 15, 19.85]) {
      const all = [
        entry("lock", { snap: true, ticks: 8, elite: true, startedAt: 8 }),
        entry("fan", { elite: true, startedAt: 9 }),
        entry("notched"),
        entry("borrowed", { elite: true }),
      ];
      for (const shape of locks(all, clock, false, body)) {
        for (const point of shape.points) {
          expect(point.y, shape.name).toBeGreaterThanOrEqual(top - 6);
          expect(point.x).toBeGreaterThanOrEqual(box.left);
          expect(point.x).toBeLessThanOrEqual(box.right);
          expect(point.y).toBeLessThanOrEqual(box.bottom);
        }
      }
    }
  });

  it("keeps each mark to a fixed handful of primitives", () => {
    const count = (shape: LockShape, at: Partial<LockEntry> = {}): number =>
      locks([entry(shape, at)], 15).length;
    expect(count("lock")).toBe(5);
    expect(count("lock", { snap: true })).toBe(9);
    expect(count("fan", { snap: true })).toBe(13);
    expect(count("shutter")).toBe(8);
    expect(count("notched")).toBe(10);
    expect(count("borrowed")).toBe(6);
    expect(count("sealed")).toBe(8);
  });

  it("rides the copy from the foe's hand slot to the caster's, only while it travels", () => {
    const foe: LockBody = { at: { x: 400, y: 300 }, tall: 14, radius: 14 };
    const travel = (clock: number, reducedMotion = false): Drawn[] =>
      drawn((painter) => {
        paintCopyTravel(painter, foe, BODY, entry("borrowed"), clock, reducedMotion, TEAM);
      });
    expect(travel(10.1).some((each) => each.colour === TEAM)).toBe(true);
    expect(travel(10 + TRAVEL_SECONDS)).toEqual([]);
    expect(travel(9.9)).toEqual([]);
    // Under reduced motion the pane stands halfway for the beat.
    const still = (clock: number): Drawn[] => travel(clock, true);
    expect(still(10.05)).toEqual(still(10.25));
  });
});
