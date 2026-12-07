/**
 * Map 2.0's floor components (#4925): the ground's bed, slab floors,
 * packed dirt, and where one material meets another. Each is #4924's
 * study (docs/art/map-2/research.md, elements 1 and 2) given gameplay
 * geometry: large forms first, edges authored, light telling height,
 * materials lapping rather than abutting.
 */

import { clip, fill, placed, put, stroke, type Placed } from "../../vector/display-list.js";
import {
  between,
  blobPath,
  boxOfPoints,
  ellipsePath,
  insidePolygon,
  polygonPath,
  path,
  polylinePath,
  slabPoints,
  smoothPath,
  translatePath,
  type Box,
  type Path,
  type Point,
  type Random,
} from "../../vector/path.js";
import { crack, pebble } from "./details.js";
import { SHARED } from "../materials/library.js";
import type { Material } from "../materials/material.js";
import { darker, lighter, mixTone } from "../materials/tones.js";

/**
 * A raised plane's edge light (research.md rule 3): the shape, then inside
 * it a copy of its outline pushed south-east drawn lit, so its north-west
 * edge lights up, and one pushed north-west drawn dark.
 */
export function shaded(
  out: Placed[],
  path: Path,
  tone: number,
  lit: number,
  dark: number,
  width: number,
  inner: readonly Placed[] = [],
): void {
  put(out, fill(path, tone));
  put(
    out,
    clip(path, [
      ...inner,
      placed(stroke(translatePath(path, width, width), lit, width * 2, 1, false)),
      placed(stroke(translatePath(path, -width, -width), dark, width * 2, 1, false)),
    ]),
  );
}

/** A grass tuft: four to six tapered blades from one root, the sunward ones lit. */
export function tuft(out: Placed[], at: Point, r: number, random: Random): void {
  const n = 4 + Math.floor(random() * 3);
  for (let i = 0; i < n; i += 1) {
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 1.9 + (random() - 0.5) * 0.3;
    const length = r * between(random, 0.7, 1.3);
    const tip = { x: at.x + Math.cos(a) * length, y: at.y + Math.sin(a) * length };
    const bend = {
      x: at.x + Math.cos(a) * length * 0.5 + (random() - 0.5) * 2,
      y: at.y + Math.sin(a) * length * 0.5,
    };
    put(
      out,
      stroke(
        path().move(at.x, at.y).quad(bend.x, bend.y, tip.x, tip.y).done(),
        a < -Math.PI / 2 ? SHARED.plantLit : SHARED.plant,
        1.1,
      ),
      true,
    );
  }
}

/**
 * `outline` walked every `step` units with each point pushed up to
 * `jitter` off it, smoothed: a boundary that wanders rather than ruled.
 */
export function wanderingOutline(
  outline: readonly Point[],
  step: number,
  jitter: number,
  random: Random,
): readonly Point[] {
  const points: Point[] = [];
  outline.forEach((from, i) => {
    const to = outline[(i + 1) % outline.length] ?? from;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const count = Math.max(1, Math.round(length / step));
    for (let k = 0; k < count; k += 1) {
      const t = k / count;
      points.push({
        x: from.x + (to.x - from.x) * t + (random() - 0.5) * 2 * jitter,
        y: from.y + (to.y - from.y) * t + (random() - 0.5) * 2 * jitter,
      });
    }
  });
  return points;
}

/**
 * `outline` walked every `step` units with each point pushed between
 * `from` and `to` units inside it, square to its side: a line that
 * wanders along the inside of an edge without crossing it.
 */
export function wanderingInset(
  outline: readonly Point[],
  step: number,
  from: number,
  to: number,
  random: Random,
): readonly Point[] {
  const area = outline.reduce((sum, a, i) => {
    const b = outline[(i + 1) % outline.length] ?? a;
    return sum + a.x * b.y - b.x * a.y;
  }, 0);
  const inward = area > 0 ? 1 : -1;
  const points: Point[] = [];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length] ?? a;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length === 0) {
      return;
    }
    const [nx, ny] = [(-(b.y - a.y) / length) * inward, ((b.x - a.x) / length) * inward];
    const count = Math.max(1, Math.round(length / step));
    for (let k = 0; k < count; k += 1) {
      const t = (k + 0.5) / count;
      const depth = between(random, from, to);
      points.push({
        x: a.x + (b.x - a.x) * t + nx * depth,
        y: a.y + (b.y - a.y) * t + ny * depth,
      });
    }
  });
  return points;
}

