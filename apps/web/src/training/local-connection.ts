import {
  MINIMAL_GW_INSPIRED_PVP_V1,
  adrenalineLossIn,
  applyIntent,
  callCandidateOf,
  companionMode,
  creatureAuraRadius,
  drainAccumulator,
  isCallable,
  raisedMaxEnergy,
  listedArmor,
  raisedMaxHealth,
  resolvedBar,
  swingProgress,
  type MatchSimulation,
  type NetPips,
  type Participant,
  type ProfessionId,
  type ResolvedLoadout,
  type SkillBar,
  type SlotSkill,
  type StepResult,
} from "@vibewars/game-core";
import type {
  CastRefusedMessage,
  ClientIntent,
  MapDescriptor,
  PeerCall,
} from "@vibewars/game-protocol";
import {
  armedAttackSnapshot,
  createCallBoard,
  groundEffectSnapshot,
  respawnIn,
  sameSkillBar,
  skillBarSlots,
  statusSnapshot,
  wireStatuses,
  wireWeaponSets,
  type CallsSnapshot,
  type CombatMessage,
  type Guild,
  type MatchConnection,
  type MatchSnapshot,
  type PlayerSnapshot,
  type SkillSlot,
} from "@vibewars/game-session";

/**
 * A `MatchConnection` backed by a `MatchSimulation` running in this tab
 * (#2 §4.3), for the Training Ground.
 *
 * The renderer, the input handling and the combat feedback are written
 * against `MatchConnection`, so they cannot tell this from the server.
 * That is the point: the training arena measures the identical code a
 * match runs. It is never a source of truth for a networked match
 * (ADR-0020); nothing it computes is ever sent anywhere.
 */

export interface LocalMatchConnection extends MatchConnection {
  readonly simulation: MatchSimulation;
  /** Advance the clock by a frame's worth of wall time; runs whole ticks. */
  advance(elapsedSeconds: number): void;
  /** Every step's result, including the status ticks `onCombat` folds away. */
  onStep(handler: (result: StepResult) => void): void;
  /** Swap the player's build in place; the skill bar follows. */
  rearm(loadout: ResolvedLoadout, skillBar: SkillBar): void;
}

/** One simulation tick, at the ruleset's rate, exactly as the server steps. */
export const TICK_SECONDS = 1 / MINIMAL_GW_INSPIRED_PVP_V1.tickRateHz;

/** A participant's professions, as a snapshot carries them (#281). */
export interface Professions {
  readonly primary: ProfessionId | undefined;
  readonly secondary: ProfessionId | undefined;
}

/** A dummy's: it has no build, so no profession. */
export const NO_PROFESSIONS: Professions = { primary: undefined, secondary: undefined };

