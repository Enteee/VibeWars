import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FLAKE_COLOUR } from "./body-conditions.js";
import { STANCE_BAND_OFFSET, STANCE_COLOUR } from "./body-rings.js";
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
import { CRIT_FLASH } from "./steel-axe.js";
import { BLOW_SECONDS, paintWeight, struck } from "./steel-blows.js";
import { overBand, PRINT_HALF, SMASH_WIDE } from "./steel-hammers.js";
import { THROW_RISE } from "./steel-sweeps.js";
import {
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  ENERGY,
  IRON,
  STEEL,
  SWING_REACH,
  WOUND,
} from "./steel-vocab.js";

const SIX = [
  "warrior.mighty-blow",
  "warrior.staggering-blow",
  "warrior.fierce-blow",
  "warrior.forceful-blow",
  "warrior.auspicious-blow",
  "warrior.mokele-smash",
] as const;
const DULLS: readonly string[] = ["warrior.staggering-blow", "warrior.forceful-blow"];

/** The Warrior beside the foe, in melee, as board F's tests. */
const WARRIOR = { caster: { x: 276, y: 286 }, casterFeet: { x: 262, y: 300 } };
const FOE: Partial<ImpactHit> = { facing: { x: -1, y: 0 }, targeted: true };
const EAST = { caster: { x: 324, y: 286 }, casterFeet: { x: 338, y: 300 } };
const NORTH = { caster: { x: 300, y: 248 }, casterFeet: { x: 300, y: 262 } };
const SOUTH = { caster: { x: 300, y: 324 }, casterFeet: { x: 300, y: 338 } };
const GONE = { caster: undefined, casterFeet: undefined };
const FACING_NORTH: Partial<ImpactHit> = { facing: { x: 0, y: -1 } };
const FACING_SOUTH: Partial<ImpactHit> = { facing: { x: 0, y: 1 } };
/** A stance the breaker reads, and an enchantment it does not. */
const STANCE = "frenzy";
const NOT_STANCE = "regeneration";
/** Every field a look keys on, at once. */
const ALL: Partial<ImpactHit> = {
  critical: true,
  applied: ["weakness", "deep-wound"],
  removedIds: [STANCE],
};
/** A foe already down, as drawn: lying, as high as its head lies. */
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

/** The centre of the circle through `a`, `b` and `c`. */
function circumcentre(a: Point, b: Point, c: Point): Point {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
  const sq = (p: Point): number => p.x * p.x + p.y * p.y;
  return {
    x: (sq(a) * (b.y - c.y) + sq(b) * (c.y - a.y) + sq(c) * (a.y - b.y)) / d,
    y: (sq(a) * (c.x - b.x) + sq(b) * (a.x - c.x) + sq(c) * (b.x - a.x)) / d,
  };
}

function smashes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
}

function prints(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === IRON);
}

function coloured(drawn: readonly Mark[], colour: number): Mark[] {
  return drawn.filter((mark) => mark.colour === colour);
}

/** The breaker's pieces: its pale strokes. */
function pieces(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "strokePoints" && mark.colour === STANCE_COLOUR);
}

function flakes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillCircle" && mark.colour === FLAKE_COLOUR);
}

/** The blunt end's length, the trail's width. */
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

/** The slab's width across the blow. */
function printAcross(drawn: readonly Mark[]): number {
  const [a, , , d] = prints(drawn)[0]?.points ?? [];
  if (a === undefined || d === undefined) {
    throw new Error("no print");
  }
  return apart(a, d);
}

function weight(frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => {
    for (const each of struck(frame)) {
      paintWeight(painter, frame, each, 1);
    }
  });
}

/** Every Warrior placing and foe the clamp is held to: west, east, north, south and gone, standing and lying. */
function hardFrames(age: number): ImpactFrame[] {
  return [{}, ALL, { tall: LYING }, { ...ALL, tall: LYING }].flatMap((field) => [
    land(age, field, { energy: true }),
    land(age, field, { ...EAST, energy: true }),
    land(age, field, { ...NORTH, energy: true }),
    land(age, field, { ...SOUTH, energy: true }),
    land(age, { ...field, ...FACING_NORTH }, { ...GONE, energy: true }),
    land(age, { ...field, ...FACING_SOUTH }, { ...GONE, energy: true }),
    land(age, { ...field, dead: true }, { ...NORTH, energy: true }),
  ]);
}

function warriorFeet(frame: ImpactFrame): Point {
  const foe = frame.hits[0] ?? hit();
  return (
    frame.casterFeet ?? {
      x: foe.at.x + foe.facing.x * SWING_REACH,
      y: foe.at.y + foe.facing.y * SWING_REACH,
    }
  );
}

