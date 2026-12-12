/**
 * The made things that stand about a map (#4933): crates, a tree and a
 * puddle, Jungle Ruins' three commonest props after the plants, drawn as
 * env2 components so the first production map is one art, not env2 ground
 * under legacy props.
 *
 * Each follows visual-style.md §3: the top is the lightest plane, the
 * faces toward the viewer darker and lit or shaded by which way they look,
 * a contact shadow under the foot and the sun's throw on the ground, an
 * ink outline round the silhouette. Everything is drawn into the floor
 * plane, under the figures (ADR-0061): a crown never hides a fight.
 */

import { fill, put, stroke, type Placed } from "../../vector/display-list.js";
import {
  between,
  blobPath,
  blobPoints,
  ellipsePath,
  path,
  polygonPath,
  polylinePath,
  smoothPath,
  translatePath,
  type Point,
  type Random,
} from "../../vector/path.js";
import { crack } from "./details.js";
import {
  defineComponent,
  swaying,
  UPRIGHT,
  type Built,
  type Component,
  type Motion,
} from "./component.js";
import type { AscentAct, Biome } from "@vibewars/game-maps/schema";
import { MATERIALS, SHARED } from "../materials/library.js";
import { BIOME_DEFINITIONS } from "../materials/biomes.js";
import type { Material } from "../materials/material.js";
import { darker, lighter, mixTone } from "../materials/tones.js";
import {
  awayFromLight,
  contactShadowOffset,
  facedTone,
  facing,
  type EnvLight,
} from "../lighting/light.js";

/** Where decor stands: the map's biome, and the Ascent act laid over it (#5175). */
export interface DecorSite {
  readonly biome: Biome;
  readonly ascentAct: AscentAct | null;
}

/** The crates' and the trunk's wood: the jungle's timber. */
const TIMBER = MATERIALS["log-timber"];
/** Frozen Crossing's snow, its split granite and its fallen deck stone (#5037). */
const SNOW = MATERIALS["packed-snow"];
const GRANITE = MATERIALS["frost-granite"];
const MASONRY = MATERIALS["frosted-deck-stone"];
/** The wilds' stone, what a mossy rock or a cairn is piled of (#5051). */
const WILD_STONE = MATERIALS["mossy-wall-stone"];
/** The heavenly act's pale wall stone, a heavenly rock's or cairn's (#5175). */
const HEAVENLY_STONE = MATERIALS["heavenly-wall"];
const BASALT = MATERIALS["basalt-wall"];
const CRUST = MATERIALS["lava-crust"];
const ASH = MATERIALS.ash;
const INK_WIDTH = 1.4;
const INK_ALPHA = 0.85;

/** Legacy's sizes (decor-art.ts), so the map's scales place the same footprint. */
const CRATE_SIZE = 22;
const CRATE_HEIGHT = 15;
const TRUNK_HEIGHT = 48;
const TRUNK_HALF = 4;
const CROWN_RADIUS = 36;
const PUDDLE_RX = 16;
const PUDDLE_RY = 9;
const SNOWDRIFT_RADIUS = 50;
const ROCK_RADIUS = 30;
/** Half a cairn's width at scale one, legacy's (decor-art.ts). */
const CAIRN_RADIUS = 22;
const RUBBLE_RADIUS = 14;
/** Half the length of a cinder drift at scale 1: legacy's footprint, so the 26 of Ember Pits land where they did. */
const CINDER_RADIUS = 60;
/** Half the length of a floor crack's main fissure at scale 1. */
const CRACK_REACH = 18;
/** The long side of a fallen masonry block at scale 1. */
const MASONRY_BLOCK = 17;

/** A tree's crown sways slow and little, from the near camera in (#4931). */
const CROWN_SWAY: Motion = { kind: "sway", amplitude: 0.02, periodS: 5.5, movesFrom: "detail" };

const ORIGIN: Point = { x: 0, y: 0 };

/** The sun's throw of a thing `height` tall. */
const sunThrow = (light: EnvLight, height: number): { dx: number; dy: number } =>
  awayFromLight(light, height * light.shadowPerHeight);

/** A contact shadow under a foot of `rx` by `ry` at `at`, offset for a thing `height` tall. */
function contactShadow(
  out: Placed[],
  at: Point,
  rx: number,
  ry: number,
  height: number,
  light: EnvLight,
): void {
  const { dx, dy } = contactShadowOffset(light, height);
  put(out, fill(ellipsePath(at.x + dx, at.y + dy, rx, ry), SHARED.shadow, 0.35));
}

/** `p` lifted `h` up the screen: height in this view is straight up. */
const up = (p: Point, h: number): Point => ({ x: p.x, y: p.y - h });

/** `p` turned by `a` radians about the origin. */
const turn = (x: number, y: number, a: number): Point => ({
  x: x * Math.cos(a) - y * Math.sin(a),
  y: x * Math.sin(a) + y * Math.cos(a),
});

// Crates.

/**
 * A box `size` square and `height` tall standing on `foot`, its footprint
 * turned by `a`: the sun's throw and a contact shadow first, then each side
 * the camera sees (the ones facing south), lit or shaded by which way it
 * looks, with two darker bands; then the lid, the lightest plane, its
 * planks and lit north-west edge, and the ink round what shows.
 */
function box(
  out: Placed[],
  foot: Point,
  size: number,
  height: number,
  a: number,
  light: EnvLight,
): void {
  const half = size / 2;
  const corners = [
    turn(-half, -half, a),
    turn(half, -half, a),
    turn(half, half, a),
    turn(-half, half, a),
  ].map((c) => ({ x: foot.x + c.x, y: foot.y + c.y }));
  const throwBy = sunThrow(light, height);
  put(out, fill(translatePath(polygonPath(corners), throwBy.dx, throwBy.dy), SHARED.shadow, 0.3));
  contactShadow(out, foot, half * 1.25, half * 0.7, height, light);
  const lid = corners.map((c) => up(c, height));
  corners.forEach((p, i) => {
    const q = corners[(i + 1) % corners.length] ?? p;
    // The side's outward normal, the box turning clockwise on screen.
    const nx = q.y - p.y;
    const ny = p.x - q.x;
    if (ny <= 0) {
      return;
    }
    const tone = facedTone(TIMBER.base, TIMBER, facing(light, nx, ny));
    const face = polygonPath([p, q, up(q, height), up(p, height)]);
    put(out, fill(face, tone));
    for (const band of [0.18, 0.66]) {
      const [low, high] = [band * height, (band + 0.14) * height];
      put(
        out,
        fill(polygonPath([up(p, high), up(q, high), up(q, low), up(p, low)]), TIMBER.seam, 0.45),
        "detail",
      );
    }
    put(out, stroke(polygonPath([p, q, up(q, height), up(p, height)]), SHARED.ink, 1, 0.5));
  });
  put(out, fill(polygonPath(lid), lighter(TIMBER.base, 0.14)));
  const [n, e, s, w] = lid;
  if (n !== undefined && e !== undefined && s !== undefined && w !== undefined) {
    for (const share of [1 / 3, 2 / 3]) {
      const from = { x: n.x + (e.x - n.x) * share, y: n.y + (e.y - n.y) * share };
      const to = { x: w.x + (s.x - w.x) * share, y: w.y + (s.y - w.y) * share };
      put(
        out,
        stroke(path().move(from.x, from.y).line(to.x, to.y).done(), TIMBER.seam, 0.9, 0.7),
        "detail",
      );
    }
    // The lid's edges that face the light carry the lip.
    lid.forEach((p, i) => {
      const q = lid[(i + 1) % lid.length] ?? p;
      if (facing(light, q.y - p.y, p.x - q.x) > 0.3) {
        put(
          out,
          stroke(path().move(p.x, p.y).line(q.x, q.y).done(), TIMBER.highlight, 1.1, 0.8),
          "detail",
        );
      }
    });
  }
  put(out, stroke(polygonPath(lid), SHARED.ink, INK_WIDTH, INK_ALPHA));
}

