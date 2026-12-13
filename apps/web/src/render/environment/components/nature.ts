/**
 * Map 2.0's natural components (#4925): rock, root, fern, bush, reed and
 * the ground cover, #4924's element 7 and its vegetation pass. Each has a
 * silhouette you could cut from paper, lit from the north-west, in the
 * biome's olive and clay: nothing green enough to pass for a nature skill.
 */

import { clip, fill, placed, put, stroke, type Placed } from "../../vector/display-list.js";
import {
  between,
  blobPath,
  ellipsePath,
  path,
  polygonPath,
  polylinePath,
  smoothPath,
  translatePath,
  type Point,
  type Random,
} from "../../vector/path.js";
import { ELEVATION_STEP } from "@vibewars/game-maps/schema";
import {
  defineComponent,
  floorDetail,
  swaying,
  UPRIGHT,
  type Built,
  type Component,
  type Motion,
} from "./component.js";
import { WALL_HEIGHT } from "../composition/map-interpretation.js";
import { MATERIALS, SHARED } from "../materials/library.js";
import { shaded, tuft } from "./ground.js";
import {
  cairnProp,
  cratesProp,
  puddleProp,
  rockProp,
  rubbleHeapProp,
  cindersProp,
  floorCrackProp,
  fallenMasonryProp,
  deadTreeProp,
  graveSlabProp,
  snowdriftProp,
  treeProp,
  type DecorSite,
} from "./props.js";
import { darker, lighter, mixTone } from "../materials/tones.js";
import { awayFromLight, contactShadowOffset, facing, type EnvLight } from "../lighting/light.js";

/** Whether a leaf pointing `a` radians faces `light`. */
const facesLight = (light: EnvLight, a: number): boolean =>
  facing(light, Math.cos(a), Math.sin(a)) > 0;

/** Where the contact shadow of a thing `height` tall, its foot `drop` below `at`, is centred. */
function contactAt(light: EnvLight, at: Point, drop: number, height: number): Point {
  const { dx, dy } = contactShadowOffset(light, height);
  return { x: at.x + dx, y: at.y + drop + dy };
}

/** The sun's throw of a thing `height` tall: none indoors, or under a sun overhead. */
const sunThrow = (light: EnvLight, height: number): { dx: number; dy: number } =>
  awayFromLight(light, height * light.shadowPerHeight);

/**
 * The sun's shadow of a blob of radius `r` standing `height`, thrown
 * away from the light, twice, half dark each. A fresh random blob, not the rock's
 * own outline: close enough for the PoC.
 */
function blobShadow(
  out: Placed[],
  at: Point,
  r: number,
  height: number,
  random: Random,
  light: EnvLight,
): void {
  const { dx, dy } = sunThrow(light, height);
  const body = blobPath(at, r, r * 0.78, random, 8, 0.2);
  put(out, fill(translatePath(body, dx, dy), SHARED.shadow, 0.3));
  put(out, fill(translatePath(body, dx / 2, dy / 2), SHARED.shadow, 0.3));
}

