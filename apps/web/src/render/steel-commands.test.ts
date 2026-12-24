import { AREA_EARSHOT, findStatusDefinition, getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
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
  marks,
  nearCaster,
  onBody,
  statusOf,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { COMMAND_GLYPH, type CommandKind, SPINE } from "./steel-commands.js";
import {
  BREAK_SECONDS,
  glyphOf,
  PLATE_HALF,
  RALLY,
  rallyOwner,
  rallyPlaces,
} from "./steel-shouts.js";
import { RIM_IN, RIM_OUT } from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, IRON_DARK, overBand, SPARK, STEEL } from "./steel-vocab.js";

const FALL_BACK = "paragon.fall-back";
const STAND = "paragon.stand-your-ground";
const INCOMING = "paragon.incoming";
const GODSPEED = "paragon.godspeed";
const RETURN = "paragon.we-shall-return";
const FIVE = [FALL_BACK, STAND, INCOMING, GODSPEED, RETURN] as const;
type Command = (typeof FIVE)[number];
const KIND: Readonly<Record<Command, CommandKind>> = {
  [FALL_BACK]: "move",
  [STAND]: "guard",
  [INCOMING]: "move",
  [GODSPEED]: "move",
  [RETURN]: "life",
};
/** The two the bearer's own attack ends. */
const BREAKING = [FALL_BACK, STAND] as const;
const WATCH = "warrior.watch-yourself";
/** An attack skill of the bearer's own. */
const ATTACK = "paragon.barbed-spear";
/** A rally status that sorts before all five. */
const EARLIER = "charge";

/** test-support's body: feet at 200, 300, radius 14. */
const FEET = { x: 200, y: 300 };
const R = 14;
const WORN = 12;
/** A figure's height over its feet, a standing body's `tall`. */
const FIGURE = STACK_HEIGHT * ACTOR_RADIUS;
/** Where test-support's strike says the shouter stood. */
const FROM = { x: 200, y: 281 };
const FACINGS: readonly Point[] = Array.from({ length: 24 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 12),
  y: Math.sin((index * Math.PI) / 12),
}));
const EIGHT = FACINGS.filter((_, index) => index % 3 === 0);

const statusIn = (skill: string): string => skill.slice(skill.indexOf(".") + 1);

/** The frame of `skill`'s status on a body wearing `at.worn` besides it. */
function frameOf(skill: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  const own = statusIn(skill);
  const worn = [...new Set([own, ...(at.worn ?? [])])].sort();
  return onBody(WORN, { statusId: own, ...at, worn });
}

function worn(skill: string, frame: OnBodyFrame): Mark[] {
  const art = bodyArt(skill);
  return marks((painter) => {
    art.paintOver(painter, frame);
  });
}

/** `skill`'s end `seconds` after its status went. */
function ending(skill: string, frame: OnBodyFrame, seconds: number): Mark[] {
  const end = bodyArt(skill).end;
  if (end === undefined) {
    throw new Error(`${skill} has no end`);
  }
  return marks((painter) => end.paint(painter, frame, seconds / FADE_SECONDS));
}

function impactOf(skill: string): ImpactArt {
  const art = signatureOf(skill)?.impact;
  if (art === undefined) {
    throw new Error(`${skill} has no impact`);
  }
  return art;
}

function drawn(skill: string, frame: ImpactFrame): Mark[] {
  const art = impactOf(skill);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

const points = (painted: readonly Mark[]): Point[] => painted.flatMap((mark) => mark.points);
const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);
const without = (painted: readonly Mark[], ...colours: number[]): Mark[] =>
  painted.filter((mark) => !colours.includes(mark.colour));
const skins = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
const inset = (p: Point): number => R - Math.hypot(p.x - FEET.x, p.y - FEET.y);
const fromShout = (p: Point): number => Math.hypot(p.x - FROM.x, p.y - FROM.y);

