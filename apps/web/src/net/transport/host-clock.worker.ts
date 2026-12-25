/**
 * The host's clock (#392): a beat every tick, from a Worker, because a
 * hidden tab throttles the page's own timers and a Worker's are spared
 * (ADR-0028, measurement 3). It posts `{ elapsed }`, the seconds since its
 * last post, and keeps no accumulator: `MatchHost.advance` has one.
 */
import type { ClockStart } from "./host-clock.js";

let last = performance.now();

function beat(tickSeconds: number): void {
  const now = performance.now();
  postMessage({ elapsed: (now - last) / 1000 });
  last = now;
  setTimeout(beat, tickSeconds * 1000, tickSeconds);
}

// The tick comes from the page, so this chunk carries no ruleset (#5799).
onmessage = (event: MessageEvent<ClockStart>) => {
  onmessage = null;
  const { tickSeconds } = event.data;
  last = performance.now();
  setTimeout(beat, tickSeconds * 1000, tickSeconds);
};
