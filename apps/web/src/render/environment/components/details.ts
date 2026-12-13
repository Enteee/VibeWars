/**
 * Map 2.0's detail components (#4926): the small marks that make a
 * surface read as worn: cracks and small stones. Ground, walls and water
 * all draw them.
 */

import { put, stroke, fill, type Placed } from "../../vector/display-list.js";
import {
  between,
  blobPath,
  ellipsePath,
  polylinePath,
  translatePath,
  type Point,
  type Random,
} from "../../vector/path.js";
import { floorDetail } from "./component.js";
import { SHARED } from "../materials/library.js";
import { darker, lighter } from "../materials/tones.js";
import { awayFromLight, contactShadowOffset, type EnvLight } from "../lighting/light.js";

/** A pebble: an oval lit towards `light`, dark under, on its contact shadow. */
export function pebble(
  out: Placed[],
  at: Point,
  r: number,
  random: Random,
  tone: number,
  light: EnvLight,
): void {
  const ry = r * between(random, 0.6, 0.9);
  const turn = (random() - 0.5) * (Math.PI / 3);
  const shade = contactShadowOffset(light, r);
  // Its lit cap and its glint, pushed towards the light.
  const [cap, glint] = [awayFromLight(light, -r * 0.28), awayFromLight(light, -r * 0.52)];
  put(
    out,
    fill(ellipsePath(at.x + shade.dx, at.y + shade.dy, r, ry, turn), SHARED.shadow, 0.35),
    "fine",
  );
  put(out, fill(ellipsePath(at.x, at.y, r, ry, turn), darker(tone, 0.35)), "fine");
  put(out, fill(ellipsePath(at.x + cap.dx, at.y + cap.dy, r * 0.72, ry * 0.6, turn), tone), "fine");
  put(
    out,
    fill(
      ellipsePath(at.x + glint.dx, at.y + glint.dy, r * 0.3, ry * 0.22, turn),
      lighter(tone, 0.45),
    ),
    "fine",
  );
}

/** A crack: a wandering hairline, with a faint lit twin on its side away from the light. */
export function crack(
  out: Placed[],
  at: Point,
  length: number,
  direction: number,
  random: Random,
  dark: number,
  lit: number,
  light: EnvLight,
): void {
  const twin = awayFromLight(light, 1);
  const points: Point[] = [at];
  let [x, y, a] = [at.x, at.y, direction];
  const n = 3 + Math.floor(random() * 4);
  for (let i = 0; i < n; i += 1) {
    a += (random() - 0.5) * 1.1;
    const step = (length / n) * between(random, 0.6, 1.4);
    x += Math.cos(a) * step;
    y += Math.sin(a) * step;
    points.push({ x, y });
  }
  const line = polylinePath(points);
  put(out, stroke(translatePath(line, twin.dx, twin.dy), lit, 0.8, 0.35), "fine");
  put(out, stroke(line, dark, 0.9), "fine");
}

/** Rubble: a heap of fallen stones, the big ones at its back, on one contact shadow. */
export function rubble(
  out: Placed[],
  at: Point,
  scale: number,
  random: Random,
  tone: number,
  light: EnvLight,
): void {
  const shade = contactShadowOffset(light, 6 * scale);
  put(
    out,
    fill(
      ellipsePath(at.x + shade.dx, at.y + shade.dy, 11 * scale, 4.5 * scale),
      SHARED.shadow,
      0.35,
    ),
    "fine",
  );
  const n = 4 + Math.floor(random() * 4);
  for (let i = 0; i < n; i += 1) {
    const t = i / n;
    pebble(
      out,
      {
        x: at.x + (random() - 0.5) * 16 * scale,
        y: at.y - (1 - t) * 3 * scale + (random() - 0.5) * 4 * scale,
      },
      between(random, 1.8, 4.2) * scale * (1.3 - t * 0.6),
      random,
      random() < 0.3 ? darker(tone, 0.15) : tone,
      light,
    );
  }
}

// The details a floor is scattered with (#4929): each drawn on the
// material of the floor it lies on, in that material's own tones.

const ORIGIN = { x: 0, y: 0 };

