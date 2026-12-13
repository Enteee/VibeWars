import type { EmblemFrameLook } from "./body-painter.js";
import { emblemRects, type CapeLook } from "./cape-shape.js";
import type { CapeEmblem } from "./character/atlas.js";

/** The guild emblem on the back of a figure's cape (#4308, #5121). */

/** The frame round an emblem (#3581), as much of its cosmetic as a bake reads. */
export type StackEmblemFrame = Pick<EmblemFrameLook, "colour" | "studs">;

/** Whether `cape` wears an emblem: a grid with a pixel set. */
export function wearsEmblem(cape: CapeLook | undefined): cape is CapeLook {
  return cape !== undefined && emblemRects(cape.emblem).length > 0;
}

/** The emblem `cape` wears as a Character 2.0 cape paints it (#5121), or `undefined` for none. */
export function capeEmblem(
  cape: CapeLook | undefined,
  frame: StackEmblemFrame | undefined,
): CapeEmblem | undefined {
  if (!wearsEmblem(cape)) {
    return undefined;
  }
  return {
    emblem: cape.emblem,
    palette: cape.palette,
    frame:
      frame === undefined
        ? undefined
        : { colour: frame.colour === "trim" ? cape.trim : frame.colour, studs: frame.studs },
  };
}

/**
 * A short name for the emblem `cape` wears and its `frame`, for a look's
 * key: two players of one guild share it, two guilds do not. Empty for a
 * cape without an emblem, so its key is what it was.
 */
export function emblemKey(cape: CapeLook | undefined, frame: StackEmblemFrame | undefined): string {
  if (!wearsEmblem(cape)) {
    return "";
  }
  const framed = frame === undefined ? "" : `${String(frame.colour)}${frame.studs ? "s" : ""}`;
  const text = `${cape.emblem}/${cape.palette.join(",")}/${framed}`;
  // FNV-1a, 32 bits.
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }
  return `~${(hash >>> 0).toString(16).padStart(8, "0")}`;
}
