import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FLAKE_COLOUR } from "./body-conditions.js";
import type { Box } from "./graphics-cull.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import { CRIT_FLASH, DULL } from "./steel-axe.js";
import { BLOW_SECONDS, paintWeight, struck } from "./steel-blows.js";
import { ENCHANT_RING_OFFSET } from "./body-rings.js";
import {
  HEAVY_PRINT,
  HEAVY_WIDE,
  IRRESISTIBLE_PRINT,
  PRINT_HALF,
  QUAKE_WIDE,
  SMASH_WIDE,
} from "./steel-hammers.js";
import {
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  overBand,
  IRON,
  IRON_DARK,
  RIM,
  STEEL,
  STEEL_EDGE,
  SWING_REACH,
} from "./steel-vocab.js";

const SIX = [
  "warrior.hammer-bash",
  "warrior.backbreaker",
  "warrior.devastating-hammer",
  "warrior.counter-blow",
  "warrior.heavy-blow",
  "warrior.enraged-smash",
] as const;
const HEAVY_TWO: readonly string[] = ["warrior.backbreaker", "warrior.devastating-hammer"];
const ELITES: readonly string[] = [...HEAVY_TWO, "warrior.enraged-smash"];

/** The Warrior beside the foe, in melee: hand out toward it, feet a body and a half off. */
const WARRIOR = { caster: { x: 276, y: 286 }, casterFeet: { x: 262, y: 300 } };
/** The foe: test-support's hit, feet at 300, 300, 28 px tall, facing the Warrior. */
const FOE: Partial<ImpactHit> = { facing: { x: -1, y: 0 }, targeted: true };
const EAST = { caster: { x: 324, y: 286 }, casterFeet: { x: 338, y: 300 } };
const NORTH = { caster: { x: 300, y: 248 }, casterFeet: { x: 300, y: 262 } };
const SOUTH = { caster: { x: 300, y: 324 }, casterFeet: { x: 300, y: 338 } };
const GONE = { caster: undefined, casterFeet: undefined };
const FACING_NORTH: Partial<ImpactHit> = { facing: { x: 0, y: -1 } };
const FACING_SOUTH: Partial<ImpactHit> = { facing: { x: 0, y: 1 } };
/** Every flag a look keys on, at once. */
const ALL: Partial<ImpactHit> = { knocked: true, critical: true, applied: ["weakness"] };
/** A knocked foe as drawn: lying, as high as its head lies (`figureTall`). */
const LYING = (5 / 12) * 14;

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

function land(
  age: number,
  at: Partial<ImpactHit> = {},
  frame: Partial<ImpactFrame> = {},
): ImpactFrame {
  return strike(age, { radius: 14, ...WARRIOR, hits: [hit({ ...FOE, ...at })], ...frame });
}

function ground(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => impactOf(id).paintGround(painter, frame));
}

function air(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => impactOf(id).paintAir(painter, frame));
}

function painted(id: string, frame: ImpactFrame): Mark[] {
  return [...ground(id, frame), ...air(id, frame)];
}

function inside(box: Box, p: Point): boolean {
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

function centre(points: readonly Point[]): Point {
  const sum = points.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

function apart(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** The smash's face: its translucent steel fill. */
function smashes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
}

/** The head-print's slab: its iron fill. */
function prints(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === IRON);
}

/** The smash's blunt end: the iron stroke across where the head stopped, its length the trail's width. */
function capWidth(drawn: readonly Mark[]): number {
  const cap = drawn.find(
    (mark) =>
      mark.name === "strokePoints" &&
      mark.colour === IRON &&
      mark.width === 3 &&
      mark.points.length === 2,
  );
  const [a, b] = cap?.points ?? [];
  if (a === undefined || b === undefined) {
    throw new Error("no blunt end");
  }
  return apart(a, b);
}

/** The slab's width across the blow: its first and last corners. */
function printAcross(drawn: readonly Mark[]): number {
  const [a, , , d] = prints(drawn)[0]?.points ?? [];
  if (a === undefined || d === undefined) {
    throw new Error("no print");
  }
  return apart(a, d);
}

/** The crit mark: its pale six-point flash. */
function flashes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.colour === CRIT_FLASH);
}

/** The dulling's flakes. */
function flakes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillCircle" && mark.colour === FLAKE_COLOUR);
}

