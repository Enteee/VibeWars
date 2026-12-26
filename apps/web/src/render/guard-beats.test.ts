import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import {
  BackfireBeats,
  FiredBeats,
  GUARD_BEAT_SECONDS,
  GuardBeats,
  SPENT_END_SECONDS,
  ReleasedEnds,
  SpentEnds,
  TURN_BEAT_SECONDS,
  TurnBeats,
} from "./guard-beats.js";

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

  it("takes no beat from an out-of-sequence miss, and keeps an earlier one (#5686)", () => {
    const beats = new GuardBeats();
    beats.add(
      message([{ kind: "attack-missed", targetId: "ally", reason: "out-of-sequence" }]),
      10,
    );
    expect(beats.beatOf("ally", 10)).toBeUndefined();
    beats.add(message([{ kind: "attack-missed", targetId: "ally" }]), 11);
    beats.add(
      message([{ kind: "attack-missed", targetId: "ally", reason: "out-of-sequence" }]),
      11.1,
    );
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

  it("keeps an interrupt a guard paid Energy to hold as held, on the body that paid (#5461)", () => {
    const beats = new GuardBeats();
    beats.add(
      message([
        { kind: "energy-loss", targetId: "mesmer", amount: 5 },
        { kind: "interrupt-missed", targetId: "mesmer", refusedSkillId: null },
      ]),
      10,
    );
    expect(beats.beatOf("mesmer", 10.1)).toEqual({ kind: "held", at: 10 });
  });

  it("holds nothing for an interrupt missed with no Energy paid, or paid by another body", () => {
    const beats = new GuardBeats();
    beats.add(
      message([{ kind: "interrupt-missed", targetId: "mesmer", refusedSkillId: null }]),
      10,
    );
    expect(beats.beatOf("mesmer", 10)).toBeUndefined();
    beats.add(
      message([
        { kind: "energy-loss", targetId: "other", amount: 5 },
        { kind: "interrupt-missed", targetId: "mesmer", refusedSkillId: null },
      ]),
      10,
    );
    expect(beats.beatOf("mesmer", 10)).toBeUndefined();
    expect(beats.beatOf("other", 10)).toBeUndefined();
  });
});

describe("TurnBeats (#5394)", () => {
  it("keeps a turn on its body for 0.6 s, the later replacing the earlier", () => {
    const beats = new TurnBeats();
    beats.add(new Map([["ally", 67]]), 10);
    expect(beats.beatOf("ally", 10 + TURN_BEAT_SECONDS - 0.01)).toEqual({ amount: 67, at: 10 });
    expect(beats.beatOf("foe", 10)).toBeUndefined();
    beats.add(new Map([["ally", 0]]), 10.2);
    expect(beats.beatOf("ally", 10.3)).toEqual({ amount: 0, at: 10.2 });
  });

  it("drops a turn once its 0.6 s are past, and empties when cleared", () => {
    const beats = new TurnBeats();
    beats.add(new Map([["ally", 49]]), 10);
    expect(beats.beatOf("ally", 10 + TURN_BEAT_SECONDS + 0.01)).toBeUndefined();
    expect(beats.beatOf("ally", 10)).toBeUndefined();
    beats.add(new Map([["ally", 49]]), 11);
    beats.clear();
    expect(beats.beatOf("ally", 11)).toBeUndefined();
  });
});

describe("BackfireBeats (#5425)", () => {
  it("keeps a backfire on the attacker, the message's caster, not the victim it names", () => {
    const beats = new BackfireBeats();
    expect(beats.backfiredAt("foe")).toBeNull();
    beats.add(
      message([
        { kind: "damage", targetId: "foe", amount: 40, unreduced: 40, critical: false },
        { kind: "attack-backfired", targetId: "ally" },
      ]),
      10,
    );
    expect(beats.backfiredAt("foe")).toBe(10);
    expect(beats.backfiredAt("ally")).toBeNull();
    beats.add(message([{ kind: "attack-backfired", targetId: "ally" }]), 12);
    expect(beats.backfiredAt("foe")).toBe(12);
  });

  it("takes nothing from a swing that landed, and empties when cleared", () => {
    const beats = new BackfireBeats();
    beats.add(
      message([{ kind: "damage", targetId: "ally", amount: 40, unreduced: 40, critical: false }]),
      10,
    );
    expect(beats.backfiredAt("foe")).toBeNull();
    beats.add(message([{ kind: "attack-backfired", targetId: "ally" }]), 10);
    beats.clear();
    expect(beats.backfiredAt("foe")).toBeNull();
  });
});

