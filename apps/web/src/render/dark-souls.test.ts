import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { EYES_AT } from "./dark-gifts.js";
import {
  arrival,
  casterEyes,
  DARK_SOULS_SIGNATURES,
  FLIGHT_SECONDS,
  handToward,
  hitEyes,
  hollow,
  POUR_SECONDS,
  shutPuff,
  SOUL_CORE,
  STILL_SECONDS,
  wisp,
} from "./dark-souls.js";
import { RING_BRASS } from "./dark-statuses.js";
import { DARK_PULSE, MAROON } from "./dark-strikes.js";
import { chestOf } from "./signature-kit.js";
import {
  SKILL_SIGNATURES,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
} from "./skill-signatures.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";

const SORROW = "necromancer.signet-of-sorrow";
const LOST_SOULS = "necromancer.signet-of-lost-souls";
const CONTEMPT = "necromancer.gaze-of-contempt";
const ANGORODON = "necromancer.angorodons-gaze";
const GRENTH = "necromancer.grenths-balance";
const FEAST = "necromancer.foul-feast";
const SLICE = [SORROW, LOST_SOULS, CONTEMPT, ANGORODON, GRENTH, FEAST];

/** The caster 28 u tall, its hand at three quarters of that; the foe stands 100 px east. */
const FEET = { x: 200, y: 300 };
const CASTER = { caster: { x: 200, y: 279 }, casterFeet: FEET };
const EYES = { x: 200, y: 300 - 28 * EYES_AT };
/** The caster's own body, with Health it gained. */
const self = hit({ at: FEET, damage: 0, healed: 40, healedFor: 40 });

function artOf(id: string): ImpactArt {
  const art = DARK_SOULS_SIGNATURES[id]?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function frameOf(age: number, hits: ImpactHit[], at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, { ...CASTER, hits, ...at });
}

