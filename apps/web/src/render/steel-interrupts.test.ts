import { describe, expect, it } from "vitest";
import { SPARK_COLOUR } from "./body-conditions.js";
import {
  signatureOf,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type Point,
  type ProjectileFrame,
} from "./skill-signatures.js";
import { ELITE_RIM, FLETCH, STEEL as ARROW_STEEL, STEEL_IRON } from "./steel-arrows.js";
import { pinBounds } from "./steel-interrupts.js";
import { IRON, SPARK, STEEL } from "./steel-vocab.js";
import { hit, marks, shot, strike, type Mark } from "./signatures/test-support.js";

/** Marksmanship board B (#5488): the seven interrupting shots. */
const SEVEN = [
  "ranger.broad-head-arrow",
  "ranger.punishing-shot",
  "ranger.savage-shot",
  "ranger.concussion-shot",
  "ranger.disrupting-shot",
  "ranger.distracting-shot",
  "ranger.magebane-shot",
] as const;
const ACCURACY = "ranger.disrupting-accuracy";
const EIGHT = [...SEVEN, ACCURACY] as const;
const ELITES = ["ranger.broad-head-arrow", "ranger.punishing-shot", "ranger.magebane-shot"];

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

const air = (id: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(id).paintAir(painter, frame);
  });
const ground = (id: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(id).paintGround(painter, frame);
  });
const both = (id: string, frame: ImpactFrame): Mark[] => [...ground(id, frame), ...air(id, frame)];
const coloured = (list: readonly Mark[], colour: number): Mark[] =>
  list.filter((mark) => mark.colour === colour);

const cut = (at: Parameters<typeof hit>[0] = {}): ImpactFrame =>
  strike(0.1, { hits: [hit({ interrupted: true, ...at })] });
const uncut = (at: Parameters<typeof hit>[0] = {}): ImpactFrame => strike(0.1, { hits: [hit(at)] });

/** The parry's spark: the pin's mark. */
const pins = (list: readonly Mark[]): Mark[] => coloured(list, SPARK);

/** The shaft's line (board A's steel body): where it enters, and its end. */
function shaftOf(id: string, frame: ImpactFrame): { entry: Point; tail: Point } {
  const shaft = air(id, frame).find(
    (mark) => mark.name === "lineBetween" && mark.colour === ARROW_STEEL,
  );
  const [entry, tail] = shaft?.points ?? [];
  if (entry === undefined || tail === undefined) {
    throw new Error(`${id} has no shaft`);
  }
  return { entry, tail };
}

/** The daze's stars' centres: the mean of each star's points. */
function dazeCentres(list: readonly Mark[]): Point[] {
  return coloured(list, SPARK_COLOUR).map((mark) => ({
    x: mark.points.reduce((sum, point) => sum + point.x, 0) / mark.points.length,
    y: mark.points.reduce((sum, point) => sum + point.y, 0) / mark.points.length,
  }));
}

function casting(progress: number, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 100, y: 100 },
    feet: { x: 100, y: 120 },
    beat: { phase: "casting", skillId: ACCURACY, progress, seconds: 1 },
    corpses: [],
    facing: { x: 1, y: 0 },
    clock: 3,
    reducedMotion: false,
    seed: 1,
    ...at,
  };
}

