# Perf hunt, December 2026 (#5236) — DRAFT, work in progress

Measured on `main` at `683453d` (PR 5234's head has the same tree, so its CI
run 49220296839 is this commit). Local numbers: the perf-sec-qa sandbox,
Node, `company heavy`; browser numbers: headless Chromium, SwiftShader.

## Raw numbers so far (to be ranked)

Tick bench, `BENCH_TICKS=400`, 3 runs (p50 / p95 ms): fighters 0.85–1.25 /
2.2–2.5; followers 5.3–6.1 / 7.0–9.0; casters 3.7–4.0 / 6.5–7.4.

Host 8v8, `BENCH_SIZE=8 BENCH_TICKS=1200`, 3 runs (p50 / p95 / max ms):
arena-canyon ~7 / 15 / 38; scarred-earth 5.7–6.8 / 11–12 / 16–19;
hall-of-heroes-capture 9.3–9.9 / 15.6–16.9 / 21–26; jungle-ruins 4.3–5.4 /
11–11.6 / 26–30; guild-hall-isle 7.0–7.4 / 12.4–13.4 / 19–23.

Share of `MatchSimulation.step` (CPU profile, 8v8 HoH capture, 1200 ticks):
bot `decide` 42 % inclusive; `aggregateModifiers` 15 % inclusive (10 % self,

- `getStatusDefinition` 4 %); `advanceMovement` 16 %; `#runResources` 13 %;
  pathing `find` 9.5 %; `#refreshBotWays` 8.7 %; `pointInPolygon` 3–7.5 % self
  across 5 maps; `removedCategories`+roles ~8 %. Casters tick bench:
  `aggregateModifiers`+`getStatusDefinition` 30 % self. Followers: movement +
  `#pushOut` 27 % self.

Candidate fixes (to write up):

1. `aggregateModifiers` (skills/status.ts:5587): ~10+O(N) calls per actor per
   tick, O(S²) via `isSuppressed`, ~20 arrays per call, no memo. Memo per
   status-set version. Also feeds `wirePlayer` (3 calls per player per snapshot).
2. Bot roles (`skillRoles`/`effectRoles`/`statusRoles`, `removedCategories`,
   `botUses`): pure in static skill data, recomputed per call. Cache by skill id.
3. Actor collision in `advanceMovement`/`#pushOut`: O(N²) × up to 4 passes;
   spatial grid.
4. `pointInPolygon` from `#clampToLayer`/`#isOnLayer`/`#paceAt`: no bbox
   precheck; bbox reject first.
5. `routeLength` bot callback: full A* per call, uncached per tick.
6. Snapshot send: each part JSON-stringified 3× (`packSnapshot` per entry,
   `sizeChecked`'s `messageBytes`, the transport).
7. Render JS (SwiftShader, follow case, host on the page): host beat 17–20 %
   of main thread vs Phaser step 10–13 %; `GraphicsWebGLRenderer` 4–7 %,
   Phaser earcut 1.9 % per frame on HoH. Native/GL `(program)` 67–84 %.
   Crowd scene JS: no function over 1 %.

Pending: map-load medians (CI reruns of 49220296839 / 49220296862 asked of
cicd-engineer), character bench, cinder-sanctum follow profile.
