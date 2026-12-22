import { beforeEach, describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { SPARK_COLOUR } from "./body-conditions.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
} from "./skill-signatures.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import { LYING_LIFTS, STACK_STEP } from "./sprite-stack.js";
import { BARB_DUST, OVER_HEAD } from "./steel-arrows.js";
import { SHADOW, TAWNY, TAWNY_DARK, TAWNY_LIT, forgetSides } from "./steel-pounces.js";
import { VENOM } from "./steel-venoms.js";
import { ELITE_GOLD, IRON } from "./steel-vocab.js";

const BRUTAL = "ranger.brutal-strike";
const MAIMING = "ranger.maiming-strike";
const POISONOUS = "ranger.poisonous-bite";
const MAULING = "ranger.bestial-mauling";
const SCAVENGER = "ranger.scavenger-strike";
const FEROCIOUS = "ranger.ferocious-strike";
const MELANDRUS = "ranger.melandrus-assault";
const SEVEN = [BRUTAL, MAIMING, POISONOUS, MAULING, SCAVENGER, FEROCIOUS, MELANDRUS] as const;

/** The foe's feet, its radius, and the pet's feet west and east of it, px. */
const FOE = { x: 300, y: 300 };
const R = ACTOR_RADIUS;
const WEST = { x: 262, y: 296 };
const EAST = { x: 338, y: 296 };
/** A lying figure's `tall`, and a standing one's. */
const LYING = LYING_LIFTS * STACK_STEP * R;
const STANDING = 28;
/** The attack star's gold, which no board N mark wears. */
const STAR_GOLD = 0xffd23d;

/** A seed per strike, so the reads one test makes never steer the next. */
let seed = 500;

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

/** A Melandru's Assault landing whose splash struck a foe at each of `splashed`. */
function splash(
  age: number,
  splashed: readonly Point[],
  at: Partial<ImpactFrame> = {},
): ImpactFrame {
  return landing(
    age,
    {},
    {
      hits: [hit({ at: FOE }), ...splashed.map((p) => hit({ at: p }))],
      ...at,
    },
  );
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

/** The rent itself: its tawny fill. */
function rents(painted: readonly Mark[]): Mark[] {
  return painted.filter((mark) => mark.colour === TAWNY && mark.name === "fillPoints");
}

/** Board B's daze stars: rimmed iron round the cue's yellow. */
function stars(painted: readonly Mark[]): Mark[] {
  return painted.filter((mark) => mark.colour === SPARK_COLOUR || mark.colour === IRON);
}

/**
 * The lit marks: not the shadow, which falls south-east, nor the lit lip,
 * which the north-west light picks, nor board B's daze stars, which rise in
 * their own order, west to east, whichever side the tear is on.
 */
function lit(painted: readonly Mark[]): Mark[] {
  const risen = stars(painted);
  return painted.filter(
    (mark) =>
      mark.colour !== SHADOW &&
      !(mark.colour === TAWNY_LIT && mark.name === "strokePoints") &&
      !risen.includes(mark),
  );
}

function mean(all: readonly Point[]): Point {
  const sum = all.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / all.length, y: sum.y / all.length };
}

/** `painted` mirrored about the foe's feet. */
function mirrored(painted: readonly Mark[]): Point[] {
  return points(painted).map((p) => ({ x: 2 * FOE.x - p.x, y: p.y }));
}

