import type { DecorKind } from "@vibewars/game-maps/schema";

/**
 * The gothic decor set (#4252, #4297), ported from the approved study
 * `scripts/assets/map-decor-study.mjs`: each piece is a stack of slices,
 * dark base to lit top, built from a seeded random so a variant differs in
 * its small shapes. Units are world units about the piece's middle, `y`
 * down the screen; a slice's colour is the study's, which the biome tints.
 * Phaser-free, as `decor-art.ts`, which turns the slices into commands.
 */

/** A seeded random in [0, 1): the study's, so a seed draws the study's shapes. */
export function gothicRandom(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Point = readonly [number, number];

/** A filled polygon, or a stroked line `w` wide. */
export type GothicShape =
  | { readonly t: "poly"; readonly pts: readonly Point[] }
  | { readonly t: "line"; readonly pts: readonly Point[]; readonly w: number };

/** One slice of a piece: its colour, its shapes, and whether it burns (a flame, never shaded or tinted). */
export interface GothicSlice {
  readonly c: number;
  readonly shapes: readonly GothicShape[];
  readonly light?: boolean;
}

/** The decor kinds from before the gothic set, each drawn by its own code in `decor-art.ts`. */
export type OlderKind =
  | "brazier"
  | "crates"
  | "tree"
  | "fern"
  | "cinders"
  | "reed"
  | "rock"
  | "dead-tree"
  | "bones"
  | "cairn"
  | "banner"
  | "snowdrift";

/** A kind of the gothic set (#4252, #4297). */
export type GothicKind = Exclude<DecorKind, OlderKind>;

/** A piece of the set: on the floor or hung on a wall, and how its slices are built. */
export interface GothicPiece {
  readonly mount: "ground" | "wall";
  /** `variant` is the prop's: most pieces leave it to the seed, a fallen body takes a pose by it. */
  readonly build: (r: () => number, variant: number) => readonly GothicSlice[];
}

const poly = (pts: readonly Point[]): GothicShape => ({ t: "poly", pts });
const blob = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  n = 12,
  jit = 0,
  r = gothicRandom(7),
): GothicShape =>
  poly(
    Array.from({ length: n }, (_, i): Point => {
      const a = (i / n) * Math.PI * 2;
      const j = 1 + (r() - 0.5) * jit;
      return [cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j];
    }),
  );
const rect = (x: number, y: number, w: number, h: number): GothicShape =>
  poly([
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ]);
const line = (pts: readonly Point[], w: number): GothicShape => ({ t: "line", pts, w });
const slice = (c: number, ...shapes: GothicShape[]): GothicSlice => ({ c, shapes });
const lightSlice = (c: number, ...shapes: GothicShape[]): GothicSlice => ({
  c,
  shapes,
  light: true,
});

/** A jagged crack from a to b. */
function crack(a: Point, b: Point, r: () => number, n = 6, amp = 3): Point[] {
  const pts: Point[] = [a];
  for (let i = 1; i < n; i++) {
    const t = i / n;
    pts.push([
      a[0] + (b[0] - a[0]) * t + (r() - 0.5) * amp * 2,
      a[1] + (b[1] - a[1]) * t + (r() - 0.5) * amp * 2,
    ]);
  }
  pts.push(b);
  return pts;
}

const BONE = 0x8d8878;
const MOSS = 0x4a5638;
const EARTH = 0x4a3a2a;
const IRON = 0x4c4f55;
const CLOTH = 0x5a2a2e;
const EMBER = 0xff9040;
/** A fallen soldier's tunic by variant (#4553): faded, never a team's blue or red. */
const FALLEN_TUNICS = [0x6b5f52, 0x4f5358, 0x5a4d42, 0x6b5f52] as const;
const FALLEN_HOOD = 0x4a4038;

