import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { CastBeat } from "./attack-clock.js";
import { VIEW_SQUASH } from "./camera.js";
import { FIZZLE_SECONDS, FLASH_SECONDS } from "./cast-beats.js";
import { AIR_CAP, STILL_FLASH } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import { hit, inkOf, marks, onBody, strike, type Mark } from "./signatures/test-support.js";
import {
  onBodyOf,
  signatureOf,
  type CastArt,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyArt,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import { paintRakes } from "./steel-bonds.js";
import { castHand, PET_RADIUS, ridgeOf, ROUSE_LIFE, tendLength } from "./steel-companions.js";
import { TAWNY, TAWNY_LIT } from "./steel-pounces.js";
import {
  creatureSlices,
  LYING_LIFTS,
  STACK_HEIGHT,
  STACK_STEP,
  stackLifts,
} from "./sprite-stack.js";
import { ELITE_GOLD, overBand } from "./steel-vocab.js";

const COMFORT = "ranger.comfort-animal";
const REVIVE = "ranger.revive-animal";
const COMPANIONSHIP = "ranger.companionship";
const HEAL_AS_ONE = "ranger.heal-as-one";
const FOUR = [COMFORT, REVIVE, COMPANIONSHIP, HEAL_AS_ONE] as const;

/** The Ranger's feet and her pet's, px. */
const RANGER = { x: 200, y: 300 };
const PET = { x: 240, y: 310 };
const EAST = { x: 1, y: 0 };
const NORTH = { x: 0, y: -1 };
const WEST = { x: -1, y: 0 };
/** The wolf's standing height, and a player's standing and knocked down, px. */
const PET_TALL = stackLifts(creatureSlices("beast", "stand") ?? []) * STACK_STEP * PET_RADIUS;
const STANDING = STACK_HEIGHT * ACTOR_RADIUS;
const LYING = LYING_LIFTS * STACK_STEP * ACTOR_RADIUS;

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function castOf(id: string): CastArt {
  const art = signatureOf(id)?.cast;
  if (art === undefined) {
    throw new Error(`${id} has no cast`);
  }
  return art;
}

/** The pet's hit, healed unless told. */
function petHit(at: Partial<ImpactHit> = {}): ImpactHit {
  return hit({ at: PET, tall: PET_TALL, facing: EAST, healed: 1, healedFor: 104, ...at });
}

/** The Ranger's own hit, healed. */
function rangerHit(at: Partial<ImpactHit> = {}): ImpactHit {
  return hit({ at: RANGER, tall: STANDING, facing: EAST, healed: 1, healedFor: 102, ...at });
}

function landing(
  age: number,
  hits: readonly ImpactHit[],
  at: Partial<ImpactFrame> = {},
): ImpactFrame {
  return strike(age, {
    at: hits[0]?.at ?? RANGER,
    radius: ACTOR_RADIUS,
    caster: { x: RANGER.x + 10, y: RANGER.y - 20 },
    casterFeet: RANGER,
    hits,
    ...at,
  });
}

function ground(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter) => impactOf(id).paintGround(painter, frame));
}

function air(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter) => impactOf(id).paintAir(painter, frame));
}

function points(painted: readonly Mark[]): Point[] {
  return painted.flatMap((mark) => mark.points);
}

function shown(painted: readonly Mark[]): Mark[] {
  return painted.filter((mark) => mark.alpha > 0);
}

function gold(painted: readonly Mark[]): Mark[] {
  return shown(painted).filter((mark) => mark.colour === ELITE_GOLD);
}

function inside(p: Point, box: Box): boolean {
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

function castFrame(beat: CastBeat, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: RANGER.x + 12, y: RANGER.y - 22 },
    feet: RANGER,
    facing: EAST,
    beat,
    corpses: [],
    clock: 3,
    reducedMotion: false,
    seed: 7,
    ...at,
  };
}

function cast(id: string, frame: CastFrame): Mark[] {
  return marks((painter) => {
    castOf(id).paintGround(painter, frame);
    castOf(id).paintAir(painter, frame);
  });
}

const casting = (id: string, progress: number): CastBeat => ({
  phase: "casting",
  skillId: id,
  progress,
  seconds: 1,
});

