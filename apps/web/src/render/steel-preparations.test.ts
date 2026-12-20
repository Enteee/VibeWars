import { describe, expect, it } from "vitest";
import {
  onBodyOf,
  signatureOf,
  type CastArt,
  type CastFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import { FLETCH } from "./steel-arrows.js";
import { FLETCH_DARK, SHAFT_LIT, TOKEN_WAY, slotOf } from "./steel-preparations.js";
import { ELITE_GOLD, IRON, IRON_DARK, STEEL, STEEL_EDGE, chestAt } from "./steel-vocab.js";
import { bodyArt, marks, onBody, statusOf, type Mark } from "./signatures/test-support.js";

/** Ranger board E, slice 1E1 (#5516): the four preparations with no land. */
const SEEKING = "ranger.seeking-arrows";
const WIND = "ranger.read-the-wind";
const RAPID = "ranger.rapid-fire";
const TRAPPER = "ranger.trappers-focus";
const FOUR = [SEEKING, WIND, RAPID, TRAPPER] as const;

const FACINGS: readonly Point[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

function castOf(id: string): CastArt {
  const art = signatureOf(id)?.cast;
  if (art === undefined) {
    throw new Error(`${id} has no cast`);
  }
  return art;
}

function casting(id: string, progress: number, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 100, y: 100 },
    feet: { x: 100, y: 120 },
    beat: { phase: "casting", skillId: id, progress, seconds: 2 },
    corpses: [],
    clock: 3,
    reducedMotion: false,
    seed: 1,
    ...at,
  };
}

function takeGround(id: string, frame: CastFrame): Mark[] {
  return marks((painter) => {
    castOf(id).paintGround(painter, frame);
  });
}

function take(id: string, frame: CastFrame): Mark[] {
  return marks((painter) => {
    castOf(id).paintAir(painter, frame);
  });
}

function over(id: string, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    bodyArt(id).paintOver(painter, frame);
  });
}

function under(id: string, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    bodyArt(id).paintUnder(painter, frame);
  });
}

