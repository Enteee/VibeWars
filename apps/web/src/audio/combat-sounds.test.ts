import { describe, expect, it } from "vitest";
import { IMPLEMENTED_SKILLS, getSkill } from "@vibewars/game-core";
import type { Skill, StatusId } from "@vibewars/game-core";
import type {
  CombatMessage,
  GroundEffectSnapshot,
  MatchSnapshot,
  PlayerSnapshot,
  ProjectileSnapshot,
} from "@vibewars/game-session";

import {
  AREA_WARN_REACH,
  CAST_EARSHOT,
  CAST_VOICE_LIMIT,
  MOTIF_DB,
  SPIRIT_EARSHOT,
  castLayers,
  castPitch,
  castPitchStep,
  castVoices,
  DEATH_CUES_PER_WINDOW,
  DEATH_WINDOW_MS,
  deathThrottle,
  instantCastVoice,
  hitsForCombat,
  soundsForCombat,
  soundsForRespawn,
  soundsForSkillGround,
  soundsForSwing,
  soundsForWorld,
} from "./combat-sounds.js";
import type { WorldPlaces } from "./world-places.js";

const ME = "me";

function message(casterSessionId: string, events: CombatMessage["events"]): CombatMessage {
  return {
    casterSessionId,
    cause: "skill",
    skillId: "x",
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  };
}

describe("soundsForCombat", () => {
  it("cracks for a hit you deal", () => {
    const hit = message(ME, [
      { kind: "damage", targetId: "foe", amount: 9, unreduced: 9, critical: false },
    ]);
    expect(soundsForCombat(hit, ME, undefined)).toEqual(["hit-dealt"]);
  });

  it("thuds for a hit you take", () => {
    const hit = message("foe", [
      { kind: "damage", targetId: ME, amount: 9, unreduced: 9, critical: false },
    ]);
    expect(soundsForCombat(hit, ME, undefined)).toEqual(["hit-taken"]);
  });

  it("counts hurting yourself as a hit taken, not one dealt", () => {
    const hit = message(ME, [
      { kind: "damage", targetId: ME, amount: 9, unreduced: 9, critical: false },
    ]);
    expect(soundsForCombat(hit, ME, undefined)).toEqual(["hit-taken"]);
  });

  it("chimes for a heal on you, and not for one you give", () => {
    const onMe = message("ally", [{ kind: "heal", targetId: ME, amount: 5 }]);
    const byMe = message(ME, [{ kind: "heal", targetId: "ally", amount: 5 }]);
    expect(soundsForCombat(onMe, ME, undefined)).toEqual(["heal"]);
    expect(soundsForCombat(byMe, ME, undefined)).toEqual([]);
  });

  it("plays the interrupt when it is yours, or you are the one interrupted", () => {
    const yours = message(ME, [{ kind: "interrupted", targetId: "foe", skillId: "x" }]);
    const onYou = message("foe", [{ kind: "interrupted", targetId: ME, skillId: "x" }]);
    expect(soundsForCombat(yours, ME, undefined)).toEqual(["interrupt"]);
    expect(soundsForCombat(onYou, ME, undefined)).toEqual(["interrupt"]);
  });

  it("is silent for a cast you cancel by moving (#279)", () => {
    const cancelled = message(ME, [{ kind: "cancelled", targetId: ME, skillId: "x" }]);
    expect(soundsForCombat(cancelled, ME, undefined)).toEqual([]);
  });

  it("plays interrupt-missed only for your own miss", () => {
    const yours = message(ME, [
      { kind: "interrupt-missed", targetId: "foe", refusedSkillId: null },
    ]);
    const theirs = message("foe", [
      { kind: "interrupt-missed", targetId: ME, refusedSkillId: null },
    ]);
    expect(soundsForCombat(yours, ME, undefined)).toEqual(["interrupt-missed"]);
    expect(soundsForCombat(theirs, ME, undefined)).toEqual([]);
  });

  it("is silent for an ally's hit on an enemy, and for every other kind", () => {
    const elsewhere = message("ally", [
      { kind: "damage", targetId: "foe", amount: 9, unreduced: 9, critical: false },
      { kind: "heal", targetId: "foe", amount: 9 },
      { kind: "interrupted", targetId: "foe", skillId: "x" },
      { kind: "interrupt-missed", targetId: "foe", refusedSkillId: null },
    ]);
    const other = message(ME, [
      { kind: "status-applied", targetId: "foe", statusId: "burning", durationSeconds: 3 },
    ]);
    expect(soundsForCombat(elsewhere, ME, undefined)).toEqual([]);
    expect(soundsForCombat(other, ME, undefined)).toEqual([]);
  });

  it("is silent for a status tick on you, except the death it causes", () => {
    // How the server sends burning or Regeneration: the bearer as caster, no skill.
    const burning: CombatMessage = {
      casterSessionId: ME,
      cause: "degeneration",
      skillId: "",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [{ kind: "damage", targetId: ME, amount: 1, unreduced: 1, critical: false }],
    };
    const regen: CombatMessage = {
      casterSessionId: ME,
      cause: "degeneration",
      skillId: "",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [{ kind: "heal", targetId: ME, amount: 1 }],
    };
    const fatal: CombatMessage = {
      casterSessionId: ME,
      cause: "degeneration",
      skillId: "",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [
        { kind: "damage", targetId: ME, amount: 1, unreduced: 1, critical: false },
        { kind: "death", targetId: ME },
      ],
    };
    expect(soundsForCombat(burning, ME, undefined)).toEqual([]);
    expect(soundsForCombat(regen, ME, undefined)).toEqual([]);
    expect(soundsForCombat(fatal, ME, undefined)).toEqual(["death-you"]);
  });

  it("cracks for a weapon hit you deal: no skill, but not a status tick either (#160)", () => {
    const swing: CombatMessage = {
      casterSessionId: ME,
      cause: "weapon",
      skillId: "",
      weaponId: "sword",
      attributeId: "",
      doubleStrike: false,
      events: [{ kind: "damage", targetId: "foe", amount: 12, unreduced: 12, critical: false }],
    };
    expect(soundsForCombat(swing, ME, undefined)).toEqual(["hit-dealt"]);
  });

  it("plays a kill as a hit and a death", () => {
    const kill = message(ME, [
      { kind: "damage", targetId: "foe", amount: 90, unreduced: 90, critical: false },
      { kind: "death", targetId: "foe" },
    ]);
    expect(soundsForCombat(kill, ME, snapshot([player(ME), player("foe")]))).toEqual([
      "hit-dealt",
      "death-foe",
    ]);
  });

  it("adds a crit's transient to a crit you deal or take, once per message (#3366)", () => {
    const dealt = message(ME, [
      { kind: "damage", targetId: "a", amount: 30, unreduced: 30, critical: true },
      { kind: "damage", targetId: "b", amount: 30, unreduced: 30, critical: true },
    ]);
    const taken = message("foe", [
      { kind: "damage", targetId: ME, amount: 30, unreduced: 30, critical: true },
    ]);
    const elsewhere = message("ally", [
      { kind: "damage", targetId: "foe", amount: 30, unreduced: 30, critical: true },
    ]);
    expect(soundsForCombat(dealt, ME, undefined)).toEqual(["hit-dealt", "crit", "hit-dealt"]);
    expect(soundsForCombat(taken, ME, undefined)).toEqual(["hit-taken", "crit"]);
    expect(soundsForCombat(elsewhere, ME, undefined)).toEqual([]);
  });
});

