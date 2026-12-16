import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { SATURATED_BLUE } from "./water-strikes.js";
import {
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
  bodyArt,
  onBody,
  bodyShapes,
  hueOf,
  fillRecorder,
} from "./signatures/test-support.js";

const WATER_SKILLS = [
  "elementalist.shard-storm",
  "elementalist.water-trident",
  "elementalist.ice-spear",
  "elementalist.ice-spikes",
  "elementalist.shatterstone",
  "elementalist.mind-freeze",
  "elementalist.steam",
  "elementalist.icy-prism",
  "elementalist.glowing-ice",
  "elementalist.vapor-blade",
  "elementalist.freezing-gust",
  "elementalist.slippery-ground",
  "elementalist.deep-freeze",
  "elementalist.frozen-burst",
  "elementalist.mirror-of-ice",
  "elementalist.rust",
];

describe("Water Magic's strikes and shots (#5296)", () => {
  it("gives each of its strikes and shots a look of its own", () => {
    for (const id of WATER_SKILLS) {
      expect(getSkill(id)?.id).toBe(id);
      const signature = signatureOf(id);
      expect(signature?.impact ?? signature?.projectile, id).toBeDefined();
    }
    const impacts = WATER_SKILLS.map((id) => signatureOf(id)?.impact);
    expect(new Set(impacts).size).toBe(impacts.length);
    for (const id of ["shard-storm", "water-trident", "ice-spear"]) {
      expect(signatureOf(`elementalist.${id}`)?.projectile, id).toBeDefined();
    }
  });

  it.each(WATER_SKILLS)("%s: never fills a large saturated blue", (id) => {
    const signature = signatureOf(id);
    const painter = fillRecorder();
    const variants: Partial<ImpactFrame>[] = [
      {},
      { energy: true },
      { hits: [hit({ damage: 2, burned: true, knocked: true }), hit({ at: { x: 330, y: 310 } })] },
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
      signature?.onBody?.paintUnder(painter, onBody(clock));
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
      expect(blue, `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`).toBe(
        false,
      );
    }
  });

  it("knows a saturated blue when it sees one", () => {
    const { hue, saturation } = hueOf(0x2a6aff);
    expect(hue).toBeGreaterThanOrEqual(SATURATED_BLUE.fromHue);
    expect(hue).toBeLessThanOrEqual(SATURATED_BLUE.toHue);
    expect(saturation).toBeGreaterThan(SATURATED_BLUE.saturation);
  });

  it("encases Shatterstone's foe as the hex goes on, and bursts into shards as it ends", () => {
    const art = signatureOf("elementalist.shatterstone")?.impact;
    const air = (frame: ImpactFrame): Shapes => seen((painter) => art?.paintAir(painter, frame));
    const goesOn = air(strike(0.1, { hits: [hit({ marked: true })] }));
    const bursts = air(strike(0.1, { hits: [hit(), hit({ at: { x: 330, y: 310 } })] }));
    // The block is drawn as a faceted shape; the burst is all shards.
    expect(goesOn.some((shape) => shape.name === "fillPoints")).toBe(true);
    expect(bursts.some((shape) => shape.name === "fillPoints")).toBe(false);
    const shards = (shapes: Shapes): number =>
      shapes.filter((shape) => shape.name === "fillTriangle").length;
    expect(shards(bursts)).toBeGreaterThan(shards(goesOn) * 2);
  });

  it("cracks Shatterstone's block more as its end nears, and shows it fully cracked when still", () => {
    const art = bodyArt("elementalist.shatterstone");
    const cracks = (frame: OnBodyFrame): number =>
      bodyShapes(art, frame).filter((shape) => shape.name === "strokePoints").length;
    expect(cracks(onBody(15.8))).toBeGreaterThan(cracks(onBody(10.1)) + 4);
    expect(cracks(onBody(10.1, { reducedMotion: true }))).toBe(cracks(onBody(15.99)));
  });

  it("crowns Mind Freeze's foe only on the bonus", () => {
    const art = signatureOf("elementalist.mind-freeze")?.impact;
    const count = (damage: number): number =>
      seen((painter) => art?.paintAir(painter, strike(0.1, { hits: [hit({ damage })] }))).length;
    expect(count(2)).toBeGreaterThan(count(1));
  });

  it("bursts Steam's cloud only off a burning foe", () => {
    const art = signatureOf("elementalist.steam")?.impact;
    const clouds = (struck: ImpactHit): number =>
      seen((painter) => art?.paintAir(painter, strike(0.2, { hits: [struck] }))).length;
    expect(clouds(hit({ burned: true }))).toBeGreaterThan(clouds(hit()));
    expect(clouds(hit({ damage: 2 }))).toBeGreaterThan(clouds(hit()));
  });

  it("refracts Icy Prism's beam to each splashed foe", () => {
    const art = signatureOf("elementalist.icy-prism")?.impact;
    const beams = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.2, { hits }))).filter(
        (shape) => shape.name === "lineBetween",
      ).length;
    const splashed = [hit(), hit({ at: { x: 330, y: 300 } }), hit({ at: { x: 280, y: 320 } })];
    expect(beams(splashed)).toBe(beams([hit()]) + 4);
  });

  it("sends Glowing Ice's mote home only when the caster gained energy", () => {
    const art = signatureOf("elementalist.glowing-ice")?.impact;
    const count = (energy: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.3, { energy }))).length;
    expect(count(true)).toBeGreaterThan(count(false));
  });

  it("topples a knocked foe under Water Trident's crest, and splashes no more than three", () => {
    const art = signatureOf("elementalist.water-trident")?.impact;
    const strokes = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.2, { hits }))).filter(
        (shape) => shape.name === "strokePoints",
      ).length;
    expect(strokes([hit({ knocked: true })])).toBeGreaterThan(strokes([hit()]));
    const drops = (count: number): number =>
      seen((painter) =>
        art?.paintAir(painter, strike(0.2, { hits: Array.from({ length: count }, () => hit()) })),
      ).length;
    expect(drops(4)).toBe(drops(3));
  });

  it("slips only a knocked foe on Slippery Ground's sheen", () => {
    const art = signatureOf("elementalist.slippery-ground")?.impact;
    const air = (knocked: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.3, { hits: [hit({ knocked })] }))).length;
    expect(air(false)).toBe(0);
    expect(air(true)).toBeGreaterThan(0);
  });
});
