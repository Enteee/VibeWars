import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { signatureStrikeOf } from "./combat-feedback.js";
import type { Box } from "./graphics-cull.js";
import {
  closestMinion,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OwnedBody,
  type Point,
} from "./skill-signatures.js";
import { bodyArt, hit, marks, onBody, strike } from "./signatures/test-support.js";
import { LYING_LIFTS, STACK_HEIGHT, STACK_STEP } from "./sprite-stack.js";

/** The slice's seven, and the hooks the card gives each (#5408). */
const HOOKS = {
  "necromancer.blood-of-the-master": ["cast", "impact"],
  "necromancer.veratas-sacrifice": ["cast", "impact", "onBody"],
  "necromancer.infuse-condition": ["cast", "onBody"],
  "necromancer.order-of-undeath": ["cast", "onBody"],
  "necromancer.jagged-bones": ["cast", "impact", "onBody"],
  "necromancer.taste-of-death": ["cast", "impact"],
  "necromancer.feast-for-the-dead": ["cast", "impact"],
} as const;

const IMPACTS = Object.entries(HOOKS)
  .filter(([, hooks]) => (hooks as readonly string[]).includes("impact"))
  .map(([id]) => id);

/** The minions the threads run to: three, round the strike's first body. */
const MINIONS = [
  hit({ at: { x: 300, y: 300 }, damage: 1, healed: 1, removed: 2 }),
  hit({ at: { x: 330, y: 312 }, damage: 0, healed: 1, removed: 1 }),
  hit({ at: { x: 276, y: 322 }, damage: 0, healed: 1, removed: 0 }),
];

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function pointsOf(art: ImpactArt, frame: ImpactFrame): Point[] {
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  }).flatMap((mark) => mark.points);
}

