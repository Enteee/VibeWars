/**
 * Map 2.0's built components (#4925): a wall with thickness, a deck's top,
 * edge and face, and a stair (#4924's elements 4 and 6). Every raised
 * element shares four operations, as research.md has them: edge light by
 * an offset outline, a face graded dark to its foot, a contact shadow and
 * the sun's hard shadow on the floor under it.
 */

import { ELEVATION_STEP } from "@vibewars/game-maps/schema";

import { clip, fill, placed, put, stroke, type Placed } from "../vector/display-list.js";
import {
  between,
  blobPath,
  boxOfPoints,
  polygonPath,
  polylinePath,
  slabPoints,
  type Point,
  type Random,
} from "../vector/path.js";
import type { DeckPlatform, Stair, WallPiece } from "./map-interpretation.js";
import { MATERIALS, SHARED, type Material } from "./materials.js";
import { fern, hangingRoot, vine } from "./plants.js";
import { shaded, slabFloor } from "./surface.js";
import { darker, lighter } from "./tones.js";

/** How dark the sun's shadow falls: research.md's 55 % of the shadow tone. */
const SHADOW_ALPHA = 0.55;

/** Where a raised element's art goes: the floor under it, its sides, and its top. */
export interface Built {
  readonly floor: Placed[];
  readonly side: Placed[];
  readonly top: Placed[];
}

/** How much light a deck's top gains per level above the ground. */
const LEVEL_LIGHT = 0.07;

const lifted = (points: readonly Point[], by: number): readonly Point[] =>
  points.map(({ x, y }) => ({ x, y: y - by }));

/**
 * Where `outline` reaches across the band from `top` to `bottom`: its
 * least and greatest x there, or undefined if it misses the band.
 */
function spanAcross(
  outline: readonly Point[],
  top: number,
  bottom: number,
): readonly [number, number] | undefined {
  let [least, most] = [Infinity, -Infinity];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length] ?? a;
    const [low, high] = [Math.max(top, Math.min(a.y, b.y)), Math.min(bottom, Math.max(a.y, b.y))];
    if (low > high) {
      return;
    }
    for (const y of [low, high]) {
      const x = a.y === b.y ? Math.min(a.x, b.x) : a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
      const far = a.y === b.y ? Math.max(a.x, b.x) : x;
      least = Math.min(least, x);
      most = Math.max(most, far);
    }
  });
  return least <= most ? [least, most] : undefined;
}

/**
 * Fieldstone in courses over `outline`, as paints: mortar, then each
 * stone lit north-west and dark south-east. A course lays stones only
 * across the outline's span, so a long diagonal wall costs its length,
 * not its box's area.
 */
function fieldstone(
  outline: readonly Point[],
  tone: number,
  mortar: number,
  course: number,
  random: Random,
): Placed[] {
  const out: Placed[] = [];
  const box = boxOfPoints(outline);
  const h = box.bottom - box.top;
  put(
    out,
    fill(
      polygonPath([
        { x: box.left, y: box.top },
        { x: box.right, y: box.top },
        { x: box.right, y: box.bottom },
        { x: box.left, y: box.bottom },
      ]),
      mortar,
    ),
  );
  let [y, row] = [box.top, 0];
  while (y < box.bottom - 1) {
    const ch = Math.min(course * between(random, 0.8, 1.3), box.bottom - y);
    const [left, right] = spanAcross(outline, y, y + ch) ?? [0, 0];
    let x = left - (row % 2) * between(random, 4, 10);
    while (x < right) {
      const sw = between(random, 7, 19);
      const [from, to] = [Math.max(left, x) + 0.8, Math.min(right, x + sw) - 0.8];
      if (to - from > 2 && ch > 2) {
        const pick = random();
        const shade = pick < 0.5 ? tone : pick < 0.75 ? lighter(tone, 0.08) : darker(tone, 0.1);
        shaded(
          out,
          polygonPath(slabPoints(from, y + 0.8, to - from, ch - 1.6, random, 0.9)),
          shade,
          lighter(shade, 0.35),
          darker(shade, 0.4),
          0.8,
        );
      }
      x += sw;
    }
    y += ch;
    row += 1;
  }
  return h > 0 ? out : [];
}

