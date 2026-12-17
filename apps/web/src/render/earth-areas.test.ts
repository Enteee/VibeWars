import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { sandLeft, SHOCK_RINGS } from "./earth-areas.js";
import { FORM_SCALE } from "./arena-snapshot.js";
import { SATURATED_BLUE } from "./water-strikes.js";
import { onBodyOf, pulseTimes, signatureOf, type ImpactHit } from "./skill-signatures.js";
import {
  meteorArt,
  type Shapes,
  seen,
  hit,
  strike,
  areaArt,
  area,
  areaShapes,
  statusOf,
  bodyArt,
  onBody,
  bodyShapes,
  hueOf,
  fillRecorder,
} from "./signatures/test-support.js";

/** The strikes among Earth Magic's areas (#5318). */
const EARTH_STRIKE_AREAS = [
  "elementalist.earthquake",
  "elementalist.dragons-stomp",
  "elementalist.aftershock",
  "elementalist.shockwave",
  "elementalist.crystal-wave",
  "elementalist.grasping-earth",
] as const;

const EARTH_AREAS = [
  "elementalist.unsteady-ground",
  "elementalist.eruption",
  "elementalist.churning-earth",
  "elementalist.sandstorm",
] as const;

describe("Earth Magic's areas (#5318)", () => {
  it("gives each of the ten a look of its own, and a pulse area only to a pulsing skill", () => {
    const arts = EARTH_AREAS.map(areaArt);
    const impacts = EARTH_STRIKE_AREAS.map((id) => signatureOf(id)?.impact);
    expect(impacts.every((impact) => impact !== undefined)).toBe(true);
    expect(new Set([...arts, ...impacts]).size).toBe(10);
    for (const id of EARTH_AREAS) {
      const skill = getSkill(id);
      expect(skill === undefined ? [] : pulseTimes(skill, 0), id).not.toEqual([]);
    }
  });

  it.each(EARTH_AREAS)("%s: draws while it lasts, then only its aftermath, then nothing", (id) => {
    const art = areaArt(id);
    for (const clock of [10, 10.4, 11.6, area(id, 0).endsAt - 0.5]) {
      expect(areaShapes(art, area(id, clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(
        0,
      );
    }
    const over = area(id, area(id, 0).endsAt + 0.01);
    expect(areaShapes(art, over)).toEqual([]);
    expect(seen((painter) => art.paintAftermath(painter, over, 1)).length).toBeGreaterThan(0);
    expect(seen((painter) => art.paintAftermath(painter, over, 0))).toEqual([]);
  });

  it.each(EARTH_AREAS)("%s: holds one still frame under reduced motion", (id) => {
    const art = areaArt(id);
    const still = (clock: number): Shapes =>
      areaShapes(art, area(id, clock, { reducedMotion: true }));
    expect(still(10.2).length).toBeGreaterThan(0);
    expect(still(10.2)).toEqual(still(12.7));
    const over = area(id, 30, { reducedMotion: true });
    expect(seen((painter) => art.paintAftermath(painter, { ...over, clock: 30 }, 0.5))).toEqual(
      seen((painter) => art.paintAftermath(painter, { ...over, clock: 30.3 }, 0.5)),
    );
  });

  it.each(EARTH_AREAS)("%s: moves when motion is on, and never shakes the camera", (id) => {
    const art = areaArt(id);
    expect(areaShapes(art, area(id, 11.2))).not.toEqual(areaShapes(art, area(id, 11.7)));
    expect(art.shake.intensity).toBe(0);
  });

  it("jolts the camera for Earthquake and Dragon's Stomp alone, and lightly", () => {
    for (const id of EARTH_STRIKE_AREAS) {
      const shake = signatureOf(id)?.impact?.shake?.intensity ?? 0;
      const heaves = id === "elementalist.earthquake" || id === "elementalist.dragons-stomp";
      expect(shake > 0, id).toBe(heaves);
      expect(shake).toBeLessThan(meteorArt().shake.intensity);
    }
  });

  it.each(EARTH_STRIKE_AREAS)("%s: holds one still frame under reduced motion", (id) => {
    const art = signatureOf(id)?.impact;
    const still = (age: number): Shapes =>
      seen((painter) =>
        art?.paintGround(painter, strike(age, { reducedMotion: true, radius: 81 })),
      );
    expect(still(0.05).length).toBeGreaterThan(0);
    expect(still(0.05)).toEqual(still(0.5));
  });

  it.each([...EARTH_AREAS, ...EARTH_STRIKE_AREAS])(
    "%s: never fills a large saturated red or blue",
    (id) => {
      const signature = signatureOf(id);
      const painter = fillRecorder();
      for (const reducedMotion of [false, true]) {
        for (const clock of [10, 10.1, 11.3, 14.9, 19.5]) {
          const at = area(id, clock, { reducedMotion, radius: 109 });
          signature?.groundPulse?.paintGround(painter, at);
          signature?.groundPulse?.paintBurst(painter, at);
          signature?.groundPulse?.paintAir(painter, at);
          signature?.groundPulse?.paintAftermath(painter, at, 1);
        }
        for (const age of [0, 0.1, 0.25, 0.5, 1.2]) {
          const frame = strike(age, {
            reducedMotion,
            radius: 81,
            hits: [hit({ knocked: true, damage: 2 }), hit({ at: { x: 240, y: 280 } })],
          });
          signature?.impact?.paintGround(painter, frame);
          signature?.impact?.paintAir(painter, frame);
        }
      }
      expect(painter.fills.length).toBeGreaterThan(0);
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
    },
  );

  it("bursts Shockwave's three rings round the caster, outer first, at their own radii", () => {
    const art = signatureOf("elementalist.shockwave")?.impact;
    const caster = { x: 200, y: 260 };
    // Half the width of every ring it strokes, rounded: a ring's radius.
    const radii = (age: number, reducedMotion = false): number[] => {
      const shapes = seen((painter) =>
        art?.paintGround(painter, strike(age, { caster, reducedMotion, radius: 14 })),
      ).filter((shape) => shape.name === "strokePoints");
      const xs = shapes.map((shape) => shape.args.filter((_, index) => index % 2 === 0));
      return [...new Set(xs.map((x) => Math.round((Math.max(...x) - Math.min(...x)) / 2)))];
    };
    // Each ring wobbles a px or two off its radius.
    const near = (found: number[]): void => {
      expect(found).toHaveLength(SHOCK_RINGS.length);
      for (const radius of SHOCK_RINGS) {
        expect(
          found.some((ring) => Math.abs(ring - radius) <= 2),
          String(radius),
        ).toBe(true);
      }
    };
    near(radii(0.55));
    near(radii(0.05, true));
    expect(radii(0.05)).toHaveLength(1);
  });

  it("thins Sandstorm out in its last second", () => {
    const id = "elementalist.sandstorm";
    const art = areaArt(id);
    const end = area(id, 0).endsAt;
    expect(areaShapes(art, area(id, end - 0.5)).length).toBeLessThan(
      areaShapes(art, area(id, 15)).length,
    );
    expect(sandLeft(area(id, end - 0.5), end - 0.5)).toBeLessThan(1);
  });

  it("jolts Aftershock again under a foe struck for being down, once the ripple reaches it", () => {
    const art = signatureOf("elementalist.aftershock")?.impact;
    const casterFeet = { x: 300, y: 300 };
    const air = (damage: number, age: number): number =>
      seen((painter) =>
        art?.paintAir(
          painter,
          strike(age, { casterFeet, radius: 81, hits: [hit({ damage, at: { x: 340, y: 300 } })] }),
        ),
      ).length;
    expect(air(1, 0.3)).toBe(0);
    expect(air(2, 0.3)).toBeGreaterThan(0);
    expect(air(2, 0.01)).toBe(0);
  });

  it("kicks Earthquake's dust up under a foe it knocks down", () => {
    const art = signatureOf("elementalist.earthquake")?.impact;
    const ground = (knocked: boolean): number =>
      seen((painter) => art?.paintGround(painter, strike(0.2, { hits: [hit({ knocked })] })))
        .length;
    expect(ground(true)).toBeGreaterThan(ground(false));
  });

  it("flies Crystal Wave's shards off every foe it cleanses", () => {
    const art = signatureOf("elementalist.crystal-wave")?.impact;
    const count = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.3, { hits }))).length;
    expect(count([hit(), hit({ at: { x: 330, y: 320 } })])).toBeGreaterThan(count([hit()]));
  });

  it.each([
    "elementalist.shockwave",
    "elementalist.aftershock",
    "elementalist.crystal-wave",
    "elementalist.grasping-earth",
  ])("rings %s on the ground at the caster's feet, not round its hand (#5340)", (id) => {
    const art = signatureOf(id)?.impact;
    const casterFeet = { x: 200, y: 400 };
    // A hand far over the feet, so a ring round it cannot pass for one round them.
    const caster = { x: 200, y: 300 };
    const ys = seen((painter) =>
      art?.paintGround(painter, strike(0.3, { caster, casterFeet, radius: 81, hits: [] })),
    ).flatMap(({ name, args }) =>
      name === "lineBetween"
        ? [args[1] ?? 0, args[3] ?? 0]
        : name.endsWith("Circle")
          ? [args[1] ?? 0]
          : args.filter((_, index) => index % 2 === 1),
    );
    expect(ys.length).toBeGreaterThan(0);
    expect(Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - casterFeet.y)).toBeLessThan(10);
  });
});

