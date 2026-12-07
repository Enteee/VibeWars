/**
 * The map-shot tool's pure parts (#4923): what `--zoom` names, and where a
 * `--compare` puts its two shots. `scripts/assets/map-shot.mjs` runs them.
 */

/** The camera's steps by name, closest first, as `VIEW_STEPS` in `camera-rig.ts` has them. */
export const ZOOM_NAMES = ["close", "near", "wide"];

/** Where every match starts, and a shot without `--zoom`: the 640-unit view. */
export const DEFAULT_ZOOM = "near";

/**
 * `--zoom`'s comma list as step names, in the order given; throws for an
 * empty list, a name that is no step, or one named twice. `all` is every
 * step, closest first.
 *
 * @param {string} text
 * @returns {string[]}
 */
export function zoomList(text) {
  if (text === "all") {
    return [...ZOOM_NAMES];
  }
  const names = text.split(",").map((name) => name.trim());
  for (const [at, name] of names.entries()) {
    if (!ZOOM_NAMES.includes(name)) {
      throw new Error(`--zoom wants ${ZOOM_NAMES.join(", ")} or all, not ${JSON.stringify(name)}`);
    }
    if (names.indexOf(name) !== at) {
      throw new Error(`--zoom names ${name} twice`);
    }
  }
  return names;
}

/**
 * Two shots `width` × `height` side by side, the legacy renderer's on the
 * left, scaled down together so the pair is at most `max` px wide; never up.
 *
 * @param {number} width
 * @param {number} height
 * @param {number} max
 * @returns {{ width: number, height: number, cell: { width: number, height: number }, lefts: [number, number] }}
 */
export function compareLayout(width, height, max) {
  const scale = Math.min(1, max / (2 * width));
  const cell = { width: Math.floor(width * scale), height: Math.floor(height * scale) };
  return { width: 2 * cell.width, height: cell.height, cell, lefts: [0, cell.width] };
}