describe("FiredBeats (E2)", () => {
  const STRIP = "assassin.dark-apostasy";
  const BLEED = "assassin.sharpen-daggers";
  const bleeding: CombatMessage["events"][number] = {
    kind: "status-applied",
    targetId: "ally",
    statusId: "bleeding",
    durationSeconds: 15,
  };

  /** `caster`'s own message under `skillId`, with `events`. */
  function fired(
    skillId: string,
    events: CombatMessage["events"],
    casterSessionId = "foe",
  ): CombatMessage {
    return { ...message(events), casterSessionId, cause: "skill", skillId, weaponId: "" };
  }

  it("keeps a strip, a cleanse of the caster and a foe's bleed, the latest each", () => {
    const beats = new FiredBeats();
    expect(beats.firedAt("foe", STRIP)).toBeNull();
    beats.add(fired(STRIP, [{ kind: "status-removed", targetId: "ally", statusId: "aegis" }]), 10);
    beats.add(
      fired("assassin.assassins-remedy", [
        { kind: "status-removed", targetId: "foe", statusId: "poison" },
      ]),
      11,
    );
    beats.add(fired(BLEED, [bleeding]), 12);
    expect(beats.firedAt("foe", STRIP)).toBe(10);
    expect(beats.firedAt("foe", "assassin.assassins-remedy")).toBe(11);
    expect(beats.firedAt("foe", BLEED)).toBe(12);
    beats.add(fired(BLEED, [bleeding]), 14);
    expect(beats.firedAt("foe", BLEED)).toBe(14);
  });

  it("takes no cast or recast, whose message applies a status to its caster", () => {
    const beats = new FiredBeats();
    const cast = fired(BLEED, [{ ...bleeding, targetId: "foe", statusId: "sharpen-daggers" }]);
    beats.add(cast, 10);
    expect(beats.firedAt("foe", BLEED)).toBeNull();
    beats.add(fired(BLEED, [bleeding]), 11);
    beats.add(cast, 12);
    expect(beats.firedAt("foe", BLEED)).toBe(11);
  });

  it("keys each by its own caster and skill", () => {
    const beats = new FiredBeats();
    beats.add(fired(BLEED, [bleeding], "rival"), 10);
    expect(beats.firedAt("rival", BLEED)).toBe(10);
    expect(beats.firedAt("foe", BLEED)).toBeNull();
    expect(beats.firedAt("ally", BLEED)).toBeNull();
    expect(beats.firedAt("rival", STRIP)).toBeNull();
  });

  it("ignores a swing, and empties when cleared", () => {
    const beats = new FiredBeats();
    beats.add({ ...fired(BLEED, [bleeding]), cause: "weapon" }, 10);
    expect(beats.firedAt("foe", BLEED)).toBeNull();
    beats.add(fired(BLEED, [bleeding]), 10);
    beats.clear();
    expect(beats.firedAt("foe", BLEED)).toBeNull();
  });
});

