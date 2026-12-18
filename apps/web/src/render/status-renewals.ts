/**
 * When a worn status was last renewed in place (#5421): its `endsAt` moved
 * forward by a second or more while it stayed in the body's list.
 *
 * Recurring Insecurity's reapply sends no event: the status loop resets its
 * remaining time in place (`reappliesOnExpiryIf`, `status.ts`), so the client
 * sees the same status with its end a full duration later. A normal tick
 * never moves an end, and the snapshot's jitter stays well under a second.
 * Kept free of Phaser so it is tested without a canvas.
 */

/** How far an end must jump forward to count as a renewal, s. */
export const RENEWED_BY = 1;

/** A status as the watch sees it: its id and when it runs out, match clock s. */
export interface WatchedStatus {
  readonly id: string;
  readonly endsAt: number | null;
}

interface Seen {
  readonly endsAt: number | null;
  readonly renewedAt: number | null;
}

export class StatusRenewals {
  /** Per body, each status it wore last time it was read. */
  private readonly bodies = new Map<string, Map<string, Seen>>();

  /**
   * Reads `statuses`, what `bodyId` wears at `clock`, and returns each one's
   * `renewedAt` by status id; a status it no longer wears is forgotten, so
   * one cast again later starts afresh.
   */
  read(
    bodyId: string,
    statuses: readonly WatchedStatus[],
    clock: number,
  ): Map<string, number | null> {
    const last = this.bodies.get(bodyId);
    const next = new Map<string, Seen>();
    const renewed = new Map<string, number | null>();
    for (const { id, endsAt } of statuses) {
      const before = last?.get(id);
      const jumped =
        before?.endsAt !== undefined &&
        before.endsAt !== null &&
        endsAt !== null &&
        endsAt - before.endsAt >= RENEWED_BY;
      const renewedAt = jumped ? clock : (before?.renewedAt ?? null);
      next.set(id, { endsAt, renewedAt });
      renewed.set(id, renewedAt);
    }
    this.bodies.set(bodyId, next);
    return renewed;
  }

  /** Forgets everything `bodyId` wore: it died, or wears nothing with a look. */
  forget(bodyId: string): void {
    this.bodies.delete(bodyId);
  }

  clear(): void {
    this.bodies.clear();
  }
}
