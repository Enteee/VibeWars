import {
  MAX_WIRE_ACTORS,
  MAX_WIRE_GROUND_EFFECTS,
  MAX_WIRE_PROJECTILES,
  type WireGroundEffect,
  type WirePlayer,
  type WirePlayerPatch,
  type WireProjectile,
  type WireSnapshot,
  type WireSnapshotPart,
} from "@vibewars/game-protocol";

import { messageBytes } from "./transport.js";

/**
 * What one tick sends (#5797): `snapshot` with only the players new since
 * the tick `since`, the `patches` of the others, and who is `gone`.
 * `since` is `null` for a keyframe, which lists every player.
 */
export interface SnapshotDelta {
  readonly snapshot: WireSnapshot;
  readonly since: number | null;
  readonly patches: readonly WirePlayerPatch[];
  readonly gone: readonly string[];
}

interface Run {
  readonly players: WirePlayer[];
  readonly patches: WirePlayerPatch[];
  readonly projectiles: WireProjectile[];
  readonly groundEffects: WireGroundEffect[];
}

function emptyRun(): Run {
  return { players: [], patches: [], projectiles: [], groundEffects: [] };
}

function runLength(run: Run): number {
  return (
    run.players.length + run.patches.length + run.projectiles.length + run.groundEffects.length
  );
}

/**
 * `delta` cut into parts each at most `maxBytes` as JSON (#662): what
 * the host sends as a tick's `"snapshot"` messages, so a message stays
 * one Trystero frame however many fields a player grows.
 *
 * Players first, then patches, then projectiles, then ground effects (#1087), in order, packed greedily the way
 * `packCombat` packs combat: each entry is measured once and the running
 * size is exact without serialising a part again. The header is measured
 * with `part` and `parts` as wide as they could print. An entry over
 * `maxBytes` on its own goes alone, never dropped or split;
 * the transport adapter says so (#403). A tick that fits, as most do, is
 * one part, measured in one go.
 */
export function packSnapshot(delta: SnapshotDelta, maxBytes: number): WireSnapshotPart[] {
  const { snapshot, since, patches, gone } = delta;
  const { players, projectiles, groundEffects, ...fields } = snapshot;
  const header = { ...fields, since, gone };
  const widest = Math.max(
    1,
    players.length + patches.length + projectiles.length + groundEffects.length,
  );
  const whole = messageBytes({
    ...header,
    part: widest,
    parts: widest,
    players,
    patches,
    projectiles,
    groundEffects,
  });
  if (whole <= maxBytes) {
    return [{ ...header, part: 0, parts: 1, players, patches, projectiles, groundEffects }];
  }
  const empty = messageBytes({
    ...header,
    part: widest,
    parts: widest,
    ...emptyRun(),
  });

  const runs: Run[] = [];
  let run = emptyRun();
  let bytes = empty;
  const place = <T>(entry: T, list: (run: Run) => T[]): void => {
    const size = messageBytes(entry);
    if (runLength(run) > 0 && bytes + (list(run).length === 0 ? 0 : 1) + size > maxBytes) {
      runs.push(run);
      run = emptyRun();
      bytes = empty;
    }
    bytes += (list(run).length === 0 ? 0 : 1) + size;
    list(run).push(entry);
  };
  for (const player of players) {
    place(player, (into) => into.players);
  }
  for (const patch of patches) {
    place(patch, (into) => into.patches);
  }
  for (const projectile of projectiles) {
    place(projectile, (into) => into.projectiles);
  }
  for (const effect of groundEffects) {
    place(effect, (into) => into.groundEffects);
  }
  if (runs.length === 0 || runLength(run) > 0) {
    runs.push(run);
  }

  return runs.map((each, part) => ({
    ...header,
    part,
    parts: runs.length,
    players: each.players,
    patches: each.patches,
    projectiles: each.projectiles,
    groundEffects: each.groundEffects,
  }));
}

