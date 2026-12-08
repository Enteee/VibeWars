/** Tone arithmetic for Map 2.0's materials (#4925), on 0xRRGGBB. */

/** `a` moved `t` of the way to `b`. */
export function mixTone(a: number, b: number, t: number): number {
  const channel = (shift: number): number => {
    const [x, y] = [(a >> shift) & 0xff, (b >> shift) & 0xff];
    return Math.max(0, Math.min(255, Math.round(x * (1 - t) + y * t))) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

/** The warm light the study lights a tone toward. */
export const LIGHT = 0xfff6e0;
/** The shadow it shades one toward. */
export const SHADE = 0x080b10;

export const lighter = (tone: number, t = 0.2): number => mixTone(tone, LIGHT, t);
export const darker = (tone: number, t = 0.3): number => mixTone(tone, SHADE, t);

/** `tone` lit by a positive factor `t`, shaded by a negative one. */
export const toned = (tone: number, t: number): number =>
  t >= 0 ? lighter(tone, t) : darker(tone, -t);
