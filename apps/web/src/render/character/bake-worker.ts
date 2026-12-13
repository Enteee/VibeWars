/**
 * Character 2.0's bake (#5071), off the main thread: it is handed a
 * `LookMessage` and posts the look's rows, each drawn on an
 * `OffscreenCanvas` and sent as an image. The definitions' caches
 * (#5067) fill here once, for the session.
 */
import { paintCharacterRows } from "../stack-atlas.js";
import { isLookMessage, type LookBake } from "./bake-pool.js";
import { CHARACTER_DEFINITIONS, CREATURE_DEFINITIONS } from "./registry.js";

onmessage = (event: MessageEvent<unknown>) => {
  const { data } = event;
  // Thrown, not dropped: the page's `onerror` rejects the bake that waits on it.
  if (!isLookMessage(data)) {
    throw new Error("not a look message");
  }
  const started = performance.now();
  const rows = paintCharacterRows(
    data.look,
    CHARACTER_DEFINITIONS,
    CREATURE_DEFINITIONS,
    (width, height, draw) => {
      const canvas = new OffscreenCanvas(width, height);
      const context = canvas.getContext("2d");
      if (context === null) {
        throw new Error("character bake: no 2d context on an OffscreenCanvas");
      }
      draw(context);
      return canvas.transferToImageBitmap();
    },
  );
  const bake: LookBake = { kind: "look", key: data.key, rows, ms: performance.now() - started };
  postMessage(bake, { transfer: rows.map((row) => row.image) });
};
