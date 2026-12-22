import { beforeEach, describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { DROP_COLOUR } from "./body-conditions.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
} from "./skill-signatures.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import { OVER_HEAD } from "./steel-arrows.js";
import { DUST, DUST_DARK, forgetSides, LICK, LICK_CORE, TAWNY } from "./steel-pounces.js";
import { ELITE_GOLD, IRON, SPARK } from "./steel-vocab.js";

const POUNCE = "ranger.pounce";
const BESTIAL = "ranger.bestial-pounce";
const SAVAGE = "ranger.savage-pounce";
const PREDATORS = "ranger.predators-pounce";
const FERAL = "ranger.feral-lunge";
const DISRUPTING = "ranger.disrupting-lunge";
const ENRAGED = "ranger.enraged-lunge";
const SEVEN = [POUNCE, BESTIAL, SAVAGE, PREDATORS, FERAL, DISRUPTING, ENRAGED] as const;
const KNOCKDOWNS = [POUNCE, BESTIAL, SAVAGE] as const;
const POUNCES = [...KNOCKDOWNS, PREDATORS] as const;
const LUNGES = [FERAL, DISRUPTING, ENRAGED] as const;

/** The foe's feet, its radius, and the pet's feet west and east of it, px. */
const FOE = { x: 300, y: 300 };
const R = ACTOR_RADIUS;
const WEST = { x: 262, y: 296 };
const EAST = { x: 338, y: 296 };
/** The attack star's gold, which no board M mark wears. */
const STAR_GOLD = 0xffd23d;
/** Board I's drop, the bleeding cue's red. */
const BLOOD = DROP_COLOUR;
/** The cast shadow's black. */
const SHADOW = 0x000000;

/** A seed per strike, so the side one test reads never steers the next. */
let seed = 100;

beforeEach(() => {
  forgetSides();
  seed += 1;
});

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

/** A landing on the foe at `age`, the pet at `casterFeet`. */
function landing(
  age: number,
  foe: Partial<ImpactHit> = {},
  at: Partial<ImpactFrame> = {},
): ImpactFrame {
  return strike(age, {
    at: FOE,
    radius: R,
    caster: { x: WEST.x, y: WEST.y - 21 },
    casterFeet: WEST,
    hits: [hit({ at: FOE, ...foe })],
    seed,
    ...at,
  });
}

function ground(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter) => impactOf(id).paintGround(painter, frame));
}

function air(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter) => impactOf(id).paintAir(painter, frame));
}

function both(id: string, frame: ImpactFrame): Mark[] {
  return [...ground(id, frame), ...air(id, frame)];
}

function points(painted: readonly Mark[]): Point[] {
  return painted.flatMap((mark) => mark.points);
}

function colours(painted: readonly Mark[]): number[] {
  return painted.map((mark) => mark.colour);
}

/** The pet's own hit a Predator's Pounce healed. */
function pet(at: Partial<ImpactHit> = {}): ImpactHit {
  return hit({ at: WEST, tall: 18, damage: 0, healed: 1, healedFor: 12, ...at });
}

/** `painted` mirrored about the foe's feet. */
function mirrored(painted: readonly Mark[]): Point[] {
  return points(painted).map((p) => ({ x: 2 * FOE.x - p.x, y: p.y }));
}

function round(all: readonly Point[]): string[] {
  return all.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).sort();
}

describe("the pounces' hooks (#5642)", () => {
  it.each(SEVEN)("%s has an impact and no other hook, nor caster bounds", (id) => {
    const signature = signatureOf(id);
    expect(signature?.impact).toBeDefined();
    for (const hook of [
      "cast",
      "spiritBody",
      "onBody",
      "groundAura",
      "groundPulse",
      "projectile",
    ]) {
      expect(signature !== undefined && hook in signature).toBe(false);
    }
    expect("casterBounds" in impactOf(id)).toBe(false);
  });

  it("gives Predator's Pounce alone hit bounds, for the lick over the pet", () => {
    for (const id of SEVEN) {
      expect("hitBounds" in impactOf(id), id).toBe(id === PREDATORS);
    }
  });
});

