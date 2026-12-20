import { describe, expect, it } from "vitest";
import {
  onBodyOf,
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
  nearCaster,
  marks,
  onBody,
  statusOf,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import { STILL_FLASH } from "./fire-signatures.js";
import { ENCHANT_RING_OFFSET } from "./body-rings.js";
import { OVER_HEAD } from "./steel-arrows.js";
import { FADE_SECONDS, OUT, SPEND_SECONDS, TAKEN_SECONDS } from "./steel-stances.js";
import { CASTER_TALL, ELITE_GOLD, ENERGY, STEEL, STEEL_EDGE } from "./steel-vocab.js";
import { BARK, BARK_LIT, BONE, CLAY, CLOUD, runnerOf, SALVE, SERPENT } from "./steel-wild.js";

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

const FEEDS = ["ranger.storm-chaser", "ranger.scavengers-focus"] as const;
const CASTS = ["ranger.troll-unguent", "ranger.archers-signet"] as const;
const OFF_BAND = [...FEEDS, ...CASTS] as const;

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has an impact`);
  }
  return art;
}

function castOf(id: string): CastArt {
  const art = signatureOf(id)?.cast;
  if (art === undefined) {
    throw new Error(`${id} has a cast`);
  }
  return art;
}

function fed(id: string, frame: ImpactFrame): Mark[] {
  const art = impactOf(id);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** A feed's own message: no hit, Energy to the Ranger, played at its feet. */
function feeding(age: number, at: Partial<ImpactFrame> = {}): ImpactFrame {
  const feet = { x: 200, y: 281 };
  return strike(age, { at: feet, radius: 14, hits: [], energy: true, ...at });
}

function holding(id: string, beat: CastFrame["beat"], reducedMotion = false): Mark[] {
  const art = castOf(id);
  const frame: CastFrame = {
    hand: { x: 200, y: 260 },
    feet: { x: 200, y: 281 },
    facing: { x: 1, y: 0 },
    beat,
    corpses: [],
    clock: 0,
    reducedMotion,
    seed: 1,
  };
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** The fork: the stroke edged Energy blue. */
function forks(painted: readonly Mark[]): Mark[] {
  return strokes(painted, ENERGY);
}

function beads(painted: readonly Mark[]): Mark[] {
  return painted.filter((mark) => mark.name === "fillCircle" && mark.colour === ENERGY);
}

describe("the Ranger's wild, off the band (#5558)", () => {
  it("are onBody with an end; the feeds add an Energy-only impact, the casts a cast", () => {
    const statuses: Record<string, string> = {
      "ranger.storm-chaser": "storm-chaser",
      "ranger.troll-unguent": "regeneration",
      "ranger.scavengers-focus": "scavengers-focus",
      "ranger.archers-signet": "archers-signet",
    };
    for (const id of OFF_BAND) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.projectile, id).toBeUndefined();
      const feeds = (FEEDS as readonly string[]).includes(id);
      expect(signature?.impact?.energyOnly, id).toBe(feeds ? true : undefined);
      expect(signature?.cast !== undefined, id).toBe(!feeds);
      expect(statusOf(id)).toBe(statuses[id]);
      expect(onBodyOf(statuses[id] ?? "")).toEqual({ skillId: id, art: signature?.onBody });
    }
  });

  it("tip Storm Chaser's runner with the fork in both states, never past the tip", () => {
    const tall = 30;
    for (const facing of FACINGS) {
      for (const moving of [undefined, facing]) {
        const painted = worn("ranger.storm-chaser", onBody(WORN, { facing, tall, moving }));
        const fork = forks(painted);
        expect(fork).toHaveLength(1);
        const run = runner(painted, moving ?? facing);
        expect(run).toHaveLength(1);
        const runPoints = run.flatMap((mark) => mark.points);
        const forkPoints = fork.flatMap((mark) => mark.points);
        const root = forkPoints[0] ?? FEET;
        const { tip } = runnerOf(FEET, 14, moving ?? facing, moving !== undefined);
        expect(Math.hypot(root.x - tip.x, root.y - tip.y)).toBeLessThan(1e-9);
        expect(
          Math.min(...runPoints.map((p) => Math.hypot(p.x - root.x, p.y - root.y))),
        ).toBeLessThan(0.6);
        expect(reach(forkPoints)).toBeLessThanOrEqual(reach([root]) + 1e-9);
      }
    }
    expect(forks(worn("ranger.storms-embrace", onBody(WORN)))).toEqual([]);
  });

  it("dab the salve on the brass ring at the bow-hand side", () => {
    for (const facing of FACINGS) {
      const dabs = worn("ranger.troll-unguent", onBody(WORN, { facing, tall: 30 })).filter(
        (mark) => mark.name === "fillCircle" && mark.colour === SALVE,
      );
      expect(dabs).toHaveLength(3);
      const middle = dabs[1]?.points ?? [];
      expect(reach([middleOf(middle)])).toBeCloseTo(14 + ENCHANT_RING_OFFSET, 6);
      expect(offFrom(middleOf(middle), Math.atan2(facing.y, facing.x) + 0.9)).toBeCloseTo(0, 6);
    }
  });

  it("keep the beak and the seal inside the body, apart, and off the rim's top at every facing", () => {
    for (const facing of FACINGS) {
      const frame = onBody(WORN, { facing });
      const beak = worn("ranger.scavengers-focus", frame).filter(
        (mark) => mark.name === "fillPoints",
      );
      const seal = worn("ranger.archers-signet", frame).filter(
        (mark) => mark.name === "fillCircle" && mark.colour === ELITE_GOLD,
      );
      expect(beak.length).toBeGreaterThan(0);
      expect(beak.some((mark) => mark.colour === BONE)).toBe(true);
      expect(seal).toHaveLength(1);
      const beakPoints = beak.flatMap((mark) => mark.points);
      const sealAt = middleOf(seal[0]?.points ?? []);
      const sealRadius = Math.abs((seal[0]?.points[0]?.x ?? 0) - sealAt.x);
      for (const p of beakPoints) {
        expect(Math.hypot(p.x - FEET.x, p.y - FEET.y)).toBeLessThanOrEqual(14 - 0.2);
        expect(Math.hypot(p.x - FEET.x, p.y - FEET.y)).toBeGreaterThanOrEqual(14 - 4.5 - 0.5);
        expect(Math.hypot(p.x - sealAt.x, p.y - sealAt.y)).toBeGreaterThan(sealRadius);
      }
      expect(Math.hypot(sealAt.x - FEET.x, sealAt.y - FEET.y)).toBeCloseTo(14 - 2.5, 6);
      expect(Math.abs(offFrom(sealAt, -Math.PI / 2))).toBeGreaterThanOrEqual(0.72 - 1e-9);
      expect(Math.abs(offFrom(middleOf(beakPoints), -Math.PI / 2))).toBeGreaterThan(0.5);
    }
  });

  it("take the beak on board C's set, cut under reduced motion; the casts and the stance take as their own", () => {
    const rings = (id: string, at: Partial<OnBodyFrame> = {}) =>
      marks((painter) => bodyArt(id).paintOver(painter, onBody(10 + TAKEN_SECONDS / 2, at))).filter(
        (mark) => mark.name === "strokeCircle",
      );
    const set = rings("warrior.dolyak-signet");
    expect(set.length).toBeGreaterThan(0);
    expect(rings("ranger.scavengers-focus")).toEqual(set);
    expect(rings("ranger.scavengers-focus", { reducedMotion: true })).toEqual([]);
    expect(rings("ranger.storm-chaser")).toEqual(rings("ranger.escape"));
    expect(rings("ranger.troll-unguent")).toEqual([]);
    expect(rings("ranger.archers-signet")).toEqual([]);
  });

  it("feed only when the message gave Energy and the Ranger was seen", () => {
    for (const id of FEEDS) {
      expect(fed(id, feeding(0.1)).length, id).toBeGreaterThan(0);
      expect(beads(fed(id, feeding(0.1))).length, id).toBe(id === "ranger.storm-chaser" ? 1 : 2);
      expect(fed(id, feeding(0.1, { energy: false, hits: [hit({ at: FEET })] })), id).toEqual([]);
      expect(fed(id, feeding(0.1, { shoutedFrom: undefined })), id).toEqual([]);
      expect(fed(id, feeding(0.26)), id).toEqual([]);
      expect(fed(id, feeding(0, { reducedMotion: true })).length, id).toBeGreaterThan(0);
    }
  });

  it("strike the catch at the coiled tip, its bead rising into the band", () => {
    const facing = { x: 1, y: 0 };
    const tip = (age: number) => {
      const painted = fed("ranger.storm-chaser", feeding(age));
      const star = painted.filter(
        (mark) => mark.name === "fillPoints" && mark.colour === STEEL_EDGE,
      );
      expect(star).toHaveLength(1);
      return {
        star: middleOf(star[0]?.points ?? []),
        bead: middleOf(beads(painted)[0]?.points ?? []),
      };
    };
    const feet = { x: 200, y: 281 };
    const early = tip(0.01);
    const late = tip(0.24);
    expect(offFrom(early.star, Math.PI, feet)).toBeCloseTo(0, 1);
    const coiled = worn("ranger.storm-chaser", onBody(WORN, { at: feet, facing }));
    const fork = forks(coiled)[0]?.points[0] ?? feet;
    expect(Math.hypot(early.star.x - fork.x, early.star.y - fork.y)).toBeLessThan(0.5);
    expect(reach([late.bead], feet)).toBeLessThan(reach([early.bead], feet));
  });

  it("peck from in front along the beak, the nearer bead the brighter, both drawn in", () => {
    const at = (age: number) =>
      beads(fed("ranger.scavengers-focus", feeding(age))).map((mark) => ({
        alpha: mark.alpha,
        at: middleOf(mark.points),
      }));
    const feet = { x: 200, y: 281 };
    const early = at(0.01);
    const late = at(0.24);
    expect(early[0]?.alpha ?? 0).toBeGreaterThan(early[1]?.alpha ?? 1);
    expect(reach([early[0]?.at ?? feet], feet)).toBeLessThan(reach([early[1]?.at ?? feet], feet));
    for (const index of [0, 1]) {
      expect(reach([late[index]?.at ?? feet], feet)).toBeLessThan(
        reach([early[index]?.at ?? feet], feet),
      );
    }
  });

  it("hold the feeds inside casterBounds and under the Ranger's bar line, every facing", () => {
    for (const id of FEEDS) {
      for (const facing of FACINGS) {
        for (const age of [0, 0.1, 0.24]) {
          for (const radius of [10, 14]) {
            const frame = feeding(age, {
              shoutedFrom: { at: { x: 200, y: 281 }, facing, radius },
            });
            const { near, outside } = nearCaster(impactOf(id), frame, 80);
            expect(near, id).toBeGreaterThan(0);
            expect(outside, id).toEqual([]);
            const box = impactOf(id).bounds(frame.at.x, frame.at.y, radius);
            const top = frame.at.y - CASTER_TALL - OVER_HEAD;
            for (const p of fed(id, frame).flatMap((mark) => mark.points)) {
              expect(p.y, id).toBeGreaterThanOrEqual(top - 1e-9);
              expect(p.x).toBeGreaterThanOrEqual(box.left);
              expect(p.x).toBeLessThanOrEqual(box.right);
              expect(p.y).toBeGreaterThanOrEqual(box.top);
              expect(p.y).toBeLessThanOrEqual(box.bottom);
            }
          }
        }
      }
    }
  });

  it("hold the pot and the seal in the hand, filling with the bar; nothing at the feet, nothing when stopped, a 0.15 s fade released", () => {
    const pot = (progress: number) =>
      holding("ranger.troll-unguent", {
        phase: "casting",
        skillId: "ranger.troll-unguent",
        progress,
        seconds: 3,
      });
    const level = (painted: readonly Mark[]) =>
      Math.min(
        ...painted
          .filter((mark) => mark.name === "fillPoints" && mark.colour === SALVE)
          .flatMap((mark) => mark.points.map((p) => p.y)),
      );
    expect(pot(0.5).filter((mark) => mark.colour === CLAY).length).toBeGreaterThan(0);
    expect(level(pot(0.9))).toBeLessThan(level(pot(0.1)));
    const rim = (progress: number) =>
      strokes(
        holding("ranger.archers-signet", {
          phase: "casting",
          skillId: "ranger.archers-signet",
          progress,
          seconds: 1,
        }),
        ELITE_GOLD,
      ).flatMap((mark) => mark.points);
    const sweep = (points: readonly Point[]) =>
      points.length < 2
        ? 0
        : Math.hypot(
            (points[0]?.x ?? 0) - (points[points.length - 1]?.x ?? 0),
            (points[0]?.y ?? 0) - (points[points.length - 1]?.y ?? 0),
          );
    expect(sweep(rim(0.4))).toBeGreaterThan(sweep(rim(0.1)));
    for (const id of CASTS) {
      const art = castOf(id);
      const casting = { phase: "casting", skillId: id, progress: 0.5, seconds: 1 } as const;
      const frame: CastFrame = {
        hand: { x: 200, y: 260 },
        feet: { x: 200, y: 281 },
        facing: { x: 1, y: 0 },
        beat: casting,
        corpses: [],
        clock: 0,
        reducedMotion: false,
        seed: 1,
      };
      expect(
        marks((painter) => art.paintGround(painter, frame)),
        id,
      ).toEqual([]);
      const painted = holding(id, casting);
      expect(painted.length, id).toBeGreaterThan(0);
      for (const p of painted.flatMap((mark) => mark.points)) {
        expect(Math.hypot(p.x - 200, p.y - 260), id).toBeLessThan(4);
      }
      expect(holding(id, { phase: "stopped", skillId: id, since: 0, progress: 0.5 }), id).toEqual(
        [],
      );
      const fading = holding(id, { phase: "released", skillId: id, since: 0.075 });
      expect(fading.length, id).toBeGreaterThan(0);
      expect(Math.max(...fading.map((mark) => mark.alpha)), id).toBeLessThan(0.6);
      expect(holding(id, { phase: "released", skillId: id, since: 0.15 }), id).toEqual([]);
      expect(holding(id, { phase: "released", skillId: id, since: 0.05 }, true), id).toEqual([]);
    }
    const bowed = holding("ranger.archers-signet", {
      phase: "released",
      skillId: "ranger.archers-signet",
      since: 0.01,
    });
    expect(strokes(bowed, STEEL).length).toBeGreaterThan(0);
    const closing = holding("ranger.archers-signet", {
      phase: "casting",
      skillId: "ranger.archers-signet",
      progress: 0.5,
      seconds: 1,
    });
    expect(strokes(closing, STEEL)).toEqual([]);
  });

  it("end all four on the plain fade, cut under reduced motion", () => {
    for (const id of OFF_BAND) {
      const frame = onBody(WORN, { spentBy: "ranger.troll-unguent" });
      const whole = worn(id, frame).filter((mark) => mark.name !== "strokeCircle");
      const half = ending(id, frame, 0.5);
      expect(half.length, id).toBe(whole.length);
      expect(Math.max(...half.map((mark) => mark.alpha)), id).toBeLessThanOrEqual(0.5 + 1e-9);
      expect(ending(id, { ...frame, reducedMotion: true }, 0.5), id).toEqual([]);
      expect(bodyArt(id).end?.seconds, id).toBe(FADE_SECONDS);
    }
  });

  it("keep every token, fork and salve inside its bounds and under the bar line, small or tall", () => {
    for (const body of [
      { radius: 10, tall: 10 },
      { radius: 14, tall: 14 },
      { radius: 24, tall: 40 },
    ]) {
      const top = FEET.y - body.tall - OVER_HEAD;
      for (const id of OFF_BAND) {
        const box = bodyArt(id).bounds(FEET.x, FEET.y, body.tall, body.radius);
        for (const facing of FACINGS) {
          for (const moving of [undefined, ...FACINGS]) {
            const frame = onBody(10.05, { ...body, facing, moving });
            for (const p of [...worn(id, frame), ...ending(id, frame, 0.3)].flatMap(
              (mark) => mark.points,
            )) {
              expect(p.y, id).toBeGreaterThanOrEqual(top - 1e-9);
              expect(p.x, id).toBeGreaterThanOrEqual(box.left);
              expect(p.x, id).toBeLessThanOrEqual(box.right);
              expect(p.y, id).toBeGreaterThanOrEqual(box.top);
              expect(p.y, id).toBeLessThanOrEqual(box.bottom);
            }
          }
        }
      }
    }
  });

  it("hold the casts whole under reduced motion and the feeds' beads midway", () => {
    const pot = holding(
      "ranger.troll-unguent",
      { phase: "casting", skillId: "ranger.troll-unguent", progress: 0.1, seconds: 3 },
      true,
    );
    const full = holding("ranger.troll-unguent", {
      phase: "casting",
      skillId: "ranger.troll-unguent",
      progress: 1,
      seconds: 3,
    });
    expect(pot).toEqual(full);
    for (const id of FEEDS) {
      const still = fed(id, feeding(0, { reducedMotion: true }));
      expect(fed(id, feeding(STILL_FLASH / 2, { reducedMotion: true })), id).toEqual(still);
      expect(still, id).toEqual(fed(id, feeding(0.125)));
    }
  });
});
