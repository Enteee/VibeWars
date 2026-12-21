import { describe, expect, it } from "vitest";
import type { Box } from "./graphics-cull.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { hit, marks, nearCaster, onBody, strike, type Mark } from "./signatures/test-support.js";
import {
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyArt,
  type OnBodyFrame,
  onBodyOf,
  type Point,
} from "./skill-signatures.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import {
  HOOK_END_SECONDS,
  HOOK_LIT_SECONDS,
  LOCK_LIT_SECONDS,
  LOCK_SECONDS,
  PACT_END_SECONDS,
  PEG_OUT,
  RAISE_SECONDS,
  shotHandOf,
  STEAL_SECONDS,
  stealHookAt,
} from "./spirit-pacts.js";
import { ASH_DARK, dir, IRON, SPIRIT_CORE, SPIRIT_GREEN } from "./spirit-vocab.js";
import { hemOf } from "./spirit-weapon-vocab.js";
import { chestAt } from "./steel-vocab.js";

const PACT = "ritualist.death-pact-signet";
const LEECH = "ritualist.spiritleech-aura";

/** Eight facings round the compass. */
const FACINGS: readonly Point[] = Array.from({ length: 8 }, (_, index) => {
  const a = (index / 8) * 2 * Math.PI;
  return { x: Math.cos(a), y: Math.sin(a) };
});
/** A player, a binding spirit's flat body (tall its radius), a short creature and the tallest body. */
const BODIES = [
  { tall: 28, radius: 14 },
  { tall: 12.5, radius: 12.5 },
  { tall: 12, radius: 9 },
  { tall: TALLEST_BODY, radius: 22 },
];
const SPIRIT_BODY = { tall: 12.5, radius: 12.5 };

function signature(id: string) {
  const found = RITUALIST_SIGNATURES[id];
  if (found?.cast === undefined || found.onBody === undefined || found.impact === undefined) {
    throw new Error(`${id} lacks a hook`);
  }
  return { cast: found.cast, onBody: found.onBody, impact: found.impact };
}

function worn(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ended(art: OnBodyArt, frame: OnBodyFrame, t: number): Mark[] {
  return marks((painter) => art.end?.paint(painter, frame, t));
}

function struck(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

function casting(at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 210, y: 280 },
    feet: { x: 200, y: 300 },
    facing: { x: 1, y: 0 },
    beat: { phase: "casting", skillId: "x", progress: 0.5, seconds: 1 },
    corpses: [{ x: 320, y: 300 }],
    clock: 20,
    reducedMotion: false,
    seed: 3,
    ...at,
  };
}