describe("misses, blocks, knockdowns, conditions and failed spells (#5317)", () => {
  const swing = (casterSessionId: string, events: CombatMessage["events"]): CombatMessage => ({
    ...message(casterSessionId, events),
    cause: "weapon",
    skillId: "",
    weaponId: "sword",
  });

  it("whooshes your own weapon swing that misses, is dodged or obstructed", () => {
    for (const kind of ["attack-missed", "attack-dodged", "attack-obstructed"] as const) {
      expect(soundsForCombat(swing(ME, [{ kind, targetId: "foe" }]), ME, undefined)).toEqual([
        "weapon-swing",
      ]);
    }
    const skilled = message(ME, [{ kind: "attack-missed", targetId: "foe" }]);
    expect(soundsForCombat(skilled, ME, undefined)).toEqual([]);
  });

  it("is silent for a foe's miss on a teammate", () => {
    const missed = swing("foe", [
      { kind: "attack-missed", targetId: "ally" },
      { kind: "attack-blocked", targetId: "ally" },
      { kind: "attack-dodged", targetId: "ally" },
    ]);
    expect(soundsForCombat(missed, ME, undefined)).toEqual([]);
  });

  it("clacks once for an attack on you blocked or dodged, and your own blocked", () => {
    const flurry = swing("foe", [
      { kind: "attack-blocked", targetId: ME },
      { kind: "attack-blocked", targetId: ME },
      { kind: "attack-blocked", targetId: ME },
      { kind: "attack-blocked", targetId: ME },
      { kind: "attack-blocked", targetId: ME },
    ]);
    expect(soundsForCombat(flurry, ME, undefined)).toEqual(["block"]);
    const dodged = swing("foe", [{ kind: "attack-dodged", targetId: ME }]);
    expect(soundsForCombat(dodged, ME, undefined)).toEqual(["block"]);
    const mine = swing(ME, [{ kind: "attack-blocked", targetId: "foe" }]);
    expect(soundsForCombat(mine, ME, undefined)).toEqual(["block"]);
  });

  it("thumps a knockdown on you, and 6 dB quieter one you cause", () => {
    const onMe = message("foe", [{ kind: "knocked-down", targetId: ME, durationSeconds: 2 }]);
    expect(soundsForCombat(onMe, ME, undefined)).toEqual(["knockdown"]);
    const dealt = message(ME, [{ kind: "knocked-down", targetId: "foe", durationSeconds: 2 }]);
    expect(soundsForCombat(dealt, ME, undefined)).toEqual([{ id: "knockdown", db: -6 }]);
    const elsewhere = message("ally", [
      { kind: "knocked-down", targetId: "foe", durationSeconds: 2 },
    ]);
    expect(soundsForCombat(elsewhere, ME, undefined)).toEqual([]);
  });

  it("plays a condition landing on you with the hit that brought it", () => {
    const bleeding = swing("foe", [
      { kind: "damage", targetId: ME, amount: 10, unreduced: 10, critical: false },
      { kind: "status-applied", targetId: ME, statusId: "bleeding", durationSeconds: 5 },
    ]);
    expect(soundsForCombat(bleeding, ME, undefined)).toEqual(["hit-taken", "condition-on"]);
  });

  it("is silent for a condition in a status tick", () => {
    const tick: CombatMessage = {
      ...message("foe", [
        { kind: "status-applied", targetId: ME, statusId: "bleeding", durationSeconds: 5 },
      ]),
      cause: "degeneration",
      skillId: "",
    };
    expect(soundsForCombat(tick, ME, undefined)).toEqual([]);
  });

  it("fizzles your own spell failing, not a foe's", () => {
    const failed = message("foe", [{ kind: "spell-failed", targetId: ME, skillId: "x" }]);
    expect(soundsForCombat(failed, ME, undefined)).toEqual(["spell-failed"]);
    const theirs = message(ME, [{ kind: "spell-failed", targetId: "foe", skillId: "x" }]);
    expect(soundsForCombat(theirs, ME, undefined)).toEqual([]);
  });
});

