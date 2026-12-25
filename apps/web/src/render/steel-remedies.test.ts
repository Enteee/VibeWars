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
import { BRAND_FLAME } from "./steel-arrows.js";
import { CLASP, CLASP_HAIR } from "./steel-leadership.js";
import { WIPE_LINE } from "./steel-motivation.js";
import { CUT, CUT_LINE, HOT_FLAME, LINK, NOTCH_LINE, PART } from "./steel-remedies.js";
import { BEAD, BREAK_SECONDS, RALLY } from "./steel-shouts.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { chestAt, ELITE_GOLD, IRON, overBand, STEEL } from "./steel-vocab.js";

const ARIA = "paragon.hexbreaker-aria";
const SONG = "paragon.song-of-concentration";
const CHANTS = [ARIA, SONG] as const;
type Chant = (typeof CHANTS)[number];
const STATUS = {
  [ARIA]: "hexbreaker-aria",
  [SONG]: "song-of-concentration",
} as const;
/** Command's plain anthem, whose word and pair they are sung with. */
const PLAIN = "paragon.anthem-of-envy";
/** Motivation's plain cup. */
const CUP = "paragon.aria-of-restoration";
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
/** How far from the feet each bead is: a gold disc of the bead's radius. */
const beads = (painted: readonly Mark[]): number[] =>
  coloured(painted, PARAGON_GOLD)
    .filter((mark) => mark.name === "fillCircle" && mark.width === BEAD)
    .map(({ points }) => {
      const mid = (axis: "x" | "y"): number =>
        points.reduce((sum, p) => sum + p[axis], 0) / points.length;
      return Math.hypot(mid("x") - FEET.x, mid("y") - FEET.y);
    });
/** The gold lines along the cuts. */
const cuts = (painted: readonly Mark[]): Mark[] =>
  coloured(painted, PARAGON_GOLD).filter((mark) => mark.width === CUT_LINE);
/** The link's halves: the curved iron strokes. */
const halves = (painted: readonly Mark[]): Mark[] =>
  coloured(painted, IRON).filter((mark) => mark.points.length > 2);
const xs = (mark: Mark | undefined): number[] => (mark?.points ?? []).map((p) => p.x);
const ys = (mark: Mark | undefined): number[] => (mark?.points ?? []).map((p) => p.y);

function held(
  skill: string,
  progress: number,
  reducedMotion: boolean,
  layer: "paintGround" | "paintAir" = "paintGround",
): Mark[] {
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
  return marks((painter) => signatureOf(skill)?.cast?.[layer](painter, frame));
}

function drawn(skill: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] {
  const frame = strike(age, { casterApplied: [statusIn(skill)], ...at });
  return marks((painter) => {
    signatureOf(skill)?.impact?.paintGround(painter, frame);
    signatureOf(skill)?.impact?.paintAir(painter, frame);
  });
}

const hexed = (at: Parameters<typeof hit>[0] = {}) =>
  hit({ damage: 0, removed: 1, removedHexes: 1, ...at });

/** The aria answered, on an ally with a hex. */
const cut = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  drawn(ARIA, age, { casterApplied: [], hits: [hexed()], ...at });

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

describe("the two chants (1I1) (#5989)", () => {
  it("are each a cast, an impact and an onBody from their own status, of no attribute", () => {
    for (const skill of CHANTS) {
      expect(Object.keys(signatureOf(skill) ?? {}).sort(), skill).toEqual([
        "cast",
        "impact",
        "onBody",
      ]);
      expect(statusOf(skill), skill).toBe(statusIn(skill));
      expect(findStatusDefinition(statusIn(skill))?.category, skill).toBe("chant");
      expect(getSkill(skill)?.elite ?? false, skill).toBe(false);
      expect(RALLY.get(statusIn(skill)), skill).toBe("cup");
    }
  });

  it("are sung as Command's plain anthem, the pair only with the status on the singer", () => {
    for (const skill of CHANTS) {
      for (const reducedMotion of [false, true]) {
        const word = held(skill, 0.6, reducedMotion);
        expect(word.length, skill).toBeGreaterThan(0);
        expect(word, skill).toEqual(held(PLAIN, 0.6, reducedMotion));
        const pair = drawn(skill, 0.15, { reducedMotion });
        expect(skins(pair), skill).toHaveLength(2);
        expect(pair, skill).toEqual(drawn(PLAIN, 0.15, { reducedMotion }));
        expect(drawn(skill, 0.15, { reducedMotion, casterApplied: [] }), skill).toEqual([]);
      }
    }
  });
});