function snapped(id: string, frame: OnBodyFrame, t: number): Mark[] {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end`);
  }
  return marks((painter) => {
    end.paint(painter, frame, t);
  });
}

const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);

const pointsOf = (painted: readonly Mark[]): Point[] => painted.flatMap((mark) => mark.points);

function centreOf(painted: readonly Mark[]): Point {
  const points = pointsOf(painted);
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}

/** The shafts: the iron strokes under the lit tops, one per arrow. */
const shafts = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.name === "strokePoints" && mark.colour === SHAFT_LIT);

/** The way a shaft runs, nock to tip. */
function wayOf(mark: Mark): Point {
  const [from, to] = mark.points;
  if (from === undefined || to === undefined) {
    throw new Error("a shaft of fewer than two points");
  }
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
}

describe("the steel preparations (#5516)", () => {
  it.each(FOUR)("%s has a cast and a worn token, and no flight and no land", (id) => {
    expect(Object.keys(signatureOf(id) ?? {}).sort()).toEqual(["cast", "onBody"]);
  });

  it.each(FOUR)("%s's status reaches its token", (id) => {
    expect(onBodyOf(statusOf(id))).toEqual({ skillId: id, art: signatureOf(id)?.onBody });
  });

  it("names each status after its skill", () => {
    expect(FOUR.map(statusOf)).toEqual([
      "seeking-arrows",
      "read-the-wind",
      "rapid-fire",
      "trappers-focus",
    ]);
  });

  it("takes at the hand only, the plain spark until the last third and the head after", () => {
    for (const id of FOUR) {
      for (const progress of [0, 0.4, 0.9]) {
        expect(takeGround(id, casting(id, progress)), id).toEqual([]);
      }
      const early = take(id, casting(id, 0.5));
      // The plain spark: iron, steel and the fletch's green four-point heart, no token.
      expect(
        early.map((mark) => mark.colour).filter((c) => c !== ELITE_GOLD),
        id,
      ).toEqual([IRON, STEEL, FLETCH]);
      const late = take(id, casting(id, 0.9));
      expect(late.length, id).toBeGreaterThan(early.length);
      // The token sits in the heart, at the hand.
      const heart = late.slice(early.length - 1);
      const centre = centreOf(heart);
      expect(Math.hypot(centre.x - 100, centre.y - 100), id).toBeLessThan(4);
    }
  });

  it("lets the take go on a stop, and fades it after the release", () => {
    for (const id of FOUR) {
      expect(
        take(
          id,
          casting(id, 0, { beat: { phase: "stopped", skillId: id, since: 0, progress: 0.9 } }),
        ),
        id,
      ).toEqual([]);
      expect(
        take(id, casting(id, 0, { beat: { phase: "released", skillId: id, since: 0.2 } })),
        id,
      ).toEqual([]);
      expect(
        take(id, casting(id, 0, { beat: { phase: "released", skillId: id, since: 0.05 } })).length,
        id,
      ).toBeGreaterThan(3);
    }
  });

  it("rims Trapper's Focus' spark gold, and no other", () => {
    for (const id of FOUR) {
      const rim = take(id, casting(id, 0.3)).filter(
        (mark) => mark.colour === ELITE_GOLD && mark.name === "fillPoints",
      );
      expect(rim.length > 0, id).toBe(id === TRAPPER);
    }
  });

  it("holds the take lit at full size under reduced motion", () => {
    for (const id of FOUR) {
      const held = take(id, casting(id, 0.1, { reducedMotion: true }));
      expect(held, id).toEqual(take(id, casting(id, 1)));
    }
  });

  it("wears the token at the quiver slot, opposite the facing, the same way up in each", () => {
    for (const id of FOUR) {
      const ways: Point[] = [];
      for (const facing of FACINGS) {
        const frame = onBody(12, { facing });
        const painted = over(id, frame);
        const centre = centreOf(painted);
        const chest = chestAt(frame.at, frame.tall);
        const slot = {
          x: chest.x - facing.x * 0.55 * frame.radius,
          y: chest.y - facing.y * 0.55 * frame.radius - 6,
        };
        expect(slotOf(frame), id).toEqual(slot);
        expect(Math.hypot(centre.x - slot.x, centre.y - slot.y), id).toBeLessThan(3.5);
        // Behind: farther from the facing than the chest is.
        const ahead = (p: Point) => (p.x - chest.x) * facing.x + (p.y - chest.y) * facing.y;
        expect(ahead(centre), id).toBeLessThan(0);
        expect(under(id, frame), id).toEqual([]);
        const [shaft] = shafts(painted);
        if (shaft !== undefined) {
          ways.push(wayOf(shaft));
        }
      }
      for (const way of ways) {
        expect(way.x, id).toBeCloseTo(TOKEN_WAY.x, 5);
        expect(way.y, id).toBeCloseTo(TOKEN_WAY.y, 5);
      }
    }
  });

  it("keeps every token inside its bounds, whatever the facing", () => {
    for (const id of FOUR) {
      const art = bodyArt(id);
      for (const facing of FACINGS) {
        const frame = onBody(12, { facing });
        const box = art.bounds(frame.at.x, frame.at.y, frame.tall, frame.radius);
        for (const p of pointsOf(over(id, frame))) {
          expect(p.x, id).toBeGreaterThanOrEqual(box.left);
          expect(p.x, id).toBeLessThanOrEqual(box.right);
          expect(p.y, id).toBeGreaterThanOrEqual(box.top);
          expect(p.y, id).toBeLessThanOrEqual(box.bottom);
        }
      }
    }
  });

  it("bands Trapper's Focus' token gold, and no other", () => {
    for (const id of FOUR) {
      expect(coloured(over(id, onBody(12)), ELITE_GOLD).length > 0, id).toBe(id === TRAPPER);
    }
  });

  it("tells the four heads apart", () => {
    const eye = over(SEEKING, onBody(12));
    const wind = over(WIND, onBody(12));
    const pair = over(RAPID, onBody(12));
    const stake = over(TRAPPER, onBody(12));
    const plain = (painted: readonly Mark[]) =>
      painted.filter((mark) => mark.name === "fillPoints" && mark.colour === IRON).length;
    // The eye: a stroked ring, iron under edge, and no filled head.
    expect(eye.filter((mark) => mark.name === "strokeCircle").map((mark) => mark.colour)).toEqual([
      IRON,
      STEEL_EDGE,
    ]);
    expect(plain(eye)).toBe(0);
    // The wind: one plain head and two steel lines trailing off the shaft.
    expect(plain(wind)).toBe(1);
    expect(
      wind.filter((mark) => mark.name === "strokePoints" && mark.colour === STEEL),
    ).toHaveLength(2);
    // The pair: two shafts, two plain heads.
    expect(shafts(pair)).toHaveLength(2);
    expect(plain(pair)).toBe(2);
    expect(shafts(wind)).toHaveLength(1);
    expect(shafts(eye)).toHaveLength(1);
    // The stake: no arrow, no head, an iron peg with a green knot.
    expect(shafts(stake)).toHaveLength(0);
    expect(plain(stake)).toBe(0);
    expect(coloured(stake, IRON_DARK).length).toBeGreaterThan(0);
    expect(coloured(stake, FLETCH_DARK).some((mark) => mark.name === "fillCircle")).toBe(true);
  });

  it("snaps Seeking Arrows only, and only when an arrow failed", () => {
    for (const id of [WIND, RAPID, TRAPPER]) {
      expect(bodyArt(id).end, id).toBeUndefined();
    }
    const end = bodyArt(SEEKING).end;
    expect(end?.seconds).toBeCloseTo(0.3, 5);
    const ran = onBody(16);
    expect(snapped(SEEKING, ran, 0.3)).toEqual([]);
    for (const failed of [{ endedBySwing: true }, { spentBy: "ranger.savage-shot" }]) {
      const frame = onBody(16, failed);
      const halves = snapped(SEEKING, frame, 0.3);
      // Two shafts: the head's half, the eye on it, and the vanes' half.
      expect(shafts(halves)).toHaveLength(2);
      expect(halves.filter((mark) => mark.name === "strokeCircle").length).toBeGreaterThan(0);
      // Falling apart and fading as it goes.
      const [a, b] = shafts(snapped(SEEKING, frame, 0.9)).map(wayOf);
      const [a0, b0] = shafts(halves).map(wayOf);
      if (a === undefined || b === undefined || a0 === undefined || b0 === undefined) {
        throw new Error("two halves");
      }
      const apart = (u: Point, v: Point) => Math.acos(u.x * v.x + u.y * v.y);
      expect(apart(a, b)).toBeGreaterThan(apart(a0, b0));
      const lowest = (painted: readonly Mark[]) => Math.max(...pointsOf(painted).map((p) => p.y));
      expect(lowest(snapped(SEEKING, frame, 0.9))).toBeGreaterThan(lowest(halves));
      expect(Math.max(...snapped(SEEKING, frame, 0.9).map((mark) => mark.alpha))).toBeLessThan(
        Math.max(...halves.map((mark) => mark.alpha)),
      );
      // The snap stays inside the token's bounds.
      const box = bodyArt(SEEKING).bounds(frame.at.x, frame.at.y, frame.tall, frame.radius);
      for (const t of [0, 0.5, 1]) {
        for (const p of pointsOf(snapped(SEEKING, frame, t))) {
          expect(p.y).toBeLessThanOrEqual(box.bottom);
          expect(p.y).toBeGreaterThanOrEqual(box.top);
        }
      }
    }
  });

  it("holds the snap's halves apart under reduced motion, and the tokens are stills", () => {
    const frame = onBody(16, { endedBySwing: true, reducedMotion: true });
    const held = snapped(SEEKING, frame, 0);
    expect(shafts(held)).toHaveLength(2);
    expect(snapped(SEEKING, frame, 0.9)).toEqual(held);
    for (const id of FOUR) {
      expect(over(id, onBody(12, { reducedMotion: true })), id).toEqual(over(id, onBody(14)));
    }
  });
});
