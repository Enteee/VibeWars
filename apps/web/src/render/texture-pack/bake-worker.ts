/**
 * The texture pack's bake (#4309), off the main thread: it is handed a
 * `BakeMessage` and posts its floor or its zones' materials (#4311). The
 * biome's tiles stay cached here for the session, by their material.
 */
import { bakeGround, bakeZones, isBakeMessage } from "./ground-bake.js";

onmessage = (event: MessageEvent<unknown>) => {
  const { data } = event;
  // Thrown, not dropped: the page's `onerror` rejects the bake that waits on it.
  if (!isBakeMessage(data)) {
    throw new Error("not a bake message");
  }
  if (data.kind === "floor") {
    const bake = bakeGround(data.request);
    postMessage(bake, { transfer: [bake.mask.data.buffer] });
  } else {
    const bake = bakeZones(data.zones);
    postMessage(bake, { transfer: bake.zones.map((zone) => zone.data.buffer) });
  }
};
