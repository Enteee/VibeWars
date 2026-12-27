import { findStatusDefinition, getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { CastBeat } from "./attack-clock.js";
import { FLASH_SECONDS } from "./cast-beats.js";
import type { Box } from "./graphics-cull.js";
import { STILL_FLASH } from "./signature-kit.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  inkOf,
  marks,
  onBody,
  statusOf,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import {
  ANSWER,
  CLASP,
  CLASP_DOWN,
  ELITE_CLASP,
  EMBERS_SECONDS,
  FEATHERS,
  GATHERED,
  HEART,
  hotAngle,
  JAW_CLOSED,
  JAW_OPEN,
  JAWS_SECONDS,
  JAWS_STAND,
  LET_GO,
  LIGHT,
  POST,
  POST_X,
  RAISED_SECONDS,
  RAISED_UP,
  REFUSAL,
  REFUSAL_REACH,
  REFUSAL_SECONDS,
  SLIP,
  STEEL_LEADERSHIP_SIGNATURES,
  TEMPER_OUT,
  THROWN_EMBERS,
  THROWN_OPEN,
  WINGS_UP,
} from "./steel-leadership.js";
import { BRAND_FLAME } from "./steel-arrows.js";
import { ownsSliver, SLIVERS } from "./steel-signets.js";
import { PARAGON_CREAM, PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, FOE_STEEL, IRON, overBand, SPARK, STEEL } from "./steel-vocab.js";

const RETURN = "paragon.signet-of-return";
const GLOWING = "paragon.glowing-signet";
const AWE = "paragon.awe";
const COMFORT = "paragon.leaders-comfort";
const FOCUSED = "paragon.focused-anger";
const NATURAL = "paragon.natural-temper";
const BOND = "paragon.angelic-bond";
const PROTECTION = "paragon.angelic-protection";
const SHIELD = "paragon.burning-shield";
const RAGE = "warrior.rage-of-the-ntouka";
const CUNNING = "warrior.warriors-cunning";

/** test-support's body: feet at 200, 300, radius 14. */
const FEET = { x: 200, y: 300 };
const R = 14;
const FIGURE = STACK_HEIGHT * ACTOR_RADIUS;
const EIGHT: readonly Point[] = Array.from({ length: 8 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 4),
  y: Math.sin((index * Math.PI) / 4),
}));

const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);
const long = (mark: Mark | undefined): number => {
  const [from, to] = [mark?.points[0], mark?.points.at(-1)];
  return from === undefined || to === undefined ? 0 : Math.hypot(to.x - from.x, to.y - from.y);
};
const inside = (box: Box, painted: readonly Mark[]): boolean =>
  painted
    .flatMap(inkOf)
    .every((p) => p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom);

/** The spear's tip, up and off to the side. */
const TIP = { x: FEET.x + 14, y: FEET.y - 30 };

function cast(beat: CastBeat, reducedMotion = false, art = CLASP): Mark[] {
  const frame = {
    hand: TIP,
    feet: FEET,
    facing: { x: 1, y: 0 },
    beat,
    corpses: [],
    clock: 3,
    reducedMotion,
    seed: 1,
  };
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}
const casting = (progress: number): CastBeat => ({
  phase: "casting",
  skillId: RETURN,
  progress,
  seconds: 4,
});

function impactOf(skill: string): ImpactArt {
  const art = signatureOf(skill)?.impact;
  if (art === undefined) {
    throw new Error(`${skill} has no impact`);
  }
  return art;
}

function drawn(skill: string, age: number, at: Partial<ImpactFrame>): Mark[] {
  const frame = strike(age, at);
  return marks((painter) => {
    impactOf(skill).paintGround(painter, frame);
    impactOf(skill).paintAir(painter, frame);
  });
}

const statusIn = (skill: string): string => skill.slice(skill.indexOf(".") + 1);

function frameOf(skill: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  const own = statusIn(skill);
  const worn = [...new Set([own, ...(at.worn ?? [])])].sort();
  return onBody(12, { statusId: own, ...at, worn });
}

const worn = (skill: string, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    bodyArt(skill).paintOver(painter, frameOf(skill, at));
  });

const ending = (skill: string, t: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => bodyArt(skill).end?.paint(painter, frameOf(skill, at), t));

