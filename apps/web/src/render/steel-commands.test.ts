import { AREA_EARSHOT, findStatusDefinition, getSkill } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { signatureStrikeOf } from "./combat-feedback.js";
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
import { STILL_FLASH } from "./signature-kit.js";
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
import { BLOW_SECONDS, GLINT_AT } from "./steel-blows.js";
import { BREATH, RIM_IN, RIM_OUT } from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, ENERGY, IRON_DARK, overBand, SPARK, STEEL } from "./steel-vocab.js";

const FALL_BACK = "paragon.fall-back";
const STAND = "paragon.stand-your-ground";
const INCOMING = "paragon.incoming";
const GODSPEED = "paragon.godspeed";
const RETURN = "paragon.we-shall-return";
const SURRENDER = "paragon.never-surrender";
const EYES = "paragon.go-for-the-eyes";
const GIVE_UP = "paragon.never-give-up";
const HASTE = "paragon.make-haste";
const HELP = "paragon.help";
const BRACE = "paragon.brace-yourself";
const WEAKNESS = "paragon.find-their-weakness";
const TOUCH = "paragon.cant-touch-this";
const LEAD = "paragon.lead-the-way";
const MAKE_TIME = "paragon.make-your-time";
const ON_FIRE = "paragon.theyre-on-fire";
/** The orders with a plate: the earshot ones (#5889), the conditional and the adrenal (#5890), Leadership's (#5932). */
const ORDERS = [FALL_BACK, STAND, INCOMING, GODSPEED, RETURN, SURRENDER, EYES, ON_FIRE] as const;
/** The calls, at the one ally they name (#5892, #5932). */
const CALLS = [HASTE, HELP, BRACE, WEAKNESS, LEAD] as const;
/** Every shout with a plate; Can't Touch This! has it alone. */
const PLATED = [...ORDERS, ...CALLS, TOUCH] as const;
type Command = (typeof PLATED)[number];
const KIND: Readonly<Record<Command, CommandKind>> = {
  [FALL_BACK]: "move",
  [STAND]: "guard",
  [INCOMING]: "move",
  [GODSPEED]: "move",
  [RETURN]: "life",
  [SURRENDER]: "life",
  [EYES]: "strike",
  [HASTE]: "move",
  [HELP]: "life",
  [BRACE]: "guard",
  [WEAKNESS]: "strike",
  [TOUCH]: "guard",
  [LEAD]: "move",
  [ON_FIRE]: "guard",
};
/** Those the bearer's own attack ends, Find Their Weakness! by its critical. */
const BREAKING: readonly Command[] = [FALL_BACK, STAND, EYES, HASTE, WEAKNESS];
const WATCH = "warrior.watch-yourself";
/** An attack skill of the bearer's own. */
const ATTACK = "paragon.barbed-spear";
/** A rally status that sorts before every breaking one. */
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

