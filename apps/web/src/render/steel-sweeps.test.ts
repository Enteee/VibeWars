import { getSkill } from "@vibewars/game-core";
import { beforeEach, describe, expect, it } from "vitest";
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
import { axeSwingOf, CRIT_FLASH, HAFT } from "./steel-axe.js";
import { foeHand } from "./steel-blows.js";
import { STANCE_BAND_OFFSET, STANCE_COLOUR } from "./body-rings.js";
import {
  carryOf,
  fanOf,
  forgetSearches,
  spanOf,
  whirlOf,
  DRIVE_BACK,
  DRIVE_ON,
  HAND_SPARK,
  heldStance,
  MARK_RADIUS,
  SHARD_DROPS,
  THROW_RISE,
  WHIRL_LIFT,
  WHIRL_TALLEST,
} from "./steel-sweeps.js";
import {
  along,
  CASTER_TALL,
  chestAt,
  headAt,
  IRON,
  IRON_DARK,
  lerpPoint,
  SPARK,
  STEEL,
  step,
} from "./steel-vocab.js";

const SIX = [
  "warrior.furious-axe",
  "warrior.keen-chop",
  "warrior.critical-chop",
  "warrior.penetrating-blow",
  "warrior.penetrating-chop",
  "warrior.disrupting-chop",
] as const;
const PIERCES = ["warrior.penetrating-blow", "warrior.penetrating-chop"] as const;
const INTERRUPTS = ["warrior.critical-chop", "warrior.disrupting-chop"] as const;
/** Board D's rows, which keep their own looks: none of board E's marks is retrofitted. */
const BOARD_D = [
  "warrior.executioners-strike",
  "warrior.eviscerate",
  "warrior.dismember",
  "warrior.swift-chop",
  "warrior.axe-twist",
  "warrior.axe-rake",
  "warrior.agonizing-chop",
  "warrior.lacerating-chop",
] as const;

/** The Warrior beside the foe, in melee: hand out toward it, feet a body and a half off. */
const WARRIOR = { caster: { x: 276, y: 286 }, casterFeet: { x: 262, y: 300 } };
const FOE: Partial<ImpactHit> = { facing: { x: -1, y: 0 }, targeted: true };
const EAST = { caster: { x: 338, y: 300 }, casterFeet: { x: 338, y: 300 } };
const NORTH = { caster: { x: 300, y: 248 }, casterFeet: { x: 300, y: 262 } };
const SOUTH = { caster: { x: 300, y: 324 }, casterFeet: { x: 300, y: 338 } };
const GONE = { caster: undefined, casterFeet: undefined };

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

function centre(mark: Mark): Point {
  const n = mark.points.length;
  return {
    x: mark.points.reduce((sum, p) => sum + p.x, 0) / n,
    y: mark.points.reduce((sum, p) => sum + p.y, 0) / n,
  };
}

function across(mark: Mark): number {
  const xs = mark.points.map((p) => p.x);
  return Math.max(...xs) - Math.min(...xs);
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function inside(box: Box, p: Point): boolean {
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

/** The crit mark: its pale six-point flash. */
function flashes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === CRIT_FLASH);
}

/** The dark wedges: D's bite and the drive, iron-dark triangles. */
function darkWedges(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) => mark.name === "fillPoints" && mark.colour === IRON_DARK && mark.points.length === 3,
  );
}

/** The axe interrupt's spark: board A's spark-white six-point star. */
function sparks(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === SPARK);
}

/** The shards: short iron strokes below the hand. */
function shards(drawn: readonly Mark[], hand: Point): Mark[] {
  return drawn.filter(
    (mark) =>
      mark.name === "strokePoints" &&
      mark.colour === IRON &&
      mark.width === 1.8 &&
      mark.points.every((p) => p.y > hand.y),
  );
}

/** Every frame the bounds and the bar line must hold over: both flags, each facing, the Warrior gone. */
function hardFrames(ages: readonly number[]): ImpactFrame[] {
  const flags = { critical: true, interrupted: true, applied: ["deep-wound"] };
  return ages.flatMap((age) => [
    land(age, flags),
    land(age, flags, EAST),
    land(age, flags, NORTH),
    land(age, flags, SOUTH),
    land(age, flags, GONE),
    land(age, flags, { casterLost: true }),
  ]);
}