describe("SpentEnds (#5476)", () => {
  /** A skill's own message by `foe`, with `events`. */
  function used(skillId: string, events: CombatMessage["events"]): CombatMessage {
    return { ...message(events), cause: "skill", skillId, weaponId: "" };
  }

  it("keeps the skill whose use ended a status, on that body and status, for 500 ms", () => {
    const ends = new SpentEnds();
    ends.add(
      used("mesmer.empathy", [{ kind: "status-expired", targetId: "foe", statusId: "echo" }]),
      10,
    );
    expect(ends.of("foe", "echo", 10)).toBe("mesmer.empathy");
    expect(ends.of("foe", "echo", 9.9)).toBe("mesmer.empathy");
    expect(ends.of("foe", "echo", 10 + SPENT_END_SECONDS - 0.01)).toBe("mesmer.empathy");
    expect(ends.of("foe", "echo", 10 + SPENT_END_SECONDS)).toBeNull();
    expect(ends.of("foe", "arcane-echo", 10)).toBeNull();
    expect(ends.of("ally", "echo", 10)).toBeNull();
  });

  it("keeps a swing's end as one by a swing, never a skill's, for 500 ms (#5485)", () => {
    const ends = new SpentEnds();
    ends.add(
      message([{ kind: "status-expired", targetId: "foe", statusId: "enraging-charge" }]),
      10,
    );
    expect(ends.bySwing("foe", "enraging-charge", 10)).toBe(true);
    expect(ends.bySwing("foe", "enraging-charge", 10 + SPENT_END_SECONDS - 0.01)).toBe(true);
    expect(ends.bySwing("foe", "enraging-charge", 10 + SPENT_END_SECONDS)).toBe(false);
    expect(ends.of("foe", "enraging-charge", 10)).toBeNull();
    expect(ends.bySwing("ally", "enraging-charge", 10)).toBe(false);
    ends.add(
      used("warrior.power-attack", [
        { kind: "status-expired", targetId: "foe", statusId: "enraging-charge" },
      ]),
      11,
    );
    expect(ends.of("foe", "enraging-charge", 11)).toBe("warrior.power-attack");
    expect(ends.bySwing("foe", "enraging-charge", 11)).toBe(false);
  });

  it("takes no strip, and empties when cleared", () => {
    const ends = new SpentEnds();
    ends.add(message([{ kind: "status-removed", targetId: "foe", statusId: "echo" }]), 10);
    ends.add(
      used("mesmer.empathy", [{ kind: "status-removed", targetId: "foe", statusId: "echo" }]),
      10,
    );
    expect(ends.of("foe", "echo", 10)).toBeNull();
    expect(ends.bySwing("foe", "echo", 10)).toBe(false);
    ends.add(message([{ kind: "status-expired", targetId: "foe", statusId: "echo" }]), 10);
    ends.add(
      used("mesmer.empathy", [{ kind: "status-expired", targetId: "foe", statusId: "echo" }]),
      10,
    );
    ends.clear();
    expect(ends.of("foe", "echo", 10)).toBeNull();
    expect(ends.bySwing("foe", "echo", 10)).toBe(false);
  });
});

describe("ReleasedEnds (#5994)", () => {
  const SCYTHE = "dervish.wounding-strike";
  /** `her` using `SCYTHE`, which took `dust-cloak` off `targetId`. */
  function took(targetId: string, at: Partial<CombatMessage> = {}): CombatMessage {
    return {
      ...message([{ kind: "status-removed", targetId, statusId: "dust-cloak" }]),
      casterSessionId: "her",
      cause: "skill",
      skillId: SCYTHE,
      weaponId: "",
      ...at,
    };
  }

  it("keeps the skill by which a body took its own status off, for 500 ms", () => {
    const ends = new ReleasedEnds();
    ends.add(took("her"), 10);
    expect(ends.of("her", "dust-cloak", 9.9)).toBe(SCYTHE);
    expect(ends.of("her", "dust-cloak", 10 + SPENT_END_SECONDS - 0.01)).toBe(SCYTHE);
    expect(ends.of("her", "dust-cloak", 10 + SPENT_END_SECONDS)).toBeNull();
    expect(ends.of("her", "mirage-cloak", 10)).toBeNull();
    expect(ends.of("foe", "dust-cloak", 10)).toBeNull();
    ends.clear();
    expect(ends.of("her", "dust-cloak", 10)).toBeNull();
  });

  it("takes no strip by another, no run-out, no use and no swing", () => {
    const ends = new ReleasedEnds();
    ends.add(took("her", { casterSessionId: "foe" }), 10);
    ends.add(took("foe"), 10);
    ends.add(took("her", { cause: "weapon" }), 10);
    ends.add(
      took("her", {
        events: [{ kind: "status-expired", targetId: "her", statusId: "dust-cloak" }],
      }),
      10,
    );
    expect(ends.of("her", "dust-cloak", 10)).toBeNull();
    expect(ends.of("foe", "dust-cloak", 10)).toBeNull();
  });
});
