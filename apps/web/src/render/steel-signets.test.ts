import { describe, expect, it } from "vitest";
import type { CastBeat } from "./attack-clock.js";
import { signatureOf, type OnBodyFrame, type Point } from "./skill-signatures.js";
import {
  bodyArt,
  marks,
  nearCaster,
  onBody,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import { FLICK_SECONDS, HILT_BACK, offTop } from "./steel-signets.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, IRON, SPARK } from "./steel-vocab.js";

const BUFFS = [
  "warrior.dolyak-signet",
  "warrior.endure-pain",
  "warrior.rage-of-the-ntouka",
  "warrior.warriors-cunning",
] as const;
const SIGNETS = ["warrior.signet-of-strength", "warrior.signet-of-stamina"] as const;
const ALL = [...BUFFS, ...SIGNETS];

/** test-support's body: feet at 200, 300, radius 14, 14 tall. */
const FEET = { x: 200, y: 300 };
const R = 14;
const TALL = 14;
/** A tip up and right of the body, where a raised blade's is. */
const TIP = { x: 222, y: 270 };
const UP = -Math.PI / 2;
/** Worn 2 s in: the setting ring is long gone. */
const WORN = 12;

function worn(id: string, frame: OnBodyFrame): Mark[] {
  const art = bodyArt(id);
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function over(id: string, frame: OnBodyFrame): Mark[] {
  return marks((painter) => bodyArt(id).paintOver(painter, frame));
}

function under(id: string, frame: OnBodyFrame): Mark[] {
  return marks((painter) => bodyArt(id).paintUnder(painter, frame));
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

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The mean of `painted`'s points. */
function centreOf(painted: readonly Mark[]): Point {
  const all = points(painted);
  const sum = all.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / all.length, y: sum.y / all.length };
}

/** How far round from screen-up a point on the rim is, rad. */
function fromTop(p: Point): number {
  const a = Math.atan2(p.y - FEET.y, p.x - FEET.x) - UP;
  return Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
}

/** The six-point sparks: the break's, never the charge's own four-point star. */
const sparks = (painted: readonly Mark[]): Mark[] =>
  painted.filter(
    (mark) => mark.name === "fillPoints" && mark.colour === SPARK && mark.points.length === 12,
  );

const FACINGS: Point[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
  { x: Math.SQRT1_2, y: -Math.SQRT1_2 },
  { x: -Math.SQRT1_2, y: -Math.SQRT1_2 },
];

describe("the worn steel and the charges (#5502)", () => {
  it("are each onBody with an end; only the signets cast, only Rage has an impact", () => {
    for (const id of ALL) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.cast !== undefined, id).toBe((SIGNETS as readonly string[]).includes(id));
      expect(signature?.impact !== undefined, id).toBe(id === "warrior.rage-of-the-ntouka");
      expect(signature?.onBody?.wantsTip === true, id).toBe(
        (SIGNETS as readonly string[]).includes(id),
      );
    }
    const flick = signatureOf("warrior.rage-of-the-ntouka")?.impact;
    expect(flick?.lengthenOnly).toBe(true);
    expect(flick?.casterBounds !== undefined).toBe(true);
  });

  it("keeps every rim mark inside the edge, off the top, turning with the facing", () => {
    for (const id of BUFFS) {
      let last: Point | undefined;
      for (const facing of FACINGS) {
        const painted = over(id, onBody(WORN, { facing }));
        expect(painted.length, id).toBeGreaterThan(0);
        for (const p of points(painted)) {
          expect(distance(p, FEET), id).toBeLessThanOrEqual(R - 0.5 + 1e-9);
          expect(
            fromTop(p),
            `${id} ${String(facing.x)},${String(facing.y)}`,
          ).toBeGreaterThanOrEqual(0.5 - 1e-9);
        }
        const centre = centreOf(painted);
        expect(centre, id).not.toEqual(last);
        last = centre;
      }
    }
  });

  it("hangs the yokes on the back and the slivers on the front", () => {
    const east = onBody(WORN, { facing: { x: 1, y: 0 } });
    for (const id of ["warrior.dolyak-signet", "warrior.endure-pain"]) {
      expect(centreOf(over(id, east)).x, id).toBeLessThan(FEET.x);
    }
    for (const id of ["warrior.rage-of-the-ntouka", "warrior.warriors-cunning"]) {
      expect(centreOf(over(id, east)).x, id).toBeGreaterThan(FEET.x);
    }
  });

  it("slides a mark off the top the nearer way, a dead tie screen-right", () => {
    expect(offTop(UP, 0.5)).toBeCloseTo(UP + 1);
    expect(offTop(UP - 0.1, 0.5)).toBeCloseTo(UP - 1);
    expect(offTop(Math.PI / 2, 0.5)).toBe(Math.PI / 2);
  });

  it("plants Dolyak's pegs on the floor behind, trailing against the walk", () => {
    const standing = under("warrior.dolyak-signet", onBody(WORN));
    const walking = under("warrior.dolyak-signet", onBody(WORN, { moving: { x: 0, y: -1 } }));
    const feet = (painted: Mark[]) =>
      painted.filter((mark) => mark.name === "fillCircle" && mark.colour === IRON);
    expect(feet(standing)).toHaveLength(2);
    for (const foot of feet(standing)) {
      expect(distance(centreOf([foot]), FEET)).toBeGreaterThan(R);
    }
    // Walking north, the feet trail south.
    expect(centreOf(feet(walking)).y).toBeGreaterThan(centreOf(feet(standing)).y);
    for (const id of BUFFS.filter((id) => id !== "warrior.dolyak-signet")) {
      expect(under(id, onBody(WORN)), id).toEqual([]);
    }
  });

  it("gives Rage the gold hairline and its ticks, and Cunning neither", () => {
    const rage = over("warrior.rage-of-the-ntouka", onBody(WORN));
    const cunning = over("warrior.warriors-cunning", onBody(WORN));
    expect(rage.some((mark) => mark.colour === ELITE_GOLD)).toBe(true);
    expect(rage.filter((mark) => mark.colour === IRON && mark.width === 1.2)).toHaveLength(3);
    expect(cunning.some((mark) => mark.colour === ELITE_GOLD)).toBe(false);
  });

  it("yields the shared place to the heavier: Endure Pain to Dolyak, Cunning to Rage", () => {
    const endure = over("warrior.endure-pain", onBody(WORN));
    const yielded = over("warrior.endure-pain", onBody(WORN, { worn: ["dolyak-signet"] }));
    expect(yielded.length).toBeGreaterThan(endure.length);
    // Only the ends past Dolyak's span: nothing straight behind.
    const behind = { x: FEET.x - (R - 2.5), y: FEET.y };
    expect(Math.min(...points(yielded).map((p) => distance(p, behind)))).toBeGreaterThan(2);
    expect(
      over("warrior.warriors-cunning", onBody(WORN, { worn: ["rage-of-the-ntouka"] })),
    ).toEqual([]);
  });

  it("sets a timed buff with a ring closing onto the rim, 150 ms; none under reduced motion", () => {
    for (const id of BUFFS) {
      const ring = (clock: number, reducedMotion = false) =>
        over(id, onBody(clock, { reducedMotion })).filter((mark) => mark.name === "strokeCircle");
      const early = ring(10.02);
      const late = ring(10.12);
      expect(early.length, id).toBeGreaterThan(0);
      expect(distance(early[0]?.points[1] ?? FEET, FEET)).toBeGreaterThan(
        distance(late[0]?.points[1] ?? FEET, FEET),
      );
      expect(ring(10.2), id).toEqual([]);
      expect(ring(10.02, true), id).toEqual([]);
    }
  });

  it("holds the charge at the tip or 10.5 back toward the chest, and nothing with no blade", () => {
    const at = (id: string) =>
      centreOf(
        over(id, onBody(WORN, { startedAt: null, endsAt: null, tip: TIP })).filter(
          (mark) => mark.name === "fillCircle" && mark.colour === SPARK,
        ),
      );
    expect(distance(at("warrior.signet-of-strength"), TIP)).toBeLessThan(1e-9);
    expect(distance(at("warrior.signet-of-stamina"), TIP)).toBeCloseTo(HILT_BACK);
    for (const id of SIGNETS) {
      expect(over(id, onBody(WORN, { startedAt: null, endsAt: null })), id).toEqual([]);
    }
  });

  it("breaks a signet only on the hit that spent it, otherwise fades", () => {
    const last = onBody(WORN, { startedAt: null, endsAt: null, tip: TIP });
    for (const id of SIGNETS) {
      expect(sparks(ending(id, last, 0.3)), id).toEqual([]);
      for (const spent of [{ spentBy: "warrior.power-attack" }, { endedBySwing: true }]) {
        const broken = ending(id, { ...last, ...spent }, 0.3);
        expect(sparks(broken).length, id).toBeGreaterThan(0);
        // Thrown along the facing, east.
        expect(centreOf(sparks(broken)).x, id).toBeGreaterThan(TIP.x - HILT_BACK);
      }
      // No blade: the spark leaves from the rim's front.
      const bare = ending(id, { ...last, tip: undefined, endedBySwing: true }, 0.3);
      expect(centreOf(sparks(bare)).x).toBeGreaterThan(FEET.x + R);
      // Under reduced motion: one frame, held for the whole end.
      const held = ending(id, { ...last, endedBySwing: true, reducedMotion: true }, 0.95);
      expect(sparks(held).length, id).toBeGreaterThan(0);
      expect(ending(id, { ...last, reducedMotion: true }, 0.3), id).toEqual([]);
    }
  });

  it("always fades a timed buff, even when a hit ends it", () => {
    for (const id of BUFFS) {
      const frame = onBody(WORN, { endedBySwing: true, spentBy: "warrior.power-attack" });
      const fading = ending(id, frame, 0.5);
      expect(fading.length, id).toBeGreaterThan(0);
      expect(sparks(fading), id).toEqual([]);
      expect(
        fading.every((mark) => mark.alpha <= 0.5 + 1e-9),
        id,
      ).toBe(true);
      expect(ending(id, { ...frame, reducedMotion: true }, 0.5), id).toEqual([]);
      expect(bodyArt(id).end?.seconds).toBe(FADE_SECONDS);
    }
  });

  it("reads no amount: the look is the same however long or strong", () => {
    for (const id of BUFFS) {
      expect(worn(id, onBody(WORN, { endsAt: 30 }))).toEqual(worn(id, onBody(WORN)));
    }
  });

  it("keeps every mark in its bounds, the charge at a far tip and the break past it", () => {
    for (const id of ALL) {
      const art = bodyArt(id);
      const box = art.bounds(FEET.x, FEET.y, TALL, R);
      const far = { x: FEET.x + 1.5 * TALL, y: FEET.y - 1.5 * TALL };
      const frames = [
        onBody(10.05, { moving: { x: -1, y: 0 }, tip: far }),
        onBody(WORN, { facing: { x: 0, y: -1 }, tip: far }),
      ];
      const painted = frames.flatMap((frame) => [
        ...worn(id, frame),
        ...ending(id, { ...frame, endedBySwing: true }, 0.1),
      ]);
      for (const p of points(painted)) {
        expect(p.x, id).toBeGreaterThanOrEqual(box.left);
        expect(p.x, id).toBeLessThanOrEqual(box.right);
        expect(p.y, id).toBeGreaterThanOrEqual(box.top);
        expect(p.y, id).toBeLessThanOrEqual(box.bottom);
      }
    }
  });
});