describe("the Command earshot orders (#5889)", () => {
  it("are each an impact and an onBody from their own status, and nothing else; Incoming! alone is elite", () => {
    for (const skill of FIVE) {
      const signature = signatureOf(skill);
      expect(signature?.impact, skill).toBeDefined();
      expect(signature?.onBody?.end?.seconds, skill).toBe(FADE_SECONDS);
      expect(signature?.cast, skill).toBeUndefined();
      expect(signature?.projectile, skill).toBeUndefined();
      expect(signature?.groundPulse, skill).toBeUndefined();
      expect(signature?.spiritBody, skill).toBeUndefined();
      expect(statusOf(skill)).toBe(statusIn(skill));
      expect(findStatusDefinition(statusIn(skill))?.category, skill).toBe("shout");
      expect(getSkill(skill)?.elite === true, skill).toBe(skill === INCOMING);
    }
  });

  it("share one owner with the Warrior's shouts, the first id sorted", () => {
    expect([...RALLY.keys()]).toEqual([...RALLY.keys()].sort());
    for (const skill of FIVE) {
      expect(RALLY.get(statusIn(skill)), skill).toBe(COMMAND_GLYPH[KIND[skill]]);
    }
    expect(rallyOwner(["fall-back", "watch-yourself"])).toBe("fall-back");
    expect(rallyOwner(["to-the-limit", "we-shall-return"])).toBe("to-the-limit");
  });
});

describe("the order bark with the spine (#5889)", () => {
  it("is the Warrior's order bark and one gold line along the arc's middle; Incoming! has Charge's hairline", () => {
    for (const age of [0.05, 0.15, 0.25]) {
      for (const facing of EIGHT) {
        const frame = strike(age, {
          hits: [hit(), hit({ at: { x: 260, y: 300 } })],
          shoutedFrom: { at: FROM, facing, radius: ACTOR_RADIUS },
        });
        const order = drawn("warrior.shields-up", frame);
        expect(coloured(order, PARAGON_GOLD)).toEqual([]);
        for (const skill of FIVE) {
          const painted = drawn(skill, frame);
          const [spine, ...more] = coloured(painted, PARAGON_GOLD);
          expect(more, skill).toEqual([]);
          expect(spine?.width, skill).toBe(SPINE);
          const steel = skins(painted).flatMap((mark) => mark.points.map(fromShout));
          const middle = (Math.min(...steel) + Math.max(...steel)) / 2;
          for (const p of spine?.points ?? []) {
            expect(Math.abs(fromShout(p) - middle), skill).toBeLessThan(0.6);
          }
          expect(without(painted, PARAGON_GOLD), skill).toEqual(
            skill === INCOMING ? drawn("warrior.charge", frame) : order,
          );
        }
      }
    }
  });

  it("paints once however many hear it, and nothing when the shouter was never seen", () => {
    for (const skill of FIVE) {
      const one = drawn(skill, strike(0.1, { hits: [hit()] }));
      expect(drawn(skill, strike(0.1, { hits: [hit(), hit(), hit()] })), skill).toEqual(one);
      expect(drawn(skill, strike(0.1, { shoutedFrom: undefined })), skill).toEqual([]);
    }
  });

  it("holds at half earshot under reduced motion", () => {
    for (const skill of FIVE) {
      const still = (age: number) => drawn(skill, strike(age, { hits: [], reducedMotion: true }));
      expect(still(0.1), skill).toEqual(still(0.4));
      for (const p of points(coloured(still(0.1), PARAGON_GOLD))) {
        expect(fromShout(p), skill).toBeCloseTo(AREA_EARSHOT / 2, 0);
      }
      expect(still(0.51), skill).toEqual([]);
    }
  });

  it("stays inside its caster bounds and wholly on the ground, under every body and bar", () => {
    for (const skill of FIVE) {
      for (const age of [0.05, 0.1, 0.2, 0.29]) {
        for (const facing of FACINGS) {
          const frame = strike(age, {
            hits: [],
            shoutedFrom: { at: FROM, facing, radius: ACTOR_RADIUS },
          });
          const { near, outside } = nearCaster(impactOf(skill), frame, AREA_EARSHOT * 2);
          expect(near, skill).toBeGreaterThan(0);
          expect(outside, skill).toEqual([]);
          // A bark up the screen passes behind the shouter's bar, as L's does: nothing of it is over a body.
          const air = marks((painter) => {
            impactOf(skill).paintAir(painter, frame);
          });
          expect(air, skill).toEqual([]);
        }
      }
    }
  });
});