describe("Hammer Mastery, the standing blows (#5573)", () => {
  it.each(SIX)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
  });

  it.each(SIX)("%s: the elite is the catalog's, Forceful Blow alone", (id) => {
    expect(getSkill(id)?.elite === true).toBe(id === "warrior.forceful-blow");
  });

  it.each(SIX)(
    "%s: one smash and one print per struck hit, none on a hit that struck nothing",
    (id) => {
      expect(smashes(air(id, land(0.05)))).toHaveLength(1);
      expect(prints(air(id, land(0.05)))).toHaveLength(1);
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
      expect(painted(id, land(0.05, { ...ALL, damage: 0 }))).toEqual([]);
    },
  );

  it.each(SIX)("%s: 7 u, print 1, stamp 1; the hairline on Forceful Blow only", (id) => {
    const drawn = air(id, land(0.05));
    expect(capWidth(drawn)).toBeCloseTo(SMASH_WIDE, 5);
    expect(printAcross(drawn)).toBeCloseTo(2 * PRINT_HALF, 5);
    expect(coloured(drawn, ELITE_GOLD).length > 0).toBe(id === "warrior.forceful-blow");
    for (const age of [0.05, 0.3]) {
      expect(ground(id, land(age, ALL))).toEqual(weight(land(age, ALL)));
    }
  });

  it.each(SIX)("%s: nothing changes with the damage", (id) => {
    expect(painted(id, land(0.05, { ...ALL, damage: 40 }))).toEqual(painted(id, land(0.05, ALL)));
  });

  it("Mighty Blow and Mokele Smash paint as Hammer Bash, on every field", () => {
    for (const field of [{}, ALL, { tall: LYING }]) {
      const frame = land(0.05, field, { energy: true });
      const bash = painted("warrior.hammer-bash", frame);
      expect(painted("warrior.mighty-blow", frame)).toEqual(bash);
      expect(painted("warrior.mokele-smash", frame)).toEqual(bash);
    }
  });

  it.each(SIX)("%s: the crit mark once per critted struck hit", (id) => {
    expect(coloured(air(id, land(0.05)), CRIT_FLASH)).toEqual([]);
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
    expect(coloured(air(id, two), CRIT_FLASH).length).toBeGreaterThan(0);
    const one = coloured(air(id, land(0.05, { critical: true })), CRIT_FLASH).length;
    expect(coloured(air(id, two), CRIT_FLASH)).toHaveLength(2 * one);
  });

  it.each(SIX)("%s: the wound at the print only with a Deep Wound, on Fierce Blow only", (id) => {
    const wounds = id === "warrior.fierce-blow";
    expect(coloured(air(id, land(0.05)), WOUND)).toEqual([]);
    expect(coloured(air(id, land(0.05, { applied: ["weakness"] })), WOUND)).toEqual([]);
    const drawn = air(id, land(0.05, { applied: ["deep-wound"] }));
    const cut = coloured(drawn, WOUND);
    expect(cut).toHaveLength(wounds ? 1 : 0);
    if (wounds) {
      const slab = prints(drawn)[0];
      const [top, mid, bottom] = cut[0]?.points ?? [];
      if (slab === undefined || top === undefined || mid === undefined || bottom === undefined) {
        throw new Error("no wound");
      }
      // Centred on the print, bowed along the blow: from the west, eastward.
      expect(apart(centre([top, bottom]), centre(slab.points))).toBeLessThan(1);
      expect(mid.x).toBeGreaterThan(centre([top, bottom]).x);
    }
  });

  it.each(SIX)("%s: the dulling only with Weakness, on Staggering and Forceful Blow only", (id) => {
    const dulls = DULLS.includes(id);
    expect(flakes(air(id, land(0.05, { applied: ["weakness"] })))).toHaveLength(dulls ? 3 : 0);
    expect(flakes(air(id, land(0.05, { applied: ["deep-wound"] })))).toEqual([]);
    expect(flakes(air(id, land(0.05)))).toEqual([]);
  });

  it.each(SIX)("%s: the breaker only with a stance removed, on Forceful Blow only", (id) => {
    const breaks = id === "warrior.forceful-blow";
    expect(pieces(air(id, land(0.05, { removedIds: [STANCE] })))).toHaveLength(breaks ? 3 : 0);
    expect(pieces(air(id, land(0.05, { removedIds: [NOT_STANCE] })))).toEqual([]);
    expect(pieces(air(id, land(0.05)))).toEqual([]);
  });

  it("Forceful Blow: the breaker's pieces at the band's radius, on the smash's far side", () => {
    const drawn = air("warrior.forceful-blow", land(0.2, { removedIds: [STANCE] }));
    const foe = hit(FOE);
    for (const piece of pieces(drawn)) {
      // From the west: thrown east of the foe's feet.
      expect(centre(piece.points).x).toBeGreaterThan(foe.at.x);
    }
    const [first] = pieces(drawn);
    const [a, , , , , , b] = first?.points ?? [];
    if (a === undefined || b === undefined) {
      throw new Error("no piece");
    }
    // Each piece is an arc of the band's circle: its chord fits that radius.
    const radius = 14 + STANCE_BAND_OFFSET;
    expect(apart(a, b)).toBeCloseTo(2 * radius * Math.sin(0.36 / 2), 5);
  });

  it("Forceful Blow aimed up the screen: the pieces skid sideways, rising at most the cap", () => {
    for (const frame of [
      land(0.2, { removedIds: [STANCE] }, SOUTH),
      land(0.2, { removedIds: [STANCE], ...FACING_SOUTH }, GONE),
    ]) {
      const foe = frame.hits[0] ?? hit();
      // The middle piece is thrown along the throw itself: its arc's centre, off the feet.
      const middle = pieces(air("warrior.forceful-blow", frame))[1];
      const [a, b, c] = [0, 3, 6].map((index) => middle?.points[index]);
      if (a === undefined || b === undefined || c === undefined) {
        throw new Error("no middle piece");
      }
      const off = circumcentre(a, b, c);
      const out = { x: off.x - foe.at.x, y: off.y - foe.at.y };
      expect(-out.y / Math.hypot(out.x, out.y)).toBeCloseTo(THROW_RISE, 5);
    }
  });

  it.each(SIX)("%s: the glint only with the frame's energy, on Auspicious Blow only", (id) => {
    const glints = id === "warrior.auspicious-blow";
    expect(coloured(air(id, land(0.15)), ENERGY)).toEqual([]);
    const shown = coloured(air(id, land(0.15, {}, { energy: true })), ENERGY);
    expect(shown.length > 0).toBe(glints);
    if (glints) {
      // Clear of every band, the star sits on the Warrior's hand, as A's.
      expect(apart(centre(shown[0]?.points ?? []), WARRIOR.caster)).toBeLessThan(0.01);
    }
    expect(coloured(air(id, land(0.15, FACING_NORTH, { ...GONE, energy: true })), ENERGY)).toEqual(
      [],
    );
  });

  it.each(SIX)("%s: every painted point lies inside its bounds, Warrior lost or not", (id) => {
    const art = impactOf(id);
    for (const frame of [0.01, 0.05, 0.15, 0.25].flatMap(hardFrames)) {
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
    for (const frame of [0.01, 0.05, 0.1, 0.15, 0.2, 0.3, 0.5].flatMap(hardFrames)) {
      const foe = frame.hits[0] ?? hit();
      const top = foe.at.y - foe.tall - 8;
      const feet = warriorFeet(frame);
      const own = feet.y - CASTER_TALL - 8;
      const ownHolds = !overBand(chestAt(foe.at, foe.tall), { at: feet, tall: CASTER_TALL });
      // The glint is on the Warrior's own hand and chest: with the Warrior due
      // north, its body is over the foe's line already, and the glint with it.
      const foeHolds = (mark: Mark): boolean =>
        mark.colour !== ENERGY || !overBand(chestAt(feet, CASTER_TALL), foe);
      for (const mark of painted(id, frame)) {
        for (const point of mark.points) {
          const where = `${id} at ${JSON.stringify(point)}`;
          if (foeHolds(mark) && Math.abs(point.x - foe.at.x) <= 14 + 8) {
            expect(point.y, `${where}, over the foe`).toBeGreaterThanOrEqual(top);
          }
          if (ownHolds && Math.abs(point.x - feet.x) <= 14 + 8) {
            expect(point.y, `${where}, over the Warrior`).toBeGreaterThanOrEqual(own);
          }
        }
      }
    }
  });

  it.each(SIX)("%s: stills under reduced motion", (id) => {
    const still = (age: number) => land(age, ALL, { reducedMotion: true, energy: true });
    const early = air(id, still(0.01));
    expect(early.length).toBeGreaterThan(0);
    expect(early.every((mark) => mark.alpha > 0)).toBe(true);
    expect(air(id, still(0.1))).toEqual(early);
    expect(air(id, still(0.3))).toEqual([]);
  });

  it.each(SIX)("%s: gone by the blow's end, the glint a frame after", (id) => {
    expect(smashes(air(id, land(BLOW_SECONDS + 0.01, ALL, { energy: true })))).toEqual([]);
    expect(air(id, land(BLOW_SECONDS + 0.1, ALL, { energy: true }))).toEqual([]);
  });
});
