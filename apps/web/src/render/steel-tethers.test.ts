import { describe, expect, it } from "vitest";
import { signatureOf, type ImpactFrame, type OnBodyFrame, type Point } from "./skill-signatures.js";
import {
  blowOn,
  bodyArt,
  hit,
  marks,
  onBody,
  statusOf,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { SHADOW } from "./steel-daggers.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { STEP_SECONDS, STEP_STILL } from "./steel-steps.js";
import { MOTION } from "./steel-swords.js";
import { FAULT_OPENS, FAULT_SECONDS, FAULT_STILL } from "./steel-tethers.js";
import { ELITE_GOLD, STEEL_EDGE } from "./steel-vocab.js";
import { SHADOW_WAYS, shadeIndex, shadePlace, TETHERS, tethersOf } from "./steel-ways.js";

const AURA = "assassin.aura-of-displacement";
const MELD = "assassin.shadow-meld";
const RECALL = "assassin.recall";
const WALK = "assassin.shadow-walk";
const SWAP = "assassin.swap";
const WASTRELS = "assassin.wastrels-collapse";
const WORN = [AURA, MELD, RECALL, WALK];
const SEVEN = [...WORN, "assassin.spirit-walk", SWAP, WASTRELS];

/** test-support's body: feet at 200, 300, radius 14, facing east. */
const FEET = { x: 200, y: 300 };
const R = 14;

/** `id` worn alone. */
const worn = (id: string): Partial<OnBodyFrame> => ({
  statusId: statusOf(id),
  worn: [statusOf(id)],
  startedAt: null,
});
const over = (id: string, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    bodyArt(id).paintOver(painter, onBody(12, { ...worn(id), ...at }));
  });
/** The end beat of `id`, `age` s in. */
const ending = (id: string, age: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    bodyArt(id).end?.paint(painter, onBody(12, { ...worn(id), ...at }), age / FADE_SECONDS);
  });
const off = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const inColour = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);
const charcoal = (painted: readonly Mark[]): Mark[] =>
  inColour(painted, SHADOW).filter(({ name }) => name === "fillPoints");

describe("the shades' places with the tethers (K1)", () => {
  const all = [...TETHERS, ...SHADOW_WAYS];

  it("puts the tethers before the six, whatever the order worn, three at most", () => {
    expect(tethersOf([...all].reverse())).toEqual([...TETHERS]);
    expect(tethersOf(["way-of-the-fox", "shadow-refuge", "dash", "recall"])).toEqual([
      "recall",
      "shadow-refuge",
      "way-of-the-fox",
    ]);
  });

  it("shows two beside the siphoned haste", () => {
    expect(tethersOf([...all, "siphon-speed-haste"])).toEqual([
      "aura-of-displacement",
      "shadow-meld",
    ]);
  });

  it("is what every shade takes its place from", () => {
    const some = ["shadow-refuge", "recall", "way-of-the-fox", "shadow-meld"];
    for (const id of all) {
      expect(shadeIndex(some, id), id).toBe(tethersOf(some).indexOf(id));
    }
    expect(over(RECALL, { worn: ["aura-of-displacement", ...some, "siphon-speed-haste"] })).toEqual(
      [],
    );
  });
});

