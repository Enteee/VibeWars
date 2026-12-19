import type { StatusId } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import {
  MAX_LOCKS,
  STEALS,
  STEAL_RIDE_SECONDS,
  SkillLocks,
  type LockEntry,
} from "./skill-locks.js";

type Event = CombatMessage["events"][number];

function disabled(targetId: string, seconds: number, skillId = "x.skill"): Event {
  return { kind: "skill-disabled", targetId, skillId, seconds };
}

function interrupted(targetId: string): Event {
  return { kind: "interrupted", targetId, skillId: "x.cast" };
}

/** A message `skillId` cast by `me`, with `events`. */
function message(skillId: string, events: readonly Event[], casterSessionId = "me"): CombatMessage {
  return {
    casterSessionId,
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  };
}

/** What `actorId` wears at `clock`, alive, as plain copies. */
function wornBy(locks: SkillLocks, actorId: string, clock: number): LockEntry[] {
  return [...locks.worn(actorId, false, clock)];
}

describe("the lock map (#5373)", () => {
  it("makes an entry from a skill-disabled event, with its seconds on the match clock", () => {
    const locks = new SkillLocks();
    locks.add(message("mesmer.power-lock", [interrupted("them"), disabled("them", 8)]), 20);
    expect(wornBy(locks, "them", 20)).toEqual([
      {
        actorId: "them",
        skillId: "mesmer.power-lock",
        startedAt: 20,
        endsAt: 28,
        shape: "lock",
        snap: true,
        ticks: 0,
        elite: false,
      },
    ]);
    expect(wornBy(locks, "me", 20)).toEqual([]);
  });

  it("expires on the clock alone, and empties as it does", () => {
    const locks = new SkillLocks();
    locks.add(message("mesmer.power-lock", [disabled("them", 5)]), 10);
    expect(wornBy(locks, "them", 14.9)).toHaveLength(1);
    expect(wornBy(locks, "them", 15)).toEqual([]);
    expect(locks.empty).toBe(true);
  });

  it("ignores a message with no disable", () => {
    const locks = new SkillLocks();
    locks.add(message("mesmer.power-leak", [interrupted("them")]), 10);
    expect(locks.empty).toBe(true);
  });

  it("takes the shape from the message's skill, never the set it disabled", () => {
    const shapeOf = (skillId: string, events: readonly Event[], actorId = "them"): LockEntry => {
      const locks = new SkillLocks();
      locks.add(message(skillId, events), 0);
      const [entry] = wornBy(locks, actorId, 0);
      if (entry === undefined) {
        throw new Error(`${skillId} made no mark on ${actorId}`);
      }
      return entry;
    };
    // Power Block disabled one skill (the attribute's others were recharging): still the fan.
    expect(shapeOf("mesmer.power-block", [disabled("them", 6)]).shape).toBe("fan");
    expect(shapeOf("mesmer.blackout", [disabled("them", 4), disabled("me", 5)]).shape).toBe(
      "shutter",
    );
    expect(
      shapeOf("mesmer.blackout", [disabled("them", 4), disabled("me", 5)], "me"),
    ).toMatchObject({ shape: "shutter", endsAt: 5 });
    const psychic = [
      interrupted("them"),
      disabled("them", 9),
      disabled("me", 8),
      disabled("me", 8),
    ];
    expect(shapeOf("mesmer.psychic-distraction", psychic)).toMatchObject({
      shape: "lock",
      snap: true,
      elite: true,
    });
    expect(shapeOf("mesmer.psychic-distraction", psychic, "me")).toMatchObject({
      shape: "notched",
      snap: false,
    });
    expect(
      shapeOf("mesmer.signet-of-distraction", [
        interrupted("them"),
        disabled("them", 3),
        disabled("them", 3),
        disabled("them", 3),
      ]),
    ).toMatchObject({ shape: "lock", ticks: 3, snap: true });
    expect(shapeOf("mesmer.power-lock", [disabled("them", 6)]).ticks).toBe(0);
    for (const skillId of ["mesmer.arcane-thievery", "mesmer.arcane-larceny"]) {
      expect(shapeOf(skillId, [disabled("them", 6)])).toMatchObject({ shape: "lock", snap: false });
    }
    expect(
      shapeOf("mesmer.simple-thievery", [interrupted("them"), disabled("them", 6)]),
    ).toMatchObject({ shape: "lock", snap: true, elite: true });
    // Another profession's disable, and a flash lockout on its own user: a plain lock.
    expect(shapeOf("warrior.distracting-blow", [disabled("them", 20)])).toMatchObject({
      shape: "lock",
      snap: false,
    });
    // A Steel disable (#5488): the pane plain, the pin has said "interrupted".
    for (const skillId of ["ranger.distracting-shot", "ranger.magebane-shot"]) {
      expect(shapeOf(skillId, [interrupted("them"), disabled("them", 20)])).toMatchObject({
        shape: "lock",
        snap: false,
      });
    }
    expect(shapeOf("mesmer.power-lock", [interrupted("them"), disabled("them", 6)]).snap).toBe(
      true,
    );
    expect(shapeOf("monk.some-flash", [disabled("me", 1), disabled("me", 1)], "me")).toMatchObject({
      shape: "lock",
      ticks: 0,
    });
  });

  it("seals Humility's foe and shutters its caster, the caster alone with no elite taken (#5466)", () => {
    const humility = "mesmer.signet-of-humility";
    const locks = new SkillLocks();
    locks.add(message(humility, [disabled("them", 13), disabled("me", 4)]), 10);
    expect(wornBy(locks, "them", 10)).toMatchObject([
      { shape: "sealed", snap: false, elite: false, endsAt: 23 },
    ]);
    expect(wornBy(locks, "me", 10)).toMatchObject([{ shape: "shutter", endsAt: 14 }]);
    const alone = new SkillLocks();
    alone.add(message(humility, [disabled("me", 4)]), 10);
    expect(wornBy(alone, "them", 10)).toEqual([]);
    expect(wornBy(alone, "me", 10)).toMatchObject([{ shape: "shutter" }]);
  });

  it("gives Spell Shield's and Peace and Harmony's own price the banked hand, for its seconds (#5436)", () => {
    const locks = new SkillLocks();
    locks.add(message("monk.spell-shield", [disabled("me", 4.8), disabled("me", 4.8)]), 10);
    expect(wornBy(locks, "me", 10)).toMatchObject([
      { skillId: "monk.spell-shield", shape: "banked", startedAt: 10, endsAt: 14.8 },
    ]);
    const harmony = new SkillLocks();
    harmony.add(message("monk.peace-and-harmony", [disabled("me", 20)]), 3);
    expect(wornBy(harmony, "me", 3)).toMatchObject([
      { shape: "banked", startedAt: 3, endsAt: 23, elite: true },
    ]);
  });

  it("makes one mark per body per message, at the longest of its disables", () => {
    const locks = new SkillLocks();
    locks.add(
      message("mesmer.power-block", [
        interrupted("them"),
        disabled("them", 6, "a"),
        disabled("them", 6, "b"),
        disabled("them", 7, "c"),
        disabled("other", 6, "a"),
      ]),
      0,
    );
    expect(wornBy(locks, "them", 0)).toHaveLength(1);
    expect(wornBy(locks, "them", 0)[0]?.endsAt).toBe(7);
    expect(wornBy(locks, "other", 0)).toHaveLength(1);
  });

  it("stacks marks from separate messages, the newest last, to the study's stack", () => {
    const locks = new SkillLocks();
    for (let index = 0; index < MAX_LOCKS + 2; index += 1) {
      locks.add(message("mesmer.power-lock", [disabled("them", 10 + index)]), index);
    }
    const worn = wornBy(locks, "them", MAX_LOCKS + 2);
    expect(worn).toHaveLength(MAX_LOCKS);
    expect(worn.map((entry) => entry.startedAt)).toEqual([2, 3, 4]);
  });

  it("gives the caster a borrowed pane for the thieveries only, for the same seconds", () => {
    for (const skillId of [
      "mesmer.arcane-thievery",
      "mesmer.arcane-larceny",
      "mesmer.simple-thievery",
    ]) {
      const locks = new SkillLocks();
      locks.add(message(skillId, [disabled("them", 12)]), 3);
      expect(wornBy(locks, "me", 3), skillId).toEqual([
        {
          actorId: "me",
          skillId,
          startedAt: 3,
          endsAt: 15,
          shape: "borrowed",
          snap: false,
          ticks: 0,
          elite: skillId === "mesmer.simple-thievery",
          borrowedFrom: "them",
        },
      ]);
    }
    for (const skillId of ["mesmer.power-lock", "mesmer.psychic-distraction", "mesmer.blackout"]) {
      const locks = new SkillLocks();
      locks.add(message(skillId, [disabled("them", 12)]), 3);
      expect(wornBy(locks, "me", 3), skillId).toEqual([]);
    }
  });

  it("gives a steal's caster a 20 s borrowed pane once the copy has ridden home (#5455)", () => {
    const removed = (targetId: string, statusId: StatusId): Event => ({
      kind: "status-removed",
      targetId,
      statusId,
    });
    for (const skillId of STEALS) {
      const locks = new SkillLocks();
      locks.add(message(skillId, [removed("them", "guardian")]), 3);
      expect(wornBy(locks, "me", 3), skillId).toEqual([
        {
          actorId: "me",
          skillId,
          startedAt: 3 + STEAL_RIDE_SECONDS,
          endsAt: 23,
          shape: "borrowed",
          snap: false,
          ticks: 0,
          elite: false,
          stolen: "enchantment",
        },
      ]);
      expect(wornBy(locks, "them", 3), skillId).toEqual([]);
    }
    // A hex mended off an ally: the pane is the caster's, hex-lined; its
    // wearer, not the ally, is whom the scene dots the team against.
    const mend = new SkillLocks();
    mend.add(message("mesmer.inspired-hex", [removed("ally", "faintheartedness")]), 0);
    expect(wornBy(mend, "me", 0).map((entry) => [entry.actorId, entry.stolen])).toEqual([
      ["me", "hex"],
    ]);
    expect(wornBy(mend, "ally", 0)).toEqual([]);
    // Nothing removed, nothing held; nor for a removal that is not a steal.
    const clean = new SkillLocks();
    clean.add(message("mesmer.inspired-enchantment", []), 0);
    clean.add(message("mesmer.drain-enchantment", [removed("them", "guardian")]), 0);
    expect(wornBy(clean, "me", 0)).toEqual([]);
  });

  it("holds one borrowed pane at a time, the newest", () => {
    const locks = new SkillLocks();
    locks.add(message("mesmer.arcane-thievery", [disabled("a", 12)]), 0);
    locks.add(message("mesmer.arcane-thievery", [disabled("b", 12)]), 1);
    expect(wornBy(locks, "me", 1).map((entry) => entry.borrowedFrom)).toEqual(["b"]);
  });

  it("draws nothing on a dead body, and keeps it for when it stands", () => {
    const locks = new SkillLocks();
    locks.add(message("mesmer.power-lock", [disabled("them", 10)]), 0);
    expect(locks.worn("them", true, 1)).toEqual([]);
    expect(locks.worn("them", false, 2)).toHaveLength(1);
  });

  it("empties when cleared", () => {
    const locks = new SkillLocks();
    locks.add(message("mesmer.power-lock", [disabled("them", 10)]), 30);
    locks.clear();
    expect(locks.empty).toBe(true);
  });

  it("allocates nothing to read: the same array, frame after frame", () => {
    const locks = new SkillLocks();
    locks.add(message("mesmer.power-lock", [disabled("them", 10)]), 0);
    expect(locks.worn("them", false, 1)).toBe(locks.worn("them", false, 2));
  });
});