describe("the companions' hooks (#5682)", () => {
  it.each(FOUR)("%s has a cast and an impact and no other hook", (id) => {
    const signature = signatureOf(id);
    expect(signature?.cast).toBeDefined();
    expect(signature?.impact).toBeDefined();
    for (const hook of ["spiritBody", "onBody", "groundAura", "groundPulse", "projectile"]) {
      expect(signature !== undefined && hook in signature).toBe(false);
    }
    const art = impactOf(id);
    expect("casterBounds" in art).toBe(false);
    expect("emptyTarget" in art).toBe(false);
  });

  it("gives hit boxes to Revive Animal and Heal as One only", () => {
    expect("hitBounds" in impactOf(REVIVE)).toBe(true);
    expect("hitBounds" in impactOf(HEAL_AS_ONE)).toBe(true);
    expect("hitBounds" in impactOf(COMFORT)).toBe(false);
    expect("hitBounds" in impactOf(COMPANIONSHIP)).toBe(false);
  });

  it("gives Charm Animal, never cast, no entry", () => {
    expect(signatureOf("ranger.charm-animal")).toBeUndefined();
  });
});

describe("the cast", () => {
  it("draws the same strokes for all four ids", () => {
    const drawn = FOUR.map((id) => JSON.stringify(cast(id, castFrame(casting(id, 0.4)))));
    expect(new Set(drawn).size).toBe(1);
    expect(gold(cast(HEAL_AS_ONE, castFrame(casting(HEAL_AS_ONE, 0.4))))).toEqual([]);
  });

  it("gathers its ticks into the hand as the bar fills, from 8 px out to 1.5", () => {
    const hand = castHand(RANGER, EAST);
    const reach = (progress: number): number[] =>
      points(
        cast(COMFORT, castFrame(casting(COMFORT, progress))).filter(
          (mark) => mark.name !== "fillCircle" && mark.name !== "strokeCircle",
        ),
      ).map((p) => Math.hypot(p.x - hand.x, p.y - hand.y));
    expect(Math.max(...reach(0))).toBeCloseTo(8, 1);
    expect(Math.max(...reach(1))).toBeCloseTo(4.5, 1);
    expect(Math.min(...reach(1))).toBeCloseTo(1.5, 1);
  });

  it("stands its hand point ahead of the feet and keeps inside her r+8", () => {
    const hand = castHand(RANGER, EAST);
    expect(hand).toEqual({ x: RANGER.x + 0.8 * ACTOR_RADIUS, y: RANGER.y - 2.5 });
    for (const p of points(cast(COMFORT, castFrame(casting(COMFORT, 0))))) {
      expect(Math.hypot(p.x - RANGER.x, p.y - RANGER.y)).toBeLessThanOrEqual(ACTOR_RADIUS + 8);
    }
  });

  it("fades released over the flash and stopped over the fizzle", () => {
    const released = (since: number): Mark[] =>
      shown(cast(COMFORT, castFrame({ phase: "released", skillId: COMFORT, since })));
    const stopped = (since: number): Mark[] =>
      shown(cast(COMFORT, castFrame({ phase: "stopped", skillId: COMFORT, since, progress: 0.3 })));
    expect(released(0.05).length).toBeGreaterThan(0);
    expect(released(FLASH_SECONDS)).toEqual([]);
    expect(stopped(0.1).length).toBeGreaterThan(0);
    expect(stopped(FIZZLE_SECONDS)).toEqual([]);
  });

  it("holds its end state under reduced motion", () => {
    const still = cast(COMFORT, castFrame(casting(COMFORT, 0.1), { reducedMotion: true }));
    expect(still).toEqual(cast(COMFORT, castFrame(casting(COMFORT, 1))));
  });
});

