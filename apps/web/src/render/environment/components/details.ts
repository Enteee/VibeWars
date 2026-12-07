/**
 * Map 2.0's detail components (#4926): the small marks that make a
 * surface read as worn: cracks and small stones. Ground, walls and water
 * all draw them.
 */

import { put, stroke, fill, type Placed } from "../../vector/display-list.js";
import {
  between,
  ellipsePath,
  polylinePath,
  translatePath,
  type Point,
  type Random,
} from "../../vector/path.js";
import { SHARED } from "../materials/library.js";
import { darker, lighter } from "../materials/tones.js";

/** A pebble: an oval lit north-west, dark under, on its contact shadow. */
export function pebble(out: Placed[], at: Point, r: number, random: Random, tone: number): void {
  const ry = r * between(random, 0.6, 0.9);
  const turn = (random() - 0.5) * (Math.PI / 3);
  put(
    out,
    fill(ellipsePath(at.x + r * 0.35, at.y + ry * 0.45, r, ry, turn), SHARED.shadow, 0.35),
    true,
  );
  put(out, fill(ellipsePath(at.x, at.y, r, ry, turn), darker(tone, 0.35)), true);
  put(
    out,
    fill(ellipsePath(at.x - r * 0.18, at.y - ry * 0.22, r * 0.72, ry * 0.6, turn), tone),
    true,
  );
  put(
    out,
    fill(
      ellipsePath(at.x - r * 0.35, at.y - ry * 0.4, r * 0.3, ry * 0.22, turn),
      lighter(tone, 0.45),
    ),
    true,
  );
}

/** A crack: a wandering hairline, with a faint lit twin south-east of it. */
export function crack(
  out: Placed[],
  at: Point,
  length: number,
  direction: number,
  random: Random,
  dark: number,
  light: number,
): void {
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
  put(out, stroke(translatePath(line, 0.7, 0.7), light, 0.8, 0.35), true);
  put(out, stroke(line, dark, 0.9), true);
}

/** Rubble: a heap of fallen stones, the big ones at its back, on one contact shadow. */
export function rubble(
  out: Placed[],
  at: Point,
  scale: number,
  random: Random,
  tone: number,
): void {
  put(
    out,
    fill(ellipsePath(at.x + 2, at.y + 2, 11 * scale, 4.5 * scale), SHARED.shadow, 0.35),
    true,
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
    );
  }
}
