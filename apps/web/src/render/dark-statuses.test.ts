import { getSkill, SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { MAROON } from "./dark-strikes.js";
import {
  onBodyOf,
  ownStatusesOf,
  signatureOf,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyArt,
  type SignaturePainter,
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

/** The slice's thirteen, and the hooks the card gives each (#5354). */
const HOOKS = {
  "necromancer.life-siphon": ["onBody"],
  "necromancer.life-transfer": ["onBody"],
  "necromancer.soul-leech": ["onBody", "impact"],
  "necromancer.spoil-victor": ["onBody", "impact"],
  "necromancer.mark-of-fury": ["onBody"],
  "necromancer.mark-of-subversion": ["onBody", "impact"],
  "necromancer.blood-bond": ["onBody", "impact"],
  "necromancer.strip-enchantment": ["cast", "impact"],
  "necromancer.jaundiced-gaze": ["cast", "onBody"],
  "necromancer.vampiric-spirit": ["impact", "onBody"],
  "necromancer.blood-drinker": ["cast", "impact"],
  "necromancer.oppressive-gaze": ["impact"],
  "necromancer.barbed-signet": ["impact"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
const has = (id: keyof typeof HOOKS, hook: string): boolean =>
  (HOOKS[id] as readonly string[]).includes(hook);
const WORN = SLICE.filter((id) => has(id, "onBody"));
const HEXES = WORN.filter((id) => getSkill(id)?.type === "hex");
const IMPACTS = SLICE.filter((id) => has(id, "impact"));
const CASTS = SLICE.filter((id) => has(id, "cast"));
/** The hexes whose impact is the bite on the hexed body. */
const BITES = [
  "necromancer.soul-leech",
  "necromancer.spoil-victor",
  "necromancer.mark-of-subversion",
];

function impactOf(id: string): ImpactArt {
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

function impactShapes(impact: ImpactArt, frame: ImpactFrame): Shapes {
  return seen((painter) => {
    impact.paintGround(painter, frame);
    impact.paintAir(painter, frame);
  });
}

function cast(clock: number, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 100, y: 90 },
    feet: { x: 100, y: 110 },
    beat: { phase: "casting", skillId: "x", progress: (clock % 2) / 2, seconds: 2 },
    clock,
    reducedMotion: false,
    seed: 3,
    ...at,
  };
}

/** Every point a shape covers: a circle's top and bottom and sides, a shape's points. */
function pointsOf(shape: Shapes[number]): { x: number; y: number }[] {
  const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
  const [cx = 0, cy = 0, radius = 0] = shape.args;
  if (circle) {
    return [
      { x: cx - radius, y: cy - radius },
      { x: cx + radius, y: cy + radius },
    ];
  }
  const points: { x: number; y: number }[] = [];
  for (let index = 0; index + 1 < shape.args.length; index += 2) {
    points.push({ x: shape.args[index] ?? 0, y: shape.args[index + 1] ?? 0 });
  }
  return points;
}

describe("Blood Magic's hexes and takes (#5354)", () => {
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
    // Vampiric Spirit's status comes from `caster-gains-status`, which
    // `ownStatusesOf` does not walk: its orbit is checked on its own below.
    for (const id of WORN.filter((worn) => worn !== "necromancer.vampiric-spirit")) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("puts Jaundiced Gaze's bead on its caster, from its own status of that id", () => {
    const skill = getSkill("necromancer.jaundiced-gaze");
    expect(skill === undefined ? [] : ownStatusesOf(skill)).toEqual(["jaundiced-gaze"]);
  });

  it("gives each mark a look of its own", () => {
    const looks = WORN.map((id) => JSON.stringify(bodyShapes(bodyArt(id), onBody(12))));
    expect(new Set(looks).size).toBe(WORN.length);
  });

  it.each(WORN)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 10.2, 11.3, 15.9]) {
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
      const tall = 3 * radius;
      const box = art.bounds(200, 300, tall, radius);
      for (const clock of [10, 10.2, 10.5, 12.3, 15.5]) {
        const frame = onBody(clock, { radius, tall });
        const shapes = [
          ...bodyShapes(art, frame),
          ...seen((painter) => art.end?.paint(painter, frame, 0.4)),
        ];
        for (const shape of shapes) {
          const what = `${id} r ${String(radius)} ${shape.name}`;
          for (const point of pointsOf(shape)) {
            expect(point.x, what).toBeGreaterThanOrEqual(box.left);
            expect(point.x, what).toBeLessThanOrEqual(box.right);
            expect(point.y, what).toBeGreaterThanOrEqual(box.top);
            expect(point.y, what).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });

  it.each(WORN)("%s: reaches nothing past r+6 from the body, under the health bar", (id) => {
    for (const clock of [10.2, 12, 12.3, 15.5]) {
      const frame = onBody(clock, { radius: 14, tall: 42 });
      for (const shape of bodyShapes(bodyArt(id), frame)) {
        for (const point of pointsOf(shape)) {
          expect(point.y, `${id} ${shape.name} over the top`).toBeGreaterThanOrEqual(300 - 42 - 6);
          // The elite edge is drawn at r+5, the widest anything goes.
          expect(Math.abs(point.x - 200), `${id} ${shape.name} wide`).toBeLessThanOrEqual(14 + 6);
        }
      }
    }
  });

  it.each(WORN)("%s: plays a short end beat; under reduced motion it only fades", (id) => {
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

  it.each(HEXES)("%s: its end sinks: the leech slides down, never up", (id) => {
    const lowest = (t: number): number =>
      Math.min(
        ...seen((painter) => endOf(id).paint(painter, onBody(12.3, { tall: 42 }), t))
          .filter((shape) => shape.name === "fillCircle")
          .map((shape) => shape.args[1] ?? 0),
      );
    expect(lowest(0.7)).toBeGreaterThan(lowest(0.1));
  });

  it("shares one leech and one pool among the Dark hexes on a body", () => {
    // Life Siphon, Spoil Victor and Mark of Fury on one body (study § The stack):
    // each lays the same leech and pool on the same spot, whatever its own seed.
    const stack = [
      "necromancer.life-siphon",
      "necromancer.spoil-victor",
      "necromancer.mark-of-fury",
    ];
    const under = stack.map((id, index) =>
      JSON.stringify(
        seen((painter) => {
          bodyArt(id).paintUnder(painter, onBody(13.2, { seed: 3 + index * 17 }));
        }),
      ),
    );
    expect(new Set(under).size).toBe(1);
    const fills = (id: string, seed: number): string[] =>
      seen((painter) => {
        bodyArt(id).paintOver(painter, onBody(13.2, { seed }));
      })
        .filter((shape) => shape.name === "fillCircle")
        .map((shape) => JSON.stringify(shape));
    const [first = "", ...others] = stack;
    const shared = fills(first, 5).filter((shape) =>
      others.every((id, index) => fills(id, 40 + index).includes(shape)),
    );
    // The head and four segments, two discs each, and the bead in the head.
    expect(shared.length).toBeGreaterThanOrEqual(13);
  });

  it("gives Life Transfer a larger leech than Life Siphon, and an elite edge for its first second", () => {
    const widest = (id: string, clock: number): number =>
      Math.max(
        ...bodyShapes(bodyArt(id), onBody(clock, { tall: 42 }))
          .filter((shape) => shape.name === "fillCircle")
          .map((shape) => shape.args[2] ?? 0),
      );
    expect(widest("necromancer.life-transfer", 13.2)).toBeGreaterThan(
      widest("necromancer.life-siphon", 13.2),
    );
    const strokes = (clock: number): number =>
      seen((painter) => {
        bodyArt("necromancer.life-transfer").paintUnder(painter, onBody(clock));
      }).filter((shape) => shape.name === "strokePoints").length;
    expect(strokes(10.5)).toBeGreaterThan(strokes(11.5));
  });

  it("siphons in passes when motion is on", () => {
    const art = bodyArt("necromancer.life-siphon");
    const count = (clock: number): number => bodyShapes(art, onBody(clock)).length;
    // One pass every 1.5 s, 0.6 s long.
    expect(count(11.6)).toBeGreaterThan(count(12.3));
  });

  it("orbits Vampiric Spirit's beads round its caster, and they sink at the end", () => {
    const art = bodyArt("necromancer.vampiric-spirit");
    expect(JSON.stringify(bodyShapes(art, onBody(11)))).not.toBe(
      JSON.stringify(bodyShapes(art, onBody(12))),
    );
    const spread = (t: number): number => {
      const xs = seen((painter) => art.end?.paint(painter, onBody(12.3), t))
        .filter((shape) => shape.name === "fillCircle")
        .map((shape) => shape.args[0] ?? 0);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(spread(0.8)).toBeLessThan(spread(0.1));
  });

  it.each(CASTS)(
    "%s: its cast smoke draws as it grows, and holds still under reduced motion",
    (id) => {
      const art = signatureOf(id)?.cast;
      if (art === undefined) {
        throw new Error(`${id} has no cast`);
      }
      const paint = (frame: CastFrame) => (painter: SignaturePainter) => {
        art.paintGround(painter, frame);
        art.paintAir(painter, frame);
      };
      expect(seen(paint(cast(1))).length).toBeGreaterThan(0);
      expect(seen(paint(cast(0.4, { reducedMotion: true })))).toEqual(
        seen(paint(cast(1.3, { reducedMotion: true }))),
      );
      expect(seen(paint(cast(1, { beat: { phase: "released", skillId: id, since: 0 } })))).toEqual(
        [],
      );
    },
  );

  it("smokes Blood Drinker's cast heavier than Strip Enchantment's", () => {
    const shapes = (id: string): number =>
      seen((painter) => {
        signatureOf(id)?.cast?.paintGround(painter, cast(1));
        signatureOf(id)?.cast?.paintAir(painter, cast(1));
      }).length;
    expect(shapes("necromancer.blood-drinker")).toBeGreaterThan(
      shapes("necromancer.strip-enchantment"),
    );
  });

  it.each(SLICE)(
    "%s: never fills a large saturated red or blue; green only in Jaundiced Gaze",
    (id) => {
      const painter = fillRecorder();
      const signature = signatureOf(id);
      for (const reducedMotion of [false, true]) {
        if (signature?.onBody !== undefined) {
          for (const clock of [10, 10.1, 11.6, 12, 15.9]) {
            const frame = onBody(clock, { reducedMotion, radius: 14, tall: 42 });
            signature.onBody.paintUnder(painter, frame);
            signature.onBody.paintOver(painter, frame);
            signature.onBody.end?.paint(painter, frame, 0.3);
          }
        }
        for (const age of [0.05, 0.15, 0.3, 0.5]) {
          const frame = strike(age, {
            reducedMotion,
            hits: [
              hit({ damage: 1, at: { x: 330, y: 300 } }),
              hit({ damage: 0, healed: true, at: { x: 200, y: 290 } }),
              hit({ damage: 0, marked: true, at: { x: 360, y: 300 } }),
              hit({ damage: 0, marked: true, at: { x: 380, y: 320 } }),
            ],
          });
          signature?.impact?.paintGround(painter, frame);
          signature?.impact?.paintAir(painter, frame);
        }
        if (signature?.cast !== undefined) {
          signature.cast.paintGround(painter, cast(1, { reducedMotion }));
          signature.cast.paintAir(painter, cast(1, { reducedMotion }));
        }
      }
      expect(painter.fills.length).toBeGreaterThan(0);
      for (const fill of painter.fills) {
        const { hue, saturation } = hueOf(fill.colour);
        const what = `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`;
        if (id !== "necromancer.jaundiced-gaze" && fill.alpha > 0.05) {
          expect(hue >= 60 && hue <= 170 && saturation > 0.25, `${what}: green`).toBe(false);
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

  it("wears green on Jaundiced Gaze's bead", () => {
    const painter = fillRecorder();
    const art = bodyArt("necromancer.jaundiced-gaze");
    art.paintOver(painter, onBody(12));
    expect(painter.fills.some((fill) => hueOf(fill.colour).hue > 60)).toBe(true);
  });
});

describe("The bite and the takes (#5354)", () => {
  it.each([...BITES, "necromancer.blood-bond"])(
    "%s: a hex's cast message, a marked hit with no damage, paints nothing",
    (id) => {
      const impact = impactOf(id);
      for (const age of [0.05, 0.15, 0.3]) {
        const frame = strike(age, { hits: [hit({ marked: true, damage: 0 })] });
        expect(impactShapes(impact, frame)).toEqual([]);
      }
    },
  );

  it.each(BITES)("%s: the caster's own heal from the steal gets nothing", (id) => {
    const frame = strike(0.1, { hits: [hit({ healed: true, damage: 0 })] });
    expect(impactShapes(impactOf(id), frame)).toEqual([]);
  });

  it.each(BITES)("%s: bites on the hexed body, nothing near a far caster", (id) => {
    const impact = impactOf(id);
    const caster = { x: 600, y: 100 };
    const target = { x: 200, y: 300 };
    const painter = recorder();
    for (const age of [0.05, 0.15, 0.25, 0.4]) {
      const frame = strike(age, {
        caster,
        casterFeet: { x: 600, y: 140 },
        hits: [hit({ damage: 1, at: target, tall: 28 })],
      });
      impact.paintGround(painter, frame);
      impact.paintAir(painter, frame);
    }
    const shapes = seen((alpha) => {
      for (const age of [0.05, 0.15, 0.25, 0.4]) {
        const frame = strike(age, { caster, hits: [hit({ damage: 1, at: target, tall: 28 })] });
        impact.paintGround(alpha, frame);
        impact.paintAir(alpha, frame);
      }
    });
    expect(shapes.length).toBeGreaterThan(0);
    for (const shape of shapes) {
      for (const point of pointsOf(shape)) {
        expect(Math.hypot(point.x - caster.x, point.y - caster.y), shape.name).toBeGreaterThan(40);
      }
    }
    // Beads: maroon drops between the chest and the mark, at the hit.
    const beads = painter.shapes.filter(
      (shape) =>
        shape.name === "fillCircle" &&
        shape.colour === MAROON &&
        Math.hypot((shape.args[0] ?? 0) - target.x, (shape.args[1] ?? 0) - (target.y - 14)) < 30,
    );
    expect(beads.length).toBeGreaterThanOrEqual(3);
  });

  it("bites Soul Leech with its caster gone just the same", () => {
    const impact = impactOf("necromancer.soul-leech");
    const frame = (caster: boolean): ImpactFrame =>
      strike(0.15, {
        caster: caster ? { x: 600, y: 100 } : undefined,
        casterFeet: caster ? { x: 600, y: 140 } : undefined,
      });
    expect(impactShapes(impact, frame(false))).toEqual(impactShapes(impact, frame(true)));
  });

  it.each(IMPACTS)(
    "%s: draws nothing past its life, and holds still under reduced motion",
    (id) => {
      const impact = impactOf(id);
      const hits = [hit({ damage: 1 }), hit({ damage: 0, healed: true, at: { x: 240, y: 300 } })];
      const life = impact.life(strike(0, { hits }));
      expect(life).toBeGreaterThan(0);
      expect(impactShapes(impact, strike(0.05, { hits })).length).toBeGreaterThan(0);
      expect(impactShapes(impact, strike(life + 0.01, { hits }))).toEqual([]);
      const still = (age: number): Shapes =>
        impactShapes(impact, strike(age, { reducedMotion: true, hits }));
      expect(still(0.05).length).toBeGreaterThan(0);
      expect(still(0.05)).toEqual(still(0.12));
    },
  );

  it("gives Blood Bond's gift only to the healed, and runs the bond between the bodies it hexed", () => {
    const impact = impactOf("necromancer.blood-bond");
    expect(impactShapes(impact, strike(0.1, { hits: [hit({ damage: 1 })] }))).toEqual([]);
    expect(
      impactShapes(impact, strike(0.1, { hits: [hit({ damage: 0, healed: true })] })).length,
    ).toBeGreaterThan(0);
    const bonded = strike(0.1, {
      hits: [
        hit({ damage: 0, marked: true }),
        hit({ damage: 0, marked: true, at: { x: 340, y: 310 } }),
      ],
    });
    expect(impactShapes(impact, bonded).length).toBeGreaterThan(0);
  });

  it("strips with a thread to the caster only when something was stripped", () => {
    const impact = impactOf("necromancer.strip-enchantment");
    expect(impactShapes(impact, strike(0.1, { hits: [] }))).toEqual([]);
    const near = (caster: { x: number; y: number }): number =>
      impactShapes(impact, strike(0.5, { caster, hits: [hit({ damage: 1 })] })).filter((shape) =>
        pointsOf(shape).some((point) => Math.hypot(point.x - caster.x, point.y - caster.y) < 8),
      ).length;
    expect(near({ x: 100, y: 200 })).toBeGreaterThan(0);
  });

  it("flies three barbs into Barbed Signet's first body and two into each other", () => {
    const impact = impactOf("necromancer.barbed-signet");
    const barbs = (hits: number): number =>
      seen((painter) => {
        impact.paintAir(
          painter,
          strike(0.3, {
            hits: Array.from({ length: hits }, (_, index) =>
              hit({ damage: 0, at: { x: 300 + 50 * index, y: 300 } }),
            ),
          }),
        );
      }).filter((shape) => shape.name === "fillTriangle").length;
    // Two triangles a barb: its spike and its hook.
    expect(barbs(1)).toBe(3 * 2);
    expect(barbs(3)).toBe((3 + 2 + 2) * 2);
  });

  it("presses Oppressive Gaze's slab onto every body it hurt", () => {
    const impact = impactOf("necromancer.oppressive-gaze");
    const slabs = (hits: number): number =>
      seen((painter) => {
        impact.paintAir(
          painter,
          strike(0.2, {
            hits: Array.from({ length: hits }, (_, index) =>
              hit({ damage: 1, at: { x: 300 + 50 * index, y: 300 } }),
            ),
          }),
        );
      }).filter((shape) => shape.name === "fillPoints").length;
    expect(slabs(2)).toBeGreaterThan(slabs(1));
  });
});
