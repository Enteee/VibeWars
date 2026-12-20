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
import { STILL_FLASH } from "./fire-signatures.js";
import { bodyArt, hit, marks, onBody, strike, type Mark } from "./signatures/test-support.js";
import { BRAND_FLAME, OVER_HEAD } from "./steel-arrows.js";
import { FADE_SECONDS, SPEND_SECONDS } from "./steel-stances.js";
import { CASTER_TALL, ELITE_GOLD, IRON, STEEL, STEEL_EDGE } from "./steel-vocab.js";
import { BONE } from "./steel-wild.js";
import { beadAngle, beadOf, EMBER, VENOM } from "./steel-venoms.js";

const POISON_ARROW = "ranger.poison-arrow";
const INCENDIARY = "ranger.incendiary-arrows";
const TIP_SIGNET = "ranger.poison-tip-signet";
const ANTIDOTE = "ranger.antidote-signet";
const FOUR = [POISON_ARROW, INCENDIARY, TIP_SIGNET, ANTIDOTE] as const;

/** test-support's body: feet at 200, 300, radius 14, 14 tall. */
const FEET = { x: 200, y: 300 };
const FACINGS: readonly Point[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];
/** The foe struck: feet at 300, 300, as test-support's hit. */
const FOE = { x: 300, y: 300 };
const BODIES = [
  { radius: 10, tall: 10 },
  { radius: 14, tall: 14 },
  { radius: 24, tall: 40 },
] as const;
/** The four ways a shot comes in: from left, above, right and below the foe. */
const FROMS: readonly Point[] = [
  { x: FOE.x - 120, y: FOE.y - 10 },
  { x: FOE.x, y: FOE.y - 160 },
  { x: FOE.x + 120, y: FOE.y - 10 },
  { x: FOE.x, y: FOE.y + 120 },
];

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function castOf(id: string): CastArt {
  const art = signatureOf(id)?.cast;
  if (art === undefined) {
    throw new Error(`${id} has no cast`);
  }
  return art;
}

