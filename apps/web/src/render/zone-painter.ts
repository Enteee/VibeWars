import { pointInPolygon, type Vec2 } from "@vibewars/game-core";
import type { Biome } from "@vibewars/game-maps/schema";

import { WATER_LOOK } from "./arena-palette.js";
import type { MapZone, RenderableShape } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { shapeOutline } from "./layer-surfaces.js";
import { paintRipples } from "./water-painter.js";
import { ripplesIn, shoreDistance, type Ripple } from "./water-shape.js";
import {
  obeliskOutline,
  PULSE_SECONDS,
  SPIRE_LOOK,
  ZONE_LOOK,
  zoneCentroid,
  type ZoneLook,
  type ZonePainterId,
} from "./zone-look.js";

/**
 * Each effect zone's ground looks like the real thing (#3052,
 * docs/art/3052-zones.md): lava, embers, fog, mud, three waters, grass,
 * the spire's wash. Two parts: what holds still is baked once per map
 * (`zone-material.ts`, #4311), and `paintZoneMotion` draws the few cheap
 * marks that move, every frame.
 * The outline stays the gameplay truth: nothing moving leaves it.
 */

/** A zone's palette from the study: base, mid and accent. */
interface ZonePalette {
  readonly base: string;
  readonly mid: string;
  readonly accent: string;
}

const PALETTE: Record<Exclude<ZonePainterId, "hazard">, ZonePalette> = {
  lava: { base: "#2a1410", mid: "#7a2a10", accent: "#ffb03d" },
  embers: { base: "#1c1614", mid: "#3a2a22", accent: "#ff6a2a" },
  fog: { base: "#7fbf2a", mid: "#a8d84a", accent: "#e0f58a" },
  mud: { base: "#6b4a26", mid: "#4a3418", accent: "#2a1c0c" },
  "foul-water": { base: "#2c4430", mid: "#3d5a3a", accent: "#8a9a4a" },
  "tainted-water": { base: "#23230f", mid: "#4a4a1e", accent: "#c8b84a" },
  spring: { base: "#2f86d0", mid: "#4fb0f0", accent: "#e8faff" },
  grass: { base: "#2f8a3c", mid: "#4aa650", accent: "#ffe066" },
  spire: { base: "#2a2236", mid: "#4a3a6a", accent: "#c9a8ff" },
};

/**
 * The texture's alpha at its mean: solid ground is opaque, clear water
 * shows a little floor; fog and the spire's wash are translucent in
 * their own paint, so bodies and floor show through.
 */
const GROUND_ALPHA: Record<Exclude<ZonePainterId, "hazard">, number> = {
  lava: 1,
  embers: 1,
  fog: 1,
  mud: 0.96,
  "foul-water": 0.94,
  "tainted-water": 0.94,
  spring: 0.88,
  grass: 0.96,
  spire: 1,
};

/**
 * The liquid zones (#4062): the painters whose ground gets drifting
 * Voronoi caustics. Water only: lava and mud are opaque, and keep
 * their own ground.
 */
export const LIQUID_ZONES = ["foul-water", "tainted-water", "spring"] as const;
export type LiquidZoneId = (typeof LIQUID_ZONES)[number];

/**
 * A liquid's caustics (#4062): the colour they add, the world units across
 * one cell, and how bright they are at full strength.
 */
export interface ZoneCaustics {
  readonly colour: number;
  readonly cell: number;
  readonly strength: number;
}

/** `colour` ("#rrggbb") as 0xRRGGBB. */
function hex(colour: string): number {
  return Number.parseInt(colour.slice(1), 16);
}

/**
 * Each liquid's caustics in its own palette (#4062): texture inside the
 * zone, never a new colour signal. Foul water's cells are the largest, a
 * spring's, clear water's, the smallest.
 */