function cast(id: string, frame: CastFrame): Mark[] {
  const art = signature(id).cast;
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** A body at 200, 300 wearing `statusId`, applied at 10 s. */
function wearer(statusId: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(20, { statusId, tall: 28, radius: 14, worn: [statusId], ...at });
}

const points = (all: Mark[]): Point[] => all.flatMap((m) => m.points);
const highest = (all: Mark[]): number => Math.min(Infinity, ...points(all).map((p) => p.y));
const near = (all: Mark[], c: Point, r: number): Point[] =>
  points(all).filter((p) => Math.hypot(p.x - c.x, p.y - c.y) <= r);

function inside(box: Box, all: Mark[]): boolean {
  return points(all).every(
    (p) => p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom,
  );
}

function insideAny(boxes: readonly Box[], all: Mark[]): boolean {
  return points(all).every((p) =>
    boxes.some((b) => p.x >= b.left && p.x <= b.right && p.y >= b.top && p.y <= b.bottom),
  );
}

const coreOn = (all: Mark[]): boolean =>
  all.some((m) => m.colour === SPIRIT_CORE && m.name === "strokePoints");
const greenOn = (all: Mark[]): boolean => all.some((m) => m.colour === SPIRIT_GREEN);

describe("Restoration, the pact and the leech (#5604)", () => {
  it.each([PACT, LEECH])("%s has a cast, a look worn on its body and an impact", (id) => {
    expect(Object.keys(RITUALIST_SIGNATURES[id] ?? {}).sort()).toEqual([
      "cast",
      "impact",
      "onBody",
    ]);
  });

  it("keys the pact on the ally's status and the hook on the spirit's: the Ritualist wears nothing", () => {
    expect(onBodyOf("death-pact-signet")?.skillId).toBe(PACT);
    expect(onBodyOf("spiritleech-aura")?.skillId).toBe(LEECH);
  });

  it("declares casterBounds on the leech's steal alone", () => {
    expect("casterBounds" in signature(PACT).impact).toBe(false);
    expect("casterBounds" in signature(LEECH).impact).toBe(true);
  });

  describe("the casts", () => {
    it.each([PACT, LEECH])(
      "%s: ash gathers at the hands, nothing at the corpse; released, nothing",
      (id) => {
        const all = cast(id, casting());
        expect(all.length).toBeGreaterThan(0);
        expect(near(all, { x: 320, y: 300 }, 40)).toEqual([]);
        expect(near(all, { x: 214, y: 279 }, 45).length).toBe(points(all).length);
        expect(all.some((m) => m.colour === IRON)).toBe(false);
        expect(cast(id, casting({ beat: { phase: "released", skillId: id, since: 0.1 } }))).toEqual(
          [],
        );
      },
    );

    it.each([PACT, LEECH])(
      "%s: stopped short the flakes drift off; nothing under reduced motion",
      (id) => {
        const stopped = (reducedMotion: boolean, since: number) =>
          cast(
            id,
            casting({
              reducedMotion,
              beat: { phase: "stopped", skillId: id, since, progress: 0.4 },
            }),
          );
        expect(stopped(false, 0.1).length).toBeGreaterThan(0);
        expect(stopped(false, 0.1)).not.toEqual(stopped(false, 0.3));
        expect(stopped(true, 0.1)).toEqual([]);
      },
    );

    it.each([PACT, LEECH])("%s: the gather stays under the caster's line at any facing", (id) => {
      for (const facing of FACINGS) {
        for (const progress of [0, 0.3, 0.6, 1]) {
          const all = cast(
            id,
            casting({ facing, beat: { phase: "casting", skillId: id, progress, seconds: 4 } }),
          );
          expect(highest(all)).toBeGreaterThanOrEqual(300 - 28 - 8 - 1e-9);
        }
      }
    });
  });

  describe("Death Pact Signet", () => {
    const art = () => signature(PACT).impact;
    const ally = hit({
      damage: 0,
      raised: true,
      marked: true,
      applied: ["death-pact-signet"],
      at: { x: 300, y: 300 },
      facing: { x: 0, y: 1 },
    });
    /** The pact's peg: the iron disc of 1.8 px in the ground. */
    const pegOf = (all: Mark[]): Point | undefined => {
      const peg = all.find((m) => m.name === "fillCircle" && m.colour === IRON && m.width === 1.8);
      const left = peg?.points[0];
      return left === undefined ? undefined : { x: left.x + 1.8, y: left.y };
    };

    it("raises a raised hit, also marked: the peg toward the caster's feet, the chain run to the chest", () => {
      const frame = strike(0.3, { hits: [ally], casterFeet: { x: 100, y: 300 } });
      expect(art().life(frame)).toBe(RAISE_SECONDS);
      const all = struck(art(), frame);
      const peg = pegOf(all);
      const hem = hemOf(ally.at);
      expect(peg?.x).toBeCloseTo(hem.x - PEG_OUT);
      expect(peg?.y).toBeCloseTo(hem.y);
      // The chain climbs toward the chest, nothing above it.
      const chest = chestAt(ally.at, ally.tall);
      const whole = struck(art(), strike(0.55, { hits: [ally], casterFeet: { x: 100, y: 300 } }));
      expect(highest(whole)).toBeGreaterThan(chest.y - 4);
      expect(highest(whole)).toBeLessThan(chest.y + 4);
      // No mark: the lock is the onBody art's.
      expect(coreOn(whole)).toBe(false);
    });

    it("lays the peg along the hit's facing when the caster's feet are undefined", () => {
      const all = struck(
        art(),
        strike(0.3, { hits: [ally], caster: undefined, casterFeet: undefined }),
      );
      const peg = pegOf(all);
      const hem = hemOf(ally.at);
      expect(peg?.x).toBeCloseTo(hem.x);
      expect(peg?.y).toBeCloseTo(hem.y + PEG_OUT);
    });

    it("paints nothing at the caster's feet, however near", () => {
      const feet = { x: 120, y: 300 };
      for (const age of [0, 0.2, 0.4, 0.59]) {
        const all = struck(art(), strike(age, { hits: [ally], casterFeet: feet }));
        expect(near(all, feet, 60)).toEqual([]);
      }
    });

    it("draws nothing for a mark alone, nor with no hits, and is gone once played", () => {
      const mark = hit({ damage: 0, marked: true, applied: ["death-pact-signet"] });
      for (const frame of [strike(0.2, { hits: [mark] }), strike(0.2, { hits: [] })]) {
        expect(art().life(frame)).toBe(0);
        expect(struck(art(), frame)).toEqual([]);
      }
      expect(struck(art(), strike(RAISE_SECONDS + 0.01, { hits: [ally] }))).toEqual([]);
    });

    it("stands the chain whole and still under reduced motion", () => {
      const still = (age: number) =>
        struck(art(), strike(age, { hits: [ally], reducedMotion: true }));
      expect(still(0.05)).toEqual(still(0.5));
      // Whole: the chain reaches the chest as at the raise's end.
      expect(highest(still(0.05))).toBeCloseTo(
        highest(struck(art(), strike(0.5, { hits: [ally] }))),
        0,
      );
    });

    const body = () => signature(PACT).onBody;
    const at = (age: number, more: Partial<OnBodyFrame> = {}) =>
      worn(body(), wearer("death-pact-signet", { clock: 10 + age, ...more }));

    it("closes the link from the start, lit in core only for its last 0.15 s, then worn unlit", () => {
      expect(coreOn(at(0.05))).toBe(false);
      expect(coreOn(at(LOCK_SECONDS - LOCK_LIT_SECONDS - 0.01))).toBe(false);
      expect(coreOn(at(LOCK_SECONDS - LOCK_LIT_SECONDS + 0.01))).toBe(true);
      expect(coreOn(at(LOCK_SECONDS - 0.01))).toBe(true);
      expect(coreOn(at(LOCK_SECONDS + 0.01))).toBe(false);
      expect(coreOn(at(60))).toBe(false);
      expect(at(0.05)).not.toEqual(at(0.2));
      expect(at(LOCK_SECONDS + 0.01)).toEqual(at(100));
    });

    it("wears a closed iron ring on the ash disc at the chest, two links hanging", () => {
      const all = at(5);
      const chest = chestAt({ x: 200, y: 300 }, 28);
      const ring = all.find(
        (m) => m.name === "strokePoints" && m.colour === IRON && m.width === 1.1,
      );
      expect(ring).toBeDefined();
      const ys = ring?.points.map((p) => p.y) ?? [];
      expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(chest.y);
      expect(all.some((m) => m.points.some((p) => p.y > chest.y + 5))).toBe(true);
    });

    it("shows it shut at once under reduced motion", () => {
      const still = (age: number) => at(age, { reducedMotion: true });
      expect(still(0.05)).toEqual(still(5));
      expect(coreOn(still(0.3))).toBe(false);
    });

    it("parts the link on the end, unlit, the hanging links dropping", () => {
      const frame = wearer("death-pact-signet");
      expect(body().end?.seconds).toBe(PACT_END_SECONDS);
      const halves = (t: number) =>
        ended(body(), frame, t).filter((m) => m.name === "strokePoints" && m.points.length === 7);
      expect(halves(0.5)).toHaveLength(2);
      expect(halves(0)).toHaveLength(0);
      const [right, left] = halves(0.5);
      expect(Math.min(...(right?.points.map((p) => p.x) ?? []))).toBeGreaterThan(
        Math.max(...(left?.points.map((p) => p.x) ?? [])),
      );
      for (const t of [0.1, 0.5, 0.9]) {
        expect(coreOn(ended(body(), frame, t))).toBe(false);
      }
      const lowest = (all: Mark[]) => Math.max(...points(all).map((p) => p.y));
      expect(lowest(ended(body(), frame, 0.8))).toBeGreaterThan(lowest(ended(body(), frame, 0.1)));
      const still = { ...frame, reducedMotion: true };
      expect(ended(body(), still, 0.1)).toEqual(ended(body(), still, 0.9));
    });
  });

  describe("Spiritleech Aura", () => {
    const art = () => signature(LEECH).impact;
    const body = () => signature(LEECH).onBody;
    const spiritFrame = (more: Partial<OnBodyFrame> = {}) =>
      wearer("spiritleech-aura", { ...SPIRIT_BODY, ...more });
    const spiritFeet = { x: 200, y: 300 };
    const spiritHand = { x: 200, y: 300 - 12.5 * 0.75 };
    const foe = hit({ damage: 1, at: { x: 260, y: 310 } });
    const hurtSpirit = hit({ damage: 0, healed: 1, at: spiritFeet, tall: 12.5 });
    const steal = (age: number, more: Partial<ImpactFrame> = {}) =>
      strike(age, { at: foe.at, caster: spiritHand, casterFeet: spiritFeet, hits: [foe], ...more });

    it("paints the hook on a binding spirit's body at its shot hand, lit green for its first 0.3 s, iron after", () => {
      const hand = shotHandOf(spiritFeet, 12.5, 12.5, { x: 1, y: 0 });
      const landing = worn(body(), spiritFrame({ clock: 10 + HOOK_LIT_SECONDS - 0.01 }));
      expect(greenOn(landing)).toBe(true);
      expect(near(landing, hand, 4).length).toBe(points(landing).length);
      const after = worn(body(), spiritFrame({ clock: 10 + HOOK_LIT_SECONDS + 0.01 }));
      expect(greenOn(after)).toBe(false);
      expect(after.some((m) => m.colour === IRON)).toBe(true);
      expect(worn(body(), spiritFrame({ clock: 15 }))).toEqual(after);
      // On an aura spirit it sits the same and lights only on landing.
      expect(greenOn(worn(body(), spiritFrame({ clock: 12, startedAt: 10 })))).toBe(false);
    });

    it("turns the hook with the facing, out the front", () => {
      const left = worn(body(), spiritFrame({ facing: { x: -1, y: 0 }, clock: 15 }));
      expect(Math.max(...points(left).map((p) => p.x))).toBeLessThan(200);
    });

    it("fades the hook on a run-out; nothing under reduced motion", () => {
      expect(body().end?.seconds).toBe(HOOK_END_SECONDS);
      const end = (t: number, reducedMotion = false) =>
        ended(body(), spiritFrame({ reducedMotion }), t);
      expect(end(0.2).length).toBeGreaterThan(0);
      expect(end(0.2)[0]?.alpha ?? 0).toBeGreaterThan(end(0.8)[0]?.alpha ?? 1);
      expect(greenOn(end(0.1))).toBe(false);
      expect(end(0.2, true)).toEqual([]);
    });

    it("runs the steal from a damage 1 hit to the spirit's feet, the hook lit at its hand toward the foe", () => {
      expect(art().life(steal(0))).toBe(STEAL_SECONDS);
      const all = struck(art(), steal(0.45));
      // The run's dark underline lies from out from the foe toward the spirit's feet.
      const run = all.find((m) => m.name === "lineBetween" && m.colour === ASH_DARK);
      expect(run).toBeDefined();
      const [from, to] = run?.points ?? [];
      expect(Math.hypot((from?.x ?? 0) - foe.at.x, (from?.y ?? 0) - foe.at.y)).toBeLessThan(10);
      expect(Math.hypot((to?.x ?? 0) - spiritFeet.x, (to?.y ?? 0) - spiritFeet.y)).toBeLessThan(15);
      const hook = stealHookAt(spiritHand, spiritFeet, foe.at);
      expect(hook.x).toBeGreaterThan(spiritHand.x);
      const green = all.filter((m) => m.colour === SPIRIT_GREEN);
      expect(green.length).toBeGreaterThan(0);
      for (const p of points(green)) {
        expect(Math.hypot(p.x - hook.x, p.y - hook.y)).toBeLessThan(3);
      }
    });

    it("lights the steal's hook on the worn hook's seat, turned to the foe", () => {
      const d = dir(spiritFeet, foe.at);
      const worn = shotHandOf(spiritFeet, SPIRIT_BODY.tall, SPIRIT_BODY.radius, d);
      const lit = stealHookAt(spiritHand, spiritFeet, foe.at);
      expect(lit.x).toBeCloseTo(worn.x);
      expect(lit.y).toBeCloseTo(worn.y);
    });

    it("climbs the mend on the spirit only when it is a healed hit", () => {
      const climbs = (all: Mark[]) =>
        all.some((m) => m.name === "lineBetween" && m.colour === SPIRIT_CORE);
      expect(climbs(struck(art(), steal(0.5)))).toBe(false);
      expect(climbs(struck(art(), steal(0.5, { hits: [foe, hurtSpirit] })))).toBe(true);
      expect(climbs(struck(art(), steal(0.1, { hits: [foe, hurtSpirit] })))).toBe(false);
    });

    it("draws nothing with the spirit gone, nor for the empty cast, nor for the cast's marks", () => {
      const frames = [
        steal(0.3, { caster: undefined, casterFeet: undefined }),
        steal(0.3, { hits: [] }),
        steal(0.3, { hits: [hit({ damage: 0, marked: true, applied: ["spiritleech-aura"] })] }),
        steal(0.3, { hits: [{ ...foe, marked: true }] }),
        steal(0.3, { hits: [hurtSpirit] }),
      ];
      for (const frame of frames) {
        expect(art().life(frame)).toBe(0);
        expect(struck(art(), frame)).toEqual([]);
      }
      expect(struck(art(), steal(STEAL_SECONDS + 0.01))).toEqual([]);
    });

    it("runs two steals in one step each to its own spirit", () => {
      const other = { x: 400, y: 300 };
      const one = struck(art(), steal(0.45));
      const two = struck(
        art(),
        steal(0.45, { caster: { x: other.x, y: other.y - 9 }, casterFeet: other }),
      );
      expect(one).not.toEqual(two);
      expect(points(two).some((p) => p.x > 330)).toBe(true);
      expect(points(one).every((p) => p.x < 300)).toBe(true);
    });

    it("holds the run's spirit end and the lit hook in its casterBounds (recorder painter)", () => {
      for (const age of [0.1, 0.3, 0.5]) {
        for (const frame of [steal(age), steal(age, { hits: [foe, hurtSpirit] })]) {
          const { near: count, outside } = nearCaster(art(), frame, 40);
          expect(count).toBeGreaterThan(0);
          expect(outside).toEqual([]);
        }
      }
    });

    it("lies still as its settled trail under reduced motion, the hook lit", () => {
      const still = (age: number) => struck(art(), steal(age, { reducedMotion: true }));
      expect(still(0.05)).toEqual(still(0.5));
      expect(greenOn(still(0.05))).toBe(true);
      expect(
        still(0.05).filter((m) => m.name === "lineBetween" && m.colour === ASH_DARK),
      ).toHaveLength(1);
    });
  });

  describe("on any body", () => {
    function everyPact(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        const at = { ...frame, reducedMotion };
        for (const age of [0, 0.1, 0.26, 0.39, 0.41, 5]) {
          out.push(...worn(art, { ...at, clock: 10 + age }));
        }
        for (const t of [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1]) {
          out.push(...ended(art, at, t));
        }
      }
      return out;
    }

    function everyRaise(tall: number, facing: Point, casterFeet: Point | undefined): Mark[] {
      const art = signature(PACT).impact;
      const raised = hit({ damage: 0, raised: true, marked: true, tall, facing });
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        for (const age of [0, 0.1, 0.25, 0.4, 0.5, 0.59]) {
          out.push(...struck(art, strike(age, { hits: [raised], casterFeet, reducedMotion })));
        }
      }
      return out;
    }

    function everySteal(tall: number, foeAt: Point, healed: boolean): Mark[] {
      const art = signature(LEECH).impact;
      const feet = { x: 200, y: 300 };
      const caster = { x: 200, y: 300 - tall * 0.75 };
      const hits = [hit({ damage: 1, at: foeAt })];
      if (healed) {
        hits.push(hit({ damage: 0, healed: 1, at: feet, tall }));
      }
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        for (const age of [0, 0.1, 0.25, 0.4, 0.5, 0.59]) {
          out.push(
            ...struck(
              art,
              strike(age, { at: foeAt, hits, caster, casterFeet: feet, reducedMotion }),
            ),
          );
        }
      }
      return out;
    }

    const casterSides: (Point | undefined)[] = [undefined, { x: 300, y: 200 }, { x: 100, y: 300 }];

    it("keeps the pact's chain and mark, every end frame, under r+8 of the body it is drawn over", () => {
      for (const b of BODIES) {
        const line = 300 - b.tall - 8;
        for (const facing of FACINGS) {
          const frame = wearer("death-pact-signet", { ...b, facing });
          expect(highest(everyPact(signature(PACT).onBody, frame))).toBeGreaterThanOrEqual(
            line - 1e-9,
          );
          for (const feet of casterSides) {
            expect(highest(everyRaise(b.tall, facing, feet))).toBeGreaterThanOrEqual(line - 1e-9);
          }
        }
      }
    });

    it("keeps the hook, every frame and end, under r+8 of the body it is drawn over", () => {
      const art = signature(LEECH).onBody;
      for (const b of BODIES) {
        const line = 300 - b.tall - 8;
        for (const facing of FACINGS) {
          const frame = wearer("spiritleech-aura", { ...b, facing });
          expect(highest(everyPact(art, frame))).toBeGreaterThanOrEqual(line - 1e-9);
        }
      }
    });

    it("keeps the run and the lit hook under r+8 of the spirit, and of the foe over the foe", () => {
      // The foe off to either side and above or below, its own body the player's.
      const foes: Point[] = [
        { x: 270, y: 300 },
        { x: 130, y: 300 },
        { x: 260, y: 250 },
        { x: 140, y: 350 },
      ];
      for (const b of BODIES) {
        for (const foeAt of foes) {
          for (const healed of [false, true]) {
            const all = points(everySteal(b.tall, foeAt, healed));
            const over = (x: number) => all.filter((p) => Math.abs(p.x - x) < 20);
            expect(over(200).length).toBeGreaterThan(0);
            expect(Math.min(...over(200).map((p) => p.y))).toBeGreaterThanOrEqual(
              300 - b.tall - 8 - 1e-9,
            );
            expect(Math.min(Infinity, ...over(foeAt.x).map((p) => p.y))).toBeGreaterThanOrEqual(
              foeAt.y - 28 - 8 - 1e-9,
            );
          }
        }
      }
    });

    it("holds everything the pact paints in its bounds", () => {
      const art = signature(PACT);
      for (const b of BODIES) {
        for (const facing of FACINGS) {
          const frame = wearer("death-pact-signet", { ...b, facing });
          expect(
            inside(art.onBody.bounds(200, 300, b.tall, b.radius), everyPact(art.onBody, frame)),
          ).toBe(true);
          for (const feet of casterSides) {
            const all = everyRaise(b.tall, facing, feet);
            expect(inside(art.impact.bounds(300, 300, 14), all)).toBe(true);
            expect(
              inside(art.impact.hitBounds?.({ x: 300, y: 300 }) ?? art.impact.bounds(0, 0, 0), all),
            ).toBe(true);
          }
        }
      }
    });

    it("holds everything the leech paints in its bounds, its caster's and its hits'", () => {
      const art = signature(LEECH);
      for (const b of BODIES) {
        for (const facing of FACINGS) {
          const frame = wearer("spiritleech-aura", { ...b, facing });
          expect(
            inside(art.onBody.bounds(200, 300, b.tall, b.radius), everyPact(art.onBody, frame)),
          ).toBe(true);
          const foeAt = { x: 200 + facing.x * 60, y: 300 + facing.y * 60 };
          for (const healed of [false, true]) {
            const caster = { x: 200, y: 300 - b.tall * 0.75 };
            const boxes = [
              art.impact.bounds(foeAt.x, foeAt.y, 14),
              art.impact.casterBounds?.(caster) ?? art.impact.bounds(0, 0, 0),
              art.impact.hitBounds?.({ x: 200, y: 300 }) ?? art.impact.bounds(0, 0, 0),
            ];
            expect(insideAny(boxes, everySteal(b.tall, foeAt, healed))).toBe(true);
          }
        }
      }
    });
  });
});
