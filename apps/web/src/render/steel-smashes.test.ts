import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { DUST_COLOUR, FLAKE_COLOUR, SPARK_COLOUR } from "./body-conditions.js";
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
import { PRINT_HALF, SMASH_WIDE } from "./steel-hammers.js";
import { DUST_SHADE } from "./steel-smashes.js";
import { THROW_RISE } from "./steel-sweeps.js";
import {
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  overBand,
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

const FIVE = [
  "warrior.crushing-blow",
  "warrior.overbearing-smash",
  "warrior.belly-smash",
  "warrior.pulverizing-smash",
  "warrior.renewing-smash",
] as const;
const WOUNDS: readonly string[] = ["warrior.crushing-blow", "warrior.pulverizing-smash"];
/** Every payoff the five key on, at once, on a critted foe. */
const FALLEN: Partial<ImpactHit> = {
  critical: true,
  applied: ["weakness", "deep-wound", "dazed"],
};
/** A neighbour the splash Blinded: no damage, no fall, not the target. */
function blind(x: number, y: number, applied: readonly string[] = ["blind"]): ImpactHit {
  return hit({ at: { x, y }, damage: 0, applied });
}
// Fresh hits each time: the dust settles its bow per hit, as for one strike.
const BESIDE = {
  get east() {
    return blind(340, 300);
  },
  get west() {
    return blind(260, 300);
  },
  get north() {
    return blind(300, 260);
  },
  get south() {
    return blind(300, 340);
  },
};

/** A Belly Smash on the lying target with `neighbours` beside it. */
function belly(
  age: number,
  neighbours: readonly ImpactHit[],
  frame: Partial<ImpactFrame> = {},
  at: Partial<ImpactHit> = {},
): ImpactFrame {
  return strike(age, {
    radius: 14,
    ...WARRIOR,
    hits: [hit({ ...FOE, tall: LYING, ...at }), ...neighbours],
    ...frame,
  });
}

/** Every Warrior placing, target and neighbour the clamps are held to. */
function fallenFrames(age: number): ImpactFrame[] {
  const placings = [
    { warrior: WARRIOR, beside: [BESIDE.east, BESIDE.north, BESIDE.south] },
    { warrior: EAST, beside: [BESIDE.west, BESIDE.north, BESIDE.south] },
    { warrior: NORTH, beside: [BESIDE.east, BESIDE.west, BESIDE.south] },
    { warrior: SOUTH, beside: [BESIDE.east, BESIDE.west, BESIDE.north] },
  ];
  return [{}, FALLEN, { tall: LYING }, { ...FALLEN, tall: LYING }].flatMap((field) => [
    ...placings.flatMap(({ warrior, beside }) => [
      land(age, field, { ...warrior, energy: true }),
      belly(age, beside, { ...warrior, energy: true }, field),
      ...beside.map((one) => belly(age, [one], { ...warrior, energy: true }, field)),
    ]),
    land(age, { ...field, ...FACING_NORTH }, { ...GONE, energy: true }),
    land(age, { ...field, ...FACING_SOUTH }, { ...GONE, energy: true }),
    belly(age, [BESIDE.north, BESIDE.east], GONE, { ...field, ...FACING_SOUTH }),
    land(age, { ...field, dead: true }, { ...NORTH, energy: true }),
  ]);
}

/** The dust's tan puffs. */
function puffs(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === DUST_COLOUR);
}

/** The ringing's sparks, and their lit tails. */
function sparks(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === SPARK_COLOUR);
}

function tails(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "strokePoints" && mark.colour === SPARK_COLOUR);
}

function extent(points: readonly Point[]): { across: number; up: number } {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    across: Math.max(...xs) - Math.min(...xs),
    up: Math.max(...ys) - Math.min(...ys),
  };
}

