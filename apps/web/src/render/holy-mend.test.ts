import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { HEX_COLOUR } from "./body-rings.js";
import {
  BANKED_DARK,
  BANKED_SECONDS,
  HEAL_SECONDS,
  POUR_HEIGHT,
  POUR_NARROW,
  POUR_WIDE,
  pourWidth,
} from "./holy-mend.js";
import { HOLY_MOTE } from "./holy-strikes.js";
import {
  signatureOf,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type SignaturePainter,
} from "./skill-signatures.js";
import { type Shapes, hit, nearCaster, recorder, seen, strike } from "./signatures/test-support.js";

/** The slice's thirteen, and whether each lands on an ally its heal found with nothing to do (#5368). */
const EMPTY_TARGET = {
  "monk.orison-of-healing": true,
  "monk.word-of-healing": true,
  "monk.dwaynas-kiss": true,
  "monk.heal-other": true,
  "monk.cure-hex": true,
  "monk.words-of-comfort": true,
  "monk.healing-whisper": false,
  "monk.jameis-gaze": true,
  "monk.glimmer-of-light": false,
  "monk.healing-light": true,
  "monk.ethereal-light": false,
  "monk.gift-of-health": true,
  "monk.healing-touch": true,
} as const;
const SLICE = Object.keys(EMPTY_TARGET) as (keyof typeof EMPTY_TARGET)[];
const POURS = SLICE.filter((id) => EMPTY_TARGET[id] && id !== "monk.cure-hex");

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

/** A body a heal did something to: 110 health in one event, standing at 300, 300, 28 tall. */
function healed(at: Partial<ImpactHit> = {}): ImpactHit {
  return hit({ damage: 0, healed: 1, healedFor: 110, ...at });
}

/** The same body, found full: every count 0. */
const EMPTY = hit({ damage: 0 });

/** The Monk: its hand and feet. */
const MONK = { caster: { x: 200, y: 260 }, casterFeet: { x: 200, y: 281 } };

/** A heal's frame `age` s after it landed, its Monk's hand gone unless given. */
function heal(age: number, at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, {
    radius: 14,
    caster: undefined,
    casterFeet: undefined,
    hits: [healed()],
    ...at,
  });
}

