import { AREA_ADJACENT, AREA_EARSHOT, AREA_NEARBY, getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import {
  signatureOf,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
} from "./skill-signatures.js";
import { type Shapes, hit, nearCaster, seen, strike } from "./signatures/test-support.js";

/** The slice's twelve, and whether each has a cast look of its own (#5383). */
const CAST = {
  "monk.heal-area": true,
  "monk.healing-ring": true,
  "monk.kareis-healing-circle": true,
  "monk.heal-party": false,
  "monk.light-of-deliverance": true,
  "monk.healing-burst": false,
  "monk.healing-ribbon": false,
  "monk.infuse-health": false,
  "monk.signet-of-rejuvenation": true,
  "monk.restore-life": true,
  "monk.resurrection-chant": true,
  "monk.renew-life": true,
} as const;
const SLICE = Object.keys(CAST) as (keyof typeof CAST)[];
const CASTS = SLICE.filter((id) => CAST[id]);

/** A body a heal did something to, standing at `x`, `y`. */
function healed(x = 300, y = 300, healedFor = 110): ImpactHit {
  return hit({ at: { x, y }, damage: 0, healed: 1, healedFor });
}

/** A body a resurrection stood up, at `x`, `y`. */
function raisedAt(x = 300, y = 300): ImpactHit {
  return hit({ at: { x, y }, damage: 0, raised: true });
}

/** A body found full: every count 0. */
function full(x = 330, y = 310): ImpactHit {
  return hit({ at: { x, y }, damage: 0 });
}

/** The Monk close by the land: its hand and feet. */
const MONK = { caster: { x: 290, y: 262 }, casterFeet: { x: 290, y: 290 } };

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

/** A strike `age` s after it landed at 300, 300, its Monk by it. */
function land(age: number, at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, { ...MONK, hits: [healed(), healed(330, 310)], ...at });
}

function ground(art: ImpactArt, frame: ImpactFrame): Shapes {
  return seen((painter) => {
    art.paintGround(painter, frame);
  });
}

function air(art: ImpactArt, frame: ImpactFrame): Shapes {
  return seen((painter) => {
    art.paintAir(painter, frame);
  });
}

function everything(art: ImpactArt, frame: ImpactFrame): Shapes {
  return [...ground(art, frame), ...air(art, frame)];
}

/** The box a shape covers, world px. */
function boxOf(shape: Shapes[number]): {
  left: number;
  top: number;
  right: number;
  bottom: number;
} {
  if (shape.name === "fillCircle") {
    const [x = 0, y = 0, round = 0] = shape.args;
    return { left: x - round, top: y - round, right: x + round, bottom: y + round };
  }
  const xs = shape.args.filter((_, index) => index % 2 === 0);
  const ys = shape.args.filter((_, index) => index % 2 === 1);
  return {
    left: Math.min(...xs),
    top: Math.min(...ys),
    right: Math.max(...xs),
    bottom: Math.max(...ys),
  };
}

/** How far east of `origin` the shapes reach, px. */
function eastOf(shapes: Shapes, origin: Point): number {
  return Math.max(...shapes.map((shape) => boxOf(shape).right)) - origin.x;
}

function cast(clock: number, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 100, y: 90 },
    feet: { x: 100, y: 110 },
    beat: { phase: "casting", skillId: "x", progress: (clock % 2) / 2, seconds: 2 },
    corpses: [],
    facing: { x: 1, y: 0 },
    clock,
    reducedMotion: false,
    seed: 3,
    ...at,
  };
}

function castShapes(id: string, frame: CastFrame): Shapes {
  const art = signatureOf(id)?.cast;
  return seen((painter) => {
    art?.paintGround(painter, frame);
    art?.paintAir(painter, frame);
  });
}

