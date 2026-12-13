/**
 * A surface laid in its material (#4927): the drawer its pattern names,
 * so a new material is a row of data and every floor that names it draws.
 * Pavings are laid this way, and where a soft floor meets something
 * hard (#4928), the band along it.
 */

import { clip, fill, put, stroke, type Paint, type Placed } from "../../vector/display-list.js";
import {
  between,
  blobPath,
  blobPoints,
  boxesMeet,
  boxOfPoints,
  joinPaths,
  polygonPath,
  polylinePath,
  signedArea,
  slabPoints,
  smoothPath,
  type Point,
  type Random,
} from "../../vector/path.js";
import type { TransitionBand } from "../composition/transitions.js";
import { defineComponent, LIFE_SIZE, UPRIGHT, type Component } from "./component.js";
import { crack, pebble, rubble } from "./details.js";
import {
  dirtFloor,
  patchFloor,
  plateFloor,
  rippleFloor,
  shaded,
  slabFloor,
  tuft,
} from "./ground.js";
import { fern, mossPatch, reeds } from "./nature.js";
import { fieldstone, timberTop } from "./structures.js";
import { MATERIALS, SHARED, type MaterialId } from "../materials/library.js";
import type { Material } from "../materials/material.js";
import { darker, lighter, mixTone } from "../materials/tones.js";
import { isHardEdge, type TransitionRule } from "../materials/transitions.js";
import { awayFromLight, type EnvLight } from "../lighting/light.js";

/** `material` laid inside `outline`; `missing` takes a slab or two out of a slab floor. */
export function surface(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
  missing: boolean,
  light: EnvLight,
): void {
  for (const _ of surfacing(out, outline, material, random, missing, light)) {
    // Each step of it, all in one go.
  }
}

/** `surface`, a step at a time: a slab floor lays its slabs in steps (#4932). */
export function* surfacing(
  out: Placed[],
  outline: readonly Point[],
  material: Material,
  random: Random,
  missing: boolean,
  light: EnvLight,
): Generator<void, void> {
  switch (material.pattern) {
    case "slabs":
      yield* slabFloor(out, outline, material, random, missing, light);
      return;
    case "fieldstone": {
      const path = polygonPath(outline);
      put(out, fill(path, material.seam));
      put(out, clip(path, fieldstone(outline, material.base, material.seam, 10, random, light)));
      return;
    }
    case "logs":
      timberTop(out, outline, material, random, light);
      return;
    case "trodden":
      yield* dirtFloor(out, outline, material, random, light);
      return;
    case "patches":
      patchFloor(out, outline, material, random);
      return;
    case "ripples":
      rippleFloor(out, outline, material, random, light);
      return;
    case "plates":
      plateFloor(out, outline, material, random, light);
      return;
  }
}

/** A band's tone where it meets its hard side: the paving's, a wall or deck foot's earth, the shore's wet. */
function hardTone(hard: TransitionRule["hard"]): number {
  switch (hard) {
    case "shore":
      return SHARED.wet;
    case "wall-foot":
    case "deck-foot":
      return SHARED.earthDark;
    default:
      return MATERIALS[hard].base;
  }
}

/** The stones a band's pebbles and rubble are: the paving's broken off, or the rock round it. */
function stoneTone(hard: TransitionRule["hard"]): number {
  return isHardEdge(hard) ? SHARED.rockTop : lighter(hardTone(hard), 0.1);
}

/** A broken-off slab's tone: the paving's own, or the rock round it. */
function slabTone(hard: TransitionRule["hard"]): number {
  if (isHardEdge(hard)) {
    return SHARED.rockTop;
  }
  const { secondary, base } = MATERIALS[hard];
  return secondary[2] ?? base;
}

/**
 * One transition band (#4928, research.md rule 4): its edge shape and
 * the wash behind it, both clipped to the band, then its details and
 * decor standing in it. Every piece sits at a share of the way from a
 * point on the boundary to the band's far edge there, so a band squeezed
 * thin by its neighbours draws thin.
 */
