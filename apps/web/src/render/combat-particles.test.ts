import { vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import {
  COMBAT_PARTICLE_CAP,
  CombatParticles,
  PARTICLE_LOOK,
  type Emission,
  type ParticleView,
} from "./combat-particles.js";

const HIT: Emission = {
  kind: "spark",
  at: vec2(100, 200),
  radius: 16,
  lift: 0,
  layer: 0,
  colour: 0xff7b72,
  count: 8,
  seed: 7,
};

function live(pool: CombatParticles): ParticleView[] {
  const seen: ParticleView[] = [];
  pool.forEachLive((particle) => seen.push({ ...particle }));
  return seen;
}

describe("combat particles (#4659)", () => {
  it("never holds more than the cap, reusing the oldest", () => {
    const pool = new CombatParticles();
    for (let k = 0; k < COMBAT_PARTICLE_CAP; k += 1) {
      pool.emit({ ...HIT, count: 1, colour: 1, seed: k });
    }
    expect(pool.count).toBe(COMBAT_PARTICLE_CAP);
    pool.emit({ ...HIT, count: 1, colour: 2, seed: 999 });
    expect(pool.count).toBe(COMBAT_PARTICLE_CAP);
    // The first one thrown is gone, the newest is there.
    const colours = live(pool).map((particle) => particle.colour);
    expect(colours.filter((colour) => colour === 1)).toHaveLength(COMBAT_PARTICLE_CAP - 1);
    expect(colours.filter((colour) => colour === 2)).toHaveLength(1);
  });

  it("is big enough to see at game size, its core near white, and shrinks only to half", () => {
    const pool = new CombatParticles();
    pool.emit(HIT);
    const [smallest, biggest] = PARTICLE_LOOK.spark.size;
    expect(smallest).toBeGreaterThanOrEqual(4);
    for (const particle of live(pool)) {
      expect(particle.size).toBeGreaterThanOrEqual(smallest);
      expect(particle.size).toBeLessThanOrEqual(biggest);
      // Each channel of 0xff7b72 moved 70% of the way to white.
      expect(particle.core).toBe(0xffd7d5);
    }
    pool.step(PARTICLE_LOOK.spark.lifeMs[0] - 1);
    for (const particle of live(pool)) {
      expect(particle.size).toBeGreaterThan(smallest / 2);
    }
  });

  it("starts at the body's edge, flies out and falls, fades, and dies at its lifetime", () => {
    const pool = new CombatParticles();
    pool.emit(HIT);
    const born = live(pool);
    expect(born).toHaveLength(8);
    for (const particle of born) {
      expect(Math.hypot(particle.x - 100, particle.y - 200)).toBeCloseTo(16, 3);
      expect(particle.alpha).toBe(1);
    }
    const [shortest] = PARTICLE_LOOK.spark.lifeMs;
    pool.step(shortest - 1);
    for (const particle of live(pool)) {
      expect(particle.alpha).toBeLessThan(0.5);
      const out = Math.hypot(particle.x - 100, particle.y - 200);
      expect(out).toBeGreaterThan(16 + PARTICLE_LOOK.spark.reach[0] * 0.8);
      expect(out).toBeLessThan(16 + PARTICLE_LOOK.spark.reach[1] + PARTICLE_LOOK.spark.fall);
    }
    pool.step(PARTICLE_LOOK.spark.lifeMs[1]);
    expect(pool.count).toBe(0);
    expect(live(pool)).toEqual([]);
  });

  it("throws the same particles for the same seed, and others for another", () => {
    const one = new CombatParticles();
    const two = new CombatParticles();
    one.emit(HIT);
    two.emit(HIT);
    one.step(120);
    two.step(120);
    expect(live(one)).toEqual(live(two));
    const other = new CombatParticles();
    other.emit({ ...HIT, seed: 8 });
    other.step(120);
    expect(live(other)).not.toEqual(live(one));
  });

  it("draws a gather mote in from its ring toward the middle (#4660)", () => {
    const pool = new CombatParticles();
    pool.emit({ ...HIT, kind: "gather", radius: 40, count: 6 });
    const start = live(pool).map((p) => Math.hypot(p.x - 100, p.y - 200));
    pool.step(PARTICLE_LOOK.gather.lifeMs[0] - 1);
    const end = live(pool).map((p) => Math.hypot(p.x - 100, p.y - 200));
    expect(end).toHaveLength(6);
    end.forEach((distance, k) => {
      expect(distance).toBeLessThan((start[k] ?? 0) / 2);
    });
  });

  it("lifts a mote by its emission's lift, easing out, and no further (#4662)", () => {
    const pool = new CombatParticles();
    pool.emit({ ...HIT, kind: "heal-rise", radius: 0, lift: 50, count: 4 });
    const born = live(pool).map((p) => p.y);
    pool.step(PARTICLE_LOOK["heal-rise"].lifeMs[0] / 2);
    const halfway = live(pool).map((p) => p.y);
    pool.step(PARTICLE_LOOK["heal-rise"].lifeMs[0] / 2 - 1);
    const late = live(pool).map((p) => p.y);
    halfway.forEach((y, k) => {
      // Past half its rise by half its life: it slows as it climbs.
      expect((born[k] ?? 0) - y).toBeGreaterThan(25);
    });
    late.forEach((y, k) => {
      expect(y).toBeLessThan(halfway[k] ?? 0);
      expect((born[k] ?? 0) - y).toBeLessThanOrEqual(50 + 8);
    });
  });

  it("throws nothing under reduced motion", () => {
    const pool = new CombatParticles();
    pool.reducedMotion = true;
    pool.emit(HIT);
    expect(pool.count).toBe(0);
    expect(live(pool)).toEqual([]);
  });
});
