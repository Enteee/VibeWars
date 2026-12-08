/**
 * Map 2.0's one light (#4930, epic #4915 §8.2): which way env2's baked
 * art is lit, for every component alike. Every top and north-west face
 * is brighter, every south-east face darker, and every contact shadow
 * falls south-east at the deck sun shadow's angle. Pure, no canvas: this
 * is shading baked into the art, not illumination, which stays the
 * lighting pass's alone (ADR-0052).
 */

import type { MapLighting } from "@vibewars/game-maps/schema";

import { sunShadowOffset } from "../../shadow-geometry.js";
import type { Material } from "../materials/material.js";

/** visual-style.md §2: the sun is always north-west; maps change only elevation and colour. */
export const LIGHT_AZIMUTH_DEG = 315;

/**
 * A contact shadow's length per unit of its object's height. Fixed, not
 * the sun's: a contact shadow is ambient occlusion, so it draws indoors too.
 */
const CONTACT_PER_HEIGHT = 0.84;

export interface EnvLight {
  /** Unit screen vector pointing towards the light (y down): (-√½, -√½). */
  readonly toLight: { readonly x: number; readonly y: number };
  /** Shadow length per unit of height, from map.lighting.sun.elevationDeg via shadow-geometry's sunShadowOffset; 0 for indoor. */
  readonly shadowPerHeight: number;
}

/** The light env2 bakes a map with `lighting` in: indoor when it has no sun. */
export function envLight(lighting: MapLighting | undefined): EnvLight {
  const azimuth = (LIGHT_AZIMUTH_DEG * Math.PI) / 180;
  // From the top of the map, clockwise: the light comes from (sin, -cos).
  const toLight = { x: Math.sin(azimuth), y: -Math.cos(azimuth) };
  const sun = lighting?.sun;
  if (sun === undefined) {
    return { toLight, shadowPerHeight: 0 };
  }
  const { x, y } = sunShadowOffset(sun, 1);
  return { toLight, shadowPerHeight: Math.hypot(x, y) };
}

/** −1 (faces away) … +1 (faces the light), for an outward screen normal. */
export function facing(light: EnvLight, nx: number, ny: number): number {
  const length = Math.hypot(nx, ny);
  return length === 0 ? 0 : (nx * light.toLight.x + ny * light.toLight.y) / length;
}

/** Where a contact shadow of an object `height` tall is centred: always along −toLight. */
export function contactShadowOffset(light: EnvLight, height: number): { dx: number; dy: number } {
  const length = height * CONTACT_PER_HEIGHT;
  return { dx: -light.toLight.x * length, dy: -light.toLight.y * length };
}

/** Tone factor for a face: +edge.lit at facing 1, −edge.shade at facing −1, linear between. */
export function faceTone(material: Material, f: number): number {
  return f >= 0 ? material.edge.lit * f : material.edge.shade * f;
}

/** The sun's shadow of something `height` tall: along −toLight, `shadowPerHeight` long per unit. */
export function sunShadowOf(light: EnvLight, height: number): { dx: number; dy: number } {
  const length = height * light.shadowPerHeight;
  return { dx: -light.toLight.x * length, dy: -light.toLight.y * length };
}

/** `distance` straight away from the light: where a lit inner edge or a hard drop shadow is pushed. */
export function awayFromLight(light: EnvLight, distance: number): { dx: number; dy: number } {
  return { dx: -light.toLight.x * distance, dy: -light.toLight.y * distance };
}

/** How much lighter a top reads per level above the ground, and a pit's floor darker per level below (§8.3). */
const LEVEL_STEP = 0.07;

/** The tone factor of a plane `levels` above the ground (negative below) in `material`. */
export function levelTone(material: Material, levels: number): number {
  return LEVEL_STEP * material.lighting.rise * levels;
}