describe("Leadership's signets, tests and the leader's own (1F2) (#5933)", () => {
  it("are nine with the 1F3 three, each with the hooks its card names", () => {
    const hooks = Object.entries(STEEL_LEADERSHIP_SIGNATURES).map(([id, signature]) => [
      id,
      Object.keys(signature ?? {}).sort(),
    ]);
    expect(Object.fromEntries(hooks)).toEqual({
      [RETURN]: ["cast", "impact"],
      [GLOWING]: ["cast", "impact"],
      [AWE]: ["impact"],
      [COMFORT]: ["impact"],
      [FOCUSED]: ["onBody"],
      [NATURAL]: ["onBody"],
      [BOND]: ["impact", "onBody"],
      [PROTECTION]: ["onBody"],
      [SHIELD]: ["impact", "onBody"],
    });
    for (const [id, signature] of Object.entries(STEEL_LEADERSHIP_SIGNATURES)) {
      expect(getSkill(id), id).toBeDefined();
      expect(signatureOf(id), id).toBe(signature);
      expect(getSkill(id)?.type === "signet", id).toBe(signature?.cast === CLASP);
    }
  });
});

describe("the clasp (1F2) (#5933)", () => {
  it("sits on the shaft, just down from the spear's tip and along it", () => {
    const [iron] = coloured(cast(casting(0.5)), IRON);
    const [from, to] = [iron?.points[0], iron?.points.at(-1)];
    if (from === undefined || to === undefined) {
      throw new Error("no clasp");
    }
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    expect(Math.hypot(middle.x - TIP.x, middle.y - TIP.y)).toBeCloseTo(CLASP_DOWN, 9);
    for (const p of [from, to]) {
      const off = (p.x - FEET.x) * (TIP.y - FEET.y) - (p.y - FEET.y) * (TIP.x - FEET.x);
      expect(off).toBeCloseTo(0, 6);
      expect(p.y).toBeGreaterThan(TIP.y);
    }
  });

  it("grows its gold line with the cast as the ring tightens onto it", () => {
    const at = [0, 0.5, 0.9].map((progress) => cast(casting(progress)));
    const golds = at.map((painted) => long(coloured(painted, PARAGON_GOLD)[0]));
    expect(golds[0]).toBe(0);
    expect(golds[1]).toBeGreaterThan(0);
    expect(golds[2]).toBeGreaterThan(golds[1] ?? 0);
    const rings = at.map((painted) => painted.find((mark) => mark.name === "strokeCircle"));
    const reach = rings.map((ring) => (ring?.points[1]?.x ?? 0) - (ring?.points[0]?.x ?? 0));
    expect(reach[1]).toBeLessThan(reach[0] ?? 0);
    expect(reach[2]).toBeLessThan(reach[1] ?? 0);
    expect(coloured(at[2] ?? [], SPARK)).toEqual([]);
    expect(cast(casting(1)).some((mark) => mark.name === "strokeCircle")).toBe(false);
  });

  it("is lit as it lets go, for the flash, and gone at once when stopped", () => {
    const released = (since: number): CastBeat => ({ phase: "released", skillId: RETURN, since });
    expect(coloured(cast(released(0)), SPARK).length).toBeGreaterThan(0);
    expect(cast(released(FLASH_SECONDS))).toEqual([]);
    for (const reducedMotion of [false, true]) {
      expect(
        cast({ phase: "stopped", skillId: RETURN, since: 0, progress: 0.5 }, reducedMotion),
      ).toEqual([]);
    }
  });

  it("stands closed through the cast under reduced motion", () => {
    for (const progress of [0, 0.5, 0.9]) {
      expect(cast(casting(progress), true)).toEqual(cast(casting(1)));
    }
  });

  it("is painted as it was before it took a look (Res Signet) (#6117)", () => {
    const text = (painted: readonly Mark[]): string[] =>
      painted.map(({ name, width, colour, alpha, points }) => {
        const at = points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
        return `${name} ${String(width)} ${colour.toString(16)} ${String(alpha)}: ${at}`;
      });
    const ring =
      "strokeCircle 1 c4ccd6 0.7: 204.04,276.34 218.04,276.34 211.04,269.34 211.04,283.34";
    const iron = "strokePoints 5 4a4e58 1: 209.60,279.42 212.48,273.26";
    const steel = "strokePoints 3 c4ccd6 1: 209.89,278.81 212.19,273.88";
    const hair = "strokePoints 0.7 d4a72c 1: 211.76,279.99 214.30,274.56";
    const half = "strokePoints 1.4 f0c850 1: 210.54,277.42 211.54,275.26";
    const whole = "strokePoints 1.4 f0c850 1: 210.03,278.50 212.05,274.19";
    const lit =
      "fillPoints 0 fff6d6 0.95: 211.04,270.34 212.65,274.73 217.04,276.34 212.65,277.96 " +
      "211.04,282.34 209.43,277.96 205.04,276.34 209.43,274.73";
    const released: CastBeat = { phase: "released", skillId: RETURN, since: 0 };
    expect(text(cast(casting(0.5)))).toEqual([ring, iron, steel, half]);
    expect(text(cast(released))).toEqual([iron, steel, whole, lit]);
    expect(text(cast(casting(0.5), false, ELITE_CLASP))).toEqual([ring, iron, steel, half, hair]);
    expect(text(cast(released, false, ELITE_CLASP))).toEqual([iron, steel, whole, hair, lit]);
  });
});

