import {
  MINIMAL_GW_INSPIRED_PVP_V1,
  MatchSimulation,
  NO_RANKS,
  type StatusId,
  unarmedResolvedEquipment,
} from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import {
  BackfireBeats,
  FiredBeats,
  GUARD_BEAT_SECONDS,
  GuardBeats,
  SPENT_END_SECONDS,
  ReleasedEnds,
  SAME_TICK_SECONDS,
  SpentEnds,
  StoppedKnockdowns,
  SwingHits,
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

describe("SwingHits (#6018)", () => {
  const blow = (targetId: string) =>
    ({ kind: "damage", targetId, amount: 20, unreduced: 20, critical: false }) as const;
  const used = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    ...message(events),
    cause: "skill",
    skillId,
    weaponId: "",
  });

  it("tells the one body a swing struck beside the others, and none when it is not one", () => {
    const swings = new SwingHits();
    swings.add(message([blow("a"), blow("b"), blow("c"), blow("foe")]), 10);
    expect(swings.struckBeside("foe", ["b", "c"], 10)).toBe("a");
    expect(swings.struckBeside("foe", ["a", "c"], 10)).toBe("b");
    expect(swings.struckBeside("foe", ["c"], 10)).toBeUndefined();
    expect(swings.struckBeside("foe", ["a", "b", "c"], 10)).toBeUndefined();
    expect(swings.struckBeside("ally", ["b", "c"], 10)).toBeUndefined();
  });

  it("keeps a swing for its own tick alone, and joins two messages of it", () => {
    const swings = new SwingHits();
    swings.add(message([blow("a")]), 10);
    expect(swings.struckBeside("foe", ["b"], 10 + SAME_TICK_SECONDS)).toBeUndefined();
    swings.add(message([blow("b")]), 10);
    expect(swings.struckBeside("foe", ["b"], 10)).toBe("a");
    swings.add(message([blow("b")]), 11);
    expect(swings.struckBeside("foe", ["a"], 11)).toBe("b");
    swings.clear();
    expect(swings.struckBeside("foe", ["a"], 11)).toBeUndefined();
  });

  it("takes an attack skill's blow as a swing's, and no other skill's", () => {
    const swings = new SwingHits();
    swings.add(used("dervish.wearying-strike", [blow("a")]), 10);
    swings.add(used("dervish.sand-shards", [blow("b")]), 10);
    expect(swings.struckBeside("foe", ["b"], 10)).toBe("a");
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

  it("lists the statuses a skill's use ended on a body, for 500 ms (#5990)", () => {
    const ends = new SpentEnds();
    const expired = (statusId: StatusId, targetId = "foe") =>
      ({ kind: "status-expired", targetId, statusId }) as const;
    ends.add(used("paragon.signet-of-aggression", [expired("song-of-restoration")]), 10);
    ends.add(used("paragon.signet-of-aggression", [expired("song-of-power", "ally")]), 10);
    ends.add(used("mesmer.empathy", [expired("echo")]), 10);
    ends.add(message([expired("enraging-charge")]), 10);
    const at = (clock: number) => ends.endedBy("foe", "paragon.signet-of-aggression", clock);
    expect(at(10)).toEqual(["song-of-restoration"]);
    expect(at(10 + SPENT_END_SECONDS - 0.01)).toEqual(["song-of-restoration"]);
    expect(at(10 + SPENT_END_SECONDS)).toEqual([]);
  });

  /** The words Signet of Aggression ended on its user, who wore `worn`: a real use, as it lands. */
  function endedByUse(worn: StatusId): readonly string[] {
    const signet = "paragon.signet-of-aggression";
    const sim = new MatchSimulation({ seed: "spent-ends" });
    const user = sim.add({
      id: "me",
      team: 0,
      skillBar: [signet],
      attributeRanks: new Map(),
      equipment: unarmedResolvedEquipment(MINIMAL_GW_INSPIRED_PVP_V1.combat.armorReferenceLevel),
      spawn: { x: 100, y: 100 },
      facing: 0,
    });
    user.combatant.statuses.apply(worn, 10, "me", NO_RANKS);
    expect(sim.requestSkill("me", 0)?.check).toEqual({ ok: true });
    const ends = new SpentEnds();
    let landed: number | undefined;
    for (let tick = 0; tick < 60 && landed === undefined; tick += 1) {
      for (const { cause, skillId = "", events, atSeconds } of sim.step(1 / 30).log) {
        ends.add({ ...used(skillId, events), cause }, atSeconds);
        if (skillId === signet) {
          landed = atSeconds;
        }
      }
    }
    return ends.endedBy("me", signet, landed ?? Number.NaN);
  }

  it("lists a word the use ended, whichever skill the simulation logs the end under (#5990)", () => {
    expect(endedByUse("lyric-of-zeal")).toEqual(["lyric-of-zeal"]);
    expect(endedByUse("lyric-of-purification")).toEqual(["lyric-of-purification"]);
    expect(endedByUse("song-of-power")).toEqual(["song-of-power"]);
    expect(endedByUse("song-of-concentration")).toEqual([]);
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

describe("StoppedKnockdowns (#6017)", () => {
  const STABILITY = "fleeting-stability";
  /** `skillId` of `by` taking `STABILITY` off `targetId`. */
  function tried(
    skillId: string,
    {
      by = "foe",
      targetId = "her",
      ...at
    }: Partial<CombatMessage> & {
      readonly by?: string;
      readonly targetId?: string;
    } = {},
  ): CombatMessage {
    return {
      ...message([{ kind: "status-removed", targetId, statusId: STABILITY }]),
      casterSessionId: by,
      cause: "skill",
      skillId,
      weaponId: "",
      ...at,
    };
  }
  function stops(sent: CombatMessage, who = "her"): boolean {
    const stopped = new StoppedKnockdowns();
    stopped.add(sent, 10);
    return stopped.of(who, STABILITY, 10);
  }

  it("keeps what went in the message of a skill that knocks down, for 500 ms", () => {
    const stopped = new StoppedKnockdowns();
    stopped.add(tried("warrior.hammer-bash"), 10);
    expect(stopped.of("her", STABILITY, 9.9)).toBe(true);
    expect(stopped.of("her", STABILITY, 10 + SPENT_END_SECONDS - 0.01)).toBe(true);
    expect(stopped.of("her", STABILITY, 10 + SPENT_END_SECONDS)).toBe(false);
    expect(stopped.of("her", "dust-cloak", 10)).toBe(false);
    expect(stopped.of("foe", STABILITY, 10)).toBe(false);
    stopped.clear();
    expect(stopped.of("her", STABILITY, 10)).toBe(false);
  });

  it("finds the knockdown however deep the skill holds it", () => {
    // On a block, under a condition, and through the status the skill puts on.
    for (const skillId of [
      "warrior.irresistible-blow",
      "warrior.heavy-blow",
      "warrior.shield-bash",
    ]) {
      expect(stops(tried(skillId)), skillId).toBe(true);
    }
  });

  it("takes no strip, no run-out, no swing, and no loss to a skill of her own", () => {
    expect(stops(tried("dervish.wearying-strike"))).toBe(false);
    expect(stops(tried("dervish.pious-concentration", { by: "her" }))).toBe(false);
    // Her own knockdown is thrown at others.
    expect(stops(tried("warrior.hammer-bash", { by: "her" }))).toBe(false);
    expect(stops(tried("warrior.hammer-bash", { cause: "weapon" }))).toBe(false);
    const ranOut = { kind: "status-expired", targetId: "her", statusId: STABILITY } as const;
    expect(stops(tried("warrior.hammer-bash", { events: [ranOut] }))).toBe(false);
  });
});