/** A barrel of radius `r` and `tall` standing on `foot`: three staves across the light, two hoops, a lit lid. */
function barrel(out: Placed[], foot: Point, r: number, tall: number, light: EnvLight): void {
  const throwBy = sunThrow(light, tall);
  put(
    out,
    fill(
      translatePath(ellipsePath(foot.x, foot.y, r, r * 0.5), throwBy.dx, throwBy.dy),
      SHARED.shadow,
      0.3,
    ),
  );
  contactShadow(out, foot, r * 1.2, r * 0.6, tall, light);
  const staves = [
    [-1, -1 / 3, -0.9],
    [-1 / 3, 1 / 3, 0],
    [1 / 3, 1, 0.9],
  ] as const;
  for (const [from, to, nx] of staves) {
    const tone = facedTone(TIMBER.base, TIMBER, facing(light, nx, 0.45));
    const [x0, x1] = [foot.x + from * r, foot.x + to * r];
    put(
      out,
      fill(
        polygonPath([
          { x: x0, y: foot.y },
          { x: x1, y: foot.y },
          { x: x1, y: foot.y - tall },
          { x: x0, y: foot.y - tall },
        ]),
        tone,
      ),
    );
  }
  put(out, fill(ellipsePath(foot.x, foot.y, r, r * 0.5), darker(TIMBER.base, 0.2)));
  for (const share of [0.28, 0.74]) {
    const y = foot.y - tall * share;
    put(out, stroke(ellipsePath(foot.x, y, r, r * 0.5), TIMBER.seam, 1.2), "detail");
  }
  const top = foot.y - tall;
  put(out, fill(ellipsePath(foot.x, top, r, r * 0.5), lighter(TIMBER.base, 0.14)));
  put(out, stroke(ellipsePath(foot.x, top, r, r * 0.5), SHARED.ink, INK_WIDTH, INK_ALPHA));
  const silhouette = path()
    .move(foot.x - r, top)
    .line(foot.x - r, foot.y)
    .move(foot.x + r, top)
    .line(foot.x + r, foot.y)
    .done();
  put(out, stroke(silhouette, SHARED.ink, INK_WIDTH, INK_ALPHA));
  put(out, stroke(ellipsePath(foot.x, foot.y, r, r * 0.5), SHARED.ink, 1, 0.5));
}

/**
 * Crates, as the map's variant asks: one; two side by side; a stack, three
 * on the ground and one on top; or one beside a barrel. The footprint turns
 * a little by seed, never so far that a lid loses its north-west lip.
 */
export function crates(out: Placed[], variant: string, random: Random, light: EnvLight): void {
  const a = (between(random, -28, 28) * Math.PI) / 180;
  const size = CRATE_SIZE;
  const height = CRATE_HEIGHT;
  const beside = turn(size * 1.05, 0, a);
  if (variant === "one") {
    box(out, ORIGIN, size, height, a, light);
    return;
  }
  if (variant === "pair") {
    box(out, ORIGIN, size, height, a, light);
    box(out, beside, size, height, a + 0.2, light);
    return;
  }
  if (variant === "stack") {
    const back = turn(size * 0.5, -size * 0.9, a);
    box(out, back, size, height, a, light);
    box(out, ORIGIN, size, height, a, light);
    box(out, beside, size, height, a + 0.14, light);
    box(out, up(ORIGIN, height), size, height, a + 0.35, light);
    return;
  }
  const keg = turn(-size * 0.95, size * 0.2, a);
  barrel(out, keg, size * 0.42, height * 1.2, light);
  box(out, ORIGIN, size, height, a, light);
}

// A tree.

/**
 * A round crown: four lobes of foliage over a dark base, the lobes toward
 * the light in the lit leaf tone, a paler cap on top, leaf ticks at the
 * fine level. Each lobe is inked before it is filled, so the outlines left
 * showing part the lobes and the last one closes the silhouette.
 */
function roundCrown(
  out: Placed[],
  centre: Point,
  r: number,
  spread: number,
  random: Random,
  light: EnvLight,
): void {
  const lobes = [
    { dx: 0.25, dy: 0.2, rx: 1, ry: 0.8 },
    { dx: spread, dy: 0, rx: 0.7, ry: 0.6 },
    { dx: -spread, dy: 0.1, rx: 0.7, ry: 0.6 },
    { dx: -0.25, dy: -0.3, rx: 0.75, ry: 0.6 },
  ];
  put(
    out,
    fill(
      blobPath({ x: centre.x, y: centre.y + r * 0.15 }, r * 1.15, r * 0.95, random, 9, 0.12),
      darker(SHARED.plantDark, 0.25),
    ),
  );
  for (const lobe of lobes) {
    const at = { x: centre.x + lobe.dx * r, y: centre.y + lobe.dy * r };
    const lit = facing(light, lobe.dx, lobe.dy) > 0.2;
    const body = blobPath(at, lobe.rx * r, lobe.ry * r, random, 8, 0.14);
    put(out, stroke(body, SHARED.ink, INK_WIDTH, INK_ALPHA));
    put(out, fill(body, lit ? SHARED.plant : SHARED.plantDark));
  }
  const cap = {
    x: centre.x + light.toLight.x * r * 0.35,
    y: centre.y + light.toLight.y * r * 0.35 - r * 0.1,
  };
  put(out, fill(blobPath(cap, r * 0.45, r * 0.3, random, 7, 0.2), SHARED.plantLit, 0.9), "detail");
  for (let i = 0; i < 9; i += 1) {
    const angle = random() * Math.PI * 2;
    const d = r * between(random, 0.2, 0.85);
    const p = { x: centre.x + Math.cos(angle) * d, y: centre.y + Math.sin(angle) * d * 0.8 };
    const tick = path()
      .move(p.x, p.y)
      .line(p.x + Math.cos(angle + 1.2) * 3, p.y + Math.sin(angle + 1.2) * 3)
      .done();
    put(out, stroke(tick, SHARED.plantDark, 0.8, 0.9), "fine");
  }
}

/** A pine's crown: three tiers rising, each lit on the half that faces the light, inked. */
function pineCrown(out: Placed[], centre: Point, r: number, light: EnvLight): void {
  const westLit = facing(light, -1, 0) >= 0;
  for (let tier = 0; tier < 3; tier += 1) {
    const base = centre.y + r * 0.6 - tier * r * 0.55;
    const half = r * (1 - tier * 0.25);
    const tip = { x: centre.x, y: base - r * 0.9 };
    const west = { x: centre.x - half, y: base };
    const foot = { x: centre.x, y: base + r * 0.12 };
    const east = { x: centre.x + half, y: base };
    const tone = mixTone(SHARED.plantDark, SHARED.plant, tier / 2);
    put(out, stroke(polygonPath([tip, west, foot, east]), SHARED.ink, INK_WIDTH, INK_ALPHA));
    put(
      out,
      fill(polygonPath([tip, west, foot]), westLit ? lighter(tone, 0.12) : darker(tone, 0.2)),
    );
    put(
      out,
      fill(polygonPath([tip, foot, east]), westLit ? darker(tone, 0.2) : lighter(tone, 0.12)),
    );
  }
}

/**
 * A tree: its shadows and trunk on the floor, its crown over them as the
 * part that sways. The trunk is a round bole, the half toward the light
 * lit and the other in shade, flaring into three roots at the foot.
 */
