import { beforeEach, describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import {
  onBodyOf,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyArt,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import {
  hit,
  inkOf,
  marks,
  onBody,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { STACK_STEP, creatureSlices, stackLifts } from "./sprite-stack.js";
import { OVER_HEAD } from "./steel-arrows.js";
import { CALL_OF, FEED_SECONDS, bandOf, collarPainter, fangOf } from "./steel-bonds.js";
import { TAWNY, TAWNY_DARK, TAWNY_LIT, forgetSides } from "./steel-pounces.js";
import { meleeBodies } from "./steel-stances.js";
import { ELITE_GOLD, overBand } from "./steel-vocab.js";

const HASTE = "ranger.call-of-haste";
const PROTECTION = "ranger.call-of-protection";
const SYMBIOTIC = "ranger.symbiotic-bond";
const OTYUGH = "ranger.otyughs-cry";
const PREDATORY = "ranger.predatory-bond";
const AS_ONE = "ranger.strike-as-one";
const SIX = [HASTE, PROTECTION, SYMBIOTIC, OTYUGH, PREDATORY, AS_ONE] as const;
const CALLS = [HASTE, PROTECTION, SYMBIOTIC, OTYUGH, PREDATORY] as const;
/** The five call statuses, sorted as `worn` is. */
const WORN_ALL = Object.keys(CALL_OF);

/** The Ranger's feet, where it shouted, and its pet's. */
const RANGER = { x: 200, y: 281 };
const PET = { x: 320, y: 300 };
const FOE = { x: 140, y: 360 };
/** The pet's radius and its real standing height. */
const PET_R = 10;
const PET_TALL = stackLifts(creatureSlices("beast", "stand") ?? []) * STACK_STEP * PET_R;

let seed = 900;

beforeEach(() => {
  forgetSides();
  seed += 1;
});

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function bodyOf(id: string): OnBodyArt {
  const art = signatureOf(id)?.onBody;
  if (art === undefined) {
    throw new Error(`${id} has no onBody`);
  }
  return art;
}

/** A pet shout's cast at `age`: the pet `targeted` and marked. */
function cast(age: number, at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, {
    at: PET,
    radius: PET_R,
    caster: { x: RANGER.x, y: RANGER.y - 21 },
    casterFeet: RANGER,
    hits: [hit({ at: PET, damage: 0, targeted: true, marked: true })],
    shoutedFrom: { at: RANGER, facing: { x: 1, y: 0 }, radius: ACTOR_RADIUS },
    seed,
    ...at,
  });
}

function ground(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art.paintGround(painter, frame);
  });
}

function air(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art.paintAir(painter, frame);
  });
}

/** The tawny fill's centre: the call's arc. */
function callCentre(drawn: readonly Mark[]): Point | undefined {
  const fill = drawn.find((mark) => mark.name === "fillPoints" && mark.colour === TAWNY);
  if (fill === undefined) {
    return undefined;
  }
  const n = fill.points.length;
  return {
    x: fill.points.reduce((sum, p) => sum + p.x, 0) / n,
    y: fill.points.reduce((sum, p) => sum + p.y, 0) / n,
  };
}

function angleTo(from: Point, to: Point): number {
  return Math.atan2(to.y - from.y, to.x - from.x);
}

