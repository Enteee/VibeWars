import { describe, expect, it } from "vitest";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import {
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
  signatureOf,
} from "./skill-signatures.js";
import {
  boonLight,
  castHand,
  gripCleanse,
  handCast,
  lidLight,
  price,
  spout,
} from "./spirit-heal-vocab.js";
import { HEAL_SECONDS } from "./spirit-heals.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import { ASH_DARK, ASH_PALE, SPIRIT_CORE, SPIRIT_GREEN } from "./spirit-vocab.js";

const SIX = [
  "ritualist.mend-body-and-soul",
  "ritualist.spirit-light",
  "ritualist.wielders-boon",
  "ritualist.mending-grip",
  "ritualist.soothing-memories",
  "ritualist.ghostmirror-light",
] as const;
type Six = (typeof SIX)[number];
const REMOVING: readonly Six[] = ["ritualist.mend-body-and-soul", "ritualist.mending-grip"];

/** Eight directions round the compass, up-right among them. */
const COMPASS: readonly Point[] = Array.from({ length: 8 }, (_, index) => {
  const a = (index / 8) * 2 * Math.PI;
  return { x: Math.cos(a), y: Math.sin(a) };
});
/** A player, a short creature and the tallest body. */
const BODIES = [{ tall: 28 }, { tall: 12 }, { tall: TALLEST_BODY }];

function signature(id: Six) {
  const found = RITUALIST_SIGNATURES[id];
  if (found?.cast === undefined || found.impact === undefined) {
    throw new Error(`${id} lacks a hook`);
  }
  return { cast: found.cast, impact: found.impact };
}