/** What A's `paintWeight` paints under `frame`'s struck hits at weight `k`. */
function weight(frame: ImpactFrame, k: number): Mark[] {
  return marks((painter: SignaturePainter) => {
    for (const each of struck(frame)) {
      paintWeight(painter, frame, each, k);
    }
  });
}

/** Every Warrior placing the clamp is held to, with its fields: west, east, north, south and gone. */
function hardFrames(age: number): ImpactFrame[] {
  return [{}, { knocked: true, tall: LYING }, { critical: true }, { ...ALL, tall: LYING }].flatMap(
    (field) => [
      land(age, field),
      land(age, field, EAST),
      land(age, field, NORTH),
      land(age, field, SOUTH),
      land(age, { ...field, ...FACING_NORTH }, GONE),
      land(age, { ...field, ...FACING_SOUTH }, GONE),
      land(age, { ...field, dead: true }, NORTH),
    ],
  );
}

/** Where the Warrior stands for `frame`: its feet, or with it gone a swing's length off the side the foe faces. */
function warriorFeet(frame: ImpactFrame): Point {
  const foe = frame.hits[0] ?? hit();
  return (
    frame.casterFeet ?? {
      x: foe.at.x + foe.facing.x * SWING_REACH,
      y: foe.at.y + foe.facing.y * SWING_REACH,
    }
  );
}

