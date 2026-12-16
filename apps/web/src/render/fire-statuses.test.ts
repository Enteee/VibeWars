import { SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { onBodyOf, ownStatusesOf, signatureOf, type OnBodyFrame } from "./skill-signatures.js";
import { type Shapes, statusOf, bodyArt, onBody, bodyShapes } from "./signatures/test-support.js";

const FIRE_STATUSES = [
  "elementalist.mark-of-rodgort",
  "elementalist.incendiary-bonds",
  "elementalist.smoldering-embers",
  "elementalist.elemental-flame",
  "elementalist.burning-speed",
  "elementalist.flame-djinns-haste",
  "elementalist.glyph-of-immolation",
  "elementalist.double-dragon",
] as const;

describe("Fire Magic's hexes, enchantments and glyph (#5283)", () => {
  it("wears each status on the body of the one skill that applies it", () => {
    for (const id of FIRE_STATUSES) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("gives each of the eight a look of its own", () => {
    expect(new Set(FIRE_STATUSES.map(bodyArt)).size).toBe(FIRE_STATUSES.length);
  });

  it.each(FIRE_STATUSES)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
    expect(bodyShapes(art, onBody(20))).toEqual([]);
  });

  it.each(FIRE_STATUSES)("%s: holds one still frame under reduced motion", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Shapes =>
      bodyShapes(art, onBody(clock, { reducedMotion: true }));
    expect(still(10.5).length).toBeGreaterThan(0);
    expect(still(10.5)).toEqual(still(14.2));
  });

  it.each(FIRE_STATUSES)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    const ways = [undefined, { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
    // A plain body, and the largest: a form's (FORM_SCALE); each stands about three radii tall.
    for (const radius of [14, 14 * FORM_SCALE]) {
      const tall = 3 * radius;
      const box = art.bounds(200, 300, tall, radius);
      for (const clock of [10, 10.2, 12.5, 15.5]) {
        for (const moving of ways) {
          for (const shape of bodyShapes(art, onBody(clock, { radius, tall, moving }))) {
            const [cx = 0, cy = 0, round = 0] = shape.args;
            const xs =
              shape.name === "fillCircle" || shape.name === "strokeCircle"
                ? [cx - round, cx + round]
                : shape.args.filter((_, index) => index % 2 === 0);
            const ys =
              shape.name === "fillCircle" || shape.name === "strokeCircle"
                ? [cy - round, cy + round]
                : shape.args.filter((_, index) => index % 2 === 1);
            const what = `${id} r ${String(radius)} ${shape.name}`;
            expect(Math.min(...xs), what).toBeGreaterThanOrEqual(box.left);
            expect(Math.max(...xs), what).toBeLessThanOrEqual(box.right);
            expect(Math.min(...ys), what).toBeGreaterThanOrEqual(box.top);
            expect(Math.max(...ys), what).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });

  it("draws Incendiary Bonds' chains in as the blast nears", () => {
    const art = bodyArt("elementalist.incendiary-bonds");
    const across = (clock: number): number => {
      const xs = bodyShapes(art, onBody(clock))
        .filter((shape) => shape.name === "fillCircle" && (shape.args[2] ?? 0) < 1)
        .map((shape) => shape.args[0] ?? 0);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(across(15.5)).toBeLessThan(across(10.1) * 0.85);
  });

  it("streams Burning Speed's trail behind a moving body, none while it stands", () => {
    const art = bodyArt("elementalist.burning-speed");
    const licks = (moving: OnBodyFrame["moving"]): number[] =>
      bodyShapes(art, onBody(11, { moving }))
        .filter((shape) => shape.name === "fillTriangle")
        .map((shape) => shape.args[0] ?? 0);
    expect(licks(undefined)).toEqual([]);
    const right = licks({ x: 1, y: 0 });
    expect(right.length).toBeGreaterThan(0);
    expect(Math.max(...right)).toBeLessThan(200);
  });
});