/** A crack across a floor: a hairline, or (`seared`) a wider split showing the warm seam under a volcanic crust. */
export const crackDetail = floorDetail({
  id: "crack",
  category: "details",
  variants: ["hair", "seared"],
  height: 0,
  // A seared split, up to 30 long in steps that stretch, reaches 36 from where it starts.
  width: 36 * 2,
  draw: (out, variant, material, random, light) => {
    const direction = random() * Math.PI * 2;
    if (variant === "hair") {
      const length = between(random, 10, 22);
      crack(
        out,
        ORIGIN,
        length,
        direction,
        random,
        darker(material.shadow, 0.2),
        material.highlight,
        light,
      );
      return;
    }
    const length = between(random, 16, 30);
    crack(out, ORIGIN, length, direction, random, material.shadow, material.seam, light);
    const fork = { x: Math.cos(direction) * length * 0.4, y: Math.sin(direction) * length * 0.4 };
    crack(
      out,
      fork,
      length * 0.45,
      direction + (random() < 0.5 ? 0.9 : -0.9),
      random,
      material.shadow,
      material.seam,
      light,
    );
  },
});

/** A small heap of fallen stone: the floor's own (`own`), or a ruin's (`ruin`). */
export const rubbleDetail = floorDetail({
  id: "rubble",
  category: "details",
  variants: ["own", "ruin"],
  height: 8,
  // Its stones and their shadows reach 14.
  width: 14 * 2,
  scale: { min: 0.5, max: 0.9 },
  draw: (out, variant, material, random, light) => {
    rubble(out, ORIGIN, 1, random, variant === "ruin" ? SHARED.rockTop : material.highlight, light);
  },
});

/** A loose stone: grey rock (`stone`), or a chip of the floor (`own`). */
export const pebbleDetail = floorDetail({
  id: "pebble",
  category: "details",
  variants: ["stone", "own"],
  height: 3,
  draw: (out, variant, material, random, light) => {
    const tone = variant === "stone" ? SHARED.rockTop : material.highlight;
    pebble(out, ORIGIN, between(random, 1.2, 2.8), random, tone, light);
  },
});

/** A worn area: a long low-contrast shadow where feet have dulled the floor, scuffed darker inside. */
export const wornPatch = floorDetail({
  id: "worn-patch",
  category: "details",
  variants: ["worn"],
  height: 0,
  // Its blob's widest radius, 44, pushed out by its 0.3 wobble.
  width: 44 * 1.3 * 2,
  draw: (out, _variant, material, random) => {
    const [rx, ry] = [between(random, 22, 44), between(random, 10, 20)];
    put(out, fill(blobPath(ORIGIN, rx, ry, random, 10, 0.3), material.shadow, 0.28));
    for (let i = 0; i < 3; i += 1) {
      const at = { x: (random() - 0.5) * rx, y: (random() - 0.5) * ry * 0.8 };
      put(
        out,
        fill(
          blobPath(at, rx * between(random, 0.2, 0.35), ry * 0.3, random, 7, 0.4),
          darker(material.shadow, 0.15),
          0.22,
        ),
      );
    }
  },
});

/** Ash settled on a floor: a soft pale drift, and dark cinders in it. */
export const ashPatch = floorDetail({
  id: "ash-patch",
  category: "details",
  variants: ["ash"],
  height: 0,
  // Its blob's widest radius, 38, pushed out by its 0.4 wobble.
  width: 38 * 1.4 * 2,
  draw: (out, _variant, material, random) => {
    const [rx, ry] = [between(random, 18, 38), between(random, 10, 22)];
    put(out, fill(blobPath(ORIGIN, rx, ry, random, 10, 0.4), material.highlight, 0.3));
    for (let i = 0; i < 3; i += 1) {
      const at = { x: (random() - 0.5) * rx, y: (random() - 0.5) * ry };
      put(out, fill(blobPath(at, rx * 0.35, ry * 0.35, random, 8, 0.4), material.highlight, 0.22));
    }
    for (let i = 0; i < 5; i += 1) {
      const at = { x: (random() - 0.5) * rx * 1.4, y: (random() - 0.5) * ry * 1.4 };
      put(out, fill(ellipsePath(at.x, at.y, between(random, 0.8, 1.6), 0.8), material.shadow, 0.7));
    }
  },
});

/** Cinders cooling in a crust: a few dark grains, one or two still holding the seam's warmth (no glow). */
export const cinderFlecks = floorDetail({
  id: "cinders",
  category: "details",
  variants: ["warm"],
  height: 1,
  draw: (out, _variant, material, random) => {
    for (let i = 0; i < 4; i += 1) {
      const at = { x: (random() - 0.5) * 10, y: (random() - 0.5) * 6 };
      const r = between(random, 0.7, 1.5);
      put(
        out,
        fill(ellipsePath(at.x, at.y, r, r * 0.7), i === 0 ? material.seam : material.shadow, 0.8),
      );
    }
  },
});