describe("the raised line (1F2) (#5933)", () => {
  const raised = hit({ raised: true });

  it("paints beside each body raised, and nothing for any other hit", () => {
    expect(drawn(RETURN, 0.3, { hits: [hit({ healed: 20 })] })).toEqual([]);
    expect(drawn(RETURN, 0.3, { hits: [] })).toEqual([]);
    const other = hit({ raised: true, at: { x: 400, y: 300 } });
    expect(coloured(drawn(RETURN, 0.3, { hits: [raised, other] }), PARAGON_GOLD)).toHaveLength(2);
  });

  it("is levered from flat to upright, left of the body and clear of it", () => {
    const post = (age: number, reducedMotion = false): readonly Point[] =>
      coloured(drawn(RETURN, age, { hits: [raised], reducedMotion }), IRON)[0]?.points ?? [];
    const flat = post(0);
    expect(flat[0]?.y).toBeCloseTo(flat[1]?.y ?? 0, 9);
    const upright = post(RAISED_UP * RAISED_SECONDS);
    expect(upright[1]?.x).toBeCloseTo(raised.at.x - POST_X, 9);
    expect((upright[0]?.y ?? 0) - (upright[1]?.y ?? 0)).toBeCloseTo(POST, 9);
    expect(POST_X).toBeGreaterThan(ACTOR_RADIUS);
    for (const age of [0, 0.3, RAISED_SECONDS]) {
      expect(post(age, true)).toEqual(upright);
    }
  });

  it("is over with its life", () => {
    expect(drawn(RETURN, RAISED_SECONDS + 0.01, { hits: [raised] })).toEqual([]);
  });
});

