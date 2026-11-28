/**
 * The texture pack's bake (#4309), off the main thread: it is handed a
 * `GroundRequest` and posts its `GroundBake`. The biome's tiles stay
 * cached here for the session, by their material.
 */
import { bakeGround, isGroundRequest } from "./ground-bake.js";

onmessage = (event: MessageEvent<unknown>) => {
  const { data } = event;
  if (!isGroundRequest(data)) {
    return;
  }
  const bake = bakeGround(data);
  postMessage(bake, { transfer: [bake.mask.data.buffer] });
};
