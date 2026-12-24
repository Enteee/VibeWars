import {
  MAX_ROSTER_PARTS,
  MAX_WIRE_ACTORS,
  type WireRoster,
  type WireRosterEntry,
  type WireRosterPart,
} from "@vibewars/game-protocol";

import { messageBytes } from "./transport.js";
import type { WireIdentity } from "./wire.js";

/**
 * `roster` cut into the parts the host sends as `"roster"` (#5797), each
 * at most `maxBytes` as JSON, as `packCombat` cuts a tick's combat: every
 * body in order. Always at least one part.
 */
export function packRoster(roster: WireRoster, maxBytes: number): WireRosterPart[] {
  const { tick, entries } = roster;
  const envelope = messageBytes({
    tick,
    entries: [],
    part: MAX_ROSTER_PARTS,
    parts: MAX_ROSTER_PARTS,
  });
  const runs: WireRosterEntry[][] = [];
  let run: WireRosterEntry[] = [];
  let bytes = envelope;
  for (const entry of entries) {
    const size = messageBytes(entry);
    if (run.length > 0 && bytes + 1 + size > maxBytes) {
      runs.push(run);
      run = [];
      bytes = envelope;
    }
    bytes += (run.length === 0 ? 0 : 1) + size;
    run.push(entry);
  }
  runs.push(run);
  return runs.map((each, part) => ({ tick, entries: each, part, parts: runs.length }));
}

/**
 * Puts a `"roster"`'s parts back together (#5797): fed every part as it
 * arrives, it returns who each body is by id once the last is in, and
 * `undefined` otherwise. The parts come in order, as the transport
 * promises; one out of place drops its roster, and one from before the
 * last whole roster is dropped.
 */
export function rosterAssembler(): (
  part: WireRosterPart,
) => ReadonlyMap<string, WireIdentity> | undefined {
  let assembled: number | undefined;
  let pending: WireRosterPart[] = [];

  return (part) => {
    if (assembled !== undefined && part.tick < assembled) {
      return undefined;
    }
    if (part.part === 0) {
      pending = [];
    }
    const first = pending[0] ?? part;
    if (part.part !== pending.length || part.tick !== first.tick || part.parts !== first.parts) {
      pending = [];
      return undefined;
    }
    pending.push(part);
    if (pending.length < part.parts) {
      return undefined;
    }
    const entries = pending.flatMap((each) => each.entries);
    pending = [];
    if (entries.length > MAX_WIRE_ACTORS) {
      return undefined;
    }
    assembled = part.tick;
    return new Map(entries.map(({ id, ...who }) => [id, who]));
  };
}