describe("Healing Prayers' shared heals and resurrections (#5383)", () => {
  it.each(SLICE)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const hooks = Object.entries(signatureOf(id) ?? {})
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual(CAST[id] ? ["cast", "impact"] : ["impact"]);
    expect(impactOf(id).emptyTarget === true).toBe(id === "monk.infuse-health");
  });

  it.each([
    ["monk.heal-area", AREA_ADJACENT, (frame: ImpactFrame) => frame.at],
    ["monk.kareis-healing-circle", AREA_ADJACENT, (frame: ImpactFrame) => frame.at],
    ["monk.healing-ring", AREA_ADJACENT, (frame: ImpactFrame) => frame.casterFeet ?? frame.at],
    ["monk.healing-ribbon", AREA_NEARBY, (frame: ImpactFrame) => frame.hits[0]?.at ?? frame.at],
    ["monk.healing-burst", AREA_EARSHOT, (frame: ImpactFrame) => frame.hits[0]?.at ?? frame.at],
    ["monk.renew-life", AREA_EARSHOT, (frame: ImpactFrame) => frame.hits[0]?.at ?? frame.at],
  ] as const)("%s: spills to %d px from its origin", (id, reach, originOf) => {
    const hits =
      id === "monk.renew-life" ? [raisedAt(), healed(310, 305)] : [healed(), healed(310, 305)];
    const frame = land(0, { hits, reducedMotion: true });
    expect(eastOf(ground(impactOf(id), frame), originOf(frame))).toBeCloseTo(reach, 3);
  });

  // Infuse Health is the one that plays on a full ally: its faint band, below.
  it.each(SLICE.filter((id) => id !== "monk.infuse-health"))(
    "%s: blooms on a body a heal reached, and on nothing for a full one",
    (id) => {
      const art = impactOf(id);
      const first = id.endsWith("life") || id.endsWith("chant") ? raisedAt() : healed();
      const alone = land(0.25, { hits: [first, healed(330, 310)] });
      const withFull = land(0.25, { hits: [first, healed(330, 310), full(360, 300)] });
      expect(everything(art, withFull)).toEqual(everything(art, alone));
    },
  );

  it("runs no ribbon from a lone hit, and one to each other body healed", () => {
    const art = impactOf("monk.healing-ribbon");
    const between = (shapes: Shapes): Shapes =>
      shapes.filter((shape) => boxOf(shape).right > 330 && boxOf(shape).left < 350);
    const lone = air(art, land(0.3, { hits: [healed()] }));
    const tied = air(art, land(0.3, { hits: [healed(), healed(380, 300)] }));
    expect(between(lone)).toEqual([]);
    expect(between(tied).length).toBeGreaterThan(0);
  });

  it("opens the hollow at the Monk's heart only when the Monk paid, full ally or not", () => {
    const art = impactOf("monk.infuse-health");
    const hollows = (frame: ImpactFrame): number =>
      air(art, frame).filter(
        (shape) => shape.name === "fillCircle" && shape.args[2] === 4 && (shape.args[0] ?? 0) < 295,
      ).length;
    expect(hollows(land(0.2, { hits: [healed(360, 300)], casterPaid: 60 }))).toBe(1);
    expect(hollows(land(0.2, { hits: [full(360, 300)], casterPaid: 60 }))).toBe(1);
    expect(hollows(land(0.2, { hits: [healed(360, 300)], casterPaid: 0 }))).toBe(0);
    expect(hollows(land(1.1, { hits: [healed(360, 300)], casterPaid: 60 }))).toBe(0);
  });

  it("runs Infuse Health's band faint to a full ally, and fills it with nothing", () => {
    const art = impactOf("monk.infuse-health");
    const brightest = (frame: ImpactFrame): number =>
      Math.max(...air(art, frame).map((shape) => shape.alpha));
    const empty = land(0.2, { hits: [full(360, 300)] });
    expect(air(art, empty).length).toBeGreaterThan(0);
    expect(ground(art, empty)).toEqual([]);
    expect(brightest(empty)).toBeLessThan(brightest(land(0.2, { hits: [healed(360, 300)] })));
  });

  it("breathes the signet's second breath only on a body healed twice", () => {
    const art = impactOf("monk.signet-of-rejuvenation");
    const once = air(art, land(0.2, { hits: [hit({ damage: 0, healed: 1, healedFor: 60 })] }));
    const twice = air(art, land(0.2, { hits: [hit({ damage: 0, healed: 2, healedFor: 60 })] }));
    expect(twice.length).toBeGreaterThan(once.length);
    expect(eastOf(twice, { x: 300, y: 0 })).toBeGreaterThan(eastOf(once, { x: 300, y: 0 }));
  });

  it("plays Healing Ring at its Monk, and nothing with no Monk in view", () => {
    const art = impactOf("monk.healing-ring");
    expect(everything(art, land(0.2, { caster: undefined, casterFeet: undefined }))).toEqual([]);
    // An empty ring cast on its Monk still plays the tube and the spill over the floor.
    expect(everything(art, land(0.2, { hits: [] })).length).toBeGreaterThan(0);
  });

  it("plays Light of Deliverance as the rain when its Monk is gone", () => {
    const gone = land(0.2, { caster: undefined, casterFeet: undefined });
    expect(everything(impactOf("monk.light-of-deliverance"), gone)).toEqual(
      everything(impactOf("monk.heal-party"), gone),
    );
  });

  it("keeps the banked hand of the two elites for 20 s, and not past", () => {
    for (const id of ["monk.light-of-deliverance", "monk.healing-burst"]) {
      const art = impactOf(id);
      expect(air(art, land(19.5)).length, id).toBeGreaterThan(0);
      expect(air(art, land(20.1)), id).toEqual([]);
    }
  });

  it.each(["monk.restore-life", "monk.resurrection-chant", "monk.renew-life"])(
    "%s: rises only on a body it raised",
    (id) => {
      const art = impactOf(id);
      expect(everything(art, land(0.4, { hits: [full(300, 300)] }))).toEqual([]);
      const rise = air(art, land(0.4, { hits: [raisedAt()] }));
      expect(Math.min(...rise.map((shape) => boxOf(shape).top))).toBeLessThan(300 - 28 - 50);
    },
  );

  // The banked hand's rim is #5368's price mark, not the help, so the Monk's
  // hand is out of the frame. Resurrection Chant's cast speaks Word of
  // Healing's own arcs, so the lands are what is held to it.
  it.each(SLICE)("%s: lands running, never striking: no edge, ray or lined ring", (id) => {
    const art = impactOf(id);
    for (const age of [0.05, 0.2, 0.4, 0.8]) {
      for (const hits of [
        [healed(), healed(330, 310)],
        [raisedAt(), healed(330, 310)],
      ]) {
        const frame = land(age, { hits, caster: undefined });
        const names = new Set(everything(art, frame).map((shape) => shape.name));
        expect([...names].filter((name) => name !== "fillPoints" && name !== "fillCircle")).toEqual(
          [],
        );
      }
    }
  });

  it.each(SLICE)("%s: paints inside its bounds", (id) => {
    const art = impactOf(id);
    const box = art.bounds(300, 300, 40);
    // The signet heals its one target; the others share with the bodies by it.
    const by = id === "monk.signet-of-rejuvenation" ? [] : [healed(330, 310), healed(262, 295)];
    for (const age of [0.05, 0.2, 0.4, 0.8, 10]) {
      for (const hits of [
        [healed(), ...by],
        [raisedAt(), ...by],
      ]) {
        for (const shape of everything(art, land(age, { hits }))) {
          const at = boxOf(shape);
          expect(at.left, `${id} ${String(age)}`).toBeGreaterThanOrEqual(box.left);
          expect(at.right, `${id} ${String(age)}`).toBeLessThanOrEqual(box.right);
          expect(at.top, `${id} ${String(age)}`).toBeGreaterThanOrEqual(box.top);
          expect(at.bottom, `${id} ${String(age)}`).toBeLessThanOrEqual(box.bottom);
        }
      }
    }
  });

  it.each(SLICE)("%s: holds still under reduced motion", (id) => {
    const art = impactOf(id);
    const hits = [raisedAt(), healed(330, 310)];
    expect(everything(art, land(0.4, { hits, reducedMotion: true }))).toEqual(
      everything(art, land(0.1, { hits, reducedMotion: true })),
    );
  });

  it.each(CASTS)("%s: holds its cast still under reduced motion", (id) => {
    expect(castShapes(id, cast(1.7, { reducedMotion: true }))).toEqual(
      castShapes(id, cast(0.4, { reducedMotion: true })),
    );
  });

  it("draws Karei's circle as the cast runs, closed at the end", () => {
    const east = (progress: number): number =>
      eastOf(
        castShapes(
          "monk.kareis-healing-circle",
          cast(1, { beat: { phase: "casting", skillId: "x", progress, seconds: 2 } }),
        ),
        { x: 100, y: 0 },
      );
    // From the front, clockwise: a quarter in has not yet come round to the east.
    expect(east(0.2)).toBeLessThan(AREA_ADJACENT);
    expect(east(0.9)).toBeGreaterThanOrEqual(AREA_ADJACENT);
  });

  it.each(["monk.light-of-deliverance", "monk.healing-burst"])(
    "%s: its casterBounds hold the banked hand, the bodies a screen off (#5403)",
    (id) => {
      const art = impactOf(id);
      const hits = [healed(1400), healed(1430, 310)];
      // Past the heal: Light of Deliverance's source and bands over the Monk are the land's.
      for (const age of [2, 10, 19.9]) {
        const { near, outside } = nearCaster(art, land(age, { hits }), 40);
        expect(near, `${id} ${String(age)}`).toBeGreaterThan(0);
        expect(outside, `${id} ${String(age)}`).toEqual([]);
      }
    },
  );

  it("monk.infuse-health: its casterBounds hold the band's end and the hollow, the ally a screen off (#5403)", () => {
    const art = impactOf("monk.infuse-health");
    for (const age of [0.05, 0.2, 0.5, 0.9]) {
      for (const hits of [[healed(1400)], [full(1400, 300)]]) {
        const { near, outside } = nearCaster(art, land(age, { hits, casterPaid: 40 }), 40);
        expect(near, String(age)).toBeGreaterThan(0);
        expect(outside, String(age)).toEqual([]);
      }
    }
  });
});
