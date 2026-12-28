# ADR-0071: Replay playback

## Status

Accepted (2026-12-27). Issues #6133 and #6134, slices A and B of #6131.

## Context

The host records every match as a `MatchReplay`: its seed, its map and
every input at its tick (#3572). Each player keeps the last 50. Nothing
showed them. A replay holds no positions, so to show one is to run its
match again, and one 8v8 tick costs 4 to 17 ms. The page has 16 ms for a
whole frame.

## Decision

**A replay is watched in the watcher's view (#480), over a worker that
runs the match again.**

- `createReplayRun` (`packages/game-session/src/replay-run.ts`) builds the
  host's simulation from the replay and steps it a tick at a time. Its
  snapshots, roster, combat and summary come from the functions the host
  itself uses (`match-frame.ts`), so there is one of each.
- `replay.worker.ts` steps it on a timer and posts every tick. Speed is a
  target: every tick is stepped, so a slow machine plays 4x late, and
  never skips.
- `connectReplay` is an `ObserverConnection` over that worker. To the
  match view a replay is a match with no delay, plus a bar to play, pause
  and pick a speed.
- The page tells the worker whom it follows, and each tick posted carries
  that player's skill bar: a snapshot has everyone's body, but no bar.
- The page hands the worker the built map and rules, not a map id: a map
  file is loaded on the page, and the worker needs no loader of its own.
- **A seek is a rerun too.** Forward steps on without posting; back starts
  a fresh run from tick 0. The worker yields every 30 ms, so a later
  seek replaces the one under way, and the page only waits: it holds the
  last frame, still, and shows how far the seek is. A replay opens with
  such a seek, past the wait for players to its countdown.
- **A seek's landing is a match's first frame.** The view keeps clocks,
  locks, effects and memories of the last snapshot that only go forward,
  so on landing it forgets them all (`ArenaScene.reset` and its like),
  keeping what is painted of the map and what is baked. A test lists what
  the scene keeps, and fails for a new field that is neither listed nor
  forgotten.
- **The timeline marks the deaths of the match's chart** (#3790), known
  from the start, to the whole second the chart tells. A death it lacks is
  marked once it is played.
- **A replay plays only on the build that recorded it.** Another
  `buildHash` is refused with the version it needs, never adapted
  (ADR-0016): any change to the simulation makes it another match.
- **Watching writes nothing**: no history, no replay, no receipt, no rank.
- The replay names nobody. Names, tags, ranks and signets come from the
  match record's summary; capes and cosmetics are not recorded, so bodies
  wear the default look.

## Considered

- **Stepping on the page.** A ten-minute 8v8 is 12,000 ticks: seeking
  through it would freeze the page for a minute.
- **Keeping a snapshot per tick.** Seeking would be free, but it costs
  the memory of every body at every tick of the match.
- **Cloning or serializing the simulation**, for checkpoints to seek
  from. Seeking back in a long match would be quick. `MatchSimulation` has no clone, and giving it one touches every
  system in it, for the viewer alone.

## Consequences

- A game update ends the life of every kept replay. The operator accepted
  this.
- Match history gained `replayHash`; saved history was discarded.
- A replay comes from the match's host, who may be hostile, and is now
  run. `parseReplay` caps what a run may cost; see "Replays" in
  `SECURITY.md`.
- Development builds share one `buildHash`, so a replay from before a
  code change plays, and may play wrong. Nothing compares it with the
  record.