function toPlayerSnapshot(
  participant: Participant,
  name: string,
  guild: Guild,
  professions: Professions,
  pips: NetPips,
  elapsedSeconds: number,
  /** Whose respawns it is told, as a host tells a team its own (#3367). */
  selfTeam: number,
): PlayerSnapshot {
  const { combatant } = participant;
  const activeCast = combatant.cast.activeCast;
  const swing = swingProgress(combatant);
  return {
    sessionId: participant.id,
    // A creature (#1052) is named for its kind and has no professions.
    name: participant.creature?.name ?? name,
    guildTag: (participant.creature === undefined ? guild.guildTag : null) ?? undefined,
    heroRank: participant.creature === undefined ? guild.heroRank : 0,
    guildCape: (participant.creature === undefined ? guild.guildCape : null) ?? undefined,
    // Training has no other player key to wear anything (ADR-0056).
    worn: undefined,
    x: participant.position.x,
    y: participant.position.y,
    facing: participant.facing,
    layer: participant.layer,
    targetSessionId: participant.targetId,
    attackTargetSessionId: combatant.attack?.targetId,
    walking:
      participant.walkGoal !== undefined ||
      participant.pendingSkill !== undefined ||
      participant.interact !== undefined,
    health: Math.round(combatant.health),
    // Raised by Endure Pain and its kind (#1359), as the host sends it.
    maxHealth: raisedMaxHealth(combatant),
    // Clamped as the host clamps it: energy below 0 is hidden (#489).
    energy: Math.max(0, Math.round(combatant.energy)),
    // Raised by Mighty Was Vorizun (#1464), as the host sends it.
    maxEnergy: raisedMaxEnergy(combatant),
    overcast: Math.round(combatant.overcast),
    morale: combatant.morale,
    armor: listedArmor(combatant.equipment),
    weaponId: combatant.equipment.mainHand.weapon.id,
    offhandId: combatant.equipment.offhandId,
    primaryProfession: participant.creature === undefined ? professions.primary : undefined,
    secondaryProfession: participant.creature === undefined ? professions.secondary : undefined,
    team: combatant.team,
    dead: combatant.dead,
    corpseExploited: participant.corpseExploited,
    respawnIn: combatant.team === selfTeam ? respawnIn(participant) : undefined,
    castingSkillId: activeCast?.skillId,
    castRemaining: activeCast?.remainingSeconds ?? 0,
    castTotal: activeCast?.totalSeconds ?? 0,
    swingElapsed: swing.elapsed,
    swingTotal: swing.total,
    knockdownRemaining: combatant.knockdownRemaining,
    invulnerableSeconds: combatant.invulnerableRemaining,
    teleportReadyAt: participant.teleportReadyAt,
    healthPips: pips.health,
    energyPips: pips.energy,
    statuses: wireStatuses(combatant.statuses.active).map((status) =>
      statusSnapshot(status, elapsedSeconds, activeCast),
    ),
    creature:
      participant.creature === undefined
        ? undefined
        : {
            ownerId: participant.creature.ownerId ?? null,
            kind: participant.creature.kind,
            look: participant.creature.look,
            mode: companionMode(participant.creature),
            armedAttack: armedAttackSnapshot(participant.armedAttack, elapsedSeconds),
            leaderId: participant.creature.leaderId ?? null,
            auraRadius: creatureAuraRadius(participant.creature),
            skillId: participant.creature.skillId ?? null,
          },
    // The Training Ground has dummies, not a lobby's bots.
    bot: false,
    // No lobby, so no key to draw one from (#2805).
    signet: undefined,
  };
}

