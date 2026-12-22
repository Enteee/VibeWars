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

const COSTLY = [
  "ritualist.flesh-of-my-flesh",
  "ritualist.spirit-transfer",
  "ritualist.draw-spirit",
  "ritualist.cautery-signet",
] as const;
type Costly = (typeof COSTLY)[number];

function costly(id: Costly) {
  const found = RITUALIST_SIGNATURES[id];
  if (found?.cast === undefined || found.impact === undefined) {
    throw new Error(`${id} lacks a hook`);
  }
  return { cast: found.cast, impact: found.impact };
}

function aired(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art.paintAir(painter, frame);
  });
}

/** No caster on the frame: what is drawn is drawn at the hits alone. */
const casterless: Partial<ImpactFrame> = { caster: undefined, casterFeet: undefined };

/** A spirit 50 px left of the ally, drained. */
const spiritHit = (at: Partial<ImpactHit> = {}): ImpactHit =>
  hit({ at: { x: 250, y: 300 }, tall: 24, healthLost: 1, damage: 1, ...at });
/** The sear's char: six dark points on the chest. */
const chars = (all: Mark[]): number =>
  all.filter((m) => m.name === "fillCircle" && m.colour === ASH_DARK).length;
/** The gather's inward motion lines. */
const gathered = (all: Mark[]): number =>
  all.filter((m) => m.name === "lineBetween" && m.colour === ASH_PALE && m.width === 0.6).length;

