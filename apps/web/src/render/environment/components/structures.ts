/**
 * Map 2.0's structure components (#4925, #4926): a wall with thickness
 * and a deck's top, edge and face (#4924's element 4). Every raised
 * element shares four operations, as research.md has them: edge light by
 * an offset outline, a face graded dark to its foot, a contact shadow and
 * the sun's hard shadow on the floor under it.
 */

import { ELEVATION_STEP } from "@vibewars/game-maps/schema";

import { clip, fill, placed, put, stroke, type Placed } from "../../vector/display-list.js";
import {
  between,
  blobPath,
  boxOfPoints,
  polygonPath,
  polylinePath,
  slabPoints,
  type Point,
  type Random,
} from "../../vector/path.js";
import type { DeckPlatform, WallPiece, WallSegment } from "../composition/map-interpretation.js";
import {
  composite,
  defineComponent,
  LIFE_SIZE,
  UPRIGHT,
  type Built,
  type Component,
  type Layering,
} from "./component.js";
import { crack, pebble } from "./details.js";
import { MATERIALS, SHARED } from "../materials/library.js";
import type { Material } from "../materials/material.js";
import { fern, hangingRoot, vine } from "./nature.js";
import { footShade, shaded } from "./ground.js";
import { surfacing } from "./surface.js";
import { darker, lighter } from "../materials/tones.js";
import { facedTone, facing, levelLight, type EnvLight } from "../lighting/light.js";

/** How dark the sun's shadow falls: research.md's 55 % of the shadow tone. */
const SHADOW_ALPHA = 0.55;

/** How much larger a deck's slabs are per level it stands over the first: a deck on a deck reads as nearer (#4950 review). */
const LEVEL_GROWTH = 0.25;
/** How deep the darkening along a wall's foot reaches, world units. */
const WALL_FOOT = 2.6;
/** How deep the darkening along a deck's foot reaches, world units. */
const DECK_FOOT = 3.2;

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
 * stone lit on its side towards `light` and dark on the other. A course lays stones only
 * across the outline's span, so a long diagonal wall costs its length,
 * not its box's area.
 */
export function fieldstone(
  outline: readonly Point[],
  tone: number,
  mortar: number,
  course: number,
  random: Random,
  light: EnvLight,
): Placed[] {
  const steps = fieldstoning(outline, tone, mortar, course, random, light);
  for (;;) {
    const step = steps.next();
    if (step.done === true) {
      return step.value;
    }
  }
}

/** The stones a step of `fieldstoning` lays. */
const STONES_PER_STEP = 200;

/**
 * `fieldstone`, a step at a time: a deck's long face is thousands of
 * stones, so a map's load spreads them over frames (#5164).
 */
function* fieldstoning(
  outline: readonly Point[],
  tone: number,
  mortar: number,
  course: number,
  random: Random,
  light: EnvLight,
): Generator<void, Placed[]> {
  const out: Placed[] = [];
  let laid = 0;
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
        laid += 1;
        if (laid % STONES_PER_STEP === 0) {
          yield;
        }
        const pick = random();
        const shade = pick < 0.5 ? tone : pick < 0.75 ? lighter(tone, 0.08) : darker(tone, 0.1);
        shaded(
          out,
          polygonPath(slabPoints(from, y + 0.8, to - from, ch - 1.6, random, 0.9)),
          shade,
          lighter(shade, 0.35),
          darker(shade, 0.4),
          0.8,
          light,
        );
      }
      x += sw;
    }
    y += ch;
    row += 1;
  }
  return h > 0 ? out : [];
}

/**
 * A face falling from a top edge to a foot, looking along `normal`: stone
 * courses toned by how far it faces `light`, graded dark to the foot, moss
 * at the damp bottom.
 */
export function face(
  out: Placed[],
  quad: readonly Point[],
  normal: Point,
  material: Material,
  random: Random,
  course: number,
  light: EnvLight,
): void {
  for (const _ of facingSteps(out, quad, normal, material, random, course, light)) {
    // Each step of it, all in one go.
  }
}

