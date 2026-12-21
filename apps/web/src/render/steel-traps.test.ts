import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { DROP_COLOUR, DUST_COLOUR, SMOKE_COLOUR, SPARK_COLOUR } from "./body-conditions.js";
import {
  signatureOf,
  type CastFrame,
  type GroundAuraArt,
  type GroundAuraFrame,
  type GroundPulseArt,
  type GroundPulseFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
} from "./skill-signatures.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import { OVER_HEAD } from "./steel-arrows.js";
import { LAID_FADE, LINE_HALF, SMALL_TALL, WATER, WELL_R, WIRE } from "./steel-traps.js";
import { EMBER, VENOM } from "./steel-venoms.js";
import { CASTER_TALL, ENERGY, SPARK } from "./steel-vocab.js";

const BARBED = "ranger.barbed-trap";
const NEST = "ranger.vipers-nest";
const TRIPWIRE = "ranger.tripwire";
const SNARE = "ranger.snare";
const PIERCING = "ranger.piercing-trap";
const FIVE = [BARBED, NEST, TRIPWIRE, SNARE, PIERCING] as const;

/** The trap: test-support's strike centre. */
const TRAP = { x: 300, y: 300 };
const BODIES = [
  { tall: 10, label: "small" },
  { tall: 28, label: "standard" },
  { tall: 48, label: "tall" },
] as const;
/** Where a foe stands round the trap: north, south (near and far), east, west, and on its centre. */
const SPOTS: readonly Point[] = [
  { x: TRAP.x, y: TRAP.y - 50 },
  { x: TRAP.x, y: TRAP.y + 20 },
  { x: TRAP.x, y: TRAP.y + 25 },
  { x: TRAP.x, y: TRAP.y + 35 },
  { x: TRAP.x, y: TRAP.y + 50 },
  { x: TRAP.x + 15, y: TRAP.y + 40 },
  { x: TRAP.x + 50, y: TRAP.y },
  { x: TRAP.x - 50, y: TRAP.y },
  TRAP,
];

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function auraOf(id: string): GroundAuraArt {
  const art = signatureOf(id)?.groundAura;
  if (art === undefined) {
    throw new Error(`${id} has no ground aura`);
  }
  return art;
}

