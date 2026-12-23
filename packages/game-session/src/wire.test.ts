import {
  CastState,
  MASTERLESS_TEAM,
  NO_RANKS,
  outsideMatch,
  getSkill,
  getStatusDefinition,
  type ActiveStatus,
  type GroundEffect,
  type StatusCategory,
  type StatusId,
} from "@vibewars/game-core";
import {
  MASTERLESS_WIRE_TEAM,
  MAX_LOBBY_PLAYERS,
  MAX_WIRE_STATUSES,
} from "@vibewars/game-protocol";
import { describe, expect, it } from "vitest";

import {
  WIRE_STATUS_IDS,
  groundEffectSnapshot,
  sameSkillBar,
  skillBarSlots,
  statusSnapshot,
  wear,
  wireCarried,
  wireStatuses,
  wireIdentity,
  type SeatIdentity,
} from "./wire.js";

const ORDER: readonly StatusCategory[] = [
  "condition",
  "hex",
  "enchantment",
  "form",
  "stance",
  "preparation",
  "glyph",
  "weapon-spell",
  "shout",
  "chant",
  "echo",
  "skill-effect",
  "item",
];

function status(id: StatusId, remainingSeconds: number): ActiveStatus {
  return {
    id,
    remainingSeconds,
    durationSeconds: 12,
    attacksLeft: undefined,
    spellsLeft: undefined,
    castsLeft: undefined,
    skillsLeft: undefined,
    ownSkillsLeft: undefined,
    triggersLeft: undefined,
    reflectionsLeft: undefined,
    touchFailsLeft: undefined,
    hexLengtheningLeft: false,
    stacks: 1,
    hitsLeft: undefined,
    hitsTaken: 0,
    struck: false,
    unblockableLeft: undefined,
    attacksMadeLeft: undefined,
    sourceId: "caster",
    sourceSkillId: undefined,
    ranks: NO_RANKS,
    outbreak: null,
    maintained: null,
    projected: null,
    returnPoint: null,
    stepTargetId: null,
  };
}

/** `id` maintained (#837): no end of its own. */
function maintained(id: StatusId): ActiveStatus {
  return {
    ...status(id, Infinity),
    durationSeconds: Infinity,
    maintained: { seq: 0, outOfRangeSeconds: 0 },
    projected: null,
  };
}

function rank(entry: ActiveStatus): number {
  return ORDER.indexOf(getStatusDefinition(entry.id).category);
}

describe("wireStatuses (#636)", () => {
  it("keeps 32 of 40, every condition and hex, by category, then least time left (#803)", () => {
    // One of every category first, then the rest, in reverse table order
    // with times that run against it: nothing is in place by accident, and
    // the table outgrowing 40 cannot drop a category from the test.
    const reversed = [...WIRE_STATUS_IDS, ...WIRE_STATUS_IDS].reverse();
    const firsts = ORDER.map((category) =>
      reversed.findIndex((id) => getStatusDefinition(id).category === category),
    );
    const ids = [
      ...reversed.filter((_, index) => firsts.includes(index)),
      ...reversed.filter((_, index) => !firsts.includes(index)),
    ];
    const active = ids.slice(0, 40).map((id, i) => status(id, (i * 7) % 11));
    expect(new Set(active.map(rank)).size).toBe(ORDER.length);

    const sent = wireStatuses(active);

    expect(sent).toHaveLength(MAX_WIRE_STATUSES);
    const urgent = active.filter((entry) => rank(entry) <= ORDER.indexOf("hex"));
    for (const entry of urgent) {
      expect(sent).toContain(entry);
    }
    const lowestSent = Math.max(...sent.map(rank));
    for (const dropped of active.filter((entry) => !sent.includes(entry))) {
      expect(rank(dropped)).toBeGreaterThanOrEqual(lowestSent);
      // At the cut, the one with less time left is the one kept.
      for (const kept of sent.filter((entry) => rank(entry) === rank(dropped))) {
        expect(
          kept.remainingSeconds < dropped.remainingSeconds ||
            (kept.remainingSeconds === dropped.remainingSeconds && kept.id <= dropped.id),
          `${kept.id} kept over ${dropped.id}`,
        ).toBe(true);
      }
    }
    // The ones kept go in the order applied.
    expect(sent).toEqual(active.filter((entry) => sent.includes(entry)));
  });

  it("keeps all of a few, in the order applied (#803)", () => {
    const active = [
      status("sprint", 4),
      status("regeneration", 9),
      status("malaise", 3),
      status("burning", 2),
      status("bleeding", 2),
    ];
    expect(wireStatuses(active)).toEqual(active);
    expect(wireStatuses([...active].reverse())).toEqual([...active].reverse());
  });

  it("sorts two with no end as equal, after every timed one of their rank (#837)", () => {
    const active = [
      maintained("mending"),
      maintained("regeneration"),
      ...Array.from({ length: 31 }, () => status("armor-boost", 5)),
    ];
    const sent = wireStatuses(active);
    expect(sent).toHaveLength(32);
    expect(sent.filter((entry) => entry.maintained !== null)).toHaveLength(1);
  });
});