describe("the cup on two more ids (1I1) (#5989)", () => {
  it("is Motivation's plate, the same under reduced motion", () => {
    for (const skill of CHANTS) {
      const plate = worn(skill, frameOf(skill));
      expect(beads(plate).length, skill).toBeGreaterThan(0);
      expect(plate, skill).toEqual(worn(CUP, frameOf(CUP)));
      expect(worn(skill, frameOf(skill, { reducedMotion: true })), skill).toEqual(plate);
    }
  });

  it("is one plate a body, the first worn id sorted", () => {
    const both = CHANTS.map(statusIn);
    expect(worn(ARIA, frameOf(ARIA, { worn: both }))).not.toEqual([]);
    expect(worn(SONG, frameOf(SONG, { worn: both }))).toEqual([]);
    for (const skill of CHANTS) {
      expect(worn(skill, frameOf(skill, { worn: ["aria-of-zeal"] })), skill).toEqual([]);
    }
    expect(worn(ARIA, frameOf(ARIA, { worn: ["song-of-power"] }))).not.toEqual([]);
    expect(worn(SONG, frameOf(SONG, { worn: ["song-of-power"] }))).not.toEqual([]);
  });

  it("stays inside its bounds and off every bar at eight facings", () => {
    for (const skill of CHANTS) {
      const box = bodyArt(skill).bounds(FEET.x, FEET.y, FIGURE, R);
      for (const facing of EIGHT) {
        const plate = worn(skill, frameOf(skill, { facing, tall: FIGURE }));
        for (const p of plate.flatMap((mark) => mark.points)) {
          expect(p.x >= box.left && p.x <= box.right, skill).toBe(true);
          expect(p.y >= box.top && p.y <= box.bottom, skill).toBe(true);
          expect(overBand(p, { at: FEET, tall: FIGURE }), skill).toBe(false);
        }
      }
    }
  });

  it("gives up its bead to the chest on the chant's own spend, and on no other end", () => {
    for (const skill of CHANTS) {
      const spent = frameOf(skill, { spentBy: skill });
      const run = [0, 0.08, 0.16, 0.24].map((age) => beads(ending(skill, spent, age))[0] ?? NaN);
      expect(run, skill).toEqual([...new Set(run)].sort((a, b) => b - a));
      expect(beads(ending(skill, spent, BREAK_SECONDS - 0.001))[0], skill).toBeLessThan(0.1);
      for (const spentBy of [null, OTHER]) {
        const faded = ending(skill, frameOf(skill, { spentBy }), 0.2);
        expect(beads(faded)[0], skill).toBeCloseTo(run[0] ?? NaN, 6);
      }
      const under = frameOf(skill, { spentBy: skill, worn: ["anthem-of-fury"] });
      expect(ending(skill, under, 0.1), skill).toEqual([]);
    }
  });

  it("holds the taken bead at the chest under reduced motion", () => {
    for (const skill of CHANTS) {
      const still = frameOf(skill, { spentBy: skill, reducedMotion: true });
      expect(beads(ending(skill, still, 0))[0], skill).toBeCloseTo(0, 6);
      expect(ending(skill, still, 0.2), skill).toEqual(ending(skill, still, 0));
    }
  });
});