export const ZONE_CAUSTICS: Record<LiquidZoneId, ZoneCaustics> = {
  "foul-water": { colour: hex(PALETTE["foul-water"].accent), cell: 34, strength: 1.3 },
  "tainted-water": { colour: hex(PALETTE["tainted-water"].accent), cell: 30, strength: 1.1 },
  spring: { colour: WATER_LOOK.shallow.cell, cell: 24, strength: 0.6 },
};

/** `painter`'s liquid, or none: a painter that is not a liquid has no caustics. */
export function liquidOf(painter: ZonePainterId): LiquidZoneId | undefined {
  return LIQUID_ZONES.find((liquid) => liquid === painter);
}

/**
 * The caustics' fragment shader (#4062), drawn over a liquid zone's bounds:
 * two Voronoi patterns whose sites wander, drifting different ways at
 * different speeds; where both are far from a site, at the cells' edges,
 * the light gathers, sharpened by the cube. Positions are the world's, so
 * two zones of one liquid that meet show no seam. The zone's ground is the
 * mask: its alpha keeps the light inside the outline.
 *
 * Uniforms: `uGround` the ground's texture, `uBounds` its left, top, width
 * and height, `uCell` world units a cell, `uTime` seconds (still under
 * reduced motion), `uColour` and `uAlpha`.
 */
export const CAUSTICS_FRAGMENT = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 outTexCoord;
uniform sampler2D uGround;
uniform vec4 uBounds;
uniform float uCell;
uniform float uTime;
uniform vec3 uColour;
uniform float uAlpha;

vec2 hash2(vec2 p) {
  return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453);
}

float voronoi(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float nearest = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = 0.5 + 0.5 * sin(t + 6.2831 * hash2(n + g));
      vec2 r = g + o - f;
      nearest = min(nearest, dot(r, r));
    }
  }
  return sqrt(nearest);
}

