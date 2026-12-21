import { getSkill, SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { MAROON } from "./dark-strikes.js";
import {
  onBodyOf,
  ownStatusesOf,
  signatureOf,
  type CastFrame,
  type GroundAuraArt,
  type GroundAuraFrame,
  type OnBodyArt,
} from "./skill-signatures.js";
import { SATURATED_BLUE } from "./water-strikes.js";
import {
  type Shapes,
  seen,
  hit,
  strike,
  statusOf,
  bodyArt,
  onBody,
  bodyShapes,
  hueOf,
  fillRecorder,
  recorder,
} from "./signatures/test-support.js";

/** The slice's fifteen, and the hooks the card gives each (#5357). */
const HOOKS = {
  "necromancer.blood-renewal": ["cast", "onBody"],
  "necromancer.awaken-the-blood": ["cast", "onBody"],
  "necromancer.cultists-fervor": ["cast", "onBody"],
  "necromancer.dark-bond": ["cast", "onBody"],
  "necromancer.demonic-flesh": ["cast", "onBody", "impact"],
  "necromancer.dark-fury": ["cast", "onBody"],
  "necromancer.order-of-pain": ["cast", "onBody", "impact"],
  "necromancer.order-of-the-vampire": ["cast", "onBody", "impact"],
  "necromancer.blood-is-power": ["cast", "onBody"],
  "necromancer.blood-ritual": ["cast", "onBody"],
  "necromancer.offering-of-blood": ["cast", "impact"],
  "necromancer.signet-of-agony": ["cast", "impact"],
  "necromancer.signet-of-suffering": ["onBody", "impact"],
  "necromancer.well-of-blood": ["groundAura"],
  "necromancer.well-of-power": ["groundAura"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
const has = (id: keyof typeof HOOKS, hook: string): boolean =>
  (HOOKS[id] as readonly string[]).includes(hook);
const WORN = SLICE.filter((id) => has(id, "onBody"));
const CASTS = SLICE.filter((id) => has(id, "cast"));
const IMPACTS = SLICE.filter((id) => has(id, "impact"));
const WELLS = ["necromancer.well-of-blood", "necromancer.well-of-power"] as const;
/** Each sacrifice's droplets, fixed per skill (the study's price). */
const PRICES: Readonly<Record<string, number>> = {
  "necromancer.blood-renewal": 2,
  "necromancer.dark-fury": 3,
  "necromancer.order-of-pain": 3,
  "necromancer.order-of-the-vampire": 3,
  "necromancer.blood-is-power": 5,
  "necromancer.blood-ritual": 3,
  "necromancer.offering-of-blood": 3,
  "necromancer.signet-of-agony": 1,
};
/** The beats that land on the foes a party member or the wearer hurt. */
const ON_HITS = [
  "necromancer.demonic-flesh",
  "necromancer.order-of-pain",
  "necromancer.order-of-the-vampire",
  "necromancer.signet-of-suffering",
];

function impactOf(id: string): NonNullable<NonNullable<ReturnType<typeof signatureOf>>["impact"]> {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

function castOf(id: string): NonNullable<NonNullable<ReturnType<typeof signatureOf>>["cast"]> {
  const art = signatureOf(id)?.cast;
  if (art === undefined) {
    throw new Error(`${id} has no cast`);
  }
  return art;
}

function auraOf(id: string): GroundAuraArt {
  const art = signatureOf(id)?.groundAura;
  if (art === undefined) {
    throw new Error(`${id} has no groundAura`);
  }
  return art;
}

function endOf(id: string): NonNullable<OnBodyArt["end"]> {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end beat`);
  }
  return end;
}

/** Everything an impact paints over `frames`, on both layers. */
function impactShapes(id: string, frames: readonly ReturnType<typeof strike>[]): Shapes {
  const impact = impactOf(id);
  return seen((painter) => {
    for (const frame of frames) {
      impact.paintGround(painter, frame);
      impact.paintAir(painter, frame);
    }
  });
}

/** A cast `since` s into its `seconds`, hand over feet. */
function casting(since: number, seconds: number, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 100, y: 90 },
    feet: { x: 100, y: 110 },
    beat: { phase: "casting", skillId: "x", progress: since / seconds, seconds },
    corpses: [],
    facing: { x: 1, y: 0 },
    clock: 3 + since,
    reducedMotion: false,
    seed: 3,
    ...at,
  };
}

/** How many maroon droplets a cast paints in the caster's hands this frame. */
function droplets(id: string, frame: CastFrame): number {
  const painter = recorder();
  castOf(id).paintAir(painter, frame);
  return painter.shapes.filter((shape) => shape.name === "fillCircle" && shape.colour === MAROON)
    .length;
}

/** A well placed at 10 s for 12 s. */
function well(clock: number, at: Partial<GroundAuraFrame> = {}): GroundAuraFrame {
  return {
    x: 200,
    y: 300,
    radius: 109,
    clock,
    startedAt: 10,
    endsAt: 22,
    reducedMotion: false,
    seed: 11,
    ...at,
  };
}

function wellShapes(art: GroundAuraArt, at: GroundAuraFrame): Shapes {
  return seen((painter) => {
    art.paintGround(painter, at);
    art.paintEdge(painter, at);
  });
}

/** Whether any point of `shapes` comes within `reach` of `at`. */
function near(shapes: Shapes, at: { x: number; y: number }, reach: number): boolean {
  return shapes.some((shape) => {
    const xs = shape.args.filter((_, index) => index % 2 === 0);
    const ys = shape.args.filter((_, index) => index % 2 === 1);
    return xs.some((x, index) => Math.hypot(x - at.x, (ys[index] ?? 0) - at.y) < reach);
  });
}

describe("Blood Magic's self, ally and ground statuses (#5357)", () => {
  it.each(SLICE)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const signature = signatureOf(id) ?? {};
    const hooks = Object.entries(signature)
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual([...HOOKS[id]].sort());
  });

  it("wears each mark on the body of the one skill that applies it", () => {
    for (const id of WORN) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("gives each mark a look of its own", () => {
    const looks = WORN.map((id) => JSON.stringify(bodyShapes(bodyArt(id), onBody(12))));
    expect(new Set(looks).size).toBe(WORN.length);
  });

  it.each(WORN)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
    expect(bodyShapes(art, onBody(20))).toEqual([]);
  });

  it.each(WORN)("%s: holds one still frame under reduced motion", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Shapes =>
      bodyShapes(art, onBody(clock, { reducedMotion: true }));
    expect(still(10.5).length).toBeGreaterThan(0);
    expect(still(10.5)).toEqual(still(14.2));
  });

  it.each(WORN)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      for (const tall of [radius, 3 * radius]) {
        const box = art.bounds(200, 300, tall, radius);
        for (const clock of [10, 10.2, 10.5, 12.5, 15.5]) {
          const frame = onBody(clock, { radius, tall });
          const shapes = [
            ...bodyShapes(art, frame),
            ...seen((painter) => art.end?.paint(painter, frame, 0.5)),
          ];
          for (const shape of shapes) {
            const [cx = 0, cy = 0, round = 0] = shape.args;
            const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
            const xs = circle
              ? [cx - round, cx + round]
              : shape.args.filter((_, index) => index % 2 === 0);
            const ys = circle
              ? [cy - round, cy + round]
              : shape.args.filter((_, index) => index % 2 === 1);
            const what = `${id} r ${String(radius)} tall ${String(tall)} ${shape.name}`;
            expect(Math.min(...xs), what).toBeGreaterThanOrEqual(box.left);
            expect(Math.max(...xs), what).toBeLessThanOrEqual(box.right);
            expect(Math.min(...ys), what).toBeGreaterThanOrEqual(box.top);
            expect(Math.max(...ys), what).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });

  it.each(WORN)(
    "%s: reaches no higher than r+6 over the body's top, under the health bar",
    (id) => {
      for (const tall of [14, 42]) {
        const frame = onBody(12, { radius: 14, tall });
        for (const shape of bodyShapes(bodyArt(id), frame)) {
          const [, cy = 0, round = 0] = shape.args;
          const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
          const ys = circle ? [cy - round] : shape.args.filter((_, index) => index % 2 === 1);
          expect(Math.min(...ys), `${id} ${shape.name}`).toBeGreaterThanOrEqual(300 - tall - 6);
        }
      }
    },
  );

  it.each(WORN)("%s: ends in a short beat; under reduced motion it only fades", (id) => {
    const end = endOf(id);
    expect(end.seconds).toBeGreaterThan(0);
    expect(end.seconds).toBeLessThanOrEqual(0.6);
    const frame = onBody(12.3, { reducedMotion: true });
    const at = (t: number): { shapes: string; alpha: number } => {
      const shapes = seen((painter) => end.paint(painter, frame, t));
      return {
        shapes: JSON.stringify(shapes.map(({ name, args }) => ({ name, args }))),
        alpha: Math.max(...shapes.map((shape) => shape.alpha)),
      };
    };
    expect(at(0.2).shapes).toBe(at(0.7).shapes);
    expect(at(0.7).alpha).toBeLessThan(at(0.2).alpha);
  });

  it.each(WORN.filter((id) => id !== "necromancer.blood-renewal"))(
    "%s: goes down, never up, as it ends",
    (id) => {
      const end = endOf(id);
      const lowest = (t: number): number => {
        const ys = seen((painter) => end.paint(painter, onBody(12.3), t)).flatMap((shape) =>
          shape.name === "fillCircle" ? [shape.args[1] ?? 0] : [],
        );
        return ys.reduce((sum, y) => sum + y, 0) / Math.max(1, ys.length);
      };
      expect(lowest(0.7)).toBeGreaterThan(lowest(0.1));
    },
  );

  it("Blood Renewal's price returns at its end: the pool draws in to the feet", () => {
    const end = endOf("necromancer.blood-renewal");
    const widest = (t: number): number =>
      Math.max(
        ...seen((painter) => end.paint(painter, onBody(12.3), t))
          .filter((shape) => shape.name === "fillPoints")
          .map((shape) => {
            const xs = shape.args.filter((_, index) => index % 2 === 0);
            return Math.max(...xs) - Math.min(...xs);
          }),
      );
    expect(widest(0.8)).toBeLessThan(widest(0.1));
  });

  it.each(SLICE)("%s: never fills a large saturated red or blue, nor green", (id) => {
    const painter = fillRecorder();
    const signature = signatureOf(id);
    for (const reducedMotion of [false, true]) {
      if (signature?.onBody !== undefined) {
        for (const clock of [10, 10.1, 12, 15.9]) {
          const frame = onBody(clock, { reducedMotion, radius: 14, tall: 42 });
          signature.onBody.paintUnder(painter, frame);
          signature.onBody.paintOver(painter, frame);
          signature.onBody.end?.paint(painter, frame, 0.3);
        }
      }
      for (const since of [0.05, 0.2, 0.6, 1.5]) {
        signature?.cast?.paintGround(painter, casting(since, 2, { reducedMotion }));
        signature?.cast?.paintAir(painter, casting(since, 2, { reducedMotion }));
      }
      for (const age of [0.05, 0.15, 0.3, 0.5]) {
        const frame = strike(age, {
          reducedMotion,
          energy: true,
          hits: [
            hit({ damage: 1, at: { x: 330, y: 300 } }),
            hit({ damage: 0, at: { x: 360, y: 300 } }),
            hit({ damage: 0, healed: 1, at: { x: 200, y: 281 } }),
          ],
        });
        signature?.impact?.paintGround(painter, frame);
        signature?.impact?.paintAir(painter, frame);
      }
      for (const clock of [10, 10.3, 15, 21.9]) {
        const frame = well(clock, { reducedMotion });
        signature?.groundAura?.paintGround(painter, frame);
        signature?.groundAura?.paintEdge(painter, frame);
        signature?.groundAura?.paintAftermath(painter, frame, 0.6);
      }
    }
    expect(painter.fills.length).toBeGreaterThan(0);
    for (const fill of painter.fills) {
      const { hue, saturation } = hueOf(fill.colour);
      const what = `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`;
      expect(hue > 70 && hue < 160 && saturation > 0.25, `${what}: green`).toBe(false);
      if (fill.alpha <= 0.3 || fill.size <= 6) {
        continue;
      }
      const blue =
        hue >= SATURATED_BLUE.fromHue &&
        hue <= SATURATED_BLUE.toHue &&
        saturation > SATURATED_BLUE.saturation;
      const red = (hue >= 340 || hue <= 15) && saturation > 0.6;
      expect(blue || red, what).toBe(false);
    }
  });
});

describe("The price (#5357)", () => {
  it.each(CASTS)("%s: paints its fixed droplet count before the smoke, none after", (id) => {
    const count = PRICES[id] ?? 0;
    const seconds = getSkill(id)?.activationSeconds ?? 1;
    const fall = Math.min(0.3, seconds / 2);
    for (const reducedMotion of [false, true]) {
      for (const since of [0, fall * 0.4, fall * 0.8]) {
        expect(
          droplets(id, casting(since, seconds, { reducedMotion })),
          `${id} at ${String(since)}`,
        ).toBe(count);
      }
      expect(droplets(id, casting(seconds * 0.9, seconds, { reducedMotion }))).toBe(0);
    }
  });

  it("pays the heaviest price on a body for Blood is Power, the lightest for Signet of Agony", () => {
    expect(droplets("necromancer.blood-is-power", casting(0.05, 0.25))).toBe(5);
    expect(droplets("necromancer.signet-of-agony", casting(0.05, 0.75))).toBe(1);
  });

  it.each(CASTS)("%s: draws while it casts, holds still under reduced motion, and stops", (id) => {
    const art = castOf(id);
    const paint = (frame: CastFrame) => (painter: Parameters<typeof art.paintAir>[0]) => {
      art.paintGround(painter, frame);
      art.paintAir(painter, frame);
    };
    expect(seen(paint(casting(0.6, 2))).length).toBeGreaterThan(0);
    expect(seen(paint(casting(0.05, 2))).length).toBeGreaterThan(0);
    expect(seen(paint(casting(0.4, 2, { reducedMotion: true })))).toEqual(
      seen(paint(casting(1.3, 2, { reducedMotion: true, clock: 9 }))),
    );
    const released: CastFrame = {
      ...casting(1, 2),
      beat: { phase: "released", skillId: id, since: 0.05 },
    };
    expect(seen(paint(released))).toEqual([]);
  });
});

describe("The beats (#5357)", () => {
  it.each(IMPACTS)("%s: draws nothing once it has played, still or moving", (id) => {
    const art = impactOf(id);
    const hits = [
      hit({ damage: 1 }),
      hit({ damage: 0, at: { x: 330, y: 300 } }),
      hit({ damage: 0, healed: 1, at: { x: 200, y: 281 } }),
    ];
    for (const reducedMotion of [false, true]) {
      const frame = strike(0, { reducedMotion, energy: true, hits });
      const after = strike(art.life(frame) + 0.01, { reducedMotion, energy: true, hits });
      expect(impactShapes(id, [after])).toEqual([]);
      expect(
        impactShapes(id, [strike(0.05, { reducedMotion, energy: true, hits })]).length,
      ).toBeGreaterThan(0);
    }
  });

  it.each(IMPACTS)("%s: holds still under reduced motion", (id) => {
    const still = (age: number): Shapes =>
      impactShapes(id, [strike(age, { reducedMotion: true, energy: true })]);
    expect(still(0.02).length).toBeGreaterThan(0);
    expect(still(0.02)).toEqual(still(0.1));
    expect(still(0.17)).toEqual(still(0.28));
  });

  it.each(ON_HITS)("%s: a cast's own marked hit, with no damage, paints nothing", (id) => {
    const frames = [0.05, 0.1, 0.25].map((age) =>
      strike(age, { hits: [hit({ marked: true, damage: 0, at: { x: 200, y: 281 } })] }),
    );
    expect(impactShapes(id, frames)).toEqual([]);
  });

  it.each(["necromancer.order-of-pain", "necromancer.order-of-the-vampire"])(
    "%s: pins the hit and draws nothing near a far caster",
    (id) => {
      const caster = { x: 600, y: 100 };
      const target = { x: 200, y: 300 };
      const frames = [0.02, 0.1, 0.2, 0.28].map((age) =>
        strike(age, {
          caster,
          casterFeet: { x: 600, y: 121 },
          radius: 14,
          hits: [
            hit({ damage: 1, at: target, tall: 42 }),
            // The party member who stole, beside the foe.
            hit({ damage: 0, healed: 1, at: { x: 240, y: 300 }, tall: 42 }),
          ],
        }),
      );
      const shapes = impactShapes(id, frames);
      expect(shapes.length).toBeGreaterThan(0);
      expect(near(shapes, caster, 40)).toBe(false);
      // The pin: a white disc on the hit's body.
      expect(
        shapes.some(
          (shape) =>
            shape.name === "fillCircle" &&
            shape.args[2] === 2.4 &&
            Math.abs((shape.args[0] ?? 0) - target.x) < 1 &&
            Math.abs((shape.args[1] ?? 0) - (target.y - 42 * 0.6)) < 1,
        ),
      ).toBe(true);
    },
  );

  it("Order of Pain's beads burst out of the pin", () => {
    const painter = recorder();
    impactOf("necromancer.order-of-pain").paintAir(painter, strike(0.1));
    const beads = painter.shapes.filter(
      (shape) => shape.name === "fillCircle" && shape.colour === MAROON,
    );
    expect(beads).toHaveLength(3);
  });

  it("Order of the Vampire threads to the one who stole, and pins alone without one", () => {
    const art = impactOf("necromancer.order-of-the-vampire");
    const maroon = (hits: ReturnType<typeof hit>[]): number => {
      const painter = recorder();
      art.paintAir(painter, strike(0.25, { hits }));
      return painter.shapes.filter(
        (shape) => shape.name === "fillCircle" && shape.colour === MAROON,
      ).length;
    };
    expect(maroon([hit({ damage: 1 })])).toBe(0);
    expect(
      maroon([hit({ damage: 1 }), hit({ damage: 0, healed: 1, at: { x: 250, y: 300 } })]),
    ).toBeGreaterThan(0);
  });

  it("Demonic Flesh bursts round the wearer's feet out to the adjacent radius", () => {
    const feet = { x: 200, y: 281 };
    const ground = seen((painter) => {
      impactOf("necromancer.demonic-flesh").paintGround(painter, strike(0.3, { casterFeet: feet }));
    });
    expect(ground.length).toBeGreaterThan(0);
    for (const shape of ground) {
      const xs = shape.args.filter((_, index) => index % 2 === 0);
      const ys = shape.args.filter((_, index) => index % 2 === 1);
      for (const [index, x] of xs.entries()) {
        expect(Math.hypot(x - feet.x, (ys[index] ?? 0) - feet.y)).toBeLessThan(40 * 1.3);
      }
    }
  });

  it("Signet of Agony runs its burst out to the nearby radius whether or not it found a foe", () => {
    const art = impactOf("necromancer.signet-of-agony");
    const ground = (hits: ReturnType<typeof hit>[]): Shapes =>
      seen((painter) => {
        art.paintGround(painter, strike(0.4, { hits }));
      });
    expect(ground([]).length).toBeGreaterThan(0);
    expect(ground([])).toEqual(ground([hit({ damage: 1 })]));
    const reach = Math.max(
      ...ground([]).flatMap((shape) => shape.args.filter((_, index) => index % 2 === 0)),
    );
    expect(reach - 200).toBeGreaterThan(75);
    expect(reach - 200).toBeLessThan(81 * 1.3);
  });

  it("Offering of Blood drinks its pool only when the caster gained energy, at its feet", () => {
    const feet = { x: 200, y: 281 };
    const offering = (energy: boolean): Shapes =>
      impactShapes("necromancer.offering-of-blood", [
        strike(0.15, { energy, hits: [], casterFeet: feet, radius: 14 }),
      ]);
    expect(offering(false)).toEqual([]);
    const drunk = offering(true);
    expect(drunk.length).toBeGreaterThan(0);
    expect(near(drunk, feet, 40)).toBe(true);
    expect(near(drunk, { x: 300, y: 300 }, 60)).toBe(false);
  });

  it("Signet of Suffering's drop flies from the hand to the foe it bled", () => {
    const art = impactOf("necromancer.signet-of-suffering");
    const bled = hit({ damage: 0, at: { x: 400, y: 300 } });
    const early = seen((painter) => {
      art.paintAir(painter, strike(0.05, { hits: [bled] }));
    });
    const late = seen((painter) => {
      art.paintAir(painter, strike(0.3, { hits: [bled] }));
    });
    expect(near(early, { x: 400, y: 284 }, 10)).toBe(false);
    expect(near(late, { x: 400, y: 284 }, 10)).toBe(true);
  });
});

describe("The wells (#5357)", () => {
  it.each(WELLS)("%s: has a groundAura, and keeps the renderer's pool whole", (id) => {
    const art = auraOf(id);
    expect(art.poolShare(well(15))).toBe(1);
    expect(art.aftermathSeconds).toBeGreaterThan(0);
  });

  it.each(WELLS)("%s: draws while it lasts, then only its aftermath, then nothing", (id) => {
    const art = auraOf(id);
    for (const clock of [10, 10.4, 16, 21.9]) {
      expect(wellShapes(art, well(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    const over = well(22.01);
    expect(wellShapes(art, over)).toEqual([]);
    expect(seen((painter) => art.paintAftermath(painter, over, 1)).length).toBeGreaterThan(0);
    expect(seen((painter) => art.paintAftermath(painter, over, 0))).toEqual([]);
  });

  it.each(WELLS)("%s: holds one still frame under reduced motion", (id) => {
    const art = auraOf(id);
    const still = (clock: number): Shapes => wellShapes(art, well(clock, { reducedMotion: true }));
    expect(still(10.1).length).toBeGreaterThan(0);
    expect(still(10.1)).toEqual(still(21.8));
  });

  it.each(WELLS)("%s: puts its heart in the pool's centre, inside its bounds", (id) => {
    const art = auraOf(id);
    const at = well(15);
    const box = art.bounds(at.x, at.y, at.radius);
    for (const shape of wellShapes(art, at)) {
      const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
      const points = circle ? shape.args.slice(0, 2) : shape.args;
      const xs = points.filter((_, index) => index % 2 === 0);
      const ys = points.filter((_, index) => index % 2 === 1);
      for (const [index, x] of xs.entries()) {
        expect(Math.hypot(x - at.x, (ys[index] ?? 0) - at.y)).toBeLessThan(12);
      }
    }
    const first = well(10.3);
    for (const shape of wellShapes(art, first)) {
      const [cx = 0, cy = 0, round = 0] = shape.args;
      if (shape.name === "strokeCircle") {
        expect(cx + round).toBeLessThanOrEqual(box.right);
        expect(cy - round).toBeGreaterThanOrEqual(box.top);
      }
    }
  });

  it("rings only Well of Power's pool in gold, for its first second", () => {
    const rings = (id: string, clock: number): Shapes =>
      seen((painter) => {
        auraOf(id).paintEdge(painter, well(clock));
      }).filter((shape) => shape.name === "strokeCircle");
    expect(rings("necromancer.well-of-power", 10.3)).toHaveLength(1);
    expect(rings("necromancer.well-of-power", 11.2)).toEqual([]);
    expect(rings("necromancer.well-of-blood", 10.3)).toEqual([]);
  });
});
