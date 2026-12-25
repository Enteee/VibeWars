import { findStatusDefinition, getSkill } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { signatureStrikeOf } from "./combat-feedback.js";
import { GOLD } from "./fire-signatures.js";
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
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { PULSE_SECONDS } from "./steel-chants.js";
import {
  ARC_ASTERN,
  ARC_CUT,
  ARC_OUT,
  ARC_SPAN,
  ARC_TOP_FREE,
  echoAngle,
  ECHOES,
  EMBER_RADIUS,
  EMBER_SECONDS,
  FURY_DIM,
  HARMONY_LONGER,
} from "./steel-echoes.js";
import { BREAK_SECONDS, RALLY, rallyPlaces } from "./steel-shouts.js";
import { UP, wrap } from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, IRON, IRON_DARK, overBand, SPARK, STEEL } from "./steel-vocab.js";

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

const FINALE = "paragon.blazing-finale";
const BURNING = "paragon.burning-refrain";
const HARMONY = "paragon.enduring-harmony";
const HASTY = "paragon.hasty-refrain";
const SOLDIERS = "paragon.soldiers-fury";
/** The echoes given to an ally; the other two are the singer's own. */
const GIFTS: readonly string[] = [FINALE, BURNING, HARMONY, HASTY];
const SIX: readonly string[] = ["paragon.aggressive-refrain", ...GIFTS, SOLDIERS];
/** Command's refrain, whose held arc and call the echoes share. */
const REFRAIN = "paragon.bladeturn-refrain";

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

/** Every 5 degrees round. */
const ROUND: readonly Point[] = Array.from({ length: 72 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 36),
  y: Math.sin((index * Math.PI) / 36),
}));
const angle = (v: Point): number => Math.atan2(v.y, v.x);

const statusIn = (skill: string): string => skill.slice(skill.indexOf(".") + 1);
const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);
const skins = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
/** The crest's filled parts: its iron head and its hot tip. */
const fills = (painted: readonly Mark[], colour: number): Mark[] =>
  coloured(painted, colour).filter((mark) => mark.name === "fillPoints");

const circles = (painted: readonly Mark[], colour: number): Mark[] =>
  coloured(painted, colour).filter((mark) => mark.name === "fillCircle");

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

describe("the six echoes (1E2) (#5938)", () => {
  it("are a cast and an onBody from their own status, and only the four gifts an impact", () => {
    for (const skill of SIX) {
      const hooks = GIFTS.includes(skill) ? ["cast", "impact", "onBody"] : ["cast", "onBody"];
      expect(Object.keys(signatureOf(skill) ?? {}).sort(), skill).toEqual(hooks);
      expect(statusOf(skill), skill).toBe(statusIn(skill));
      expect(findStatusDefinition(statusIn(skill))?.category, skill).toBe("echo");
      expect(getSkill(skill)?.elite ?? false, skill).toBe(skill === SOLDIERS);
      expect(RALLY.has(statusIn(skill)), skill).toBe(false);
    }
    expect([...ECHOES].filter(([, kind]) => kind !== "bead").map(([id]) => id)).toEqual(
      SIX.map(statusIn).sort(),
    );
  });

  it("are cast as Command's refrain, the elite with the hairline", () => {
    for (const skill of SIX) {
      for (const reducedMotion of [false, true]) {
        const word = held(skill, 0.6, reducedMotion);
        const hair = coloured(word, ELITE_GOLD);
        expect(hair, skill).toHaveLength(skill === SOLDIERS ? 1 : 0);
        expect(
          word.filter((mark) => !hair.includes(mark)),
          skill,
        ).toEqual(held(REFRAIN, 0.6, reducedMotion));
      }
    }
  });
});