void main() {
  vec2 world = uBounds.xy + vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uBounds.zw;
  vec2 uv = world / uCell;
  float v1 = voronoi(uv + uTime * 0.2, uTime * 1.5);
  float v2 = voronoi(uv * 1.2 - uTime * 0.15, uTime * 1.2);
  float light = min(pow(min(v1, v2), 3.0) * 2.5, 1.0);
  float mask = texture2D(uGround, outTexCoord).a * uAlpha;
  gl_FragColor = vec4(uColour * light * mask, 0.0);
}
`;

/** A speck that glows or twinkles on its own beat: an ember, a sparkle, a bubble. */
export interface ZoneSpeck {
  readonly at: Vec2;
  readonly size: number;
  /** Where in its beat it starts, 0 to 1. */
  readonly phase: number;
  readonly periodSeconds: number;
}

/** A soft puff of fog, drifting round `at` by at most `ZONE_DRIFT`. */
export interface ZonePuff {
  readonly at: Vec2;
  readonly radius: number;
  readonly phase: number;
}

/** Everything a zone's ground needs, worked out once per map. */
export interface ZoneArt {
  readonly painter: Exclude<ZonePainterId, "hazard">;
  readonly outline: readonly Vec2[];
  readonly bounds: {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  };
  readonly centroid: Vec2;
  /** The map's biome: mud on snow is slush, still and grey-blue (#4813). */
  readonly biome: Biome;
  /** Lava's hot cracks, as polylines inside the outline. */
  readonly cracks: readonly (readonly Vec2[])[];
  /** Embers, sparkles or bubbles, by painter. */
  readonly specks: readonly ZoneSpeck[];
  readonly puffs: readonly ZonePuff[];
  readonly ripples: readonly Ripple[];
  /** What the static paint scatters: mottling, puddles, tufts, flowers. */
  readonly seed: number;
}

/** World units a fog puff drifts either side of its place. */
export const ZONE_DRIFT = 6;
/** World units between a watery zone's ripples: closer than a lake's, a zone is small. */
const ZONE_RIPPLE_SPACING = 16;
/** World units a bead of lava runs along its crack in a second: slow. */
const LAVA_FLOW_SPEED = 9;
/**
 * Most cracks in one lava zone that run beads, and most embers in one zone
 * that glow: the marks are drawn every frame, so a big zone would otherwise
 * cost by its area (#3225). The rest of its cracks still show, unmoving.
 */
const LAVA_BEADS_MAX = 24;
const EMBERS_MAX = 120;
/** Seconds a ring takes to sink from the spire's edge into its obelisk. */
const DRAIN_SECONDS = 3;
/** Seconds the spire's runes glow up and down. */
const RUNE_SECONDS = 2.4;
/** Seconds a fog puff takes round its drift. */
const PUFF_SECONDS = 7;

/** A small seeded generator: the same zone scatters the same way on every client and every load. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Up to `count` points inside `outline`, each at least `clearance` from its edge. */
function scatter(
  random: () => number,
  outline: readonly Vec2[],
  bounds: ZoneArt["bounds"],
  count: number,
  clearance: number,
): Vec2[] {
  const points: Vec2[] = [];
  for (let tries = 0; points.length < count && tries < count * 20; tries += 1) {
    const at = {
      x: bounds.left + random() * bounds.width,
      y: bounds.top + random() * bounds.height,
    };
    if (pointInPolygon(at, outline) && shoreDistance(at, outline) >= clearance) {
      points.push(at);
    }
  }
  return points;
}

/** A crack: a wandering line from a start inside the outline, ending where it would leave it. */
function crack(random: () => number, outline: readonly Vec2[], start: Vec2): Vec2[] {
  const points = [start];
  let heading = random() * Math.PI * 2;
  for (let step = 0; step < 7; step += 1) {
    heading += (random() - 0.5) * 1.4;
    const length = 7 + random() * 8;
    const last = points[points.length - 1] ?? start;
    const next = { x: last.x + Math.cos(heading) * length, y: last.y + Math.sin(heading) * length };
    if (!pointInPolygon(next, outline) || shoreDistance(next, outline) < 3) {
      break;
    }
    points.push(next);
  }
  return points;
}

/** Most world units a rect zone's corner is rounded by (#4037). */
const ZONE_CORNER_RADIUS = 10;
/** A rect zone's corner radius, as a share of its short side. */
const ZONE_CORNER_SHARE = 0.2;
/** A rect zone with a shorter side than this keeps its square corners. */
const ZONE_ROUNDED_MIN_SIDE = 30;
/** Points on each rounded corner's arc, its two ends included. */
const ZONE_CORNER_POINTS = 4;

/**
 * `area` as a zone with a ground is drawn (#4037): a rect with its corners
 * rounded, so it reads as a patch of ground and not a tile; a polygon, and
 * a rect too small to round, as it is. Only ever inside `area`, so what
 * hurts is what is seen, to within a few units at the corners. Render
 * only: the gameplay area stays the rect.
 */
export function drawnOutline(area: RenderableShape): RenderableShape {
  if (area.kind === "polygon" || Math.min(area.width, area.height) < ZONE_ROUNDED_MIN_SIDE) {
    return area;
  }
  const radius = Math.min(
    ZONE_CORNER_RADIUS,
    ZONE_CORNER_SHARE * Math.min(area.width, area.height),
  );
  const right = area.x + area.width;
  const bottom = area.y + area.height;
  // Each corner's arc centre and the angle it starts from, clockwise on screen.
  const corners = [
    { x: area.x + radius, y: area.y + radius, from: Math.PI },
    { x: right - radius, y: area.y + radius, from: Math.PI * 1.5 },
    { x: right - radius, y: bottom - radius, from: 0 },
    { x: area.x + radius, y: bottom - radius, from: Math.PI * 0.5 },
  ];
  const points = corners.flatMap(({ x, y, from }) =>
    Array.from({ length: ZONE_CORNER_POINTS }, (_, at) => {
      const angle = from + ((Math.PI / 2) * at) / (ZONE_CORNER_POINTS - 1);
      return { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius };
    }),
  );
  return { kind: "polygon", points };
}

/**
 * `zone`'s art, the `index`th on its map, in `biome`; `undefined` for a
 * hazard, which is its mark.
 */
export function zoneArtOf(zone: MapZone, index: number, biome: Biome): ZoneArt | undefined {
  const painter = ZONE_LOOK[zone.kind].painter;
  return painter === "hazard"
    ? undefined
    : groundArtOf(painter, drawnOutline(zone.area), index, biome);
}

/**
 * The art `painter` paints `shape` in, the `index`th of its kind on its
 * map: a zone's, or lava paving's, which is a molten zone's ground (#3245).
 */
function groundArtOf(
  painter: Exclude<ZonePainterId, "hazard">,
  shape: RenderableShape,
  index: number,
  biome: Biome,
): ZoneArt {
  const outline = shapeOutline(shape);
  const xs = outline.map((corner) => corner.x);
  const ys = outline.map((corner) => corner.y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const bounds = { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
  const centroid = zoneCentroid(shape);
  const seed = (index + 1) * 7919 + Math.round(centroid.x) * 31 + Math.round(centroid.y);
  const random = seeded(seed);
  const area = bounds.width * bounds.height;
  const speck = (at: Vec2, size: number, periodSeconds: number): ZoneSpeck => ({
    at,
    size,
    phase: random(),
    periodSeconds,
  });
  // A spring stays clear (#4062): no ripple lines, no sparkles, only its cells.
  const murky = painter === "foul-water" || painter === "tainted-water";
  return {
    painter,
    outline,
    bounds,
    centroid,
    biome,
    seed,
    cracks:
      painter === "lava"
        ? scatter(random, outline, bounds, 2 + Math.round(area / 2500), 8)
            .map((start) => crack(random, outline, start))
            .filter((line) => line.length > 1)
        : [],
    specks:
      painter === "embers"
        ? scatter(random, outline, bounds, Math.round(area / 260), 3).map((at) =>
            speck(at, 1 + random() * 1.4, 2 + random() * 2.5),
          )
        : painter === "mud" && biome !== "snow"
          ? scatter(random, outline, bounds, Math.round(area / 1300), 6).map((at) =>
              speck(at, 2.5 + random() * 1.5, 3 + random() * 2.5),
            )
          : [],
    puffs:
      painter === "fog"
        ? scatter(random, outline, bounds, Math.round(area / 700), 14 + ZONE_DRIFT).map((at) => ({
            at,
            radius: Math.min(22, shoreDistance(at, outline) - ZONE_DRIFT),
            phase: random(),
          }))
        : [],
    ripples: murky ? ripplesIn(outline, ZONE_RIPPLE_SPACING) : [],
  };
}

/** The texture's alpha at render time `seconds`: it breathes by its look's `pulse`, down from its mean. */
export function zoneGroundAlpha(
  art: ZoneArt,
  look: ZoneLook,
  seconds: number,
  still: boolean,
): number {
  const breath = still ? 0 : Math.sin((seconds / PULSE_SECONDS) * Math.PI * 2);
  return GROUND_ALPHA[art.painter] - look.pulse * (0.5 - 0.5 * breath);
}

/** The few drawing calls the moving marks need, in Phaser `Graphics` terms: colours are 0xRRGGBB. */
export interface ZoneMotionPainter {
  fillStyle(colour: number, alpha: number): void;
  lineStyle(width: number, colour: number, alpha: number): void;
  fillCircle(x: number, y: number, radius: number): void;
  strokeCircle(x: number, y: number, radius: number): void;
  lineBetween(x1: number, y1: number, x2: number, y2: number): void;
  fillOutline(outline: readonly Vec2[]): void;
  strokeOutline(outline: readonly Vec2[]): void;
}

/** Where `phase` (0 to 1) is round a beat of `periodSeconds`, at `seconds`; still motion holds it. */
function beat(phase: number, periodSeconds: number, seconds: number, still: boolean): number {
  const moved = still ? 0 : seconds / periodSeconds;
  return (((phase + moved) % 1) + 1) % 1;
}

/** The point `distance` along `line`, wrapping round its length. */
function along(line: readonly Vec2[], distance: number): Vec2 {
  let left = distance;
  for (let at = 1; at < line.length; at += 1) {
    const a = line[at - 1] ?? line[0];
    const b = line[at] ?? a;
    if (a === undefined || b === undefined) {
      break;
    }
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= length) {
      const t = length === 0 ? 0 : left / length;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    left -= length;
  }
  return line[line.length - 1] ?? { x: 0, y: 0 };
}

function lengthOf(line: readonly Vec2[]): number {
  let total = 0;
  for (let at = 1; at < line.length; at += 1) {
    const a = line[at - 1];
    const b = line[at];
    if (a !== undefined && b !== undefined) {
      total += Math.hypot(b.x - a.x, b.y - a.y);
    }
  }
  return total;
}

/** A violet obelisk on `foot`, lit from the north-west, its runes glowing by `glow` (0 to 1). */
function paintObelisk(painter: ZoneMotionPainter, foot: Vec2, line: number, glow: number): void {
  const outline = obeliskOutline(foot);
  const half = SPIRE_LOOK.width / 2;
  // Its shadow falls south-east, away from the sun.
  painter.fillStyle(0x0c0a12, 0.3);
  painter.fillOutline([
    { x: foot.x - half, y: foot.y },
    { x: foot.x + half, y: foot.y },
    { x: foot.x + half + 10, y: foot.y + 5 },
    { x: foot.x + 2, y: foot.y + 5 },
  ]);
  painter.fillStyle(SPIRE_LOOK.stone, 1);
  painter.fillOutline(outline);
  // The east face, away from the sun, in shade.
  const [, footEast, shoulderEast, tip] = outline;
  if (footEast !== undefined && shoulderEast !== undefined && tip !== undefined) {
    painter.fillStyle(0x2c2836, 1);
    painter.fillOutline([{ x: foot.x, y: foot.y }, footEast, shoulderEast, tip]);
  }
  painter.lineStyle(line, SPIRE_LOOK.outline, 1);
  painter.strokeOutline(outline);
  painter.fillStyle(SPIRE_LOOK.rune, 0.06 + 0.1 * glow);
  painter.fillCircle(foot.x, foot.y - SPIRE_LOOK.height * 0.45, 6 + 3 * glow);
  for (const [from, to] of [
    [0.2, 0.3],
    [0.38, 0.48],
    [0.56, 0.66],
  ] as const) {
    painter.lineStyle(1.8 * line, SPIRE_LOOK.rune, 0.55 + 0.45 * glow);
    painter.lineBetween(
      foot.x - 1,
      foot.y - SPIRE_LOOK.height * from,
      foot.x - 1,
      foot.y - SPIRE_LOOK.height * to,
    );
  }
}

/**
 * `art`'s moving marks at render time `seconds`: lava beads running down
 * its cracks, embers glowing and fading, fog puffs drifting, mud
 * bubbles, murky water's ripples, the spire's rings sinking into
 * its obelisk. `line` is 1 CSS px in world units. Under still motion each
 * holds where it is: texture and light stay, drift and flow stop. A ripple
 * off `view`, in the zone's own coordinates, is not drawn (#5267).
 */
export function paintZoneMotion(
  painter: ZoneMotionPainter,
  art: ZoneArt,
  line: number,
  seconds: number,
  still: boolean,
  view: Box,
): void {
  switch (art.painter) {
    case "lava": {
      for (const [index, crackLine] of art.cracks.slice(0, LAVA_BEADS_MAX).entries()) {
        const length = lengthOf(crackLine);
        if (length === 0) {
          continue;
        }
        for (const offset of [0, 0.5]) {
          const t = beat(offset + index * 0.17, length / LAVA_FLOW_SPEED, seconds, still);
          const at = along(crackLine, t * length);
          painter.fillStyle(0xffb03d, 0.35);
          painter.fillCircle(at.x, at.y, 3.2);
          painter.fillStyle(0xfff0a0, 0.95);
          painter.fillCircle(at.x, at.y, 1.4);
        }
      }
      break;
    }
    case "embers": {
      // Scattered at random, so the first are spread over the whole zone.
      for (const speck of art.specks.slice(0, EMBERS_MAX)) {
        const glow = still
          ? 0.6
          : Math.max(0, Math.sin(beat(speck.phase, speck.periodSeconds, seconds, still) * Math.PI));
        painter.fillStyle(0xff6a2a, 0.15 + 0.85 * glow);
        painter.fillCircle(speck.at.x, speck.at.y, speck.size);
        if (glow > 0.7) {
          painter.fillStyle(0xffd060, glow);
          painter.fillCircle(speck.at.x, speck.at.y, speck.size * 0.5);
        }
      }
      break;
    }
    case "fog": {
      for (const puff of art.puffs) {
        const angle = beat(puff.phase, PUFF_SECONDS, seconds, still) * Math.PI * 2;
        const x = puff.at.x + ZONE_DRIFT * Math.cos(angle);
        const y = puff.at.y + ZONE_DRIFT * 0.5 * Math.sin(angle);
        // A soft puff: rings of thin gas, densest at its heart.
        for (const ring of [1, 0.72, 0.45]) {
          painter.fillStyle(0xe0f58a, 0.07);
          painter.fillCircle(x, y, puff.radius * ring);
        }
      }
      break;
    }
    case "mud": {
      for (const speck of art.specks) {
        const t = beat(speck.phase, speck.periodSeconds, seconds, still);
        if (t < 0.85) {
          // Swelling, then a ring as it pops.
          const radius = speck.size * (0.3 + 0.7 * (t / 0.85));
          painter.fillStyle(0x3a2812, 0.55);
          painter.fillCircle(speck.at.x, speck.at.y, radius);
          painter.lineStyle(0.8 * line, 0xc8a070, 0.75);
          painter.strokeCircle(speck.at.x, speck.at.y, radius);
          painter.fillStyle(0xffffff, 0.35);
          painter.fillCircle(speck.at.x - radius * 0.35, speck.at.y - radius * 0.35, radius * 0.25);
        } else {
          const popped = (t - 0.85) / 0.15;
          painter.lineStyle(0.8 * line, 0xc8a070, 0.6 * (1 - popped));
          painter.strokeCircle(speck.at.x, speck.at.y, speck.size * (1 + popped));
        }
      }
      break;
    }
    case "foul-water":
      paintRipples(painter, art.ripples, line, seconds, still, 0x8a9a4a, 0.55, view);
      break;
    case "tainted-water":
      paintRipples(painter, art.ripples, line, seconds, still, 0xc8b84a, 0.45, view);
      break;
    case "spring":
    case "grass":
      break;
    case "spire": {
      // A ring sinks from the zone's edge into the obelisk: the ground is drained.
      const reach = Math.min(art.bounds.width, art.bounds.height) / 2 - 2;
      const t = beat(0, DRAIN_SECONDS, seconds, still);
      painter.lineStyle(1.5 * line, SPIRE_LOOK.ring, 0.5 * t);
      painter.strokeCircle(art.centroid.x, art.centroid.y, reach * (1 - t) + 4);
      const glow = still
        ? 0.5
        : 0.5 + 0.5 * Math.sin(beat(0, RUNE_SECONDS, seconds, still) * Math.PI * 2);
      paintObelisk(painter, art.centroid, line, glow);
      break;
    }
  }
}
