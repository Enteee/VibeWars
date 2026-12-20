import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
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
import { DRIVE_BACK, DRIVE_ON, HAND_SPARK, MARK_RADIUS, SHARD_DROPS } from "./steel-sweeps.js";
import { along, chestAt, headAt, IRON, IRON_DARK, lerpPoint, SPARK, step } from "./steel-vocab.js";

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
    const plain =
      id === "warrior.furious-axe" ? "warrior.executioners-strike" : "warrior.dismember";
    for (const frame of hardFrames([0.01, 0.05, 0.1, 0.2, 0.3, 0.5])) {
      // With the Warrior due north D's own fan crosses the line on its way down, over the
      // Warrior's body; there, what board E adds over D's chop is held to it.
      const north = frame.casterFeet?.y === NORTH.casterFeet.y;
      const d = north
        ? new Set(
            painted(plain, frame)
              .flatMap((mark) => mark.points)
              .map((p) => JSON.stringify(p)),
          )
        : new Set<string>();
      const ours = painted(id, frame)
        .flatMap((mark) => mark.points)
        .filter((p) => !d.has(JSON.stringify(p)));
      for (const point of ours) {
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