describe("statusSnapshot (#803)", () => {
  it("ends on the match clock, at its full length, by its caster, to 0.1 s", () => {
    const burning = { ...status("burning", 2.345), durationSeconds: 6.04 };
    expect(statusSnapshot(burning, 10.01, undefined)).toEqual({
      id: "burning",
      endsAt: 12.4,
      durationSeconds: 6,
      casterId: "caster",
    });
  });

  it("never sends a duration of nothing", () => {
    const blink = { ...status("burning", 0.01), durationSeconds: 0.01 };
    expect(statusSnapshot(blink, 0, undefined).durationSeconds).toBe(0.1);
  });

  it("ends one borne while activating with its cast", () => {
    const cast = {
      remainingSeconds: 1.5,
      totalSeconds: 2,
      whileActivating: "healing-signet-armor",
    } as const;
    const borne = { ...status("healing-signet-armor", Infinity), durationSeconds: Infinity };
    expect(statusSnapshot(borne, 4, cast)).toMatchObject({ endsAt: 5.5, durationSeconds: 2 });
  });

  it("sends a maintained enchantment with no times at all (#837)", () => {
    const mending = { ...maintained("mending"), sourceId: "monk" };
    expect(statusSnapshot(mending, 4, undefined)).toEqual({
      id: "mending",
      endsAt: null,
      durationSeconds: null,
      casterId: "monk",
    });
  });

  it("sends a status with no end with no times, while its bearer casts another (#1789)", () => {
    const cast = { remainingSeconds: 1.5, totalSeconds: 2, whileActivating: undefined };
    const faithful = { ...status("faithful-intervention", Infinity), durationSeconds: Infinity };
    expect(statusSnapshot(faithful, 4, cast)).toMatchObject({
      endsAt: null,
      durationSeconds: null,
    });
  });

  it("sends a spirit's aura with no times either, while its bearer casts (#1064)", () => {
    const cast = { remainingSeconds: 1.5, totalSeconds: 2, whileActivating: undefined };
    const aura = {
      ...status("winnowing", Infinity),
      durationSeconds: Infinity,
      sourceId: "ranger/c1",
      projected: { ageSeconds: 0 },
    };
    expect(statusSnapshot(aura, 4, cast)).toEqual({
      id: "winnowing",
      endsAt: null,
      durationSeconds: null,
      casterId: "ranger/c1",
    });
  });

  it("sends Protector's Defense's projected block on an ally with no times (#5601)", () => {
    const block = {
      ...status("protectors-defense-block", Infinity),
      durationSeconds: Infinity,
      sourceId: "w",
      projected: { ageSeconds: 0 },
    };
    expect(statusSnapshot(block, 4, undefined)).toEqual({
      id: "protectors-defense-block",
      endsAt: null,
      durationSeconds: null,
      casterId: "w",
    });
  });
});