describe("the cut link (1I1) (#5989)", () => {
  it("is one gold-lined stroke level across the chest of each ally that lost a hex", () => {
    const at = { x: 420, y: 330 };
    const one = hexed({ at });
    const chest = chestAt(at, one.tall);
    const clean = hit({ damage: 0 });
    const condition = hit({ damage: 0, removed: 1 });
    expect(cuts(cut(0.1, { hits: [one, hexed(), clean, condition] }))).toHaveLength(2);
    const painted = cut(FADE_SECONDS / 3, { hits: [one] });
    expect(ys(cuts(painted)[0])).toEqual([chest.y, chest.y]);
    expect(xs(cuts(painted)[0])).toEqual([chest.x - CUT, chest.x + CUT]);
    expect(halves(painted)).toHaveLength(2);
    expect(skins(painted)).toEqual([]);
  });

  it("runs across first, then the link's halves part up and down and go out, over in 300 ms", () => {
    const chest = chestAt(FEET, hexed().tall);
    const ends = [0.02, 0.05, 0.1].map((age) => Math.max(...xs(cuts(cut(age))[0])));
    expect(ends).toEqual([...new Set(ends)].sort((a, b) => a - b));
    const tops = [0.05, 0.1, 0.2, 0.3].map((age) => Math.min(...ys(halves(cut(age))[0])));
    expect(tops[0]).toBe(tops[1]);
    expect(tops[2]).toBeLessThan(tops[1] ?? NaN);
    expect(tops[3]).toBeLessThan(chest.y - LINK - PART);
    expect(Math.max(...ys(halves(cut(0.3))[1]))).toBeGreaterThan(chest.y + LINK + PART);
    expect(halves(cut(0.3))[0]?.alpha).toBeLessThan(halves(cut(0.1))[0]?.alpha ?? NaN);
    expect(cut(FADE_SECONDS + 0.01)).toEqual([]);
  });

  it("is the screen's: the same at every facing, and inside the ally's bounds", () => {
    const at = { x: 900, y: 900 };
    const box = signatureOf(ARIA)?.impact?.hitBounds?.(at);
    expect(box).toBeDefined();
    for (const age of [0, 0.1, 0.2, FADE_SECONDS]) {
      const [first, ...rest] = EIGHT.map((facing) => cut(age, { hits: [hexed({ at, facing })] }));
      for (const other of rest) {
        expect(other).toEqual(first);
      }
      for (const p of (first ?? []).flatMap((mark) => mark.points)) {
        expect(p.x >= (box?.left ?? NaN) && p.x <= (box?.right ?? NaN)).toBe(true);
        expect(p.y >= (box?.top ?? NaN) && p.y <= (box?.bottom ?? NaN)).toBe(true);
      }
    }
  });

  it("stands still with the halves parted under reduced motion", () => {
    const still = cut(0, { reducedMotion: true });
    expect(cuts(still)).toHaveLength(1);
    expect(Math.min(...ys(halves(still)[0]))).toBeLessThan(
      Math.min(...ys(halves(cut(0.1))[0])) - 1,
    );
    const across = xs(cuts(still)[0]);
    expect(Math.max(...across) - Math.min(...across)).toBeGreaterThan(1.6 * CUT);
    expect(cut(0.1, { reducedMotion: true })).toEqual(still);
  });

  it("is not painted without a hex, nor by the cast, nor by the song", () => {
    expect(cut(0.1, { hits: [hit({ damage: 0 })] })).toEqual([]);
    expect(cuts(drawn(ARIA, 0.1, { hits: [hexed()] }))).toEqual([]);
    expect(drawn(SONG, 0.1, { casterApplied: [], hits: [hexed()] })).toEqual([]);
  });
});

describe("the cast test (1I1) (#5989)", () => {
  const spent = (skill: Chant) =>
    ({ kind: "status-expired", targetId: "me", statusId: STATUS[skill] }) as const;
  const lost = { kind: "status-removed", targetId: "me", statusId: "conjure-phantasm" } as const;

  it("takes the cast, and declines a message with only the chant's end", () => {
    for (const skill of CHANTS) {
      const statusId = STATUS[skill];
      const cast = strikeSent(skill, [
        { kind: "status-applied", targetId: "me", statusId, durationSeconds: 10 },
      ]);
      expect(cast?.casterApplied, skill).toEqual([statusId]);
      expect(strikeSent(skill, [spent(skill)]), skill).toBeUndefined();
    }
  });

  it("takes the aria's answer, the ally its own caster, with the hex it lost and not the aria", () => {
    expect(findStatusDefinition("conjure-phantasm")?.category).toBe("hex");
    const answer = strikeSent(ARIA, [lost, spent(ARIA)]);
    expect(answer?.casterApplied).toEqual([]);
    expect(answer?.hits.map((each) => each.removedHexes)).toEqual([1]);
    expect(strikeSent(SONG, [lost, spent(SONG)])).toBeUndefined();
  });

  it("leaves a hex lost under another skill's id to that skill", () => {
    expect(strikeSent(OTHER, [lost])?.hits ?? []).toEqual([]);
  });
});

