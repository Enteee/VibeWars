import type { StatusId } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { playsAtCaster } from "./combat-feedback.js";
import { ENCHANT_RING_OFFSET, ENCHANTMENT_COLOUR } from "./body-rings.js";
import { GOLD } from "./fire-signatures.js";
import {
  onBodyOf,
  signatureOf,
  type CastFrame,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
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
import { SCAR } from "./steel-hexes.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { STEP_SECONDS, STEP_STILL } from "./steel-steps.js";
import { MOTION } from "./steel-swords.js";
import {
  CUTS,
  FAULT_OPENS,
  FAULT_SECONDS,
  FAULT_STILL,
  PARINGS,
  PIECE_FLIES,
  PIECES_MOST,
  SLICE_SECONDS,
} from "./steel-tethers.js";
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

const LIFT = "assassin.lift-enchantment";
const ASSAULT = "assassin.assault-enchantments";
const TWILIGHT = "assassin.signet-of-twilight";
const MALICE = "assassin.signet-of-malice";
const STRIPS = [LIFT, ASSAULT, TWILIGHT];
const RING = R + ENCHANT_RING_OFFSET;

/** The foe at 300, 300, her due west: the line from her to it is due east. */
const FOE = { x: 300, y: 300 };
let seeds = 6000;
/** A strike on a foe that lost `count` enchantments, as `removalHits` makes its hit. */
const stripped = (count: number, at: Partial<ImpactFrame> = {}): Partial<ImpactFrame> => ({
  hits: [hit({ at: FOE, damage: 0, removed: count, removedEnchantments: count })],
  casterFeet: { x: 200, y: 300 },
  caster: { x: 200, y: 279 },
  radius: R,
  step: undefined,
  seed: (seeds += 1),
  ...at,
});
/** Malice's strike, playing on her at `FEET`, `count` conditions gone. */
const pared = (count: number, at: Partial<ImpactFrame> = {}): Partial<ImpactFrame> => ({
  at: FEET,
  casterFeet: FEET,
  radius: R,
  step: undefined,
  casterRemoved: Array.from({ length: count }, () => "bleeding"),
  ...at,
});
const angleOf = (points: readonly Point[], at: Point): number => {
  const middle = points[Math.floor(points.length / 2)] ?? at;
  return Math.atan2(middle.y - at.y, middle.x - at.x);
};
/** The middles of the brass pieces, rad off due east. */
const cuts = (painted: readonly Mark[]): number[] =>
  inColour(painted, ENCHANTMENT_COLOUR).map(({ points }) => angleOf(points, FOE));
/** Compares angles, rad, whichever way round each was read. */
const expectAngles = (found: readonly number[], wanted: readonly number[]): void => {
  expect(found).toHaveLength(wanted.length);
  found.forEach((angle, index) => {
    expect(Math.cos(angle - (wanted[index] ?? NaN))).toBeCloseTo(1);
  });
};

describe("the strips and the signets (K2)", () => {
  it("casts the two signets alone, and asks for no empty target", () => {
    for (const id of [...STRIPS, MALICE]) {
      const signature = signatureOf(id);
      expect(signature?.cast !== undefined, id).toBe(id === TWILIGHT || id === MALICE);
      expect(signature?.impact?.removalHits === true, id).toBe(id !== MALICE);
      expect(signature?.impact?.casterRemovedOnly === true, id).toBe(id === MALICE);
      expect(signature?.impact?.emptyTarget, id).toBeUndefined();
    }
  });

  it.each(STRIPS)("%s takes a message that stripped an enchantment, and no other", (id) => {
    const art = signatureOf(id)?.impact;
    const used = { kind: "skill-used", casterId: "me", skillId: id, targetId: "them" } as const;
    const lost = (statusId: StatusId) =>
      strikeSent(id, [used, { kind: "status-removed", targetId: "them", statusId }]);
    const cut = lost("aura-of-displacement");
    expect(cut?.hits.map(({ removedEnchantments }) => removedEnchantments)).toEqual([1]);
    expect(cut !== undefined && art?.takes?.(cut)).toBe(true);
    const bled = lost("bleeding");
    expect(bled !== undefined && art?.takes?.(bled)).toBe(false);
    expect(strikeSent(id, [used])).toBeUndefined();
  });

  it("plays Malice on her for her own conditions, and on nobody else", () => {
    const art = signatureOf(MALICE)?.impact;
    const used = { kind: "skill-used", casterId: "me", skillId: MALICE, targetId: "them" } as const;
    const cured = strikeSent(MALICE, [
      used,
      { kind: "status-removed", targetId: "me", statusId: "bleeding" },
      { kind: "status-removed", targetId: "me", statusId: "poison" },
    ]);
    expect(cured?.casterRemoved).toHaveLength(2);
    expect(cured !== undefined && art?.takes?.(cured)).toBe(true);
    expect(cured !== undefined && art !== undefined && playsAtCaster(cured, art)).toBe(true);
    expect(cured !== undefined && art?.takes?.({ ...cured, casterRemoved: [] })).toBe(false);
    expect(strikeSent(MALICE, [used])).toBeUndefined();
  });

  it("cuts one piece for each enchantment off the line to the foe, four at most", () => {
    for (const id of [LIFT, TWILIGHT]) {
      for (const count of [1, 2, 4, 6]) {
        const at = CUTS.slice(0, Math.min(count, PIECES_MOST));
        expectAngles(cuts(air(id, 0.05, stripped(count))), at);
        const north = stripped(count, { casterFeet: { x: 300, y: 400 } });
        expectAngles(
          cuts(air(id, 0.05, north)),
          at.map((cut) => cut - Math.PI / 2),
        );
      }
    }
  });

  it("cuts the whole ring in quarters under a cross for Assault, however many went", () => {
    const seed = 5999;
    const painted = air(ASSAULT, 0.05, stripped(1, { seed }));
    expectAngles(cuts(painted), [0, Math.PI / 2, Math.PI, -Math.PI / 2]);
    expect(air(ASSAULT, 0.05, stripped(6, { seed }))).toEqual(painted);
    const lean = ({ points }: Mark): number => {
      const [from, to] = [points[0] ?? FOE, points.at(-1) ?? FOE];
      return (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
    };
    const lines = inColour(painted, STEEL_EDGE).slice(-2);
    expect(lines.map(lean).map(Math.round)).toEqual([45, -45]);
    const gold = inColour(painted, ELITE_GOLD);
    expect(gold.map(lean).map(Math.round)).toEqual([45]);
    expect(inColour(air(LIFT, 0.05, stripped(1)), ELITE_GOLD)).toEqual([]);
  });

  it("lays the dual's ghost under Assault alone, from a hit no blow aimed", () => {
    expect(ground(ASSAULT, 0.05, stripped(1)).length).toBeGreaterThan(0);
    expect(ground(LIFT, 0.05, stripped(1))).toEqual([]);
    expect(ground(TWILIGHT, 0.05, stripped(1))).toEqual([]);
  });

  it("lands the brand for Twilight alone", () => {
    expect(inColour(air(TWILIGHT, 0.05, stripped(2)), GOLD)).toHaveLength(1);
    expect(inColour(air(LIFT, 0.05, stripped(1)), GOLD)).toEqual([]);
    expect(inColour(air(ASSAULT, 0.05, stripped(2)), GOLD)).toEqual([]);
  });

  it("flings a piece 3 u out by 150 ms, fades it, and is gone by 300", () => {
    const outAt = (age: number): number => {
      const [piece] = inColour(air(LIFT, age, stripped(1)), ENCHANTMENT_COLOUR);
      return off(piece?.points[Math.floor(piece.points.length / 2)] ?? FOE, FOE) - RING;
    };
    expect(outAt(0)).toBeCloseTo(0);
    expect(outAt(0.15)).toBeCloseTo(PIECE_FLIES);
    expect(outAt(0.25)).toBeCloseTo(PIECE_FLIES);
    expect(air(LIFT, 0.25, stripped(1))[0]?.alpha).toBeLessThan(0.5);
    for (const id of STRIPS) {
      expect(air(id, SLICE_SECONDS, stripped(4)), id).toEqual([]);
    }
    expect(air(MALICE, SLICE_SECONDS, pared(4))).toEqual([]);
  });

  it("takes a paring off her own rim for each condition, four at most, and none off a foe", () => {
    for (const count of [1, 2, 4, 6]) {
      const painted = air(MALICE, 0.05, pared(count));
      expect(round(painted, FEET)).toBe(painted.length);
      expectAngles(
        inColour(painted, STEEL_EDGE).map(({ points }) => angleOf(points, FEET)),
        PARINGS.slice(0, Math.min(count, PIECES_MOST)),
      );
    }
    expect(ground(MALICE, 0.05, pared(2))).toEqual([]);
  });

  it("is one still for 150 ms under reduced motion", () => {
    const still = { reducedMotion: true, seed: 5998 };
    for (const id of [...STRIPS, MALICE]) {
      const at = id === MALICE ? pared(2, still) : stripped(2, still);
      expect(air(id, 0.1, at).length, id).toBeGreaterThan(0);
      expect(air(id, 0.1, at), id).toEqual(air(id, 0, at));
      expect(air(id, 0.16, at), id).toEqual([]);
      expect(ground(id, 0.16, at), id).toEqual([]);
    }
  });

  it.each([TWILIGHT, MALICE])("%s casts H's band, shut from the start when still", (id) => {
    const casting = (progress: number, at: Partial<CastFrame> = {}): Mark[] =>
      marks((painter) => {
        signatureOf(id)?.cast?.paintAir(painter, {
          hand: { x: 209, y: 267 },
          feet: { x: 200, y: 281 },
          facing: { x: 1, y: 0 },
          beat: { phase: "casting", skillId: id, progress, seconds: 1 },
          corpses: [],
          clock: 0,
          reducedMotion: false,
          seed: 3,
          ...at,
        });
      });
    expect(casting(0.4)).not.toEqual(casting(0.8));
    expect(casting(0, { reducedMotion: true })).toEqual(casting(1));
  });
});

describe("Mark of Instability's fault (K3)", () => {
  const MARK = "assassin.mark-of-instability";
  const knocked = { step: undefined, radius: R, hits: [hit({ at: FOE, knocked: true })] };
  const art = signatureOf(MARK)?.impact;

  it("wears board G's scar on the foe, and only the fault for an impact", () => {
    expect(Object.keys(signatureOf(MARK) ?? {}).sort()).toEqual(["impact", "onBody"]);
    expect(onBodyOf("mark-of-instability")).toEqual({ skillId: MARK, art: SCAR });
    expect(art?.emptyTarget).toBeUndefined();
  });

  it("takes the dual's knockdown that spent it, and declines the cast that marked the foe", () => {
    const spent = strikeSent(MARK, [
      { kind: "knocked-down", targetId: "them", durationSeconds: 2 },
      { kind: "status-expired", targetId: "them", statusId: "mark-of-instability" },
    ]);
    expect(spent?.hits.map((one) => one.knocked)).toEqual([true]);
    expect(spent !== undefined && art?.takes?.(spent)).toBe(true);
    // A foe already down is not knocked down again: the scar fades alone.
    const down = strikeSent(MARK, [
      { kind: "status-expired", targetId: "them", statusId: "mark-of-instability" },
    ]);
    expect(down !== undefined && art?.takes?.(down)).toBe(false);
    const cast = strikeSent(MARK, [
      { kind: "skill-used", casterId: "me", skillId: MARK, targetId: "them" },
      {
        kind: "status-applied",
        targetId: "them",
        statusId: "mark-of-instability",
        durationSeconds: 20,
      },
    ]);
    expect(cast).toBeUndefined();
  });

  it("opens Wastrel's fault under the foe by 150 ms, gone by 800, with nothing in the air", () => {
    expect(art?.life(strike(0, knocked))).toBe(FAULT_SECONDS);
    for (const age of [0, FAULT_OPENS, 0.7]) {
      expect(ground(MARK, age, knocked)).not.toEqual([]);
      expect(ground(MARK, age, knocked)).toEqual(ground(WASTRELS, age, knocked));
      expect(air(MARK, age, knocked)).toEqual([]);
    }
    expect(ground(MARK, FAULT_SECONDS, knocked)).toEqual([]);
  });

  it("is one still for 500 ms under reduced motion", () => {
    const still = { ...knocked, reducedMotion: true };
    expect(art?.life(strike(0, still))).toBe(FAULT_STILL);
    expect(ground(MARK, 0, still)).toEqual(ground(MARK, FAULT_OPENS, knocked));
    expect(ground(MARK, FAULT_STILL - 0.01, still)).toEqual(ground(MARK, 0, still));
    expect(ground(MARK, FAULT_STILL, still)).toEqual([]);
  });
});