describe("the tethers worn (K1)", () => {
  it("has a mark and an end on four, and steel's step on all seven", () => {
    for (const id of SEVEN) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end !== undefined, id).toBe(WORN.includes(id));
      expect(signature?.impact?.steppedOnly, id).toBe(true);
      expect(signature?.impact?.emptyTarget, id).toBeUndefined();
    }
  });

  it("parts the shade 1.6 u along its length, each half slipped 1.3 u, steel on both seams", () => {
    const { middle, way, out } = shadePlace(FEET, R, 0);
    const on = ({ x, y }: Point): Point => ({
      x: (x - middle.x) * way.x + (y - middle.y) * way.y,
      y: (x - middle.x) * out.x + (y - middle.y) * out.y,
    });
    const seams = inColour(over(AURA), STEEL_EDGE).map(({ points }) => points.map(on));
    expect(seams).toHaveLength(2);
    seams.forEach((seam, index) => {
      const side = index === 0 ? -1 : 1;
      const xs = seam.map(({ x }) => x);
      expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(side * 1.3);
      expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(9.4);
      for (const { y } of seam) {
        expect(y).toBeCloseTo(side * 0.8);
      }
    });
  });

  it("wears the elite hairline on Aura of Displacement and Shadow Meld only, else alike", () => {
    for (const id of WORN) {
      const gold = inColour(over(id), ELITE_GOLD);
      expect(gold, id).toHaveLength(id === AURA || id === MELD ? 1 : 0);
    }
    expect(over(MELD)).toEqual(over(AURA));
  });

  it("leaves Recall's far half an outline, with no charcoal and no steel in it", () => {
    const { middle, out } = shadePlace(FEET, R, 0);
    const painted = over(RECALL);
    const [near, ...rest] = charcoal(painted);
    expect(rest).toEqual([]);
    for (const p of near?.points ?? []) {
      expect((p.x - middle.x) * out.x + (p.y - middle.y) * out.y).toBeLessThan(0);
    }
    expect(inColour(painted, STEEL_EDGE)).toHaveLength(1);
    expect(inColour(painted, MOTION)).toHaveLength(2);
  });

  it("puts Shadow Walk's tie at her back by her facing alone, running or not", () => {
    const standing = over(WALK);
    expect(charcoal(standing)).toHaveLength(2);
    for (const { x } of standing.flatMap(({ points }) => points)) {
      expect(x).toBeLessThan(FEET.x - R);
    }
    expect(over(WALK, { moving: { x: 0, y: -1 } })).toEqual(standing);
    expect(over(WALK, { facing: { x: 0, y: 1 } })).not.toEqual(standing);
  });

  it("is whole at once and never moves", () => {
    for (const id of WORN) {
      expect(over(id, { startedAt: 12 }), id).toEqual(over(id));
      expect(over(id, { reducedMotion: true, clock: 15 }), id).toEqual(over(id));
    }
  });

  it("stays in the box it is culled by", () => {
    for (const id of WORN) {
      const { left, top, right, bottom } = bodyArt(id).bounds(FEET.x, FEET.y, 14, R);
      for (const before of [[], ["shadow-meld"], ["aura-of-displacement", "shadow-meld"]]) {
        for (const facing of [
          { x: 1, y: 0 },
          { x: 0, y: 1 },
        ]) {
          const at = { worn: [...before, statusOf(id)], facing };
          for (const { x, y } of over(id, at).flatMap(({ points }) => points)) {
            expect(Math.min(x - left, right - x, y - top, bottom - y), id).toBeGreaterThanOrEqual(
              0,
            );
          }
        }
      }
    }
  });

  it.each(WORN)("%s fades plain whatever ended it, gone at 300 ms", (id) => {
    const faded = ending(id, 0.15);
    expect(faded).toHaveLength(over(id).length);
    expect(Math.max(...faded.map(({ alpha }) => alpha))).toBeLessThan(0.6);
    expect(ending(id, 0.15, { spentBy: id, endedBySwing: true })).toEqual(faded);
    expect(ending(id, FADE_SECONDS)).toEqual([]);
    expect(ending(id, 0.05, { reducedMotion: true })).toEqual([]);
  });
});

const FROM = { x: 80, y: 281 };
const TO = { x: 200, y: 281 };
const STEP = { from: FROM, to: TO };
const ground = (id: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    signatureOf(id)?.impact?.paintGround(painter, strike(age, { hits: [], step: STEP, ...at }));
  });
const air = (id: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    signatureOf(id)?.impact?.paintAir(painter, strike(age, { hits: [], step: STEP, ...at }));
  });
/** How many of `painted` lie round `at`. */
const round = (painted: readonly Mark[], at: Point): number =>
  painted.filter(({ points }) => points.every((p) => off(p, at) < R + 10)).length;

