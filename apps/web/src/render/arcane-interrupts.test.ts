import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ARCANE_PINK } from "./arcane-vocab.js";
import { CHARM_GAP, CHARM_REACH, CHARM_SIZE, charmRowOf, hoopTopOf } from "./arcane-interrupts.js";
import { headOf } from "./signature-kit.js";
import { stackBadge, STACK_HEIGHT } from "./sprite-stack.js";
import {
  onBodyOf,
  pulseTimes,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type SignaturePainter,
} from "./skill-signatures.js";
import {
  area,
  bodyArt,
  bodyShapes,
  hit,
  onBody,
  seen,
  strike,
  type Shapes,
} from "./signatures/test-support.js";

/** The slice's twelve and the hooks the card gives each (#5373). */
const SLICE = {
  "mesmer.power-leak": ["cast", "impact"],
  "mesmer.power-lock": ["cast", "impact"],
  "mesmer.power-block": ["cast", "impact"],
  "mesmer.complicate": ["cast", "impact"],
  "mesmer.blackout": ["cast", "impact"],
  "mesmer.psychic-distraction": ["cast", "impact"],
  "mesmer.signet-of-distraction": ["cast", "impact"],
  "mesmer.chaos-storm": ["groundPulse", "impact"],
  "mesmer.hex-breaker": ["impact", "onBody"],
  "mesmer.arcane-thievery": ["cast", "impact"],
  "mesmer.arcane-larceny": ["cast", "impact"],
  "mesmer.simple-thievery": ["cast", "impact"],
} as const satisfies Record<string, readonly string[]>;
const IDS = Object.keys(SLICE) as (keyof typeof SLICE)[];
/** The ones that cut a cast short, and so may snap. */
const INTERRUPTS = [
  "mesmer.power-leak",
  "mesmer.power-lock",
  "mesmer.power-block",
  "mesmer.complicate",
  "mesmer.psychic-distraction",
  "mesmer.signet-of-distraction",
  "mesmer.simple-thievery",
] as const;
/** The ones drawn as a strike on the body they were cast at. */
const CAST_AT = [
  ...INTERRUPTS,
  "mesmer.blackout",
  "mesmer.arcane-thievery",
  "mesmer.arcane-larceny",
];

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

/** Everything an impact paints over `frames`, on both layers. */
function impactShapes(id: string, frames: readonly ImpactFrame[]): Shapes {
  const impact = impactOf(id);
  return seen((painter) => {
    for (const frame of frames) {
      impact.paintGround(painter, frame);
      impact.paintAir(painter, frame);
    }
  });
}

/** How many strokes `paint` draws in pink: the snap's hairlines. */
function pinkStrokes(paint: (painter: SignaturePainter) => void): number {
  let colour = -1;
  let alpha = 0;
  let count = 0;
  const stroke = (): void => {
    if (colour === ARCANE_PINK && alpha > 0.01) {
      count += 1;
    }
  };
  paint({
    fillStyle: () => undefined,
    lineStyle: (_width, line, at) => {
      colour = line;
      alpha = at;
    },
    fillCircle: () => undefined,
    fillPoints: () => undefined,
    fillTriangle: () => undefined,
    strokePoints: stroke,
    lineBetween: stroke,
    strokeCircle: stroke,
  });
  return count;
}

/** The y of every point a shape reaches, a circle by its top. */
function topsOf(shapes: Shapes): number[] {
  return shapes.flatMap((shape) => {
    if (shape.name === "fillCircle" || shape.name === "strokeCircle") {
      const [, y = 0, round = 0] = shape.args;
      return [y - round];
    }
    return shape.args.filter((_, index) => index % 2 === 1);
  });
}

/** A foe at 300, 300 and a caster level with it to the left: the thread never rises over the foe. */
const FOE = { x: 300, y: 300 };
const LEVEL = { caster: { x: 200, y: 295 }, casterFeet: { x: 200, y: 300 } };

