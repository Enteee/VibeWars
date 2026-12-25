import { findStatusDefinition, getSkill } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { signatureStrikeOf } from "./combat-feedback.js";
import { GROUND_ART_LOOK } from "./ground-effect-look.js";
import {
  signatureOf,
  type CastFrame,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  marks,
  onBody,
  statusOf,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { BREAK_SECONDS, RALLY, rallyPlaces } from "./steel-shouts.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, IRON, IRON_DARK, overBand, STEEL } from "./steel-vocab.js";

const FLAME = "paragon.anthem-of-flame";
const DEFENSIVE = "paragon.defensive-anthem";
const FURY = "paragon.anthem-of-fury";
const CHANTS = [FLAME, DEFENSIVE, FURY] as const;
const ELITES: readonly string[] = [DEFENSIVE, FURY];
/** Command's anthems E is sung as: a plain one and an elite. */
const PLAIN = "paragon.anthem-of-envy";
const ELITE = "paragon.crippling-anthem";
const GUIDANCE = "paragon.anthem-of-guidance";
const twinOf = (skill: string): string => (ELITES.includes(skill) ? ELITE : PLAIN);
/** An attack skill of the bearer's own, and a skill that is not one. */
const ATTACK = "paragon.barbed-spear";
const OTHER = "paragon.we-shall-return";

/** test-support's body: feet at 200, 300, radius 14. */
const FEET = { x: 200, y: 300 };
const R = 14;
const WORN = 12;
const FIGURE = STACK_HEIGHT * ACTOR_RADIUS;
const HOT = GROUND_ART_LOOK.fire.pool;
const EIGHT: readonly Point[] = Array.from({ length: 8 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 4),
  y: Math.sin((index * Math.PI) / 4),
}));

const statusIn = (skill: string): string => skill.slice(skill.indexOf(".") + 1);
const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);
const skins = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
/** The crest's filled parts: its iron head and its hot tip. */
const fills = (painted: readonly Mark[], colour: number): Mark[] =>
  coloured(painted, colour).filter((mark) => mark.name === "fillPoints");

function held(skill: string, progress: number, reducedMotion = false): Mark[] {
  const frame: CastFrame = {
    hand: { x: FEET.x, y: FEET.y - 20 },
    feet: FEET,
    beat: { phase: "casting", skillId: skill, progress, seconds: 1 },
    corpses: [],
    facing: { x: 1, y: 0 },
    clock: 3,
    reducedMotion,
    seed: 1,
  };
  return marks((painter) => signatureOf(skill)?.cast?.paintGround(painter, frame));
}

function drawn(skill: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] {
  const frame = strike(age, { casterApplied: [statusIn(skill)], ...at });
  return marks((painter) => {
    signatureOf(skill)?.impact?.paintGround(painter, frame);
    signatureOf(skill)?.impact?.paintAir(painter, frame);
  });
}

function frameOf(skill: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  const own = statusIn(skill);
  const worn = [...new Set([own, ...(at.worn ?? [])])].sort();
  return onBody(WORN, { statusId: own, ...at, worn });
}

function worn(skill: string, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    bodyArt(skill).paintOver(painter, frame);
  });
}

function ending(skill: string, frame: OnBodyFrame, seconds: number): Mark[] {
  return marks((painter) => bodyArt(skill).end?.paint(painter, frame, seconds / FADE_SECONDS));
}

/** Whether `skill`'s end is the break: the crack is the one dark iron mark. */
const breaks = (skill: string, at: Partial<OnBodyFrame>): boolean =>
  coloured(ending(skill, frameOf(skill, at), 0.1), IRON_DARK).length > 0;

describe("the Leadership chants (1E1) (#5937)", () => {
  it("are each a cast, an impact and an onBody from their own status, and nothing else", () => {
    for (const skill of CHANTS) {
      expect(Object.keys(signatureOf(skill) ?? {}).sort(), skill).toEqual([
        "cast",
        "impact",
        "onBody",
      ]);
      expect(statusOf(skill), skill).toBe(statusIn(skill));
      expect(findStatusDefinition(statusIn(skill))?.category, skill).toBe("chant");
      expect(getSkill(skill)?.elite ?? false, skill).toBe(ELITES.includes(skill));
    }
  });

  it("share the shouts' one owner, in sorted place, each with its own state of the crest", () => {
    const listed = [...RALLY.keys()];
    expect(listed).toEqual([...listed].sort());
    expect(CHANTS.map((skill) => RALLY.get(statusIn(skill)))).toEqual(["hot", "walled", "bare"]);
  });

  it("are sung as Command's anthems: the held word and the pair", () => {
    for (const skill of CHANTS) {
      for (const reducedMotion of [false, true]) {
        for (const progress of [0, 0.5, 0.9]) {
          const word = held(skill, progress, reducedMotion);
          expect(word.length, skill).toBeGreaterThan(0);
          expect(word, skill).toEqual(held(twinOf(skill), progress, reducedMotion));
        }
        const pair = drawn(skill, 0.15, { reducedMotion });
        expect(skins(pair), skill).toHaveLength(2);
        expect(pair, skill).toEqual(drawn(twinOf(skill), 0.15, { reducedMotion }));
      }
    }
  });
});