describe("deaths and respawns, by whose they are (#3366)", () => {
  const minion = (sessionId: string, ownerId: string | null, team: number): PlayerSnapshot =>
    player(sessionId, {
      team,
      creature: {
        ownerId,
        kind: "minion",
        look: "bone-minion",
        mode: null,
        armedAttack: null,
        leaderId: null,
        auraRadius: null,
        skillId: null,
      },
    });
  const field = snapshot([
    player(ME),
    player("ally", { team: 0 }),
    player("foe"),
    minion("mine", ME, 0),
    minion("theirs", "foe", 1),
    minion("allys", "ally", 0),
  ]);
  const died = (targetId: string) =>
    soundsForCombat(message("x", [{ kind: "death", targetId }]), ME, field);

  it("plays your own death, a teammate's and a foe's each their own way", () => {
    expect(died(ME)).toEqual(["death-you"]);
    expect(died("ally")).toEqual(["death-ally"]);
    expect(died("foe")).toEqual(["death-foe"]);
  });

  it("is silent for a creature that is not yours, and plays yours as a quieter ally", () => {
    expect(died("theirs")).toEqual([]);
    expect(died("allys")).toEqual([]);
    expect(died("mine")).toEqual([{ id: "death-ally", db: -6 }]);
  });

  it("puts a teammate's death before your minion's, so the throttle keeps the louder", () => {
    const both = message("x", [
      { kind: "death", targetId: "mine" },
      { kind: "death", targetId: "ally" },
    ]);
    expect(soundsForCombat(both, ME, field)).toEqual(["death-ally", { id: "death-ally", db: -6 }]);
  });

  it("keeps the louder death-ally first with a foe's death between them", () => {
    const three = message("x", [
      { kind: "death", targetId: "mine" },
      { kind: "death", targetId: "foe" },
      { kind: "death", targetId: "ally" },
    ]);
    expect(soundsForCombat(three, ME, field)).toEqual([
      "death-ally",
      "death-foe",
      { id: "death-ally", db: -6 },
    ]);
  });

  it("is silent for a body it cannot place, but never for your own death", () => {
    expect(died("stranger")).toEqual([]);
    const unseen = (targetId: string) =>
      soundsForCombat(message("x", [{ kind: "death", targetId }]), ME, undefined);
    expect(unseen("foe")).toEqual([]);
    expect(unseen(ME)).toEqual(["death-you"]);
  });

  it("judges a watcher's deaths against team 0, with no death of its own", () => {
    const watched = snapshot([player("blue", { team: 0 }), player("red", { team: 1 })]);
    expect(
      soundsForCombat(message("x", [{ kind: "death", targetId: "blue" }]), ME, watched),
    ).toEqual(["death-ally"]);
    expect(
      soundsForCombat(message("x", [{ kind: "death", targetId: "red" }]), ME, watched),
    ).toEqual(["death-foe"]);
  });

  it(`lets ${String(DEATH_CUES_PER_WINDOW)} deaths through in ${String(DEATH_WINDOW_MS)} ms, dropping the newest, never your own`, () => {
    const throttle = deathThrottle();
    expect(throttle(["death-foe", "death-ally", "hit-dealt"], 0)).toEqual([
      "death-foe",
      "death-ally",
      "hit-dealt",
    ]);
    expect(throttle(["death-foe", "death-foe", "crit"], 100)).toEqual(["death-foe", "crit"]);
    expect(throttle(["death-you"], 200)).toEqual(["death-you"]);
    expect(throttle([{ id: "death-ally", db: -6 }], DEATH_WINDOW_MS - 50)).toEqual([]);
    expect(throttle(["death-foe"], DEATH_WINDOW_MS + 150)).toEqual(["death-foe"]);
  });

  const respawned = (sessionId: string, team: number, extra: Partial<PlayerSnapshot> = {}) =>
    [
      snapshot([
        player(ME, { dead: sessionId === ME }),
        player(sessionId, { team, dead: true, ...extra }),
      ]),
      snapshot([player(ME), player(sessionId, { team, ...extra })]),
    ] as const;

  it("chimes for your respawn, quieter for a teammate's, and not for a foe's", () => {
    const [deadMe, backMe] = [snapshot([player(ME, { dead: true })]), snapshot([player(ME)])];
    expect(soundsForRespawn(deadMe, backMe, ME)).toEqual(["respawn-you"]);
    const [deadAlly, backAlly] = respawned("ally", 0);
    expect(soundsForRespawn(deadAlly, backAlly, ME)).toEqual([{ id: "respawn-you", db: -8 }]);
    const [deadFoe, backFoe] = respawned("foe", 1);
    expect(soundsForRespawn(deadFoe, backFoe, ME)).toEqual([]);
  });

  it("chimes once for a wave, your own when you are in it", () => {
    const wave = (dead: boolean) =>
      snapshot([
        player("ally", { team: 0, dead }),
        player(ME, { dead }),
        player("other", { team: 0, dead }),
      ]);
    expect(soundsForRespawn(wave(true), wave(false), ME)).toEqual(["respawn-you"]);
    const allies = (dead: boolean) =>
      snapshot([player(ME), player("ally", { team: 0, dead }), player("other", { team: 0, dead })]);
    expect(soundsForRespawn(allies(true), allies(false), ME)).toEqual([
      { id: "respawn-you", db: -8 },
    ]);
  });

  it("is silent on the first snapshot, and for a creature raised again", () => {
    expect(soundsForRespawn(undefined, snapshot([player(ME)]), ME)).toEqual([]);
    const [deadMinion, backMinion] = [
      snapshot(
        [player(ME), minion("mine", ME, 0)].map((p) =>
          p.sessionId === "mine" ? { ...p, dead: true } : p,
        ),
      ),
      snapshot([player(ME), minion("mine", ME, 0)]),
    ];
    expect(soundsForRespawn(deadMinion, backMinion, ME)).toEqual([]);
  });
});

