import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { chestOf } from "./air-strikes.js";
import { HOLY_CORE, HOLY_MOTE } from "./holy-strikes.js";
import { answerBloom, END_SECONDS, fillOf, heartSide, LAMP } from "./holy-worn.js";
import {
  onBodyOf,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
  type SignaturePainter,
} from "./skill-signatures.js";
import { bodyArt, hit, onBody, statusOf, strike } from "./signatures/test-support.js";

/** The board's thirteen, and the hooks the card gives each. */
const HOOKS = {
  "monk.healing-breeze": ["cast", "onBody"],
  "monk.mending": ["cast", "onBody"],
  "monk.vigorous-spirit": ["cast", "impact", "onBody"],
  "monk.patient-spirit": ["cast", "impact", "onBody"],
  "monk.live-vicariously": ["cast", "impact", "onBody"],
  "monk.dwaynas-sorrow": ["cast", "impact", "onBody"],
  "monk.healers-covenant": ["onBody"],
  "monk.spotless-mind": ["cast", "impact", "onBody"],
  "monk.spotless-soul": ["cast", "impact", "onBody"],
  "monk.healing-hands": ["cast", "impact", "onBody"],
  "monk.healing-seed": ["cast", "impact", "onBody"],
  "monk.restful-breeze": ["cast", "onBody"],
  "monk.supportive-spirit": ["cast", "impact", "onBody"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
const KEPT = ["monk.mending", "monk.live-vicariously", "monk.healers-covenant"];
const ENDS = [
  "monk.healing-breeze",
  "monk.mending",
  "monk.patient-spirit",
  "monk.dwaynas-sorrow",
  "monk.spotless-mind",
  "monk.spotless-soul",
  "monk.restful-breeze",
];
const ANSWERS = SLICE.filter((id) => (HOOKS[id] as readonly string[]).includes("impact"));
const HEALS = ANSWERS.filter((id) => !id.startsWith("monk.spotless"));
const SPOTLESS = ["monk.spotless-mind", "monk.spotless-soul"];

/** One fill or stroke: its kind, colour, alpha and the box it covers. */
interface Mark {
  readonly name: string;
  readonly colour: number;
  readonly alpha: number;
  readonly radius: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** A painter keeping every seen shape with its colour and box; a line by its width. */
function marks(paint: (painter: SignaturePainter) => void): Mark[] {
  const out: Mark[] = [];
  let fill = { colour: 0, alpha: 1 };
  let line = { colour: 0, alpha: 1, width: 1 };
  const box = (
    name: string,
    style: { colour: number; alpha: number },
    xs: number[],
    ys: number[],
    pad = 0,
    radius = 0,
  ): void => {
    out.push({
      name,
      ...style,
      radius,
      left: Math.min(...xs) - pad,
      right: Math.max(...xs) + pad,
      top: Math.min(...ys) - pad,
      bottom: Math.max(...ys) + pad,
    });
  };
  const painter: SignaturePainter = {
    fillStyle: (colour, alpha) => {
      fill = { colour, alpha };
    },
    lineStyle: (width, colour, alpha) => {
      line = { colour, alpha, width };
    },
    fillCircle: (x, y, r) => box("fillCircle", fill, [x], [y], r, r),
    fillTriangle: (x0, y0, x1, y1, x2, y2) => box("fillTriangle", fill, [x0, x1, x2], [y0, y1, y2]),
    fillPoints: (points) =>
      box(
        "fillPoints",
        fill,
        points.map((p) => p.x),
        points.map((p) => p.y),
      ),
    strokePoints: (points) =>
      box(
        "strokePoints",
        line,
        points.map((p) => p.x),
        points.map((p) => p.y),
        line.width / 2,
      ),
    lineBetween: (x0, y0, x1, y1) => box("lineBetween", line, [x0, x1], [y0, y1], line.width / 2),
    strokeCircle: (x, y, r) => box("strokeCircle", line, [x], [y], r + line.width / 2, r),
  };
  paint(painter);
  return out.filter((mark) => mark.alpha > 0.001);
}

/** A body 28 tall, radius 14, at (200, 300); a kept status with no start or end. */
function at(id: string, clock: number, more: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(clock, {
    tall: 28,
    ...(KEPT.includes(id) ? { startedAt: null, endsAt: null } : {}),
    ...more,
  });
}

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
function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}
function struck(id: string, frame: ImpactFrame): Mark[] {
  const impact = impactOf(id);
  return marks((painter) => {
    impact.paintGround(painter, frame);
    impact.paintAir(painter, frame);
  });
}
function motesIn(shapes: readonly Mark[]): number {
  return shapes.filter((mark) => mark.name === "fillCircle" && mark.colour === HOLY_MOTE).length;
}

describe("Healing Prayers' enchantments (#5371)", () => {
  it.each(SLICE)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const hooks = Object.entries(signatureOf(id) ?? {})
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual([...HOOKS[id]].sort());
  });

  it("wears each look on the body of the skill that applies it, with an end beat where the card has one", () => {
    for (const id of SLICE) {
      expect(onBodyOf(statusOf(id))?.skillId, id).toBe(id);
      expect(bodyArt(id).end !== undefined, id).toBe(ENDS.includes(id));
    }
  });

  it("gives each mark a look of its own", () => {
    const looks = SLICE.map((id) => JSON.stringify(worn(id, at(id, 12))));
    expect(new Set(looks).size).toBe(SLICE.length);
  });

  it.each(SLICE)("%s: keeps everything worn over the body inside r+6, and its end too", (id) => {
    const reach = 14 + 6;
    const inside = (shapes: readonly Mark[]): void => {
      for (const mark of shapes) {
        expect(mark.left, id).toBeGreaterThanOrEqual(200 - reach - 1e-9);
        expect(mark.right, id).toBeLessThanOrEqual(200 + reach + 1e-9);
        expect(mark.top, id).toBeGreaterThanOrEqual(300 - 28 - reach - 1e-9);
        expect(mark.bottom, id).toBeLessThanOrEqual(300 + reach + 1e-9);
      }
    };
    for (const clock of [10.1, 11, 12.37, 15.9]) {
      for (const reducedMotion of [false, true]) {
        const frame = at(id, clock, { reducedMotion });
        inside(over(id, frame));
        const end = bodyArt(id).end;
        for (const t of [0, 0.3, 0.7, 1]) {
          inside(marks((painter) => end?.paint(painter, frame, t)));
        }
      }
    }
  });

  it("lays only the cradle under the body", () => {
    for (const id of SLICE) {
      const under = marks((painter) => bodyArt(id).paintUnder(painter, at(id, 12)));
      expect(under.length > 0, id).toBe(id === "monk.supportive-spirit");
    }
  });

  it("breathes 2, 4 and 5 motes for Mending, Healing Breeze and Restful Breeze", () => {
    const count = (id: string, clock: number, reducedMotion = false): number =>
      motesIn(over(id, at(id, clock, { reducedMotion })));
    for (const clock of [11, 12.3, 13.71]) {
      expect(count("monk.mending", clock)).toBe(2);
      expect(count("monk.healing-breeze", clock)).toBe(4);
      expect(count("monk.restful-breeze", clock)).toBe(5);
    }
  });

  it("rises the breezes' motes and parks Restful Breeze's", () => {
    const shapes = (id: string, clock: number): string => JSON.stringify(over(id, at(id, clock)));
    expect(shapes("monk.healing-breeze", 12)).not.toBe(shapes("monk.healing-breeze", 12.4));
    expect(shapes("monk.mending", 12)).not.toBe(shapes("monk.mending", 12.4));
    expect(shapes("monk.restful-breeze", 12)).toBe(shapes("monk.restful-breeze", 12.4));
  });

  it("holds every look still under reduced motion, each breath parked", () => {
    for (const id of SLICE) {
      if (id === "monk.patient-spirit") {
        continue;
      }
      const still = (clock: number): string =>
        JSON.stringify(worn(id, at(id, clock, { reducedMotion: true })));
      expect(still(12), id).toBe(still(14.3));
    }
    const parked = (id: string): string =>
      JSON.stringify(
        over(id, at(id, 12, { reducedMotion: true })).map(({ left, top }) => [left, top]),
      );
    // Breeze's four parked motes sit as Restful's five would, spread the same way.
    expect(
      motesIn(over("monk.healing-breeze", at("monk.healing-breeze", 12, { reducedMotion: true }))),
    ).toBe(4);
    expect(parked("monk.healing-breeze")).not.toBe(parked("monk.mending"));
  });

  it("fills Patient Spirit's ring from empty to full over its life, and never a kept one", () => {
    expect(fillOf(at("monk.patient-spirit", 10))).toBe(0);
    expect(fillOf(at("monk.patient-spirit", 13))).toBeCloseTo(0.5);
    expect(fillOf(at("monk.patient-spirit", 16))).toBe(1);
    expect(fillOf(at("monk.patient-spirit", 17))).toBe(1);
    expect(fillOf(at("monk.patient-spirit", 13, { startedAt: null, endsAt: null }))).toBe(0);
    // The lit part grows: its core fill reaches higher up the ring as it fills.
    const lamp = heartSide({ x: 200, y: 300 }, 28, 14);
    const level = (clock: number): number =>
      Math.min(
        ...over("monk.patient-spirit", at("monk.patient-spirit", clock))
          .filter((mark) => mark.name === "fillPoints" && mark.colour === HOLY_CORE)
          .map((mark) => mark.top),
      );
    expect(level(11)).toBeGreaterThan(level(13));
    expect(level(13)).toBeGreaterThan(level(15.9));
    expect(level(15.9)).toBeGreaterThan(lamp.y - 14 * LAMP);
  });

  it("sizes the answer's bloom 4 and 1 per 18 health: 5 for 17, 6.3 for 41, 9.7 for 102", () => {
    expect(answerBloom(17)).toBeCloseTo(4.94, 2);
    expect(answerBloom(41)).toBeCloseTo(6.28, 2);
    expect(answerBloom(102)).toBeCloseTo(9.67, 2);
    for (const healedFor of [17, 41, 102]) {
      const body = hit({ healed: 1, healedFor, damage: 0 });
      const chest = chestOf(body);
      const core = struck("monk.vigorous-spirit", strike(0.3, { hits: [body], radius: 14 })).filter(
        (mark) =>
          mark.name === "fillCircle" &&
          mark.colour === HOLY_CORE &&
          Math.abs(mark.left + mark.radius - chest.x) < 1e-9 &&
          Math.abs(mark.top + mark.radius - chest.y) < 1e-9,
      );
      expect(core.map((mark) => mark.radius)).toContainEqual(
        expect.closeTo(answerBloom(healedFor) * 0.55, 6),
      );
    }
  });

  it.each(HEALS)("%s: answers only a hit it healed: nothing for the cast's marked hit", (id) => {
    const quiet = [
      hit({ marked: true, damage: 0 }),
      hit({ damage: 1 }),
      hit({ healed: 0, healedFor: 0, damage: 0, removed: 1 }),
    ];
    for (const body of quiet) {
      for (const age of [0, 0.2, 0.5]) {
        expect(struck(id, strike(age, { hits: [body], radius: 14 })), id).toEqual([]);
      }
    }
    expect(
      struck(id, strike(0.2, { hits: [hit({ healed: 1, healedFor: 30 })] })).length,
    ).toBeGreaterThan(0);
  });

  it.each(SPOTLESS)("%s: lifts only what a pulse took off: nothing for removed 0", (id) => {
    for (const body of [hit({ marked: true, damage: 0 }), hit({ healed: 1, healedFor: 20 })]) {
      expect(struck(id, strike(0.2, { hits: [body], radius: 14 }))).toEqual([]);
    }
    expect(
      struck(id, strike(0.2, { hits: [hit({ removed: 1, damage: 0 })] })).length,
    ).toBeGreaterThan(0);
  });

  it.each(ANSWERS)(
    "%s: ends its answer with the heal's 0.6 s and holds its bloom frame under reduced motion",
    (id) => {
      const impact = impactOf(id);
      const frame = strike(0, {
        hits: [hit({ healed: 1, healedFor: 41, removed: 1 })],
        reducedMotion: true,
      });
      expect(impact.life(frame)).toBeCloseTo(0.6);
      const still = (age: number): string => JSON.stringify(struck(id, { ...frame, age }));
      expect(still(0.05)).toBe(still(0.5));
      expect(struck(id, { ...frame, age: 0.3 }).length).toBeGreaterThan(0);
    },
  );

  it("pools only Patient Spirit's burst", () => {
    const ground = (id: string): number => {
      const impact = impactOf(id);
      return marks((painter) =>
        impact.paintGround(painter, strike(0.25, { hits: [hit({ healed: 1, healedFor: 102 })] })),
      ).length;
    };
    for (const id of HEALS) {
      const expected = id === "monk.patient-spirit" || id === "monk.supportive-spirit";
      expect(ground(id) > 0, id).toBe(expected);
    }
  });

  it("carries Healing Seed's motes from the first body healed to the others", () => {
    const first = hit({ healed: 1, healedFor: 25, at: { x: 300, y: 300 } });
    const ally = hit({ healed: 1, healedFor: 25, at: { x: 360, y: 300 } });
    const alone = struck("monk.healing-seed", strike(0.2, { hits: [first] }));
    const shared = struck("monk.healing-seed", strike(0.2, { hits: [first, ally] }));
    const between = shared.filter(
      (mark) => mark.colour === HOLY_MOTE && mark.left > 315 && mark.right < 345,
    );
    expect(between.length).toBeGreaterThan(0);
    expect(alone.filter((mark) => mark.left > 315 && mark.right < 345)).toEqual([]);
  });

  it("fades Dwayna's Sorrow's tear in place as its end: nothing falls", () => {
    const end = bodyArt("monk.dwaynas-sorrow").end;
    const frame = at("monk.dwaynas-sorrow", 20);
    const lowest = (t: number): number =>
      Math.max(...marks((painter) => end?.paint(painter, frame, t)).map((mark) => mark.bottom));
    expect(lowest(0)).toBeLessThan(frame.at.y);
    for (const t of [0.25, 0.5, 0.9]) {
      expect(lowest(t)).toBeLessThanOrEqual(lowest(0) + 1e-9);
    }
    expect(END_SECONDS).toBeCloseTo(0.6);
  });
});