function sprung(id: string, frame: ImpactFrame): Mark[] {
  const art = impactOf(id);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

function springAt(age: number, hits: ImpactFrame["hits"], reducedMotion = false): ImpactFrame {
  return strike(age, { at: TRAP, radius: 81, hits, reducedMotion });
}

const laidFrame: GroundAuraFrame = {
  x: TRAP.x,
  y: TRAP.y,
  radius: 81,
  clock: 10,
  startedAt: 5,
  endsAt: 95,
  reducedMotion: false,
  seed: 3,
};

function holding(id: string, beat: CastFrame["beat"], reducedMotion = false): Mark[] {
  const art = signatureOf(id)?.cast;
  if (art === undefined) {
    throw new Error(`${id} has no cast`);
  }
  const frame: CastFrame = {
    hand: { x: 200, y: 260 },
    feet: { x: 200, y: 281 },
    facing: { x: 1, y: 0 },
    beat,
    corpses: [],
    clock: 0,
    reducedMotion,
    seed: 1,
  };
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

const casting = (id: string, progress: number): CastFrame["beat"] => ({
  phase: "casting",
  skillId: id,
  progress,
  seconds: 2,
});

function points(painted: readonly Mark[]): Point[] {
  return painted.flatMap((mark) => mark.points);
}

function topmost(painted: readonly Mark[]): number {
  return Math.min(...points(painted).map((p) => p.y));
}

function middleOf(all: readonly Point[]): Point {
  const sum = all.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / all.length, y: sum.y / all.length };
}

function coloured(painted: readonly Mark[], colour: number): Mark[] {
  return painted.filter((mark) => mark.colour === colour && mark.alpha > 0);
}

describe("the single-spring traps' hooks (#5582)", () => {
  it.each(FIVE)("%s has a cast, a ground aura and an impact, and nothing else", (id) => {
    const signature = signatureOf(id);
    expect(signature?.cast).toBeDefined();
    expect(signature?.groundAura).toBeDefined();
    expect(signature?.impact).toBeDefined();
    expect(signature?.groundPulse).toBeUndefined();
    expect(signature?.projectile).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect("casterBounds" in (signature?.impact ?? {})).toBe(false);
    expect("hitBounds" in (signature?.impact ?? {})).toBe(false);
  });

  it.each(FIVE)("%s springs once, so no sprung area of its id ever reaches a foe", (id) => {
    const traps = (getSkill(id)?.effects ?? []).flatMap((effect) =>
      effect.kind === "create-ground-effect" && effect.act.kind === "trap" ? [effect.act.trap] : [],
    );
    expect(traps.map((trap) => trap.spring.count)).toEqual([1]);
  });

  it.each(FIVE)("%s paints no edge of its own and fades its laid thing over 0.3 s", (id) => {
    const art = auraOf(id);
    expect(marks((painter) => art.paintEdge(painter, laidFrame))).toEqual([]);
    expect(art.aftermathSeconds).toBe(LAID_FADE);
    expect(LAID_FADE).toBe(0.3);
  });
});

describe("the laid thing (#5582)", () => {
  it.each(FIVE)("%s lies small and still at the trap's centre, inside its bounds", (id) => {
    const art = auraOf(id);
    const painted = marks((painter) => art.paintGround(painter, laidFrame));
    const later = marks((painter) => art.paintGround(painter, { ...laidFrame, clock: 40 }));
    expect(painted.length).toBeGreaterThan(0);
    expect(later).toEqual(painted);
    const box = art.bounds(TRAP.x, TRAP.y, 81);
    for (const p of points(painted)) {
      expect(Math.hypot(p.x - TRAP.x, p.y - TRAP.y)).toBeLessThan(20);
      expect(p.x).toBeGreaterThanOrEqual(box.left);
      expect(p.x).toBeLessThanOrEqual(box.right);
      expect(p.y).toBeGreaterThanOrEqual(box.top);
      expect(p.y).toBeLessThanOrEqual(box.bottom);
    }
  });

  it.each(FIVE)("%s fades as it lay once the trap is gone", (id) => {
    const art = auraOf(id);
    const half = marks((painter) => art.paintAftermath(painter, laidFrame, 0.5));
    expect(half.length).toBeGreaterThan(0);
    expect(Math.max(...half.map((mark) => mark.alpha))).toBeLessThanOrEqual(0.5);
  });

  it("keeps the wire off level, at its slant", () => {
    expect(Math.atan2(WIRE.y, WIRE.x)).toBeCloseTo(-0.32);
  });
});

describe("the laying and the gather (#5582)", () => {
  it.each(FIVE)("%s draws nothing for the laying message, which has no hits", (id) => {
    expect(sprung(id, springAt(0.1, []))).toEqual([]);
  });

  it.each(FIVE)("%s gathers four bits in to the feet as the bar fills", (id) => {
    const feet = { x: 200, y: 281 };
    const spread = (painted: readonly Mark[]): number =>
      Math.max(...points(painted).map((p) => Math.hypot(p.x - feet.x, p.y - feet.y)));
    const early = holding(id, casting(id, 0.1));
    const late = holding(id, casting(id, 0.9));
    expect(early.length).toBeGreaterThan(0);
    expect(spread(late)).toBeLessThan(spread(early));
    const centre = middleOf(points(late));
    expect(Math.abs(centre.x - feet.x)).toBeLessThan(2);
    expect(topmost(early)).toBeGreaterThanOrEqual(feet.y - CASTER_TALL - OVER_HEAD);
  });

  it.each(FIVE)("%s gathers nothing when stopped, and fades over 0.15 s once released", (id) => {
    expect(holding(id, { phase: "stopped", skillId: id, since: 0, progress: 0.5 })).toEqual([]);
    const released = holding(id, { phase: "released", skillId: id, since: 0.05 });
    expect(released.length).toBeGreaterThan(0);
    expect(Math.max(...released.map((mark) => mark.alpha))).toBeLessThan(1);
    expect(holding(id, { phase: "released", skillId: id, since: 0.2 })).toEqual([]);
  });
});

describe("the marks (#5582)", () => {
  it("nicks once for damage, whatever the count", () => {
    const one = sprung(PIERCING, springAt(0.1, [hit({ damage: 1 })]));
    const two = sprung(PIERCING, springAt(0.1, [hit({ damage: 2 })]));
    expect(two).toEqual(one);
    expect(coloured(one, SPARK).length).toBeGreaterThan(0);
  });

  it("closes the jaw on a cripple, the bleed on a bleeding, the fangs on poison", () => {
    const plain = sprung(BARBED, springAt(0.1, [hit({ damage: 1 })]));
    const crippled = sprung(BARBED, springAt(0.1, [hit({ damage: 1, applied: ["crippled"] })]));
    const both = sprung(
      BARBED,
      springAt(0.1, [hit({ damage: 1, applied: ["crippled", "bleeding"] })]),
    );
    const poisoned = sprung(NEST, springAt(0.1, [hit({ damage: 1, applied: ["poison"] })]));
    const bare = sprung(NEST, springAt(0.1, [hit({ damage: 1 })]));
    expect(coloured(plain, DUST_COLOUR)).toEqual([]);
    expect(coloured(crippled, DUST_COLOUR).length).toBe(2);
    expect(coloured(crippled, DROP_COLOUR).length).toBe(coloured(plain, DROP_COLOUR).length);
    expect(coloured(both, DROP_COLOUR).length).toBeGreaterThan(coloured(plain, DROP_COLOUR).length);
    expect(coloured(poisoned, VENOM).length).toBeGreaterThan(coloured(bare, VENOM).length);
  });

  it("draws Snare's jaw and no nick: its hit has no damage", () => {
    const painted = sprung(SNARE, springAt(0.1, [hit({ damage: 0, applied: ["crippled"] })]));
    expect(coloured(painted, DUST_COLOUR).length).toBe(2);
    expect(coloured(painted, SPARK)).toEqual([]);
  });

  it("trips a knocked foe in the nick's place, at the wire's slant, and nicks one not knocked", () => {
    const at = { x: 340, y: 300 };
    const knocked = sprung(TRIPWIRE, springAt(0.1, [hit({ at, damage: 1, knocked: true })]));
    const standing = sprung(TRIPWIRE, springAt(0.1, [hit({ at, damage: 1 })]));
    const twangOnly = sprung(TRIPWIRE, springAt(0.1, [hit({ at, damage: 0 })]));
    expect(coloured(standing, SPARK).length).toBeGreaterThan(coloured(twangOnly, SPARK).length);
    expect(coloured(knocked, SPARK).length).toBe(coloured(twangOnly, SPARK).length);
    const across = knocked.find(
      (mark) =>
        mark.points.length === 2 &&
        Math.hypot(
          (mark.points[1]?.x ?? 0) - (mark.points[0]?.x ?? 0),
          (mark.points[1]?.y ?? 0) - (mark.points[0]?.y ?? 0),
        ) > 30,
    );
    expect(across).toBeDefined();
    const [l, r] = across?.points ?? [];
    expect(Math.atan2((r?.y ?? 0) - (l?.y ?? 0), (r?.x ?? 0) - (l?.x ?? 0))).toBeCloseTo(-0.32);
  });

  it("faces the trap, so a spring from a departed owner draws the same", () => {
    const hits = [hit({ at: { x: 340, y: 310 }, damage: 1, applied: ["crippled", "bleeding"] })];
    const owned = sprung(BARBED, springAt(0.1, hits));
    const orphan = sprung(BARBED, {
      ...springAt(0.1, hits),
      caster: undefined,
      casterFeet: undefined,
    });
    expect(orphan).toEqual(owned);
  });

  it.each(FIVE)("%s is gone by the end of its life", (id) => {
    const art = impactOf(id);
    const frame = springAt(art.life(springAt(0, [hit()])) + 0.01, [
      hit({ damage: 1, applied: ["crippled", "bleeding", "poison"] }),
    ]);
    expect(sprung(id, frame).filter((mark) => mark.alpha > 0)).toEqual([]);
  });
});

describe("the bar line (#5582)", () => {
  const ages = [0.02, 0.1, 0.2, 0.3, 0.45];

  it.each(FIVE)("%s keeps every mark under each body's bar line and inside bounds", (id) => {
    const art = impactOf(id);
    const box = art.bounds(TRAP.x, TRAP.y, 81);
    for (const { tall } of BODIES) {
      for (const at of SPOTS) {
        for (const age of ages) {
          const one = hit({
            at,
            tall,
            damage: 1,
            knocked: true,
            applied: ["crippled", "bleeding", "poison"],
          });
          const air = marks((painter) => art.paintAir(painter, springAt(age, [one])));
          const ground = marks((painter) => art.paintGround(painter, springAt(age, [one])));
          const line = at.y - tall - OVER_HEAD;
          const top = Math.min(line, TRAP.y - SMALL_TALL - OVER_HEAD);
          for (const p of points([...air, ...ground])) {
            expect(p.y).toBeGreaterThanOrEqual(top - 1e-9);
            if (Math.abs(p.x - at.x) <= LINE_HALF) {
              expect(p.y, JSON.stringify({ tall, at, age })).toBeGreaterThanOrEqual(line - 1e-9);
            }
            expect(p.x).toBeGreaterThanOrEqual(box.left);
            expect(p.x).toBeLessThanOrEqual(box.right);
            expect(p.y).toBeGreaterThanOrEqual(box.top);
            expect(p.y).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });

  it.each(FIVE)(
    "%s holds its spring under each of two foes' lines, south of it either side",
    (id) => {
      const foes = [
        hit({ at: { x: TRAP.x - 14, y: TRAP.y + 30 }, tall: 28, damage: 1 }),
        hit({ at: { x: TRAP.x + 16, y: TRAP.y + 22 }, tall: 10, damage: 1 }),
      ];
      for (const age of ages) {
        for (const p of points(sprung(id, springAt(age, foes)))) {
          for (const foe of foes) {
            if (Math.abs(p.x - foe.at.x) <= LINE_HALF) {
              expect(p.y).toBeGreaterThanOrEqual(foe.at.y - foe.tall - OVER_HEAD - 1e-9);
            }
          }
        }
      }
    },
  );

  it.each(FIVE)("%s holds its spring under the smallest body standing on the trap", (id) => {
    for (const age of ages) {
      const painted = sprung(id, springAt(age, [hit({ at: { x: 380, y: 400 }, damage: 0 })]));
      const spring = painted.filter((mark) =>
        mark.points.every((p) => Math.hypot(p.x - TRAP.x, p.y - TRAP.y) < 40),
      );
      expect(topmost(spring)).toBeGreaterThanOrEqual(TRAP.y - SMALL_TALL - OVER_HEAD - 1e-9);
    }
  });
});

describe("reduced motion (#5582)", () => {
  it.each(FIVE)("%s holds one still frame of its spring and marks", (id) => {
    const hits = [hit({ damage: 1, applied: ["crippled", "bleeding", "poison"] })];
    const early = sprung(id, springAt(0.02, hits, true));
    const later = sprung(id, springAt(0.12, hits, true));
    expect(early.length).toBeGreaterThan(0);
    expect(later).toEqual(early);
  });

  it.each(FIVE)("%s gathers at its level under reduced motion", (id) => {
    expect(holding(id, casting(id, 0.1), true)).toEqual(holding(id, casting(id, 0.9), true));
  });
});

const FLAME = "ranger.flame-trap";
const DUST = "ranger.dust-trap";
const SPIKE = "ranger.spike-trap";
const SMOKE = "ranger.smoke-trap";
const SPRING = "ranger.healing-spring";
const FOUR = [FLAME, DUST, SPIKE, SMOKE] as const;
const ODD = [...FOUR, SPRING] as const;

function wellOf(): GroundPulseArt {
  const art = signatureOf(SPRING)?.groundPulse;
  if (art === undefined) {
    throw new Error(`${SPRING} has no ground pulse`);
  }
  return art;
}

/** Healing Spring placed at 10 s: five pulses 2 s apart, over at 20. */
function wellFrame(clock: number, reducedMotion = false): GroundPulseFrame {
  return {
    x: TRAP.x,
    y: TRAP.y,
    radius: 40,
    clock,
    startedAt: 10,
    endsAt: 20,
    pulses: [10, 12, 14, 16, 18],
    reducedMotion,
    seed: 3,
  };
}

/** Every mark at once, for the bar line: the knock, every condition, the snuff and the rise. */
const everything = (at: Point, tall: number): ImpactHit =>
  hit({
    at,
    tall,
    damage: 1,
    burned: true,
    healed: 1,
    knocked: true,
    interrupted: true,
    applied: ["crippled", "bleeding", "poison", "blind", "dazed"],
  });

describe("the multi-pulse and odd traps' hooks (#5583)", () => {
  it.each(FOUR)("%s has a cast, a ground aura and an impact, and nothing else", (id) => {
    const signature = signatureOf(id);
    expect(signature?.cast).toBeDefined();
    expect(signature?.groundAura).toBeDefined();
    expect(signature?.impact).toBeDefined();
    expect(signature?.groundPulse).toBeUndefined();
    expect(signature?.projectile).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
  });

  it("gives Healing Spring a cast, a ground pulse and an impact, and no ground aura", () => {
    const signature = signatureOf(SPRING);
    expect(signature?.cast).toBeDefined();
    expect(signature?.groundPulse).toBeDefined();
    expect(signature?.impact).toBeDefined();
    expect(signature?.groundAura).toBeUndefined();
  });

  it.each(ODD)("%s declares no caster or hit bounds", (id) => {
    expect("casterBounds" in impactOf(id)).toBe(false);
    expect("hitBounds" in impactOf(id)).toBe(false);
  });

  it.each(FOUR)("%s lies small and still at the trap's centre, fading as it lay", (id) => {
    const art = auraOf(id);
    const painted = marks((painter) => art.paintGround(painter, laidFrame));
    expect(painted.length).toBeGreaterThan(0);
    expect(marks((painter) => art.paintGround(painter, { ...laidFrame, clock: 40 }))).toEqual(
      painted,
    );
    for (const p of points(painted)) {
      expect(Math.hypot(p.x - TRAP.x, p.y - TRAP.y)).toBeLessThan(20);
    }
    expect(art.aftermathSeconds).toBe(LAID_FADE);
  });

  it.each(FOUR)("%s draws nothing for the laying message", (id) => {
    expect(sprung(id, springAt(0.1, []))).toEqual([]);
  });
});

describe("the marks (#5583)", () => {
  it("licks a burned foe and not one unburned", () => {
    const burned = sprung(FLAME, springAt(0.1, [hit({ damage: 1, burned: true })]));
    const not = sprung(FLAME, springAt(0.1, [hit({ damage: 1 })]));
    expect(coloured(burned, EMBER).length).toBeGreaterThan(coloured(not, EMBER).length);
  });

  it("veils a blinded foe, with the star only when dazed too", () => {
    const blind = sprung(DUST, springAt(0.1, [hit({ damage: 1, applied: ["blind"] })]));
    const not = sprung(DUST, springAt(0.1, [hit({ damage: 1 })]));
    const dazed = sprung(SMOKE, springAt(0.1, [hit({ damage: 0, applied: ["blind", "dazed"] })]));
    const blindOnly = sprung(SMOKE, springAt(0.1, [hit({ damage: 0, applied: ["blind"] })]));
    expect(coloured(blind, SMOKE_COLOUR).length).toBeGreaterThan(
      coloured(not, SMOKE_COLOUR).length,
    );
    expect(coloured(blindOnly, SPARK_COLOUR)).toEqual([]);
    expect(coloured(dazed, SPARK_COLOUR).length).toBeGreaterThan(0);
  });

  it("heaves a knocked foe in the nick's place, and nicks one still down", () => {
    const at = { x: 340, y: 300 };
    const knocked = sprung(SPIKE, springAt(0.1, [hit({ at, damage: 1, knocked: true })]));
    const down = sprung(SPIKE, springAt(0.1, [hit({ at, damage: 1 })]));
    const none = sprung(SPIKE, springAt(0.1, [hit({ at, damage: 0 })]));
    expect(coloured(knocked, SPARK).length).toBe(coloured(none, SPARK).length);
    expect(coloured(down, SPARK).length).toBeGreaterThan(coloured(none, SPARK).length);
    expect(knocked.length).toBeGreaterThan(none.length);
  });

  it("snuffs an interrupted foe and nothing for one not", () => {
    const veiled = { damage: 0, applied: ["blind", "dazed"] } as const;
    const snuffed = sprung(SMOKE, springAt(0.1, [hit({ ...veiled, interrupted: true })]));
    const not = sprung(SMOKE, springAt(0.1, [hit({ ...veiled })]));
    expect(coloured(snuffed, ENERGY).length).toBeGreaterThan(0);
    expect(coloured(not, ENERGY)).toEqual([]);
  });

  it("draws Smoke Trap no nick: its hit has no damage", () => {
    const painted = sprung(SMOKE, springAt(0.1, [hit({ damage: 0, applied: ["blind"] })]));
    expect(coloured(painted, SPARK)).toEqual([]);
  });

  it("raises one rise per body healed, whatever the count, and nothing for none", () => {
    const one = sprung(SPRING, springAt(0.1, [hit({ damage: 0, healed: 1 })]));
    const two = sprung(SPRING, springAt(0.1, [hit({ damage: 0, healed: 2 })]));
    expect(coloured(one, WATER).length).toBeGreaterThan(0);
    expect(two).toEqual(one);
    expect(sprung(SPRING, springAt(0.1, [hit({ damage: 0, healed: 0 })]))).toEqual([]);
  });

  it.each(ODD)("%s is gone by the end of its life", (id) => {
    const art = impactOf(id);
    const frame = springAt(art.life(springAt(0, [hit()])) + 0.01, [
      everything({ x: 320, y: 300 }, 28),
    ]);
    expect(sprung(id, frame).filter((mark) => mark.alpha > 0)).toEqual([]);
  });
});

describe("the well (#5583)", () => {
  const welled = (clock: number, reducedMotion = false): Mark[] =>
    marks((painter) => wellOf().paintBurst(painter, wellFrame(clock, reducedMotion)));

  it("wells at each of the frame's pulses and nothing between", () => {
    for (const pulse of [10, 12, 14, 16, 18]) {
      expect(welled(pulse + 0.1).length).toBeGreaterThan(0);
      expect(welled(pulse + 1)).toEqual([]);
    }
    expect(welled(9.9)).toEqual([]);
  });

  it("lies still round the centre, ten stones inside the ring, and fades as it lay", () => {
    const art = wellOf();
    const painted = marks((painter) => art.paintGround(painter, wellFrame(11)));
    expect(painted.length).toBeGreaterThan(0);
    expect(marks((painter) => art.paintGround(painter, wellFrame(15)))).toEqual(painted);
    for (const p of points(painted)) {
      expect(Math.hypot(p.x - TRAP.x, p.y - TRAP.y)).toBeLessThan(WELL_R + 4);
    }
    expect(art.aftermathSeconds).toBe(LAID_FADE);
    expect(marks((painter) => art.paintAir(painter, wellFrame(10.1)))).toEqual([]);
  });

  it("runs its ripple out to the area's edge and stays in bounds", () => {
    const box = wellOf().bounds(TRAP.x, TRAP.y, 40);
    for (const clock of [10.05, 10.3, 10.55]) {
      for (const p of points(welled(clock))) {
        expect(p.x).toBeGreaterThanOrEqual(box.left);
        expect(p.x).toBeLessThanOrEqual(box.right);
        expect(p.y).toBeGreaterThanOrEqual(box.top);
        expect(p.y).toBeLessThanOrEqual(box.bottom);
      }
    }
    const reach = (clock: number): number =>
      Math.max(...points(welled(clock)).map((p) => Math.hypot(p.x - TRAP.x, p.y - TRAP.y)));
    expect(reach(10.5)).toBeGreaterThan(reach(10.05));
    expect(reach(10.5)).toBeGreaterThan(30);
  });

  it("holds one frame of the welling at half reach under reduced motion", () => {
    expect(welled(10.05, true)).toEqual(welled(10.4, true));
    const reach = Math.max(
      ...points(welled(10.05, true)).map((p) => Math.hypot(p.x - TRAP.x, p.y - TRAP.y)),
    );
    expect(reach).toBeLessThan(WELL_R + (40 - WELL_R) * 0.5 + 2);
  });
});

describe("the bar line (#5583)", () => {
  const ages = [0.02, 0.1, 0.2, 0.3, 0.45, 0.55];

  // Every mark at once on 162 frames: the wide clouds take seconds to record.
  it.each(ODD)(
    "%s keeps every mark under each body's bar line and inside bounds",
    { timeout: 30_000 },
    (id) => {
      const art = impactOf(id);
      const box = art.bounds(TRAP.x, TRAP.y, 81);
      for (const { tall } of BODIES) {
        for (const at of SPOTS) {
          for (const age of ages) {
            const painted = sprung(id, springAt(age, [everything(at, tall)]));
            const line = at.y - tall - OVER_HEAD;
            for (const p of points(painted)) {
              if (Math.abs(p.x - at.x) <= LINE_HALF) {
                expect(p.y, JSON.stringify({ tall, at, age })).toBeGreaterThanOrEqual(line - 1e-9);
              }
              expect(p.x).toBeGreaterThanOrEqual(box.left);
              expect(p.x).toBeLessThanOrEqual(box.right);
              expect(p.y).toBeGreaterThanOrEqual(box.top);
              expect(p.y).toBeLessThanOrEqual(box.bottom);
            }
          }
        }
      }
    },
  );

  it.each([FLAME, SPIKE])(
    "%s holds its spring under the smallest body standing on the trap",
    (id) => {
      for (const age of [0.02, 0.1, 0.2, 0.3]) {
        const painted = sprung(id, springAt(age, [hit({ at: { x: 380, y: 400 }, damage: 0 })]));
        const spring = painted.filter((mark) =>
          mark.points.every((p) => Math.hypot(p.x - TRAP.x, p.y - TRAP.y) < 40),
        );
        expect(spring.length).toBeGreaterThan(0);
        expect(topmost(spring)).toBeGreaterThanOrEqual(TRAP.y - SMALL_TALL - OVER_HEAD - 1e-9);
      }
    },
  );
});

describe("reduced motion (#5583)", () => {
  it.each(ODD)("%s holds one still frame of its spring and marks", (id) => {
    const hits = [everything({ x: 320, y: 300 }, 28)];
    const early = sprung(id, springAt(0.02, hits, true));
    expect(early.length).toBeGreaterThan(0);
    expect(sprung(id, springAt(0.12, hits, true))).toEqual(early);
  });

  it("stands the flare at its full 15 u", () => {
    const flare = sprung(FLAME, springAt(0.02, [hit({ at: { x: 380, y: 400 }, damage: 0 })], true));
    expect(TRAP.y - topmost(coloured(flare, EMBER))).toBeGreaterThanOrEqual(14);
  });

  it.each(ODD)("%s gathers at its level under reduced motion", (id) => {
    expect(holding(id, casting(id, 0.1), true)).toEqual(holding(id, casting(id, 0.9), true));
  });
});
