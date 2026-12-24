import { AREA_EARSHOT, findStatusDefinition, getSkill } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { CastBeat } from "./attack-clock.js";
import { signatureStrikeOf } from "./combat-feedback.js";
import {
  signatureOf,
  type CastArt,
  type CastFrame,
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
import {
  ANTHEM_IDS,
  HELD_FAR,
  HELD_NEAR,
  PAIR_BEHIND,
  PAIR_FADE,
  SECOND_AT,
} from "./steel-chants.js";
import { SPINE } from "./steel-commands.js";
import { BREAK_SECONDS, RALLY, rallyPlaces, SUNG_OFF, SUNG_SPINE } from "./steel-shouts.js";
import { RIM_IN, RIM_OUT } from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, IRON_DARK, OVER_LINE, overBand, STEEL } from "./steel-vocab.js";

const WEARINESS = "paragon.anthem-of-weariness";
const DISRUPTION = "paragon.anthem-of-disruption";
const ENVY = "paragon.anthem-of-envy";
const CRIPPLING = "paragon.crippling-anthem";
const GUIDANCE = "paragon.anthem-of-guidance";
const ANTHEMS = [WEARINESS, DISRUPTION, ENVY, CRIPPLING, GUIDANCE] as const;
const ELITES: readonly string[] = [CRIPPLING, GUIDANCE];
/** The command whose plate, bark and break the anthems double. */
const EYES = "paragon.go-for-the-eyes";
/** Incoming!: the order bark with the spine and the hairline. */
const INCOMING = "paragon.incoming";
/** An attack skill of the bearer's own. */
const ATTACK = "paragon.barbed-spear";

/** test-support's body: feet at 200, 300, radius 14. */
const FEET = { x: 200, y: 300 };
const R = 14;
const WORN = 12;
/** A figure's height over its feet, a standing body's `tall`. */
const FIGURE = STACK_HEIGHT * ACTOR_RADIUS;
/** Where test-support's strike says the singer stood. */
const FROM = { x: 200, y: 281 };
const EIGHT: readonly Point[] = Array.from({ length: 8 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 4),
  y: Math.sin((index * Math.PI) / 4),
}));

const statusIn = (skill: string): string => skill.slice(skill.indexOf(".") + 1);
const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);
const without = (painted: readonly Mark[], ...colours: number[]): Mark[] =>
  painted.filter((mark) => !colours.includes(mark.colour));
const skins = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
const points = (painted: readonly Mark[]): Point[] => painted.flatMap((mark) => mark.points);
const away = (from: Point, p: Point): number => Math.hypot(p.x - from.x, p.y - from.y);

function castOf(skill: string): CastArt {
  const art = signatureOf(skill)?.cast;
  if (art === undefined) {
    throw new Error(`${skill} has no cast`);
  }
  return art;
}

/** What `skill`'s cast paints on the ground at `beat`; `progress` alone for one under way. */
function held(skill: string, beat: number | CastBeat, at: Partial<CastFrame> = {}): Mark[] {
  const frame: CastFrame = {
    hand: { x: FEET.x, y: FEET.y - 20 },
    feet: FEET,
    beat:
      typeof beat === "number"
        ? { phase: "casting", skillId: skill, progress: beat, seconds: 1 }
        : beat,
    corpses: [],
    facing: { x: 1, y: 0 },
    clock: 3,
    reducedMotion: false,
    seed: 1,
    ...at,
  };
  const art = castOf(skill);
  expect(
    marks((painter) => {
      art.paintAir(painter, frame);
    }),
  ).toEqual([]);
  return marks((painter) => {
    art.paintGround(painter, frame);
  });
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

/** `skill` just sung: its status put on the singer too. */
function sung(skill: string, age: number, at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, { casterApplied: [statusIn(skill)], ...at });
}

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

describe("the anthems (#5923)", () => {
  it("are each a cast, an impact and an onBody from their own status, and nothing else", () => {
    for (const skill of ANTHEMS) {
      const signature = signatureOf(skill);
      expect(Object.keys(signature ?? {}).sort(), skill).toEqual(["cast", "impact", "onBody"]);
      expect(statusOf(skill), skill).toBe(statusIn(skill));
      expect(findStatusDefinition(statusIn(skill)), skill).toBeDefined();
      expect(getSkill(skill)?.elite ?? false, skill).toBe(ELITES.includes(skill));
    }
  });

  it("share the shouts' one owner, all five in the list in sorted place", () => {
    expect([...ANTHEM_IDS]).toEqual(ANTHEMS.map(statusIn).sort());
    const listed = [...RALLY.keys()];
    expect(listed).toEqual([...listed].sort());
    for (const id of ANTHEM_IDS) {
      expect(RALLY.get(id), id).toBe("fear");
    }
  });
});