/** A boulder: an irregular outline, two upright facets under a lit crown, moss on its shoulder. */
export function boulder(
  out: Placed[],
  at: Point,
  r: number,
  random: Random,
  light: EnvLight,
  height = r * 0.9,
): void {
  const outline = blobPath(at, r, r * 0.78, random, 8, 0.28);
  blobShadow(out, at, r, height, random, light);
  const contact = contactAt(light, at, r * 0.3, r * 0.45);
  put(out, fill(ellipsePath(contact.x, contact.y, r * 1.05, r * 0.5), SHARED.shadow, 0.35));
  // The facet turned further from the light is the darker.
  const westLit = facing(light, -0.6, 0.8) >= facing(light, 0.6, 0.8);
  const crown = awayFromLight(light, -r * 0.4);
  const { x, y } = at;
  const faceA = polygonPath([
    { x: x - r * 0.9, y: y + r * 0.1 },
    { x: x - r * 0.2, y: y - r * 0.1 },
    { x: x + r * 0.3, y: y + r * 0.75 },
    { x: x - r * 0.6, y: y + r * 0.6 },
  ]);
  const faceB = polygonPath([
    { x: x - r * 0.2, y: y - r * 0.1 },
    { x: x + r * 0.85, y: y - r * 0.05 },
    { x: x + r * 0.9, y: y + r * 0.45 },
    { x: x + r * 0.3, y: y + r * 0.75 },
  ]);
  const face = 0x484a42;
  shaded(
    out,
    outline,
    SHARED.rockTop,
    SHARED.rockLit,
    0x33352f,
    1.2,
    light,
    [
      fill(faceA, westLit ? face : darker(face, 0.25)),
      fill(faceB, westLit ? darker(face, 0.25) : face),
      fill(
        blobPath({ x: x + crown.dx, y: y + crown.dy }, r * 0.55, r * 0.3, random, 7, 0.3),
        lighter(SHARED.rockTop, 0.35),
        0.8,
      ),
      fill(
        blobPath({ x: x + r * 0.35, y: y + r * 0.15 }, r * 0.25, r * 0.18, random, 6, 0.3),
        SHARED.moss,
        0.7,
      ),
    ].map((paint) => placed(paint)),
  );
  put(out, stroke(outline, SHARED.ink, 1.6, 0.85));
}

/** A fern: seven fronds from one crown, five leaflets each shrinking to the tip, those facing the light lit. */
export function fern(out: Placed[], at: Point, r: number, random: Random, light: EnvLight): void {
  const contact = contactAt(light, at, 0, r * 0.85);
  put(out, fill(ellipsePath(contact.x, contact.y, r * 0.9, r * 0.5), SHARED.shadow, 0.3));
  const n = 7;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + random() * 0.3;
    const length = r * between(random, 0.8, 1.2);
    const tip = { x: at.x + Math.cos(a) * length, y: at.y + Math.sin(a) * length * 0.8 };
    const bend = {
      x: at.x + Math.cos(a) * length * 0.5 - Math.sin(a) * length * 0.25,
      y: at.y + Math.sin(a) * length * 0.4 + Math.cos(a) * length * 0.25,
    };
    const tone = facesLight(light, a) ? SHARED.plantLit : SHARED.plant;
    put(
      out,
      stroke(
        path().move(at.x, at.y).quad(bend.x, bend.y, tip.x, tip.y).done(),
        SHARED.plantDark,
        0.9,
      ),
    );
    const angle = Math.atan2(tip.y - at.y, tip.x - at.x);
    for (let k = 1; k <= 5; k += 1) {
      const t = k / 6;
      const p = {
        x: (1 - t) * (1 - t) * at.x + 2 * (1 - t) * t * bend.x + t * t * tip.x,
        y: (1 - t) * (1 - t) * at.y + 2 * (1 - t) * t * bend.y + t * t * tip.y,
      };
      const leaf = r * 0.22 * (1 - t * 0.7);
      put(out, fill(ellipsePath(p.x, p.y, leaf, leaf * 2.2, angle), tone));
    }
  }
  put(out, fill(ellipsePath(at.x, at.y, 1.5, 1.5), SHARED.plantDark));
}

/** A leaf rosette: five to eight flat leaves round a dark heart. */
export function rosette(
  out: Placed[],
  at: Point,
  r: number,
  random: Random,
  light: EnvLight,
): void {
  const contact = contactAt(light, at, 0, r * 0.7);
  put(out, fill(ellipsePath(contact.x, contact.y, r, r * 0.6), SHARED.shadow, 0.25));
  const n = 5 + Math.floor(random() * 4);
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + random() * 0.5;
    const length = r * between(random, 0.7, 1.2);
    const centre = { x: at.x + Math.cos(a) * length * 0.55, y: at.y + Math.sin(a) * length * 0.45 };
    put(
      out,
      fill(
        ellipsePath(centre.x, centre.y, length * 0.5, r * 0.28, a),
        facesLight(light, a) ? SHARED.plantLit : SHARED.plant,
      ),
    );
  }
  put(out, fill(ellipsePath(at.x, at.y, r * 0.22, r * 0.22), SHARED.plantDark));
}

