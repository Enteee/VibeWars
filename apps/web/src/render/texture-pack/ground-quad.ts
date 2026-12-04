import Phaser from "phaser";

import { COVER_CELL } from "./bake-tile.js";
import type { GroundBake } from "./ground-bake.js";
import { DECK_TILES, type DeckTile } from "./materials.js";

/**
 * The ground drawn from its bake (#4309): one quad, one draw, sampling the
 * floor tile, the two natural covers and the map's cover mask in world
 * space, so a quad anywhere matches the ground round it. Unlit albedo: the
 * light map multiplies it as it did the flat floor.
 */

/** A tile in the scene and the world units it covers. */
export interface SurfaceTile {
  readonly key: string;
  readonly scale: number;
}

/** The bake's textures in the scene, and the world units each spans. */
export interface GroundTextures {
  readonly mapId: string;
  readonly floor: string;
  readonly coverA: string;
  readonly coverB: string;
  readonly mask: string;
  /** World units per tile: floor, cover a, cover b. */
  readonly scales: readonly [number, number, number];
  /** World units the mask spans, across and down. */
  readonly maskSpan: readonly [number, number];
  /** The built stone (#4310): wall tops and faces, paving stones. */
  readonly top: SurfaceTile;
  readonly face: SurfaceTile;
  readonly paving: SurfaceTile;
  /** Each deck top's tile (#4713). */
  readonly decks: Record<DeckTile, SurfaceTile>;
}

/** Where cover b is sampled from, off cover a, so the two never line up (the study's). */
const COVER_B_OFFSET = "vec2(91.0, 37.0)";

const FRAGMENT = `
#pragma phaserTemplate(shaderName)
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uFloor;
uniform sampler2D uCoverA;
uniform sampler2D uCoverB;
uniform sampler2D uMask;
uniform vec4 uBox;
uniform vec3 uScales;
uniform vec2 uMaskSpan;
uniform float uAlpha;
varying vec2 outTexCoord;
void main ()
{
  vec2 world = uBox.xy + vec2(outTexCoord.x, 1.0 - outTexCoord.y) * uBox.zw;
  vec3 floorColour = texture2D(uFloor, world / uScales.x).rgb;
  vec3 a = texture2D(uCoverA, world / uScales.y).rgb;
  vec3 b = texture2D(uCoverB, (world + ${COVER_B_OFFSET}) / uScales.z).rgb;
  vec2 cover = texture2D(uMask, world / uMaskSpan).rg;
  vec3 colour = mix(floorColour, mix(a, b, cover.g), cover.r);
  gl_FragColor = vec4(colour * uAlpha, uAlpha);
}
`;

/** A quad of the ground over a world box; `setAlpha` fades it, as a tunnel's cover does. */
export class GroundQuad extends Phaser.GameObjects.Shader {
  private shownAlpha = 1;

  constructor(
    scene: Phaser.Scene,
    ground: GroundTextures,
    x: number,
    y: number,
    width: number,
    height: number,
  ) {
    super(
      scene,
      {
        name: "ground-quad",
        fragmentSource: FRAGMENT,
        setupUniforms: (setUniform: (name: string, value: unknown) => void) => {
          setUniform("uFloor", 0);
          setUniform("uCoverA", 1);
          setUniform("uCoverB", 2);
          setUniform("uMask", 3);
          setUniform("uBox", [x, y, width, height]);
          setUniform("uScales", ground.scales);
          setUniform("uMaskSpan", ground.maskSpan);
          setUniform("uAlpha", this.shownAlpha);
        },
      },
      x,
      y,
      width,
      height,
      [ground.floor, ground.coverA, ground.coverB, ground.mask],
    );
    this.setOrigin(0, 0);
  }

  get alpha(): number {
    return this.shownAlpha;
  }

  setAlpha(alpha: number): this {
    this.shownAlpha = alpha;
    return this;
  }
}

/** The textures of `bake`, added to `textures` once per map, under keys of its map. */
export function groundTextures(
  textures: Phaser.Textures.TextureManager,
  bake: GroundBake,
): GroundTextures {
  const key = (part: string): string => `ground-${part}-${bake.mapId}`;
  const add = (
    part: string,
    pixels: Uint8ClampedArray<ArrayBuffer>,
    w: number,
    h: number,
  ): string => {
    const name = key(part);
    if (!textures.exists(name)) {
      const texture = textures.createCanvas(name, w, h);
      if (texture === null) {
        throw new Error(`ground: could not create ${name}`);
      }
      texture.context.putImageData(new ImageData(pixels, w, h), 0, 0);
      texture.refresh();
    }
    return name;
  };
  const tile = (part: string, pixels: Uint8ClampedArray<ArrayBuffer>): string =>
    add(part, pixels, Math.sqrt(pixels.length / 4), Math.sqrt(pixels.length / 4));
  return {
    mapId: bake.mapId,
    floor: tile("floor", bake.floor.pixels),
    coverA: tile("cover-a", bake.coverA.pixels),
    coverB: tile("cover-b", bake.coverB.pixels),
    mask: add("mask", bake.mask.data, bake.mask.w, bake.mask.h),
    scales: [bake.floor.scale, bake.coverA.scale, bake.coverB.scale],
    maskSpan: [bake.mask.w * COVER_CELL, bake.mask.h * COVER_CELL],
    top: { key: tile("top", bake.top.pixels), scale: bake.top.scale },
    face: { key: tile("face", bake.face.pixels), scale: bake.face.scale },
    paving: { key: tile("paving", bake.paving.pixels), scale: bake.paving.scale },
    decks: Object.fromEntries(
      DECK_TILES.map((kind) => [
        kind,
        { key: tile(`deck-${kind}`, bake.decks[kind].pixels), scale: bake.decks[kind].scale },
      ]),
    ) as Record<DeckTile, SurfaceTile>,
  };
}