describe("the held word (#5923)", () => {
  it("is one arc until the last third, then two, on the ground before the singer", () => {
    for (const skill of ANTHEMS) {
      for (const facing of EIGHT) {
        for (const progress of [0, 0.3, SECOND_AT - 0.01, SECOND_AT + 0.05, 0.9, 1]) {
          const gold = coloured(held(skill, progress, { facing }), PARAGON_GOLD);
          const at = progress > SECOND_AT ? [HELD_FAR, HELD_NEAR] : [HELD_NEAR];
          expect(gold, `${skill} at ${String(progress)}`).toHaveLength(at.length);
          gold.forEach((spine, index) => {
            expect(spine.width).toBe(SPINE);
            for (const p of spine.points) {
              expect(away(FEET, p)).toBeCloseTo(at[index] ?? 0, 6);
              // Before the singer: well inside a quarter turn of the facing.
              const ahead = (p.x - FEET.x) * facing.x + (p.y - FEET.y) * facing.y;
              expect(ahead / away(FEET, p)).toBeGreaterThan(Math.cos(0.4));
            }
          });
        }
      }
    }
  });

  it("grows with the cast's progress, whatever the cast's length", () => {
    const span = (painted: readonly Mark[]): number => {
      const near = coloured(painted, PARAGON_GOLD).at(-1)?.points ?? [];
      return away(near[0] ?? FEET, near.at(-1) ?? FEET);
    };
    for (const skill of ANTHEMS) {
      const spans = [0, 0.25, 0.5, 0.75, 1].map((progress) => span(held(skill, progress)));
      expect(spans, skill).toEqual([...spans].sort((a, b) => a - b));
      expect(spans[4] ?? 0, skill).toBeGreaterThan(3 * (spans[0] ?? 0));
      const slow = held(skill, { phase: "casting", skillId: skill, progress: 0.5, seconds: 2 });
      expect(slow, skill).toEqual(held(skill, 0.5));
    }
  });

  it("is gone the moment the cast is let go or stopped", () => {
    for (const skill of ANTHEMS) {
      for (const reducedMotion of [false, true]) {
        const released = { phase: "released", skillId: skill, since: 0 } as const;
        const stopped = { phase: "stopped", skillId: skill, since: 0, progress: 0.8 } as const;
        expect(held(skill, released, { reducedMotion }), skill).toEqual([]);
        expect(held(skill, stopped, { reducedMotion }), skill).toEqual([]);
      }
    }
  });

  it("carries the hairline for the two elites alone", () => {
    for (const skill of ANTHEMS) {
      for (const progress of [0.2, 1]) {
        const lines = coloured(held(skill, progress), ELITE_GOLD);
        expect(lines, skill).toHaveLength(ELITES.includes(skill) ? 1 : 0);
      }
    }
  });

  it("stands full from the first frame under reduced motion", () => {
    for (const skill of ANTHEMS) {
      const full = held(skill, 1);
      for (const progress of [0, 0.4, 0.8]) {
        expect(held(skill, progress, { reducedMotion: true }), skill).toEqual(full);
      }
    }
  });

  it("stays off the body and under the line the bars start at", () => {
    for (const skill of ANTHEMS) {
      for (const mark of held(skill, 1)) {
        for (const p of mark.points) {
          expect(away(FEET, p) - mark.width / 2).toBeGreaterThan(ACTOR_RADIUS);
          expect(away(FEET, p) + mark.width / 2).toBeLessThan(ACTOR_RADIUS + OVER_LINE);
        }
      }
    }
  });
});