/** `face`, a step at a time: its stones are laid in steps (#5164). */
function* facingSteps(
  out: Placed[],
  quad: readonly Point[],
  normal: Point,
  material: Material,
  random: Random,
  course: number,
  light: EnvLight,
): Generator<void, void> {
  const tone = facedTone(material.face, material, facing(light, normal.x, normal.y));
  const path = polygonPath(quad);
  const box = boxOfPoints(quad);
  const [topY, footY] = [box.top, box.bottom];
  const inner: Placed[] = [
    ...(yield* fieldstoning(quad, tone, darker(tone, 0.45), course, random, light)),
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
  // Moss only on a stone whose wear takes it: basalt stays bare (#5064).
  const mossy = material.wear.moss > 0 ? w / 14 : 0;
  for (let i = 0; i < mossy; i += 1) {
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
  put(out, fill(path, tone));
  put(out, clip(path, inner));
  put(out, stroke(path, SHARED.ink, 0.9, 0.6));
}

/** The sun's shadow of a footprint on the floor it stands on, and a contact shadow along its seen feet. */
function shadowOn(out: Placed[], shadow: readonly (readonly Point[])[], floorLift: number): void {
  if (shadow.length > 0) {
    // One fill of all its rings: their overlaps are no darker (nonzero, wound one way).
    const path = shadow.flatMap((ring) => polygonPath(lifted(ring, floorLift)));
    put(out, fill(path, SHARED.shadow, SHADOW_ALPHA));
  }
}

/**
 * A ruined wall's parts: placed from the map's own geometry, never turned
 * or scaled. A part that lays many stones builds a step at a time.
 */
const wallPart = (
  id: string,
  layers: readonly Layering[],
  build: (
    built: Built,
    piece: WallPiece,
    random: Random,
    light: EnvLight,
  ) => Iterable<void> | undefined,
): Component<WallPiece> =>
  defineComponent<WallPiece>({
    id,
    category: "structures",
    material: null,
    origin: { x: 0, y: 0 },
    dimensions: { width: 0, height: 0 },
    variants: ["ruin"],
    rotation: UPRIGHT,
    scale: LIFE_SIZE,
    layers,
    build: (built, piece, _variant, random, light) => build(built, piece, random, light),
  });

/** Each seen side of `piece`, with its foot on the floor. */
function seenSides(
  piece: WallPiece,
): readonly { readonly segment: WallSegment; readonly a: Point; readonly b: Point }[] {
  return piece.segments.flatMap((segment) => {
    const [a, b] = lifted([segment.from, segment.to], piece.lift);
    return segment.seen && a !== undefined && b !== undefined ? [{ segment, a, b }] : [];
  });
}

/** Foundation: the sun's shadow on the floor, and a contact shadow along each seen foot. */
export const wallFoundation = wallPart(
  "wall-foundation",
  ["floor"],
  (built, piece, _random, light) => {
    shadowOn(built.floor, piece.shadow, piece.lift);
    for (const { segment, a, b } of seenSides(piece)) {
      footShade(built.floor, a, b, segment.normal, light, WALL_FOOT);
    }
  },
);

/** Debris: stones fallen from the wall, lying along its seen feet. */
export const wallDebris = wallPart("wall-debris", ["floor"], (built, piece, random, light) => {
  const tone = lighter(MATERIALS[piece.material].face, 0.15);
  for (const { a, b } of seenSides(piece)) {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    for (let i = 0; i < length / 50; i += 1) {
      if (random() < 0.45) {
        const t = random();
        pebble(
          built.floor,
          { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + between(random, 4, 11) },
          between(random, 1.6, 3.4),
          random,
          tone,
          light,
        );
      }
    }
  }
});

/**
 * Growth at the foot: a fern now and then against a long side, on a stone
 * whose wear takes moss, as its face does (#5064). Frost-split granite,
 * basalt, sandstone and slate stand on bare ground: a fern on the ice of
 * Shiverpeak Pass said jungle, not mountain (#5094).
 */
export const wallFootGrowth = wallPart(
  "wall-foot-growth",
  ["floor"],
  (built, piece, random, light) => {
    if (MATERIALS[piece.material].wear.moss <= 0) {
      return;
    }
    for (const { a, b } of seenSides(piece)) {
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      if (length > 60 && random() < 0.7) {
        const t = between(random, 0.2, 0.8);
        fern(
          built.floor,
          { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t + 10 },
          between(random, 8, 11),
          random,
          light,
        );
      }
    }
  },
);

/** Face: each seen side in fieldstone graded to its foot, moss there. */
export const wallFace = wallPart("wall-face", ["side"], function* (built, piece, random, light) {
  const material = MATERIALS[piece.material];
  for (const { segment } of seenSides(piece)) {
    yield* facingSteps(built.side, segment.face, segment.normal, material, random, 8, light);
  }
});

/** Cracks: a hairline or two running down a seen side from its broken top. */
export const wallCracks = wallPart("wall-cracks", ["side"], (built, piece, random, light) => {
  const material = MATERIALS[piece.material];
  for (const { segment, a, b } of seenSides(piece)) {
    if (Math.hypot(b.x - a.x, b.y - a.y) < 40 || random() > 0.6) {
      continue;
    }
    const box = boxOfPoints(segment.face);
    const lines: Placed[] = [];
    for (let i = 0; i < 1 + Math.floor(random() * 2); i += 1) {
      crack(
        lines,
        { x: between(random, box.left + 6, box.right - 6), y: box.top + 1 },
        (box.bottom - box.top) * between(random, 0.5, 0.9),
        Math.PI / 2 + (random() - 0.5) * 0.6,
        random,
        darker(material.face, 0.6),
        lighter(material.face, 0.2),
        light,
      );
    }
    put(built.side, clip(polygonPath(segment.face), lines));
  }
});

/**
 * Top: larger stones, the lip lit along its edges facing the light, inked;
 * a vine over a wide one. A keep's curtain wall tops out in thousands of
 * stones, so they are laid in steps (#5175).
 */
export const wallTop = wallPart("wall-top", ["top"], function* (built, piece, random, light) {
  const material = MATERIALS[piece.material];
  const top = polygonPath(piece.top);
  const topBox = boxOfPoints(piece.top);
  put(built.top, fill(top, SHARED.rockTop));
  put(
    built.top,
    clip(top, yield* fieldstoning(piece.top, SHARED.rockTop, material.seam, 10, random, light)),
  );
  // The lip: lit along the edges of the top facing the light, a hairline along the others.
  for (const segment of piece.segments) {
    const [from, to] = segment.top;
    const lit = facing(light, segment.normal.x, segment.normal.y) > 0;
    put(
      built.top,
      stroke(
        polylinePath([
          { x: from.x - segment.normal.x * 0.9, y: from.y - segment.normal.y * 0.9 },
          { x: to.x - segment.normal.x * 0.9, y: to.y - segment.normal.y * 0.9 },
        ]),
        lit ? SHARED.rockLit : darker(SHARED.rockTop, 0.4),
        lit ? 1.8 : 1,
        lit ? 0.9 : 0.6,
      ),
    );
  }
  put(built.top, stroke(top, SHARED.ink, 1, 0.9));
  // A vine over a wide top, only where the stone takes moss (#5094).
  const wide = topBox.right - topBox.left > 120 && material.wear.moss > 0;
  if (wide && random() < 0.6) {
    vine(
      built.top,
      { x: topBox.left + between(random, 20, topBox.right - topBox.left - 20), y: topBox.top + 4 },
      Math.PI / 2,
      between(random, 40, 64),
      random,
      light,
    );
  }
});

/**
 * A ruined wall (research.md element 4, #4915 §5): foundation, debris and
 * growth on its floor, then its faces and their cracks, then its top.
 */
export const ruinedWall = composite("ruined-wall", "structures", [
  wallFoundation,
  wallDebris,
  wallFootGrowth,
  wallFace,
  wallCracks,
  wallTop,
]);

/** Timber decking over `outline`: logs side by side across the span, as wide as the detail scale, each lit on its crest, ends dark. */
export function timberTop(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
  light: EnvLight,
): void {
  const path = polygonPath(outline);
  const box = boxOfPoints(outline);
  const along = box.right - box.left > box.bottom - box.top;
  const inner: Placed[] = [];
  const span = along ? box.right - box.left : box.bottom - box.top;
  const across = along ? box.bottom - box.top : box.right - box.left;
  // Each log's crest runs along its side towards the light.
  const crestAt = (along ? facing(light, -1, 0) : facing(light, 0, -1)) > 0 ? 0.3 : 0.7;
  for (let at = 0; at < span; at += between(random, 9, 12) * material.detailScale) {
    const log = between(random, 8, 11) * material.detailScale;
    const tone =
      material.secondary[Math.floor(random() * material.secondary.length)] ?? material.base;
    const rect = along
      ? { x: box.left + at, y: box.top - 2, w: log, h: across + 4 }
      : { x: box.left - 2, y: box.top + at, w: across + 4, h: log };
    const logPath = polygonPath(slabPoints(rect.x, rect.y, rect.w, rect.h, random, 0.8));
    put(inner, fill(logPath, tone));
    put(inner, stroke(logPath, material.seam, 1));
    const crest = along
      ? [
          { x: rect.x + rect.w * crestAt, y: rect.y + 3 },
          { x: rect.x + rect.w * crestAt, y: rect.y + rect.h - 3 },
        ]
      : [
          { x: rect.x + 3, y: rect.y + rect.h * crestAt },
          { x: rect.x + rect.w - 3, y: rect.y + rect.h * crestAt },
        ];
    put(inner, stroke(polylinePath(crest), lighter(tone, 0.25), 1.6, 0.7));
  }
  put(out, fill(path, material.seam));
  put(out, clip(path, inner));
}

/**
 * A deck (research.md element 6): its hard shadow on the floor below, a
 * face down each front edge in stone courses graded to the foot, its top
 * in larger, paler slabs (or logs, on a bridge), a lip along its front
 * edges and an ink edge round it; a root hangs down a face here and there.
 * Its faces and top in steps of stones and slabs: a big deck is a map's dearest
 * piece to compose (#4932).
 */
function* deck(
  built: Built,
  platform: DeckPlatform,
  floorLift: number,
  random: Random,
  light: EnvLight,
): Generator<void, void> {
  const material = MATERIALS[platform.material];
  shadowOn(built.floor, platform.shadow, floorLift);
  const bridge = material.pattern === "logs";
  for (const edge of platform.edges) {
    yield* facingSteps(built.side, edge.face, edge.normal, material, random, bridge ? 5 : 9, light);
    const [footFrom, footTo] = [edge.face[3], edge.face[2]];
    if (!bridge && footFrom !== undefined && footTo !== undefined) {
      footShade(built.floor, footFrom, footTo, edge.normal, light, DECK_FOOT);
    }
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
        light,
      );
    }
    yield;
  }
  if (platform.look === "arch") {
    archMouths(built.side, platform, material);
  } else if (platform.look === "gatehouse-roof") {
    gatehouseMouths(built.side, platform, material);
  }
  const top = lifted(platform.footprint, platform.lift);
  if (bridge) {
    timberTop(built.top, top, material, random, light);
  } else {
    const grown = 1 + LEVEL_GROWTH * Math.max(0, platform.lift / ELEVATION_STEP - 1);
    // Its own material's pattern: snow banks lie as snow, ice as plates (#5052).
    yield* surfacing(
      built.top,
      top,
      { ...material, detailScale: material.detailScale * grown },
      random,
      platform.look === "ruin",
      light,
    );
  }
  const path = polygonPath(top);
  // Each level up is a step brighter, so a deck over a deck reads as higher.
  put(
    built.top,
    fill(path, material.highlight, levelLight(material, platform.lift / ELEVATION_STEP)),
  );
  if (material.edge.lip === "round") {
    // Its back edges lit too, so the top reads raised from every side (#4950 review).
    put(built.top, clip(path, [placed(stroke(path, lighter(material.highlight, 0.15), 4, 0.85))]));
  }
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
          lighter(material.highlight, 0.15),
          3.2,
          0.95,
        ),
      );
    }
  }
  put(built.top, stroke(path, SHARED.ink, 1.2, 0.9));
}

