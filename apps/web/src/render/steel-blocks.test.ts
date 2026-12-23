import { findStatusDefinition, getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { DROP_COLOUR } from "./body-conditions.js";
import { GUARD_BEAT_SECONDS, type GuardBeat } from "./guard-beats.js";
import {
  onBodyOf,
  ownStatusesOf,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  marks,
  onBody,
  statusOf,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { CRIT_FLASH } from "./steel-axe.js";
import { kiteOn } from "./steel-blows.js";
import {
  ALLY_ALPHA,
  BRACKET_OUT,
  DIM,
  FLANK,
  MID,
  PLACES,
  POINT_IN,
  POINT_LONG,
  POINT_UP,
} from "./steel-blocks.js";
import { SPEND_SECONDS, TAKEN_SECONDS } from "./steel-stances.js";
import { MOTION } from "./steel-swords.js";
import {
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  ENERGY,
  IRON,
  overBand,
  RIM,
  SPARK,
  STEEL,
  WOUND,
} from "./steel-vocab.js";

const GUARDS = [
  "warrior.disciplined-stance",
  "warrior.defensive-stance",
  "warrior.shield-stance",
  "warrior.soldiers-defense",
  "warrior.bonettis-defense",
  "warrior.wary-stance",
  // Frenzied Defense's swallowtail (#5650): J's guard, a tenth shape.
  "warrior.frenzied-defense",
] as const;
const GLINTS = ["warrior.bonettis-defense", "warrior.wary-stance"];

/** test-support's body: feet at 200, 300, radius 14. */
const FEET = { x: 200, y: 300 };
const R = 14;
/** A figure's height over its feet, a standing body's `tall`. */
const FIGURE = STACK_HEIGHT * ACTOR_RADIUS;
const EIGHT: readonly Point[] = Array.from({ length: 8 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 4),
  y: Math.sin((index * Math.PI) / 4),
}));
/** A shout, a chant and an enchantment, by category. */
const SHOUT = "call-of-haste";
const CHANT = "defensive-anthem";
const ENCHANTMENT = "regeneration";

function beat(kind: GuardBeat["kind"], at = 12): GuardBeat {
  return { kind, at };
}