describe("Hammer Mastery, the smashes on the fallen (#5574)", () => {
  it.each(FIVE)("%s: an attack with an impact and nothing else, with casterBounds", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    expect(signature?.impact?.emptyTarget).toBeUndefined();
    expect(getSkill(id)?.elite === true).toBe(false);
  });

  it.each(FIVE)(
    "%s: Hammer Bash's smash on a standing and a lying foe alike, no lying branch",
    (id) => {
      for (const tall of [28, LYING]) {
        for (const frame of [land(0.05, { tall }), land(0.05, { tall, critical: true }, SOUTH)]) {
          expect(painted(id, frame)).toEqual(painted("warrior.hammer-bash", frame));
        }
      }
    },
  );

  it.each(FIVE)(
    "%s: one smash and one print per struck hit, 7 u, print 1, stamp 1, no hairline",
    (id) => {
      const drawn = air(id, land(0.05, { tall: LYING }));
      expect(smashes(drawn)).toHaveLength(1);
      expect(prints(drawn)).toHaveLength(1);
      expect(capWidth(drawn)).toBeCloseTo(SMASH_WIDE, 5);
      expect(printAcross(drawn)).toBeCloseTo(2 * PRINT_HALF, 5);
      expect(coloured(drawn, ELITE_GOLD)).toEqual([]);
      for (const age of [0.05, 0.3]) {
        const frame = land(age, { ...FALLEN, tall: LYING });
        expect(ground(id, frame)).toEqual(weight(frame));
      }
    },
  );

  it.each(FIVE)("%s: no smash, print or weight on a Belly Smash neighbour", (id) => {
    const frame = belly(0.05, [BESIDE.east, BESIDE.north]);
    expect(smashes(air(id, frame))).toHaveLength(1);
    expect(prints(air(id, frame))).toHaveLength(1);
    const weights = ground(id, frame).filter((mark) => mark.colour !== DUST_COLOUR);
    expect(weights.filter((mark) => mark.colour !== DUST_SHADE)).toEqual(weight(frame));
  });

  it.each(FIVE)("%s: nothing changes with the damage", (id) => {
    expect(painted(id, land(0.05, { ...FALLEN, damage: 40 }))).toEqual(
      painted(id, land(0.05, FALLEN)),
    );
  });

  it.each(FIVE)("%s: the crit mark once per critted struck hit", (id) => {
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
    const one = coloured(air(id, land(0.05, { critical: true })), CRIT_FLASH).length;
    expect(one).toBeGreaterThan(0);
    expect(coloured(air(id, two), CRIT_FLASH)).toHaveLength(2 * one);
  });

  it.each(FIVE)(
    "%s: the wound at the print only with a Deep Wound, on Crushing and Pulverizing",
    (id) => {
      expect(coloured(air(id, land(0.05)), WOUND)).toEqual([]);
      expect(coloured(air(id, land(0.05, { applied: ["weakness", "dazed"] })), WOUND)).toEqual([]);
      const drawn = air(id, land(0.05, { applied: ["deep-wound"], tall: LYING }));
      expect(coloured(drawn, WOUND)).toHaveLength(WOUNDS.includes(id) ? 1 : 0);
      if (WOUNDS.includes(id)) {
        expect(coloured(drawn, WOUND)).toEqual(
          coloured(
            air("warrior.fierce-blow", land(0.05, { applied: ["deep-wound"], tall: LYING })),
            WOUND,
          ),
        );
      }
    },
  );

  it.each(FIVE)("%s: the dulling only with Weakness, on Pulverizing Smash only", (id) => {
    const dulls = id === "warrior.pulverizing-smash";
    expect(flakes(air(id, land(0.05, { applied: ["weakness"] })))).toHaveLength(dulls ? 3 : 0);
    expect(flakes(air(id, land(0.05, { applied: ["deep-wound", "dazed"] })))).toEqual([]);
  });

  it("Pulverizing Smash critted with both payoffs: the gash, the flakes and the mark each once", () => {
    const drawn = air("warrior.pulverizing-smash", land(0.05, { ...FALLEN, tall: LYING }));
    expect(coloured(drawn, WOUND)).toHaveLength(1);
    expect(flakes(drawn)).toHaveLength(3);
    expect(coloured(drawn, CRIT_FLASH).length).toBeGreaterThan(0);
  });

  it.each(FIVE)("%s: the glint only with the frame's energy, on Renewing Smash only", (id) => {
    const glints = id === "warrior.renewing-smash";
    expect(coloured(air(id, land(0.15)), ENERGY)).toEqual([]);
    const frame = land(0.15, { tall: LYING }, { energy: true });
    expect(coloured(air(id, frame), ENERGY).length > 0).toBe(glints);
    if (glints) {
      expect(coloured(air(id, frame), ENERGY)).toEqual(
        coloured(air("warrior.auspicious-blow", frame), ENERGY),
      );
    }
    expect(coloured(air(id, land(0.15, FACING_NORTH, { ...GONE, energy: true })), ENERGY)).toEqual(
      [],
    );
  });

  it.each(FIVE)("%s: the ringing only with Dazed, on Overbearing Smash only", (id) => {
    const rings = id === "warrior.overbearing-smash";
    expect(sparks(air(id, land(0.05, { applied: ["deep-wound", "weakness"] })))).toEqual([]);
    expect(sparks(air(id, land(0.05, { applied: ["dazed"] })))).toHaveLength(rings ? 3 : 0);
    expect(tails(air(id, land(0.05, { applied: ["dazed"] })))).toHaveLength(rings ? 3 : 0);
  });

  it("Overbearing Smash: three sparks thrown past the print along the blow, each smaller and fainter", () => {
    const drawn = air("warrior.overbearing-smash", land(0.2, { applied: ["dazed"], tall: LYING }));
    const print = centre(prints(drawn)[0]?.points ?? []);
    const thrown = sparks(drawn);
    const out = thrown.map((spark) => centre(spark.points).x - print.x);
    // From the west: thrown east, each farther out.
    expect(out[0]).toBeGreaterThan(0);
    expect(out[1]).toBeGreaterThan(out[0] ?? 0);
    expect(out[2]).toBeGreaterThan(out[1] ?? 0);
    const sizes = thrown.map((spark) => extent(spark.points).up);
    expect(sizes[1]).toBeLessThan(sizes[0] ?? 0);
    expect(sizes[2]).toBeLessThan(sizes[1] ?? 0);
    const alphas = thrown.map((spark) => spark.alpha);
    expect(alphas[1]).toBeLessThan(alphas[0] ?? 0);
    expect(alphas[2]).toBeLessThan(alphas[1] ?? 0);
  });

  it("Overbearing Smash: each spark a sliver, never the Dazed cue's four-point star", () => {
    for (const spark of sparks(
      air("warrior.overbearing-smash", land(0.2, { applied: ["dazed"], tall: LYING })),
    )) {
      const [tip, left, back, right] = spark.points;
      if (tip === undefined || left === undefined || back === undefined || right === undefined) {
        throw new Error("no sliver");
      }
      expect(spark.points).toHaveLength(4);
      expect(apart(tip, back)).toBeGreaterThan(3 * apart(left, right));
    }
  });

  it("Overbearing Smash aimed up the screen: the sparks skid sideways, rising at most the cap", () => {
    for (const frame of [
      land(0.2, { applied: ["dazed"] }, SOUTH),
      land(0.2, { applied: ["dazed"], tall: LYING }, SOUTH),
      land(0.2, { applied: ["dazed"], ...FACING_SOUTH }, GONE),
    ]) {
      for (const tail of tails(air("warrior.overbearing-smash", frame))) {
        const [from, to] = tail.points;
        if (from === undefined || to === undefined) {
          throw new Error("no tail");
        }
        expect(-(to.y - from.y) / apart(from, to)).toBeLessThanOrEqual(THROW_RISE + 1e-9);
      }
    }
  });

  it("Belly Smash: one chain of four puffs to each blinded neighbour, on the floor only", () => {
    const id = "warrior.belly-smash";
    expect(puffs(ground(id, belly(0.2, [])))).toEqual([]);
    expect(puffs(ground(id, belly(0.2, [BESIDE.east])))).toHaveLength(4);
    expect(puffs(ground(id, belly(0.2, [BESIDE.east, BESIDE.north])))).toHaveLength(8);
    // An immune neighbour has no Blind: no chain to it.
    expect(
      puffs(
        ground(id, belly(0.2, [BESIDE.east, blind(300, 260, []), blind(300, 340, ["weakness"])])),
      ),
    ).toHaveLength(4);
    expect(coloured(ground(id, belly(0.2, [BESIDE.east])), DUST_SHADE)).toHaveLength(4);
    expect(coloured(air(id, belly(0.2, [BESIDE.east])), DUST_COLOUR)).toEqual([]);
    // No target named: no dust.
    const untargeted = belly(0.2, [BESIDE.east], {}, { targeted: false });
    expect(puffs(ground(id, untargeted))).toEqual([]);
    for (const other of FIVE.filter((each) => each !== id)) {
      expect(puffs(ground(other, belly(0.2, [BESIDE.east])))).toEqual([]);
    }
  });

  it("Belly Smash: the puffs grow and thin toward the neighbour, flat on the floor", () => {
    const chain = puffs(ground("warrior.belly-smash", belly(0.2, [BESIDE.east])));
    const at = chain.map((puff) => centre(puff.points));
    const size = chain.map((puff) => extent(puff.points));
    for (let index = 1; index < chain.length; index += 1) {
      expect(at[index]?.x).toBeGreaterThan(at[index - 1]?.x ?? 0);
      expect(size[index]?.across).toBeGreaterThan(size[index - 1]?.across ?? 0);
      expect(chain[index]?.alpha).toBeLessThan(chain[index - 1]?.alpha ?? 0);
    }
    // Half a body out from each pair of feet, never higher than a knee.
    expect(at[0]?.x).toBeCloseTo(307, 5);
    expect(at[3]?.x).toBeCloseTo(333, 5);
    for (const each of size) {
      expect(each.up).toBeLessThanOrEqual(CASTER_TALL / 4);
    }
  });

  it("Belly Smash: the dust is sized by nothing but the hits", () => {
    const frame = belly(0.2, [BESIDE.east, BESIDE.south]);
    expect(ground("warrior.belly-smash", { ...frame, radius: 40 })).toEqual(
      ground("warrior.belly-smash", frame),
    );
  });

  it("Belly Smash to a neighbour due north: the chain bows round the target's column", () => {
    const frame = belly(0.2, [BESIDE.north]);
    const chain = puffs(ground("warrior.belly-smash", frame));
    expect(chain).toHaveLength(4);
    const target = frame.hits[0] ?? hit();
    expect(chain.some((puff) => Math.abs(centre(puff.points).x - target.at.x) > 1)).toBe(true);
    for (const point of chain.flatMap((puff) => puff.points)) {
      if (Math.abs(point.x - target.at.x) <= 14 + 8) {
        expect(point.y).toBeGreaterThanOrEqual(target.at.y - target.tall - 8);
      }
    }
  });

  it("Belly Smash in an all-blocked 8v8 clump: the bow is searched on the first frame only", () => {
    // 16 bodies 30 by 20 px apart, 40 tall, 8 of them Blinded: most bows reach a band.
    let reads = 0;
    const counted = (x: number, y: number): Point => ({
      get x() {
        reads += 1;
        return x;
      },
      y,
    });
    const bodies = Array.from({ length: 16 }, (_, index) => {
      const at = counted(255 + 30 * (index % 4), 270 + 20 * Math.floor(index / 4));
      return index === 5
        ? hit({ ...FOE, at, tall: LYING })
        : hit({ at, tall: 40, damage: 0, applied: index % 2 === 0 ? ["blind"] : [] });
    });
    const paint = (age: number): number => {
      reads = 0;
      ground("warrior.belly-smash", strike(age, { radius: 14, ...WARRIOR, hits: bodies }));
      return reads;
    };
    const first = paint(0.05);
    const later = paint(0.3);
    expect(first).toBeGreaterThan(1_000);
    expect(later).toBeLessThan(first / 50);
  });

  it.each(FIVE)("%s: every painted point lies inside its bounds, Warrior lost or not", (id) => {
    const art = impactOf(id);
    for (const frame of [0.01, 0.05, 0.15, 0.25, 0.5].flatMap(fallenFrames)) {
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

  it.each(FIVE)("%s: nothing reaches r+8 over the Warrior, the target or a neighbour", (id) => {
    const over: string[] = [];
    for (const frame of [0.01, 0.05, 0.1, 0.15, 0.2, 0.3, 0.5].flatMap(fallenFrames)) {
      const foe = frame.hits[0] ?? hit();
      const feet = warriorFeet(frame);
      const own = { at: feet, tall: CASTER_TALL };
      // A body over the Warrior's line already, as a foe due south, the
      // Warrior's band cannot hold; and the glint is on the Warrior's own
      // hand, which from due north is over the foe's line already.
      const ownHolds = !overBand(chestAt(foe.at, foe.tall), own);
      // A neighbour the target stands over the line of already, as one due
      // south, holds nothing either: the smash lands on the target there.
      const others = frame.hits.filter(
        (body) => body !== foe && !overBand(chestAt(foe.at, foe.tall), body),
      );
      const bodies = [foe, ...others, ...(ownHolds ? [own] : [])];
      for (const mark of painted(id, frame)) {
        for (const point of mark.points) {
          for (const body of bodies) {
            if (mark.colour === ENERGY && overBand(chestAt(feet, CASTER_TALL), body)) {
              continue;
            }
            if (Math.abs(point.x - body.at.x) <= 14 + 8 && point.y < body.at.y - body.tall - 8) {
              over.push(
                `${JSON.stringify(point)} over ${JSON.stringify(body.at)}, ${String(frame.age)} s`,
              );
            }
          }
        }
      }
    }
    expect(over).toEqual([]);
  });

  it.each(FIVE)("%s: stills under reduced motion", (id) => {
    const still = (age: number) =>
      belly(age, [BESIDE.east, BESIDE.north], { reducedMotion: true, energy: true }, FALLEN);
    const early = painted(id, still(0.01));
    expect(early.length).toBeGreaterThan(0);
    expect(early.every((mark) => mark.alpha > 0)).toBe(true);
    expect(painted(id, still(0.1))).toEqual(early);
    expect(ground(id, still(0.25))).toEqual(ground(id, still(0.01)));
    expect(air(id, still(0.3))).toEqual([]);
  });

  it("Belly Smash: the dust rolls out toward the neighbour, all at once when motion is reduced", () => {
    const id = "warrior.belly-smash";
    expect(puffs(ground(id, belly(0, [BESIDE.east])))).toHaveLength(1);
    expect(puffs(ground(id, belly(0, [BESIDE.east], { reducedMotion: true })))).toHaveLength(4);
    expect(puffs(ground(id, belly(0.6, [BESIDE.east])))).toEqual([]);
  });

  it.each(FIVE)("%s: gone by the blow's end, the glint a frame after", (id) => {
    const frame = (age: number) => land(age, FALLEN, { energy: true });
    expect(smashes(air(id, frame(BLOW_SECONDS + 0.01)))).toEqual([]);
    expect(air(id, frame(BLOW_SECONDS + 0.1))).toEqual([]);
  });
});
