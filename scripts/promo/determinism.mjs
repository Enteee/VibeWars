/**
 * The trailer's capture draws the same frames every run (#4863). The page's
 * randomness comes from one seeded generator and, in a stepped scene, its
 * clocks read the capture clock, so neither the machine's speed nor the
 * moment of the run reaches a frame.
 */

/** The fixed `?capture-at` of a stepped scene, ms: every run starts the page's virtual time here. */
export const CAPTURE_AT_MS = 1_800_000_000_000;

/**
 * A 32-bit hash of `text`, the seed of a scene's generator (FNV-1a).
 *
 * @param {string} text
 */
export function seedOf(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * mulberry32: a generator of floats in [0, 1) from a 32-bit seed.
 *
 * @param {number} seed
 */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The script that runs in every frame of a scene before the page's own:
 * `Math.random`, `crypto.getRandomValues` and `crypto.randomUUID` become one
 * generator seeded from `seed`; when `stepped`, `Date.now` and
 * `performance.now` read the capture clock (`__captureNow`), or
 * `captureAt` before it exists.
 *
 * @param {string} seed  the scene name and the page's index in it
 * @param {{ stepped: boolean, captureAt?: number }} options
 */
export function determinismScript(seed, { stepped, captureAt = CAPTURE_AT_MS }) {
  return `(() => {
  const mulberry32 = ${mulberry32.toString()};
  const random = mulberry32(${String(seedOf(seed))});
  Math.random = random;
  const bytes = (view) => {
    const out = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    for (let i = 0; i < out.length; i += 1) {
      out[i] = Math.floor(random() * 256);
    }
    return view;
  };
  crypto.getRandomValues = bytes;
  crypto.randomUUID = () => {
    const b = new Uint8Array(16);
    bytes(b);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    const hex = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
    return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20);
  };
  if (${String(stepped)}) {
    const virtual = () => {
      const now = Reflect.get(globalThis, "__captureNow");
      return typeof now === "function" ? Number(now()) : ${String(captureAt)};
    };
    Date.now = virtual;
    performance.now = virtual;
  }
})();`;
}
