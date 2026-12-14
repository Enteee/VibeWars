/**
 * The map-shot tool's pure parts (#4923): what `--zoom` names.
 * `scripts/assets/map-shot.mjs` runs them.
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
