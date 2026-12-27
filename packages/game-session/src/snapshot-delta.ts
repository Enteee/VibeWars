import { MINIMAL_GW_INSPIRED_PVP_V1 } from "@vibewars/game-core";
import {
  MAX_WIRE_ACTORS,
  type WirePlayer,
  type WirePlayerPatch,
  type WireSnapshot,
  type WireSnapshotPart,
} from "@vibewars/game-protocol";

import { snapshotAssembler, type SnapshotDelta } from "./snapshot-parts.js";

/** How often the host lists every player again (#5797), in ticks: how long a client out of step waits. */
export const KEYFRAME_TICKS = 2 * MINIMAL_GW_INSPIRED_PVP_V1.tickRateHz;

/** The players last sent: what the next tick's delta is from. */
export interface SentPlayers {
  readonly tick: number;
  /** Each player by id, in the order sent. */
  readonly players: ReadonlyMap<string, WirePlayer>;
}

/** `snapshot` with every player listed: what a client needs nothing before. */
export function keyframeOf(snapshot: WireSnapshot): SnapshotDelta {
  return { snapshot, since: null, patches: [], gone: [] };
}

/** Whether two values of one field go out as the same JSON. */
function sameField(a: unknown, b: unknown): boolean {
  return a === b || (typeof a === "object" && JSON.stringify(a) === JSON.stringify(b));
}

/** What changed from `before` to `now`, one player; `undefined` when nothing did. */
function patchOf(before: WirePlayer, now: WirePlayer): WirePlayerPatch | undefined {
  const old = new Map<string, unknown>(Object.entries(before));
  const changed = Object.entries(now).filter(([field, value]) => !sameField(value, old.get(field)));
  return changed.length === 0
    ? undefined
    : { ...(Object.fromEntries(changed) as Partial<WirePlayer>), id: now.id };
}

/**
 * What to send for `full` to whoever has `previous` (#5797): the players
 * who are new, and the fields that changed of the others. Fields, not
 * players: whoever walks, casts or swings changes every tick. A keyframe
 * when there is no `previous`, or for what a delta cannot say: who stayed
 * is not first in `full` in the order they were sent, or lost a field, as
 * a body that changes sides loses its energy (#5806).
 */
export function diffPlayers(
  full: WireSnapshot,
  previous: SentPlayers | undefined,
): { readonly delta: SnapshotDelta; readonly sent: SentPlayers } {
  const players = new Map(full.players.map((player) => [player.id, player]));
  const sent: SentPlayers = { tick: full.tick, players };
  if (previous === undefined) {
    return { delta: keyframeOf(full), sent };
  }
  const before = [...previous.players.values()];
  const stayed = before.filter(({ id }) => players.has(id));
  if (
    stayed.some((old, i) => {
      const now = full.players[i];
      return now?.id !== old.id || Object.keys(old).some((field) => !Object.hasOwn(now, field));
    })
  ) {
    return { delta: keyframeOf(full), sent };
  }
  const patches = stayed.flatMap((old, i) => {
    const now = full.players[i];
    const patch = now === undefined ? undefined : patchOf(old, now);
    return patch === undefined ? [] : [patch];
  });
  const gone = before.flatMap(({ id }) => (players.has(id) ? [] : [id]));
  return {
    delta: {
      snapshot: { ...full, players: full.players.slice(stayed.length) },
      since: previous.tick,
      patches,
      gone,
    },
    sent,
  };
}

/** Whether `player` has all four energy fields or none (#5806). */
function wholeEnergy({ energy, maxEnergy, overcast, energyPips }: WirePlayer): boolean {
  const has = energy !== undefined;
  return [maxEnergy, overcast, energyPips].every((field) => (field !== undefined) === has);
}

/**
 * `players` with `delta` applied: the gone left out, the changed in place,
 * the new at the end. `undefined` for a change of nobody there, or one
 * that leaves the living an exploited corpse, or a foe part of its energy (#5806).
 */
function applyDelta(
  players: readonly WirePlayer[],
  delta: SnapshotDelta,
): WirePlayer[] | undefined {
  const byId = new Map(players.map((player) => [player.id, player]));
  for (const id of delta.gone) {
    byId.delete(id);
  }
  for (const patch of delta.patches) {
    const old = byId.get(patch.id);
    const now = old === undefined ? undefined : { ...old, ...patch };
    if (now === undefined || (now.corpseExploited && !now.dead) || !wholeEnergy(now)) {
      return undefined;
    }
    byId.set(now.id, now);
  }
  for (const player of delta.snapshot.players) {
    byId.set(player.id, player);
  }
  return [...byId.values()];
}

/**
 * Puts the host's snapshots back together (#5797): fed every part as it
 * arrives, it returns the full `WireSnapshot` once a tick is whole, and
 * `undefined` otherwise. A delta from any tick but the last returned is
 * dropped, and so is every one after it until the next keyframe.
 */
export function snapshotApplier(): (part: WireSnapshotPart) => WireSnapshot | undefined {
  const assemble = snapshotAssembler();
  let last: WireSnapshot | undefined;

  return (part) => {
    const delta = assemble(part);
    if (delta === undefined) {
      return undefined;
    }
    if (delta.since === null) {
      last = delta.snapshot;
      return last;
    }
    if (last?.tick !== delta.since) {
      return undefined;
    }
    const players = applyDelta(last.players, delta);
    if (players === undefined || players.length > MAX_WIRE_ACTORS) {
      return undefined;
    }
    last = { ...delta.snapshot, players };
    return last;
  };
}
