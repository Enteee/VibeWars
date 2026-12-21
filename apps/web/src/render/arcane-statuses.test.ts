import { getSkill, SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { slotOf, type PaneKind } from "./arcane-statuses.js";
import { ARCANE_PANE } from "./arcane-vocab.js";
import {
  onBodyOf,
  ownStatusesOf,
  signatureOf,
  type ImpactFrame,
  type OnBodyArt,
  type OnBodyFrame,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { SATURATED_BLUE } from "./water-strikes.js";
import {
  bodyArt,
  bodyShapes,
  fillRecorder,
  hit,
  hueOf,
  onBody,
  recorder,
  seen,
  statusOf,
  strike,
  type Shapes,
} from "./signatures/test-support.js";

/** The slice's sixteen, their kind and the hooks the card gives each (#5361). */
const HEXES = {
  "mesmer.backfire": { kind: "whole", hooks: ["onBody", "impact"] },
  "mesmer.empathy": { kind: "whole", hooks: ["onBody", "impact"] },
  "mesmer.wastrels-worry": { kind: "cocked", hooks: ["onBody", "impact"] },
  "mesmer.wastrels-demise": { kind: "whole", hooks: ["onBody", "impact"] },
  "mesmer.mind-wrack": { kind: "whole", hooks: ["onBody", "impact"] },
  "mesmer.overload": { kind: "whole", hooks: ["cast", "onBody", "impact"] },
  "mesmer.diversion": { kind: "cocked", hooks: ["onBody"] },
  "mesmer.shame": { kind: "cocked", hooks: ["onBody", "impact"] },
  "mesmer.guilt": { kind: "cocked", hooks: ["onBody", "impact"] },
  "mesmer.mistrust": { kind: "cocked", hooks: ["onBody", "impact"] },
  "mesmer.ignorance": { kind: "frosted", hooks: ["onBody"] },
  "mesmer.panic": { kind: "whole", hooks: ["onBody", "impact"] },
  "mesmer.enchanters-conundrum": { kind: "frosted", hooks: ["cast", "onBody", "impact"] },
  "mesmer.price-of-pride": { kind: "cocked", hooks: ["onBody"] },
  "mesmer.power-flux": { kind: "frosted", hooks: ["onBody"] },
  "mesmer.visions-of-regret": { kind: "whole", hooks: ["onBody", "impact"] },
} as const satisfies Record<string, { kind: PaneKind; hooks: readonly string[] }>;
const SLICE = Object.keys(HEXES) as (keyof typeof HEXES)[];
/** The hexes whose trigger is an impact on the wearer, hurt. */
const TRIGGERS = [
  "mesmer.backfire",
  "mesmer.empathy",
  "mesmer.wastrels-worry",
  "mesmer.wastrels-demise",
  "mesmer.mind-wrack",
  "mesmer.mistrust",
  "mesmer.visions-of-regret",
] as const;
/** The worn pane's frosted lilac. */
const FROST = 0xc8b8d8;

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

/** The points of every shape, a circle by its centre and its extent. */
function pointsOf(shapes: Shapes): Point[] {
  return shapes.flatMap((shape) => {
    if (shape.name === "fillCircle" || shape.name === "strokeCircle") {
      const [x = 0, y = 0, round = 0] = shape.args;
      return [
        { x: x - round, y: y - round },
        { x: x + round, y: y + round },
      ];
    }
    const xs = shape.args.filter((_, index) => index % 2 === 0);
    return xs.map((x, index) => ({ x, y: shape.args[index * 2 + 1] ?? 0 }));
  });
}

/** The first pane a worn hex paints: its fill colour and its corners. */
function paneOf(art: OnBodyArt, frame: OnBodyFrame): { colour: number; corners: Point[] } {
  let colour = -1;
  let found: { colour: number; corners: Point[] } | undefined;
  const painter: SignaturePainter = {
    ...recorder(),
    fillStyle: (fill: number) => {
      colour = fill;
    },
    fillPoints: (points: readonly Point[]) => {
      found ??= { colour, corners: [...points] };
    },
  };
  art.paintOver(painter, frame);
  if (found === undefined) {
    throw new Error("no pane");
  }
  return found;
}

describe("Domination Magic's hexes (#5361)", () => {
  it.each(SLICE)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const signature = signatureOf(id) ?? {};
    const hooks = Object.entries(signature)
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual([...HEXES[id].hooks].sort());
  });

  it("wears each pane on the body of the one skill that applies it", () => {
    for (const id of SLICE) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("gives each of the sixteen a pane of its own", () => {
    const arts = SLICE.map((id) => bodyArt(id));
    expect(new Set(arts).size).toBe(SLICE.length);
  });

  it.each(SLICE)("%s: hangs the card's kind of pane at its slot in the stack", (id) => {
    const kind = HEXES[id].kind;
    const frame = onBody(12, { radius: 14, tall: 42 });
    const { colour, corners } = paneOf(bodyArt(id), frame);
    const [topLeft = { x: 0, y: 0 }, topRight = { x: 0, y: 0 }] = corners;
    const lean = Math.atan2(topRight.y - topLeft.y, topRight.x - topLeft.x);
    expect(colour, id).toBe(kind === "frosted" ? FROST : ARCANE_PANE);
    // The cocked pane leans hard, the whole one barely, the frosted not at all.
    if (kind === "cocked") {
      expect(lean, id).toBeGreaterThan(0.25);
    } else {
      expect(lean, id).toBeLessThan(0.15);
    }
    const middle = {
      x: corners.reduce((sum, point) => sum + point.x, 0) / corners.length,
      y: corners.reduce((sum, point) => sum + point.y, 0) / corners.length,
    };
    const slot = slotOf(frame, kind);
    expect(Math.hypot(middle.x - slot.x, middle.y - slot.y), id).toBeLessThan(0.01);
  });

  it("fans the stack: whole in front, cocked behind it, frosted at the back, up and left", () => {
    const body = { at: { x: 200, y: 300 }, tall: 42, radius: 14 };
    const whole = slotOf(body, "whole");
    const cocked = slotOf(body, "cocked");
    const frosted = slotOf(body, "frosted");
    expect(cocked.x).toBeCloseTo(whole.x - 2.4);
    expect(cocked.y).toBeCloseTo(whole.y - 2.6);
    expect(frosted.x).toBeCloseTo(cocked.x - 2.4);
    expect(frosted.y).toBeLessThan(cocked.y);
  });

  it.each(SLICE)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
    expect(bodyShapes(art, onBody(20))).toEqual([]);
  });

  it.each(SLICE)("%s: lays nothing on the ground while worn", (id) => {
    const art = bodyArt(id);
    expect(seen((painter) => art.paintUnder(painter, onBody(12)))).toEqual([]);
  });

  it.each(SLICE)("%s: holds one still frame under reduced motion", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Shapes =>
      bodyShapes(art, onBody(clock, { reducedMotion: true }));
    expect(still(10.05).length).toBeGreaterThan(0);
    expect(still(10.05)).toEqual(still(14.2));
  });

  it.each(SLICE)("%s: paints inside its bounds, on a body of any size", (id) => {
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
          for (const point of pointsOf(shapes)) {
            const what = `${id} r ${String(radius)} tall ${String(tall)}`;
            expect(point.x, what).toBeGreaterThanOrEqual(box.left);
            expect(point.x, what).toBeLessThanOrEqual(box.right);
            expect(point.y, what).toBeGreaterThanOrEqual(box.top);
            expect(point.y, what).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });

  it.each(SLICE)("%s: reaches no higher than r+6 over the body's top, under the bar", (id) => {
    for (const tall of [14, 42]) {
      for (const clock of [10.1, 10.5, 12, 15.9]) {
        const frame = onBody(clock, { radius: 14, tall });
        const shapes = [
          ...bodyShapes(bodyArt(id), frame),
          ...[0.1, 0.4, 0.8].flatMap((t) => seen((painter) => endOf(id).paint(painter, frame, t))),
        ];
        for (const shape of shapes) {
          const [, cy = 0, round = 0] = shape.args;
          const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
          const ys = circle ? [cy - round] : shape.args.filter((_, index) => index % 2 === 1);
          expect(Math.min(...ys), `${id} ${shape.name}`).toBeGreaterThanOrEqual(300 - tall - 6);
        }
      }
    }
  });

  it.each(SLICE)("%s: ends in a short beat; under reduced motion it only fades", (id) => {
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

  it("shatters a cocked pane at its end, and dissolves a whole one", () => {
    const shards = (id: string): number =>
      seen((painter) => endOf(id).paint(painter, onBody(12.3), 0.3)).filter(
        (shape) => shape.name === "fillTriangle",
      ).length;
    expect(shards("mesmer.diversion")).toBeGreaterThan(0);
    expect(shards("mesmer.price-of-pride")).toBeGreaterThan(0);
    expect(shards("mesmer.backfire")).toBe(0);
    expect(shards("mesmer.ignorance")).toBe(0);
  });

  it.each(SLICE)("%s: never fills a large saturated red or blue", (id) => {
    const painter = fillRecorder();
    const signature = signatureOf(id);
    for (const reducedMotion of [false, true]) {
      for (const clock of [10, 10.1, 12, 15.9]) {
        const frame = onBody(clock, { reducedMotion, radius: 14, tall: 42 });
        signature?.onBody?.paintUnder(painter, frame);
        signature?.onBody?.paintOver(painter, frame);
        signature?.onBody?.end?.paint(painter, frame, 0.3);
      }
      for (const age of [0.05, 0.15, 0.3, 0.45]) {
        for (const hits of [
          [hit({ damage: 1, marked: true }), hit({ damage: 1, at: { x: 330, y: 300 } })],
          [],
        ]) {
          const frame = strike(age, { reducedMotion, hits, energy: true });
          signature?.impact?.paintGround(painter, frame);
          signature?.impact?.paintAir(painter, frame);
        }
      }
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
      const red = (hue >= 340 || hue <= 15) && saturation > 0.6;
      expect(blue || red, `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)}`).toBe(
        false,
      );
    }
  });
});

describe("The trigger (#5361)", () => {
  it.each(TRIGGERS)("%s: the cast's own marked hit, with no damage, paints nothing", (id) => {
    const frames = [0.05, 0.15, 0.3].map((age) =>
      strike(age, { hits: [hit({ marked: true, damage: 0 })] }),
    );
    expect(impactShapes(id, frames)).toEqual([]);
  });

  it.each(TRIGGERS)("%s: draws inside its life, and nothing after it", (id) => {
    const life = impactOf(id).life(strike(0));
    for (const age of [0, 0.1, 0.3, life - 0.05]) {
      expect(impactShapes(id, [strike(age)]).length, `${id} at ${String(age)}`).toBeGreaterThan(0);
    }
    for (const reducedMotion of [false, true]) {
      expect(impactShapes(id, [strike(life + 0.01, { reducedMotion })])).toEqual([]);
    }
  });

  it.each(TRIGGERS)("%s: holds the trigger still under reduced motion", (id) => {
    const still = (age: number): Shapes => impactShapes(id, [strike(age, { reducedMotion: true })]);
    expect(still(0.02).length).toBeGreaterThan(0);
    expect(still(0.02)).toEqual(still(0.12));
  });

  it("Backfire with its caster far away draws nothing near it, and shatters on the hit", () => {
    const caster = { x: 600, y: 100 };
    const target = { x: 200, y: 300 };
    const frames = [0.05, 0.15, 0.3].map((age) =>
      strike(age, {
        caster,
        casterFeet: { x: 600, y: 140 },
        radius: 14,
        hits: [hit({ damage: 1, at: target, tall: 42 })],
      }),
    );
    const shapes = impactShapes("mesmer.backfire", frames);
    expect(shapes.length).toBeGreaterThan(0);
    for (const point of pointsOf(shapes)) {
      expect(Math.hypot(point.x - caster.x, point.y - caster.y)).toBeGreaterThan(40);
    }
    // The shards fly from the hex slot into the head.
    const slot = slotOf({ at: target, tall: 42, radius: 14 }, "whole");
    const shards = shapes.filter((shape) => shape.name === "fillTriangle");
    expect(shards.length).toBeGreaterThan(0);
    for (const shard of shards) {
      const [x = 0, y = 0] = shard.args;
      expect(Math.hypot(x - slot.x, y - slot.y)).toBeLessThan(30);
    }
  });

  it.each(["mesmer.mistrust", "mesmer.wastrels-worry"])(
    "%s: its end and its trigger together shatter one pane, not two",
    (id) => {
      const at = { x: 200, y: 300 };
      for (const reducedMotion of [false, true]) {
        const end = (painter: SignaturePainter): void =>
          endOf(id).paint(painter, onBody(12.3, { at, tall: 28, reducedMotion }), 0.3);
        const fired = strike(reducedMotion ? 0.02 : 0.15, {
          hits: [hit({ damage: 1, at, tall: 28 })],
          reducedMotion,
        });
        // Shards fly and panes are filled points: a second pane would add either.
        const shards = (shapes: Shapes): number =>
          shapes.filter((shape) => shape.name === "fillTriangle" || shape.name === "fillPoints")
            .length;
        const alone = seen(end);
        const both = seen((painter) => {
          end(painter);
          impactOf(id).paintAir(painter, fired);
        });
        expect(shards(alone)).toBeGreaterThan(0);
        expect(shards(both)).toBe(shards(alone));
        expect(both.length).toBeGreaterThan(alone.length);
      }
    },
  );

  it("Wastrel's Worry echoes to the adjacent foes it hurt; Backfire has no echo", () => {
    const hits = [hit({ damage: 1 }), hit({ damage: 1, at: { x: 340, y: 310 } })];
    const rings = (id: string): number =>
      impactShapes(id, [strike(0.2, { hits })]).filter(
        (shape) => shape.name === "strokeCircle" && (shape.args[2] ?? 0) > 8,
      ).length;
    expect(rings("mesmer.wastrels-worry")).toBeGreaterThan(0);
    expect(rings("mesmer.backfire")).toBe(0);
  });

  it("Overload with no damaged hit paints the plain forming; with one, the cracked pane and the echo", () => {
    const rings = (shapes: Shapes): number =>
      shapes.filter((shape) => shape.name === "strokeCircle" && (shape.args[2] ?? 0) > 8).length;
    const shards = (shapes: Shapes): number =>
      shapes.filter((shape) => shape.name === "fillTriangle").length;
    const plain = impactShapes("mesmer.overload", [
      strike(0.15, { hits: [hit({ marked: true, damage: 0 })] }),
    ]);
    expect(plain.length).toBeGreaterThan(0);
    expect(rings(plain)).toBe(0);
    expect(shards(plain)).toBe(0);
    const hurt = impactShapes("mesmer.overload", [
      strike(0.15, {
        hits: [hit({ marked: true, damage: 1 }), hit({ damage: 1, at: { x: 330, y: 305 } })],
      }),
    ]);
    expect(rings(hurt)).toBeGreaterThan(0);
    expect(shards(hurt)).toBeGreaterThan(0);
  });

  it("Enchanter's Conundrum shatters on the damaged hits only", () => {
    const shards = (damage: number): number =>
      impactShapes("mesmer.enchanters-conundrum", [
        strike(0.15, { hits: [hit({ marked: true, damage })] }),
      ]).filter((shape) => shape.name === "fillTriangle").length;
    expect(shards(0)).toBe(0);
    expect(shards(1)).toBeGreaterThan(0);
  });

  it.each(["mesmer.guilt", "mesmer.shame"])(
    "%s: with no hits paints the arriving motes at the caster only when it gained energy",
    (id) => {
      const caster = { x: 200, y: 260 };
      const frames = (energy: boolean): ImpactFrame[] =>
        [0.05, 0.2, 0.4].map((age) => strike(age, { caster, hits: [], energy }));
      const arrival = impactShapes(id, frames(true));
      expect(arrival.length).toBeGreaterThan(0);
      for (const point of pointsOf(arrival)) {
        expect(Math.hypot(point.x - caster.x, point.y - caster.y)).toBeLessThan(20);
      }
      expect(impactShapes(id, frames(false))).toEqual([]);
      // The cast's own marked hit is not the trigger.
      expect(
        impactShapes(id, [strike(0.2, { energy: true, hits: [hit({ marked: true, damage: 0 })] })]),
      ).toEqual([]);
    },
  );

  it("Panic's cast links the foes it hexed for its beat, and nothing for one", () => {
    const link = (count: number, age = 0.15): Shapes =>
      impactShapes("mesmer.panic", [
        strike(age, {
          hits: Array.from({ length: count }, (_, index) =>
            hit({ marked: true, damage: 0, at: { x: 300 + 40 * index, y: 300 } }),
          ),
        }),
      ]);
    expect(link(1)).toEqual([]);
    expect(link(3).length).toBeGreaterThan(0);
    expect(link(3, 0.55)).toEqual([]);
  });

  it.each(["mesmer.overload", "mesmer.enchanters-conundrum"])(
    "%s: glints at the hand only while it is cast",
    (id) => {
      const cast = signatureOf(id)?.cast;
      const frame = (phase: "casting" | "released") => ({
        hand: { x: 100, y: 100 },
        feet: { x: 100, y: 120 },
        beat:
          phase === "casting"
            ? { phase, skillId: id, progress: 0.5, seconds: 1 }
            : { phase, skillId: id, since: 0.1 },
        corpses: [],
        facing: { x: 1, y: 0 },
        clock: 3,
        reducedMotion: false,
        seed: 1,
      });
      expect(seen((painter) => cast?.paintAir(painter, frame("casting"))).length).toBeGreaterThan(
        0,
      );
      expect(seen((painter) => cast?.paintAir(painter, frame("released")))).toEqual([]);
    },
  );
});
