import { describe, expect, it } from "vitest";
import {
  onBodyOf,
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
  onBody,
  statusOf,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import { STILL_FLASH } from "./fire-signatures.js";
import { OVER_HEAD } from "./steel-arrows.js";
import { FADE_SECONDS, OUT, SPEND_SECONDS, TAKEN_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD } from "./steel-vocab.js";
import { BARK, BARK_LIT, CLOUD, SERPENT } from "./steel-wild.js";

const STANCES = [
  "ranger.natural-stride",
  "ranger.dryders-defenses",
  "ranger.melandrus-resilience",
  "ranger.serpents-quickness",
  "ranger.storms-embrace",
] as const;
const RUNNERS: readonly string[] = ["ranger.natural-stride", "ranger.storms-embrace"];

/** test-support's body: feet at 200, 300, radius 14, 14 tall. */
const FEET = { x: 200, y: 300 };
const FACINGS: readonly Point[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];
/** Worn 2 s in, past the take. */
const WORN = 12;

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

function snapArt(): ImpactArt {
  const art = signatureOf("ranger.serpents-quickness")?.impact;
  if (art === undefined) {
    throw new Error("Serpent's Quickness has an impact");
  }
  return art;
}

function snapped(frame: ImpactFrame): Mark[] {
  const art = snapArt();
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** The lit thorns: three points each. */
function thorns(painted: readonly Mark[]): Mark[] {
  return painted.filter(
    (mark) => mark.name === "fillPoints" && mark.colour === BARK_LIT && mark.points.length === 3,
  );
}

function strokes(painted: readonly Mark[], colour: number): Mark[] {
  return painted.filter((mark) => mark.name === "strokePoints" && mark.colour === colour);
}

function gold(painted: readonly Mark[]): Mark[] {
  return painted.filter((mark) => mark.name === "fillCircle" && mark.colour === ELITE_GOLD);
}

function middleOf(points: readonly Point[]): Point {
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

/** The angle from the feet to `p`, against `want`, wrapped to (-π, π]. */
function offFrom(p: Point, want: number, feet: Point = FEET): number {
  const a = Math.atan2(p.y - feet.y, p.x - feet.x) - want;
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function reach(points: readonly Point[], feet: Point = FEET): number {
  return Math.max(...points.map((p) => Math.hypot(p.x - feet.x, p.y - feet.y)));
}

/** The runner: the one bark stroke reaching behind the feet. */
function runner(painted: readonly Mark[], way: Point): Mark[] {
  const back = Math.atan2(way.y, way.x) + Math.PI;
  return strokes(painted, BARK).filter(
    (mark) => Math.abs(offFrom(middleOf(mark.points), back)) < 1,
  );
}

const sap = (id: string) => hit({ at: FEET, tall: 14, removedIds: [id] });

describe("the Ranger's wild stances (#5557)", () => {
  it("are onBody with an end, Serpent's Quickness alone with an impact that takes removal hits", () => {
    for (const id of STANCES) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      expect(signature?.projectile, id).toBeUndefined();
      expect(signature?.impact !== undefined, id).toBe(id === "ranger.serpents-quickness");
      const status = statusOf(id);
      expect(status).toBe(id.slice("ranger.".length));
      expect(onBodyOf(status)).toEqual({ skillId: id, art: signature?.onBody });
    }
    expect(snapArt().removalHits).toBe(true);
  });

  it("hedge three thorns, or five on a doubled arc, centred on `facing`, up-screen too", () => {
    for (const facing of FACINGS) {
      const want = Math.atan2(facing.y, facing.x);
      const frame = onBody(WORN, { facing });
      for (const [id, count, arcs] of [
        ["ranger.natural-stride", 3, 1],
        ["ranger.dryders-defenses", 5, 2],
      ] as const) {
        const painted = worn(id, frame);
        const spikes = thorns(painted);
        expect(spikes, id).toHaveLength(count);
        const middle = middleOf(spikes.flatMap((mark) => mark.points));
        expect(Math.abs(offFrom(middle, want)), `${id} ${JSON.stringify(facing)}`).toBeLessThan(
          1e-6,
        );
        const front = strokes(painted, BARK).filter(
          (mark) => Math.abs(offFrom(middleOf(mark.points), want)) < 1e-6,
        );
        expect(front, id).toHaveLength(arcs);
      }
    }
    // Facing up, no slide: the hedge stays straight over the feet.
    const up = thorns(worn("ranger.natural-stride", onBody(WORN, { facing: { x: 0, y: -1 } })));
    expect(middleOf(up.flatMap((mark) => mark.points)).x).toBeCloseTo(FEET.x, 6);
  });

  it("lay the serpent along the band at `facing` turned -1.3 rad, the cloud behind, the roots down-screen", () => {
    for (const facing of FACINGS) {
      const want = Math.atan2(facing.y, facing.x);
      const frame = onBody(WORN, { facing });
      const snake = strokes(worn("ranger.serpents-quickness", frame), SERPENT);
      expect(snake).toHaveLength(1);
      const along = snake.flatMap((mark) => mark.points);
      expect(Math.abs(offFrom(middleOf(along), want - 1.3))).toBeLessThan(0.25);
      const cloud = strokes(worn("ranger.storms-embrace", frame), CLOUD);
      expect(cloud).toHaveLength(1);
      expect(
        Math.abs(offFrom(middleOf(cloud.flatMap((m) => m.points)), want + Math.PI)),
      ).toBeLessThan(1e-6);
      const roots = worn("ranger.melandrus-resilience", frame);
      expect(roots).toEqual(worn("ranger.melandrus-resilience", onBody(WORN)));
      expect(strokes(roots, BARK)).toHaveLength(3);
      for (const p of roots.flatMap((mark) => mark.points)) {
        expect(p.y).toBeGreaterThan(FEET.y + 10);
      }
    }
  });

  it("trail the runner moving and coil it standing, on Natural Stride and Storm's Embrace only", () => {
    // A body tall enough that the bar line never flattens the trail running down-screen.
    const tall = 30;
    const coiled = 14 + OUT + 3.5;
    for (const facing of FACINGS) {
      for (const id of STANCES) {
        const standing = worn(id, onBody(WORN, { facing, tall }));
        const moving = worn(id, onBody(WORN, { facing, tall, moving: facing }));
        if (!RUNNERS.includes(id)) {
          expect(moving, id).toEqual(standing);
          continue;
        }
        const still = runner(standing, facing);
        const going = runner(moving, facing);
        expect(still, id).toHaveLength(1);
        expect(going, id).toHaveLength(1);
        expect(reach(still.flatMap((mark) => mark.points)), id).toBeLessThan(coiled);
        expect(reach(going.flatMap((mark) => mark.points)), id).toBeGreaterThan(coiled);
      }
    }
    // Moving sideways, the runner trails behind the way it goes, not behind `facing`.
    const sideways = worn("ranger.natural-stride", onBody(WORN, { moving: { x: 0, y: 1 } }));
    expect(runner(sideways, { x: 0, y: 1 })).toHaveLength(1);
  });

  it("gild Melandru's roots and the serpent's eye, and nothing else", () => {
    const want: Record<string, number> = {
      "ranger.melandrus-resilience": 3,
      "ranger.serpents-quickness": 1,
    };
    for (const id of STANCES) {
      expect(gold(worn(id, onBody(WORN))), id).toHaveLength(want[id] ?? 0);
    }
  });

  it("wither Natural Stride on `spentBy`, and fade it on `endedBySwing` or on nothing", () => {
    const id = "ranger.natural-stride";
    const frame = onBody(WORN);
    const mark = worn(id, frame);
    const withered = ending(id, { ...frame, spentBy: "necromancer.faintheartedness" }, 0.4);
    // The whole mark dropped below where it was worn, and two flecks ahead of it.
    expect(strokes(withered, BARK)).toHaveLength(strokes(mark, BARK).length + 2);
    expect(thorns(withered)).toHaveLength(3);
    const wornTop = Math.min(...thorns(mark).flatMap((m) => m.points.map((p) => p.y)));
    const witherTop = Math.min(...thorns(withered).flatMap((m) => m.points.map((p) => p.y)));
    expect(witherTop).toBeGreaterThan(wornTop + 1);
    // Over within 250 ms of the 300 ms end.
    const k = SPEND_SECONDS / FADE_SECONDS;
    expect(ending(id, { ...frame, spentBy: "ranger.troll-unguent" }, k + 0.01)).toEqual([]);
    for (const end of [{}, { endedBySwing: true }]) {
      const fade = ending(id, { ...frame, ...end }, 0.25);
      expect(fade.map((m) => ({ ...m, alpha: 1 }))).toEqual(mark.map((m) => ({ ...m, alpha: 1 })));
      expect(fade.every((m) => Math.abs(m.alpha - 0.75) < 1e-9)).toBe(true);
    }
  });

  it("fade the other four whatever ended them", () => {
    for (const id of STANCES.filter((s) => s !== "ranger.natural-stride")) {
      const frame = onBody(WORN);
      const mark = worn(id, frame).map((m) => ({ ...m, alpha: 1 }));
      for (const end of [{ spentBy: "ranger.troll-unguent" }, { endedBySwing: true }, {}]) {
        const fade = ending(id, { ...frame, ...end }, 0.5);
        expect(
          fade.map((m) => ({ ...m, alpha: 1 })),
          id,
        ).toEqual(mark);
        expect(
          fade.every((m) => Math.abs(m.alpha - 0.5) < 1e-9),
          id,
        ).toBe(true);
      }
    }
  });

  it("snap the serpent in two at the hit that lost it, and nothing for the cast, the dead or another removal", () => {
    const at = (age: number, hits = [sap("serpents-quickness")]) => strike(age, { hits });
    const early = snapped(at(0.02));
    const late = snapped(at(0.2));
    for (const painted of [early, late]) {
      expect(strokes(painted, SERPENT)).toHaveLength(2);
      expect(
        painted.filter(
          (m) => m.name === "fillPoints" && m.colour === BARK_LIT && m.points.length === 8,
        ),
      ).toHaveLength(1);
    }
    const gap = (painted: Mark[]) => {
      const [a, b] = strokes(painted, SERPENT);
      const tail = a?.points[a.points.length - 1];
      const head = b?.points[0];
      if (tail === undefined || head === undefined) {
        throw new Error("two halves");
      }
      return Math.hypot(head.x - tail.x, head.y - tail.y);
    };
    expect(gap(late)).toBeGreaterThan(gap(early) + 2);
    expect(snapped(at(0.26))).toEqual([]);
    expect(snapped(at(0.05, [hit({ at: FEET, tall: 14 })]))).toEqual([]);
    expect(
      snapped(
        at(0.05, [hit({ at: FEET, tall: 14, removedIds: ["serpents-quickness"], dead: true })]),
      ),
    ).toEqual([]);
    expect(snapped(at(0.05, [sap("natural-stride")]))).toEqual([]);
  });

  it("take with board F's ring, replay it when a renew moves `startedAt`, and cut it under reduced motion", () => {
    const ring = (id: string, at: Partial<OnBodyFrame>, clock = 10 + TAKEN_SECONDS / 2) =>
      marks((painter) => bodyArt(id).paintOver(painter, onBody(clock, at))).filter(
        (mark) => mark.name === "strokeCircle",
      );
    const board = ring("ranger.escape", {});
    expect(board).toHaveLength(1);
    for (const id of STANCES) {
      expect(ring(id, {}), id).toEqual(board);
      expect(ring(id, { reducedMotion: true }), id).toEqual([]);
      expect(ring(id, {}, WORN), id).toEqual([]);
      expect(ring(id, { startedAt: WORN - TAKEN_SECONDS / 2 }, WORN), id).toEqual(board);
    }
  });

  it("keep every mark, the wither and the snap inside their bounds and under the bar line, small or tall", () => {
    for (const body of [
      { radius: 10, tall: 10 },
      { radius: 24, tall: 40 },
    ]) {
      const top = FEET.y - body.tall - OVER_HEAD;
      const within = (
        points: readonly Point[],
        box: ReturnType<ImpactArt["bounds"]>,
        where: string,
      ) => {
        for (const p of points) {
          expect(p.y, where).toBeGreaterThanOrEqual(top - 1e-9);
          expect(p.x, where).toBeGreaterThanOrEqual(box.left);
          expect(p.x, where).toBeLessThanOrEqual(box.right);
          expect(p.y, where).toBeLessThanOrEqual(box.bottom);
        }
      };
      for (const id of STANCES) {
        const box = bodyArt(id).bounds(FEET.x, FEET.y, body.tall, body.radius);
        for (const facing of FACINGS) {
          for (const moving of [undefined, ...FACINGS]) {
            const frame = onBody(10.05, {
              ...body,
              facing,
              moving,
              spentBy: "ranger.troll-unguent",
            });
            const painted = [
              ...worn(id, frame),
              ...[0, 0.3, 0.6, 0.83].flatMap((t) => ending(id, frame, t)),
              ...ending(id, { ...frame, reducedMotion: true }, 0.5),
            ];
            expect(painted.length).toBeGreaterThan(0);
            within(
              painted.flatMap((mark) => mark.points),
              box,
              `${id} ${JSON.stringify(body)} ${JSON.stringify(facing)} ${JSON.stringify(moving)}`,
            );
          }
        }
      }
      const art = snapArt();
      const box = art.bounds(FEET.x, FEET.y, 14);
      for (const facing of FACINGS) {
        for (const age of [0, 0.1, 0.2]) {
          for (const reducedMotion of age < STILL_FLASH ? [false, true] : [false]) {
            const hits = [
              hit({ at: FEET, tall: body.tall, facing, removedIds: ["serpents-quickness"] }),
            ];
            const painted = snapped(strike(age, { hits, reducedMotion }));
            expect(painted.length).toBeGreaterThan(0);
            within(
              painted.flatMap((mark) => mark.points),
              box,
              `snap ${JSON.stringify(facing)} ${String(age)}`,
            );
          }
        }
      }
    }
  });

  it("hold the wither halfway down and the snap's halves apart under reduced motion, and skip the fade", () => {
    const id = "ranger.natural-stride";
    const frame = onBody(WORN, { reducedMotion: true, spentBy: "ranger.troll-unguent" });
    const first = ending(id, frame, 0.05);
    expect(first.length).toBeGreaterThan(0);
    expect(ending(id, frame, 0.95)).toEqual(first);
    for (const other of STANCES) {
      expect(ending(other, onBody(WORN, { reducedMotion: true }), 0.5), other).toEqual([]);
    }
    const hits = [sap("serpents-quickness")];
    const still = snapped(strike(0.01, { hits, reducedMotion: true }));
    expect(strokes(still, SERPENT)).toHaveLength(2);
    expect(snapped(strike(0.1, { hits, reducedMotion: true }))).toEqual(still);
  });

  it("keep the runner's two states under reduced motion", () => {
    const moving = { x: 0, y: -1 };
    const go = worn(
      "ranger.storms-embrace",
      onBody(WORN, { reducedMotion: true, facing: moving, moving }),
    );
    const stand = worn(
      "ranger.storms-embrace",
      onBody(WORN, { reducedMotion: true, facing: moving }),
    );
    expect(go).not.toEqual(stand);
    expect(runner(go, moving)).toHaveLength(1);
  });
});