describe("groundEffectSnapshot (#1087)", () => {
  const ward: GroundEffect = {
    id: 3,
    skillId: "elementalist.ward-against-melee",
    ownerId: "ele",
    team: 1,
    position: { x: 120.5, y: 80 },
    layer: 1,
    act: {
      kind: "aura",
      aura: { statusId: "ward-against-melee", affects: "allies", radius: 109 },
    },
    durationSeconds: 17.04,
    remainingSeconds: 6.345,
    pulsed: 0,
  };

  it("sits where it was placed, on its layer, at its aura's radius, ending on the match clock to 0.1 s", () => {
    expect(groundEffectSnapshot(ward, 10.01)).toEqual({
      id: 3,
      skillId: "elementalist.ward-against-melee",
      team: 1,
      x: 120.5,
      y: 80,
      layer: 1,
      radius: 109,
      endsAt: 16.4,
      durationSeconds: 17,
    });
  });

  it("never sends a duration of nothing", () => {
    expect(groundEffectSnapshot({ ...ward, durationSeconds: 0.01 }, 0).durationSeconds).toBe(0.1);
  });

  it("draws a trap at the area its spring hits (#1105)", () => {
    const trap: GroundEffect = {
      ...ward,
      skillId: "ranger.barbed-trap",
      act: {
        kind: "trap",
        trap: {
          triggerRadius: 40,
          springsAtEnd: false,
          spring: {
            count: 1,
            everySeconds: 1,
            delaySeconds: 0,
            area: {
              radius: 81,
              origin: "caster",
              affects: "enemies",
              maxTargets: undefined,
              includesCaster: false,
            },
            effects: [],
          },
        },
      },
    };
    expect(groundEffectSnapshot(trap, 10.01).radius).toBe(81);
  });
});

/** A bar with no copy standing in it. */
function idle(): CastState {
  return new CastState("r", outsideMatch(new Map()).statuses);
}

describe("skillBarSlots", () => {
  it("describes each skill as the host's skill-bar message does", () => {
    const bearer = outsideMatch(new Map());
    expect(skillBarSlots(["elementalist.fireball", null], idle(), bearer, 0)).toEqual([
      {
        id: "elementalist.fireball",
        name: "Fireball",
        energyCost: 10,
        adrenalineCost: 0,
        activationSeconds: 1.5,
        rechargeSeconds: 7,
        copyEndsAt: null,
        copySeconds: null,
      },
      null,
    ]);
  });

  it("draws a copy standing in a slot, with the match clock it ends at (#1154)", () => {
    const bearer = outsideMatch(new Map());
    const cast = new CastState("r", bearer.statuses);
    cast.override(0, {
      skillId: "warrior.healing-signet",
      key: "warrior.healing-signet@0",
      remainingSeconds: 19.96,
      totalSeconds: 30,
      restores: { skillId: "mesmer.echo", rechargeSeconds: 30 },
    });
    const [copy, build] = skillBarSlots(
      ["mesmer.echo", "elementalist.fireball"],
      cast,
      bearer,
      12.5,
    );
    expect(copy).toMatchObject({
      id: "warrior.healing-signet",
      copyEndsAt: 32.5,
      copySeconds: 30,
    });
    expect(build).toMatchObject({
      id: "elementalist.fireball",
      copyEndsAt: null,
      copySeconds: null,
    });
  });

  it("costs a spell what the glyph leaves of it (#637)", () => {
    const bearer = outsideMatch(new Map());
    bearer.statuses.apply("glyph-of-lesser-energy", 15, "e", NO_RANKS);
    expect(skillBarSlots(["elementalist.fireball"], idle(), bearer, 0)[0]?.energyCost).toBe(0);
  });
});

describe("sameSkillBar (#637)", () => {
  const bar = ["elementalist.fireball", null, "warrior.healing-signet"] as const;
  const plain = () => {
    const bearer = outsideMatch(new Map());
    return skillBarSlots([...bar], idle(), bearer, 0);
  };

  it("holds for two bars built alike, gaps included", () => {
    expect(sameSkillBar(plain(), plain())).toBe(true);
  });

  it("tells a changed cost, a moved gap and a different length apart", () => {
    const glyphed = outsideMatch(new Map());
    glyphed.statuses.apply("glyph-of-lesser-energy", 15, "e", NO_RANKS);
    const cheaper = skillBarSlots([...bar], idle(), glyphed, 0);
    expect(sameSkillBar(plain(), cheaper)).toBe(false);
    expect(sameSkillBar(plain(), [...plain()].reverse())).toBe(false);
    expect(sameSkillBar(plain(), plain().slice(0, 2))).toBe(false);
  });
});

