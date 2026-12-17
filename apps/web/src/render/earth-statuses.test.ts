import { SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { SATURATED_BLUE } from "./water-strikes.js";
import {
  onBodyOf,
  ownStatusesOf,
  signatureOf,
  type ImpactFrame,
  type OnBodyArt,
  type OnBodyFrame,
} from "./skill-signatures.js";
import {
  type Shapes,
  seen,
  hit,
  strike,
  statusOf,
  bodyArt,
  onBody,
  bodyShapes,
  hueOf,
  fillRecorder,
} from "./signatures/test-support.js";

const EARTH_ENCHANTMENTS = [
  "elementalist.armor-of-earth",
  "elementalist.obsidian-flesh",
  "elementalist.kinetic-armor",
  "elementalist.magnetic-aura",
  "elementalist.sliver-armor",
  "elementalist.iron-mist",
  "elementalist.stone-sheath",
  "elementalist.stoneflesh-aura",
  "elementalist.stone-striker",
] as const;

describe("Earth Magic's enchantments on the body (#5327)", () => {
  it("wears each status on the body of the one skill that applies it", () => {
    for (const id of EARTH_ENCHANTMENTS) {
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
    expect(new Set(EARTH_ENCHANTMENTS.map(bodyArt)).size).toBe(EARTH_ENCHANTMENTS.length);
    const looks = EARTH_ENCHANTMENTS.map((id) =>
      JSON.stringify(bodyShapes(bodyArt(id), onBody(12))),
    );
    expect(new Set(looks).size).toBe(EARTH_ENCHANTMENTS.length);
  });

  it.each(EARTH_ENCHANTMENTS)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
    expect(bodyShapes(art, onBody(20))).toEqual([]);
  });

  it.each(EARTH_ENCHANTMENTS)(
    "%s: holds one still frame under reduced motion, moving or not",
    (id) => {
      const art = bodyArt(id);
      for (const moving of [undefined, { x: 1, y: 0 }]) {
        const still = (clock: number): Shapes =>
          bodyShapes(art, onBody(clock, { reducedMotion: true, moving }));
        expect(still(10.5).length).toBeGreaterThan(0);
        expect(still(10.5)).toEqual(still(14.2));
      }
    },
  );

  it.each(EARTH_ENCHANTMENTS)("%s: paints inside its bounds, on a body of any size", (id) => {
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

  it.each(EARTH_ENCHANTMENTS)("%s: never fills a large saturated red or blue", (id) => {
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
    // Magnetic Aura is iron lines alone: it fills nothing at all.
    if (id === "elementalist.magnetic-aura") {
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
      const red = (hue >= 340 || hue <= 15) && saturation > 0.6;
      expect(
        blue || red,
        `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`,
      ).toBe(false);
    }
  });

  it("pulses Kinetic Armor's shell just after a renewal, and not 2 s later", () => {
    const art = bodyArt("elementalist.kinetic-armor");
    const strokes = (clock: number): number =>
      bodyShapes(art, onBody(clock)).filter((shape) => shape.name === "strokePoints").length;
    expect(strokes(10.1)).toBe(strokes(12.1) + 1);
    // A reapplied status starts its own pulse from its new `startedAt`.
    expect(
      bodyShapes(art, onBody(13.1, { startedAt: 13 })).filter(
        (shape) => shape.name === "strokePoints",
      ).length,
    ).toBe(strokes(10.1));
    // Under reduced motion there is no pulse at all.
    expect(
      bodyShapes(art, onBody(10.1, { reducedMotion: true })).filter(
        (shape) => shape.name === "strokePoints",
      ).length,
    ).toBe(strokes(12.1));
  });

  it("trickles more grit off Armor of Earth while its body walks than while it stands", () => {
    const art = bodyArt("elementalist.armor-of-earth");
    const fills = (moving: OnBodyFrame["moving"]): number =>
      [11.1, 11.5, 12.3, 13.8]
        .flatMap((clock) => bodyShapes(art, onBody(clock, { moving })))
        .filter((shape) => shape.name.startsWith("fill")).length;
    expect(fills({ x: 1, y: 0 })).toBeGreaterThan(fills(undefined));
  });

  it("slides Obsidian Flesh's glint round the glass", () => {
    const art = bodyArt("elementalist.obsidian-flesh");
    const glint = (clock: number): string =>
      JSON.stringify(
        bodyShapes(art, onBody(clock)).filter((shape) => shape.name === "strokePoints"),
      );
    expect(glint(11)).not.toBe(glint(12));
  });

  it("puts Magnetic Aura's far loops under the body and its near loops over it", () => {
    const art = bodyArt("elementalist.magnetic-aura");
    const frame = onBody(12);
    expect(seen((painter) => art.paintUnder(painter, frame)).length).toBeGreaterThan(0);
    expect(seen((painter) => art.paintOver(painter, frame)).length).toBeGreaterThan(0);
  });
});

describe("Stone Sheath's burst (#5327)", () => {
  const impact = signatureOf("elementalist.stone-sheath")?.impact;

  function chunks(frame: ImpactFrame): number {
    return seen((painter) => {
      impact?.paintGround(painter, frame);
      impact?.paintAir(painter, frame);
    }).filter((shape) => shape.name === "fillPoints").length;
  }

  it("bursts from the caster and from the ally the sheath went on", () => {
    const caster = hit({ marked: true, damage: 0, at: { x: 200, y: 300 } });
    const ally = hit({ marked: true, damage: 0, at: { x: 260, y: 300 } });
    const one = chunks(strike(0.2, { hits: [caster] }));
    expect(one).toBeGreaterThan(0);
    expect(chunks(strike(0.2, { hits: [caster, ally] }))).toBe(2 * one);
  });

  it("bursts from the caster alone when nobody was marked", () => {
    expect(chunks(strike(0.2, { hits: [] }))).toBeGreaterThan(0);
  });

  it("bursts from the caster's feet, not its hand, when nobody was marked (#5340)", () => {
    const casterFeet = { x: 200, y: 400 };
    // A hand far over the feet, so a burst round it cannot pass for one round them.
    const caster = { x: 200, y: 300 };
    const ys = seen((painter) =>
      impact?.paintGround(painter, strike(0.2, { caster, casterFeet, hits: [] })),
    ).flatMap(({ name, args }) =>
      name.endsWith("Circle") ? [args[1] ?? 0] : args.filter((_, index) => index % 2 === 1),
    );
    expect(ys.length).toBeGreaterThan(0);
    expect(Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - casterFeet.y)).toBeLessThan(20);
  });

  it("strikes the foes near them", () => {
    const caster = hit({ marked: true, damage: 0 });
    const foe = hit({ damage: 1, at: { x: 230, y: 300 } });
    expect(chunks(strike(0.2, { hits: [caster, foe] }))).toBeGreaterThan(
      chunks(strike(0.2, { hits: [caster] })),
    );
  });
});

describe("Earth enchantments' end beats (#5327)", () => {
  function endOf(id: string): NonNullable<OnBodyArt["end"]> {
    const end = bodyArt(id).end;
    if (end === undefined) {
      throw new Error(`${id} has no end beat`);
    }
    return end;
  }

  it.each(EARTH_ENCHANTMENTS)("%s: plays a short end beat from its last frame", (id) => {
    const end = endOf(id);
    expect(end.seconds).toBeGreaterThan(0);
    expect(end.seconds).toBeLessThanOrEqual(0.6);
    for (const t of [0, 0.5]) {
      expect(seen((painter) => end.paint(painter, onBody(12.3), t)).length).toBeGreaterThan(0);
    }
  });

  it.each(EARTH_ENCHANTMENTS)("%s: under reduced motion only fades, it never moves", (id) => {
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

  // Kinetic Armor's shell only fades: nothing drops.
  it.each(EARTH_ENCHANTMENTS.filter((id) => id !== "elementalist.kinetic-armor"))(
    "%s: comes off in pieces when motion is on",
    (id) => {
      const end = endOf(id);
      const shapes = (t: number): string =>
        JSON.stringify(
          seen((painter) => end.paint(painter, onBody(12.3), t)).map(({ args }) => args),
        );
      expect(shapes(0.2)).not.toBe(shapes(0.7));
    },
  );
});