function transitionEdge(
  out: Placed[],
  band: TransitionBand,
  random: Random,
  light: EnvLight,
): void {
  const { rule, boundary } = band;
  const soft = MATERIALS[rule.soft];
  const tone = rule.of === undefined ? hardTone(rule.hard) : MATERIALS[rule.of].base;
  const across = boundary.map((at, k) => {
    const far = band.band[band.band.length - 1 - k] ?? at;
    return { at, far, width: Math.hypot(far.x - at.x, far.y - at.y) };
  });
  const out_ = (k: number, share: number): Point => {
    const { at, far } = across[k] ?? { at: { x: 0, y: 0 }, far: { x: 0, y: 0 } };
    return { x: at.x + (far.x - at.x) * share, y: at.y + (far.y - at.y) * share };
  };
  const widthAt = (k: number): number => across[k]?.width ?? 0;
  const length = boundary.reduce((sum, at, k) => {
    const next = boundary[k + 1];
    return next === undefined ? sum : sum + Math.hypot(next.x - at.x, next.y - at.y);
  }, 0);
  const many = (perHundred: number): number => {
    const n = (perHundred * length) / 100;
    return Math.floor(n) + (random() < n % 1 ? 1 : 0);
  };

  const inner: Placed[] = [];
  // Part 2: the secondary region, the two materials mixed in patches
  // that thin out over it. A patch stays inside the band's far edge, so
  // the clip never shows as a line.
  for (let k = 0; k < across.length; k += 3) {
    const w = widthAt(k);
    if (w < 2) {
      continue;
    }
    const share = between(random, 0.15, 0.5);
    const r = w * (1 - share) * between(random, 0.4, 0.65);
    put(
      inner,
      fill(
        blobPath(out_(k, share), r, r * between(random, 0.6, 1), random, 8, 0.4),
        mixTone(tone, soft.base, 0.6),
        0.4,
      ),
    );
  }
  // Part 1: the edge shape, along the boundary.
  switch (rule.edge) {
    case "ragged": {
      // Fewer, bigger tongues of the hard side's own tone, plain like the
      // rim it leaves untextured (see `dirtFloor`), so the boundary does not
      // show; their reach wanders slowly along the edge, and loose bits of
      // it lie out by the band's far edge.
      const phase = random() * Math.PI * 2;
      for (let k = 0; k < across.length; k += 4) {
        const w = widthAt(k);
        const reach = 0.5 + 0.35 * Math.sin(phase + (k * 2 * Math.PI) / 18);
        const r = w * reach * between(random, 0.45, 0.6);
        // Laid along the edge, whichever way it runs.
        const at = across[k]?.at ?? { x: 0, y: 0 };
        const next = boundary[k + 1] ?? boundary[k - 1] ?? at;
        const angle = Math.atan2(next.y - at.y, next.x - at.x);
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const lobe = blobPoints({ x: 0, y: 0 }, r * between(random, 1.3, 1.7), r, random, 9, 0.45);
        const tongue = smoothPath(
          lobe.map(({ x, y }) => ({ x: at.x + x * cos - y * sin, y: at.y + x * sin + y * cos })),
          true,
        );
        put(inner, fill(tongue, tone, 1));
      }
      for (let i = many(4); i > 0; i -= 1) {
        const k = Math.floor(random() * across.length);
        const w = widthAt(k);
        if (w < 8) {
          continue;
        }
        const r = between(random, 2, 5);
        put(
          inner,
          fill(
            blobPath(out_(k, between(random, 0.6, 0.85)), r * 1.4, r, random, 7, 0.45),
            mixTone(tone, soft.base, 0.25),
            0.8,
          ),
        );
      }
      break;
    }
    case "broken-slab": {
      // The paving's lip, a dark seam along it, its edge stones broken
      // out except at a few bites, and at each bite the bits that came
      // out of it in two or three sizes.
      for (let k = 0; k < across.length; k += 2) {
        const w = widthAt(k);
        put(
          inner,
          fill(blobPath(out_(k, 0), w * 0.4, w * 0.22, random, 7, 0.45), soft.shadow, 0.5),
        );
      }
      const stone = slabTone(rule.hard);
      const slab = (at: Point, sw: number, sh: number, buried: number): void => {
        shaded(
          inner,
          polygonPath(slabPoints(at.x - sw / 2, at.y - sh / 2, sw, sh, random, 1.4)),
          mixTone(stone, soft.base, buried),
          lighter(stone, 0.25),
          darker(stone, 0.4),
          1,
          light,
        );
      };
      const bites = Array.from({ length: many(0.8) }, () => Math.floor(random() * across.length));
      for (let k = 0; k < across.length; k += 2) {
        const w = widthAt(k);
        if (w < 6 || random() < 0.3 || bites.some((bite) => Math.abs(bite - k) < 4)) {
          continue;
        }
        slab(
          out_(k, between(random, 0, 0.1)),
          w * between(random, 0.3, 0.5),
          w * between(random, 0.25, 0.4),
          0,
        );
      }
      for (const bite of bites) {
        const w = widthAt(bite);
        if (w < 8) {
          continue;
        }
        for (const size of [0.45, 0.3, 0.3, 0.18, 0.18].slice(0, 3 + Math.floor(random() * 3))) {
          const k = Math.max(
            0,
            Math.min(across.length - 1, bite + Math.round(between(random, -4, 4))),
          );
          const s = w * size * between(random, 0.8, 1.2);
          slab(out_(k, between(random, 0.2, 0.7)), s * 1.3, s, 0.3);
        }
      }
      break;
    }
    case "rocky":
      // The wet line the water leaves, then the stones of the bank in its
      // own tone, lit along their top.
      for (let k = 0; k < across.length; k += 2) {
        const w = widthAt(k);
        put(
          inner,
          fill(blobPath(out_(k, 0.1), w * 0.4, w * 0.22, random, 8, 0.4), SHARED.wet, 0.5),
        );
      }
      for (let i = many(1.5); i > 0; i -= 1) {
        const k = Math.floor(random() * across.length);
        const w = widthAt(k);
        if (w < 4) {
          continue;
        }
        const at = out_(k, between(random, 0.05, 0.5));
        const r = Math.min(w * 0.3, between(random, 3, 7));
        shaded(
          inner,
          polygonPath(slabPoints(at.x, at.y, r * 1.4, r, random, 1.6)),
          lighter(soft.base, 0.1),
          SHARED.rockTop,
          darker(soft.base, 0.35),
          0.9,
          light,
        );
      }
      break;
    case "drift": {
      // Snow heaped against the edge, deepest on it, in the band's own
      // snow: never brighter than the snow it drifted from. Its lee is a
      // shade darker (#5052), so the drift sits on the ice, not in it.
      const lee = awayFromLight(light, 1.8);
      for (let k = 0; k < across.length; k += 2) {
        const w = widthAt(k);
        if (w < 2) {
          continue;
        }
        const centre = out_(k, between(random, 0, 0.3));
        const [rx, ry] = [w * between(random, 0.5, 0.7), w * between(random, 0.3, 0.42)];
        put(
          inner,
          fill(
            blobPath({ x: centre.x + lee.dx, y: centre.y + lee.dy }, rx, ry, random, 9, 0.35),
            darker(tone, 0.12),
            0.55,
          ),
        );
        put(inner, fill(blobPath(centre, rx, ry, random, 9, 0.35), tone, 0.9));
      }
      break;
    }
    case "crack":
      // Cracks running out of the edge into the crust, the heat in them.
      for (let i = many(3); i > 0; i -= 1) {
        const k = Math.floor(random() * across.length);
        const { at, far, width } = across[k] ?? {
          at: { x: 0, y: 0 },
          far: { x: 0, y: 0 },
          width: 0,
        };
        if (width < 4) {
          continue;
        }
        const direction = Math.atan2(far.y - at.y, far.x - at.x);
        const reach = width * between(random, 0.5, 0.9);
        // The heat first, a soft stub in the crust's seam tone the crack is cut over:
        // a hairline alone vanishes on a near-black crust (#5064).
        const glow = {
          x: at.x + Math.cos(direction) * reach * 0.6,
          y: at.y + Math.sin(direction) * reach * 0.6,
        };
        put(inner, stroke(polylinePath([at, glow]), soft.seam, 2.4, 0.55), "fine");
        crack(inner, at, reach, direction, random, darker(soft.base, 0.5), soft.seam, light);
      }
      break;
  }
  // The paving and the band are both cut on the boundary, and two soft edges
  // on one line let the floor beneath show through as a dark hairline: a
  // thin line of the paving's own tone under the band closes it.
  if (!isHardEdge(rule.hard)) {
    put(out, stroke(polylinePath(boundary), tone, 2));
  }
  put(out, clip(polygonPath(band.band), inner));

  // Parts 3 and 4: what lies and what stands in the band.
  const stone = stoneTone(rule.hard);
  for (const { kind, density } of [...rule.details, ...(rule.decor ?? [])]) {
    for (let i = many(density); i > 0; i -= 1) {
      const k = Math.floor(random() * across.length);
      if (widthAt(k) < 3) {
        continue;
      }
      const at = out_(k, between(random, 0.15, 0.85));
      switch (kind) {
        case "tuft":
          tuft(out, at, between(random, 3.5, 6.5), random, light);
          break;
        case "pebble":
          pebble(out, at, between(random, 1.4, 3.2), random, stone, light);
          break;
        case "moss":
          mossPatch(out, at, between(random, 0.3, 0.55), random, light);
          break;
        case "rubble":
          rubble(out, at, between(random, 0.7, 1.1), random, stone, light);
          break;
        case "fern":
          fern(out, at, between(random, 7, 10), random, light);
          break;
        case "reeds":
          reeds(out, at, between(random, 0.7, 1), random, light);
          break;
      }
    }
  }
}
/** A paved floor: its outline on the floor, and the material it is laid in. */
export interface PavingSpec {
  readonly outline: readonly Point[];
  /** The pits cut out of it (#5160). */
  readonly holes: readonly (readonly Point[])[];
  readonly material: MaterialId;
}