function everything(art: ImpactArt, frame: ImpactFrame): Shapes {
  return seen((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

function air(art: ImpactArt, frame: ImpactFrame): Shapes {
  return seen((painter) => {
    art.paintAir(painter, frame);
  });
}

/** The highest point a shape reaches, world px. */
function topOf(shape: Shapes[number]): number {
  const [, cy = 0, round = 0] = shape.args;
  if (shape.name === "fillCircle" || shape.name === "strokeCircle") {
    return cy - round;
  }
  if (shape.name === "lineBetween") {
    return Math.min(shape.args[1] ?? 0, shape.args[3] ?? 0);
  }
  return Math.min(...shape.args.filter((_, index) => index % 2 === 1));
}

/** A pour band: one of the soft quads standing on the chest. */
function isBand(shape: Shapes[number]): boolean {
  return shape.name === "fillPoints" && shape.args.length === 8;
}

/** The widest band's edge on the chest, px: the pour's width. */
function pourAcross(shapes: Shapes): number {
  const bands = shapes.filter(isBand);
  const chest = Math.max(...bands.map((shape) => shape.args[1] ?? 0));
  return Math.max(
    0,
    ...bands
      .filter((shape) => shape.args[1] === chest)
      .map((shape) => (shape.args[2] ?? 0) - (shape.args[0] ?? 0)),
  );
}

function cast(clock: number, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 100, y: 90 },
    feet: { x: 100, y: 110 },
    beat: { phase: "casting", skillId: "x", progress: (clock % 2) / 2, seconds: 2 },
    corpses: [],
    facing: { x: 1, y: 0 },
    clock,
    reducedMotion: false,
    seed: 3,
    ...at,
  };
}

describe("Healing Prayers' direct heals (#5368)", () => {
  it.each(SLICE)("%s: is a real skill with a cast and an impact, and nothing else", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const hooks = Object.entries(signatureOf(id) ?? {})
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual(["cast", "impact"]);
    expect(impactOf(id).emptyTarget === true).toBe(EMPTY_TARGET[id]);
  });

  it("sizes the pour by the ladder: 7 px at 70 or less, 14 at 150 or more, straight between", () => {
    expect(pourWidth(40)).toBe(POUR_NARROW);
    expect(pourWidth(70)).toBe(7);
    expect(pourWidth(110)).toBeCloseTo(10.5);
    expect(pourWidth(150)).toBe(14);
    expect(pourWidth(400)).toBe(POUR_WIDE);
    const orison = impactOf("monk.orison-of-healing");
    const across = (healedFor: number): number =>
      pourAcross(air(orison, heal(0.3, { hits: [healed({ healedFor })] })));
    expect(across(70)).toBeCloseTo(7);
    expect(across(110)).toBeCloseTo(10.5);
    expect(across(150)).toBeCloseTo(14);
    expect(across(179)).toBeCloseTo(14);
  });

  it.each(SLICE)("%s: plays its 0.6 s on a healed body, and is gone after", (id) => {
    const art = impactOf(id);
    const playing = { ...MONK, hits: [healed({ removed: 1 })] };
    expect(everything(art, heal(0.05, playing)).length).toBeGreaterThan(0);
    expect(everything(art, heal(0.3, playing)).length).toBeGreaterThan(0);
    for (const age of [HEAL_SECONDS, 0.8, 1.5]) {
      expect(everything(art, heal(age)), `${id} at ${String(age)} s`).toEqual([]);
      expect(everything(art, heal(age, { reducedMotion: true })), `${id} still`).toEqual([]);
    }
    expect(art.life(heal(0))).toBe(id === "monk.gift-of-health" ? BANKED_SECONDS : HEAL_SECONDS);
  });

  it.each(SLICE)(
    "%s: under reduced motion holds the land frame for the heal's 0.6 s, then cuts",
    (id) => {
      const art = impactOf(id);
      const still = (age: number): Shapes => everything(art, heal(age, { reducedMotion: true }));
      expect(still(0.05).length).toBeGreaterThan(0);
      expect(still(0.05)).toEqual(still(0.3));
      expect(still(0.05)).toEqual(still(0.59));
      expect(still(0.6)).toEqual([]);
    },
  );

  it.each(SLICE)(
    "%s: reaches no higher than r+6 over the body's top, but for the pour standing as sky",
    (id) => {
      const art = impactOf(id);
      for (const tall of [14, 28]) {
        for (const reducedMotion of [false, true]) {
          for (const age of [0.02, 0.1, 0.2, 0.3, 0.4, 0.5]) {
            const target = healed({ tall, removed: 1 });
            const shapes = everything(art, heal(age, { hits: [target], reducedMotion }));
            const chest = target.at.y - tall * 0.55;
            for (const shape of shapes) {
              const top = topOf(shape);
              const what = `${id} ${shape.name} tall ${String(tall)} at ${String(age)} s`;
              if (top >= 300 - tall - 6) {
                continue;
              }
              // The pour, and the dashes and motes of Ethereal Light's column, which is one.
              const column =
                isBand(shape) ||
                (id === "monk.ethereal-light" &&
                  Math.abs((shape.args[0] ?? 0) - target.at.x) <= POUR_WIDE);
              expect(column, what).toBe(true);
              expect(top, what).toBeGreaterThanOrEqual(chest - POUR_HEIGHT * 1.01);
            }
          }
        }
      }
    },
  );

  it.each(POURS)("%s: an empty hit is a faint narrow pour and nothing more", (id) => {
    const art = impactOf(id);
    const frame = heal(0.3, { hits: [EMPTY] });
    expect(seen((painter) => art.paintGround(painter, frame))).toEqual([]);
    const shapes = air(art, frame);
    expect(shapes.length).toBeGreaterThan(0);
    expect(shapes.every(isBand)).toBe(true);
    expect(pourAcross(shapes)).toBeCloseTo(POUR_NARROW);
    const full = air(impactOf("monk.orison-of-healing"), heal(0.3, { hits: [healed()] }));
    const brightest = (list: Shapes): number => Math.max(...list.map((shape) => shape.alpha));
    expect(brightest(shapes)).toBeCloseTo(brightest(full.filter(isBand)) / 3);
  });

  it.each(SLICE.filter((id) => !EMPTY_TARGET[id]))("%s: draws nothing on an empty hit", (id) => {
    expect(everything(impactOf(id), heal(0.3, { hits: [EMPTY] }))).toEqual([]);
  });

  it.each(SLICE)("%s: a cast draws as it grows, and holds still under reduced motion", (id) => {
    const art = signatureOf(id)?.cast;
    if (art === undefined) {
      throw new Error(`${id} has no cast`);
    }
    const paint = (frame: CastFrame) => (painter: SignaturePainter) => {
      art.paintGround(painter, frame);
      art.paintAir(painter, frame);
    };
    expect(seen(paint(cast(1))).length).toBeGreaterThan(0);
    expect(seen(paint(cast(0.4, { reducedMotion: true })))).toEqual(
      seen(paint(cast(1.3, { reducedMotion: true }))),
    );
  });
});

