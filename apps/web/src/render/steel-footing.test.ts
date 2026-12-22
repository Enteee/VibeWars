import { findStatusDefinition } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { signatureOf, type OnBodyFrame, type Point } from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  marks,
  onBody,
  statusOf,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { TRIGGER_GLINT } from "./steel-blows.js";
import { DIM } from "./steel-blocks.js";
import { CLEAT, SOLE, SOLE_IN, TICK } from "./steel-footing.js";
import { BREATH } from "./steel-signets.js";
import { SPEND_SECONDS, TAKEN_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, ENERGY, IRON, overBand, RIM, SPARK, STEEL } from "./steel-vocab.js";

const SIGNET = "warrior.healing-signet";
const BALANCED = "warrior.balanced-stance";
const STEADY = "warrior.steady-stance";
const SOLDIERS = "warrior.soldiers-stance";
const SPEED = "warrior.soldiers-speed";
const FOOTINGS = [BALANCED, STEADY] as const;
const DRILLS = [SOLDIERS, SPEED] as const;
const STANCES = [...FOOTINGS, ...DRILLS] as const;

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

const steel = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.colour === STEEL && mark.name !== "strokePoints");
const sparks = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.colour === SPARK);

/** `p`'s angle round the feet off screen down, rad, and its distance past the rim. */
function polar(p: Point): { off: number; past: number } {
  const angle = Math.atan2(p.y - FEET.y, p.x - FEET.x);
  const off = Math.abs(Math.atan2(Math.sin(angle - Math.PI / 2), Math.cos(angle - Math.PI / 2)));
  return { off, past: Math.hypot(p.x - FEET.x, p.y - FEET.y) - R };
}

