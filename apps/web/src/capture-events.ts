/**
 * `?capture` (#3811): the combat events of a match, for `scripts/promo`.
 * The promo cut picks its slow-mo and its beat from them. Without the flag
 * nothing is recorded and `window.__capture` does not exist.
 */

/** One combat event as the cut needs it: when it was seen, and what it was. */
export interface CaptureEvent {
  /** `performance.now()` in ms, the clock Playwright's page also reads. */
  readonly t: number;
  readonly kind: string;
  /** The skill that caused it, `""` for a weapon or the world. */
  readonly skillId: string;
  /**
   * Whether the local seat caused it: the trailer shoots its own player, not
   * any bot. Damage the seat takes never counts, see `ownEvent`.
   */
  readonly own: boolean;
  /** The layer the local seat stood on then; `null` when it had no position. */
  readonly layer: number | null;
  /**
   * How far the nearer of the event's caster and target stood from the
   * local seat then (#4627): the cut lands on the first clash near its
   * player, its own hits included. `null` with neither known.
   */
  readonly range: number | null;
}

/**
 * The wire names a condition's victim as the caster of its damage, so a
 * burn on the local player would read as them acting.
 */
export function ownEvent(
  selfId: string,
  casterId: string,
  event: { readonly kind: string; readonly targetId: string },
): boolean {
  return casterId === selfId && !(event.kind === "damage" && event.targetId === selfId);
}

/** What the local player has targeted, for the capture script to hold on to. */
export interface CaptureTarget {
  readonly alive: boolean;
  readonly foe: boolean;
  readonly distance: number;
}

interface Targeting {
  readonly sessionId: string;
  readonly targetSessionId?: string | undefined;
  readonly team: number;
  readonly dead: boolean;
  readonly x: number;
  readonly y: number;
}

/** `null` with no seat or no target. */
export function captureTarget(players: readonly Targeting[], selfId: string): CaptureTarget | null {
  const self = players.find((p) => p.sessionId === selfId);
  const target = players.find((p) => p.sessionId === self?.targetSessionId);
  if (self === undefined || target === undefined) {
    return null;
  }
  return {
    alive: !target.dead,
    foe: target.team !== self.team,
    distance: Math.hypot(target.x - self.x, target.y - self.y),
  };
}

/** Whether the page asked to record its events: `?capture`. */
export function capturing(search: string): boolean {
  return new URLSearchParams(search).has("capture");
}

/** The page's list, on `window.__capture`, or `undefined` without `?capture`. */
export function captureEvents(search: string): CaptureEvent[] | undefined {
  if (!capturing(search)) {
    return undefined;
  }
  const shown: unknown = Reflect.get(window, "__capture");
  if (Array.isArray(shown)) {
    return shown as CaptureEvent[];
  }
  const events: CaptureEvent[] = [];
  Object.assign(window, { __capture: events });
  return events;
}

/** What the capture script steers by: the local player's spot and layer, and which gates are open. */
export interface CaptureState {
  /** The local seat's player; `null` before spawn, or as a watcher. */
  readonly position: { readonly x: number; readonly y: number } | null;
  /** The layer that seat stands on; `null` when it has no position. */
  readonly layer: number | null;
  /** The match's gates in map order. */
  readonly gatesOpen: readonly boolean[];
  readonly target: CaptureTarget | null;
}

/**
 * Expose `window.__captureState()` over `read`, with `?capture` only: the
 * trailer's script polls it to walk onto a plate and to cut on a gate opening.
 */
export function exposeCaptureState(search: string, read: () => CaptureState): void {
  if (capturing(search)) {
    Object.assign(window, { __captureState: read });
  }
}
