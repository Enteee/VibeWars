import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { cueColourOf } from "./body-conditions.js";
import { AIR_CAP, STILL_FLASH } from "./fire-signatures.js";
import { arcsOf, countRingOut, TEAR_MOST } from "./dark-wells.js";
import {
  onBodyOf,
  signatureOf,
  type GroundAuraArt,
  type GroundAuraFrame,
  type ImpactArt,
} from "./skill-signatures.js";
import {
  type Shapes,
  seen,
  hit,
  strike,
  statusOf,
  bodyArt,
  onBody,
  bodyShapes,
  marks,
} from "./signatures/test-support.js";

/** The slice's twelve, and the hooks the card gives each (#5384). */
const HOOKS = {
  "necromancer.well-of-silence": ["groundAura", "onBody", "impact"],
  "necromancer.well-of-darkness": ["groundAura", "onBody", "impact"],
  "necromancer.well-of-ruin": ["groundAura", "impact"],
  "necromancer.well-of-weariness": ["groundAura", "impact"],
  "necromancer.lingering-curse": ["cast", "onBody"],
  "necromancer.rip-enchantment": ["cast", "impact"],
  "necromancer.corrupt-enchantment": ["cast", "impact", "onBody"],
  "necromancer.pain-of-disenchantment": ["cast", "impact"],
  "necromancer.rend-enchantments": ["cast", "impact"],
  "necromancer.desecrate-enchantments": ["cast", "impact"],
  "necromancer.defile-enchantments": ["cast", "impact"],
  "necromancer.chilblains": ["cast", "impact"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
const WELLS = SLICE.filter((id) => id.includes(".well-of-"));
/** The marks worn on a body, and whether each wants the body hexed. */
const WORN = {
  "necromancer.well-of-silence": false,
  "necromancer.well-of-darkness": true,
  "necromancer.lingering-curse": false,
  "necromancer.corrupt-enchantment": false,
} as const;
/** The strips whose tear plays from `removed`. */
const TEARS = [
  "necromancer.rip-enchantment",
  "necromancer.corrupt-enchantment",
  "necromancer.rend-enchantments",
  "necromancer.chilblains",
];
const NO_CASTER = { caster: undefined, casterFeet: undefined };
const LEFT = { x: -1, y: 0 };
const RIGHT = { x: 1, y: 0 };

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

function auraOf(id: string): GroundAuraArt {
  const art = signatureOf(id)?.groundAura;
  if (art === undefined) {
    throw new Error(`${id} has no groundAura`);
  }
  return art;
}

/** A well cast at 10 s for 12 s, its pool 109 px across, at 200, 300. */
function well(clock: number, at: Partial<GroundAuraFrame> = {}): GroundAuraFrame {
  return {
    x: 200,
    y: 300,
    radius: 109,
    clock,
    startedAt: 10,
    endsAt: 22,
    reducedMotion: false,
    seed: 11,
    ...at,
  };
}

function wellShapes(art: GroundAuraArt, at: GroundAuraFrame): Shapes {
  return seen((painter) => {
    art.paintGround(painter, at);
    art.paintEdge(painter, at);
  });
}

/** Everything an impact paints over `frames`, on both layers. */
function impactShapes(id: string, frames: readonly ReturnType<typeof strike>[]): Shapes {
  const impact = impactOf(id);
  return seen((painter) => {
    for (const frame of frames) {
      impact.paintGround(painter, frame);
      impact.paintAir(painter, frame);
    }
  });
}

/** A worn mark's frame: a well's aura status has no start or end, a hex has both. */
function worn(id: string, clock: number, at: Parameters<typeof onBody>[1] = {}) {
  const aura = id.includes(".well-of-");
  return onBody(clock, {
    ...(aura ? { startedAt: null, endsAt: null } : {}),
    ...at,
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

function strokes(shapes: Shapes): number {
  return shapes.filter((shape) => shape.name === "strokePoints").length;
}

describe("Curses, the wells and the strips (#5384)", () => {
  it.each(SLICE)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const signature = signatureOf(id) ?? {};
    const hooks = Object.entries(signature)
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual([...HOOKS[id]].sort());
  });

  describe("the wells", () => {
    it.each(WELLS)("%s: has a groundAura, and keeps the renderer's pool whole", (id) => {
      const art = auraOf(id);
      expect(art.poolShare(well(15))).toBe(1);
      for (const clock of [10, 10.2, 16, 21.9]) {
        expect(wellShapes(art, well(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
      }
      expect(wellShapes(art, well(22.01))).toEqual([]);
    });

    it("gives each well a heart of its own", () => {
      const looks = WELLS.map((id) => JSON.stringify(wellShapes(auraOf(id), well(15))));
      expect(new Set(looks).size).toBe(WELLS.length);
    });

    it.each(WELLS)("%s: grows its heart in over 400 ms", (id) => {
      const width = (clock: number): number => {
        const xs = xsOf(wellShapes(auraOf(id), well(clock)));
        return Math.max(...xs) - Math.min(...xs);
      };
      expect(width(10.1)).toBeLessThan(width(10.5));
    });

    it.each(WELLS)("%s: holds its heart at one still frame under reduced motion", (id) => {
      const still = (clock: number): Shapes =>
        wellShapes(auraOf(id), well(clock, { reducedMotion: true }));
      expect(still(10.1).length).toBeGreaterThan(0);
      expect(still(10.1)).toEqual(still(21.8));
    });

    it.each(WELLS)("%s: drops the price only when the caster paid", (id) => {
      const paid = impactShapes(id, [strike(0.1, { hits: [], casterPaid: 30 })]);
      expect(paid.length).toBeGreaterThan(0);
      // On a corpse, or the caster out of view: the heart plays and no price does.
      expect(impactShapes(id, [strike(0.1, { hits: [] })])).toEqual([]);
      expect(impactShapes(id, [strike(0.1, { hits: [], casterPaid: 30, ...NO_CASTER })])).toEqual(
        [],
      );
    });

    it("clots Well of Ruin's Cracked Armor on the foe its trigger cracked, and no other", () => {
      const id = "necromancer.well-of-ruin";
      const cracked = [strike(0.2, { hits: [hit({ damage: 0, applied: ["cracked-armor"] })] })];
      expect(impactShapes(id, cracked).length).toBeGreaterThan(0);
      const colours = marks((painter) => {
        impactOf(id).paintAir(painter, cracked[0] ?? strike(0.2));
      }).map((mark) => mark.colour);
      expect(colours).toContain(cueColourOf("cracked-armor"));
      expect(impactShapes(id, [strike(0.2, { hits: [hit({ damage: 1 })] })])).toEqual([]);
    });
  });

  describe("the worn marks", () => {
    it.each(Object.keys(WORN))("%s: wears its mark on the body of its own status", (id) => {
      expect(onBodyOf(statusOf(id))?.skillId).toBe(id);
    });

    it("veils only the hexed foes inside Darkness, and gags every foe inside Silence", () => {
      const veil = bodyArt("necromancer.well-of-darkness");
      const gag = bodyArt("necromancer.well-of-silence");
      const frame = worn("necromancer.well-of-darkness", 12);
      expect(bodyShapes(veil, frame)).toEqual([]);
      expect(bodyShapes(veil, { ...frame, hexed: true }).length).toBeGreaterThan(0);
      expect(bodyShapes(gag, frame).length).toBeGreaterThan(0);
      expect(seen((painter) => veil.end?.paint(painter, frame, 0.3))).toEqual([]);
      expect(
        seen((painter) => veil.end?.paint(painter, { ...frame, hexed: true }, 0.3)).length,
      ).toBeGreaterThan(0);
    });

    it("draws Lingering Curse's pall over 400 ms as it lands", () => {
      const art = bodyArt("necromancer.lingering-curse");
      const width = (clock: number): number => {
        const xs = xsOf(bodyShapes(art, onBody(clock)));
        return Math.max(...xs) - Math.min(...xs);
      };
      expect(width(10.1)).toBeLessThan(width(10.45));
      expect(width(10.45)).toBeCloseTo(width(12), 0);
    });

    it.each(Object.entries(WORN))(
      "%s: keeps inside r+6, clear of the health bar",
      (id, wantsHex) => {
        for (const tall of [14, 42]) {
          for (const facing of [LEFT, RIGHT]) {
            const frame = worn(id, 12, { radius: 14, tall, facing, hexed: wantsHex });
            const shapes = bodyShapes(bodyArt(id), frame);
            expect(shapes.length).toBeGreaterThan(0);
            for (const shape of shapes) {
              const [cx = 0, cy = 0, round = 0] = shape.args;
              const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
              const xs = circle
                ? [cx - round, cx + round]
                : shape.args.filter((_, index) => index % 2 === 0);
              const ys = circle ? [cy - round] : shape.args.filter((_, index) => index % 2 === 1);
              const what = `${id} tall ${String(tall)} ${shape.name}`;
              expect(Math.min(...ys), what).toBeGreaterThanOrEqual(300 - tall - 6);
              expect(Math.min(...xs), what).toBeGreaterThanOrEqual(200 - 14 - 6);
              expect(Math.max(...xs), what).toBeLessThanOrEqual(200 + 14 + 6);
            }
          }
        }
      },
    );

    it.each(Object.entries(WORN))(
      "%s: holds one still frame under reduced motion",
      (id, wantsHex) => {
        const still = (clock: number): Shapes =>
          bodyShapes(bodyArt(id), worn(id, clock, { reducedMotion: true, hexed: wantsHex }));
        expect(still(10.05).length).toBeGreaterThan(0);
        expect(still(10.05)).toEqual(still(14.2));
      },
    );
  });

  describe("the tear", () => {
    it("breaks into one arc per enchantment removed, two at least, eight at most, none for none", () => {
      expect(arcsOf(0)).toBe(0);
      expect(arcsOf(1)).toBe(2);
      expect(arcsOf(5)).toBe(5);
      expect(arcsOf(TEAR_MOST)).toBe(8);
      expect(arcsOf(12)).toBe(8);
    });

    it.each(TEARS)("%s: paints no tear when nothing came off", (id) => {
      const frames = [0.05, 0.15].map((age) =>
        strike(age, { hits: [hit({ damage: 0, marked: true })], ...NO_CASTER }),
      );
      expect(impactShapes(id, frames)).toEqual([]);
    });

    it("tears Rend's ring into as many arcs as came off, up to eight", () => {
      const id = "necromancer.rend-enchantments";
      const torn = (removed: number): number =>
        strokes(impactShapes(id, [strike(0.1, { hits: [hit({ damage: 0, removed })] })]));
      expect(torn(3)).toBeGreaterThan(torn(2));
      expect(torn(8)).toBeGreaterThan(torn(7));
      expect(torn(12)).toBe(torn(8));
    });

    it("drops Rend's price 600 ms late, and only when the caster paid", () => {
      const id = "necromancer.rend-enchantments";
      const foe = hit({ damage: 0, removed: 3 });
      const price = (age: number, casterPaid: number): number =>
        impactShapes(id, [strike(age, { hits: [], casterPaid })]).length;
      expect(price(0.3, 40)).toBe(0);
      expect(price(0.7, 40)).toBeGreaterThan(0);
      expect(price(0.7, 0)).toBe(0);
      expect(impactShapes(id, [strike(0.7, { hits: [foe] })])).toEqual([]);
    });

    it("clots Rip's Bleeding at the hem only where the Bleeding landed", () => {
      const id = "necromancer.rip-enchantment";
      const tear = impactShapes(id, [strike(0.15, { hits: [hit({ damage: 0, removed: 1 })] })]);
      const both = impactShapes(id, [
        strike(0.15, { hits: [hit({ damage: 0, removed: 1, applied: ["bleeding"] })] }),
      ]);
      expect(tear.length).toBeGreaterThan(0);
      expect(both.length).toBeGreaterThan(tear.length);
    });

    it("settles one of Corrupt's arcs from the ring onto the chest", () => {
      const id = "necromancer.corrupt-enchantment";
      const corrupt = (age: number) =>
        impactShapes(id, [strike(age, { hits: [hit({ damage: 0, removed: 1, marked: true })] })]);
      const rip = impactShapes("necromancer.rip-enchantment", [
        strike(0.15, { hits: [hit({ damage: 0, removed: 1 })] }),
      ]);
      expect(corrupt(0.15).length).toBeGreaterThan(rip.length);
      expect(Math.min(...ysOf(corrupt(0.25)))).toBeLessThan(Math.min(...ysOf(corrupt(0.01))));
    });

    it("rimes Chilblains' tear and clots the Poison at its caster, who is no hit", () => {
      const id = "necromancer.chilblains";
      const foe = hit({ damage: 1, removed: 2 });
      const rimed = impactShapes(id, [strike(0.1, { hits: [foe], ...NO_CASTER })]);
      const rend = impactShapes("necromancer.rend-enchantments", [
        strike(0.1, { hits: [foe], ...NO_CASTER }),
      ]);
      expect(rimed.length).toBeGreaterThan(rend.length);
      const alone = impactShapes(id, [strike(0.2, { hits: [] })]);
      expect(alone.length).toBeGreaterThan(0);
      expect(Math.max(...xsOf(alone))).toBeLessThan(250);
    });

    it.each(TEARS)("%s: holds the tear half lifted under reduced motion", (id) => {
      const at = (age: number) =>
        impactShapes(id, [
          strike(age, {
            hits: [hit({ damage: 0, removed: 3, marked: true })],
            reducedMotion: true,
            ...NO_CASTER,
          }),
        ]);
      expect(at(0.02).length).toBeGreaterThan(0);
      expect(at(0.02)).toEqual(at(0.08));
    });
  });

  describe("Pain of Disenchantment", () => {
    const id = "necromancer.pain-of-disenchantment";
    const source = hit({ damage: 0, removed: 2, healthLost: 1 });

    it("plays nothing when nothing came off", () => {
      const neighbour = hit({ at: { x: 340, y: 300 }, damage: 0, healthLost: 1 });
      expect(impactShapes(id, [strike(0.1, { hits: [neighbour] })])).toEqual([]);
    });

    it("flies a shard only to the neighbours that lost health", () => {
      const hurt = hit({ at: { x: 360, y: 300 }, damage: 0, healthLost: 1 });
      const spared = hit({ at: { x: 360, y: 300 }, damage: 0 });
      const alone = impactShapes(id, [strike(0.1, { hits: [source] })]);
      expect(impactShapes(id, [strike(0.1, { hits: [source, spared] })])).toEqual(alone);
      const shards = impactShapes(id, [strike(0.1, { hits: [source, hurt] })]);
      expect(shards.length).toBeGreaterThan(alone.length);
      // Then the snap, on the rim of the neighbour facing the stripped body.
      const snapped = impactShapes(id, [strike(0.35, { hits: [source, hurt] })]);
      expect(Math.max(...xsOf(snapped))).toBeGreaterThan(Math.max(...xsOf(alone)));
    });

    it("shatters into three arcs at most", () => {
      const arcs = (removed: number): number =>
        strokes(impactShapes(id, [strike(0.1, { hits: [hit({ damage: 0, removed })] })]));
      expect(arcs(3)).toBeGreaterThan(arcs(2));
      expect(arcs(6)).toBe(arcs(3));
    });

    it("holds its shard mid-flight under reduced motion", () => {
      const hurt = hit({ at: { x: 360, y: 300 }, damage: 0, healthLost: 1 });
      const at = (age: number) =>
        impactShapes(id, [strike(age, { hits: [source, hurt], reducedMotion: true })]);
      expect(at(0.02).length).toBeGreaterThan(0);
      expect(at(0.02)).toEqual(at(0.1));
    });
  });

  describe("Desecrate and Defile: the count", () => {
    const ids = ["necromancer.desecrate-enchantments", "necromancer.defile-enchantments"];

    it.each(ids)("%s: rings once per enchantment the foe wore, and a bare foe not at all", (id) => {
      const rings = (enchantments: number): number =>
        strokes(impactShapes(id, [strike(0.4, { hits: [hit({ damage: 2, enchantments })] })])) -
        strokes(impactShapes(id, [strike(0.4, { hits: [hit({ damage: 2 })] })]));
      expect(rings(0)).toBe(0);
      expect(rings(1)).toBe(2);
      expect(rings(4)).toBe(8);
      expect(
        impactShapes(id, [strike(0.4, { hits: [hit({ damage: 0, enchantments: 3 })] })]),
      ).toEqual([]);
    });

    it("keeps every ring of the count inside r+6", () => {
      for (const count of [1, 2, 4, 9]) {
        for (let index = 0; index < count; index += 1) {
          expect(countRingOut(index, count)).toBeLessThanOrEqual(6);
        }
      }
    });

    it("puts all the rings on at once under reduced motion", () => {
      const id = "necromancer.desecrate-enchantments";
      const at = (age: number) =>
        impactShapes(id, [
          strike(age, { hits: [hit({ damage: 2, enchantments: 4 })], reducedMotion: true }),
        ]);
      expect(strokes(at(0.01))).toBeGreaterThanOrEqual(8);
      expect(at(0.01)).toEqual(at(0.1));
    });
  });

  it.each(SLICE.filter((id) => (HOOKS[id] as readonly string[]).includes("impact")))(
    "%s: draws inside its strike's or its caster's bounds",
    (id) => {
      const impact = impactOf(id);
      const hits = [
        hit({
          damage: 2,
          removed: 8,
          healthLost: 1,
          enchantments: 4,
          applied: ["bleeding", "cracked-armor"],
        }),
        hit({ at: { x: 340, y: 300 }, damage: 1, healthLost: 1 }),
      ];
      for (const age of [0.05, 0.15, 0.3, 0.7]) {
        const frame = strike(age, { hits, casterPaid: 20 });
        const boxes = [
          impact.bounds(frame.at.x, frame.at.y, frame.radius),
          ...(impact.casterBounds === undefined || frame.caster === undefined
            ? []
            : [impact.casterBounds(frame.caster)]),
        ];
        const shapes = impactShapes(id, [frame]);
        if (shapes.length === 0) {
          continue;
        }
        expect(Math.min(...xsOf(shapes))).toBeGreaterThanOrEqual(
          Math.min(...boxes.map((box) => box.left)),
        );
        expect(Math.max(...xsOf(shapes))).toBeLessThanOrEqual(
          Math.max(...boxes.map((box) => box.right)),
        );
        expect(Math.min(...ysOf(shapes))).toBeGreaterThanOrEqual(
          Math.min(...boxes.map((box) => box.top)),
        );
        expect(Math.max(...ysOf(shapes))).toBeLessThanOrEqual(
          Math.max(...boxes.map((box) => box.bottom)),
        );
      }
    },
  );

  it.each(SLICE.filter((id) => (HOOKS[id] as readonly string[]).includes("impact")))(
    "%s: draws while it plays, nothing once it has played, nothing over a body past the cap",
    (id) => {
      const impact = impactOf(id);
      const hits = [
        hit({
          damage: 2,
          removed: 3,
          healthLost: 1,
          enchantments: 2,
          applied: ["bleeding", "cracked-armor"],
        }),
        hit({ at: { x: 340, y: 300 }, damage: 1, healthLost: 1 }),
      ];
      const at = { hits, casterPaid: 20 };
      expect(impactShapes(id, [strike(0.05, at)]).length).toBeGreaterThan(0);
      const life = impact.life(strike(0, at));
      expect(life).toBeGreaterThan(0);
      expect(life).toBeLessThanOrEqual(10);
      expect(impactShapes(id, [strike(life + 0.01, at)])).toEqual([]);
      // Rend's price lands at its caster 600 ms late, by the card: the cap is the struck body's.
      const struck = { hits };
      const air = (frame: ReturnType<typeof strike>) =>
        seen((painter) => {
          impact.paintAir(painter, frame);
        });
      for (const age of [AIR_CAP, 0.8, 1.5]) {
        expect(air(strike(age, struck)), `${id} at ${String(age)} s`).toEqual([]);
      }
      for (const age of [STILL_FLASH, 0.4, 1.5]) {
        const still = strike(age, { ...struck, reducedMotion: true });
        expect(air(still), `${id} still at ${String(age)} s`).toEqual([]);
      }
    },
  );
});
