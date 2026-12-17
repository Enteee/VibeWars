import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { GUARD_BEAT_SECONDS, GuardBeats } from "./guard-beats.js";

/** A swing by `foe` with `events`. */
function message(events: CombatMessage["events"]): CombatMessage {
  return {
    casterSessionId: "foe",
    cause: "weapon",
    skillId: "",
    weaponId: "sword",
    attributeId: "",
    doubleStrike: false,
    events,
  };
}

describe("GuardBeats (#5392)", () => {
  it("keeps a block or a miss on the body it struck, for 250 ms", () => {
    const beats = new GuardBeats();
    beats.add(message([{ kind: "attack-blocked", targetId: "ally" }]), 10);
    expect(beats.beatOf("ally", 10)).toEqual({ kind: "blocked", at: 10 });
    expect(beats.beatOf("ally", 10 + GUARD_BEAT_SECONDS - 0.01)).toEqual({
      kind: "blocked",
      at: 10,
    });
    expect(beats.beatOf("ally", 10 + GUARD_BEAT_SECONDS)).toBeUndefined();
    expect(beats.beatOf("foe", 10)).toBeUndefined();
    beats.add(message([{ kind: "attack-missed", targetId: "ally" }]), 11);
    expect(beats.beatOf("ally", 11.1)).toEqual({ kind: "missed", at: 11 });
  });

  it("stands for a clock before it: an end asks at its last worn frame", () => {
    const beats = new GuardBeats();
    beats.add(message([{ kind: "attack-blocked", targetId: "ally" }]), 10);
    expect(beats.beatOf("ally", 9.95)).toEqual({ kind: "blocked", at: 10 });
  });

  it("takes nothing from other events, and empties when cleared", () => {
    const beats = new GuardBeats();
    beats.add(
      message([{ kind: "damage", targetId: "ally", amount: 20, unreduced: 20, critical: false }]),
      10,
    );
    expect(beats.beatOf("ally", 10)).toBeUndefined();
    beats.add(message([{ kind: "attack-blocked", targetId: "ally" }]), 10);
    beats.clear();
    expect(beats.beatOf("ally", 10)).toBeUndefined();
  });
});