/**
 * The ground's low-contrast patches over `box` (research.md "Jungle
 * floor"): one blob every 1 800 square units at its material's detail
 * scale, a shade lighter or darker.
 */
export function groundPatches(out: Placed[], box: Box, material: Material, random: Random): void {
  const [w, h] = [box.right - box.left, box.bottom - box.top];
  const s = material.detailScale;
  const count = Math.round((w * h) / (1800 * s * s));
  for (let i = 0; i < count; i += 1) {
    const at = { x: box.left + random() * w, y: box.top + random() * h };
    const tone = random() < 0.5 ? material.highlight : material.shadow;
    put(
      out,
      fill(
        blobPath(at, between(random, 18, 44) * s, between(random, 10, 26) * s, random, 8, 0.35),
        tone,
        0.7,
      ),
    );
  }
}

/** Small highlights over `box`, as often and as bright as `material` says. */
function specks(out: Placed[], box: Box, material: Material, random: Random): void {
  const [w, h] = [box.right - box.left, box.bottom - box.top];
  const s = material.detailScale;
  for (let i = 0; i < (material.wear.specks * w * h) / (500 * s * s); i += 1) {
    put(
      out,
      fill(
        ellipsePath(box.left + random() * w, box.top + random() * h, 1.3 * s, 0.8 * s),
        lighter(material.base, material.lighting.sheen),
        0.5,
      ),
      true,
    );
  }
}

/**
 * A soft floor inside `outline` (§8.1 dirt, grass, snow): its body,
 * low-contrast patches with soft edges, and specks; no pieces to cut it.
 */
export function patchFloor(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
): void {
  const outlinePath = polygonPath(outline);
  const box = boxOfPoints(outline);
  const inner: Placed[] = [];
  groundPatches(inner, box, material, random);
  specks(inner, box, material, random);
  put(out, fill(outlinePath, material.base));
  put(out, clip(outlinePath, inner));
}

/**
 * Water inside `outline` (§8.1 water): a distinct edge, its depth tones
 * banded in from the edge, short lit ripples and highlights. Its motion
 * is #4931's.
 */
export function rippleFloor(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
): void {
  const outlinePath = polygonPath(outline);
  const box = boxOfPoints(outline);
  const [w, h] = [box.right - box.left, box.bottom - box.top];
  const centre = { x: box.left + w / 2, y: box.top + h / 2 };
  const s = material.detailScale;
  const inner: Placed[] = [];
  material.secondary.forEach((tone, i) => {
    const k = 1 - i / material.secondary.length;
    put(inner, fill(blobPath(centre, (w / 2) * k, (h / 2) * k, random, 10, 0.2), tone));
  });
  for (let i = 0; i < (w * h) / (2400 * s * s); i += 1) {
    const at = { x: box.left + random() * w, y: box.top + random() * h };
    const half = between(random, 4, 10) * s;
    put(
      inner,
      stroke(
        polylinePath([
          { x: at.x - half, y: at.y },
          { x: at.x, y: at.y - 1.2 * s },
          { x: at.x + half, y: at.y },
        ]),
        material.highlight,
        1.1,
        0.45,
      ),
    );
  }
  specks(inner, box, material, random);
  put(out, fill(outlinePath, material.base));
  put(out, clip(outlinePath, inner));
  put(out, stroke(outlinePath, material.seam, material.edge.width * 2, 0.9));
  put(
    out,
    stroke(
      translatePath(outlinePath, material.edge.width, material.edge.width),
      lighter(material.base, material.edge.lit),
      material.edge.width,
      0.6,
    ),
  );
}

/** One slab of a floor laid in running bond. */
interface Slab {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly points: readonly Point[];
}