describe("the spring (#5642)", () => {
  it.each(SEVEN)(
    "%s draws nothing without a hit with damage: a miss, a block, a missed cut",
    (id) => {
      const misses: Partial<ImpactHit>[] = [
        { damage: 0 },
        { damage: 0, blocked: true },
        { damage: 0, interrupted: false, applied: ["bleeding"], knocked: true },
      ];
      for (const foe of misses) {
        for (const age of [0.02, 0.1, 0.2, 0.3]) {
          expect(both(id, landing(age, foe, { hits: [hit({ at: FOE, ...foe }), pet()] }))).toEqual(
            [],
          );
        }
      }
    },
  );

  it.each(SEVEN)("%s draws the tawny spring on a hit with damage, gone after its life", (id) => {
    const art = impactOf(id);
    const shown = air(id, landing(0.1));
    expect(colours(shown)).toContain(TAWNY);
    const life = art.life(landing(0));
    expect(both(id, landing(life + 0.01))).toEqual([]);
  });

  it.each(POUNCES)("%s lays dust under the near feet; no lunge does", (id) => {
    expect(colours(ground(id, landing(0.18)))).toEqual(expect.arrayContaining([DUST, DUST_DARK]));
    for (const lunge of LUNGES) {
      expect(ground(lunge, landing(0.18, { knocked: true }))).toEqual([]);
    }
  });

  it("arches the pounce high over the foe and drives the lunge low and flat", () => {
    const top = (id: string): number => Math.min(...points(air(id, landing(0.15))).map((p) => p.y));
    expect(FOE.y - top(POUNCE)).toBeGreaterThan(12);
    expect(FOE.y - top(FERAL)).toBeLessThan(6);
  });

  it.each(SEVEN)("%s mirrors a pet east of the foe against a pet west, its shadow aside", (id) => {
    // The lunge's shadow falls south-east whichever side the pet is on.
    const lit = (painted: Mark[]): Mark[] => painted.filter((mark) => mark.colour !== SHADOW);
    const west = lit(both(id, landing(0.2, {}, { casterFeet: WEST })));
    forgetSides();
    const east = lit(both(id, landing(0.2, {}, { casterFeet: EAST })));
    expect(round(points(east))).toEqual(round(mirrored(west)));
  });

  it.each(SEVEN)("%s draws west for a pet gone or straight north of the foe", (id) => {
    const west = round(points(both(id, landing(0.2, {}, { casterFeet: WEST }))));
    forgetSides();
    expect(
      round(points(both(id, landing(0.2, {}, { casterFeet: undefined, caster: undefined })))),
    ).toEqual(west);
    forgetSides();
    expect(round(points(both(id, landing(0.2, {}, { casterFeet: { x: FOE.x, y: 250 } }))))).toEqual(
      west,
    );
  });

  it.each(SEVEN)(
    "%s reads its side once: a pet walking round after the first frame flips nothing",
    (id) => {
      const first = landing(0.02, {}, { casterFeet: WEST });
      both(id, first);
      const later = round(points(both(id, landing(0.2, {}, { casterFeet: EAST }))));
      forgetSides();
      expect(later).toEqual(round(points(both(id, landing(0.2, {}, { casterFeet: WEST })))));
    },
  );

  it.each(SEVEN)("%s keys on no amount: any damage, any heal, the same strokes", (id) => {
    const of = (damage: number, healedFor: number): Mark[] =>
      both(id, landing(0.15, { damage }, { hits: [hit({ at: FOE, damage }), pet({ healedFor })] }));
    expect(of(1, 5)).toEqual(of(3, 41));
  });

  it("rims Enraged Lunge alone in elite gold, a third broader; none wears the star's gold", () => {
    for (const id of SEVEN) {
      const shown = colours(both(id, landing(0.15, everything(), withPet())));
      expect(shown.includes(ELITE_GOLD), id).toBe(id === ENRAGED);
      expect(shown, id).not.toContain(STAR_GOLD);
    }
    const breadth = (id: string): number => {
      const ys = points(air(id, landing(0.15)).filter((m) => m.colour === TAWNY)).map((p) => p.y);
      return Math.max(...ys) - Math.min(...ys);
    };
    expect(breadth(ENRAGED)).toBeGreaterThan(breadth(DISRUPTING) * 1.2);
  });
});

