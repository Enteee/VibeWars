import {
  HALLS_MATCH_RULES,
  MatchSimulation,
  defaultBuildEquipment,
  type PlayerBuild,
} from "@vibewars/game-core";
import {
  parseWireRespawns,
  parseWireStrokes,
  parseWireTraps,
  type WireTeam,
} from "@vibewars/game-protocol";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PlannedSeat } from "./match-host.js";
import {
  ARENA,
  TICK_SECONDS,
  hello,
  playerIn,
  self,
  settle,
  startMatch,
  toJson,
} from "./match-harness.test-support.js";
import { testCosmetics } from "./player-key.test-support.js";

/**
 * A three-team match (#2682) through the host: the third team is sent what
 * the first two are, its own traps, strokes and respawns while it plays and
 * not only as it joins, and its relic goes to everyone (#5809).
 */

/** A Ranger whose first slot is Barbed Trap. */
const TRAPPER: PlayerBuild = {
  name: "Trapper",
  primaryProfession: "ranger",
  secondaryProfession: undefined,
  attributes: [{ attributeId: "ranger.wilderness-survival", rank: 12 }],
  skillBar: ["ranger.barbed-trap", null, null, null, null, null, null, null],
  equipment: defaultBuildEquipment("ranger"),
};

/** `ARENA` for three teams with a relic each, their spawns out of each other's reach. */
const THREE_TEAMS: typeof ARENA = {
  ...ARENA,
  descriptor: { ...ARENA.descriptor, teamCount: 3 },
  spawns: [
    { team: 0, layer: 0, position: { x: 200, y: 200 } },
    { team: 1, layer: 0, position: { x: 1800, y: 200 } },
    { team: 2, layer: 0, position: { x: 200, y: 1000 } },
    { team: 2, layer: 0, position: { x: 300, y: 1000 } },
  ],
  relicField: {
    altar: { x: 1000, y: 500 },
    altarLayer: 0,
    relicTarget: "altar",
    relicCarry: "own",
    onScore: "home",
    spawns: [
      { team: 0, layer: 0, position: { x: 200, y: 400 } },
      { team: 1, layer: 0, position: { x: 1800, y: 400 } },
      { team: 2, layer: 0, position: { x: 200, y: 800 } },
    ],
  },
};

const seat = (peerId: string, team: WireTeam, key: string): [string, PlannedSeat] => [
  peerId,
  {
    team,
    name: peerId,
    guildTag: null,
    heroRank: 0,
    guildCape: null,
    bot: false,
    playerPubkey: key.repeat(32),
    startMorale: 0,
    cosmetics: testCosmetics,
    build: null,
  },
];

/** Two players on team 2, then one each on teams 0 and 1. */
async function threeTeams() {
  const steps = vi.spyOn(MatchSimulation.prototype, "step");
  const match = startMatch({
    map: THREE_TEAMS,
    matchRules: { ...HALLS_MATCH_RULES["relic-run"], respawnSeconds: 5 },
    seats: new Map<string, PlannedSeat>([
      seat("peer-1", 2, "ab"),
      seat("peer-2", 2, "cd"),
      seat("peer-3", 0, "ef"),
      seat("peer-4", 1, "12"),
    ]),
  });
  const joinListening = async () => {
    const { connection, transport } = await match.join(hello({ build: toJson(TRAPPER) }));
    /** How many of each this peer was sent, over all its messages. */
    const heard = { traps: 0, strokes: 0, respawns: 0 };
    transport.on("traps", (data) => {
      heard.traps += parseWireTraps(data)?.traps.length ?? 0;
    });
    transport.on("strokes", (data) => {
      heard.strokes += parseWireStrokes(data)?.segments.length ?? 0;
    });
    transport.on("respawns", (data) => {
      heard.respawns += parseWireRespawns(data)?.respawns.length ?? 0;
    });
    return { connection, heard };
  };
  const third = await joinListening();
  const mate = await joinListening();
  const foe = await joinListening();
  const foes = [foe, await joinListening()];
  await match.step(TICK_SECONDS);
  const sim = steps.mock.contexts[0] as MatchSimulation | undefined;
  if (sim === undefined) {
    throw new Error("the match took no step");
  }
  return { match, sim, third, mate, foe, foes };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a three-team match through the P2P host (#5809)", () => {
  it("sends team 2's trap to team 2 as it is set, and to no other team", async () => {
    const { match, third, mate, foes } = await threeTeams();
    third.connection.sendIntent({ kind: "use-skill", slot: 0 });
    await match.step(2.5);
    for (const { connection } of [third, mate]) {
      expect(connection.getSnapshot().traps).toEqual([
        expect.objectContaining({ skillId: "ranger.barbed-trap", team: 2 }),
      ]);
    }
    expect(foes.map(({ heard }) => heard.traps)).toEqual([0, 0]);
  });

  it("sends team 2's compass strokes to team 2 alone", async () => {
    const { match, third, mate, foes } = await threeTeams();
    third.connection.sendCall({
      kind: "stroke",
      strokeId: 1,
      points: [
        [300, 200],
        [320, 210],
      ],
    });
    await settle();
    await match.step(TICK_SECONDS);
    expect(mate.connection.getCalls().strokes).toHaveLength(1);
    expect(foes.map(({ heard }) => heard.strokes)).toEqual([0, 0]);
  });

  it("counts team 2's dead down to team 2 alone", async () => {
    const { match, sim, third, mate, foe, foes } = await threeTeams();
    const id = third.connection.selfSessionId;
    const victim = sim.get(id);
    if (victim === undefined) {
      throw new Error("the third team is not in the match");
    }
    victim.combatant.health = 1;
    victim.combatant.statuses.apply("bleeding", 10, foe.connection.selfSessionId, new Map());
    for (let i = 0; i < 100 && self(third.connection)?.dead !== true; i += 1) {
      await match.step(TICK_SECONDS);
    }
    const before = playerIn(mate.connection.getSnapshot(), id)?.respawnIn;
    await match.step(2);
    const after = playerIn(mate.connection.getSnapshot(), id)?.respawnIn;
    expect(before).toBeGreaterThan(0);
    expect(after).toBe((before ?? 0) - 2);
    expect(foes.map(({ heard }) => heard.respawns)).toEqual([0, 0]);
  });

  it("shows every team's relic to every team", async () => {
    const { third, foes } = await threeTeams();
    for (const { connection } of [third, ...foes]) {
      expect(connection.getSnapshot().relics.map(({ team }) => team)).toEqual([0, 1, 2]);
    }
  });
});