/** Slabs in running bond over `box`: rows 26 to 42 deep, slabs 34 to 60 wide, one in six a double. */
function slabsOver(box: Box, random: Random, scale: number): readonly Slab[] {
  const slabs: Slab[] = [];
  let [y, row] = [box.top - 6, 0];
  while (y < box.bottom) {
    const h = between(random, 26, 42) * scale;
    let x = box.left - 8 - (row % 2) * between(random, 16, 30) * scale;
    while (x < box.right) {
      const w = (random() < 0.15 ? between(random, 70, 90) : between(random, 34, 60)) * scale;
      slabs.push({ x, y, w, h, points: slabPoints(x + 1.3, y + 1.3, w - 2.6, h - 2.6, random) });
      x += w;
    }
    y += h;
    row += 1;
  }
  return slabs;
}

/**
 * A slab floor inside `outline` (research.md element 1): slabs in four
 * shades and one warm in eight, each mottled, lit north-west and dark
 * south-east so it reads as a plate; cracks, chipped corners, specks,
 * moss in the shaded seams, and, when `missing`, one slab gone to the
 * bed, each as often and as large as its material says. A slab the
 * outline cuts is clipped to it; the rest are not.
 */
export function slabFloor(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
  missing: boolean,
): void {
  const { edge, wear, lighting, roughness, detailScale: scale } = material;
  const outlinePath = polygonPath(outline);
  put(out, fill(outlinePath, material.seam));
  const slabs = slabsOver(boxOfPoints(outline), random, material.detailScale);
  const gone = missing ? Math.floor(slabs.length * 0.55) : -1;
  const warm = mixTone(material.base, SHARED.earthLit, 0.35);
  slabs.forEach((slab, index) => {
    const corners = [
      { x: slab.x, y: slab.y },
      { x: slab.x + slab.w, y: slab.y },
      { x: slab.x + slab.w, y: slab.y + slab.h },
      { x: slab.x, y: slab.y + slab.h },
    ];
    const inside = corners.filter((corner) => insidePolygon(corner, outline)).length;
    const centre = { x: slab.x + slab.w / 2, y: slab.y + slab.h / 2 };
    if (inside === 0 && !insidePolygon(centre, outline)) {
      return;
    }
    const drawn: Placed[] = [];
    const path = polygonPath(slab.points);
    if (index === gone) {
      // The bed shows: packed earth, pebbles and a tuft.
      put(drawn, fill(path, mixTone(material.seam, SHARED.earth, 0.45)));
      for (let k = 0; k < 5; k += 1) {
        pebble(
          drawn,
          { x: slab.x + 6 + random() * (slab.w - 12), y: slab.y + 5 + random() * (slab.h - 10) },
          between(random, 1.6, 3.2),
          random,
          SHARED.rockTop,
        );
      }
      tuft(drawn, { x: slab.x + slab.w * 0.6, y: slab.y + slab.h * 0.5 }, 5, random);
    } else {
      const tone =
        random() < wear.warm
          ? warm
          : (material.secondary[Math.floor(random() * material.secondary.length)] ?? material.base);
      const mottle = [0, 1].map(() =>
        placed(
          fill(
            blobPath(
              { x: slab.x + random() * slab.w, y: slab.y + random() * slab.h },
              between(random, 8, 18),
              between(random, 5, 11),
              random,
              7,
              0.4,
            ),
            random() < 0.5 ? lighter(tone, roughness) : darker(tone, roughness),
          ),
        ),
      );
      // Soft edges: §9 keeps high-contrast patterns from under the characters.
      shaded(
        drawn,
        path,
        tone,
        lighter(tone, edge.lit),
        darker(tone, edge.shade),
        edge.width,
        mottle,
      );
      if (random() < wear.cracks) {
        crack(
          drawn,
          { x: slab.x + 4 + random() * (slab.w - 8), y: slab.y + 3 + random() * (slab.h - 6) },
          between(random, 10, 24),
          random() * Math.PI * 2,
          random,
          darker(tone, 0.48),
          lighter(tone, 0.3),
        );
      }
      if (random() < wear.chips) {
        // A chip off a corner: the bed shows.
        const at = {
          x: random() < 0.5 ? slab.x + 1.5 : slab.x + slab.w - 1.5,
          y: random() < 0.5 ? slab.y + 1.5 : slab.y + slab.h - 1.5,
        };
        const [r, turn] = [between(random, 3, 6), random() * Math.PI * 2];
        const turned = (x: number, y: number): Point => ({
          x: at.x + x * Math.cos(turn) - y * Math.sin(turn),
          y: at.y + x * Math.sin(turn) + y * Math.cos(turn),
        });
        put(
          drawn,
          fill(polygonPath([at, turned(r, 0), turned(-r * 0.3 + r, r * 0.8)]), material.seam),
        );
      }
      for (let k = 0; k < (wear.specks * slab.w * slab.h) / (500 * scale * scale); k += 1) {
        put(
          drawn,
          fill(
            ellipsePath(
              slab.x + 3 + random() * (slab.w - 6),
              slab.y + 3 + random() * (slab.h - 6),
              1.3 * scale,
              0.8 * scale,
            ),
            lighter(tone, lighting.sheen),
            0.7,
          ),
          true,
        );
      }
      if (random() < wear.moss) {
        // Moss in the shaded seam, in the lee of its north or west neighbour.
        const along = random() < 0.5;
        const at = along
          ? { x: slab.x + 4 + random() * (slab.w - 14), y: slab.y + 0.6 }
          : { x: slab.x + 0.5, y: slab.y + 4 + random() * (slab.h - 12) };
        put(
          drawn,
          fill(
            blobPath(
              at,
              along ? between(random, 6, 12) : 1.6,
              along ? 1.7 : between(random, 4, 9),
              random,
              7,
              0.35,
            ),
            SHARED.moss,
            0.85,
          ),
        );
      }
    }
    if (inside === 4) {
      out.push(...drawn);
    } else {
      put(out, clip(outlinePath, drawn));
    }
  });
}