describe("the steps (K1)", () => {
  it.each(SEVEN)("%s takes a message that stepped her, and no other of the skill's", (id) => {
    const art = signatureOf(id)?.impact;
    const back = strikeSent(id, [{ kind: "shadow-stepped-back", targetId: "me" }]);
    expect(back !== undefined && art?.takes?.(back)).toBe(true);
    const other = strikeSent(id, [blowOn("them")]);
    expect(other !== undefined && art?.takes?.(other)).toBe(false);
  });

  it("cuts her shadow where she left and shuts the shells where she lands", () => {
    for (const id of SEVEN.filter((other) => other !== SWAP)) {
      const cut = ground(id, 0.05);
      const shells = air(id, 0.05);
      expect(cut.length, id).toBeGreaterThan(0);
      expect(round(cut, FROM), id).toBe(cut.length);
      expect(shells.length, id).toBeGreaterThan(0);
      expect(round(shells, TO), id).toBe(shells.length);
    }
  });

  it("does both at either end of Swap, from the one step", () => {
    for (const [swapped, once] of [
      [ground(SWAP, 0.05), ground(AURA, 0.05)],
      [air(SWAP, 0.05), air(AURA, 0.05)],
    ] as const) {
      expect(swapped).toHaveLength(2 * once.length);
      expect(round(swapped, FROM)).toBe(once.length);
      expect(round(swapped, TO)).toBe(once.length);
    }
    expect([...ground(SWAP, STEP_SECONDS), ...air(SWAP, STEP_SECONDS)]).toEqual([]);
    expect(ground(SWAP, 0.05, { step: undefined })).toEqual([]);
  });

  it("is one still each under reduced motion: the cuts 500 ms, the shells 150 ms", () => {
    const still = { reducedMotion: true };
    expect(ground(SWAP, STEP_STILL - 0.01, still)).toEqual(ground(SWAP, 0, still));
    expect(ground(SWAP, STEP_STILL, still)).toEqual([]);
    expect(air(SWAP, 0.14, still)).toEqual(air(SWAP, 0, still));
    expect(air(SWAP, 0.15, still)).toEqual([]);
  });
});

describe("the fault under Wastrel's Collapse (K1)", () => {
  const FOE = { x: 230, y: 281 };
  const fault = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
    ground(WASTRELS, age, {
      step: undefined,
      radius: R,
      hits: [hit({ at: FOE, knocked: true })],
      ...at,
    });
  /** How far the two halves' seams have been shoved apart. */
  const shoved = (painted: readonly Mark[]): number => {
    const [a, b] = inColour(painted, STEEL_EDGE).map(({ points }) => points[0]);
    return a === undefined || b === undefined ? 0 : off(a, b);
  };

  it("breaks the foe's shadow across in two, out to about r+7, steel on both edges", () => {
    const open = fault(FAULT_OPENS);
    expect(charcoal(open)).toHaveLength(2);
    expect(inColour(open, STEEL_EDGE)).toHaveLength(2);
    const far = Math.max(...open.flatMap(({ points }) => points).map((p) => off(p, FOE)));
    expect(far).toBeGreaterThan(R + 7);
    expect(far).toBeLessThan(R + 13);
  });

  it("is open by 150 ms and gone by 800", () => {
    expect(shoved(fault(0))).toBeLessThan(shoved(fault(FAULT_OPENS / 2)));
    expect(shoved(fault(FAULT_OPENS / 2))).toBeLessThan(shoved(fault(FAULT_OPENS)));
    expect(shoved(fault(0.5))).toBeCloseTo(shoved(fault(FAULT_OPENS)));
    expect(fault(FAULT_SECONDS)).toEqual([]);
  });

  it("is only for a foe knocked down: one using a skill has the step alone", () => {
    const standing = { hits: [hit({ at: FOE })] };
    expect(fault(0.1, standing)).toEqual([]);
    expect(ground(WASTRELS, 0.1, standing)).toEqual(ground(AURA, 0.1));
    const art = signatureOf(WASTRELS)?.impact;
    expect(art?.life(strike(0, standing))).toBe(STEP_SECONDS);
    expect(art?.life(strike(0, { hits: [hit({ knocked: true })] }))).toBe(FAULT_SECONDS);
  });

  it("is open at once and held 500 ms under reduced motion", () => {
    const still = { reducedMotion: true };
    expect(shoved(fault(0, still))).toBeCloseTo(shoved(fault(FAULT_OPENS)));
    expect(fault(FAULT_STILL - 0.01, still)).toEqual(fault(0, still));
    expect(fault(FAULT_STILL, still)).toEqual([]);
  });
});