describe("the command plate (#5889)", () => {
  it("is L's plate at L's place, the spine along its middle and the kind's shape over it", () => {
    for (const skill of FIVE) {
      for (const facing of FACINGS) {
        const frame = frameOf(skill, { facing });
        const painted = worn(skill, frame);
        const places = rallyPlaces(facing);
        expect(skins(painted), skill).toHaveLength(places.length);
        const spines = coloured(painted, PARAGON_GOLD);
        expect(spines, skill).toHaveLength(places.length);
        places.forEach(({ angle }, index) => {
          const spine = spines[index];
          expect(spine?.width, skill).toBe(SPINE);
          const under = painted.findIndex((mark) => mark === spine);
          for (const p of spine?.points ?? []) {
            expect(inset(p), skill).toBeCloseTo((RIM_IN + RIM_OUT) / 2, 6);
            const off = Math.atan2(p.y - FEET.y, p.x - FEET.x) - angle;
            expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThan(PLATE_HALF);
          }
          for (const line of glyphOf(COMMAND_GLYPH[KIND[skill]], frame, angle)) {
            const at = painted.findIndex(
              (mark) => JSON.stringify(mark.points) === JSON.stringify(line),
            );
            expect(at, skill).toBeGreaterThan(under);
          }
        });
        const below = marks((painter) => {
          bodyArt(skill).paintUnder(painter, frame);
        });
        expect(below, skill).toEqual([]);
      }
    }
  });

  it("lights its outer edge on a moving bearer's move shout alone", () => {
    for (const skill of FIVE) {
      const standing = worn(skill, frameOf(skill));
      const moving = worn(skill, frameOf(skill, { moving: { x: 1, y: 0 } }));
      expect(coloured(standing, SPARK), skill).toEqual([]);
      expect(without(moving, SPARK), skill).toEqual(standing);
      expect(coloured(moving, SPARK).length > 0, skill).toBe(KIND[skill] === "move");
    }
  });

  it("wears the elite hairline on Incoming! alone", () => {
    for (const skill of FIVE) {
      const gold = coloured(worn(skill, frameOf(skill)), ELITE_GOLD);
      expect(gold.length > 0, skill).toBe(skill === INCOMING);
      for (const p of points(gold)) {
        expect(inset(p)).toBeCloseTo(4, 6);
      }
    }
  });

  it("is one plate a body, across both professions", () => {
    const skillOf = (id: string): string =>
      FIVE.find((skill) => statusIn(skill) === id) ?? `warrior.${id}`;
    const ids = [...RALLY.keys()];
    for (const a of ids) {
      for (const b of ids) {
        const both = [...new Set([a, b])].sort();
        const painting = both.filter(
          (id) => worn(skillOf(id), onBody(WORN, { statusId: id, worn: both })).length > 0,
        );
        expect(painting).toEqual([both[0]]);
      }
    }
  });
});

