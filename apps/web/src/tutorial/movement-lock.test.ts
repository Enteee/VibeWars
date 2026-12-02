import type { ClientIntent } from "@vibewars/game-protocol";
import { describe, expect, it } from "vitest";

import { UNFREEZE_LINE, createMovementLock } from "./movement-lock.js";

const KEYS: ClientIntent = { kind: "move", dirX: 0, dirY: -1 };
const CLICK: ClientIntent = { kind: "walk-to", x: 10, y: 20, layer: 0 };
const WALKING: readonly ClientIntent[] = [KEYS, CLICK];
const OTHERS: readonly ClientIntent[] = [
  { kind: "use-skill", slot: 0 },
  { kind: "target", targetSessionId: "tutor" },
  { kind: "stop" },
];

describe("createMovementLock (#3970, #4588)", () => {
  it("drops walking, by keys or by a click, from the first frame of a frozen start", () => {
    const lock = createMovementLock(true);
    for (const intent of WALKING) {
      expect(lock.drops(intent)).toBe(true);
    }
  });

  it("passes casting, targeting and stopping while frozen", () => {
    const lock = createMovementLock(true);
    for (const intent of OTHERS) {
      expect(lock.drops(intent)).toBe(false);
    }
  });

  it("stays frozen through every line but the step-in's intro, and lifts on it", () => {
    const lock = createMovementLock(true);
    for (const line of [undefined, "tutorial.look.intro", "tutorial.look.praise"] as const) {
      lock.hear(line);
      expect(lock.drops(KEYS)).toBe(true);
    }
    lock.hear(UNFREEZE_LINE);
    for (const intent of WALKING) {
      expect(lock.drops(intent)).toBe(false);
    }
    // Lifted for good: a later line does not freeze the player again.
    lock.hear("tutorial.look.intro");
    expect(lock.drops(CLICK)).toBe(false);
  });

  it("passes everything on a start that is not frozen", () => {
    const lock = createMovementLock(false);
    for (const intent of [...WALKING, ...OTHERS]) {
      expect(lock.drops(intent)).toBe(false);
    }
  });
});

describe("a move held through the freeze (#4623)", () => {
  const RIGHT: ClientIntent = { kind: "move", dirX: 1, dirY: -1 };

  it("is handed back on the frame the freeze lifts", () => {
    const lock = createMovementLock(true);
    expect(lock.drops(KEYS)).toBe(true);
    expect(lock.hear("tutorial.look.intro")).toBeUndefined();
    expect(lock.hear(UNFREEZE_LINE)).toEqual(KEYS);
  });

  it("is forgotten once the key is let go", () => {
    const lock = createMovementLock(true);
    lock.drops(KEYS);
    expect(lock.drops({ kind: "stop" })).toBe(false);
    expect(lock.hear(UNFREEZE_LINE)).toBeUndefined();
  });

  it("is the last direction held", () => {
    const lock = createMovementLock(true);
    lock.drops(KEYS);
    lock.drops(RIGHT);
    expect(lock.hear(UNFREEZE_LINE)).toEqual(RIGHT);
  });

  it("is handed back once", () => {
    const lock = createMovementLock(true);
    lock.drops(KEYS);
    lock.hear(UNFREEZE_LINE);
    expect(lock.hear(UNFREEZE_LINE)).toBeUndefined();
  });

  it("is never a click", () => {
    const lock = createMovementLock(true);
    expect(lock.drops(CLICK)).toBe(true);
    expect(lock.hear(UNFREEZE_LINE)).toBeUndefined();
  });

  it("is nothing when no key was held", () => {
    expect(createMovementLock(true).hear(UNFREEZE_LINE)).toBeUndefined();
    expect(createMovementLock(false).hear(UNFREEZE_LINE)).toBeUndefined();
  });
});
