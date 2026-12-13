/**
 * Map 2.0's water (#4925, #4924's element 3): no shore line is drawn, yet
 * the edge is distinct, because the tone steps: wet ground outside it,
 * then a lap, shallow, mid and deep bands, each the shore's own curve
 * moved further in. The bed's pebbles show through the shallow, boulders
 * wade at the shore with foam where they meet it, short pale dashes lie
 * on open water and reeds grow on the bank.
 */

import {
  clip,
  fill,
  placed,
  put,
  stroke,
  type Paint,
  type Placed,
} from "../../vector/display-list.js";
import {
  between,
  blobPath,
  boxOfPoints,
  ellipsePath,
  insidePolygon,
  pathBox,
  polylinePath,
  signedArea,
  smoothPath,
  type Point,
  type Random,
} from "../../vector/path.js";
import type { WaterRegion } from "../composition/map-interpretation.js";
import { awayFromLight, type EnvLight } from "../lighting/light.js";
import { defineComponent, LIFE_SIZE, UPRIGHT } from "./component.js";
import { SHARED } from "../materials/library.js";
import { boulder, reeds } from "./nature.js";
import { pebble } from "./details.js";
import { wanderingOutline } from "./ground.js";
import { mixTone } from "../materials/tones.js";

/** Its bands, from the shore in: how far in each starts, and its tone. Deep water has all, a ford the first. */
const BANDS: readonly { readonly from: number; readonly tone: number }[] = [
  { from: 3, tone: SHARED.shallow },
  { from: 16, tone: SHARED.mid },
  { from: 40, tone: SHARED.deep },
];