describe("the tend", () => {
  it("lies across the Ranger's chest along her facing, at her size", () => {
    const tend = points(air(COMPANIONSHIP, landing(0.4, [rangerHit()])));
    const xs = tend.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(tendLength(ACTOR_RADIUS));
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(tendLength(ACTOR_RADIUS) + 4);
    // The hand leads east, where she faces.
    const hand = air(COMPANIONSHIP, landing(0.3, [rangerHit()])).find(
      (mark) => mark.name === "fillCircle",
    );
    expect(hand?.points[0]?.x ?? 0).toBeGreaterThan(RANGER.x);
  });

  it("lies along the pet's spine head to tail, at its size", () => {
    const tend = points(air(COMFORT, landing(0.4, [petHit()])));
    const xs = tend.map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(tendLength(ACTOR_RADIUS));
    // The pet faces east, so the hand runs west, to its tail.
    const hand = air(COMFORT, landing(0.3, [petHit()])).find((mark) => mark.name === "fillCircle");
    expect(hand?.points[0]?.x ?? Infinity).toBeLessThan(PET.x);
  });

  it("draws nothing when whose body it is cannot be read", () => {
    expect(air(COMFORT, landing(0.2, [petHit()], { casterFeet: undefined }))).toEqual([]);
  });

  it("draws the same strokes for any amount healed", () => {
    const a = air(COMPANIONSHIP, landing(0.3, [petHit({ healedFor: 1 })]));
    const b = air(COMPANIONSHIP, landing(0.3, [petHit({ healedFor: 500 })]));
    expect(a).toEqual(b);
  });

  it("is gone by the air cap", () => {
    expect(shown(air(COMFORT, landing(AIR_CAP, [petHit()])))).toEqual([]);
    expect(shown(air(COMFORT, landing(0.5, [petHit()]))).length).toBeGreaterThan(0);
  });

  it("is tawny and never on a raised hit alone", () => {
    expect(air(COMFORT, landing(0.3, [petHit({ healed: 0, raised: true, dead: true })]))).toEqual(
      [],
    );
    expect(shown(air(COMFORT, landing(0.3, [petHit()]))).map((mark) => mark.colour)).toContain(
      TAWNY,
    );
  });
});

describe("the rouse", () => {
  const raised = (at: Point = PET): ImpactHit =>
    petHit({ at, healed: 0, healedFor: 0, raised: true, dead: true });

  it("flings a ring out at a raised pet's feet, though it reads dead", () => {
    const ring = ground(COMFORT, landing(0.5, [raised()]));
    expect(ring.length).toBeGreaterThan(0);
    const xs = points(ring).map((p) => p.x);
    expect(Math.max(...xs)).toBeCloseTo(PET.x + PET_RADIUS + 7, 0);
  });

  it("draws one for each pet Revive Animal raised, and nothing with no hit", () => {
    const one = ground(REVIVE, landing(0.3, [raised()])).length;
    const three = ground(
      REVIVE,
      landing(0.3, [raised(), raised({ x: 150, y: 280 }), raised({ x: 260, y: 360 })], {
        at: RANGER,
      }),
    ).length;
    expect(three).toBe(3 * one);
    expect(ground(REVIVE, landing(0.3, []))).toEqual([]);
  });

  it("is never on a hit only healed", () => {
    expect(ground(COMFORT, landing(0.3, [petHit()]))).toEqual([]);
  });

  it("lasts 1.6 s, and only the tend's air cap when nothing was raised", () => {
    expect(impactOf(COMFORT).life(landing(0, [raised()]))).toBe(ROUSE_LIFE);
    expect(impactOf(COMFORT).life(landing(0, [petHit()]))).toBe(AIR_CAP);
    expect(shown(ground(COMFORT, landing(1.2, [raised()]))).length).toBeGreaterThan(0);
    expect(shown(ground(COMFORT, landing(ROUSE_LIFE, [raised()])))).toEqual([]);
  });
});

describe("Heal as One", () => {
  it("lays two gold tends when both bodies were healed", () => {
    const both = air(HEAL_AS_ONE, landing(0.3, [petHit(), rangerHit()]));
    const hands = both.filter((mark) => mark.name === "fillCircle");
    expect(hands).toHaveLength(2);
    expect(gold(both)).toHaveLength(2);
  });

  it("lays the gold tend across the Ranger and the gold rouse at a dead pet", () => {
    const frame = landing(0.3, [
      rangerHit(),
      petHit({ healed: 0, healedFor: 0, raised: true, dead: true }),
    ]);
    expect(gold(air(HEAL_AS_ONE, frame))).toHaveLength(1);
    expect(gold(ground(HEAL_AS_ONE, frame))).toHaveLength(1);
  });

  it("wears the gold alone of the four", () => {
    const frame = landing(0.3, [
      rangerHit(),
      petHit({ at: { x: 260, y: 300 }, healed: 0, raised: true, dead: true }),
    ]);
    for (const id of [COMFORT, REVIVE, COMPANIONSHIP]) {
      expect(gold([...air(id, frame), ...ground(id, frame)])).toEqual([]);
    }
  });
});