function drawn(id: string, frame: ImpactFrame): Mark[] {
  const art = artOf(id);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** The middle of a circle kept by its four extremes. */
function middle(mark: Mark): Point {
  const [west, east] = mark.points;
  return { x: ((west?.x ?? 0) + (east?.x ?? 0)) / 2, y: west?.y ?? 0 };
}

const circles = (list: readonly Mark[], colour: number, width: number): Point[] =>
  list
    .filter((mark) => mark.name === "fillCircle" && mark.colour === colour && mark.width === width)
    .map(middle);

/** The heads of the wisps in `list`, by their light core. */
const heads = (list: readonly Mark[]): Point[] => circles(list, SOUL_CORE, 1.7);
/** The lit eyes. */
const lit = (list: readonly Mark[]): Point[] => circles(list, SOUL_CORE, 1.6);
/** The hollow rings. */
const hollows = (list: readonly Mark[]): Point[] =>
  list.filter((mark) => mark.name === "strokeCircle" && mark.width === 1.4).map(middle);
const pale = (list: readonly Mark[]): Mark[] =>
  list.filter((mark) => mark.colour === DARK_PULSE || mark.colour === SOUL_CORE);

/** How far `at` lies off the line from `from` to `to`. */
function offLine(at: Point, from: Point, to: Point): number {
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  return Math.abs((to.x - from.x) * (at.y - from.y) - (to.y - from.y) * (at.x - from.x)) / long;
}

function near(at: Point | undefined, to: Point, within = 0.01): void {
  expect(at).toBeDefined();
  expect(Math.hypot((at?.x ?? 0) - to.x, (at?.y ?? 0) - to.y)).toBeLessThan(within);
}

describe("the takes (Dark souls 1) (#6115)", () => {
  it("draws the six from the necromancer's table, each with a cast and an impact", () => {
    expect(Object.keys(DARK_SOULS_SIGNATURES).sort()).toEqual([...SLICE].sort());
    for (const id of SLICE) {
      expect(SKILL_SIGNATURES[id], id).toBe(DARK_SOULS_SIGNATURES[id]);
      expect(SKILL_SIGNATURES[id]?.cast, id).toBeDefined();
      expect(SKILL_SIGNATURES[id]?.impact, id).toBeDefined();
    }
  });

  it("finds both bodies' eyes at 0.8 of their height, and none once the caster has gone", () => {
    near(casterEyes(frameOf(0, [])), { x: 200, y: 300 - 22.4 });
    near(casterEyes(strike(0, { caster: { x: 200, y: 258 }, casterFeet: FEET })), {
      x: 200,
      y: 300 - 56 * EYES_AT,
    });
    near(hitEyes(hit()), { x: 300, y: 300 - 22.4 });
    expect(casterEyes(strike(0, { caster: undefined, casterFeet: undefined }))).toBeUndefined();
  });

  it("holds the hand out toward the foe, at half the height and a radius aside", () => {
    near(handToward(frameOf(0, []), { x: 300, y: 300 }), { x: 200 + ACTOR_RADIUS, y: 286 });
    near(handToward(frameOf(0, []), { x: 100, y: 300 }), { x: 200 - ACTOR_RADIUS, y: 286 });
  });
});

describe("the vocabulary (Dark souls 1) (#6115)", () => {
  const from = { x: 300, y: 280 };
  const to = { x: 200, y: 280 };

  it("the wisp flies from the chest to the eyes, bowed as asked, and is gone at both ends", () => {
    const at = (k: number, bow: number, still = false): Mark[] =>
      marks((painter) => {
        wisp(painter, from, to, k, bow, still);
      });
    expect(at(0, 8)).toEqual([]);
    expect(at(1, 8)).toEqual([]);
    for (const bow of [8, 22]) {
      near(heads(at(0.5, bow))[0], { x: 250, y: 280 - bow });
      near(heads(at(0, bow, true))[0], { x: 250, y: 280 - bow });
    }
    expect(heads(at(0.2, 8))[0]?.x).toBeGreaterThan(heads(at(0.8, 8))[0]?.x ?? Infinity);
  });

  it("the arrival lights two eyes, the hollow is one ring, and both fade to nothing", () => {
    const eyes = lit(
      marks((painter) => {
        arrival(painter, to, 1);
      }),
    );
    expect(eyes).toHaveLength(2);
    expect(((eyes[0]?.x ?? 0) + (eyes[1]?.x ?? 0)) / 2).toBeCloseTo(to.x);
    expect(
      hollows(
        marks((painter) => {
          hollow(painter, from, 1);
        }),
      ),
    ).toHaveLength(1);
    expect(
      marks((painter) => {
        arrival(painter, to, 0);
        hollow(painter, from, 0);
      }),
    ).toEqual([]);
  });

  it("the shut puff has nothing pale in it", () => {
    for (const age of [0, 0.1, 0.3, 0.45]) {
      const puff = marks((painter) => {
        shutPuff(painter, frameOf(age, []), hit(), 0);
      });
      expect(puff.length).toBeGreaterThan(0);
      expect(pale(puff)).toEqual([]);
    }
  });
});

describe("Signet of Sorrow (Dark souls 1) (#6115)", () => {
  it("runs two tears down from the foe's eyes, and none on a hit that did no damage", () => {
    const tears = (age: number): Mark[] =>
      drawn(SORROW, frameOf(age, [hit({ damage: 30 })])).filter(
        (mark) => mark.name === "lineBetween" && mark.colour === DARK_PULSE,
      );
    const early = tears(0.1);
    const late = tears(0.4);
    expect(early).toHaveLength(2);
    for (const [index, tear] of late.entries()) {
      expect(tear.points[0]?.y).toBeCloseTo(300 - 28 * EYES_AT);
      expect(tear.points[1]?.y).toBeGreaterThan(early[index]?.points[1]?.y ?? Infinity);
      expect(tear.points[1]?.y).toBeLessThan(300);
    }
    expect(drawn(SORROW, frameOf(0.1, [hit({ damage: 0 })]))).toEqual([]);
  });
});

describe("Signet of Lost Souls (Dark souls 1) (#6115)", () => {
  const foe = hit({ targeted: true, damage: 0 });
  /** What pays, and the frame that says so. */
  const GAINS: [string, ImpactHit[], Partial<ImpactFrame>][] = [
    ["Energy", [foe], { energy: true }],
    ["Health", [foe, self], {}],
    ["both", [foe, self], { energy: true }],
  ];

  it.each(GAINS)("on %s sends one soul from a hollow to the eyes", (_name, hits, at) => {
    const half = drawn(LOST_SOULS, frameOf(FLIGHT_SECONDS / 2, hits, at));
    expect(heads(half)).toHaveLength(1);
    expect(offLine(heads(half)[0] ?? EYES, chestOf(foe), EYES)).toBeCloseTo(8);
    expect(hollows(half)).toHaveLength(1);
    near(hollows(half)[0], chestOf(foe));
    expect(lit(half)).toEqual([]);
    const landed = drawn(LOST_SOULS, frameOf(FLIGHT_SECONDS + 0.02, hits, at));
    expect(heads(landed)).toEqual([]);
    expect(lit(landed)).toHaveLength(2);
    expect(lit(landed)[0]?.y).toBeCloseTo(EYES.y);
  });

  it("with nothing gained shuts a puff on the foe's chest, nothing pale and nothing at the eyes", () => {
    expect(artOf(LOST_SOULS).emptyTarget).toBe(true);
    for (const age of [0.02, 0.2, 0.4]) {
      const puff = drawn(LOST_SOULS, frameOf(age, [foe]));
      expect(puff.length).toBeGreaterThan(0);
      expect(pale(puff)).toEqual([]);
      expect(Math.min(...puff.flatMap(({ points }) => points).map(({ x }) => x))).toBeGreaterThan(
        270,
      );
    }
  });
});

describe("Gaze of Contempt (Dark souls 1) (#6115)", () => {
  const foe = (removedEnchantments: number): ImpactHit =>
    hit({ targeted: true, damage: 0, removedEnchantments });
  const brass = (list: readonly Mark[]): Mark[] =>
    list.filter((mark) => mark.colour === RING_BRASS);

  it("beams from the eyes and drops a whole brass mote per enchantment, four at most", () => {
    expect(artOf(CONTEMPT).emptyTarget).toBe(true);
    for (const [removed, count] of [
      [1, 1],
      [3, 3],
      [7, 4],
    ] as const) {
      const list = drawn(CONTEMPT, frameOf(0.15, [foe(removed)]));
      expect(brass(list)).toHaveLength(count);
      near(list.find((mark) => mark.name === "lineBetween")?.points[0], EYES);
    }
    const early = brass(drawn(CONTEMPT, frameOf(0.15, [foe(1)])));
    const late = brass(drawn(CONTEMPT, frameOf(0.45, [foe(1)])));
    expect(late[0]?.points[0]?.y).toBeGreaterThan(early[0]?.points[0]?.y ?? Infinity);
  });

  it("finding none beams all the same, then the shut puff", () => {
    const list = drawn(CONTEMPT, frameOf(0.15, [foe(0)]));
    expect(brass(list)).toEqual([]);
    expect(list.some((mark) => mark.name === "lineBetween")).toBe(true);
    const puff = drawn(CONTEMPT, frameOf(0.45, [foe(0)]));
    expect(puff.length).toBeGreaterThan(0);
    expect(pale(puff)).toEqual([]);
  });
});

describe("Angorodon's Gaze (Dark souls 1) (#6115)", () => {
  const foe = hit({ targeted: true, damage: 40, healthLost: 40 });

  it("beams from the eyes and runs Blood's thread to the held-out hand, its Necromancer hurt or whole", () => {
    for (const hits of [[foe], [foe, self]]) {
      const list = drawn(ANGORODON, frameOf(0.45, hits));
      near(list.find((mark) => mark.name === "lineBetween")?.points[0], EYES);
      expect(list.some((mark) => mark.colour === MAROON)).toBe(true);
      const ends = list
        .filter((mark) => mark.name === "strokePoints")
        .map((mark) => mark.points.at(-1) ?? EYES);
      const hand = handToward(frameOf(0, []), foe.at) ?? EYES;
      expect(Math.min(...ends.map((at) => Math.hypot(at.x - hand.x, at.y - hand.y)))).toBeLessThan(
        2,
      );
      expect(heads(list)).toEqual([]);
    }
  });

  it("on Energy a soul goes to the eyes, 22 px clear over the thread", () => {
    const list = drawn(ANGORODON, frameOf(0.1 + FLIGHT_SECONDS / 2, [foe, self], { energy: true }));
    expect(heads(list)).toHaveLength(1);
    expect(offLine(heads(list)[0] ?? EYES, chestOf(foe), EYES)).toBeCloseTo(22);
    expect(heads(list)[0]?.y).toBeLessThan(EYES.y);
  });
});

describe("Grenth's Balance (Dark souls 1) (#6115)", () => {
  const near200 = (losing: boolean): ImpactHit =>
    hit({ at: FEET, damage: 0, ...(losing ? { healthLost: 90 } : { healed: 90 }) });
  const near300 = (losing: boolean): ImpactHit =>
    hit({ damage: 0, ...(losing ? { healthLost: 90 } : { healed: 90 }) });

  it.each([true, false])("pours three souls from the giver to the taker (foe gives: %s)", (foe) => {
    const hits = [near200(!foe), near300(foe)];
    const [giver, taker] = foe ? [300, 200] : [200, 300];
    const reach = (age: number): number[] =>
      circles(drawn(GRENTH, frameOf(age, hits)), SOUL_CORE, 1.7 * 0.8).map(({ x }) => x);
    expect(reach(0.1)).toHaveLength(3);
    for (const [index, x] of reach(0.3).entries()) {
      expect(Math.abs(x - giver)).toBeGreaterThan(Math.abs((reach(0.05)[index] ?? 0) - giver));
    }
    const list = drawn(GRENTH, frameOf(0.35, hits));
    expect(hollows(list).map(({ x }) => x)).toEqual([giver]);
    expect(lit(list)).toEqual([]);
    expect(
      list.some((mark) => mark.name === "fillCircle" && Math.abs(middle(mark).x - taker) < 0.01),
    ).toBe(true);
    expect(drawn(GRENTH, frameOf(POUR_SECONDS, hits))).toEqual([]);
  });

  it("draws nothing where neither side moved", () => {
    expect(drawn(GRENTH, frameOf(0.1, []))).toEqual([]);
  });
});

describe("Foul Feast (Dark souls 1) (#6115)", () => {
  const ids = ["poison", "disease", "blind", "dazed", "weakness"];
  const ally = (count: number): ImpactHit => hit({ damage: 0, removedIds: ids.slice(0, count) });
  /** The clots, by their lit shoulder. */
  const clots = (list: readonly Mark[]): Mark[] =>
    list.filter((mark) => mark.name === "fillCircle" && mark.width === 3.4 * 0.45);

  it("carries a clot per condition, four at most, then a soul to the eyes", () => {
    expect(artOf(FEAST).removalHits).toBe(true);
    for (const count of [1, 3, 5]) {
      const list = drawn(FEAST, frameOf(0.12, [ally(count)], { energy: true }));
      expect(clots(list)).toHaveLength(Math.min(4, count));
      expect(heads(list)).toEqual([]);
    }
    const fed = drawn(FEAST, frameOf(0.3 + FLIGHT_SECONDS / 2, [ally(2)], { energy: true }));
    expect(heads(fed)).toHaveLength(1);
    expect(clots(fed)).toEqual([]);
  });

  it("on the Necromancer's own body lands the clots with no thread", () => {
    const own = hit({ at: FEET, damage: 0, removedIds: ids.slice(0, 2) });
    const list = drawn(FEAST, frameOf(0.12, [own], { energy: true }));
    expect(clots(list)).toHaveLength(2);
    expect(list.some((mark) => mark.name === "strokePoints")).toBe(false);
  });
});

/** Each skill at its fullest. */
const FULL: Readonly<Record<string, [ImpactHit[], Partial<ImpactFrame>]>> = {
  [SORROW]: [[hit({ targeted: true, damage: 40 })], {}],
  [LOST_SOULS]: [[hit({ targeted: true, damage: 0 }), self], { energy: true }],
  [CONTEMPT]: [[hit({ targeted: true, damage: 0, removedEnchantments: 4 })], {}],
  [ANGORODON]: [[hit({ targeted: true, damage: 40, healthLost: 40 }), self], { energy: true }],
  [GRENTH]: [[hit({ damage: 0, healthLost: 90 }), self], {}],
  [FEAST]: [
    [hit({ damage: 0, removedIds: ["poison", "blind", "dazed", "weakness"] })],
    { energy: true },
  ],
};
const AGES = Array.from({ length: 40 }, (_, index) => index * 0.025);

describe("every take (Dark souls 1) (#6115)", () => {
  it.each(SLICE)("%s: with the caster gone nothing flies, lights or beams", (id) => {
    const [hits, at] = FULL[id] ?? [[], {}];
    const gone = { ...at, caster: undefined, casterFeet: undefined };
    const all = AGES.flatMap((age) =>
      drawn(
        id,
        frameOf(
          age,
          hits.filter((one) => one !== self),
          gone,
        ),
      ),
    );
    expect(heads(all)).toEqual([]);
    expect(lit(all)).toEqual([]);
    expect(Math.min(300, ...all.flatMap(({ points }) => points).map(({ x }) => x))).toBeGreaterThan(
      260,
    );
  });

  it.each(SLICE)("%s: under reduced motion is one still for 0.3 s", (id) => {
    const [hits, at] = FULL[id] ?? [[], {}];
    const still = (age: number): Mark[] =>
      drawn(id, frameOf(age, hits, { ...at, reducedMotion: true }));
    expect(artOf(id).life(frameOf(0, hits, { reducedMotion: true }))).toBe(STILL_SECONDS);
    expect(still(0).length).toBeGreaterThan(0);
    expect(still(0.29)).toEqual(still(0));
    expect(still(STILL_SECONDS)).toEqual([]);
    if (at.energy === true) {
      expect(heads(still(0))).toHaveLength(1);
      expect(lit(still(0))).toHaveLength(2);
    }
  });

  it.each(SLICE)("%s: its bounds hold both ends, a screen apart (#5403)", (id) => {
    const [hits, at] = FULL[id] ?? [[], {}];
    const art = artOf(id);
    const far = hits.map((one) => (one === self ? one : { ...one, at: { x: 900, y: 300 } }));
    const boxes = [
      art.casterBounds?.(CASTER.caster),
      ...far.map((one) => art.hitBounds?.(one.at)),
    ].flatMap((box) => (box === undefined ? [] : [box]));
    const ends = [FEET, { x: 900, y: 300 }];
    let checked = 0;
    for (const reducedMotion of [false, true]) {
      for (const age of AGES) {
        for (const point of drawn(id, frameOf(age, far, { ...at, reducedMotion })).flatMap(
          ({ points }) => points,
        )) {
          if (ends.every((end) => Math.abs(point.x - end.x) > 28)) {
            continue; // On the way between the two: the cull's stretch, not the ends' boxes.
          }
          checked += 1;
          expect(
            boxes.some(
              (box) =>
                point.x >= box.left &&
                point.x <= box.right &&
                point.y >= box.top &&
                point.y <= box.bottom,
            ),
            `${String(age)}: ${String(point.x)},${String(point.y)}`,
          ).toBe(true);
        }
      }
    }
    expect(checked).toBeGreaterThan(0);
  });
});