/** Whether two parts of one tick agree on everything but their runs. */
function sameHeader(a: WireSnapshotPart, b: WireSnapshotPart): boolean {
  return (
    a.parts === b.parts &&
    a.since === b.since &&
    a.elapsedSeconds === b.elapsedSeconds &&
    a.score[0] === b.score[0] &&
    a.score[1] === b.score[1] &&
    a.phase === b.phase &&
    a.preMatch?.joined === b.preMatch?.joined &&
    a.preMatch?.expected === b.preMatch?.expected &&
    a.preMatch?.secondsLeft === b.preMatch?.secondsLeft &&
    a.winningTeam === b.winningTeam &&
    a.endReason === b.endReason
  );
}

interface Pending {
  readonly tick: number;
  readonly parts: (WireSnapshotPart | undefined)[];
  received: number;
  /** A malformed part came: the rest of this tick is dropped too. */
  broken: boolean;
}

/**
 * Puts each tick's `"snapshot"` parts back together (#662): fed every
 * part as it arrives, it returns the whole `SnapshotDelta` once the last
 * of a tick's parts is in, and `undefined` otherwise.
 *
 * Parts are placed by `part`, never by arrival order. It holds at most
 * one unfinished tick: a part of a newer one discards it, and a part of
 * a tick at or below the last assembled is dropped. A tick with a part
 * twice, a header disagreeing with another part's, or totals past the
 * caps is dropped whole, as a snapshot past a cap always was.
 */
export function snapshotAssembler(): (part: WireSnapshotPart) => SnapshotDelta | undefined {
  let assembled: number | undefined;
  let pending: Pending | undefined;

  return (part) => {
    if (assembled !== undefined && part.tick <= assembled) {
      return undefined;
    }
    if (pending !== undefined && part.tick < pending.tick) {
      return undefined;
    }
    if (pending?.tick !== part.tick) {
      pending = {
        tick: part.tick,
        parts: Array.from({ length: part.parts }, () => undefined),
        received: 0,
        broken: false,
      };
    }
    if (pending.broken) {
      return undefined;
    }
    const first = pending.parts.find((each) => each !== undefined);
    if (
      part.parts !== pending.parts.length ||
      pending.parts[part.part] !== undefined ||
      (first !== undefined && !sameHeader(first, part))
    ) {
      pending.broken = true;
      return undefined;
    }
    pending.parts[part.part] = part;
    pending.received += 1;
    if (pending.received < pending.parts.length) {
      return undefined;
    }

    const parts = pending.parts.filter((each) => each !== undefined);
    pending = undefined;
    assembled = part.tick;
    const players = parts.flatMap((each) => each.players);
    const patches = parts.flatMap((each) => each.patches);
    const projectiles = parts.flatMap((each) => each.projectiles);
    const groundEffects = parts.flatMap((each) => each.groundEffects);
    if (
      players.length > MAX_WIRE_ACTORS ||
      patches.length > MAX_WIRE_ACTORS ||
      projectiles.length > MAX_WIRE_PROJECTILES ||
      groundEffects.length > MAX_WIRE_GROUND_EFFECTS
    ) {
      return undefined;
    }
    return {
      snapshot: {
        tick: part.tick,
        elapsedSeconds: part.elapsedSeconds,
        score: part.score,
        phase: part.phase,
        preMatch: part.preMatch,
        winningTeam: part.winningTeam,
        endReason: part.endReason,
        players,
        projectiles,
        groundEffects,
        flags: part.flags,
        stand: part.stand,
        aggression: part.aggression,
        relics: part.relics,
        altar: part.altar,
        altarHolder: part.altarHolder,
        altarHeldSeconds: part.altarHeldSeconds,
        capturePoints: part.capturePoints,
        gates: part.gates,
        switches: part.switches,
        teleports: part.teleports,
        breakables: part.breakables,
        decks: part.decks,
        lifts: part.lifts,
      },
      since: part.since,
      patches,
      gone: part.gone,
    };
  };
}