describe("Anthem of Fury's fired message (1E1) (#5937)", () => {
  const heard = (skillId: string, events: CombatMessage["events"]) =>
    signatureStrikeOf({
      casterSessionId: "ally",
      cause: "skill",
      skillId,
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events,
    });

  it("is declined, and every chant's cast is taken", () => {
    const spent = { kind: "status-expired", targetId: "ally", statusId: "anthem-of-fury" } as const;
    expect(heard(FURY, [spent])).toBeUndefined();
    for (const statusId of ["anthem-of-flame", "defensive-anthem", "anthem-of-fury"] as const) {
      const skill = `paragon.${statusId}`;
      const cast = heard(skill, [
        { kind: "status-applied", targetId: "ally", statusId, durationSeconds: 10 },
      ]);
      expect(cast?.casterApplied, skill).toEqual([statusId]);
      expect("takes" in (signatureOf(skill)?.impact ?? {}), skill).toBe(skill === FURY);
    }
  });

  it("paints no pair, whoever it hits", () => {
    for (const hits of [[], [hit()]]) {
      expect(drawn(FURY, 0.15, { hits, casterApplied: [] })).toEqual([]);
      expect(skins(drawn(FURY, 0.15, { hits }))).toHaveLength(2);
    }
  });
});

describe("the crest (1E1) (#5937)", () => {
  it("is a filled spearhead, bare, hot-tipped or walled, never Command's strike", () => {
    for (const skill of CHANTS) {
      for (const facing of EIGHT) {
        const painted = worn(skill, frameOf(skill, { facing }));
        const places = rallyPlaces(facing).length;
        const heads = fills(painted, IRON).filter((mark) => mark.points.length === 4);
        expect(heads, skill).toHaveLength(places);
        expect(fills(painted, HOT), skill).toHaveLength(skill === FLAME ? places : 0);
        // Command's strike is one run of five points; the posts are two of two.
        const strokes = coloured(painted, IRON).filter((mark) => mark.name !== "fillPoints");
        const strike = coloured(worn(PLAIN, frameOf(PLAIN, { facing })), IRON).filter(
          (mark) => mark.name !== "fillPoints",
        );
        const posts = skill === DEFENSIVE ? 2 : 0;
        expect(strokes.length, skill).toBe(strike.length + (posts - 1) * places);
        expect(coloured(painted, ELITE_GOLD).length, skill).toBe(
          ELITES.includes(skill) ? places : 0,
        );
      }
    }
  });

  it("points out from the body, its hot tip outermost", () => {
    for (const facing of EIGHT) {
      const painted = worn(FLAME, frameOf(FLAME, { facing }));
      const out = (mark: Mark | undefined): number =>
        Math.max(...(mark?.points ?? []).map((p) => Math.hypot(p.x - FEET.x, p.y - FEET.y)));
      const head = fills(painted, IRON).find((mark) => mark.points.length === 4);
      expect(out(fills(painted, HOT)[0])).toBeCloseTo(out(head), 9);
      expect(out(head)).toBeLessThan(R);
    }
  });

  it("is a state, not motion: the same under reduced motion", () => {
    for (const skill of CHANTS) {
      expect(worn(skill, frameOf(skill, { reducedMotion: true })), skill).toEqual(
        worn(skill, frameOf(skill)),
      );
    }
  });

  it("stays inside its bounds and off every bar, worn and breaking", () => {
    for (const skill of CHANTS) {
      const box = bodyArt(skill).bounds(FEET.x, FEET.y, FIGURE, R);
      for (const facing of EIGHT) {
        const frame = frameOf(skill, { facing, tall: FIGURE });
        const spent = { ...frame, spentBy: skill === FURY ? FURY : ATTACK };
        const painted = [...worn(skill, frame), ...ending(skill, spent, 0.24)];
        for (const p of painted.flatMap((mark) => mark.points)) {
          expect(p.x >= box.left && p.x <= box.right, skill).toBe(true);
          expect(p.y >= box.top && p.y <= box.bottom, skill).toBe(true);
          expect(overBand(p, { at: FEET, tall: FIGURE }), skill).toBe(false);
        }
      }
    }
  });
});

describe("the crest plate's ends (1E1) (#5937)", () => {
  it("breaks Anthem of Flame's and Defensive Anthem's on the bearer's attack skill, Fury's on its own id", () => {
    for (const skill of CHANTS) {
      expect(breaks(skill, { spentBy: ATTACK }), skill).toBe(skill !== FURY);
      expect(breaks(skill, { spentBy: skill }), skill).toBe(skill === FURY);
    }
  });

  it("is over with the break, and still under reduced motion", () => {
    for (const skill of CHANTS) {
      const spent = { spentBy: skill === FURY ? FURY : ATTACK };
      expect(ending(skill, frameOf(skill, spent), BREAK_SECONDS + 0.01), skill).toEqual([]);
      const still = frameOf(skill, { ...spent, reducedMotion: true });
      expect(ending(skill, still, 0.2), skill).toEqual(ending(skill, still, 0));
    }
  });

  it("fades the crest with the plate on a run-out or a strip, and is gone at once under reduced motion", () => {
    for (const skill of CHANTS) {
      for (const end of [{}, { spentBy: OTHER }]) {
        expect(breaks(skill, end), skill).toBe(false);
        const last = frameOf(skill, end);
        const faded = ending(skill, last, 0.5 * FADE_SECONDS);
        expect(faded.map((mark) => mark.points)).toEqual(
          worn(skill, last).map((mark) => mark.points),
        );
        expect(fills(faded, IRON).at(-1)?.alpha, skill).toBeCloseTo(0.5, 9);
        expect(ending(skill, { ...last, reducedMotion: true }, 0.1), skill).toEqual([]);
      }
    }
  });

  it("breaks twice for Anthem of Fury over Anthem of Guidance: each its own, in turn", () => {
    const both = { worn: ["anthem-of-fury", "anthem-of-guidance"] };
    expect(worn(GUIDANCE, frameOf(GUIDANCE, both))).toEqual([]);
    expect(breaks(FURY, { ...both, spentBy: FURY })).toBe(true);
    expect(skins(worn(GUIDANCE, frameOf(GUIDANCE)))).toHaveLength(1);
    expect(breaks(GUIDANCE, { spentBy: GUIDANCE })).toBe(true);
  });
});
