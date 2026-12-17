import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { HOP_SECONDS, waveReaches, whirlOf } from "./air-areas.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { signatureOf, type ImpactFrame, type ImpactHit } from "./skill-signatures.js";
import { recorder, seen, hit, strike } from "./signatures/test-support.js";

const AIR_AREAS = [
  "elementalist.chain-lightning",
  "elementalist.invoke-lightning",
  "elementalist.arc-lightning",
  "elementalist.ride-the-lightning",
  "elementalist.lightning-touch",
  "elementalist.thunderclap",
  "elementalist.blinding-surge",
  "elementalist.teinais-wind",
  "elementalist.whirlwind",
];

describe("Air Magic's chains and areas (#5291)", () => {
  /** Three foes in a row, struck in this order. */
  const row = [
    hit({ at: { x: 300, y: 300 } }),
    hit({ at: { x: 360, y: 310 } }),
    hit({ at: { x: 420, y: 300 } }),
  ];
  const chest = (body: ImpactHit) => [body.at.x, body.at.y - body.tall * 0.55];

  /** The bolts `id` draws from one body's chest to the next's, as `from` → `to` hit indexes. */
  function hops(id: string, frame: ImpactFrame): string[] {
    const art = signatureOf(id)?.impact;
    const found = new Set<string>();
    for (const shape of seen((painter) => art?.paintAir(painter, frame))) {
      if (shape.name !== "strokePoints") {
        continue;
      }
      const start = shape.args.slice(0, 2);
      const end = shape.args.slice(-2);
      for (const [index, body] of frame.hits.entries()) {
        const before = frame.hits[index - 1];
        if (before !== undefined && equal(start, chest(before)) && equal(end, chest(body))) {
          found.add(`${String(index - 1)}→${String(index)}`);
        }
      }
    }
    return [...found].sort();
  }
  const equal = (a: number[], b: number[]) =>
    a.length === b.length && a.every((value, index) => Math.abs(value - (b[index] ?? NaN)) < 1e-9);

  it("gives each of the nine a look of its own", () => {
    for (const id of AIR_AREAS) {
      expect(getSkill(id)?.id).toBe(id);
      expect(signatureOf(id)?.impact, id).toBeDefined();
    }
    const impacts = AIR_AREAS.map((id) => signatureOf(id)?.impact);
    expect(new Set(impacts).size).toBe(impacts.length);
    expect(signatureOf("elementalist.ride-the-lightning")?.cast).toBeDefined();
  });

  it.each(["elementalist.chain-lightning", "elementalist.invoke-lightning"])(
    "%s: hops body to body in hit order, one hop at a time",
    (id) => {
      expect(hops(id, strike(0.02, { hits: row }))).toEqual([]);
      expect(hops(id, strike(HOP_SECONDS * 1.5, { hits: row }))).toEqual(["0→1"]);
      expect(hops(id, strike(HOP_SECONDS * 2.5, { hits: row }))).toEqual(["0→1", "1→2"]);
    },
  );

  it.each(["elementalist.chain-lightning", "elementalist.invoke-lightning"])(
    "%s: draws every hop at once under reduced motion",
    (id) => {
      expect(hops(id, strike(0, { hits: row, reducedMotion: true }))).toEqual(["0→1", "1→2"]);
    },
  );

  it("draws Invoke Lightning clearly bigger than Chain Lightning", () => {
    const count = (id: string): number =>
      seen((painter) => {
        const frame = strike(0.15, { hits: row });
        signatureOf(id)?.impact?.paintGround(painter, frame);
        signatureOf(id)?.impact?.paintAir(painter, frame);
      }).length;
    expect(count("elementalist.invoke-lightning")).toBeGreaterThan(
      count("elementalist.chain-lightning") * 1.5,
    );
  });

  it("fans Arc Lightning out from its target only when Overcast struck the others", () => {
    const art = signatureOf("elementalist.arc-lightning")?.impact;
    const fan = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.06, { hits }))).filter(
        (shape) =>
          shape.name === "strokePoints" &&
          hits.slice(1).some((body) => equal(shape.args.slice(-2), chest(body))),
      ).length;
    expect(fan(row.slice(0, 1))).toBe(0);
    expect(fan(row)).toBeGreaterThan(0);
  });

  it("brightens Blinding Surge's flare and throws sparks when it struck an attacker", () => {
    const art = signatureOf("elementalist.blinding-surge")?.impact;
    const count = (damage: number): number =>
      seen((painter) => {
        const frame = strike(0.1, {
          hits: [row[0] ?? hit(), hit({ at: { x: 330, y: 310 }, damage })],
        });
        art?.paintGround(painter, frame);
        art?.paintAir(painter, frame);
      }).length;
    expect(count(1)).toBeGreaterThan(count(0) + 10);
  });

  it("holds Blinding Surge's glow still under reduced motion: never a flash", () => {
    const art = signatureOf("elementalist.blinding-surge")?.impact;
    const alphas = (age: number): number[] =>
      seen((painter) => art?.paintAir(painter, strike(age, { reducedMotion: true }))).map(
        (shape) => shape.alpha,
      );
    expect(alphas(0.01)).toEqual(alphas(0.12));
  });

  it("tumbles Whirlwind's knocked-down foes away from the caster", () => {
    const art = signatureOf("elementalist.whirlwind")?.impact;
    const tumbles = (knocked: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.2, { hits: [hit({ knocked })] }))).filter(
        (shape) => shape.name === "lineBetween",
      ).length;
    expect(tumbles(false)).toBe(0);
    expect(tumbles(true)).toBeGreaterThan(0);
  });

  it("reaches as far for Whirlwind's foe due south as for one due east (#5298)", () => {
    const reach = (at: { x: number; y: number }): number | undefined =>
      whirlOf(strike(0.2, { caster: undefined, casterFeet: undefined, hits: [hit({ at })] }))
        ?.radius;
    expect(reach({ x: 300, y: 335 })).toBe(reach({ x: 335, y: 300 }));
    expect(reach({ x: 300, y: 335 })).toBeLessThan(60);
  });

  it("reaches Thunderclap's foe due south as soon as one due east (#5298)", () => {
    const reaches = (at: { x: number; y: number }): number =>
      waveReaches(strike(0.2, { radius: 81, hits: [hit({ at })] }), hit({ at }));
    expect(reaches({ x: 300, y: 350 })).toBeCloseTo(reaches({ x: 350, y: 300 }), 6);
    expect(reaches({ x: 300, y: 350 })).toBeLessThan(0.35);
  });

  it.each(AIR_AREAS)(
    "%s: shakes only if Thunderclap, lightly; its white never grows past a body",
    (id) => {
      const art = signatureOf(id)?.impact;
      if (id === "elementalist.thunderclap") {
        expect(art?.shake?.intensity).toBeLessThanOrEqual(0.002);
      } else {
        expect(art?.shake).toBeUndefined();
      }
      for (const age of [0, 0.03, 0.1, 0.2, 0.4]) {
        for (const reducedMotion of [false, true]) {
          const painter = recorder();
          const frame = strike(age, {
            reducedMotion,
            hits: [hit({ knocked: true }), ...row.slice(1)],
          });
          art?.paintGround(painter, frame);
          art?.paintAir(painter, frame);
          const whites = painter.shapes.filter(
            (shape) => shape.name === "fillCircle" && shape.colour === 0xffffff,
          );
          for (const white of whites) {
            expect(white.args[2], `${id} at ${String(age)} s`).toBeLessThanOrEqual(ACTOR_RADIUS);
          }
        }
      }
    },
  );
});