/** Every field a rider keys on, set at once. */
function everything(): Partial<ImpactHit> {
  return { knocked: true, interrupted: true, applied: ["bleeding"] };
}

function withPet(): Partial<ImpactFrame> {
  return { hits: [hit({ at: FOE, ...everything() }), pet()] };
}

describe("the riders (#5642)", () => {
  it("widens the knock ring on `knocked`, and only on the three knockdown pounces", () => {
    const ringOf = (id: string, knocked: boolean): number =>
      ground(id, landing(0.3, { knocked })).filter((m) => m.name === "strokePoints").length;
    for (const id of SEVEN) {
      expect(ringOf(id, false), id).toBe(0);
      expect(ringOf(id, true) > 0, id).toBe((KNOCKDOWNS as readonly string[]).includes(id));
    }
  });

  it("bleeds on `applied` bleeding, and only on Feral Lunge", () => {
    for (const id of SEVEN) {
      expect(colours(air(id, landing(0.1))), id).not.toContain(BLOOD);
      expect(colours(air(id, landing(0.1, { applied: ["bleeding"] }))).includes(BLOOD), id).toBe(
        id === FERAL,
      );
    }
  });

  it("sparks on `interrupted`, and only on Disrupting Lunge, with no shaft", () => {
    for (const id of SEVEN) {
      expect(colours(air(id, landing(0.1))), id).not.toContain(SPARK);
      expect(colours(air(id, landing(0.1, { interrupted: true }))).includes(SPARK), id).toBe(
        id === DISRUPTING,
      );
    }
    const pinned = air(DISRUPTING, landing(0.1, { interrupted: true }));
    const plain = air(DISRUPTING, landing(0.1));
    // Only the spark, its iron star and two iron ticks join the drive: no shaft's long line.
    const added = pinned.slice(plain.length);
    expect(added.filter((m) => m.name === "lineBetween")).toHaveLength(4);
    expect(colours(added)).toEqual(expect.arrayContaining([SPARK, IRON]));
    // The spark sits on the near side, toward the pet.
    const spark = points(added.filter((m) => m.colour === SPARK));
    expect(Math.min(...spark.map((p) => p.x))).toBeLessThan(FOE.x - R + 4);
  });

  it("licks over the pet's back on its own healed hit, on Predator's Pounce alone", () => {
    for (const id of SEVEN) {
      expect(colours(air(id, landing(0.1, {}, withPet()))).includes(LICK), id).toBe(
        id === PREDATORS,
      );
    }
    const licked = air(PREDATORS, landing(0.2, {}, withPet())).filter(
      (m) => m.colour === LICK || m.colour === LICK_CORE,
    );
    for (const p of points(licked)) {
      expect(Math.abs(p.x - WEST.x)).toBeLessThan(10);
      expect(WEST.y - p.y).toBeLessThanOrEqual(16.5);
    }
  });

  it("licks toward the pet's head", () => {
    const tip = (fx: number): number => {
      const frame = landing(
        0.2,
        {},
        { hits: [hit({ at: FOE }), pet({ facing: { x: fx, y: 0 } })] },
      );
      const lick = points(air(PREDATORS, frame).filter((m) => m.colour === LICK));
      const top = lick.reduce((a, b) => (b.y < a.y ? b : a));
      return top.x - WEST.x;
    };
    expect(tip(1)).toBeGreaterThan(0);
    expect(tip(-1)).toBeLessThan(0);
  });

  it("does not lick a pet at full Health, which makes no hit, nor a hit that took damage", () => {
    const pounceAlone = air(PREDATORS, landing(0.1));
    expect(colours(pounceAlone)).not.toContain(LICK);
    const hurt = landing(0.1, {}, { hits: [hit({ at: FOE }), pet({ damage: 1 })] });
    expect(colours(air(PREDATORS, hurt))).not.toContain(LICK);
    // The foe's own heal is not the pet's.
    expect(colours(air(PREDATORS, landing(0.1, { healed: 1 })))).not.toContain(LICK);
  });
});

