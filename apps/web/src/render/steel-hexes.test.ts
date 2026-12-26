import { describe, expect, it } from "vitest";
import { AIR_CAP, STILL_FLASH } from "./signature-kit.js";
import {
  onBodyOf,
  signatureOf,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  inkOf,
  marks,
  onBody,
  statusOf,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { laidPalmOf, PALM_CAST, paintPalm } from "./steel-crits.js";
import { landingOf, SHADOW, thrustAlpha } from "./steel-daggers.js";
import { bandsOf } from "./steel-hammers.js";
import {
  DEADLY_HEXES,
  ELITE_HEXES,
  FAULT_HEX,
  HASTE,
  HASTE_LONG,
  hastePlace,
  PROMISE_PAID,
  SCAR,
  SCAR_LONG,
  SCAR_ORDER,
  SCAR_RIM,
  SCAR_SECONDS,
  scarPlace,
  SCARS_MOST,
  SHADOW_HEXES,
  scarsOf,
  STEEL_HEXES_SIGNATURES,
  STEP_HEXES,
  STEP_SPRING,
  STEP_WAIT,
} from "./steel-hexes.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { MOTION } from "./steel-swords.js";
import { ELITE_GOLD, ENERGY, IRON_DARK, SPARK, STEEL, STEEL_EDGE } from "./steel-vocab.js";

/** test-support's body: feet at 200, 300, radius 14; its status applied at 10 s. */
const FEET = { x: 200, y: 300 };
const R = 14;
const LANDED = 10;
const CLOCK = 12;
const WALKING = { x: 1, y: 0 };

const SHROUD = "shroud-of-silence";
const SIPHON = "siphon-speed";
const HASTED = "siphon-speed-haste";
const TOXIN = "enduring-toxin";
const FEAR = "shameful-fear";
const PROMISE = "assassins-promise";
const AUGURY = "augury-of-death";
const WIRE = "scorpion-wire";
const PRISON = "shadow-prison";
const FANG = "shadow-fang";
const DARK = "dark-prison";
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

/** What a hex has besides its worn look: the Promise's pay (G2), the Shroud's hand and her haste (G3), the five that step (H1), and the Mark's fault (K3). */
const HOOKS: Readonly<Record<string, readonly string[]>> = {
  [PROMISE]: ["impact", "onBody"],
  [SHROUD]: ["cast", "impact", "onBody"],
  [SIPHON]: ["onBody", "onBodyCaster"],
  [AUGURY]: ["impact", "onBody"],
  [WIRE]: ["impact", "onBody"],
  [PRISON]: ["impact", "onBody"],
  [FANG]: ["impact", "onBody"],
  [DARK]: ["impact", "onBody"],
  [FAULT_HEX]: ["impact", "onBody"],
};

describe("the scar's hooks (G1)", () => {
  it("registers the nineteen, each a worn look alone on the status its skill puts on the foe", () => {
    // Mark of Instability's entry is with its fault, in steel-tethers.ts (K3).
    const here = SCAR_ORDER.filter((id) => id !== FAULT_HEX);
    expect(Object.keys(STEEL_HEXES_SIGNATURES)).toEqual(here.map(skillOf));
    for (const id of SCAR_ORDER) {
      expect(Object.keys(signatureOf(skillOf(id)) ?? {}).sort()).toEqual(HOOKS[id] ?? ["onBody"]);
      expect(statusOf(skillOf(id))).toBe(id);
      expect(onBodyOf(id)).toEqual({ skillId: skillOf(id), art: SCAR });
      expect(bodyArt(skillOf(id))).toBe(SCAR);
    }
  });

  it("draws no scar for Siphon Speed's haste, and nothing under any body", () => {
    expect(over(HASTED)).toEqual([]);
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

  it("tells the nineteen apart by shape alone", () => {
    const shapes = SCAR_ORDER.map((id) =>
      JSON.stringify(over(id).map(({ name, points }) => [name, points])),
    );
    expect(new Set(shapes).size).toBe(SCAR_ORDER.length);
  });

  it("puts the elite's hairline on the seven elites", () => {
    const gold = SCAR_ORDER.filter((id) => coloured(over(id), ELITE_GOLD).length > 0);
    expect(gold).toEqual([
      "shroud-of-silence",
      "assassins-promise",
      "mark-of-insecurity",
      "siphon-strength",
      PRISON,
      "hidden-caltrops",
      "shadow-shroud",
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
    for (const id of SCAR_ORDER) {
      const before = SCAR_ORDER.slice(0, SCAR_ORDER.indexOf(id));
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

describe("Shadow Arts' four in the row (I2)", () => {
  it("take their slots after the fourteen, so none of those moves", () => {
    expect(SHADOW_HEXES).toEqual([
      "mirrored-stance",
      "hidden-caltrops",
      "shadow-shroud",
      "shadowy-burden",
    ]);
    expect(SCAR_ORDER.slice(0, 18)).toEqual([...DEADLY_HEXES, ...STEP_HEXES, ...SHADOW_HEXES]);
    expect(scarsOf([...SHADOW_HEXES, "seeping-wound"].reverse())).toEqual(SHADOW_HEXES);
    expect(scarsOf([...SHADOW_HEXES, DARK])).toEqual([DARK, ...SHADOW_HEXES.slice(0, 3)]);
  });
});

describe("Mark of Instability's scar (K3)", () => {
  /** The tip's two halves: painted before the cut. */
  const halves = (painted: readonly Mark[]): Mark[] => coloured(painted, SHADOW).slice(0, -1);
  /** Where `mark`'s ink is centred from the scar's middle at `slot`, u: along the cut and out. */
  const centre = (mark: Mark | undefined, slot = 1): [number, number] => {
    const { middle, way, out } = scarPlace(FEET, R, slot);
    const mean = (toward: Point): number => {
      const far = (mark === undefined ? [] : inkOf(mark)).map(
        (p) => (p.x - middle.x) * toward.x + (p.y - middle.y) * toward.y,
      );
      return (Math.min(...far) + Math.max(...far)) / 2;
    };
    return [mean(way), mean(out)];
  };

  it("takes the nineteenth and last slot, so none of the others moves", () => {
    expect(SCAR_ORDER).toHaveLength(19);
    expect(SCAR_ORDER.at(-1)).toBe(FAULT_HEX);
    expect(scarsOf([FAULT_HEX, "shadowy-burden", TOXIN])).toEqual([
      TOXIN,
      "shadowy-burden",
      FAULT_HEX,
    ]);
    const four = DEADLY_HEXES.slice(0, 4);
    expect(scarsOf([FAULT_HEX, ...four])).toEqual(four);
    expect(over(FAULT_HEX, { worn: [FAULT_HEX, ...four] })).toEqual([]);
  });

  it("hangs the fault in small 5 u out, its halves slipped past each other along the cut", () => {
    for (const slot of [1, 2, 3, 4]) {
      const worn = [...DEADLY_HEXES.slice(0, slot - 1), FAULT_HEX];
      const tip = halves(over(FAULT_HEX, { worn }));
      expect(tip).toHaveLength(2);
      const [a, b] = [centre(tip[0], slot), centre(tip[1], slot)];
      expect(a[0] - b[0]).toBeCloseTo(2 * 1.1);
      expect((a[1] + b[1]) / 2).toBeCloseTo(5, 0);
      expect(a[1]).toBeGreaterThan(b[1]);
    }
    expect(coloured(over(FAULT_HEX), STEEL_EDGE)).toHaveLength(2);
    expect(coloured(over(FAULT_HEX), ELITE_GOLD)).toEqual([]);
  });

  it("draws the tip in the last fifth, and whole at once on a renewal and under reduced motion", () => {
    const at = (age: number, more: Partial<OnBodyFrame> = {}): Mark[] =>
      over(FAULT_HEX, { clock: LANDED + age, ...more });
    expect(halves(at(0.23))).toEqual([]);
    for (const { alpha } of halves(at(0.27))) {
      expect(alpha).toBeCloseTo(0.5);
    }
    expect(at(0.3)).toEqual(over(FAULT_HEX));
    expect(at(0, { renewedAt: LANDED })).toEqual(over(FAULT_HEX));
    expect(at(0, { reducedMotion: true })).toEqual(over(FAULT_HEX));
  });

  it("is gone at once when its own knockdown spent it, and fades plain otherwise", () => {
    for (const reducedMotion of [false, true]) {
      for (const t of [0, 0.5, 1]) {
        expect(ended(FAULT_HEX, t, { spentBy: skillOf(FAULT_HEX), reducedMotion })).toEqual([]);
      }
    }
    const worn = over(FAULT_HEX);
    for (const spentBy of [null, "monk.smite-hex"]) {
      const fading = ended(FAULT_HEX, 0.5, { spentBy });
      expect(fading.map(({ points }) => points)).toEqual(worn.map(({ points }) => points));
      fading.forEach(({ alpha }, index) => {
        expect(alpha).toBeCloseTo((worn[index]?.alpha ?? 0) / 2);
      });
      expect(ended(FAULT_HEX, 1, { spentBy }).every(({ alpha }) => alpha === 0)).toBe(true);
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

  it.each(DEADLY_HEXES)("%s: fades plain over 0.3 s, unless it fired", (id) => {
    expect(SCAR.end?.seconds).toBe(FADE_SECONDS);
    const worn = over(id);
    // Augury of Death and Scorpion Wire ended by their own skill have fired (G2).
    const own = id === AUGURY || id === WIRE ? [] : [skillOf(id)];
    for (const spentBy of [null, ...own, "monk.smite-hex"]) {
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

describe("the two that fire on the foe (G2)", () => {
  const fired = (id: string, t: number, more: Partial<OnBodyFrame> = {}): Mark[] =>
    ended(id, t, { spentBy: skillOf(id), ...more });
  /** How far in `painted`'s ink runs from the scar's line at `slot`, u. */
  const inward = (painted: readonly Mark[], slot = 1): number => {
    const { middle, out } = scarPlace(FEET, R, slot);
    const line = { x: middle.x + out.x * 0.3, y: middle.y + out.y * 0.3 };
    return Math.max(
      ...painted
        .flatMap(({ points }) => points)
        .map((p) => (line.x - p.x) * out.x + (line.y - p.y) * out.y),
    );
  };
  /** The strike's own steel: painted after the whole scar. */
  const struck = (painted: readonly Mark[]): Mark[] => coloured(painted, STEEL).slice(-1);
  /** Where a spark sits: its centre, off its four extremes. */
  const centreOf = ({ points }: Mark): Point => ({
    x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
    y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
  });

  it("drives Augury of Death's point 8 u in, from the length it was worn at", () => {
    expect(inward(struck(fired(AUGURY, 0)))).toBeCloseTo(2.8);
    expect(inward(struck(fired(AUGURY, 0.25)))).toBeCloseTo(5.4);
    expect(inward(struck(fired(AUGURY, 0.5)))).toBeCloseTo(8);
    expect(inward(struck(fired(AUGURY, 0.99)))).toBeCloseTo(8);
    expect(fired(AUGURY, 1)).toEqual([]);
  });

  it("sparks where the point crosses the rim, once it has", () => {
    expect(coloured(fired(AUGURY, 0.2), SPARK)).toEqual([]);
    const [spark] = coloured(fired(AUGURY, 0.5), SPARK);
    expect(spark).toBeDefined();
    const at = spark === undefined ? FEET : centreOf(spark);
    expect(Math.abs(Math.hypot(at.x - FEET.x, at.y - FEET.y) - R)).toBeLessThan(0.5);
  });

  it("holds Scorpion Wire's wire taut and lit for 100 ms, then snaps it in two lit ends", () => {
    // 50 ms, then 150.
    const taut = coloured(fired(WIRE, 1 / 6), STEEL_EDGE);
    expect(taut).toHaveLength(1);
    expect(coloured(fired(WIRE, 1 / 6), SPARK)).toEqual([]);

    const snapped = coloured(fired(WIRE, 0.5), STEEL_EDGE);
    expect(snapped).toHaveLength(2);
    const [root, end] = taut[0]?.points ?? [];
    expect(snapped[0]?.points[0]).toEqual(root);
    expect(snapped[1]?.points[1]).toEqual(end);
    const [a, b] = [snapped[0]?.points[1] ?? FEET, snapped[1]?.points[0] ?? FEET];
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(1.8);
    const [spark] = coloured(fired(WIRE, 0.5), SPARK);
    const middle = spark === undefined ? FEET : centreOf(spark);
    expect(middle.x).toBeCloseTo((a.x + b.x) / 2);
    expect(middle.y).toBeCloseTo((a.y + b.y) / 2);
    // Only the cut is left in charcoal: no dark wire bridges the gap.
    expect(coloured(fired(WIRE, 0.5), SHADOW)).toHaveLength(1);
    expect(fired(WIRE, 1)).toEqual([]);
  });

  it.each([AUGURY, WIRE])("%s: fades the scar under its beat, holding it first", (id) => {
    const cut = (t: number): number => coloured(fired(id, t), SHADOW)[0]?.alpha ?? 0;
    expect(cut(0.4)).toBe(1);
    expect(cut(0.75)).toBeCloseTo(0.5);
  });

  it("beats each in its own slot when both fire at once, and not at all past the fourth", () => {
    const worn = [WIRE, AUGURY];
    expect(fired(AUGURY, 0.5, { worn })).toEqual(fired(AUGURY, 0.5));
    expect(inward(struck(fired(AUGURY, 0.5, { worn: [TOXIN, AUGURY] })), 2)).toBeCloseTo(8);
    expect(fired(WIRE, 0.5, { worn })).not.toEqual(fired(WIRE, 0.5));
    const four = [TOXIN, "mark-of-death", FEAR, AUGURY, WIRE];
    expect(fired(WIRE, 0.5, { worn: four })).toEqual([]);
  });

  it.each([AUGURY, WIRE])("%s: one still under reduced motion", (id) => {
    const still = fired(id, 0, { reducedMotion: true });
    expect(coloured(still, SPARK)).toHaveLength(1);
    for (const t of [0.2, 0.5, 0.9]) {
      expect(fired(id, t, { reducedMotion: true })).toEqual(still);
    }
  });

  it.each([AUGURY, WIRE])("%s: stays inside its bounds in every slot", (id) => {
    const box = SCAR.bounds(FEET.x, FEET.y, 40, R);
    for (const others of [[], [TOXIN], [TOXIN, "mark-of-death"], [TOXIN, "mark-of-death", FEAR]]) {
      for (const t of [0, 0.5]) {
        for (const p of fired(id, t, { worn: [...others, id] }).flatMap(inkOf)) {
          expect(p.x).toBeGreaterThanOrEqual(box.left);
          expect(p.x).toBeLessThanOrEqual(box.right);
          expect(p.y).toBeGreaterThanOrEqual(box.top);
          expect(p.y).toBeLessThanOrEqual(box.bottom);
        }
      }
    }
  });
});

describe("Assassin's Promise paid (G2)", () => {
  const paid = (age: number, reducedMotion = false): Mark[] =>
    marks((painter) => {
      PROMISE_PAID.paintAir(
        painter,
        strike(age, { at: FEET, radius: R, hits: [], energy: true, reducedMotion }),
      );
    });

  it("takes the bearer's death, which only gives her Energy, and declines the cast", () => {
    const skill = skillOf(PROMISE);
    expect(PROMISE_PAID.energyOnly).toBe(true);
    const pay = strikeSent(skill, [{ kind: "energy-gain", targetId: "me", amount: 17 }]);
    expect(pay).toMatchObject({ energy: true, hits: [] });
    const cast = strikeSent(skill, [
      { kind: "skill-used", casterId: "me", skillId: skill, targetId: "foe" },
      { kind: "status-applied", targetId: "foe", statusId: PROMISE, durationSeconds: 13 },
    ]);
    expect(cast).toBeUndefined();
  });

  it("hooks in energy blue at her left shoulder, 4.6 u off her rim", () => {
    const { middle, out } = hastePlace(FEET, R);
    expect(Math.hypot(middle.x - FEET.x, middle.y - FEET.y)).toBeCloseTo(R + 4.6);
    expect(out.x).toBeCloseTo(Math.cos(Math.PI + 0.6));
    expect(out.y).toBeCloseTo(Math.sin(Math.PI + 0.6));
    const [hook] = coloured(paid(0), ENERGY);
    expect(hook?.points).toHaveLength(3);
    for (const p of hook?.points ?? []) {
      expect(Math.hypot(p.x - middle.x, p.y - middle.y)).toBeLessThan(3.5);
    }
  });

  it("flares its spark over 300 ms and is gone", () => {
    expect(PROMISE_PAID.life(strike(0))).toBe(FADE_SECONDS);
    const wide = (age: number): number => coloured(paid(age), SPARK)[0]?.width ?? 0;
    expect(wide(0.15)).toBeGreaterThan(wide(0));
    expect(paid(FADE_SECONDS)).toEqual([]);
  });

  it("is one short still under reduced motion", () => {
    expect(paid(0, true)).not.toEqual([]);
    expect(paid(STILL_FLASH - 0.01, true)).toEqual(paid(0, true));
    expect(paid(STILL_FLASH, true)).toEqual([]);
  });
});

describe("Shroud of Silence's hand (G3)", () => {
  const shroud = signatureOf(skillOf(SHROUD));
  const laid = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
    marks((painter) => {
      shroud?.impact?.paintAir(painter, strike(age, { hits: [hit({ targeted: true })], ...at }));
    });
  /** The palm at `alpha` where F2 lays it, and nothing else. */
  const palmAt = (alpha: number): Mark[] => {
    const frame = strike(0.05, { hits: [hit({ targeted: true })] });
    const land = landingOf(frame, hit({ targeted: true }));
    const palm = land && laidPalmOf(land, bandsOf(frame), false);
    if (palm === undefined) {
      throw new Error("no palm");
    }
    return marks((painter) => {
      paintPalm(painter, palm.at, 1, palm.thumb, alpha);
    });
  };

  it("casts with the hand drawn back, as F's touches do", () => {
    expect(shroud?.cast).toBe(PALM_CAST);
  });

  it("lays the open palm over nothing, whatever it applied", () => {
    expect(laid(0.05)).toEqual(palmAt(thrustAlpha(0.05, false)));
    expect(laid(0.05)).not.toEqual([]);
    for (const applied of [[], [SHROUD]]) {
      expect(laid(0.05, { hits: [hit({ targeted: true, applied })] })).toEqual(laid(0.05));
    }
    expect(laid(AIR_CAP)).toEqual([]);
  });

  it("is one short still under reduced motion", () => {
    expect(laid(0, { reducedMotion: true })).toEqual(palmAt(1));
    expect(laid(STILL_FLASH - 0.01, { reducedMotion: true })).toEqual(palmAt(1));
    expect(laid(STILL_FLASH, { reducedMotion: true })).toEqual([]);
  });
});

describe("Siphon Speed's haste on her (G3)", () => {
  const her = (at: Partial<OnBodyFrame> = {}): OnBodyFrame =>
    onBody(CLOCK, { statusId: HASTED, worn: [HASTED], ...at });
  const hasted = (at: Partial<OnBodyFrame> = {}): Mark[] =>
    marks((painter) => {
      HASTE.paintOver(painter, her(at));
    });
  /** How far `painted` runs along her shoulder, u from the haste's middle, without the round ends. */
  const long = (painted: readonly Mark[]): number => {
    const { middle, way } = hastePlace(FEET, R);
    const along = coloured(painted, MOTION)
      .flatMap(inkOf)
      .map((p) => (p.x - middle.x) * way.x + (p.y - middle.y) * way.y);
    return Math.max(...along) - Math.min(...along) - 1.2;
  };

  it("is her status's look, and the scar still the foe's", () => {
    expect(onBodyOf(HASTED)).toEqual({ skillId: skillOf(SIPHON), art: HASTE });
    expect(onBodyOf(SIPHON)).toEqual({ skillId: skillOf(SIPHON), art: SCAR });
  });

  it("lies at her left shoulder, a grey streak with a steel head", () => {
    const { middle } = hastePlace(FEET, R);
    const painted = hasted();
    expect(painted.map(({ colour }) => colour)).toEqual([MOTION, SHADOW, STEEL]);
    for (const p of painted.flatMap(inkOf)) {
      expect(Math.hypot(p.x - middle.x, p.y - middle.y)).toBeLessThan(HASTE_LONG / 2 + 1);
    }
  });

  it("draws in over 300 ms, half of it at 150", () => {
    const at = (age: number): Mark[] => hasted({ clock: LANDED + age });
    expect(long(at(0.15))).toBeCloseTo(HASTE_LONG / 2);
    expect(long(at(0.3))).toBeCloseTo(HASTE_LONG);
    expect(at(0.3)).toEqual(hasted());
  });

  it("is whole at once under reduced motion and when it was put on again", () => {
    expect(hasted({ clock: LANDED, reducedMotion: true })).toEqual(hasted());
    expect(hasted({ clock: LANDED, renewedAt: LANDED })).toEqual(hasted());
  });

  it("fades over 0.3 s at its end", () => {
    const ending = (t: number): Mark[] => marks((painter) => HASTE.end?.paint(painter, her(), t));
    expect(HASTE.end?.seconds).toBe(FADE_SECONDS);
    expect(ending(0)).toEqual(hasted());
    ending(0.5).forEach(({ alpha }, index) => {
      expect(alpha).toBeCloseTo((hasted()[index]?.alpha ?? 0) / 2);
    });
    expect(ending(1).every(({ alpha }) => alpha === 0)).toBe(true);
  });

  it("stays put and clear of the scars she wears herself", () => {
    const worn = [...DEADLY_HEXES.slice(0, 4), HASTED];
    expect(hasted({ worn })).toEqual(hasted());
    const scars = DEADLY_HEXES.slice(0, 4).flatMap((id) => over(id, { worn }).flatMap(inkOf));
    const streak = hasted({ worn }).flatMap(inkOf);
    for (const p of streak) {
      expect(Math.min(...scars.map((q) => Math.hypot(p.x - q.x, p.y - q.y)))).toBeGreaterThan(1);
    }
  });
});

describe("the three that step (H1)", () => {
  /** `painted`'s ink off the rim at slot 1, u out from the scar's middle: nearest and farthest. */
  const runOut = (painted: readonly Mark[]): [number, number] => {
    const { middle, out } = scarPlace(FEET, R, 1);
    const far = painted
      .flatMap(inkOf)
      .map((p) => (p.x - middle.x) * out.x + (p.y - middle.y) * out.y);
    return [Math.min(...far), Math.max(...far)];
  };
  const tips = (painted: readonly Mark[]): Mark[] => coloured(painted, SHADOW).slice(1);

  it("takes its slots after G's eleven, so none of those moves", () => {
    expect(SCAR_ORDER.slice(0, 14)).toEqual([...DEADLY_HEXES, PRISON, FANG, DARK]);
    expect(scarsOf([DARK, WIRE, FANG, TOXIN])).toEqual([TOXIN, WIRE, FANG, DARK]);
    expect(scarsOf([PRISON, ...DEADLY_HEXES.slice(0, 4)])).toEqual(DEADLY_HEXES.slice(0, 4));
  });

  it("hangs one link off Dark Prison's cut and two off Shadow Prison's, holes open", () => {
    const [dark, prison] = [tips(over(DARK)), tips(over(PRISON))];
    expect(dark).toHaveLength(1);
    expect(prison).toHaveLength(2);
    expect(prison[0]).toEqual(dark[0]);
    for (const link of prison) {
      expect(link.name).toBe("strokePoints");
    }
    // The first hangs from the cut, and the second from the first.
    const [first, second] = prison.map((link) => runOut([link]));
    expect(first?.[0]).toBeLessThan(1.8);
    expect(second?.[0]).toBeLessThan(first?.[1] ?? 0);
  });

  it("points Shadow Fang's tooth away from the body, its end steel", () => {
    const steel = runOut(coloured(over(FANG), STEEL_EDGE));
    expect(steel[0]).toBeGreaterThan(4);
    expect(steel[1]).toBeCloseTo(7.8);
  });

  it.each(STEP_HEXES)("%s: waits 120 ms for her to land, then springs open in 100", (id) => {
    expect([STEP_WAIT, STEP_SPRING]).toEqual([0.12, 0.1]);
    const at = (age: number, more: Partial<OnBodyFrame> = {}): Mark[] =>
      over(id, { clock: LANDED + age, ...more });
    expect(at(0)).toEqual([]);
    expect(at(0.119)).toEqual([]);
    expect(cutLong(at(0.17))).toBeCloseTo(SCAR_LONG / 2);
    expect(at(0.221)).toEqual(over(id));
    expect(at(0, { renewedAt: LANDED })).toEqual(over(id));
    expect(at(0, { reducedMotion: true })).toEqual(over(id));
  });

  it.each([PRISON, DARK])("%s: fades plain at any end", (id) => {
    const worn = over(id);
    for (const spentBy of [null, skillOf(id), "monk.smite-hex"]) {
      const fading = ended(id, 0.5, { spentBy });
      expect(fading.map(({ points }) => points)).toEqual(worn.map(({ points }) => points));
      expect(ended(id, 1, { spentBy }).every(({ alpha }) => alpha === 0)).toBe(true);
    }
  });

  it("turns Shadow Fang's tooth and drives it in through the rim, whatever ended it", () => {
    const bite = (t: number, at: Partial<OnBodyFrame> = {}): Mark[] => ended(FANG, t, at);
    for (const spentBy of [skillOf(FANG), "monk.smite-hex"]) {
      for (const t of [0, 0.3, 0.8]) {
        expect(bite(t, { spentBy })).toEqual(bite(t));
      }
    }
    // Turned about its middle from where it was worn, then in past the rim.
    expect(runOut(coloured(bite(0), STEEL_EDGE))[1]).toBeCloseTo(7.8);
    expect(runOut(coloured(bite(0.2), STEEL_EDGE))[0]).toBeCloseTo(0.8);
    expect(runOut(coloured(bite(0.4), STEEL_EDGE))[0]).toBeCloseTo(-12);
    expect(coloured(bite(0.27), SPARK)).toEqual([]);
    expect(coloured(bite(0.29), SPARK)).toHaveLength(1);
    expect(bite(1).every(({ alpha }) => alpha === 0)).toBe(true);
  });

  it("bites as one still under reduced motion, inside its bounds", () => {
    const still = ended(FANG, 0, { reducedMotion: true });
    expect(ended(FANG, 0.9, { reducedMotion: true })).toEqual(still);
    expect(runOut(coloured(still, STEEL_EDGE))[0]).toBeCloseTo(-12);
    const box = SCAR.bounds(FEET.x, FEET.y, 40, R);
    for (const t of [0, 0.1, 0.2, 0.4]) {
      for (const p of ended(FANG, t).flatMap(inkOf)) {
        expect(p.x > box.left && p.x < box.right && p.y > box.top && p.y < box.bottom).toBe(true);
      }
    }
  });
});