describe("hitsForCombat (#370)", () => {
  it("counts damage, interrupts, conditions and hexes, dealt or taken", () => {
    const dealt = message(ME, [
      { kind: "damage", targetId: "foe", amount: 9, unreduced: 9, critical: false },
      { kind: "interrupted", targetId: "foe", skillId: "heal" },
      { kind: "status-applied", targetId: "foe", statusId: "bleeding", durationSeconds: 5 },
      { kind: "status-applied", targetId: "foe", statusId: "faintheartedness", durationSeconds: 5 },
    ]);
    expect(hitsForCombat(dealt, ME)).toEqual(["dealt", "dealt", "dealt", "dealt"]);
    const taken = message("foe", [
      { kind: "damage", targetId: ME, amount: 9, unreduced: 9, critical: false },
      { kind: "status-applied", targetId: ME, statusId: "crippled", durationSeconds: 5 },
    ]);
    expect(hitsForCombat(taken, ME)).toEqual(["taken", "taken"]);
  });

  it("does not count heals, enchantments, your own buffs, status ticks or other fights", () => {
    const friendly = message("ally", [
      { kind: "heal", targetId: ME, amount: 5 },
      { kind: "status-applied", targetId: ME, statusId: "regeneration", durationSeconds: 5 },
    ]);
    const ownBuff = message(ME, [
      { kind: "status-applied", targetId: ME, statusId: "armor-boost", durationSeconds: 5 },
    ]);
    const tick: CombatMessage = {
      casterSessionId: "foe",
      cause: "degeneration",
      skillId: "",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [{ kind: "damage", targetId: ME, amount: 1, unreduced: 1, critical: false }],
    };
    const elsewhere = message("foe", [
      { kind: "damage", targetId: "ally", amount: 9, unreduced: 9, critical: false },
    ]);
    for (const m of [friendly, ownBuff, tick, elsewhere]) {
      expect(hitsForCombat(m, ME)).toEqual([]);
    }
  });
});

function player(sessionId: string, extra: Partial<PlayerSnapshot> = {}): PlayerSnapshot {
  return {
    sessionId,
    name: sessionId,
    guildTag: undefined,
    heroRank: 0,
    guildCape: undefined,
    worn: undefined,
    x: 0,
    y: 0,
    facing: 0,
    layer: 0,
    targetSessionId: undefined,
    attackTargetSessionId: undefined,
    walking: false,
    health: 100,
    maxHealth: 100,
    energy: 20,
    maxEnergy: 20,
    overcast: 0,
    morale: 0,
    armor: 60,
    weaponId: undefined,
    offhandId: undefined,
    primaryProfession: undefined,
    secondaryProfession: undefined,
    team: sessionId === ME ? 0 : 1,
    dead: false,
    corpseExploited: false,
    respawnIn: undefined,
    castingSkillId: undefined,
    castRemaining: 0,
    castTotal: 0,
    swingElapsed: 0,
    swingTotal: 0,
    knockdownRemaining: 0,
    invulnerableSeconds: 0,
    teleportReadyAt: 0,
    healthPips: 0,
    energyPips: 0,
    creature: undefined,
    bot: false,
    signet: undefined,
    statuses: [],
    ...extra,
  };
}

function snapshot(players: PlayerSnapshot[]): MatchSnapshot {
  return {
    selfSessionId: ME,
    players,
    score: [0, 0],
    elapsedSeconds: 0,
    phase: "active",
    preMatch: null,
    winningTeam: undefined,
    endReason: undefined,
    projectiles: [],
    groundEffects: [],
    traps: [],
    flags: [],
    stand: undefined,
    aggression: [],
    relics: [],
    altar: undefined,
    altarHolder: undefined,
    altarHeldSeconds: 0,
    capturePoints: [],
    gates: [],
    switches: [],
    teleports: [],
    breakables: [],
    decks: [],
    lifts: [],
    summary: undefined,
    chart: undefined,
  };
}

const casting = (skill: string): Partial<PlayerSnapshot> => ({
  castingSkillId: skill,
  castRemaining: 1,
});