describe("the jaws (1F2) (#5933)", () => {
  const foe = hit({ targeted: true, damage: 0 });
  const dazed = hit({ targeted: true, damage: 0, applied: ["dazed"] });
  const HELD: readonly [string, Partial<ImpactFrame>][] = [
    [GLOWING, { hits: [foe], energy: true }],
    [AWE, { hits: [dazed] }],
  ];
  const FAILED: readonly [string, Partial<ImpactFrame>][] = [
    // At full Energy a met test sends no Energy event: the known read, not a bug (#5933).
    [GLOWING, { hits: [foe], energy: false }],
    [AWE, { hits: [foe] }],
    // A knock-down in this message is not the daze.
    [AWE, { hits: [hit({ ...foe, knocked: true })] }],
  ];
  /** How far the iron stands off the foe's middle. */
  const away = (painted: readonly Mark[]): number => {
    const p = coloured(painted, IRON)[0]?.points[0] ?? foe.at;
    return Math.hypot(p.x - foe.at.x, p.y - foe.at.y);
  };

  it("play on a test that sent nothing but its use", () => {
    for (const skill of [GLOWING, AWE]) {
      expect(impactOf(skill).emptyTarget, skill).toBe(true);
      const used = { kind: "skill-used", casterId: "me", skillId: skill, targetId: "foe" } as const;
      expect(
        strikeSent(skill, [used])?.hits.map((one) => one.targeted),
        skill,
      ).toEqual([true]);
    }
  });

  it("shut gold either side of the foe on a held test", () => {
    for (const [skill, at] of HELD) {
      for (const reducedMotion of [false, true]) {
        const painted = drawn(skill, 0.1, { ...at, reducedMotion });
        expect(coloured(painted, PARAGON_GOLD), skill).toHaveLength(2);
        expect(coloured(painted, STEEL), skill).toHaveLength(2);
        expect(coloured(painted, SPARK).length, skill).toBeGreaterThan(0);
        expect(away(painted), skill).toBeCloseTo(ACTOR_RADIUS + JAW_CLOSED, 9);
      }
      expect(away(drawn(skill, 0, at)), skill).toBeCloseTo(ACTOR_RADIUS + JAW_OPEN, 9);
    }
  });

  it("stand open and grey on a failed one, Awe's on a knock-down alone included", () => {
    for (const [skill, at] of FAILED) {
      for (const age of [0, 0.1, JAWS_STAND]) {
        const painted = drawn(skill, age, at);
        expect(coloured(painted, FOE_STEEL), skill).toHaveLength(2);
        expect(coloured(painted, PARAGON_GOLD), skill).toEqual([]);
        expect(coloured(painted, SPARK), skill).toEqual([]);
        expect(away(painted), skill).toBeCloseTo(ACTOR_RADIUS + JAW_OPEN, 9);
        // Over wet sand's floor of 0.5 (study § Floors) until they fade.
        expect(Math.min(...painted.map((mark) => mark.alpha)), skill).toBeGreaterThanOrEqual(0.5);
      }
    }
  });

  it("are drawn over the bodies, so a foe lying down hides neither", () => {
    for (const [skill, at] of HELD) {
      const ground = marks((painter) => {
        impactOf(skill).paintGround(painter, strike(0.1, at));
      });
      expect(ground, skill).toEqual([]);
    }
  });

  it("move to the ground past the still flash under reduced motion", () => {
    for (const [skill, at] of [...HELD, ...FAILED]) {
      const layers = (age: number): [ground: Mark[], air: Mark[]] => {
        const frame = strike(age, { ...at, reducedMotion: true });
        return [
          marks((painter) => {
            impactOf(skill).paintGround(painter, frame);
          }),
          marks((painter) => {
            impactOf(skill).paintAir(painter, frame);
          }),
        ];
      };
      const [under, over] = layers(0);
      expect(under, skill).toEqual([]);
      expect(over.length, skill).toBeGreaterThan(0);
      expect(layers(STILL_FLASH - 0.01), skill).toEqual([[], over]);
      expect(layers(STILL_FLASH), skill).toEqual([over, []]);
      expect(layers(JAWS_SECONDS), skill).toEqual([over, []]);
    }
  });

  it("fade away, and hold still under reduced motion", () => {
    for (const [skill, at] of [...HELD, ...FAILED]) {
      const mid = drawn(skill, JAWS_STAND + FADE_SECONDS / 2, at);
      expect(mid[0]?.alpha, skill).toBeCloseTo(0.5, 9);
      expect(drawn(skill, JAWS_SECONDS + 0.01, at), skill).toEqual([]);
      const still = { ...at, reducedMotion: true };
      expect(drawn(skill, 0, still), skill).toEqual(drawn(skill, JAWS_SECONDS, still));
    }
  });
});

describe("the gathering (1F2) (#5933)", () => {
  const leader = hit({ healed: 60 });

  it("draws six gold-lined strokes in to the leader", () => {
    const strokes = [0, 0.1, 0.2].map((age) =>
      coloured(drawn(COMFORT, age, { hits: [leader] }), PARAGON_GOLD),
    );
    const far = strokes.map((run) => {
      expect(run).toHaveLength(GATHERED);
      const p = run[0]?.points[0] ?? leader.at;
      return Math.hypot(p.x - leader.at.x, p.y - leader.at.y);
    });
    expect(far[1]).toBeLessThan(far[0] ?? 0);
    expect(far[2]).toBeLessThan(far[1] ?? 0);
  });

  it("paints nothing on an ally's heal or an unhurt leader", () => {
    expect(drawn(COMFORT, 0.1, { hits: [hit({ healed: 60, targeted: true })] })).toEqual([]);
    expect(drawn(COMFORT, 0.1, { hits: [hit()] })).toEqual([]);
  });

  it("is its first strokes held under reduced motion, and over with its life", () => {
    const still = (age: number): Mark[] =>
      drawn(COMFORT, age, { hits: [leader], reducedMotion: true });
    expect(still(0)).toEqual(still(FADE_SECONDS));
    expect(coloured(still(0.2), PARAGON_GOLD)).toEqual(
      coloured(drawn(COMFORT, 0, { hits: [leader] }), PARAGON_GOLD),
    );
    expect(still(FADE_SECONDS + 0.01)).toEqual([]);
  });
});

