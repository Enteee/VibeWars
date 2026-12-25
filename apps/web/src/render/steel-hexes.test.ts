import { describe, expect, it } from "vitest";
import { onBodyOf, signatureOf, type OnBodyFrame, type Point } from "./skill-signatures.js";
import { bodyArt, inkOf, marks, onBody, statusOf, type Mark } from "./signatures/test-support.js";
import { SHADOW } from "./steel-daggers.js";
import {
  DEADLY_HEXES,
  ELITE_HEXES,
  SCAR,
  SCAR_LONG,
  SCAR_RIM,
  SCAR_SECONDS,
  scarPlace,
  SCARS_MOST,
  scarsOf,
  STEEL_HEXES_SIGNATURES,
} from "./steel-hexes.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { MOTION } from "./steel-swords.js";
import { ELITE_GOLD, IRON_DARK, STEEL, STEEL_EDGE } from "./steel-vocab.js";

/** test-support's body: feet at 200, 300, radius 14; its status applied at 10 s. */
const FEET = { x: 200, y: 300 };
const R = 14;
const LANDED = 10;
const CLOCK = 12;
const WALKING = { x: 1, y: 0 };

const TOXIN = "enduring-toxin";
const FEAR = "shameful-fear";
const skillOf = (id: string): string => `assassin.${id}`;

/** A frame of the hex `id`, worn alone unless `at` says what else is. */
function wearing(id: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(CLOCK, { statusId: id, worn: [id], hexed: true, ...at });
}

const over = (id: string, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    SCAR.paintOver(painter, wearing(id, at));
  });
const ended = (id: string, t: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => SCAR.end?.paint(painter, wearing(id, at), t));

const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);

/** How far `painted`'s ink runs along the rim at `slot`: from and to, u from the scar's middle. */
function runAlong(painted: readonly Mark[], slot = 1): [number, number] {
  const { middle, way } = scarPlace(FEET, R, slot);
  const along = painted
    .flatMap(inkOf)
    .map((p) => (p.x - middle.x) * way.x + (p.y - middle.y) * way.y);
  return [Math.min(...along), Math.max(...along)];
}

/** The cut's length: its charcoal is painted first of all. */
function cutLong(painted: readonly Mark[]): number {
  const [from, to] = runAlong(coloured(painted, SHADOW).slice(0, 1));
  return to - from;
}

describe("the scar's hooks (G1)", () => {
  it("registers the eleven, each a worn look alone on the status its skill puts on the foe", () => {
    expect(Object.keys(STEEL_HEXES_SIGNATURES)).toEqual(DEADLY_HEXES.map(skillOf));
    for (const id of DEADLY_HEXES) {
      expect(Object.keys(signatureOf(skillOf(id)) ?? {})).toEqual(["onBody"]);
      expect(statusOf(skillOf(id))).toBe(id);
      expect(onBodyOf(id)).toEqual({ skillId: skillOf(id), art: SCAR });
      expect(bodyArt(skillOf(id))).toBe(SCAR);
    }
  });

  it("draws nothing on her for Siphon Speed's haste, nor under any body", () => {
    expect(onBodyOf("siphon-speed-haste")).toBeUndefined();
    expect(over("siphon-speed-haste")).toEqual([]);
    const under = marks((painter) => {
      SCAR.paintUnder(painter, wearing(TOXIN));
    });
    expect(under).toEqual([]);
  });
});