describe("soundsForWorld", () => {
  // A lever 300 away, gates and walls 600 away: each just inside its earshot.
  const places: WorldPlaces = {
    gates: [
      { at: { x: 600, y: 0 }, blocks: "all", look: "door" },
      { at: { x: 0, y: 600 }, blocks: "all", look: "portcullis" },
      { at: { x: -600, y: 0 }, blocks: "bodies-and-shots", look: "door" },
    ],
    switches: [{ x: 300, y: 0 }],
    breakables: [{ x: 0, y: -600 }],
  };
  const world = (
    switches: boolean[],
    gates: boolean[],
    breakables: number[],
    players = [player(ME)],
  ): MatchSnapshot => ({ ...snapshot(players), switches, gates, breakables });
  const still = world([true], [false, false, false], [40]);

  it("plays a lever flipped within earshot, not one beyond it", () => {
    const flipped = world([false], [false, false, false], [40]);
    expect(soundsForWorld(still, flipped, ME, places)).toEqual(["lever"]);
    const far = world([true], [false, false, false], [40], [player(ME, { x: -100 })]);
    const farFlipped = world([false], [false, false, false], [40], [player(ME, { x: -100 })]);
    expect(soundsForWorld(far, farFlipped, ME, places)).toEqual([]);
  });

  it("grinds once for two stone gates moving together, and hums for a barrier", () => {
    const stones = world([true], [true, true, false], [40]);
    expect(soundsForWorld(still, stones, ME, places)).toEqual(["gate-stone"]);
    const barrier = world([true], [false, false, true], [40]);
    expect(soundsForWorld(still, barrier, ME, places)).toEqual(["barrier"]);
    expect(soundsForWorld(barrier, still, ME, places)).toEqual(["barrier"]);
  });

  it("BANGs a drawbridge coming down, and grinds it going up (#4582)", () => {
    const bridge: WorldPlaces = {
      ...places,
      gates: [{ at: { x: 600, y: 0 }, blocks: "all", look: "drawbridge" }],
    };
    const up = world([true], [false], [40]);
    const down = world([true], [true], [40]);
    expect(soundsForWorld(up, down, ME, bridge)).toEqual(["drawbridge"]);
    expect(soundsForWorld(down, down, ME, bridge)).toEqual([]);
    expect(soundsForWorld(undefined, down, ME, bridge)).toEqual([]);
    expect(soundsForWorld(down, up, ME, bridge)).toEqual(["gate-stone"]);
  });

  it("crumbles a wall once, when it falls to 0", () => {
    const fallen = world([true], [false, false, false], [0]);
    expect(soundsForWorld(still, fallen, ME, places)).toEqual(["wall-crumble"]);
    expect(soundsForWorld(fallen, fallen, ME, places)).toEqual([]);
    const struck = world([true], [false, false, false], [20]);
    expect(soundsForWorld(still, struck, ME, places)).toEqual([]);
  });

  it("is silent without a prev or without a player of your own", () => {
    const moved = world([false], [true, true, true], [0]);
    expect(soundsForWorld(undefined, moved, ME, places)).toEqual([]);
    const watcher = world([true], [false, false, false], [40], [player("foe")]);
    const watched = world([false], [true, true, true], [0], [player("foe")]);
    expect(soundsForWorld(watcher, watched, ME, places)).toEqual([]);
  });

  it("does nothing on a map without elements", () => {
    const empty = world([], [], []);
    expect(soundsForWorld(empty, empty, ME, { gates: [], switches: [], breakables: [] })).toEqual(
      [],
    );
  });

  describe("flags and relics (#5317)", () => {
    const none: WorldPlaces = { gates: [], switches: [], breakables: [] };
    const bodies = [player(ME), player("ally", { team: 0 }), player("foe")];
    const carried = (carrierId: string) => ({ kind: "carried", carrierId }) as const;
    const ground = { kind: "ground", position: { x: 2000, y: 0 }, layer: 0 } as const;
    const flag = (place: MatchSnapshot["flags"][number]["place"]): MatchSnapshot => ({
      ...snapshot(bodies),
      flags: [{ team: 0, place }],
    });
    const relic = (place: MatchSnapshot["relics"][number]["place"]): MatchSnapshot => ({
      ...snapshot(bodies),
      relics: [{ team: 1, place }],
    });

    it("plucks up when you or a teammate takes a flag or relic, however far", () => {
      expect(soundsForWorld(flag({ kind: "stand" }), flag(carried(ME)), ME, none)).toEqual([
        "carry-ours",
      ]);
      expect(soundsForWorld(relic(ground), relic(carried("ally")), ME, none)).toEqual([
        "carry-ours",
      ]);
      expect(soundsForWorld(relic(ground), relic(carried("foe")), ME, none)).toEqual([]);
      expect(soundsForWorld(flag(carried(ME)), flag(carried(ME)), ME, none)).toEqual([]);
    });

    it("falls when one your side carried goes to the ground, not when it is planted", () => {
      expect(soundsForWorld(flag(carried("ally")), flag(ground), ME, none)).toEqual([
        "carry-dropped",
      ]);
      expect(soundsForWorld(relic(carried(ME)), relic(ground), ME, none)).toEqual([
        "carry-dropped",
      ]);
      expect(soundsForWorld(flag(carried(ME)), flag({ kind: "stand" }), ME, none)).toEqual([]);
      expect(soundsForWorld(relic(carried(ME)), relic({ kind: "altar" }), ME, none)).toEqual([]);
      expect(soundsForWorld(flag(carried("foe")), flag(ground), ME, none)).toEqual([]);
    });

    it("plays your death's drop, though you lie dead", () => {
      const dead: MatchSnapshot = {
        ...flag(ground),
        players: [player(ME, { dead: true }), ...bodies.slice(1)],
      };
      expect(soundsForWorld(flag(carried(ME)), dead, ME, none)).toEqual(["carry-dropped"]);
    });
  });
});