describe("Domination Magic's interrupts, disables and thieveries (#5373)", () => {
  it.each(IDS)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const hooks = Object.entries(signatureOf(id) ?? {})
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual([...SLICE[id]].sort());
  });

  it.each(INTERRUPTS)("%s: snaps only when the interrupt landed", (id) => {
    const at = (interrupted: boolean, age: number, reducedMotion = false): number =>
      pinkStrokes((painter) => {
        impactOf(id).paintAir(
          painter,
          strike(age, {
            ...LEVEL,
            reducedMotion,
            hits: [hit({ at: FOE, damage: 0, interrupted })],
          }),
        );
      });
    expect(at(true, 0.05)).toBeGreaterThan(0);
    expect(at(true, 0.05, true)).toBeGreaterThan(0);
    for (const age of [0.02, 0.05, 0.2, 0.4]) {
      expect(at(false, age), `${id} at ${String(age)}`).toBe(0);
      expect(at(false, age, true)).toBe(0);
    }
  });

  it.each(["mesmer.arcane-thievery", "mesmer.arcane-larceny", "mesmer.blackout"])(
    "%s: interrupts nothing, so never snaps",
    (id) => {
      const frame = strike(0.05, { ...LEVEL, hits: [hit({ at: FOE, damage: 0 })] });
      expect(pinkStrokes((painter) => impactOf(id).paintAir(painter, frame))).toBe(0);
    },
  );

  it.each(CAST_AT)("%s: plays on the body it was cast at, even when nothing happened", (id) => {
    expect(impactOf(id).emptyTarget).toBe(true);
    const empty = hit({ at: FOE, damage: 0 });
    expect(impactShapes(id, [strike(0.05, { ...LEVEL, hits: [empty] })]).length).toBeGreaterThan(0);
  });

  it("Power Leak lifts its motes off the head only when it landed", () => {
    const motes = (interrupted: boolean): number =>
      impactShapes("mesmer.power-leak", [
        strike(0.2, { ...LEVEL, hits: [hit({ at: FOE, damage: 0, interrupted })] }),
      ]).filter((shape) => shape.name === "fillPoints").length;
    expect(motes(true) - motes(false)).toBeGreaterThanOrEqual(8);
  });

  it("Blackout draws no thread, and flashes grey at both hands", () => {
    const shapes = impactShapes("mesmer.blackout", [
      strike(0.05, { ...LEVEL, hits: [hit({ at: FOE, damage: 0 })] }),
    ]);
    const rings = shapes.filter((shape) => shape.name === "strokeCircle");
    expect(rings).toHaveLength(2);
    // The thread would draw line segments between the bodies.
    expect(shapes.filter((shape) => shape.name === "lineBetween")).toEqual([]);
  });

  it.each(IDS)("%s: reaches no higher than r+6 over a body's top", (id) => {
    for (const tall of [14, 42]) {
      for (const reducedMotion of [false, true]) {
        for (const age of [0.02, 0.1, 0.2, 0.35]) {
          const hits: ImpactHit[] = [
            hit({ at: FOE, tall, damage: 1, interrupted: true }),
            hit({ at: { x: 330, y: 300 }, tall, damage: 1 }),
          ];
          const shapes = impactShapes(id, [strike(age, { ...LEVEL, reducedMotion, hits })]);
          for (const y of topsOf(shapes)) {
            expect(y, `${id} tall ${String(tall)} at ${String(age)}`).toBeGreaterThanOrEqual(
              300 - tall - 6,
            );
          }
        }
      }
    }
  });
});

describe("Hex Breaker (#5373)", () => {
  const breaker = (hits: ImpactHit[], age = 0.15): Shapes =>
    impactShapes("mesmer.hex-breaker", [
      strike(age, { caster: { x: 200, y: 290 }, casterFeet: { x: 200, y: 300 }, hits }),
    ]);

  it("wears its band for the hex-breaker status", () => {
    expect(onBodyOf("hex-breaker")?.skillId).toBe("mesmer.hex-breaker");
  });

  it("sparks the hex's caster, its hit, on the thread from the wearer", () => {
    const caster = { x: 420, y: 300 };
    const shapes = breaker([hit({ at: caster, tall: 28, damage: 1 })]);
    const head = headOf(hit({ at: caster, tall: 28 }));
    const near = shapes.filter((shape) => {
      const [x = 0, y = 0] = shape.args;
      return Math.hypot(x - head.x, y - head.y) < 8;
    });
    expect(near.length).toBeGreaterThan(0);
    // The thread starts at the wearer's hand.
    expect(
      shapes.some((shape) => {
        const [x = 0, y = 0] = shape.args;
        return shape.name === "lineBetween" && Math.hypot(x - 200, y - 290) < 4;
      }),
    ).toBe(true);
  });

  it("plays nothing for the stance's own cast, its marked wearer", () => {
    expect(breaker([hit({ damage: 0, marked: true })])).toEqual([]);
  });

  it("grows the band over the shoulders, inside r+6, and holds it still under reduced motion", () => {
    const art = bodyArt("mesmer.hex-breaker");
    for (const tall of [14, 42]) {
      const shapes = bodyShapes(art, onBody(12, { tall }));
      expect(shapes.length).toBeGreaterThan(0);
      for (const y of topsOf(shapes)) {
        expect(y).toBeGreaterThanOrEqual(300 - tall - 6);
      }
    }
    const still = (clock: number): Shapes =>
      bodyShapes(art, onBody(clock, { reducedMotion: true }));
    expect(still(10.05)).toEqual(still(14));
    expect(bodyShapes(art, onBody(16))).toEqual([]);
  });

  it("shatters outward when a hex broke it, and only fades when it ran out", () => {
    const end = bodyArt("mesmer.hex-breaker").end;
    expect(end).toBeDefined();
    const shards = (clock: number, tall = 14): Shapes =>
      seen((painter) => end?.paint(painter, onBody(clock, { tall }), 0.4)).filter(
        (shape) => shape.name === "fillTriangle",
      );
    expect(shards(12).length).toBeGreaterThan(0);
    expect(shards(15.95)).toEqual([]);
    for (const tall of [14, 42]) {
      const shapes = seen((painter) => end?.paint(painter, onBody(12, { tall }), 0.5));
      for (const y of topsOf(shapes)) {
        expect(y).toBeGreaterThanOrEqual(300 - tall - 6);
      }
      // Thrown away from the head: to its right, on the hex slot's side.
      for (const shard of shards(12, tall)) {
        expect(shard.args[0] ?? 0).toBeGreaterThan(200);
      }
    }
  });
});