describe("each heal's own case (#5368)", () => {
  const monk = MONK;
  const strokes = (shapes: Shapes): number =>
    shapes.filter((shape) => shape.name === "strokePoints").length;

  it("speaks Word of Healing in two arcs, and three on its bonus's second heal", () => {
    const art = impactOf("monk.word-of-healing");
    const arcs = (count: number): number =>
      strokes(air(art, heal(0.2, { ...monk, hits: [healed({ healed: count })] })));
    expect(arcs(1)).toBe(2);
    expect(arcs(2)).toBe(3);
  });

  it("lays Words of Comfort's shawl in one arc, and a second inside it on its bonus", () => {
    const art = impactOf("monk.words-of-comfort");
    const arcs = (count: number): number =>
      strokes(air(art, heal(0.2, { hits: [healed({ healed: count })] })));
    expect(arcs(1)).toBe(1);
    expect(arcs(2)).toBe(2);
    // No column: the shawl is not a pour.
    expect(air(art, heal(0.2)).filter(isBand)).toEqual([]);
  });

  it("shatters Cure Hex's pane on a removal, pours only on a heal, and misses into the sky", () => {
    const art = impactOf("monk.cure-hex");
    const painted = (target: ImpactHit, age: number) => {
      const painter = recorder();
      const frame = heal(age, { hits: [target] });
      art.paintGround(painter, frame);
      art.paintAir(painter, frame);
      return painter.shapes;
    };
    const violet = (target: ImpactHit, age: number): number =>
      painted(target, age).filter((shape) => shape.colour === HEX_COLOUR).length;
    const bands = (target: ImpactHit, age: number): number =>
      painted(target, age).filter((shape) => shape.name === "fillPoints" && shape.args[0] === 4)
        .length;
    const cured = healed({ removed: 1, healedFor: 86 });
    expect(violet(cured, 0.1)).toBeGreaterThan(0);
    expect(violet(cured, 0.25)).toBeGreaterThan(0);
    expect(bands(cured, 0.35)).toBeGreaterThan(0);
    // A hex off a full-health ally: the pane, no pour.
    const stripped = hit({ damage: 0, removed: 1 });
    expect(violet(stripped, 0.1)).toBeGreaterThan(0);
    expect(bands(stripped, 0.35)).toBe(0);
    // The miss: no violet, no pour, a brightening high over the chest.
    expect(violet(EMPTY, 0.2)).toBe(0);
    const sky = air(art, heal(0.2, { hits: [EMPTY] }));
    expect(sky.length).toBeGreaterThan(0);
    expect(sky.every((shape) => shape.name === "fillCircle" && topOf(shape) < 260)).toBe(true);
  });

  it("threads Healing Light's three motes back to the Monk only on energy", () => {
    const art = impactOf("monk.healing-light");
    const returning = (energy: boolean): number => {
      const painter = recorder();
      art.paintAir(painter, heal(0.45, { ...monk, energy }));
      return painter.shapes.filter(
        (shape) =>
          shape.name === "fillCircle" && shape.colour === HOLY_MOTE && (shape.args[0] ?? 0) < 280,
      ).length;
    };
    expect(returning(false)).toBe(0);
    expect(returning(true)).toBeGreaterThan(0);
    expect(returning(true)).toBeLessThanOrEqual(3);
  });

  it("banks Gift of Health's hand at its Monk for 6 s, thinning, and not without a Monk", () => {
    const art = impactOf("monk.gift-of-health");
    expect(art.life(heal(0))).toBe(6);
    const hand = (age: number, at: Partial<ImpactFrame> = {}) => {
      const painter = recorder();
      art.paintAir(painter, heal(age, { ...monk, ...at }));
      return painter.shapes.filter(
        (shape) => shape.name === "fillCircle" && shape.colour === BANKED_DARK,
      );
    };
    expect(hand(0.1)).toHaveLength(1);
    expect(hand(0.1)[0]?.args.slice(0, 2)).toEqual([200, 260]);
    expect(hand(5.9)).toHaveLength(1);
    expect(hand(6.01)).toEqual([]);
    expect(hand(3, { caster: undefined, casterFeet: undefined })).toEqual([]);
    const rim = (age: number, reducedMotion = false): number =>
      seen((painter) => {
        art.paintAir(painter, heal(age, { ...monk, reducedMotion }));
      }).find((shape) => shape.name === "strokeCircle")?.alpha ?? 0;
    expect(rim(5)).toBeLessThan(rim(1));
    expect(rim(5, true)).toBe(rim(1, true));
    // The heal itself is over by the settle: past it only the hand is left.
    expect(air(art, heal(1, monk)).every((shape) => Math.abs((shape.args[0] ?? 0) - 200) < 1)).toBe(
      true,
    );
  });

  it("whispers a thread from the Monk's hand, with no column", () => {
    const art = impactOf("monk.healing-whisper");
    const shapes = air(art, heal(0.15, monk));
    expect(shapes.filter(isBand)).toEqual([]);
    expect(shapes.some((shape) => (shape.args[0] ?? 0) < 260)).toBe(true);
  });

  it("glints Glimmer of Light as a star with no pour and no pool", () => {
    const art = impactOf("monk.glimmer-of-light");
    const frame = heal(0.1);
    expect(seen((painter) => art.paintGround(painter, frame))).toEqual([]);
    const shapes = air(art, frame);
    expect(shapes.filter(isBand)).toEqual([]);
    expect(shapes.filter((shape) => shape.name === "lineBetween").length).toBe(8);
  });

  it("slants Jamei's Gaze from an eye over the Monk, not straight down", () => {
    const art = impactOf("monk.jameis-gaze");
    const bands = air(art, heal(0.3, monk)).filter(isBand);
    expect(bands.length).toBeGreaterThan(0);
    // Every band leans toward the Monk, left of the ally.
    expect(
      bands.every((shape) => Math.min(...shape.args.filter((_, i) => i % 2 === 0)) < 290),
    ).toBe(true);
  });

  it("snaps Ethereal Light's cast when it is stopped short", () => {
    const art = signatureOf("monk.ethereal-light")?.cast;
    const stopped = (since: number): CastFrame =>
      cast(1, { beat: { phase: "stopped", skillId: "x", since, progress: 0.6 } });
    const drawn = (frame: CastFrame): Shapes =>
      seen((painter) => {
        art?.paintAir(painter, frame);
      });
    expect(drawn(stopped(0.05)).length).toBeGreaterThan(0);
    expect(drawn(stopped(0.25))).toEqual([]);
  });

  it("monk.gift-of-health: its casterBounds hold the banked hand, the ally a screen off (#5403)", () => {
    const art = impactOf("monk.gift-of-health");
    for (const age of [0.05, 2, 5.9]) {
      const frame = heal(age, { ...MONK, hits: [healed({ at: { x: 1400, y: 300 } })] });
      const { near, outside } = nearCaster(art, frame, 40);
      expect(near, String(age)).toBeGreaterThan(0);
      expect(outside, String(age)).toEqual([]);
    }
  });
});
