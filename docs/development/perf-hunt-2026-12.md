# Perf hunt, December 2026 (#5236)

Where the time goes in the five places a player feels it, ranked, with one
proposed fix per hot spot. Findings only: each fix is a child card.

## How it was measured

- **Commit:** `main` at `683453d` (#5233). PR 5234's head had the same tree,
  so its CI runs are this commit.
- **Sim, bots, pathing** (local, Node 22, the perf-sec-qa sandbox, under
  `company heavy`): `bench:ticks` with `BENCH_TICKS=400`, and the host tick
  on a whole map, `BENCH_SIZE=8 BENCH_TICKS=1200` on five maps. Each three
  times; the ranges below are the three runs. One more run of each under
  `node --cpu-prof`, read as the share of `MatchSimulation.step`.
- **Render** (local, headless Chromium, SwiftShader): the render bench's
  follow case on guild-hall-isle, hall-of-heroes-capture and cinder-sanctum,
  and its crowd scene, each with a CDP `Profiler` trace.
- **Map load**: the render bench's map cost table on all 28 maps from three
  CI runs (GitHub runner, SwiftShader): PR 5228 (`7b5c4ba`), PR 5232
  (`a482309`) and PR 5234 (`683453d`). Two of these are not this commit,
  but neither touched what env2 runs when a map loads: #5232 deleted the
  legacy renderer, #5233 a floor bake no map ran. Rerunning 5234's CI on
  `683453d` skipped the bench, because its PR had merged by then.
- **Characters**: `bench:character` from the perf bench workflow on PR
  5234 (run 49220296862, attempts 1–3, GitHub runner, SwiftShader).

Nothing here was measured on a real GPU. Each finding says whether it should
hold there too.

The sim's budget is one tick at 20 Hz, so 50 ms. The host's 8v8 tick
(p50 / p95 / max ms) is:

| map                    | p50     | p95       | max   |
| ---------------------- | ------- | --------- | ----- |
| hall-of-heroes-capture | 9.3–9.9 | 15.6–16.9 | 21–26 |
| guild-hall-isle        | 7.0–7.4 | 12.4–13.4 | 19–23 |
| arena-canyon           | ~7      | ~15       | ~38   |
| scarred-earth          | 5.7–6.8 | 11–12     | 16–19 |
| jungle-ruins           | 4.3–5.4 | 11–11.6   | 26–30 |

The tick bench (p50 / p95 ms, 400 ticks): fighters 0.85–1.25 / 2.2–2.5,
casters 3.7–4.0 / 6.5–7.4, followers 5.3–6.1 / 7.0–9.0.

No tick comes near the budget today: the worst p95 is a third of it.
Ranks 1–5 are worth doing because each one grows with the actor count or
the skill count, not because a tick is late now.

## Ranked

Shares are of `MatchSimulation.step` in the profiled 8v8 hall-of-heroes
capture run: 1200 ticks, 10.4 ms a tick under the profiler. The groups
overlap. Movement asks for speed, and speed comes from the statuses.

| #   | hot spot                                                                                                                                                                     | area           | share                               | ms / tick (8v8)                    | scales                                                                | evidence                                                                                               |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------- | ---------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1   | `aggregateModifiers` (`packages/game-core/src/skills/status.ts:5587`) with `getStatusDefinition` (`:3112`)                                                                   | sim tick       | 18.9 % (casters bench: 30 % self)   | 1.96                               | calls per actor per tick × S² (statuses, via `isSuppressed`)          | 10.2 % self, top of the profile; 596 ms of 1890 from `healthFraction` → `raisedMaxHealth` in bot rules |
| 2   | bot skill reading: `botUses` (`match/bot/skill-intent.ts:64`), `removedCategories` (`:583`), `skillRoles`/`effectRoles`/`statusRoles` (`skills/roles.ts:300`, `:27`, `:165`) | bots           | 16.6 %                              | 1.73                               | bots × skills × rules, every tick                                     | `removedCategories` 4.2 % self, `botUses` 12.7 % inclusive; all pure in static skill data              |
| 3   | body collision: `advanceMovement` (`match/simulation.ts:12242`), `#pushOut` (`:12376`)                                                                                       | sim tick       | 19.7 % (followers bench: 27 % self) | 2.05                               | O(N²) over movers × living bodies, up to 4 passes                     | `#pushOut` 6.8 % inclusive, `#speedOf` 6.5 %, `#resolveWalls` 1.4 % self                               |
| 4   | bot route pricing and A\*: `#refreshBotWays` / `#priceBotWays` (`match/simulation.ts:5436`, `:5495`), `find` (`pathing.ts:1122`), `isClear` (`pathing.ts:257`)               | pathing / bots | 8.7 % ways, 9.5 % `find`            | 0.91 + 0.99                        | bots × candidate ways, one full A\* each, each refresh                | `isClear` 5.2 % self, 669 ms of it from `#search`                                                      |
| 5   | `pointInPolygon` (`packages/game-core/src/geometry.ts:312`) from `#clampToLayer` / `#isOnLayer` / `#paceAt`                                                                  | sim tick       | 3.3 % (3–7.5 % across 5 maps)       | 0.34                               | movers × layer polygons × vertices                                    | self time only; the callers are spread over five call sites                                            |
| 6   | Phaser Graphics re-triangulated every frame (`GraphicsWebGLRenderer` → earcut)                                                                                               | render         | 1.9 % of the main thread (HoH)      | ≤ 4 of a ~200 ms SwiftShader frame | per filled polygon on screen, per frame, even when it has not changed | browser profile, follow case: 306 ms of 16 s under `GraphicsWebGLRenderer` → earcut                    |

What I looked at and left out of the ranking is in
[Not worth fixing](#not-worth-fixing). Two more candidates are in
[Not ranked](#not-ranked-no-number-yet): they have no number yet.

## Per hot spot

### 1. Status modifiers aggregated from scratch, many times a tick

`aggregateModifiers` folds an actor's statuses into one `StatusModifiers`.
It allocates about twenty arrays a call and calls `isSuppressed`, which
scans the list again for each status. Nothing keeps the result. It is called
from 44 places in `game-core` (`skills/tick.ts` alone has 16). In one tick,
one actor is folded for speed, max health (each bot rule's `healthFraction`
asks again), energy pips, armor and energy cost. `wirePlayer` folds every
player three more times per snapshot.

- **Fix:** memoize per actor on the identity of its status list, or on a
  version bumped wherever the list changes (add, remove, stacks, ranks). On
  a hit, return the frozen `StatusModifiers`. Time-dependent inputs, such
  as a status that decays, must be part of the key or kept out of the cache.
- **Expected gain:** most of 1.96 ms a tick at 8v8. On the casters bench,
  where it is 30 % self, its p50 should drop by about a quarter.
- **Determinism:** the same pure function over the same input, so the same
  numbers. The risk is a stale cache, not reordered floats. Check every
  mutation site of the status list against the key.
- **Proof:** replays byte-identical (the replay tests). Tick bench casters
  p50 / p95 and host 8v8 HoH, before and after, median of 3. A unit test
  showing that a status change invalidates the memo.

### 2. Bot reading static skill data every tick

`botUses`, `removedCategories`, `skillRoles`, `effectRoles` and
`statusRoles` take a `Skill` or `StatusDefinition` and walk its effects
into arrays. They read nothing but the static data, yet each rule calls
them for every skill of every bot every tick.

- **Fix:** a `WeakMap` keyed on the `Skill` or `StatusDefinition` object,
  filled on first use. Not a `Map` keyed by id: tests, and any derived or
  copied `Skill`, build objects that share an id but carry other effects. An
  id-keyed cache would hand them the first one's roles, and outcomes would
  depend on run order. The object key hits as often on catalog objects and
  is never stale.
- **Expected gain:** most of 1.73 ms a tick at 8v8, more with bigger bars
  and more bots.
- **Determinism:** pure functions of immutable data. Return the same array
  instance and check that no caller mutates it (`readonly` already says so).
- **Proof:** replays byte-identical. `bench:bots` 4v4 / 8v8 and host 8v8
  before and after.

### 3. Body collision is all pairs

`#pushOut` walks every participant for every mover, up to four passes a
tick (`MOVEMENT_RELAX_PASSES` in `advanceMovement`). That is O(N²) in bodies. Minions and
spirits count too, so it grows faster than the player count.

- **Fix:** a uniform grid of living bodies per layer that finds the
  candidates near a mover. It cannot be built once a tick and left alone:
  `advanceMovement` runs actor by actor and writes each position as it
  goes, so a body's cell is updated as soon as it moves. Inside `#pushOut`,
  each push shifts the mover, so a body outside the first query can be
  overlapped by a later push. Query with a reach margin, and fall back to
  the full scan once the pushes have moved the mover past it. That is what
  `#resolveWalls` does for walls (#4303, `WALL_REACH`): the child card
  copies it. **The order of resolution must
  not change:** `position` is updated one body at a time. Keep iterating
  `#participants` in insertion order and skip the ones the grid rules out,
  or sort the candidates by that order. Do not iterate the grid's cells.
- **Expected gain:** at 8v8 the grid's upkeep eats part of 2.05 ms. The win
  shows with minions and spirits, and on the followers bench (27 % self).
  If 8v8 does not move outside its noise band, the card proves its gain on
  followers alone.
- **Determinism:** the same pairs, the same order and the same floats only
  if the cells are kept current and the margin falls back to the full scan.
  A stale cell or a missing fallback drops a pair the full scan resolves,
  and the replay diverges. Reordering is just as risky.
- **Proof:** replays byte-identical. Followers tick bench, and host 8v8 on
  all five maps.

### 4. Route pricing runs a full A\* per bot per candidate

`#priceBotWays` prices each bot's candidate ways (`#wayCost` → `shorter` →
`reaches`) with a full `find`, an A\* whose line-of-sight steps
(`isClear`) are most of its self time. Bots that start near each other ask
nearly the same question, and the answer does not change within a tick.

- **Fix:** cache route lengths for the tick, keyed by layer and the grid
  cells of the start and the goal. Also make `isClear` reject a segment on
  its bounding box before walking cells.
- **Expected gain:** part of 1.9 ms a tick at 8v8. How much depends on hit
  rate: measure it first and put it on the card.
- **Determinism:** quantizing the start to a cell changes the answer unless
  the cache only memoizes the exact same query. Key on exact positions
  first and look at the hit rate. Coarsen only if replays stay identical.
- **Proof:** replays byte-identical. `bench:bots` 8v8, host 8v8 HoH and
  jungle-ruins.

### 5. Point-in-polygon without a bounding-box reject

`pointInPolygon` is a plain crossing test. `#clampToLayer`, `#isOnLayer`
and `#paceAt` call it for every layer polygon, though most are nowhere near
the point.

- **Fix:** precompute each polygon's bounding box when the map loads and
  reject on it first.
- **Expected gain:** 0.2–0.3 ms a tick at 8v8. Small, but almost free.
- **Determinism:** the same boolean for every point, because a point
  outside the box is outside the polygon.
- **Proof:** a unit test over a grid of points comparing with and without
  the box. Host 8v8 on the five maps.

### 6. Graphics re-triangulated each frame

Phaser's `GraphicsWebGLRenderer` runs earcut on every `fillPoints` command
in every frame it draws, even when the shape has not changed. In the HoH
follow case that was 1.9 % of the main thread. The stack does not show
which Graphics objects. The child card finds them first: a CDP trace
around one frame, with each Graphics tagged.

- **Fix:** draw static shapes once into a texture (`generateTexture` or a
  `RenderTexture`), or split them from the shapes that change so only those
  redraw.
- **Expected gain:** up to the 1.9 %. It should hold on a GPU too, because
  earcut is JavaScript on the main thread either way.
- **Look:** a texture has to come out pixel-identical at the zooms in use.
  The child card must show before/after screenshots at the closest and the
  farthest zoom.
- **Proof:** render bench follow p50 on HoH, and the screenshots.

**Done in #5244, another way.** Tagged, the cost was not static shapes:
weather particles (63 %) and characters' bodies (21 %) are redrawn every
frame, and static Graphics were about 3 %. Nearly every path is convex,
so `apps/web/src/render/convex-fill-path.ts` cuts convex paths as a fan
and leaves the rest to earcut. Earcut went from 1.70 % of the main
thread to 0.01 %, with no texture to bake, rebuild or leak.

## Not ranked: no number yet

- **Snapshot send stringifies each part three times:** `packSnapshot`
  (`packages/game-session/src/snapshot-parts.ts:40`) for each entry,
  `messageBytes` in `sizeChecked` (`transport.ts:77`, `:87`), then the
  transport. **Done in #5792:** a tick that fits is measured once, and the
  transport sends the text it measured. The map bench does not send
  snapshots, and the render bench's host beat (below) is one number for
  all of it.
- **The host beat on the page:** with the host in the tab, its beat is
  17–20 % of the main thread, against 10–13 % for Phaser's step. That
  combines ranks 1–4 with the snapshot send. It hits only the player who
  hosts, and goes down with the sim fixes above.

## Not worth fixing

Each item has its number, so nobody profiles it again.

- **Map load, first view 5–11 s on CI.** Medians over 28 maps: compose
  306 ms, first view 5.0 s, load frame p95 21.5 ms. The worst five by
  first view are arena-long-hall 11.2 s, hollow-deep 8.1 s,
  cinder-sanctum 7.1 s, frozen-crossing 6.3 s and threefold-keep 6.1 s.
  By load frame p95, the worst are hall-of-heroes capture / king / relic
  at 28.5 / 28.4 / 26.8 ms, sandstone-steps 25.7 ms and tutorial-canyon
  25.5 ms. All are under the 50 ms ceiling. The worst compose is
  arena-crossroads at 617 ms.
  The seconds are mostly frame pacing, not baking. A frame may bake for
  `BAKE_BUDGET_MS` (12 ms,
  `apps/web/src/render/environment/environment-layer.ts:35`), and a
  SwiftShader frame takes about 200 ms. So the first view arrives after
  roughly 50 frames, each baking for 12 ms: about 0.6 s of work. On a GPU
  at 60 fps that is about 1 s, an estimate I have not measured. Raising the
  budget would bring back the load hitches of #4932, so no proposal.
- **Crowd scene JavaScript:** no function above 1 % of the main thread.
  The frame is native GL (`(program)` 67–84 % under SwiftShader).
- **Lighting and the other env2 passes:** at most 0.65 ms a frame
  (arena-canyon still), 0 % of p50 in the bench's passes table.
- **Character bake** (medians of 3; runs 1 / 2 / 3 in brackets): 6.2 ms of
  main thread per look (4.4 / 6.2 / 6.6), against 4.5 ms for the reference
  pipeline on the same runner, so about 1.4×. The roster takes 73 ms of main
  thread (141 / 61 / 73); the rest of its 4.3 s wall time runs off it. The
  16-body scene loads in 4.5 s and draws 34.3 texture switches and 15.5 draw
  calls a frame (45.3 / 16.7 / 34.3 and 19.7 / 8.8 / 15.5). Those two swing
  threefold between runs of one commit: judge them on repeats, never on one
  run.
- **Fighters tick bench:** p50 about 1 ms. Melee without statuses is cheap.
  What costs is statuses (rank 1) and bots (ranks 2 and 4).
