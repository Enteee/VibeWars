import { SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { SATURATED_BLUE } from "./water-strikes.js";
import {
  onBodyOf,
  ownStatusesOf,
  signatureOf,
  type OnBodyArt,
  type OnBodyFrame,
} from "./skill-signatures.js";
import {
  type Shapes,
  seen,
  statusOf,
  bodyArt,
  onBody,
  bodyShapes,
  hueOf,
  fillRecorder,
} from "./signatures/test-support.js";

const WATER_STATUSES = [
  "elementalist.shard-storm",
  "elementalist.ice-spikes",
  "elementalist.shatterstone",
  "elementalist.mind-freeze",
  "elementalist.freezing-gust",
  "elementalist.deep-freeze",
  "elementalist.frozen-burst",
  "elementalist.mirror-of-ice",
  "elementalist.rust",
] as const;

describe("Water Magic's slow hexes on the body (#5296)", () => {
  it("wears each status on the body of the one skill that applies it", () => {
    for (const id of WATER_STATUSES) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("gives each of them a look of its own", () => {
    expect(new Set(WATER_STATUSES.map(bodyArt)).size).toBe(WATER_STATUSES.length);
    const crystals = WATER_STATUSES.map((id) =>
      JSON.stringify(bodyShapes(bodyArt(id), onBody(12))),
    );
    expect(new Set(crystals).size).toBe(WATER_STATUSES.length);
  });

  it.each(WATER_STATUSES)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
    expect(bodyShapes(art, onBody(20))).toEqual([]);
  });

  it.each(WATER_STATUSES)("%s: holds one still frame under reduced motion", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Shapes =>
      bodyShapes(art, onBody(clock, { reducedMotion: true }));
    expect(still(10.5).length).toBeGreaterThan(0);
    expect(still(10.5)).toEqual(still(14.2));
  });

  it.each(WATER_STATUSES)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      const tall = 3 * radius;
      const box = art.bounds(200, 300, tall, radius);
      for (const clock of [10, 10.2, 12.5, 15.5]) {
        for (const shape of bodyShapes(art, onBody(clock, { radius, tall }))) {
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
  });
});

/** Water Magic's hexes and enchantments (#5305): four more slows, a veil, armours and an aura. */
const WATER_BODY = [
  "elementalist.ice-prison",
  "elementalist.teinais-prison",
  "elementalist.winters-embrace",
  "elementalist.icy-shackles",
  "elementalist.blurred-vision",
  "elementalist.armor-of-mist",
  "elementalist.armor-of-frost",
  "elementalist.frigid-armor",
  "elementalist.mist-form",
  "elementalist.swirling-aura",
] as const;

/** The ones drawn in lines alone. */
const STROKED: readonly string[] = ["elementalist.teinais-prison"];