const floorComponent = <Spec>(
  id: string,
  build: (out: Placed[], spec: Spec, random: Random, light: EnvLight) => Iterable<void> | undefined,
): Component<Spec> =>
  defineComponent<Spec>({
    id,
    category: "ground",
    material: null,
    origin: { x: 0, y: 0 },
    dimensions: { width: 0, height: 0 },
    variants: ["laid"],
    rotation: UPRIGHT,
    scale: LIFE_SIZE,
    layers: ["floor"],
    build: (built, spec, _variant, random, light) => build(built.floor, spec, random, light),
  });

/** Paving: laid as its material is, a slab or two missing, a step at a time; none in its holes. */
export const paving = floorComponent<PavingSpec>(
  "paving",
  function* (out, { outline, holes, material }, random, light) {
    if (holes.length === 0) {
      yield* surfacing(out, outline, MATERIALS[material], random, true, light);
      return;
    }
    const laid: Placed[] = [];
    yield* surfacing(laid, outline, MATERIALS[material], random, true, light);
    cutOut(out, laid, holes);
  },
);

/**
 * `laid` onto `out` with `holes` cut out: each run of paints that meets a
 * hole is clipped to everything but the holes, in order; every other
 * paint goes in as it was, so a tile away from a hole bakes no clip.
 */