describe("wireIdentity (#1052)", () => {
  const seats = new Map<string, SeatIdentity>([
    [
      "p1",
      {
        name: "Ann",
        guildTag: "VIBE",
        heroRank: 0,
        team: 1,
        primaryProfession: "necromancer",
        secondaryProfession: undefined,
        bot: false,
        signet: 1234,
      },
    ],
  ]);
  const minion = (ownerId: string) => ({
    id: `${ownerId}/c1`,
    combatant: { team: 1 },
    armedAttack: undefined,
    creature: {
      ownerId,
      kind: "minion" as const,
      look: "bone-minion" as const,
      name: "Bone Minion",
      expiresInSeconds: Number.POSITIVE_INFINITY,
      ageSeconds: 0,
      summonedAtTick: 1,
      skillId: "test.summon",
      aura: undefined,
      onDeath: "vanish" as const,
      ownerDisableSeconds: 0,
      deathBurst: undefined,
      onDeathInRange: undefined,
      pulse: undefined,
      replacedBy: undefined,
      corpsesLeft: 0,
      companionSkillId: undefined,
      leaderId: undefined,
      bondStatusId: undefined,
      mode: "guard" as const,
    },
  });

  it("sends a seated player as its seat says", () => {
    expect(
      wireIdentity(
        { id: "p1", combatant: { team: 1 }, creature: undefined, armedAttack: undefined },
        seats,
        0,
      ),
    ).toEqual({
      name: "Ann",
      guildTag: "VIBE",
      heroRank: 0,
      team: 1,
      primaryProfession: "necromancer",
      secondaryProfession: null,
      creature: null,
      bot: false,
      signet: 1234,
    });
  });

  it("sends a creature with no seat, on its owner's team, named for its kind", () => {
    expect(wireIdentity(minion("p1"), seats, 0)).toEqual({
      name: "Bone Minion",
      guildTag: null,
      heroRank: 0,
      team: 1,
      primaryProfession: null,
      secondaryProfession: null,
      creature: {
        ownerId: "p1",
        kind: "minion",
        look: "bone-minion",
        mode: null,
        armedAttack: null,
        leaderId: null,
        auraRadius: null,
        skillId: "test.summon",
      },
      bot: false,
      signet: null,
    });
  });

  it("sends a companion's mode, and a minion's as null (#1110)", () => {
    const wolf = {
      id: "p1/c2",
      combatant: { team: 1 },
      armedAttack: undefined,
      creature: {
        ...minion("p1").creature,
        kind: "pet" as const,
        look: "beast" as const,
        name: "Wolf",
        replacedBy: undefined,
        corpsesLeft: 0,
        companionSkillId: "ranger.charm-animal",
        mode: "heel" as const,
      },
    };
    expect(wireIdentity(wolf, seats, 0)?.creature).toEqual({
      ownerId: "p1",
      kind: "pet",
      look: "beast",
      mode: "heel",
      armedAttack: null,
      leaderId: null,
      auraRadius: null,
      skillId: "test.summon",
    });
  });

  it("sends a spirit's aura reach for its range ring, and none for a pet (#3306)", () => {
    const summon = getSkill("ranger.favorable-winds")?.effects.find(
      (effect) => effect.kind === "summon",
    );
    const winds = {
      ...minion("p1"),
      creature: {
        ...minion("p1").creature,
        kind: "spirit" as const,
        look: "nature-spirit" as const,
        name: "Favorable Winds",
        aura: summon?.kind === "summon" ? summon.creature.aura : undefined,
      },
    };
    expect(wireIdentity(winds, seats, 0)?.creature?.auraRadius).toBe(1190);
    expect(wireIdentity(minion("p1"), seats, 0)?.creature?.auraRadius).toBeNull();
  });

  it("sends the skill that summoned a spirit, and null for a creature no skill summoned (#5511)", () => {
    const shelter = {
      ...minion("p1"),
      creature: {
        ...minion("p1").creature,
        kind: "spirit" as const,
        look: "binding-spirit" as const,
        name: "Shelter",
        skillId: "ritualist.shelter",
      },
    };
    const rat = {
      ...minion("p1"),
      creature: { ...minion("p1").creature, ownerId: undefined, skillId: undefined },
    };
    expect(wireIdentity(shelter, seats, 0)?.creature?.skillId).toBe("ritualist.shelter");
    expect(wireIdentity(rat, seats, 0)?.creature?.skillId).toBeNull();
  });

  it("sends a pet's armed attack with when it lapses, to the 0.1 s (#1167)", () => {
    const wolf = {
      ...minion("p1"),
      armedAttack: { skillId: "ranger.brutal-strike", remainingSeconds: 9.66 },
    };
    expect(wireIdentity(wolf, seats, 2.1)?.creature?.armedAttack).toEqual({
      skillId: "ranger.brutal-strike",
      endsAt: 11.8,
    });
  });

  it("sends neither a body with no seat nor a creature whose owner has none", () => {
    expect(
      wireIdentity(
        { id: "dummy", combatant: { team: 0 }, creature: undefined, armedAttack: undefined },
        seats,
        0,
      ),
    ).toBeUndefined();
    expect(wireIdentity(minion("gone"), seats, 0)).toBeUndefined();
  });

  it("sends a map's priest, owned by nobody, on its own team (#1186)", () => {
    const priest = {
      ...minion("p1"),
      id: "priest/0",
      combatant: { team: 0 },
      creature: {
        ...minion("p1").creature,
        ownerId: undefined,
        kind: "priest" as const,
        look: "priest" as const,
        name: "Priest",
        skillId: undefined,
      },
    };
    expect(wireIdentity(priest, seats, 0)).toEqual({
      name: "Priest",
      guildTag: null,
      heroRank: 0,
      team: 0,
      primaryProfession: null,
      secondaryProfession: null,
      creature: {
        ownerId: null,
        kind: "priest",
        look: "priest",
        mode: null,
        armedAttack: null,
        leaderId: null,
        auraRadius: null,
        skillId: null,
      },
      bot: false,
      signet: null,
    });
  });

  it("sends a masterless minion, owned by nobody, on the masterless team (#2092)", () => {
    const loose = {
      ...minion("p1"),
      combatant: { team: MASTERLESS_TEAM },
      creature: { ...minion("p1").creature, ownerId: undefined },
    };
    expect(wireIdentity(loose, seats, 0)).toMatchObject({
      name: "Bone Minion",
      team: MASTERLESS_WIRE_TEAM,
      creature: { ownerId: null, kind: "minion" },
    });
  });
});

