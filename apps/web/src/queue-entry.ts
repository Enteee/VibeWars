/**
 * The Random Arena queue's two reads of the queued character: on entering
 * the queue, and again once its lobby seats this player. Neither rejects
 * when storage does (#5815): the caller drops the player to the menu.
 */

/** What entering the queue read: `gone` without the character, `failed` when storage threw. */
export type QueueEntry<Stored, Entrant> =
  | { readonly kind: "ready"; readonly stored: Stored; readonly entrant: Entrant }
  | { readonly kind: "gone" }
  | { readonly kind: "failed" };

interface QueueEntrySteps<Stored, Entrant> {
  readonly load: () => Promise<Stored | undefined>;
  readonly readEntrant: () => Promise<Entrant>;
  readonly closeLobby: () => Promise<void>;
  /** Not queued: out of the finished match's lobby, if a requeue left this player in it. */
  readonly leaveFinished: () => Promise<void>;
}

export async function readQueueEntry<Stored, Entrant>(
  steps: QueueEntrySteps<Stored, Entrant>,
): Promise<QueueEntry<Stored, Entrant>> {
  const entry = await readEntry(steps);
  if (entry.kind !== "ready") {
    try {
      await steps.leaveFinished();
    } catch (error) {
      console.error("[web] queue: the finished lobby did not close", error);
    }
  }
  return entry;
}

async function readEntry<Stored, Entrant>(
  steps: QueueEntrySteps<Stored, Entrant>,
): Promise<QueueEntry<Stored, Entrant>> {
  try {
    const stored = await steps.load();
    const entrant = await steps.readEntrant();
    if (stored === undefined) {
      return { kind: "gone" };
    }
    // Closed before the ticket: a join landing meanwhile is refused, not seated.
    await steps.closeLobby();
    return { kind: "ready", stored, entrant };
  } catch (error) {
    console.error("[web] queue: character read failed", error);
    return { kind: "failed" };
  }
}

/** A queue's lobby, waiting for the character it seats. */
export interface QueuedSeat<Stored, Entrant> {
  /** The queued character as it is now: edits made while queued count. */
  readonly load: () => Promise<Stored | undefined>;
  readonly readEntrant: () => Promise<Entrant>;
  /** Whether the player is still in the queue this lobby came from. */
  readonly stillQueued: () => boolean;
  readonly seat: (stored: Stored, entrant: Entrant) => void;
  /** Out of the lobby, and of its host if this tab is it. */
  readonly leave: () => void;
  /** Out of the queue, told why: deleted in another tab, or not readable. */
  readonly drop: (why: "deleted" | "unreadable") => void;
}

export async function seatQueued<Stored, Entrant>(
  queued: QueuedSeat<Stored, Entrant>,
): Promise<void> {
  let stored: Stored | undefined;
  let entrant: Entrant;
  try {
    stored = await queued.load();
    entrant = await queued.readEntrant();
  } catch (error) {
    console.error("[web] queue: character read failed", error);
    queued.leave();
    if (queued.stillQueued()) {
      queued.drop("unreadable");
    }
    return;
  }
  const stillQueued = queued.stillQueued();
  if (stillQueued && stored !== undefined) {
    queued.seat(stored, entrant);
    return;
  }
  queued.leave();
  if (stillQueued) {
    queued.drop("deleted");
  }
}
