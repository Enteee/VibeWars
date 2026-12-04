import { pointInPolygon, type Vec2 } from "@vibewars/game-core";
import type { MapLighting } from "@vibewars/game-maps/schema";

/** One light of a map (ADR-0052). */
type MapLight = MapLighting["lights"][number];

/** The darkest a body is drawn (ADR-0052): a fighter stays readable in any corner. */
export const BODY_LIGHT_FLOOR = 0.7;
/** The darkest a surface is drawn (ADR-0052). */
export const SURFACE_LIGHT_FLOOR = 0.45;

const WHITE = 0xffffff;
const FLICKER_RADIANS_PER_MS = 0.011;
/** A second, unrelated rate, so a flame never settles into a visible pulse. */
const FLICKER_SECOND_RATE = 2.3;
const DEGREES_TO_RADIANS = Math.PI / 180;

export interface LightSample {
  /** The light's hue as `0xRRGGBB`, its brightest channel at full. */
  colour: number;
  /** How bright it is, from the floor asked for up to 1. */
  intensity: number;
}

/** FNV-1a: a light's phase, so its flicker needs no state and two lights differ. */
function flickerPhase(id: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < id.length; index += 1) {
    hash = Math.imul(hash ^ id.charCodeAt(index), 0x01000193);
  }
  return ((hash >>> 0) / 0x1_0000_0000) * Math.PI * 2;
}

/** What is left of a light at `timeMs`: 1 at its brightest, `1 - flicker` at its dimmest. */
export function flickerAt(id: string, flicker: number, timeMs: number): number {
  if (flicker === 0) {
    return 1;
  }
  const phase = flickerPhase(id);
  const angle = timeMs * FLICKER_RADIANS_PER_MS + phase;
  const wave = (Math.sin(angle) + Math.sin(angle * FLICKER_SECOND_RATE + phase)) / 2;
  return 1 - (flicker * (wave + 1)) / 2;
}

/** Quadratic falloff: 1 at the centre, 0 from `radius` on. */
function falloff(distance: number, radius: number): number {
  const left = 1 - distance / radius;
  return left <= 0 ? 0 : left * left;
}

// The running sum of one `lightAt`, here so that it allocates nothing.
let red = 0;
let green = 0;
let blue = 0;

function add(colour: number, amount: number): void {
  red += ((colour >> 16) & 0xff) * amount;
  green += ((colour >> 8) & 0xff) * amount;
  blue += (colour & 0xff) * amount;
}

/**
 * Whether `point` on `layer` is in an indoor shape of that layer (#4721);
 * allocates nothing, polygons included.
 */
export function isIndoors(lighting: MapLighting, point: Vec2, layer: number): boolean {
  for (const { layer: shapeLayer, footprint: shape } of lighting.indoor) {
    if (shapeLayer !== layer) {
      continue;
    }
    const inside =
      shape.kind === "rect"
        ? point.x >= shape.x &&
          point.y >= shape.y &&
          point.x <= shape.x + shape.width &&
          point.y <= shape.y + shape.height
        : pointInPolygon(point, shape.points);
    if (inside) {
      return true;
    }
  }
  return false;
}

/**
 * How lit `point` on `layer` is at `timeMs`, ADR-0052. Ambient, the sun
 * outdoors and every light on the layer add up; shadows are the light
 * map's, so a body's tint never loses the sun behind a wall.
 *
 * `into` is filled and returned, so a frame's bodies can share one sample.
 */
export function lightAt(
  lighting: MapLighting | undefined,
  point: Vec2,
  layer: number,
  timeMs: number,
  floor: number = BODY_LIGHT_FLOOR,
  into: LightSample = { colour: WHITE, intensity: 1 },
): LightSample {
  if (lighting === undefined) {
    into.colour = WHITE;
    into.intensity = 1;
    return into;
  }

  red = 0;
  green = 0;
  blue = 0;
  const indoors = isIndoors(lighting, point, layer);
  const ambient = indoors ? lighting.indoorAmbient : lighting.ambient;
  add(ambient.colour, ambient.intensity);
  if (!indoors && lighting.sun !== undefined) {
    const { colour, intensity, elevationDeg } = lighting.sun;
    add(colour, intensity * Math.sin(elevationDeg * DEGREES_TO_RADIANS));
  }
  for (const light of lighting.lights) {
    if (light.layer === layer) {
      const distance = Math.hypot(point.x - light.position.x, point.y - light.position.y);
      const amount = light.intensity * falloff(distance, light.radius);
      if (amount > 0) {
        add(light.colour, amount * flickerAt(light.id, light.flicker, timeMs));
      }
    }
  }

  const brightest = Math.max(red, green, blue);
  if (brightest === 0) {
    into.colour = WHITE;
    into.intensity = floor;
    return into;
  }
  const scale = 255 / brightest;
  into.colour =
    (Math.round(red * scale) << 16) | (Math.round(green * scale) << 8) | Math.round(blue * scale);
  into.intensity = Math.min(1, Math.max(floor, brightest / 255));
  return into;
}