describe("Water Magic's hexes and enchantments on the body (#5305)", () => {
  it("wears each status on the body of the one skill that applies it", () => {
    for (const id of WATER_BODY) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("gives every Water status a look of its own, the nine slows among them", () => {
    const all = [...WATER_STATUSES, ...WATER_BODY];
    expect(new Set(all.map(bodyArt)).size).toBe(all.length);
    const looks = all.map((id) => JSON.stringify(bodyShapes(bodyArt(id), onBody(12))));
    expect(new Set(looks).size).toBe(all.length);
  });

  it.each(WATER_BODY)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
    expect(bodyShapes(art, onBody(20))).toEqual([]);
  });

  it.each(WATER_BODY)("%s: holds one still frame under reduced motion, moving or not", (id) => {
    const art = bodyArt(id);
    for (const moving of [undefined, { x: 1, y: 0 }]) {
      const still = (clock: number): Shapes =>
        bodyShapes(art, onBody(clock, { reducedMotion: true, moving }));
      expect(still(10.5).length).toBeGreaterThan(0);
      expect(still(10.5)).toEqual(still(14.2));
    }
  });

  it.each(WATER_BODY)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    const ways = [undefined, { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
    for (const radius of [14, 14 * FORM_SCALE]) {
      const tall = 3 * radius;
      const box = art.bounds(200, 300, tall, radius);
      for (const clock of [10, 10.2, 12.5, 15.5]) {
        for (const moving of ways) {
          for (const shape of bodyShapes(art, onBody(clock, { radius, tall, moving }))) {
            const [cx = 0, cy = 0, round = 0] = shape.args;
            const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
            const xs = circle
              ? [cx - round, cx + round]
              : shape.args.filter((_, index) => index % 2 === 0);
            const ys = circle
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

  it.each([
    ["elementalist.mist-form", 0],
    ["elementalist.armor-of-mist", 0.5],
  ] as const)("%s: stays inside r + %s px across, still, so the rings stay clear", (id, past) => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      for (const [clock, seed] of [10.1, 10.3, 12.5, 15.5].flatMap((at) =>
        [1, 7, 42, 99, 1234].map((s) => [at, s] as const),
      )) {
        const frame = onBody(clock, { radius, tall: 3 * radius, seed });
        for (const shape of bodyShapes(art, frame)) {
          const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
          const [cx = 0, , round = 0] = shape.args;
          const xs = circle
            ? [cx - round, cx + round]
            : shape.args.filter((_, index) => index % 2 === 0);
          const reach = Math.max(...xs.map((x) => Math.abs(x - frame.at.x)));
          expect(reach, `${id} r ${String(radius)} ${shape.name}`).toBeLessThanOrEqual(
            radius + past,
          );
        }
      }
    }
  });

  it.each(WATER_BODY)("%s: never fills a large saturated blue", (id) => {
    const art = bodyArt(id);
    const painter = fillRecorder();
    for (const moving of [undefined, { x: 1, y: 0 }]) {
      for (const reducedMotion of [false, true]) {
        for (const clock of [10, 10.1, 12, 15.9]) {
          const frame = onBody(clock, { moving, reducedMotion, radius: 14, tall: 42 });
          art.paintUnder(painter, frame);
          art.paintOver(painter, frame);
        }
      }
    }
    // One is lines alone: it fills nothing at all.
    if (STROKED.includes(id)) {
      expect(painter.fills).toEqual([]);
    } else {
      expect(painter.fills.length).toBeGreaterThan(0);
    }
    for (const fill of painter.fills) {
      if (fill.alpha <= 0.3 || fill.size <= 6) {
        continue;
      }
      const { hue, saturation } = hueOf(fill.colour);
      const blue =
        hue >= SATURATED_BLUE.fromHue &&
        hue <= SATURATED_BLUE.toHue &&
        saturation > SATURATED_BLUE.saturation;
      expect(blue, `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`).toBe(
        false,
      );
    }
  });

  it("chips ice off Winter's Embrace while its body walks, calm while it stands", () => {
    const art = bodyArt("elementalist.winters-embrace");
    const fills = (moving: OnBodyFrame["moving"]): number =>
      [11.1, 11.5, 12.3, 13.8]
        .flatMap((clock) => bodyShapes(art, onBody(clock, { moving })))
        .filter((shape) => shape.name.startsWith("fill")).length;
    expect(fills({ x: 1, y: 0 })).toBeGreaterThan(fills(undefined));
  });

  it("streams Armor of Mist's wisps behind a walking body", () => {
    const art = bodyArt("elementalist.armor-of-mist");
    const leftmost = (moving: OnBodyFrame["moving"]): number =>
      Math.min(
        ...bodyShapes(art, onBody(12, { moving, tall: 42 })).flatMap((shape) =>
          shape.name === "fillCircle" || shape.name === "strokeCircle"
            ? [(shape.args[0] ?? 0) - (shape.args[2] ?? 0)]
            : shape.args.filter((_, index) => index % 2 === 0),
        ),
      );
    expect(leftmost({ x: 1, y: 0 })).toBeLessThan(leftmost(undefined) - 5);
  });
});

describe("Water statuses' end beats (#5313)", () => {
  const ENDING = [
    "elementalist.blurred-vision",
    "elementalist.swirling-aura",
    "elementalist.armor-of-mist",
  ] as const;

  function endOf(id: string): NonNullable<OnBodyArt["end"]> {
    const end = bodyArt(id).end;
    if (end === undefined) {
      throw new Error(`${id} has no end beat`);
    }
    return end;
  }

  it.each(ENDING)("%s: plays a short end beat from its last frame", (id) => {
    const end = endOf(id);
    expect(end.seconds).toBeGreaterThan(0);
    expect(end.seconds).toBeLessThanOrEqual(0.6);
    for (const t of [0, 0.5]) {
      expect(seen((painter) => end.paint(painter, onBody(12.3), t)).length).toBeGreaterThan(0);
    }
  });

  it.each(ENDING)("%s: under reduced motion only fades, it never moves", (id) => {
    const end = endOf(id);
    const frame = onBody(12.3, { reducedMotion: true });
    const at = (t: number): { shapes: string; alpha: number } => {
      const shapes = seen((painter) => end.paint(painter, frame, t));
      return {
        shapes: JSON.stringify(shapes.map(({ name, args }) => ({ name, args }))),
        alpha: Math.max(...shapes.map((shape) => shape.alpha)),
      };
    };
    expect(at(0.2).shapes).toBe(at(0.7).shapes);
    expect(at(0.7).alpha).toBeLessThan(at(0.2).alpha);
  });

  it.each(ENDING)("%s: moves when motion is on", (id) => {
    const end = endOf(id);
    const shapes = (t: number): string =>
      JSON.stringify(
        seen((painter) => end.paint(painter, onBody(12.3), t)).map(({ args }) => args),
      );
    expect(shapes(0.2)).not.toBe(shapes(0.7));
  });

  it("leaves the other Water statuses without one", () => {
    const ending: readonly string[] = ENDING;
    for (const id of [...WATER_BODY, ...WATER_STATUSES]) {
      expect(bodyArt(id).end !== undefined, id).toBe(ending.includes(id));
    }
  });
});