/** A bush: six lobes on a dark base, those towards the light lit, one glint each, inked. */
export function bush(out: Placed[], at: Point, r: number, random: Random, light: EnvLight): void {
  const contact = contactAt(light, at, r * 0.3, r * 0.6);
  put(out, fill(ellipsePath(contact.x, contact.y, r * 1.15, r * 0.55), SHARED.shadow, 0.35));
  const glint = awayFromLight(light, -r * 0.17);
  const base = blobPath({ x: at.x, y: at.y + 1 }, r * 1.1, r * 0.85, random, 9, 0.2);
  put(out, fill(base, SHARED.plantDark));
  const lobes: readonly [number, number][] = [
    [-0.45, -0.3],
    [0.4, -0.25],
    [-0.1, 0.3],
    [0.55, 0.35],
    [-0.6, 0.35],
    [0, -0.55],
  ];
  for (const [dx, dy] of lobes) {
    const tone = facing(light, dx, dy) > 0 ? SHARED.plantLit : SHARED.plant;
    const centre = { x: at.x + dx * r, y: at.y + dy * r };
    put(out, fill(blobPath(centre, r * 0.48, r * 0.4, random, 7, 0.25), tone));
    put(
      out,
      fill(
        blobPath(
          { x: centre.x + glint.dx, y: centre.y + glint.dy },
          r * 0.18,
          r * 0.12,
          random,
          6,
          0.3,
        ),
        lighter(tone, 0.3),
        0.8,
      ),
      "fine",
    );
  }
  put(out, stroke(base, SHARED.ink, 1.5, 0.8));
}

/** A spine wandering from `from` toward `a`, `steps` of `length`. */
function wander(from: Point, a: number, steps: number, length: number, random: Random): Point[] {
  const points = [from];
  let [x, y, turn] = [from.x, from.y, a];
  for (let i = 0; i < steps; i += 1) {
    turn += (random() - 0.5) * 0.9;
    x += Math.cos(turn) * length;
    y += Math.sin(turn) * length * 0.75;
    points.push({ x, y });
  }
  return points;
}

/** A root as nested tapered strokes: shadow, dark underside, body, lit crest towards the light. */
function rootStroke(
  out: Placed[],
  points: readonly Point[],
  width: number,
  taper: number,
  light: EnvLight,
): void {
  const layers: readonly [number, { dx: number; dy: number }, number, number][] = [
    [width * 1.1, contactShadowOffset(light, 8.6), SHARED.shadow, 0.35],
    [width, { dx: 0, dy: 0 }, SHARED.earthDark, 1],
    [width * 0.7, awayFromLight(light, -0.8), mixTone(SHARED.earth, 0x5a5c52, 0.3), 1],
    [width * 0.28, awayFromLight(light, -1.9), lighter(SHARED.earthLit, 0.3), 0.9],
  ];
  for (const [w, { dx, dy }, tone, alpha] of layers) {
    points.slice(0, -1).forEach((a, i) => {
      const b = points[i + 1] ?? a;
      put(
        out,
        stroke(
          polylinePath([
            { x: a.x + dx, y: a.y + dy },
            { x: b.x + dx, y: b.y + dy },
          ]),
          tone,
          w * (1 - (i / points.length) * taper),
          alpha,
        ),
      );
    });
  }
}

/** How far across a root draws (#5204): its spine, seven steps of 13, and its stroke's shadow reach 96. */
export const ROOT_WIDTH = 96 * 2;

