import { describe, expect, it } from "vitest";
import { signatureOf } from "./skill-signatures.js";
import { type Shapes, seen, areaArt, area, areaShapes, strike } from "./signatures/test-support.js";

describe("Maelstrom's vortex (#5299)", () => {
  const id = "elementalist.maelstrom";

  it("draws while it lasts, then only its wet sheen, then nothing", () => {
    const art = areaArt(id);
    for (const clock of [10, 10.1, 14.5]) {
      expect(areaShapes(art, area(id, clock)).length, String(clock)).toBeGreaterThan(0);
    }
    const over = area(id, area(id, 0).endsAt + 0.01);
    expect(areaShapes(art, over)).toEqual([]);
    expect(seen((painter) => art.paintAftermath(painter, over, 1)).length).toBeGreaterThan(0);
    expect(seen((painter) => art.paintAftermath(painter, over, 0))).toEqual([]);
  });

  it("throws spray off its arms as a pulse lands, none between pulses", () => {
    const art = areaArt(id);
    const burst = (clock: number): Shapes =>
      seen((painter) => art.paintBurst(painter, area(id, clock)));
    expect(burst(12.05).length).toBeGreaterThan(0);
    expect(burst(12.6)).toEqual([]);
  });

  it("turns its arms, and holds a still spiral under reduced motion", () => {
    const art = areaArt(id);
    const ground = (clock: number, reducedMotion = false): Shapes =>
      seen((painter) => art.paintGround(painter, area(id, clock, { reducedMotion })));
    expect(ground(11)).not.toEqual(ground(11.5));
    expect(ground(11, true)).toEqual(ground(15.5, true));
    expect(
      seen((painter) => art.paintBurst(painter, area(id, 12.05, { reducedMotion: true }))),
    ).toEqual([]);
  });
});

describe("Mirror of Ice's pane (#5340)", () => {
  it("stands on the caster's feet, not at its hand", () => {
    const art = signatureOf("elementalist.mirror-of-ice")?.impact;
    const casterFeet = { x: 200, y: 400 };
    // A hand far over the feet, so a pane standing on it cannot pass for one on them.
    const caster = { x: 200, y: 300 };
    const ys = seen((painter) =>
      art?.paintAir(painter, strike(0.02, { caster, casterFeet, hits: [] })),
    ).flatMap(({ name, args }) => (name === "lineBetween" ? [args[1] ?? 0, args[3] ?? 0] : []));
    expect(ys.length).toBeGreaterThan(0);
    for (const y of ys) {
      expect(y).toBeGreaterThan(casterFeet.y - 35);
      expect(y).toBeLessThanOrEqual(casterFeet.y);
    }
  });
});