describe("the pair (#5923)", () => {
  const command = (skill: string): string => (ELITES.includes(skill) ? INCOMING : EYES);

  it("is the command's own bark and a fainter one the same way behind it", () => {
    for (const skill of ANTHEMS) {
      for (const age of [0.1, 0.2, 0.28]) {
        for (const facing of EIGHT) {
          const frame = sung(skill, age, {
            shoutedFrom: { at: FROM, facing, radius: ACTOR_RADIUS },
          });
          const painted = drawn(skill, frame);
          const near = drawn(command(skill), frame);
          const far = painted.slice(0, near.length);
          expect(painted.slice(near.length), skill).toEqual(near);
          expect(far, skill).toHaveLength(near.length);
          far.forEach((mark, index) => {
            const twin = near[index];
            expect(mark.colour).toBe(twin?.colour);
            expect(mark.alpha / (twin?.alpha ?? 0)).toBeCloseTo(PAIR_FADE, 9);
            mark.points.forEach((p, at) => {
              const q = twin?.points[at] ?? FROM;
              expect(away(FROM, q) - away(FROM, p)).toBeCloseTo(PAIR_BEHIND, 6);
            });
          });
        }
      }
    }
    expect(PAIR_FADE).toBeGreaterThanOrEqual(0.6);
    expect(PAIR_FADE).toBeLessThanOrEqual(0.75);
  });

  it("holds the far bark back until it clears the singer", () => {
    for (const skill of ANTHEMS) {
      const frame = sung(skill, 0);
      expect(drawn(skill, frame), skill).toEqual(drawn(command(skill), frame));
    }
  });

  it("paints once however many hear it, the singer alone too, and nothing for one never seen", () => {
    for (const skill of ANTHEMS) {
      const alone = drawn(skill, sung(skill, 0.15, { hits: [] }));
      expect(skins(alone), skill).toHaveLength(2);
      const eight = sung(skill, 0.15, { hits: EIGHT.map(() => hit()) });
      expect(drawn(skill, eight), skill).toEqual(alone);
      expect(drawn(skill, sung(skill, 0.15, { shoutedFrom: undefined })), skill).toEqual([]);
    }
  });

  it("sings nothing when Anthem of Guidance is spent, under its own id", () => {
    for (const hits of [[], [hit()]]) {
      for (const reducedMotion of [false, true]) {
        const fired = strike(0.15, { hits, reducedMotion, casterApplied: [] });
        expect(drawn(GUIDANCE, fired)).toEqual([]);
        const cast = { ...fired, casterApplied: ["anthem-of-guidance"] };
        expect(skins(drawn(GUIDANCE, cast))).toHaveLength(2);
      }
    }
  });

  it("declines the message Anthem of Guidance is spent in, and takes every cast (#5921)", () => {
    const heard = (skillId: string, events: CombatMessage["events"]) =>
      signatureStrikeOf({
        casterSessionId: "me",
        cause: "skill",
        skillId,
        weaponId: "",
        attributeId: "",
        doubleStrike: false,
        events,
      });
    const spent = {
      kind: "status-expired",
      targetId: "me",
      statusId: "anthem-of-guidance",
    } as const;
    expect(heard(GUIDANCE, [spent])).toBeUndefined();
    for (const statusId of ANTHEM_IDS) {
      const sungOn = (targetId: string) =>
        ({ kind: "status-applied", targetId, statusId, durationSeconds: 10 }) as const;
      const cast = heard(`paragon.${statusId}`, [sungOn("me"), sungOn("ally")]);
      expect(cast?.casterApplied, statusId).toEqual([statusId]);
    }
  });

  it("holds still at half earshot under reduced motion", () => {
    for (const skill of ANTHEMS) {
      const still = (age: number) => drawn(skill, sung(skill, age, { reducedMotion: true }));
      expect(still(0.4), skill).toEqual(still(0.1));
      const [far, near] = coloured(still(0.1), PARAGON_GOLD).map((mark) =>
        away(FROM, mark.points[0] ?? FROM),
      );
      expect(near, skill).toBeCloseTo(AREA_EARSHOT / 2, 0);
      expect((near ?? 0) - (far ?? 0), skill).toBeCloseTo(PAIR_BEHIND, 6);
      expect(still(0.51), skill).toEqual([]);
    }
  });

  it("stays inside its caster bounds, wholly on the ground", () => {
    for (const skill of ANTHEMS) {
      for (const age of [0.05, 0.15, 0.29]) {
        for (const facing of EIGHT) {
          const frame = sung(skill, age, {
            hits: [],
            shoutedFrom: { at: FROM, facing, radius: ACTOR_RADIUS },
          });
          const { near, outside } = nearCaster(impactOf(skill), frame, AREA_EARSHOT * 2);
          expect(near, skill).toBeGreaterThan(0);
          expect(outside, skill).toEqual([]);
          const air = marks((painter) => {
            impactOf(skill).paintAir(painter, frame);
          });
          expect(air, skill).toEqual([]);
        }
      }
    }
  });
});