/** A surface root: a tapered spine with a branch, dipping under a tongue of dirt once, from a trunk's stub. */
export function root(
  out: Placed[],
  at: Point,
  scale: number,
  random: Random,
  light: EnvLight,
): void {
  const [lit, crest] = [awayFromLight(light, -1.8), awayFromLight(light, -3.2)];
  const a = random() * Math.PI * 2;
  const spine = wander(at, a, 7, 13 * scale, random);
  const fork = spine[3] ?? at;
  const branch = wander(fork, a + (random() < 0.5 ? 1 : -1) * 0.9, 4, 10 * scale, random);
  rootStroke(out, branch, 4.5 * scale, 0.85, light);
  rootStroke(out, spine, 7 * scale, 0.85, light);
  const dip = spine[5] ?? at;
  put(out, fill(blobPath(dip, 7 * scale, 4 * scale, random, 7, 0.3), SHARED.earth, 0.8));
  put(out, fill(ellipsePath(at.x, at.y, 7 * scale, 7 * scale), SHARED.earthDark));
  put(
    out,
    fill(
      ellipsePath(at.x + lit.dx, at.y + lit.dy, 5 * scale, 5 * scale),
      mixTone(SHARED.earth, 0x5a5c52, 0.25),
    ),
  );
  put(
    out,
    fill(
      ellipsePath(at.x + crest.dx, at.y + crest.dy, 2.2 * scale, 2.2 * scale),
      lighter(SHARED.earthLit, 0.3),
      0.8,
    ),
  );
}

/** A clump of reeds on a bank: stems leaning out of one root, a seed head on some. */
export function reeds(
  out: Placed[],
  at: Point,
  scale: number,
  random: Random,
  light: EnvLight,
): void {
  const contact = contactAt(light, at, 0, 7);
  put(out, fill(ellipsePath(contact.x, contact.y, 9 * scale, 3.5 * scale), SHARED.shadow, 0.3));
  const n = 6 + Math.floor(random() * 4);
  for (let k = 0; k < n; k += 1) {
    const foot = { x: at.x + (k - n / 2) * 1.6 * scale, y: at.y + (random() - 0.5) * 2 };
    const tip = {
      x: foot.x + (random() - 0.5) * 10 * scale,
      y: foot.y - between(random, 10, 22) * scale,
    };
    put(
      out,
      stroke(
        path()
          .move(foot.x, foot.y)
          .quad((foot.x + tip.x) / 2 + 2, (foot.y + tip.y) / 2, tip.x, tip.y)
          .done(),
        k % 2 === 1 ? SHARED.plantLit : SHARED.plant,
        1.1,
      ),
    );
    if (k % 3 === 1) {
      put(out, fill(ellipsePath(tip.x, tip.y - 1, 1.1, 2.8 * scale), SHARED.earthLit));
    }
  }
}

/** How far across a moss patch draws (#5204): its mat's 22 radius, wobbled and smoothed, reaches 33. */
export const MOSS_WIDTH = 33 * 2;

/** A patch of moss: a soft olive mat with a lighter crown towards the light. */
export function mossPatch(
  out: Placed[],
  at: Point,
  scale: number,
  random: Random,
  light: EnvLight,
): void {
  const [mat, crown] = [awayFromLight(light, -3.6), awayFromLight(light, -7.2)];
  const body = blobPath(at, 22 * scale, 13 * scale, random, 10, 0.35);
  put(out, fill(body, darker(SHARED.moss, 0.25), 0.75));
  put(
    out,
    fill(
      blobPath({ x: at.x + mat.dx, y: at.y + mat.dy }, 15 * scale, 8 * scale, random, 9, 0.35),
      SHARED.moss,
      0.8,
    ),
  );
  put(
    out,
    fill(
      blobPath({ x: at.x + crown.dx, y: at.y + crown.dy }, 7 * scale, 4 * scale, random, 7, 0.35),
      lighter(SHARED.moss, 0.2),
      0.6,
    ),
    "fine",
  );
}

