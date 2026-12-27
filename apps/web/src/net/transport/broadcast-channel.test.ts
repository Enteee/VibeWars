import { MAX_MESSAGE_BYTES, type LobbyRoom } from "@vibewars/game-session";
import { transportContract } from "@vibewars/game-session/testing";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  HEARTBEAT_MS,
  joinBroadcastRoom,
  parseFrame,
  PEER_TIMEOUT_MS,
} from "./broadcast-channel.js";
import { APP_ID } from "./relays.js";
import { countBroadcasts, settleQuiet } from "./test-helpers.js";

countBroadcasts();

let rooms = 0;

/** A room id no other case shares, so cases never hear each other. */
function freshCode(): string {
  return `test${String(++rooms)}`;
}

/** The room `roomId` names; a BroadcastChannel reads nothing else of it. */
const roomOf = (roomId: string): LobbyRoom => ({
  roomId,
  password: "unused",
  proofKey: null,
  relay: null,
});

/** The channel `roomId`'s frames travel on. */
const channelOf = (roomId: string): string => `${APP_ID}:${roomId}`;

transportContract(
  "BroadcastChannel",
  () => {
    const code = freshCode();
    return {
      join: () => joinBroadcastRoom(roomOf(code), crypto.randomUUID()),
      settle: () => settleQuiet(channelOf(code)),
    };
  },
  { describe, it, expect },
);