function landed(id: string, frame: ImpactFrame): Mark[] {
  const art = impactOf(id);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

function worn(frame: OnBodyFrame): Mark[] {
  const art = bodyArt(TIP_SIGNET);
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ending(frame: OnBodyFrame, t: number): Mark[] {
  const end = bodyArt(TIP_SIGNET).end;
  if (end === undefined) {
    throw new Error("Poison Tip Signet has no end");
  }
  return marks((painter) => end.paint(painter, frame, t));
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

const casting = (id: string, progress: number): CastFrame["beat"] => ({
  phase: "casting",
  skillId: id,
  progress,
  seconds: 1,
});

function fills(painted: readonly Mark[], colour: number): Mark[] {
  return painted.filter((mark) => mark.name === "fillCircle" && mark.colour === colour);
}

function middleOf(points: readonly Point[]): Point {
  const sum = points.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / points.length, y: sum.y / points.length };
}

function radiusOf(mark: Mark | undefined): number {
  return Math.abs((mark?.points[1]?.x ?? 0) - (mark?.points[0]?.x ?? 0)) / 2;
}

/** The signed angle from `b` to `a`, wrapped to (-π, π]. */
function gap(a: number, b: number): number {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

/** Where 1G2 draws the beak's middle and the seal at `facing`. */
function beakAndSeal(facing: Point): { beak: Point; seal: Point } {
  const frame = onBody(12, { facing });
  const beak = marks((painter) => bodyArt("ranger.scavengers-focus").paintOver(painter, frame))
    .filter((mark) => mark.name === "fillPoints" && mark.colour === BONE)
    .flatMap((mark) => mark.points);
  const seal = marks((painter) =>
    bodyArt("ranger.archers-signet").paintOver(painter, frame),
  ).filter((mark) => mark.name === "fillCircle" && mark.colour === ELITE_GOLD);
  return { beak: middleOf(beak), seal: middleOf(seal[0]?.points ?? []) };
}

const angleAt = (p: Point): number => Math.atan2(p.y - FEET.y, p.x - FEET.x);

describe("the Ranger's venoms (#5567)", () => {
  it("hook the two arrows to a flight and a land, the signets to casts, and Antidote Signet to removal hits", () => {
    for (const id of [POISON_ARROW, INCENDIARY]) {
      const signature = signatureOf(id);
      expect(signature?.projectile, id).toBeDefined();
      expect(signature?.impact, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      expect(signature?.onBody, id).toBeUndefined();
    }
    const tip = signatureOf(TIP_SIGNET);
    expect(tip?.cast).toBeDefined();
    expect(tip?.onBody?.end).toBeDefined();
    expect(tip?.impact).toBeDefined();
    expect(onBodyOf("poison-tip-signet")?.skillId).toBe(TIP_SIGNET);
    const antidote = signatureOf(ANTIDOTE);
    expect(antidote?.cast).toBeDefined();
    expect(antidote?.onBody).toBeUndefined();
    expect(antidote?.impact?.removalHits).toBe(true);
    for (const id of FOUR) {
      expect(signatureOf(id)?.impact?.casterBounds === undefined, id).toBe(true);
      expect(signatureOf(id)?.impact?.hitBounds === undefined, id).toBe(true);
    }
  });

  it("burst venom with the gold ring on a poisoned hit, over board A's strike, and nothing more blocked or unpoisoned", () => {
    const burst = landed(POISON_ARROW, strike(0.2, { hits: [hit({ applied: ["poison"] })] }));
    expect(fills(burst, VENOM).length).toBeGreaterThanOrEqual(5);
    expect(
      burst.filter((mark) => mark.name === "strokeCircle" && mark.colour === ELITE_GOLD),
    ).toHaveLength(1);
    const plain = landed(POISON_ARROW, strike(0.2, { hits: [hit()] }));
    expect(plain.length).toBeGreaterThan(0);
    expect(plain.filter((mark) => mark.colour === VENOM)).toEqual([]);
    expect(plain.filter((mark) => mark.colour === ELITE_GOLD)).toEqual([]);
    const blocked = landed(
      POISON_ARROW,
      strike(0.2, { hits: [hit({ applied: ["poison"], blocked: true })] }),
    );
    expect(blocked.filter((mark) => mark.colour === VENOM)).toEqual([]);
    // Board A's shaft stands in every case.
    for (const painted of [burst, plain]) {
      expect(painted.some((mark) => mark.name === "lineBetween")).toBe(true);
    }
  });

  it("throw the burst's drops back along the flight, the middle pair farthest", () => {
    const from = FROMS[0] ?? FOE;
    const painted = landed(
      POISON_ARROW,
      strike(0.4, { caster: from, hits: [hit({ applied: ["poison"] })] }),
    );
    const drops = fills(painted, VENOM).filter((mark) => radiusOf(mark) > 1.7);
    expect(drops).toHaveLength(5);
    const ring = painted.find((mark) => mark.name === "strokeCircle");
    const entry = middleOf(ring?.points ?? []);
    const reaches = drops
      .map((mark) => middleOf(mark.points))
      .filter((p) => Math.hypot(p.x - entry.x, p.y - entry.y) > 1)
      .map((p) => {
        // Back toward the Ranger, on the left: every drop lies left of the entry.
        expect(p.x).toBeLessThan(entry.x);
        return Math.hypot(p.x - entry.x, p.y - entry.y);
      });
    expect(reaches).toHaveLength(4);
    const [outer1, inner1, inner2, outer2] = reaches;
    expect(inner1).toBeGreaterThan(outer1 ?? 0);
    expect(inner2).toBeGreaterThan(outer2 ?? 0);
  });

  it("put embers on a burned hit over a cold shaft, never the brand, and board A's strike alone unburned", () => {
    const burned = hit({ burned: true, applied: ["burning"] });
    const painted = landed(INCENDIARY, strike(0.1, { hits: [burned] }));
    expect(fills(painted, EMBER)).toHaveLength(4);
    expect(
      painted.filter((mark) => mark.colour === BRAND_FLAME && mark.name !== "fillCircle"),
    ).toEqual([]);
    // Burning Arrow on the same hit is the brand, and its shaft hot.
    const branded = landed("ranger.burning-arrow", strike(0.1, { hits: [burned] }));
    expect(
      branded.some((mark) => mark.name === "fillTriangle" && mark.colour === BRAND_FLAME),
    ).toBe(true);
    const cold = landed(INCENDIARY, strike(0.1, { hits: [hit()] }));
    expect(cold.length).toBeGreaterThan(0);
    expect(cold.filter((mark) => mark.colour === EMBER)).toEqual([]);
  });

  it("drift the embers up as they fade", () => {
    const burned = { hits: [hit({ burned: true, applied: ["burning"] })] };
    const height = (age: number) =>
      Math.min(
        ...fills(landed(INCENDIARY, strike(age, burned)), EMBER).map((m) => middleOf(m.points).y),
      );
    expect(height(0.4)).toBeLessThan(height(0.05));
  });

  it("set the tip at a foe the rider poisoned, never on the Ranger's own cast", () => {
    const rider = landed(
      TIP_SIGNET,
      strike(0.2, { hits: [hit({ damage: 0, applied: ["poison"] })] }),
    );
    expect(fills(rider, VENOM)).toHaveLength(1);
    expect(fills(rider, IRON)).toHaveLength(1);
    const own = landed(
      TIP_SIGNET,
      strike(0.2, {
        hits: [hit({ at: FEET, damage: 0, marked: true, applied: ["poison-tip-signet"] })],
      }),
    );
    expect(own).toEqual([]);
  });

  it("ride the bead on the rim at the bow-hand side, clockwise of the beak, apart from the seal, off the top, every degree", () => {
    for (let degree = 0; degree < 360; degree += 1) {
      const a = (degree * Math.PI) / 180;
      const facing = { x: Math.cos(a), y: Math.sin(a) };
      const bead = beadOf(onBody(12, { facing }));
      expect(Math.hypot(bead.x - FEET.x, bead.y - FEET.y)).toBeCloseTo(14 - 2.5, 6);
      const at = angleAt(bead);
      expect(Math.abs(gap(at, -Math.PI / 2)), String(degree)).toBeGreaterThanOrEqual(0.7 - 1e-9);
      const { beak, seal } = beakAndSeal(facing);
      expect(gap(at, angleAt(beak)), String(degree)).toBeGreaterThanOrEqual(0.5);
      expect(Math.hypot(bead.x - seal.x, bead.y - seal.y), String(degree)).toBeGreaterThan(
        2.7 + 2.1,
      );
    }
    // Clear of everything, it sits 0.9 rad off `facing`.
    expect(beadAngle({ x: 0, y: 1 })).toBeCloseTo(Math.PI / 2 + 0.9, 9);
  });

  it("break the bead off along `facing` when a release spent it, and fade it otherwise", () => {
    const spent = [
      onBody(16.1, { spentBy: "ranger.incendiary-arrows" }),
      onBody(16.1, { endedBySwing: true }),
    ];
    for (const frame of spent) {
      const early = ending(frame, 0.05 / FADE_SECONDS);
      const late = ending(frame, 0.2 / FADE_SECONDS);
      const far = (painted: Mark[]) =>
        Math.max(...fills(painted, VENOM).map((m) => middleOf(m.points).x));
      // Facing right, turned 0.75 rad: thrown out to the right.
      expect(far(late)).toBeGreaterThan(far(early));
      expect(ending(frame, (SPEND_SECONDS + 0.01) / FADE_SECONDS)).toEqual([]);
    }
    const faded = ending(onBody(16.1), 0.5);
    const bead = beadOf(onBody(16.1));
    const left = fills(faded, VENOM).map((m) => middleOf(m.points));
    expect(left).toHaveLength(1);
    expect(left[0]?.x).toBeCloseTo(bead.x, 9);
    expect(left[0]?.y).toBeCloseTo(bead.y, 9);
    expect(fills(faded, VENOM)[0]?.alpha).toBeCloseTo(0.5, 9);
  });

  it("gather the bead and fill the phial in the hand with the bar; nothing at the feet, nothing stopped, a 0.15 s fade released, the phial empty", () => {
    const collar = (progress: number) =>
      holding(TIP_SIGNET, casting(TIP_SIGNET, progress)).find(
        (mark) => mark.name === "strokeCircle",
      );
    expect(radiusOf(collar(0.9))).toBeLessThan(radiusOf(collar(0.1)));
    const level = (progress: number) =>
      Math.min(
        ...holding(ANTIDOTE, casting(ANTIDOTE, progress))
          .filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL_EDGE)
          .flatMap((mark) => mark.points.map((p) => p.y)),
      );
    expect(level(0.9)).toBeLessThan(level(0.2));
    for (const id of [TIP_SIGNET, ANTIDOTE]) {
      const painted = holding(id, casting(id, 0.5));
      for (const p of painted.flatMap((mark) => mark.points)) {
        expect(Math.hypot(p.x - 200, p.y - 260), id).toBeLessThan(12);
      }
      expect(holding(id, { phase: "stopped", skillId: id, since: 0.01, progress: 0.5 })).toEqual(
        [],
      );
      const released = holding(id, { phase: "released", skillId: id, since: 0.075 });
      expect(released.length).toBeGreaterThan(0);
      for (const mark of released) {
        expect(mark.alpha).toBeLessThanOrEqual(0.5 + 1e-9);
      }
      expect(holding(id, { phase: "released", skillId: id, since: 0.15 })).toEqual([]);
    }
    const emptied = holding(ANTIDOTE, { phase: "released", skillId: ANTIDOTE, since: 0.05 });
    expect(
      emptied.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL_EDGE),
    ).toEqual([]);
  });

  it("wipe the Ranger's own body when it took something, the same for one or four, and nothing with nothing taken", () => {
    const ranger = (removedIds: string[]) =>
      strike(0.1, { at: FEET, radius: 14, hits: [hit({ at: FEET, tall: 14, removedIds })] });
    const one = landed(ANTIDOTE, ranger(["blind"]));
    const four = landed(ANTIDOTE, ranger(["poison", "disease", "blind", "dazed"]));
    expect(one.length).toBeGreaterThan(0);
    expect(four).toEqual(one);
    expect(one.every((mark) => mark.colour === STEEL_EDGE || mark.colour === STEEL)).toBe(true);
    expect(landed(ANTIDOTE, strike(0.1, { at: FEET, hits: [] }))).toEqual([]);
    expect(landed(ANTIDOTE, ranger([]))).toEqual([]);
    // The wipe sweeps down.
    const wipe = (age: number) =>
      landed(ANTIDOTE, { ...ranger(["blind"]), age }).find(
        (mark) => mark.name === "lineBetween" && mark.width === 1.8,
      )?.points[0]?.y ?? 0;
    expect(wipe(0.2)).toBeGreaterThan(wipe(0.03));
  });

  it("keep every land inside its bounds and under the bar line, small or tall, shot from each way", () => {
    const hits = [
      { id: POISON_ARROW, at: { applied: ["poison"] } },
      { id: INCENDIARY, at: { burned: true, applied: ["burning"] } },
      { id: TIP_SIGNET, at: { damage: 0, applied: ["poison"] } },
    ];
    for (const body of BODIES) {
      const top = FOE.y - body.tall - OVER_HEAD;
      for (const { id, at } of hits) {
        const box = impactOf(id).bounds(FOE.x, FOE.y, body.radius);
        for (const caster of FROMS) {
          for (const age of [0.02, 0.15, 0.3, 0.45]) {
            const frame = strike(age, {
              radius: body.radius,
              caster,
              hits: [hit({ tall: body.tall, ...at })],
            });
            for (const p of landed(id, frame).flatMap((mark) => mark.points)) {
              expect(p.y, id).toBeGreaterThanOrEqual(top - 1e-9);
              expect(p.x, id).toBeGreaterThanOrEqual(box.left);
              expect(p.x, id).toBeLessThanOrEqual(box.right);
              expect(p.y, id).toBeGreaterThanOrEqual(box.top);
              expect(p.y, id).toBeLessThanOrEqual(box.bottom);
            }
          }
        }
      }
      const rangerTop = FEET.y - body.tall - OVER_HEAD;
      const cleanseBox = impactOf(ANTIDOTE).bounds(FEET.x, FEET.y, body.radius);
      for (const age of [0, 0.06, 0.12, 0.18, 0.24]) {
        const frame = strike(age, {
          at: FEET,
          radius: body.radius,
          hits: [hit({ at: FEET, tall: body.tall, removedIds: ["poison"] })],
        });
        for (const p of landed(ANTIDOTE, frame).flatMap((mark) => mark.points)) {
          expect(p.y).toBeGreaterThanOrEqual(rangerTop - 1e-9);
          expect(p.x).toBeGreaterThanOrEqual(cleanseBox.left);
          expect(p.x).toBeLessThanOrEqual(cleanseBox.right);
          expect(p.y).toBeGreaterThanOrEqual(cleanseBox.top);
          expect(p.y).toBeLessThanOrEqual(cleanseBox.bottom);
        }
      }
    }
  });

  it("keep the bead and its break inside the bounds and under the bar line, facing and moving each way", () => {
    for (const body of BODIES) {
      const top = FEET.y - body.tall - OVER_HEAD;
      const box = bodyArt(TIP_SIGNET).bounds(FEET.x, FEET.y, body.tall, body.radius);
      for (const facing of FACINGS) {
        for (const moving of [undefined, ...FACINGS]) {
          const frame = onBody(16.05, { ...body, facing, moving, endedBySwing: true });
          const painted = [
            ...worn(frame),
            ...[0, 0.2, 0.5, 0.8].flatMap((t) => ending(frame, t)),
            ...ending({ ...frame, endedBySwing: false }, 0.3),
          ];
          for (const p of painted.flatMap((mark) => mark.points)) {
            expect(p.y).toBeGreaterThanOrEqual(top - 1e-9);
            expect(p.x).toBeGreaterThanOrEqual(box.left);
            expect(p.x).toBeLessThanOrEqual(box.right);
            expect(p.y).toBeGreaterThanOrEqual(box.top);
            expect(p.y).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });

  it("keep the casts under the caster's bar line", () => {
    const top = 281 - CASTER_TALL - OVER_HEAD;
    for (const id of [TIP_SIGNET, ANTIDOTE]) {
      for (const beat of [
        casting(id, 0),
        casting(id, 0.5),
        casting(id, 1),
        { phase: "released", skillId: id, since: 0.05 } as const,
      ]) {
        for (const p of holding(id, beat).flatMap((mark) => mark.points)) {
          expect(p.y, id).toBeGreaterThanOrEqual(top - 1e-9);
        }
      }
    }
  });

  it("hold their stills under reduced motion: the lands halfway, the break 7 u out, the casts whole, no fade", () => {
    const still = (id: string, at: Partial<ImpactFrame>) =>
      [0.02, STILL_FLASH - 0.01].map((age) =>
        landed(id, strike(age, { reducedMotion: true, ...at })),
      );
    const [burstEarly, burstLate] = still(POISON_ARROW, { hits: [hit({ applied: ["poison"] })] });
    expect(burstEarly).toEqual(burstLate);
    const [embersEarly, embersLate] = still(INCENDIARY, {
      hits: [hit({ burned: true, applied: ["burning"] })],
    });
    expect(fills(embersEarly ?? [], EMBER)).toEqual(fills(embersLate ?? [], EMBER));
    const [wipeEarly, wipeLate] = still(ANTIDOTE, {
      at: FEET,
      radius: 14,
      hits: [hit({ at: FEET, tall: 14, removedIds: ["blind"] })],
    });
    expect(wipeEarly).toEqual(wipeLate);
    const frame = onBody(16.1, { reducedMotion: true, endedBySwing: true });
    const held = [0.1, 0.9].map((t) => ending(frame, t));
    expect(held[0]).toEqual(held[1]);
    const bead = beadOf(frame);
    const drop = fills(held[0] ?? [], VENOM).find((mark) => radiusOf(mark) > 2);
    const out = middleOf(drop?.points ?? []);
    expect(Math.hypot(out.x - bead.x, out.y - bead.y)).toBeCloseTo(7, 6);
    expect(ending(onBody(16.1, { reducedMotion: true }), 0.5)).toEqual([]);
    const gather = holding(TIP_SIGNET, casting(TIP_SIGNET, 0.2), true);
    expect(radiusOf(gather.find((mark) => mark.name === "strokeCircle"))).toBeCloseTo(2.7, 9);
    expect(
      holding(TIP_SIGNET, { phase: "released", skillId: TIP_SIGNET, since: 0.01 }, true),
    ).toEqual([]);
  });
});