describe("wear (ADR-0056)", () => {
  const ids = (count: number, from = 0): string[] =>
    Array.from({ length: count }, (_, index) => `p${String(from + index)}`);

  it("replaces a seat's selection with its latest", () => {
    const worn = new Map<string, number>();
    wear(worn, "p1", 1, () => true);
    wear(worn, "p1", 2, () => true);
    expect([...worn]).toEqual([["p1", 2]]);
  });

  it("forgets seats no longer here before any still seated, past two lobbies' worth", () => {
    const worn = new Map<string, number>();
    const seated = new Set(ids(MAX_LOBBY_PLAYERS));
    for (const id of ids(2 * MAX_LOBBY_PLAYERS)) {
      wear(worn, id, 0, (kept) => seated.has(kept));
    }
    wear(worn, "late", 0, (kept) => seated.has(kept));
    expect([...worn.keys()]).toEqual([...ids(MAX_LOBBY_PLAYERS), "late"]);
  });

  it("stays bounded when a host names ids nobody sits in", () => {
    const worn = new Map<string, number>();
    for (const id of ids(10 * MAX_LOBBY_PLAYERS)) {
      wear(worn, id, 0, () => true);
    }
    expect(worn.size).toBe(2 * MAX_LOBBY_PLAYERS);
    expect(worn.has(`p${String(10 * MAX_LOBBY_PLAYERS - 1)}`)).toBe(true);
  });
});

describe("wireCarried (#1225, #1374)", () => {
  it.each([0, 1, 2])("carries team %i's bundle", (team) => {
    expect(wireCarried({ team, place: { kind: "carried", carrierId: "a" } })).toEqual({
      team,
      place: "carried",
      carrierId: "a",
      x: null,
      y: null,
      layer: null,
    });
  });

  it("sends none of a team the wire has no colour for", () => {
    expect(wireCarried({ team: 3, place: { kind: "carried", carrierId: "a" } })).toBeUndefined();
  });
});