describe("the BroadcastChannel transport (#392)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("puts the app id and the room id in the channel name (#1681)", async () => {
    const raw = new BroadcastChannel(`${APP_ID}:a7kq`);
    const got: unknown[] = [];
    raw.onmessage = (event: MessageEvent<unknown>) => got.push(event.data);
    const peer = joinBroadcastRoom(roomOf("a7kq"), crypto.randomUUID());
    await settleQuiet(channelOf("a7kq"));
    expect(got).toEqual([{ kind: "hello", from: peer.selfId }]);
    await peer.leave();
    raw.close();
  });

  it("drops a malformed frame and delivers the well-formed one after it", async () => {
    const code = freshCode();
    const peer = joinBroadcastRoom(roomOf(code), crypto.randomUUID());
    const got: unknown[] = [];
    peer.on("intent", (data) => got.push(data));
    const raw = new BroadcastChannel(channelOf(code));
    raw.postMessage("junk");
    raw.postMessage({ kind: "msg", from: "x", to: null, channel: "no-such", text: "1" });
    raw.postMessage({ kind: "msg", from: 7, to: null, channel: "intent", text: "2" });
    raw.postMessage({ kind: "msg", from: "x", to: null, channel: "intent", text: "3" });
    await settleQuiet(channelOf(code));
    expect(got).toEqual([3]);
    await peer.leave();
    raw.close();
  });

  it("drops a message over MAX_MESSAGE_BYTES before anything reads it (#403)", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const code = freshCode();
    const peer = joinBroadcastRoom(roomOf(code), crypto.randomUUID());
    const got: unknown[] = [];
    peer.on("intent", (data) => got.push(data));
    const raw = new BroadcastChannel(channelOf(code));
    const big = "x".repeat(MAX_MESSAGE_BYTES);
    raw.postMessage({
      kind: "msg",
      from: "x",
      to: null,
      channel: "intent",
      text: JSON.stringify(big),
    });
    raw.postMessage({ kind: "msg", from: "x", to: null, channel: "intent", text: '"small"' });
    await settleQuiet(channelOf(code));
    expect(got).toEqual(["small"]);
    await peer.leave();
    raw.close();
  });

  it("counts a message from an unknown peer as its join, first", async () => {
    const code = freshCode();
    const peer = joinBroadcastRoom(roomOf(code), crypto.randomUUID());
    const seen: unknown[] = [];
    peer.onPeerJoin((id) => seen.push(`+${id}`));
    peer.on("intent", (data) => seen.push(data));
    const raw = new BroadcastChannel(channelOf(code));
    raw.postMessage({ kind: "msg", from: "x", to: null, channel: "intent", text: '"hi"' });
    await settleQuiet(channelOf(code));
    expect(seen).toEqual(["+x", "hi"]);
    await peer.leave();
    raw.close();
  });

  it("ignores a message addressed to another peer", async () => {
    const code = freshCode();
    const peer = joinBroadcastRoom(roomOf(code), crypto.randomUUID());
    const got: unknown[] = [];
    peer.on("intent", (data) => got.push(data));
    peer.onPeerJoin((id) => got.push(`+${id}`));
    const raw = new BroadcastChannel(channelOf(code));
    raw.postMessage({ kind: "msg", from: "x", to: "someone-else", channel: "intent", text: "1" });
    await settleQuiet(channelOf(code));
    expect(got).toEqual([]);
    await peer.leave();
    raw.close();
  });

  it("sees a peer leave once it has been silent for 3 s, as a killed page is", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    const code = freshCode();
    const peer = joinBroadcastRoom(roomOf(code), crypto.randomUUID());
    const seen: string[] = [];
    peer.onPeerJoin((id) => seen.push(`+${id}`));
    peer.onPeerLeave((id) => seen.push(`-${id}`));
    const raw = new BroadcastChannel(channelOf(code));
    raw.postMessage({ kind: "hello", from: "doomed" });
    await settleQuiet(channelOf(code));
    vi.advanceTimersByTime(PEER_TIMEOUT_MS - HEARTBEAT_MS);
    expect(seen).toEqual(["+doomed"]);
    vi.advanceTimersByTime(HEARTBEAT_MS);
    expect(seen).toEqual(["+doomed", "-doomed"]);
    vi.advanceTimersByTime(PEER_TIMEOUT_MS);
    expect(seen).toEqual(["+doomed", "-doomed"]);
    await peer.leave();
    raw.close();
  });

  it("keeps a peer that goes on saying hello", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    const code = freshCode();
    const [a, b] = [
      joinBroadcastRoom(roomOf(code), crypto.randomUUID()),
      joinBroadcastRoom(roomOf(code), crypto.randomUUID()),
    ];
    const seen: string[] = [];
    a.onPeerLeave((id) => seen.push(`-${id}`));
    for (let beat = 0; beat < 5; beat++) {
      vi.advanceTimersByTime(HEARTBEAT_MS);
      await settleQuiet(channelOf(code));
    }
    expect(seen).toEqual([]);
    await b.leave();
    await settleQuiet(channelOf(code));
    expect(seen).toEqual([`-${b.selfId}`]);
    await a.leave();
  });

  it("keeps its peers through its own stall, and still sees a dead one go (#4146)", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    const code = freshCode();
    const peer = joinBroadcastRoom(roomOf(code), crypto.randomUUID());
    const seen: string[] = [];
    peer.onPeerJoin((id) => seen.push(`+${id}`));
    peer.onPeerLeave((id) => seen.push(`-${id}`));
    const raw = new BroadcastChannel(channelOf(code));
    raw.postMessage({ kind: "hello", from: "busy" });
    await settleQuiet(channelOf(code));
    // The page hangs past the timeout; its heartbeat runs before the
    // hellos queued meanwhile reach it.
    vi.setSystemTime(Date.now() + 2 * PEER_TIMEOUT_MS);
    vi.advanceTimersByTime(HEARTBEAT_MS);
    expect(seen).toEqual(["+busy"]);
    // Silent after it, the peer is gone on time.
    vi.advanceTimersByTime(PEER_TIMEOUT_MS);
    expect(seen).toEqual(["+busy", "-busy"]);
    await peer.leave();
    raw.close();
  });

  it("parses each frame kind and refuses the rest", () => {
    expect(parseFrame({ kind: "hello", from: "a", extra: 1 })).toEqual({
      kind: "hello",
      from: "a",
    });
    expect(parseFrame({ kind: "hello-back", from: "a", to: "b" })).toEqual({
      kind: "hello-back",
      from: "a",
      to: "b",
    });
    expect(parseFrame({ kind: "hello-back", from: "a" })).toBeUndefined();
    expect(parseFrame({ kind: "bye", from: "a" })).toEqual({ kind: "bye", from: "a" });
    expect(parseFrame({ kind: "msg", from: "a", channel: "intent", text: "1" })).toBeUndefined();
    expect(
      parseFrame({ kind: "msg", from: "a", to: null, channel: "intent", data: 1 }),
    ).toBeUndefined();
    expect(parseFrame({ kind: "wave", from: "a" })).toBeUndefined();
    expect(parseFrame(null)).toBeUndefined();
  });
});
