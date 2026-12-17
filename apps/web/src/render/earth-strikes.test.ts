import { SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { SATURATED_BLUE } from "./water-strikes.js";
import {
  onBodyOf,
  ownStatusesOf,
  signatureOf,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyFrame,
} from "./skill-signatures.js";
import {
  type Shapes,
  seen,
  hit,
  strike,
  shot,
  statusOf,
  bodyArt,
  onBody,
  bodyShapes,
  hueOf,
  fillRecorder,
} from "./signatures/test-support.js";

const EARTH_SKILLS = [
  "elementalist.ebon-hawk",
  "elementalist.stoning",
  "elementalist.glowstone",
  "elementalist.stone-daggers",
  "elementalist.obsidian-flame",
  "elementalist.teinais-crystals",
  "elementalist.magnetic-surge",
  "elementalist.ash-blast",
  "elementalist.earthen-shackles",
];

const EARTH_BODY = [
  "elementalist.magnetic-surge",
  "elementalist.ash-blast",
  "elementalist.earthen-shackles",
] as const;

describe("Earth Magic's strikes and shots (#5310)", () => {
  it("gives each of its strikes and shots a look of its own, its four shots a flight", () => {
    const impacts = EARTH_SKILLS.map((id) => signatureOf(id)?.impact);
    expect(impacts.every((impact) => impact !== undefined)).toBe(true);
    expect(new Set(impacts).size).toBe(impacts.length);
    for (const id of ["ebon-hawk", "stoning", "glowstone", "stone-daggers"]) {
      expect(signatureOf(`elementalist.${id}`)?.projectile, id).toBeDefined();
    }
  });

  it.each(EARTH_SKILLS)("%s: never fills a large saturated red or blue", (id) => {
    const signature = signatureOf(id);
    const painter = fillRecorder();
    const variants: Partial<ImpactFrame>[] = [
      {},
      { energy: true },
      { hits: [hit({ burned: true, knocked: true }), hit({ at: { x: 330, y: 310 } })] },
      { hits: [hit({ marked: true })] },
    ];
    for (const variant of variants) {
      for (const age of [0, 0.05, 0.15, 0.3, 0.5]) {
        for (const reducedMotion of [false, true]) {
          const frame = strike(age, { ...variant, reducedMotion });
          signature?.impact?.paintGround(painter, frame);
          signature?.impact?.paintAir(painter, frame);
        }
      }
    }
    for (const clock of [3, 3.1, 3.37]) {
      signature?.projectile?.paintGround(painter, shot(clock));
      signature?.projectile?.paintAir(painter, shot(clock));
    }
    for (const clock of [10, 12, 15.9]) {
      signature?.onBody?.paintUnder(painter, onBody(clock, { moving: { x: 1, y: 0 } }));
      signature?.onBody?.paintOver(painter, onBody(clock));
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
  });

  it("cracks a wider ground and rings the dust out under a foe Stoning knocked down", () => {
    const art = signatureOf("elementalist.stoning")?.impact;
    const ground = (knocked: boolean): number =>
      seen((painter) => art?.paintGround(painter, strike(0.2, { hits: [hit({ knocked })] })))
        .length;
    expect(ground(true)).toBeGreaterThan(ground(false));
  });

  it("arcs Stoning's boulder over its shadow, highest mid-flight", () => {
    const art = signatureOf("elementalist.stoning")?.projectile;
    const top = (t: number): number =>
      Math.min(
        ...seen((painter) => art?.paintAir(painter, shot(3, { t }))).flatMap((shape) =>
          shape.args.filter((_, index) => index % 2 === 1),
        ),
      );
    expect(top(0.5)).toBeLessThan(top(0.05) - 8);
  });

  it("sends Glowstone's amber mote home only when the caster gained energy", () => {
    const art = signatureOf("elementalist.glowstone")?.impact;
    const count = (energy: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.3, { energy }))).length;
    expect(count(true)).toBeGreaterThan(count(false));
  });

  it("juts Teinai's Crystals round the target's feet, and one more under each foe it splashed", () => {
    const art = signatureOf("elementalist.teinais-crystals")?.impact;
    const juts = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.15, { hits }))).filter(
        (shape) => shape.name === "fillTriangle",
      ).length;
    const splashed = [hit(), hit({ at: { x: 330, y: 300 } }), hit({ at: { x: 280, y: 320 } })];
    // Each crystal is two facets.
    expect(juts(splashed)).toBe(juts([hit()]) + 4);
  });

  it("blasts more ash off a burning foe, or one it hexed", () => {
    const art = signatureOf("elementalist.ash-blast")?.impact;
    const ash = (struck: ImpactHit): number =>
      seen((painter) => art?.paintAir(painter, strike(0.15, { hits: [struck] }))).length;
    expect(ash(hit({ burned: true }))).toBeGreaterThan(ash(hit()));
    expect(ash(hit({ marked: true }))).toBe(ash(hit({ burned: true })));
  });

  it("draws Magnetic Surge's filings in, then scatters them", () => {
    const art = signatureOf("elementalist.magnetic-surge")?.impact;
    const spread = (age: number): number => {
      const xs = seen((painter) => art?.paintAir(painter, strike(age)))
        .filter((shape) => shape.name === "lineBetween")
        .flatMap((shape) => [shape.args[0] ?? 0, shape.args[2] ?? 0]);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(spread(0.28)).toBeLessThan(spread(0.02));
    expect(spread(0.5)).toBeGreaterThan(spread(0.28));
  });

  it("cracks Earthen Shackles' manacles as the hex runs out, and shows them cracked when still", () => {
    const art = bodyArt("elementalist.earthen-shackles");
    const cracks = (frame: OnBodyFrame): number =>
      bodyShapes(art, frame).filter((shape) => shape.name === "strokePoints").length;
    expect(cracks(onBody(15.8))).toBeGreaterThan(cracks(onBody(10.1)));
    expect(cracks(onBody(10.1, { reducedMotion: true }))).toBe(cracks(onBody(15.99)));
  });

  it("drags dust behind Earthen Shackles' feet only while the body walks", () => {
    const art = bodyArt("elementalist.earthen-shackles");
    const under = (moving: OnBodyFrame["moving"]): number =>
      seen((painter) => art.paintUnder(painter, onBody(12.1, { moving }))).length;
    expect(under(undefined)).toBe(0);
    expect(under({ x: 1, y: 0 })).toBeGreaterThan(0);
  });

  it("crumbles Earthen Shackles' manacles into falling chunks when the hex ends", () => {
    const end = bodyArt("elementalist.earthen-shackles").end;
    if (end === undefined) {
      throw new Error("Earthen Shackles has no end beat");
    }
    expect(end.seconds).toBeGreaterThan(0);
    expect(end.seconds).toBeLessThanOrEqual(0.6);
    const shapes = (frame: OnBodyFrame, t: number): string =>
      JSON.stringify(seen((painter) => end.paint(painter, frame, t)).map(({ args }) => args));
    expect(shapes(onBody(12.3), 0.2)).not.toBe(shapes(onBody(12.3), 0.5));
    // Under reduced motion the cracked manacles only fade.
    const still = onBody(12.3, { reducedMotion: true });
    const alpha = (t: number): number =>
      Math.max(...seen((painter) => end.paint(painter, still, t)).map((shape) => shape.alpha));
    expect(shapes(still, 0.2)).toBe(shapes(still, 0.7));
    expect(alpha(0.7)).toBeLessThan(alpha(0.2));
  });
});

describe("Earth Magic's statuses on the body (#5310)", () => {
  it("wears each status on the body of the one skill that applies it", () => {
    for (const id of EARTH_BODY) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it.each(EARTH_BODY)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
  });

  it.each(EARTH_BODY)("%s: holds one still frame under reduced motion, moving or not", (id) => {
    const art = bodyArt(id);
    for (const moving of [undefined, { x: 1, y: 0 }]) {
      const still = (clock: number): Shapes =>
        bodyShapes(art, onBody(clock, { reducedMotion: true, moving }));
      expect(still(10.5).length).toBeGreaterThan(0);
      expect(still(10.5)).toEqual(still(14.2));
    }
  });

  it.each(EARTH_BODY)("%s: paints inside its bounds, on a body of any size", (id) => {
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
});
