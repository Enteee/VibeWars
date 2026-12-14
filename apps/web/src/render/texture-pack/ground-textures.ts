import type Phaser from "phaser";

import type { GroundBake } from "./ground-bake.js";
import { DECK_TILES, type DeckTile } from "./materials.js";

/**
 * The built stone of the map's bake (#4309, #4310) in the scene: what a
 * wall the map draws itself, a lift's pad and a switched deck are laid in.
 */

/** A tile in the scene and the world units it covers. */
export interface SurfaceTile {
  readonly key: string;
  readonly scale: number;
}

/** The bake's textures in the scene, and the world units each spans. */
export interface GroundTextures {
  readonly mapId: string;
  /** The built stone (#4310): wall tops and faces, paving stones. */
  readonly top: SurfaceTile;
  readonly face: SurfaceTile;
  readonly paving: SurfaceTile;
  /** Each deck top's tile (#4713). */
  readonly decks: Record<DeckTile, SurfaceTile>;
}

/** The textures of `bake`, added to `textures` once per map, under keys of its map. */
export function groundTextures(
  textures: Phaser.Textures.TextureManager,
  bake: GroundBake,
): GroundTextures {
  const tile = (part: string, pixels: Uint8ClampedArray<ArrayBuffer>): string => {
    const name = `ground-${part}-${bake.mapId}`;
    const side = Math.sqrt(pixels.length / 4);
    if (!textures.exists(name)) {
      const texture = textures.createCanvas(name, side, side);
      if (texture === null) {
        throw new Error(`ground: could not create ${name}`);
      }
      texture.context.putImageData(new ImageData(pixels, side, side), 0, 0);
      texture.refresh();
    }
    return name;
  };
  return {
    mapId: bake.mapId,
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