// A carry's or a fan's hints outlive a test, so each starts with none.
beforeEach(forgetSearches);

describe("Axe Mastery, the crit chop, the pierce and the axe interrupt (#5538)", () => {
  it.each(SIX)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it("Furious Axe is D's heavy chop, wedge 1.2 and stamp 1.4, as Executioner's Strike", () => {
    expect(painted("warrior.furious-axe", land(0.05))).toEqual(
      painted("warrior.executioners-strike", land(0.05)),
    );
  });

  it.each(["warrior.keen-chop", "warrior.critical-chop", "warrior.disrupting-chop"])(
    "%s without a flag is D's chop at 1, wedge 1 and stamp 1, as Dismember without its opener",
    (id) => {
      expect(painted(id, land(0.05))).toEqual(painted("warrior.dismember", land(0.05)));
    },
  );

  it.each(SIX)("%s: nothing changes with the damage, and a hit with none draws nothing", (id) => {
    const flags = { critical: true, interrupted: true };
    expect(painted(id, land(0.05, { ...flags, damage: 40 }))).toEqual(
      painted(id, land(0.05, flags)),
    );
    expect(painted(id, land(0.05, { ...flags, damage: 0 }))).toEqual([]);
  });

  it.each(SIX)("%s: the crit mark draws only on a critical hit, once per critted body", (id) => {
    expect(flashes(air(id, land(0.05)))).toEqual([]);
    expect(flashes(air(id, land(0.05, { critical: true })))).toHaveLength(1);
    const two = strike(0.05, {
      radius: 14,
      ...WARRIOR,
      hits: [
        hit({ ...FOE, critical: true }),
        hit({ at: { x: 330, y: 330 }, critical: true }),
        hit({ at: { x: 330, y: 270 } }),
      ],
    });
    expect(flashes(air(id, two))).toHaveLength(2);
  });

  it.each(SIX)(
    "%s: the mark sits past the wedge's tip on the chop's line, never at the neck, with no line",
    (id) => {
      const k = id === "warrior.furious-axe" ? 1.2 : 1;
      const frame = land(0.05, { critical: true });
      const foe = frame.hits[0] ?? hit();
      const swing = axeSwingOf(frame, foe, {});
      const way = along(swing.pivot, swing.bite);
      const tip = step(swing.bite, way, 3 * k);
      const flash = flashes(air(id, frame))[0];
      expect(flash).toBeDefined();
      if (flash === undefined) {
        return;
      }
      expect(distance(centre(flash), step(tip, way, 3 * k))).toBeLessThan(0.01);
      expect(across(flash)).toBeCloseTo(2 * MARK_RADIUS * k * Math.cos(Math.PI / 6), 5);
      // Lower than the neck, and apart from Decapitate's flash on the same strike.
      const neck = lerpPoint(chestAt(foe.at, foe.tall), headAt(foe.at, foe.tall), 0.55);
      expect(centre(flash).y).toBeGreaterThan(neck.y);
      const headsman = flashes(air("warrior.decapitate", frame))[0];
      expect(headsman).toBeDefined();
      if (headsman !== undefined) {
        expect(distance(centre(flash), centre(headsman))).toBeGreaterThan(MARK_RADIUS * k);
      }
      // No line: what the crit adds is fills alone.
      const plain = air(id, land(0.05));
      const added = air(id, frame).slice(plain.length);
      expect(added.length).toBeGreaterThan(0);
      expect(added.every((mark) => mark.name === "fillPoints")).toBe(true);
    },
  );

  it.each(PIERCES)("%s: the drive, always, past the body's centre and with no haft", (id) => {
    const frame = land(0.05);
    const foe = frame.hits[0] ?? hit();
    const swing = axeSwingOf(frame, foe, {});
    const drawn = air(id, frame);
    const dark = darkWedges(drawn);
    expect(dark).toHaveLength(2);
    const drive = dark[1];
    if (drive === undefined) {
      return;
    }
    const way = along(swing.pivot, swing.bite);
    const point = step(swing.bite, way, DRIVE_ON);
    expect(drive.points.some((p) => distance(p, point) < 0.01)).toBe(true);
    expect(DRIVE_ON + DRIVE_BACK).toBeGreaterThanOrEqual(15);
    // Past the body's centre: the point is further along the chop than the chest.
    const chest = chestAt(foe.at, foe.tall);
    const past = (p: Point) => (p.x - swing.bite.x) * way.x + (p.y - swing.bite.y) * way.y;
    expect(past(point)).toBeGreaterThan(past(chest));
    expect(drawn.some((mark) => mark.colour === HAFT)).toBe(false);
  });

  it("the two Penetrating skills paint the same, critted or not", () => {
    for (const at of [{}, { critical: true }]) {
      expect(painted("warrior.penetrating-chop", land(0.05, at))).toEqual(
        painted("warrior.penetrating-blow", land(0.05, at)),
      );
    }
  });

  it("a critted pierce lays the mark over the drive", () => {
    const drawn = air("warrior.penetrating-blow", land(0.05, { critical: true }));
    const [, drive] = darkWedges(drawn);
    const [flash] = flashes(drawn);
    expect(drive !== undefined && flash !== undefined).toBe(true);
    if (drive === undefined || flash === undefined) {
      return;
    }
    expect(drawn.indexOf(flash)).toBeGreaterThan(drawn.indexOf(drive));
  });

  it.each(SIX.filter((id) => !PIERCES.includes(id as (typeof PIERCES)[number])))(
    "%s: no drive, only D's one wedge",
    (id) => {
      expect(darkWedges(air(id, land(0.05, { critical: true, interrupted: true })))).toHaveLength(
        1,
      );
    },
  );

  it.each(INTERRUPTS)(
    "%s: the axe interrupt only when it interrupted, its spark at the foe's hand, no haft",
    (id) => {
      expect(sparks(air(id, land(0.05)))).toEqual([]);
      expect(sparks(air(id, land(0.05, { critical: true })))).toEqual([]);
      const frame = land(0.05, { interrupted: true });
      const foe = frame.hits[0] ?? hit();
      const hand = foeHand(chestAt(foe.at, foe.tall), WARRIOR.casterFeet);
      const drawn = air(id, frame);
      const spark = sparks(drawn)[0];
      expect(spark).toBeDefined();
      if (spark === undefined) {
        return;
      }
      expect(distance(centre(spark), hand)).toBeLessThan(0.01);
      expect(across(spark)).toBeCloseTo(2 * HAND_SPARK * Math.cos(Math.PI / 6), 5);
      expect(shards(drawn, hand)).toHaveLength(SHARD_DROPS.length);
      expect(drawn.some((mark) => mark.colour === HAFT)).toBe(false);
    },
  );

  it.each(["warrior.furious-axe", "warrior.keen-chop", ...PIERCES])(
    "%s: no axe interrupt, whatever the flag",
    (id) => {
      expect(sparks(air(id, land(0.05, { interrupted: true })))).toEqual([]);
    },
  );

  it("the shards fall, never rise, and come to rest below the hand", () => {
    const at = (age: number) => {
      const frame = land(age, { interrupted: true });
      const foe = frame.hits[0] ?? hit();
      const hand = foeHand(chestAt(foe.at, foe.tall), WARRIOR.casterFeet);
      return shards(air("warrior.critical-chop", frame), hand).map(
        (mark) => centre(mark).y - hand.y,
      );
    };
    const early = at(0.01);
    const late = at(0.2);
    early.forEach((drop, index) => {
      expect(late[index] ?? 0).toBeGreaterThan(drop);
      expect(late[index] ?? 0).toBeLessThanOrEqual(SHARD_DROPS[index] ?? 0);
    });
  });

  it.each(BOARD_D)("%s: board D's row carries none of board E's marks", (id) => {
    const drawn = air(id, land(0.05, { critical: true, interrupted: true }));
    expect(flashes(drawn)).toEqual([]);
    expect(darkWedges(drawn).length).toBeLessThanOrEqual(1);
  });

  it.each(SIX)("%s: every mark stays in the impact's bounds, Warrior lost or not", (id) => {
    const art = impactOf(id);
    for (const frame of hardFrames([0.01, 0.05, 0.2])) {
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

  it.each(SIX)("%s: nothing reaches r+8 over the foe's head, on any frame", (id) => {
    const foe = hit({ ...FOE });
    const top = foe.at.y - foe.tall - 8;
    for (const frame of hardFrames([0.01, 0.05, 0.1, 0.2, 0.3, 0.5])) {
      for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
        if (Math.abs(point.x - foe.at.x) <= 14 + 8) {
          expect(point.y, `${id} at ${JSON.stringify(point)}`).toBeGreaterThanOrEqual(top);
        }
      }
    }
  });

  it.each(SIX)("%s: stills under reduced motion, marks and shards held where they land", (id) => {
    const still = (age: number) =>
      land(age, { critical: true, interrupted: true }, { reducedMotion: true });
    const early = air(id, still(0.01));
    expect(early.every((mark) => mark.alpha > 0)).toBe(true);
    expect(air(id, still(0.1))).toEqual(early);
    expect(air(id, still(0.3))).toEqual([]);
    expect(ground(id, still(0.5))).toEqual(ground(id, still(0.01)));
  });
});

const FOUR = [
  "warrior.whirling-axe",
  "warrior.cleave",
  "warrior.cyclone-axe",
  "warrior.triple-chop",
] as const;
const SWEEPS = ["warrior.cleave", "warrior.cyclone-axe", "warrior.triple-chop"] as const;
/** A stance the breaker reads, and an enchantment it does not. */
const STANCE = "frenzy";
const NOT_STANCE = "regeneration";
/** Where a struck neighbour may stand, round the target at (300, 300) and the Warrior. */
const SPOTS: readonly Point[] = [
  { x: 338, y: 300 },
  { x: 300, y: 262 },
  { x: 300, y: 338 },
  { x: 262, y: 300 },
  { x: 327, y: 273 },
  { x: 273, y: 327 },
  { x: 236, y: 262 },
];
const WARRIORS = [WARRIOR, EAST, NORTH, SOUTH, GONE] as const;

/** A struck neighbour, not the target. */
function neighbour(at: Point, extra: Partial<ImpactHit> = {}): ImpactHit {
  return hit({ at, facing: { x: -1, y: 0 }, ...extra });
}

/** A sweep on the target and `around`, from `warrior`. */
function sweep(
  age: number,
  around: readonly Point[],
  warrior: Partial<ImpactFrame> = WARRIOR,
  extra: Partial<ImpactHit> = {},
): ImpactFrame {
  return strike(age, {
    radius: 40,
    ...warrior,
    hits: [hit({ ...FOE, ...extra }), ...around.map((at) => neighbour(at, extra))],
  });
}

/** Every layout the bounds and the bar line must hold over: no, one and two neighbours, from each side, critted, the Warrior gone. */
function sweepFrames(ages: readonly number[]): ImpactFrame[] {
  return ages.flatMap((age) =>
    WARRIORS.flatMap((warrior, each) => {
      const feet = warrior.casterFeet;
      const free = SPOTS.filter((spot) => feet === undefined || distance(spot, feet) > 20);
      const layouts = [[], free.slice(0, 1), free.slice(0, 2), free.slice(2, 4), free.slice(1, 3)];
      // Each layout is its own strike, its seed the same at every age.
      return layouts.map((around, layout) =>
        sweep(
          age,
          around,
          { ...warrior, seed: each * layouts.length + layout },
          { critical: true },
        ),
      );
    }),
  );
}

/** The layouts a skill is checked over: Whirling Axe strikes its target alone. */
function framesOf(id: string, ages: readonly number[]): ImpactFrame[] {
  const frames = sweepFrames(ages);
  return id === "warrior.whirling-axe" ? frames.filter((frame) => frame.hits.length === 1) : frames;
}

/** The bodies whose r+8 nothing may reach: every hit and the Warrior. */
function lines(frame: ImpactFrame): { at: Point; top: number }[] {
  const bodies = frame.hits.map((each) => ({ at: each.at, top: each.at.y - each.tall - 8 }));
  return frame.casterFeet === undefined
    ? bodies
    : [...bodies, { at: frame.casterFeet, top: frame.casterFeet.y - CASTER_TALL - 8 }];
}

/** How near a struck chest a mark is that body's own: its wedge, its crit mark, a carry's end, the breaker's pieces at its feet. */
const ON_BODY = 38;

/**
 * Whether `point` is a mark on another struck body that itself stands over
 * `line`, as a foe in melee due north of the Warrior or of the target does:
 * that body hides the bar there anyway, and its marks are under its own line,
 * not the sweep reaching over the one below.
 */
function onBodyAbove(point: Point, line: { at: Point; top: number }, frame: ImpactFrame): boolean {
  return frame.hits.some(
    (other) =>
      other.at !== line.at &&
      other.at.y < line.top + 14 &&
      distance(point, chestAt(other.at, other.tall)) <= ON_BODY,
  );
}

/** The breaker's pieces: its pale strokes. */
function pieces(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "strokePoints" && mark.colour === STANCE_COLOUR);
}

/** The carries: their steel strokes, 2 px. */
function carries(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) => mark.name === "strokePoints" && mark.colour === STEEL && mark.width === 2,
  );
}