describe("Chaos Storm (#5373)", () => {
  const ID = "mesmer.chaos-storm";
  const storm = signatureOf(ID)?.groundPulse;

  it("pulses on the catalog's schedule, so its art is a pulse area, not an aura", () => {
    const skill = getSkill(ID);
    expect(skill === undefined ? [] : pulseTimes(skill, 0)).toHaveLength(10);
    expect(signatureOf(ID)?.groundAura).toBeUndefined();
    expect(storm).toBeDefined();
  });

  it("runs its pink ring out on a pulse, and holds it at 60 % under reduced motion", () => {
    const ring = (clock: number, reducedMotion = false): number =>
      pinkStrokes((painter) => storm?.paintBurst(painter, area(ID, clock, { reducedMotion })));
    expect(ring(11.1)).toBeGreaterThan(0);
    expect(ring(11.7)).toBe(0);
    const held = seen((painter) =>
      storm?.paintBurst(painter, area(ID, 11.1, { reducedMotion: true })),
    ).find((shape) => shape.name === "strokeCircle");
    expect(held?.args[2]).toBeCloseTo(40 * (0.4 + 0.6 * 0.6));
  });

  it("stands its six panes still under reduced motion, and lets them drift otherwise", () => {
    const air = (clock: number, reducedMotion: boolean): Shapes =>
      seen((painter) => storm?.paintAir(painter, area(ID, clock, { reducedMotion })));
    expect(air(11.5, true)).toEqual(air(13.5, true));
    expect(air(11.5, false)).not.toEqual(air(13.5, false));
    expect(air(11.5, false).filter((shape) => shape.name === "fillPoints")).toHaveLength(6);
  });

  it("sparks every foe a pulse hit, and nothing on a body it did not hurt", () => {
    const sparks = (hits: ImpactHit[]): number =>
      impactShapes(ID, [strike(0.1, { hits })]).filter((shape) => shape.name === "fillCircle")
        .length;
    expect(sparks([hit({ damage: 1 }), hit({ damage: 1, at: { x: 330, y: 300 } })])).toBe(
      2 * sparks([hit({ damage: 1 })]),
    );
    expect(sparks([hit({ damage: 0 })])).toBe(0);
  });
});

describe("the charm row (#5479)", () => {
  /** The top of the badge's rim on a figure of `radius` standing at 300. */
  const rimTop = (radius: number, tall: number): number => {
    const badge = stackBadge(radius, tall / radius);
    return 300 - badge.rise - badge.radius - 1;
  };

  it("hangs over the badge's rim on a player, never under the band's top", () => {
    for (const radius of [10, 14, 20]) {
      const body = { at: { x: 200, y: 300 }, radius, tall: STACK_HEIGHT * radius };
      const row = charmRowOf(body);
      expect(row.x).toBe(200);
      expect(row.y).toBeLessThan(hoopTopOf(body).y);
      // CHARM_GAP over the rim, or as near it as the health bar, 8 u over the rim, leaves room.
      const floor = rimTop(radius, body.tall) - 8 + CHARM_REACH * CHARM_SIZE;
      expect(row.y).toBeCloseTo(Math.max(rimTop(radius, body.tall) - CHARM_GAP, floor));
      expect(row.y - rimTop(radius, body.tall)).toBeLessThanOrEqual(3);
    }
  });

  it("keeps the badge rule on any body, a bare one too", () => {
    for (const tall of [4, 14, 42]) {
      const body = { at: { x: 200, y: 300 }, radius: 14, tall };
      expect(charmRowOf(body).y).toBeLessThanOrEqual(hoopTopOf(body).y);
      expect(charmRowOf(body).y).toBeLessThan(rimTop(14, tall) + 3);
    }
  });
});
