/** visual-style.md §2: the one sun, from the north-west, clockwise from the top of the map. */
export const SUN_AZIMUTH_DEG = 315;

/**
 * `SUN_AZIMUTH_DEG` as a unit screen vector towards the sun (y down),
 * exact so a face square to it gets 0.
 */
export const TO_SUN: { readonly x: number; readonly y: number } = {
  x: -Math.SQRT1_2,
  y: -Math.SQRT1_2,
};