/** The share of an arch's south face its round mouth takes, in its middle. */
const ARCH_MOUTH_WIDTH = 0.5;
/** The share of an arch's face its lintel keeps over a mouth the face's whole width. */
const ARCH_LINTEL = 0.2;
/** Segments in a round mouth's top. */
const ARCH_SEGMENTS = 8;

/**
 * The way under an arch, dark in each south face from its foot (#5093):
 * walked across its footprint's short axis, as legacy's arch is (#3312).
 * Walked north–south, the middle of a south face opens in a round mouth;
 * walked east–west, the face is edge-on to the walk and opens its whole
 * width under a lintel. A lit edge rims each mouth, so it reads as a way
 * through, not a stain on the wall.
 */
function archMouths(out: Placed[], platform: DeckPlatform, material: Material): void {
  const box = boxOfPoints(platform.footprint);
  const walk = box.right - box.left >= box.bottom - box.top ? "y" : "x";
  const rim = lighter(material.highlight, 0.1);
  for (const edge of platform.edges) {
    const [topFrom, footTo, footFrom] = [edge.face[0], edge.face[2], edge.face[3]];
    if (
      edge.normal.y <= 0 ||
      topFrom === undefined ||
      footTo === undefined ||
      footFrom === undefined
    ) {
      continue;
    }
    const height = footFrom.y - topFrom.y;
    const at = (t: number, rise: number): Point => ({
      x: footFrom.x + (footTo.x - footFrom.x) * t,
      y: footFrom.y + (footTo.y - footFrom.y) * t - rise,
    });
    if (walk === "x") {
      const high = height * (1 - ARCH_LINTEL);
      const mouth = [at(0, 0), at(1, 0), at(1, high), at(0, high)];
      put(out, fill(polygonPath(mouth), SHARED.ink, 0.9));
      put(out, stroke(polylinePath([at(0, high), at(1, high)]), rim, 2.4, 0.9));
      continue;
    }
    const [from, to] = [(1 - ARCH_MOUTH_WIDTH) / 2, (1 + ARCH_MOUTH_WIDTH) / 2];
    const span = Math.hypot(footTo.x - footFrom.x, footTo.y - footFrom.y) * ARCH_MOUTH_WIDTH;
    const radius = Math.min(span / 2, height * 0.45);
    const spring = Math.max(0, height * 0.85 - radius);
    const round = Array.from({ length: ARCH_SEGMENTS + 1 }, (_, k) => {
      const angle = (Math.PI * k) / ARCH_SEGMENTS;
      return at(to - (to - from) * ((1 - Math.cos(angle)) / 2), spring + Math.sin(angle) * radius);
    });
    put(out, fill(polygonPath([at(from, 0), at(to, 0), ...round]), SHARED.ink, 0.9));
    put(out, stroke(polylinePath(round), rim, 2.4, 0.9));
  }
}

