import { findStatusDefinition, getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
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
import { GLINT_AT } from "./steel-blows.js";
import { BREATH_LINE } from "./steel-motivation.js";
import { BEAD, BREAK_SECONDS, RALLY, rallyPlaces } from "./steel-shouts.js";
import { BREATH, breathOf } from "./steel-signets.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, ENERGY, IRON, IRON_DARK, overBand, STEEL } from "./steel-vocab.js";

const SONG = "paragon.song-of-restoration";
const ARIA = "paragon.aria-of-restoration";
const CHORUS = "paragon.chorus-of-restoration";
const BALLAD = "paragon.ballad-of-restoration";
const RESTORATIONS = [SONG, ARIA, CHORUS, BALLAD] as const;
const ZEALS = ["paragon.zealous-anthem", "paragon.aria-of-zeal", "paragon.lyric-of-zeal"] as const;
const ENERGIZING = "paragon.energizing-chorus";
/** Command's anthems the Restorations are sung as: a plain one and an elite. */
const PLAIN = "paragon.anthem-of-envy";
const ELITE = "paragon.crippling-anthem";
const twinOf = (skill: string): string => (skill === SONG ? ELITE : PLAIN);
/** A skill of the bearer's own that is no chant's id. */
const OTHER = "warrior.healing-signet";

/** test-support's body: feet at 200, 300, radius 14. */
const FEET = { x: 200, y: 300 };
const R = 14;
const WORN = 12;
const FIGURE = STACK_HEIGHT * ACTOR_RADIUS;
const EIGHT: readonly Point[] = Array.from({ length: 8 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 4),
  y: Math.sin((index * Math.PI) / 4),
}));

const statusIn = (skill: string): string => skill.slice(skill.indexOf(".") + 1);
const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);
const skins = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
/** The beads: gold discs of the bead's radius. */
const beads = (painted: readonly Mark[]): Mark[] =>
  coloured(painted, PARAGON_GOLD).filter(
    (mark) => mark.name === "fillCircle" && mark.width === BEAD,
  );
/** The filled bowls. */
const bowls = (painted: readonly Mark[]): Mark[] =>
  coloured(painted, IRON).filter((mark) => mark.name === "fillPoints" && mark.points.length === 9);
const middle = (mark: Mark | undefined): Point => {
  const ps = mark?.points ?? [];
  return {
    x: ps.reduce((sum, p) => sum + p.x, 0) / ps.length,
    y: ps.reduce((sum, p) => sum + p.y, 0) / ps.length,
  };
};
const fromFeet = (p: Point): number => Math.hypot(p.x - FEET.x, p.y - FEET.y);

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