function cutOut(
  out: Placed[],
  laid: readonly Placed[],
  holes: readonly (readonly Point[])[],
): void {
  const boxes = holes.map(boxOfPoints);
  const meets = ({ box }: Placed): boolean => boxes.some((hole) => boxesMeet(box, hole));
  // Each hole wound against the run's frame, so the clip's nonzero fill leaves it out.
  const wound = (points: readonly Point[], sign: number): readonly Point[] =>
    Math.sign(signedArea(points)) === sign ? points : [...points].reverse();
  const without = (paints: readonly Placed[]): Paint => {
    const frame = boxOfPoints(
      paints.flatMap(({ box }) => [
        { x: box.left - 1, y: box.top - 1 },
        { x: box.right + 1, y: box.bottom + 1 },
      ]),
    );
    const corners = [
      { x: frame.left, y: frame.top },
      { x: frame.right, y: frame.top },
      { x: frame.right, y: frame.bottom },
      { x: frame.left, y: frame.bottom },
    ];
    return clip(
      joinPaths([
        polygonPath(wound(corners, 1)),
        ...holes
          .filter((_, at) => boxesMeet(boxes[at] ?? frame, frame))
          .map((hole) => polygonPath(wound(hole, -1))),
      ]),
      paints,
    );
  };
  let run: Placed[] = [];
  const close = (): void => {
    if (run.length > 0) {
      put(out, without(run));
      run = [];
    }
  };
  for (const paint of laid) {
    if (meets(paint)) {
      run.push(paint);
    } else {
      close();
      out.push(paint);
    }
  }
  close();
}

/** A transition band (#4928): where a soft floor meets something hard. */
export const transitionBorder = floorComponent<TransitionBand>(
  "transition",
  (out, band, random, light) => {
    transitionEdge(out, band, random, light);
  },
);
