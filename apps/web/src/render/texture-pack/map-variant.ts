import { hashString, type MapVariant } from "./materials.js";

/**
 * How map `mapId` varies its biome's materials (#4309, study #4291): a
 * seed and two factors, taken from its id, so two maps of one biome look
 * related but different with no hand work per map.
 */
export function mapVariant(mapId: string): MapVariant {
  const seed = hashString(mapId);
  return {
    seed,
    scaleK: 0.9 + (seed % 100) / 400, // 0.90 .. 1.15
    wearK: 0.75 + ((seed >>> 8) % 100) / 200, // 0.75 .. 1.25
  };
}
