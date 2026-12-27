import type { CreatureLook } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import {
  callReach,
  isRisenLook,
  MINION_STAGGER,
  paintRot,
  RISEN_LOOKS,
  riseDelays,
  risenChanges,
  summonedLeft,
  rotDrips,
  struckBody,
  type RisenBody,
  type RisenFrame,
  type RisenLook,
} from "./dark-risen.js";
import {
  castCorpses,
  signatureOf,
  type CastFrame,
  type CorpseBody,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { bodyArt, bodyShapes, marks, onBody, seen } from "./signatures/test-support.js";
import { stackBadge } from "./sprite-stack.js";

/** The slice's seven, and the hooks the card gives each (#5407). */
const HOOKS = {
  "necromancer.animate-bone-horror": ["cast"],
  "necromancer.animate-bone-minions": ["cast"],
  "necromancer.animate-bone-fiend": ["cast"],
  "necromancer.animate-vampiric-horror": ["cast"],
  "necromancer.animate-shambling-horror": ["cast"],
  "necromancer.animate-flesh-golem": ["cast"],
  "necromancer.aura-of-the-lich": ["cast", "onBody"],
} as const;

const LOOKS = Object.keys(RISEN_LOOKS) as RisenLook[];

function corpse(x: number, y: number, at: Partial<CorpseBody> = {}): CorpseBody {
  return {
    position: { x, y },
    layer: 0,
    dead: true,
    exploited: false,
    creatureLook: undefined,
    ...at,
  };
}

function body(id: string, look: CreatureLook | undefined, at: Partial<RisenBody> = {}): RisenBody {
  return {
    id,
    position: { x: 100, y: 100 },
    layer: 0,
    radius: 12,
    creatureLook: look,
    dead: false,
    ...at,
  };
}

function cast(progress: number, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 100, y: 80 },
    feet: { x: 100, y: 100 },
    facing: { x: 1, y: 0 },
    beat: { phase: "casting", skillId: "x", progress, seconds: 1 },
    corpses: [{ x: 220, y: 140 }],
    clock: 3,
    reducedMotion: false,
    seed: 5,
    ...at,
  };
}

function risen(t: number, at: Partial<RisenFrame> = {}): RisenFrame {
  return {
    at: { x: 300, y: 300 },
    radius: 12,
    team: 0x3366cc,
    t,
    reducedMotion: false,
    seed: 9,
    ...at,
  };
}

/** Every point `paint` draws, its widths and radii out. */
function pointsOf(paint: (painter: SignaturePainter) => void): Point[] {
  return marks(paint).flatMap((mark) => {
    const grow = mark.name === "fillCircle" ? 0 : mark.width / 2;
    return mark.points.flatMap((point) => [
      { x: point.x - grow, y: point.y - grow },
      { x: point.x + grow, y: point.y + grow },
    ]);
  });
}