describe("skill type cues (#3297)", () => {
  const status = (targetId: string, statusId: StatusId): CombatMessage["events"][number] => ({
    kind: "status-applied",
    targetId,
    statusId,
    durationSeconds: 10,
  });
  const skill = (
    caster: string,
    skillId: string,
    events: CombatMessage["events"],
  ): CombatMessage => ({ ...message(caster, events), skillId });

  for (const [cue, statusId] of [
    ["enchant-on", "regeneration"],
    ["hex-on", "pacifism"],
    ["stance-on", "sprint"],
  ] as const) {
    describe(cue, () => {
      it("plays when it lands on you", () => {
        expect(soundsForCombat(message("ally", [status(ME, statusId)]), ME, undefined)).toEqual([
          cue,
        ]);
      });

      it("stays silent when it lands on an ally or a foe", () => {
        const others = message(ME, [status("ally", statusId), status("foe", statusId)]);
        expect(soundsForCombat(others, ME, undefined)).toEqual([]);
      });

      it("plays once for a message that applies it to you twice", () => {
        const twice = message("ally", [status(ME, statusId), status(ME, statusId)]);
        expect(soundsForCombat(twice, ME, undefined)).toEqual([cue]);
      });

      it("stays silent for a status tick", () => {
        const tick: CombatMessage = {
          ...message("ally", [status(ME, statusId)]),
          cause: "degeneration",
        };
        expect(soundsForCombat(tick, ME, undefined)).toEqual([]);
      });
    });
  }

  it("plays a hex and the damage beside it as two cues", () => {
    const both = message("foe", [
      status(ME, "pacifism"),
      { kind: "damage", targetId: ME, amount: 9, unreduced: 9, critical: false },
    ]);
    expect(soundsForCombat(both, ME, undefined)).toEqual(["hex-on", "hit-taken"]);
  });

  /** You and an ally on team 0, a foe on team 1. */
  const sides = snapshot([player(ME), player("ally", { team: 0 }), player("foe")]);

  it("plays no shout for a foe's shout on you", () => {
    const coward = skill("foe", "warrior.coward", [
      { kind: "knocked-down", targetId: ME, durationSeconds: 2 },
    ]);
    expect(soundsForCombat(coward, ME, sides)).not.toContain("shout");
    const alone = skill("foe", "warrior.youre-all-alone", [status(ME, "crippled")]);
    expect(soundsForCombat(alone, ME, sides)).toEqual(["condition-on"]);
  });

  it("plays no shout before the first snapshot, when no side is known", () => {
    const ally = skill("ally", "warrior.for-great-justice", [status(ME, "regeneration")]);
    expect(soundsForCombat(ally, ME, undefined)).toEqual(["enchant-on"]);
  });

  for (const [cue, skillId, statusId] of [
    ["shout", "warrior.for-great-justice", "regeneration"],
    ["shout", "paragon.defensive-anthem", "regeneration"],
    ["form-on", "dervish.avatar-of-melandru", "avatar-of-melandru"],
  ] as const) {
    describe(`${cue} from ${skillId}`, () => {
      it("plays when it reaches you", () => {
        const sounds = soundsForCombat(skill("ally", skillId, [status(ME, statusId)]), ME, sides);
        expect(sounds.filter((id) => id === cue)).toEqual([cue]);
      });

      it("stays silent when it reaches only others", () => {
        const others = skill(ME, skillId, [status("ally", statusId), status("foe", statusId)]);
        expect(soundsForCombat(others, ME, sides)).toEqual([]);
      });

      it("plays once however many of its events touch you", () => {
        const many = skill("ally", skillId, [status(ME, statusId), status(ME, statusId)]);
        expect(soundsForCombat(many, ME, sides).filter((id) => id === cue)).toEqual([cue]);
      });

      it("stays silent for a tick", () => {
        const tick: CombatMessage = {
          ...skill("ally", skillId, [status(ME, statusId)]),
          cause: "degeneration",
        };
        expect(soundsForCombat(tick, ME, sides)).toEqual([]);
      });
    });
  }
});

describe("soundsForSkillGround (#3297)", () => {
  /** A well of suffering hurts foes; a healing spring only helps allies. */
  const HARMFUL = "necromancer.well-of-suffering";
  const HELPFUL = "ranger.healing-spring";
  const area = (id: number, skillId: string, team: number, x = 0): GroundEffectSnapshot => ({
    id,
    skillId,
    team,
    x,
    y: 0,
    layer: 0,
    radius: 100,
    endsAt: 10,
    durationSeconds: 10,
  });
  const world = (
    groundEffects: GroundEffectSnapshot[],
    players: PlayerSnapshot[] = [player(ME)],
  ): MatchSnapshot => ({ ...snapshot(players), groundEffects });
  const spirit = (sessionId: string, x: number, team = 1): PlayerSnapshot =>
    player(sessionId, {
      x,
      team,
      creature: {
        ownerId: null,
        kind: "spirit",
        look: "binding-spirit",
        mode: null,
        armedAttack: null,
        leaderId: null,
        auraRadius: null,
        skillId: null,
      },
    });

  it("warns of a foe's harmful area appearing with you inside", () => {
    expect(soundsForSkillGround(world([]), world([area(1, HARMFUL, 1)]), ME)).toEqual([
      "area-warn",
    ]);
  });

  it("warns of one appearing within reach of its edge", () => {
    const near = area(1, HARMFUL, 1, 100 + AREA_WARN_REACH);
    expect(soundsForSkillGround(world([]), world([near]), ME)).toEqual(["area-warn"]);
  });

  it("stays silent for your own side's area", () => {
    expect(soundsForSkillGround(world([]), world([area(1, HARMFUL, 0)]), ME)).toEqual([]);
  });

  it("stays silent for a foe's area that only helps foes", () => {
    expect(soundsForSkillGround(world([]), world([area(1, HELPFUL, 1)]), ME)).toEqual([]);
  });

  it("stays silent for the same area in the next snapshot", () => {
    const pool = area(1, HARMFUL, 1);
    expect(soundsForSkillGround(world([pool]), world([pool]), ME)).toEqual([]);
  });

  it("stays silent for an area 150 from your edge", () => {
    const far = area(1, HARMFUL, 1, 100 + 150);
    expect(soundsForSkillGround(world([]), world([far]), ME)).toEqual([]);
  });

  it("stays silent for an area on another layer", () => {
    const below = { ...area(1, HARMFUL, 1), layer: 1 };
    expect(soundsForSkillGround(world([]), world([below]), ME)).toEqual([]);
  });

  it("plays for a spirit of either side summoned within earshot", () => {
    for (const team of [0, 1]) {
      const next = world([], [player(ME), spirit("spirit", SPIRIT_EARSHOT - 1, team)]);
      expect(soundsForSkillGround(world([]), next, ME)).toEqual(["spirit-up"]);
    }
  });

  it("stays silent for a spirit summoned just past earshot", () => {
    const next = world([], [player(ME), spirit("spirit", SPIRIT_EARSHOT + 1)]);
    expect(soundsForSkillGround(world([]), next, ME)).toEqual([]);
  });

  it("stays silent for a spirit already standing", () => {
    const both = world([], [player(ME), spirit("spirit", 10)]);
    expect(soundsForSkillGround(both, both, ME)).toEqual([]);
  });

  it("stays silent without a prev, or without a player of your own", () => {
    const next = world([area(1, HARMFUL, 1)], [player(ME), spirit("spirit", 10)]);
    expect(soundsForSkillGround(undefined, next, ME)).toEqual([]);
    expect(soundsForSkillGround(world([], []), { ...next, players: [] }, ME)).toEqual([]);
  });
});