function struck(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** The ally the heal was cast on, at 300, 300, a player. */
const ally = (at: Partial<ImpactHit> = {}): ImpactHit => hit({ damage: 0, targeted: true, ...at });

function land(id: Six, age: number, at: Partial<ImpactFrame> = {}): Mark[] {
  return struck(signature(id).impact, strike(age, at));
}

const settledAge = HEAL_SECONDS * 0.9;

/** The spout's pale fall. */
const spouted = (all: Mark[]): boolean =>
  all.some((m) => m.name === "strokePoints" && m.colour === ASH_PALE && m.width === 1.1);
/** The run's dark underline: one per trail. */
const trails = (all: Mark[]): number =>
  all.filter((m) => m.name === "lineBetween" && m.colour === ASH_DARK && m.width === 1.6).length;
/** The mend's green risers: two per climb. */
const climbs = (all: Mark[]): number =>
  all.filter((m) => m.name === "lineBetween" && m.colour === SPIRIT_GREEN).length / 2;
/** The price's ring. */
const priced = (all: Mark[]): boolean =>
  all.some((m) => m.name === "strokePoints" && m.colour === ASH_DARK && m.width === 1.4);
/** The boon's fork. */
const forked = (all: Mark[]): boolean =>
  all.some((m) => m.name === "lineBetween" && m.colour === SPIRIT_CORE && m.width === 1.6);
/** The grip's dark point. */
const gripped = (all: Mark[]): boolean =>
  all.some((m) => m.name === "fillCircle" && m.colour === ASH_DARK && m.width === 1.8);
/** The lid's lit rim. */
const lidLit = (all: Mark[]): boolean =>
  all.some((m) => m.name === "strokePoints" && m.colour === SPIRIT_CORE);
const flakes = (all: Mark[]): number => all.filter((m) => m.name === "fillPoints").length;

function inside(box: Box, all: Mark[]): boolean {
  return all.every((mark) =>
    mark.points.every(
      (p) => p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom,
    ),
  );
}

/** The highest point any mark reaches, world y. */
const highest = (all: Mark[]): number =>
  all.reduce((top, mark) => Math.min(top, ...mark.points.map((p) => p.y)), Infinity);

describe("Restoration board E, the hand heals (#5618)", () => {
  it("gives the six a cast and an impact that names the ally and declares both ends", () => {
    for (const id of SIX) {
      const { cast, impact } = signature(id);
      expect(signatureOf(id)?.impact).toBe(impact);
      expect(cast).toBeDefined();
      expect(impact.emptyTarget).toBe(true);
      expect(impact.removalHits === true).toBe(REMOVING.includes(id));
      expect(typeof impact.casterBounds).toBe("function");
      expect(typeof impact.hitBounds).toBe("function");
    }
  });

  describe("the run", () => {
    it("spouts, runs and climbs an ally a heal landed on", () => {
      for (const id of SIX) {
        const all = land(id, settledAge, { hits: [ally({ healed: 1 })] });
        expect(spouted(all)).toBe(true);
        expect(trails(all)).toBe(1);
        expect(climbs(all)).toBe(1);
      }
    });

    it("runs to an ally at full Health without a climb", () => {
      for (const id of SIX) {
        const all = land(id, settledAge, { hits: [ally()] });
        expect(spouted(all)).toBe(true);
        expect(trails(all)).toBe(1);
        expect(climbs(all)).toBe(0);
      }
    });

    it("never sizes anything by the amount", () => {
      for (const id of SIX) {
        const small = land(id, 0.5, { hits: [ally({ healed: 1, healedFor: 5 })], casterPaid: 1 });
        const big = land(id, 0.5, { hits: [ally({ healed: 1, healedFor: 500 })], casterPaid: 500 });
        expect(big).toEqual(small);
      }
    });
  });

  describe("the helpers", () => {
    it("Mend Body and Soul cleanses one flake per removal, two at most", () => {
      const id = "ritualist.mend-body-and-soul";
      const count = (removedIds: string[]) =>
        flakes(land(id, settledAge, { hits: [ally({ removed: removedIds.length, removedIds })] }));
      expect(count(["bleeding"])).toBe(count([]) + 1);
      expect(count(["bleeding", "poison"])).toBe(count([]) + 2);
      expect(count(["bleeding", "poison", "weakness"])).toBe(count([]) + 2);
    });

    it("Spirit Light pays the price only when the caster paid", () => {
      const id = "ritualist.spirit-light";
      const at = (casterPaid: number) => land(id, 0.5, { hits: [ally()], casterPaid });
      expect(priced(at(1))).toBe(true);
      expect(at(500)).toEqual(at(1));
      expect(priced(at(0))).toBe(false);
      for (const other of SIX.filter((s) => s !== id)) {
        expect(priced(land(other, 0.5, { hits: [ally()], casterPaid: 1 }))).toBe(false);
      }
    });

    it("Wielder's Boon forks to the hand on a second heal only", () => {
      const id = "ritualist.wielders-boon";
      expect(forked(land(id, settledAge, { hits: [ally({ healed: 2 })] }))).toBe(true);
      expect(forked(land(id, settledAge, { hits: [ally({ healed: 1 })] }))).toBe(false);
    });

    it("Mending Grip drops a condition off the hand only on a removal", () => {
      const id = "ritualist.mending-grip";
      expect(gripped(land(id, 0.75, { hits: [ally({ removed: 1 })] }))).toBe(true);
      expect(gripped(land(id, 0.75, { hits: [ally({ removed: 0, healed: 1 })] }))).toBe(false);
    });

    it("Soothing Memories lights the lid only when the caster gained Energy", () => {
      const id = "ritualist.soothing-memories";
      expect(lidLit(land(id, 0.5, { hits: [ally()], energy: true }))).toBe(true);
      expect(lidLit(land(id, 0.5, { hits: [ally()], energy: false }))).toBe(false);
      expect(lidLit(land("ritualist.spirit-light", 0.5, { hits: [ally()], energy: true }))).toBe(
        false,
      );
    });

    it("Ghostmirror Light turns back and climbs the caster on its heal there", () => {
      const id = "ritualist.ghostmirror-light";
      const self = hit({ at: { x: 200, y: 281 }, damage: 0, healed: 1 });
      const mirrored = land(id, settledAge, { hits: [ally({ healed: 1 }), self] });
      expect(trails(mirrored)).toBe(2);
      expect(climbs(mirrored)).toBe(2);
      const plain = land(id, settledAge, { hits: [ally({ healed: 1 })] });
      expect(trails(plain)).toBe(1);
      expect(climbs(plain)).toBe(1);
      // The other ally at full Health: the trail runs there and the mirror still turns back.
      const full = land(id, settledAge, { hits: [ally(), self] });
      expect(trails(full)).toBe(2);
      expect(climbs(full)).toBe(1);
    });
  });

  describe("on the caster itself", () => {
    const self = (at: Partial<ImpactHit> = {}) => hit({ at: { x: 200, y: 281 }, damage: 0, ...at });

    it("spouts to its own foot and climbs it, no trail", () => {
      for (const id of SIX.filter((s) => s !== "ritualist.ghostmirror-light")) {
        const all = land(id, settledAge, { hits: [self({ healed: 1 })] });
        expect(spouted(all)).toBe(true);
        expect(trails(all)).toBe(0);
        expect(climbs(all)).toBe(1);
      }
    });

    it("at full Health draws the price alone, or nothing", () => {
      const art = signature("ritualist.spirit-light").impact;
      const paid = strike(0.5, { hits: [], casterPaid: 40 });
      expect(art.life(paid)).toBe(HEAL_SECONDS);
      const all = struck(art, paid);
      expect(priced(all)).toBe(true);
      expect(spouted(all)).toBe(false);
      expect(trails(all)).toBe(0);
      for (const id of SIX) {
        const none = strike(0.5, { hits: [], casterPaid: 0 });
        expect(signature(id).impact.life(none)).toBe(0);
        expect(struck(signature(id).impact, none)).toEqual([]);
      }
    });
  });

  describe("stays under the health bar line of the body it is drawn on", () => {
    const rnd = () => seeded(9);
    const line = (at: Point, tall: number) => at.y - tall - 8;

    it("at the caster: the cast, the spout, the price and the lid light", () => {
      const feet = { x: 200, y: 300 };
      for (const { tall } of BODIES) {
        for (const d of COMPASS) {
          for (const t of [0, 0.3, 0.7, 1]) {
            const all = marks((painter) => {
              handCast(painter, feet, tall, d, t, rnd());
              spout(painter, feet, tall, d, t, rnd());
              price(painter, feet, tall, d, t, rnd());
              lidLight(painter, feet, tall, d, t, rnd());
            });
            expect(highest(all)).toBeGreaterThanOrEqual(line(feet, tall));
          }
          expect(castHand(feet, tall, d).y).toBeGreaterThanOrEqual(line(feet, tall) + 3.2 + 0.8);
        }
      }
    });

    it("at the ally: the climb, the fork, the drop, the cleanse and the mirror's climb", () => {
      const at = { x: 300, y: 300 };
      for (const { tall } of BODIES) {
        for (const facing of COMPASS) {
          for (const age of [0.4, 0.7, settledAge]) {
            const end = ally({ at, tall, facing, healed: 2, removed: 2 });
            const ids = ["bleeding", "poison"];
            const all = [
              ...SIX.flatMap((id) =>
                land(id, age, {
                  caster: undefined,
                  casterFeet: undefined,
                  hits: [
                    { ...end, removedIds: ids },
                    { ...end, targeted: false },
                  ],
                }),
              ),
              ...marks((painter) => {
                boonLight(painter, at, tall, facing, age, rnd());
                gripCleanse(painter, at, tall, facing, age, rnd());
              }),
            ];
            expect(highest(all)).toBeGreaterThanOrEqual(line(at, tall));
          }
        }
      }
    });
  });

  describe("bounds", () => {
    it("hold what is drawn round the caster in casterBounds: the spout, the price, the lid light", () => {
      const hand = { x: 200, y: 260 };
      for (const id of SIX) {
        const art = signature(id).impact;
        const box = art.casterBounds?.(hand);
        if (box === undefined) {
          throw new Error(`${id} lacks casterBounds`);
        }
        for (const d of COMPASS) {
          for (const age of [0.1, 0.5, settledAge]) {
            const shoutedFrom = { at: { x: 200, y: 281 }, facing: d, radius: 14 };
            // The ally far off along `d`: the trail on the ground is held by the strike's ends, not here.
            const far = { x: 200 + d.x * 400, y: 281 + d.y * 400 };
            const run = strike(age, {
              hits: [ally({ at: far, healed: 1 })],
              casterPaid: 10,
              energy: true,
              shoutedFrom,
            });
            const air = marks((painter) => art.paintAir(painter, run));
            const near = air.filter((m) =>
              m.points.every((p) => Math.hypot(p.x - far.x, p.y - far.y) > 80),
            );
            expect(inside(box, near)).toBe(true);
            // On itself at full Health: the price's ring and flakes, alone.
            expect(
              inside(box, struck(art, strike(age, { hits: [], casterPaid: 10, shoutedFrom }))),
            ).toBe(true);
          }
        }
      }
    });

    it("hold what is drawn at a hit in hitBounds", () => {
      for (const id of SIX) {
        const art = signature(id).impact;
        for (const { tall } of BODIES) {
          for (const facing of COMPASS) {
            const at = { x: 300, y: 300 };
            const end = ally({ at, tall, facing, healed: 2, removed: 2, removedIds: ["a", "b"] });
            const all = struck(
              art,
              strike(settledAge * 0.8, { caster: undefined, casterFeet: undefined, hits: [end] }),
            );
            expect(all.length).toBeGreaterThan(0);
            expect(inside(art.hitBounds?.(at) ?? art.bounds(0, 0, 0), all)).toBe(true);
          }
        }
      }
    });
  });

  it("draws nothing once the heal's life has passed", () => {
    for (const id of SIX) {
      const at = { hits: [ally({ healed: 2, removed: 1, removedIds: ["a"] })], casterPaid: 5 };
      const life = signature(id).impact.life(strike(0, at));
      expect(life).toBe(HEAL_SECONDS);
      expect(land(id, life + 0.01, at)).toEqual([]);
      expect(land(id, life + 0.01, { ...at, reducedMotion: true })).toEqual([]);
    }
  });

  it("stands as one still under reduced motion", () => {
    for (const id of SIX) {
      const still = (age: number) =>
        land(id, age, {
          hits: [ally({ healed: 2, removed: 1, removedIds: ["a"] })],
          casterPaid: 5,
          energy: true,
          reducedMotion: true,
        });
      expect(still(0.05)).toEqual(still(1));
      expect(climbs(still(0.05))).toBe(1);
      expect(trails(still(0.05))).toBe(1);
    }
  });

  it("draws nothing at the caster once it has gone", () => {
    for (const id of SIX) {
      const all = land(id, settledAge, {
        caster: undefined,
        casterFeet: undefined,
        hits: [ally({ healed: 1 })],
        casterPaid: 5,
        energy: true,
      });
      const near = all
        .flatMap((m) => m.points)
        .filter((p) => Math.hypot(p.x - 200, p.y - 270) < 40);
      expect(near).toEqual([]);
      expect(climbs(all)).toBe(1);
    }
  });

  describe("the cast", () => {
    const casting = (at: Partial<CastFrame> = {}): CastFrame => ({
      hand: { x: 210, y: 280 },
      feet: { x: 200, y: 300 },
      facing: { x: 1, y: 0 },
      beat: { phase: "casting", skillId: "x", progress: 0.5, seconds: 1 },
      corpses: [],
      clock: 20,
      reducedMotion: false,
      seed: 3,
      ...at,
    });
    const cast = (frame: CastFrame) =>
      marks((painter) => {
        const art = signature("ritualist.spirit-light").cast;
        art.paintGround(painter, frame);
        art.paintAir(painter, frame);
      });

    it("forms a core point in the reaching hand, growing to the land, and nothing once let go", () => {
      const point = (progress: number) =>
        cast(casting({ beat: { phase: "casting", skillId: "x", progress, seconds: 1 } })).find(
          (m) => m.name === "fillCircle" && m.colour === SPIRIT_CORE,
        )?.width;
      expect(point(0)).toBeCloseTo(1.6);
      expect(point(1)).toBeCloseTo(3.2);
      expect(cast(casting({ beat: { phase: "released", skillId: "x", since: 0 } }))).toEqual([]);
    });

    it("stands gathered under reduced motion, whatever the progress", () => {
      const at = (progress: number, reducedMotion: boolean) =>
        cast(
          casting({
            beat: { phase: "casting", skillId: "x", progress, seconds: 1 },
            reducedMotion,
          }),
        );
      expect(at(0.2, true)).toEqual(at(0.65, true));
      expect(at(0, true)).toEqual(at(1, false));
    });

    it("stays under the bar line at every facing", () => {
      for (const facing of COMPASS) {
        for (const progress of [0, 0.5, 1]) {
          const all = cast(
            casting({ facing, beat: { phase: "casting", skillId: "x", progress, seconds: 1 } }),
          );
          expect(highest(all)).toBeGreaterThanOrEqual(300 - 28 - 8);
        }
      }
    });
  });
});