export function createLocalConnection(options: {
  readonly simulation: MatchSimulation;
  readonly selfId: string;
  readonly map: MapDescriptor;
  /** What to call each participant: dummies by label, the player by their name. */
  readonly nameOf: (id: string) => string;
  /** Each participant's guild tag (#1406) and cape (#1422): the player's own, a dummy's none. */
  readonly guildOf: (id: string) => Guild;
  /** Each participant's professions: the player's build's, a dummy's none. */
  readonly professionsOf: (id: string) => Professions;
}): LocalMatchConnection {
  const { simulation, selfId, map, nameOf, guildOf, professionsOf } = options;
  // What each slot holds now, a copy standing in one (#469) included.
  const held = (): readonly (SlotSkill | null)[] => {
    const self = simulation.get(selfId);
    return self === undefined ? [] : resolvedBar(self.skillBar, self.combatant.cast);
  };
  // The bar as the host would send it: costs follow the player, glyph and
  // all, and it changes only when a slot does (#637).
  const selfBar = (): (SkillSlot | null)[] => {
    const self = simulation.get(selfId);
    return self === undefined
      ? []
      : skillBarSlots(
          self.skillBar,
          self.combatant.cast,
          self.combatant,
          simulation.elapsedSeconds,
        );
  };
  let skillBar = selfBar();
  let accumulator = 0;
  let closed = false;
  const stepHandlers: ((result: StepResult) => void)[] = [];
  const combatHandlers: ((message: CombatMessage) => void)[] = [];
  const refusalHandlers: ((message: CastRefusedMessage) => void)[] = [];
  // The host's own call board, for your team alone, so the controls can be
  // learned here (#443).
  const calls = createCallBoard(map);
  const alive = (id: string): boolean => simulation.get(id)?.combatant.dead === false;
  const selfTeam = (): 0 | 1 => (simulation.get(selfId)?.combatant.team === 1 ? 1 : 0);
  /** Whether `team` may call `targetId` (#4585): a living foe, or a breakable still standing. */
  const callable = (team: number, targetId: string): boolean =>
    isCallable(
      team,
      callCandidateOf(targetId, (id) => simulation.get(id)?.combatant, simulation.breakables),
    );

  const deliver = (result: StepResult): void => {
    for (const handler of stepHandlers) {
      handler(result);
    }
    for (const entry of result.log) {
      if (entry.events.length === 0) {
        continue;
      }
      // The same envelope the server broadcasts: a status tick goes out
      // as its bearer's, with no skill, a swing as its attacker's, and
      // an area skill says where it landed, for the flash (#5).
      const casterSessionId =
        (entry.cause === "degeneration" ? entry.events[0]?.targetId : entry.sourceId) ?? "";
      const { cause } = entry;
      const skillId = entry.skillId ?? "";
      const weaponId = entry.weaponId ?? "";
      const attributeId = entry.attributeId ?? "";
      const { doubleStrike, events } = entry;
      const base = { casterSessionId, cause, skillId, weaponId, attributeId, doubleStrike, events };
      const message: CombatMessage =
        entry.area === undefined ? base : { ...base, area: entry.area };
      for (const handler of combatHandlers) {
        handler(message);
      }
    }
  };

  const sendIntent = (intent: ClientIntent): void => {
    if (closed) {
      return;
    }
    const refusal = applyIntent(simulation, selfId, intent);
    if (refusal !== null) {
      for (const handler of refusalHandlers) {
        handler(refusal);
      }
    }
  };

  const sendCall = (call: PeerCall): void => {
    if (closed || !alive(selfId)) {
      return;
    }
    const team = selfTeam();
    calls.call(team, selfId, call, simulation.elapsedSeconds, callable);
  };

  const getCalls = (): CallsSnapshot => {
    const now = simulation.elapsedSeconds;
    calls.step(now, callable);
    // Your own lines echo straight back, as pings do (#2391).
    return { ...calls.view(selfTeam(), now), strokes: calls.strokes(selfTeam(), now) };
  };

  return {
    simulation,
    selfSessionId: selfId,
    sendCall,
    getCalls,
    // No pre-match here (#3852): nothing waits for the first frame.
    sceneReady: () => undefined,
    map,
    timeLimitSeconds: null,
    get skillBar() {
      return skillBar;
    },
    get ranks() {
      // Straight from the simulation, so a rearm shows at once.
      return simulation.get(selfId)?.combatant.attributeRanks ?? new Map<string, number>();
    },
    get weaponSets() {
      // Straight from the simulation too: a swap or a rearm shows at once (#489).
      const self = simulation.get(selfId);
      return self === undefined ? undefined : wireWeaponSets(self);
    },
    onConnectionChange() {
      // Nothing to lose: the simulation is in this tab.
    },
    sendIntent,
    getSnapshot(): MatchSnapshot {
      return {
        selfSessionId: selfId,
        players: [...simulation.participants()].map((participant) =>
          toPlayerSnapshot(
            participant,
            nameOf(participant.id),
            guildOf(participant.id),
            professionsOf(participant.id),
            simulation.pips(participant),
            simulation.elapsedSeconds,
            selfTeam(),
          ),
        ),
        score: [...simulation.score.byTeam.values()],
        elapsedSeconds: simulation.elapsedSeconds,
        phase: simulation.phase,
        preMatch: null,
        winningTeam: simulation.outcome.winningTeam,
        endReason: simulation.outcome.reason,
        projectiles: simulation.projectiles.map((shot) => ({
          id: shot.id,
          attackerId: shot.attackerId,
          skillId: shot.skillHit?.kind === "spell" ? shot.skillHit.skill.id : undefined,
          attackSkillId: shot.skillHit?.kind === "attack" ? shot.skillHit.skill.id : undefined,
          from: shot.from,
          to: shot.aimPoint,
          fromLayer: shot.fromLayer,
          toLayer: shot.toLayer,
          launchedAt: simulation.elapsedSeconds - shot.elapsed,
          flightSeconds: shot.flightSeconds,
        })),
        groundEffects: simulation.groundEffects
          .filter((effect) => effect.act.kind !== "trap")
          .map((effect) => groundEffectSnapshot(effect, simulation.elapsedSeconds)),
        // As the host sends them (#1105): your own team's alone.
        traps: simulation.groundEffects
          .filter((effect) => effect.act.kind === "trap" && effect.team === selfTeam())
          .map((effect) => groundEffectSnapshot(effect, simulation.elapsedSeconds)),
        flags: simulation.flags,
        stand: simulation.stand,
        aggression: simulation.aggressionByTeam,
        relics: simulation.relics,
        altar: simulation.altar,
        altarHolder: simulation.altarState.holder ?? undefined,
        altarHeldSeconds: simulation.altarState.heldSeconds,
        capturePoints: simulation.capturePoints,
        gates: simulation.gates.map((gate) => gate.open),
        switches: simulation.switches.map((lever) => (lever.shown ? lever.up : null)),
        teleports: simulation.teleports.map((teleport) => teleport.on),
        breakables: simulation.breakables.map((breakable) => breakable.health),
        decks: simulation.switchedDecks.map(({ up, crossings }) => ({ up, cracks: crossings })),
        lifts: simulation.lifts.map(({ phase, progress }) => ({ phase, progress })),
        // No match with rules ends here, so there is never a summary (#1057).
        summary: undefined,
        chart: undefined,
      };
    },
    onCombat(handler) {
      combatHandlers.push(handler);
    },
    onCastRefused(handler) {
      refusalHandlers.push(handler);
    },
    getAdrenaline() {
      // Straight from the simulation, as the recharges are (#463).
      const combatant = simulation.get(selfId)?.combatant;
      return held().map((slot) => (slot === null ? 0 : (combatant?.adrenaline.get(slot.key) ?? 0)));
    },
    getAdrenalineLossIn() {
      const combatant = simulation.get(selfId)?.combatant;
      return combatant === undefined
        ? null
        : adrenalineLossIn(
            combatant,
            simulation.elapsedSeconds,
            MINIMAL_GW_INSPIRED_PVP_V1.resources.adrenalineLossSeconds,
          );
    },
    getChainMark(targetId) {
      // Straight from the simulation, which drops a mark the tick it runs out (#916).
      return simulation.get(selfId)?.combatant.chainMarks.get(targetId)?.role;
    },
    getRecharges() {
      // Straight from the simulation: there is no wire to extrapolate over.
      const cast = simulation.get(selfId)?.combatant.cast;
      return held().map((slot) => ({
        remaining: (slot === null ? undefined : cast?.rechargeRemaining.get(slot.key)) ?? 0,
        total: (slot === null ? undefined : cast?.rechargeTotal.get(slot.key)) ?? 0,
        spent: slot !== null && cast?.spent.has(slot.key) === true,
      }));
    },
    getQueuedSlot() {
      return simulation.get(selfId)?.combatant.cast.queuedSlot;
    },
    onStep(handler) {
      stepHandlers.push(handler);
    },
    advance(elapsedSeconds) {
      if (closed) {
        return;
      }
      const drained = drainAccumulator(accumulator, elapsedSeconds, TICK_SECONDS);
      accumulator = drained.remainder;
      for (let i = 0; i < drained.ticks; i += 1) {
        deliver(simulation.step(TICK_SECONDS));
        const next = selfBar();
        if (!sameSkillBar(skillBar, next)) {
          skillBar = next;
        }
      }
    },
    rearm(loadout, nextBar) {
      simulation.rearm(selfId, loadout, nextBar);
      skillBar = selfBar();
    },
    disconnect() {
      closed = true;
      stepHandlers.length = 0;
      combatHandlers.length = 0;
      refusalHandlers.length = 0;
      return Promise.resolve();
    },
  };
}
