import { describe, expect, it } from "vitest";
import { onBodyOf, signatureOf, type OnBodyFrame, type Point } from "./skill-signatures.js";
import {
  bodyArt,
  inkOf,
  marks,
  onBody,
  statusOf,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { SHADOW } from "./steel-daggers.js";
import {
  DEADLY_HEXES,
  ELITE_HEXES,
  hastePlace,
  PROMISE_PAID,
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
import { ELITE_GOLD, ENERGY, IRON_DARK, SPARK, STEEL, STEEL_EDGE } from "./steel-vocab.js";

/** test-support's body: feet at 200, 300, radius 14; its status applied at 10 s. */
const FEET = { x: 200, y: 300 };
const R = 14;
const LANDED = 10;
const CLOCK = 12;
const WALKING = { x: 1, y: 0 };

const TOXIN = "enduring-toxin";
const FEAR = "shameful-fear";
const AUGURY = "augury-of-death";
const WIRE = "scorpion-wire";
const PROMISE = "assassins-promise";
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
  it("registers the eleven, each a worn look on the status its skill puts on the foe, the Promise's pay beside it", () => {
    expect(Object.keys(STEEL_HEXES_SIGNATURES)).toEqual(DEADLY_HEXES.map(skillOf));
    for (const id of DEADLY_HEXES) {
      expect(Object.keys(signatureOf(skillOf(id)) ?? {})).toEqual(
        id === PROMISE ? ["impact", "onBody"] : ["onBody"],
      );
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
    // Augury of Death and Scorpion Wire spent by their own skill fired (G2).
    const own = id === AUGURY || id === WIRE ? [] : [skillOf(id)];
    for (const spentBy of [null, "monk.smite-hex", ...own]) {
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

describe("the two scars that fire (G2)", () => {
  const fired = (id: string, t: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
    ended(id, t, { spentBy: skillOf(id), ...at });
  /** The scar under the beat: whole to the end's half, then faded plain over the rest. */
  const under = (id: string, t: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
    ended(id, Math.max(0, 2 * t - 1), at);
  /** What the fired end draws past its scar. */
  const beat = (id: string, t: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
    fired(id, t, at).slice(under(id, t, at).length);
  /** How far toward the body `painted`'s ink runs from the cut's line at `slot`, u, round ends and all. */
  const inward = (painted: readonly Mark[], slot = 1): number => {
    const { middle, out } = scarPlace(FEET, R, slot);
    return Math.max(
      ...painted
        .flatMap(inkOf)
        .map((p) => 0.3 - ((p.x - middle.x) * out.x + (p.y - middle.y) * out.y)),
    );
  };

  it("drives Augury of Death's point 8 u in, a spark where it crosses the rim", () => {
    // The steel is 1.4 u wide: its round end runs 0.7 u on.
    expect(inward(coloured(beat(AUGURY, 0), STEEL))).toBeCloseTo(2.8 + 0.7);
    expect(inward(coloured(beat(AUGURY, 1), STEEL))).toBeCloseTo(8 + 0.7);
    expect(coloured(beat(AUGURY, 0.1), SPARK)).toEqual([]);
    const [spark] = coloured(beat(AUGURY, 0.5), SPARK);
    const ink = spark === undefined ? [] : inkOf(spark);
    const reach = ink.map((p) => Math.hypot(p.x - FEET.x, p.y - FEET.y));
    expect(Math.min(...reach)).toBeLessThan(R);
    expect(Math.max(...reach)).toBeGreaterThan(R);
  });

  it("holds Scorpion Wire taut for 100 ms, then snaps it into two lit ends and a spark", () => {
    const taut = beat(WIRE, 0.05 / FADE_SECONDS);
    expect(taut.map(({ colour }) => colour)).toEqual([STEEL_EDGE]);
    const snapped = beat(WIRE, 0.15 / FADE_SECONDS);
    expect(snapped.map(({ colour }) => colour)).toEqual([STEEL_EDGE, STEEL_EDGE, SPARK]);
  });

  it.each([AUGURY, WIRE])("%s: fades its scar out under the beat", (id) => {
    for (const t of [0, 0.5, 0.75, 1]) {
      const scar = under(id, t);
      expect(fired(id, t).slice(0, scar.length)).toEqual(scar);
    }
    expect(under(id, 0.5)).toEqual(over(id));
  });

  it.each([AUGURY, WIRE])("%s: one still under reduced motion, its beat already done", (id) => {
    const still = fired(id, 0, { reducedMotion: true });
    expect(still).toEqual(fired(id, 0.5));
    expect(fired(id, 0.9, { reducedMotion: true })).toEqual(still);
    expect(coloured(still, SPARK)).toHaveLength(1);
  });

  it("fires each in its own slot on a body that wears both", () => {
    const worn = [AUGURY, WIRE];
    const strikeInk = coloured(beat(AUGURY, 1, { worn }), STEEL);
    expect(inward(strikeInk, 1)).toBeCloseTo(8.7);
    expect(beat(WIRE, 0.5, { worn })).not.toEqual(beat(WIRE, 0.5));
    expect(beat(WIRE, 0.5, { worn })).toHaveLength(3);
  });

  it("draws nothing for one past the fourth scar", () => {
    const worn = DEADLY_HEXES.filter((id) => id !== AUGURY);
    expect(fired(WIRE, 0.5, { worn })).toEqual([]);
  });

  it("stays inside the scar's bounds in every slot", () => {
    const box = SCAR.bounds(FEET.x, FEET.y, 2 * R, R);
    for (const id of [AUGURY, WIRE]) {
      const before = DEADLY_HEXES.slice(0, DEADLY_HEXES.indexOf(id));
      for (let slot = 1; slot <= SCARS_MOST; slot += 1) {
        const worn = [...before.slice(0, slot - 1), id];
        for (const t of [0, 0.5, 1]) {
          for (const p of fired(id, t, { worn }).flatMap(inkOf)) {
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

describe("Assassin's Promise paid (G2)", () => {
  const paid = (age: number, reducedMotion = false): Mark[] =>
    marks((painter) => {
      PROMISE_PAID.paintAir(
        painter,
        strike(age, { at: FEET, radius: R, hits: [], energy: true, reducedMotion }),
      );
    });
  const widest = (painted: readonly Mark[]): number => {
    const xs = painted.flatMap(inkOf).map(({ x }) => x);
    return Math.max(...xs) - Math.min(...xs);
  };

  it("plays on the paid message alone, not on the cast that lands the hex", () => {
    expect(PROMISE_PAID.energyOnly).toBe(true);
    const gain = { kind: "energy-gain", targetId: "me", amount: 17 } as const;
    const sent = strikeSent(skillOf(PROMISE), [gain]);
    expect(sent?.hits).toEqual([]);
    expect(sent?.energy).toBe(true);
    const landing = strikeSent(skillOf(PROMISE), [
      { kind: "status-applied", targetId: "foe", statusId: PROMISE, durationSeconds: 13 },
    ]);
    expect(landing).toBeUndefined();
  });

  it("draws the hook in energy blue at her left shoulder, flaring to a spark over 300 ms", () => {
    expect(PROMISE_PAID.life(strike(0))).toBeCloseTo(0.3);
    const { middle } = hastePlace(FEET, R);
    expect(middle.x).toBeCloseTo(FEET.x + (R + 4.6) * Math.cos(Math.PI + 0.6));
    expect(middle.y).toBeCloseTo(FEET.y + (R + 4.6) * Math.sin(Math.PI + 0.6));
    const painted = paid(0.1);
    expect(painted.map(({ colour }) => colour)).toEqual([ENERGY, ENERGY, SPARK]);
    for (const p of painted.flatMap(inkOf)) {
      expect(Math.hypot(p.x - middle.x, p.y - middle.y)).toBeLessThan(5);
    }
    expect(widest(coloured(paid(0.25), SPARK))).toBeGreaterThan(widest(coloured(paid(0), SPARK)));
    expect(paid(0.3).every(({ alpha }) => alpha === 0)).toBe(true);
  });

  it("holds one still under reduced motion", () => {
    expect(paid(0, true)).toEqual(paid(0.29, true));
    expect(paid(0, true).every(({ alpha }) => alpha > 0)).toBe(true);
  });
});
