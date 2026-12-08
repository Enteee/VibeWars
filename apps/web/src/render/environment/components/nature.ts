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
import {
  defineComponent,
  floorDetail,
  swaying,
  UPRIGHT,
  type Component,
  type Motion,
} from "./component.js";
import { SHARED } from "../materials/library.js";
import { shaded, tuft } from "./ground.js";
import { darker, lighter, mixTone } from "../materials/tones.js";

/** Whether a leaf pointing `a` radians faces the north-west sun. */
const sunward = (a: number): boolean => Math.cos(a - Math.PI * 1.25) > 0;

/**
 * The sun's shadow of a blob of radius `r` standing `height`, moved
 * south-east, twice, half dark each. A fresh random blob, not the rock's
 * own outline: close enough for the PoC.
 */
function blobShadow(out: Placed[], at: Point, r: number, height: number, random: Random): void {
  const o = (height * 0.84) / Math.SQRT2;
  const body = blobPath(at, r, r * 0.78, random, 8, 0.2);
  put(out, fill(translatePath(body, o, o), SHARED.shadow, 0.3));
  put(out, fill(translatePath(body, o / 2, o / 2), SHARED.shadow, 0.3));
}

/** A boulder: an irregular outline, two upright facets under a lit crown, moss on its shoulder. */
export function boulder(
  out: Placed[],
  at: Point,
  r: number,
  random: Random,
  height = r * 0.9,
): void {
  const outline = blobPath(at, r, r * 0.78, random, 8, 0.28);
  blobShadow(out, at, r, height, random);
  put(out, fill(ellipsePath(at.x + 3, at.y + r * 0.5, r * 1.05, r * 0.5), SHARED.shadow, 0.35));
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
    [
      fill(faceA, face),
      fill(faceB, darker(face, 0.25)),
      fill(
        blobPath({ x: x - r * 0.2, y: y - r * 0.35 }, r * 0.55, r * 0.3, random, 7, 0.3),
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

/** A fern: seven fronds from one crown, five leaflets each shrinking to the tip, the sunward ones lit. */
export function fern(out: Placed[], at: Point, r: number, random: Random): void {
  put(out, fill(ellipsePath(at.x + 3, at.y + 3, r * 0.9, r * 0.5), SHARED.shadow, 0.3));
  const n = 7;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + random() * 0.3;
    const length = r * between(random, 0.8, 1.2);
    const tip = { x: at.x + Math.cos(a) * length, y: at.y + Math.sin(a) * length * 0.8 };
    const bend = {
      x: at.x + Math.cos(a) * length * 0.5 - Math.sin(a) * length * 0.25,
      y: at.y + Math.sin(a) * length * 0.4 + Math.cos(a) * length * 0.25,
    };
    const tone = sunward(a) ? SHARED.plantLit : SHARED.plant;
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
export function rosette(out: Placed[], at: Point, r: number, random: Random): void {
  put(out, fill(ellipsePath(at.x + 1.5, at.y + 1.5, r, r * 0.6), SHARED.shadow, 0.25));
  const n = 5 + Math.floor(random() * 4);
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2 + random() * 0.5;
    const length = r * between(random, 0.7, 1.2);
    const centre = { x: at.x + Math.cos(a) * length * 0.55, y: at.y + Math.sin(a) * length * 0.45 };
    put(
      out,
      fill(
        ellipsePath(centre.x, centre.y, length * 0.5, r * 0.28, a),
        sunward(a) ? SHARED.plantLit : SHARED.plant,
      ),
    );
  }
  put(out, fill(ellipsePath(at.x, at.y, r * 0.22, r * 0.22), SHARED.plantDark));
}

/** A bush: six lobes on a dark base, the north-west ones lit, one glint each, inked. */
export function bush(out: Placed[], at: Point, r: number, random: Random): void {
  put(out, fill(ellipsePath(at.x + 4, at.y + r * 0.6, r * 1.15, r * 0.55), SHARED.shadow, 0.35));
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
    const tone = dx + dy < 0 ? SHARED.plantLit : SHARED.plant;
    const centre = { x: at.x + dx * r, y: at.y + dy * r };
    put(out, fill(blobPath(centre, r * 0.48, r * 0.4, random, 7, 0.25), tone));
    put(
      out,
      fill(
        blobPath(
          { x: centre.x - r * 0.12, y: centre.y - r * 0.12 },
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

/** A root as nested tapered strokes: shadow, dark underside, body, lit crest. */
function rootStroke(out: Placed[], points: readonly Point[], width: number, taper: number): void {
  const layers: readonly [number, number, number, number, number][] = [
    [width * 1.1, 2.5, 3.5, SHARED.shadow, 0.35],
    [width, 0, 0, SHARED.earthDark, 1],
    [width * 0.7, -0.4, -0.7, mixTone(SHARED.earth, 0x5a5c52, 0.3), 1],
    [width * 0.28, -1, -1.6, lighter(SHARED.earthLit, 0.3), 0.9],
  ];
  for (const [w, dx, dy, tone, alpha] of layers) {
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

/** A surface root: a tapered spine with a branch, dipping under a tongue of dirt once, from a trunk's stub. */
export function root(out: Placed[], at: Point, scale: number, random: Random): void {
  const a = random() * Math.PI * 2;
  const spine = wander(at, a, 7, 13 * scale, random);
  const fork = spine[3] ?? at;
  const branch = wander(fork, a + (random() < 0.5 ? 1 : -1) * 0.9, 4, 10 * scale, random);
  rootStroke(out, branch, 4.5 * scale, 0.85);
  rootStroke(out, spine, 7 * scale, 0.85);
  const dip = spine[5] ?? at;
  put(out, fill(blobPath(dip, 7 * scale, 4 * scale, random, 7, 0.3), SHARED.earth, 0.8));
  put(out, fill(ellipsePath(at.x, at.y, 7 * scale, 7 * scale), SHARED.earthDark));
  put(
    out,
    fill(
      ellipsePath(at.x - 1, at.y - 1.5, 5 * scale, 5 * scale),
      mixTone(SHARED.earth, 0x5a5c52, 0.25),
    ),
  );
  put(
    out,
    fill(
      ellipsePath(at.x - 2, at.y - 2.5, 2.2 * scale, 2.2 * scale),
      lighter(SHARED.earthLit, 0.3),
      0.8,
    ),
  );
}

/** A clump of reeds on a bank: stems leaning out of one root, a seed head on some. */
export function reeds(out: Placed[], at: Point, scale: number, random: Random): void {
  put(out, fill(ellipsePath(at.x + 3, at.y + 2, 9 * scale, 3.5 * scale), SHARED.shadow, 0.3));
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

/** A patch of moss: a soft olive mat with a lighter crown. */
export function mossPatch(out: Placed[], at: Point, scale: number, random: Random): void {
  const body = blobPath(at, 22 * scale, 13 * scale, random, 10, 0.35);
  put(out, fill(body, darker(SHARED.moss, 0.25), 0.75));
  put(
    out,
    fill(
      blobPath({ x: at.x - 3, y: at.y - 2 }, 15 * scale, 8 * scale, random, 9, 0.35),
      SHARED.moss,
      0.8,
    ),
  );
  put(
    out,
    fill(
      blobPath({ x: at.x - 6, y: at.y - 4 }, 7 * scale, 4 * scale, random, 7, 0.35),
      lighter(SHARED.moss, 0.2),
      0.6,
    ),
    "fine",
  );
}

/** A vine: a swaying dark stem from `from` toward `a`, alternating leaves, the sunward ones lit. */
export function vine(out: Placed[], from: Point, a: number, length: number, random: Random): void {
  const points: Point[] = [from];
  let turn = a;
  for (let i = 0; i < length / 6; i += 1) {
    turn += (random() - 0.5) * 0.7 + (a - turn) * 0.3;
    const last = points[points.length - 1] ?? from;
    points.push({ x: last.x + Math.cos(turn) * 6, y: last.y + Math.sin(turn) * 6 });
  }
  const stem = smoothPath(points, false);
  put(out, stroke(translatePath(stem, 1.5, 2), SHARED.shadow, 2.4, 0.3));
  put(out, stroke(stem, SHARED.plantDark, 1.9));
  points.slice(1).forEach((p, i) => {
    const before = points[i] ?? p;
    const angle = Math.atan2(p.y - before.y, p.x - before.x) + (i % 2 === 1 ? 1.1 : -1.1);
    const centre = { x: p.x + Math.cos(angle) * 3, y: p.y + Math.sin(angle) * 3 };
    const leaf = ellipsePath(centre.x, centre.y, 3.8, 2.1, angle);
    put(out, fill(leaf, sunward(angle) ? SHARED.plantLit : SHARED.plant));
    put(out, stroke(leaf, SHARED.plantDark, 0.5), "fine");
  });
}

/** A root hanging down a face `drop` units from `from`, then running off over the ground. */
export function hangingRoot(out: Placed[], from: Point, drop: number, random: Random): void {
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
  rootStroke(out, points, 5, 0.75);
}

/** A tree's crown seen from above, hanging in at `height` (research.md "A canopy"): its double shade first, then lobes lit north-west, inked. */
export function canopy(out: Placed[], at: Point, r: number, height: number, random: Random): void {
  const crown = blobPath(at, r, r * 0.88, random, 13, 0.18);
  const o = (height * 0.84) / Math.SQRT2;
  put(out, fill(translatePath(crown, o, o), SHARED.shadow, 0.28));
  put(out, fill(translatePath(crown, o * 0.5, o * 0.5), SHARED.shadow, 0.22));
  put(out, fill(crown, SHARED.plantDark));
  const lobes: Placed[] = [];
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + random() * 0.4;
    const centre = { x: at.x + Math.cos(a) * r * 0.55, y: at.y + Math.sin(a) * r * 0.5 };
    const tone = sunward(a) ? SHARED.plantLit : SHARED.plant;
    put(lobes, fill(blobPath(centre, r * 0.42, r * 0.36, random, 8, 0.25), tone));
  }
  put(lobes, fill(blobPath(at, r * 0.45, r * 0.4, random, 8, 0.25), SHARED.plant));
  put(out, clip(crown, lobes));
  put(out, stroke(crown, SHARED.ink, 1.5, 0.8));
}

/**
 * A prop that stands on a floor at a point: drawn about the origin, held
 * upright (its light comes from the north-west), scaled as the map's
 * decor allows; swaying about it with `motion` (#4931), if it has one.
 */
const prop = (
  id: string,
  motion: Motion | undefined,
  draw: (out: Placed[], at: Point, random: Random) => void,
): Component<null> =>
  defineComponent<null>({
    id,
    category: "nature",
    material: null,
    origin: { x: 0, y: 0 },
    dimensions: { width: 26, height: 26 },
    variants: ["a"],
    rotation: UPRIGHT,
    scale: { min: 0.75, max: 1.5 },
    layers: ["floor"],
    build: (built, _spec, _variant, random) => {
      if (motion === undefined) {
        draw(built.floor, { x: 0, y: 0 }, random);
        return;
      }
      swaying(built, id, motion, random, (out, look) => {
        draw(out, { x: 0, y: 0 }, look);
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

export const fernProp = prop("fern", FROND, (out, at, random) => {
  fern(out, at, 13, random);
});
export const rootsProp = prop("roots", undefined, (out, at, random) => {
  root(out, at, 1, random);
});
export const mossProp = prop("moss-patch", undefined, (out, at, random) => {
  mossPatch(out, at, 1, random);
});
export const reedsProp = prop("reed", REED, (out, at, random) => {
  reeds(out, at, 1, random);
});

/** The map decor kinds env2 draws, and the component each is. */
export const DECOR_COMPONENTS: ReadonlyMap<string, Component<null>> = new Map([
  ["fern", fernProp],
  ["roots", rootsProp],
  ["moss-patch", mossProp],
  ["reed", reedsProp],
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
  draw: (out, variant, _material, random) => {
    switch (variant) {
      case "fern":
        fern(out, ORIGIN, between(random, 6, 9), random);
        return;
      case "rosette":
        rosette(out, ORIGIN, between(random, 4, 8), random);
        return;
      case "reed":
        reeds(out, ORIGIN, between(random, 0.5, 0.7), random);
        return;
      default:
        tuft(out, ORIGIN, between(random, 5, 9), random);
    }
  },
});

/** A single blade of grass. */
export const coverBlade = floorDetail({
  id: "blade",
  category: "nature",
  variants: ["blade"],
  height: 4,
  draw: (out, _variant, _material, random) => {
    tuft(out, ORIGIN, between(random, 2.5, 4.5), random);
  },
});

/** A boulder of radius 10 to 20: it stands, so it is never scattered on open walkable floor. */
export const boulderProp = floorDetail({
  id: "boulder",
  category: "nature",
  variants: ["stone"],
  height: 20,
  scale: { min: 1, max: 2 },
  draw: (out, _variant, _material, random) => {
    boulder(out, ORIGIN, 10, random);
  },
});

/** A surface root running out from what it feeds. */
export const groundRoots = floorDetail({
  id: "ground-roots",
  category: "nature",
  variants: ["root"],
  height: 6,
  scale: { min: 0.6, max: 1 },
  draw: (out, _variant, _material, random) => {
    root(out, ORIGIN, 1, random);
  },
});

/** Moss creeping over a floor in a structure's damp. */
export const groundMoss = floorDetail({
  id: "ground-moss",
  category: "nature",
  variants: ["moss"],
  height: 2,
  scale: { min: 0.6, max: 1.2 },
  draw: (out, _variant, _material, random) => {
    mossPatch(out, ORIGIN, 1, random);
  },
});

/** A fallen branch lying flat: bark lit along its north-west crest, a twig off it, on its shadow. */
export const fallenBranch = floorDetail({
  id: "fallen-branch",
  category: "nature",
  variants: ["branch"],
  height: 4,
  scale: { min: 0.7, max: 1.1 },
  draw: (out, _variant, _material, random) => {
    const a = random() * Math.PI * 2;
    const limb = wander(ORIGIN, a, 4, between(random, 5, 8), random);
    const fork = limb[2] ?? ORIGIN;
    const twig = wander(fork, a + (random() < 0.5 ? 0.8 : -0.8), 2, between(random, 3, 5), random);
    rootStroke(out, twig, 1.6, 0.8);
    rootStroke(out, limb, 3, 0.8);
  },
});
