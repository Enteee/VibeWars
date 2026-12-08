/**
 * Stylised light on a character's surfaces (#4914, epic #4910 §7.5), the
 * model of `docs/art/character-2/materials.md`. Pure: no canvas. A
 * shape's shade is a list of stops along the light, lit contour to
 * shadow contour, and `vector-render.ts` only lays them on a gradient,
 * so every rule here is a test.
 *
 * A shape is lit by how its surface turns to the light (its normal
 * hint), what it is made of, and how much of it lies under other
 * components (occlusion). It is never darker because it is lower in the
 * draw order: that is the order, not a distance.
 */
import type { Bounds } from "../vector/path.js";
import { LIGHT_AZIMUTH_DEG, type MaterialRef, type NormalHint } from "./geometry.js";
import type { MaterialShading } from "./materials/library.js";

/** Towards the light on screen, in character units (y up): 315° is the upper left. */
export interface Light {
  readonly x: number;
  readonly y: number;
}

/** The world's light (visual-style.md §2). */
export const LIGHT: Light = (() => {
  const angle = ((LIGHT_AZIMUTH_DEG - 90) * Math.PI) / 180;
  return { x: Math.cos(angle), y: -Math.sin(angle) };
})();

/** A gradient stop: 0 the lit contour, 1 the shadow contour, and the tone's lightness there. */
export interface ColourStop {
  readonly offset: number;
  readonly lightness: number;
}

export interface ShadedShape {
  readonly normal: NormalHint;
  /** 0..1: how much of it lies under components drawn over it. */
  readonly occlusion: number;
  /** The least lightness any stop takes (`floorOf`); 0 for no floor. */
  readonly floor: number;
}

/** The darkest a fully occluded surface gets: a crease is darker, never another hue. */
export const OCCLUSION_FLOOR = 0.8;
/**
 * The darkest a team surface is drawn, tone and stop together
 * (materials.md, "The team slot"): darker, an ally blue passes for a
 * foe's shadow.
 */
export const TEAM_DARK = 0.7;

/** The floor of a fill's stops: a team fill's `TEAM_DARK` over its own shade, else none. */
export function floorOf(fill: MaterialRef): number {
  return fill.tone === "team" ? TEAM_DARK / (fill.shade ?? 1) : 0;
}

/** How many stops a curved surface's run is sampled at. */
export const STOPS = 16;
/** A rim is this much of the shape's radius wide, and never under this many px. */
export const RIM = { share: 0.12, minPx: 0.6 } as const;

/** Lightness to 4 places, so the same inputs give the same bytes. */
const round = (v: number): number => Math.round(v * 10000) / 10000;

/** The lightness at `t` along the run, before occlusion. */
function along(material: MaterialShading, t: number): number {
  const { lit, dark, highlight, emissive } = material;
  // Lit to the plain tone over the first half, the plain tone to dark over the second.
  let k = t < 0.5 ? lit + (1 - lit) * (t / 0.5) : 1 + (dark - 1) * ((t - 0.5) / 0.5);
  if (highlight !== null) {
    const half = highlight.width / 2;
    const off = Math.abs(t - highlight.at);
    if (off < half) {
      k += (highlight.gain * (1 + Math.cos((Math.PI * off) / half))) / 2;
    }
  }
  return k + (1 - k) * emissive;
}

/**
 * The stops of a shape's gradient along the light, lit contour first.
 * A cylinder's run is a line across it, a dome's the distance from its
 * point nearest the light; a flat panel takes the run's middle, one
 * stop. Occlusion darkens it down to `OCCLUSION_FLOOR`, unless it glows;
 * no stop goes under the shape's `floor`.
 */
export function shade(shape: ShadedShape, material: MaterialShading): ColourStop[] {
  const occluded =
    material.emissive > 0
      ? 1
      : 1 - (1 - OCCLUSION_FLOOR) * Math.max(0, Math.min(1, shape.occlusion));
  const at = (t: number): ColourStop => ({
    offset: t,
    lightness: round(Math.max(shape.floor, along(material, t) * occluded)),
  });
  // A material the light does not change (`flat`) is its plain tone.
  if (material.lit === 1 && material.dark === 1 && material.highlight === null) {
    return [{ offset: 0, lightness: at(0).lightness }];
  }
  if (shape.normal === "flat") {
    return [{ offset: 0, lightness: at(0.5).lightness }];
  }
  return Array.from({ length: STOPS }, (_, i) => at(i / (STOPS - 1)));
}

/** How wide a shape's rim is inside its lit contour, px, at `scale` px per unit. */
export function rimPx(bounds: Bounds, scale: number): number {
  const radius = Math.min(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) / 2;
  return Math.max(RIM.minPx, RIM.share * radius * scale);
}
