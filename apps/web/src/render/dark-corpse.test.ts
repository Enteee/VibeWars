import { getSkill } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { signatureStrikeOf } from "./combat-feedback.js";
import { BONE } from "./dark-risen.js";
import { colourOf } from "./dark-rot.js";
import { AIR_CAP } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import {
  exploitedBy,
  signatureOf,
  stepOf,
  type ExploitBody,
  type GroundAuraArt,
  type GroundAuraFrame,
  type ImpactArt,
  type ImpactFrame,
  type Point,
} from "./skill-signatures.js";
import { hit, marks, seen, strike } from "./signatures/test-support.js";

/** The slice's seven, and the hooks the card gives each (#5411). */
const HOOKS = {
  "necromancer.soul-feast": ["cast", "impact"],
  "necromancer.consume-corpse": ["cast", "impact"],
  "necromancer.necrotic-traversal": ["cast", "impact"],
  "necromancer.putrid-explosion": ["impact"],
  "necromancer.well-of-suffering": ["groundAura"],
  "necromancer.well-of-the-profane": ["groundAura"],
  "necromancer.putrid-flesh": ["cast", "impact"],
} as const;

const IMPACTS = Object.entries(HOOKS)
  .filter(([, hooks]) => (hooks as readonly string[]).includes("impact"))
  .map(([id]) => id);
const WELLS = ["necromancer.well-of-suffering", "necromancer.well-of-the-profane"] as const;

/** The corpse a strike exploited, and its caster's step: off the caster, which stands at 200, 281. */
const CORPSE = { x: 150, y: 330 };
const STEP = { from: { x: 120, y: 250 }, to: { x: 200, y: 281 } };

/** Three foes round the strike's first body, each given Poison and Disease. */
const FOES = [
  hit({ at: { x: 300, y: 300 }, applied: ["poison", "disease"] }),
  hit({ at: { x: 330, y: 312 }, applied: ["poison", "disease"] }),
  hit({ at: { x: 276, y: 322 }, applied: ["poison", "disease"] }),
];

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function auraOf(id: string): GroundAuraArt {
  const art = signatureOf(id)?.groundAura;
  if (art === undefined) {
    throw new Error(`${id} has no aura`);
  }
  return art;
}

