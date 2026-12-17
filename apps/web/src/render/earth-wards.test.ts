import { AREA_IN_THE_AREA } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { GLINT_STEP, litStone } from "./earth-wards.js";
import {
  signatureOf,
  type GroundAuraArt,
  type GroundAuraFrame,
  type SignaturePainter,
} from "./skill-signatures.js";
import { fillRecorder, hueOf, seen, type Shapes } from "./signatures/test-support.js";

const EARTH_WARDS = [
  "elementalist.ward-against-melee",
  "elementalist.ward-against-elements",
  "elementalist.ward-against-foes",
  "elementalist.ward-of-stability",
  "elementalist.ward-of-weakness",
] as const;
/** The kerbed four: everything but Ward Against Foes, which never sinks. */
const KERBED = EARTH_WARDS.filter((id) => id !== "elementalist.ward-against-foes");

function auraArt(id: string): GroundAuraArt {
  const art = signatureOf(id)?.groundAura;
  if (art === undefined) {
    throw new Error(`${id} has no aura art`);
  }
  return art;
}

/** A ward in the area placed at 10 s for 15 s. */
function ward(clock: number, at: Partial<GroundAuraFrame> = {}): GroundAuraFrame {
  return {
    x: 300,
    y: 300,
    radius: AREA_IN_THE_AREA,
    clock,
    startedAt: 10,
    endsAt: 25,
    reducedMotion: false,
    seed: 5,
    ...at,
  };
}

function edgeShapes(art: GroundAuraArt, at: GroundAuraFrame): Shapes {
  return seen((painter) => art.paintEdge(painter, at));
}

describe("Earth Magic's wards (#5320)", () => {
  it("tells the five apart by their edges", () => {
    const edges = EARTH_WARDS.map((id) => JSON.stringify(edgeShapes(auraArt(id), ward(16))));
    expect(new Set(edges).size).toBe(EARTH_WARDS.length);
  });

  it("steps Ward Against Elements' glint from stone to stone, and lights none under reduced motion", () => {
    const art = auraArt("elementalist.ward-against-elements");
    const edge = (clock: number, reducedMotion = false): Shapes =>
      edgeShapes(art, ward(clock, { reducedMotion }));
    expect(litStone(ward(16))).not.toBe(litStone(ward(16 + GLINT_STEP)));
    expect(edge(16)).not.toEqual(edge(16 + GLINT_STEP));
    expect(litStone(ward(16, { reducedMotion: true }))).toBeUndefined();
    expect(edge(16, true)).toEqual(edge(16 + GLINT_STEP, true));
  });

  it("sinks Ward Against Foes' ripples, and moves nothing on Ward Against Melee's floor", () => {
    const ground = (id: string, clock: number): Shapes =>
      seen((painter) => auraArt(id).paintGround(painter, ward(clock)));
    expect(ground("elementalist.ward-against-foes", 14)).not.toEqual(
      ground("elementalist.ward-against-foes", 15),
    );
    expect(ground("elementalist.ward-against-melee", 14)).toEqual(
      ground("elementalist.ward-against-melee", 20),
    );
  });

  it.each(KERBED)("%s: sinks into the stubs its aftermath fades, with no pop", (id) => {
    const art = auraArt(id);
    const stones = (paint: (painter: SignaturePainter) => void): Shapes =>
      seen(paint).filter((shape) => shape.name === "fillPoints");
    const last = stones((painter) => art.paintEdge(painter, ward(25 - 1e-6)));
    const first = stones((painter) => art.paintAftermath(painter, ward(25), 1));
    expect(last.length).toBeGreaterThan(0);
    // The aftermath may add dust, but every stone carries on where it was.
    for (const [index, shape] of last.entries()) {
      expect(first[index]?.alpha).toBeCloseTo(shape.alpha, 4);
      for (const [arg, value] of shape.args.entries()) {
        expect(first[index]?.args[arg]).toBeCloseTo(value, 3);
      }
    }
  });

  it("never fills a large red or saturated blue", () => {
    const painter = fillRecorder();
    for (const id of EARTH_WARDS) {
      const art = auraArt(id);
      for (const clock of [10, 10.2, 16, 24.5]) {
        art.paintGround(painter, ward(clock));
        art.paintEdge(painter, ward(clock));
      }
      art.paintAftermath(painter, ward(25.3), 0.6);
    }
    expect(painter.fills.length).toBeGreaterThan(0);
    for (const fill of painter.fills) {
      const { hue, saturation } = hueOf(fill.colour);
      const large = fill.alpha > 0.3 && fill.size > 6 && saturation > 0.5;
      const red = hue < 15 || hue > 345;
      const blue = hue >= 190 && hue <= 250;
      expect(large && (red || blue), fill.colour.toString(16)).toBe(false);
    }
  });
});