describe("the echo arc (1E2) (#5938)", () => {
  /** How many rad an arc's stroke spans. */
  const spanOf = (mark: Mark | undefined): number => {
    const at = (p: Point | undefined): number =>
      Math.atan2((p?.y ?? 0) - FEET.y, (p?.x ?? 0) - FEET.x);
    return Math.abs(wrap(at(mark?.points.at(-1)) - at(mark?.points[0])));
  };

  it("is cut open for the singer's two and closed for the gifts, its gold running on", () => {
    for (const skill of SIX) {
      const painted = worn(skill, frameOf(skill));
      const open = !GIFTS.includes(skill);
      const iron = coloured(painted, IRON);
      expect(iron, skill).toHaveLength(open ? 2 : 1);
      expect(coloured(painted, STEEL), skill).toHaveLength(open ? 2 : 1);
      expect(coloured(painted, PARAGON_GOLD), skill).toHaveLength(1);
      if (open) {
        const gap = spanOf(coloured(painted, PARAGON_GOLD)[0]) + 0.1;
        expect(gap - spanOf(iron[0]) - spanOf(iron[1]), skill).toBeCloseTo(2 * ARC_CUT, 9);
      }
    }
  });

  it("carries two embers, one or none, and is longer for Enduring Harmony alone", () => {
    for (const skill of GIFTS) {
      const painted = worn(skill, frameOf(skill));
      const embers = skill === FINALE ? 2 : skill === BURNING ? 1 : 0;
      expect(circles(painted, HOT), skill).toHaveLength(embers);
      expect(circles(painted, GOLD), skill).toHaveLength(embers);
      const longer = skill === HARMONY ? HARMONY_LONGER : 1;
      expect(spanOf(coloured(painted, IRON)[0]), skill).toBeCloseTo(2 * ARC_SPAN * longer, 9);
    }
  });

  it("lies off the rim on the spear side, clear of the top and the bar", () => {
    const place = (facing: Point): number => wrap(echoAngle(facing) - angle(facing));
    expect(place({ x: 1, y: 0 })).toBeCloseTo(ARC_ASTERN, 9);
    for (const skill of SIX) {
      const box = bodyArt(skill).bounds(FEET.x, FEET.y, FIGURE, R);
      expect(box.right, skill).toBeGreaterThan(FEET.x + R + ARC_OUT);
      for (const facing of ROUND) {
        expect(Math.abs(wrap(echoAngle(facing) - UP))).toBeGreaterThanOrEqual(ARC_TOP_FREE - 1e-9);
        expect(place(facing)).toBeGreaterThan(Math.PI / 2);
        const painted = worn(skill, frameOf(skill, { facing, tall: FIGURE, moving: facing }));
        for (const p of painted.flatMap((mark) => mark.points)) {
          expect(Math.hypot(p.x - FEET.x, p.y - FEET.y), skill).toBeGreaterThan(R);
          expect(p.x > box.left && p.x < box.right && p.y > box.top && p.y < box.bottom).toBe(true);
          expect(overBand(p, { at: FEET, tall: FIGURE }), skill).toBe(false);
        }
      }
    }
  });

  it("never meets the refrain's edge at any of eight facings", () => {
    for (const facing of EIGHT) {
      const edge = worn(REFRAIN, frameOf(REFRAIN, { facing })).flatMap((mark) => mark.points);
      for (const skill of SIX) {
        for (const p of worn(skill, frameOf(skill, { facing })).flatMap((mark) => mark.points)) {
          const gap = Math.min(...edge.map((q) => Math.hypot(p.x - q.x, p.y - q.y)));
          expect(gap, skill).toBeGreaterThan(2);
        }
      }
    }
  });

  it("is one a body: the first echo by id, worn and fading", () => {
    const all = SIX.map(statusIn);
    for (const [index, owner] of [...all].sort().entries()) {
      const left = [...all].sort().slice(index);
      for (const skill of SIX.filter((each) => left.includes(statusIn(each)))) {
        const frame = onBody(WORN, { statusId: statusIn(skill), worn: left });
        const owns = statusIn(skill) === owner;
        expect(worn(skill, frame).length > 0, skill).toBe(owns);
        expect(ending(skill, frame, 0.1).length > 0, skill).toBe(owns);
      }
    }
  });

  it("runs a bright pulse along itself for 300 ms from a renewal, and never otherwise", () => {
    for (const skill of SIX) {
      const plain = worn(skill, frameOf(skill));
      const pulsed = (since: number): Mark[] =>
        worn(skill, frameOf(skill, { renewedAt: WORN - since }));
      expect(coloured(plain, SPARK), skill).toEqual([]);
      const ends = [0, 0.1, 0.2, 0.29].map((since) => {
        const painted = pulsed(since);
        expect(painted.slice(0, -1), skill).toEqual(plain);
        expect(painted.at(-1)?.colour, skill).toBe(SPARK);
        const from = coloured(plain, PARAGON_GOLD)[0]?.points[0] ?? FEET;
        const head = painted.at(-1)?.points.at(-1) ?? from;
        return Math.hypot(head.x - from.x, head.y - from.y);
      });
      expect(ends, skill).toEqual([...ends].sort((a, b) => a - b));
      expect(ends[0] ?? 0, skill).toBeLessThan(0.5 * (ends[3] ?? 0));
      expect(pulsed(PULSE_SECONDS + 0.01), skill).toEqual(plain);
      const beat = { kind: "blocked", at: WORN } as const;
      expect(worn(skill, frameOf(skill, { guardBeat: beat })), skill).toEqual(plain);
    }
  });

  it("lights its outer edge while the body moves, for Hasty Refrain alone", () => {
    for (const skill of SIX) {
      const moving = worn(skill, frameOf(skill, { moving: { x: 1, y: 0 } }));
      expect(coloured(moving, SPARK), skill).toHaveLength(skill === HASTY ? 1 : 0);
    }
  });

  it("lights Soldier's Fury under a chant or a shout and dims it without, the hairline always", () => {
    const at = (...beside: string[]): Mark[] => worn(SOLDIERS, frameOf(SOLDIERS, { worn: beside }));
    for (const word of ["anthem-of-envy", "incoming", "watch-yourself"]) {
      expect(coloured(at(word), SPARK), word).toHaveLength(1);
      expect(coloured(at(word), PARAGON_GOLD), word).toEqual([]);
      expect(coloured(at(word), ELITE_GOLD), word).toHaveLength(1);
      expect(
        at(word).every((mark) => mark.alpha === 1),
        word,
      ).toBe(true);
    }
    for (const dim of [at(), at("bladeturn-refrain", "burning")]) {
      expect(coloured(dim, SPARK)).toEqual([]);
      expect(coloured(dim, ELITE_GOLD)).toHaveLength(1);
      expect(dim.every((mark) => mark.alpha === FURY_DIM)).toBe(true);
    }
  });

  it("only fades, whatever ends it", () => {
    for (const skill of SIX) {
      const last = frameOf(skill);
      const faded = ending(skill, last, 0.5 * FADE_SECONDS);
      const shown = worn(skill, last);
      expect(faded.map((mark) => mark.points)).toEqual(shown.map((mark) => mark.points));
      for (const [index, mark] of faded.entries()) {
        expect(mark.alpha, skill).toBeCloseTo(0.5 * (shown[index]?.alpha ?? 0), 9);
      }
      expect(ending(skill, { ...last, spentBy: ATTACK }, 0.5 * FADE_SECONDS)).toEqual(faded);
      expect(ending(skill, { ...last, reducedMotion: true }, 0.1), skill).toEqual([]);
    }
  });

  it("holds its states under reduced motion and lights whole, still, on a renewal", () => {
    for (const skill of SIX) {
      const at = { moving: { x: 1, y: 0 }, worn: ["anthem-of-envy"] };
      const still = { ...at, reducedMotion: true };
      expect(worn(skill, frameOf(skill, still)), skill).toEqual(worn(skill, frameOf(skill, at)));
      const pulsed = (since: number): Mark[] =>
        worn(skill, frameOf(skill, { reducedMotion: true, renewedAt: WORN - since }));
      expect(pulsed(0.25), skill).toEqual(pulsed(0));
      expect(pulsed(0).at(-1)?.points, skill).toEqual(coloured(pulsed(0), PARAGON_GOLD)[0]?.points);
    }
  });
});