describe("a signet's gather (#5502)", () => {
  const gathered = (id: string, beat: CastBeat, reducedMotion = false) =>
    marks((painter) =>
      signatureOf(id)?.cast?.paintAir(painter, {
        hand: TIP,
        feet: FEET,
        beat,
        corpses: [],
        clock: 0,
        reducedMotion,
        seed: 3,
      }),
    );
  const casting = (progress: number): CastBeat => ({
    phase: "casting",
    skillId: "warrior.signet-of-strength",
    progress,
    seconds: 1,
  });
  const ring = (painted: Mark[]) => painted.find((mark) => mark.name === "strokeCircle");

  it("tightens a ring onto where the charge will sit as the bar fills", () => {
    const radius = (progress: number) => {
      const found = ring(gathered("warrior.signet-of-strength", casting(progress)));
      return found === undefined ? 0 : distance(centreOf([found]), found.points[1] ?? TIP);
    };
    expect(radius(0)).toBeCloseTo(9);
    expect(radius(1)).toBeCloseTo(3);
    const tip = ring(gathered("warrior.signet-of-strength", casting(0.5)));
    const hilt = ring(gathered("warrior.signet-of-stamina", casting(0.5)));
    expect(distance(centreOf(tip ? [tip] : []), TIP)).toBeLessThan(1e-9);
    expect(distance(centreOf(hilt ? [hilt] : []), TIP)).toBeCloseTo(HILT_BACK);
  });

  it("lingers 150 ms once let go or stopped, and is cut under reduced motion", () => {
    const id = "warrior.signet-of-strength";
    expect(gathered(id, { phase: "released", skillId: id, since: 0.05 }).length).toBeGreaterThan(0);
    expect(gathered(id, { phase: "released", skillId: id, since: 0.2 })).toEqual([]);
    expect(gathered(id, { phase: "stopped", skillId: id, since: 0.2, progress: 0.4 })).toEqual([]);
    expect(gathered(id, casting(0.5), true)).toEqual([]);
  });
});

