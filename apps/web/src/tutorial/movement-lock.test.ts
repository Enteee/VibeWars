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