describe("the scar's place (G1)", () => {
  it("is taken in catalog order whatever the worn order, four at most, by these hexes only", () => {
    const worn = ["scorpion-wire", "burning", "mark-of-death", "seeping-wound", "expose-defenses"];
    const slots = ["expose-defenses", "mark-of-death", "scorpion-wire"];
    expect(scarsOf(worn)).toEqual(slots);
    expect(scarsOf([...worn].reverse())).toEqual(slots);
    expect(scarsOf([])).toEqual([]);
    expect(SCARS_MOST).toBe(4);
    expect(scarsOf([...DEADLY_HEXES].reverse())).toEqual(DEADLY_HEXES.slice(0, 4));
  });

  it("runs left from straight under the body, 0.45 rad a slot, 4.6 u off the rim", () => {
    for (const slot of [1, 2, 3, 4]) {
      const { middle } = scarPlace(FEET, R, slot);
      const from = { x: middle.x - FEET.x, y: middle.y - FEET.y };
      expect(Math.hypot(from.x, from.y)).toBeCloseTo(R + 4.6);
      expect(Math.atan2(from.y, from.x)).toBeCloseTo(Math.PI / 2 + (slot - 1) * 0.45);
    }
  });

  it.each(DEADLY_HEXES)("%s: never turns with the body", (id) => {
    const facings: Point[] = [
      { x: 0, y: 1 },
      { x: -1, y: 0 },
      { x: 0, y: -1 },
    ];
    for (const facing of facings) {
      expect(over(id, { facing })).toEqual(over(id));
    }
  });

  it("does not draw a fifth, which takes the place an ending one leaves", () => {
    const five = [TOXIN, "mark-of-death", "siphon-speed", FEAR, "augury-of-death"];
    const last = { worn: five };
    expect(over("augury-of-death", last)).toEqual([]);
    const [from, to] = runAlong(over("mark-of-death", { worn: five }).slice(0, 1), 2);
    expect(from + to).toBeCloseTo(0);
    // Slot 2 gone: the rest shift up, its own fade stays, read off the frame it was last worn.
    const left = five.filter((id) => id !== "mark-of-death");
    expect(over("siphon-speed", { worn: left })).not.toEqual(over("siphon-speed", last));
    expect(over("augury-of-death", { worn: left })).not.toEqual([]);
    const fading = ended("mark-of-death", 0, last);
    expect(fading).toEqual(over("mark-of-death", last));
  });

  it("keeps every cut in the row clear of the next", () => {
    const cuts = [1, 2, 3, 4].map((slot) => {
      const worn = [FEAR, "mark-of-death", TOXIN, "siphon-strength"];
      const id = scarsOf(worn)[slot - 1] ?? "";
      return coloured(over(id, { worn }), SHADOW).slice(0, 1).flatMap(inkOf);
    });
    cuts.slice(1).forEach((cut, index) => {
      const gaps = cut.flatMap((p) =>
        (cuts[index] ?? []).map((q) => Math.hypot(p.x - q.x, p.y - q.y)),
      );
      expect(Math.min(...gaps)).toBeGreaterThan(2 * SCAR_RIM);
    });
  });
});