describe("the worn footing (#5616)", () => {
  it("maps the four stances to onBody from their own status, Steady with A's glint; Healing Signet C's breath alone", () => {
    for (const id of STANCES) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      expect(signature?.groundPulse, id).toBeUndefined();
      expect(signature?.impact?.emptyTarget, id).toBeUndefined();
      expect(signature?.impact !== undefined, id).toBe(id === STEADY);
      expect(statusOf(id)).toBe(id.slice("warrior.".length));
    }
    const glint = signatureOf(STEADY)?.impact;
    expect(glint?.energyOnly).toBe(true);
    const hand = { x: 200, y: 260 };
    expect(glint?.casterBounds?.(hand)).toEqual(TRIGGER_GLINT.casterBounds?.(hand));
    expect(glint?.casterBounds?.(hand)).toBeDefined();
    const signet = signatureOf(SIGNET);
    expect(signet?.impact).toBe(BREATH);
    expect(signet?.onBody).toBeUndefined();
    expect(signet?.cast).toBeUndefined();
    expect(signet?.groundPulse).toBeUndefined();
  });

  it("lays the sole within ±0.38 rad of screen down, r+0.2..r+3.6, whatever the facing", () => {
    for (const id of FOOTINGS) {
      const south = points(worn(id, onBody(12)));
      expect(south.length, id).toBeGreaterThan(0);
      for (const facing of EIGHT) {
        const painted = points(worn(id, onBody(12, { facing })));
        expect(painted, id).toEqual(south);
        for (const p of painted) {
          const { off, past } = polar(p);
          expect(off, id).toBeLessThanOrEqual(SOLE + 1e-9);
          expect(past, id).toBeGreaterThanOrEqual(SOLE_IN - 1e-9);
          expect(past, id).toBeLessThanOrEqual(CLEAT + 1e-9);
        }
      }
    }
  });

  it("is iron-outlined steel: Balanced's two cleats, Steady's one anchor and gold hairline, distinct in data", () => {
    const balanced = worn(BALANCED, onBody(12, { startedAt: null }));
    const steady = worn(STEADY, onBody(12, { startedAt: null }));
    // The sole and its cleats.
    expect(steel(balanced)).toHaveLength(3);
    expect(steel(steady)).toHaveLength(2);
    for (const painted of [balanced, steady]) {
      expect(painted.some((mark) => mark.colour === IRON)).toBe(true);
    }
    expect(balanced.some((mark) => mark.colour === ELITE_GOLD)).toBe(false);
    expect(steady.some((mark) => mark.colour === ELITE_GOLD)).toBe(true);
    expect(points(balanced)).not.toEqual(points(steady));
  });

  it("drills B's teeth, the middle gold-haired, and B's stride, no hairline, folded standing", () => {
    const teeth = worn(SOLDIERS, onBody(12, { startedAt: null, worn: [SHOUT] }));
    expect(steel(teeth)).toHaveLength(3);
    expect(teeth.some((mark) => mark.colour === ELITE_GOLD)).toBe(true);
    const standing = worn(SPEED, onBody(12, { startedAt: null, worn: [SHOUT] }));
    const moving = worn(
      SPEED,
      onBody(12, { startedAt: null, worn: [SHOUT], moving: { x: 0, y: -1 } }),
    );
    expect(standing.some((mark) => mark.colour === ELITE_GOLD)).toBe(false);
    expect(steel(standing)).toHaveLength(1);
    expect(steel(moving)).toHaveLength(2);
    expect(sparks(standing)).toHaveLength(1);
    expect(sparks(moving)).toHaveLength(1);
  });

  it("lights the drill with a shout or chant worn, a tick on each tip; at 40% and no tick with neither, never by an enchantment", () => {
    expect(findStatusDefinition(SHOUT)?.category).toBe("shout");
    expect(findStatusDefinition(CHANT)?.category).toBe("chant");
    expect(findStatusDefinition(ENCHANTMENT)?.category).toBe("enchantment");
    for (const id of DRILLS) {
      const at = (wearing: string[]) => worn(id, onBody(12, { startedAt: null, worn: wearing }));
      for (const wearing of [[], [ENCHANTMENT], ["balanced-stance"]]) {
        const dim = at(wearing);
        expect(dim.length, id).toBeGreaterThan(0);
        expect(
          dim.every((mark) => Math.abs(mark.alpha - DIM) < 1e-9),
          id,
        ).toBe(true);
        expect(sparks(dim), id).toHaveLength(0);
      }
      for (const wearing of [[SHOUT], [CHANT], [ENCHANTMENT, SHOUT], [SHOUT, CHANT]]) {
        const lit = at(wearing);
        expect(
          lit.every((mark) => mark.alpha === 1),
          id,
        ).toBe(true);
        expect(sparks(lit).length, id).toBe(id === SOLDIERS ? 3 : 1);
      }
    }
    // The footing never dims.
    for (const id of FOOTINGS) {
      expect(worn(id, onBody(12)).every((mark) => mark.alpha === 1)).toBe(true);
    }
  });

  it("rings the band as taken, 150 ms from `startedAt`; never under reduced motion or with no start", () => {
    for (const id of STANCES) {
      const ring = (frame: OnBodyFrame) => worn(id, frame).filter((mark) => mark.colour === RIM);
      expect(ring(onBody(10 + TAKEN_SECONDS / 2)).length, id).toBeGreaterThan(0);
      expect(ring(onBody(10 + TAKEN_SECONDS)), id).toHaveLength(0);
      expect(ring(onBody(10.05, { reducedMotion: true })), id).toHaveLength(0);
      expect(ring(onBody(10.05, { startedAt: null })), id).toHaveLength(0);
    }
  });

  it("ends as B's: the fade from the mark's own alpha with no `spentBy`, the spend off a spark with it", () => {
    for (const id of STANCES) {
      const last = onBody(12);
      const faded = ending(id, last, 0.5);
      expect(faded.length, id).toBeGreaterThan(0);
      expect(sparks(faded), id).toHaveLength(0);
      expect(ending(id, last, 1), id).toHaveLength(0);
      const spent = { ...last, spentBy: "warrior.power-attack" };
      expect(sparks(ending(id, spent, 0.2)), id).toHaveLength(1);
      expect(ending(id, spent, SPEND_SECONDS / 0.3), id).toHaveLength(0);
    }
    // A dim drill fades from 40%, never flashing to full.
    for (const id of DRILLS) {
      const faded = ending(id, onBody(12), 0.5);
      expect(faded.every((mark) => Math.abs(mark.alpha - DIM * 0.5) < 1e-9)).toBe(true);
      const lit = ending(id, onBody(12, { worn: [SHOUT] }), 0.5);
      expect(lit.every((mark) => Math.abs(mark.alpha - 0.5) < 1e-9)).toBe(true);
    }
    // A sole fades as itself.
    for (const id of FOOTINGS) {
      expect(points(ending(id, onBody(12), 0.5))).toEqual(
        points(worn(id, onBody(12, { startedAt: null }))),
      );
    }
  });

  it("under reduced motion, holds the marks still: no take, the dim drill a state", () => {
    for (const id of STANCES) {
      for (const wearing of [[], [SHOUT]]) {
        const at = (clock: number) =>
          worn(id, onBody(clock, { reducedMotion: true, worn: wearing }));
        expect(at(10.01), id).toEqual(at(13));
      }
    }
  });

  it("changes with no amount: the same marks however long it has left", () => {
    for (const id of STANCES) {
      expect(worn(id, onBody(12, { endsAt: 30 }))).toEqual(worn(id, onBody(12)));
    }
  });

  it("paints inside its bounds, worn, taken and ending, facing and moving every way", () => {
    for (const id of STANCES) {
      const box = bodyArt(id).bounds(FEET.x, FEET.y, 14, R);
      for (const facing of EIGHT) {
        for (const moving of [undefined, facing, { x: -facing.y, y: facing.x }]) {
          const frame = onBody(10.05, { facing, moving, worn: [SHOUT] });
          const painted = [
            ...worn(id, frame),
            ...ending(id, { ...frame, spentBy: "warrior.frenzy" }, 0.2),
            ...ending(id, frame, 0.5),
          ];
          for (const p of points(painted)) {
            expect(p.x >= box.left && p.x <= box.right, id).toBe(true);
            expect(p.y >= box.top && p.y <= box.bottom, id).toBe(true);
          }
        }
      }
    }
  });

  it("reaches nothing over r+8 of the bearer, facing every way; the sole under a body at melee range all round, the drill under the one it faces", () => {
    const over = (painted: readonly Mark[], bodies: readonly { at: Point; tall: number }[]) =>
      points(painted).filter((p) => bodies.some((body) => overBand(p, body)));
    const near = (way: Point) => ({
      at: { x: FEET.x + way.x * 2 * R, y: FEET.y + way.y * 2 * R },
      tall: FIGURE,
    });
    for (const id of STANCES) {
      for (const facing of EIGHT) {
        for (const moving of [undefined, facing]) {
          for (const tall of [14, FIGURE]) {
            const bearer = { at: FEET, tall };
            for (const age of [0.01, 0.05, 0.1, 0.2]) {
              const frame = onBody(10 + age, { facing, moving, tall, worn: [SHOUT] });
              const where = `${id} facing ${JSON.stringify(facing)}, tall ${String(tall)}, at ${String(age)}`;
              // The marks, the take and the fade, under the bearer's own line: the sole on any
              // body, the drill, B's teeth and stride in B's place, over a standing figure.
              const own = [...worn(id, frame), ...ending(id, frame, age * 4)];
              if (tall === FIGURE || id === BALANCED || id === STEADY) {
                expect(over(own, [bearer]), "own " + where).toEqual([]);
              }
              // B's spend, unchanged, as B holds it: its spark always (dim, so no tick is
              // taken for it), the thrown marks over a standing figure.
              const spend = ending(id, { ...frame, spentBy: "warrior.frenzy" }, age * 4);
              const spark = sparks(
                ending(id, { ...frame, worn: [], spentBy: "warrior.frenzy" }, age * 4),
              );
              expect(over(spark, [bearer]), "spark " + where).toEqual([]);
              if (tall === FIGURE) {
                expect(over(spend, [bearer]), where).toEqual([]);
              }
              const still = [...worn(id, { ...frame, startedAt: null }), ...ending(id, frame, age)];
              // The sole under every neighbour. The drill keeps B's place: the teeth under the
              // body faced; the stride, behind `facing`, lies on the bearer's own upper figure
              // facing south, where a southern neighbour's line already crosses it.
              const faced = id === SPEED && facing.y > 0.5 ? [] : [near(facing)];
              const bodies = id === BALANCED || id === STEADY ? EIGHT.map(near) : faced;
              expect(over(still, bodies), "still " + where).toEqual([]);
            }
          }
        }
      }
    }
  });

  it("keeps the tick small: six points, 1.6 u, spark-white", () => {
    const tick = sparks(worn(SOLDIERS, onBody(12, { startedAt: null, worn: [SHOUT] })));
    expect(tick).toHaveLength(3);
    for (const mark of tick) {
      expect(mark.points).toHaveLength(12);
      const xs = mark.points.map((p) => p.x);
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThanOrEqual(TICK + 1e-9);
    }
  });
});