/** A vine: a swaying dark stem from `from` toward `a`, alternating leaves, those facing the light lit. */
export function vine(
  out: Placed[],
  from: Point,
  a: number,
  length: number,
  random: Random,
  light: EnvLight,
): void {
  const shade = contactShadowOffset(light, 5);
  const points: Point[] = [from];
  let turn = a;
  for (let i = 0; i < length / 6; i += 1) {
    turn += (random() - 0.5) * 0.7 + (a - turn) * 0.3;
    const last = points[points.length - 1] ?? from;
    points.push({ x: last.x + Math.cos(turn) * 6, y: last.y + Math.sin(turn) * 6 });
  }
  const stem = smoothPath(points, false);
  put(out, stroke(translatePath(stem, shade.dx, shade.dy), SHARED.shadow, 2.4, 0.3));
  put(out, stroke(stem, SHARED.plantDark, 1.9));
  points.slice(1).forEach((p, i) => {
    const before = points[i] ?? p;
    const angle = Math.atan2(p.y - before.y, p.x - before.x) + (i % 2 === 1 ? 1.1 : -1.1);
    const centre = { x: p.x + Math.cos(angle) * 3, y: p.y + Math.sin(angle) * 3 };
    const leaf = ellipsePath(centre.x, centre.y, 3.8, 2.1, angle);
    put(out, fill(leaf, facesLight(light, angle) ? SHARED.plantLit : SHARED.plant));
    put(out, stroke(leaf, SHARED.plantDark, 0.5), "fine");
  });
}

/** A root hanging down a face `drop` units from `from`, then running off over the ground. */
export function hangingRoot(
  out: Placed[],
  from: Point,
  drop: number,
  random: Random,
  light: EnvLight,
): void {
  const points: Point[] = [{ x: from.x, y: from.y - 4 }];
  for (let i = 1; i <= 5; i += 1) {
    points.push({
      x: from.x + Math.sin(i * 1.7) * 1.4 + (random() - 0.5) * 1.6,
      y: from.y + (drop * i) / 5,
    });
  }
  let [x, y, a] = [from.x, from.y + drop, Math.PI / 2 + (random() - 0.5) * 1.4];
  for (let i = 0; i < 3; i += 1) {
    a += (random() - 0.5) * 0.9;
    x += Math.cos(a) * 9;
    y += Math.abs(Math.sin(a)) * 5 + 1;
    points.push({ x, y });
  }
  rootStroke(out, points, 5, 0.75, light);
}

/** A tree's crown seen from above, hanging in at `height` (research.md "A canopy"): its double shade first, then lobes lit towards the light, inked. */
export function canopy(
  out: Placed[],
  at: Point,
  r: number,
  height: number,
  random: Random,
  light: EnvLight,
): void {
  const crown = blobPath(at, r, r * 0.88, random, 13, 0.18);
  const { dx, dy } = sunThrow(light, height);
  put(out, fill(translatePath(crown, dx, dy), SHARED.shadow, 0.28));
  put(out, fill(translatePath(crown, dx * 0.5, dy * 0.5), SHARED.shadow, 0.22));
  put(out, fill(crown, SHARED.plantDark));
  const lobes: Placed[] = [];
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + random() * 0.4;
    const centre = { x: at.x + Math.cos(a) * r * 0.55, y: at.y + Math.sin(a) * r * 0.5 };
    const tone = facesLight(light, a) ? SHARED.plantLit : SHARED.plant;
    put(lobes, fill(blobPath(centre, r * 0.42, r * 0.36, random, 8, 0.25), tone));
  }
  put(lobes, fill(blobPath(at, r * 0.45, r * 0.4, random, 8, 0.25), SHARED.plant));
  put(out, clip(crown, lobes));
  put(out, stroke(crown, SHARED.ink, 1.5, 0.8));
}

/**
 * A prop that stands on a floor at a point: drawn about the origin, held
 * upright (its light is the scene's, never turned), scaled as the map's
 * decor allows; swaying about it with `motion` (#4931), if it has one.
 */