describe("the Command shouts with a plate (#5889, #5890, #5892)", () => {
  it("are each an onBody from their own status and, but for the taunt, an impact, and nothing else; Incoming! alone is elite", () => {
    for (const skill of PLATED) {
      const signature = signatureOf(skill);
      expect(signature?.impact !== undefined, skill).toBe(skill !== TOUCH);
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
    for (const skill of PLATED) {
      expect(RALLY.get(statusIn(skill)), skill).toBe(COMMAND_GLYPH[KIND[skill]]);
    }
    expect(rallyOwner(["fall-back", "watch-yourself"])).toBe("fall-back");
    expect(rallyOwner(["to-the-limit", "we-shall-return"])).toBe("to-the-limit");
    expect(rallyOwner(["fall-back", "go-for-the-eyes"])).toBe("fall-back");
    expect(rallyOwner(["go-for-the-eyes", "watch-yourself"])).toBe("go-for-the-eyes");
    expect(rallyOwner(["cant-touch-this", "watch-yourself"])).toBe("cant-touch-this");
    expect(rallyOwner(["fall-back", "find-their-weakness"])).toBe("fall-back");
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
        for (const skill of ORDERS) {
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
    for (const skill of ORDERS) {
      const one = drawn(skill, strike(0.1, { hits: [hit()] }));
      expect(drawn(skill, strike(0.1, { hits: [hit(), hit(), hit()] })), skill).toEqual(one);
      expect(drawn(skill, strike(0.1, { shoutedFrom: undefined })), skill).toEqual([]);
    }
  });

  it("holds at half earshot under reduced motion", () => {
    for (const skill of ORDERS) {
      const still = (age: number) => drawn(skill, strike(age, { hits: [], reducedMotion: true }));
      expect(still(0.1), skill).toEqual(still(0.4));
      for (const p of points(coloured(still(0.1), PARAGON_GOLD))) {
        expect(fromShout(p), skill).toBeCloseTo(AREA_EARSHOT / 2, 0);
      }
      expect(still(0.51), skill).toEqual([]);
    }
  });

  it("stays inside its caster bounds and wholly on the ground, under every body and bar", () => {
    for (const skill of ORDERS) {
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
    for (const skill of PLATED) {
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
    for (const skill of PLATED) {
      const standing = worn(skill, frameOf(skill));
      const moving = worn(skill, frameOf(skill, { moving: { x: 1, y: 0 } }));
      expect(coloured(standing, SPARK), skill).toEqual([]);
      expect(without(moving, SPARK), skill).toEqual(standing);
      expect(coloured(moving, SPARK).length > 0, skill).toBe(KIND[skill] === "move");
    }
  });

  it("wears the elite hairline on Incoming! alone", () => {
    for (const skill of PLATED) {
      const gold = coloured(worn(skill, frameOf(skill)), ELITE_GOLD);
      expect(gold.length > 0, skill).toBe(skill === INCOMING);
      for (const p of points(gold)) {
        expect(inset(p)).toBeCloseTo(4, 6);
      }
    }
  });

  it("is one plate a body, across both professions", () => {
    const skillOf = (id: string): string =>
      [`paragon.${id}`, `warrior.${id}`].find((skill) => signatureOf(skill) !== undefined) ?? id;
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
          // `we-shall-return` sorts after them all: the ended shout still owned the plate.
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
    // A removal skill is no attack, and the rest never break.
    const ends = (skill: Command): Partial<OnBodyFrame>[] => [
      {},
      { spentBy: "paragon.we-shall-return" },
      ...(BREAKING.includes(skill) ? [] : spentWays),
    ];
    for (const skill of PLATED) {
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

describe("Find Their Weakness!'s end (#5892)", () => {
  it("breaks when the critical fires it, under the shout's own id", () => {
    const fired = frameOf(WEAKNESS, { spentBy: WEAKNESS });
    const swung = frameOf(WEAKNESS, { endedBySwing: true });
    const broken = ending(WEAKNESS, fired, 0.1);
    expect(skins(broken)).toHaveLength(2);
    expect(broken).toEqual(ending(WEAKNESS, swung, 0.1));
    expect(ending(WEAKNESS, fired, 0.9 * FADE_SECONDS)).toEqual([]);
    // Under Fall Back!, the plate was never its own.
    expect(ending(WEAKNESS, { ...fired, worn: ["fall-back", ...fired.worn] }, 0.1)).toEqual([]);
  });

  it("is its alone: no other shout breaks on its own id", () => {
    for (const skill of PLATED.filter((id) => id !== WEAKNESS)) {
      const last = frameOf(skill, { spentBy: skill });
      expect(ending(skill, last, 0.1), skill).toEqual(ending(skill, frameOf(skill), 0.1));
    }
  });
});

describe("the call (#5892)", () => {
  const AWAY = 120;
  const allyAt = (way: Point) =>
    hit({ at: { x: FROM.x + way.x * AWAY, y: FROM.y + way.y * AWAY }, targeted: true, damage: 0 });
  const NORTH = { x: 0, y: -1 };
  const facingEast = { at: FROM, facing: { x: 1, y: 0 }, radius: ACTOR_RADIUS };
  /** The order bark along `facing`, the call's whole look on the ground. */
  const order = (facing: Point, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
    drawn(GODSPEED, strike(age, { ...at, shoutedFrom: { ...facingEast, facing } }));

  it("always has the ally it names as a hit", () => {
    for (const skill of CALLS) {
      expect(impactOf(skill).emptyTarget, skill).toBe(true);
    }
    expect(signatureOf(TOUCH)?.impact).toBeUndefined();
  });

  it("is the order bark turned to the ally it names, the gold in the middle and no elite hairline", () => {
    for (const skill of CALLS) {
      for (const age of [0.05, 0.15, 0.25]) {
        for (const way of EIGHT) {
          const painted = drawn(skill, strike(age, { hits: [hit(), allyAt(way)] }));
          const [spine, ...more] = coloured(painted, PARAGON_GOLD);
          expect(more, skill).toEqual([]);
          expect(spine?.width, skill).toBe(SPINE);
          expect(coloured(painted, ELITE_GOLD), skill).toEqual([]);
          const line = spine?.points ?? [];
          const mid = {
            x: line.reduce((sum, p) => sum + p.x - FROM.x, 0),
            y: line.reduce((sum, p) => sum + p.y - FROM.y, 0),
          };
          const cos = (mid.x * way.x + mid.y * way.y) / Math.hypot(mid.x, mid.y);
          expect(cos, skill).toBeGreaterThan(Math.cos(Math.PI / 18));
          expect(painted).toHaveLength(order(way, age).length);
        }
      }
      // Up the screen while the shouter faces east: the same marks as an order given facing north.
      expect(drawn(skill, strike(0.15, { hits: [allyAt(NORTH)] })), skill).toEqual(
        order(NORTH, 0.15),
      );
    }
  });

  it("keeps the facing when the shouter names itself", () => {
    for (const [skill, status] of [
      [HELP, "help"],
      [WEAKNESS, "find-their-weakness"],
      [LEAD, "lead-the-way"],
    ] as const) {
      const own = strike(0.15, { hits: [], casterApplied: [status] });
      expect(drawn(skill, own), skill).toEqual(order({ x: 1, y: 0 }, 0.15));
    }
  });

  it("paints on the cast only, for the two that fire again under their own id", () => {
    for (const skill of [BRACE, WEAKNESS]) {
      // The fired message: the foe is a hit, nobody was aimed at, the shouter got nothing.
      for (const hits of [[], [hit()]]) {
        expect(drawn(skill, strike(0.15, { hits })), skill).toEqual([]);
        expect(drawn(skill, strike(0.15, { hits, casterApplied: ["bleeding"] })), skill).toEqual(
          [],
        );
      }
    }
    for (const skill of [HASTE, HELP]) {
      expect(drawn(skill, strike(0.15, { hits: [] })), skill).toEqual(order({ x: 1, y: 0 }, 0.15));
    }
  });

  it("declines the message the two fire in, and takes their cast (#5921)", () => {
    const events = (skillId: string, sent: CombatMessage["events"]) =>
      signatureStrikeOf({
        casterSessionId: "me",
        cause: "skill",
        skillId,
        weaponId: "",
        attributeId: "",
        doubleStrike: false,
        events: sent,
      });
    const given = <S extends string>(targetId: string, statusId: S) =>
      ({ kind: "status-applied", targetId, statusId, durationSeconds: 10 }) as const;
    const blow = {
      kind: "damage",
      targetId: "foe",
      amount: 75,
      unreduced: 75,
      critical: false,
    } as const;
    expect(events(BRACE, [blow])).toBeUndefined();
    expect(events(WEAKNESS, [given("foe", "deep-wound")])).toBeUndefined();
    for (const [skill, status] of [
      [BRACE, "brace-yourself"],
      [WEAKNESS, "find-their-weakness"],
    ] as const) {
      const used = {
        kind: "skill-used",
        casterId: "me",
        skillId: skill,
        targetId: "ally",
      } as const;
      expect(events(skill, [used, given("ally", status)])?.hits, skill).toMatchObject([
        { id: "ally", targeted: true },
      ]);
    }
    const own = events(WEAKNESS, [
      { kind: "skill-used", casterId: "me", skillId: WEAKNESS, targetId: "me" },
      given("me", "find-their-weakness"),
    ]);
    expect(own?.casterApplied).toEqual(["find-their-weakness"]);
    for (const skill of [HASTE, HELP]) {
      expect("takes" in impactOf(skill), skill).toBe(false);
    }
  });

  it("brings Help!'s breath at the ally it healed, and none where it gave nothing", () => {
    const art = impactOf(HELP);
    const bare = strike(0.15, { hits: [allyAt(NORTH)] });
    const healed = strike(0.15, { hits: [{ ...allyAt(NORTH), healed: 1, healedFor: 41 }] });
    const breath = marks((painter) => {
      BREATH.paintAir(painter, healed);
    });
    expect(breath.length).toBeGreaterThan(0);
    expect(coloured(breath, PARAGON_GOLD)).toEqual([]);
    expect(drawn(HELP, healed)).toEqual([...drawn(HELP, bare), ...breath]);
    expect(drawn(HELP, bare)).toEqual(order(NORTH, 0.15));
    for (const reducedMotion of [false, true]) {
      const frame = { ...healed, reducedMotion };
      expect(art.life(frame)).toBe(Math.max(impactOf(HASTE).life(frame), BREATH.life(frame)));
    }
    for (const skill of [HASTE, BRACE, WEAKNESS]) {
      expect(drawn(skill, healed), skill).toEqual(drawn(skill, bare));
    }
  });

  it("holds the bark and the breath still under reduced motion", () => {
    const still = (skill: string, age: number) =>
      drawn(skill, strike(age, { hits: [{ ...allyAt(NORTH), healed: 1 }], reducedMotion: true }));
    for (const skill of [HASTE, BRACE, WEAKNESS]) {
      expect(still(skill, 0.1).length, skill).toBeGreaterThan(0);
      expect(still(skill, 0.4), skill).toEqual(still(skill, 0.1));
    }
    expect(still(HELP, 0.05).length).toBeGreaterThan(still(HASTE, 0.05).length);
    expect(still(HELP, STILL_FLASH - 0.01)).toEqual(still(HELP, 0.05));
    // The breath leaves with the still flash, the bark stands on.
    expect(still(HELP, STILL_FLASH)).toEqual(still(HASTE, STILL_FLASH));
  });

  it("stays inside its bounds, the bark under every body and the breath off the ally's bar", () => {
    for (const skill of CALLS) {
      const art = impactOf(skill);
      for (const way of EIGHT) {
        for (const facing of FACINGS) {
          for (const age of [0.05, 0.1, 0.2, 0.3]) {
            const ally = { ...allyAt(way), tall: FIGURE, facing, healed: 1 };
            const frame = strike(age, { hits: [ally] });
            expect(nearCaster(art, frame, AREA_EARSHOT * 2).outside, skill).toEqual([]);
            const air = marks((painter) => {
              art.paintAir(painter, frame);
            });
            // Only the breath is over the bodies: the bark lies on the ground.
            expect(air.length > 0, skill).toBe(skill === HELP);
            const over = points(air).filter((p) => overBand(p, ally));
            expect(over, `${skill} ${JSON.stringify(facing)}`).toEqual([]);
          }
        }
      }
    }
  });
});

describe("the command plate's reach (#5889)", () => {
  it("stays inside its bounds and off every bar, worn, fading and breaking", () => {
    for (const skill of PLATED) {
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

describe("Never Give Up!'s glint (#5890)", () => {
  /** A standing ally, its hand at `handOf`. */
  const ally = (at: Point, energyGained = true) => hit({ at, tall: FIGURE, energyGained });
  const handOf = (at: Point): Point => ({ x: at.x, y: at.y - 0.75 * FIGURE });
  const EAST = { x: 320, y: 300 };
  const NORTH = { x: 200, y: 160 };
  const LIT = GLINT_AT + 0.05;
  const shouter = strike(0);
  /** The glint's marks alone: everything over the bodies. */
  const glints = (frame: ImpactFrame): Mark[] =>
    marks((painter) => {
      impactOf(GIVE_UP).paintAir(painter, frame);
    });
  const middle = (mark: Mark): Point => ({
    x: mark.points.reduce((sum, p) => sum + p.x, 0) / mark.points.length,
    y: mark.points.reduce((sum, p) => sum + p.y, 0) / mark.points.length,
  });
  const near = (painted: readonly Mark[], at: Point): Mark[] =>
    painted.filter((mark) => {
      const c = middle(mark);
      return Math.hypot(c.x - at.x, c.y - at.y) < 2;
    });

  it("is an impact that makes hits of who got Energy, and nothing is worn after it", () => {
    const { impact, ...rest } = signatureOf(GIVE_UP) ?? {};
    expect(impact?.energyGainHits).toBe(true);
    for (const hook of ["onBody", "cast", "projectile", "groundPulse", "spiritBody"] as const) {
      expect(rest[hook], hook).toBeUndefined();
    }
    expect(getSkill(GIVE_UP)?.elite === true).toBe(false);
    for (const skill of [...ORDERS, ...CALLS]) {
      expect(impactOf(skill).energyGainHits, skill).toBeUndefined();
    }
  });

  it("plays at the shouter's hand and at each hurt ally's, and at nobody else's", () => {
    const frame = strike(LIT, { hits: [ally(EAST), ally(NORTH, false)], energy: true });
    const painted = glints(frame);
    expect(painted.length).toBeGreaterThan(0);
    expect(coloured(painted, ENERGY).length).toBeGreaterThan(0);
    expect(near(painted, shouter.caster ?? FROM).length).toBeGreaterThan(0);
    expect(near(painted, handOf(EAST)).length).toBeGreaterThan(0);
    expect(near(painted, handOf(NORTH))).toEqual([]);
    // Two bodies, one look each; a corpse has none.
    expect(glints({ ...frame, energy: false })).toHaveLength(painted.length / 2);
    const corpse = { ...ally(EAST), dead: true };
    expect(glints({ ...frame, energy: false, hits: [corpse] })).toEqual([]);
  });

  it("is the Warrior's glint at the shouter's own hand", () => {
    const frame = strike(LIT, { hits: [], energy: true });
    const own = marks((painter) => {
      signatureOf("warrior.flourish")?.impact?.paintAir(painter, frame);
    });
    expect(own.length).toBeGreaterThan(0);
    expect(glints(frame)).toEqual(own);
  });

  it("comes after the bark, ends with the blow's time, and is the bark alone with nobody hurt", () => {
    const hurt = { hits: [ally(EAST)], energy: true };
    expect(glints(strike(GLINT_AT - 0.01, hurt))).toEqual([]);
    expect(impactOf(GIVE_UP).life(strike(0))).toBeCloseTo(GLINT_AT + BLOW_SECONDS, 9);
    expect(glints(strike(GLINT_AT + BLOW_SECONDS, hurt))).toEqual([]);
    for (const age of [0.05, 0.15, 0.25]) {
      const none = drawn(GIVE_UP, strike(age, { hits: [] }));
      expect(none.length).toBeGreaterThan(0);
      expect(none).toEqual(drawn(SURRENDER, strike(age, { hits: [] })));
    }
  });

  it("is one frame held for the still flash under reduced motion", () => {
    const still = (age: number) =>
      glints(strike(age, { hits: [ally(EAST)], energy: true, reducedMotion: true }));
    expect(still(0).length).toBeGreaterThan(0);
    expect(still(STILL_FLASH - 0.01)).toEqual(still(0));
    expect(still(STILL_FLASH)).toEqual([]);
  });

  it("stays at each ally's own hand, another standing north or south of it, clear of its bars", () => {
    const south = { x: EAST.x, y: EAST.y + 120 };
    const alone = [EAST, south].flatMap((at) => glints(strike(LIT, { hits: [ally(at)] })));
    expect(near(alone, handOf(EAST)).length).toBeGreaterThan(0);
    expect(near(alone, handOf(south)).length).toBeGreaterThan(0);
    expect(glints(strike(LIT, { hits: [ally(EAST), ally(south)] }))).toEqual(alone);
    // The shouter's own body, far to the south of an ally, moves nothing either.
    const feet = shouter.casterFeet ?? FEET;
    const north = { x: feet.x, y: feet.y - 120 };
    const painted = glints(strike(LIT, { hits: [ally(north)] }));
    expect(near(painted, handOf(north)).length).toBeGreaterThan(0);
  });

  it("stays whole, inside its bounds and off every bar, the team packed round the shouter or an ally", () => {
    const art = impactOf(GIVE_UP);
    const alone = glints(strike(LIT, { hits: [ally(EAST)] })).length;
    const feet = shouter.casterFeet ?? FEET;
    const packs: Point[][] = EIGHT.flatMap((way) => {
      const beside = (at: Point) => ({ x: at.x + way.x * 2 * R, y: at.y + way.y * 2 * R });
      return [[beside(feet)], [EAST, beside(EAST)]];
    });
    // The whole team in one knot.
    packs.push(EIGHT.map((way) => ({ x: feet.x + way.x * 2 * R, y: feet.y + way.y * 2 * R })));
    for (const pack of packs) {
      for (const energy of [true, false]) {
        const frame = strike(LIT, { hits: pack.map((at) => ally(at)), energy });
        const painted = glints(frame);
        expect(painted).toHaveLength(alone * (pack.length + (energy ? 1 : 0)));
        const boxes = pack.map((at) => art.hitBounds?.(at));
        boxes.push(art.casterBounds?.(frame.caster ?? feet));
        const bodies = [...pack.map((at) => ({ at, tall: FIGURE })), { at: feet, tall: FIGURE }];
        for (const p of points(painted)) {
          const inside = boxes.some(
            (box) =>
              box !== undefined &&
              p.x >= box.left &&
              p.x <= box.right &&
              p.y >= box.top &&
              p.y <= box.bottom,
          );
          expect(inside).toBe(true);
          expect(
            bodies.some((body) => overBand(p, body)),
            JSON.stringify({ p, pack }),
          ).toBe(false);
        }
      }
    }
  });
});

describe("Leadership's shouts (1F1) (#5932)", () => {
  it("are C's looks with no tell of their own: They're on Fire! Stand Your Ground!'s, Lead the Way! Make Haste!'s", () => {
    const heard = { hits: [hit(), hit({ at: { x: 260, y: 300 }, targeted: true })] };
    for (const [skill, twin] of [
      [ON_FIRE, STAND],
      [LEAD, HASTE],
    ] as const) {
      expect(drawn(skill, strike(0.15, heard)), skill).toEqual(drawn(twin, strike(0.15, heard)));
      for (const moving of [undefined, { x: 1, y: 0 }]) {
        expect(worn(skill, frameOf(skill, { moving })), skill).toEqual(
          worn(twin, frameOf(twin, { moving })),
        );
      }
    }
  });

  it("barks alone on Make Your Time!, and nothing is worn after it", () => {
    const signature = signatureOf(MAKE_TIME);
    expect(signature?.onBody).toBeUndefined();
    expect(RALLY.has(statusIn(MAKE_TIME))).toBe(false);
    for (const reducedMotion of [false, true]) {
      const frame = strike(0.15, { hits: [], reducedMotion });
      expect(drawn(MAKE_TIME, frame).length).toBeGreaterThan(0);
      expect(drawn(MAKE_TIME, frame)).toEqual(drawn(GODSPEED, frame));
    }
  });

  it("give the plate to the first id sorted on a body under several", () => {
    expect(rallyOwner(["lead-the-way", "never-surrender", "theyre-on-fire"])).toBe("lead-the-way");
    expect(rallyOwner(["fall-back", "lead-the-way"])).toBe("fall-back");
    // Fall Back!'s one plate, its edge lit for either.
    const both = { worn: ["fall-back", "lead-the-way"], moving: { x: 1, y: 0 } };
    expect(worn(LEAD, frameOf(LEAD, both))).toEqual([]);
    expect(coloured(worn(FALL_BACK, frameOf(FALL_BACK, both)), SPARK).length).toBeGreaterThan(0);
  });
});