export function tree(built: Built, variant: string, random: Random, light: EnvLight): void {
  const out = built.floor;
  const r = CROWN_RADIUS * (variant === "small" ? 0.85 : 1);
  const h = TRUNK_HEIGHT;
  const crownAt = { x: 0, y: -h - r * 0.4 };
  const standing = h + r * 0.4;
  // The crown's throw lands where the crown is, moved by the sun; the trunk's under it.
  const throwBy = sunThrow(light, standing);
  const crownFoot = { x: crownAt.x, y: crownAt.y + standing };
  const shade =
    variant === "pine"
      ? polygonPath([
          { x: crownFoot.x, y: crownFoot.y - r * 1.5 },
          { x: crownFoot.x - r * 0.9, y: crownFoot.y + r * 0.3 },
          { x: crownFoot.x + r * 0.9, y: crownFoot.y + r * 0.3 },
        ])
      : blobPath(crownFoot, r * 1.1, r * 0.85, random, 8, 0.2);
  put(out, fill(translatePath(shade, throwBy.dx, throwBy.dy), SHARED.shadow, 0.3));
  put(out, fill(translatePath(shade, throwBy.dx / 2, throwBy.dy / 2), SHARED.shadow, 0.2));
  contactShadow(out, ORIGIN, TRUNK_HALF * 3, TRUNK_HALF * 1.6, TRUNK_HALF * 2, light);
  const westTone = facedTone(TIMBER.base, TIMBER, facing(light, -1, 0.2));
  const eastTone = facedTone(TIMBER.base, TIMBER, facing(light, 1, 0.2));
  const w = TRUNK_HALF;
  const bole = (x0: number, x1: number, tone: number): void => {
    put(
      out,
      fill(
        polygonPath([
          { x: x0 * 1.6, y: 0 },
          { x: x1 * 1.6, y: 0 },
          { x: x1, y: -h * 0.25 },
          { x: x1, y: -h },
          { x: x0, y: -h },
          { x: x0, y: -h * 0.25 },
        ]),
        tone,
      ),
    );
  };
  bole(-w, 0, westTone);
  bole(0, w, eastTone);
  for (const side of [-1, 0.2, 1]) {
    const root = path()
      .move(side * w * 1.2, -2)
      .quad(side * w * 2.2, 2, side * w * 3.4, 4 + Math.abs(side))
      .done();
    put(out, stroke(root, TIMBER.shadow, 2.2, 0.9), "detail");
  }
  put(
    out,
    stroke(
      path()
        .move(-w * 0.3, -h * 0.9)
        .line(-w * 0.3, -h * 0.3)
        .done(),
      TIMBER.seam,
      0.8,
      0.6,
    ),
    "fine",
  );
  put(
    out,
    stroke(
      path()
        .move(-w * 1.6, 0)
        .line(-w, -h * 0.25)
        .line(-w, -h)
        .move(w, -h)
        .line(w, -h * 0.25)
        .line(w * 1.6, 0)
        .done(),
      SHARED.ink,
      INK_WIDTH,
      INK_ALPHA,
    ),
  );
  swaying(built, `tree-${variant}`, CROWN_SWAY, random, (parts, look) => {
    if (variant === "pine") {
      pineCrown(parts, crownAt, r, light);
    } else {
      roundCrown(parts, crownAt, r, variant === "broad" ? 0.75 : 0.55, look, light);
    }
  });
}

// A puddle.

/**
 * A puddle: a ring of wet earth, the still water in it dark with a paler
 * sky toward the light, two glints at the fine level. Flat, so no shadow.
 */
export function puddle(out: Placed[], random: Random, light: EnvLight): void {
  const body = blobPath(ORIGIN, PUDDLE_RX, PUDDLE_RY, random, 9, 0.3);
  const rim = blobPath(ORIGIN, PUDDLE_RX * 1.18, PUDDLE_RY * 1.22, random, 9, 0.3);
  put(out, fill(rim, darker(SHARED.earthDark, 0.35), 0.6));
  put(out, fill(body, mixTone(SHARED.wet, SHARED.mid, 0.45)));
  const { x, y } = light.toLight;
  const sky = { x: x * PUDDLE_RX * 0.3, y: y * PUDDLE_RY * 0.3 };
  put(
    out,
    fill(blobPath(sky, PUDDLE_RX * 0.55, PUDDLE_RY * 0.5, random, 7, 0.25), SHARED.shallow, 0.4),
    "detail",
  );
  put(out, stroke(body, SHARED.ink, 0.7, 0.45), "detail");
  for (const [gx, gy, len] of [
    [-0.45, -0.25, 5],
    [0.15, 0.2, 6],
  ] as const) {
    const glint = path()
      .move(gx * PUDDLE_RX, gy * PUDDLE_RY)
      .line(gx * PUDDLE_RX + len, gy * PUDDLE_RY - len * 0.15)
      .done();
    put(out, stroke(glint, SHARED.foam, 0.9, 0.5), "fine");
  }
}

// Frozen Crossing's landmarks (#5037): a snowdrift, rocks and a rubble heap.

/**
 * One mound of a snowdrift, `rx` by `ry` on the ground at `foot`: the
 * sun's throw and a contact shadow, the wind's scour in the lee, then the
 * body in the drift snow's base with its lee slope a shaded face closed
 * along the crest, inked where it falls away, and a cap along the crest's
 * lit side no lighter than the snow's ceiling (#5037). The shade is what
 * makes it a mound on the snow and not a bright patch of it.
 */
function mound(
  out: Placed[],
  foot: Point,
  rx: number,
  ry: number,
  random: Random,
  light: EnvLight,
): void {
  const height = ry * 0.9;
  const thrown = sunThrow(light, height);
  put(
    out,
    fill(
      ellipsePath(foot.x + thrown.dx * 0.7, foot.y + thrown.dy * 0.7, rx * 1.05, ry * 0.9),
      SHARED.shadow,
      0.25,
    ),
  );
  contactShadow(out, foot, rx * 1.05, ry * 0.8, height, light);
  const lee = awayFromLight(light, 1);
  const hollow = { x: foot.x + lee.dx * rx * 0.45, y: foot.y + Math.max(lee.dy, 0.25) * ry * 1.2 };
  put(out, fill(blobPath(hollow, rx * 0.8, ry * 0.8, random, 9, 0.2), SNOW.face, 0.25));
  // The lee foot is the steeper slope: the rim below the crest sits closer in.
  const rim = blobPoints(foot, rx, ry, random, 11, 0.08).map((p) =>
    p.y > foot.y ? { x: p.x, y: foot.y + (p.y - foot.y) * 0.8 } : p,
  );
  const body = smoothPath(rim, true);
  put(out, fill(body, SNOW.base));
  put(out, stroke(body, SHARED.ink, 1, 0.25), "detail");
  // The lee face: the rim below the crest, which runs along the ridge and tilts
  // a little with the light, in ring order from the most lit point.
  const ring = rim.map((p) => ({
    p,
    lee: ((p.x - foot.x) / rx) * lee.dx * 0.35 + ((p.y - foot.y) / ry) * lee.dy,
  }));
  const lit = ring.indexOf(ring.reduce((m, q) => (q.lee < m.lee ? q : m)));
  const leeRim = [...ring.slice(lit), ...ring.slice(0, lit)]
    .filter((q) => q.lee > -0.55)
    .map((q) => q.p);
  const face = smoothPath(leeRim, true);
  put(out, fill(face, mixTone(SNOW.base, SNOW.face, 0.7)), "detail");
  put(out, stroke(face, SHARED.ink, 1.1, 0.6), "detail");
  const crest = { x: foot.x + light.toLight.x * rx * 0.15, y: foot.y - ry * 0.55 };
  put(
    out,
    fill(blobPath(crest, rx * 0.55, ry * 0.22, random, 8, 0.2), SNOW.highlight, 0.9),
    "detail",
  );
}

/**
 * A snowdrift: snow the wind heaped into a low ridge across the screen as
 * one, two or three mounds, each lit toward the light and shaded in its lee
 * (`mound`). Variants: a ridge, a longer one, or a ridge with a smaller
 * mound beside.
 */
export function snowdrift(out: Placed[], variant: string, random: Random, light: EnvLight): void {
  const r = SNOWDRIFT_RADIUS;
  const mounds =
    variant === "long"
      ? [{ x: 0, rx: 1.05, ry: 0.28 }]
      : variant === "pair"
        ? [
            { x: 0.5, rx: 0.42, ry: 0.2 },
            { x: -0.25, rx: 0.7, ry: 0.28 },
          ]
        : [{ x: 0, rx: 0.85, ry: 0.28 }];
  for (const m of mounds) {
    const foot = { x: m.x * r, y: between(random, -0.05, 0.05) * r };
    mound(out, foot, m.rx * r, m.ry * r, random, light);
  }
}

/**
 * What a site's stones are made of and what grows or lies on them: the
 * snow's frost-split granite under a cap of snow; the heavenly act's pale
 * wall stone, bare (#5175); every other biome's or act's the wilds' mossy
 * stone under a cap of moss (#5051), until a dry biome places a rock and
 * earns its own.
 */
interface StoneLook {
  readonly stone: Material;
  readonly cap: { readonly tone: number; readonly alpha: number } | null;
}

const stoneLook = ({ biome, ascentAct }: DecorSite): StoneLook =>
  ascentAct === "heavenly"
    ? { stone: HEAVENLY_STONE, cap: null }
    : biome === "snow"
      ? { stone: GRANITE, cap: { tone: SNOW.base, alpha: 0.9 } }
      : { stone: WILD_STONE, cap: { tone: SHARED.moss, alpha: 0.85 } };

/**
 * One boulder `size` across at `foot`: its shadow thrown by the sun and a
 * contact shadow under it, a lumpy inked body in the shade tone, a lit
 * face toward the light, a crack, and the biome's cap on top, snow or
 * moss, which is what marks it as a rock of this map and not a pebble.
 */
