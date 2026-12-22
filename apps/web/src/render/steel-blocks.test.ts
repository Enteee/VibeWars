import { findStatusDefinition } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { GUARD_BEAT_SECONDS, type GuardBeat } from "./guard-beats.js";
import { signatureOf, type OnBodyFrame, type Point } from "./skill-signatures.js";
import { bodyArt, marks, onBody, statusOf, strike, type Mark } from "./signatures/test-support.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { DIM, FLANK, MID, PLACES } from "./steel-blocks.js";
import { SPEND_SECONDS, TAKEN_SECONDS } from "./steel-stances.js";
import { ENERGY, IRON, overBand, RIM, SPARK, STEEL } from "./steel-vocab.js";

const GUARDS = [
  "warrior.disciplined-stance",
  "warrior.defensive-stance",
  "warrior.shield-stance",
  "warrior.soldiers-defense",
  "warrior.bonettis-defense",
  "warrior.wary-stance",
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

  it("are iron-outlined steel, and six distinct outlines in data", () => {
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