describe("the impacts' bounds (1F2) (#5933)", () => {
  it("hold everything they paint", () => {
    const all = [hit({ raised: true, targeted: true, applied: ["dazed"] })];
    const { x, y } = hit().at;
    for (const skill of [RETURN, GLOWING, AWE, COMFORT]) {
      const hits = skill === COMFORT ? [hit({ healed: 60 })] : all;
      const box = impactOf(skill).bounds(x, y, 0);
      for (const age of [0, 0.1, 0.2, 0.36, 0.5]) {
        expect(inside(box, drawn(skill, age, { hits, energy: true })), skill).toBe(true);
      }
    }
  });
});

describe("the tempers (1F2) (#5933)", () => {
  const ENCHANTMENT = "mending";
  const golden = (painted: readonly Mark[]): boolean => coloured(painted, PARAGON_GOLD).length > 0;

  it("are worn from their own status, a sliver with a gold spine; Focused Anger's the elite", () => {
    for (const skill of [FOCUSED, NATURAL]) {
      expect(statusOf(skill), skill).toBe(statusIn(skill));
      expect(golden(worn(skill)), skill).toBe(true);
      expect(coloured(worn(skill), ELITE_GOLD).length > 0, skill).toBe(skill === FOCUSED);
      expect(getSkill(skill)?.elite ?? false, skill).toBe(skill === FOCUSED);
    }
    expect(golden(worn(CUNNING))).toBe(false);
  });

  it("share one sliver with the Warrior's: the first worn, sorted", () => {
    expect(SLIVERS).toEqual([...SLIVERS].sort());
    const skills = [FOCUSED, NATURAL, RAGE, CUNNING];
    expect(skills.map(statusIn)).toEqual(SLIVERS);
    skills.forEach((first, index) => {
      const all = { worn: skills.slice(index).map(statusIn) };
      expect(worn(first, all), first).toEqual(worn(first));
      for (const later of skills.slice(index + 1)) {
        expect(worn(later, all), `${later} under ${first}`).toEqual([]);
        expect(ownsSliver(statusIn(later), all.worn)).toBe(false);
      }
    });
  });

  it("put Natural Temper's gold out while its bearer is enchanted, the sliver kept", () => {
    expect(findStatusDefinition(ENCHANTMENT)?.category).toBe("enchantment");
    const bare = worn(NATURAL);
    const out = worn(NATURAL, { worn: [ENCHANTMENT] });
    expect(golden(out)).toBe(false);
    const sliver = bare.filter((mark) => mark.colour !== PARAGON_GOLD);
    expect(out.map((mark) => mark.points)).toEqual(sliver.map((mark) => mark.points));
    expect(out[0]?.alpha).toBeCloseTo((sliver[0]?.alpha ?? 0) * TEMPER_OUT, 9);
    // A stance is no enchantment, and Focused Anger never asks.
    expect(golden(worn(NATURAL, { worn: ["frenzy"] }))).toBe(true);
    expect(worn(FOCUSED, { worn: [ENCHANTMENT] })).toEqual(worn(FOCUSED));
  });

  it("hold still, inside their bounds and off every bar", () => {
    for (const skill of [FOCUSED, NATURAL]) {
      expect(worn(skill, { reducedMotion: true }), skill).toEqual(worn(skill));
      const box = bodyArt(skill).bounds(FEET.x, FEET.y, FIGURE, R);
      for (const facing of EIGHT) {
        const painted = worn(skill, { facing, tall: FIGURE });
        expect(painted.length, skill).toBeGreaterThan(0);
        expect(inside(box, painted), skill).toBe(true);
        for (const p of painted.flatMap((mark) => mark.points)) {
          expect(overBand(p, { at: FEET, tall: FIGURE }), skill).toBe(false);
        }
      }
    }
  });

  it("fade as they end, gone at once under reduced motion", () => {
    for (const skill of [FOCUSED, NATURAL]) {
      const half = ending(skill, 0.5);
      expect(
        half.map((mark) => mark.points),
        skill,
      ).toEqual(worn(skill).map((mark) => mark.points));
      expect(coloured(half, PARAGON_GOLD)[0]?.alpha, skill).toBeCloseTo(0.5, 9);
      expect(ending(skill, 0.5, { reducedMotion: true }), skill).toEqual([]);
    }
  });
});

