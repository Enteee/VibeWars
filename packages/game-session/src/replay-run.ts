import {
  MINIMAL_GW_INSPIRED_PVP_V1 as RULESET,
  MatchTally,
  ZERO,
  applyIntent,
  loadoutOf,
  type MatchOutcome,
  type MatchRules,
} from "@vibewars/game-core";
import type {
  RechargeMessage,
  WireCombat,
  WirePreMatch,
  WireRosterEntry,
  WireSkillBar,
  WireSnapshot,
  WireSummaryRow,
} from "@vibewars/game-protocol";

import {
  forgetEarliestGone,
  heldSpawns,
  summaryRows,
  wireRoster,
  wireSnapshot,
  type PreStart,
} from "./match-frame.js";
import type { HostMap } from "./match-host.js";
import { createMatchSimulation, participantSpec, type SeatSetup } from "./match-setup.js";
import { rechargeState } from "./recharge.js";
import type { MatchReplay, ReplayInput } from "./replay.js";
import { skillBarSlots, wireCombat, type SeatIdentity } from "./wire.js";

const TICK_SECONDS = 1 / RULESET.tickRateHz;

/** What a rerun ends with: enough to tell it from the match it replays. */
export interface Rerun {
  readonly outcome: MatchOutcome;
  readonly ticks: number;
  /** Each participant's health at the end, by id. */
  readonly health: ReadonlyMap<string, number>;
}

/** Who sat in a seat, which a replay does not say: the match's summary does. */
export type ReplaySeatName = Pick<
  WireSummaryRow,
  "id" | "name" | "guildTag" | "heroRank" | "signet"
>;

/** One tick of a replay, as the host's observers were sent it. */
export interface ReplayFrame {
  readonly roster: readonly WireRosterEntry[];
  readonly snapshot: WireSnapshot;
}

/** A seat's skill bar at a tick, as the host tells its player (#6135). */
export interface ReplayBarState extends WireSkillBar {
  /** Whose it is. */
  readonly id: string;
  readonly recharge: RechargeMessage;
}

/** A replay being run again, a tick at a time (#6133). */
export interface ReplayRun {
  /** The ticks run so far. */
  readonly tick: number;
  /** At the replay's last tick: there is nothing more to step. */
  readonly done: boolean;
  readonly outcome: MatchOutcome;
  /** Runs one tick, and gives its combat; nothing once `done`. */
  stepTick(): readonly WireCombat[];
  /** The match as it stands, built as the host builds it. */
  frame(): ReplayFrame;
  /** The skill bar of `id` as it stands; `undefined` for one not in the simulation. */
  bar(id: string): ReplayBarState | undefined;
  /** The match's totals so far, a line per seat it ever had. */
  summary(): readonly WireSummaryRow[];
  /** Each participant's health, by id. */
  health(): ReadonlyMap<string, number>;
}

/**
 * `replay` set up to run again on `map` under `matchRules` (#3572): the
 * host's simulation, built alike, given every input at its tick and held
 * until its `start` (#3818). The same build gets the same match; any wall
 * clock or `Math.random` in the simulation would not. A seat `names` does
 * not name goes by its id.
 */
