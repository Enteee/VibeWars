import { describe, expect, it } from "vitest";
import {
  BEAT_SECONDS,
  BEATS,
  BLOW_FROM,
  BLOW_SECONDS,
  BLOW_TO,
  BOON_ALLY_BEADS,
  BOON_CASTER_BEADS,
  BOON_SELF_BEADS,
  BURST,
  SURGE_WIDTH,
} from "./ether-signatures.js";
import {
  chestOf,
  ETHER_AIR,
  ETHER_CORE,
  ETHER_FIRE,
  ETHER_HARM,
  ETHER_HEM,
  ETHER_SILVER,
  ETHER_WATER,
  etherBloom,
} from "./ether-vocab.js";
import { hit, marks, nearCaster, strike, type Mark } from "./signatures/test-support.js";
import { signatureOf, type ImpactArt, type ImpactFrame } from "./skill-signatures.js";

function impactOf(id: string): ImpactArt {
  const art = signatureOf(`elementalist.${id}`)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function drawn(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** The beads in `shapes`: a silver disc on a gold hem, counted by their hems. */
function beads(shapes: readonly Mark[]): number {
  let count = 0;
  for (const [index, mark] of shapes.entries()) {
    const next = shapes[index + 1];
    if (
      mark.name === "fillCircle" &&
      mark.colour === ETHER_HEM &&
      next?.name === "fillCircle" &&
      next.colour === ETHER_SILVER &&
      Math.abs(mark.width - next.width * 1.4) < 1e-9
    ) {
      count += 1;
    }
  }
  return count;
}

/** The wearer, alone: a self enchantment's beat lands on its caster. */
const wearer = { at: { x: 200, y: 281 }, tall: 28 };
const SASH_BEATS = [
  ["aura-of-restoration", BEATS.aura],
  ["ether-renewal", BEATS.renewal],
  ["master-of-magic", BEATS.master],
  ["elemental-attunement", BEATS.attunement],
  ["fire-attunement", BEATS.element],
  ["water-attunement", BEATS.element],
  ["air-attunement", BEATS.element],
  ["earth-attunement", BEATS.element],
] as const;

describe("the Ether beats (#5386)", () => {
  it.each([...SASH_BEATS.map(([id]) => id), "glyph-of-restoration"])(
    "%s paints nothing for the cast's marked hit alone",
    (id) => {
      const landing = strike(0.1, { hits: [hit({ ...wearer, damage: 0, marked: true })] });
      expect(drawn(impactOf(id), landing)).toEqual([]);
    },
  );

  it.each(SASH_BEATS)(
    "%s drops its %i beads for an Energy-only beat, at its caster",
    (id, count) => {
      const art = impactOf(id);
      expect(art.energyOnly).toBe(true);
      const beat = strike(0.2, { at: wearer.at, hits: [], energy: true });
      expect(beads(drawn(art, beat))).toBe(count);
    },
  );

  it("blooms 1 px per 18 health for Aura, Renewal and the glyph, not Master or Attunement", () => {
    const healed = (id: string, healedFor: number): number => {
      const beat = strike(0.3, {
        hits: [hit({ ...wearer, damage: 0, healed: 1, healedFor })],
        energy: true,
      });
      const rings = drawn(impactOf(id), beat).filter((mark) => mark.name === "strokeCircle");
      return rings.length === 0 ? 0 : (rings[0]?.width ?? 0);
    };
    for (const id of ["aura-of-restoration", "ether-renewal", "glyph-of-restoration"]) {
      const bloomRadius = (healedFor: number): number => {
        const beat = strike(0.3, {
          hits: [hit({ ...wearer, damage: 0, healed: 1, healedFor })],
          energy: true,
        });
        const discs = drawn(impactOf(id), beat).filter(
          (mark) =>
            mark.name === "fillCircle" && mark.colour === ETHER_SILVER && mark.alpha === 0.5,
        );
        return discs[0]?.width ?? 0;
      };
      expect(bloomRadius(54), id).toBeCloseTo(etherBloom(54));
      expect(bloomRadius(125), id).toBeCloseTo(etherBloom(125));
      expect(etherBloom(125) - etherBloom(54)).toBeCloseTo((125 - 54) / 18);
    }
    expect(healed("master-of-magic", 54)).toBe(0);
    expect(healed("elemental-attunement", 54)).toBe(0);
    expect(healed("fire-attunement", 54)).toBe(0);
  });

  it("flashes Glyph of Restoration's feet ring for a heal, and only then", () => {
    const art = impactOf("glyph-of-restoration");
    const ground = (frame: ImpactFrame): Mark[] =>
      marks((painter) => art.paintGround(painter, frame));
    const healed = strike(0.1, {
      hits: [hit({ ...wearer, damage: 0, healed: 1, healedFor: 125 })],
    });
    expect(ground(healed).length).toBeGreaterThan(0);
    expect(ground({ ...healed, age: 0.3 })).toEqual([]);
  });

  it.each(SASH_BEATS)("%s is a still under reduced motion", (id) => {
    const art = impactOf(id);
    const at = (age: number): Mark[] =>
      drawn(art, strike(age, { at: wearer.at, hits: [], energy: true, reducedMotion: true }));
    expect(at(0.05).length).toBeGreaterThan(0);
    expect(at(0.05)).toEqual(at(0.6));
  });

  it.each([...SASH_BEATS.map(([id]) => id), "glyph-of-restoration"])(
    "%s holds its still for the beat's 0.9 s under reduced motion, and paints nothing after",
    (id) => {
      const art = impactOf(id);
      const healed = { hits: [hit({ ...wearer, damage: 0, healed: 1, healedFor: 54 })] };
      const at = (age: number, reducedMotion: boolean): Mark[] =>
        drawn(art, strike(age, { ...healed, energy: true, reducedMotion }));
      expect(at(0.2, true).length).toBeGreaterThan(0);
      expect(at(0.2, true)).toEqual(at(0.85, true));
      for (const reducedMotion of [false, true]) {
        expect(at(BEAT_SECONDS, reducedMotion)).toEqual([]);
      }
    },
  );
});

describe("Second Wind's beat (Ether B)", () => {
  const art = impactOf("second-wind");
  const healed = [hit({ ...wearer, damage: 0, healed: 1, healedFor: 54 })];
  const blooms = (shapes: readonly Mark[]): number =>
    shapes.filter((mark) => mark.name === "strokeCircle").length;

  it("drops four beads for the Energy, and blooms only for a heal", () => {
    expect(art.energyOnly).toBe(true);
    const full = drawn(art, strike(0.2, { at: wearer.at, hits: [], energy: true }));
    expect([beads(full), blooms(full)]).toEqual([4, 0]);
    const hurt = drawn(art, strike(0.2, { hits: healed, energy: true }));
    expect([beads(hurt), blooms(hurt)]).toEqual([4, 1]);
    const drained = drawn(art, strike(0.2, { hits: healed }));
    expect([beads(drained), blooms(drained)]).toEqual([0, 1]);
  });

  it("paints nothing with neither, and no run along the leaving sash", () => {
    const landing = strike(0.1, { hits: [hit({ ...wearer, damage: 0, marked: true })] });
    expect(drawn(art, landing)).toEqual([]);
    const beat = drawn(art, strike(0.1, { hits: healed, energy: true }));
    expect(beat.filter((mark) => mark.name === "strokePoints")).toEqual([]);
  });

  it("is a still for its 0.9 s under reduced motion", () => {
    const at = (age: number): Mark[] =>
      drawn(art, strike(age, { hits: healed, energy: true, reducedMotion: true }));
    expect(at(0.05).length).toBeGreaterThan(0);
    expect(at(0.05)).toEqual(at(0.85));
    expect(at(BEAT_SECONDS)).toEqual([]);
  });
});

describe("Energy Boon's land (#5386)", () => {
  const art = impactOf("energy-boon");
  const ally = hit({ at: { x: 320, y: 300 }, damage: 0, marked: true });
  const self = hit({ ...wearer, damage: 0, marked: true });

  it("drops four beads on the ally and six on the caster, once", () => {
    const land = strike(0.2, { hits: [ally, self], energy: true });
    expect(beads(drawn(art, land))).toBe(BOON_ALLY_BEADS + BOON_CASTER_BEADS);
  });

  it("draws the thread from the caster's hand to the ally", () => {
    const land = strike(0.1, { hits: [ally] });
    const thread = drawn(art, land).filter(
      (mark) => mark.name === "strokePoints" && mark.colour === ETHER_CORE,
    );
    expect(thread).toHaveLength(1);
    expect(thread[0]?.points[0]).toEqual({ x: 200, y: 260 });
  });

  it("its casterBounds hold the thread's end and the caster's beads, the ally a screen off (#5403)", () => {
    const far = hit({ at: { x: 1400, y: 300 }, damage: 0, marked: true });
    for (const age of [0.05, 0.2, 0.35, 0.5]) {
      const { near, outside } = nearCaster(art, strike(age, { hits: [far, self] }), 60);
      expect(near, String(age)).toBeGreaterThan(0);
      expect(outside, String(age)).toEqual([]);
    }
  });

  it("cast on itself, draws no thread and seven beads", () => {
    const land = strike(0.2, { hits: [self], energy: true });
    const shapes = drawn(art, land);
    expect(shapes.filter((mark) => mark.name === "strokePoints")).toEqual([]);
    expect(beads(shapes)).toBe(BOON_SELF_BEADS);
  });

  it("with its caster out of the frame, drops the ally's beads alone", () => {
    const land = strike(0.2, { hits: [ally], caster: undefined, casterFeet: undefined });
    const shapes = drawn(art, land);
    expect(shapes.filter((mark) => mark.name === "strokePoints")).toEqual([]);
    expect(beads(shapes)).toBe(BOON_ALLY_BEADS);
  });
});

describe("Energy Blast's land (#5386)", () => {
  const art = impactOf("energy-blast");
  const foe = (damage: number): ImpactFrame => strike(0.05, { hits: [hit({ damage })] });

  it("throws the 5.6 px surge and bursts 12 px, whatever the damage counts", () => {
    const widths = (frame: ImpactFrame): number[] =>
      drawn(art, frame)
        .filter((mark) => mark.name === "strokePoints" && mark.colour === ETHER_SILVER)
        .map((mark) => mark.width);
    expect(widths(foe(1))).toEqual([SURGE_WIDTH]);
    expect(widths(foe(2))).toEqual([SURGE_WIDTH]);
    expect(drawn(art, foe(1))).toEqual(drawn(art, foe(3)));
    const burst = marks((painter) => art.paintAir(painter, { ...foe(1), age: 0.299 })).filter(
      (mark) => mark.name === "fillCircle" && mark.colour === ETHER_HARM,
    );
    expect(burst[0]?.width).toBeCloseTo(BURST, 0);
  });

  it("hems its burst red, with six slivers", () => {
    const slivers = drawn(art, foe(1)).filter(
      (mark) => mark.name === "fillTriangle" && mark.colour === ETHER_HARM,
    );
    expect(slivers).toHaveLength(6);
  });

  it("draws no surge with its caster out of the frame, and nothing for a miss", () => {
    const away = strike(0.05, { hits: [hit()], caster: undefined, casterFeet: undefined });
    expect(drawn(art, away).filter((mark) => mark.name === "strokePoints")).toEqual([]);
    expect(drawn(art, away).length).toBeGreaterThan(0);
    expect(drawn(art, foe(0))).toEqual([]);
  });

  it("keeps its burst inside its bounds", () => {
    const box = art.bounds(300, 300, 14);
    const away = strike(0.15, { hits: [hit()], caster: undefined, casterFeet: undefined });
    for (const point of drawn(art, away).flatMap((mark) => mark.points)) {
      expect(point.x).toBeGreaterThanOrEqual(box.left);
      expect(point.x).toBeLessThanOrEqual(box.right);
      expect(point.y).toBeGreaterThanOrEqual(box.top);
      expect(point.y).toBeLessThanOrEqual(box.bottom);
    }
  });
});

describe("the conjures' blow (Ether C)", () => {
  const BLOWS = [
    ["conjure-flame", ETHER_FIRE],
    ["conjure-frost", ETHER_WATER],
    ["conjure-lightning", ETHER_AIR],
  ] as const;
  const victim = hit();
  const chest = chestOf({ at: victim.at, tall: victim.tall, radius: 14 });
  const right = (mark: Mark | undefined): number => (mark?.points[1]?.x ?? NaN) - chest.x;

  it.each(BLOWS)("%s has the family's cast, a worn tie and its own strike", (id) => {
    const entry = signatureOf(`elementalist.${id}`);
    expect(entry?.cast).toBe(signatureOf("elementalist.glyph-of-energy")?.cast);
    expect(entry?.onBody).toBeDefined();
    expect(entry?.impact?.energyOnly).toBeUndefined();
  });

  it.each(BLOWS)("%s rings the victim's chest in its tint, 5 to 14 px in 350 ms", (id, tint) => {
    const at = (age: number): Mark[] => drawn(impactOf(id), strike(age));
    const ring = (age: number): Mark[] => at(age).filter((mark) => mark.name === "strokeCircle");
    expect(ring(0).map((mark) => mark.colour)).toEqual([tint]);
    expect(right(ring(0)[0])).toBeCloseTo(BLOW_FROM, 5);
    expect(right(ring(0.349)[0])).toBeCloseTo(BLOW_TO, 1);
    expect(ring(0.36)).toEqual([]);
    // A pin at the chest, and a bead thrown to either side of it.
    const pin = at(0.2).filter(
      (mark) => mark.colour === ETHER_CORE && Math.abs(right(mark) - mark.width) < 1e-6,
    );
    expect(pin).toHaveLength(1);
    const silver = at(0.2).filter((mark) => mark.colour === ETHER_SILVER);
    const sides = silver.map((mark) => right(mark) - mark.width);
    expect(sides).toHaveLength(2);
    expect(sides[0]).toBeCloseTo(-(sides[1] ?? NaN), 5);
    expect(sides[1]).toBeGreaterThan(0);
  });

  it.each(BLOWS)("%s paints each victim alone, its bearer in view or not", (id) => {
    const art = impactOf(id);
    const away = strike(0.2, { caster: undefined, casterFeet: undefined });
    expect(drawn(art, away)).toEqual(drawn(art, strike(0.2)));
    expect(drawn(art, strike(0.2, { hits: [] }))).toEqual([]);
    expect(drawn(art, strike(0.2, { hits: [hit({ damage: 0, marked: true })] }))).toEqual([]);
  });

  it.each(BLOWS)("%s is one still for its 0.5 s under reduced motion, and then gone", (id) => {
    const at = (age: number, reducedMotion: boolean): Mark[] =>
      drawn(impactOf(id), strike(age, { reducedMotion }));
    expect(at(0.02, true).length).toBeGreaterThan(0);
    expect(at(0.02, true)).toEqual(at(0.48, true));
    for (const reducedMotion of [false, true]) {
      expect(at(BLOW_SECONDS, reducedMotion)).toEqual([]);
    }
  });
});
