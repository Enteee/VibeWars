import { describe, expect, it } from "vitest";
import { lastFeet, risenChanges, type RisenBody } from "./dark-risen.js";
import {
  closestMinion,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type MinionBody,
  type Point,
} from "./skill-signatures.js";
import {
  bodyArt,
  bodyShapes,
  hit,
  onBody,
  seen,
  strike,
  type Shapes,
} from "./signatures/test-support.js";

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

/** The crown's skill, whose look shares the master with the band and the stub. */
const CROWN = "necromancer.aura-of-the-lich";

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function impactShapes(id: string, frame: ImpactFrame): Shapes {
  const art = impactOf(id);
  return seen((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

function xsOf(shapes: Shapes): number[] {
  return shapes.flatMap((shape) =>
    shape.name === "fillCircle" || shape.name === "strokeCircle"
      ? [shape.args[0] ?? 0]
      : shape.args.filter((_, index) => index % 2 === 0),
  );
}

function ysOf(shapes: Shapes): number[] {
  return shapes.flatMap((shape) =>
    shape.name === "fillCircle" || shape.name === "strokeCircle"
      ? [shape.args[1] ?? 0]
      : shape.args.filter((_, index) => index % 2 === 1),
  );
}

function minion(x: number, y: number, at: Partial<MinionBody> = {}): MinionBody {
  return { position: { x, y }, ownerId: "master", dead: false, ...at };
}

/** Every hit a strike in this slice may see: minions healed, stripped, stolen from. */
const HITS = [
  hit({ damage: 1, healed: 1, removed: 2, marked: true }),
  hit({ at: { x: 340, y: 300 }, damage: 0, healed: 1, removed: 1, marked: true }),
];

describe("the master's threads (#5408)", () => {
  it.each(Object.entries(HOOKS))("%s has exactly the card's hooks", (id, hooks) => {
    const signature = signatureOf(id);
    const has = (["cast", "impact", "onBody"] as const).filter(
      (hook) => signature?.[hook] !== undefined,
    );
    expect(has).toEqual(hooks);
  });

  describe("closestMinion", () => {
    it("finds the closest living creature the owner holds", () => {
      const near = minion(110, 100);
      const actors = [minion(200, 100), near, minion(105, 100, { dead: true })];
      expect(closestMinion(actors, "master", { x: 100, y: 100 })).toBe(near.position);
    });

    it("ignores another owner's minion, and finds none with none", () => {
      const actors = [
        minion(101, 100, { ownerId: "other" }),
        minion(101, 100, { ownerId: undefined }),
      ];
      expect(closestMinion(actors, "master", { x: 100, y: 100 })).toBeUndefined();
      expect(closestMinion([], "master", { x: 100, y: 100 })).toBeUndefined();
    });
  });

  describe("the spent body", () => {
    const horror: RisenBody = {
      id: "horror",
      position: { x: 140, y: 120 },
      layer: 0,
      radius: 12,
      creatureLook: "bone-horror",
      dead: false,
    };

    it("is found where it stands, and where it last stood once it has left the snapshot", () => {
      const before = risenChanges(undefined, [horror], () => 0);
      expect(lastFeet("horror", [horror], before.seen, new Map())).toEqual(horror.position);
      // The snapshot without it has been read: only its departure remembers it.
      const after = risenChanges(before.seen, [], () => 0);
      const gone = new Map(after.left.map((last) => [last.id, last.position]));
      expect(lastFeet("horror", [], after.seen, gone)).toEqual(horror.position);
      // Not yet read: the last snapshot's minions still hold it.
      expect(lastFeet("horror", [], before.seen, new Map())).toEqual(horror.position);
      expect(lastFeet("nobody", [], after.seen, gone)).toBeUndefined();
    });
  });

  describe("every impact", () => {
    it.each(IMPACTS)(
      "%s: draws inside its strike's, its caster's or its spent body's bounds",
      (id) => {
        const impact = impactOf(id);
        const spent = { x: 320, y: 330 };
        for (const age of [0.05, 0.15, 0.3, 0.45]) {
          const frame = strike(age, { hits: HITS, casterPaid: 20, spent });
          const boxes = [
            impact.bounds(frame.at.x, frame.at.y, frame.radius),
            impact.bounds(spent.x, spent.y, frame.radius),
            ...(impact.casterBounds === undefined || frame.caster === undefined
              ? []
              : [impact.casterBounds(frame.caster)]),
          ];
          const shapes = impactShapes(id, frame);
          expect(shapes.length, `${id} at ${String(age)} s`).toBeGreaterThan(0);
          expect(Math.min(...xsOf(shapes))).toBeGreaterThanOrEqual(
            Math.min(...boxes.map((b) => b.left)),
          );
          expect(Math.max(...xsOf(shapes))).toBeLessThanOrEqual(
            Math.max(...boxes.map((b) => b.right)),
          );
          expect(Math.min(...ysOf(shapes))).toBeGreaterThanOrEqual(
            Math.min(...boxes.map((b) => b.top)),
          );
          expect(Math.max(...ysOf(shapes))).toBeLessThanOrEqual(
            Math.max(...boxes.map((b) => b.bottom)),
          );
        }
      },
    );

    it.each(IMPACTS)("%s: draws nothing once it has played", (id) => {
      const impact = impactOf(id);
      const at = { hits: HITS, casterPaid: 20, spent: { x: 320, y: 330 } };
      const life = impact.life(strike(0, at));
      expect(life).toBeGreaterThan(0);
      expect(impactShapes(id, strike(life + 0.01, at))).toEqual([]);
    });
  });

  describe("Blood of the Master", () => {
    const id = "necromancer.blood-of-the-master";

    it("runs one thread to every minion it healed, and only the price with none", () => {
      const one = impactShapes(id, strike(0.15, { hits: [hit({ damage: 0, healed: 1 })] }));
      const three = impactShapes(
        id,
        strike(0.15, {
          hits: [0, 1, 2].map((index) =>
            hit({ at: { x: 300 + index * 20, y: 300 }, damage: 0, healed: 1 }),
          ),
        }),
      );
      expect(three.length).toBeGreaterThan(one.length * 2);
      const none = impactShapes(id, strike(0.35, { hits: [], casterPaid: 11 }));
      expect(none.length).toBeGreaterThan(0);
      expect(Math.max(...xsOf(none))).toBeLessThan(250);
    });

    it("draws no thread and no price once its master has gone", () => {
      const gone = { caster: undefined, casterFeet: undefined, casterPaid: 11 };
      expect(
        impactShapes(id, strike(0.15, { hits: [hit({ damage: 0, healed: 1 })], ...gone })),
      ).toEqual(impactShapes(id, strike(0.15, { hits: [], ...gone })));
    });
  });

  describe("Verata's Sacrifice", () => {
    const id = "necromancer.veratas-sacrifice";
    /** How many smoke threads a strike draws: each tendril is four strokes. */
    const threads = (shapes: Shapes): number =>
      shapes.filter((shape) => shape.name === "strokePoints").length / 4;

    it("draws one thread per condition moved, and none with none moved", () => {
      const moved = [
        hit({ damage: 0, removed: 2, marked: true }),
        hit({ at: { x: 340, y: 300 }, damage: 0, removed: 1, marked: true }),
      ];
      expect(threads(impactShapes(id, strike(0.2, { hits: moved })))).toBe(3);
      expect(impactShapes(id, strike(0.2, { hits: [hit({ damage: 0, marked: true })] }))).toEqual(
        [],
      );
    });

    it("wears the mend round a minion's ribs, still at its mid frame under reduced motion", () => {
      const art = bodyArt(id);
      const still = (clock: number) => bodyShapes(art, onBody(clock, { reducedMotion: true }));
      expect(still(12).length).toBeGreaterThan(0);
      expect(still(13.3)).toEqual(still(12));
      expect(bodyShapes(art, onBody(13.3))).not.toEqual(bodyShapes(art, onBody(12)));
    });
  });

  describe("Infuse Condition", () => {
    const art = bodyArt("necromancer.infuse-condition");
    /** The stub's pale bead: its last circle, the one at its tip. */
    const tipOf = (minionAt: Point | undefined): Point => {
      const circles = bodyShapes(art, onBody(12, { minion: minionAt })).filter(
        (shape) => shape.name === "fillCircle",
      );
      const last = circles[circles.length - 1];
      return { x: last?.args[0] ?? 0, y: last?.args[1] ?? 0 };
    };

    it("asks for its bearer's closest minion", () => {
      expect(art.wantsMinion).toBe(true);
    });

    it("points the stub at the minion, turning as it moves, and straight out with none", () => {
      const right = tipOf({ x: 300, y: 300 });
      const left = tipOf({ x: 100, y: 300 });
      const out = tipOf(undefined);
      expect(right.x).toBeGreaterThan(left.x);
      expect(out.x).toBeGreaterThan(200);
    });
  });

  describe("the stack", () => {
    it("keeps crown, band and stub apart and inside r+6", () => {
      const frame = onBody(12, { minion: { x: 260, y: 300 } });
      const looks = [CROWN, "necromancer.order-of-undeath", "necromancer.infuse-condition"].map(
        (id) => bodyShapes(bodyArt(id), frame),
      );
      const reach = frame.radius + 6;
      const boxes = looks.map((shapes) => {
        const xs = xsOf(shapes);
        const ys = ysOf(shapes);
        for (const x of xs) {
          expect(Math.abs(x - frame.at.x)).toBeLessThanOrEqual(reach);
        }
        for (const y of ys) {
          expect(y).toBeGreaterThanOrEqual(frame.at.y - frame.tall - 6);
        }
        return { top: Math.min(...ys), bottom: Math.max(...ys) };
      });
      const [crown, band] = boxes;
      // The crown on the top rim, the band across the chest below it.
      expect(crown?.bottom ?? 0).toBeLessThan(band?.top ?? 0);
    });
  });

  describe("Taste of Death", () => {
    it("draws the thick thread from the minion it stole from, not from the healed master", () => {
      const id = "necromancer.taste-of-death";
      const minionHit = hit({ damage: 1 });
      const master = hit({ at: { x: 200, y: 281 }, damage: 0, healed: 1 });
      expect(impactShapes(id, strike(0.15, { hits: [minionHit, master] }))).toEqual(
        impactShapes(id, strike(0.15, { hits: [minionHit] })),
      );
    });
  });

  describe("Feast for the Dead", () => {
    const id = "necromancer.feast-for-the-dead";
    const fed = [
      hit({ damage: 0, healed: 1 }),
      hit({ at: { x: 340, y: 300 }, damage: 0, healed: 1 }),
    ];

    it("runs tendrils from the spent minion, and only the pulses without it", () => {
      const spent = { x: 260, y: 340 };
      const withSpent = impactShapes(id, strike(0.2, { hits: fed, spent }));
      expect(withSpent.some((shape) => shape.name === "strokePoints")).toBe(true);
      expect(Math.max(...ysOf(withSpent))).toBeGreaterThan(320);
      expect(impactShapes(id, strike(0.2, { hits: fed }))).toEqual([]);
      const pulses = impactShapes(id, strike(0.45, { hits: fed }));
      expect(pulses.length).toBeGreaterThan(0);
      expect(pulses.some((shape) => shape.name === "strokePoints")).toBe(false);
    });
  });
});