describe("castVoices (#3298)", () => {
  const skillWhere = (wanted: (skill: Skill) => boolean): Skill => {
    const skill = IMPLEMENTED_SKILLS.find(wanted);
    if (skill === undefined) {
      throw new Error("no such skill in the catalog");
    }
    return skill;
  };
  const monkSpell = skillWhere(
    (s) => s.profession === "monk" && s.type === "spell" && s.activationSeconds > 0,
  );
  const otherSpell = skillWhere(
    (s) =>
      s.profession === "monk" && s.type === "spell" && castPitch(s.id) !== castPitch(monkSpell.id),
  );
  const instant = skillWhere((s) => s.activationSeconds === 0 && s.attack === undefined);
  const seat = { selfId: ME, at: undefined };
  const at = (x: number, extra: Partial<PlayerSnapshot> = {}): Partial<PlayerSnapshot> => ({
    x,
    ...extra,
  });
  const before = (...others: PlayerSnapshot[]): MatchSnapshot => snapshot([player(ME), ...others]);

  it("voices a foe at 300 starting a Monk spell: the Monk base and the spell motif, at its pitch", () => {
    const after = snapshot([player(ME), player("foe", at(300, casting(monkSpell.id)))]);
    expect(castVoices(before(player("foe", at(300))), after, seat)).toEqual([
      expect.objectContaining({
        base: "cast-base-monk",
        motif: "cast-motif-spell",
        rate: castPitch(monkSpell.id),
      }),
    ]);
  });

  it("pitches the same skill the same every time, and another skill of its kind apart", () => {
    const first = castVoices(
      before(player("foe", at(300))),
      snapshot([player(ME), player("foe", at(300, casting(monkSpell.id)))]),
      seat,
    );
    const again = castVoices(
      before(player("ally", at(400, { team: 0 }))),
      snapshot([player(ME), player("ally", at(400, { team: 0, ...casting(monkSpell.id) }))]),
      seat,
    );
    expect(again[0]?.rate).toBe(first[0]?.rate);
    expect(castPitch(otherSpell.id)).not.toBe(castPitch(monkSpell.id));
  });

  it("is silent for a foe just out of earshot", () => {
    const far = CAST_EARSHOT + 1;
    const after = snapshot([player(ME), player("foe", at(far, casting(monkSpell.id)))]);
    expect(castVoices(before(player("foe", at(far))), after, seat)).toEqual([]);
  });

  it("fades a cast with distance, and an ally's under a foe's", () => {
    const gainOf = (id: string, x: number, team: number): number => {
      const after = snapshot([player(ME), player(id, at(x, { team, ...casting(monkSpell.id) }))]);
      return castVoices(before(player(id, at(x, { team }))), after, seat)[0]?.gain ?? 0;
    };
    expect(gainOf("foe", 100, 1)).toBeCloseTo(1);
    expect(gainOf("foe", 200, 1)).toBeCloseTo(1);
    expect(gainOf("foe", 700, 1)).toBeCloseTo(10 ** (-12 / 20));
    expect(gainOf("ally", 100, 0)).toBeCloseTo(10 ** (-3 / 20));
  });

  it("voices your own cast quietly, in place of cast-self", () => {
    const after = snapshot([player(ME, casting(monkSpell.id))]);
    const voices = castVoices(snapshot([player(ME)]), after, seat);
    expect(voices.map(({ base, motif }) => [base, motif])).toEqual([
      ["cast-base-monk", "cast-motif-spell"],
    ]);
    expect(voices[0]?.gain).toBeLessThan(0.5);
  });

  it("voices your target's cast first and at full level, with no tick over it (#3827)", () => {
    const idle = snapshot([
      player(ME, { targetSessionId: "target" }),
      player("near", at(150)),
      player("target", at(650)),
    ]);
    const busy = snapshot([
      player(ME, { targetSessionId: "target" }),
      player("near", at(150, casting(monkSpell.id))),
      player("target", at(650, casting(monkSpell.id))),
    ]);
    const [first] = castVoices(idle, busy, seat);
    expect(first?.gain).toBe(1);
    expect(first?.priority).toBe(0);
  });

  it("keeps the limit of 5 casts starting at once, and never cuts your target's", () => {
    const ids = ["near", "mid", "ally", "far", "target"];
    const where = (id: string): Partial<PlayerSnapshot> =>
      id === "ally" ? at(100, { team: 0 }) : at(id === "near" ? 150 : id === "mid" ? 300 : 650);
    const idle = snapshot([
      player(ME, { targetSessionId: "target" }),
      ...ids.map((id) => player(id, where(id))),
    ]);
    const busy = snapshot([
      player(ME, { targetSessionId: "target" }),
      ...ids.map((id) => player(id, { ...where(id), ...casting(monkSpell.id) })),
    ]);
    const voices = castVoices(idle, busy, seat);
    expect(voices).toHaveLength(CAST_VOICE_LIMIT);
    expect(voices.map(({ priority }) => Math.floor(priority))).toEqual([0, 2, 2]);
  });

  it("hears a watcher's casts from its camera, with no own or target voice", () => {
    const watcher = { selfId: "watcher", at: { x: 1000, y: 0 } };
    const idle = snapshot([player("a", at(1200)), player("b", at(0))]);
    const busy = snapshot([
      player("a", at(1200, casting(monkSpell.id))),
      player("b", at(0, casting(monkSpell.id))),
    ]);
    expect(castVoices(idle, busy, watcher)).toHaveLength(1);
  });

  it("is silent without a previous snapshot", () => {
    const busy = snapshot([player(ME), player("foe", at(100, casting(monkSpell.id)))]);
    expect(castVoices(undefined, busy, seat)).toEqual([]);
  });

  it("voices an instant skill at its activation, and a timed one never from its message", () => {
    const latest = snapshot([player(ME), player("foe", at(300))]);
    const used = (skill: Skill): CombatMessage => ({
      ...message("foe", [
        { kind: "skill-used", casterId: "foe", skillId: skill.id, targetId: "foe" },
      ]),
      cause: "skill",
      skillId: skill.id,
    });
    expect(instantCastVoice(used(instant), latest, seat)).toMatchObject(castLayers(instant));
    expect(instantCastVoice(used(monkSpell), latest, seat)).toBeUndefined();
  });

  it("is silent for an instant's trigger, which carries no use", () => {
    const latest = snapshot([player(ME), player("foe", at(300))]);
    const riposte = getSkill("warrior.riposte");
    expect(riposte?.activationSeconds).toBe(0);
    const trigger: CombatMessage = {
      ...message("foe", [
        { kind: "damage", targetId: ME, amount: 20, unreduced: 20, critical: false },
      ]),
      skillId: "warrior.riposte",
    };
    expect(instantCastVoice(trigger, latest, seat)).toBeUndefined();
  });
});