function boulder(
  out: Placed[],
  foot: Point,
  size: number,
  random: Random,
  light: EnvLight,
  { stone, cap }: StoneLook,
): void {
  const height = size * 0.9;
  const thrown = sunThrow(light, height);
  put(
    out,
    fill(
      ellipsePath(foot.x + thrown.dx * 0.5, foot.y + thrown.dy * 0.5, size * 1.1, size * 0.5),
      SHARED.shadow,
      0.2,
    ),
  );
  contactShadow(out, foot, size * 1.15, size * 0.55, height, light);
  const middle = { x: foot.x, y: foot.y - height * 0.45 };
  const body = blobPath(middle, size, size * 0.5 + height * 0.45, random, 9, 0.2);
  put(out, stroke(body, SHARED.ink, INK_WIDTH, INK_ALPHA));
  put(out, fill(body, facedTone(stone.base, stone, -0.5)));
  const lit = {
    x: foot.x + light.toLight.x * size * 0.35,
    y: foot.y - height * 0.55 + light.toLight.y * size * 0.2,
  };
  put(
    out,
    fill(blobPath(lit, size * 0.6, size * 0.45, random, 8, 0.25), lighter(stone.base, 0.2), 0.9),
    "detail",
  );
  const from = { x: foot.x + between(random, -0.3, 0.3) * size, y: foot.y - height * 0.2 };
  const crack = path()
    .move(from.x, from.y)
    .line(from.x + size * 0.15, from.y - height * 0.35)
    .line(from.x + size * 0.05, from.y - height * 0.6)
    .done();
  put(out, stroke(crack, darker(stone.base, 0.45), 0.9, 0.8), "fine");
  if (cap !== null) {
    const top = { x: foot.x - size * 0.05, y: foot.y - height - size * 0.22 };
    put(
      out,
      fill(blobPath(top, size * 0.55, size * 0.2, random, 8, 0.3), cap.tone, cap.alpha),
      "detail",
    );
  }
}

/**
 * Rocks: one boulder or a group, the largest in front, each capped as its
 * biome caps stone. The feet are legacy's (decor-art.ts), so the map's
 * scales place the same footprint. Variants: how many.
 */
export function rocks(
  out: Placed[],
  variant: string,
  random: Random,
  light: EnvLight,
  site: DecorSite,
): void {
  const look = stoneLook(site);
  const r = ROCK_RADIUS;
  const count = variant === "one" ? 1 : variant === "pair" ? 2 : 4;
  const stones = [
    { dx: 0, dy: 0, size: 0.62 },
    { dx: 0.5, dy: -0.25, size: 0.42 },
    { dx: -0.55, dy: 0.15, size: 0.36 },
    { dx: 0.3, dy: 0.4, size: 0.28 },
  ]
    .slice(0, count)
    .map(({ dx, dy, size }) => ({ foot: { x: dx * r, y: dy * r * 0.5 }, size: size * r }))
    .sort((a, b) => a.foot.y - b.foot.y);
  for (const { foot, size } of stones) {
    boulder(out, foot, size, random, light, look);
  }
}

/**
 * A cairn (#5051, legacy's #4020): three to five flat stones stacked, each
 * smaller than the one under it and a little off its centre. The sun's
 * throw and a contact shadow under the pile; each stone a banded side in
 * the shade tone under an inked cap lit toward the light; the biome's cap,
 * moss or snow, on the top stone and gathered in the bottom one's lee. Low,
 * grey and unlit, it has none of a capture point's rings or glow. The foot
 * is legacy's (CAIRN_RADIUS), so the map's scales place the same pile.
 * Variants: how many stones.
 */
function cairn(
  out: Placed[],
  variant: string,
  random: Random,
  light: EnvLight,
  site: DecorSite,
): void {
  const { stone, cap } = stoneLook(site);
  const r = CAIRN_RADIUS;
  const count = variant === "three" ? 3 : variant === "four" ? 4 : 5;
  const stones = Array.from({ length: count }, (_, k) => {
    const size = r * (1 - k * 0.2);
    return { size, thick: size * 0.38, ry: size * 0.42, off: between(random, -0.15, 0.15) * size };
  });
  const height = stones.reduce((sum, { thick }) => sum + thick, 0);
  const thrown = sunThrow(light, height);
  put(
    out,
    fill(ellipsePath(thrown.dx * 0.5, thrown.dy * 0.5, r * 1.05, r * 0.5), SHARED.shadow, 0.2),
  );
  contactShadow(out, ORIGIN, r * 1.1, r * 0.5, height, light);
  const side = facedTone(stone.base, stone, -0.5);
  const lee = awayFromLight(light, r * 0.75);
  let lift = 0;
  stones.forEach(({ size, thick, ry, off }, k) => {
    const foot = { x: off, y: -lift };
    const top = foot.y - thick;
    // The side: the foot's ellipse and the band up to the cap, its lower half a shade darker.
    put(out, fill(ellipsePath(foot.x, foot.y, size, ry), side));
    put(
      out,
      fill(
        polygonPath([
          { x: foot.x - size, y: foot.y },
          { x: foot.x - size, y: top },
          { x: foot.x + size, y: top },
          { x: foot.x + size, y: foot.y },
        ]),
        side,
      ),
    );
    put(
      out,
      fill(
        polygonPath([
          { x: foot.x - size, y: foot.y - thick * 0.45 },
          { x: foot.x + size, y: foot.y - thick * 0.45 },
          { x: foot.x + size, y: foot.y },
          { x: foot.x - size, y: foot.y },
        ]),
        darker(side, 0.2),
        0.6,
      ),
      "detail",
    );
    put(out, stroke(ellipsePath(foot.x, foot.y, size, ry), SHARED.ink, INK_WIDTH * 0.7, 0.45));
    // The cap, inked, and its lit facet toward the light.
    const capPath = ellipsePath(foot.x, top, size, ry);
    put(out, stroke(capPath, SHARED.ink, INK_WIDTH, INK_ALPHA));
    put(out, fill(capPath, stone.base));
    put(
      out,
      fill(
        ellipsePath(
          foot.x + light.toLight.x * size * 0.3,
          top + light.toLight.y * ry * 0.3,
          size * 0.55,
          ry * 0.5,
        ),
        lighter(stone.base, 0.2),
        0.9,
      ),
      "detail",
    );
    if (k === 0 && cap !== null) {
      put(
        out,
        fill(
          blobPath({ x: lee.dx, y: lee.dy * 0.5 }, r * 0.4, r * 0.18, random, 7, 0.35),
          cap.tone,
          cap.alpha,
        ),
        "detail",
      );
    }
    if (k === count - 1 && cap !== null) {
      put(
        out,
        fill(
          blobPath(
            { x: foot.x - size * 0.1, y: top - ry * 0.1 },
            size * 0.6,
            ry * 0.5,
            random,
            7,
            0.3,
          ),
          cap.tone,
          cap.alpha,
        ),
        "detail",
      );
    }
    lift += thick;
  });
}

/**
 * A rubble heap: angular chunks of the fallen deck stone in a low pile,
 * each a five-sided block inked and lit by the way it faces, the biome's
 * dust drifted against the pile's lee and on the top chunks: snow on a
 * snow map, pale ash on a volcanic one. Variants: how many chunks.
 */
