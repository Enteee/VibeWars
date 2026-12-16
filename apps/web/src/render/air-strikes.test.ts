import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { BOLT_FADE, BOLT_HOLD, boltStrength, lightningPath } from "./air-strikes.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { signatureOf, type ImpactHit } from "./skill-signatures.js";
import { recorder, seen, hit, strike } from "./signatures/test-support.js";

const AIR_SKILLS = [
  "elementalist.lightning-orb",
  "elementalist.shock-arrow",
  "elementalist.lightning-javelin",
  "elementalist.lightning-bolt",
  "elementalist.lightning-strike",
  "elementalist.lightning-hammer",
  "elementalist.enervating-charge",
  "elementalist.mind-shock",
  "elementalist.blinding-flash",
  "elementalist.gale",
  "elementalist.shock",
  "elementalist.shell-shock",
];

describe("Air Magic's strikes and shots (#5287)", () => {
  it("gives each of its strikes a look of its own, and its four shots theirs", () => {
    for (const id of AIR_SKILLS) {
      expect(getSkill(id)?.id).toBe(id);
      expect(signatureOf(id)?.impact, id).toBeDefined();
    }
    const impacts = AIR_SKILLS.map((id) => signatureOf(id)?.impact);
    expect(new Set(impacts).size).toBe(impacts.length);
    const shots = AIR_SKILLS.filter((id) => getSkill(id)?.projectile !== undefined);
    expect(shots).toHaveLength(4);
    for (const id of shots) {
      expect(signatureOf(id)?.projectile, id).toBeDefined();
    }
    expect(signatureOf("elementalist.shock")?.cast).toBeDefined();
  });

  it("draws the same bolt for the same seed, from its start to its end", () => {
    const from = { x: 10, y: -200 };
    const to = { x: 40, y: 15 };
    const path = lightningPath(9, from, to, 10);
    expect(lightningPath(9, from, to, 10)).toEqual(path);
    expect(lightningPath(10, from, to, 10)).not.toEqual(path);
    expect(path[0]).toEqual(from);
    expect(path.at(-1)).toEqual(to);
    expect(path.length).toBeGreaterThan(3);
  });

  it("strikes whole the frame it lands, then fades to an afterimage", () => {
    expect(boltStrength(0)).toBe(1);
    expect(boltStrength(BOLT_HOLD)).toBe(1);
    expect(boltStrength(BOLT_HOLD + 0.01)).toBeLessThan(1);
    expect(boltStrength(BOLT_HOLD + BOLT_FADE)).toBeCloseTo(0);
  });

  it.each(AIR_SKILLS)("%s: shakes no camera, and its white never grows past a body", (id) => {
    const art = signatureOf(id)?.impact;
    expect(art?.shake).toBeUndefined();
    for (const age of [0, 0.03, 0.1, 0.2, 0.4]) {
      for (const reducedMotion of [false, true]) {
        const painter = recorder();
        const frame = strike(age, { reducedMotion, energy: true, hits: [hit({ knocked: true })] });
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
  });

  it("holds Blinding Flash's glow still under reduced motion: never a flash", () => {
    const art = signatureOf("elementalist.blinding-flash")?.impact;
    const alphas = (age: number): number[] =>
      seen((painter) => art?.paintAir(painter, strike(age, { reducedMotion: true }))).map(
        (shape) => shape.alpha,
      );
    expect(alphas(0.01).length).toBeGreaterThan(0);
    expect(alphas(0.01)).toEqual(alphas(0.12));
    expect(Math.max(...alphas(0.01))).toBeLessThan(0.5);
  });

  it("twins Mind Shock's bolt and rings the ground on the bonus that knocks its foe down", () => {
    const art = signatureOf("elementalist.mind-shock")?.impact;
    const count = (knocked: boolean): number =>
      seen((painter) => {
        const frame = strike(0.1, { hits: [hit({ knocked })] });
        art?.paintGround(painter, frame);
        art?.paintAir(painter, frame);
      }).length;
    expect(count(true)).toBeGreaterThan(count(false) + 10);
  });

  it("jumps Shell Shock's bolts to the foes beside it only when Overcast struck them", () => {
    const art = signatureOf("elementalist.shell-shock")?.impact;
    const strokes = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.05, { hits }))).filter(
        (shape) => shape.name === "strokePoints",
      ).length;
    const target = hit();
    const beside = [hit({ at: { x: 330, y: 300 } }), hit({ at: { x: 280, y: 320 } })];
    expect(strokes([target, ...beside])).toBeGreaterThan(strokes([target]) * 2);
  });

  it("sends Shock Arrow's mote back only when the caster gained energy", () => {
    const art = signatureOf("elementalist.shock-arrow")?.impact;
    const count = (energy: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.2, { energy }))).length;
    expect(count(true)).toBe(count(false) + 2);
  });

  it("sweeps Gale's gusts in from the caster's side", () => {
    const art = signatureOf("elementalist.gale")?.impact;
    const firstX = (caster: { x: number; y: number }): number => {
      const [first] = seen((painter) => art?.paintAir(painter, strike(0.05, { caster }))).filter(
        (shape) => shape.name === "strokePoints",
      );
      return first?.args[0] ?? 0;
    };
    expect(firstX({ x: 100, y: 300 })).toBeLessThan(300);
    expect(firstX({ x: 500, y: 300 })).toBeGreaterThan(300);
  });
});