/**
 * Packed dirt inside `outline` (research.md element 2): clay with
 * low-contrast patches and trodden dark marks, pebbles, and a grass patch
 * thinning out with tufts. Its edge is the outline: where it meets the
 * floor round it, that floor's transition band (#4928) breaks it.
 */
export function dirtFloor(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
): void {
  const edge = polygonPath(outline);
  const box = boxOfPoints(outline);
  const [w, h] = [box.right - box.left, box.bottom - box.top];
  const inner: Placed[] = [];
  const add: Placed[] = [];
  put(add, fill(edge, material.base));
  for (let i = 0; i < (w * h) / 900; i += 1) {
    const at = { x: box.left + random() * w, y: box.top + random() * h };
    put(
      inner,
      fill(
        blobPath(at, between(random, 14, 36), between(random, 8, 20), random, 8, 0.4),
        random() < 0.5 ? material.highlight : material.shadow,
        0.65,
      ),
    );
  }
  for (let i = 0; i < (w * h) / 4000; i += 1) {
    const at = { x: box.left + random() * w, y: box.top + random() * h };
    put(
      inner,
      fill(
        blobPath(at, between(random, 6, 14), between(random, 2.5, 5.5), random, 7, 0.4),
        material.shadow,
        0.5,
      ),
    );
  }
  // Grass on its north-west side, thinning toward the middle.
  const grass = { x: box.left + w * 0.22, y: box.top + h * 0.25 };
  put(inner, fill(blobPath(grass, w * 0.26, h * 0.3, random, 11, 0.3), SHARED.plant, 0.3));
  // Its patches stop short of the edge on a wandering line, so the plain rim
  // runs on into the transition band round it with no seam.
  const worn = smoothPath(wanderingInset(outline, 30, 8, 20, random), true);
  put(add, clip(edge, [placed(clip(worn, inner))]));
  for (let i = 0; i < (w * h) / 1600; i += 1) {
    const at = { x: box.left + 4 + random() * (w - 8), y: box.top + 4 + random() * (h - 8) };
    const near = Math.hypot((at.x - grass.x) / w, (at.y - grass.y) / h);
    if (random() > 0.9 - near * 1.4) {
      continue;
    }
    tuft(add, at, between(random, 3.5, 6.5), random);
  }
  for (let i = 0; i < (w * h) / 2200; i += 1) {
    const at = { x: box.left + 4 + random() * (w - 8), y: box.top + 4 + random() * (h - 8) };
    pebble(
      add,
      at,
      between(random, 1.4, 3.2),
      random,
      random() < 0.5 ? SHARED.rockTop : material.highlight,
    );
  }
  out.push(...add);
}