describe("the anthem plate (#5923)", () => {
  it("is Go for the Eyes!'s plate with two gold lines for one, the elites' with the hairline", () => {
    for (const skill of ANTHEMS) {
      for (const facing of EIGHT) {
        const painted = worn(skill, frameOf(skill, { facing }));
        const eyes = worn(EYES, frameOf(EYES, { facing }));
        expect(without(painted, PARAGON_GOLD, ELITE_GOLD), skill).toEqual(
          without(eyes, PARAGON_GOLD),
        );
        expect(coloured(painted, ELITE_GOLD).length > 0, skill).toBe(ELITES.includes(skill));
        const gold = coloured(painted, PARAGON_GOLD);
        expect(gold, skill).toHaveLength(2 * rallyPlaces(facing).length);
        gold.forEach((line, index) => {
          expect(line.width).toBe(SUNG_SPINE);
          const middle = (RIM_IN + RIM_OUT) / 2;
          for (const p of line.points) {
            expect(R - away(FEET, p)).toBeCloseTo(middle + (index % 2 ? -SUNG_OFF : SUNG_OFF), 6);
          }
        });
      }
    }
  });

  it("is one plate for three anthems and a shout, passed to the next id as each is spent", () => {
    const set = ["anthem-of-envy", "anthem-of-weariness", "crippling-anthem", "go-for-the-eyes"];
    for (let first = 0; first < set.length; first += 1) {
      const left = set.slice(first);
      const painting = left.filter(
        (id) => worn(`paragon.${id}`, onBody(WORN, { statusId: id, worn: left })).length > 0,
      );
      expect(painting).toEqual([left[0]]);
    }
  });

  it("does not flash when Crippling Anthem is sung again onto it", () => {
    const frame = frameOf(CRIPPLING);
    expect(worn(CRIPPLING, { ...frame, renewedAt: frame.clock })).toEqual(worn(CRIPPLING, frame));
  });

  it("stays inside its bounds and off every bar, worn and breaking", () => {
    for (const skill of ANTHEMS) {
      const box = bodyArt(skill).bounds(FEET.x, FEET.y, FIGURE, R);
      for (const facing of EIGHT) {
        const frame = frameOf(skill, { facing, tall: FIGURE });
        const spent = { ...frame, spentBy: ATTACK };
        for (const p of points([...worn(skill, frame), ...ending(skill, spent, 0.24)])) {
          expect(p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom).toBe(
            true,
          );
          expect(overBand(p, { at: FEET, tall: FIGURE }), skill).toBe(false);
        }
      }
    }
  });
});

describe("the anthem plate's ends (#5923)", () => {
  it("breaks as Go for the Eyes! does, both lines snapped, on the attack skill that spent it", () => {
    for (const skill of ANTHEMS) {
      for (const reducedMotion of [false, true]) {
        const spent = { spentBy: ATTACK, reducedMotion };
        for (const seconds of [0, 0.1, 0.24]) {
          const broken = ending(skill, frameOf(skill, spent), seconds);
          const eyes = ending(EYES, frameOf(EYES, spent), seconds);
          expect(without(broken, PARAGON_GOLD), skill).toEqual(without(eyes, PARAGON_GOLD));
          expect(skins(broken), skill).toHaveLength(2);
          expect(coloured(broken, PARAGON_GOLD), skill).toHaveLength(4);
        }
        expect(ending(skill, frameOf(skill, spent), BREAK_SECONDS + 0.01), skill).toEqual([]);
      }
    }
  });

  it("breaks Anthem of Guidance's on its own id, and no other's", () => {
    for (const skill of ANTHEMS) {
      const own = ending(skill, frameOf(skill, { spentBy: skill }), 0.1);
      expect(coloured(own, IRON_DARK).length > 0, skill).toBe(skill === GUIDANCE);
    }
    // Under Anthem of Envy the plate was never Guidance's.
    const under = frameOf(GUIDANCE, { spentBy: GUIDANCE, worn: ["anthem-of-envy"] });
    expect(ending(GUIDANCE, under, 0.1)).toEqual([]);
  });

  it("breaks twice in a row for Guidance over Go for the Eyes!: its own first, then the shout's", () => {
    const both = { worn: ["anthem-of-guidance", "go-for-the-eyes"] };
    expect(worn(EYES, frameOf(EYES, both))).toEqual([]);
    // The attack skill starts: Guidance's plate breaks and the shout's stands.
    expect(
      skins(ending(GUIDANCE, frameOf(GUIDANCE, { ...both, spentBy: GUIDANCE }), 0.1)),
    ).toHaveLength(2);
    expect(skins(worn(EYES, frameOf(EYES)))).toHaveLength(1);
    // It lands: the shout's breaks.
    expect(skins(ending(EYES, frameOf(EYES, { spentBy: ATTACK }), 0.1))).toHaveLength(2);
  });

  it("breaks one plate when one attack skill spends four anthems at once", () => {
    const four = ANTHEMS.filter((skill) => skill !== GUIDANCE);
    const last = { spentBy: ATTACK, worn: four.map(statusIn) };
    const broke = four.filter((skill) => ending(skill, frameOf(skill, last), 0.1).length > 0);
    expect(broke).toEqual([DISRUPTION]);
  });

  it("fades on a run-out or a strip, only with no other shout left, and is gone at once under reduced motion", () => {
    for (const skill of ANTHEMS) {
      for (const end of [{}, { spentBy: "paragon.we-shall-return" }]) {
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