export function rubbleHeap(
  out: Placed[],
  variant: string,
  random: Random,
  light: EnvLight,
  biome: Biome,
): void {
  const r = RUBBLE_RADIUS;
  const count = variant === "few" ? 4 : variant === "heap" ? 7 : 5;
  const dust = dusting(biome);
  contactShadow(out, ORIGIN, r * 1.3, r * 0.7, r * 0.4, light);
  const lee = awayFromLight(light, r * 0.45);
  if (dust) {
    put(
      out,
      fill(
        blobPath({ x: lee.dx, y: lee.dy + r * 0.25 }, r * 1.15, r * 0.55, random, 8, 0.25),
        dust.tone,
        dust.alpha * 0.85,
      ),
    );
  }
  const chunks = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + random() * 0.8;
    const d = between(random, 0.1, 0.7) * r;
    return {
      at: { x: Math.cos(angle) * d, y: Math.sin(angle) * d * 0.6 },
      size: between(random, 0.32, 0.5) * r,
      tilt: random() * Math.PI,
    };
  }).sort((a, b) => a.at.y - b.at.y);
  // Well under the deck stone it fell from, so a heap on a deck still shows.
  const stone = darker(MASONRY.base, 0.4);
  for (const [index, { at, size, tilt }] of chunks.entries()) {
    const lift = size * 0.5;
    const points = Array.from({ length: 5 }, (_, k) => {
      const a = tilt + (k / 5) * Math.PI * 2;
      const reach = size * between(random, 0.75, 1);
      return { x: at.x + Math.cos(a) * reach, y: at.y - lift + Math.sin(a) * reach * 0.7 };
    });
    const block = polygonPath(points);
    put(out, stroke(block, SHARED.ink, 1.1, INK_ALPHA));
    put(out, fill(block, facedTone(stone, MASONRY, facing(light, Math.cos(tilt), Math.sin(tilt)))));
    const topFace = polygonPath(points.slice(0, 3).map((p) => ({ x: p.x, y: p.y - size * 0.1 })));
    put(out, fill(topFace, lighter(stone, 0.12), 0.8), "detail");
    if (dust && index >= chunks.length - 2) {
      put(
        out,
        fill(
          ellipsePath(at.x, at.y - lift - size * 0.4, size * 0.6, size * 0.2),
          dust.tone,
          dust.alpha,
        ),
        "fine",
      );
    }
  }
}

/** What settles on a thing left lying in this biome: snow, pale ash, or nothing. */
function dusting(biome: Biome): { tone: number; alpha: number } | undefined {
  switch (biome) {
    case "snow":
      return { tone: SNOW.base, alpha: 0.85 };
    case "volcanic":
      return { tone: ASH.highlight, alpha: 0.4 };
    default:
      return undefined;
  }
}

/** The dressed stone a wall of this biome is built of, which is what its fallen blocks are. */
function wallStoneOf(biome: Biome): Material {
  switch (biome) {
    case "snow":
      return GRANITE;
    case "volcanic":
      return BASALT;
    default:
      return WILD_STONE;
  }
}

/**
 * Cinders (#5064): a low drift of ash and clinker along the prop's axis,
 * the way legacy laid it, flattened by the view. Three heaps in the ash's
 * tones, the middle one with a pale crown toward the light, and a scatter
 * of dark grains over them, a few still holding the crust's seam warmth:
 * a dull red grain, no glow and nothing that moves, so the molten zones
 * stay the hottest thing on the floor. Variants: how far the drift has
 * been trodden out.
 */
export function cinders(out: Placed[], variant: string, random: Random, light: EnvLight): void {
  const r = CINDER_RADIUS;
  const spread = variant === "trodden" ? 1.15 : variant === "heaped" ? 0.85 : 1;
  const ashBody = ASH.highlight;
  const ashFoot = ASH.secondary[1] ?? ASH.base;
  const heaps = [
    { x: -0.42 * spread, y: 0.08, rx: 0.55, tone: ashFoot, alpha: 0.7 },
    { x: 0.38 * spread, y: 0.04, rx: 0.6, tone: ashFoot, alpha: 0.7 },
    { x: 0, y: 0, rx: 0.62 / spread, tone: ashBody, alpha: 0.6 },
  ];
  for (const heap of heaps) {
    put(
      out,
      fill(
        blobPath({ x: heap.x * r, y: heap.y * r }, heap.rx * r, heap.rx * r * 0.5, random, 9, 0.2),
        heap.tone,
        heap.alpha,
      ),
    );
  }
  // The crown: the middle heap's lit side, toward the light.
  const crown = awayFromLight(light, -r * 0.12);
  put(
    out,
    fill(
      blobPath({ x: crown.dx, y: crown.dy - r * 0.04 }, r * 0.3, r * 0.12, random, 7, 0.3),
      lighter(ASH.highlight, 0.3),
      0.5,
    ),
    "detail",
  );
  // Grains along the drift: clinker, and the odd warm one.
  const grains = variant === "trodden" ? 7 : 10;
  for (let i = 0; i < grains; i += 1) {
    const along = (random() * 2 - 1) * 0.8 * spread;
    const across = (random() * 2 - 1) * 0.22;
    const size = between(random, 0.9, 2);
    const warm = i < 3;
    put(
      out,
      fill(
        ellipsePath(along * r, across * r, size, size * 0.7),
        warm ? (i === 0 ? lighter(CRUST.seam, 0.25) : CRUST.seam) : SHARED.ink,
        warm ? 0.85 : 0.7,
      ),
      "fine",
    );
  }
}

/**
 * A floor crack (#5064): the crust split along a main fissure with a
 * branch or two off it. The fissure is inked wide at its middle and
 * tapers to hairlines, shows the seam's heat deep in its widest part,
 * and has a lit lip on the side toward the light, so it reads as a split
 * in a plate and not a line painted on it. Variants: how it branches.
 */
export function floorCrack(
  out: Placed[],
  variant: string,
  random: Random,
  light: EnvLight,
  biome: Biome,
): void {
  const reach = CRACK_REACH;
  const ground = MATERIALS[BIOME_DEFINITIONS[biome].ground];
  const dark = darker(ground.base, 0.55);
  const lit = lighter(ground.base, 0.3);
  // The main fissure wanders from one end to the other.
  const n = 6;
  const points: Point[] = [];
  let y = between(random, -4, 0);
  for (let i = 0; i <= n; i += 1) {
    const x = -reach + (2 * reach * i) / n;
    y += (random() - 0.5) * 5;
    points.push({ x, y });
  }
  const fissure = polylinePath(points);
  const lip = awayFromLight(light, -1.1);
  put(out, stroke(translatePath(fissure, lip.dx, lip.dy), lit, 1, 0.45), "fine");
  put(out, stroke(fissure, dark, 1.6, 0.9));
  // Its widest part, the middle third, with the heat in it.
  const middle = polylinePath(points.slice(2, 5));
  put(out, stroke(middle, SHARED.ink, 3, 0.85));
  if (variant !== "hair" && biome === "volcanic") {
    put(out, stroke(middle, CRUST.seam, 1.1, 0.75), "detail");
  }
  // Branches: hairlines off the fissure, each at its own angle.
  const branches = variant === "forked" ? 2 : 1;
  for (let i = 0; i < branches; i += 1) {
    const from = points[2 + i * 2] ?? points[0] ?? ORIGIN;
    const side = i === 0 ? 1 : -1;
    crack(
      out,
      from,
      reach * between(random, 0.5, 0.8),
      side * between(random, 0.8, 1.4),
      random,
      dark,
      lit,
      light,
    );
  }
}

/**
 * Fallen masonry (#5064): two or three dressed blocks of the wall's
 * stone that came down together and lie where they landed, one across
 * another. Each block is a tilted slab with an inked outline, its top
 * face lit by the way it lies and a dark front, under the sun's throw and
 * a contact shadow, with the biome's dust in the pile's lee. Variants:
 * how many blocks, and whether one broke.
 */