describe("the scar and its tips (G1)", () => {
  it("draws every rim, then every charcoal, then the iron and the lit", () => {
    for (const id of DEADLY_HEXES) {
      const order = over(id).map(({ colour }) => colour);
      const charcoal = order.filter((colour) => colour === SHADOW).length;
      expect(charcoal).toBeGreaterThan(0);
      expect(order.slice(0, 2 * charcoal)).toEqual([
        ...Array<number>(charcoal).fill(MOTION),
        ...Array<number>(charcoal).fill(SHADOW),
      ]);
    }
  });

  it("lays a whole cut 6 u long, its round ends inside it", () => {
    expect(SCAR_LONG).toBe(6);
    expect(cutLong(over("mark-of-death"))).toBeCloseTo(SCAR_LONG);
    expect(cutLong(over("siphon-speed"))).toBeCloseTo(SCAR_LONG);
  });

  it.each([
    ["expose-defenses", [1.8]],
    ["mark-of-insecurity", [1.2, 1.2]],
  ] as const)("%s: a cut in pieces, flat at the ends so its gaps stay open", (id, gaps) => {
    const pieces = coloured(over(id), SHADOW);
    expect(pieces.every(({ name }) => name === "strokePoints")).toBe(true);
    const runs = pieces.map((piece) => runAlong([piece]));
    expect(runs).toHaveLength(gaps.length + 1);
    gaps.forEach((gap, index) => {
      expect((runs[index + 1]?.[0] ?? 0) - (runs[index]?.[1] ?? 0)).toBeCloseTo(gap);
    });
  });

  it("tells the eleven apart by shape alone", () => {
    const shapes = DEADLY_HEXES.map((id) =>
      JSON.stringify(over(id).map(({ name, points }) => [name, points])),
    );
    expect(new Set(shapes).size).toBe(DEADLY_HEXES.length);
  });

  it("puts the elite's hairline on the four elites", () => {
    const gold = DEADLY_HEXES.filter((id) => coloured(over(id), ELITE_GOLD).length > 0);
    expect(gold).toEqual([
      "shroud-of-silence",
      "assassins-promise",
      "mark-of-insecurity",
      "siphon-strength",
    ]);
    expect(new Set(gold)).toEqual(ELITE_HEXES);
  });

  it("aims Augury of Death's steel point in at the body, short of its rim", () => {
    const [point] = coloured(over("augury-of-death"), STEEL);
    const near = Math.min(
      ...(point === undefined ? [] : inkOf(point)).map((p) =>
        Math.hypot(p.x - FEET.x, p.y - FEET.y),
      ),
    );
    expect(near).toBeGreaterThan(R);
    expect(near).toBeLessThan(R + 2.5);
  });

  it("stretches Enduring Toxin's tail and lights Shameful Fear's ticks on a walking foe, and no other", () => {
    const moved = DEADLY_HEXES.filter(
      (id) => JSON.stringify(over(id, { moving: WALKING })) !== JSON.stringify(over(id)),
    );
    expect(moved).toEqual([TOXIN, FEAR]);

    const reach = (painted: readonly Mark[]): number =>
      Math.max(...painted.flatMap(inkOf).map((p) => p.y - FEET.y));
    expect(coloured(over(TOXIN), SHADOW)).toHaveLength(1 + 3);
    expect(coloured(over(TOXIN, { moving: WALKING }), SHADOW)).toHaveLength(1 + 4);
    expect(reach(over(TOXIN, { moving: WALKING }))).toBeGreaterThan(reach(over(TOXIN)) + 3);

    expect(coloured(over(FEAR), STEEL_EDGE)).toEqual([]);
    expect(coloured(over(FEAR, { moving: WALKING }), STEEL_EDGE)).toHaveLength(2);
  });

  it("stays inside its bounds in every slot, walking and standing", () => {
    const box = SCAR.bounds(FEET.x, FEET.y, 40, R);
    for (const id of DEADLY_HEXES) {
      const before = DEADLY_HEXES.slice(0, DEADLY_HEXES.indexOf(id));
      for (let others = 0; others <= Math.min(before.length, 3); others += 1) {
        for (const moving of [undefined, WALKING]) {
          for (const p of over(id, { worn: [...before.slice(0, others), id], moving }).flatMap(
            inkOf,
          )) {
            expect(p.x).toBeGreaterThanOrEqual(box.left);
            expect(p.x).toBeLessThanOrEqual(box.right);
            expect(p.y).toBeGreaterThanOrEqual(box.top);
            expect(p.y).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });
});

describe("the scar's landing and its end (G1)", () => {
  const at = (age: number, more: Partial<OnBodyFrame> = {}): Partial<OnBodyFrame> => ({
    clock: LANDED + age,
    ...more,
  });

  it("draws the cut out over 300 ms, half of it at 150, its tip in the last fifth", () => {
    expect(SCAR_SECONDS).toBe(0.3);
    const id = "mark-of-death";
    expect(cutLong(over(id, at(0.15)))).toBeCloseTo(SCAR_LONG / 2);
    expect(cutLong(over(id, at(0.3)))).toBeCloseTo(SCAR_LONG);
    expect(coloured(over(id, at(0.23)), SHADOW)).toHaveLength(1);
    const tip = coloured(over(id, at(0.27)), SHADOW)[1];
    expect(tip?.alpha).toBeCloseTo(0.5);
    expect(over(id, at(0.3))).toEqual(over(id));
  });

  it.each(DEADLY_HEXES)("%s: whole at once on a renewal and under reduced motion", (id) => {
    expect(over(id, at(0.05))).not.toEqual(over(id));
    // A renewal moves `startedAt` along with it.
    expect(over(id, at(0, { renewedAt: LANDED }))).toEqual(over(id));
    expect(over(id, at(0, { reducedMotion: true }))).toEqual(over(id));
  });

  it("still tells a walking foe under reduced motion", () => {
    for (const id of [TOXIN, FEAR]) {
      const still = { reducedMotion: true };
      expect(over(id, { ...still, moving: WALKING })).toEqual(over(id, { moving: WALKING }));
    }
  });

  it.each(DEADLY_HEXES)("%s: fades plain over 0.3 s, whatever ended it", (id) => {
    expect(SCAR.end?.seconds).toBe(FADE_SECONDS);
    const worn = over(id);
    // G2 (#5992) changes this for Augury of Death and Scorpion Wire.
    for (const spentBy of [null, skillOf(id), "monk.smite-hex"]) {
      const fading = ended(id, 0.5, { spentBy });
      expect(fading.map(({ points }) => points)).toEqual(worn.map(({ points }) => points));
      fading.forEach(({ alpha }, index) => {
        expect(alpha).toBeCloseTo((worn[index]?.alpha ?? 0) / 2);
      });
      expect(ended(id, 1, { spentBy }).every(({ alpha }) => alpha === 0)).toBe(true);
    }
  });

  it("keeps the iron line down the cut as it grows", () => {
    const [from, to] = runAlong(coloured(over("mark-of-death", at(0.25)), IRON_DARK));
    expect(to).toBeCloseTo(-from);
    expect(to - from).toBeLessThan(SCAR_LONG);
  });
});
