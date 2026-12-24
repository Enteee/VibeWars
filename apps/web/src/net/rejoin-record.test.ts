import { describe, expect, it } from "vitest";

import { clearRejoinRecord, takeRejoinRecord, writeRejoinRecord } from "./rejoin-record.js";

function memoryStorage(): Pick<Storage, "getItem" | "setItem" | "removeItem"> & {
  readonly items: Map<string, string>;
} {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
    removeItem: (key) => {
      items.delete(key);
    },
  };
}

const seat = {
  code: "amber-fox-12",
  hostId: "host-peer",
  matchId: "match-1",
  playerId: "player-1",
  lobbyToken: "lobby-secret",
  matchToken: "match-secret",
};

/** `seat` as its page goes, held until 1000 ms. */
const held = { ...seat, expiresAt: 1000 };

describe("the rejoin record (#4110)", () => {
  it("comes back as written, until its hold is over", () => {
    const storage = memoryStorage();
    writeRejoinRecord(held, storage);
    expect(takeRejoinRecord(999, storage)).toEqual(held);
  });

  it("is taken again as it was once written back, its hold no longer (#5874)", () => {
    const storage = memoryStorage();
    writeRejoinRecord(held, storage);
    const taken = takeRejoinRecord(500, storage);
    if (taken === undefined || taken === "failed") {
      throw new Error("the record was not there to take");
    }
    writeRejoinRecord(taken, storage);
    expect(takeRejoinRecord(999, storage)).toEqual(held);
    writeRejoinRecord(taken, storage);
    expect(takeRejoinRecord(1000, storage)).toBe("failed");
  });

  it("is taken once: the read deletes it", () => {
    const storage = memoryStorage();
    writeRejoinRecord(held, storage);
    expect(takeRejoinRecord(1, storage)).toBeDefined();
    expect(storage.items.size).toBe(0);
    expect(takeRejoinRecord(1, storage)).toBeUndefined();
  });

  it("has failed once the window is over, to be told once, and is deleted", () => {
    const storage = memoryStorage();
    writeRejoinRecord(held, storage);
    expect(takeRejoinRecord(1000, storage)).toBe("failed");
    expect(storage.items.size).toBe(0);
  });

  it("is left alone with no hold yet, as its page is still in the match (#4329)", () => {
    const storage = memoryStorage();
    writeRejoinRecord({ ...seat, expiresAt: null }, storage);
    expect(JSON.parse([...storage.items.values()][0] ?? "")).toEqual({ ...seat, expiresAt: null });
    expect(takeRejoinRecord(1, storage)).toBeUndefined();
    expect(storage.items.size).toBe(1);
  });

  it("gets its hold as the page goes, written again over the match's entry (#4329)", () => {
    const storage = memoryStorage();
    writeRejoinRecord({ ...seat, expiresAt: null }, storage);
    writeRejoinRecord(held, storage);
    expect(takeRejoinRecord(1, storage)).toEqual(held);
  });

  it.each([
    ["not JSON", "{"],
    ["not an object", "[]"],
    ["a field missing", JSON.stringify({ ...seat, matchToken: undefined, expiresAt: 9e15 })],
    ["an empty field", JSON.stringify({ ...seat, code: "", expiresAt: 9e15 })],
    ["a field of the wrong type", JSON.stringify({ ...seat, expiresAt: "9e15" })],
    ["a field too many", JSON.stringify({ ...seat, expiresAt: 9e15, extra: "x" })],
  ])("has failed, and is deleted, when malformed: %s", (_, raw) => {
    const storage = memoryStorage();
    writeRejoinRecord(held, storage);
    const [key] = [...storage.items.keys()];
    storage.items.set(key ?? "", raw);
    expect(takeRejoinRecord(1, storage)).toBe("failed");
    expect(storage.items.size).toBe(0);
  });

  it("is gone once cleared", () => {
    const storage = memoryStorage();
    writeRejoinRecord(held, storage);
    clearRejoinRecord(storage);
    expect(takeRejoinRecord(1, storage)).toBeUndefined();
  });
});
