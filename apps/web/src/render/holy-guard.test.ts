import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import {
  BAND_IN,
  END_SECONDS,
  GUARD_OUT,
  GUARD_WIDTH,
  guardBloom,
  LINTEL_BOND,
  LINTEL_SPIRIT,
  PALM_AT,
  PALM_HALF,
  SPAN_HALF,
  SPAN_WIDE,
} from "./holy-guard.js";
import { HOLY_CORE } from "./holy-strikes.js";
import {
  onBodyOf,
  signatureOf,
  type ImpactArt,
  type OnBodyArt,
  type OnBodyFrame,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { bodyArt, hit, onBody, statusOf, strike } from "./signatures/test-support.js";

/** The board's twelve, and the hooks the card gives each. */
const HOOKS = {
  "monk.guardian": ["cast", "onBody"],
  "monk.pensive-guardian": ["cast", "onBody"],
  "monk.shield-of-deflection": ["cast", "onBody"],
  "monk.aegis": ["cast", "onBody"],
  "monk.shield-guardian": ["cast", "onBody", "impact"],
  "monk.protective-spirit": ["cast", "onBody"],
  "monk.protective-bond": ["cast", "onBody"],
  "monk.shield-of-absorption": ["cast", "onBody"],
  "monk.shielding-hands": ["cast", "onBody", "impact"],
  "monk.shield-of-regeneration": ["cast", "onBody"],
  "monk.aura-of-stability": ["cast", "onBody"],
  "monk.aura-of-faith": ["cast", "onBody"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
const KEPT = ["monk.protective-bond"];
const BLOCKERS = [
  "monk.guardian",
  "monk.pensive-guardian",
  "monk.shield-of-deflection",
  "monk.shield-guardian",
];

/** One stroke or fill: its kind, width, colour and alpha, and the points it touches. */
interface Mark {
  readonly name: string;
  readonly width: number;
  readonly colour: number;
  readonly alpha: number;
  readonly points: readonly Point[];
}

/** A painter keeping every seen shape with its style and points; a circle by its four extremes. */
function marks(paint: (painter: SignaturePainter) => void): Mark[] {
  const out: Mark[] = [];
  let fill = { colour: 0, alpha: 1 };
  let line = { width: 1, colour: 0, alpha: 1 };
  const circle = (x: number, y: number, r: number): Point[] => [
    { x: x - r, y },
    { x: x + r, y },
    { x, y: y - r },
    { x, y: y + r },
  ];
  const painter: SignaturePainter = {
    fillStyle: (colour, alpha) => {
      fill = { colour, alpha };
    },
    lineStyle: (width, colour, alpha) => {
      line = { width, colour, alpha };
    },
    fillCircle: (x, y, r) => {
      out.push({ name: "fillCircle", width: r, ...fill, points: circle(x, y, r) });
    },
    fillTriangle: (x0, y0, x1, y1, x2, y2) => {
      out.push({
        name: "fillTriangle",
        width: 0,
        ...fill,
        points: [
          { x: x0, y: y0 },
          { x: x1, y: y1 },
          { x: x2, y: y2 },
        ],
      });
    },
    fillPoints: (points) => {
      out.push({ name: "fillPoints", width: 0, ...fill, points: [...points] });
    },
    strokePoints: (points) => {
      out.push({ name: "strokePoints", ...line, points: [...points] });
    },
    lineBetween: (x0, y0, x1, y1) => {
      out.push({
        name: "lineBetween",
        ...line,
        points: [
          { x: x0, y: y0 },
          { x: x1, y: y1 },
        ],
      });
    },
    strokeCircle: (x, y, r) => {
      out.push({ name: "strokeCircle", ...line, points: circle(x, y, r) });
    },
  };
  paint(painter);
  return out.filter((mark) => mark.alpha > 0.001);
}

function worn(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

/** A body worn long enough to be whole: 12 s into a 10..16 s status, radius 14, 28 tall. */
function at(clock: number, more: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(clock, { tall: 28, ...more });
}

function wornAt(id: string, clock: number, more: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return at(clock, KEPT.includes(id) ? { startedAt: null, endsAt: null, ...more } : more);
}

/** The strokes at `radius` px round the feet (200, 300), and their angles off the top, rad. */
function onRing(shapes: readonly Mark[], radius: number): Mark[] {
  return shapes.filter(
    (mark) =>
      mark.name === "strokePoints" &&
      mark.points.every((p) => Math.abs(Math.hypot(p.x - 200, p.y - 300) - radius) < 0.01),
  );
}
function anglesOf(mark: Mark): number[] {
  return mark.points.map((p) => Math.atan2(p.x - 200, 300 - p.y));
}
function reach(shapes: readonly Mark[]): number {
  return Math.max(0, ...shapes.flatMap(anglesOf).map(Math.abs));
}

const GUARD_R = 14 + GUARD_OUT;
const BAND_R = 14 - BAND_IN;

function endOf(id: string): NonNullable<OnBodyArt["end"]> {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end beat`);
  }
  return end;
}
function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

/** The block's white point: a bright core disc on the guard's top. */
function hasPoint(shapes: readonly Mark[]): boolean {
  return shapes.some(
    (mark) =>
      mark.name === "fillCircle" &&
      mark.colour === HOLY_CORE &&
      Math.abs((mark.points[2]?.y ?? 0) + mark.width - (300 - GUARD_R)) < 0.01 &&
      Math.abs((mark.points[2]?.x ?? 0) - 200) < 0.01,
  );
}

describe("Protection Prayers' shields and caps (#5392)", () => {
  it.each(SLICE)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const hooks = Object.entries(signatureOf(id) ?? {})
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual([...HOOKS[id]].sort());
  });

  it("wears each mark on the body of the skill that applies it", () => {
    for (const id of SLICE) {
      expect(onBodyOf(statusOf(id))?.skillId, id).toBe(id);
    }
  });

  it("gives each mark a look of its own", () => {
    const looks = SLICE.map((id) => JSON.stringify(worn(bodyArt(id), wornAt(id, 12))));
    expect(new Set(looks).size).toBe(SLICE.length);
  });

  it("spans each guard by its block chance: ±45°, ±67.5°, the veil closed", () => {
    const spanOf = (id: string): number =>
      reach(onRing(worn(bodyArt(id), wornAt(id, 12)), GUARD_R));
    for (const id of ["monk.guardian", "monk.pensive-guardian", "monk.shield-of-absorption"]) {
      expect(spanOf(id), id).toBeCloseTo(SPAN_HALF, 5);
    }
    for (const id of ["monk.shield-of-deflection", "monk.shield-guardian"]) {
      expect(spanOf(id), id).toBeCloseTo(SPAN_WIDE, 5);
    }
    expect(spanOf("monk.aegis")).toBeCloseTo(Math.PI, 5);
    for (const id of ["monk.protective-spirit", "monk.protective-bond", "monk.aura-of-stability"]) {
      expect(onRing(worn(bodyArt(id), wornAt(id, 12)), GUARD_R), id).toEqual([]);
    }
  });

  it("draws the guard 2 px thick, Absorption's 1.5", () => {
    const light = (id: string): number =>
      Math.min(...onRing(worn(bodyArt(id), wornAt(id, 12)), GUARD_R).map((mark) => mark.width)) /
      0.36;
    expect(light("monk.guardian")).toBeCloseTo(GUARD_WIDTH, 5);
    expect(light("monk.shield-of-absorption")).toBeCloseTo(1.5, 5);
  });

  it("lays the armor band only under Deflection and Regeneration, over ±67.5°", () => {
    for (const id of SLICE) {
      const band = onRing(worn(bodyArt(id), wornAt(id, 12)), BAND_R);
      const banded = id === "monk.shield-of-deflection" || id === "monk.shield-of-regeneration";
      expect(band.length > 0, id).toBe(banded);
      if (banded) {
        expect(reach(band), id).toBeCloseTo(SPAN_WIDE, 5);
      }
    }
    // Regeneration's band is its whole guard: nothing on the rim.
    const regeneration = worn(bodyArt("monk.shield-of-regeneration"), at(12));
    expect(onRing(regeneration, GUARD_R)).toEqual([]);
  });

  it("thickens the Spirit's lintel to 1.8 px and the Bond's to 1.2, across ±0.42 r over the head", () => {
    const bar = (id: string): Mark[] =>
      worn(bodyArt(id), wornAt(id, 12)).filter(
        (mark) => mark.name === "strokePoints" && mark.points.every((p) => p.y === 300 - 28 - 0.5),
      );
    const thickness = (id: string): number => Math.max(...bar(id).map((mark) => mark.width)) / 2.2;
    expect(thickness("monk.protective-spirit")).toBeCloseTo(LINTEL_SPIRIT, 5);
    expect(thickness("monk.protective-bond")).toBeCloseTo(LINTEL_BOND, 5);
    const xs = bar("monk.protective-spirit").flatMap((mark) => mark.points.map((p) => p.x));
    expect(Math.min(...xs)).toBeCloseTo(200 - 0.42 * 14, 5);
    expect(Math.max(...xs)).toBeCloseTo(200 + 0.42 * 14, 5);
  });

  it("keeps the palms at ±61°, clear of Guardian's ±45°", () => {
    const palms = onRing(worn(bodyArt("monk.shielding-hands"), at(12)), GUARD_R);
    const angles = palms.flatMap(anglesOf).map(Math.abs);
    expect(Math.min(...angles)).toBeCloseTo(PALM_AT - PALM_HALF, 5);
    expect(Math.max(...angles)).toBeCloseTo(PALM_AT + PALM_HALF, 5);
    expect(Math.min(...angles)).toBeGreaterThan(SPAN_HALF);
  });

  it("keeps the band's stroke inside the guard's, and the breath's motes inside the band", () => {
    expect(BAND_R + 1.3 / 2).toBeLessThan(GUARD_R - GUARD_WIDTH / 2);
    const breath = worn(bodyArt("monk.shield-of-regeneration"), at(12)).filter(
      (mark) => mark.name === "fillCircle",
    );
    expect(breath.length).toBeGreaterThan(0);
    for (const mote of breath) {
      for (const p of mote.points) {
        expect(Math.hypot(p.x - 200, p.y - 300)).toBeLessThan(BAND_R - 1.3 / 2);
      }
    }
  });

  it("stakes Stability's ring on the ground only, under the body", () => {
    const art = bodyArt("monk.aura-of-stability");
    const over = marks((painter) => {
      art.paintOver(painter, at(12));
    });
    const under = marks((painter) => {
      art.paintUnder(painter, at(12));
    });
    expect(over).toEqual([]);
    expect(under.length).toBeGreaterThan(0);
    for (const id of SLICE.filter((other) => other !== "monk.aura-of-stability")) {
      const below = marks((painter) => {
        bodyArt(id).paintUnder(painter, wornAt(id, 12));
      });
      expect(below, id).toEqual([]);
    }
  });

  it.each(SLICE)("%s: keeps every mark inside r+6, flared too", (id) => {
    const art = bodyArt(id);
    for (const guardBeat of [
      undefined,
      { kind: "blocked", at: 12 },
      { kind: "missed", at: 12 },
    ] as const) {
      for (const tall of [14, 28, 40]) {
        const frame = wornAt(id, 12.05, { tall, guardBeat });
        const box = art.bounds(200, 300, tall, 14);
        expect(box.right - 200).toBeLessThanOrEqual(14 + 6);
        for (const mark of worn(art, frame)) {
          for (const p of mark.points) {
            const half = mark.name === "fillCircle" ? 0 : mark.width / 2;
            expect(p.x - half, id).toBeGreaterThanOrEqual(box.left);
            expect(p.x + half, id).toBeLessThanOrEqual(box.right);
            expect(p.y - half, id).toBeGreaterThanOrEqual(box.top);
            expect(p.y + half, id).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });

  it.each(SLICE)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    if (KEPT.includes(id)) {
      expect(worn(art, wornAt(id, 100)).length).toBeGreaterThan(0);
      expect(art.end).toBeUndefined();
      return;
    }
    for (const clock of [10, 11.3, 15.9]) {
      expect(worn(art, at(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(worn(art, at(16))).toEqual([]);
    expect(endOf(id).seconds).toBe(END_SECONDS);
  });

  it.each(BLOCKERS)("%s: flares on a block for 250 ms, never on a miss", (id) => {
    const art = bodyArt(id);
    const plain = worn(art, at(12));
    const blocked = (clock: number): Mark[] =>
      worn(art, at(clock, { guardBeat: { kind: "blocked", at: 12 } }));
    expect(hasPoint(plain)).toBe(false);
    expect(hasPoint(blocked(12))).toBe(true);
    expect(hasPoint(blocked(12.2))).toBe(true);
    expect(blocked(12.25)).toEqual(worn(art, at(12.25)));
    expect(worn(art, at(12, { guardBeat: { kind: "missed", at: 12 } }))).toEqual(plain);
  });

  it("flares Aegis's veil on a miss, never on a block", () => {
    const art = bodyArt("monk.aegis");
    const plain = worn(art, at(12));
    expect(worn(art, at(12, { guardBeat: { kind: "missed", at: 12 } }))).not.toEqual(plain);
    expect(worn(art, at(12, { guardBeat: { kind: "blocked", at: 12 } }))).toEqual(plain);
  });

  it.each(SLICE.filter((id) => !BLOCKERS.includes(id) && id !== "monk.aegis"))(
    "%s: does not block, so never flares",
    (id) => {
      const art = bodyArt(id);
      for (const kind of ["blocked", "missed"] as const) {
        expect(worn(art, wornAt(id, 12, { guardBeat: { kind, at: 12 } }))).toEqual(
          worn(art, wornAt(id, 12)),
        );
      }
    },
  );

  describe("Shield Guardian's end", () => {
    const end = endOf("monk.shield-guardian");
    const painted = (frame: OnBodyFrame, t: number): Mark[] =>
      marks((painter) => {
        end.paint(painter, frame, t);
      });
    const ring = (shapes: readonly Mark[]): Mark[] =>
      shapes.filter((mark) => mark.name === "strokeCircle");

    it.each([
      ["the block landing before the snapshot", 11.95],
      ["the block landing after it", 12.1],
    ])("breaks instead of fading with %s", (_, beatAt) => {
      const last = at(12, { guardBeat: { kind: "blocked", at: beatAt } });
      const lit = painted(last, 0.1);
      expect(hasPoint(lit)).toBe(true);
      expect(onRing(lit, GUARD_R).every((mark) => mark.alpha >= 0.85 || mark.width > 4)).toBe(true);
      expect(ring(lit).length).toBeGreaterThan(0);
      // Past its 250 ms only the leaving ring is left.
      const after = painted(last, 0.7);
      expect(onRing(after, GUARD_R)).toEqual([]);
      expect(ring(after).length).toBeGreaterThan(0);
    });

    it("fades plainly when its 3 s run out", () => {
      for (const guardBeat of [undefined, { kind: "blocked", at: 11.5 } as const]) {
        const shapes = painted(at(12, { guardBeat }), 0.5);
        expect(hasPoint(shapes)).toBe(false);
        expect(ring(shapes)).toEqual([]);
        expect(onRing(shapes, GUARD_R).length).toBeGreaterThan(0);
      }
    });

    it("breaks still under reduced motion: the guard lit 250 ms, no ring leaving", () => {
      const last = at(12, { reducedMotion: true, guardBeat: { kind: "blocked", at: 12 } });
      const lit = painted(last, 0.1);
      expect(hasPoint(lit)).toBe(true);
      expect(ring(lit)).toEqual([]);
      expect(painted(last, 0.7)).toEqual([]);
    });
  });

  it.each(["monk.shield-guardian", "monk.shielding-hands"])(
    "%s: blooms on each ally it healed, 4 px and 1 per 18 health; a marked-only hit paints nothing",
    (id) => {
      const impact = impactOf(id);
      expect(guardBloom(41)).toBeCloseTo(6.28, 2);
      expect(guardBloom(30)).toBeCloseTo(5.67, 2);
      const air = (hits: ReturnType<typeof hit>[], age: number, reducedMotion = false): Mark[] =>
        marks((painter) => {
          impact.paintAir(painter, strike(age, { hits, reducedMotion }));
          impact.paintGround(painter, strike(age, { hits, reducedMotion }));
        });
      const healed = hit({ damage: 0, healed: 1, healedFor: 41 });
      const grown = air([healed], 0.3);
      expect(Math.max(...grown.map((mark) => mark.width))).toBeCloseTo(guardBloom(41) * 1.4, 5);
      expect(
        air([healed, hit({ damage: 0, healed: 1, healedFor: 41, at: { x: 340, y: 300 } })], 0.3),
      ).toHaveLength(grown.length * 2);
      expect(air([hit({ damage: 0, marked: true })], 0.3)).toEqual([]);
      expect(air([healed], impact.life(strike(0)))).toEqual([]);
      // Reduced motion: the bloom stands whole for its 0.6 s.
      expect(air([healed], 0.05, true)).toEqual(air([healed], 0.5, true));
      expect(air([healed], 0.05, true)).toEqual(grown);
    },
  );

  it.each(SLICE)("%s: holds one still frame under reduced motion, and ends at once", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Mark[] => worn(art, wornAt(id, clock, { reducedMotion: true }));
    expect(still(10.05).length).toBeGreaterThan(0);
    expect(still(10.05)).toEqual(still(14.2));
    expect(still(10.05)).toEqual(worn(art, wornAt(id, 12)));
    if (art.end !== undefined) {
      const ended = marks((painter) => {
        art.end?.paint(painter, at(15.9, { reducedMotion: true }), 0.3);
      });
      expect(ended, id).toEqual([]);
    }
  });

  it.each(BLOCKERS)("%s: holds its flare at full for 250 ms under reduced motion", (id) => {
    const art = bodyArt(id);
    const flared = (clock: number): Mark[] =>
      worn(art, at(clock, { reducedMotion: true, guardBeat: { kind: "blocked", at: 12 } }));
    expect(hasPoint(flared(12.01))).toBe(true);
    expect(flared(12.01)).toEqual(flared(12.2));
  });
});