export function fallenMasonry(
  out: Placed[],
  variant: string,
  random: Random,
  light: EnvLight,
  biome: Biome,
): void {
  const stoneOf = wallStoneOf(biome);
  const b = MASONRY_BLOCK;
  // Darker than the wall it fell from, so it sits under the wall's face.
  const stone = darker(stoneOf.base, 0.18);
  const blocks = [
    { at: { x: -b * 0.35, y: -b * 0.1 }, w: b, h: b * 0.62, t: b * 0.4, tilt: -0.25 },
    { at: { x: b * 0.45, y: b * 0.35 }, w: b * 0.7, h: b * 0.5, t: b * 0.35, tilt: 0.45 },
  ];
  if (variant === "three") {
    blocks.push({
      at: { x: -b * 0.2, y: b * 0.55 },
      w: b * 0.6,
      h: b * 0.45,
      t: b * 0.3,
      tilt: 0.9,
    });
  } else if (variant === "split" && blocks[0]) {
    blocks[0] = { ...blocks[0], w: b * 0.55 };
    blocks.push({
      at: { x: b * 0.35, y: -b * 0.3 },
      w: b * 0.45,
      h: b * 0.6,
      t: b * 0.38,
      tilt: -0.1,
    });
  }
  const dust = dusting(biome);
  contactShadow(out, ORIGIN, b * 1.2, b * 0.7, b * 0.35, light);
  if (dust) {
    const lee = awayFromLight(light, b * 0.5);
    put(
      out,
      fill(
        blobPath({ x: lee.dx, y: lee.dy + b * 0.2 }, b * 1.05, b * 0.45, random, 8, 0.25),
        dust.tone,
        dust.alpha * 0.8,
      ),
    );
  }
  const throwOf = sunThrow(light, b * 0.4);
  for (const { at, w, h, t, tilt } of blocks.sort((p, q) => p.at.y - q.at.y)) {
    const corner = (x: number, y: number): Point => {
      const p = turn(x, y, tilt);
      return { x: at.x + p.x, y: at.y + p.y * 0.7 };
    };
    const [nw, ne, se, sw] = [
      corner(-w / 2, -h / 2),
      corner(w / 2, -h / 2),
      corner(w / 2, h / 2),
      corner(-w / 2, h / 2),
    ];
    const foot = [nw, ne, se, sw];
    const [topNw, topNe, topSe, topSw] = foot.map((p) => up(p, t)) as [Point, Point, Point, Point];
    const topFace = [topNw, topNe, topSe, topSw];
    // The sun's throw, then the front face between the foot and the top, then the top.
    put(
      out,
      fill(
        polygonPath(foot.map((p) => ({ x: p.x + throwOf.dx, y: p.y + throwOf.dy }))),
        SHARED.shadow,
        0.3,
      ),
    );
    const front = polygonPath([sw, se, topSe, topSw]);
    put(out, fill(front, facedTone(stone, stoneOf, facing(light, Math.sin(tilt), Math.cos(tilt)))));
    put(out, stroke(front, SHARED.ink, 1, INK_ALPHA));
    const top = polygonPath(topFace);
    put(
      out,
      fill(
        top,
        facedTone(lighter(stone, 0.5), stoneOf, facing(light, -Math.sin(tilt) * 0.3, -0.8)),
      ),
    );
    put(out, stroke(top, SHARED.ink, INK_WIDTH, INK_ALPHA));
    // A chipped corner and the mortar line that was its bed.
    put(
      out,
      stroke(
        polylinePath([topNw, { x: (topNw.x + topNe.x) / 2, y: (topNw.y + topNe.y) / 2 }]),
        lighter(stone, 0.3),
        0.8,
        0.5,
      ),
      "detail",
    );
    if (dust) {
      put(
        out,
        fill(
          ellipsePath((topNw.x + topSe.x) / 2, (topNw.y + topSe.y) / 2, w * 0.3, h * 0.18),
          dust.tone,
          dust.alpha * 0.8,
        ),
        "fine",
      );
    }
  }
}

// The components.

export const cratesProp: Component<DecorSite> = defineComponent<DecorSite>({
  id: "crates",
  category: "details",
  material: "log-timber",
  origin: ORIGIN,
  dimensions: { width: CRATE_SIZE * 2.4, height: CRATE_HEIGHT * 2 },
  variants: ["one", "pair", "stack", "keg"],
  rotation: UPRIGHT,
  scale: { min: 0.75, max: 1.5 },
  layers: ["floor"],
  build: (built, _spec, variant, random, light) => {
    crates(built.floor, variant, random, light);
  },
});

export const treeProp: Component<DecorSite> = defineComponent<DecorSite>({
  id: "tree",
  category: "nature",
  material: null,
  origin: ORIGIN,
  dimensions: { width: CROWN_RADIUS * 2.4, height: TRUNK_HEIGHT + CROWN_RADIUS * 1.5 },
  variants: ["round", "small", "broad", "pine"],
  rotation: UPRIGHT,
  scale: { min: 0.75, max: 1.5 },
  layers: ["floor"],
  build: (built, _spec, variant, random, light) => {
    tree(built, variant, random, light);
  },
});

export const snowdriftProp: Component<DecorSite> = defineComponent<DecorSite>({
  id: "snowdrift",
  category: "details",
  material: "packed-snow",
  origin: ORIGIN,
  dimensions: { width: SNOWDRIFT_RADIUS * 2.4, height: SNOWDRIFT_RADIUS * 0.4 },
  variants: ["one", "pair", "long"],
  rotation: UPRIGHT,
  scale: { min: 0.75, max: 1.5 },
  layers: ["floor"],
  build: (built, _spec, variant, random, light) => {
    snowdrift(built.floor, variant, random, light);
  },
});

/** A rock: the biome's stone (`stoneLook`), so no one material. */
export const rockProp: Component<DecorSite> = defineComponent<DecorSite>({
  id: "rock",
  category: "details",
  material: null,
  origin: ORIGIN,
  dimensions: { width: ROCK_RADIUS * 2.4, height: ROCK_RADIUS * 1.4 },
  variants: ["one", "pair", "cluster"],
  rotation: UPRIGHT,
  scale: { min: 0.75, max: 1.5 },
  layers: ["floor"],
  build: (built, site, variant, random, light) => {
    rocks(built.floor, variant, random, light, site);
  },
});

/** A cairn: stacked stones of the biome's rock (`stoneLook`). */
export const cairnProp: Component<DecorSite> = defineComponent<DecorSite>({
  id: "cairn",
  category: "details",
  material: null,
  origin: ORIGIN,
  dimensions: { width: CAIRN_RADIUS * 2.2, height: CAIRN_RADIUS * 1.2 },
  variants: ["three", "four", "five"],
  rotation: UPRIGHT,
  scale: { min: 0.75, max: 1.5 },
  layers: ["floor"],
  build: (built, site, variant, random, light) => {
    cairn(built.floor, variant, random, light, site);
  },
});

export const rubbleHeapProp: Component<DecorSite> = defineComponent<DecorSite>({
  id: "rubble-heap",
  category: "details",
  material: "frosted-deck-stone",
  origin: ORIGIN,
  dimensions: { width: RUBBLE_RADIUS * 2.8, height: RUBBLE_RADIUS * 0.9 },
  variants: ["few", "some", "heap"],
  rotation: UPRIGHT,
  scale: { min: 0.75, max: 1.5 },
  layers: ["floor"],
  build: (built, { biome }, variant, random, light) => {
    rubbleHeap(built.floor, variant, random, light, biome);
  },
});

/** A full turn: these lie along the axis the map gives them, like legacy's. */
const ANY_WAY = { min: 0, max: 360 } as const;

export const cindersProp: Component<DecorSite> = defineComponent<DecorSite>({
  id: "cinders",
  category: "details",
  material: "ash",
  origin: ORIGIN,
  dimensions: { width: CINDER_RADIUS * 2.1, height: CINDER_RADIUS * 0.75 },
  variants: ["drift", "trodden", "heaped"],
  rotation: ANY_WAY,
  scale: { min: 0.6, max: 1.4 },
  layers: ["floor"],
  build: (built, _spec, variant, random, light) => {
    cinders(built.floor, variant, random, light);
  },
});

export const floorCrackProp: Component<DecorSite> = defineComponent<DecorSite>({
  id: "floor-crack",
  category: "details",
  material: "lava-crust",
  origin: ORIGIN,
  dimensions: { width: CRACK_REACH * 2.4, height: CRACK_REACH * 1.4 },
  variants: ["split", "forked", "hair"],
  rotation: ANY_WAY,
  scale: { min: 0.6, max: 1.6 },
  layers: ["floor"],
  build: (built, { biome }, variant, random, light) => {
    floorCrack(built.floor, variant, random, light, biome);
  },
});

export const fallenMasonryProp: Component<DecorSite> = defineComponent<DecorSite>({
  id: "fallen-masonry",
  category: "details",
  material: null,
  origin: ORIGIN,
  dimensions: { width: MASONRY_BLOCK * 2.6, height: MASONRY_BLOCK * 1.9 },
  variants: ["pair", "three", "split"],
  rotation: UPRIGHT,
  scale: { min: 0.75, max: 1.5 },
  layers: ["floor"],
  build: (built, { biome }, variant, random, light) => {
    fallenMasonry(built.floor, variant, random, light, biome);
  },
});

export const puddleProp: Component<DecorSite> = defineComponent<DecorSite>({
  id: "puddle",
  category: "details",
  material: null,
  origin: ORIGIN,
  dimensions: { width: PUDDLE_RX * 2.4, height: 0 },
  variants: ["a"],
  rotation: UPRIGHT,
  scale: { min: 0.75, max: 1.5 },
  layers: ["floor"],
  build: (built, _spec, _variant, random, light) => {
    puddle(built.floor, random, light);
  },
});

// ---------------------------------------------------------------------------
// Moss Vale's landmarks (#5074): the dead tree and the grave slab.