/** A face falling from a top edge to a foot: stone courses, graded dark to the foot, moss at the damp bottom. */
function face(
  out: Placed[],
  quad: readonly Point[],
  material: Material,
  random: Random,
  course: number,
): void {
  const path = polygonPath(quad);
  const box = boxOfPoints(quad);
  const [topY, footY] = [box.top, box.bottom];
  const inner: Placed[] = [
    ...fieldstone(quad, material.face, darker(material.face, 0.45), course, random),
    placed({
      kind: "gradient",
      path,
      from: { x: box.left, y: topY },
      to: { x: box.left, y: footY },
      stops: [
        { at: 0, colour: SHARED.shadow, alpha: 0.05 },
        { at: 1, colour: SHARED.shadow, alpha: 0.5 },
      ],
    }),
  ];
  const [w] = [box.right - box.left];
  for (let i = 0; i < w / 14; i += 1) {
    const at = { x: box.left + random() * w, y: footY - 2 - random() * 5 };
    put(
      inner,
      fill(
        blobPath(at, between(random, 4, 9), between(random, 2, 4), random, 7, 0.4),
        SHARED.moss,
        0.6,
      ),
    );
  }
  put(out, fill(path, material.face));
  put(out, clip(path, inner));
  put(out, stroke(path, SHARED.ink, 0.9, 0.6));
}

/** The sun's shadow of a footprint on the floor it stands on, and a contact shadow along its seen feet. */
function shadowOn(out: Placed[], shadow: readonly Point[], floorLift: number): void {
  if (shadow.length > 2) {
    put(out, fill(polygonPath(lifted(shadow, floorLift)), SHARED.shadow, SHADOW_ALPHA));
  }
}

/**
 * A wall (research.md element 4): its sun shadow and contact shadow on
 * its floor; each seen face in fieldstone graded to its foot, moss and a
 * fern there; a top in larger stones, its north-west edges lit, inked.
 */
export function wall(built: Built, piece: WallPiece, random: Random): void {
  const material = MATERIALS[piece.material];
  shadowOn(built.floor, piece.shadow, piece.lift);
  for (const segment of piece.segments) {
    if (!segment.seen) {
      continue;
    }
    const foot = lifted([segment.from, segment.to], piece.lift);
    const [a, b] = [foot[0], foot[1]];
    if (a === undefined || b === undefined) {
      continue;
    }
    put(
      built.floor,
      fill(
        polygonPath([a, b, { x: b.x + 1, y: b.y + 3.5 }, { x: a.x + 1, y: a.y + 3.5 }]),
        SHARED.shadow,
        0.35,
      ),
    );
    face(built.side, segment.face, material, random, 8);
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length > 60 && random() < 0.7) {
      const t = between(random, 0.2, 0.8);
      fern(
        built.floor,
        { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + 10 },
        between(random, 8, 11),
        random,
      );
    }
  }
  const top = polygonPath(piece.top);
  const topBox = boxOfPoints(piece.top);
  put(built.top, fill(top, SHARED.rockTop));
  put(built.top, clip(top, fieldstone(piece.top, SHARED.rockTop, material.bed, 10, random)));
  // The lip: lit along the north and west edges of the top, a hairline along the others.
  for (const segment of piece.segments) {
    const [from, to] = segment.top;
    const sunward = segment.normal.x + segment.normal.y < 0;
    put(
      built.top,
      stroke(
        polylinePath([
          { x: from.x - segment.normal.x * 0.9, y: from.y - segment.normal.y * 0.9 },
          { x: to.x - segment.normal.x * 0.9, y: to.y - segment.normal.y * 0.9 },
        ]),
        sunward ? SHARED.rockLit : darker(SHARED.rockTop, 0.4),
        sunward ? 1.8 : 1,
        sunward ? 0.9 : 0.6,
      ),
    );
  }
  put(built.top, stroke(top, SHARED.ink, 1, 0.9));
  const wide = topBox.right - topBox.left > 120;
  if (wide && random() < 0.6) {
    vine(
      built.top,
      { x: topBox.left + between(random, 20, topBox.right - topBox.left - 20), y: topBox.top + 4 },
      Math.PI / 2,
      between(random, 40, 64),
      random,
    );
  }
}

/** Timber decking over `outline`: logs side by side across the span, each lit on its crest, ends dark. */
function timberTop(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
): void {
  const path = polygonPath(outline);
  const box = boxOfPoints(outline);
  const along = box.right - box.left > box.bottom - box.top;
  const inner: Placed[] = [];
  const span = along ? box.right - box.left : box.bottom - box.top;
  const across = along ? box.bottom - box.top : box.right - box.left;
  for (let at = 0; at < span; at += between(random, 9, 12)) {
    const log = between(random, 8, 11);
    const tone = material.shades[Math.floor(random() * material.shades.length)] ?? material.base;
    const rect = along
      ? { x: box.left + at, y: box.top - 2, w: log, h: across + 4 }
      : { x: box.left - 2, y: box.top + at, w: across + 4, h: log };
    const logPath = polygonPath(slabPoints(rect.x, rect.y, rect.w, rect.h, random, 0.8));
    put(inner, fill(logPath, tone));
    put(inner, stroke(logPath, material.bed, 1));
    const crest = along
      ? [
          { x: rect.x + rect.w * 0.3, y: rect.y + 3 },
          { x: rect.x + rect.w * 0.3, y: rect.y + rect.h - 3 },
        ]
      : [
          { x: rect.x + 3, y: rect.y + rect.h * 0.3 },
          { x: rect.x + rect.w - 3, y: rect.y + rect.h * 0.3 },
        ];
    put(inner, stroke(polylinePath(crest), lighter(tone, 0.25), 1.6, 0.7));
  }
  put(out, fill(path, material.bed));
  put(out, clip(path, inner));
}