describe("the command plate's ends (#5889)", () => {
  const spentWays: readonly Partial<OnBodyFrame>[] = [{ endedBySwing: true }, { spentBy: ATTACK }];

  it("breaks as Watch Yourself! does, the spine snapped with it, when the bearer's attack ends the owner", () => {
    for (const skill of BREAKING) {
      for (const spent of spentWays) {
        for (const reducedMotion of [false, true]) {
          // `we-shall-return` sorts after both: the ended shout still owned the plate.
          for (const beside of [[], ["we-shall-return"]]) {
            const last = frameOf(skill, { ...spent, reducedMotion, worn: beside });
            const watch = frameOf(WATCH, { ...spent, reducedMotion });
            for (const seconds of [0.03, 0.1, 0.2, 0.24]) {
              const broken = ending(skill, last, seconds);
              expect(without(broken, PARAGON_GOLD), skill).toEqual(ending(WATCH, watch, seconds));
              expect(skins(broken), skill).toHaveLength(2);
              expect(coloured(broken, PARAGON_GOLD), skill).toHaveLength(2);
            }
            expect(ending(skill, last, BREAK_SECONDS + 0.01), skill).toEqual([]);
            expect(ending(skill, last, 0.9 * FADE_SECONDS), skill).toEqual([]);
          }
        }
      }
    }
  });

  it("holds the cracked plate still under reduced motion, never a whole one", () => {
    for (const skill of BREAKING) {
      const last = frameOf(skill, { endedBySwing: true, reducedMotion: true });
      const held = ending(skill, last, 0);
      expect(coloured(held, IRON_DARK), skill).toHaveLength(1);
      for (const seconds of [0.05, 0.15, 0.24]) {
        expect(ending(skill, last, seconds), skill).toEqual(held);
      }
    }
  });

  it("paints nothing at its end when another shout owned the plate", () => {
    for (const skill of BREAKING) {
      for (const spent of [...spentWays, {}]) {
        const last = frameOf(skill, { ...spent, worn: [EARLIER] });
        for (const t of [0.1, 0.9]) {
          expect(ending(skill, last, t * FADE_SECONDS), skill).toEqual([]);
        }
      }
    }
  });

  it("fades on every other end, and only with no other rally shout left", () => {
    // A removal skill is no attack, and Incoming!, Godspeed and We Shall Return! never break.
    const ends = (skill: Command): Partial<OnBodyFrame>[] => [
      {},
      { spentBy: "paragon.we-shall-return" },
      ...(skill === FALL_BACK || skill === STAND ? [] : spentWays),
    ];
    for (const skill of FIVE) {
      for (const end of ends(skill)) {
        const last = frameOf(skill, end);
        const faded = ending(skill, last, 0.5 * FADE_SECONDS);
        expect(coloured(faded, IRON_DARK), skill).toEqual([]);
        expect(points(faded), skill).toEqual(points(worn(skill, last)));
        expect(skins(faded)[0]?.alpha, skill).toBeCloseTo(0.5, 9);
        const beside = frameOf(skill, { ...end, worn: ["watch-yourself"] });
        expect(ending(skill, beside, 0.5 * FADE_SECONDS), skill).toEqual([]);
        expect(ending(skill, { ...last, reducedMotion: true }, 0.1), skill).toEqual([]);
      }
    }
  });
});

describe("the command plate's reach (#5889)", () => {
  it("stays inside its bounds and off every bar, worn, fading and breaking", () => {
    for (const skill of FIVE) {
      const box = bodyArt(skill).bounds(FEET.x, FEET.y, 14, R);
      for (const facing of FACINGS) {
        for (const moving of [undefined, facing]) {
          for (const tall of [14, FIGURE]) {
            const frame = frameOf(skill, { facing, moving, tall });
            const spent = { ...frame, endedBySwing: true };
            const painted = points([
              ...worn(skill, frame),
              ...ending(skill, frame, 0.1),
              ...ending(skill, spent, 0.05),
              ...ending(skill, spent, 0.24),
            ]);
            const outside = painted.filter(
              (p) => p.x < box.left || p.x > box.right || p.y < box.top || p.y > box.bottom,
            );
            expect(outside, skill).toEqual([]);
            const bodies = [
              { at: FEET, tall },
              ...EIGHT.map((way) => ({
                at: { x: FEET.x + way.x * 2 * R, y: FEET.y + way.y * 2 * R },
                tall: FIGURE,
              })),
            ];
            const over = painted.filter((p) => bodies.some((body) => overBand(p, body)));
            expect(over, `${skill} facing ${JSON.stringify(facing)}`).toEqual([]);
          }
        }
      }
    }
  });
});