describe("Hammer Mastery, the smash, the print and the single knockdowns (#5553)", () => {
  it.each(SIX)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it.each(SIX)("%s: the elite weight follows the catalog's elite", (id) => {
    expect(getSkill(id)?.elite === true).toBe(ELITES.includes(id));
  });

  it.each(SIX)(
    "%s: one smash and one print per struck hit, none on a hit that struck nothing",
    (id) => {
      expect(smashes(air(id, land(0.05)))).toHaveLength(1);
      expect(prints(air(id, land(0.05)))).toHaveLength(1);
      expect(smashes(air(id, land(0.05, { knocked: true, damage: 0 })))).toHaveLength(1);
      const two = strike(0.05, {
        radius: 14,
        ...WARRIOR,
        hits: [
          hit({ ...FOE }),
          hit({ at: { x: 330, y: 330 } }),
          hit({ at: { x: 330, y: 270 }, damage: 0 }),
        ],
      });
      expect(smashes(air(id, two))).toHaveLength(2);
      expect(prints(air(id, two))).toHaveLength(2);
      expect(painted(id, land(0.05, { damage: 0 }))).toEqual([]);
    },
  );

  it.each(SIX)("%s: nothing changes with the damage", (id) => {
    expect(painted(id, land(0.05, { ...ALL, damage: 40 }))).toEqual(painted(id, land(0.05, ALL)));
  });

  it.each(SIX)(
    "%s: the trail 9 u on the heavy two, 7 u on the rest; the hairline on the elites only",
    (id) => {
      const drawn = air(id, land(0.05));
      expect(capWidth(drawn)).toBeCloseTo(HEAVY_TWO.includes(id) ? HEAVY_WIDE : SMASH_WIDE, 5);
      const gold = drawn.filter((mark) => mark.colour === ELITE_GOLD);
      expect(gold.length > 0).toBe(ELITES.includes(id));
    },
  );

  it.each(SIX)("%s: the print 1.25 on the heavy two, 1 on the rest", (id) => {
    const k = HEAVY_TWO.includes(id) ? HEAVY_PRINT : 1;
    for (const frame of [land(0.05), land(0.05, { knocked: true }), land(0.05, {}, NORTH)]) {
      expect(printAcross(air(id, frame))).toBeCloseTo(2 * PRINT_HALF * k, 5);
    }
  });

  it.each(SIX)("%s: A's fall on a knocked hit, the row's stamp otherwise", (id) => {
    const k = HEAVY_TWO.includes(id) ? 1.4 : 1;
    for (const age of [0.05, 0.2, 0.5]) {
      const fell = land(age, { knocked: true });
      expect(ground(id, fell)).toEqual(weight(fell, k));
      expect(ground(id, fell)).not.toEqual(weight(land(age), k));
      const stood = land(age);
      expect(ground(id, stood)).toEqual(weight(stood, k));
    }
    expect(impactOf(id).life(land(0, { knocked: true }))).toBeGreaterThan(
      impactOf(id).life(land(0)),
    );
  });

  it("Backbreaker's stamp is wider than Hammer Bash's", () => {
    const across = (id: string): number => {
      const rim = ground(id, land(0.05)).find((mark) => mark.colour === RIM);
      const xs = rim?.points.map((p) => p.x) ?? [];
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(across("warrior.backbreaker")).toBeGreaterThan(across("warrior.hammer-bash"));
  });

  it("Counter Blow and Heavy Blow paint as Hammer Bash; Enraged Smash adds the hairline only", () => {
    for (const field of [{}, ALL]) {
      const bash = painted("warrior.hammer-bash", land(0.05, field));
      expect(painted("warrior.counter-blow", land(0.05, field))).toEqual(bash);
      expect(painted("warrior.heavy-blow", land(0.05, field))).toEqual(bash);
      const enraged = painted("warrior.enraged-smash", land(0.05, field));
      expect(enraged.filter((mark) => mark.colour !== ELITE_GOLD)).toEqual(bash);
    }
  });

  it.each(SIX)(
    "%s: the crit mark only on a critical hit, once per critted body, at the print",
    (id) => {
      expect(flashes(air(id, land(0.05)))).toEqual([]);
      const k = HEAVY_TWO.includes(id) ? HEAVY_PRINT : 1;
      for (const field of [{ critical: true }, { critical: true, knocked: true }]) {
        const drawn = air(id, land(0.05, field));
        const [flash] = flashes(drawn);
        const slab = prints(drawn)[0];
        expect(flashes(drawn)).toHaveLength(1);
        if (flash === undefined || slab === undefined) {
          throw new Error("no mark");
        }
        expect(apart(centre(flash.points), centre(slab.points))).toBeCloseTo(3 * k, 5);
      }
      const two = strike(0.05, {
        radius: 14,
        ...WARRIOR,
        hits: [
          hit({ ...FOE, critical: true }),
          hit({ at: { x: 330, y: 330 }, critical: true }),
          hit({ at: { x: 330, y: 270 } }),
          hit({ at: { x: 360, y: 300 }, critical: true, damage: 0 }),
        ],
      });
      expect(flashes(air(id, two))).toHaveLength(2);
    },
  );

  it.each(SIX)("%s: the dulling only with Weakness applied, on Devastating Hammer only", (id) => {
    const dulls = id === "warrior.devastating-hammer";
    const drawn = air(id, land(0.05, { applied: ["weakness"] }));
    expect(flakes(drawn)).toHaveLength(dulls ? 3 : 0);
    expect(drawn.filter((mark) => mark.colour === DULL)).toHaveLength(dulls ? 3 : 0);
    expect(flakes(air(id, land(0.05, { applied: ["crippled"] })))).toEqual([]);
    expect(flakes(air(id, land(0.05)))).toEqual([]);
    expect(flakes(air(id, land(0.05, { applied: ["weakness"], knocked: true })))).toHaveLength(
      dulls ? 3 : 0,
    );
  });

  it("the dulling's flakes are 1.5, 1.25 and 1 u, each with a 0.7 dull core", () => {
    const drawn = air("warrior.devastating-hammer", land(0.05, { applied: ["weakness"] }));
    expect(flakes(drawn).map((mark) => mark.width)).toEqual([1.5, 1.25, 1]);
    expect(drawn.filter((mark) => mark.colour === DULL).map((mark) => mark.width)).toEqual([
      0.7, 0.7, 0.7,
    ]);
  });

  it.each(SIX)("%s: every painted point lies inside its bounds, Warrior lost or not", (id) => {
    const art = impactOf(id);
    for (const frame of [0.01, 0.05, 0.2].flatMap(hardFrames)) {
      const boxes = [
        art.bounds(frame.at.x, frame.at.y, frame.radius),
        ...frame.hits.flatMap((each) =>
          art.hitBounds === undefined ? [] : [art.hitBounds(each.at)],
        ),
        ...(frame.caster === undefined ? [] : [art.casterBounds?.(frame.caster)]),
      ].filter((box): box is Box => box !== undefined);
      for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
        expect(
          boxes.some((box) => inside(box, point)),
          `${id} at ${JSON.stringify(point)}`,
        ).toBe(true);
      }
    }
  });

  it.each(SIX)("%s: nothing reaches r+8 over the foe or the Warrior, on any frame", (id) => {
    for (const frame of [0.01, 0.05, 0.1, 0.2, 0.3, 0.5].flatMap(hardFrames)) {
      const foe = frame.hits[0] ?? hit();
      const top = foe.at.y - foe.tall - 8;
      const feet = warriorFeet(frame);
      const own = feet.y - CASTER_TALL - 8;
      // A foe in the Warrior's column over its line, the Warrior due south, is over that line itself.
      const ownHolds = !overBand(chestAt(foe.at, foe.tall), { at: feet, tall: CASTER_TALL });
      for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
        const where = `${id} at ${JSON.stringify(point)}`;
        if (Math.abs(point.x - foe.at.x) <= 14 + 8) {
          expect(point.y, `${where}, over the foe`).toBeGreaterThanOrEqual(top);
        }
        if (ownHolds && Math.abs(point.x - feet.x) <= 14 + 8) {
          expect(point.y, `${where}, over the Warrior`).toBeGreaterThanOrEqual(own);
        }
      }
    }
  });

  it.each(SIX)(
    "%s: from due north the smash steps round the foe's column and comes in below its line",
    (id) => {
      for (const frame of [land(0.05, {}, NORTH), land(0.05, FACING_NORTH, GONE)]) {
        const foe = frame.hits[0] ?? hit();
        const top = foe.at.y - foe.tall - 8;
        const face = smashes(air(id, frame))[0];
        if (face === undefined) {
          throw new Error("no smash");
        }
        // The run starts above the foe's line, on the Warrior's side, and leaves the column to get round it.
        expect(face.points.some((p) => p.y < top)).toBe(true);
        expect(face.points.some((p) => Math.abs(p.x - foe.at.x) > 14 + 8)).toBe(true);
        for (const p of face.points) {
          if (Math.abs(p.x - foe.at.x) <= 14 + 8) {
            expect(p.y).toBeGreaterThanOrEqual(top);
          }
        }
      }
    },
  );

  it.each(SIX)("%s: stills under reduced motion, the fall and stamp held for their life", (id) => {
    for (const field of [{ critical: true, applied: ["weakness"] }, ALL]) {
      const still = (age: number) => land(age, field, { reducedMotion: true });
      const early = air(id, still(0.01));
      expect(early.length).toBeGreaterThan(0);
      expect(early.every((mark) => mark.alpha > 0)).toBe(true);
      expect(air(id, still(0.1))).toEqual(early);
      expect(air(id, still(0.3))).toEqual([]);
      const floor = ground(id, still(0.5));
      expect(floor.length).toBeGreaterThan(0);
      expect(floor).toEqual(ground(id, still(0.01)));
    }
  });

  it.each(SIX)("%s: the smash is gone by the blow's end", (id) => {
    expect(smashes(air(id, land(BLOW_SECONDS + 0.01)))).toEqual([]);
    expect(air(id, land(0.6, ALL))).toEqual([]);
  });
});

