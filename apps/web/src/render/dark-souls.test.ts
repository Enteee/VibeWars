import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { EYES_AT } from "./dark-gifts.js";
import {
  arrival,
  BURST_SECONDS,
  casterEyes,
  DARK_SOULS_SIGNATURES,
  FLIGHT_SECONDS,
  handToward,
  hitEyes,
  hollow,
  LIFT_SECONDS,
  paintMouth,
  paintSickle,
  paintVeins,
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
  diedWearing,
  SKILL_SIGNATURES,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyArt,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import { hit, marks, onBody, strike, type Mark } from "./signatures/test-support.js";

const SORROW = "necromancer.signet-of-sorrow";
const LOST_SOULS = "necromancer.signet-of-lost-souls";
const CONTEMPT = "necromancer.gaze-of-contempt";
const ANGORODON = "necromancer.angorodons-gaze";
const GRENTH = "necromancer.grenths-balance";
const FEAST = "necromancer.foul-feast";
/** The second slice (#6116). */
const REAPER = "necromancer.reapers-mark";
const ICY = "necromancer.icy-veins";
const WAIL = "necromancer.wail-of-doom";
const MASOCHISM = "necromancer.masochism";
const HEXER = "necromancer.hexers-vigor";
const VITAL = "necromancer.blood-renewal-lite";
const WORN = [REAPER, ICY, WAIL, MASOCHISM, HEXER];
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
    expect(Object.keys(DARK_SOULS_SIGNATURES).sort()).toEqual([...SLICE, ...WORN, VITAL].sort());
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

/** A worn mark's body: a figure 28 px tall, its mark formed. */
const wearing = (at: Partial<OnBodyFrame> = {}): OnBodyFrame => onBody(12, { tall: 28, ...at });
const MIDDLE = { x: 200, y: 286 };

function wornArt(id: string): OnBodyArt {
  const art = DARK_SOULS_SIGNATURES[id]?.onBody;
  if (art === undefined) {
    throw new Error(`${id} wears nothing`);
  }
  return art;
}

const over = (id: string, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    wornArt(id).paintOver(painter, wearing(at));
  });

/** One hex's own mark, formed, without the leech under it. */
const paintedBy = (paint: typeof paintMouth): Mark[] =>
  marks((painter) => {
    paint(painter, wearing(), 1, 1);
  });

const ending = (id: string, t: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    wornArt(id).end?.paint(painter, wearing(at), t);
  });

const xs = (list: readonly Mark[]): number[] =>
  list.flatMap(({ points }) => points).map(({ x }) => x);

/** The light cores of the hip souls, 0.85 the size of a flying one. */
const hipHeads = (list: readonly Mark[]): Point[] =>
  list.filter((mark) => mark.name === "fillCircle" && mark.colour === SOUL_CORE).map(middle);