describe("castPitch (#3298)", () => {
  it("plays the motif 4 dB under its base (#3371)", () => {
    expect(MOTIF_DB).toBe(-4);
    for (const skill of IMPLEMENTED_SKILLS) {
      expect(castLayers(skill).motifTrim).toBeCloseTo(10 ** (-4 / 20), 6);
    }
  });

  it("pitches every catalog skill within -5 to +6 semitones", () => {
    for (const skill of IMPLEMENTED_SKILLS) {
      const semitones = castPitchStep(skill.id) / 2;
      expect(semitones, skill.id).toBeGreaterThanOrEqual(-5);
      expect(semitones, skill.id).toBeLessThanOrEqual(6);
    }
  });

  it("gives no two-layer sound to more than 6 skills", () => {
    const buckets = new Map<string, number>();
    for (const skill of IMPLEMENTED_SKILLS) {
      const { base, motif, rate } = castLayers(skill);
      const bucket = `${base} ${motif} ${String(rate)}`;
      buckets.set(bucket, (buckets.get(bucket) ?? 0) + 1);
    }
    const [worst, size] = [...buckets].reduce((a, b) => (b[1] > a[1] ? b : a));
    console.info(`the worst cast sound is shared by ${String(size)} skills: ${worst}`);
    expect(size).toBeLessThanOrEqual(6);
  });
});

describe("soundsForSwing (#5317)", () => {
  const shot = (id: number, attackerId = ME, skillId?: string): ProjectileSnapshot => ({
    id,
    attackerId,
    skillId,
    attackSkillId: undefined,
    from: { x: 0, y: 0 },
    to: { x: 100, y: 0 },
    fromLayer: 0,
    toLayer: 0,
    launchedAt: 0,
    flightSeconds: 0.5,
  });
  /** You with a longbow at `swingElapsed`, and the shots in flight. */
  const drawing = (
    swingElapsed: number,
    projectiles: ProjectileSnapshot[] = [],
  ): MatchSnapshot => ({
    ...snapshot([player(ME, { weaponId: "longbow", swingElapsed, swingTotal: 2 })]),
    projectiles,
  });

  it("twangs as your shot leaves, once", () => {
    expect(soundsForSwing(drawing(1.9), drawing(0.05, [shot(7)]), ME)).toEqual(["bow-release"]);
    expect(soundsForSwing(drawing(0.05, [shot(7)]), drawing(0.15, [shot(7)]), ME)).toEqual([]);
  });

  it("stays silent when a skill cast or a target switch resets the draw with no shot", () => {
    expect(soundsForSwing(drawing(1.2), drawing(0), ME)).toEqual([]);
    expect(soundsForSwing(drawing(1.2, [shot(3)]), drawing(0.02, [shot(3)]), ME)).toEqual([]);
  });

  it("is silent for a spell's flight, another's shot, and before the first snapshot", () => {
    expect(soundsForSwing(drawing(0.5), drawing(0.6, [shot(8, ME, "flare")]), ME)).toEqual([]);
    expect(soundsForSwing(drawing(0.5), drawing(0.6, [shot(9, "ally")]), ME)).toEqual([]);
    expect(soundsForSwing(undefined, drawing(0.05, [shot(7)]), ME)).toEqual([]);
  });
});