const FIVE = [
  "warrior.irresistible-blow",
  "warrior.magehunters-smash",
  "warrior.earth-shaker",
  "warrior.crude-swing",
  "warrior.yeti-smash",
] as const;
const ROUND: readonly string[] = ["warrior.crude-swing", "warrior.yeti-smash"];

/** The through's notches: lit strokes 1.8 wide across the brass ring. */
function notches(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) =>
      mark.name === "strokePoints" &&
      mark.colour === STEEL_EDGE &&
      mark.width === 1.8 &&
      mark.points.length === 2,
  );
}

/** The quake's cracks: their iron-dark line, 4 u wide. */
function cracks(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) =>
      mark.name === "strokePoints" &&
      mark.colour === IRON_DARK &&
      mark.width === QUAKE_WIDE &&
      mark.points.length === 5,
  );
}

/** Every slab's width across the blow. */
function printsAcross(drawn: readonly Mark[]): number[] {
  return prints(drawn).map((mark) => {
    const [a, , , d] = mark.points;
    return a === undefined || d === undefined ? 0 : apart(a, d);
  });
}

/** The round smash's face: its steel fill at 0.2. */
function rounds(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) => mark.name === "fillPoints" && mark.colour === STEEL && mark.alpha <= 0.2 + 1e-9,
  );
}

/** A target at 300,300 and `others` round it, struck from `from`. */
function crowd(
  age: number,
  target: Partial<ImpactHit>,
  others: readonly Partial<ImpactHit>[],
  from: Partial<ImpactFrame> = WARRIOR,
  frame: Partial<ImpactFrame> = {},
): ImpactFrame {
  return strike(age, {
    radius: 40,
    ...from,
    hits: [hit({ ...FOE, ...target }), ...others.map((each) => hit({ damage: 0, ...each }))],
    ...frame,
  });
}

