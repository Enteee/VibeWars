/**
 * The darkest a static structure's solid fill may be (#4380): a relative
 * luminance of 0.0053, just under the gothic grade's darkest fill (a
 * ladder's side in the underworld, #0f1113) and over the old lift shaft's
 * #0d1016. Under it a fill reads as a hole into nothing, and nothing on a
 * map is ever black.
 */
export const LUMINANCE_FLOOR = 0.0053;

/** `colour`'s relative luminance, as WCAG defines it: 0 black, 1 white. */
export function relativeLuminance(colour: number): number {
  const linear = (at: number): number => {
    const channel = ((colour >> at) & 0xff) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(16) + 0.7152 * linear(8) + 0.0722 * linear(0);
}