/** A sample as one colour to multiply by. */
export function tintOf(sample: LightSample): number {
  return scaleColour(sample.colour, sample.intensity);
}

/**
 * A sample as the colour a body is multiplied by: no channel below the
 * body floor, so a saturated light never blacks out a team colour.
 */
export function bodyTintOf(sample: LightSample): number {
  return aboveBodyFloor(tintOf(sample));
}

/**
 * How much of its colour a body under a deck keeps (#3078): a 30 % dark
 * overlay, as in the deck's shade. It is shape, not light, so it is drawn
 * on an unlit map too.
 */
export const OVERHANG_SHADE = 0.7;

/** `tint`, white on an unlit map, darkened for a body under a deck: never below the body floor. */
export function shadedBodyTint(tint: number): number {
  return aboveBodyFloor(scaleColour(tint, OVERHANG_SHADE));
}

function aboveBodyFloor(tint: number): number {
  const floor = Math.round(BODY_LIGHT_FLOOR * 0xff);
  const channel = (shift: number): number => Math.max(floor, (tint >> shift) & 0xff) << shift;
  return channel(16) | channel(8) | channel(0);
}

const steadied = new WeakMap<MapLighting, MapLighting>();

/** `lighting` with every light held at full: what is shown when nothing may flicker. */
export function steadyLighting(lighting: MapLighting): MapLighting {
  const known = steadied.get(lighting);
  if (known !== undefined) {
    return known;
  }
  const steady = {
    ...lighting,
    lights: lighting.lights.map((light) => ({ ...light, flicker: 0 })),
  };
  steadied.set(lighting, steady);
  return steady;
}

/** `colour` with each channel times `amount`, 0 to 1. */
export function scaleColour(colour: number, amount: number): number {
  return (
    (Math.round(((colour >> 16) & 0xff) * amount) << 16) |
    (Math.round(((colour >> 8) & 0xff) * amount) << 8) |
    Math.round((colour & 0xff) * amount)
  );
}

/** `colour` multiplied, channel by channel, by `tint`. */
export function multiplyColour(colour: number, tint: number): number {
  const channel = (shift: number): number =>
    Math.round((((colour >> shift) & 0xff) * ((tint >> shift) & 0xff)) / 255) << shift;
  return channel(16) | channel(8) | channel(0);
}

/** The warm hue of a fire's pool on the gothic floor (#4057), the mock's `0xffbe6e`. */
export const FIRE_LIGHT_COLOUR = 0xffbe6e;
/** How much brighter a fire burns than its map says (#4057): a pool reads on the darker floor of #4056. */
export const FIRE_LIGHT_GAIN = 1.4;
/** How much further a fire's pool reaches than its map says (#4057). */
export const FIRE_LIGHT_REACH = 1.5;

const FIRE_PREFIXES = ["torch-", "fire-", "brazier-"];

/**
 * Whether `light` is a fire (#4057): named `torch-`, `fire-` or `brazier-`
 * (ADR-0052) and red at heart. A teal brazier burns magic, not wood, and
 * keeps its colour.
 */
export function isFireLight(light: MapLight): boolean {
  const red = (light.colour >> 16) & 0xff;
  return (
    FIRE_PREFIXES.some((prefix) => light.id.startsWith(prefix)) &&
    red >= ((light.colour >> 8) & 0xff) &&
    red >= (light.colour & 0xff)
  );
}

/** `lighting` with every fire in the gothic look's warm colour, brighter and wider (#4057). */
export function warmFireLights(lighting: MapLighting): MapLighting {
  return {
    ...lighting,
    lights: lighting.lights.map((light) =>
      isFireLight(light)
        ? {
            ...light,
            colour: FIRE_LIGHT_COLOUR,
            intensity: Math.min(1, light.intensity * FIRE_LIGHT_GAIN),
            radius: light.radius * FIRE_LIGHT_REACH,
          }
        : light,
    ),
  };
}