/** A neighbour of the target's, adjacent on `side`, knocked by the quake. */
const NEIGHBOURS: Record<string, Partial<ImpactHit>> = {
  north: { at: { x: 300, y: 268 }, knocked: true, tall: LYING },
  south: { at: { x: 300, y: 332 }, knocked: true, tall: LYING },
  east: { at: { x: 332, y: 300 }, knocked: true, tall: LYING },
  west: { at: { x: 268, y: 296 }, knocked: true, tall: LYING },
};

/** Foes round a Warrior at 300,300: due north, east, south, west. */
const ROUND_WARRIOR = { caster: { x: 300, y: 286 }, casterFeet: { x: 300, y: 300 } };
const AROUND = {
  north: { x: 300, y: 266 },
  east: { x: 334, y: 300 },
  south: { x: 300, y: 334 },
  west: { x: 266, y: 300 },
} as const satisfies Record<string, Point>;
type Side = keyof typeof AROUND;
const SIDES: readonly Side[] = ["north", "east", "south", "west"];

function around(age: number, sides: readonly Side[], each: Partial<ImpactHit> = {}): ImpactFrame {
  return strike(age, {
    radius: 40,
    ...ROUND_WARRIOR,
    hits: sides.map((side, index) => hit({ at: AROUND[side], targeted: index === 0, ...each })),
  });
}

/** Every frame the five are held to: the Warrior west, east, north, south and gone, neighbours on every side. */
function fiveFrames(id: string, age: number): ImpactFrame[] {
  if (ROUND.includes(id)) {
    const sides = SIDES;
    return [{}, { knocked: true, tall: LYING }, { critical: true }].flatMap((field) => [
      ...sides.map((side) => around(age, [side], field)),
      around(age, sides, field),
      around(age, ["north", "east"], field),
      around(age, ["west", "south", "north"], field),
      strike(age, {
        radius: 40,
        ...GONE,
        hits: sides.map((side) => hit({ at: AROUND[side], ...field })),
      }),
    ]);
  }
  const targets: Partial<ImpactHit>[] = [
    {},
    { knocked: true, tall: LYING },
    { critical: true, enchantments: 1 },
    { knocked: true, tall: LYING, blocked: true, enchantments: 2 },
    { blocked: true },
  ];
  const froms: Partial<ImpactFrame>[] = [WARRIOR, EAST, NORTH, SOUTH, GONE];
  return targets.flatMap((target) =>
    froms.flatMap((from) => {
      const near = Object.values(NEIGHBOURS).filter((each) => {
        const feet = from.casterFeet;
        return feet === undefined || each.at === undefined || apart(feet, each.at) > 20;
      });
      const facing = from === GONE ? FACING_NORTH : {};
      return [
        crowd(age, { ...target, ...facing }, [], from),
        crowd(age, { ...target, ...facing }, near, from),
        ...near.map((each) => crowd(age, { ...target, ...facing }, [each], from)),
      ];
    }),
  );
}

/** The bodies a frame's marks keep under: every hit, and the Warrior while it stands. */
function bodiesOf(frame: ImpactFrame): { at: Point; tall: number }[] {
  const hits = frame.hits.map((each) => ({ at: each.at, tall: each.tall }));
  return frame.casterFeet === undefined
    ? hits
    : [...hits, { at: frame.casterFeet, tall: CASTER_TALL }];
}

