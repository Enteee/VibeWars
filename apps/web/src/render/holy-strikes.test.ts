import { describe, expect, it } from "vitest";
import { headOf } from "./air-strikes.js";
import { HOLY_CORE } from "./holy-strikes.js";
import { isSpellShot, SKILL_SPRITE } from "./projectiles.js";
import { signatureOf, type ImpactFrame, type SignaturePainter } from "./skill-signatures.js";
import { SATURATED_BLUE } from "./water-strikes.js";
import {
  seen,
  hit,
  strike,
  shot,
  recorder,
  hueOf,
  fillRecorder,
} from "./signatures/test-support.js";

const HOLY_STRIKES = [
  "monk.smite",
  "monk.banish",
  "monk.spear-of-light",
  "monk.word-of-censure",
  "monk.bane-signet",
  "monk.castigation-signet",
  "monk.signet-of-judgment",
  "monk.holy-strike",
  "monk.stonesoul-strike",
] as const;

function impactOf(id: string): NonNullable<ReturnType<typeof signatureOf>>["impact"] {
  return signatureOf(id)?.impact;
}

/** The colours of every line `paint` strokes. */
function lineColours(paint: (painter: SignaturePainter) => void): number[] {
  const colours: number[] = [];
  let colour = 0;
  const painter = recorder();
  paint({
    ...painter,
    lineStyle: (_width: number, at: number) => {
      colour = at;
    },
    lineBetween: () => {
      colours.push(colour);
    },
  });
  return colours;
}

describe("Smiting Prayers' strikes and shot (#5331)", () => {
  it("gives each of the nine a look of its own, and Spear of Light a flight with no sprite", () => {
    const impacts = HOLY_STRIKES.map(impactOf);
    expect(impacts.every((impact) => impact !== undefined)).toBe(true);
    expect(new Set(impacts).size).toBe(impacts.length);
    expect(signatureOf("monk.spear-of-light")?.projectile).toBeDefined();
    expect(SKILL_SPRITE["monk.spear-of-light"]).toBeUndefined();
    expect(isSpellShot("monk.spear-of-light")).toBe(true);
  });

  it.each(HOLY_STRIKES)("%s: never fills a large saturated red or blue", (id) => {
    const signature = signatureOf(id);
    const painter = fillRecorder();
    const variants: Partial<ImpactFrame>[] = [
      {},
      { energy: true },
      { hits: [hit({ damage: 2, knocked: true }), hit({ at: { x: 330, y: 310 } })] },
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

  it.each(HOLY_STRIKES)(
    "%s: lays nothing round the caster's feet: judgement lands on the foe",
    (id) => {
      // The caster stands far left of the foe at 300, so nothing of theirs lies west of 200.
      const casterFeet = { x: 100, y: 300 };
      const caster = { x: 100, y: 285 };
      const xs = [0.05, 0.2, 0.4].flatMap((age) =>
        seen((painter) =>
          impactOf(id)?.paintGround(
            painter,
            strike(age, { caster, casterFeet, hits: [hit({ damage: 2, knocked: true })] }),
          ),
        ).flatMap(({ name, args }) =>
          name.endsWith("Circle") ? [args[0] ?? 0] : args.filter((_, index) => index % 2 === 0),
        ),
      );
      expect(xs.every((x) => x > 200)).toBe(true);
    },
  );

  it("drops a second, thinner ray on Smite's bonus: a double strike", () => {
    const art = impactOf("monk.smite");
    const cores = (damage: number): number => {
      const painter = recorder();
      art?.paintAir(painter, strike(0.12, { hits: [hit({ damage })] }));
      return painter.shapes.filter(
        ({ name, colour }) => name === "fillPoints" && colour === HOLY_CORE,
      ).length;
    };
    expect(cores(1)).toBeGreaterThan(0);
    expect(cores(2)).toBe(2 * cores(1));
  });

  it("drives Banish's ring out twice as wide from a summoned foe", () => {
    const art = impactOf("monk.banish");
    const widest = (damage: number): number =>
      Math.max(
        ...seen((painter) => art?.paintAir(painter, strike(0.2, { hits: [hit({ damage })] })))
          .filter(({ name }) => name === "strokeCircle")
          .map(({ args }) => args[2] ?? 0),
      );
    expect(widest(2)).toBeCloseTo(2 * widest(1));
  });

  it("stamps Word of Censure's bar over the head, after the shaft lands, until the cap", () => {
    const art = impactOf("monk.word-of-censure");
    const target = hit();
    const overHead = (age: number): number =>
      seen((painter) => art?.paintAir(painter, strike(age, { hits: [target] }))).filter(
        ({ name, args }) => name === "lineBetween" && (args[1] ?? 0) < headOf(target).y,
      ).length;
    expect(overHead(0.05)).toBe(0);
    expect(overHead(0.3)).toBeGreaterThan(0);
    expect(overHead(0.55)).toBeGreaterThan(0);
  });

  it("swings Bane Signet's ring wider and pins the body on a knockdown", () => {
    const art = impactOf("monk.bane-signet");
    const air = (knocked: boolean) =>
      seen((painter) => art?.paintAir(painter, strike(0.2, { hits: [hit({ knocked })] })));
    const widest = (knocked: boolean): number =>
      Math.max(
        ...air(knocked)
          .filter(({ name }) => name === "strokeCircle")
          .map(({ args }) => args[2] ?? 0),
      );
    expect(widest(true)).toBeGreaterThan(widest(false));
    expect(air(true).filter(({ name }) => name === "fillCircle").length).toBeGreaterThan(
      air(false).filter(({ name }) => name === "fillCircle").length,
    );
  });

  it("flies Castigation Signet's motes to the caster only when it gained energy", () => {
    const art = impactOf("monk.castigation-signet");
    const motes = (energy: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.3, { energy }))).filter(
        ({ name }) => name === "fillCircle",
      ).length;
    expect(motes(false)).toBe(0);
    expect(motes(true)).toBeGreaterThan(0);
  });

  it("rings Signet of Judgment out to the adjacent reach, and rays down on every other foe", () => {
    const art = impactOf("monk.signet-of-judgment");
    const cores = (count: number): number => {
      const painter = recorder();
      const hits = Array.from({ length: count }, (_, index) =>
        hit({ at: { x: 300 + 30 * index, y: 300 } }),
      );
      art?.paintAir(painter, strike(0.1, { hits }));
      return painter.shapes.filter(
        ({ name, colour }) => name === "fillPoints" && colour === HOLY_CORE,
      ).length;
    };
    expect(cores(3)).toBe(3 * cores(1));
  });

  it("tints Stonesoul Strike's burst jade, Holy Strike's gold, on the same shape", () => {
    const paint = (id: string) => (painter: SignaturePainter) =>
      impactOf(id)?.paintAir(painter, strike(0.05));
    const holy = lineColours(paint("monk.holy-strike"));
    const stonesoul = lineColours(paint("monk.stonesoul-strike"));
    expect(holy.length).toBe(stonesoul.length);
    expect(holy).not.toEqual(stonesoul);
    expect(seen(paint("monk.holy-strike"))).toEqual(seen(paint("monk.stonesoul-strike")));
  });
});
