/**
 * The texture pack's bake (#4309), off the main thread: it is handed a
 * `BakeMessage` and posts its stone or its zones' materials (#4311). The
 * biome's tiles stay cached here for the session, by their material, so
 * the stone's pixels are copied, not transferred.
 */
import { bakeGround, bakeZones, isBakeMessage } from "./ground-bake.js";

onmessage = (event: MessageEvent<unknown>) => {
  const { data } = event;
  // Thrown, not dropped: the page's `onerror` rejects the bake that waits on it.
  if (!isBakeMessage(data)) {
    throw new Error("not a bake message");
  }
  if (data.kind === "stone") {
    postMessage(bakeGround(data.request));
  } else {
    const bake = bakeZones(data.zones);
    postMessage(bake, { transfer: bake.zones.map((zone) => zone.data.buffer) });
  }
};