const prop = (
  id: string,
  motion: Motion | undefined,
  draw: (out: Placed[], at: Point, random: Random, light: EnvLight) => void,
  width = 26,
): Component<DecorSite> =>
  defineComponent<DecorSite>({
    id,
    category: "nature",
    material: null,
    origin: { x: 0, y: 0 },
    dimensions: { width, height: 26 },
    variants: ["a"],
    rotation: UPRIGHT,
    scale: { min: 0.75, max: 1.5 },
    layers: ["floor"],
    build: (built, _spec, _variant, random, light) => {
      if (motion === undefined) {
        draw(built.floor, { x: 0, y: 0 }, random, light);
        return;
      }
      swaying(built, id, motion, random, (out, look) => {
        draw(out, { x: 0, y: 0 }, look, light);
      });
    },
  });

/**
 * How the plants sway (#4931, the asset-designer's list): fronds slow and
 * little, grass and reeds quicker and further, nothing past MAX_SWAY_RAD.
 * The map's own ferns and reeds move at the close and near cameras, the
 * scattered clumps at the close one only. What lies flat (roots, moss,
 * rosettes, single blades, boulders) holds still.
 */
const FROND: Motion = { kind: "sway", amplitude: 0.04, periodS: 4.5, movesFrom: "detail" };
const REED: Motion = { kind: "sway", amplitude: 0.06, periodS: 3, movesFrom: "detail" };
const CLUMP_MOTION: Readonly<Record<string, Motion>> = {
  fern: { kind: "sway", amplitude: 0.03, periodS: 5, movesFrom: "fine" },
  tuft: { kind: "sway", amplitude: 0.04, periodS: 3.5, movesFrom: "fine" },
  reed: { kind: "sway", amplitude: 0.05, periodS: 3, movesFrom: "fine" },
};

export const fernProp = prop("fern", FROND, (out, at, random, light) => {
  fern(out, at, 13, random, light);
});
export const rootsProp = prop(
  "roots",
  undefined,
  (out, at, random, light) => {
    root(out, at, 1, random, light);
  },
  ROOT_WIDTH,
);
export const mossProp = prop(
  "moss-patch",
  undefined,
  (out, at, random, light) => {
    mossPatch(out, at, 1, random, light);
  },
  MOSS_WIDTH,
);
export const reedsProp = prop("reed", REED, (out, at, random, light) => {
  reeds(out, at, 1, random, light);
});

// Long Hall's wall growth (#5051): moss running down a wall's face and
// vines creeping up it. The map puts both at a foot on the floor: a wall's,
// WALL_HEIGHT tall, or a deck's, ELEVATION_STEP tall, which the variant
// says. They draw up the seen face in that face's plane, and what spills
// off the face lands on the floor.

/**
 * A moss run: the damp's streak down the face from the wall's top, narrow
 * there and widest at the foot, in the dark wet tone; moss in clumps along
 * it, bigger lower down where the damp collects, the lowest lit; and a
 * patch of it spilling onto the floor at the foot.
 */
function mossRun(built: Built, height: number, random: Random, light: EnvLight): void {
  const top = -height;
  const streak = polygonPath([
    { x: -4, y: top },
    { x: 4, y: top },
    { x: 9, y: top * 0.5 },
    { x: 15, y: 0 },
    { x: -14, y: 0 },
    { x: -8, y: top * 0.5 },
  ]);
  put(built.side, fill(streak, darker(SHARED.moss, 0.45), 0.7));
  for (let i = 0; i < 6; i += 1) {
    const y = top + 4 + (i * (-top - 6)) / 5;
    const at = { x: between(random, -6, 6) * (0.4 + i * 0.12), y };
    put(
      built.side,
      fill(blobPath(at, 4 + i * 0.9, 3 + i * 0.45, random, 7, 0.4), SHARED.moss, 0.85),
    );
  }
  put(
    built.side,
    fill(blobPath({ x: -1, y: -6 }, 4.5, 2.4, random, 6, 0.3), lighter(SHARED.moss, 0.2), 0.7),
    "fine",
  );
  mossPatch(built.floor, { x: 0, y: 1 }, 0.8, random, light);
}