describe("r+8 and the bar line", () => {
  const frames = (): ImpactFrame[] => {
    const out: ImpactFrame[] = [];
    for (const age of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.8, 1.2]) {
      for (const facing of [EAST, WEST, { x: 0.6, y: -0.8 }, { x: 0, y: 1 }]) {
        for (const tall of [STANDING, LYING]) {
          out.push(
            landing(age, [
              petHit({ facing }),
              rangerHit({ facing, tall }),
              petHit({
                at: { x: 150, y: 330 },
                facing,
                healed: 0,
                raised: true,
                dead: true,
              }),
            ]),
          );
        }
      }
    }
    return out;
  };

  it("keeps each mark inside r+8 of its own body and under its bar line", () => {
    for (const frame of frames()) {
      for (const one of frame.hits) {
        const alone = { ...frame, hits: [one] };
        const radius = one.at === RANGER ? ACTOR_RADIUS : PET_RADIUS;
        for (const id of FOUR) {
          for (const p of points([...ground(id, alone), ...air(id, alone)])) {
            expect(Math.hypot(p.x - one.at.x, p.y - one.at.y)).toBeLessThan(radius + 8);
            expect(overBand(p, one)).toBe(false);
          }
        }
      }
    }
  });

  it("paints inside its box, or each hit's box where the hits lie apart", () => {
    for (const frame of frames()) {
      for (const id of [REVIVE, HEAL_AS_ONE]) {
        const art = impactOf(id);
        for (const one of frame.hits) {
          const alone = { ...frame, hits: [one] };
          const box = art.hitBounds?.(one.at);
          for (const p of points([...ground(id, alone), ...air(id, alone)])) {
            expect(box !== undefined && inside(p, box)).toBe(true);
          }
        }
      }
      for (const id of [COMFORT, COMPANIONSHIP]) {
        const first = frame.hits[0];
        if (first === undefined) {
          continue;
        }
        const alone = { ...frame, at: first.at, hits: [first] };
        const box = impactOf(id).bounds(first.at.x, first.at.y, ACTOR_RADIUS);
        for (const p of points([...ground(id, alone), ...air(id, alone)])) {
          expect(inside(p, box)).toBe(true);
        }
      }
    }
  });
});

describe("reduced motion", () => {
  it("holds the whole tend for the still flash and the rouse at r+7", () => {
    const still = (age: number): ImpactFrame =>
      landing(age, [rangerHit(), petHit({ at: { x: 150, y: 330 }, healed: 0, raised: true })], {
        reducedMotion: true,
      });
    expect(air(HEAL_AS_ONE, still(0.01))).toEqual(air(HEAL_AS_ONE, landing(0.4, still(0).hits)));
    expect(ground(HEAL_AS_ONE, still(0.01))).toEqual(
      ground(HEAL_AS_ONE, landing(0.5, still(0).hits)),
    );
    expect(
      marks((painter) => signatureOf(HEAL_AS_ONE)?.impact?.paintAir(painter, still(STILL_FLASH))),
    ).toEqual([]);
    expect(shown(air(HEAL_AS_ONE, still(0.01))).map((mark) => mark.colour)).toContain(TAWNY_LIT);
  });
});

describe("the tend's way", () => {
  it("goes sideways on any facing, by its x alone", () => {
    for (const facing of [
      { x: 0.6, y: -0.8 },
      { x: 0, y: -1 },
    ]) {
      const tend = points(air(COMPANIONSHIP, landing(0.4, [rangerHit({ facing })])));
      expect(tend).toEqual(points(air(COMPANIONSHIP, landing(0.4, [rangerHit()]))));
    }
    const west = points(air(COMPANIONSHIP, landing(0.4, [rangerHit({ facing: WEST })])));
    const mirrored = points(air(COMPANIONSHIP, landing(0.4, [rangerHit()]))).map((p) => ({
      x: 2 * RANGER.x - p.x,
      y: p.y,
    }));
    const round = (all: readonly Point[]): string[] =>
      all.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).sort();
    expect(round(west)).toEqual(round(mirrored));
  });
});

