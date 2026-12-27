# ADR-0065: The trailer capture is deterministic

## Status

Accepted (2026-12-06). Issue #4863, operator decision. Builds on the stepped
capture of #4006 and #4664.

## Context

The trailer's capture shot its scenes in real time and retried them. A fight
without a clash was shot again, up to five times, inside time budgets tuned
to a slow runner (#4336, #4664). It still failed ("out of time after 1
tries"), and a failed run held the company's runner for up to two hours.
A retry hides a bug, and a wall-clock budget decides outcomes by how busy
the machine is.

## Decision

- **Seeded randomness.** `scripts/promo/determinism.mjs` is an init script in
  every scene: `Math.random`, `crypto.getRandomValues` and `crypto.randomUUID`
  become one generator (mulberry32) seeded from the scene name. The app has no
  capture-specific randomness. The peer id, the sim seed, the bots, the lobby
  picks and the menu music all follow.
- **Stepped clocks.** In a stepped scene `Date.now` and `performance.now` read
  the capture clock, which starts at a fixed `?capture-at`.
- **Waits are in frames.** `waitEvent` and the walks count stepped time; none
  compares against the wall clock. Under CPU load a scene is slower, not
  different.
- **No retries.** A scene runs once and fails on its first miss, with the step
  it was at and the page. The one wall clock left is `HANG_MS`, a deadlock
  catcher per scene. The song takes keep `SONG_TRIES`: they are real-time audio
  and their alignment measures the recorder, not luck.
- **Proof.** `pnpm run promo:check` shoots the fight and one action shot twice,
  the second with the CPU throttled four times over, and compares the hash of
  every PNG frame. It is run by hand, not in the workflow: today it reports the
  fight differing from frame 0 (dry runs 47639272812, 47643896234), a follow-up
  card hunts the cause.
- **A failure is cheap.** The job's timeout is the measured build time
  times 1.5. Dry runs share one concurrency group and the newest cancels the
  old; release runs cancel per tag. A failed run uploads `failure/` and ends.
- **Encoding.** x264 and VP9 run on one thread with `bitexact` flags, so the
  mp4 is also the same where ffmpeg allows. The frames are the contract.

## Alternatives

- **Real time with retries and time budgets** (#4336, #4664): what failed.
- **Seeding the app** with a capture-only seed: puts promo code in the product.
  The init script reaches the same sources from outside.

## Consequences

A scene that cannot make its shot now fails the build at once, so a map or
balance change that breaks a shot is found by the next dry run, not hidden by
luck. The lobby is still real-time with a pumped clock; its frames are not
recorded, and `promo:check` shows whether that matters.

A captured event is `own` only when the player acts: damage it takes does not
count. The fight driver holds its target while it is a living foe in spell
range, since a new target restarts the swing (#6118).
