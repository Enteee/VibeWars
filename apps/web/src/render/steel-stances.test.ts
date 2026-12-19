import { describe, expect, it } from "vitest";
import { signatureOf, type OnBodyFrame, type Point } from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  marks,
  onBody,
  statusOf,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import { FALL_AT } from "./steel-blows.js";
import { FADE_SECONDS, SPEND_SECONDS, STANCE_REACH, TAKEN_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, IRON, SPARK } from "./steel-vocab.js";

const STANCES = [
  "warrior.sprint",
  "warrior.rush",
  "warrior.enraging-charge",
  "warrior.bulls-charge",
  "warrior.charging-strike",
  "warrior.battle-rage",
] as const;
const CHARGES = ["warrior.enraging-charge", "warrior.bulls-charge", "warrior.charging-strike"];
const ELITES = ["warrior.bulls-charge", "warrior.charging-strike", "warrior.battle-rage"];

/** test-support's body: feet at 200, 300, radius 14. */
const FEET = { x: 200, y: 300 };
const R = 14;
/** Worn 2 s in, facing east, walking north. */
const WALKING: Partial<OnBodyFrame> = { moving: { x: 0, y: -1 } };

function worn(id: string, frame: OnBodyFrame): Mark[] {
  const art = bodyArt(id);
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ending(id: string, frame: OnBodyFrame, t: number): Mark[] {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end`);
  }
  return marks((painter) => end.paint(painter, frame, t));
}

function points(painted: readonly Mark[]): Point[] {
  return painted.flatMap((mark) => mark.points);
}

/** The mean of `painted`'s points, off the feet. */
function centreOf(painted: readonly Mark[]): Point {
  const all = points(painted);
  const sum = all.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / all.length - FEET.x, y: sum.y / all.length - FEET.y };
}

function reach(painted: readonly Mark[]): number {
  return Math.max(...points(painted).map((p) => Math.hypot(p.x - FEET.x, p.y - FEET.y)));
}

/** The spurs: the steel fills (each spur one). */
function spurs(painted: readonly Mark[]): Mark[] {
  return painted.filter((mark) => mark.name === "fillPoints");
}

const sparks = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.name === "fillPoints" && mark.colour === SPARK);

describe("the speed stances (#5485)", () => {
  it("are each onBody for its own status with an end, only Bull's Charge has an impact, none a cast", () => {
    for (const id of STANCES) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      expect(signature?.impact !== undefined, id).toBe(id === "warrior.bulls-charge");
      expect(statusOf(id)).toBe(id.slice("warrior.".length));
    }
  });

  it("stride out behind along `moving`, two spurs, and turn with the walk, never the facing", () => {
    for (const id of STANCES) {
      const walking = spurs(worn(id, onBody(12, WALKING)));
      expect(walking, id).toHaveLength(2);
      // Walking north, the spurs lie south of the feet, whichever way it faces.
      expect(centreOf(walking).y, id).toBeGreaterThan(R);
      const facingWest = spurs(worn(id, onBody(12, { ...WALKING, facing: { x: -1, y: 0 } })));
      expect(points(facingWest), id).toEqual(points(walking));
    }
  });

  it("fold to one short spur behind `facing` standing", () => {
    for (const id of STANCES) {
      const standing = spurs(worn(id, onBody(12)));
      expect(standing, id).toHaveLength(1);
      expect(centreOf(standing).x, id).toBeLessThan(-R);
      expect(reach(standing)).toBeLessThan(reach(spurs(worn(id, onBody(12, WALKING)))));
    }
  });

  it("put the charge, only on the three, low on the weapon side ahead of the facing, its point past r+7", () => {
    for (const id of STANCES) {
      // Walking north, the spurs lie south; a chevron whose point is out east is the charge.
      const far = worn(id, onBody(12, WALKING)).filter((mark) => {
        const tip = mark.points[1];
        return (
          mark.points.length === 3 &&
          tip !== undefined &&
          tip.x - FEET.x > R &&
          Math.hypot(tip.x - FEET.x, tip.y - FEET.y) > R + 7
        );
      });
      expect(far.length > 0, id).toBe(CHARGES.includes(id));
      if (far.length > 0) {
        // Facing east, turned 0.8 rad toward +y: east and down.
        const at = centreOf(far);
        expect(at.x, id).toBeGreaterThan(0);
        expect(at.y, id).toBeGreaterThan(0);
      }
    }
  });

  it("draw the gold hairline on the elites only", () => {
    for (const id of STANCES) {
      const gold = worn(id, onBody(12, WALKING)).some((mark) => mark.colour === ELITE_GOLD);
      expect(gold, id).toBe(ELITES.includes(id));
    }
  });

  it("stay under r+12 and inside their bounds, worn and ending", () => {
    for (const id of STANCES) {
      const art = bodyArt(id);
      const box = art.bounds(FEET.x, FEET.y, 28, R);
      for (const frame of [onBody(12), onBody(12, WALKING), onBody(10.05, WALKING)]) {
        const painted = worn(id, frame);
        expect(reach(painted), id).toBeLessThanOrEqual(R + STANCE_REACH);
        const spent = ending(id, { ...frame, endedBySwing: true }, 0.7);
        for (const p of points([...painted, ...spent])) {
          expect(p.x >= box.left && p.x <= box.right, id).toBe(true);
          expect(p.y >= box.top && p.y <= box.bottom, id).toBe(true);
        }
      }
    }
  });

  it("ring the band as it is taken, 150 ms from `startedAt`, never under reduced motion", () => {
    const ring = (frame: OnBodyFrame) =>
      worn("warrior.sprint", frame).filter((mark) => mark.name === "strokeCircle");
    expect(ring(onBody(10 + TAKEN_SECONDS / 2))).toHaveLength(1);
    expect(ring(onBody(10 + TAKEN_SECONDS))).toHaveLength(0);
    expect(ring(onBody(10.05, { reducedMotion: true }))).toHaveLength(0);
  });

  it("are spent, thrown along `facing` off a spark, only by a use or a swing; fade otherwise", () => {
    for (const id of STANCES) {
      const last = onBody(12, WALKING);
      const faded = ending(id, last, 0.5);
      expect(sparks(faded), id).toHaveLength(0);
      expect(faded.length, id).toBeGreaterThan(0);
      expect(ending(id, last, 1)).toHaveLength(0);
      for (const spent of [{ spentBy: "warrior.power-attack" }, { endedBySwing: true }]) {
        const thrown = ending(id, { ...last, ...spent }, 0.2);
        expect(sparks(thrown), id).toHaveLength(1);
        // Thrown east, the way it faces.
        expect(centreOf(spurs(thrown).filter((m) => m.colour !== SPARK)).x).toBeGreaterThan(
          centreOf(spurs(worn(id, last))).x,
        );
        expect(ending(id, { ...last, ...spent }, SPEND_SECONDS / FADE_SECONDS), id).toHaveLength(0);
      }
    }
  });

  it("under reduced motion, spend as one held spark and fade as a cut", () => {
    const last = onBody(12, { ...WALKING, reducedMotion: true });
    for (const t of [0, 0.5, 0.99]) {
      const spent = ending("warrior.enraging-charge", { ...last, endedBySwing: true }, t);
      expect(spent.length).toBeGreaterThan(0);
      expect(spent.every((mark) => mark.colour !== IRON)).toBe(true);
      expect(ending("warrior.enraging-charge", last, t)).toHaveLength(0);
    }
  });

  it("change with no amount: the same marks however long it has left", () => {
    for (const id of STANCES) {
      expect(worn(id, onBody(12, { ...WALKING, endsAt: 30 }))).toEqual(
        worn(id, onBody(12, WALKING)),
      );
    }
  });
});

describe("Bull's Charge's knockdown (#5485)", () => {
  const impact = signatureOf("warrior.bulls-charge")?.impact;
  const land = (knocked: boolean, marked = false) =>
    strike(0.3, {
      radius: R,
      caster: { x: 276, y: 286 },
      casterFeet: { x: 262, y: 300 },
      hits: [hit({ facing: { x: -1, y: 0 }, knocked, marked, damage: marked ? 0 : 20 })],
    });
  const painted = (knocked: boolean, marked = false): Mark[] =>
    marks((painter) => {
      impact?.paintGround(painter, land(knocked, marked));
      impact?.paintAir(painter, land(knocked, marked));
    });

  it("plays board A's fall at the foe on a hit with `knocked`, after its first beat", () => {
    expect(painted(true).length).toBeGreaterThan(0);
    expect(FALL_AT).toBeLessThan(0.3);
  });

  it("draws nothing for a hit that knocked nothing, or for its self-cast", () => {
    expect(painted(false)).toHaveLength(0);
    expect(painted(false, true)).toHaveLength(0);
  });
});