const AGGRESSION = "paragon.signet-of-aggression";
const REMEDY = "paragon.remedy-signet";
const CAUTERY = "paragon.cautery-signet";
const SIGNETS = [AGGRESSION, REMEDY, CAUTERY] as const;

/** A signet's land at `age`, nothing gained or lost but what `at` says. */
const landed = (skill: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  drawn(skill, age, { casterApplied: [], hits: [], ...at });
const lost = (removed: number, at: Parameters<typeof hit>[0] = {}) =>
  hit({ damage: 0, removed, ...at });
const goldLines = (painted: readonly Mark[], width: number): Mark[] =>
  coloured(painted, PARAGON_GOLD).filter((mark) => mark.width === width);
const hotLine = (painted: readonly Mark[]): Mark | undefined =>
  coloured(painted, BRAND_FLAME).find((mark) => mark.width === HOT_FLAME);
const long = (mark: Mark | undefined): number => {
  const [from, to] = [mark?.points[0], mark?.points.at(-1)];
  return from === undefined || to === undefined ? 0 : Math.hypot(to.x - from.x, to.y - from.y);
};

/** Every mark of `skill`'s land lies in the box of its caster's hand. */
function expectInHandBox(skill: string, at: Partial<ImpactFrame>): void {
  const caster = { x: 200, y: 260 };
  const box = signatureOf(skill)?.impact?.casterBounds?.(caster);
  for (const facing of EIGHT) {
    const tip = { x: 200 + facing.x * 20, y: 251 + facing.y * 8 };
    const painted = landed(skill, 0.15, { ...at, caster, casterWeapon: { tip, grip: caster } });
    expect(painted.length, skill).toBeGreaterThan(0);
    for (const p of painted.flatMap((mark) => mark.points)) {
      expect(p.x >= (box?.left ?? NaN) && p.x <= (box?.right ?? NaN), skill).toBe(true);
      expect(p.y >= (box?.top ?? NaN) && p.y <= (box?.bottom ?? NaN), skill).toBe(true);
    }
  }
}

describe("the three signets (1I2) (#5990)", () => {
  it("are each a cast and an impact, Leadership's clasp, the elite's with the hairline", () => {
    const plain = "paragon.signet-of-synergy";
    for (const skill of SIGNETS) {
      expect(Object.keys(signatureOf(skill) ?? {}).sort(), skill).toEqual(["cast", "impact"]);
    }
    expect(signatureOf(AGGRESSION)?.cast).toBe(CLASP);
    expect(signatureOf(REMEDY)?.cast).toBe(CLASP);
    const elite = held(CAUTERY, 0.6, false, "paintAir");
    const hair = coloured(elite, ELITE_GOLD);
    expect(getSkill(CAUTERY)?.elite).toBe(true);
    expect(hair.map((mark) => mark.width)).toEqual([CLASP_HAIR]);
    expect(elite.filter((mark) => !hair.includes(mark))).toEqual(
      held(plain, 0.6, false, "paintAir"),
    );
  });

  it("take a bare use, and draw nothing after the clasp with nothing gained or lost", () => {
    for (const skill of SIGNETS) {
      const used = { kind: "skill-used", casterId: "me", skillId: skill, targetId: "me" } as const;
      expect(strikeSent(skill, [used])?.onCaster, skill).toBe(true);
      const empty = strike(0.1, { hits: [] });
      expect(signatureOf(skill)?.impact?.life(empty), skill).toBe(0);
      expect(landed(skill, 0.1), skill).toEqual([]);
      expect(landed(skill, 0.1, { hits: [lost(0)] }), skill).toEqual([]);
    }
  });
});

describe("the notches (1I2) (#5990)", () => {
  const notched = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
    goldLines(landed(AGGRESSION, age, { casterWordSpent: true, ...at }), NOTCH_LINE);

  it("are two across the shaft, the upper first, over in 300 ms", () => {
    expect(notched(0.04)).toHaveLength(1);
    const both = notched(0.15);
    expect(both).toHaveLength(2);
    expect(Math.min(...ys(both[1]))).toBeGreaterThan(Math.min(...ys(both[0])));
    expect(ys(notched(0.04)[0])[0]).toBeLessThan(Math.min(...ys(both[1])));
    expect(notched(FADE_SECONDS + 0.01)).toEqual([]);
  });

  it("need a spear in a standing hand, and stay in the hand's bounds", () => {
    expect(notched(0.15, { casterWeapon: undefined })).toEqual([]);
    expectInHandBox(AGGRESSION, { casterWordSpent: true });
  });

  it("lie on the line from the clasp to the hand that grips the spear", () => {
    const tip = { x: 214, y: 240 };
    const middles = (grip: Point): number[] =>
      notched(0.15, { casterWeapon: { tip, grip } }).map(
        ({ points: [from, to] }) => ((from?.x ?? NaN) + (to?.x ?? NaN)) / 2,
      );
    const [left, right] = [middles({ x: 190, y: 260 }), middles({ x: 238, y: 260 })];
    expect(left[1]).toBeLessThan(left[0] ?? NaN);
    expect(right[1]).toBeGreaterThan(right[0] ?? NaN);
  });

  it("stand whole under reduced motion", () => {
    const still = notched(0, { reducedMotion: true });
    expect(still).toHaveLength(2);
    expect(still.map(long)).toEqual(notched(0.15).map(long));
    expect(notched(0.1, { reducedMotion: true })).toEqual(still);
  });
});

describe("the signets' wipes and the hot clasp (1I2) (#5990)", () => {
  it("wipe her once for Remedy Signet, from her own strip", () => {
    const strip = { kind: "status-removed", targetId: "me", statusId: "bleeding" } as const;
    expect(strikeSent(REMEDY, [strip])?.hits.map(({ removed }) => removed)).toEqual([1]);
    expect(goldLines(landed(REMEDY, 0.15, { hits: [lost(1)] }), WIPE_LINE)).toHaveLength(1);
  });

  it("wipe each body Cautery Signet cleared once, however many conditions it lost", () => {
    const hits = [
      lost(1),
      lost(0, { at: { x: 340, y: 300 } }),
      lost(2, { at: { x: 900, y: 900 } }),
    ];
    const painted = landed(CAUTERY, 0.15, { hits });
    expect(goldLines(painted, WIPE_LINE)).toHaveLength(2);
    expect(hotLine(painted)).toBeUndefined();
  });

  it("run the clasp hot from the hand up while her own Burning lands", () => {
    const burning = { casterApplied: ["burning"] };
    const lines = [0.05, 0.1, 0.15].map((age) => long(hotLine(landed(CAUTERY, age, burning))));
    expect(lines).toEqual([...new Set(lines)].sort((a, b) => a - b));
    expect(coloured(landed(CAUTERY, 0.15, burning), ELITE_GOLD)).toHaveLength(1);
    expect(landed(CAUTERY, FADE_SECONDS + 0.01, burning)).toEqual([]);
    // Infuse Condition moved it to a minion: her clasp stays gold.
    expect(hotLine(landed(CAUTERY, 0.15, { hits: [hit({ burned: true })] }))).toBeUndefined();
    expectInHandBox(CAUTERY, burning);
  });

  it("lay the hot line whole and still under reduced motion", () => {
    const still = (age: number): Mark[] =>
      landed(CAUTERY, age, { casterApplied: ["burning"], reducedMotion: true });
    expect(long(hotLine(still(0)))).toBeCloseTo(4.8, 6);
    expect(still(0.1)).toEqual(still(0));
  });
});