describe("Rage of the Ntouka's flick (#5502)", () => {
  const flick = signatureOf("warrior.rage-of-the-ntouka")?.impact;
  if (flick === undefined) {
    throw new Error("Rage has no impact");
  }
  const at = (age: number, lengthened: boolean, reducedMotion = false) =>
    marks((painter) => {
      const frame = strike(age, { hits: [], lengthened, reducedMotion });
      flick.paintGround(painter, frame);
      flick.paintAir(painter, frame);
    });

  it("flicks a pane over the hand only on a lengthened recharge", () => {
    const pane = at(0.1, true);
    expect(pane.length).toBeGreaterThan(0);
    // Over the hand at 200, 260.
    expect(centreOf(pane).y).toBeLessThan(260);
    expect(at(0.1, false)).toEqual([]);
    expect(flick.life(strike(0, { lengthened: true }))).toBe(FLICK_SECONDS);
  });

  it("opens and shuts: widest at its middle", () => {
    const wide = (age: number) => {
      const xs = points(at(age, true)).map((p) => p.x);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(wide(0.1)).toBeGreaterThan(wide(0.01));
    expect(wide(0.1)).toBeGreaterThan(wide(0.19));
  });

  it("holds one frame 300 ms under reduced motion", () => {
    expect(flick.life(strike(0, { lengthened: true, reducedMotion: true }))).toBe(FADE_SECONDS);
    expect(at(0.28, true, true).length).toBeGreaterThan(0);
  });

  it("stays in its caster bounds, and draws nothing with the caster gone", () => {
    const { near, outside } = nearCaster(flick, strike(0.1, { hits: [], lengthened: true }), 40);
    expect(near).toBeGreaterThan(0);
    expect(outside).toEqual([]);
    expect(
      marks((painter) =>
        flick.paintAir(painter, strike(0.1, { hits: [], lengthened: true, caster: undefined })),
      ),
    ).toEqual([]);
  });
});
