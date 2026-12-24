import { afterAll, beforeAll, vi } from "vitest";

/** How often `settleQuiet` looks. */
const POLL_MS = 5;
/** How long `settleQuiet` waits with nothing landing before it fails its case. */
const STALLED_MS = 2000;

/** Each open channel, and how many messages posted to it have yet to land. */
const open = new Map<CountingChannel, number>();
let lastLandedAt = 0;

class CountingChannel extends BroadcastChannel {
  constructor(name: string) {
    super(name);
    open.set(this, 0);
    this.addEventListener("message", () => {
      const due = open.get(this);
      if (due !== undefined) {
        open.set(this, due - 1);
      }
      lastLandedAt = performance.now();
    });
  }

  override postMessage(message: unknown): void {
    super.postMessage(message);
    for (const [channel, due] of open) {
      if (channel !== this && channel.name === this.name) {
        open.set(channel, due + 1);
      }
    }
  }

  // A closed channel hears nothing more, so nothing waits for it.
  override close(): void {
    open.delete(this);
    super.close();
  }
}

/** Every `BroadcastChannel` this file's cases open is one `settleQuiet` can count. */
export function countBroadcasts(): void {
  beforeAll(() => {
    vi.stubGlobal("BroadcastChannel", CountingChannel);
  });
  afterAll(() => {
    vi.unstubAllGlobals();
  });
}

/**
 * Resolves once every message posted on the channel `name` has landed on
 * each channel open on it, the answers to them too: a fixed sleep would
 * race the backlog on a slow runner.
 */
export async function settleQuiet(name: string): Promise<void> {
  const start = performance.now();
  // Twice in a row: what landed may be answered a turn later.
  for (let quiet = 0; quiet < 2;) {
    await new Promise<void>((resolve) => setTimeout(resolve, POLL_MS));
    const due = [...open]
      .filter(([channel]) => channel.name === name)
      .reduce((sum, [, count]) => sum + count, 0);
    quiet = due === 0 ? quiet + 1 : 0;
    if (due > 0 && performance.now() - Math.max(start, lastLandedAt) >= STALLED_MS) {
      throw new Error(`${String(due)} messages on ${name} never landed`);
    }
  }
}