describe("the worn (Dark souls 2) (#6116)", () => {
  it("each hooks what the study gives it", () => {
    const hooks = (id: string): string[] => Object.keys(DARK_SOULS_SIGNATURES[id] ?? {}).sort();
    expect(hooks(REAPER)).toEqual(["cast", "impact", "onBody"]);
    expect(hooks(ICY)).toEqual(["cast", "impact", "onBody"]);
    expect(hooks(WAIL)).toEqual(["cast", "onBody"]);
    expect(hooks(MASOCHISM)).toEqual(["cast", "impact", "onBody"]);
    expect(hooks(HEXER)).toEqual(["cast", "onBody"]);
    expect(hooks(VITAL)).toEqual(["cast", "impact"]);
    for (const id of [...WORN, VITAL]) {
      expect(SKILL_SIGNATURES[id], id).toBe(DARK_SOULS_SIGNATURES[id]);
    }
  });

  it("the three hexes lay their mark over one leech, on the left, over the whole body, in the middle", () => {
    const paints = [
      [REAPER, paintSickle],
      [ICY, paintVeins],
      [WAIL, paintMouth],
    ] as const;
    const own = paints.map(([id, paint]) => {
      const mark = paintedBy(paint);
      const all = over(id);
      expect(all.slice(-mark.length), id).toEqual(mark);
      return { mark, leech: all.slice(0, -mark.length) };
    });
    const [sickle, veins, mouth] = own;
    expect(sickle?.leech.length).toBeGreaterThan(0);
    expect(veins?.leech).toEqual(sickle?.leech);
    expect(mouth?.leech).toEqual(sickle?.leech);
    const side = xs(sickle?.mark ?? []);
    expect(side.filter((x) => x < MIDDLE.x).length).toBeGreaterThan(side.length * 0.75);
    expect(Math.min(...xs(veins?.mark ?? []))).toBeLessThan(MIDDLE.x - 8);
    expect(Math.max(...xs(veins?.mark ?? []))).toBeGreaterThan(MIDDLE.x + 8);
    expect(Math.max(...xs(mouth?.mark ?? []).map((x) => Math.abs(x - MIDDLE.x)))).toBeLessThan(7);
  });

  it.each(WORN)("%s: stays inside r+6 of the body's middle", (id) => {
    // Under a hex's own mark lies the curses' leech, which hangs a little past it.
    const leech = over(WAIL).length - paintedBy(paintMouth).length;
    for (const { points } of over(id).slice([REAPER, ICY, WAIL].includes(id) ? leech : 0)) {
      for (const point of points) {
        expect(Math.hypot(point.x - MIDDLE.x, point.y - MIDDLE.y)).toBeLessThanOrEqual(
          ACTOR_RADIUS + 6,
        );
      }
    }
  });

  it.each(WORN)("%s: under reduced motion stands still, whole from the start", (id) => {
    const still = over(id, { reducedMotion: true });
    expect(still.length).toBeGreaterThan(0);
    expect(over(id, { reducedMotion: true, clock: 10 })).toEqual(still);
    expect(over(id, { reducedMotion: true, clock: 14.3 })).toEqual(still);
  });

  it("Hexer's Vigor spent tears both souls outward and down; run out they fade where they were", () => {
    const [left, right] = hipHeads(over(HEXER));
    const [flungLeft, flungRight] = hipHeads(
      ending(HEXER, 0.45, { spentBy: "necromancer.masochism" }),
    );
    expect(flungLeft?.x).toBeLessThan((left?.x ?? 0) - 9);
    expect(flungRight?.x).toBeGreaterThan((right?.x ?? 0) + 9);
    expect(flungLeft?.y).toBeGreaterThan((left?.y ?? 0) + 4);
    expect(ending(HEXER, 0.5, { spentBy: "necromancer.masochism" })).toEqual([]);
    for (const at of [{}, { spentBy: "necromancer.masochism", reducedMotion: true }]) {
      const fading = ending(HEXER, 0.45, at);
      expect(hipHeads(fading)).toEqual([left, right]);
      expect(Math.max(...fading.map(({ alpha }) => alpha))).toBeLessThan(0.6);
    }
  });
});

describe("the death payoffs (Dark souls 2) (#6116)", () => {
  const cast = hit({ marked: true, damage: 40 });

  it("Reaper's Mark sends a soul from the corpse to the eyes, and lights only the eyes with no corpse known", () => {
    expect(artOf(REAPER).energyOnly).toBe(true);
    expect(artOf(REAPER).diedBearer).toBe("reapers-mark");
    const source = { x: 300, y: 300 };
    const half = drawn(REAPER, frameOf(FLIGHT_SECONDS / 2, [], { energy: true, source }));
    expect(heads(half)).toHaveLength(1);
    expect(offLine(heads(half)[0] ?? EYES, { x: 300, y: 294 }, EYES)).toBeCloseTo(8);
    expect(lit(half)).toEqual([]);
    const at = { energy: true, source };
    expect(lit(drawn(REAPER, frameOf(FLIGHT_SECONDS + 0.02, [], at)))).toHaveLength(2);
    const unknown = AGES.flatMap((age) => drawn(REAPER, frameOf(age, [], { energy: true })));
    expect(heads(unknown)).toEqual([]);
    expect(hollows(unknown)).toEqual([]);
    expect(lit(unknown).length).toBeGreaterThan(0);
    expect(drawn(REAPER, frameOf(0.1, [cast], { source }))).toEqual([]);
  });

  it("finds the one body that died wearing the mark, and none on a tie or with no death", () => {
    const body = (id: string, dead: boolean, ...worn: string[]) => ({
      id,
      dead,
      statuses: worn.map((status) => ({ id: status })),
    });
    const before = [
      body("a", false, "reapers-mark"),
      body("b", false, "reapers-mark"),
      body("c", false),
    ];
    const died = (...ids: string[]) =>
      diedWearing(
        "reapers-mark",
        before,
        before.map(({ id }) => body(id, ids.includes(id))),
      );
    expect(died("a")).toBe("a");
    expect(died("b", "c")).toBe("b");
    expect(died("c")).toBeUndefined();
    expect(died("a", "b")).toBeUndefined();
    expect(died()).toBeUndefined();
    // Dead already: this death is not the one paid for.
    const corpse = [body("a", true, "reapers-mark")];
    expect(diedWearing("reapers-mark", corpse, corpse)).toBeUndefined();
  });

  it("Icy Veins opens a ring at the corpse and runs a soul to each foe, one pulse on each", () => {
    const at = { x: 250, y: 300 };
    const foes = [hit({ damage: 50 }), hit({ damage: 50, at: { x: 260, y: 350 } })];
    const area = { at, radius: 80 };
    const half = drawn(ICY, frameOf(BURST_SECONDS / 2, foes, area));
    const souls = half.filter((mark) => mark.name === "fillCircle" && mark.colour === SOUL_CORE);
    expect(souls).toHaveLength(2);
    const landed = drawn(ICY, frameOf(BURST_SECONDS + 0.01, foes, area));
    const ring = landed.find(
      ({ name, colour }) => name === "strokePoints" && colour === DARK_PULSE,
    );
    expect(Math.max(...xs(ring === undefined ? [] : [ring]))).toBeCloseTo(at.x + 80);
    const pulses = landed.filter(({ name }) => name === "strokeCircle").map(middle);
    expect(pulses).toHaveLength(2);
    near(pulses[0], chestOf(foes[0] ?? cast));
    expect(lit(landed)).toEqual([]);
    expect(drawn(ICY, frameOf(0.1, [cast], area))).toEqual([]);
  });

  it("Icy Veins bursts nothing when its own cast killed the target, unmarked", () => {
    const killed = hit({ damage: 50, targeted: true });
    for (const age of [0.1, BURST_SECONDS + 0.01]) {
      expect(drawn(ICY, frameOf(age, [killed]))).toEqual([]);
    }
  });

  it("Icy Veins under reduced motion is open at once, a soul at each foe, for 0.3 s", () => {
    const at = { at: { x: 250, y: 300 }, radius: 80, reducedMotion: true };
    const still = (age: number): Mark[] => drawn(ICY, frameOf(age, [hit({ damage: 50 })], at));
    expect(xs(still(0)).some((x) => Math.abs(x - 330) < 0.01)).toBe(true);
    const [core] = still(0).filter(({ colour }) => colour === SOUL_CORE);
    near(core === undefined ? undefined : middle(core), { x: 300, y: 300 });
    expect(still(0.29)).toEqual(still(0));
    expect(still(STILL_SECONDS)).toEqual([]);
  });
});