const DEAD_TREE_HEIGHT = 58;
const DEAD_TREE_REACH = 25;
const DEAD_TRUNK_HALF = 4.4;
/** Bleached dead wood: a cool grey with a shade of brown left in it, matte. */
const DEAD_WOOD: Material = {
  ...TIMBER,
  base: 0x6f675d,
  secondary: [0x6f675d, 0x756d62, 0x665e55],
  highlight: 0x8c8378,
  shadow: 0x463f39,
  seam: 0x332e2a,
  face: 0x554e47,
  lighting: { sheen: 0.2, rise: 1 },
};
/** A dead tree's limbs creak, slower and smaller than a crown sways. */
const LIMB_SWAY: Motion = { kind: "sway", amplitude: 0.012, periodS: 4, movesFrom: "detail" };

interface Limb {
  readonly from: Point;
  readonly tip: Point;
  readonly limb: readonly Point[];
  readonly twig: readonly Point[];
  readonly thick: number;
  readonly westward: boolean;
}

/**
 * A dead tree's crooked limbs off a trunk that leans `lean` at its top:
 * each kinks at an elbow and ends in a forked twig, so it reads as a claw,
 * not a stub. Alternating sides, the lower ones longest.
 */
function deadLimbs(
  count: number,
  h: number,
  lean: number,
  w: number,
  random: Random,
): readonly Limb[] {
  return Array.from({ length: count }, (_, k) => {
    const up = 0.42 + k * 0.17 + between(random, 0, 0.08);
    const westward = k % 2 === 0;
    const from = { x: lean * up, y: -h * up };
    const out = DEAD_TREE_REACH * between(random, 0.8, 1.15) * (1 - k * 0.12) * (westward ? -1 : 1);
    const tip = { x: from.x + out, y: from.y - Math.abs(out) * 0.7 };
    const elbow = {
      x: from.x + out * 0.5,
      y: from.y - Math.abs(out) * between(random, 0.15, 0.35),
    };
    const thick = w * (0.9 - k * 0.15);
    const limb = [
      { x: from.x, y: from.y - thick },
      { x: elbow.x, y: elbow.y - thick * 0.6 },
      tip,
      { x: elbow.x, y: elbow.y + thick * 0.6 },
      { x: from.x, y: from.y + thick },
    ];
    const twig = [
      { x: tip.x - out * 0.05, y: tip.y + thick * 0.2 },
      { x: tip.x + out * 0.1, y: tip.y - Math.abs(out) * 0.45 },
      { x: tip.x + out * 0.05, y: tip.y - thick * 0.2 },
    ];
    return { from, tip, limb, twig, thick, westward };
  });
}

/** Where a point `at`, standing `height` over the floor, lands as a shadow. */
function groundedBy(light: EnvLight, at: Point, height: number): Point {
  const { dx, dy } = sunThrow(light, height);
  return { x: at.x + dx, y: dy };
}

/**
 * A dead tree (#5074): a bare, bleached trunk that tapers and leans,
 * flaring into roots, with crooked limbs that creak a little. Its shadow
 * is the trunk's and the limbs' thrown by the sun, thin, not a crown's
 * blob. The limbs are the part that moves; the east ones are drawn in
 * their own shade, the west ones lit, so the tree keeps a lit side.
 * Variants: `gaunt` (three limbs), `leaning` (shorter, leaning hard),
 * `forked` (the trunk splits into two tips) and `snag` (snapped short,
 * one limb).
 */
export function deadTree(built: Built, variant: string, random: Random, light: EnvLight): void {
  const out = built.floor;
  const w = DEAD_TRUNK_HALF;
  const h = DEAD_TREE_HEIGHT * (variant === "leaning" ? 0.9 : variant === "snag" ? 0.8 : 1);
  const lean =
    variant === "leaning"
      ? between(random, 7, 11) * (random() < 0.5 ? -1 : 1)
      : between(random, -3, 3);
  const top = { x: lean, y: -h };
  const limbs = deadLimbs(variant === "gaunt" ? 3 : variant === "snag" ? 1 : 2, h, lean, w, random);
  // The shadows: the trunk's as a tapering quad along the sun's throw, each limb's as a stroke.
  const topShadow = groundedBy(light, top, h);
  put(
    out,
    fill(
      polygonPath([
        { x: -w * 1.3, y: 0 },
        { x: w * 1.3, y: 0 },
        { x: topShadow.x + w * 0.5, y: topShadow.y },
        { x: topShadow.x - w * 0.5, y: topShadow.y },
      ]),
      SHARED.shadow,
      0.3,
    ),
  );
  for (const { from, tip, thick } of limbs) {
    const a = groundedBy(light, from, -from.y);
    const b = groundedBy(light, tip, -tip.y);
    put(out, stroke(polylinePath([a, b]), SHARED.shadow, thick * 1.6, 0.25), "detail");
  }
  contactShadow(out, ORIGIN, w * 3, w * 1.6, w * 2, light);
  // The trunk: two boles, the half toward the light lit, tapering to the top with a kink.
  const westTone = facedTone(DEAD_WOOD.base, DEAD_WOOD, facing(light, -1, 0.2));
  const eastTone = facedTone(DEAD_WOOD.base, DEAD_WOOD, facing(light, 1, 0.2));
  const kink = { x: lean * 0.3 + between(random, -1.5, 1.5), y: -h * 0.3 };
  const topHalf = variant === "snag" ? 0.75 : 0.45;
  const bole = (x0: number, x1: number, tone: number): void => {
    put(
      out,
      fill(
        polygonPath([
          { x: x0 * 1.5, y: 0 },
          { x: x1 * 1.5, y: 0 },
          { x: kink.x + x1 * 1.1, y: kink.y },
          { x: top.x + x1 * topHalf, y: top.y },
          { x: top.x + x0 * topHalf, y: top.y },
          { x: kink.x + x0 * 1.1, y: kink.y },
        ]),
        tone,
      ),
    );
  };
  bole(-w, 0, westTone);
  bole(0, w, eastTone);
  if (variant === "forked") {
    // A second tip off the trunk's top, away from the lean.
    const side = lean >= 0 ? -1 : 1;
    const fork = { x: top.x + side * DEAD_TREE_REACH * 0.5, y: top.y - h * 0.22 };
    put(
      out,
      fill(
        polygonPath([
          { x: top.x - w * 0.6, y: top.y + h * 0.12 },
          { x: top.x + w * 0.6, y: top.y + h * 0.12 },
          fork,
        ]),
        side < 0 ? westTone : eastTone,
      ),
    );
    put(out, stroke(polylinePath([top, fork]), SHARED.ink, INK_WIDTH, INK_ALPHA));
  }
  if (variant === "snag") {
    // The snapped top: a jagged crown of splinters over the trunk.
    put(
      out,
      fill(
        polygonPath([
          { x: top.x - w * 0.9, y: top.y + 0.5 },
          { x: top.x - w * 0.6, y: top.y - h * 0.08 },
          { x: top.x - w * 0.1, y: top.y - h * 0.02 },
          { x: top.x + w * 0.3, y: top.y - h * 0.11 },
          { x: top.x + w * 0.8, y: top.y + 0.5 },
        ]),
        DEAD_WOOD.highlight,
      ),
    );
  }
  for (const side of [-1, 0.2, 1]) {
    const root = path()
      .move(side * w * 1.2, -2)
      .quad(side * w * 2.2, 2, side * w * 3.2, 4 + Math.abs(side))
      .done();
    put(out, stroke(root, DEAD_WOOD.shadow, 2, 0.9), "detail");
  }
  // Bark checks: two seams up the trunk, the lit side's fainter.
  for (const [x, alpha] of [
    [-w * 0.35, 0.45],
    [w * 0.3, 0.7],
  ] as const) {
    put(
      out,
      stroke(
        polylinePath([
          { x, y: -h * 0.12 },
          { x: kink.x + x * 0.9, y: kink.y },
          { x: top.x + x * 0.5, y: -h * 0.85 },
        ]),
        DEAD_WOOD.seam,
        0.8,
        alpha,
      ),
      "fine",
    );
  }
  put(
    out,
    stroke(
      polylinePath([
        { x: -w * 1.5, y: 0 },
        { x: kink.x - w * 1.1, y: kink.y },
        { x: top.x - w * topHalf, y: top.y },
        { x: top.x + w * topHalf, y: top.y },
        { x: kink.x + w * 1.1, y: kink.y },
        { x: w * 1.5, y: 0 },
      ]),
      SHARED.ink,
      INK_WIDTH,
      INK_ALPHA,
    ),
  );
  // The limbs creak as one, the east ones in their own shade behind the west.
  swaying(built, `dead-tree-${variant}`, LIMB_SWAY, random, (parts) => {
    for (const west of [false, true]) {
      const tone = west ? lighter(DEAD_WOOD.base, 0.12) : darker(DEAD_WOOD.base, 0.2);
      for (const { limb, twig, westward } of limbs) {
        if (westward !== west) continue;
        put(parts, fill(polygonPath(limb), tone));
        put(parts, stroke(polygonPath(limb), SHARED.ink, INK_WIDTH * 0.8, INK_ALPHA));
        put(parts, fill(polygonPath(twig), tone), "detail");
        put(parts, stroke(polygonPath(twig), SHARED.ink, INK_WIDTH * 0.6, INK_ALPHA), "detail");
      }
    }
  });
}

