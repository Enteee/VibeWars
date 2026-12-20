import { AREA_EARSHOT } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { CastBeat } from "./attack-clock.js";
import { shoutRingRadius } from "./shout-marks.js";
import {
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
  nearCaster,
  onBody,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import { TRIGGER_GLINT } from "./steel-blows.js";
import {
  breathOf,
  FLICK_SECONDS,
  HILT_BACK,
  offTop,
  pennantOf,
  stitchesOf,
  threadsOf,
} from "./steel-signets.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, IRON, SPARK, STEEL } from "./steel-vocab.js";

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
        facing: { x: 1, y: 0 },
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

describe("the shouts and the breath (#5503)", () => {
  const SHOUTS = [
    "warrior.you-will-die",
    "warrior.i-will-survive",
    "warrior.i-will-avenge-you",
    "warrior.i-meant-to-do-that",
  ] as const;
  const SIX = [...SHOUTS, "warrior.lions-comfort", "warrior.flourish"] as const;
  /** Where test-support's strike says the caster shouted from. */
  const FROM = { x: 200, y: 281 };
  const impactOf = (id: string): ImpactArt => {
    const art = signatureOf(id)?.impact;
    if (art === undefined) {
      throw new Error(`${id} has no impact`);
    }
    return art;
  };
  const drawn = (id: string, frame: ImpactFrame): Mark[] =>
    marks((painter) => {
      impactOf(id).paintGround(painter, frame);
      impactOf(id).paintAir(painter, frame);
    });
  /** The bark's steel fill: the arc, or the wedge. */
  const steelOf = (painted: readonly Mark[]): Mark[] =>
    painted.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
  const ring = (age: number, from = ACTOR_RADIUS) => {
    const r = shoutRingRadius(age, from, false);
    if (r === undefined) {
      throw new Error("no ring");
    }
    return r.radius;
  };
  const foe = hit({ at: { x: 200, y: 500 }, targeted: true, damage: 0 });

  it("are each an impact; only the two worn shouts have an onBody, with an end; none casts", () => {
    for (const id of SIX) {
      const signature = signatureOf(id);
      expect(signature?.impact, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      const worn = id === "warrior.i-will-survive" || id === "warrior.i-will-avenge-you";
      expect(signature?.onBody !== undefined, id).toBe(worn);
      if (worn) {
        expect(signature?.onBody?.end, id).toBeDefined();
      }
    }
    for (const id of SHOUTS) {
      expect(impactOf(id).casterBounds !== undefined, id).toBe(true);
      expect(impactOf(id).emptyTarget === true, id).toBe(id === "warrior.you-will-die");
      const avenge = id === "warrior.i-will-avenge-you";
      expect(impactOf(id).wantsFallen === true, id).toBe(avenge);
      expect(impactOf(id).fallenBounds !== undefined, id).toBe(avenge);
    }
    expect(impactOf("warrior.flourish")).toBe(TRIGGER_GLINT);
  });

  it("barks on the ring from where the caster shouted, along its facing or at the foe named", () => {
    for (const age of [0.05, 0.15, 0.25]) {
      for (const facing of FACINGS) {
        const frame = strike(age, {
          hits: [],
          shoutedFrom: { at: FROM, facing, radius: ACTOR_RADIUS },
        });
        const arc = steelOf(drawn("warrior.i-will-survive", frame));
        expect(arc).toHaveLength(1);
        for (const p of points(arc)) {
          expect(Math.abs(distance(p, FROM) - ring(age))).toBeLessThanOrEqual(2.3);
        }
        const mid = centreOf(arc);
        const way = Math.atan2(mid.y - FROM.y, mid.x - FROM.x) - Math.atan2(facing.y, facing.x);
        expect(Math.abs(Math.atan2(Math.sin(way), Math.cos(way)))).toBeLessThan(0.05);
      }
    }
    // A bigger caster's ring starts at its own edge, and the bark stays on it.
    const big = { at: FROM, facing: { x: 1, y: 0 }, radius: 3 * ACTOR_RADIUS };
    for (const p of points(
      steelOf(drawn("warrior.i-will-survive", strike(0.05, { hits: [], shoutedFrom: big }))),
    )) {
      expect(Math.abs(distance(p, FROM) - ring(0.05, big.radius))).toBeLessThanOrEqual(2.3);
    }
    // You Will Die barks at the foe, south of the caster, though it faces east.
    const named = centreOf(steelOf(drawn("warrior.you-will-die", strike(0.1, { hits: [foe] }))));
    expect(Math.abs(named.x - FROM.x)).toBeLessThan(1);
    expect(named.y).toBeGreaterThan(FROM.y);
    // With the foe gone, along the facing.
    const gone = centreOf(steelOf(drawn("warrior.you-will-die", strike(0.1, { hits: [] }))));
    expect(gone.x).toBeGreaterThan(FROM.x);
  });

  it("stays pinned where the caster shouted as it walks on, and paints nothing past the ring", () => {
    const walked = strike(0.1, {
      hits: [],
      caster: { x: 260, y: 240 },
      casterFeet: { x: 260, y: 261 },
    });
    expect(drawn("warrior.i-will-survive", walked)).toEqual(
      drawn("warrior.i-will-survive", strike(0.1, { hits: [] })),
    );
    for (const id of SHOUTS) {
      expect(drawn(id, strike(0.31, { hits: [] })), id).toEqual([]);
      expect(drawn(id, strike(0.1, { hits: [], shoutedFrom: undefined })), id).toEqual([]);
    }
  });

  it("shrinks the bark's span from 0.42 to 0.3 rad as it leaves", () => {
    const span = (age: number) => {
      const arc = points(steelOf(drawn("warrior.i-will-survive", strike(age, { hits: [] }))));
      const angles = arc.map((p) => Math.atan2(p.y - FROM.y, p.x - FROM.x));
      return (Math.max(...angles) - Math.min(...angles)) / 2;
    };
    expect(span(0)).toBeCloseTo(0.42, 2);
    expect(span(0.299)).toBeCloseTo(0.3, 2);
  });

  it("stands the wedge in place of the arc when I Meant to Do That goes off from the floor", () => {
    const down = drawn("warrior.i-meant-to-do-that", strike(0.15, { hits: [], casterDown: true }));
    const up = drawn("warrior.i-meant-to-do-that", strike(0.15, { hits: [], casterDown: false }));
    const wedge = steelOf(down);
    expect(wedge).toHaveLength(1);
    expect(wedge[0]?.points).toHaveLength(3);
    const tall =
      Math.max(...points(wedge).map((p) => p.y)) - Math.min(...points(wedge).map((p) => p.y));
    expect(tall).toBeCloseTo(12.5, 5);
    expect(steelOf(up)[0]?.points.length).toBeGreaterThan(3);
    // Only I Meant to Do That reads it.
    expect(drawn("warrior.i-will-survive", strike(0.15, { hits: [], casterDown: true }))).toEqual(
      drawn("warrior.i-will-survive", strike(0.15, { hits: [] })),
    );
  });

  it("sights the foe You Will Die named, over its body and under its bar, for 1 s", () => {
    const sight = (age: number, hits = [foe]) =>
      marks((painter) => impactOf("warrior.you-will-die").paintAir(painter, strike(age, { hits })));
    const v = sight(0.5);
    expect(v.length).toBeGreaterThan(0);
    for (const p of points(v)) {
      expect(p.y).toBeLessThan(500 - ACTOR_RADIUS);
      expect(p.y).toBeGreaterThan(500 - ACTOR_RADIUS - 8);
      expect(Math.abs(p.x - 200)).toBeLessThanOrEqual(5.5);
    }
    expect(sight(0.5, [hit({ at: { x: 200, y: 500 } })])).toEqual([]);
    expect(sight(1.01)).toEqual([]);
    expect(impactOf("warrior.you-will-die").life(strike(0))).toBe(1);
  });

  it("stitches one per condition worn, up to four, and the bare thread at none", () => {
    const stitches = (worn: string[]) =>
      over("warrior.i-will-survive", onBody(WORN, { worn })).filter((mark) => mark.colour === IRON)
        .length;
    expect(stitches([])).toBe(0);
    expect(over("warrior.i-will-survive", onBody(WORN, { worn: [] })).length).toBe(1);
    expect(stitches(["bleeding", "dolyak-signet", "i-will-survive"])).toBe(1);
    expect(stitches(["bleeding", "poison"])).toBe(2);
    expect(stitches(["bleeding", "poison", "burning", "crippled", "blind", "weakness"])).toBe(4);
    expect(stitchesOf(["poison", "weakness", "i-will-survive"])).toBe(2);
  });

  it("wears the stitches and the pennant on the back, off the top, inside the rim but the pennant", () => {
    const worn = ["bleeding", "poison", "burning", "crippled"];
    for (const facing of FACINGS) {
      const frame = onBody(WORN, { facing, worn });
      const stitched = points(over("warrior.i-will-survive", frame));
      for (const p of stitched) {
        expect(distance(p, FEET)).toBeLessThanOrEqual(R - 0.5 + 1e-6);
        expect(distance(p, FEET)).toBeGreaterThanOrEqual(R - 4.5 - 1e-6);
        expect(fromTop(p)).toBeGreaterThanOrEqual(0.5 - 1e-6);
      }
      const mid = centreOf(over("warrior.i-will-survive", frame));
      const back = { x: FEET.x - facing.x, y: FEET.y - facing.y };
      if (
        Math.abs(offTop(Math.atan2(-facing.y, -facing.x), 0.9) - Math.atan2(-facing.y, -facing.x)) <
        1e-9
      ) {
        expect(distance(mid, back)).toBeLessThan(
          distance(mid, { x: FEET.x + facing.x, y: FEET.y + facing.y }),
        );
      }
      const { root, pole, tip } = pennantOf(frame);
      expect(distance(root, FEET)).toBeCloseTo(R - 0.5, 5);
      expect(fromTop(root)).toBeGreaterThanOrEqual(0.5 + 0.35 - 1e-6);
      // Never over r+5 above the centre, never below the shoulder.
      for (const p of points(over("warrior.i-will-avenge-you", frame))) {
        expect(p.y).toBeGreaterThanOrEqual(FEET.y - R - 5 - 1.7);
      }
      expect(pole.y).toBeGreaterThanOrEqual(FEET.y - R - 5 - 1e-6);
      expect(fromTop(root)).toBeLessThanOrEqual(Math.PI / 2 - 0.25 + 1e-6);
      // The strip streams out away from the body.
      expect(Math.sign(tip.x - pole.x)).toBe(Math.sign(root.x - FEET.x) || 1);
    }
  });

  it("runs a thread to each dead ally from where the caster shouted, and none with none", () => {
    const dead = [
      { x: 600, y: 300 },
      { x: 100, y: 900 },
    ];
    const threads = (age: number, fallen: Point[]) =>
      marks((painter) =>
        impactOf("warrior.i-will-avenge-you").paintGround(
          painter,
          strike(age, { hits: [], fallen }),
        ),
      ).filter(
        (mark) => mark.name === "strokePoints" && mark.colour === IRON && mark.points.length === 2,
      );
    expect(threads(0.1, dead)).toHaveLength(2);
    expect(threads(0.1, [])).toHaveLength(0);
    const reach = (age: number) => distance(threads(age, dead)[0]?.points[1] ?? FROM, FROM);
    expect(reach(0)).toBeCloseTo(distance(FROM, { x: 600, y: 300 }) * 0.25, 5);
    expect(reach(0.2)).toBeGreaterThan(reach(0.05));
    for (const t of threadsOf(FROM, dead, 1)) {
      expect(dead).toContainEqual(t.end);
    }
  });

  it("breathes in to the chest from the shield side, only on a heal that gave health", () => {
    const at = { x: 200, y: 300 };
    const facing = { x: 1, y: 0 };
    const breath = (healed: number, age = 0.1, reducedMotion = false) =>
      drawn(
        "warrior.lions-comfort",
        strike(age, { at, hits: [hit({ at, facing, healed, damage: 0 })], reducedMotion }),
      );
    expect(breath(0)).toEqual([]);
    const strokes = breath(40).filter((mark) => mark.colour === IRON);
    expect(strokes).toHaveLength(3);
    // From the shield side: 0.9 rad off facing, up-screen of an east-facer.
    for (const { far, near } of breathOf(at, facing, 0)) {
      expect(distance(far, at)).toBeCloseTo(ACTOR_RADIUS + 9, 5);
      expect(distance(near, at)).toBeCloseTo(ACTOR_RADIUS + 3, 5);
    }
    expect(centreOf(strokes).y).toBeLessThan(at.y);
    expect(signatureOf("warrior.lions-comfort")?.impact?.life(strike(0))).toBe(FADE_SECONDS);
    expect(breath(40, 0.05, true)).toEqual(breath(40, 0.25, true));
  });

  it("glints Flourish only when it gave Energy", () => {
    const glint = (energy: boolean) =>
      drawn("warrior.flourish", strike(0.12, { hits: [], energy }));
    expect(glint(true).length).toBeGreaterThan(0);
    expect(glint(false)).toEqual([]);
  });

  it("reads no amount: the heal's size or the dead's count never changes a mark", () => {
    const at = { x: 200, y: 300 };
    const breath = (healed: number) =>
      drawn("warrior.lions-comfort", strike(0.1, { at, hits: [hit({ at, healed, damage: 0 })] }));
    expect(breath(1)).toEqual(breath(200));
    const one = pennantOf(onBody(WORN, { worn: ["i-will-avenge-you"] }));
    expect(pennantOf(onBody(WORN, { worn: ["i-will-avenge-you"], endsAt: 60 }))).toEqual(one);
  });

  it("keeps every mark in its bounds: the ring at earshot, the sight, the threads, the worn marks", () => {
    for (const id of SHOUTS) {
      for (const casterDown of [false, true]) {
        const frame = strike(0.29, { hits: [], casterDown, at: FROM });
        const { outside } = nearCaster(impactOf(id), frame, 1000);
        expect(outside, id).toEqual([]);
      }
    }
    const sightFrame = strike(0.5, { hits: [foe], at: foe.at, radius: ACTOR_RADIUS });
    const box = impactOf("warrior.you-will-die").bounds(foe.at.x, foe.at.y, ACTOR_RADIUS);
    for (const p of points(
      marks((painter) => impactOf("warrior.you-will-die").paintAir(painter, sightFrame)),
    )) {
      expect(p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom).toBe(true);
    }
    const fallen = [{ x: 1500, y: 1400 }];
    const avenge = impactOf("warrior.i-will-avenge-you");
    const reach = avenge.fallenBounds?.(fallen, { x: 200, y: 260 });
    expect(reach?.right).toBeGreaterThanOrEqual(1500);
    expect(reach?.bottom).toBeGreaterThanOrEqual(1400);
    for (const id of ["warrior.i-will-survive", "warrior.i-will-avenge-you"]) {
      const b = bodyArt(id).bounds(FEET.x, FEET.y, TALL, R);
      for (const facing of FACINGS) {
        for (const p of points(
          over(id, onBody(WORN, { facing, worn: ["bleeding", "poison", "burning", "blind"] })),
        )) {
          expect(p.x >= b.left && p.x <= b.right && p.y >= b.top && p.y <= b.bottom, id).toBe(true);
        }
      }
    }
  });

  it("holds still under reduced motion: the bark at half earshot 500 ms, the worn marks cut at their end", () => {
    const still = (age: number) =>
      drawn("warrior.i-will-survive", strike(age, { hits: [], reducedMotion: true }));
    expect(still(0.05)).toEqual(still(0.45));
    for (const p of points(steelOf(still(0.05)))) {
      expect(Math.abs(distance(p, FROM) - AREA_EARSHOT / 2)).toBeLessThanOrEqual(2.3);
    }
    expect(still(0.51)).toEqual([]);
    for (const id of ["warrior.i-will-survive", "warrior.i-will-avenge-you"]) {
      expect(ending(id, onBody(WORN, { reducedMotion: true }), 0.5)).toEqual([]);
      expect(ending(id, onBody(WORN), 0.5).length).toBeGreaterThan(0);
    }
  });
});