describe("Hammer Mastery, the block-beaters, the quake and the round smashes (#5554)", () => {
  it.each(FIVE)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it("the elites are the catalog's: Magehunter's Smash and Earth Shaker", () => {
    expect(FIVE.filter((id) => getSkill(id)?.elite === true)).toEqual([
      "warrior.magehunters-smash",
      "warrior.earth-shaker",
    ]);
  });

  it.each(FIVE)(
    "%s: nothing changes with the damage, and nothing on a hit that struck nothing",
    (id) => {
      const all = { knocked: true, critical: true, enchantments: 1, blocked: true };
      expect(painted(id, land(0.05, { ...all, damage: 40 }))).toEqual(painted(id, land(0.05, all)));
      expect(painted(id, land(0.05, { damage: 0 }))).toEqual([]);
    },
  );

  it("Irresistible Blow: the heavy smash, print 1.1; on a guard stopped short, print 0.9", () => {
    const id = "warrior.irresistible-blow";
    const open = air(id, land(0.05));
    expect(capWidth(open)).toBeCloseTo(HEAVY_WIDE, 5);
    expect(open.some((mark) => mark.colour === ELITE_GOLD)).toBe(false);
    expect(printAcross(open)).toBeCloseTo(2 * PRINT_HALF * IRRESISTIBLE_PRINT, 5);
    const guarded = air(id, land(0.05, { blocked: true, knocked: true, tall: LYING }));
    expect(printAcross(guarded)).toBeCloseTo(2 * PRINT_HALF * 0.9, 5);
    // The stop keys on `blocked`, never on `knocked`: a fall alone lands the whole smash.
    const fell = air(id, land(0.05, { knocked: true, tall: LYING }));
    expect(printAcross(fell)).toBeCloseTo(2 * PRINT_HALF * IRRESISTIBLE_PRINT, 5);
    for (const field of [{}, { knocked: true, tall: LYING }]) {
      for (const from of [WARRIOR, EAST, NORTH]) {
        const whole = smashes(air(id, land(0.05, field, from)))[0]?.points ?? [];
        const short =
          smashes(air(id, land(0.05, { ...field, blocked: true }, from)))[0]?.points ?? [];
        // The face runs inner then outer back: its middle pair is the end.
        const end = (face: readonly Point[]) =>
          centre(face.slice(face.length / 2 - 1, face.length / 2 + 1));
        const foe = chestAt({ x: 300, y: 300 }, field.tall ?? 28);
        expect(apart(end(short), foe)).toBeGreaterThan(apart(end(whole), foe));
      }
    }
  });

  it("Irresistible Blow on a guard: the heavy stamp, A's fall when knocked", () => {
    const id = "warrior.irresistible-blow";
    for (const age of [0.05, 0.3]) {
      const stood = land(age, { blocked: true });
      expect(ground(id, stood)).toEqual(weight(stood, 1.4));
      const fell = land(age, { blocked: true, knocked: true });
      expect(ground(id, fell)).toEqual(weight(fell, 1.4));
    }
  });

  it("Magehunter's Smash: the elite smash; the through's two notches on the brass ring only on an enchanted foe", () => {
    const id = "warrior.magehunters-smash";
    expect(capWidth(air(id, land(0.05)))).toBeCloseTo(SMASH_WIDE, 5);
    expect(air(id, land(0.05)).some((mark) => mark.colour === ELITE_GOLD)).toBe(true);
    expect(notches(air(id, land(0.05)))).toEqual([]);
    const ring = 14 + ENCHANT_RING_OFFSET;
    for (const from of [WARRIOR, EAST, NORTH, SOUTH, GONE]) {
      for (const field of [{}, { knocked: true, tall: LYING }]) {
        const frame = land(0.05, { ...field, enchantments: 1, ...FACING_NORTH }, from);
        const drawn = notches(air(id, frame));
        expect(drawn).toHaveLength(2);
        for (const notch of drawn) {
          const [a, b] = notch.points;
          if (a === undefined || b === undefined) {
            throw new Error("no notch");
          }
          expect(apart(a, b)).toBeCloseTo(5, 5);
          expect(apart(centre([a, b]), { x: 300, y: 300 })).toBeCloseTo(ring, 5);
          // Never where the ring runs behind the figure.
          const tall = frame.hits[0]?.tall ?? 0;
          for (const p of [a, b]) {
            expect(Math.abs(p.x - 300) < 14 && p.y < 300 && p.y > 300 - tall).toBe(false);
          }
        }
      }
    }
  });

  it("Earth Shaker: one crack per knocked neighbour, none to one that stood, no smash or print on a neighbour", () => {
    const id = "warrior.earth-shaker";
    const { north, east, south } = NEIGHBOURS;
    const fell = { knocked: true, tall: LYING };
    expect(cracks(ground(id, crowd(0.05, fell, [])))).toEqual([]);
    expect(cracks(ground(id, crowd(0.05, fell, [east ?? {}])))).toHaveLength(1);
    const two = crowd(0.05, fell, [
      east ?? {},
      south ?? {},
      { ...north, knocked: false, tall: 28 },
    ]);
    expect(cracks(ground(id, two))).toHaveLength(2);
    expect(smashes(air(id, two))).toHaveLength(1);
    expect(prints(air(id, two))).toHaveLength(1);
    expect(capWidth(air(id, two))).toBeCloseTo(SMASH_WIDE, 5);
    // A's fall under each knocked body, the cracks between.
    expect(ground(id, two)).toEqual(expect.arrayContaining(weight(two, 1)));
    expect(
      ground(id, two).filter((mark) => mark.colour === RIM && mark.width === 1.4),
    ).toHaveLength(2);
  });

  it("Earth Shaker: drawn from the hits, never from the radius", () => {
    const id = "warrior.earth-shaker";
    const others = Object.values(NEIGHBOURS).slice(0, 3);
    const fell = { knocked: true, tall: LYING };
    expect(painted(id, crowd(0.05, fell, others, WARRIOR, { radius: 14 }))).toEqual(
      painted(id, crowd(0.05, fell, others, WARRIOR, { radius: 80 })),
    );
  });

  it("Earth Shaker: the crack to a neighbour due north bows round the lying target's column", () => {
    const id = "warrior.earth-shaker";
    const frame = crowd(0.05, { knocked: true, tall: LYING }, [NEIGHBOURS.north ?? {}], SOUTH);
    const crack = cracks(ground(id, frame))[0];
    if (crack === undefined) {
      throw new Error("no crack");
    }
    const top = 300 - LYING - 8;
    for (const p of crack.points.slice(1, -1)) {
      if (Math.abs(p.x - 300) <= 14 + 8) {
        expect(p.y - 6).toBeGreaterThanOrEqual(top);
      }
    }
    expect(crack.points.some((p) => Math.abs(p.x - 300) > 14 + 8)).toBe(true);
  });

  it("Earth Shaker: the bowed crack bows away from the Warrior", () => {
    const id = "warrior.earth-shaker";
    for (const [from, east] of [
      [WARRIOR, true],
      [EAST, false],
    ] as const) {
      const frame = crowd(0.05, { knocked: true, tall: LYING }, [NEIGHBOURS.north ?? {}], from);
      const crack = cracks(ground(id, frame))[0];
      if (crack === undefined) {
        throw new Error("no crack");
      }
      expect(centre(crack.points.slice(1, -1)).x > 300).toBe(east);
    }
  });

  it.each(ROUND)(
    "%s: one arc, a print at 0.9 on each struck body, its back half under the Warrior",
    (id) => {
      // Foes beside the Warrior have their chests above its feet: the arc runs behind it there.
      const behind = around(0.05, ["north", "east", "west"]);
      expect(rounds(ground(id, behind)).length).toBeGreaterThan(0);
      const front = around(0.05, ["south", "east", "west"]);
      expect(rounds(air(id, front)).length).toBeGreaterThan(0);
      expect(printsAcross(air(id, behind))).toEqual(
        [0, 0, 0].map(() => expect.closeTo(2 * PRINT_HALF * 0.9, 5)),
      );
      const one = around(0.05, ["east"]);
      expect(prints(air(id, one))).toHaveLength(1);
      const wide = (frame: ImpactFrame) => {
        const xs = rounds(painted(id, frame)).flatMap((mark) => mark.points.map((p) => p.x));
        return Math.max(...xs) - Math.min(...xs);
      };
      expect(wide(one)).toBeLessThan(wide(behind) / 2);
      // A blunt iron end, no beard.
      expect(capWidth(painted(id, one))).toBeGreaterThan(0);
    },
  );

  it.each(ROUND)("%s: no arc with the Warrior gone, the prints still", (id) => {
    const gone = strike(0.05, {
      radius: 40,
      ...GONE,
      hits: [hit({ at: AROUND.north }), hit({ at: AROUND.east })],
    });
    expect(rounds(painted(id, gone))).toEqual([]);
    expect(prints(air(id, gone))).toHaveLength(2);
  });

  it.each(ROUND)("%s: every stroke has two points, whatever the foes' bearings", (id) => {
    // A layout from the scene whose arc opened on a two-point run.
    const frame = strike(0.05, {
      radius: 40,
      caster: { x: 300, y: 286 },
      casterFeet: { x: 300, y: 300 },
      hits: [
        hit({ at: { x: 338, y: 300 } }),
        hit({ at: { x: 296, y: 260 }, knocked: true }),
        hit({ at: { x: 262, y: 308 } }),
      ],
    });
    const strokes = painted(id, frame).filter((mark) => mark.name === "strokePoints");
    expect(strokes.length).toBeGreaterThan(0);
    for (const mark of strokes) {
      expect(mark.points.length).toBeGreaterThanOrEqual(2);
    }
  });

  it.each(ROUND)("%s: A's fall only under a knocked hit, no stamp under a standing one", (id) => {
    const frame = strike(0.05, {
      radius: 40,
      ...GONE,
      hits: [hit({ at: AROUND.north, knocked: true }), hit({ at: AROUND.east })],
    });
    const knocked = { ...frame, hits: frame.hits.filter((each) => each.knocked) };
    expect(ground(id, frame)).toEqual(weight(knocked, 1));
    const standing = { ...frame, hits: frame.hits.filter((each) => !each.knocked) };
    expect(ground(id, standing)).toEqual([]);
  });

  it.each(FIVE)("%s: the crit mark once per critted struck hit", (id) => {
    const one = ROUND.includes(id)
      ? around(0.05, ["east"], { critical: true })
      : land(0.05, { critical: true });
    const mark = flashes(air(id, one)).length;
    expect(mark).toBeGreaterThan(0);
    expect(flashes(air(id, ROUND.includes(id) ? around(0.05, ["east"]) : land(0.05)))).toEqual([]);
    if (ROUND.includes(id)) {
      const some = strike(0.05, {
        radius: 40,
        ...ROUND_WARRIOR,
        hits: [
          hit({ at: AROUND.north, critical: true }),
          hit({ at: AROUND.east }),
          hit({ at: AROUND.west, critical: true }),
        ],
      });
      expect(flashes(air(id, some))).toHaveLength(2 * mark);
    }
  });

  it.each(FIVE)("%s: every painted point lies inside its bounds", (id) => {
    const art = impactOf(id);
    for (const frame of [0.01, 0.05, 0.2].flatMap((age) => fiveFrames(id, age))) {
      const boxes = [
        art.bounds(frame.at.x, frame.at.y, frame.radius),
        ...frame.hits.flatMap((each) =>
          art.hitBounds === undefined ? [] : [art.hitBounds(each.at)],
        ),
        ...(frame.caster === undefined ? [] : [art.casterBounds?.(frame.caster)]),
      ].filter((box): box is Box => box !== undefined);
      for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
        expect(
          boxes.some((box) => inside(box, point)),
          `${id} at ${JSON.stringify(point)}`,
        ).toBe(true);
      }
    }
  });

  it.each(FIVE)(
    "%s: nothing reaches r+8 over the Warrior or any struck or knocked body, on any frame",
    (id) => {
      for (const frame of [0.01, 0.05, 0.2, 0.5].flatMap((age) => fiveFrames(id, age))) {
        const bodies = bodiesOf(frame);
        const drawn = painted(id, frame).flatMap((mark) => mark.points);
        for (const body of bodies) {
          const line = body.at.y - body.tall - 8;
          // A body standing over this one's line, as a foe due north, hides that line: its own marks are on it.
          const hiders = bodies.filter((other) => other !== body && other.at.y < line + 14);
          for (const point of drawn) {
            if (Math.abs(point.x - body.at.x) > 14 + 8 || point.y >= line) {
              continue;
            }
            const hidden = hiders.some(
              (other) => apart(point, chestAt(other.at, other.tall)) <= 2 * 14 + 10,
            );
            expect(
              hidden,
              `${id} at ${JSON.stringify(point)} over ${JSON.stringify(body.at)}`,
            ).toBe(true);
          }
        }
      }
    },
  );

  it.each(FIVE)("%s: stills under reduced motion", (id) => {
    const still = (age: number) =>
      ROUND.includes(id)
        ? { ...around(age, ["north", "east"], { knocked: true }), reducedMotion: true }
        : crowd(
            age,
            { knocked: true, blocked: true, enchantments: 1 },
            [NEIGHBOURS.east ?? {}],
            WARRIOR,
            {
              reducedMotion: true,
            },
          );
    const early = air(id, still(0.01));
    expect(early.length).toBeGreaterThan(0);
    expect(air(id, still(0.1))).toEqual(early);
    expect(air(id, still(0.3))).toEqual([]);
    const floor = ground(id, still(0.5));
    expect(floor.length).toBeGreaterThan(0);
    expect(floor).toEqual(ground(id, still(0.01)));
  });
});