describe("Steady Stance's stop and Healing Signet's breath (#5616)", () => {
  it("glints Steady's stop only on the trigger's message with `energy`, nothing on the use's own", () => {
    const impact = signatureOf(STEADY)?.impact;
    const painted = (energy: boolean): Mark[] => {
      const land = strike(0.15, { radius: R, energy, hits: [] });
      return marks((painter) => {
        impact?.paintGround(painter, land);
        impact?.paintAir(painter, land);
      });
    };
    expect(painted(true).some((mark) => mark.colour === ENERGY)).toBe(true);
    expect(painted(false)).toHaveLength(0);
  });

  it("breathes only on a hit with `healed >= 1`; nothing at full health, the strike at the caster with no hit", () => {
    const at = { x: 200, y: 300 };
    const breath = (frame: Parameters<typeof BREATH.paintAir>[1]) =>
      marks((painter) => {
        BREATH.paintGround(painter, frame);
        BREATH.paintAir(painter, frame);
      });
    const impact = signatureOf(SIGNET)?.impact;
    expect(impact).toBe(BREATH);
    expect(breath(strike(0.1, { at, hits: [hit({ at, healed: 40, damage: 0 })] })).length).toBe(
      breath(strike(0.1, { at, hits: [hit({ at, healed: 1, damage: 0 })] })).length,
    );
    expect(
      breath(strike(0.1, { at, hits: [hit({ at, healed: 40, damage: 0 })] })).length,
    ).toBeGreaterThan(0);
    expect(breath(strike(0.1, { at, hits: [hit({ at, healed: 0, damage: 0 })] }))).toEqual([]);
    expect(breath(strike(0.1, { at, hits: [] }))).toEqual([]);
  });
});