export const deadTreeProp: Component<DecorSite> = defineComponent<DecorSite>({
  id: "dead-tree",
  category: "nature",
  material: null,
  origin: ORIGIN,
  dimensions: { width: DEAD_TREE_REACH * 2.8, height: DEAD_TREE_HEIGHT * 1.5 },
  variants: ["gaunt", "leaning", "forked", "snag"],
  rotation: UPRIGHT,
  scale: { min: 0.75, max: 1.5 },
  layers: ["floor"],
  build: (built, _spec, variant, random, light) => {
    deadTree(built, variant, random, light);
  },
});

const GRAVE_HALF_W = 14;
const GRAVE_HALF_H = 17;
const GRAVE_THICK = 4;

/**
 * A grave slab (#5074): a stone lid lying flat on the ground, a hand thick,
 * one corner sunk, in the biome's rock (`stoneLook`) with its cap of moss
 * or snow gathered in the lee corner. Its top takes the sun on its
 * north-west edges and its side shows along the south and east. Low and
 * grey, it has none of an objective's rings. Variants: `cross` (a cross
 * cut into it), `plain` (a crack across it) and `broken` (split in two).
 */
function graveSlab(
  out: Placed[],
  variant: string,
  random: Random,
  light: EnvLight,
  site: DecorSite,
): void {
  const { stone, cap } = stoneLook(site);
  const [hw, hh, t] = [GRAVE_HALF_W, GRAVE_HALF_H, GRAVE_THICK];
  const j = (): number => between(random, -0.8, 0.8);
  // The top's corners, one sunk so the slab lies a little askew.
  const sunk = random() < 0.5 ? 1 : -1;
  const nw = { x: -hw + j(), y: -hh - t + j() };
  const ne = { x: hw + j(), y: -hh * (sunk > 0 ? 0.94 : 1) - t + j() };
  const se = { x: hw * 1.04 + j(), y: hh - t + j() };
  const sw = { x: -hw * (sunk < 0 ? 0.96 : 1.02) + j(), y: hh * 0.98 - t + j() };
  const top = [nw, ne, se, sw];
  const down = (p: Point): Point => ({ x: p.x, y: p.y + t });
  const foot = top.map(down);
  const thrown = sunThrow(light, t);
  put(out, fill(translatePath(polygonPath(foot), thrown.dx, thrown.dy), SHARED.shadow, 0.25));
  contactShadow(out, ORIGIN, hw * 1.15, hh * 1.1, t, light);
  // The side: the foot's outline in the face tone, the band up to the top.
  const side = facedTone(stone.base, stone, -0.5);
  put(out, fill(polygonPath(foot), side));
  put(out, fill(polygonPath([nw, ne, down(ne), down(nw)]), side));
  put(out, fill(polygonPath([ne, se, down(se), down(ne)]), darker(side, 0.1)));
  put(out, fill(polygonPath([se, sw, down(sw), down(se)]), darker(side, 0.15)));
  put(out, fill(polygonPath([sw, nw, down(nw), down(sw)]), side));
  put(out, stroke(polygonPath(foot), SHARED.ink, INK_WIDTH * 0.7, 0.5));
  // The top, mottled a little, its north-west edges lit and south-east ones shaded.
  const topPath = polygonPath(top);
  put(out, fill(topPath, lighter(stone.base, 0.1)));
  put(
    out,
    fill(
      blobPath({ x: hw * 0.2, y: -t + hh * 0.1 }, hw * 0.55, hh * 0.45, random, 7, 0.3),
      stone.secondary[1] ?? lighter(stone.base, 0.04),
      0.5,
    ),
    "detail",
  );
  put(out, stroke(polylinePath([sw, nw, ne]), stone.highlight, 1.1, 0.45), "detail");
  put(out, stroke(polylinePath([ne, se, sw]), stone.shadow, 1.1, 0.5), "detail");
  put(out, stroke(topPath, SHARED.ink, INK_WIDTH, INK_ALPHA));
  const groove = (points: readonly Point[], width: number): void => {
    // A chiselled groove: a dark cut and the thin lit lip the sun catches under it.
    put(out, stroke(polylinePath(points), stone.seam, width, 0.9), "detail");
    put(
      out,
      stroke(translatePath(polylinePath(points), 0.6, 0.6), stone.highlight, width * 0.4, 0.35),
      "fine",
    );
  };
  if (variant === "cross") {
    groove(
      [
        { x: 0, y: -t - hh * 0.62 },
        { x: 0, y: -t + hh * 0.5 },
      ],
      2,
    );
    groove(
      [
        { x: -hw * 0.5, y: -t - hh * 0.28 },
        { x: hw * 0.5, y: -t - hh * 0.28 },
      ],
      2,
    );
  } else if (variant === "plain") {
    groove(
      [
        { x: -hw * 1.02, y: -t + hh * between(random, -0.3, 0.1) },
        { x: -hw * 0.3, y: -t + hh * between(random, -0.1, 0.2) },
        { x: hw * 0.35, y: -t + hh * between(random, 0, 0.3) },
        { x: hw * 1.04, y: -t + hh * between(random, 0.1, 0.4) },
      ],
      1.2,
    );
  } else {
    // Split in two: the gap runs across it, the far half dropped a little, showing the bed.
    const gap = [
      { x: -hw * 1.02, y: -t + hh * 0.05 },
      { x: -hw * 0.2, y: -t + hh * 0.2 },
      { x: hw * 0.3, y: -t - hh * 0.05 },
      { x: hw * 1.04, y: -t + hh * 0.1 },
    ];
    put(
      out,
      fill(
        polygonPath([...gap, ...gap.map((p) => ({ x: p.x, y: p.y + 2.2 })).reverse()]),
        stone.seam,
      ),
    );
    put(out, stroke(polylinePath(gap), SHARED.ink, INK_WIDTH * 0.8, INK_ALPHA));
    put(
      out,
      stroke(
        polylinePath(gap.map((p) => ({ x: p.x, y: p.y + 2.2 }))),
        SHARED.ink,
        INK_WIDTH * 0.6,
        0.6,
      ),
      "detail",
    );
  }
  // The cap in the lee corner, if its stone takes one, and a lichen speck or two on the lit side.
  const lee = awayFromLight(light, 1);
  if (cap !== null) {
    const corner = { x: lee.dx * hw * 0.6, y: -t + lee.dy * hh * 0.65 };
    put(
      out,
      fill(blobPath(corner, hw * 0.45, hh * 0.28, random, 6, 0.3), cap.tone, cap.alpha * 0.75),
      "detail",
    );
  }
  for (let k = 0; k < 2; k += 1) {
    const at = {
      x: -lee.dx * hw * between(random, 0.1, 0.6),
      y: -t - lee.dy * hh * between(random, 0.1, 0.5),
    };
    put(
      out,
      fill(
        ellipsePath(at.x, at.y, between(random, 1.2, 2.2), between(random, 0.9, 1.6)),
        stone.highlight,
        0.35,
      ),
      "fine",
    );
  }
}

export const graveSlabProp: Component<DecorSite> = defineComponent<DecorSite>({
  id: "grave-slab",
  category: "details",
  material: null,
  origin: ORIGIN,
  dimensions: { width: GRAVE_HALF_W * 3, height: GRAVE_HALF_H * 2.6 },
  variants: ["cross", "plain", "broken"],
  rotation: ANY_WAY,
  scale: { min: 0.75, max: 1.5 },
  layers: ["floor"],
  build: (built, site, variant, random, light) => {
    graveSlab(built.floor, variant, random, light, site);
  },
});