function round(all: readonly Point[]): string[] {
  return all.map((p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`).sort();
}

/** Every field a rider keys on, set at once. */
function everything(): Partial<ImpactHit> {
  return { applied: ["crippled", "poison", "dazed"] };
}

describe("the strikes' hooks (#5656)", () => {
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

  it("gives Melandru's Assault alone hit bounds, for the spread on each splashed foe", () => {
    for (const id of SEVEN) {
      expect("hitBounds" in impactOf(id), id).toBe(id === MELANDRUS);
    }
  });
});

describe("the tear (#5656)", () => {
  it.each(SEVEN)("%s draws nothing without a hit with damage: a miss, a block", (id) => {
    const misses: Partial<ImpactHit>[] = [
      { damage: 0 },
      { damage: 0, blocked: true },
      { damage: 0, ...everything() },
    ];
    for (const foe of misses) {
      for (const age of [0.02, 0.1, 0.2, 0.3]) {
        expect(both(id, landing(age, foe))).toEqual([]);
        expect(
          both(
            id,
            landing(age, foe, { hits: [hit({ at: FOE, ...foe }), hit({ at: EAST, damage: 0 })] }),
          ),
        ).toEqual([]);
      }
    }
  });

  it.each(SEVEN)("%s draws the tawny tear on a hit with damage, gone after its life", (id) => {
    const art = impactOf(id);
    expect(rents(air(id, landing(0.1)))).toHaveLength(1);
    const life = art.life(landing(0));
    expect(both(id, landing(life + 0.01, everything()))).toEqual([]);
  });

  it("opens over 90 ms, holds, closes from 180 ms and is gone at 300 ms; nothing travels", () => {
    const breadth = (age: number): number => {
      forgetSides();
      const xs = points(rents(air(BRUTAL, landing(age)))).map((p) => p.x);
      return xs.length === 0 ? 0 : Math.max(...xs) - Math.min(...xs);
    };
    expect(breadth(0.03)).toBeLessThan(breadth(0.09));
    expect(breadth(0.09)).toBeCloseTo(breadth(0.17), 6);
    expect(breadth(0.25)).toBeLessThan(breadth(0.17));
    expect(breadth(0.3)).toBe(0);
    // Its middle stays put from the first frame to the last.
    const middle = (age: number): Point => mean(points(rents(air(BRUTAL, landing(age)))));
    expect(middle(0.02).y).toBeCloseTo(middle(0.15).y, 0);
  });

  it("stands on the near rim, its top about 13 px over the foe's feet", () => {
    const shown = points(rents(air(BRUTAL, landing(0.15))));
    const top = Math.min(...shown.map((p) => p.y));
    expect(FOE.y - top).toBeGreaterThan(11);
    expect(FOE.y - top).toBeLessThan(16);
    expect(mean(shown).x).toBeLessThan(FOE.x - R + 7);
  });

  it.each(SEVEN)("%s mirrors a pet east of the foe against a pet west", (id) => {
    const west = lit(both(id, landing(0.15, everything(), { casterFeet: WEST })));
    forgetSides();
    const east = lit(both(id, landing(0.15, everything(), { casterFeet: EAST })));
    expect(round(points(east))).toEqual(round(mirrored(west)));
  });

  it.each(SEVEN)("%s draws west for a pet gone or straight north of the foe", (id) => {
    const west = round(points(both(id, landing(0.15, {}, { casterFeet: WEST }))));
    forgetSides();
    expect(
      round(points(both(id, landing(0.15, {}, { casterFeet: undefined, caster: undefined })))),
    ).toEqual(west);
    forgetSides();
    expect(
      round(points(both(id, landing(0.15, {}, { casterFeet: { x: FOE.x, y: 250 } })))),
    ).toEqual(west);
  });

  it.each(SEVEN)(
    "%s reads its side once: a pet walking round after the first frame flips nothing",
    (id) => {
      both(id, landing(0.02, everything(), { casterFeet: WEST }));
      const later = round(points(both(id, landing(0.15, everything(), { casterFeet: EAST }))));
      forgetSides();
      expect(later).toEqual(
        round(points(both(id, landing(0.15, everything(), { casterFeet: WEST })))),
      );
    },
  );

  it.each(SEVEN)("%s follows the foe's live feet", (id) => {
    const here = points(both(id, landing(0.15, everything())));
    both(id, landing(0.02, everything()));
    const moved = { x: FOE.x + 10, y: FOE.y + 5 };
    const there = points(
      both(id, landing(0.15, {}, { hits: [hit({ at: moved, ...everything() })] })),
    );
    expect(round(there)).toEqual(round(here.map((p) => ({ x: p.x + 10, y: p.y + 5 }))));
  });

  it.each(SEVEN)("%s lays the low tear on a foe lying on its first frame, and keeps it", (id) => {
    const standing = points(rents(air(id, landing(0.15, { tall: STANDING }))));
    forgetSides();
    const lying = points(rents(air(id, landing(0.15, { tall: LYING }))));
    const height = (all: Point[]): number =>
      Math.max(...all.map((p) => p.y)) - Math.min(...all.map((p) => p.y));
    expect(mean(lying).y - mean(standing).y).toBeGreaterThan(4.5);
    expect(height(lying)).toBeLessThan(height(standing) * 0.8);
    // Stood up after the first frame of the same strike: still the low tear.
    forgetSides();
    air(id, landing(0.02, { tall: LYING }));
    const later = points(rents(air(id, landing(0.15, { tall: STANDING }))));
    expect(round(later)).toEqual(round(lying));
    // And knocked down after it: still the standing one.
    forgetSides();
    air(id, landing(0.02, { tall: STANDING }));
    expect(mean(points(rents(air(id, landing(0.15, { tall: LYING }))))).y).toBeLessThan(
      mean(lying).y - 4.5,
    );
  });

  it.each(SEVEN)("%s keys on no amount: any damage, the same strokes", (id) => {
    const of = (damage: number): Mark[] =>
      both(
        id,
        landing(
          0.15,
          { damage, ...everything() },
          {
            hits: [hit({ at: FOE, damage, ...everything() }), hit({ at: EAST, damage })],
          },
        ),
      );
    expect(of(1)).toEqual(of(57));
  });

  it("paints Brutal Strike and Scavenger Strike as twins", () => {
    for (const age of [0.02, 0.1, 0.2, 0.29]) {
      for (const foe of [{}, everything(), { tall: LYING }]) {
        forgetSides();
        const brutal = both(BRUTAL, landing(age, foe));
        forgetSides();
        expect(both(SCAVENGER, landing(age, foe))).toEqual(brutal);
      }
    }
  });

  it("rims Ferocious Strike alone in elite gold, longer and broader; none wears the star's gold", () => {
    for (const id of SEVEN) {
      const shown = colours(
        both(
          id,
          splash(0.15, [EAST], { hits: [hit({ at: FOE, ...everything() }), hit({ at: EAST })] }),
        ),
      );
      expect(shown.includes(ELITE_GOLD), id).toBe(id === FEROCIOUS);
      expect(shown, id).not.toContain(STAR_GOLD);
    }
    const extent = (id: string): { tall: number; wide: number } => {
      const rent = points(rents(air(id, landing(0.15, { tall: 60 }))));
      const xs = rent.map((p) => p.x);
      const ys = rent.map((p) => p.y);
      return { tall: Math.max(...ys) - Math.min(...ys), wide: Math.max(...xs) - Math.min(...xs) };
    };
    expect(extent(FEROCIOUS).tall).toBeGreaterThan(extent(BRUTAL).tall * 1.1);
    expect(extent(FEROCIOUS).wide).toBeGreaterThan(extent(BRUTAL).wide * 1.1);
  });
});

describe("the riders (#5656)", () => {
  it("raises the hobble on `applied` crippled, and only on Maiming Strike, behind the feet", () => {
    for (const id of SEVEN) {
      expect(ground(id, landing(0.1)), id).toEqual([]);
      expect(
        colours(ground(id, landing(0.1, { applied: ["crippled"] }))).includes(BARB_DUST),
        id,
      ).toBe(id === MAIMING);
    }
    // On the far side from the pet, low round the feet; no shaft, so no line.
    const dust = ground(MAIMING, landing(0.2, { applied: ["crippled"] }));
    expect(dust.filter((m) => m.name === "lineBetween")).toEqual([]);
    for (const p of points(dust.filter((m) => m.colour === BARB_DUST))) {
      expect(p.x).toBeGreaterThan(FOE.x);
      expect(p.y).toBeGreaterThan(FOE.y - 4);
    }
  });

  it("throws the venom on `applied` poison, and only on Poisonous Bite, toward the pet", () => {
    for (const id of SEVEN) {
      expect(colours(air(id, landing(0.1))), id).not.toContain(VENOM);
      expect(colours(air(id, landing(0.1, { applied: ["poison"] }))).includes(VENOM), id).toBe(
        id === POISONOUS,
      );
    }
    const venom = air(POISONOUS, landing(0.3, { applied: ["poison"] })).filter(
      (m) => m.colour === VENOM,
    );
    // The bead and three drops, each a tail and a bead: no gold ring.
    expect(venom.filter((m) => m.name === "fillCircle")).toHaveLength(4);
    expect(colours(air(POISONOUS, landing(0.3, { applied: ["poison"] })))).not.toContain(
      ELITE_GOLD,
    );
    expect(mean(points(venom)).x).toBeLessThan(FOE.x - R + 6);
  });

  it("throws the daze stars on `applied` dazed, and only on Bestial Mauling, up to the head", () => {
    for (const id of SEVEN) {
      expect(colours(air(id, landing(0.1, { tall: LYING }))), id).not.toContain(SPARK_COLOUR);
      expect(
        colours(air(id, landing(0.1, { tall: LYING, applied: ["dazed"] }))).includes(SPARK_COLOUR),
        id,
      ).toBe(id === MAULING);
    }
    const rise = (age: number): number =>
      mean(
        points(
          air(MAULING, landing(age, { tall: LYING, applied: ["dazed"] })).filter(
            (m) => m.colour === SPARK_COLOUR,
          ),
        ),
      ).y;
    expect(rise(0.3)).toBeLessThan(rise(0.02));
    expect(colours(air(MAULING, landing(0.41, { tall: LYING, applied: ["dazed"] })))).not.toContain(
      SPARK_COLOUR,
    );
  });

  it("spreads on later hits with damage, and only on Melandru's Assault", () => {
    const splashed = [{ x: 262, y: 310 }];
    for (const id of SEVEN) {
      expect(rents(air(id, splash(0.15, splashed))).length, id).toBe(id === MELANDRUS ? 2 : 1);
    }
    // A later hit with no damage is no splash.
    expect(
      rents(
        air(
          MELANDRUS,
          landing(0.15, {}, { hits: [hit({ at: FOE }), hit({ at: EAST, damage: 0 })] }),
        ),
      ),
    ).toHaveLength(1);
    // Five in a knot: five small tears and the big one.
    const knot = [
      { x: 262, y: 300 },
      { x: 338, y: 300 },
      { x: 300, y: 336 },
      { x: 270, y: 330 },
      { x: 332, y: 270 },
    ];
    expect(rents(air(MELANDRUS, splash(0.15, knot)))).toHaveLength(6);
  });

  it("cuts the spread at 0.62, its side read once from its own feet against the first foe's", () => {
    const tearOn = (at: Point, frame: ImpactFrame): Point[] =>
      points(rents(air(MELANDRUS, frame))).filter(
        (p) => Math.hypot(p.x - at.x, p.y - at.y) < R + 8,
      );
    const west = { x: 250, y: 300 };
    const east = { x: 350, y: 300 };
    const south = { x: 300, y: 350 };
    expect(mean(tearOn(west, splash(0.15, [west]))).x).toBeGreaterThan(west.x);
    forgetSides();
    expect(mean(tearOn(east, splash(0.15, [east]))).x).toBeLessThan(east.x);
    forgetSides();
    expect(mean(tearOn(south, splash(0.15, [south]))).x).toBeLessThan(south.x);
    // The pet's side does not steer it.
    forgetSides();
    const fromEast = tearOn(west, splash(0.15, [west], { casterFeet: EAST }));
    forgetSides();
    expect(round(fromEast)).toEqual(round(tearOn(west, splash(0.15, [west]))));
    // Read once: the splashed foe stepping past the first changes nothing but where it stands.
    forgetSides();
    air(MELANDRUS, splash(0.02, [west]));
    const stepped = { x: 340, y: 300 };
    const kept = tearOn(stepped, splash(0.15, [stepped]));
    expect(mean(kept).x).toBeGreaterThan(stepped.x);
    // Three fifths of the first.
    const height = (all: Point[]): number =>
      Math.max(...all.map((p) => p.y)) - Math.min(...all.map((p) => p.y));
    forgetSides();
    const pair = splash(0.15, [west], {
      hits: [hit({ at: FOE, tall: 60 }), hit({ at: west, tall: 60 })],
    });
    const big = points(rents(air(MELANDRUS, pair))).filter((p) => Math.abs(p.x - FOE.x) < R + 8);
    expect(height(tearOn(west, pair)) / height(big)).toBeCloseTo(0.62, 1);
  });
});

describe("the reach (#5656)", () => {
  const ages = [0.02, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5];
  const pets = [WEST, EAST, { x: FOE.x, y: 250 }, undefined];

  it.each(SEVEN)(
    "%s stays inside r+8 of the foe and under its bar line, standing or lying",
    (id) => {
      const past: string[] = [];
      for (const tall of [LYING, R, STANDING]) {
        for (const casterFeet of pets) {
          for (const age of ages) {
            for (const reducedMotion of [false, true]) {
              forgetSides();
              const frame = landing(
                age,
                {},
                { casterFeet, reducedMotion, hits: [hit({ at: FOE, tall, ...everything() })] },
              );
              const box = impactOf(id).bounds(FOE.x, FOE.y, R);
              const bar = FOE.y - tall - OVER_HEAD;
              const where = `tall ${tall.toFixed(1)} at ${String(age)} s, still ${String(reducedMotion)}`;
              for (const p of points(ground(id, frame))) {
                if (Math.hypot(p.x - FOE.x, p.y - FOE.y) > R + 8) {
                  past.push(`ground ${where}`);
                }
              }
              // The daze stars rise to the head, under the bar band: all else stays inside r+8.
              const shown = both(id, frame);
              const risen = stars(shown);
              for (const p of points(shown.filter((mark) => !risen.includes(mark)))) {
                if (Math.hypot(p.x - FOE.x, p.y - FOE.y) > R + 8) {
                  past.push(`r+8 ${where}`);
                }
              }
              for (const p of points(shown)) {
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

  it("keeps each spread inside its own foe's r+8, bar line and hit bounds", () => {
    const art = impactOf(MELANDRUS);
    const past: string[] = [];
    const spots = [
      { x: 262, y: 300 },
      { x: 338, y: 300 },
      { x: 300, y: 262 },
      { x: 300, y: 338 },
      { x: 272, y: 328 },
    ];
    for (const at of spots) {
      for (const tall of [LYING, R, STANDING]) {
        for (const age of ages) {
          for (const reducedMotion of [false, true]) {
            forgetSides();
            const frame = splash(age, [at], {
              reducedMotion,
              hits: [hit({ at: FOE }), hit({ at, tall })],
            });
            const alone = air(MELANDRUS, landing(age, {}, { reducedMotion }));
            const added = air(MELANDRUS, frame).slice(alone.length);
            const box = art.hitBounds?.(at);
            const bar = at.y - tall - OVER_HEAD;
            const where = `${String(at.x)},${String(at.y)} tall ${tall.toFixed(1)} at ${String(age)} s`;
            for (const p of points(added)) {
              if (Math.hypot(p.x - at.x, p.y - at.y) > R + 8) {
                past.push(`r+8 ${where}`);
              }
              if (p.y < bar) {
                past.push(`bar line ${where}`);
              }
              if (
                box === undefined ||
                p.x < box.left ||
                p.x > box.right ||
                p.y < box.top ||
                p.y > box.bottom
              ) {
                past.push(`bounds ${where}`);
              }
            }
          }
        }
      }
    }
    expect([...new Set(past)]).toEqual([]);
  });
});

describe("the strikes under reduced motion (#5656)", () => {
  it.each(SEVEN)("%s holds one frame: the same at any age of its still", (id) => {
    const still = (age: number): Mark[] =>
      both(
        id,
        splash(age, [EAST], {
          reducedMotion: true,
          hits: [hit({ at: FOE, tall: LYING, ...everything() }), hit({ at: EAST })],
        }),
      );
    expect(still(0.02)).toEqual(still(0.12));
    expect(ground(id, landing(0.2, everything(), { reducedMotion: true }))).toEqual(
      ground(id, landing(0.45, everything(), { reducedMotion: true })),
    );
  });

  it("holds the tear open with every rider beside it", () => {
    const tawny = (f: ImpactFrame): string[] => round(points(rents(air(BRUTAL, f))));
    expect(tawny(landing(0.02, {}, { reducedMotion: true }))).toEqual(tawny(landing(0.15)));
    const stilled = { reducedMotion: true };
    expect(colours(ground(MAIMING, landing(0.02, { applied: ["crippled"] }, stilled)))).toContain(
      BARB_DUST,
    );
    expect(colours(air(POISONOUS, landing(0.02, { applied: ["poison"] }, stilled)))).toContain(
      VENOM,
    );
    expect(
      colours(air(MAULING, landing(0.02, { tall: LYING, applied: ["dazed"] }, stilled))),
    ).toEqual(expect.arrayContaining([TAWNY, TAWNY_DARK, SPARK_COLOUR]));
    expect(rents(air(MELANDRUS, splash(0.02, [EAST], stilled)))).toHaveLength(2);
  });
});
