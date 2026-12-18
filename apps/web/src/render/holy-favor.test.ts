import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { browOf } from "./favor-drops.js";
import {
  BLAZE,
  CLOSE_SECONDS,
  endBloom,
  LID,
  RAY_FLARED,
  RAY_FROM,
  RAY_TO,
  SEAL,
} from "./holy-favor.js";
import { POUR_HEIGHT } from "./holy-mend.js";
import { VIGIL_CAST } from "./holy-party.js";
import { HOLY_CAST } from "./holy-statuses.js";
import { HOLY_CORE, HOLY_GOLD, HOLY_LIGHT } from "./holy-strikes.js";
import {
  onBodyOf,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyFrame,
  type SignaturePainter,
} from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  marks,
  nearCaster,
  onBody,
  seen,
  statusOf,
  strike,
  type Mark,
} from "./signatures/test-support.js";

/** The slice's twelve and their hooks (#5433). */
const HOOKS = {
  "monk.signet-of-devotion": ["cast", "impact"],
  "monk.divine-healing": ["cast", "impact"],
  "monk.heavens-delight": ["cast", "impact"],
  "monk.blessed-light": ["cast", "impact"],
  "monk.boon-signet": ["cast", "impact", "onBody"],
  "monk.divine-boon": ["cast", "impact", "onBody"],
  "monk.healers-boon": ["cast", "impact", "onBody"],
  "monk.smiters-boon": ["cast", "impact", "onBody"],
  "monk.watchful-healing": ["cast", "impact", "onBody"],
  "monk.watchful-spirit": ["cast", "impact", "onBody"],
  "monk.divine-intervention": ["cast", "impact", "onBody"],
  "monk.unyielding-aura": ["cast", "impact", "onBody"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
const BOONS = [
  "monk.boon-signet",
  "monk.divine-boon",
  "monk.healers-boon",
  "monk.smiters-boon",
] as const;
const WATCHES = [
  "monk.watchful-healing",
  "monk.watchful-spirit",
  "monk.divine-intervention",
  "monk.unyielding-aura",
] as const;
const WORN = [...BOONS, ...WATCHES];

/** The onBody frame's body: radius 14, 14 tall, feet at 200, 300 (test-support's). */
const R = 14;
const BROW = browOf({ x: 200, y: 300 }, 14, R);
/** The Monk beside its target: hand and feet. */
const MONK = { caster: { x: 260, y: 272 }, casterFeet: { x: 260, y: 300 } };

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

function land(age: number, hits: ImpactHit[], at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, { radius: 14, ...MONK, hits, ...at });
}

function paint(id: string, frame: ImpactFrame): (painter: SignaturePainter) => void {
  const art = impactOf(id);
  return (painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  };
}

/** What the worn look paints in `frame`. */
function worn(id: string, frame: OnBodyFrame): Mark[] {
  const art = bodyArt(id);
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

/** What the end paints `t` of the way through. */
function ended(id: string, t: number, at: Partial<OnBodyFrame> = {}): Mark[] {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end`);
  }
  return marks((painter) => end.paint(painter, onBody(20, at), t));
}

/** A circle mark's centre and radius. */
function circle(mark: Mark) {
  const [left, right] = mark.points;
  return { x: ((left?.x ?? 0) + (right?.x ?? 0)) / 2, y: left?.y ?? 0, radius: mark.width };
}

/** The seal's gold disc among `shapes`: the light fill of radius 0.18 r. */
function sealIn(shapes: readonly Mark[], radius = R): Mark | undefined {
  return shapes.find(
    (mark) =>
      mark.name === "fillCircle" &&
      mark.colour === HOLY_LIGHT &&
      Math.abs(mark.width - radius * SEAL) < 1e-9,
  );
}

/** The lid's strokes among `shapes`: its gold arc. */
function lidIn(shapes: readonly Mark[]): Mark | undefined {
  return shapes.find((mark) => mark.name === "strokePoints" && mark.colour === HOLY_GOLD);
}

/** The rays' bright strokes among `shapes`. */
function raysIn(shapes: readonly Mark[]): Mark[] {
  return shapes.filter((mark) => mark.name === "lineBetween" && mark.colour === HOLY_LIGHT);
}

describe("Divine Favor: the favor, the heals, the boons and the watches (#5433)", () => {
  it.each(SLICE)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const signature = signatureOf(id) ?? {};
    const hooks = Object.entries(signature)
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual([...HOOKS[id]]);
    if (id === "monk.unyielding-aura") {
      expect(signature.cast).toBe(VIGIL_CAST);
    } else if (id !== "monk.heavens-delight") {
      expect(signature.cast).toBe(HOLY_CAST);
    }
  });

  it.each(WORN)("%s: its own status wears the look", (id) => {
    expect(onBodyOf(statusOf(id))?.skillId).toBe(id);
  });

  it.each(WORN)("%s: wears the seal at the brow, every mark inside r+6", (id) => {
    const frame = onBody(12);
    const shapes = worn(id, frame);
    const found = sealIn(shapes);
    expect(found).toBeDefined();
    expect(found === undefined ? undefined : circle(found)).toMatchObject({ x: BROW.x, y: BROW.y });
    const box = bodyArt(id).bounds(200, 300, 14, R);
    for (const point of shapes.flatMap((mark) => mark.points)) {
      expect(point.x).toBeGreaterThanOrEqual(box.left);
      expect(point.x).toBeLessThanOrEqual(box.right);
      expect(point.y).toBeGreaterThanOrEqual(box.top);
      expect(point.y).toBeLessThanOrEqual(box.bottom);
      expect(Math.hypot(point.x - 200, point.y - (300 - 14 * 0.4))).toBeLessThanOrEqual(R + 6);
    }
  });

  it.each(BOONS)("%s: wears the boon's two rays toward the shoulders, no lid", (id) => {
    const shapes = worn(id, onBody(12));
    expect(lidIn(shapes)).toBeUndefined();
    const ends = raysIn(shapes)
      .map((mark) => mark.points)
      .sort((a, b) => (a[0]?.x ?? 0) - (b[0]?.x ?? 0));
    expect(ends).toHaveLength(2);
    const centreY = 300 - 14 * 0.4;
    for (const [index, side] of [-1, 1].entries()) {
      const [from, to] = ends[index] ?? [];
      expect(from?.x).toBeCloseTo(200 + side * R * RAY_FROM.x);
      expect(from?.y).toBeCloseTo(centreY + R * RAY_FROM.y);
      expect(to?.x).toBeCloseTo(200 + side * R * RAY_TO.x);
      expect(to?.y).toBeCloseTo(centreY + R * RAY_TO.y);
    }
  });

  it.each(WATCHES)("%s: wears the eye, the lid an arc over the seal, no rays", (id) => {
    const shapes = worn(id, onBody(12));
    expect(raysIn(shapes)).toEqual([]);
    const arc = lidIn(shapes);
    expect(arc).toBeDefined();
    for (const point of arc?.points ?? []) {
      expect(point.y).toBeLessThan(BROW.y + 1e-9);
      expect(Math.hypot(point.x - BROW.x, point.y - BROW.y)).toBeCloseTo(R * LID);
    }
  });

  it("breathes under Watchful Healing and parks one mote under Watchful Spirit", () => {
    const motes = (id: string, clock: number) =>
      worn(id, onBody(clock, { endsAt: null, startedAt: null })).filter(
        (mark) => mark.name === "fillCircle" && mark.width === 1.1,
      );
    expect(motes("monk.watchful-healing", 12.3).length).toBeGreaterThan(0);
    expect(motes("monk.watchful-spirit", 12)).toHaveLength(1);
    expect(motes("monk.watchful-spirit", 12.7).map(circle)).toEqual(
      motes("monk.watchful-spirit", 12).map(circle),
    );
    expect(motes("monk.divine-intervention", 12)).toEqual([]);
  });

  it.each(WATCHES)("%s: its end drops the lid flat over the seal and fades with it", (id) => {
    expect(bodyArt(id).end?.seconds).toBe(CLOSE_SECONDS);
    const open = lidIn(ended(id, 0));
    const shut = lidIn(ended(id, 0.3));
    expect(Math.min(...(open?.points ?? []).map((point) => point.y))).toBeLessThan(BROW.y - 2);
    for (const point of shut?.points ?? []) {
      expect(point.y).toBeCloseTo(BROW.y);
    }
    expect((lidIn(ended(id, 0.9))?.alpha ?? 0) < (shut?.alpha ?? 0)).toBe(true);
    expect(ended(id, 1)).toEqual([]);
  });

  it.each(WATCHES)("%s: under reduced motion closes in one step, lid flat and whole", (id) => {
    const shut = lidIn(ended(id, 0, { reducedMotion: true }));
    expect(shut?.alpha).toBeCloseTo(0.95);
    for (const point of shut?.points ?? []) {
      expect(point.y).toBeCloseTo(BROW.y);
    }
  });

  it.each(BOONS)("%s: its end dims the seal; gone at once under reduced motion", (id) => {
    const early = sealIn(ended(id, 0.1));
    const late = sealIn(ended(id, 0.8));
    expect((late?.alpha ?? 0) < (early?.alpha ?? 0)).toBe(true);
    expect(ended(id, 0.5, { reducedMotion: true })).toEqual([]);
  });

  it("lets four motes leave upward as Divine Boon ends", () => {
    const motes = (t: number) =>
      ended("monk.divine-boon", t).filter(
        (mark) => mark.width === 0.9 && mark.name === "fillCircle",
      );
    expect(motes(0.5)).toHaveLength(4);
    const rise = (t: number) => Math.max(...motes(t).map((mark) => circle(mark).y));
    expect(rise(0.7)).toBeLessThan(rise(0.2));
  });

  it("sizes the end bloom 4 u and 1 more per 18 health, capped at 14 u", () => {
    expect(endBloom(51)).toBeCloseTo(4 + 51 / 18);
    expect(endBloom(150)).toBeCloseTo(4 + 150 / 18);
    expect(endBloom(197)).toBe(14);
  });

  it.each(["monk.watchful-healing", "monk.watchful-spirit", "monk.divine-intervention"])(
    "%s: blooms only on an unmarked healed hit: the trigger heal, never the cast",
    (id) => {
      const cast = land(0.3, [hit({ damage: 0, marked: true, healed: 0, favor: 38 })]);
      expect(seen(paint(id, cast))).toEqual([]);
      const expired = land(0.3, [hit({ damage: 0 })]);
      expect(seen(paint(id, expired))).toEqual([]);
      const paidOut = land(0.3, [hit({ damage: 0, healed: 1, healedFor: 102 })]);
      const discs = marks(paint(id, paidOut)).filter((mark) => mark.colour === HOLY_LIGHT);
      expect(discs.some((mark) => Math.abs(mark.width - endBloom(102)) < 1)).toBe(true);
    },
  );

  it("blazes at the brow only for Divine Intervention, at the ladder's top", () => {
    const paidOut = (id: string) =>
      marks(paint(id, land(0.1, [hit({ damage: 0, healed: 1, healedFor: 197 })]))).filter(
        (mark) => mark.colour === HOLY_CORE && mark.name === "lineBetween",
      );
    const rays = paidOut("monk.divine-intervention");
    expect(rays).toHaveLength(6);
    const brow = browOf({ x: 300, y: 300 }, 28, 14);
    for (const ray of rays) {
      expect(ray.points[0]).toEqual(brow);
    }
    expect(paidOut("monk.watchful-spirit")).toEqual([]);
    expect(paidOut("monk.watchful-healing")).toEqual([]);
    const flash = marks(
      paint("monk.divine-intervention", land(0.2, [hit({ damage: 0, healed: 1, healedFor: 197 })])),
    ).find((mark) => mark.colour === HOLY_LIGHT && Math.abs(mark.width - 14 * BLAZE) < 1e-9);
    expect(flash === undefined ? undefined : circle(flash)).toMatchObject(brow);
  });

  it("lands Boon Signet as a signet's pour, and pays a bloom and the rays' flare at the Monk's brow", () => {
    const art = impactOf("monk.boon-signet");
    const cast = land(0.3, [
      hit({ damage: 0, healed: 1, healedFor: 68 }),
      hit({ at: MONK.casterFeet, damage: 0, marked: true }),
    ]);
    const pour = marks(paint("monk.boon-signet", cast)).filter(
      (mark) =>
        mark.name === "fillPoints" &&
        Math.min(...mark.points.map((p) => p.y)) < 300 - POUR_HEIGHT * 0.5,
    );
    expect(pour.length).toBeGreaterThan(0);
    const payoff = land(0.15, [hit({ damage: 0, healed: 1, healedFor: 84 })]);
    const flared = raysIn(marks(paint("monk.boon-signet", payoff)));
    expect(flared).toHaveLength(2);
    const reach = Math.max(...flared.map((mark) => Math.abs((mark.points[1]?.x ?? 0) - 260)));
    expect(reach).toBeCloseTo(14 * RAY_FLARED);
    // Its flare is inside its caster bounds.
    expect(nearCaster(art, payoff, 20).outside).toEqual([]);
    // No pour on the payoff: the bloom with no light from the sky.
    expect(
      marks(paint("monk.boon-signet", payoff)).filter(
        (mark) =>
          mark.name === "fillPoints" &&
          Math.min(...mark.points.map((p) => p.y)) < 300 - POUR_HEIGHT * 0.5,
      ),
    ).toEqual([]);
    // With the Monk out of view: the bloom, and no flare.
    const away = land(0.15, [hit({ damage: 0, healed: 1, healedFor: 84 })], {
      caster: undefined,
      casterFeet: undefined,
    });
    const shapes = marks(paint("monk.boon-signet", away));
    expect(raysIn(shapes)).toEqual([]);
    expect(shapes.length).toBeGreaterThan(0);
  });

  it("pays Divine Boon's trigger heal with a 6.8 u bloom; Healer's and Smiter's Boons pay nothing", () => {
    const payoff = land(0.3, [hit({ damage: 0, healed: 1, healedFor: 51 })]);
    const discs = marks(paint("monk.divine-boon", payoff)).filter(
      (mark) => mark.colour === HOLY_LIGHT && mark.name === "fillCircle",
    );
    expect(discs.some((mark) => Math.abs(mark.width - endBloom(51)) < 1)).toBe(true);
    expect(raysIn(marks(paint("monk.divine-boon", payoff)))).toHaveLength(2);
    for (const id of ["monk.healers-boon", "monk.smiters-boon"]) {
      expect(seen(paint(id, payoff))).toEqual([]);
      expect(seen(paint(id, land(0.1, [hit({ damage: 0, marked: true, favor: 38 })])))).toEqual([]);
    }
  });

  it("stands the flare out at full under reduced motion", () => {
    const payoff = land(0.5, [hit({ damage: 0, healed: 1, healedFor: 51 })], {
      reducedMotion: true,
    });
    const reach = Math.max(
      ...raysIn(marks(paint("monk.divine-boon", payoff))).map((mark) =>
        Math.abs((mark.points[1]?.x ?? 0) - 260),
      ),
    );
    expect(reach).toBeCloseTo(14 * RAY_FLARED);
  });

  it("spills Divine Healing from the Monk's feet and pours Heaven's Delight from one source over it", () => {
    const hits = [
      hit({ at: MONK.casterFeet, damage: 0, healed: 1, healedFor: 51 }),
      hit({ damage: 0, healed: 1, healedFor: 51 }),
    ];
    const spill = marks(paint("monk.divine-healing", land(0.3, hits)));
    const delight = marks(paint("monk.heavens-delight", land(0.3, hits)));
    // The spill lies on the floor round the Monk's feet; the Delight's source is 46 u over them.
    expect(spill.some((mark) => mark.points.every((point) => point.y > 280))).toBe(true);
    expect(
      delight.some((mark) =>
        mark.points.some((point) => point.y <= 300 - 46 + 0.01 && point.x === 260),
      ),
    ).toBe(true);
    expect(seen(paint("monk.heavens-delight", land(0.3, [hit({ damage: 0 })])))).toEqual([]);
  });

  it("wipes Blessed Light's condition and lifts its hex beside the pour", () => {
    const both = marks(
      paint(
        "monk.blessed-light",
        land(0.2, [hit({ damage: 0, healed: 1, healedFor: 98, removed: 2, removedHexes: 1 })]),
      ),
    );
    const plain = marks(
      paint("monk.blessed-light", land(0.2, [hit({ damage: 0, healed: 1, healedFor: 98 })])),
    );
    expect(both.length).toBeGreaterThan(plain.length);
  });

  it("raises Unyielding Aura's ally in the column", () => {
    const risen = seen(
      paint("monk.unyielding-aura", land(0.3, [hit({ damage: 0, raised: true, marked: true })])),
    );
    expect(risen.length).toBeGreaterThan(0);
    expect(
      seen(paint("monk.unyielding-aura", land(0.3, [hit({ damage: 0, marked: true })]))),
    ).toEqual([]);
  });
});