/**
 * Creeping vines: two stems climbing the face from the foot, one nearly
 * the face's height and one shorter, leaning apart, with their alternate
 * leaves (`vine`); dark ground cover at their root on the floor.
 */
function creepingVines(built: Built, height: number, random: Random, light: EnvLight): void {
  put(built.floor, fill(blobPath({ x: 0, y: 1 }, 6, 3, random, 7, 0.4), SHARED.plantDark, 0.6));
  vine(built.side, { x: -3, y: -1 }, -Math.PI / 2 - 0.25, height - 6, random, light);
  vine(built.side, { x: 4, y: -1 }, -Math.PI / 2 + 0.3, height * 0.55, random, light);
}

/** The faces growth climbs, and how tall each is: the composition picks one by where the prop stands. */
export const GROWTH_FACES = ["wall", "deck"] as const;

/** Growth on a face: drawn into the face's plane, its spill onto the floor. */
const wallGrowth = (
  id: string,
  width: number,
  draw: (built: Built, height: number, random: Random, light: EnvLight) => void,
): Component<DecorSite> =>
  defineComponent<DecorSite>({
    id,
    category: "nature",
    material: null,
    origin: { x: 0, y: 0 },
    dimensions: { width, height: ELEVATION_STEP },
    variants: GROWTH_FACES,
    rotation: UPRIGHT,
    scale: { min: 0.5, max: 1.5 },
    layers: ["floor", "side"],
    build: (built, _site, variant, random, light) => {
      draw(built, variant === "deck" ? ELEVATION_STEP : WALL_HEIGHT, random, light);
    },
  });

export const mossRunProp = wallGrowth("moss-run", 30, mossRun);
export const creepingVinesProp = wallGrowth("creeping-vines", 16, creepingVines);

/** The map decor kinds env2 draws, and the component each is. */
export const DECOR_COMPONENTS: ReadonlyMap<string, Component<DecorSite>> = new Map([
  ["fern", fernProp],
  ["roots", rootsProp],
  ["moss-patch", mossProp],
  ["reed", reedsProp],
  ["crates", cratesProp],
  ["tree", treeProp],
  ["puddle", puddleProp],
  ["snowdrift", snowdriftProp],
  ["rock", rockProp],
  ["rubble-heap", rubbleHeapProp],
  ["cairn", cairnProp],
  ["moss-run", mossRunProp],
  ["creeping-vines", creepingVinesProp],
  ["cinders", cindersProp],
  ["floor-crack", floorCrackProp],
  ["fallen-masonry", fallenMasonryProp],
  ["dead-tree", deadTreeProp],
  ["grave-slab", graveSlabProp],
]);

// What a wild floor is scattered with (#4929): the ground cover's three
// passes, large forms first, then roots, moss, fallen wood and boulders.

const ORIGIN = { x: 0, y: 0 };

/** A low dark patch of ground cover, under the clumps that grow in it. */
export const coverPatch = floorDetail({
  id: "cover-patch",
  category: "nature",
  variants: ["dark"],
  height: 0,
  // Its blob's widest radius, 36, pushed out by its 0.35 wobble.
  width: 36 * 1.35 * 2,
  draw: (out, _variant, _material, random) => {
    put(
      out,
      fill(
        blobPath(ORIGIN, between(random, 14, 36), between(random, 8, 20), random, 11, 0.35),
        SHARED.plantDark,
        between(random, 0.22, 0.38),
      ),
    );
  },
});

/** A clump of ground cover: a small fern, a leaf rosette, a grass tuft, or reeds by water. */
export const coverClump = floorDetail({
  id: "clump",
  category: "nature",
  variants: ["fern", "rosette", "tuft", "reed"],
  height: 10,
  motion: (variant) => CLUMP_MOTION[variant],
  draw: (out, variant, _material, random, light) => {
    switch (variant) {
      case "fern":
        fern(out, ORIGIN, between(random, 6, 9), random, light);
        return;
      case "rosette":
        rosette(out, ORIGIN, between(random, 4, 8), random, light);
        return;
      case "reed":
        reeds(out, ORIGIN, between(random, 0.5, 0.7), random, light);
        return;
      default:
        tuft(out, ORIGIN, between(random, 5, 9), random, light);
    }
  },
});