describe("Grasping Earth's clods on the body (#5318)", () => {
  const id = "elementalist.grasping-earth";

  it("wears its hex on the body of Grasping Earth alone", () => {
    const status = statusOf(id);
    expect(onBodyOf(status)?.skillId).toBe(id);
  });

  it("draws while it holds, nothing once it ends", () => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, String(clock)).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
  });

  it("drops a clump while it walks, and holds its clods still under reduced motion", () => {
    const art = bodyArt(id);
    const moving = { x: 1, y: 0 };
    expect(bodyShapes(art, onBody(11, { moving })).length).toBeGreaterThan(
      bodyShapes(art, onBody(11)).length,
    );
    const still = (clock: number): Shapes =>
      bodyShapes(art, onBody(clock, { reducedMotion: true, moving }));
    expect(still(10.5)).toEqual(still(14.2));
  });

  it("crumbles its clods when the hex ends, only fading under reduced motion", () => {
    const end = bodyArt(id).end;
    expect(end?.seconds).toBeLessThanOrEqual(0.6);
    const shapes = (t: number, reducedMotion: boolean): Shapes =>
      seen((painter) => end?.paint(painter, onBody(16, { reducedMotion }), t));
    expect(shapes(0.2, false)).not.toEqual(shapes(0.6, false));
    const still = (t: number): string =>
      JSON.stringify(shapes(t, true).map(({ name, args }) => ({ name, args })));
    expect(still(0.2)).toBe(still(0.7));
  });

  it("paints inside its bounds, on a body of any size", () => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      const tall = 3 * radius;
      const box = art.bounds(200, 300, tall, radius);
      for (const clock of [10, 10.2, 12.5, 15.5]) {
        for (const moving of [undefined, { x: 1, y: 0 }]) {
          for (const shape of bodyShapes(art, onBody(clock, { radius, tall, moving }))) {
            const [cx = 0, cy = 0, round = 0] = shape.args;
            const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
            const xs = circle
              ? [cx - round, cx + round]
              : shape.args.filter((_, index) => index % 2 === 0);
            const ys = circle
              ? [cy - round, cy + round]
              : shape.args.filter((_, index) => index % 2 === 1);
            expect(Math.min(...xs)).toBeGreaterThanOrEqual(box.left);
            expect(Math.max(...xs)).toBeLessThanOrEqual(box.right);
            expect(Math.min(...ys)).toBeGreaterThanOrEqual(box.top);
            expect(Math.max(...ys)).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });
});
