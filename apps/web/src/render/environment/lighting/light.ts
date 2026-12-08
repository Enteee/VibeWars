/**
 * Map 2.0's one light (#4930, epic #4915 Phase 5): the direction every
 * env2 component shades and throws its contact shadows by. Pure, no
 * canvas. It only bakes the art's own shading; the scene's illumination
 * stays the lighting pass's (ADR-0052).
 */

import type { MapLighting } from "@vibewars/game-maps/schema";

import { sunShadowOffset } from "../../shadow-geometry.js";
import type { Material } from "../materials/material.js";
import { darker, lighter } from "../materials/tones.js";

/** visual-style.md §2: the sun is always north-west; maps change only elevation and colour. */
export const LIGHT_AZIMUTH_DEG = 315;

export interface EnvLight {
  /** Unit screen vector pointing towards the light (y down): (-√½, -√½). */
  readonly toLight: { readonly x: number; readonly y: number };
  /** Shadow length per unit of height, from map.lighting.sun.elevationDeg via shadow-geometry's sunShadowOffset; 0 for indoor. */
  readonly shadowPerHeight: number;
}

/** How far a contact shadow is pushed off its object per unit of the object's height. */
const CONTACT_PER_HEIGHT = 0.5;

/** LIGHT_AZIMUTH_DEG as a screen vector, exact so a face square to it gets 0. */
const TO_LIGHT = { x: -Math.SQRT1_2, y: -Math.SQRT1_2 };

/** The light of a map with `lighting`: none, or one with no sun, is indoor. */
export function envLight(lighting: MapLighting | undefined): EnvLight {
  const sun = lighting?.sun;
  if (sun === undefined) {
    return { toLight: TO_LIGHT, shadowPerHeight: 0 };
  }
  const offset = sunShadowOffset(sun, 1);
  return { toLight: TO_LIGHT, shadowPerHeight: Math.hypot(offset.x, offset.y) };
}

/** −1 (faces away) … +1 (faces the light), for an outward screen normal. */
export function facing(light: EnvLight, nx: number, ny: number): number {
  const length = Math.hypot(nx, ny);
  if (length === 0) {
    return 0;
  }
  return (nx * light.toLight.x + ny * light.toLight.y) / length;
}

/** `distance` units away from the light: where a shade falls, or a lit edge's inner copy is pushed. */
export function awayFromLight(light: EnvLight, distance: number): { dx: number; dy: number } {
  return { dx: -light.toLight.x * distance, dy: -light.toLight.y * distance };
}

/** Where a contact shadow of an object `height` tall is centred: always along −toLight. */
export function contactShadowOffset(light: EnvLight, height: number): { dx: number; dy: number } {
  return awayFromLight(light, height * CONTACT_PER_HEIGHT);
}

/** Tone factor for a face: +edge.lit at facing 1, −edge.shade at facing −1, linear between. */
export function faceTone(material: Material, f: number): number {
  return f >= 0 ? f * material.edge.lit : f * material.edge.shade;
}

/** `tone` lit or shaded as a face of `material` facing `f` is. */
export function facedTone(tone: number, material: Material, f: number): number {
  const t = faceTone(material, f);
  return t >= 0 ? lighter(tone, t) : darker(tone, -t);
}

/** `light` as seen from a frame turned `degrees` clockwise: what a turned component draws by. */
export function turned(light: EnvLight, degrees: number): EnvLight {
  if (degrees === 0) {
    return light;
  }
  const a = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  const { x, y } = light.toLight;
  return { ...light, toLight: { x: x * cos - y * sin, y: x * sin + y * cos } };
}

/** How much lighter a top draws per level it stands over the ground: one step, so ground and deck are told apart. */
const LEVEL_LIGHT = 0.07;

/** The share of `material`'s highlight laid over a top `levels` above the ground. */
export function levelLight(material: Material, levels: number): number {
  return LEVEL_LIGHT * material.lighting.rise * levels;
}
