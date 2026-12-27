import {
  listedArmor,
  raisedMaxEnergy,
  raisedMaxHealth,
  swingProgress,
  type MatchSimulation,
  type MatchTally,
  type Participant,
} from "@vibewars/game-core";
import {
  MAX_LOBBY_PLAYERS,
  MAX_WIRE_GROUND_EFFECTS,
  MAX_WIRE_PROJECTILES,
  type WirePlayer,
  type WirePreMatch,
  type WireRoster,
  type WireSnapshot,
  type WireSummaryRow,
  type WireTeam,
} from "@vibewars/game-protocol";

import {
  groundEffectSnapshot,
  statusSnapshot,
  statusWireIndex,
  wireCarried,
  wireIdentity,
  wireStatuses,
  wireTeam,
  type SeatIdentity,
} from "./wire.js";

/**
 * What one tick of a `MatchSimulation` looks like on the wire: built here
 * for the host, and for a replay running the same match again (#6133), so
 * the two never differ.
 */

/** A match held before its start (#3818): which part of the wait, and what is told of it. */
export interface PreStart {
  readonly phase: "waiting" | "countdown";
  readonly told: WirePreMatch;
}

/** Who a line of the summary is about. */
export interface SummarySeat {
  readonly name: string;
  readonly guildTag: string | null;
  readonly heroRank: number;
  readonly team: WireTeam;
  readonly signet: number | null;
}

function round(value: number, places: number): number {
  const scale = 10 ** places;
  return Math.round(value * scale) / scale;
}

/** One body as the wire carries it, every energy shown. */
function wirePlayer(sim: MatchSimulation, participant: Participant): WirePlayer {
  const { combatant } = participant;
  const cast = combatant.cast.activeCast;
  const swing = swingProgress(combatant);
  const pips = sim.pips(participant);
  return {
    id: participant.id,
    x: participant.position.x,
    y: participant.position.y,
    facing: round(participant.facing, 2),
    layer: participant.layer,
    targetId: participant.targetId ?? null,
    attackTargetId: combatant.attack?.targetId ?? null,
    walking:
      participant.walkGoal !== undefined ||
      participant.pendingSkill !== undefined ||
      participant.interact !== undefined,
    health: Math.round(combatant.health),
    // Raised by Endure Pain and its kind (#1359): the bar shows the larger maximum.
    maxHealth: raisedMaxHealth(combatant),
    // Energy below 0 is GW1's hidden energy (#489): nobody sees it.
    energy: Math.max(0, Math.round(combatant.energy)),
    // Raised by Mighty Was Vorizun (#1464), as health is.
    maxEnergy: raisedMaxEnergy(combatant),
    overcast: Math.round(combatant.overcast),
    morale: combatant.morale,
    armor: listedArmor(combatant.equipment),
    weaponId: combatant.equipment.mainHand.weapon.id,
    offhandId: combatant.equipment.offhandId ?? null,
    dead: combatant.dead,
    corpseExploited: participant.corpseExploited,
    castingSkillId: cast?.skillId ?? null,
    castRemaining: cast?.remainingSeconds ?? 0,
    castTotal: cast?.totalSeconds ?? 0,
    swingElapsed: round(swing.elapsed, 3),
    swingTotal: round(swing.total, 3),
    knockdownRemaining: round(combatant.knockdownRemaining, 2),
    invulnerableSeconds: round(combatant.invulnerableRemaining, 2),
    // Up, so a client never shows a teleport ready before the host has it.
    teleportReadyAt: Math.ceil(participant.teleportReadyAt * 10) / 10,
    healthPips: pips.health,
    energyPips: pips.energy,
    statuses: wireStatuses(combatant.statuses.active).map((status) => {
      const { id, ...times } = statusSnapshot(status, sim.elapsedSeconds, cast);
      return { status: statusWireIndex(id), ...times };
    }),
  };
}

/** Who every body the wire carries is (#5797). */
export function wireRoster(
  sim: MatchSimulation,
  seats: ReadonlyMap<string, SeatIdentity>,
): WireRoster {
  return {
    tick: sim.tick,
    entries: [...sim.participants()].flatMap((participant) => {
      const who = wireIdentity(participant, seats, sim.elapsedSeconds);
      return who === undefined ? [] : [{ id: participant.id, ...who }];
    }),
  };
}

/** Where each body a snapshot shows is held before the start, at its own spawn (#3909). */
export function heldSpawns(
  sim: MatchSimulation,
  seats: ReadonlyMap<string, SeatIdentity>,
): WirePreMatch["spawns"] {
  return [...sim.participants()].flatMap((participant) => {
    const held = sim.heldAt(participant.id);
    return held === undefined || wireIdentity(participant, seats, sim.elapsedSeconds) === undefined
      ? []
      : [{ id: participant.id, x: held.at.x, y: held.at.y, layer: held.layer }];
  });
}