/** The wings, painted under the body. */
const under = (skill: string, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    bodyArt(skill).paintUnder(painter, frameOf(skill, at));
  });
const pointsOf = (painted: readonly Mark[]): (readonly Point[])[] =>
  painted.map((mark) => mark.points);
/** Every pinion and feather is one steel blade. */
const blades = (painted: readonly Mark[]): Mark[] => coloured(painted, STEEL);

/** frameOf's clock is 12: ended by a save with time to run, or run out. */
const EARLY = { endsAt: 16 };
const RUN_OUT = { endsAt: 12 };

describe("the wings (1F3) (#5934)", () => {
  it("are a pair for the Bond with the elite's hairline, one low wing for the Protection", () => {
    for (const skill of [BOND, PROTECTION]) {
      expect(statusOf(skill), skill).toBe(statusIn(skill));
      expect(coloured(under(skill), PARAGON_GOLD).length > 0, skill).toBe(true);
      expect(coloured(under(skill), ELITE_GOLD).length > 0, skill).toBe(skill === BOND);
      expect(getSkill(skill)?.elite ?? false, skill).toBe(skill === BOND);
    }
    const sides = (skill: string): Set<number> =>
      new Set(
        blades(under(skill))
          .flatMap((mark) => mark.points)
          .filter((p) => Math.abs(p.x - FEET.x) > R)
          .map((p) => Math.sign(p.x - FEET.x)),
      );
    expect(sides(BOND)).toEqual(new Set([-1, 1]));
    expect(sides(PROTECTION)).toEqual(new Set([-1]));
  });

  it("paint under the body, never over it, still and never turning with it", () => {
    for (const skill of [BOND, PROTECTION]) {
      expect(worn(skill), skill).toEqual([]);
      for (const facing of EIGHT) {
        expect(under(skill, { facing }), skill).toEqual(under(skill));
      }
      expect(under(skill, { clock: 13.7 }), skill).toEqual(under(skill));
      expect(under(skill, { reducedMotion: true }), skill).toEqual(under(skill));
    }
  });

  it("stay inside their bounds, worn and slipping", () => {
    for (const skill of [BOND, PROTECTION]) {
      const box = bodyArt(skill).bounds(FEET.x, FEET.y, FIGURE, R);
      expect(inside(box, under(skill, { tall: FIGURE })), skill).toBe(true);
      for (const t of [0, 0.5, 0.99]) {
        expect(inside(box, ending(skill, t, { ...EARLY, tall: FIGURE })), skill).toBe(true);
      }
    }
  });

  it("slip off unlit when another's save ends the Bond early, and only fade when it runs out", () => {
    const start = pointsOf(under(BOND));
    const slipped = ending(BOND, 0.5, EARLY);
    pointsOf(slipped).forEach((points, index) => {
      points.forEach((p, corner) => {
        expect(p.x).toBeCloseTo(start[index]?.[corner]?.x ?? NaN, 9);
        expect(p.y).toBeCloseTo((start[index]?.[corner]?.y ?? NaN) + SLIP / 2, 9);
      });
    });
    expect(coloured(slipped, PARAGON_CREAM)).toEqual([]);
    expect(slipped.some((mark) => mark.name === "fillCircle")).toBe(false);
    expect(pointsOf(ending(BOND, 0.5, RUN_OUT))).toEqual(start);
    expect(blades(ending(BOND, 0.5, RUN_OUT))[0]?.alpha).toBeCloseTo(0.5, 9);
    // Reduced motion: they fade in place either way.
    expect(pointsOf(ending(BOND, 0.5, { ...EARLY, reducedMotion: true }))).toEqual(start);
    expect(bodyArt(BOND).end?.seconds).toBe(FADE_SECONDS);
  });

  it("skip the saved body's fall, whose refusal is its end", () => {
    expect(ending(BOND, 0.3, { ...EARLY, endedBySwing: true })).toEqual([]);
    expect(ending(BOND, 0.3, { ...EARLY, spentBy: "warrior.power-attack" })).toEqual([]);
  });

  it("only fade for Angelic Protection, however it ends", () => {
    for (const at of [EARLY, RUN_OUT, { ...EARLY, endedBySwing: true }]) {
      expect(pointsOf(ending(PROTECTION, 0.5, at))).toEqual(pointsOf(under(PROTECTION)));
    }
  });
});

