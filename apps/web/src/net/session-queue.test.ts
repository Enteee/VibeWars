import {
  NO_GUILD,
  createMemoryBoard,
  type PlayerKey,
  type QueueState,
} from "@vibewars/game-session";
import { afterEach, describe, expect, it, vi } from "vitest";

import { enterQueue } from "./session.js";
import type * as Transport from "./transport/index.js";
import type * as TurnConfig from "./transport/turn-config.js";

/** A NAT check that never comes back, as on a page whose STUN is slow. */
vi.mock("./transport/index.js", async (original) => ({
  ...(await original<typeof Transport>()),
  checkTransportNat: () => new Promise<boolean>(() => undefined),
  joinQueueBoard: () => ({
    board: createMemoryBoard().board(),
    newTicketKey: () => ({ ticketId: "a".repeat(64), sign: () => "b".repeat(128) }),
    close: () => undefined,
  }),
}));
vi.mock("./transport/host-clock.js", () => ({ startHostClock: () => () => undefined }));
vi.mock("./transport/turn-config.js", async (importOriginal) => ({
  ...(await importOriginal<typeof TurnConfig>()),
  loadRelay: () => undefined,
  loadOwnTurnConfig: () => undefined,
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

/** No lobby is met and no match is played here, so the key never signs (#2706). */
const PLAYER_KEY: PlayerKey = {
  pubkey: "ab".repeat(32),
  signLobbyProof: () => {
    throw new Error("no lobby is met");
  },
  signHostProof: () => {
    throw new Error("no lobby is met");
  },
  signRankedStart: () => {
    throw new Error("no match is played");
  },
  signRankedResult: () => {
    throw new Error("no match is played");
  },
  signCosmetics: () => {
    throw new Error("no lobby is met");
  },
};

describe("entering the Random Arena queue (#2090)", () => {
  it("says searching at once, before the NAT check is in", () => {
    vi.stubGlobal("window", new EventTarget());
    const states: QueueState[] = [];
    const place = enterQueue(
      "random-arena-2v2",
      null,
      0,
      null,
      "Pyro",
      NO_GUILD,
      PLAYER_KEY,
      "char-1",
      {
        onState: (state) => states.push(state),
        onLobby: () => undefined,
        onRefused: () => undefined,
        onEnterFailed: () => undefined,
        onPartyGone: () => undefined,
        onRankedConfirming: () => undefined,
        onRankedCancelled: () => undefined,
        onRankedPublished: () => undefined,
      },
    );

    expect(states).toEqual([
      { kind: "searching", searching: 0, teams: 0, needed: 4, waitedMs: 0, hardNat: false },
    ]);
    place.leave();
  });
});