/**
 * A deck (research.md element 6): its hard shadow on the floor below, a
 * face down each front edge in stone courses graded to the foot, its top
 * in larger, paler slabs (or logs, on a bridge), a lip along its front
 * edges and an ink edge round it; a root hangs down a face here and there.
 */
export function deck(
  built: Built,
  platform: DeckPlatform,
  floorLift: number,
  random: Random,
): void {
  const material = MATERIALS[platform.material];
  shadowOn(built.floor, platform.shadow, floorLift);
  const bridge = material.kind === "timber";
  for (const edge of platform.edges) {
    face(built.side, edge.face, material, random, bridge ? 5 : 9);
    const length = Math.hypot(edge.to.x - edge.from.x, edge.to.y - edge.from.y);
    const drop = platform.lift - platform.foot;
    if (!bridge && length > 80 && random() < 0.6) {
      const t = between(random, 0.2, 0.8);
      hangingRoot(
        built.side,
        {
          x: edge.from.x + (edge.to.x - edge.from.x) * t,
          y: edge.from.y + (edge.to.y - edge.from.y) * t - platform.lift,
        },
        drop * 0.8,
        random,
      );
    }
  }
  const top = lifted(platform.footprint, platform.lift);
  if (bridge) {
    timberTop(built.top, top, material, random);
  } else {
    slabFloor(built.top, top, material, random, { missing: platform.look === "ruin", scale: 1.25 });
  }
  const path = polygonPath(top);
  // Each level up is a little brighter, so a deck over a deck reads as higher.
  put(built.top, fill(path, material.lit, LEVEL_LIGHT * (platform.lift / ELEVATION_STEP)));
  for (const edge of platform.edges) {
    const [from, to] = [edge.face[0], edge.face[1]];
    if (from !== undefined && to !== undefined) {
      put(
        built.top,
        stroke(
          polylinePath([
            { x: from.x, y: from.y - 1.5 },
            { x: to.x, y: to.y - 1.5 },
          ]),
          lighter(material.lit, 0.15),
          3.2,
          0.95,
        ),
      );
    }
  }
  put(built.top, stroke(path, SHARED.ink, 1.2, 0.9));
}

/**
 * A stair (research.md element 6): its south side when it shows, a dark
 * riser under each tread's downhill edge, then the treads, each a slab
 * lit along its north-west edges, a shade darker toward the foot, moss on
 * the lowest.
 */
export function stair(out: Placed[], flight: Stair, random: Random): void {
  const material = MATERIALS[flight.material];
  if (flight.side.length > 0) {
    face(out, flight.side, material, random, 8);
  }
  const rise = (flight.high - flight.low) / flight.treads.length;
  flight.treads.forEach((tread, k) => {
    if (k === 0) {
      return;
    }
    const [a, b] = [tread[0], tread[3]];
    if (a !== undefined && b !== undefined) {
      put(
        out,
        fill(
          polygonPath([a, b, { x: b.x, y: b.y + rise }, { x: a.x, y: a.y + rise }]),
          darker(material.face, 0.35),
        ),
      );
    }
  });
  flight.treads.forEach((tread, k) => {
    const t = k / Math.max(1, flight.treads.length - 1);
    const tone = darker(
      material.shades[k % material.shades.length] ?? material.base,
      0.2 * (1 - t),
    );
    const path = polygonPath(tread);
    const inner: Placed[] = [];
    if (k < 2) {
      const box = boxOfPoints(tread);
      put(
        inner,
        fill(
          blobPath(
            { x: box.left + random() * (box.right - box.left), y: (box.top + box.bottom) / 2 },
            between(random, 6, 12),
            3,
            random,
            7,
            0.4,
          ),
          SHARED.moss,
          0.6,
        ),
      );
    }
    shaded(out, path, tone, lighter(tone, 0.35), darker(tone, 0.45), 1.1, inner);
  });
  if (flight.uphill === "e" || flight.uphill === "w") {
    // Across the view, the treads' box is wider than the slope: no ink round it.
    return;
  }
  const box = boxOfPoints(flight.treads.flat());
  put(
    out,
    stroke(
      polygonPath([
        { x: box.left, y: box.top },
        { x: box.right, y: box.top },
        { x: box.right, y: box.bottom },
        { x: box.left, y: box.bottom },
      ]),
      SHARED.ink,
      0.8,
      0.5,
    ),
  );
}