/** A gatehouse's passage, as shares of its south face, as legacy's (#3078). */
const PASSAGE_WIDTH = 0.5;
const PASSAGE_HEIGHT = 0.7;
/** How far apart its iron grid's bars are, in world units. */
const GRID_EVERY = 8;

/**
 * The way through a gatehouse (#5146): a square dark passage in the
 * middle of each south face, from its foot, an iron grid across it, as
 * legacy's is. Without it the road runs into a blank wall, and the gate
 * shut under the roof has no face to show in.
 */
function gatehouseMouths(out: Placed[], platform: DeckPlatform, material: Material): void {
  const iron = lighter(material.highlight, 0.1);
  for (const edge of platform.edges) {
    const [topFrom, footTo, footFrom] = [edge.face[0], edge.face[2], edge.face[3]];
    if (
      edge.normal.y <= 0 ||
      topFrom === undefined ||
      footTo === undefined ||
      footFrom === undefined
    ) {
      continue;
    }
    const high = (footFrom.y - topFrom.y) * PASSAGE_HEIGHT;
    const at = (t: number, rise: number): Point => ({
      x: footFrom.x + (footTo.x - footFrom.x) * t,
      y: footFrom.y + (footTo.y - footFrom.y) * t - rise,
    });
    const [from, to] = [(1 - PASSAGE_WIDTH) / 2, (1 + PASSAGE_WIDTH) / 2];
    put(
      out,
      fill(polygonPath([at(from, 0), at(to, 0), at(to, high), at(from, high)]), SHARED.ink, 0.9),
    );
    const span = Math.hypot(footTo.x - footFrom.x, footTo.y - footFrom.y) * PASSAGE_WIDTH;
    const bars = Math.max(2, Math.round(span / GRID_EVERY));
    for (let k = 1; k < bars; k += 1) {
      const t = from + ((to - from) * k) / bars;
      put(out, stroke(polylinePath([at(t, 0), at(t, high)]), iron, 1.5, 0.9));
    }
    put(out, stroke(polylinePath([at(from, high), at(to, high)]), iron, 2.4, 0.9));
  }
}

/** A deck over the floor `floorLift` up. */
export interface DeckSpec {
  readonly platform: DeckPlatform;
  readonly floorLift: number;
}

export const stoneDeck = defineComponent<DeckSpec>({
  id: "deck",
  category: "structures",
  material: null,
  origin: { x: 0, y: 0 },
  dimensions: { width: 0, height: 0 },
  variants: ["deck"],
  rotation: UPRIGHT,
  scale: LIFE_SIZE,
  layers: ["floor", "side", "top"],
  build: (built, { platform, floorLift }, _variant, random, light) =>
    deck(built, platform, floorLift, random, light),
});
