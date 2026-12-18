import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import {
  browOf,
  FAVOR_DROP_SECONDS,
  favorDropsOf,
  FLASH_FROM,
  FLASH_TO,
  paintFavorDrop,
} from "./favor-drops.js";
import { HOLY_CORE } from "./holy-strikes.js";
import { marks } from "./signatures/test-support.js";

/** A body of radius 14, 28 tall, its feet at 300, 300. */
const BODY = { at: { x: 300, y: 300 }, tall: 28, radius: 14 };
const BROW = browOf(BODY.at, BODY.tall, BODY.radius);

function message(events: CombatMessage["events"]): CombatMessage {
  return {
    casterSessionId: "monk",
    cause: "skill",
    skillId: "monk.orison-of-healing",
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  };
}

/** The white hearts a drop paints `age` s in. */
function hearts(age: number, doubled = false, reducedMotion = false) {
  return marks((painter) => paintFavorDrop(painter, BODY, age, doubled, reducedMotion)).filter(
    (mark) => mark.colour === HOLY_CORE && mark.name === "fillCircle",
  );
}

/** A circle mark's centre and radius, from its four extremes. */
function circle(mark: { points: readonly { x: number; y: number }[]; width: number }) {
  const [left, right] = mark.points;
  return { x: ((left?.x ?? 0) + (right?.x ?? 0)) / 2, y: left?.y ?? 0, radius: mark.width };
}

describe("the Divine Favor drop (#5433)", () => {
  it("sits the brow at (0, −0.64 r) over the body's centre", () => {
    expect(BROW.x).toBe(300);
    expect(BROW.y).toBeCloseTo(300 - 28 * 0.4 - 14 * 0.64);
  });

  it("drops once per flagged favor heal, and never for any other heal", () => {
    const drops = favorDropsOf(
      message([
        { kind: "heal", targetId: "ally", amount: 70 },
        { kind: "heal", targetId: "ally", amount: 38, divineFavor: true },
        { kind: "heal", targetId: "other", amount: 51 },
      ]),
      () => false,
    );
    expect(drops).toEqual([{ anchorId: "ally", doubled: false }]);
    expect(
      favorDropsOf(message([{ kind: "heal", targetId: "ally", amount: 70 }]), () => true),
    ).toEqual([]);
  });

  it("doubles the drop when its caster wears Smiter's Boon, and asks about the caster only", () => {
    const asked: string[] = [];
    const drops = favorDropsOf(
      message([{ kind: "heal", targetId: "ally", amount: 76, divineFavor: true }]),
      (id) => {
        asked.push(id);
        return true;
      },
    );
    expect(drops).toEqual([{ anchorId: "ally", doubled: true }]);
    expect(asked).toEqual(["monk"]);
  });

  it("falls down the centre line from over the ring onto the brow in 300 ms", () => {
    const fall = [0, 0.1, 0.2, 0.29].map((age) => {
      const point = hearts(age).at(-1);
      return point === undefined ? undefined : circle(point);
    });
    for (const point of fall) {
      expect(point?.x).toBe(BROW.x);
    }
    const ys = fall.map((point) => point?.y ?? 0);
    expect(ys[0]).toBeCloseTo(300 - 28 * 0.4 - 14 - 5.5);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    expect(ys[3]).toBeLessThan(BROW.y);
  });

  it("then opens a flash at the brow, 0.16 r growing to 0.34 r, and is gone", () => {
    const sizes = [0.3, 0.4, 0.5].map((age) => {
      const shapes = marks((painter) => paintFavorDrop(painter, BODY, age, false, false));
      for (const shape of shapes) {
        expect(circle(shape).y).toBeCloseTo(BROW.y);
      }
      // The flash's light disc is the second of its three: halo, light, heart.
      return circle(shapes[1] ?? { points: [], width: 0 }).radius;
    });
    expect(sizes[0]).toBeCloseTo(14 * FLASH_FROM);
    expect(sizes[1]).toBeGreaterThan(sizes[0] ?? 0);
    expect(sizes[2]).toBeLessThanOrEqual(14 * FLASH_TO);
    expect(hearts(FAVOR_DROP_SECONDS)).toEqual([]);
    expect(hearts(-0.01)).toEqual([]);
  });

  it("falls as two drops side by side when doubled", () => {
    const two = hearts(0.15, true);
    const xs = two.map((mark) => circle(mark).x).sort((a, b) => a - b);
    expect(xs).toHaveLength(2);
    expect((xs[0] ?? 0) + (xs[1] ?? 0)).toBeCloseTo(2 * BROW.x);
    expect(xs[0]).toBeLessThan(BROW.x);
    expect(hearts(0.4, true)).toHaveLength(2);
  });

  it("stands as the flash at its fullest under reduced motion, nothing falling", () => {
    for (const age of [0, 0.2, 0.5]) {
      const [heart] = hearts(age, false, true);
      expect(heart === undefined ? undefined : circle(heart)).toEqual({
        x: BROW.x,
        y: BROW.y,
        radius: 14 * FLASH_TO * 0.5,
      });
    }
  });
});