/** The whirl's and the chops' blades: their steel strokes, 3 px or more. */
function blades(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) => mark.name === "strokePoints" && mark.colour === STEEL && mark.width >= 3,
  );
}

describe("Axe Mastery, the breaker and the sweeps (#5539)", () => {
  it.each(FOUR)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it("the breaker reads a stance by its category", () => {
    expect(heldStance([STANCE])).toBe(true);
    expect(heldStance([NOT_STANCE])).toBe(false);
    expect(heldStance([])).toBe(false);
  });

  it("Whirling Axe without a stance taken is D's chop at 1, as Dismember", () => {
    const dismember = painted("warrior.dismember", land(0.05));
    expect(painted("warrior.whirling-axe", land(0.05))).toEqual(dismember);
    expect(painted("warrior.whirling-axe", land(0.05, { removedIds: [NOT_STANCE] }))).toEqual(
      dismember,
    );
  });

  it("the breaker: three pieces at the band's radius round the feet, thrown out on the far side", () => {
    const foe = hit({ ...FOE });
    const radius = 14 + STANCE_BAND_OFFSET;
    const taken = { removedIds: [STANCE] };
    const start = pieces(air("warrior.whirling-axe", land(0, taken)));
    expect(start.length).toBe(3);
    for (const point of start.flatMap((mark) => mark.points)) {
      expect(distance(point, foe.at)).toBeCloseTo(radius, 5);
      expect(point.x).toBeGreaterThan(foe.at.x);
    }
    const thrown = pieces(air("warrior.whirling-axe", land(0.2, taken)));
    const outs = [0, 1, 2].map((index) => {
      const mark = thrown[index];
      return mark === undefined ? 0 : distance(centre(mark), foe.at);
    });
    expect(outs[1]).toBeGreaterThan(outs[0] ?? 0);
    expect(outs[2]).toBeGreaterThan(outs[1] ?? 0);
    expect(thrown[2]?.alpha).toBeLessThan(thrown[0]?.alpha ?? 0);
  });

  it("the breaker aimed up the screen skids sideways: its throw rises at most 0.15", () => {
    const taken = { removedIds: [STANCE] };
    const start = pieces(air("warrior.whirling-axe", land(0, taken, SOUTH)));
    const thrown = pieces(air("warrior.whirling-axe", land(0.3, taken, SOUTH)));
    thrown.forEach((mark, index) => {
      const from = start[index];
      if (from === undefined) {
        throw new Error("no piece");
      }
      const a = centre(from);
      const b = centre(mark);
      const moved = distance(a, b);
      expect(moved).toBeGreaterThan(1);
      expect(a.y - b.y).toBeLessThanOrEqual(THROW_RISE * moved + 1e-6);
    });
  });

  it("Cleave on its target alone is D's heavy chop with the crit mark at 1.2, as Furious Axe", () => {
    for (const flags of [{}, { critical: true }]) {
      expect(painted("warrior.cleave", land(0.05, flags))).toEqual(
        painted("warrior.furious-axe", land(0.05, flags)),
      );
    }
  });

  it("Cleave: one carry per splashed foe, a wedge at its end, the stamp under the target only", () => {
    const alone = sweep(0.05, []);
    for (const around of [[SPOTS[0]], [SPOTS[0], SPOTS[2]]] as Point[][]) {
      const frame = sweep(0.05, around);
      const drawn = air("warrior.cleave", frame);
      expect(carries(drawn).length).toBe(around.length);
      expect(darkWedges(drawn).length).toBe(1 + around.length);
      expect(ground("warrior.cleave", frame)).toEqual(ground("warrior.cleave", alone));
    }
  });

  it("Cleave with no hit marked targeted chops the first it struck", () => {
    const frame = strike(0.05, { ...WARRIOR, hits: [neighbour(SPOTS[0] ?? FOE_AT)] });
    expect(painted("warrior.cleave", frame).length).toBeGreaterThan(0);
  });

  it("a carry to a foe behind the target bows round it, clear of its disc and its r+8 line", () => {
    const target = hit({ ...FOE });
    for (const behind of [
      { x: 300, y: 262 },
      { x: 306, y: 256 },
      { x: 294, y: 258 },
    ]) {
      const splashed = neighbour(behind);
      const carry = carryOf(target, splashed);
      const top = target.at.y - target.tall - 8;
      const lands = chestAt(splashed.at, splashed.tall);
      carry.forEach((point, index) => {
        // Its end runs into the splashed foe, which stands over the target's line itself.
        if (Math.abs(point.x - target.at.x) <= 14 + 8 && distance(point, lands) > 14 + 4) {
          expect(point.y).toBeGreaterThanOrEqual(top);
        }
        if (index >= 3 && index < carry.length - 1) {
          expect(distance(point, target.at)).toBeGreaterThanOrEqual(13);
        }
      });
    }
  });

  it("a carry keeps the bow its strike settled on while the bodies move and it still clears", () => {
    const fallen = hit({ ...FOE, tall: (5 / 12) * 14 });
    carryOf(fallen, neighbour({ x: 300, y: 272 }), [], undefined, "7:1");
    const moved = neighbour({ x: 302, y: 274 });
    const kept = carryOf(fallen, moved, [], undefined, "7:1");
    expect(kept).not.toEqual(carryOf(fallen, moved));
    expect(carryOf(fallen, moved, [], undefined, "8:1")).toEqual(carryOf(fallen, moved));
  });

  it("a carry searches again when its bow stops clearing, three times a strike at most", () => {
    const standing = hit({ ...FOE });
    const fallen = hit({ ...FOE, tall: (5 / 12) * 14 });
    const splashed = neighbour({ x: 300, y: 278 });
    const cleared = carryOf(fallen, splashed);
    const uncleared = carryOf(standing, splashed);
    expect(cleared).not.toEqual(uncleared);
    // A target knocked down and standing again under one strike: no bow clears it standing.
    expect(carryOf(standing, splashed, [], undefined, "9:1")).toEqual(uncleared);
    expect(carryOf(fallen, splashed, [], undefined, "9:1")).toEqual(cleared);
    expect(carryOf(standing, splashed, [], undefined, "9:1")).toEqual(uncleared);
    // Its three searches spent, it keeps the first bow it last settled on.
    expect(carryOf(fallen, splashed, [], undefined, "9:1")).not.toEqual(cleared);
  });

  it("Cyclone Axe: one whirl, a wedge at 0.9 on each struck foe, no stamp", () => {
    for (const around of [[], [SPOTS[1]], [SPOTS[1], SPOTS[2]]] as Point[][]) {
      const frame = sweep(0.05, around);
      const drawn = painted("warrior.cyclone-axe", frame);
      expect(darkWedges(drawn).length).toBe(1 + around.length);
      expect(blades(drawn).length).toBeGreaterThanOrEqual(1);
      const gone = painted("warrior.cyclone-axe", { ...frame, ...GONE });
      expect(blades(gone)).toEqual([]);
      expect(darkWedges(gone).length).toBe(1 + around.length);
      expect(ground("warrior.cyclone-axe", { ...frame, ...GONE })).toEqual([]);
    }
  });

  it("Cyclone Axe: the half behind the Warrior is painted under the bodies", () => {
    const frame = sweep(0.05, [SPOTS[6] ?? FOE_AT], WARRIOR);
    const behind = blades(ground("warrior.cyclone-axe", frame));
    expect(behind.length).toBeGreaterThan(0);
    const middle = WARRIOR.casterFeet.y - WHIRL_LIFT;
    for (const point of behind.flatMap((mark) => mark.points)) {
      expect(point.y).toBeLessThanOrEqual(middle + 4);
    }
  });

  it("Cyclone Axe with a foe due north stays under the Warrior's line, its half-height capped", () => {
    const feet = WARRIOR.casterFeet;
    const north = { x: feet.x, y: feet.y - 40 };
    const frame = strike(0.05, { ...WARRIOR, hits: [hit({ ...FOE, at: north })] });
    for (const point of blades(painted("warrior.cyclone-axe", frame)).flatMap(
      (mark) => mark.points,
    )) {
      expect(point.y).toBeGreaterThanOrEqual(feet.y - WHIRL_LIFT - WHIRL_TALLEST - 1e-6);
      expect(point.y).toBeGreaterThan(feet.y - CASTER_TALL - 8);
    }
  });

  it("Cyclone Axe with the Warrior gone: no arc in either pass, each wedge and its crit mark still", () => {
    const frame = strike(0.05, {
      ...GONE,
      hits: [
        hit({ ...FOE, critical: true }),
        neighbour(SPOTS[1] ?? FOE_AT, { critical: true }),
        neighbour(SPOTS[2] ?? FOE_AT),
      ],
    });
    expect(ground("warrior.cyclone-axe", frame)).toEqual([]);
    const drawn = air("warrior.cyclone-axe", frame);
    expect(blades(drawn)).toEqual([]);
    expect(darkWedges(drawn)).toHaveLength(3);
    expect(flashes(drawn)).toHaveLength(2);
  });

  it("the span over bearings on both sides is the short way round", () => {
    const deg = Math.PI / 180;
    for (const angles of [
      [170 * deg, -170 * deg],
      [-170 * deg, 170 * deg],
      [-170 * deg, 180 * deg, 170 * deg],
    ]) {
      const { start, span } = spanOf(angles);
      expect(span).toBeCloseTo(20 * deg, 9);
      expect(start).toBeCloseTo(170 * deg, 9);
    }
    expect(spanOf([-30 * deg, 40 * deg]).span).toBeCloseTo(70 * deg, 9);
  });

  it("Cyclone Axe with foes west of the Warrior, north and south of west, whirls the short way", () => {
    const feet = WARRIOR.casterFeet;
    const centre = { x: feet.x, y: feet.y - WHIRL_LIFT };
    const at = (angle: number): Point => ({
      x: centre.x + 38 * Math.cos(angle),
      y: centre.y + 17 * Math.sin(angle) + 28 * 0.6,
    });
    const deg = Math.PI / 180;
    const hits = [hit({ ...FOE, at: at(170 * deg) }), neighbour(at(-170 * deg))];
    const whirl = whirlOf(feet, hits);
    for (const point of whirl) {
      expect(point.outer.x).toBeLessThan(centre.x);
    }
  });

  it("Triple Chop with neighbours on both sides behind its aim fans the short way", () => {
    const frame = strike(0.05, {
      ...WARRIOR,
      hits: [hit({ ...FOE }), neighbour({ x: 236, y: 268 }), neighbour({ x: 236, y: 332 })],
    });
    const primary = frame.hits[0] ?? hit();
    const swing = axeSwingOf(frame, primary, {});
    const bearing = (to: Point): number => Math.atan2(to.y - swing.pivot.y, to.x - swing.pivot.x);
    const aim = bearing(swing.bite);
    const turns = frame.hits
      .map((each) => bearing(axeSwingOf(frame, each, {}).bite) - aim)
      .map((turn) => Math.atan2(Math.sin(turn), Math.cos(turn)))
      .sort((x, y) => x - y);
    // Here 0, one foe about 110° one way and one about 150° the other: the short way is past 0.
    const gaps = turns.map(
      (turn, index) => (turns[index + 1] ?? (turns[0] ?? 0) + 2 * Math.PI) - turn,
    );
    const short = 2 * Math.PI - Math.max(...gaps);
    const { fan } = fanOf(frame, primary, frame.hits, {});
    expect(fan.heel + fan.tip).toBeLessThanOrEqual(short + 1e-9);
    expect(fan.heel + fan.tip).toBeGreaterThan(short - Math.PI / 4);
  });

  it("Triple Chop on its target alone is D's chop at 1 with the heavy stamp", () => {
    for (const flags of [{}, { critical: true }]) {
      expect(air("warrior.triple-chop", land(0.05, flags))).toEqual(
        air("warrior.keen-chop", land(0.05, flags)),
      );
      expect(ground("warrior.triple-chop", land(0.05, flags))).toEqual(
        ground("warrior.furious-axe", land(0.05, flags)),
      );
    }
  });

  it("Triple Chop: one arc, wedge 1 on the target and 0.9 on the rest, the stamp under the target", () => {
    const frame = sweep(0.05, [SPOTS[0], SPOTS[2]] as Point[]);
    const drawn = air("warrior.triple-chop", frame);
    expect(blades(drawn).length).toBe(1);
    const wedges = darkWedges(drawn).map(across);
    expect(wedges.length).toBe(3);
    expect(ground("warrior.triple-chop", frame)).toEqual(
      ground("warrior.triple-chop", sweep(0.05, [])),
    );
    const sizes = [...wedges].sort((a, b) => b - a);
    expect(sizes[0]).toBeGreaterThan(sizes[1] ?? 0);
  });

  it("Triple Chop blocked on its target: the fan across the struck neighbours, no stamp", () => {
    const frame = strike(0.05, {
      ...WARRIOR,
      hits: [neighbour(SPOTS[0] ?? FOE_AT), neighbour(SPOTS[2] ?? FOE_AT)],
    });
    expect(blades(air("warrior.triple-chop", frame)).length).toBe(1);
    expect(darkWedges(air("warrior.triple-chop", frame)).length).toBe(2);
    expect(ground("warrior.triple-chop", frame)).toEqual([]);
  });

  it.each(SWEEPS)("%s: the crit mark once per critted struck body, never on another", (id) => {
    const frame = strike(0.05, {
      ...WARRIOR,
      hits: [
        hit({ ...FOE, critical: true }),
        neighbour(SPOTS[1] ?? FOE_AT, { critical: true }),
        neighbour(SPOTS[2] ?? FOE_AT),
      ],
    });
    expect(flashes(painted(id, frame)).length).toBe(2);
    expect(flashes(painted(id, sweep(0.05, [SPOTS[1], SPOTS[2]] as Point[]))).length).toBe(0);
  });

  it.each(FOUR)("%s: nothing changes with the frame's radius or any amount", (id) => {
    const frame = sweep(0.05, [SPOTS[0], SPOTS[2]] as Point[], WARRIOR, {
      removedIds: [STANCE],
    });
    const drawn = painted(id, frame);
    expect(painted(id, { ...frame, radius: 90 })).toEqual(drawn);
    expect(
      painted(id, { ...frame, hits: frame.hits.map((each) => ({ ...each, damage: 400 })) }),
    ).toEqual(drawn);
  });

  it.each(FOUR)("%s: every mark stays in the impact's bounds, Warrior lost or not", (id) => {
    const art = impactOf(id);
    for (const frame of framesOf(id, [0.01, 0.05, 0.2])) {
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

  it.each(FOUR)(
    "%s: nothing reaches r+8 over any struck body or the Warrior, on any frame",
    (id) => {
      for (const frame of framesOf(id, [0.01, 0.05, 0.1, 0.2, 0.3, 0.5])) {
        const taken = {
          ...frame,
          hits: frame.hits.map((each) => ({ ...each, removedIds: [STANCE] })),
        };
        for (const point of painted(id, taken).flatMap((mark) => mark.points)) {
          for (const body of lines(taken)) {
            if (Math.abs(point.x - body.at.x) <= 14 + 8 && !onBodyAbove(point, body, taken)) {
              expect(point.y, `${id} at ${JSON.stringify(point)}`).toBeGreaterThanOrEqual(body.top);
            }
          }
        }
      }
    },
  );

  it.each(FOUR)("%s: stills under reduced motion, held where they land", (id) => {
    const still = (age: number) =>
      sweep(age, [SPOTS[0], SPOTS[2]] as Point[], WARRIOR, {
        critical: true,
        removedIds: [STANCE],
      });
    const held = (age: number) => ({ ...still(age), reducedMotion: true });
    const early = air(id, held(0.01));
    expect(early.length).toBeGreaterThan(0);
    expect(early.every((mark) => mark.alpha > 0)).toBe(true);
    expect(air(id, held(0.1))).toEqual(early);
    expect(air(id, held(0.3))).toEqual([]);
    expect(ground(id, held(0.5))).toEqual(ground(id, held(0.01)));
  });
});

const FOE_AT = { x: 300, y: 300 };