describe("the as One pair (#5683)", () => {
  const RAMPAGE = "ranger.rampage-as-one";
  const FERAL = "ranger.feral-aggression";
  const PAIR = [RAMPAGE, FERAL] as const;
  const FACINGS: Point[] = Array.from({ length: 16 }, (_, index) => {
    const a = (index / 16) * 2 * Math.PI;
    return { x: Math.cos(a), y: Math.sin(a) };
  });

  function bodyOf(id: string): OnBodyArt {
    const art = signatureOf(id)?.onBody;
    if (art === undefined) {
      throw new Error(`${id} has no onBody`);
    }
    return art;
  }

  /** `id` worn by the pet, whole at 12 s from its start at 10. */
  function petWears(id: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
    const statusId = id.replace("ranger.", "");
    return onBody(12, {
      statusId,
      at: PET,
      radius: PET_RADIUS,
      tall: PET_TALL,
      worn: [statusId],
      ...at,
    });
  }
  /** Rampage as One worn by the Ranger. */
  const rangerWears = (at: Partial<OnBodyFrame> = {}): OnBodyFrame =>
    petWears(RAMPAGE, { at: RANGER, radius: ACTOR_RADIUS, tall: STANDING, ...at });
  const over = (id: string, frame: OnBodyFrame): Mark[] =>
    marks((painter) => {
      bodyOf(id).paintUnder(painter, frame);
      bodyOf(id).paintOver(painter, frame);
    });
  const ended = (id: string, frame: OnBodyFrame, t: number): Mark[] =>
    marks((painter) => bodyOf(id).end?.paint(painter, frame, t));
  const alphas = (drawn: readonly Mark[]): number[] => drawn.map((mark) => mark.alpha);
  /** Each tooth's height off the ridge and its lean west of its root, px. */
  const teeth = (frame: OnBodyFrame): { tall: number; lean: number }[] =>
    over(RAMPAGE, frame)
      .filter((mark) => mark.name === "fillPoints")
      .map(({ points: [front = PET, back = PET, apex = PET] }) => ({
        tall: front.y - apex.y,
        lean: (front.x + back.x) / 2 - apex.x,
      }));

  it("gives both an onBody and nothing else, each on its own status", () => {
    for (const id of PAIR) {
      expect(Object.keys(signatureOf(id) ?? {}), id).toEqual(["onBody"]);
      expect(onBodyOf(id.replace("ranger.", ""))?.skillId, id).toBe(id);
    }
  });

  it("runs the ridge along the pet's drawn back, turning with the facing", () => {
    const body = (creatureSlices("beast", "stand") ?? []).filter(({ parts }) =>
      parts.some((part) => part.some((p) => p.x < -0.5) && part.some((p) => p.x > 0.5)),
    );
    const top = stackLifts(body) * STACK_STEP * PET_RADIUS;
    for (const facing of FACINGS) {
      const frame = petWears(RAMPAGE, { facing });
      const [front, back] = ridgeOf(frame);
      expect(front.x).toBeCloseTo(PET.x + 0.25 * PET_RADIUS * facing.x, 5);
      expect(front.y).toBeCloseTo(PET.y - top + 0.25 * PET_RADIUS * facing.y * VIEW_SQUASH, 5);
      expect(back.x).toBeCloseTo(PET.x - 0.85 * PET_RADIUS * facing.x, 5);
      expect(back.y).toBeCloseTo(PET.y - top - 0.85 * PET_RADIUS * facing.y * VIEW_SQUASH, 5);
      const gold = over(RAMPAGE, frame).filter((mark) => mark.colour === ELITE_GOLD);
      expect(gold.map((mark) => mark.points)).toEqual([[front, back]]);
    }
  });

  it("lays the Ranger's ridge level across the shoulders, whichever way the Ranger faces", () => {
    for (const facing of FACINGS) {
      for (const [tall, up] of [
        [STANDING, 1.7 * ACTOR_RADIUS],
        [LYING, (1.7 * ACTOR_RADIUS * LYING) / STANDING],
      ] as const) {
        const [left, right] = ridgeOf(rangerWears({ facing, tall }));
        expect(left.x).toBeCloseTo(RANGER.x - 0.55 * ACTOR_RADIUS, 5);
        expect(right.x).toBeCloseTo(RANGER.x + 0.55 * ACTOR_RADIUS, 5);
        expect(left.y).toBeCloseTo(RANGER.y - up, 5);
        expect(right.y).toBe(left.y);
      }
    }
  });

  it("raises four teeth over 300 ms, and again on a recast without a second fade", () => {
    for (const wears of [rangerWears, (at: Partial<OnBodyFrame>) => petWears(RAMPAGE, at)]) {
      for (const [at, tall] of [
        [{ clock: 10.15 }, 1.1],
        [{ clock: 10.3 }, 2.2],
        [{ clock: 10, startedAt: null }, 2.2],
        [{ clock: 10, reducedMotion: true }, 2.2],
        [{ clock: 10, renewedAt: 10 }, 0],
        [{ clock: 10.15, renewedAt: 10 }, 1.1],
      ] as const) {
        const drawn = teeth(wears(at));
        expect(drawn).toHaveLength(4);
        for (const tooth of drawn) {
          expect(tooth.tall).toBeCloseTo(tall, 5);
        }
      }
    }
  });

  it("leans the teeth against the way that body moves, never by its facing", () => {
    for (const reducedMotion of [false, true]) {
      for (const [wears, moving, lean, sink] of [
        [petWears, EAST, 1.1, 0],
        [petWears, NORTH, 0, 1.1 * VIEW_SQUASH],
        [petWears, undefined, 0, 0],
        [rangerWears, EAST, 1.1, 0],
        [rangerWears, NORTH, 0, 0],
        [rangerWears, undefined, 0, 0],
      ] as const) {
        const at = { moving, reducedMotion };
        const drawn = teeth(wears === petWears ? petWears(RAMPAGE, at) : rangerWears(at));
        expect(drawn).toHaveLength(4);
        for (const tooth of drawn) {
          expect(tooth.lean).toBeCloseTo(lean, 5);
          expect(tooth.tall).toBeCloseTo(2.2 - sink, 5);
        }
      }
    }
  });

  it("puts the furies' own crossed rakes on the pet's rim, with no band", () => {
    for (const facing of FACINGS) {
      const frame = petWears(FERAL, { facing });
      const drawn = over(FERAL, frame);
      expect(drawn).toEqual(
        marks((painter) => {
          paintRakes(painter, { ...frame, worn: ["tigers-fury"] }, 1);
        }),
      );
      const rakes = drawn.filter((mark) => mark.colour === TAWNY);
      expect(rakes).toHaveLength(2);
      for (const { points: ends } of rakes) {
        const [root, tip] = ends.map((p) => Math.hypot(p.x - PET.x, p.y - PET.y));
        expect(root).toBeCloseTo(PET_RADIUS + 2.2, 5);
        expect(tip).toBeCloseTo(PET_RADIUS + 6.8, 5);
      }
    }
  });

  it("fades in once, never on a recast, and out the same whatever ended it", () => {
    for (const id of PAIR) {
      expect(Math.max(...alphas(over(id, petWears(id, { clock: 10.15 }))))).toBeCloseTo(0.5, 5);
      for (const whole of [{ startedAt: null }, { reducedMotion: true }, { renewedAt: 10 }]) {
        const drawn = alphas(over(id, petWears(id, { clock: 10, ...whole })));
        expect(drawn.length, id).toBeGreaterThan(0);
        expect(drawn.every((alpha) => alpha === 1)).toBe(true);
      }
      expect(bodyOf(id).end?.seconds).toBe(0.3);
      const plain = ended(id, petWears(id), 0.25);
      expect(plain.length).toBeGreaterThan(0);
      expect(alphas(plain).every((alpha) => alpha === 0.75)).toBe(true);
      expect(ended(id, petWears(id, { spentBy: "ranger.power-shot" }), 0.25)).toEqual(plain);
      expect(ended(id, petWears(id, { endedBySwing: true }), 0.25)).toEqual(plain);
      expect(ended(id, petWears(id, { reducedMotion: true }), 0.25)).toEqual([]);
    }
  });

  it("draws the same marks for any time left", () => {
    for (const id of PAIR) {
      expect(over(id, petWears(id, { endsAt: 16 }))).toEqual(
        over(id, petWears(id, { endsAt: 400 })),
      );
    }
  });

  it("stays inside r+8, under the bar line and in its box, standing, running and knocked down", () => {
    for (const facing of FACINGS) {
      for (const moving of [undefined, facing]) {
        for (const [id, frame] of [
          [RAMPAGE, petWears(RAMPAGE, { facing, moving })],
          [FERAL, petWears(FERAL, { facing, moving })],
          [RAMPAGE, rangerWears({ facing, moving })],
          [RAMPAGE, rangerWears({ facing, moving, tall: LYING })],
        ] as const) {
          const { at, radius, tall } = frame;
          const box = bodyOf(id).bounds(at.x, at.y, tall, radius);
          for (const mark of [...over(id, frame), ...ended(id, frame, 0.3)]) {
            for (const p of inkOf(mark)) {
              // A standing body's shoulders are higher than r+8: only its sides count.
              const up = frame.radius === PET_RADIUS ? p.y - at.y : 0;
              expect(Math.hypot(p.x - at.x, up)).toBeLessThan(radius + 8);
              expect(overBand(p, frame)).toBe(false);
              expect(p.x >= box.left && p.x <= box.right).toBe(true);
              expect(p.y >= box.top && p.y <= box.bottom).toBe(true);
            }
          }
        }
      }
    }
  });
});
