import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { signatureOf, type ImpactHit, type SignaturePainter } from "./skill-signatures.js";
import { alphaRecorder, type Shapes, seen, hit, strike } from "./signatures/test-support.js";

const FIRE_SKILLS = [
  "elementalist.fireball",
  "elementalist.flare",
  "elementalist.lava-arrows",
  "elementalist.meteor",
  "elementalist.immolate",
  "elementalist.searing-flames",
  "elementalist.rodgorts-invocation",
  "elementalist.mind-burn",
  "elementalist.mind-blast",
  "elementalist.glowing-gaze",
  "elementalist.phoenix",
  "elementalist.star-burst",
  // The caster bursts and splash of slice 2 (#5280).
  "elementalist.inferno",
  "elementalist.flame-burst",
  "elementalist.liquid-flame",
];

describe("Fire Magic's signatures (#5279)", () => {
  it("gives each of its strikes and shots a look of its own", () => {
    for (const id of FIRE_SKILLS) {
      expect(getSkill(id)?.id).toBe(id);
      const signature = signatureOf(id);
      expect(signature?.impact ?? signature?.projectile, id).toBeDefined();
    }
    const impacts = FIRE_SKILLS.map((id) => signatureOf(id)?.impact);
    expect(new Set(impacts).size).toBe(impacts.length);
  });

  it("flares Searing Flames white-hot on a foe already burning, bigger than a fresh burn", () => {
    const art = signatureOf("elementalist.searing-flames")?.impact;
    const paint = (struck: ImpactHit) => (painter: SignaturePainter) => {
      art?.paintAir(painter, strike(0.1, { hits: [struck] }));
    };
    const hot = seen(paint(hit({ damage: 1 })));
    const fresh = seen(paint(hit({ damage: 0, burned: true })));
    expect(hot.length).toBeGreaterThan(fresh.length);
  });

  it("doubles Mind Burn's burst on the energy bonus", () => {
    const art = signatureOf("elementalist.mind-burn")?.impact;
    const widest = (struck: ImpactHit): number => {
      const painter = alphaRecorder();
      art?.paintAir(painter, strike(0.1, { hits: [struck] }));
      return Math.max(
        ...painter.shapes.filter((s) => s.name === "fillCircle").map((s) => s.args[2] ?? 0),
      );
    };
    expect(widest(hit({ damage: 2 }))).toBeGreaterThan(widest(hit({ damage: 1 })) * 1.5);
  });

  it("streams Mind Blast's motes back only when the caster gained energy", () => {
    const art = signatureOf("elementalist.mind-blast")?.impact;
    const count = (energy: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.3, { energy }))).length;
    expect(count(true)).toBeGreaterThan(count(false));
  });

  it("drifts Phoenix's golden embers only onto an ally it healed", () => {
    const art = signatureOf("elementalist.phoenix")?.impact;
    const count = (healed: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.35, { hits: [hit({ healed })] }))).length;
    expect(count(false)).toBe(0);
    expect(count(true)).toBeGreaterThan(0);
  });

  it("stands Immolate's pillar under the body, not over it", () => {
    const art = signatureOf("elementalist.immolate")?.impact;
    const triangles = (paint: (painter: SignaturePainter) => void): Shapes =>
      seen(paint).filter((shape) => shape.name === "fillTriangle");
    expect(triangles((painter) => art?.paintAir(painter, strike(0.1)))).toEqual([]);
    const tips = triangles((painter) => art?.paintGround(painter, strike(0.1))).map(
      (shape) => shape.args[5] ?? 0,
    );
    expect(Math.min(...tips)).toBeLessThan(300 - 28);
  });

  it("twists Rodgort's vortex no higher than its top tier, however wide the area", () => {
    const art = signatureOf("elementalist.rodgorts-invocation")?.impact;
    const top = seen((painter) => art?.paintAir(painter, strike(0.3, { radius: 109 })))
      .filter((shape) => shape.name === "fillTriangle")
      .map((shape) => shape.args[5] ?? 0);
    expect(top.length).toBeGreaterThan(0);
    // The top tier: lifted 32, out 12 on a flattened ring, a lick 12 tall.
    expect(Math.min(...top)).toBeGreaterThan(300 - 32 - 12 * 0.45 - 12 - 1);
  });

  it("shakes the camera for Meteor alone", () => {
    for (const id of FIRE_SKILLS) {
      expect(signatureOf(id)?.impact?.shake !== undefined, id).toBe(id === "elementalist.meteor");
    }
  });
});