/** `skill` answered: the heal alone, on `at`'s hit. */
const answered = (skill: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  drawn(skill, age, { casterApplied: [], hits: [hit({ damage: 0, healed: 1 })], ...at });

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

describe("the Restorations (1G1) (#5974)", () => {
  it("are each a cast, an impact and an onBody from their own status, and nothing else", () => {
    for (const skill of RESTORATIONS) {
      expect(Object.keys(signatureOf(skill) ?? {}).sort(), skill).toEqual([
        "cast",
        "impact",
        "onBody",
      ]);
      expect(statusOf(skill), skill).toBe(statusIn(skill));
      expect(findStatusDefinition(statusIn(skill))?.category, skill).toBe("chant");
      expect(getSkill(skill)?.elite ?? false, skill).toBe(skill === SONG);
      expect(RALLY.get(statusIn(skill)), skill).toBe("cup");
    }
  });

  it("are sung as Command's anthems: the held word and the pair, the elite with the hairline", () => {
    for (const skill of RESTORATIONS) {
      for (const reducedMotion of [false, true]) {
        const word = held(skill, 0.6, reducedMotion);
        expect(word.length, skill).toBeGreaterThan(0);
        expect(word, skill).toEqual(held(twinOf(skill), 0.6, reducedMotion));
        const pair = drawn(skill, 0.15, { reducedMotion });
        expect(skins(pair), skill).toHaveLength(2);
        expect(pair, skill).toEqual(drawn(twinOf(skill), 0.15, { reducedMotion }));
      }
    }
  });
});

describe("the cup (1G1) (#5974)", () => {
  it("is a filled bowl with one gold bead on the chant plate, the hairline the elite's alone", () => {
    for (const skill of RESTORATIONS) {
      for (const facing of EIGHT) {
        const painted = worn(skill, frameOf(skill, { facing }));
        const places = rallyPlaces(facing).length;
        expect(skins(painted), skill).toHaveLength(places);
        expect(bowls(painted), skill).toHaveLength(places);
        expect(beads(painted), skill).toHaveLength(places);
        expect(coloured(painted, ELITE_GOLD), skill).toHaveLength(skill === SONG ? places : 0);
        // Open outward: the bead sits at the lip, past the bowl's own middle.
        expect(fromFeet(middle(beads(painted)[0])), skill).toBeGreaterThan(
          fromFeet(middle(bowls(painted)[0])),
        );
      }
    }
  });

  it("is one plate a body, the first worn id sorted", () => {
    const four = RESTORATIONS.map(statusIn);
    for (const skill of RESTORATIONS) {
      const painted = worn(skill, frameOf(skill, { worn: four }));
      expect(painted.length > 0, skill).toBe(skill === ARIA);
      const under = worn(skill, frameOf(skill, { worn: ["anthem-of-fury"] }));
      expect(under, skill).toEqual([]);
    }
  });

  it("is a state, not motion: the same under reduced motion", () => {
    for (const skill of RESTORATIONS) {
      expect(worn(skill, frameOf(skill, { reducedMotion: true })), skill).toEqual(
        worn(skill, frameOf(skill)),
      );
    }
  });

  it("stays inside its bounds and off every bar at eight facings, worn and taken", () => {
    for (const skill of RESTORATIONS) {
      const box = bodyArt(skill).bounds(FEET.x, FEET.y, FIGURE, R);
      for (const facing of EIGHT) {
        const frame = frameOf(skill, { facing, tall: FIGURE });
        const spent = { ...frame, spentBy: skill };
        const plate = worn(skill, frame);
        for (const p of [...plate, ...ending(skill, spent, 0.1)].flatMap((mark) => mark.points)) {
          expect(p.x >= box.left && p.x <= box.right, skill).toBe(true);
          expect(p.y >= box.top && p.y <= box.bottom, skill).toBe(true);
        }
        for (const p of plate.flatMap((mark) => mark.points)) {
          expect(overBand(p, { at: FEET, tall: FIGURE }), skill).toBe(false);
        }
      }
    }
  });
});

describe("the bead taken (1G1) (#5974)", () => {
  /** How far from the chest each bead of `skill`'s end is, `seconds` in. */
  const beadAt = (skill: string, frame: OnBodyFrame, seconds: number): number[] =>
    beads(ending(skill, frame, seconds)).map((mark) => fromFeet(middle(mark)));

  it("runs from the cup to the chest, the emptied plate going out behind it, and nothing snaps", () => {
    for (const skill of RESTORATIONS) {
      const spent = frameOf(skill, { spentBy: skill });
      const cup = beads(worn(skill, spent)).map((mark) => fromFeet(middle(mark)));
      const start = beadAt(skill, spent, 0);
      expect(start, skill).toHaveLength(cup.length);
      expect(start[0], skill).toBeCloseTo(cup[0] ?? NaN, 6);
      const run = [0, 0.08, 0.16, 0.24].map((age) => beadAt(skill, spent, age)[0] ?? NaN);
      expect(run, skill).toEqual([...run].sort((a, b) => b - a));
      expect(beadAt(skill, spent, BREAK_SECONDS - 0.001)[0], skill).toBeLessThan(0.1);
      const [early, late] = [0.02, 0.2].map((age) => skins(ending(skill, spent, age))[0]?.alpha);
      expect(late, skill).toBeLessThan(early ?? 0);
      expect(coloured(ending(skill, spent, 0.1), IRON_DARK), skill).toEqual([]);
      expect(ending(skill, spent, BREAK_SECONDS + 0.01), skill).toEqual([]);
    }
  });

  it("is on the chant's own answer, and on any skill for Song of Restoration", () => {
    for (const skill of RESTORATIONS) {
      const other = frameOf(skill, { spentBy: OTHER });
      expect(beadAt(skill, other, 0.2)[0], skill).toBeDefined();
      const moved = (beadAt(skill, other, 0.2)[0] ?? NaN) < (beadAt(skill, other, 0)[0] ?? NaN) - 1;
      expect(moved, skill).toBe(skill === SONG);
    }
  });

  it("is C's fade on a run-out, the bead still in the cup, and gone at once under reduced motion", () => {
    for (const skill of RESTORATIONS) {
      const last = frameOf(skill);
      const faded = ending(skill, last, 0.5 * FADE_SECONDS);
      expect(faded.map((mark) => mark.points)).toEqual(
        worn(skill, last).map((mark) => mark.points),
      );
      expect(beads(faded)[0]?.alpha, skill).toBeCloseTo(0.5, 9);
      expect(ending(skill, { ...last, reducedMotion: true }, 0.1), skill).toEqual([]);
    }
  });

  it("is only the plate's owner's: another chant's plate gives up no bead", () => {
    for (const skill of RESTORATIONS) {
      const under = frameOf(skill, { spentBy: skill, worn: ["anthem-of-fury"] });
      expect(ending(skill, under, 0.1), skill).toEqual([]);
    }
  });

  it("is held at the chest under reduced motion, no travel", () => {
    for (const skill of RESTORATIONS) {
      const still = frameOf(skill, { spentBy: skill, reducedMotion: true });
      expect(beadAt(skill, still, 0)[0], skill).toBeCloseTo(0, 6);
      expect(ending(skill, still, 0.2), skill).toEqual(ending(skill, still, 0));
      expect(ending(skill, still, BREAK_SECONDS + 0.01), skill).toEqual([]);
    }
  });
});

describe("the breath, sung (1G1) (#5974)", () => {
  /** The gold lines on the breath's strokes. */
  const lines = (painted: readonly Mark[]): Mark[] =>
    coloured(painted, PARAGON_GOLD).filter((mark) => mark.width === BREATH_LINE);

  it("is Lion's Comfort's three strokes at the healed ally, a gold line down each, and no pair", () => {
    const ally = hit({ at: { x: 420, y: 330 }, facing: { x: 0, y: 1 }, damage: 0, healed: 1 });
    for (const skill of RESTORATIONS) {
      const hits = [hit({ damage: 0 }), ally];
      const painted = answered(skill, 0.1, { hits });
      const frame = strike(0.1, { hits });
      const bare = marks((painter) => {
        BREATH.paintAir(painter, frame);
      });
      expect(painted.slice(0, bare.length), skill).toEqual(bare);
      expect(skins(painted), skill).toEqual([]);
      const gold = lines(painted);
      expect(gold, skill).toHaveLength(3);
      expect(painted, skill).toHaveLength(bare.length + 3);
      const strokes = breathOf(ally.at, ally.facing, 0.1 / FADE_SECONDS);
      gold.forEach((line, index) => {
        const { far, near } = strokes[index] ?? { far: ally.at, near: ally.at };
        const length = Math.hypot(far.x - near.x, far.y - near.y);
        for (const p of line.points) {
          const ends = [far, near].map((end) => Math.hypot(p.x - end.x, p.y - end.y));
          expect((ends[0] ?? 0) + (ends[1] ?? 0), skill).toBeCloseTo(length, 6);
        }
      });
    }
  });

  it("is not painted where nothing was gained, nor by the cast", () => {
    for (const skill of RESTORATIONS) {
      expect(answered(skill, 0.1, { hits: [hit({ damage: 0 })] }), skill).toEqual([]);
      expect(lines(drawn(skill, 0.1)), skill).toEqual(lines(drawn(twinOf(skill), 0.1)));
    }
  });

  it("stands still under reduced motion", () => {
    for (const skill of RESTORATIONS) {
      const still = answered(skill, 0, { reducedMotion: true });
      expect(lines(still), skill).toHaveLength(3);
      expect(answered(skill, 0.1, { reducedMotion: true }), skill).toEqual(still);
    }
  });

  it("stays inside the healed ally's bounds, wherever the singer stands", () => {
    for (const skill of RESTORATIONS) {
      const at = { x: 900, y: 900 };
      const box = signatureOf(skill)?.impact?.hitBounds?.(at);
      expect(box, skill).toBeDefined();
      for (const facing of EIGHT) {
        const hits = [hit({ at, facing, damage: 0, healed: 1 })];
        for (const p of answered(skill, 0.05, { hits }).flatMap((mark) => mark.points)) {
          expect(p.x >= (box?.left ?? NaN) && p.x <= (box?.right ?? NaN), skill).toBe(true);
          expect(p.y >= (box?.top ?? NaN) && p.y <= (box?.bottom ?? NaN), skill).toBe(true);
        }
      }
    }
  });
});

describe("the cast test (1G1) (#5974)", () => {
  it("takes the cast and the answer, and declines a message with only the chant's end", () => {
    for (const statusId of [
      "song-of-restoration",
      "aria-of-restoration",
      "chorus-of-restoration",
      "ballad-of-restoration",
    ] as const) {
      const skill = `paragon.${statusId}`;
      const spent = { kind: "status-expired", targetId: "ally", statusId } as const;
      const cast = strikeSent(skill, [
        { kind: "status-applied", targetId: "me", statusId, durationSeconds: 10 },
      ]);
      expect(cast?.casterApplied, skill).toEqual([statusId]);
      const answer = strikeSent(skill, [{ kind: "heal", targetId: "ally", amount: 78 }, spent]);
      expect(answer?.casterApplied, skill).toEqual([]);
      expect(strikeSent(skill, [spent]), skill).toBeUndefined();
    }
  });
});

describe("the Zeals and Energizing Chorus (1G2) (#5975)", () => {
  const FOUR = [...ZEALS, ENERGIZING] as const;

  it("are sung as a plain anthem, on a cast, an impact and an onBody from their own status", () => {
    for (const skill of FOUR) {
      expect(Object.keys(signatureOf(skill) ?? {}).sort(), skill).toEqual([
        "cast",
        "impact",
        "onBody",
      ]);
      expect(statusOf(skill), skill).toBe(statusIn(skill));
      expect(findStatusDefinition(statusIn(skill))?.category, skill).toBe("chant");
      expect(getSkill(skill)?.elite ?? false, skill).toBe(false);
      for (const reducedMotion of [false, true]) {
        expect(held(skill, 0.6, reducedMotion), skill).toEqual(held(PLAIN, 0.6, reducedMotion));
        const pair = drawn(skill, 0.15, { reducedMotion });
        expect(skins(pair), skill).toHaveLength(2);
        expect(pair, skill).toEqual(drawn(PLAIN, 0.15, { reducedMotion }));
      }
    }
  });

  it("wear the Restorations' cup and give up its bead on their own answer alone", () => {
    for (const skill of FOUR) {
      expect(RALLY.get(statusIn(skill)), skill).toBe("cup");
      const plate = worn(skill, frameOf(skill));
      expect(beads(plate).length, skill).toBeGreaterThan(0);
      expect(plate, skill).toEqual(worn(ARIA, frameOf(ARIA)));
      for (const reducedMotion of [false, true]) {
        for (const seconds of [0, 0.1, 0.2, BREAK_SECONDS + 0.01]) {
          const end = (id: string, spentBy: string | null): Mark[] =>
            ending(id, frameOf(id, { spentBy, reducedMotion }), seconds);
          expect(end(skill, skill), skill).toEqual(end(ARIA, ARIA));
          expect(end(skill, OTHER), skill).toEqual(end(ARIA, null));
          expect(end(skill, null), skill).toEqual(end(ARIA, null));
        }
      }
      const taken = beads(ending(skill, frameOf(skill, { spentBy: skill }), 0.2));
      const kept = beads(ending(skill, frameOf(skill, { spentBy: OTHER }), 0.2));
      expect(fromFeet(middle(taken[0])), skill).toBeLessThan(fromFeet(middle(kept[0])));
    }
  });
});

describe("the glint (1G2) (#5975)", () => {
  const HAND = { x: 212, y: 282 };
  /** `skill` answered: Energy alone, at the ally who is the message's caster. */
  const paid = (skill: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
    drawn(skill, age, {
      casterApplied: [],
      hits: [],
      energy: true,
      caster: HAND,
      casterFeet: FEET,
      ...at,
    });

  it("is A's blue star at the ally's hand and two motes to the chest, played by energyOnly", () => {
    for (const skill of ZEALS) {
      const impact = signatureOf(skill)?.impact;
      expect(impact?.energyOnly, skill).toBe(true);
      const painted = paid(skill, GLINT_AT + 0.02);
      expect(painted.length, skill).toBeGreaterThan(0);
      expect(coloured(painted, ENERGY), skill).toHaveLength(painted.length);
      expect(painted.filter((mark) => mark.name === "fillCircle").length, skill).toBe(2);
      const box = impact?.casterBounds?.(HAND);
      expect(box, skill).toBeDefined();
      for (const p of painted.flatMap((mark) => mark.points)) {
        expect(p.x >= (box?.left ?? NaN) && p.x <= (box?.right ?? NaN), skill).toBe(true);
        expect(p.y >= (box?.top ?? NaN) && p.y <= (box?.bottom ?? NaN), skill).toBe(true);
      }
    }
  });

  it("is not painted without Energy, nor for the Energy Leadership gave the singer's cast", () => {
    for (const skill of ZEALS) {
      const age = GLINT_AT + 0.02;
      expect(paid(skill, age, { energy: false }), skill).toEqual([]);
      const cast = drawn(skill, age, { energy: true, caster: HAND, casterFeet: FEET });
      expect(coloured(cast, ENERGY), skill).toEqual([]);
    }
  });

  it("stands whole from the first frame under reduced motion", () => {
    for (const skill of ZEALS) {
      const still = paid(skill, 0, { reducedMotion: true });
      expect(coloured(still, ENERGY).length, skill).toBeGreaterThan(0);
      expect(paid(skill, 0.1, { reducedMotion: true }), skill).toEqual(still);
    }
  });

  it("is never Energizing Chorus's: no Energy came in", () => {
    expect(signatureOf(ENERGIZING)?.impact?.energyOnly).toBeUndefined();
    expect(paid(ENERGIZING, GLINT_AT + 0.02)).toEqual([]);
  });
});

describe("the cast test (1G2) (#5975)", () => {
  it("takes the cast and a Zeal's Energy, and declines a message with only the chant's end", () => {
    for (const statusId of [
      "zealous-anthem",
      "aria-of-zeal",
      "lyric-of-zeal",
      "energizing-chorus",
    ] as const) {
      const skill = `paragon.${statusId}`;
      const spent = { kind: "status-expired", targetId: "me", statusId } as const;
      const cast = strikeSent(skill, [
        { kind: "status-applied", targetId: "me", statusId, durationSeconds: 10 },
      ]);
      expect(cast?.casterApplied, skill).toEqual([statusId]);
      expect(strikeSent(skill, [spent]), skill).toBeUndefined();
      const answer = strikeSent(skill, [{ kind: "energy-gain", targetId: "me", amount: 7 }, spent]);
      expect(answer?.energy, skill).toBe(skill === ENERGIZING ? undefined : true);
    }
  });
});