export function createReplayRun(
  replay: MatchReplay,
  map: HostMap,
  matchRules: MatchRules,
  names: readonly ReplaySeatName[],
): ReplayRun {
  const sim = createMatchSimulation(map, replay.seed, matchRules);
  // Held before it (#3818); a replay without one never started.
  const start = replay.inputs.find((input) => input[1] === "start")?.[0];
  /** The seats that ever sat before the start: who the wait was for. */
  const expected = new Set(
    replay.inputs.flatMap((input) =>
      input[1] === "add" && (start === undefined || input[0] <= start) ? [input[2].id] : [],
    ),
  ).size;
  const named = new Map(names.map((seat) => [seat.id, seat]));
  /** Who sits now, and who ever sat, as far back as the host remembers: one gone keeps its line in the summary. */
  const seats = new Map<string, SeatIdentity>();
  const everSeated = new Map<string, SeatIdentity>();
  /** Every body's team as the tick began, a creature's too, as the host tallies it. */
  const teams = new Map<string, number>();
  const tally = new MatchTally(
    (id) => everSeated.get(id)?.team ?? teams.get(id),
    (id) => everSeated.has(id),
  );
  const seat = (setup: SeatSetup): void => {
    const who = named.get(setup.id);
    const { primaryProfession, secondaryProfession } = loadoutOf(setup.build);
    const identity: SeatIdentity = {
      name: who?.name ?? setup.id,
      guildTag: who?.guildTag ?? null,
      heroRank: who?.heroRank ?? 0,
      team: setup.team,
      primaryProfession,
      secondaryProfession,
      bot: setup.bot,
      signet: who?.signet ?? null,
    };
    seats.set(setup.id, identity);
    everSeated.set(setup.id, identity);
    forgetEarliestGone(everSeated, seats);
  };
  const apply = (input: ReplayInput): void => {
    switch (input[1]) {
      case "intent":
        applyIntent(sim, input[2], input[3]);
        return;
      case "add":
        sim.add(participantSpec(map, input[2]));
        seat(input[2]);
        return;
      case "remove":
        sim.remove(input[2]);
        seats.delete(input[2]);
        return;
      case "drop":
        sim.setInputDirection(input[2], ZERO);
        sim.get(input[2])?.combatant.cast.cancelCast();
        return;
      case "forfeit":
        sim.forfeit(input[2], new Set(input[3]));
        return;
      case "awaited":
        sim.setAwaitedTeams(new Set(input[2]));
        return;
      case "called":
        sim.setCalledTarget(input[2], input[3] ?? undefined);
        return;
      case "start":
        return;
      case "countdown":
        countdownEnds = input[0] + input[2];
        return;
    }
  };
  // The tick the countdown ends at, once it has begun (#3910).
  let countdownEnds: number | undefined;
  let next = 0;
  const applyDue = (): void => {
    for (let input = replay.inputs[next]; input !== undefined && input[0] <= sim.tick;) {
      next += 1;
      apply(input);
      input = replay.inputs[next];
    }
  };
  /** The wait as the host told it, from what the replay has of it; `null` once started. */
  const preStart = (): PreStart | null => {
    if (start !== undefined && (sim.tick > start || start === 0)) {
      return null;
    }
    const told: WirePreMatch = {
      joined: seats.size,
      expected,
      secondsLeft:
        countdownEnds === undefined
          ? null
          : Math.max(0, Math.ceil((countdownEnds - sim.tick) / RULESET.tickRateHz)),
      spawns: heldSpawns(sim, seats),
    };
    return { phase: countdownEnds === undefined ? "waiting" : "countdown", told };
  };
  /** What was done on the last tick, after its step: no step follows to apply it. */
  const applyLast = (): void => {
    if (sim.tick >= replay.ticks) {
      applyDue();
    }
  };
  applyLast();
  return {
    get tick() {
      return sim.tick;
    },
    get done() {
      return sim.tick >= replay.ticks;
    },
    get outcome() {
      return sim.outcome;
    },
    stepTick() {
      if (sim.tick >= replay.ticks) {
        return [];
      }
      applyDue();
      for (const participant of sim.participants()) {
        teams.set(participant.id, participant.combatant.team);
      }
      const { log } =
        start !== undefined && sim.tick >= start
          ? sim.step(TICK_SECONDS)
          : sim.stepHeld(
              TICK_SECONDS,
              countdownEnds === undefined ? null : (countdownEnds - sim.tick) * TICK_SECONDS,
            );
      tally.add(log);
      applyLast();
      return wireCombat(log);
    },
    frame() {
      const { entries } = wireRoster(sim, seats);
      return {
        roster: entries,
        snapshot: wireSnapshot(sim, new Set(entries.map(({ id }) => id)), preStart()),
      };
    },
    bar(id) {
      const participant = sim.get(id);
      if (participant === undefined) {
        return undefined;
      }
      const { skillBar, combatant } = participant;
      return {
        id,
        slots: skillBarSlots(skillBar, combatant.cast, combatant, sim.elapsedSeconds),
        ranks: Object.fromEntries(combatant.attributeRanks),
        recharge: rechargeState(skillBar, combatant.cast),
      };
    },
    summary: () => summaryRows(everSeated, tally),
    health: () =>
      new Map(
        [...sim.participants()].map((participant) => [
          participant.id,
          participant.combatant.health,
        ]),
      ),
  };
}

/** Runs `replay` to the tick the match finished at, headless: its outcome. */
export function rerun(replay: MatchReplay, map: HostMap, matchRules: MatchRules): Rerun {
  const run = createReplayRun(replay, map, matchRules, []);
  while (!run.done) {
    run.stepTick();
  }
  return { outcome: run.outcome, ticks: run.tick, health: run.health() };
}