describe("the refusal (1F3) (#5934)", () => {
  const saved = [hit({ healed: 164 })];
  const at = (share: number, more: Partial<ImpactFrame> = {}): Mark[] =>
    drawn(BOND, share * REFUSAL_SECONDS, { hits: saved, ...more });
  const widest = (painted: readonly Mark[]): number =>
    Math.max(...blades(painted).flatMap((mark) => mark.points.map((p) => p.x))) - hit().at.x;

  it("throws the saved body's wings open with light, held, then drops five feathers", () => {
    expect(widest(at(0))).toBeLessThan(widest(at(THROWN_OPEN)));
    expect(widest(at(0.4))).toBeCloseTo(widest(at(THROWN_OPEN)), 9);
    expect(blades(at(LET_GO))).toHaveLength(6);
    expect(FEATHERS).toHaveLength(5);
    const [early, late] = [blades(at(LET_GO + 0.05)), blades(at(0.95))];
    expect(early).toHaveLength(5);
    expect(late).toHaveLength(5);
    early.forEach((feather, index) => {
      expect(late[index]?.points[0]?.y).toBeGreaterThan(feather.points[0]?.y ?? Infinity);
    });
    expect(at(1.01)).toEqual([]);
  });

  it("lights gold discs and a cream heart, one light a refusal", () => {
    const open = at(THROWN_OPEN);
    const discs = open.filter((mark) => mark.name === "fillCircle");
    expect(discs.map((mark) => mark.colour)).toEqual([
      ...LIGHT.map(() => PARAGON_GOLD),
      PARAGON_CREAM,
    ]);
    [...LIGHT.map(([, alpha]) => alpha), HEART].forEach((alpha, index) => {
      expect(discs[index]?.alpha).toBeCloseTo(alpha, 9);
    });
    const two = at(THROWN_OPEN, { hits: [...saved, hit({ healed: 90, at: { x: 400, y: 300 } })] });
    expect(two).toHaveLength(2 * open.length);
  });

  it("paints nothing on the cast's message, and never declines a message", () => {
    const given = hit({ applied: ["angelic-bond"] });
    expect(at(0.2, { hits: [given] })).toEqual([]);
    expect(at(0.2, { hits: [{ ...given, healed: 20 }] })).toEqual([]);
    expect("takes" in REFUSAL).toBe(false);
  });

  it("grows from the shoulders, inside its hit's bounds", () => {
    const { at: feet } = hit();
    const tall = FIGURE;
    const box = REFUSAL.hitBounds?.({ x: feet.x, y: feet.y });
    if (box === undefined) {
      throw new Error("no hit bounds");
    }
    expect(box.right - feet.x).toBe(ACTOR_RADIUS + REFUSAL_REACH);
    for (const share of [0, THROWN_OPEN, 0.4, 0.6, 0.99]) {
      const painted = at(share, { hits: [hit({ healed: 164, tall })] });
      expect(painted.length).toBeGreaterThan(0);
      expect(inside(box, painted), String(share)).toBe(true);
    }
    const heart = coloured(at(0.2, { hits: [hit({ healed: 164, tall })] }), PARAGON_CREAM)[0];
    const ys = heart?.points.map((p) => p.y) ?? [];
    expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(feet.y - tall * WINGS_UP, 6);
  });

  it("under reduced motion stands open, then fades with no feathers", () => {
    const still = (age: number): Mark[] => drawn(BOND, age, { hits: saved, reducedMotion: true });
    expect(still(0)).toEqual(still(REFUSAL_SECONDS - 0.01));
    const fading = still(REFUSAL_SECONDS + FADE_SECONDS / 2);
    expect(pointsOf(fading)).toEqual(pointsOf(still(0)));
    expect(blades(fading)[0]?.alpha).toBeCloseTo(0.5, 6);
    expect(still(REFUSAL_SECONDS + FADE_SECONDS + 0.01)).toEqual([]);
  });
});