/** The strike's boxes, its caster's and its spent minion's, as one. */
function boxOf(art: ImpactArt, frame: ImpactFrame): Box {
  const boxes = [
    art.bounds(frame.at.x, frame.at.y, frame.radius),
    ...(art.casterBounds === undefined || frame.caster === undefined
      ? []
      : [art.casterBounds(frame.caster)]),
    ...(art.spentBounds === undefined || frame.spent === undefined
      ? []
      : [art.spentBounds(frame.spent)]),
  ];
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    top: Math.min(...boxes.map((box) => box.top)),
    right: Math.max(...boxes.map((box) => box.right)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
}

function owned(x: number, y: number, at: Partial<OwnedBody> = {}): OwnedBody {
  return { position: { x, y }, ownerId: "master", dead: false, ...at };
}

describe("Death Magic, the master's threads (#5408)", () => {
  it.each(Object.entries(HOOKS))("%s has the card's hooks", (id, hooks) => {
    const signature = signatureOf(id);
    expect(signature).toBeDefined();
    const present = (["cast", "impact", "onBody", "projectile"] as const).filter(
      (hook) => signature?.[hook] !== undefined,
    );
    expect(present).toEqual(hooks);
  });

  describe("closestMinion", () => {
    it("is the closest living creature the owner has", () => {
      const actors = [
        owned(160, 100),
        owned(120, 100, { dead: true }),
        owned(110, 100, { ownerId: "foe" }),
        owned(140, 100),
        owned(100, 100, { ownerId: undefined }),
      ];
      expect(closestMinion(actors, "master", { x: 100, y: 100 })).toEqual({ x: 140, y: 100 });
    });

    it("is undefined for an owner with none", () => {
      expect(closestMinion([owned(140, 100, { ownerId: "foe" })], "master", { x: 0, y: 0 })).toBe(
        undefined,
      );
    });
  });

  it("signatureStrikeOf records the minion Feast for the Dead spent, and makes no hit of it", () => {
    const message: CombatMessage = {
      casterSessionId: "master",
      cause: "skill",
      skillId: "necromancer.feast-for-the-dead",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [
        {
          kind: "skill-used",
          casterId: "master",
          skillId: "necromancer.feast-for-the-dead",
          targetId: "horror-1",
        },
        { kind: "heal", targetId: "horror-2", amount: 40 },
        { kind: "heal", targetId: "horror-3", amount: 40 },
        { kind: "creature-destroyed", targetId: "horror-1" },
      ],
    };
    const landed = signatureStrikeOf(message);
    expect(landed?.spentId).toBe("horror-1");
    expect(landed?.hits.map(({ id }) => id)).toEqual(["horror-2", "horror-3"]);
  });

  it.each(IMPACTS)("%s: draws inside its strike's, caster's and spent minion's bounds", (id) => {
    const art = impactOf(id);
    for (const reducedMotion of [false, true]) {
      for (const age of [0.05, 0.2, 0.45]) {
        const frame = strike(age, {
          hits: MINIONS,
          casterPaid: 40,
          spent: { x: 250, y: 340 },
          reducedMotion,
        });
        const points = pointsOf(art, frame);
        if (age === 0.05) {
          expect(points.length).toBeGreaterThan(0);
        }
        const box = boxOf(art, frame);
        for (const point of points) {
          expect(point.x).toBeGreaterThanOrEqual(box.left);
          expect(point.x).toBeLessThanOrEqual(box.right);
          expect(point.y).toBeGreaterThanOrEqual(box.top);
          expect(point.y).toBeLessThanOrEqual(box.bottom);
        }
      }
    }
  });

  it("Blood of the Master runs a thread to every minion it healed, eight at once inside the bounds", () => {
    const art = impactOf("necromancer.blood-of-the-master");
    const eight = Array.from({ length: 8 }, (_, index) =>
      hit({ at: { x: 300 + (index % 4) * 14, y: 300 + Math.floor(index / 4) * 14 }, healed: 1 }),
    );
    const threads = (hits: readonly ReturnType<typeof hit>[]): number =>
      marks((painter) => art.paintAir(painter, strike(0.2, { hits, casterPaid: 0 }))).filter(
        (mark) => mark.name === "strokePoints",
      ).length;
    expect(threads(eight)).toBe(threads(eight.slice(0, 1)) * 8);
    const frame = strike(0.2, { hits: eight, casterPaid: 0 });
    const box = boxOf(art, frame);
    for (const point of pointsOf(art, frame)) {
      expect(point.x).toBeLessThanOrEqual(box.right);
    }
    // No minion healed: no thread; the price, when paid, still falls.
    expect(threads([])).toBe(0);
    expect(
      pointsOf(art, strike(0.45, { hits: [], casterPaid: 20, at: { x: 200, y: 281 } })).length,
    ).toBeGreaterThan(0);
  });

  it("Verata's Sacrifice draws one plague thread per condition it took, none without", () => {
    const art = impactOf("necromancer.veratas-sacrifice");
    const threads = (hits: readonly ReturnType<typeof hit>[]): number =>
      marks((painter) => art.paintAir(painter, strike(0.3, { hits }))).filter(
        (mark) => mark.name === "strokePoints" && mark.width >= 1.7,
      ).length;
    const one = threads([hit({ removed: 1 })]);
    expect(one).toBeGreaterThan(0);
    expect(threads(MINIONS)).toBe(one * 3);
    expect(threads([hit({ removed: 0 })])).toBe(0);
  });

  it("Feast for the Dead runs its smoke from the spent minion, and only pulses without one", () => {
    const art = impactOf("necromancer.feast-for-the-dead");
    const spent = { x: 250, y: 340 };
    const runs = (frame: ImpactFrame): number =>
      marks((painter) => art.paintGround(painter, frame)).filter(
        (mark) => mark.name === "strokePoints" && mark.points[0]?.x === spent.x,
      ).length;
    const one = runs(strike(0.2, { hits: MINIONS.slice(0, 1), spent }));
    expect(one).toBeGreaterThan(0);
    expect(runs(strike(0.2, { hits: MINIONS, spent }))).toBe(one * 3);
    expect(runs(strike(0.2, { hits: MINIONS, spent: undefined }))).toBe(0);
    expect(pointsOf(art, strike(0.2, { hits: MINIONS, spent: undefined })).length).toBeGreaterThan(
      0,
    );
  });

  it("Taste of Death draws the thick thread from the minion it stole from, not the caster's heal", () => {
    const art = impactOf("necromancer.taste-of-death");
    const widths = (hits: readonly ReturnType<typeof hit>[]): number[] =>
      marks((painter) => art.paintAir(painter, strike(0.2, { hits })))
        .filter((mark) => mark.name === "strokePoints")
        .map((mark) => mark.width);
    const stolen = widths([
      hit({ damage: 1 }),
      hit({ at: { x: 200, y: 281 }, damage: 0, healed: 1 }),
    ]);
    expect(stolen.length).toBeGreaterThan(0);
    expect(widths([hit({ damage: 0, healed: 1 })])).toEqual([]);
  });

  describe("the master's marks", () => {
    const stub = bodyArt("necromancer.infuse-condition");
    const band = bodyArt("necromancer.order-of-undeath");
    const crown = bodyArt("necromancer.aura-of-the-lich");

    it("the stub wants the minion, and points at it as it moves", () => {
      expect(stub.wantsMinion).toBe(true);
      const tipOf = (minion: Point | undefined): Point => {
        const beads = marks((painter) => stub.paintOver(painter, onBody(12, { minion }))).filter(
          (mark) => mark.name === "fillCircle",
        );
        const [x0 = 0, x1 = 0] = beads.at(-1)?.points.map((point) => point.x) ?? [];
        const [, , top, bottom] = beads.at(-1)?.points ?? [];
        return { x: (x0 + x1) / 2, y: ((top?.y ?? 0) + (bottom?.y ?? 0)) / 2 };
      };
      const right = tipOf({ x: 400, y: 280 });
      const left = tipOf({ x: 0, y: 280 });
      const below = tipOf({ x: 215, y: 500 });
      expect(right.x).toBeGreaterThan(left.x);
      expect(below.y).toBeGreaterThan(left.y);
      // With none, straight out from the slot.
      expect(tipOf(undefined).x).toBeGreaterThan(left.x);
    });

    it("the crown, the band and the stub stay inside r+6, in three places that do not overlap", () => {
      // A creature's body, a standing master's figure, a knocked-down one's.
      for (const tall of [14, STACK_HEIGHT * 14, LYING_LIFTS * STACK_STEP * 14]) {
        for (const reducedMotion of [false, true]) {
          const frame = onBody(12, {
            radius: 14,
            tall,
            reducedMotion,
            minion: { x: 400, y: 300 },
          });
          const reach = frame.radius + 6;
          const places = [crown, band, stub].map((art) => {
            const points = marks((painter) => {
              art.paintUnder(painter, frame);
              art.paintOver(painter, frame);
            })
              .filter((mark) => mark.name !== "strokePoints" || mark.width > 1)
              .flatMap((mark) => mark.points);
            expect(points.length).toBeGreaterThan(0);
            for (const point of points) {
              expect(Math.abs(point.x - frame.at.x)).toBeLessThanOrEqual(reach + 0.01);
              expect(point.y).toBeGreaterThanOrEqual(frame.at.y - tall - 6 - 0.01);
              expect(point.y).toBeLessThanOrEqual(frame.at.y + 0.01 + frame.radius);
            }
            return points;
          });
          const [crownAt = [], bandAt = []] = places;
          const bandTop = Math.min(...bandAt.map((point) => point.y));
          // The crown's horns on the top rim, the band across the chest: the
          // horns wholly above the band at any height.
          const horns = marks((painter) => crown.paintOver(painter, frame))
            .filter((mark) => mark.name === "fillTriangle")
            .flatMap((mark) => mark.points);
          expect(horns.length).toBeGreaterThan(0);
          expect(Math.max(...horns.map((point) => point.y))).toBeLessThan(bandTop);
          // Its smoke curls under the badge, low on a short body: the band
          // runs under it there, so the whole crown is above the band.
          expect(Math.max(...crownAt.map((point) => point.y))).toBeLessThan(bandTop);
        }
      }
    });

    it("the mend and the spurs hold their mid frame under reduced motion", () => {
      for (const id of ["necromancer.veratas-sacrifice", "necromancer.jagged-bones"]) {
        const art = bodyArt(id);
        const at = (clock: number) =>
          marks((painter) => art.paintOver(painter, onBody(clock, { reducedMotion: true })));
        expect(at(11)).toEqual(at(13.3));
        expect(at(11).length).toBeGreaterThan(0);
      }
    });
  });
});