function marksOf(art: ImpactArt, frame: ImpactFrame): ReturnType<typeof marks> {
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** Every box the strike names: its own, its caster's, its corpse's, its step's and its spent minion's. */
function boxesOf(art: ImpactArt, frame: ImpactFrame): Box[] {
  return [
    art.bounds(frame.at.x, frame.at.y, frame.radius),
    ...(art.casterBounds === undefined || frame.caster === undefined
      ? []
      : [art.casterBounds(frame.caster)]),
    ...(art.exploitedBounds === undefined || frame.exploited === undefined
      ? []
      : [art.exploitedBounds(frame.exploited, frame.caster)]),
    ...(art.stepBounds === undefined || frame.step === undefined
      ? []
      : [art.stepBounds(frame.step.from)]),
    ...(art.spentBounds === undefined || frame.spent === undefined
      ? []
      : [art.spentBounds(frame.spent)]),
  ];
}

function inside(point: Point, boxes: readonly Box[]): boolean {
  return boxes.some(
    (box) =>
      point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom,
  );
}

function corpse(id: string, x: number, y: number, at: Partial<ExploitBody> = {}): ExploitBody {
  return {
    id,
    position: { x, y },
    layer: 0,
    dead: true,
    exploited: false,
    creatureLook: undefined,
    ...at,
  };
}

/** A well placed at 10 s for 10 s. */
function well(clock: number, at: Partial<GroundAuraFrame> = {}): GroundAuraFrame {
  return {
    x: 200,
    y: 300,
    radius: 109,
    clock,
    startedAt: 10,
    endsAt: 20,
    reducedMotion: false,
    seed: 11,
    ...at,
  };
}

function message(skillId: string, events: CombatMessage["events"]): CombatMessage {
  return {
    casterSessionId: "necro",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  };
}

describe("Death Magic, the corpse spent (#5411)", () => {
  it.each(Object.entries(HOOKS))(
    "%s: is a real skill with exactly the card's hooks",
    (id, want) => {
      expect(getSkill(id), id).toBeDefined();
      const hooks = Object.entries(signatureOf(id) ?? {})
        .filter(([, art]) => art !== undefined)
        .map(([hook]) => hook)
        .sort();
      expect(hooks).toEqual([...want].sort());
    },
  );

  describe("exploitedBy", () => {
    const before = [corpse("a", 150, 330), corpse("b", 600, 300), corpse("c", 160, 300)];
    const feet = { x: 200, y: 281 };

    it("finds the corpse that turned inside the reach", () => {
      const after = [corpse("a", 150, 330, { exploited: true }), ...before.slice(1)];
      expect(exploitedBy(before, after, feet, 0, 420)).toEqual({ x: 150, y: 330 });
    });

    it("finds none outside the reach, on another layer, or with no turn", () => {
      const far = [before[0] ?? corpse("a", 0, 0), corpse("b", 600, 300, { exploited: true })];
      expect(exploitedBy(before, far, feet, 0, 300)).toBeUndefined();
      const up = [corpse("a", 150, 330, { exploited: true, layer: 1 })];
      expect(exploitedBy([corpse("a", 150, 330, { layer: 1 })], up, feet, 0, 420)).toBeUndefined();
      expect(exploitedBy(before, before, feet, 0, 420)).toBeUndefined();
      // Already exploited before: no turn.
      const old = [corpse("a", 150, 330, { exploited: true })];
      expect(exploitedBy(old, old, feet, 0, 420)).toBeUndefined();
    });

    it("takes the nearest of two that turned at once", () => {
      const after = [
        corpse("a", 150, 330, { exploited: true }),
        before[1] ?? corpse("b", 0, 0),
        corpse("c", 160, 300, { exploited: true }),
      ];
      expect(exploitedBy(before, after, feet, 0, 420)).toEqual({ x: 160, y: 300 });
    });
  });

  describe("stepOf", () => {
    it("knows a jump further than a walk can, and not a walk", () => {
      expect(stepOf({ x: 0, y: 0 }, { x: 200, y: 0 }, 14)).toEqual({
        from: { x: 0, y: 0 },
        to: { x: 200, y: 0 },
      });
      expect(stepOf({ x: 0, y: 0 }, { x: 8, y: 3 }, 14)).toBeUndefined();
    });
  });

  it("signatureStrikeOf knows a strike that shadow stepped its caster, and not another body", () => {
    const stepped = message("necromancer.consume-corpse", [
      {
        kind: "skill-used",
        casterId: "necro",
        skillId: "necromancer.consume-corpse",
        targetId: "necro",
      },
      { kind: "shadow-stepped", targetId: "necro", toId: "corpse-1" },
      { kind: "heal", targetId: "necro", amount: 85 },
    ]);
    expect(signatureStrikeOf(stepped)?.stepped).toBe(true);
    const other = message("necromancer.consume-corpse", [
      { kind: "shadow-stepped", targetId: "ally", toId: "corpse-1" },
      { kind: "heal", targetId: "necro", amount: 85 },
    ]);
    expect(signatureStrikeOf(other)?.stepped).toBe(false);
  });

  it.each(IMPACTS)("%s: draws inside its named bounds", (id) => {
    const art = impactOf(id);
    for (const reducedMotion of [false, true]) {
      for (const age of [0.02, 0.15, 0.3, 0.5]) {
        const frame = strike(age, {
          hits: FOES,
          exploited: CORPSE,
          step: STEP,
          spent: { x: 250, y: 340 },
          casterPaid: 40,
          reducedMotion,
        });
        const boxes = boxesOf(art, frame);
        const points = marksOf(art, frame).flatMap((mark) => mark.points);
        if (age === 0.02) {
          expect(points.length, id).toBeGreaterThan(0);
        }
        for (const point of points) {
          expect(inside(point, boxes), `${id} ${String(age)} ${JSON.stringify(point)}`).toBe(true);
        }
      }
    }
  });

  it.each(IMPACTS)("%s: nothing over a body past the 600 ms cap", (id) => {
    const art = impactOf(id);
    for (const age of [AIR_CAP, 0.8]) {
      const frame = strike(age, { hits: FOES, exploited: CORPSE, step: STEP, spent: CORPSE });
      expect(seen((painter) => art.paintAir(painter, frame))).toEqual([]);
      expect(art.life(frame)).toBeLessThanOrEqual(AIR_CAP);
    }
  });

  it("Soul Feast runs its thread off the corpse that turned, and only the pulse with none seen", () => {
    const art = impactOf("necromancer.soul-feast");
    const fed = marksOf(art, strike(0.2, { exploited: CORPSE }));
    const bare = marksOf(art, strike(0.2, { exploited: undefined }));
    expect(fed.length).toBeGreaterThan(bare.length);
    expect(bare.length).toBeGreaterThan(0);
    const nearCorpse = (points: readonly Point[]): boolean =>
      points.some((point) => Math.hypot(point.x - CORPSE.x, point.y - CORPSE.y) < 8);
    expect(fed.some((mark) => nearCorpse(mark.points))).toBe(true);
    expect(bare.some((mark) => nearCorpse(mark.points))).toBe(false);
  });

  it("Consume Corpse plays the step only from a step seen, for 300 ms, held at its middle", () => {
    const art = impactOf("necromancer.consume-corpse");
    expect(marksOf(art, strike(0.1, { step: undefined }))).toEqual([]);
    const stepped = marksOf(art, strike(0.1, { step: STEP }));
    const at = (point: Point, near: Point): boolean =>
      Math.abs(point.x - near.x) < 20 && point.y <= near.y + 2;
    // The afterimage where it stood, the tufts where it landed.
    expect(stepped.some((mark) => mark.points.every((point) => at(point, STEP.from)))).toBe(true);
    expect(stepped.some((mark) => mark.points.every((point) => at(point, STEP.to)))).toBe(true);
    expect(marksOf(art, strike(0.31, { step: STEP }))).toEqual([]);
    const still = (age: number) => marksOf(art, strike(age, { step: STEP, reducedMotion: true }));
    // Past the still flash the afterimage holds on the ground; nothing stays over the body.
    expect(still(0.2)).toEqual(still(0.28));
    expect(still(0.2).length).toBeGreaterThan(0);
  });

  it("Necrotic Traversal pulses its fuel, smothers Poison on every foe and Disease on the caster", () => {
    const art = impactOf("necromancer.necrotic-traversal");
    const drawn = marksOf(art, strike(0.2, { hits: FOES, exploited: CORPSE, step: STEP }));
    const poison = colourOf("poison");
    const disease = colourOf("disease");
    expect(drawn.filter((mark) => mark.colour === poison).length).toBe(FOES.length * 3);
    expect(drawn.filter((mark) => mark.colour === disease).length).toBe(3);
    const fuel = (frame: ImpactFrame): boolean =>
      marksOf(art, frame).some((mark) =>
        mark.points.every((point) => Math.hypot(point.x - CORPSE.x, point.y - CORPSE.y) < 10),
      );
    expect(fuel(strike(0.1, { hits: FOES, exploited: CORPSE }))).toBe(true);
    expect(fuel(strike(0.1, { hits: FOES, exploited: undefined }))).toBe(false);
  });

  it("Putrid Explosion flings its bone splinters flat out to the nearby ring, and holds still", () => {
    const art = impactOf("necromancer.putrid-explosion");
    const frame = strike(0.4, { radius: 81 });
    const splinters = marksOf(art, frame).filter((mark) => mark.colour === BONE);
    expect(splinters.length).toBe(12);
    for (const point of splinters.flatMap((mark) => mark.points)) {
      expect(Math.abs(point.x - frame.at.x)).toBeLessThanOrEqual(81);
      // Flat: never further up or down than the ring lies.
      expect(Math.abs(point.y - frame.at.y)).toBeLessThanOrEqual(81 * 0.42 + 0.01);
    }
    const still = (age: number) => marksOf(art, strike(age, { reducedMotion: true }));
    expect(still(0.2)).toEqual(still(0.41));
  });

  it("Putrid Flesh runs smoke from the spent minion only when it was seen, and clots every foe it diseased", () => {
    const art = impactOf("necromancer.putrid-flesh");
    const ground = (frame: ImpactFrame) => seen((painter) => art.paintGround(painter, frame));
    expect(ground(strike(0.2, { hits: FOES, spent: undefined }))).toEqual([]);
    expect(ground(strike(0.2, { hits: FOES, spent: CORPSE })).length).toBeGreaterThan(0);
    const disease = colourOf("disease");
    const clots = (frame: ImpactFrame): number =>
      marksOf(art, frame).filter((mark) => mark.colour === disease).length;
    // The clots cling as the smoke arrives, at once with no minion seen.
    expect(clots(strike(0.1, { hits: FOES, spent: CORPSE }))).toBe(0);
    expect(clots(strike(0.35, { hits: FOES, spent: CORPSE }))).toBe(FOES.length * 3);
    expect(clots(strike(0.1, { hits: FOES, spent: undefined }))).toBe(FOES.length * 3);
    const clean = FOES.map((foe) => ({ ...foe, applied: [] }));
    expect(clots(strike(0.35, { hits: clean, spent: CORPSE }))).toBe(0);
  });

  it.each(WELLS)("%s: draws its heart inside its bounds while it lasts, then nothing", (id) => {
    const art = auraOf(id);
    for (const reducedMotion of [false, true]) {
      for (const clock of [10, 10.4, 15]) {
        const frame = well(clock, { reducedMotion });
        const shapes = seen((painter) => {
          art.paintGround(painter, frame);
          art.paintEdge(painter, frame);
        });
        expect(shapes.length).toBeGreaterThan(0);
        const box = art.bounds(frame.x, frame.y, frame.radius);
        for (const point of marks((painter) => {
          art.paintGround(painter, frame);
          art.paintEdge(painter, frame);
        }).flatMap((mark) => mark.points)) {
          expect(inside(point, [box]), `${id} ${JSON.stringify(point)}`).toBe(true);
        }
      }
    }
    expect(seen((painter) => art.paintGround(painter, well(20.01)))).toEqual([]);
  });

  it("tells the two Death hearts apart: drips with maroon seeps, against a sunk brass ring", () => {
    const shapesOf = (id: string) => marks((painter) => auraOf(id).paintGround(painter, well(15)));
    const suffering = shapesOf("necromancer.well-of-suffering");
    const profane = shapesOf("necromancer.well-of-the-profane");
    expect(suffering.some((mark) => mark.colour === 0x6e1a2c)).toBe(true);
    expect(profane.some((mark) => mark.colour === 0x6e1a2c)).toBe(false);
    // Three arcs, each its own stroke in the tarnished brass.
    expect(profane.filter((mark) => mark.colour === 0x8f7448)).toHaveLength(3);
    expect(suffering.some((mark) => mark.colour === 0x8f7448)).toBe(false);
  });
});