describe("the hot rim (1F3) (#5934)", () => {
  const hot = (painted: readonly Mark[]): Mark[] => coloured(painted, BRAND_FLAME);
  const BLOCKED = { spentBy: SHIELD };

  it("turns with the body on its shield side, heat and three embers on it, off every bar", () => {
    expect(statusOf(SHIELD)).toBe("burning-shield");
    expect(hot(worn(SHIELD)).filter((mark) => mark.name === "fillCircle")).toHaveLength(3);
    // A quarter turn turns it a quarter, where the bar does not push it aside.
    expect(hotAngle({ x: -1, y: 0 })).toBeCloseTo(hotAngle({ x: 0, y: 1 }) + Math.PI / 2, 9);
    const box = bodyArt(SHIELD).bounds(FEET.x, FEET.y, FIGURE, R);
    const looks = new Set<string>();
    for (const facing of EIGHT) {
      const painted = worn(SHIELD, { facing, tall: FIGURE });
      looks.add(JSON.stringify(pointsOf(painted)));
      expect(inside(box, painted)).toBe(true);
      expect(inside(box, ending(SHIELD, 0, { ...BLOCKED, facing, tall: FIGURE }))).toBe(true);
      for (const p of painted.flatMap((mark) => mark.points)) {
        expect(overBand(p, { at: FEET, tall: FIGURE })).toBe(false);
      }
    }
    expect(looks.size).toBeGreaterThan(4);
    expect(worn(SHIELD, { reducedMotion: true })).toEqual(worn(SHIELD));
  });

  it("is a spark on the cold rim for a block, and cools with none on running out", () => {
    const block = ending(SHIELD, 0.2, BLOCKED);
    expect(coloured(block, SPARK).length).toBeGreaterThan(0);
    expect(hot(block)).toEqual([]);
    const out = ending(SHIELD, 0.2);
    expect(coloured(out, SPARK)).toEqual([]);
    expect(hot(out)[0]?.alpha).toBeLessThan(coloured(out, STEEL)[0]?.alpha ?? 0);
    expect(hot(ending(SHIELD, 0.6))).toEqual([]);
  });

  it("holds the spark still under reduced motion", () => {
    const still = (t: number): Mark[] => ending(SHIELD, t, { ...BLOCKED, reducedMotion: true });
    expect(coloured(still(0), SPARK).length).toBeGreaterThan(0);
    expect(still((STILL_FLASH / FADE_SECONDS) * 0.9)).toEqual(still(0));
    expect(still(STILL_FLASH / FADE_SECONDS + 0.01)).toEqual([]);
  });

  it("throws four embers at each attacker the block set Burning, and none at an archer", () => {
    const burning = [hit({ applied: ["burning"] })];
    const seen = new Set<number>();
    for (let age = 0; age < EMBERS_SECONDS; age += 0.01) {
      for (const ember of hot(drawn(SHIELD, age, { hits: burning }))) {
        const [left, right] = ember.points;
        seen.add(Math.round(((right?.x ?? 0) - (left?.x ?? 0)) * 100));
      }
    }
    expect(seen.size).toBe(THROWN_EMBERS);
    expect(drawn(SHIELD, 0.1, { hits: [] })).toEqual([]);
    expect(drawn(SHIELD, 0.1, { hits: [hit()] })).toEqual([]);
    expect(drawn(SHIELD, 0.1, { hits: burning, reducedMotion: true })).toEqual([]);
    expect(drawn(SHIELD, EMBERS_SECONDS + 0.01, { hits: burning })).toEqual([]);
    expect("takes" in ANSWER).toBe(false);
  });

  it("flies them from the bearer's rim to the attacker's chest, inside the bounds", () => {
    const burning = [hit({ applied: ["burning"], at: { x: 240, y: 281 } })];
    const box = ANSWER.bounds(240, 281, 0);
    const lead = (age: number): number => {
      const [first] = hot(drawn(SHIELD, age, { hits: burning }));
      return ((first?.points[0]?.x ?? NaN) + (first?.points[1]?.x ?? NaN)) / 2;
    };
    expect(Math.abs(lead(0) - 200)).toBeLessThan(ACTOR_RADIUS + 10);
    expect(lead(0.24)).toBeGreaterThan(230);
    for (const age of [0, 0.1, 0.2, 0.3, 0.39]) {
      expect(inside(box, drawn(SHIELD, age, { hits: burning }))).toBe(true);
    }
  });
});