/** `since` s into a two-second cast. */
const castAt = (since: number): CastFrame => ({
  hand: CASTER.caster,
  feet: FEET,
  beat: { phase: "casting", skillId: "x", progress: since / 2, seconds: 2 },
  corpses: [],
  facing: { x: 1, y: 0 },
  clock: since,
  reducedMotion: false,
  seed: 3,
});

describe("Masochism and Vital Transfer (Dark souls 2) (#6116)", () => {
  it("lifts a soul from the heart to the eyes, then lights them, within the body", () => {
    expect(artOf(MASOCHISM).energyOnly).toBe(true);
    const at = { energy: true };
    const early = heads(drawn(MASOCHISM, frameOf(0.03, [], at)))[0];
    near(early, { x: 200, y: 286 }, 1.5);
    const late = heads(drawn(MASOCHISM, frameOf(LIFT_SECONDS - 0.02, [], at)))[0];
    near(late, EYES, 1.5);
    const landed = drawn(MASOCHISM, frameOf(LIFT_SECONDS + 0.01, [], at));
    expect(heads(landed)).toEqual([]);
    expect(lit(landed)).toHaveLength(2);
    const all = AGES.flatMap((age) => drawn(MASOCHISM, frameOf(age, [], at)));
    expect(all.some(({ colour }) => colour === MAROON)).toBe(false);
    expect(Math.max(...xs(all).map((x) => Math.abs(x - 200)))).toBeLessThan(ACTOR_RADIUS);
    expect(drawn(MASOCHISM, frameOf(0.1, []))).toEqual([]);
  });

  it("runs Blood's thread from the hand to the healed ally, and nothing on a full one", () => {
    const ally = hit({ damage: 0, healed: 120 });
    const arrived = drawn(VITAL, frameOf(0.3, [ally]));
    expect(arrived.some(({ colour }) => colour === MAROON)).toBe(true);
    expect(Math.min(...xs(arrived))).toBeLessThan(205);
    expect(Math.max(...xs(arrived))).toBeGreaterThan(299);
    expect(drawn(VITAL, frameOf(0.3, []))).toEqual([]);
    expect(drawn(VITAL, frameOf(0.3, [hit({ damage: 0 })]))).toEqual([]);
    // The price is the cast's alone.
    expect(drawn(VITAL, frameOf(0.3, [ally], { casterPaid: 80 }))).toEqual(arrived);
  });

  it("Wail of Doom and Vital Transfer drop the price in the cast, the others none", () => {
    const drops = (id: string): boolean =>
      marks((painter) => {
        DARK_SOULS_SIGNATURES[id]?.cast?.paintAir(painter, castAt(0.05));
      }).some(({ colour }) => colour === MAROON);
    expect([...WORN, VITAL].filter(drops)).toEqual([WAIL, VITAL]);
  });
});