/** Each piece of the set, by its decor kind. */
export const GOTHIC_PIECES: Readonly<Record<GothicKind, GothicPiece>> = {
  // A split in the flagstone with a raised, chipped lip.
  "floor-crack": {
    mount: "ground",
    build: (r) => {
      const p = crack([-15, -4], [15, 5], r, 7, 3);
      const q = crack([-2, 0], [6, 12], r, 4, 2);
      return [
        slice(0x0d0f14, line(p, 3.2), line(q, 2.4)),
        slice(
          0x3d4452,
          line(
            p.map(([x, y]): Point => [x - 0.6, y - 1]),
            1.2,
          ),
        ),
      ];
    },
  },
  // A damp cushion of moss on a joint.
  "moss-patch": {
    mount: "ground",
    build: (r) => [
      slice(0x2d3a24, blob(0, 0, 14, 9, 14, 0.5, r), blob(-8, 3, 5, 4, 8, 0.4, r)),
      slice(MOSS, blob(-1, -1, 10, 6, 12, 0.5, r)),
      slice(0x66784c, blob(-2, -2, 5, 3, 8, 0.4, r)),
    ],
  },
  // Three long bones and a rib, lying where they fell.
  "bone-scatter": {
    mount: "ground",
    build: (r) => {
      const bone = (x: number, y: number, a: number, l: number): GothicShape[] => {
        const dx = Math.cos(a) * l;
        const dy = Math.sin(a) * l;
        return [
          line(
            [
              [x, y],
              [x + dx, y + dy],
            ],
            2.6,
          ),
          blob(x, y, 2.2, 2.2, 6),
          blob(x + dx, y + dy, 2.2, 2.2, 6),
        ];
      };
      const a0 = r() * 3;
      return [
        slice(
          0x4f4c42,
          ...bone(-9, -4, a0, 15),
          ...bone(-5, 5, a0 + 1.4, 11),
          ...bone(3, -2, a0 + 2.6, 13),
        ),
        slice(
          BONE,
          ...bone(-9, -5, a0, 15),
          ...bone(-5, 4, a0 + 1.4, 11),
          ...bone(3, -3, a0 + 2.6, 13),
        ),
      ];
    },
  },
  // A lone skull, jaw slack, one socket in shadow.
  skull: {
    mount: "ground",
    build: () => [
      slice(0x4f4c42, blob(0, 1, 6, 5.5, 10)),
      slice(0x78746a, blob(0, 0, 5.6, 5, 10), rect(-2.6, 3, 5.2, 3)),
      slice(BONE, blob(0, -1, 5, 4.4, 10)),
      slice(0xa39e8d, blob(-1.2, -2, 2.6, 1.8, 8)),
      {
        c: 0x15151a,
        shapes: [blob(-2, -0.5, 1.3, 1.5, 6), blob(2, -0.5, 1.3, 1.5, 6)],
        flat: true,
      },
    ],
  },
  // A low heap of broken stone, five chunks.
  "rubble-heap": {
    mount: "ground",
    build: (r) => {
      const chunks = (dy: number, k: number): GothicShape[] =>
        Array.from({ length: 5 }, (_, i) => {
          const a = (i / 5) * 6.28 + r();
          const d = 5 + r() * 4;
          return blob(
            Math.cos(a) * d,
            Math.sin(a) * d * 0.7 + dy,
            4.2 * k,
            3.4 * k,
            5 + Math.floor(r() * 2),
            0.5,
            r,
          );
        });
      return [
        slice(0x323846, ...chunks(0, 1.1)),
        slice(0x4a5262, ...chunks(-1, 0.9)),
        slice(0x6a7284, blob(0, -3, 4, 3, 6, 0.4, r)),
      ];
    },
  },
  // A cut block and a half block, mortar still on one face.
  "fallen-masonry": {
    mount: "ground",
    build: () => [
      slice(0x2f3541, rect(-13, -6, 17, 11), rect(2, 2, 11, 8)),
      slice(0x434b5b, rect(-13, -8, 17, 11), rect(2, 0, 11, 8)),
      slice(0x59627a, rect(-12, -9, 15, 4), rect(3, -1, 9, 3)),
      slice(0x6c7690, rect(-12, -9, 15, 1.4)),
    ],
  },
  // A tilted slab with a cross cut into it.
  "grave-slab": {
    mount: "ground",
    build: () => [
      slice(
        0x2c313d,
        poly([
          [-9, -14],
          [9, -14],
          [11, 12],
          [-11, 12],
        ]),
      ),
      slice(
        0x40475a,
        poly([
          [-9, -15],
          [9, -15],
          [10, 10],
          [-10, 10],
        ]),
      ),
      slice(
        0x566078,
        poly([
          [-9, -16],
          [9, -16],
          [9, 8],
          [-9, 8],
        ]),
      ),
      { c: 0x262b36, flat: true, shapes: [rect(-1, -12, 2, 15), rect(-5, -8, 10, 2)] },
    ],
  },
  // A ring cut into the floor with four marks; dull, not lit.
  "rune-circle": {
    mount: "ground",
    build: () => {
      const ring = (rx: number, ry: number, w: number): GothicShape => {
        const pts = Array.from({ length: 25 }, (_, i): Point => [
          Math.cos((i / 24) * 6.283) * rx,
          Math.sin((i / 24) * 6.283) * ry,
        ]);
        return line(pts, w);
      };
      const ticks = [0, 1, 2, 3].map((i) => {
        const a = (i / 4) * 6.283 + 0.6;
        return line(
          [
            [Math.cos(a) * 7, Math.sin(a) * 5.4],
            [Math.cos(a) * 12, Math.sin(a) * 9],
          ],
          1.6,
        );
      });
      return [
        slice(0x1b1e27, ring(15, 11, 2.8), ring(9, 6.6, 1.6), ...ticks),
        slice(0x454c60, ring(15, 11, 1), ...ticks.map((t) => ({ ...t, w: 0.8 }))),
      ];
    },
  },
  // Standing water, grey and dull; never the water blue of a zone.
  puddle: {
    mount: "ground",
    build: (r) => [
      slice(0x171a20, blob(0, 0, 14, 8, 14, 0.4, r)),
      slice(0x2b3238, blob(0, 0, 12.5, 6.8, 14, 0.4, r)),
      {
        c: 0x454d52,
        flat: true,
        shapes: [
          line(
            [
              [-6, -2],
              [-1, -3],
            ],
            1,
          ),
          line(
            [
              [2, 1],
              [7, 0],
            ],
            1,
          ),
        ],
      },
    ],
  },
  // A knot of roots breaking the flagstone.
  roots: {
    mount: "ground",
    build: (r) => {
      const arm = (a: number, l: number): Point[] => {
        const pts: Point[] = [[0, 0]];
        for (let i = 1; i <= 4; i++)
          pts.push([
            (Math.cos(a + (r() - 0.5) * 0.7) * (l * i)) / 4,
            (Math.sin(a + (r() - 0.5) * 0.7) * (l * i)) / 4,
          ]);
        return pts;
      };
      const arms = [arm(0.2, 15), arm(2.3, 13), arm(4.2, 12), arm(5.4, 10)];
      return [
        slice(0x2c2218, ...arms.map((p) => line(p, 4.4))),
        slice(EARTH, ...arms.map((p) => line(p, 3))),
        slice(
          0x6a5238,
          ...arms.map((p) =>
            line(
              p.map(([x, y]): Point => [x - 0.5, y - 0.9]),
              1,
            ),
          ),
        ),
      ];
    },
  },
  // A soft drift of ash and dead leaves against the wind.
  "ash-drift": {
    mount: "ground",
    build: (r) => [
      slice(0x3a3835, blob(0, 0, 15, 7, 12, 0.5, r)),
      slice(0x57534c, blob(-1, -1, 11, 4.6, 12, 0.5, r)),
      slice(
        0x6f6a5f,
        ...Array.from({ length: 4 }, () => blob((r() - 0.5) * 18, (r() - 0.5) * 6, 1.8, 1.2, 5)),
      ),
    ],
  },
  // A blade snapped at the middle, hilt a hand away.
  "broken-sword": {
    mount: "ground",
    build: () => [
      slice(
        0x262a30,
        line(
          [
            [-14, 3],
            [-2, -1],
          ],
          3.4,
        ),
        line(
          [
            [4, -1],
            [12, -4],
          ],
          3.2,
        ),
        line(
          [
            [2, -5],
            [6, 3],
          ],
          2.6,
        ),
      ),
      slice(
        0x767c88,
        line(
          [
            [-14, 2.4],
            [-2, -1.6],
          ],
          2,
        ),
        line(
          [
            [4, -1.6],
            [12, -4.6],
          ],
          1.8,
        ),
      ),
      slice(
        0x9aa0aa,
        line(
          [
            [-14, 1.8],
            [-2, -2],
          ],
          0.8,
        ),
      ),
      slice(
        0x6a5830,
        line(
          [
            [2, -5],
            [6, 3],
          ],
          1.6,
        ),
      ),
    ],
  },
  // A heap of iron chain and one open shackle.
  "chain-pile": {
    mount: "ground",
    build: (r) => {
      const links = Array.from({ length: 8 }, (_, i) => {
        const a = i * 0.9;
        return blob(Math.cos(a) * (3 + i), Math.sin(a) * (2.5 + i * 0.5), 3, 2, 7, 0.2, r);
      });
      return [
        slice(0x1b1d21, ...links),
        slice(
          IRON,
          ...links.map((l) => ({
            ...l,
            pts: l.pts.map(([x, y]): Point => [x * 0.88, y * 0.88 - 1]),
          })),
        ),
        slice(0x757b85, blob(-1, -3, 2.4, 1.4, 6)),
      ];
    },
  },
  // A cracked clay urn on its side, spilling ash.
  "broken-urn": {
    mount: "ground",
    build: () => [
      slice(0x3a2a1f, blob(0, 1, 8, 6, 10), blob(9, 3, 5, 3.4, 8)),
      slice(0x5c4330, blob(0, -1, 7.4, 5.4, 10), rect(4, -3, 8, 6)),
      slice(0x7a5a40, blob(-1, -2.4, 4.6, 3, 8)),
      { c: 0x1a1613, flat: true, shapes: [blob(-6, -1, 2.6, 3, 7)] },
    ],
  },

  // A hanging banner, hem torn to three tongues, a crest in dull gold.
  "banner-torn": {
    mount: "wall",
    build: () => [
      slice(
        0x2e1519,
        poly([
          [-7, 0],
          [7, 0],
          [7, 24],
          [3, 20],
          [0, 26],
          [-3, 20],
          [-7, 24],
        ]),
      ),
      slice(
        CLOTH,
        poly([
          [-6, 1],
          [6, 1],
          [6, 22],
          [3, 19],
          [0, 24],
          [-3, 19],
          [-6, 22],
        ]),
      ),
      slice(
        0x6e3a3e,
        poly([
          [-5, 2],
          [-1, 2],
          [-1, 18],
          [-5, 20],
        ]),
      ),
      {
        c: 0x6a5830,
        flat: true,
        shapes: [
          poly([
            [0, 7],
            [3, 11],
            [0, 15],
            [-3, 11],
          ]),
        ],
      },
      slice(0x3a3a40, rect(-9, -1, 18, 2.4)),
    ],
  },
  // An iron bracket holding a dead torch.
  "torch-bracket-unlit": {
    mount: "wall",
    build: () => [
      slice(0x1b1d21, rect(-2, 6, 4, 10), rect(-4, 14, 8, 3)),
      slice(IRON, rect(-1.6, 6, 3.2, 9), rect(-3.6, 13, 7.2, 2.2)),
      slice(0x3a2a1c, rect(-2.4, -2, 4.8, 10)),
      slice(0x1d1a18, blob(0, -3, 3.6, 2.4, 7)),
    ],
  },
  // The same bracket with a flame: a fire light, `#ffb060`, radius 150.
  "torch-bracket-lit": {
    mount: "wall",
    build: () => [
      slice(0x1b1d21, rect(-2, 6, 4, 10), rect(-4, 14, 8, 3)),
      slice(IRON, rect(-1.6, 6, 3.2, 9), rect(-3.6, 13, 7.2, 2.2)),
      slice(0x3a2a1c, rect(-2.4, -2, 4.8, 10)),
      lightSlice(
        0xb0481a,
        poly([
          [-4, -2],
          [4, -2],
          [2.6, -9],
          [0, -14],
          [-2.6, -9],
        ]),
      ),
      lightSlice(
        EMBER,
        poly([
          [-2.6, -2],
          [2.6, -2],
          [1.4, -8],
          [0, -11],
          [-1.4, -8],
        ]),
      ),
      lightSlice(
        0xffd890,
        poly([
          [-1.2, -2],
          [1.2, -2],
          [0, -7],
        ]),
      ),
    ],
  },
  // Ivy climbing from the foot, in leaf runs.
  "creeping-vines": {
    mount: "wall",
    build: (r) => {
      const stem = crack([2, 26], [-3, 0], r, 6, 3);
      const leaves = (dx: number): GothicShape[] =>
        stem
          .slice(1)
          .flatMap(([x, y]) => [
            blob(x + dx, y, 2.6, 1.8, 6, 0.3, r),
            blob(x - dx, y + 2, 2.2, 1.6, 6, 0.3, r),
          ]);
      return [
        slice(0x1d2616, line(stem, 3)),
        slice(0x33432a, ...leaves(3)),
        slice(0x4f6a3c, ...leaves(2.4).filter((_, i) => i % 2 === 0)),
      ];
    },
  },
  // A chain from a ring, ending in an empty cuff.
  "hanging-chain": {
    mount: "wall",
    build: () => {
      const links = Array.from({ length: 7 }, (_, i) => blob(0, 3 + i * 3.6, 1.7, 2.2, 6));
      return [
        slice(0x1b1d21, blob(0, 0, 3.4, 3.4, 8), ...links, blob(0, 29, 4.4, 3.6, 8)),
        slice(
          IRON,
          blob(0, -0.6, 2.6, 2.6, 8),
          ...links.map((l) => ({ ...l, pts: l.pts.map(([x, y]): Point => [x * 0.7, y - 0.4]) })),
        ),
        slice(0x757b85, blob(-0.6, -1.4, 1.2, 1.2, 5)),
      ];
    },
  },
  // A long fracture with a flaked edge.
  "wall-crack": {
    mount: "wall",
    build: (r) => {
      const p = crack([-2, -2], [3, 30], r, 8, 3);
      return [
        slice(0x0d0f14, line(p, 3.4)),
        slice(
          0x4a5262,
          line(
            p.map(([x, y]): Point => [x - 1, y]),
            1,
          ),
        ),
      ];
    },
  },
  // A barred vent, five bars, dark behind. Never a door.
  "iron-grating": {
    mount: "wall",
    build: () => [
      slice(0x07080b, rect(-9, 2, 18, 14)),
      slice(
        0x1f2126,
        rect(-10, 1, 20, 2.4),
        rect(-10, 15, 20, 2.4),
        rect(-10, 1, 2.4, 16),
        rect(8, 1, 2.4, 16),
      ),
      slice(IRON, ...[-5, -2.5, 0, 2.5, 5].map((x) => rect(x - 0.6, 3, 1.4, 12))),
      slice(0x6b717c, rect(-10, 0.4, 20, 1.2)),
    ],
  },
  // A niche with three candles; a small fire light, radius 90.
  "torch-candle-niche": {
    mount: "wall",
    build: () => [
      slice(0x07080b, rect(-8, 0, 16, 18)),
      slice(0x2a2e38, rect(-9, -1, 18, 2), rect(-9, 17, 18, 2)),
      slice(0xa39a82, rect(-6, 10, 3, 6), rect(-1.4, 7, 3, 9), rect(3.4, 11, 3, 5)),
      lightSlice(
        0xffb060,
        poly([
          [-5.4, 10],
          [-3.6, 10],
          [-4.5, 6],
        ]),
        poly([
          [-0.8, 7],
          [0.8, 7],
          [0, 2],
        ]),
        poly([
          [4, 11],
          [5.6, 11],
          [4.8, 7],
        ]),
      ),
    ],
  },
  // A shallow relief panel: a hooded figure with bowed head.
  "carved-relief": {
    mount: "wall",
    build: () => [
      slice(0x262b36, rect(-11, 0, 22, 28)),
      slice(0x3c4354, rect(-10, 1, 20, 26)),
      slice(
        0x4c5468,
        poly([
          [-4, 26],
          [4, 26],
          [5, 12],
          [2, 6],
          [-2, 6],
          [-5, 12],
        ]),
      ),
      slice(0x5d6680, blob(0, 8, 3.4, 3.4, 8)),
    ],
  },
  // A web in a corner, thin and pale.
  cobweb: {
    mount: "wall",
    build: () => {
      const spokes = (
        [
          [16, 0],
          [12, 10],
          [6, 15],
          [0, 17],
        ] as const
      ).map(([x, y]) =>
        line(
          [
            [0, 0],
            [x, y],
          ],
          0.7,
        ),
      );
      const arcs = [6, 11, 16].map((r) =>
        line(
          [
            [r, 0],
            [r * 0.8, r * 0.55],
            [r * 0.42, r * 0.9],
            [0, r],
          ],
          0.6,
        ),
      );
      return [
        { c: 0x8a8d94, flat: true, shapes: [...spokes, ...arcs] },
        slice(0xa5a8af, blob(7, 6, 1.1, 1.1, 5)),
      ];
    },
  },
  // A damp run of moss down a joint, thickest at the foot.
  "moss-run": {
    mount: "wall",
    build: (r) => [
      slice(
        0x25301d,
        poly([
          [-3, 0],
          [3, 0],
          [5, 12],
          [10, 26],
          [-9, 26],
          [-4, 12],
        ]),
      ),
      slice(
        MOSS,
        ...Array.from({ length: 6 }, (_, i) =>
          blob((r() - 0.5) * 8, 4 + i * 4, 3 + i * 0.5, 2.4, 7, 0.4, r),
        ),
      ),
      slice(0x66784c, blob(-1, 20, 3, 1.8, 6)),
    ],
  },
  // A dented iron shield nailed up, boss and rim.
  "shield-plaque": {
    mount: "wall",
    build: () => [
      slice(
        0x1b1d21,
        poly([
          [-9, 0],
          [9, 0],
          [9, 12],
          [0, 24],
          [-9, 12],
        ]),
      ),
      slice(
        IRON,
        poly([
          [-8, 1],
          [8, 1],
          [8, 11.4],
          [0, 22],
          [-8, 11.4],
        ]),
      ),
      slice(
        0x3a3d44,
        poly([
          [-5.4, 3],
          [5.4, 3],
          [5.4, 10.6],
          [0, 17.4],
          [-5.4, 10.6],
        ]),
      ),
      slice(0x767c88, blob(0, 9, 2.6, 2.6, 8)),
    ],
  },
  // A soldier fallen long ago (#4553, the canyon chamber study §3): flat,
  // a faded tunic in no team's colour, no blood. Lying (variant 0, and 1
  // mirrored), curled (2), or with his sword beside him (3).
  "fallen-body": {
    mount: "ground",
    build: (_r, variant) => {
      const curled = variant === 2;
      const tunic = FALLEN_TUNICS[variant] ?? FALLEN_TUNICS[0];
      const limbs = curled
        ? [
            line(
              [
                [6, 1],
                [11, 4],
                [4, 6],
              ],
              3,
            ),
            line(
              [
                [-4, 3],
                [2, 5],
              ],
              2.4,
            ),
          ]
        : [
            line(
              [
                [6, -2],
                [19, -3],
              ],
              3,
            ),
            line(
              [
                [6, 2],
                [18, 4],
              ],
              3,
            ),
            line(
              [
                [-8, 3],
                [0, 6],
              ],
              2.4,
            ),
          ];
      return [
        slice(tunic, curled ? blob(0, 0, 9, 5, 10) : rect(-12, -4, 18, 8), ...limbs),
        slice(FALLEN_HOOD, curled ? blob(-10, -2, 4, 3.4, 8) : blob(-15, 0, 4, 3.6, 8)),
        ...(variant === 3
          ? [
              slice(
                IRON,
                line(
                  [
                    [-10, 9],
                    [14, 9],
                  ],
                  1.6,
                ),
                line(
                  [
                    [-8, 6.5],
                    [-8, 11.5],
                  ],
                  1.8,
                ),
              ),
            ]
          : []),
      ];
    },
  },
};

/** Whether `kind` is one of the gothic set (#4297). */
export function gothicKind(kind: DecorKind): kind is GothicKind {
  return kind in GOTHIC_PIECES;
}
