import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { paintThorns } from "./holy-statuses.js";
import { ownStatusesOf, signatureOf, type OnBodyArt } from "./skill-signatures.js";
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
  marks,
  fillRecorder,
} from "./signatures/test-support.js";

/** The slice's twelve, and the hooks the card gives each (#5352). */
const HOOKS = {
  "monk.smite-hex": ["cast", "impact"],
  "monk.smite-condition": ["cast", "impact"],
  "monk.scourge-healing": ["onBody", "impact"],
  "monk.scourge-sacrifice": ["onBody"],
  "monk.scourge-enchantment": ["onBody", "impact"],
  "monk.balthazars-aura": ["onBody", "impact"],
  "monk.balthazars-spirit": ["onBody"],
  "monk.shield-of-judgment": ["onBody", "impact"],
  "monk.reversal-of-damage": ["onBody", "impact"],
  "monk.zealots-fire": ["onBody", "impact"],
  "monk.retribution": ["onBody", "impact"],
  "monk.strength-of-honor": ["onBody"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
const WORN = SLICE.filter((id) => (HOOKS[id] as readonly string[]).includes("onBody"));
const KEPT = ["monk.balthazars-spirit", "monk.retribution", "monk.strength-of-honor"];
const TIMED = WORN.filter((id) => !KEPT.includes(id));
const IMPACTS = SLICE.filter((id) => (HOOKS[id] as readonly string[]).includes("impact"));

/** A worn mark's frame: a maintained one has no start and no end, as the renderer gives it. */
function wornAt(id: string, clock: number, at: Parameters<typeof onBody>[1] = {}) {
  return onBody(clock, KEPT.includes(id) ? { startedAt: null, endsAt: null, ...at } : at);
}

function impactOf(id: string): NonNullable<NonNullable<ReturnType<typeof signatureOf>>["impact"]> {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

function endOf(id: string): NonNullable<OnBodyArt["end"]> {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end beat`);
  }
  return end;
}

describe("Smiting Prayers' hexes, removals and enchantments (#5352)", () => {
  it.each(SLICE)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const signature = signatureOf(id) ?? {};
    const hooks = Object.entries(signature)
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual([...HOOKS[id]].sort());
  });

  it("counts a maintained mark as the skill's own status", () => {
    for (const id of KEPT) {
      const skill = getSkill(id);
      expect(skill?.effects[0]?.kind, id).toBe("maintain-status");
      expect(skill === undefined ? [] : ownStatusesOf(skill), id).toContain(statusOf(id));
    }
  });

  it("gives each mark a look of its own", () => {
    const looks = WORN.map((id) => JSON.stringify(bodyShapes(bodyArt(id), wornAt(id, 12))));
    expect(new Set(looks).size).toBe(WORN.length);
  });

  it.each(TIMED)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
    expect(bodyShapes(art, onBody(20))).toEqual([]);
  });

  it.each(KEPT)("%s: is worn as long as it is kept, and has no end beat", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 12, 100]) {
      expect(bodyShapes(art, wornAt(id, clock)).length).toBeGreaterThan(0);
    }
    expect(art.end).toBeUndefined();
  });

  it.each(KEPT)("%s: is whole with motion on, as a mark formed long ago", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 12, 100]) {
      expect(bodyShapes(art, wornAt(id, clock)), `${id} at ${String(clock)}`).toEqual(
        bodyShapes(art, wornAt(id, clock, { startedAt: 0 })),
      );
    }
  });

  it.each(WORN)("%s: holds one still frame under reduced motion", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Shapes =>
      bodyShapes(art, wornAt(id, clock, { reducedMotion: true }));
    expect(still(10.5).length).toBeGreaterThan(0);
    expect(still(10.5)).toEqual(still(14.2));
  });

  it.each(WORN)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      const tall = 3 * radius;
      const box = art.bounds(200, 300, tall, radius);
      for (const clock of [10, 10.2, 10.5, 12.5, 15.5]) {
        for (const shape of bodyShapes(art, wornAt(id, clock, { radius, tall }))) {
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
  });

  it.each(WORN.filter((id) => id !== "monk.balthazars-aura"))(
    "%s: reaches no higher than r+6 over the body's top, under the health bar",
    (id) => {
      const frame = wornAt(id, 12, { radius: 14, tall: 42 });
      for (const shape of bodyShapes(bodyArt(id), frame)) {
        const [, cy = 0, round = 0] = shape.args;
        const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
        const ys = circle ? [cy - round] : shape.args.filter((_, index) => index % 2 === 1);
        expect(Math.min(...ys), `${id} ${shape.name}`).toBeGreaterThanOrEqual(300 - 42 - 6);
      }
    },
  );

  it.each(TIMED)("%s: plays a short end beat; under reduced motion it only fades", (id) => {
    const end = endOf(id);
    expect(end.seconds).toBeGreaterThan(0);
    expect(end.seconds).toBeLessThanOrEqual(0.6);
    expect(seen((painter) => end.paint(painter, onBody(12.3), 0.3)).length).toBeGreaterThan(0);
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

  it.each(TIMED)("%s: its motes or pieces leave when motion is on", (id) => {
    const end = endOf(id);
    const shapes = (t: number): string =>
      JSON.stringify(
        seen((painter) => end.paint(painter, onBody(12.3), t)).map(({ args }) => args),
      );
    expect(shapes(0.2)).not.toBe(shapes(0.7));
  });

  it.each(SLICE)(
    "%s: never fills a large saturated red or blue; ember only in Zealot's Fire",
    (id) => {
      const painter = fillRecorder();
      const signature = signatureOf(id);
      for (const reducedMotion of [false, true]) {
        if (signature?.onBody !== undefined) {
          for (const clock of [10, 10.1, 12, 15.9]) {
            const frame = wornAt(id, clock, { reducedMotion, radius: 14, tall: 42 });
            signature.onBody.paintUnder(painter, frame);
            signature.onBody.paintOver(painter, frame);
            signature.onBody.end?.paint(painter, frame, 0.3);
          }
        }
        for (const age of [0.05, 0.15, 0.3]) {
          const frame = strike(age, {
            reducedMotion,
            hits: [hit({ damage: 1, knocked: true, at: { x: 330, y: 300 } })],
          });
          signature?.impact?.paintGround(painter, frame);
          signature?.impact?.paintAir(painter, frame);
        }
      }
      expect(painter.fills.length).toBeGreaterThan(0);
      for (const fill of painter.fills) {
        const { hue, saturation } = hueOf(fill.colour);
        const what = `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`;
        if (id !== "monk.zealots-fire") {
          expect(hue < 30 && saturation > 0.6, `${what}: ember`).toBe(false);
        }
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
    },
  );
});

describe("The judgement beat (#5352)", () => {
  it.each(IMPACTS)("%s: a cast's own marked hit, with no damage, paints nothing", (id) => {
    const impact = impactOf(id);
    const frame = strike(0.1, { hits: [hit({ marked: true, damage: 0 })] });
    expect(
      seen((painter) => {
        impact.paintGround(painter, frame);
        impact.paintAir(painter, frame);
      }),
    ).toEqual([]);
  });

  it.each(IMPACTS)("%s: lands on the hit and draws nothing near a far caster", (id) => {
    const impact = impactOf(id);
    const caster = { x: 600, y: 100 };
    const target = { x: 200, y: 300 };
    const shapes = seen((painter) => {
      for (const age of [0.05, 0.15, 0.3]) {
        const frame = strike(age, {
          caster,
          casterFeet: { x: 600, y: 140 },
          hits: [hit({ damage: 1, at: target })],
        });
        impact.paintGround(painter, frame);
        impact.paintAir(painter, frame);
      }
    });
    expect(shapes.length).toBeGreaterThan(0);
    for (const shape of shapes) {
      const xs = shape.args.filter((_, index) => index % 2 === 0);
      const ys = shape.args.filter((_, index) => index % 2 === 1);
      for (const [index, x] of xs.entries()) {
        const y = ys[index] ?? 0;
        expect(Math.hypot(x - caster.x, y - caster.y), shape.name).toBeGreaterThan(40);
      }
    }
    // The ray stands on the hit's feet.
    expect(
      shapes.some(
        (shape) =>
          shape.name === "fillPoints" &&
          shape.args.some((value, index) => index % 2 === 1 && Math.abs(value - target.y) < 1),
      ),
    ).toBe(true);
  });

  it("Retribution's ray lands on each attacker, wherever its maintainer stands", () => {
    const impact = impactOf("monk.retribution");
    const rays = (hits: number): number =>
      seen((painter) =>
        impact.paintAir(
          painter,
          strike(0.15, {
            caster: { x: 900, y: 900 },
            hits: Array.from({ length: hits }, (_, index) =>
              hit({ damage: 1, at: { x: 100 + 60 * index, y: 300 } }),
            ),
          }),
        ),
      ).length;
    expect(rays(1)).toBeGreaterThan(0);
    expect(rays(2)).toBe(2 * rays(1));
  });

  it("Shield of Judgment pins a knocked attacker with a flash", () => {
    const impact = impactOf("monk.shield-of-judgment");
    const air = (knocked: boolean): number =>
      seen((painter) =>
        impact.paintAir(painter, strike(0.15, { hits: [hit({ damage: 1, knocked })] })),
      ).length;
    expect(air(true)).toBeGreaterThan(air(false));
  });

  it("holds the ray standing under reduced motion", () => {
    const impact = impactOf("monk.retribution");
    const still = (age: number): Shapes =>
      seen((painter) =>
        impact.paintAir(painter, strike(age, { reducedMotion: true, hits: [hit({ damage: 1 })] })),
      );
    expect(still(0.05).length).toBeGreaterThan(0);
    expect(still(0.05)).toEqual(still(0.12));
  });
});

describe("the thorns (Monk C) (#6125)", () => {
  const tips = (...given: [count?: number, spread?: number]): number =>
    marks((painter) => {
      for (const front of [false, true]) {
        paintThorns(painter, onBody(13), 1, front, 1, ...given);
      }
    }).filter((mark) => mark.name === "fillCircle").length;

  it("are Retribution's eight, or as many as asked", () => {
    expect(tips()).toBe(8);
    expect(tips(4, 0.3)).toBe(4);
  });
});