/** The match as it stands, with the bodies `named` in the roster and every energy. */
export function wireSnapshot(
  sim: MatchSimulation,
  named: ReadonlySet<string>,
  pre: PreStart | null,
): WireSnapshot {
  return {
    tick: sim.tick,
    elapsedSeconds: sim.elapsedSeconds,
    score: [...sim.score.byTeam.values()],
    phase: sim.phase === "finished" ? "finished" : (pre?.phase ?? "active"),
    preMatch: pre?.told ?? null,
    winningTeam: wireTeam(sim.outcome.winningTeam),
    endReason: sim.outcome.reason ?? null,
    players: [...sim.participants()].flatMap((participant) =>
      named.has(participant.id) ? [wirePlayer(sim, participant)] : [],
    ),
    // The newest, if ever there were more than a snapshot may carry: a
    // client refuses a whole snapshot past the cap.
    projectiles: sim.projectiles.slice(-MAX_WIRE_PROJECTILES).map((shot) => ({
      id: shot.id,
      attackerId: shot.attackerId,
      skillId: shot.skillHit?.kind === "spell" ? shot.skillHit.skill.id : null,
      attackSkillId: shot.skillHit?.kind === "attack" ? shot.skillHit.skill.id : null,
      from: shot.from,
      to: shot.aimPoint,
      fromLayer: shot.fromLayer,
      toLayer: shot.toLayer,
      launchedAt: sim.elapsedSeconds - shot.elapsed,
      flightSeconds: shot.flightSeconds,
    })),
    // The newest, as for projectiles; a team the wire has no colour for is
    // not drawn. A trap goes to its own team alone (`sendTraps`).
    groundEffects: sim.groundEffects
      .filter((effect) => effect.act.kind !== "trap")
      .slice(-MAX_WIRE_GROUND_EFFECTS)
      .flatMap((effect) => {
        const team = wireTeam(effect.team);
        return team === null ? [] : [{ ...groundEffectSnapshot(effect, sim.elapsedSeconds), team }];
      }),
    flags: sim.flags.flatMap((flag) => wireCarried(flag) ?? []),
    stand:
      sim.stand === undefined
        ? null
        : { holder: wireTeam(sim.stand.holder), heldSeconds: sim.stand.heldSeconds },
    aggression: sim.aggressionByTeam.map((total) => Math.round(total)),
    relics: sim.relics.flatMap((relic) => wireCarried(relic) ?? []),
    altar: sim.altar ?? null,
    altarHolder: wireTeam(sim.altarState.holder),
    altarHeldSeconds: sim.altarState.heldSeconds,
    gates: sim.gates.map((gate) => gate.open),
    switches: sim.switches.map((lever) => (lever.shown ? lever.up : null)),
    teleports: sim.teleports.map((teleport) => teleport.on),
    breakables: sim.breakables.map((breakable) => breakable.health),
    decks: sim.switchedDecks.map(({ up, crossings }) => ({ up, cracks: crossings })),
    lifts: sim.lifts.map(({ phase, progress }) => ({ phase, progress })),
    capturePoints: sim.capturePoints.map((point) => ({
      x: point.position.x,
      y: point.position.y,
      layer: point.layer,
      owner: wireTeam(point.owner),
      capturer: wireTeam(point.capturer),
      // Within [0, 1] by construction; rounded as the other floats are.
      progress: round(point.progress, 3),
      contested: point.contested.flatMap((team) => wireTeam(team) ?? []),
    })),
  };
}

/**
 * Keeps `everSeated` to the `MAX_LOBBY_PLAYERS` lines `ended` carries, as
 * a seat is added: past it, the earliest one no longer in `seats` goes.
 */
export function forgetEarliestGone(
  everSeated: Map<string, unknown>,
  seats: ReadonlyMap<string, unknown>,
): void {
  for (const id of everSeated.keys()) {
    if (everSeated.size <= MAX_LOBBY_PLAYERS) {
      break;
    }
    if (!seats.has(id)) {
      everSeated.delete(id);
    }
  }
}

/** One whole-number line per seat in `seated`, in its order. */
export function summaryRows(
  seated: ReadonlyMap<string, SummarySeat>,
  tally: MatchTally,
): WireSummaryRow[] {
  return [...seated].map(([id, { name, guildTag, heroRank, team, signet }]) => {
    const row = tally.row(id);
    return {
      id,
      name,
      guildTag,
      heroRank,
      team,
      signet,
      damage: Math.round(row.damage),
      healing: Math.round(row.healing),
      taken: Math.round(row.taken),
      kills: row.kills,
      deaths: row.deaths,
      interrupts: row.interrupts,
    };
  });
}
