import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readQueueEntry, seatQueued } from "./queue-entry.js";

const broken = () => Promise.reject(new Error("UnknownError"));

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("entering the queue (#5815)", () => {
  const steps = () => ({
    load: vi.fn(() => Promise.resolve<string | undefined>("stored")),
    readEntrant: vi.fn(() => Promise.resolve("entrant")),
    closeLobby: vi.fn(() => Promise.resolve()),
    leaveFinished: vi.fn(() => Promise.resolve()),
  });

  it("reads the character, then closes the lobby", async () => {
    const entry = steps();
    expect(await readQueueEntry(entry)).toEqual({
      kind: "ready",
      stored: "stored",
      entrant: "entrant",
    });
    expect(entry.closeLobby).toHaveBeenCalledTimes(1);
    expect(entry.leaveFinished).not.toHaveBeenCalled();
  });

  it.each([
    { kind: "gone", load: () => Promise.resolve(undefined) },
    { kind: "failed", load: broken },
  ])("$kind: leaves only a finished match's lobby, once", async ({ kind, load }) => {
    const entry = { ...steps(), load };
    expect(await readQueueEntry(entry)).toEqual({ kind });
    expect(entry.closeLobby).not.toHaveBeenCalled();
    expect(entry.leaveFinished).toHaveBeenCalledTimes(1);

    const stuck = { ...steps(), load, leaveFinished: vi.fn(broken) };
    expect(await readQueueEntry(stuck)).toEqual({ kind });
    expect(stuck.leaveFinished).toHaveBeenCalledTimes(1);
  });

  it("fails, not rejects, when the lobby does not close", async () => {
    expect(await readQueueEntry({ ...steps(), closeLobby: broken })).toEqual({ kind: "failed" });
  });
});

describe("the queue's lobby seats the player (#5815)", () => {
  const queued = (load: () => Promise<string | undefined>, stillQueued = true) => ({
    load,
    readEntrant: () => Promise.resolve("entrant"),
    stillQueued: () => stillQueued,
    seat: vi.fn(),
    leave: vi.fn(),
    drop: vi.fn(),
  });

  it("seats the character as it is now", async () => {
    const lobby = queued(() => Promise.resolve("stored"));
    await seatQueued(lobby);
    expect(lobby.seat).toHaveBeenCalledExactlyOnceWith("stored", "entrant");
    expect(lobby.leave).not.toHaveBeenCalled();
    expect(lobby.drop).not.toHaveBeenCalled();
  });

  it.each([
    { why: "unreadable", load: broken },
    { why: "deleted", load: () => Promise.resolve(undefined) },
  ])("leaves the lobby once and drops to the menu: $why", async ({ why, load }) => {
    const lobby = queued(load);
    await seatQueued(lobby);
    expect(lobby.leave).toHaveBeenCalledTimes(1);
    expect(lobby.drop).toHaveBeenCalledExactlyOnceWith(why);
    expect(lobby.seat).not.toHaveBeenCalled();
  });

  it.each([broken, () => Promise.resolve("stored")])(
    "only leaves the lobby once the player has moved on",
    async (load) => {
      const lobby = queued(load, false);
      await seatQueued(lobby);
      expect(lobby.leave).toHaveBeenCalledTimes(1);
      expect(lobby.drop).not.toHaveBeenCalled();
      expect(lobby.seat).not.toHaveBeenCalled();
    },
  );
});