function worn(id: string, frame: OnBodyFrame): Mark[] {
  const art = bodyArt(id);
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ending(id: string, frame: OnBodyFrame, t: number): Mark[] {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end`);
  }
  return marks((painter) => end.paint(painter, frame, t));
}

function points(painted: readonly Mark[]): Point[] {
  return painted.flatMap((mark) => mark.points);
}

function centreOf(painted: readonly Mark[]): Point {
  const all = points(painted);
  const sum = all.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / all.length - FEET.x, y: sum.y / all.length - FEET.y };
}

/** The steel faces: one or more per place. */
const steel = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.colour === STEEL && mark.name !== "strokePoints");
const sparks = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.colour === SPARK);

/** Which of the three places `mark` sits at, by its middle's angle round the feet. */
function placeOf(mark: Mark): number {
  const c = centreOf([mark]);
  const angle = Math.atan2(c.y, c.x);
  const off = (place: number) =>
    Math.abs(Math.atan2(Math.sin(angle - place), Math.cos(angle - place)));
  return PLACES.reduce((best, place) => (off(place) < off(best) ? place : best));
}

describe("the worn guards (#5600)", () => {
  it("are each onBody for its own status with an end; only Bonetti's and Wary have an impact; none a cast", () => {
    for (const id of GUARDS) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      expect(signature?.groundPulse, id).toBeUndefined();
      expect(signature?.impact?.emptyTarget, id).toBeUndefined();
      expect(signature?.impact !== undefined, id).toBe(GLINTS.includes(id));
      expect(statusOf(id)).toBe(id.slice("warrior.".length));
    }
  });

  it("lay the mark at the two raised flanks and the bottom, whatever the facing, never the top or the diagonals", () => {
    for (const id of GUARDS) {
      for (const facing of EIGHT) {
        const faces = steel(worn(id, onBody(12, { facing, worn: [SHOUT] })));
        const byPlace = PLACES.map((place) => faces.filter((mark) => placeOf(mark) === place));
        expect(
          byPlace.every((at) => at.length === byPlace[0]?.length && at.length > 0),
          id,
        ).toBe(true);
        for (const [index, place] of PLACES.entries()) {
          const c = centreOf(byPlace[index] ?? []);
          const angle = Math.atan2(c.y, c.x);
          expect(
            Math.abs(Math.atan2(Math.sin(angle - place), Math.cos(angle - place))),
            id,
          ).toBeLessThan(0.05);
        }
      }
      expect(PLACES).toEqual([-FLANK, Math.PI / 2, Math.PI + FLANK]);
    }
  });

  it("fit each shape in r-1..r+4.8 out and 6 u along the band", () => {
    for (const id of GUARDS) {
      const painted = worn(id, onBody(12, { worn: [SHOUT] })).filter((mark) => mark.colour !== RIM);
      for (const mark of painted) {
        const place = placeOf(mark);
        const out = { x: Math.cos(place), y: Math.sin(place) };
        for (const p of mark.points) {
          const d = { x: p.x - FEET.x, y: p.y - FEET.y };
          const radial = d.x * out.x + d.y * out.y;
          const along = d.x * -out.y + d.y * out.x;
          expect(radial, id).toBeGreaterThanOrEqual(R - 1);
          expect(radial, id).toBeLessThanOrEqual(R + 4.8);
          expect(Math.abs(along), id).toBeLessThanOrEqual(3 + 1e-9);
        }
      }
    }
  });

  it("are iron-outlined steel, and distinct outlines in data", () => {
    const looks = new Set<string>();
    for (const id of GUARDS) {
      const painted = worn(id, onBody(12, { worn: [SHOUT] }));
      expect(steel(painted).length, id).toBeGreaterThan(0);
      expect(
        painted.some((mark) => mark.colour === IRON),
        id,
      ).toBe(true);
      looks.add(JSON.stringify(steel(painted).map((mark) => mark.points)));
    }
    expect(looks.size).toBe(GUARDS.length);
  });

  it("ring the band as taken, 150 ms from `startedAt`; never under reduced motion or with no start", () => {
    for (const id of GUARDS) {
      const ring = (frame: OnBodyFrame) => worn(id, frame).filter((mark) => mark.colour === RIM);
      expect(ring(onBody(10 + TAKEN_SECONDS / 2)).length, id).toBeGreaterThan(0);
      expect(ring(onBody(10 + TAKEN_SECONDS)), id).toHaveLength(0);
      expect(ring(onBody(10.05, { reducedMotion: true })), id).toHaveLength(0);
      expect(ring(onBody(10.05, { startedAt: null })), id).toHaveLength(0);
    }
  });

  it("flare on a `blocked` beat under 250 ms old, one spark, never on `missed` or `held`", () => {
    for (const id of GUARDS) {
      expect(sparks(worn(id, onBody(12.1, { guardBeat: beat("blocked") }))), id).toHaveLength(1);
      expect(
        sparks(worn(id, onBody(12 + GUARD_BEAT_SECONDS, { guardBeat: beat("blocked") }))),
        id,
      ).toHaveLength(0);
      for (const kind of ["missed", "held"] as const) {
        expect(sparks(worn(id, onBody(12.1, { guardBeat: beat(kind) }))), id).toHaveLength(0);
      }
      expect(sparks(worn(id, onBody(12.1))), id).toHaveLength(0);
    }
  });

  it("flare at the bottom place, for every facing, with a body at melee range all round", () => {
    for (const id of GUARDS) {
      for (const facing of EIGHT) {
        for (const tall of [14, FIGURE]) {
          const flare = sparks(
            worn(id, onBody(12.1, { facing, tall, guardBeat: beat("blocked") })),
          );
          expect(flare, id).toHaveLength(1);
          const c = centreOf(flare);
          expect(c.x, id).toBeCloseTo(0, 5);
          expect(c.y, id).toBeCloseTo(R + MID, 5);
        }
      }
    }
  });

  it("flare the same whatever else the body wears: it never says which status blocked", () => {
    const blocked = beat("blocked");
    for (const id of GUARDS) {
      const alone = sparks(worn(id, onBody(12.1, { guardBeat: blocked })));
      const beside = sparks(
        worn(id, onBody(12.1, { guardBeat: blocked, worn: ["guardian", "shield-stance"] })),
      );
      expect(beside, id).toEqual(alone);
    }
  });

  it("dim Soldier's bars to 40% with no shout or chant worn, lit by either, never by an enchantment", () => {
    expect(findStatusDefinition(SHOUT)?.category).toBe("shout");
    expect(findStatusDefinition(CHANT)?.category).toBe("chant");
    expect(findStatusDefinition(ENCHANTMENT)?.category).toBe("enchantment");
    const alphas = (wearing: string[]) =>
      steel(worn("warrior.soldiers-defense", onBody(12, { worn: wearing }))).map(
        (mark) => mark.alpha,
      );
    for (const wearing of [[], [ENCHANTMENT]]) {
      expect(alphas(wearing).every((alpha) => Math.abs(alpha - DIM) < 1e-9)).toBe(true);
    }
    for (const wearing of [[SHOUT], [CHANT], [ENCHANTMENT, SHOUT]]) {
      expect(alphas(wearing).every((alpha) => alpha === 1)).toBe(true);
    }
    // Only Soldier's dims.
    for (const id of GUARDS.filter((id) => id !== "warrior.soldiers-defense")) {
      expect(
        steel(worn(id, onBody(12))).every((mark) => mark.alpha === 1),
        id,
      ).toBe(true);
    }
  });

  it("are spent off a spark with `spentBy`, fade otherwise", () => {
    for (const id of GUARDS) {
      const last = onBody(12);
      const faded = ending(id, last, 0.5);
      expect(faded.length, id).toBeGreaterThan(0);
      expect(sparks(faded), id).toHaveLength(0);
      expect(ending(id, last, 1), id).toHaveLength(0);
      const spent = ending(id, { ...last, spentBy: "warrior.power-attack" }, 0.2);
      expect(sparks(spent), id).toHaveLength(1);
      expect(
        ending(id, { ...last, spentBy: "warrior.power-attack" }, SPEND_SECONDS / 0.3),
        id,
      ).toHaveLength(0);
    }
  });

  it("under reduced motion, hold the flare at full for its life, the marks still", () => {
    for (const id of GUARDS) {
      const at = (clock: number) =>
        worn(id, onBody(clock, { reducedMotion: true, guardBeat: beat("blocked") }));
      expect(at(12.2), id).toEqual(at(12.01));
      expect(sparks(at(12.2))[0]?.alpha, id).toBe(1);
      expect(sparks(at(12 + GUARD_BEAT_SECONDS)), id).toHaveLength(0);
    }
  });

  it("change with no amount: the same marks however long it has left", () => {
    for (const id of GUARDS) {
      expect(worn(id, onBody(12, { endsAt: 30 }))).toEqual(worn(id, onBody(12)));
    }
  });

  it("paint inside their bounds, worn, flaring and ending", () => {
    for (const id of GUARDS) {
      const art = bodyArt(id);
      const box = art.bounds(FEET.x, FEET.y, 14, R);
      for (const facing of EIGHT) {
        const frame = onBody(10.05, { facing, guardBeat: beat("blocked", 10) });
        const painted = [
          ...worn(id, frame),
          ...ending(id, { ...frame, spentBy: "warrior.frenzy" }, 0.5),
          ...ending(id, frame, 0.5),
        ];
        for (const p of points(painted)) {
          expect(p.x >= box.left && p.x <= box.right, id).toBe(true);
          expect(p.y >= box.top && p.y <= box.bottom, id).toBe(true);
        }
      }
    }
  });

  it("reach nothing over r+8 of the bearer or a body at melee range in any of the eight directions, on any frame", () => {
    const over = (painted: readonly Mark[], bodies: readonly { at: Point; tall: number }[]) =>
      points(painted).filter((p) => bodies.some((body) => overBand(p, body)));
    for (const id of GUARDS) {
      for (const facing of EIGHT) {
        for (const tall of [14, FIGURE]) {
          const bearer = { at: FEET, tall };
          const bodies = [
            bearer,
            ...EIGHT.map((way) => ({
              at: { x: FEET.x + way.x * 2 * R, y: FEET.y + way.y * 2 * R },
              tall: FIGURE,
            })),
          ];
          for (const age of [0.01, 0.05, 0.1, 0.2, 0.24]) {
            const frame = onBody(10 + age, {
              facing,
              tall,
              guardBeat: beat("blocked", 10),
              worn: [SHOUT],
            });
            const where = `${id} facing ${JSON.stringify(facing)}, tall ${String(tall)}, at ${String(age)}`;
            // The marks, the flare and the fade, against every body.
            const own = [...worn(id, { ...frame, startedAt: null }), ...ending(id, frame, age * 4)];
            expect(over(own, bodies), where).toEqual([]);
            // B's take and spend, unchanged, as B holds them: under the bearer's own line.
            const b = [
              ...worn(id, frame),
              ...ending(id, { ...frame, spentBy: "warrior.frenzy" }, age * 4),
            ];
            expect(over(b, [bearer]), where).toEqual([]);
            // The spend's spark (#5704), against every body.
            const spark = sparks(ending(id, { ...frame, spentBy: "warrior.frenzy" }, age * 4));
            expect(over(spark, bodies), where).toEqual([]);
          }
        }
      }
    }
  });
});

describe("Bonetti's and Wary's Energy (#5600)", () => {
  for (const id of GLINTS) {
    const impact = signatureOf(id)?.impact;
    const painted = (energy: boolean): Mark[] => {
      const land = strike(0.15, { radius: R, energy, hits: [] });
      return marks((painter) => {
        impact?.paintGround(painter, land);
        impact?.paintAir(painter, land);
      });
    };

    it(`${id}: plays at the caster for an Energy-only message, round the hand`, () => {
      expect(impact?.energyOnly).toBe(true);
      const box = impact?.casterBounds?.({ x: 200, y: 260 });
      expect(box?.left).toBeLessThan(200 - 5);
      expect(box?.right).toBeGreaterThan(200 + 5);
    });

    it(`${id}: glints only on the trigger's message with \`energy\`, nothing on the use's own`, () => {
      expect(painted(true).some((mark) => mark.colour === ENERGY)).toBe(true);
      expect(painted(false)).toHaveLength(0);
    });
  }
});

const GLADIATORS = "warrior.gladiators-defense";
const DEFLECT = "warrior.deflect-arrows";
const AUSPICIOUS = "warrior.auspicious-parry";
const RIPOSTE = "warrior.riposte";
const DEADLY = "warrior.deadly-riposte";
const PROTECTORS = "warrior.protectors-defense";
/** The three J2 guard marks, and the two whose end is B's. */
const J2_GUARDS = [GLADIATORS, DEFLECT, AUSPICIOUS] as const;
const POINTS = [RIPOSTE, DEADLY] as const;
const ANSWERS = [GLADIATORS, DEFLECT, RIPOSTE, DEADLY] as const;
const J2 = [...J2_GUARDS, ...POINTS, PROTECTORS] as const;
const OWN = "protectors-defense";
const ALLY = "protectors-defense-block";

/** The attacker at 300, 300, the Warrior west of it in melee, as board H's tests. */
const WEST = { caster: { x: 276, y: 286 }, casterFeet: { x: 262, y: 300 } };
const EAST = { caster: { x: 324, y: 286 }, casterFeet: { x: 338, y: 300 } };
const NORTH = { caster: { x: 300, y: 248 }, casterFeet: { x: 300, y: 262 } };
const SOUTH = { caster: { x: 300, y: 324 }, casterFeet: { x: 300, y: 338 } };
const GONE = { caster: undefined, casterFeet: undefined };
const PLACINGS = [WEST, EAST, NORTH, SOUTH, GONE];
/** 1I2's ring: each foe 38.6 u off the Warrior, inside melee range. */
const APART = 38.6;
const ATTACKER: Partial<ImpactHit> = { facing: { x: -1, y: 0 }, tall: FIGURE };
/** Every field a look keys on, at once. */
const EVERY: Partial<ImpactHit> = { critical: true, applied: ["bleeding"] };

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

function land(
  age: number,
  field: Partial<ImpactHit> = {},
  frame: Partial<ImpactFrame> = {},
): ImpactFrame {
  return strike(age, { radius: 14, ...WEST, hits: [hit({ ...ATTACKER, ...field })], ...frame });
}

function ground(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter) => impactOf(id).paintGround(painter, frame));
}

function painted(id: string, frame: ImpactFrame): Mark[] {
  const impact = impactOf(id);
  return marks((painter) => {
    impact.paintGround(painter, frame);
    impact.paintAir(painter, frame);
  });
}

const coloured = (drawn: readonly Mark[], colour: number): Mark[] =>
  drawn.filter((mark) => mark.colour === colour);
/** A's bite at 1: its iron chevron. */
const bites = (drawn: readonly Mark[]): Mark[] =>
  drawn.filter(
    (mark) => mark.name === "strokePoints" && mark.colour === IRON && mark.width === 3.2,
  );
/** The deflection cut's wound-red lip, one per cut. */
const lips = (drawn: readonly Mark[]): Mark[] =>
  drawn.filter((mark) => mark.colour === WOUND && mark.name === "strokePoints");

/** The Warrior's own use: its marked hit, no damage, no Bleeding. */
function use(id: string): ImpactFrame {
  return strike(0.05, {
    radius: 14,
    ...WEST,
    hits: [hit({ at: WEST.casterFeet, damage: 0, marked: true, applied: [statusOf(id)] })],
  });
}

/** A foe on every side of the Warrior at 200, 300, at melee range as 1I2's ring, each bled. */
function ringOfFoes(
  age: number,
  field: Partial<ImpactHit> = { applied: ["bleeding"] },
): ImpactFrame {
  return strike(age, {
    radius: 14,
    caster: { x: 200, y: 286 },
    casterFeet: FEET,
    hits: EIGHT.map((way) =>
      hit({
        at: { x: FEET.x + way.x * APART, y: FEET.y + way.y * APART },
        tall: FIGURE,
        facing: { x: -way.x, y: -way.y },
        damage: 0,
        ...field,
      }),
    ),
  });
}

/** Six allies round the Warrior at 200, 300, rims touching. */
const SIX: readonly Point[] = Array.from({ length: 6 }, (_, index) => ({
  x: FEET.x + Math.cos((index * Math.PI) / 3) * 2 * R,
  y: FEET.y + Math.sin((index * Math.PI) / 3) * 2 * R,
}));

describe("the guards that answer (#5601)", () => {
  it("Gladiator's, Deflect Arrows and the Ripostes have onBody and an impact drawn from the hand; Auspicious and Protector's onBody alone", () => {
    for (const id of ANSWERS) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.impact?.casterBounds !== undefined, id).toBe(true);
      if (id === DEFLECT) {
        expect(signature?.impact?.hitBounds !== undefined, id).toBe(true);
      }
      expect(signature?.impact?.emptyTarget, id).toBeUndefined();
      expect(signature?.cast, id).toBeUndefined();
    }
    for (const id of [AUSPICIOUS, PROTECTORS]) {
      expect(signatureOf(id)?.onBody?.end, id).toBeDefined();
      expect(signatureOf(id)?.impact, id).toBeUndefined();
      expect(signatureOf(id)?.cast, id).toBeUndefined();
    }
    expect(getSkill(GLADIATORS)?.elite).toBe(true);
    expect(getSkill(AUSPICIOUS)?.elite).toBe(true);
  });

  it("wear Protector's Defense on the Warrior and its projected block on each ally; no other skill gains a status", () => {
    expect(onBodyOf(OWN)?.skillId).toBe(PROTECTORS);
    expect(onBodyOf(ALLY)?.skillId).toBe(PROTECTORS);
    for (const id of J2) {
      expect(onBodyOf(statusOf(id))?.skillId, id).toBe(id);
    }
    // Only a status with `projectsAura` adds one, and Protector's is the only such.
    const projecting = ownStatusesOf(getSkill(PROTECTORS) ?? Object.create(null));
    expect(projecting).toEqual([OWN, ALLY]);
    expect(findStatusDefinition(ALLY)?.projectsAura).toBeUndefined();
  });

  it("lay the lozenge, slant and hook at the three places as iron-outlined steel, gold-haired on Gladiator's and Auspicious alone", () => {
    for (const id of J2_GUARDS) {
      for (const facing of EIGHT) {
        const drawn = worn(id, onBody(12, { facing }));
        const faces = steel(drawn);
        for (const place of PLACES) {
          expect(
            faces.filter((mark) => placeOf(mark) === place),
            id,
          ).toHaveLength(1);
        }
        expect(coloured(drawn, IRON).length, id).toBeGreaterThan(0);
        expect(coloured(drawn, ELITE_GOLD).length > 0, id).toBe(id !== DEFLECT);
      }
    }
  });

  it("flare the guard marks on a `blocked` beat at the bottom place, one spark, and ring them as taken", () => {
    for (const id of J2_GUARDS) {
      const flare = sparks(worn(id, onBody(12.1, { guardBeat: beat("blocked") })));
      expect(flare, id).toHaveLength(1);
      expect(centreOf(flare).y, id).toBeCloseTo(R + MID, 5);
      expect(sparks(worn(id, onBody(12.1, { guardBeat: beat("missed") }))), id).toHaveLength(0);
      const ring = (frame: OnBodyFrame) => coloured(worn(id, frame), RIM);
      expect(ring(onBody(10 + TAKEN_SECONDS / 2)).length, id).toBeGreaterThan(0);
      expect(ring(onBody(10 + TAKEN_SECONDS)), id).toHaveLength(0);
      expect(ring(onBody(10.05, { reducedMotion: true })), id).toHaveLength(0);
    }
  });

  it("end Gladiator's and Deflect Arrows as B's: spent off a spark with `spentBy`, fade otherwise", () => {
    for (const id of [GLADIATORS, DEFLECT]) {
      expect(sparks(ending(id, onBody(12), 0.5)), id).toHaveLength(0);
      expect(
        sparks(ending(id, onBody(12, { spentBy: "warrior.power-attack" }), 0.2)),
        id,
      ).toHaveLength(1);
    }
  });

  it("hold the point level on the weapon hand's side, opposite the kite, r+5.6..r+11.6 out and 4.5 u up; the bead on Deadly Riposte's alone", () => {
    for (const facing of EIGHT) {
      for (const tall of [14, FIGURE]) {
        const frame = onBody(12, { facing, tall });
        const side = -Math.sign(kiteOn(frame).x - FEET.x);
        for (const id of POINTS) {
          const drawn = worn(id, frame);
          const blade = steel(drawn);
          expect(blade, id).toHaveLength(1);
          for (const p of blade.flatMap((mark) => mark.points)) {
            const out = side * (p.x - FEET.x);
            expect(out, id).toBeGreaterThanOrEqual(R + POINT_IN - 1e-9);
            expect(out, id).toBeLessThanOrEqual(R + POINT_IN + POINT_LONG + 1e-9);
            expect(Math.abs(p.y - (FEET.y - POINT_UP)), id).toBeLessThanOrEqual(1.4 + 1e-9);
          }
          expect(coloured(drawn, IRON).length, id).toBeGreaterThan(0);
          const beads = coloured(drawn, WOUND);
          expect(beads.length > 0, id).toBe(id === DEADLY);
          for (const bead of beads) {
            expect(side * (centreOf([bead]).x + FEET.x - FEET.x), id).toBeCloseTo(
              R + POINT_IN + POINT_LONG,
              5,
            );
          }
        }
      }
    }
  });

  it("bring the point and the Warrior's bracket in with a spark over 150 ms from `startedAt`; none under reduced motion, with no start, or on an ally", () => {
    const arrivals = (id: string, frame: OnBodyFrame) => sparks(worn(id, frame));
    for (const [id, statusId] of [
      [RIPOSTE, "riposte"],
      [DEADLY, "deadly-riposte"],
      [PROTECTORS, OWN],
    ] as const) {
      expect(arrivals(id, onBody(10 + TAKEN_SECONDS / 2, { statusId })).length, id).toBeGreaterThan(
        0,
      );
      expect(arrivals(id, onBody(10 + TAKEN_SECONDS, { statusId })), id).toHaveLength(0);
      expect(arrivals(id, onBody(10.05, { statusId, reducedMotion: true })), id).toHaveLength(0);
      expect(arrivals(id, onBody(10.05, { statusId, startedAt: null })), id).toHaveLength(0);
    }
    expect(arrivals(PROTECTORS, onBody(10.05, { statusId: ALLY }))).toHaveLength(0);
  });

  it("flare the held point at its root on a `blocked` beat, splinters outward, the point staying", () => {
    for (const id of POINTS) {
      const frame = onBody(12.1, { guardBeat: beat("blocked") });
      const side = -Math.sign(kiteOn(frame).x - FEET.x);
      const drawn = worn(id, frame);
      expect(sparks(drawn), id).toHaveLength(1);
      expect(
        steel(drawn).every((mark) => mark.alpha === 1),
        id,
      ).toBe(true);
      for (const p of points(sparks(drawn))) {
        expect(side * (p.x - FEET.x), id).toBeGreaterThan(R);
      }
    }
  });

  it("break Auspicious and the Ripostes on `brokeOn` alone: the flare and the mark at half, else the plain fade, whatever `spentBy` or `endedBySwing` holds", () => {
    for (const id of [AUSPICIOUS, ...POINTS]) {
      const broken = onBody(12.05, { guardBeat: beat("blocked") });
      for (const extra of [
        {},
        { spentBy: id },
        { spentBy: "warrior.sever-artery", endedBySwing: true },
      ]) {
        const drawn = ending(id, { ...broken, ...extra }, 0.1);
        expect(sparks(drawn).length, id).toBeGreaterThan(0);
        const halves = steel(drawn).map((mark) => mark.alpha);
        expect(halves.length, id).toBeGreaterThan(0);
        expect(
          halves.every((alpha) => alpha <= 0.5 + 1e-9),
          id,
        ).toBe(true);
        expect(ending(id, { ...broken, ...extra }, 0.1), id).toEqual(drawn);
        // Past the beat, nothing is left to the end's last frame: no fade after,
        // whether the block landed in the end or a tick before it began.
        for (const before of [0, 0.01, GUARD_BEAT_SECONDS - 0.01]) {
          const start = 12 + before;
          for (const t of [0.9, 0.95, 1 - 1e-6]) {
            const late = {
              ...broken,
              ...extra,
              clock: start + t * (bodyArt(id).end?.seconds ?? 0),
            };
            if (late.clock - 12 >= GUARD_BEAT_SECONDS) {
              expect(ending(id, late, t), `${id} ${String(before)} ${String(t)}`).toEqual([]);
            }
          }
        }
        const faded = ending(id, onBody(12, extra), 0.5);
        expect(sparks(faded), id).toHaveLength(0);
        expect(
          steel(faded).every((mark) => Math.abs(mark.alpha - 0.5) < 1e-9),
          id,
        ).toBe(true);
      }
      expect(ending(id, onBody(12, { reducedMotion: true }), 0.5), id).toEqual([]);
    }
  });

  it("lay the bracket under the feet at r+5.8, its ends turned up; the ally's lighter", () => {
    const own = worn(PROTECTORS, onBody(12, { statusId: OWN }));
    const ally = worn(PROTECTORS, onBody(12, { statusId: ALLY, startedAt: null }));
    for (const drawn of [own, ally]) {
      for (const p of points(drawn)) {
        expect(p.y).toBeGreaterThan(FEET.y + R);
        expect(Math.hypot(p.x - FEET.x, p.y - FEET.y)).toBeLessThanOrEqual(R + BRACKET_OUT + 2);
      }
    }
    const bottom = coloured(own, STEEL)[0]?.points.reduce((a, p) => Math.max(a, p.y), 0);
    expect(bottom).toBeCloseTo(FEET.y + R + BRACKET_OUT, 5);
    expect(own.every((mark) => mark.alpha === 1)).toBe(true);
    expect(ally.every((mark) => Math.abs(mark.alpha - ALLY_ALPHA) < 1e-9)).toBe(true);
    const width = (drawn: readonly Mark[]) =>
      Math.max(...coloured(drawn, STEEL).map((mark) => mark.width));
    expect(width(ally)).toBeLessThan(width(own));
  });

  it("flare an ally's bracket on its own block, splinters down; never the Warrior's", () => {
    const blocked = { guardBeat: beat("blocked"), startedAt: null };
    expect(sparks(worn(PROTECTORS, onBody(12.1, { statusId: OWN, ...blocked })))).toHaveLength(0);
    const flare = worn(PROTECTORS, onBody(12.1, { statusId: ALLY, ...blocked }));
    expect(sparks(flare)).toHaveLength(1);
    // The spark sits on the bracket's bottom; it and its splinters go no higher.
    for (const p of points(flare)) {
      expect(p.y).toBeGreaterThanOrEqual(FEET.y + R + BRACKET_OUT - 6 - 1e-9);
    }
    expect(
      sparks(worn(PROTECTORS, onBody(12.1, { statusId: ALLY, startedAt: null }))),
    ).toHaveLength(0);
    // Ended, the plain fade, the ally's and the Warrior's alike.
    for (const statusId of [OWN, ALLY]) {
      const faded = ending(PROTECTORS, onBody(12.1, { statusId, ...blocked }), 0.5);
      expect(sparks(faded)).toHaveLength(0);
      expect(faded.length).toBeGreaterThan(0);
    }
  });

  it("Gladiator's counter: the lead-in, a gold-haired thrust and A's bite at 1 on each struck hit, no stamp; E's mark on a crit", () => {
    for (const placing of PLACINGS) {
      const drawn = painted(GLADIATORS, land(0.05, {}, placing));
      expect(bites(drawn)).toHaveLength(1);
      expect(coloured(drawn, ELITE_GOLD).length).toBeGreaterThan(0);
      expect(coloured(drawn, CRIT_FLASH)).toEqual([]);
      expect(ground(GLADIATORS, land(0.05, EVERY, placing))).toEqual([]);
    }
    expect(coloured(painted(GLADIATORS, land(0.05)), MOTION).length).toBeGreaterThan(0);
    expect(
      coloured(painted(GLADIATORS, land(0.05, { critical: true })), CRIT_FLASH).length,
    ).toBeGreaterThan(0);
    // The thrust stops on the near rim: nothing past the attacker's centre.
    for (const p of points(painted(GLADIATORS, land(0.05)))) {
      expect(p.x).toBeLessThan(300);
    }
    // An invulnerable attacker takes no damage: no hit struck, nothing drawn.
    expect(painted(GLADIATORS, land(0.05, { damage: 0 }))).toEqual([]);
    expect(painted(GLADIATORS, use(GLADIATORS))).toEqual([]);
  });

  it("the Ripostes' answer: 1H1's slash on each struck hit, the vein on Deadly Riposte's alone with Bleeding", () => {
    const sever = (frame: ImpactFrame) => painted("warrior.sever-artery", frame);
    for (const placing of PLACINGS) {
      for (const field of [{}, { critical: true }]) {
        const plain = land(0.05, field, placing);
        const bled = land(0.05, { ...field, applied: ["bleeding"] }, placing);
        expect(painted(RIPOSTE, plain)).toEqual(sever(plain));
        expect(painted(DEADLY, plain)).toEqual(sever(plain));
        expect(painted(DEADLY, bled)).toEqual(sever(bled));
        expect(painted(RIPOSTE, bled)).toEqual(sever(plain));
      }
    }
    expect(
      coloured(painted(DEADLY, land(0.05, { applied: ["bleeding"] })), DROP_COLOUR).length,
    ).toBeGreaterThan(0);
    for (const id of POINTS) {
      expect(painted(id, use(id)), id).toEqual([]);
    }
  });

  it("Deflect Arrows: one short kinked cut per bled foe, no lead-in, bite, stamp or ring", () => {
    for (const placing of PLACINGS) {
      const drawn = painted(DEFLECT, land(0.05, { applied: ["bleeding"] }, placing));
      expect(lips(drawn)).toHaveLength(1);
      expect(coloured(drawn, STEEL).length).toBeGreaterThan(0);
      expect(bites(drawn)).toEqual([]);
      expect(coloured(drawn, MOTION)).toEqual([]);
      expect(coloured(drawn, SPARK)).toEqual([]);
      expect(ground(DEFLECT, land(0.05, EVERY, placing))).toEqual([]);
      // Bled nothing: no cut, whatever the damage.
      expect(painted(DEFLECT, land(0.05, {}, placing))).toEqual([]);
    }
    // Two bled foes side by side, and a third immune to Bleeding.
    const two = land(
      0.05,
      {},
      {
        hits: [
          hit({ ...ATTACKER, applied: ["bleeding"] }),
          hit({ ...ATTACKER, at: { x: 290, y: 330 }, applied: ["bleeding"] }),
          hit({ ...ATTACKER, at: { x: 290, y: 270 } }),
        ],
      },
    );
    expect(lips(painted(DEFLECT, two))).toHaveLength(2);
    expect(painted(DEFLECT, use(DEFLECT))).toEqual([]);
  });

  it("Deflect Arrows on a bled foe on every side: a cut on most, each on its own foe, none on the floor between them", () => {
    const ring = ringOfFoes(0.05);
    const cuts = lips(painted(DEFLECT, ring));
    expect(cuts.length).toBeGreaterThanOrEqual(4);
    for (const cut of cuts) {
      const c = centreOf([cut]);
      const at = { x: c.x + FEET.x, y: c.y + FEET.y };
      const near = Math.min(
        ...ring.hits.map((each) => Math.hypot(at.x - each.at.x, at.y - each.at.y + each.tall / 2)),
      );
      expect(near).toBeLessThan(R + 8);
    }
  });

  it("change with no amount", () => {
    for (const id of ANSWERS) {
      for (const field of [{}, EVERY]) {
        const plain = painted(id, land(0.05, field));
        expect(painted(id, land(0.05, { ...field, healthLost: 60, damage: 75 })), id).toEqual(
          plain,
        );
      }
    }
    for (const id of J2) {
      expect(worn(id, onBody(12, { endsAt: 30 })), id).toEqual(worn(id, onBody(12)));
    }
  });

  it("under reduced motion, hold one still frame: the answers whole, the marks in place", () => {
    for (const id of ANSWERS) {
      const at = (age: number) => painted(id, land(age, EVERY, { reducedMotion: true }));
      expect(at(0.1), id).toEqual(at(0.01));
      expect(at(0.01).length, id).toBeGreaterThan(0);
    }
    for (const id of J2) {
      const frame = (clock: number) =>
        onBody(clock, { reducedMotion: true, guardBeat: beat("blocked"), statusId: ALLY });
      expect(worn(id, frame(12.2)), id).toEqual(worn(id, frame(12.01)));
    }
  });

  it("paint inside their bounds, worn, flaring, breaking and answering", () => {
    for (const id of J2) {
      const art = bodyArt(id);
      const box = art.bounds(FEET.x, FEET.y, 14, R);
      for (const facing of EIGHT) {
        for (const statusId of [OWN, ALLY]) {
          const frame = onBody(10.05, { facing, statusId, guardBeat: beat("blocked", 10) });
          const drawn = [
            ...worn(id, frame),
            ...ending(id, frame, 0.2),
            ...ending(id, onBody(12), 0.5),
          ];
          for (const p of points(drawn)) {
            expect(
              p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom,
              id,
            ).toBe(true);
          }
        }
      }
    }
    for (const id of ANSWERS) {
      const art = impactOf(id);
      const frames = [
        ...PLACINGS.flatMap((placing) => [land(0.05, EVERY, placing), land(0.15, {}, placing)]),
        ringOfFoes(0.05, { ...EVERY, damage: 1 }),
      ];
      for (const frame of frames) {
        const boxes = [
          art.bounds(frame.at.x, frame.at.y, frame.radius),
          ...frame.hits.flatMap((each) =>
            art.hitBounds === undefined ? [] : [art.hitBounds(each.at)],
          ),
          ...(frame.caster === undefined || art.casterBounds === undefined
            ? []
            : [art.casterBounds(frame.caster)]),
        ];
        // The ring is Deflect Arrows' alone: the others answer one attacker.
        if (frame.hits.length > 1 && id !== DEFLECT) {
          continue;
        }
        for (const p of points(painted(id, frame))) {
          expect(
            boxes.some((b) => p.x >= b.left && p.x <= b.right && p.y >= b.top && p.y <= b.bottom),
            `${id} at ${JSON.stringify(p)}`,
          ).toBe(true);
        }
      }
    }
  });

  it("reach nothing over r+8 of the bearer or a body at melee range in any of the eight directions, on any frame", () => {
    const over = (drawn: readonly Mark[], bodies: readonly { at: Point; tall: number }[]) =>
      points(drawn).filter((p) => bodies.some((body) => overBand(p, body)));
    for (const id of J2) {
      for (const facing of EIGHT) {
        for (const tall of [14, FIGURE]) {
          const bodies = [
            { at: FEET, tall },
            ...EIGHT.map((way) => ({
              at: { x: FEET.x + way.x * 2 * R, y: FEET.y + way.y * 2 * R },
              tall: FIGURE,
            })),
          ];
          for (const statusId of id === PROTECTORS ? [OWN, ALLY] : ["test"]) {
            for (const age of [0.01, 0.05, 0.1, 0.2, 0.24]) {
              for (const reducedMotion of [false, true]) {
                const frame = onBody(10 + age, {
                  facing,
                  tall,
                  statusId,
                  reducedMotion,
                  guardBeat: beat("blocked", 10),
                });
                const where = `${id} ${statusId} facing ${JSON.stringify(facing)}, tall ${String(tall)}, at ${String(age)}`;
                // The guard marks' take is B's ring, held to the bearer's own line as 1J1's
                // tests hold it; the held point's and the bracket's arrivals, to every body.
                const ringed = J2_GUARDS.some((guard) => guard === id);
                const drawn = [
                  ...worn(id, ringed ? { ...frame, startedAt: null } : frame),
                  ...ending(id, frame, age * 4),
                  ...ending(id, { ...frame, guardBeat: undefined }, age * 4),
                ];
                expect(over(drawn, bodies), where).toEqual([]);
                expect(over(worn(id, frame), [{ at: FEET, tall }]), where).toEqual([]);
              }
            }
          }
        }
      }
    }
    // Six allies round the Warrior, each its bracket flaring.
    const six = SIX.map((at) => ({ at, tall: FIGURE }));
    for (const at of [FEET, ...SIX]) {
      const drawn = worn(
        PROTECTORS,
        onBody(10.05, {
          at,
          statusId: at === FEET ? OWN : ALLY,
          tall: FIGURE,
          guardBeat: beat("blocked", 10),
        }),
      );
      expect(over(drawn, [{ at: FEET, tall: FIGURE }, ...six])).toEqual([]);
    }
    // The answers, with every field set, the Warrior west, east, north, south and gone.
    for (const id of ANSWERS) {
      for (const age of [0.01, 0.05, 0.1, 0.15, 0.2, 0.3]) {
        for (const placing of PLACINGS) {
          for (const field of [{}, EVERY]) {
            const frame = land(age, field, placing);
            // As 1H1's tests: a Warrior whose band already covers the attacker's chest
            // (due south at melee range) cannot be cleared at the chest, and is not held.
            const attacker = frame.hits[0] ?? hit();
            const chest = chestAt(attacker.at, attacker.tall);
            const own =
              frame.casterFeet === undefined
                ? undefined
                : { at: frame.casterFeet, tall: CASTER_TALL };
            const bodies = [
              ...frame.hits,
              ...(own === undefined || overBand(chest, own) ? [] : [own]),
            ];
            expect(
              over(painted(id, frame), bodies),
              `${id} at ${String(age)} from ${JSON.stringify(placing.casterFeet)} ${JSON.stringify(field)}`,
            ).toEqual([]);
          }
        }
      }
    }
    // Deflect Arrows with eight bled foes round the Warrior, each cut held, as 1I2's
    // splash, to the bodies whose band its foe's chest is not already in.
    for (const age of [0.01, 0.05, 0.15]) {
      const ring = ringOfFoes(age);
      const own = { at: FEET, tall: CASTER_TALL };
      for (const foe of ring.hits) {
        const chest = chestAt(foe.at, foe.tall);
        const bodies = [...ring.hits, own].filter((each) => each === foe || !overBand(chest, each));
        const alone = {
          ...ring,
          hits: [
            foe,
            ...ring.hits.filter((each) => each !== foe).map((each) => ({ ...each, applied: [] })),
          ],
        };
        expect(over(painted(DEFLECT, alone), bodies), JSON.stringify(foe.at)).toEqual([]);
      }
    }
  });
});