function readied(frame: CastFrame): Mark[] {
  const art = signatureOf(ACCURACY)?.cast;
  if (art === undefined) {
    throw new Error("Disrupting Accuracy has no cast");
  }
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** A star's reach from its centre, px. */
function reachOf(mark: Mark, centre: Point): number {
  return Math.max(
    ...mark.points.map((point) => Math.hypot(point.x - centre.x, point.y - centre.y)),
  );
}

describe("the steel interrupts (#5488)", () => {
  it.each(SEVEN)("%s has a flight and a land, and no cast", (id) => {
    expect(Object.keys(signatureOf(id) ?? {}).sort()).toEqual(["impact", "projectile"]);
  });

  it("gives Disrupting Accuracy a cast and a land, and no flight", () => {
    expect(Object.keys(signatureOf(ACCURACY) ?? {}).sort()).toEqual(["cast", "impact"]);
  });

  it.each(EIGHT)("%s pins only with interrupted, in place of the chest strike", (id) => {
    expect(pins(air(id, uncut()))).toEqual([]);
    expect(pins(air(id, cut())).length).toBeGreaterThan(0);
    const chest = shaftOf("ranger.savage-shot", uncut()).entry;
    const pinned = shaftOf(id, cut()).entry;
    // Off the chest: up to the hand, and out to the rim.
    expect(pinned.y).toBeLessThan(chest.y);
    expect(Math.hypot(pinned.x - chest.x, pinned.y - chest.y)).toBeGreaterThan(10);
    // One shaft, never the chest's as well.
    expect(
      air(id, cut()).filter((mark) => mark.name === "lineBetween" && mark.colour === ARROW_STEEL),
    ).toHaveLength(1);
  });

  it("draws board A's chest strike for an uncut hit", () => {
    const chest = shaftOf("ranger.savage-shot", uncut()).entry;
    // In the body, back along the line to the Ranger at x 200, y 260.
    expect(chest.x).toBeLessThan(300);
    expect(chest.y).toBeLessThan(300 - 28 * 0.5);
  });

  it.each(SEVEN)("%s dazes from the hand with a pin, from the chest without", (id) => {
    expect(dazeCentres(air(id, cut()))).toEqual([]);
    const at = (frame: ImpactFrame) => dazeCentres(air(id, frame))[0];
    const fromHand = at(strike(0.01, { hits: [hit({ interrupted: true, applied: ["dazed"] })] }));
    const fromChest = at(strike(0.01, { hits: [hit({ applied: ["dazed"] })] }));
    if (fromHand === undefined || fromChest === undefined) {
      throw new Error(`${id} drew no daze`);
    }
    const hand = shaftOf(id, cut()).entry;
    expect(Math.hypot(fromHand.x - hand.x, fromHand.y - hand.y)).toBeLessThan(4);
    expect(Math.hypot(fromHand.x - fromChest.x, fromHand.y - fromChest.y)).toBeGreaterThan(5);
  });

  it("throws the daze up to the head in 400 ms, then leaves the renderer's cue alone", () => {
    const at = (age: number) =>
      air(
        "ranger.broad-head-arrow",
        strike(age, { hits: [hit({ interrupted: true, applied: ["dazed"] })] }),
      );
    const late = dazeCentres(at(0.35));
    expect(late.length).toBe(3);
    for (const centre of late) {
      expect(centre.y).toBeLessThan(300 - 28 + 4);
    }
    expect(dazeCentres(at(0.42))).toEqual([]);
  });

  it("bites a second time only for Disrupting Shot, with damage 2 and a cut", () => {
    const bites = (id: string, frame: ImpactFrame) =>
      coloured(air(id, frame), STEEL).filter((mark) => mark.name === "fillPoints");
    const plain = bites("ranger.disrupting-shot", cut()).length;
    expect(bites("ranger.disrupting-shot", cut({ damage: 2 })).length).toBe(plain + 1);
    expect(bites("ranger.disrupting-shot", uncut({ damage: 2 }))).toEqual(
      bites("ranger.disrupting-shot", uncut()),
    );
    for (const id of EIGHT.filter((other) => other !== "ranger.disrupting-shot")) {
      expect(air(id, cut({ damage: 2 })), id).toEqual(air(id, cut()));
    }
  });

  it("pushes only Punishing Shot, at 1, cut or not", () => {
    for (const id of EIGHT) {
      for (const frame of [cut(), uncut()]) {
        const iron = coloured(ground(id, frame), STEEL_IRON).map((mark) => mark.width);
        expect(iron, id).toEqual(id === "ranger.punishing-shot" ? [3.2] : []);
      }
    }
  });

  it("strikes Concussion Shot at 0.85 without a cut, and pins it full size with one", () => {
    const length = (id: string, frame: ImpactFrame) => {
      const { entry, tail } = shaftOf(id, frame);
      return Math.hypot(tail.x - entry.x, tail.y - entry.y);
    };
    expect(length("ranger.concussion-shot", uncut())).toBeCloseTo(
      length("ranger.savage-shot", uncut()) * 0.85,
      5,
    );
    expect(length("ranger.concussion-shot", cut())).toBeCloseTo(
      length("ranger.savage-shot", cut()),
      5,
    );
  });

  it("lands Disrupting Accuracy only on its rider's cut, damage 0 or not", () => {
    expect(both(ACCURACY, strike(0.1, { hits: [] }))).toEqual([]);
    expect(both(ACCURACY, uncut({ damage: 0 }))).toEqual([]);
    expect(pins(air(ACCURACY, cut({ damage: 0 }))).length).toBeGreaterThan(0);
  });

  it("rims only the three elites' heads gold", () => {
    const far: ProjectileFrame = shot(3, { from: { x: -900, y: 0 }, at: { x: 100, y: 0 } });
    for (const id of SEVEN) {
      const art = signatureOf(id)?.projectile;
      const flying = marks((painter) => {
        art?.paintGround(painter, far);
        art?.paintAir(painter, far);
      });
      expect(coloured(flying, FLETCH).length, id).toBeGreaterThan(0);
      expect(coloured(flying, ELITE_RIM).length > 0, id).toBe(ELITES.includes(id));
    }
  });

  it("draws the same pin on every row, and with any damage", () => {
    const pinOf = (id: string, damage: number) => {
      const list = air(id, cut({ damage }));
      return { shaft: shaftOf(id, cut({ damage })), spark: pins(list) };
    };
    const baseline = pinOf("ranger.savage-shot", 1);
    for (const id of EIGHT) {
      for (const damage of id === "ranger.disrupting-shot" ? [1] : [0, 1, 3]) {
        expect(pinOf(id, damage), `${id} ${String(damage)}`).toEqual(baseline);
      }
    }
  });

  it.each(EIGHT)("%s keeps inside its bounds and under r+8 over the head", (id) => {
    const everything = { interrupted: true, damage: 2, applied: ["dazed"] };
    for (const tall of [14, 28]) {
      for (const caster of [
        { x: 200, y: 260 },
        { x: 300, y: 500 },
        { x: 300, y: 100 },
        { x: 420, y: 300 },
        undefined,
      ]) {
        for (const interrupted of [true, false]) {
          const foe = hit({ tall, ...everything, interrupted, facing: { x: 0, y: 1 } });
          for (const age of [0.02, 0.1, 0.2, 0.35, 0.45]) {
            for (const reducedMotion of [false, true]) {
              const frame = strike(age, { hits: [foe], caster, radius: 14, reducedMotion });
              const box = pinBounds(300, 300, 14);
              for (const point of both(id, frame).flatMap((mark) => mark.points)) {
                expect(point.x).toBeGreaterThanOrEqual(box.left);
                expect(point.x).toBeLessThanOrEqual(box.right);
                expect(point.y).toBeGreaterThanOrEqual(box.top);
                expect(point.y).toBeLessThanOrEqual(box.bottom);
                expect(point.y, `${id} ${String(age)}`).toBeGreaterThanOrEqual(300 - tall - 8);
              }
            }
          }
        }
      }
    }
  });

  it.each(EIGHT)("%s holds one frame under reduced motion", (id) => {
    const everything = hit({ interrupted: true, damage: 2, applied: ["dazed"] });
    const still = (age: number) =>
      both(id, strike(age, { hits: [everything], reducedMotion: true }));
    expect(still(0.02)).toEqual(still(0.12));
  });

  it("keeps the readied spark three stars, iron, steel and the green heart (#5516)", () => {
    for (const progress of [0, 0.5, 0.9, 1]) {
      const painted = readied(casting(progress));
      const radius = 3 + 4 * progress;
      expect(painted.map((mark) => [mark.name, mark.colour, mark.alpha])).toEqual([
        ["fillPoints", IRON, 1],
        ["fillPoints", STEEL, 1],
        ["fillPoints", FLETCH, 1],
      ]);
      expect(painted.map((mark) => reachOf(mark, casting(progress).hand))).toEqual([
        expect.closeTo(radius + 1.1, 5),
        expect.closeTo(radius, 5),
        expect.closeTo(radius * 0.42, 5),
      ]);
    }
  });

  it("grows the readied spark from 3 to 7 px with the cast, and lets it go", () => {
    const spark = (frame: CastFrame) => {
      const outer = coloured(readied(frame), STEEL)[0];
      return outer === undefined ? 0 : reachOf(outer, frame.hand);
    };
    expect(spark(casting(0))).toBeCloseTo(3, 5);
    expect(spark(casting(0.5))).toBeCloseTo(5, 5);
    expect(spark(casting(1))).toBeCloseTo(7, 5);
    expect(coloured(readied(casting(0.5)), FLETCH).length).toBeGreaterThan(0);
    expect(spark(casting(0.2, { reducedMotion: true }))).toBeCloseTo(7, 5);
    expect(
      readied(
        casting(0, { beat: { phase: "stopped", skillId: ACCURACY, since: 0.01, progress: 0.3 } }),
      ),
    ).toEqual([]);
    expect(
      readied(casting(0, { beat: { phase: "released", skillId: ACCURACY, since: 0.2 } })),
    ).toEqual([]);
  });
});
