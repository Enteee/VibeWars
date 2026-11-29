/**
 * The texture pack's bake (#4309), off the main thread: it is handed a
 * `GroundRequest` and posts its `GroundBake`. The biome's tiles stay
 * cached here for the session, by their material.
 */
import { bakeGround, isGroundRequest } from "./ground-bake.js";

onmessage = (event: MessageEvent<unknown>) => {
  const { data } = event;
  // Thrown, not dropped: the page's `onerror` rejects the bake that waits on it.
  if (!isGroundRequest(data)) {
    throw new Error("not a ground request");
  }
  const bake = bakeGround(data);
  postMessage(bake, { transfer: [bake.mask.data.buffer] });
};