/** Draws `water`, lifted to its layer. */
function water(out: Placed[], body: WaterRegion, random: Random, light: EnvLight): void {
  const outline = body.outline.map(({ x, y }) => ({ x, y: y - body.lift }));
  const shore = smoothPath(outline, true);
  const lap = mixTone(SHARED.wet, SHARED.shallow, 0.35);
  // Wet ground, 9 units out from the shore.
  put(out, stroke(shore, SHARED.wet, 18, 0.85));
  put(out, fill(shore, lap));
  const bands = body.depth === "deep" ? BANDS : BANDS.slice(0, 1);
  const inner: Placed[] = [];
  // Each band is the water inside it: the colour beyond fills, the band's own is a wide stroke on the shore.
  const deepest = bands[bands.length - 1];
  if (deepest !== undefined) {
    put(inner, fill(shore, deepest.tone));
  }
  for (let i = bands.length - 2; i >= 0; i -= 1) {
    const band = bands[i];
    const next = bands[i + 1];
    if (band === undefined || next === undefined) {
      continue;
    }
    const curve = smoothPath(wanderingOutline(outline, 40, next.from * 0.15, random), true);
    put(inner, stroke(curve, band.tone, next.from * 2));
  }
  put(inner, stroke(shore, lap, 6));
  // The bed's pebbles through the shallow, dimmed.
  const box = boxOfPoints(outline);
  const pebbles: Placed[] = [];
  outline.forEach((at, i) => {
    if (i % 2 === 1) {
      return;
    }
    for (let k = 0; k < 3; k += 1) {
      pebble(
        pebbles,
        { x: at.x + (random() - 0.5) * 20, y: at.y + (random() - 0.5) * 20 },
        between(random, 1.2, 2.6),
        random,
        0x5a5c52,
        light,
      );
    }
  });
  inner.push(...pebbles.map((pebble) => ({ ...pebble, paint: withAlpha(pebble.paint, 0.4) })));
  // Highlights on the open water: short pale dashes, tilted toward the sun.
  const [w, h] = [box.right - box.left, box.bottom - box.top];
  for (let i = 0; i < (w * h) / 5000; i += 1) {
    const at = { x: box.left + random() * w, y: box.top + random() * h };
    if (!insidePolygon(at, outline)) {
      continue;
    }
    put(
      inner,
      stroke(
        polylinePath([
          at,
          { x: at.x + between(random, 4, 11), y: at.y - between(random, 0.5, 1.5) },
        ]),
        mixTone(SHARED.foam, SHARED.shallow, 0.3),
        0.9,
        between(random, 0.25, 0.6),
      ),
    );
  }
  put(out, clip(shore, inner));
  // Boulders along the shore, wading, foam where the water meets them.
  outline.forEach((at, i) => {
    if (i % 9 !== 4 || random() < 0.35) {
      return;
    }
    const r = between(random, 7, 14);
    const stone = { x: at.x + (random() - 0.5) * 6, y: at.y + (random() - 0.5) * 6 };
    // Its rings in the water lie on the side away from the light, where its shade falls.
    const [near, far] = [awayFromLight(light, 2.8), awayFromLight(light, 4.2)];
    boulder(out, stone, r, random, light, r * 0.8);
    put(
      out,
      clip(shore, [
        placed(fill(ellipsePath(stone.x, stone.y, r * 1.1, r * 0.9), SHARED.shallow, 0.55)),
      ]),
    );
    for (let k = 0; k < 4; k += 1) {
      const a = Math.PI * between(random, 0.1, 0.7);
      put(
        out,
        fill(
          ellipsePath(
            stone.x + Math.cos(a) * r * 1.1,
            stone.y + Math.sin(a) * r * 0.9,
            between(random, 1.5, 3.5),
            0.9,
          ),
          SHARED.foam,
          between(random, 0.45, 0.75),
        ),
        "fine",
      );
    }
    put(
      out,
      clip(shore, [
        placed(
          stroke(
            ellipsePath(stone.x + near.dx, stone.y + near.dy, r * 1.5, r * 1.1),
            SHARED.ripple,
            0.9,
            0.45,
          ),
        ),
        placed(
          stroke(
            ellipsePath(stone.x + far.dx, stone.y + far.dy, r * 2, r * 1.45),
            SHARED.ripple,
            0.8,
            0.28,
          ),
        ),
      ]),
    );
  });
  // Reeds on the bank, just outside the shore.
  const centre = { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
  outline.forEach((at, i) => {
    if (i % 5 !== 2 || random() < 0.4) {
      return;
    }
    const away = Math.hypot(at.x - centre.x, at.y - centre.y) || 1;
    const bank: Point = {
      x: at.x + ((at.x - centre.x) / away) * between(random, 10, 18),
      y: at.y + ((at.y - centre.y) / away) * between(random, 10, 18),
    };
    reeds(out, bank, between(random, 0.8, 1.15), random, light);
  });
}

/** How far in from the shore a glow pool's surface starts: past the wet lip, which stays lit. */
const GLOW_INSET = 10;
/**
 * How far a glow pool's sheets step from mid water to `SHARED.glow`,
 * from the rim in: opaque, so tiles meet without a seam, the soft edge
 * in the tone rather than in alpha. Dim: on screen a pool sits between
 * the slate round it and a spring zone, never louder than the spring.
 */
const GLOW_STEPS = [0.04, 0.09, 0.13] as const;
/** The tone at a glow pool's heart. */
export const GLOW_HEART = mixTone(SHARED.mid, SHARED.glow, GLOW_STEPS[2]);

/** `outline` moved `by` inward along each corner's bisector. */
export function insetOutline(outline: readonly Point[], by: number): Point[] {
  const turn = signedArea(outline) > 0 ? 1 : -1;
  return outline.map((at, i) => {
    const before = outline[(i + outline.length - 1) % outline.length] ?? at;
    const after = outline[(i + 1) % outline.length] ?? at;
    const [ax, ay] = [after.x - before.x, after.y - before.y];
    const length = Math.hypot(ax, ay) || 1;
    // The inward normal of the chord through the corner's neighbours.
    return { x: at.x - (turn * ay * by) / length, y: at.y + (turn * ax * by) / length };
  });
}

/**
 * Draws a glow pool's surface (#5149), lifted to its layer: a pale sheet
 * inside the wet lip, its edge soft, under a net of caustic cells a step
 * lighter. Static: nothing moves.
 */
function glowSurface(out: Placed[], body: WaterRegion, random: Random): void {
  const outline = body.outline.map(({ x, y }) => ({ x, y: y - body.lift }));
  GLOW_STEPS.forEach((step, k) => {
    put(
      out,
      fill(
        smoothPath(insetOutline(outline, GLOW_INSET + k * 4), true),
        mixTone(SHARED.mid, SHARED.glow, step),
      ),
    );
  });
  const inside = insetOutline(outline, GLOW_INSET + 8);
  const surface = smoothPath(inside, true);
  const box = pathBox(surface);
  const cells: Placed[] = [];
  // Packed so each cell's outline crosses its neighbours': a net, not loose scales.
  for (let y = box.top; y < box.bottom; y += 30) {
    for (let x = box.left; x < box.right; x += 36) {
      const centre = { x: x + between(random, 0, 10), y: y + between(random, 0, 8) };
      if (!insidePolygon(centre, inside)) {
        continue;
      }
      put(
        cells,
        stroke(
          blobPath(centre, between(random, 18, 24), between(random, 15, 20), random, 7, 0.25),
          SHARED.glowCell,
          between(random, 1.2, 1.6),
          between(random, 0.3, 0.45),
        ),
      );
    }
  }
  put(out, clip(surface, cells));
}

/** `paint` at `alpha` of its own opacity. */
function withAlpha(paint: Paint, alpha: number): Paint {
  switch (paint.kind) {
    case "fill":
    case "stroke":
      return { ...paint, alpha: paint.alpha * alpha };
    case "gradient":
      return {
        ...paint,
        stops: paint.stops.map((stop) => ({ ...stop, alpha: stop.alpha * alpha })),
      };
    case "clip":
      return {
        ...paint,
        paints: paint.paints.map((inner) => ({ ...inner, paint: withAlpha(inner.paint, alpha) })),
      };
  }
}

export const pool = defineComponent<WaterRegion>({
  id: "water",
  category: "water",
  material: null,
  origin: { x: 0, y: 0 },
  dimensions: { width: 0, height: 0 },
  variants: ["still"],
  rotation: UPRIGHT,
  scale: LIFE_SIZE,
  layers: ["floor"],
  build: (built, body, _variant, random, light) => {
    water(built.floor, body, random, light);
  },
});

/** A glow pool's self-lit surface (#5149), drawn in its layer's glow plane over the shore `pool` draws. */
export const glowPool = defineComponent<WaterRegion>({
  id: "glow-water",
  category: "water",
  material: null,
  origin: { x: 0, y: 0 },
  dimensions: { width: 0, height: 0 },
  variants: ["still"],
  rotation: UPRIGHT,
  scale: LIFE_SIZE,
  layers: ["floor"],
  build: (built, body, _variant, random) => {
    glowSurface(built.floor, body, random);
  },
});