function over(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ended(art: OnBodyArt, frame: OnBodyFrame, t: number): Mark[] {
  return marks((painter) => {
    art.end?.paint(painter, frame, t);
  });
}

/** A pet wearing `worn` (sorted), drawn for `statusId`, at `clock`. */
function pet(
  statusId: string,
  worn: readonly string[],
  at: Partial<OnBodyFrame> = {},
): OnBodyFrame {
  return onBody(11, {
    statusId,
    at: PET,
    radius: PET_R,
    tall: PET_TALL,
    worn: [...worn].sort(),
    ...at,
  });
}

/** The eight ways a body may face. */
const FACINGS: Point[] = Array.from({ length: 8 }, (_, index) => {
  const a = (index / 8) * 2 * Math.PI;
  return { x: Math.cos(a), y: Math.sin(a) };
});

describe("board O hooks (#5668)", () => {
  it("gives each of the six an impact and an onBody, and nothing else", () => {
    for (const id of SIX) {
      const signature = signatureOf(id);
      expect(signature?.impact, id).toBeDefined();
      expect(signature?.onBody, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      expect(signature?.spiritBody, id).toBeUndefined();
      expect(signature?.groundAura, id).toBeUndefined();
      expect(signature?.groundPulse, id).toBeUndefined();
      expect(signature?.projectile, id).toBeUndefined();
      expect(signature?.impact !== undefined && "hitBounds" in signature.impact, id).toBe(false);
      expect(signature?.impact !== undefined && "casterBounds" in signature.impact, id).toBe(true);
      expect(signature?.impact?.emptyTarget, id).toBe(id === AS_ONE ? true : undefined);
    }
  });

  it("maps every call status, and both halves of Strike as One, to their skills", () => {
    expect(onBodyOf("call-of-haste")?.skillId).toBe(HASTE);
    expect(onBodyOf("call-of-protection")?.skillId).toBe(PROTECTION);
    expect(onBodyOf("symbiotic-bond")?.skillId).toBe(SYMBIOTIC);
    expect(onBodyOf("otyughs-cry")?.skillId).toBe(OTYUGH);
    expect(onBodyOf("predatory-bond")?.skillId).toBe(PREDATORY);
    expect(onBodyOf("strike-as-one")?.skillId).toBe(AS_ONE);
    expect(onBodyOf("strike-as-one-pet")?.skillId).toBe(AS_ONE);
  });
});

describe("the call", () => {
  it("rides the ring from where the Ranger shouted toward the targeted pet", () => {
    for (const id of CALLS) {
      const drawn = ground(impactOf(id), cast(0.15));
      const centre = callCentre(drawn);
      expect(centre, id).toBeDefined();
      if (centre !== undefined) {
        expect(angleTo(RANGER, centre)).toBeCloseTo(angleTo(RANGER, PET), 5);
      }
      expect(air(impactOf(id), cast(0.15)), id).toEqual([]);
    }
  });

  it("draws nothing with no targeted hit or no shoutedFrom", () => {
    for (const id of SIX) {
      const untargeted = cast(0.1, { hits: [hit({ at: PET, damage: 0 })] });
      expect(ground(impactOf(id), untargeted), id).toEqual([]);
      expect(ground(impactOf(id), cast(0.1, { shoutedFrom: undefined })), id).toEqual([]);
    }
  });

  it("leaves with the ring", () => {
    for (const id of CALLS) {
      expect(ground(impactOf(id), cast(0.31)), id).toEqual([]);
    }
  });

  it("wears the gold hairline on Strike as One only", () => {
    for (const id of SIX) {
      const gold = ground(impactOf(id), cast(0.1)).some((mark) => mark.colour === ELITE_GOLD);
      expect(gold, id).toBe(id === AS_ONE);
    }
  });

  it("points Strike as One's call at the foe, with or without a pet in the message", () => {
    const foe = hit({ at: FOE, damage: 0, targeted: true });
    const ranger = hit({ at: RANGER, damage: 0, marked: true });
    const petHit = hit({ at: PET, damage: 0, marked: true });
    for (const hits of [
      [petHit, ranger, foe],
      [ranger, foe],
    ]) {
      const centre = callCentre(ground(impactOf(AS_ONE), cast(0.1, { at: FOE, hits })));
      expect(centre).toBeDefined();
      if (centre !== undefined) {
        expect(angleTo(RANGER, centre)).toBeCloseTo(angleTo(RANGER, FOE), 5);
      }
    }
  });

  it("is held still at a third of the ring's age under reduced motion", () => {
    const still = ground(impactOf(HASTE), cast(0.4, { reducedMotion: true }));
    expect(callCentre(still)).toBeDefined();
    expect(ground(impactOf(HASTE), cast(0.1, { reducedMotion: true }))).toEqual(still);
    expect(ground(impactOf(HASTE), cast(0.6, { reducedMotion: true }))).toEqual([]);
  });

  it("stays inside its box round the hand while the ring runs out to earshot", () => {
    for (const id of SIX) {
      const art = impactOf(id);
      for (const age of [0, 0.1, 0.2, 0.29]) {
        const frame = cast(age, { at: FOE, hits: [hit({ at: FOE, damage: 0, targeted: true })] });
        const hand = frame.caster;
        const box = hand === undefined ? undefined : art.casterBounds?.(hand);
        expect(box).toBeDefined();
        for (const p of ground(art, frame).flatMap((mark) => mark.points)) {
          expect(box !== undefined && p.x >= box.left && p.x <= box.right).toBe(true);
          expect(box !== undefined && p.y >= box.top && p.y <= box.bottom).toBe(true);
        }
      }
    }
  });
});

describe("Predatory Bond's feed", () => {
  /** The pet's heal on the Ranger, the rider's message: caster the pet, no shout. */
  function heal(age: number, at: Partial<ImpactFrame> = {}): ImpactFrame {
    return strike(age, {
      at: RANGER,
      radius: ACTOR_RADIUS,
      caster: { x: PET.x, y: PET.y - 10 },
      casterFeet: PET,
      hits: [hit({ at: RANGER, damage: 0, healed: 1, healedFor: 25 })],
      shoutedFrom: undefined,
      seed,
      ...at,
    });
  }

  it("draws the call on the cast and no feed", () => {
    const frame = cast(0.1, {
      hits: [hit({ at: PET, damage: 0, targeted: true, applied: ["predatory-bond"] })],
    });
    expect(callCentre(ground(impactOf(PREDATORY), frame))).toBeDefined();
    expect(air(impactOf(PREDATORY), frame)).toEqual([]);
  });

  it("draws the feed on a heal and no call", () => {
    expect(ground(impactOf(PREDATORY), heal(0.1))).toEqual([]);
    expect(air(impactOf(PREDATORY), heal(0.1)).length).toBeGreaterThan(0);
    expect(air(impactOf(PREDATORY), heal(FEED_SECONDS))).toEqual([]);
  });

  it("draws the same feed for any heal amount, and none with no heal", () => {
    const of = (healedFor: number): Mark[] =>
      air(
        impactOf(PREDATORY),
        heal(0.2, { hits: [hit({ at: RANGER, damage: 0, healed: 1, healedFor })] }),
      );
    expect(of(1)).toEqual(of(25));
    expect(air(impactOf(PREDATORY), heal(0.2, { hits: [hit({ at: RANGER, damage: 0 })] }))).toEqual(
      [],
    );
  });

  it("rises inside the Ranger's r+8, under its bar line and inside its box at every age", () => {
    const tall = 28;
    const art = impactOf(PREDATORY);
    for (const reducedMotion of [false, true]) {
      for (let age = 0; age < FEED_SECONDS; age += 0.02) {
        const frame = heal(age, {
          reducedMotion,
          hits: [hit({ at: RANGER, tall, damage: 0, healed: 1 })],
        });
        const box = art.bounds(RANGER.x, RANGER.y, ACTOR_RADIUS);
        for (const p of air(art, frame).flatMap((mark) => mark.points)) {
          expect(Math.hypot(p.x - RANGER.x, p.y - RANGER.y)).toBeLessThan(ACTOR_RADIUS + 8);
          expect(p.y).toBeGreaterThanOrEqual(RANGER.y - tall - OVER_HEAD);
          expect(p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom).toBe(
            true,
          );
        }
      }
    }
  });

  it("is held mid-rise under reduced motion", () => {
    const held = air(impactOf(PREDATORY), heal(0.05, { reducedMotion: true }));
    expect(held.length).toBeGreaterThan(0);
    expect(air(impactOf(PREDATORY), heal(0.12, { reducedMotion: true }))).toEqual(held);
  });
});

describe("Strike as One's payoff", () => {
  /** A rider message on the foe: `applied` and no damage, caster `from`. */
  function rider(applied: string, from: Point, age = 0.1): ImpactFrame {
    return strike(age, {
      at: FOE,
      radius: ACTOR_RADIUS,
      caster: { x: from.x, y: from.y - 21 },
      casterFeet: from,
      hits: [hit({ at: FOE, damage: 0, applied: [applied] })],
      shoutedFrom: undefined,
      seed,
    });
  }

  it("lays #5656's hobble on the Ranger's crippling hit, far side from the Ranger", () => {
    const maiming = impactOf("ranger.maiming-strike");
    for (const from of [RANGER, { x: 60, y: 350 }]) {
      forgetSides();
      const ours = ground(impactOf(AS_ONE), rider("crippled", from));
      forgetSides();
      const theirs = ground(
        maiming,
        strike(0.1, {
          at: FOE,
          radius: ACTOR_RADIUS,
          casterFeet: from,
          hits: [hit({ at: FOE, applied: ["crippled"] })],
          seed,
        }),
      );
      expect(ours.length).toBeGreaterThan(0);
      expect(ours).toEqual(theirs);
    }
  });

  it("draws nothing on the pet's bleed", () => {
    expect(ground(impactOf(AS_ONE), rider("bleeding", PET))).toEqual([]);
    expect(air(impactOf(AS_ONE), rider("bleeding", PET))).toEqual([]);
  });

  describe("declines a message it does not draw (#5935)", () => {
    const given = <S extends string>(targetId: string, statusId: S) =>
      ({ kind: "status-applied", targetId, statusId, durationSeconds: 10 }) as const;

    it("declines the pet's bleed", () => {
      expect(strikeSent(AS_ONE, [given("foe", "bleeding")])).toBeUndefined();
    });

    it("takes the Ranger's crippling hit, which it draws", () => {
      expect(strikeSent(AS_ONE, [given("foe", "crippled")])).toBeDefined();
      expect(ground(impactOf(AS_ONE), rider("crippled", RANGER))).not.toEqual([]);
    });

    it("takes the cast, with a pet and without", () => {
      const used = {
        kind: "skill-used",
        casterId: "me",
        skillId: AS_ONE,
        targetId: "foe",
      } as const;
      const own = given("me", "strike-as-one");
      for (const events of [
        [used, given("pet", "strike-as-one-pet"), own],
        [used, own],
      ]) {
        const cast = strikeSent(AS_ONE, events);
        expect(cast?.hits.find((struck) => struck.id === "foe")?.targeted).toBe(true);
      }
    });
  });
});

describe("the collar", () => {
  it("is drawn by the first call in worn alone, hanging every call's pendant", () => {
    for (const worn of [["call-of-haste"], ["otyughs-cry", "call-of-haste"], WORN_ALL]) {
      const sorted = [...worn].sort();
      for (const status of sorted) {
        const drawn = over(bodyOf(HASTE), pet(status, worn));
        if (status === collarPainter(sorted)) {
          expect(drawn.length, status).toBeGreaterThan(0);
        } else {
          expect(drawn, status).toEqual([]);
        }
      }
    }
  });

  it("hangs one more pendant for each call worn", () => {
    const count = (worn: readonly string[]): number =>
      over(bodyOf(HASTE), pet("call-of-haste", worn)).length;
    expect(count(["call-of-haste", "call-of-protection"])).toBeGreaterThan(
      count(["call-of-haste"]),
    );
    expect(count(WORN_ALL)).toBeGreaterThan(count(["call-of-haste", "call-of-protection"]));
  });

  it("fades in from startedAt only as the first call, never on a renewal or a second call", () => {
    const alphas = (frame: OnBodyFrame): number[] =>
      over(bodyOf(HASTE), frame).map((mark) => mark.alpha);
    const first = alphas(pet("call-of-haste", ["call-of-haste"], { clock: 10.15 }));
    expect(Math.max(...first)).toBeCloseTo(0.5, 5);
    expect(
      alphas(pet("call-of-haste", ["call-of-haste"], { clock: 10.4 })).every((a) => a === 1),
    ).toBe(true);
    const renewed = alphas(
      pet("call-of-haste", ["call-of-haste"], { clock: 10.05, renewedAt: 10 }),
    );
    expect(renewed.every((a) => a === 1)).toBe(true);
    const second = alphas(pet("call-of-haste", ["call-of-haste", "otyughs-cry"], { clock: 10.05 }));
    expect(second.every((a) => a === 1)).toBe(true);
    const still = alphas(
      pet("call-of-haste", ["call-of-haste"], { clock: 10, reducedMotion: true }),
    );
    expect(still.every((a) => a === 1)).toBe(true);
  });

  it("ends with only its pendant while another call stays, and with the collar as the last", () => {
    const art = bodyOf(OTYUGH);
    const alone = ended(art, pet("otyughs-cry", ["otyughs-cry"]), 0.5);
    const shared = ended(art, pet("otyughs-cry", ["call-of-haste", "otyughs-cry"]), 0.5);
    expect(shared.length).toBeGreaterThan(0);
    expect(alone.length).toBeGreaterThan(shared.length);
    expect(shared.every((mark) => mark.alpha === 0.5)).toBe(true);
    expect(ended(art, pet("otyughs-cry", ["otyughs-cry"], { reducedMotion: true }), 0.2)).toEqual(
      [],
    );
  });

  it("keeps the collar and all five pendants inside the pet's r+8, under its bar line and box, every way it faces", () => {
    const art = bodyOf(HASTE);
    const box = art.bounds(PET.x, PET.y, PET_TALL, PET_R);
    for (const facing of FACINGS) {
      for (const moving of [undefined, facing]) {
        const frame = pet("call-of-haste", WORN_ALL, { facing, moving, clock: 12 });
        const points = [
          ...over(art, frame),
          ...ended(art, pet("symbiotic-bond", WORN_ALL, { facing }), 0.3),
          ...ended(art, pet("call-of-haste", ["call-of-haste"], { facing }), 0.3),
        ].flatMap((mark) => mark.points);
        expect(points.length).toBeGreaterThan(0);
        for (const p of points) {
          expect(Math.hypot(p.x - PET.x, p.y - PET.y)).toBeLessThan(PET_R + 8);
          expect(p.y).toBeGreaterThan(PET.y - PET_TALL - OVER_HEAD);
          expect(p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom).toBe(
            true,
          );
        }
      }
    }
  });

  it("sits the band at the drawn beast's neck and hangs every pendant above its legs", () => {
    // The drawn beast's own slices: its body's reach fore and aft, its head's lie wholly forward.
    const slices = (creatureSlices("beast", "stand") ?? []).map(({ parts, lift }) => {
      const xs = parts.flat().map(({ x }) => x);
      return { lift, back: Math.min(...xs), front: Math.max(...xs) };
    });
    const body = slices.filter(({ back, front }) => back < -0.9 && front > 0.9);
    const head = slices.filter(({ back, front }) => back > 0.6 && front > 1 && front < 1.4);
    const legs = Math.min(...body.map(({ lift }) => lift));
    const up = (lift: number): number => lift * STACK_STEP * PET_R;
    const bodyTop = up(Math.max(...body.map(({ lift }) => lift)) + 1);
    const headTop = up(Math.max(...head.map(({ lift }) => lift)) + 1);
    // Side on, east and west, how high a point stands is how far up the screen it is.
    for (const facing of [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
    ]) {
      const frame = pet("call-of-haste", WORN_ALL, { facing, clock: 12 });
      const [top, bottom] = bandOf(frame);
      expect(PET.y - top.y).toBeGreaterThan(bodyTop);
      expect(PET.y - top.y).toBeLessThan(headTop);
      expect(PET.y - bottom.y).toBeGreaterThan(up(legs + body.length / 2));
      for (const end of [top, bottom]) {
        const forward = (end.x - PET.x) * facing.x;
        expect(forward).toBeGreaterThan(0.6 * PET_R);
        expect(forward).toBeLessThan(PET_R);
      }
      const points = over(bodyOf(HASTE), frame).flatMap((mark) => mark.points);
      for (const point of points) {
        expect(PET.y - point.y).toBeGreaterThan(up(legs - 1));
      }
    }
  });

  it("keeps a staying call's pendant where it hung when an earlier call ends", () => {
    const plate = (drawn: readonly Mark[]): Point[] =>
      drawn
        .filter((mark) => mark.name === "fillPoints" && mark.points.length === 5)
        .flatMap((mark) => mark.points);
    const worn = ["call-of-haste", "call-of-protection"];
    const before = plate(over(bodyOf(HASTE), pet("call-of-haste", worn, { clock: 12 })));
    const during = plate([
      ...over(bodyOf(PROTECTION), pet("call-of-protection", ["call-of-protection"], { clock: 12 })),
      ...ended(bodyOf(HASTE), pet("call-of-haste", worn, { clock: 12 }), 0.4),
    ]);
    expect(before.length).toBeGreaterThan(0);
    expect(during).toEqual(before);
  });

  it("fades the band out when every call ends on one tick", () => {
    const worn = ["call-of-haste", "call-of-protection"];
    const band = (drawn: readonly Mark[]): Mark[] =>
      drawn.filter((mark) => mark.name !== "fillPoints" && mark.colour === TAWNY_DARK);
    const haste = ended(bodyOf(HASTE), pet("call-of-haste", worn), 0.5);
    const protection = ended(bodyOf(PROTECTION), pet("call-of-protection", worn), 0.5);
    expect(band(haste).length).toBeGreaterThan(band(protection).length);
  });

  it("draws the same collar whatever the status's end", () => {
    const of = (endsAt: number | null): Mark[] =>
      over(bodyOf(HASTE), pet("call-of-haste", WORN_ALL, { clock: 12, endsAt }));
    expect(of(16)).toEqual(of(400));
    expect(of(16)).toEqual(of(null));
  });
});

/** The fang where it stands, for a body it always finds a place on. */
function fangAt(frame: OnBodyFrame): [Point, Point, Point] {
  const fang = fangOf(frame);
  if (fang === undefined) {
    throw new Error("the fang found no place");
  }
  return fang;
}

describe("the fang", () => {
  const ranger = (statusId: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame =>
    onBody(12, { statusId, at: RANGER, radius: ACTOR_RADIUS, tall: 28, worn: [statusId], ...at });

  it("stands on the Ranger's rim front, gold on its leading edge", () => {
    const drawn = over(bodyOf(AS_ONE), ranger("strike-as-one"));
    expect(drawn.some((mark) => mark.colour === ELITE_GOLD)).toBe(true);
    expect(drawn.some((mark) => mark.colour === TAWNY)).toBe(true);
    expect(drawn.some((mark) => mark.colour === TAWNY_DARK)).toBe(true);
  });

  it("draws nothing for the pet's half, under, over or in its end", () => {
    const frame = pet("strike-as-one-pet", ["strike-as-one-pet"]);
    expect(over(bodyOf(AS_ONE), frame)).toEqual([]);
    expect(ended(bodyOf(AS_ONE), frame, 0.3)).toEqual([]);
  });

  it("fades in from startedAt, plainly out on any end, and is still under reduced motion", () => {
    const alphas = (marked: Mark[]): number[] => marked.map((mark) => mark.alpha);
    expect(
      Math.max(...alphas(over(bodyOf(AS_ONE), ranger("strike-as-one", { clock: 10.15 })))),
    ).toBeCloseTo(0.5, 5);
    expect(
      alphas(ended(bodyOf(AS_ONE), ranger("strike-as-one"), 0.25)).every((a) => a === 0.75),
    ).toBe(true);
    const still = over(bodyOf(AS_ONE), ranger("strike-as-one", { clock: 10, reducedMotion: true }));
    expect(still.every((mark) => mark.alpha === 1)).toBe(true);
    expect(ended(bodyOf(AS_ONE), ranger("strike-as-one", { reducedMotion: true }), 0.1)).toEqual(
      [],
    );
  });

  it("keeps inside the Ranger's r+8, under its bar line and in its box, every way it faces", () => {
    const art = bodyOf(AS_ONE);
    const box = art.bounds(RANGER.x, RANGER.y, 28, ACTOR_RADIUS);
    for (const facing of FACINGS) {
      const frame = ranger("strike-as-one", { facing });
      const tip = fangAt(frame)[2];
      expect(Math.hypot(tip.x - RANGER.x, tip.y - RANGER.y)).toBeGreaterThan(ACTOR_RADIUS + 6);
      for (const p of over(art, frame).flatMap((mark) => mark.points)) {
        expect(Math.hypot(p.x - RANGER.x, p.y - RANGER.y)).toBeLessThan(ACTOR_RADIUS + 8);
        expect(p.y).toBeGreaterThan(RANGER.y - 28 - OVER_HEAD);
        expect(p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom).toBe(
          true,
        );
      }
    }
  });
});

describe("the stances (#5669)", () => {
  const RUN = "ranger.run-as-one";
  const HEKET = "ranger.hekets-rampage";
  const TIGER = "ranger.tigers-fury";
  const BESTIAL = "ranger.bestial-fury";
  const FURIES = [HEKET, TIGER, BESTIAL] as const;
  const STANCES = [RUN, ...FURIES] as const;
  const EAST = { x: 1, y: 0 };
  const SOUTH = { x: 0, y: 1 };

  /** `id` worn by the Ranger, whole, with `also` beside it. */
  const worn = (
    id: string,
    at: Partial<OnBodyFrame> = {},
    also: readonly string[] = [],
  ): OnBodyFrame => {
    const statusId = id.replace("ranger.", "");
    return onBody(12, {
      statusId,
      at: RANGER,
      radius: ACTOR_RADIUS,
      tall: 28,
      facing: EAST,
      worn: [statusId, ...also].sort(),
      ...at,
    });
  };
  const petWorn = (at: Partial<OnBodyFrame> = {}): OnBodyFrame =>
    pet("run-as-one", ["run-as-one"], { clock: 12, ...at });
  /** The rakes' own strokes, not their outlines or lit halves. */
  const strokesOf = (id: string, frame: OnBodyFrame): Mark[] =>
    over(bodyOf(id), frame).filter((mark) => mark.colour === TAWNY);
  const pads = (frame: OnBodyFrame): Mark[] =>
    over(bodyOf(RUN), frame).filter((mark) => mark.name === "fillPoints");
  const middle = (points: readonly Point[]): Point => ({
    x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
    y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
  });
  /** Whether `a` to `b` crosses `c` to `d`. */
  const crosses = ([a, b]: readonly Point[], [c, d]: readonly Point[]): boolean => {
    if (a === undefined || b === undefined || c === undefined || d === undefined) {
      throw new Error("a rake has two ends");
    }
    const sideOf = (p: Point, q: Point, r: Point): number =>
      Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    return sideOf(a, b, c) !== sideOf(a, b, d) && sideOf(c, d, a) !== sideOf(c, d, b);
  };

  it("gives each of the four an onBody and nothing else, on its own status", () => {
    for (const id of STANCES) {
      expect(Object.keys(signatureOf(id) ?? {}), id).toEqual(["onBody"]);
      expect(onBodyOf(id.replace("ranger.", ""))?.skillId, id).toBe(id);
    }
  });

  it("lays two lit prints behind the way a body moves, one behind its facing while it stands", () => {
    for (const frame of [worn(RUN), petWorn({ facing: EAST })]) {
      const standing = pads(frame);
      const moving = pads({ ...frame, moving: EAST, facing: SOUTH });
      expect(standing).toHaveLength(1);
      expect(moving).toHaveLength(2);
      for (const mark of standing) {
        expect(middle(mark.points).x).toBeLessThan(frame.at.x - frame.radius);
      }
      for (const mark of moving) {
        expect(middle(mark.points).x).toBeLessThan(frame.at.x - frame.radius);
      }
      const lit = (at: OnBodyFrame): boolean =>
        over(bodyOf(RUN), at).some((mark) => mark.colour === TAWNY_LIT);
      expect(lit(frame)).toBe(false);
      expect(lit({ ...frame, moving: SOUTH })).toBe(true);
    }
  });

  it("rakes three side by side for Heket's, two crossed for the twins, turning with the facing", () => {
    const heket = strokesOf(HEKET, worn(HEKET)).map((mark) => mark.points);
    expect(heket).toHaveLength(3);
    heket.forEach((one, i) => {
      for (const other of heket.slice(i + 1)) {
        expect(crosses(one, other)).toBe(false);
      }
    });
    const [first, second, ...rest] = strokesOf(TIGER, worn(TIGER)).map((mark) => mark.points);
    expect(rest).toEqual([]);
    expect(crosses(first ?? [], second ?? [])).toBe(true);
    for (const facing of FACINGS) {
      expect(over(bodyOf(TIGER), worn(TIGER, { facing }))).toEqual(
        over(bodyOf(BESTIAL), worn(BESTIAL, { facing })),
      );
      for (const id of FURIES) {
        const at = middle(strokesOf(id, worn(id, { facing })).flatMap((mark) => mark.points));
        const forward = (at.x - RANGER.x) * facing.x + (at.y - RANGER.y) * facing.y;
        // Up the screen the front is the figure's own: there the rakes slide beside it.
        expect(forward).toBeGreaterThan(facing.y < -0.5 ? 0 : ACTOR_RADIUS + 2);
      }
    }
  });

  it("clears the fang while Strike as One is worn, the X still crossed", () => {
    for (const id of FURIES) {
      for (const facing of FACINGS) {
        const frame = worn(id, { facing }, ["strike-as-one"]);
        const [back, front, tip] = fangAt(frame);
        const drawn = strokesOf(id, frame);
        expect(drawn).toHaveLength(id === HEKET ? 3 : 2);
        if (id !== HEKET) {
          expect(crosses(drawn[0]?.points ?? [], drawn[1]?.points ?? [])).toBe(true);
        }
        for (const { points, width } of drawn) {
          for (const edge of [
            [back, front],
            [front, tip],
            [tip, back],
          ]) {
            expect(crosses(points, edge)).toBe(false);
          }
          // Clear by the rake's own half-width all along it.
          const [root = RANGER, end = RANGER] = points;
          for (let k = 0; k <= 20; k += 1) {
            const p = {
              x: root.x + ((end.x - root.x) * k) / 20,
              y: root.y + ((end.y - root.y) * k) / 20,
            };
            for (const corner of [back, front, tip]) {
              expect(Math.hypot(p.x - corner.x, p.y - corner.y)).toBeGreaterThan(width / 2);
            }
          }
        }
      }
    }
  });

  it("slides every mark round the band off the figure and every bar line, whichever way it faces", () => {
    for (let index = 0; index < 64; index += 1) {
      const a = (index / 64) * 2 * Math.PI;
      const facing = { x: Math.cos(a), y: Math.sin(a) };
      const frames = [undefined, facing].flatMap((moving) => [
        ...STANCES.flatMap((id) => [
          { id, frame: worn(id, { facing, moving }) },
          { id, frame: worn(id, { facing, moving }, ["strike-as-one"]) },
        ]),
        { id: AS_ONE, frame: worn(AS_ONE, { facing, moving }) },
        { id: RUN, frame: petWorn({ facing, moving }) },
      ]);
      for (const { id, frame } of frames) {
        const drawn = over(bodyOf(id), frame);
        expect(drawn.length, id).toBeGreaterThan(0);
        const bodies = meleeBodies(frame);
        const lying = drawn
          .flatMap(inkOf)
          .filter(
            (p) =>
              (p.y < frame.at.y && Math.abs(p.x - frame.at.x) < 0.6 * frame.radius) ||
              bodies.some((body) => overBand(p, body)),
          );
        expect(lying, `${id} ${String(index)}`).toEqual([]);
      }
    }
  });

  it("points the prints' toes the way the body goes, wherever they slid to", () => {
    for (const moving of FACINGS) {
      const drawn = over(bodyOf(RUN), worn(RUN, { moving }));
      const pad = middle(
        drawn.filter((mark) => mark.name === "fillPoints").flatMap((mark) => mark.points),
      );
      const toes = middle(
        drawn.filter((mark) => mark.colour === TAWNY_LIT).flatMap((mark) => mark.points),
      );
      const toward = { x: toes.x - pad.x, y: toes.y - pad.y };
      const long = Math.hypot(toward.x, toward.y);
      expect((toward.x * moving.x + toward.y * moving.y) / long).toBeGreaterThan(0.98);
    }
  });

  it("fades in from startedAt, and out the same whatever ended it", () => {
    for (const id of STANCES) {
      const art = bodyOf(id);
      const alphas = (drawn: readonly Mark[]): number[] => drawn.map((mark) => mark.alpha);
      expect(Math.max(...alphas(over(art, worn(id, { clock: 10.15 }))))).toBeCloseTo(0.5, 5);
      for (const whole of [{ startedAt: null }, { reducedMotion: true }]) {
        const drawn = alphas(over(art, worn(id, { clock: 10, ...whole })));
        expect(drawn.length, id).toBeGreaterThan(0);
        expect(drawn.every((alpha) => alpha === 1)).toBe(true);
      }
      const plain = ended(art, worn(id, { spentBy: null }), 0.25);
      expect(plain.length).toBeGreaterThan(0);
      expect(alphas(plain).every((alpha) => alpha === 0.75)).toBe(true);
      expect(ended(art, worn(id, { spentBy: "ranger.power-shot" }), 0.25)).toEqual(plain);
      expect(ended(art, worn(id, { endedBySwing: true }), 0.25)).toEqual(plain);
      expect(ended(art, worn(id, { reducedMotion: true }), 0.25)).toEqual([]);
    }
  });

  it("draws the same marks for any time left", () => {
    for (const id of STANCES) {
      expect(over(bodyOf(id), worn(id, { endsAt: 16 }))).toEqual(
        over(bodyOf(id), worn(id, { endsAt: 400 })),
      );
    }
  });

  it("keeps every mark inside r+8, under the bar line and in its box, on the Ranger and the pet", () => {
    const frames = FACINGS.flatMap((facing) =>
      [undefined, facing].flatMap((moving) => [
        ...STANCES.flatMap((id) => [
          { id, frame: worn(id, { facing, moving }) },
          { id, frame: worn(id, { facing, moving }, ["strike-as-one"]) },
        ]),
        { id: RUN, frame: petWorn({ facing, moving }) },
      ]),
    );
    for (const { id, frame } of frames) {
      const art = bodyOf(id);
      const { at, radius, tall } = frame;
      const box = art.bounds(at.x, at.y, tall, radius);
      for (const mark of [...over(art, frame), ...ended(art, frame, 0.3)]) {
        for (const p of inkOf(mark)) {
          expect(Math.hypot(p.x - at.x, p.y - at.y)).toBeLessThan(radius + 8);
          expect(p.y).toBeGreaterThan(at.y - tall - OVER_HEAD);
          expect(p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom).toBe(
            true,
          );
        }
      }
    }
  });
});