describe("Restoration board E, the costly hands (#5619)", () => {
  it("gives the four 7E1's cast and an impact with the hooks the card names", () => {
    const cast = signature("ritualist.spirit-light").cast;
    for (const id of COSTLY) {
      const { cast: own, impact } = costly(id);
      expect(own).toBe(cast);
      expect(impact.emptyTarget === true).toBe(
        id === "ritualist.spirit-transfer" || id === "ritualist.draw-spirit",
      );
      expect(impact.removalHits === true).toBe(id === "ritualist.cautery-signet");
      expect(impact.casterBounds !== undefined).toBe(id === "ritualist.flesh-of-my-flesh");
      expect(impact.hitBounds !== undefined).toBe(true);
      expect(signatureOf(id)).toBeDefined();
    }
  });

  describe("Flesh of My Flesh", () => {
    const art = costly("ritualist.flesh-of-my-flesh").impact;
    const corpse = hit({ raised: true, damage: 0, targeted: true });

    it("spouts, runs and climbs the body it raised", () => {
      const all = struck(art, strike(settledAge, { hits: [corpse] }));
      expect(spouted(all)).toBe(true);
      expect(trails(all)).toBe(1);
      expect(climbs(all)).toBe(1);
      expect(priced(all)).toBe(false);
    });

    it("pays the same price for any half, none when it paid nothing", () => {
      const paid = (casterPaid: number) =>
        struck(art, strike(settledAge, { hits: [corpse], casterPaid }));
      expect(priced(paid(1))).toBe(true);
      expect(paid(1)).toEqual(paid(900));
    });

    it("draws nothing without a raise", () => {
      const none = strike(0.5, { hits: [ally({ healed: 1 })], casterPaid: 300 });
      expect(art.life(none)).toBe(0);
      expect(struck(art, none)).toEqual([]);
    });
  });

  describe("Spirit Transfer", () => {
    const art = costly("ritualist.spirit-transfer").impact;

    it("takes at the spirit, runs to the ally and climbs it, no spout", () => {
      const all = struck(art, strike(settledAge, { hits: [spiritHit(), ally({ healed: 1 })] }));
      expect(priced(all)).toBe(true);
      expect(trails(all)).toBe(1);
      expect(climbs(all)).toBe(1);
      expect(spouted(all)).toBe(false);
    });

    it("runs to an ally at full Health without a climb", () => {
      const all = struck(art, strike(settledAge, { hits: [spiritHit(), ally()] }));
      expect(trails(all)).toBe(1);
      expect(climbs(all)).toBe(0);
    });

    it("runs to the caster it healed when cast on itself", () => {
      const self = hit({ at: { x: 200, y: 281 }, damage: 0, healed: 1 });
      const all = struck(art, strike(settledAge, { hits: [spiritHit(), self] }));
      expect(trails(all)).toBe(1);
      expect(climbs(all)).toBe(1);
    });

    it("draws nothing with no spirit drained, and never takes damage for a drain", () => {
      for (const hits of [[ally({ healed: 1 })], [spiritHit({ healthLost: 0 }), ally()]]) {
        const none = strike(0.5, { hits });
        expect(art.life(none)).toBe(0);
        expect(struck(art, none)).toEqual([]);
      }
    });
  });

  describe("Draw Spirit", () => {
    const art = costly("ritualist.draw-spirit").impact;

    it("gathers ash at the drawn spirit where it stands, and nothing elsewhere", () => {
      const drawn = hit({ at: { x: 230, y: 290 }, tall: 24, damage: 0, targeted: true });
      const all = struck(art, strike(0.3, { hits: [drawn] }));
      expect(gathered(all)).toBe(10);
      const box = art.hitBounds?.(drawn.at);
      expect(box).toBeDefined();
      expect(inside(box ?? { left: 0, top: 0, right: 0, bottom: 0 }, all)).toBe(true);
      expect(struck(art, strike(0.3, { hits: [] }))).toEqual([]);
    });
  });

  describe("Cautery Signet", () => {
    const art = costly("ritualist.cautery-signet").impact;
    const caster = hit({ at: { x: 200, y: 281 }, damage: 0, burned: true });
    const far = (at: Partial<ImpactHit> = {}) =>
      hit({ at: { x: 900, y: 900 }, damage: 0, removed: 2, removedIds: ["a", "b", "c"], ...at });

    it("cleanses every body it cleared at any range, two flakes at most", () => {
      const clear = (removedIds: string[]) =>
        flakes(aired(art, strike(0.5, { ...casterless, hits: [far({ removedIds })] })));
      expect(clear(["a"])).toBeGreaterThan(0);
      expect(clear(["a", "b", "c"])).toBe(clear(["a", "b"]));
      expect(clear(["a", "b"])).toBeGreaterThan(clear(["a"]));
    });

    it("sears only the burning caster, the same for any burn", () => {
      const sears = (burnSeconds: number) =>
        aired(art, strike(0.5, { ...casterless, hits: [caster], burnSeconds }));
      expect(chars(sears(1))).toBe(6);
      expect(sears(1)).toEqual(sears(8));
      const both = aired(art, strike(0.5, { ...casterless, hits: [caster, far()] }));
      const alone = aired(art, strike(0.5, { ...casterless, hits: [far()] }));
      expect(chars(both) - chars(alone)).toBe(6);
    });

    it("plays nothing when nothing was cleared", () => {
      for (const hits of [[], [hit({ damage: 0 })]]) {
        const dry = strike(0.5, { hits });
        expect(art.life(dry)).toBe(0);
        expect(struck(art, dry)).toEqual([]);
      }
    });
  });

  /** Each costly hand's air marks at one body of `tall`, facing `facing`, at 300, 300. */
  const atBody = (tall: number, facing: Point): [Costly, ImpactFrame][] => {
    const at = { x: 300, y: 300 };
    const below = { x: 300, y: 700 };
    return [
      [
        "ritualist.flesh-of-my-flesh",
        strike(0, {
          ...casterless,
          hits: [hit({ at, tall, facing, raised: true, targeted: true })],
        }),
      ],
      [
        "ritualist.spirit-transfer",
        strike(0, { ...casterless, hits: [hit({ at, tall, facing, healthLost: 1 })] }),
      ],
      [
        "ritualist.spirit-transfer",
        strike(0, {
          ...casterless,
          hits: [
            hit({ at: below, healthLost: 1 }),
            hit({ at, tall, facing, healed: 1, targeted: true }),
          ],
        }),
      ],
      [
        "ritualist.draw-spirit",
        strike(0, { ...casterless, hits: [hit({ at, tall, facing, targeted: true })] }),
      ],
      [
        "ritualist.cautery-signet",
        strike(0, {
          ...casterless,
          hits: [hit({ at, tall, facing, burned: true, removed: 2, removedIds: ["a", "b"] })],
        }),
      ],
    ];
  };
  const SPIRIT_BODY = { tall: 24 };

  it("stays under the health bar line of the body it is drawn on, per body and facing", () => {
    for (const { tall } of [...BODIES, SPIRIT_BODY]) {
      for (const facing of COMPASS) {
        for (const [id, frame] of atBody(tall, facing)) {
          for (const age of [0, 0.15, 0.4, 0.8, 1.1]) {
            const all = aired(costly(id).impact, { ...frame, age });
            expect(
              highest(all),
              `${id} tall ${String(tall)} at ${String(age)}`,
            ).toBeGreaterThanOrEqual(300 - tall - 8);
          }
        }
      }
    }
  });

  it("holds what is drawn at a hit in hitBounds", () => {
    for (const { tall } of [...BODIES, SPIRIT_BODY]) {
      for (const [id, frame] of atBody(tall, { x: 1, y: 0 })) {
        const box = costly(id).impact.hitBounds?.({ x: 300, y: 300 });
        expect(box).toBeDefined();
        for (const age of [0, 0.4, 1.1]) {
          const all = aired(costly(id).impact, { ...frame, age }).filter((m) =>
            m.points.every((p) => p.y < 600),
          );
          expect(inside(box ?? { left: 0, top: 0, right: 0, bottom: 0 }, all), id).toBe(true);
        }
      }
    }
  });

  it("holds Flesh of My Flesh's spout and price round its caster in casterBounds", () => {
    const art = costly("ritualist.flesh-of-my-flesh").impact;
    const far = hit({ at: { x: 1200, y: 900 }, raised: true, targeted: true });
    const box = art.casterBounds?.({ x: 200, y: 260 });
    expect(box).toBeDefined();
    for (const age of [0, 0.3, 0.8]) {
      const all = aired(art, strike(age, { hits: [far], casterPaid: 50 })).filter((m) =>
        m.points.every((p) => p.y < 600),
      );
      expect(all.length).toBeGreaterThan(0);
      expect(inside(box ?? { left: 0, top: 0, right: 0, bottom: 0 }, all)).toBe(true);
    }
  });

  it("stands as one still under reduced motion", () => {
    const frames: [Costly, Partial<ImpactFrame>][] = [
      [
        "ritualist.flesh-of-my-flesh",
        { hits: [hit({ raised: true, targeted: true })], casterPaid: 5 },
      ],
      ["ritualist.spirit-transfer", { hits: [spiritHit(), ally({ healed: 1 })] }],
      ["ritualist.draw-spirit", { hits: [hit({ targeted: true, damage: 0 })] }],
      [
        "ritualist.cautery-signet",
        { hits: [hit({ burned: true, removed: 1, removedIds: ["a"] })] },
      ],
    ];
    for (const [id, at] of frames) {
      const art = costly(id).impact;
      const still = (age: number) => struck(art, strike(age, { ...at, reducedMotion: true }));
      expect(still(0.05)).toEqual(still(1));
      expect(still(0.05).length).toBeGreaterThan(0);
      expect(struck(art, strike(HEAL_SECONDS + 0.01, at))).toEqual([]);
    }
  });
});