describe("a gift's call and its fire (1E2) (#5938)", () => {
  const FIRES = [FINALE, BURNING];
  const FOES = [
    { x: 300, y: 300 },
    { x: 340, y: 260 },
    { x: 260, y: 240 },
  ];
  const fire = (skill: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
    drawn(skill, age, {
      casterApplied: [],
      hits: FOES.map((foe) => hit({ at: foe, burned: true })),
      ...at,
    });

  it("calls the ally it names, as Command's refrain does, and sets no ember", () => {
    for (const skill of GIFTS) {
      const hits = [hit({ targeted: true })];
      const called = drawn(skill, 0.15, { hits, casterApplied: [] });
      expect(skins(called), skill).toHaveLength(1);
      expect(called, skill).toEqual(drawn(REFRAIN, 0.15, { hits, casterApplied: [] }));
      expect(skins(drawn(skill, 0.15, { hits: [] })), skill).toHaveLength(1);
    }
  });

  it("sets one ember under each burned foe's feet and calls nobody", () => {
    for (const skill of FIRES) {
      const painted = fire(skill, 0);
      expect(skins(painted), skill).toEqual([]);
      const cores = circles(painted, GOLD);
      expect(cores, skill).toHaveLength(FOES.length);
      for (const [index, core] of cores.entries()) {
        const xs = core.points.map((p) => p.x);
        const ys = core.points.map((p) => p.y);
        expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(FOES[index]?.x ?? 0, 9);
        expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo((FOES[index]?.y ?? 0) + 22, 9);
      }
      expect(fire(skill, 0.1, { hits: [hit()] }), skill).toEqual([]);
      const short = { hits: [hit({ burned: true, tall: 5 })] };
      expect(fire(skill, 0.1, short)).toEqual(fire(skill, 0.1, { hits: [hit({ burned: true })] }));
    }
  });

  it("spreads and dies in 300 ms, never under its first size, inside its bounds", () => {
    for (const skill of FIRES) {
      const widest = (age: number, reducedMotion = false): number =>
        Math.max(...circles(fire(skill, age, { reducedMotion }), HOT).map((mark) => mark.width));
      expect(widest(0)).toBeCloseTo(EMBER_RADIUS, 9);
      expect(widest(0.15)).toBeGreaterThan(widest(0));
      expect(widest(0.29)).toBeGreaterThan(widest(0.15));
      expect(fire(skill, EMBER_SECONDS + 0.01)).toEqual([]);
      expect(fire(skill, 0.29, { reducedMotion: true })).toEqual(
        fire(skill, 0, { reducedMotion: true }),
      );
      expect(fire(skill, EMBER_SECONDS + 0.01, { reducedMotion: true })).toEqual([]);
      const foe = FOES[0] ?? FEET;
      const box = signatureOf(skill)?.impact?.hitBounds?.(foe);
      for (const p of fire(skill, 0.29, { hits: [hit({ at: foe, burned: true })] }).flatMap(
        (mark) => mark.points,
      )) {
        expect(box !== undefined && p.x >= box.left && p.x <= box.right).toBe(true);
        expect(box !== undefined && p.y >= box.top && p.y <= box.bottom).toBe(true);
      }
    }
  });

  it("takes the cast and the fire, and declines a bare expiry", () => {
    for (const statusId of ["blazing-finale", "burning-refrain"] as const) {
      const skill = `paragon.${statusId}`;
      const burning = {
        kind: "status-applied",
        targetId: "foe",
        statusId: "burning",
        durationSeconds: 3,
      } as const;
      const gift = {
        kind: "status-applied",
        targetId: "ally",
        statusId,
        durationSeconds: 8,
      } as const;
      const used = {
        kind: "skill-used",
        casterId: "me",
        skillId: skill,
        targetId: "ally",
      } as const;
      expect(strikeSent(skill, [burning])?.hits.map((each) => each.burned)).toEqual([true]);
      expect(strikeSent(skill, [used, gift])?.hits.map((each) => each.targeted)).toEqual([true]);
      expect(strikeSent(skill, [{ ...gift, targetId: "me" }])?.casterApplied).toEqual([statusId]);
      expect(
        strikeSent(skill, [{ kind: "status-expired", targetId: "ally", statusId }]),
      ).toBeUndefined();
    }
  });
});