describe("Death Magic, the rise and the vanish (#5407)", () => {
  it.each(Object.entries(HOOKS))("%s has the card's hooks", (id, hooks) => {
    const signature = signatureOf(id);
    expect(signature).toBeDefined();
    for (const hook of ["cast", "onBody", "impact", "projectile", "groundPulse", "groundAura"]) {
      expect(signature?.[hook as keyof typeof signature] !== undefined, `${id} ${hook}`).toBe(
        (hooks as readonly string[]).includes(hook),
      );
    }
  });

  describe("castCorpses", () => {
    const feet = { x: 0, y: 0 };
    it("picks the nearest fresh corpse, or every one nearest first", () => {
      const bodies = [corpse(50, 0), corpse(10, 0), corpse(30, 0)];
      expect(castCorpses(bodies, feet, 0, 100, false)).toEqual([{ x: 10, y: 0 }]);
      expect(castCorpses(bodies, feet, 0, 100, true)).toEqual([
        { x: 10, y: 0 },
        { x: 30, y: 0 },
        { x: 50, y: 0 },
      ]);
    });

    it("takes a corpse on the radius, none past it", () => {
      expect(castCorpses([corpse(100, 0)], feet, 0, 100, false)).toHaveLength(1);
      expect(castCorpses([corpse(100.5, 0)], feet, 0, 100, false)).toEqual([]);
    });

    it("leaves out another layer, the exploited, the living and every creature but a golem", () => {
      expect(castCorpses([corpse(10, 0, { layer: 1 })], feet, 0, 100, true)).toEqual([]);
      expect(castCorpses([corpse(10, 0, { exploited: true })], feet, 0, 100, true)).toEqual([]);
      expect(castCorpses([corpse(10, 0, { dead: false })], feet, 0, 100, true)).toEqual([]);
      expect(
        castCorpses([corpse(10, 0, { creatureLook: "bone-horror" })], feet, 0, 100, true),
      ).toEqual([]);
      expect(
        castCorpses([corpse(10, 0, { creatureLook: "flesh-golem" })], feet, 0, 100, true),
      ).toEqual([{ x: 10, y: 0 }]);
    });
  });

  describe("risenChanges", () => {
    const team = (): number => 0xffffff;
    it("sees no arrivals in a scene's first snapshot", () => {
      const first = risenChanges(undefined, [body("a", "bone-horror")], team);
      expect(first.arrived).toEqual([]);
      expect(first.left).toEqual([]);
      expect([...first.seen.keys()]).toEqual(["a"]);
    });

    it("finds an arrival and a departure, where it last stood", () => {
      const before = risenChanges(
        undefined,
        [body("a", "shambling-horror", { position: { x: 40, y: 60 } })],
        team,
      ).seen;
      const after = risenChanges(before, [body("b", "jagged-horror")], team);
      expect(after.arrived.map((actor) => actor.id)).toEqual(["b"]);
      expect(after.left).toEqual([
        expect.objectContaining({ look: "shambling-horror", position: { x: 40, y: 60 } }),
      ]);
    });

    it("ignores bodies, a beast, a spirit and a dead golem", () => {
      const before = risenChanges(undefined, [], team).seen;
      const after = risenChanges(
        before,
        [
          body("p", undefined),
          body("q", "beast"),
          body("s", "binding-spirit"),
          body("g", "flesh-golem", { dead: true }),
        ],
        team,
      );
      expect(after.arrived).toEqual([]);
      expect(isRisenLook("beast")).toBe(false);
      expect(LOOKS).toHaveLength(7);
    });

    it("staggers a second bone minion out of the same corpse, not a far one", () => {
      expect(
        riseDelays([
          body("a", "bone-minion"),
          body("b", "bone-minion", { position: { x: 110, y: 100 } }),
          body("c", "bone-minion", { position: { x: 400, y: 100 } }),
          body("d", "bone-horror", { position: { x: 101, y: 100 } }),
        ]),
      ).toEqual([0, MINION_STAGGER, 0, 0]);
    });
  });

  describe("a minion or a spirit that left (#5408, #6035)", () => {
    const minion = body("m", "bone-minion", { position: { x: 40, y: 60 } });
    const foe = body("f", undefined);

    it("is remembered where it last stood, dead or alive, and no player or beast", () => {
      const corpse = body("c", "bone-horror", { dead: true });
      const spirits = [body("n", "nature-spirit"), body("b", "binding-spirit")];
      const left = summonedLeft([minion, corpse, foe, body("w", "beast"), ...spirits], []);
      expect([...left.keys()]).toEqual(["m", "c", "n", "b"]);
      expect(left.get("m")?.position).toEqual({ x: 40, y: 60 });
      expect(summonedLeft([minion], [minion]).size).toBe(0);
    });

    it("is what Taste of Death lands on when it left in the snapshot before its message", () => {
      // The minion the strike killed is gone from the snapshot the message is read with.
      const left = summonedLeft([minion, foe], [foe]);
      expect(struckBody("m", [foe], left, false)).toEqual({ body: minion, gone: true });
      expect(struckBody("f", [foe], left, false)).toEqual({ body: foe, gone: false });
    });

    it("is looked up once: not when the strike already saw it, nor when it never was", () => {
      const left = summonedLeft([minion], []);
      expect(struckBody("m", [], left, true)).toBeUndefined();
      expect(struckBody("x", [], left, false)).toBeUndefined();
    });
  });

  describe("the rise and the vanish", () => {
    const beats = LOOKS.flatMap((look) => [
      [look, "rise"],
      [look, "vanish"],
    ]) as [RisenLook, "rise" | "vanish"][];

    it.each(beats)("%s %s: its bounds hold everything it paints", (look, which) => {
      const art = RISEN_LOOKS[look][which];
      for (const reducedMotion of [false, true]) {
        for (let t = 0; t <= 1; t += 0.05) {
          const frame = risen(t, { reducedMotion });
          const box = art.bounds(frame.at.x, frame.at.y, frame.radius);
          for (const point of pointsOf((painter) => {
            art.paintGround(painter, frame);
            art.paintAir(painter, frame);
          })) {
            expect(point.x, `${look} ${which} ${String(t)}`).toBeGreaterThanOrEqual(box.left);
            expect(point.x).toBeLessThanOrEqual(box.right);
            expect(point.y, `${look} ${which} ${String(t)}`).toBeGreaterThanOrEqual(box.top);
            expect(point.y).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    });

    it.each(beats)("%s %s: reduced motion holds its middle frame", (look, which) => {
      const art = RISEN_LOOKS[look][which];
      const paint = (frame: RisenFrame) => (painter: SignaturePainter) => {
        art.paintGround(painter, frame);
        art.paintAir(painter, frame);
      };
      const still = seen(paint(risen(0.1, { reducedMotion: true })));
      expect(still.length).toBeGreaterThan(0);
      expect(seen(paint(risen(0.9, { reducedMotion: true })))).toEqual(still);
    });

    it("a rise ends standing, a vanish ends with nothing left", () => {
      for (const look of LOOKS) {
        const { rise, vanish } = RISEN_LOOKS[look];
        expect(rise.seconds).toBe(0.4);
        expect(vanish.seconds).toBe(0.5);
        expect(seen((painter) => rise.paintAir(painter, risen(0.95))).length).toBeGreaterThan(0);
        expect(
          seen((painter) => {
            vanish.paintGround(painter, risen(1));
            vanish.paintAir(painter, risen(1));
          }),
        ).toEqual([]);
      }
    });
  });

  describe("the call", () => {
    const art = signatureOf("necromancer.animate-bone-horror")?.cast;
    const lich = signatureOf("necromancer.aura-of-the-lich")?.cast;

    it("runs 70% of the way in the first 0.7 s, the rest as the cast lets go", () => {
      expect(callReach(cast(0.35))).toBeCloseTo(0.35);
      expect(callReach(cast(0.7))).toBeCloseTo(0.7);
      expect(callReach(cast(0.85))).toBeCloseTo(0.85);
      const twoSeconds = cast(0, {
        beat: { phase: "casting", skillId: "x", progress: 0.35, seconds: 2 },
      });
      expect(callReach(twoSeconds)).toBeCloseTo(0.7);
      expect(callReach(cast(0.1, { reducedMotion: true }))).toBe(1);
      expect(callReach(cast(0, { beat: { phase: "released", skillId: "x", since: 0 } }))).toBe(1);
      expect(
        callReach(cast(0, { beat: { phase: "stopped", skillId: "x", since: 0, progress: 0.5 } })),
      ).toBeUndefined();
    });

    it("reaches its corpse; with none, only the hand's smoke", () => {
      const drawn = (frame: CastFrame): Point[] =>
        pointsOf((painter) => {
          art?.paintGround(painter, frame);
          art?.paintAir(painter, frame);
        });
      const far = (points: Point[]): number => Math.max(...points.map((point) => point.x));
      const released = { phase: "released", skillId: "x", since: 0.05 } as const;
      expect(far(drawn(cast(0, { beat: released })))).toBeGreaterThan(215);
      expect(far(drawn(cast(0.5)))).toBeLessThan(200);
      expect(far(drawn(cast(0.5, { corpses: [] })))).toBeLessThan(120);
    });

    it("Aura of the Lich sends one tendril per corpse", () => {
      const corpses = [
        { x: 220, y: 140 },
        { x: -20, y: 160 },
        { x: 100, y: -60 },
      ];
      const frame = cast(0, { beat: { phase: "released", skillId: "x", since: 0 }, corpses });
      const points = pointsOf((painter) => lich?.paintGround(painter, frame));
      for (const at of corpses) {
        expect(
          points.some((point) => Math.hypot(point.x - at.x, point.y - at.y) < 3),
          String(at.x),
        ).toBe(true);
      }
    });
  });

  it("drips one per pip of the rot, four at most", () => {
    expect([0, -1, -3, -7, 2].map(rotDrips)).toEqual([0, 1, 3, 4, 0]);
    const drips = (count: number): number =>
      seen((painter) => paintRot(painter, { x: 0, y: 0 }, "bone-horror", count, 4, true, 1)).length;
    expect(drips(0)).toBe(0);
    expect(drips(3)).toBe(drips(1) * 3);
  });

  it("the crown stays inside r+6 over the master's top, grown in or growing", () => {
    const crown = bodyArt("necromancer.aura-of-the-lich");
    for (const radius of [6, 14, 40]) {
      for (const tall of [radius, radius * 3]) {
        for (const clock of [10.1, 10.3, 12]) {
          for (const reducedMotion of [false, true]) {
            const frame = onBody(clock, { radius, tall, startedAt: 10, reducedMotion });
            const shapes = bodyShapes(crown, frame);
            expect(shapes.length).toBeGreaterThan(0);
            const label = `${String(radius)} ${String(tall)} ${String(clock)}`;
            for (const shape of shapes) {
              const [cx = 0, cy = 0, round = 0] = shape.args;
              const xs =
                shape.name === "fillCircle"
                  ? [cx - round, cx + round]
                  : shape.args.filter((_, index) => index % 2 === 0);
              const ys =
                shape.name === "fillCircle"
                  ? [cy - round]
                  : shape.args.filter((_, index) => index % 2 === 1);
              expect(Math.min(...ys), label).toBeGreaterThanOrEqual(300 - tall - 6);
              expect(Math.min(...xs), label).toBeGreaterThanOrEqual(200 - radius - 6);
              expect(Math.max(...xs), label).toBeLessThanOrEqual(200 + radius + 6);
            }
          }
        }
      }
    }
  });

  it("the crown's two horns flank the stack badge and its smoke shows under it (#5435)", () => {
    const crown = bodyArt("necromancer.aura-of-the-lich");
    for (const radius of [6, 14, 40]) {
      for (const tall of [radius, radius * 3]) {
        for (const clock of [10.3, 12]) {
          const frame = onBody(clock, { radius, tall, startedAt: 10 });
          const badge = stackBadge(radius, tall / radius);
          const centre = { x: 200, y: 300 - badge.rise };
          // The disc the arena paints, its rim included.
          const disc = badge.radius + 1;
          const shapes = bodyShapes(crown, frame);
          const horns = shapes.filter((shape) => shape.name === "fillTriangle");
          const label = `${String(radius)} ${String(tall)} ${String(clock)}`;
          expect(horns, label).toHaveLength(2);
          for (const horn of horns) {
            const [ax = 0, ay = 0, bx = 0, by = 0, tx = 0, ty = 0] = horn.args;
            // Every corner and every edge's midpoint stands outside the disc.
            for (const [px, py] of [
              [ax, ay],
              [bx, by],
              [tx, ty],
              [(ax + bx) / 2, (ay + by) / 2],
              [(bx + tx) / 2, (by + ty) / 2],
              [(ax + tx) / 2, (ay + ty) / 2],
            ] as const) {
              expect(Math.hypot(px - centre.x, py - centre.y), label).toBeGreaterThan(disc);
            }
          }
          const smoke = shapes.filter((shape) => shape.name === "fillCircle");
          expect(smoke.length, label).toBeGreaterThan(0);
          for (const puff of smoke) {
            const [, cy = 0, round = 0] = puff.args;
            expect(cy - round, label).toBeGreaterThanOrEqual(centre.y + disc);
          }
        }
      }
    }
  });
});