/** A single blade of grass. */
export const coverBlade = floorDetail({
  id: "blade",
  category: "nature",
  variants: ["blade"],
  height: 4,
  draw: (out, _variant, _material, random, light) => {
    tuft(out, ORIGIN, between(random, 2.5, 4.5), random, light);
  },
});

/** A boulder of radius 10 to 20: it stands, so it is never scattered on open walkable floor. */
export const boulderProp = floorDetail({
  id: "boulder",
  category: "nature",
  variants: ["stone"],
  height: 20,
  // Its rock, radius 10, and the shadow it throws reach 16.
  width: 16 * 2,
  scale: { min: 1, max: 2 },
  draw: (out, _variant, _material, random, light) => {
    boulder(out, ORIGIN, 10, random, light);
  },
});

/** A surface root running out from what it feeds. */
export const groundRoots = floorDetail({
  id: "ground-roots",
  category: "nature",
  variants: ["root"],
  height: 6,
  width: ROOT_WIDTH,
  scale: { min: 0.6, max: 1 },
  draw: (out, _variant, _material, random, light) => {
    root(out, ORIGIN, 1, random, light);
  },
});

/** Moss creeping over a floor in a structure's damp. */
export const groundMoss = floorDetail({
  id: "ground-moss",
  category: "nature",
  variants: ["moss"],
  height: 2,
  width: MOSS_WIDTH,
  scale: { min: 0.6, max: 1.2 },
  draw: (out, _variant, _material, random, light) => {
    mossPatch(out, ORIGIN, 1, random, light);
  },
});

/**
 * Snow the wind left on open ice (#5052): a soft heap of packed snow, its
 * lee a shade darker so it sits on the plates, a paler crest to windward.
 * It is the banks' own snow, never brighter than them.
 */
export const driftPatch = floorDetail({
  id: "drift-patch",
  category: "nature",
  variants: ["drift"],
  height: 3,
  // Its blob's widest radius, 34, pushed out by its 0.3 wobble.
  width: 34 * 1.3 * 2,
  scale: { min: 0.7, max: 1.5 },
  draw: (out, _variant, _material, random, light) => {
    const snow = MATERIALS["packed-snow"];
    const lee = awayFromLight(light, 2.4);
    const [rx, ry] = [between(random, 22, 34), between(random, 10, 15)];
    put(out, fill(blobPath({ x: lee.dx, y: lee.dy }, rx, ry, random, 10, 0.3), snow.shadow, 0.5));
    put(out, fill(blobPath(ORIGIN, rx, ry, random, 10, 0.3), snow.base, 0.9));
    put(
      out,
      fill(
        blobPath({ x: -lee.dx * 0.6, y: -lee.dy * 0.6 }, rx * 0.55, ry * 0.5, random, 8, 0.3),
        snow.highlight,
        0.5,
      ),
      "fine",
    );
  },
});

/** A fallen branch lying flat: bark lit along its north-west crest, a twig off it, on its shadow. */
export const fallenBranch = floorDetail({
  id: "fallen-branch",
  category: "nature",
  variants: ["branch"],
  height: 4,
  // Its limb, four steps of up to 8, and its stroke's shadow reach 37.
  width: 37 * 2,
  scale: { min: 0.7, max: 1.1 },
  draw: (out, _variant, _material, random, light) => {
    const a = random() * Math.PI * 2;
    const limb = wander(ORIGIN, a, 4, between(random, 5, 8), random);
    const fork = limb[2] ?? ORIGIN;
    const twig = wander(fork, a + (random() < 0.5 ? 0.8 : -0.8), 2, between(random, 3, 5), random);
    rootStroke(out, twig, 1.6, 0.8, light);
    rootStroke(out, limb, 3, 0.8, light);
  },
});