describe("the reach (#5642)", () => {
  const ages = [0.02, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45];
  const pets = [WEST, EAST, { x: FOE.x, y: 250 }, undefined];

  it.each(SEVEN)(
    "%s stays inside r+8 of the foe and under its bar line, standing or fallen",
    (id) => {
      const past: string[] = [];
      for (const tall of [R, 28]) {
        for (const casterFeet of pets) {
          for (const age of ages) {
            for (const reducedMotion of [false, true]) {
              forgetSides();
              const frame = landing(
                age,
                { tall, ...everything() },
                { casterFeet, reducedMotion, hits: [hit({ at: FOE, tall, ...everything() })] },
              );
              const box = impactOf(id).bounds(FOE.x, FOE.y, R);
              const bar = FOE.y - tall - OVER_HEAD;
              const where = `tall ${String(tall)} at ${String(age)} s, still ${String(reducedMotion)}`;
              for (const p of points(ground(id, frame))) {
                if (Math.hypot(p.x - FOE.x, p.y - FOE.y) > R + 8) {
                  past.push(`ground ${where}`);
                }
              }
              for (const p of points(both(id, frame))) {
                if (Math.abs(p.x - FOE.x) > R + 8 || p.y - FOE.y > R + 8) {
                  past.push(`r+8 ${where}`);
                }
                if (p.y < bar) {
                  past.push(`bar line ${where}`);
                }
                if (p.x < box.left || p.x > box.right || p.y < box.top || p.y > box.bottom) {
                  past.push(`bounds ${where}`);
                }
              }
            }
          }
        }
      }
      expect([...new Set(past)]).toEqual([]);
    },
  );

  it.each(POUNCES)("%s keeps its whole arch, the head's dot too, within r+8 of the feet", (id) => {
    for (const age of ages) {
      forgetSides();
      const arch = air(id, landing(age));
      for (const p of points(arch)) {
        expect(Math.hypot(p.x - FOE.x, p.y - FOE.y)).toBeLessThanOrEqual(R + 8);
      }
    }
  });

  it("keeps the lick under the pet's own bar line and inside its hit bounds", () => {
    const art = impactOf(PREDATORS);
    for (const tall of [10, 18]) {
      for (const age of ages) {
        const frame = landing(age, {}, { hits: [hit({ at: FOE }), pet({ tall })] });
        const lick = air(PREDATORS, frame).filter(
          (m) => m.colour === LICK || m.colour === LICK_CORE,
        );
        for (const p of points(lick)) {
          expect(p.y).toBeGreaterThanOrEqual(WEST.y - tall - OVER_HEAD);
          const box = art.hitBounds?.(WEST);
          expect(box).toBeDefined();
          if (box !== undefined) {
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

describe("the pounces under reduced motion (#5642)", () => {
  it.each(SEVEN)("%s holds one frame: the same at any age of its still", (id) => {
    const still = (age: number): Mark[] =>
      both(id, landing(age, everything(), { ...withPet(), reducedMotion: true }));
    expect(still(0.02)).toEqual(still(0.12));
    expect(ground(id, landing(0.2, everything(), { ...withPet(), reducedMotion: true }))).toEqual(
      ground(id, landing(0.45, everything(), { ...withPet(), reducedMotion: true })),
    );
  });

  it("holds the pounce whole with its dust open, and the ring open", () => {
    const frame = landing(0.05, { knocked: true }, { reducedMotion: true });
    const moving = landing(0.24, { knocked: true });
    const tawny = (f: ImpactFrame): Point[] =>
      points(air(POUNCE, f).filter((m) => m.colour === TAWNY));
    expect(round(tawny(frame))).toEqual(round(tawny(moving)));
    expect(colours(ground(POUNCE, frame))).toEqual(expect.arrayContaining([DUST, DUST_DARK]));
    expect(ground(POUNCE, frame).filter((m) => m.name === "strokePoints").length).toBeGreaterThan(
      0,
    );
  });

  it("holds the drive with its point in and its ticks, the spark beside it", () => {
    const frame = landing(0.05, { interrupted: true }, { reducedMotion: true });
    const shown = air(DISRUPTING, frame);
    expect(colours(shown)).toEqual(expect.arrayContaining([TAWNY, SPARK]));
    // Three ticks, two strokes each, and the pin's two ticks, two strokes each.
    expect(shown.filter((m) => m.name === "lineBetween").length).toBeGreaterThanOrEqual(10);
  });
});
