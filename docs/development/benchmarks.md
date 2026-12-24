# Load benchmarks

Sprint 26 asks for measurements at realistic team sizes, and says
explicitly: do not optimise prematurely, use profiling data. This page is
the data. Nothing was tuned in response to it.

Since #404 there is no server. A match runs in its host's browser, in
`MatchHost` (game-session), so that is what is measured.

## How to run it

On the company host, run a heavy job (a bench, Playwright) wrapped in
`company heavy <cmd>` (#3362): the host runs one at a time and queues the
rest. A job under 5 minutes (a screenshot, one spec) goes
`company heavy --short <cmd>`: it is granted ahead of waiting long jobs (at most
3 in a row, so long ones are not starved) and is killed at 10 minutes (#3582).

```sh
pnpm exec vitest run packages/game-session/src/benchmark.test.ts
```

It runs as a test rather than a standalone script so it cannot quietly
rot: a change that doubles a host's tick cost fails CI the day it lands.
It takes under a second: match time is stepped as fast as the host can
run it, not waited out.

## What is measured, and how

A real `MatchHost` with every peer a real `connectMatch` client, over the
in-memory `Transport`, in one Node process. Seats are planned as a lobby
plans them. Sizes are 1v1, 4v4 and 8v8, six seconds of match each; a
lobby seats at most 24 (`MAX_LOBBY_PLAYERS`, three parties of eight), so
there is no 16v16.

Half the peers move continuously (a new direction 10×/second) and
constantly attempt to cast. Most cast attempts are rejected for range or
recharge, which is what a real match looks like and still exercises the
whole activation gate each time. The other half stand still and
auto-attack the foe beside them in seat order, so they approach round
walls along the path finder every tick (#267). A load that never attacks
cannot see the attack path get slower.

| Metric    | How                                                                                                                                                            |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tick time | `performance.now()` around one tick's `advance`: the simulation, each peer's snapshot, and every message handed to the transport, encoded as JSON. p50/p95/max |
| Network   | The JSON bytes the host sends each peer, per second of match time, as Trystero would put them on the wire                                                      |

What a peer does with its messages, decoding and drawing, is outside the
tick: that is each joiner's own browser.

The test asserts what it always has: each scenario's p95 tick is under
the tick's own 50 ms (20 Hz), more than 20 ticks ran, and every peer was
sent something. Percentiles, not means: a mean hides the one tick in
fifty that blew the budget, and that tick is the one a player feels as a
stutter.

## Results

Measured 2026-12-24 in an agent jail on the development machine (Linux
6.18), three runs, the spread shown for p50 and p95. Tick budget is
**50 ms**.

| Scenario | Players | Tick p50     | Tick p95     | Tick max | Net/peer |
| -------- | ------- | ------------ | ------------ | -------- | -------- |
| 1v1      | 2       | 0.88–0.89 ms | 3.79–4.46 ms | 37.55 ms | 12 KiB/s |
| 4v4      | 8       | 2.71–2.80 ms | 4.48–5.42 ms | 25.21 ms | 23 KiB/s |
| 8v8      | 16      | 2.72–3.55 ms | 4.86–6.75 ms | 10.31 ms | 41 KiB/s |

## Reading these numbers

**Tick time is not the constraint.** At 8v8 the p95 tick uses 10–14% of
its budget. A host is a player's browser, likely slower than this machine
and busy drawing the match too, so the margin matters, and it is wide.

**Upload is the constraint.** The host sends every peer its own snapshot
every tick: 41 KiB/s a peer at 8v8, so about 660 KiB/s, some 5 Mbit/s,
of upload for a full match. It was 230 KiB/s a peer before a snapshot
carried only the fields that changed (#5797), and the test holds it under
120 KiB/s. A weak home connection or a phone can still be too slow, as
SECURITY.md says.

## The tick bench

`pnpm run bench:ticks` times `MatchSimulation.step` alone, with no host,
peers or transport, on a 4000 × 4000 field of 63 pillars (#542). It
prints p50, p95 and max for every tick after the first 50, which hold
the JIT warm-up. `BENCH_CROWD` picks who is on the field:

| Crowd       | Who                                                                                                                                                            | What it stresses              |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `fighters`  | 16 bodies, each ordered to attack its mirror across the field                                                                                                  | pathing round pillars, swings |
| `followers` | 16 still bodies, and 32 minions walking back to them from across the field (#1157)                                                                             | creature pathing              |
| `casters`   | 16 bodies in two facing lines between two pillar columns, each a starter build that uses its next ready slot whenever it is not casting, the whole run (#1588) | the skill path                |
| `bots`      | 8v8 bots, each playing a starter build on its own health and energy (#5795)                                                                                    | a host's whole tick           |

The casters never run out of energy (1,000,000) or health, and whatever
the simulation refuses (recharging, no adrenaline, no target) passes
the turn to the next slot, so the mix of hexes, enchantments, AoE,
conditions and summons on the starter bars all gets used. The
`MAX_CREATURES` cap holds, as in a match. The run also prints how many
skills began.

### Measuring a skill PR

`BENCH_SKILLS` fills every caster's bar with the skills given,
round-robin and offset by body, so the sixteen bars differ. An unknown
id stops the run and names the id:

```sh
BENCH_TICKS=600 BENCH_CROWD=casters BENCH_SKILLS=assassin.death-blossom,elementalist.fireball \
  company heavy pnpm exec vitest run --silent=false packages/game-core/src/tools/tick-bench.test.ts
```

Run it on the PR's branch and on `main`, on the same machine, and
compare the two. A number on its own means nothing: the starter builds
change, and with them the `casters` baseline, and machines differ.

## The bot bench

`pnpm run bench:bots` (#2545) fights all-bot 4v4s and 8v8s on an open
field, bots on `play-build` and the built-in builds, 90 s a fight, on two
sets of 20 seeds, and prints how many players died. It measures whether
bots commit to kills: a bot change that makes fights stall shows as fewer
deaths. It is not in CI; every PR that changes how bots fight runs it on
its branch and on `main` and puts both counts in the PR. Deaths at or
above `main`'s are the bar. The counts are deterministic, so a
difference is a real one, but a seed set is small: read a few deaths
either way as noise.

The script runs
`BENCH_BOTS=1 vitest run packages/game-core/src/tools/bot-bench.test.ts`.
Under `BENCH_BOTS` it also
times the ticks of one 8v8 on seed `a`, 90 s long (#5794), and prints their
p50, p95 and max without the first 50, which hold the JIT's warm-up:

```text
8v8 bots, ticks 50–N: p50 x ms, p95 y ms, max z ms
```

A change to how bots think posts this line from before and after, taken on
the same machine in the same session, beside the death counts. Deaths stay
the bar; the tick line is the perf evidence. The match is deterministic, so
a run is noisy only in time, not in what happens. Single runs were still
too noisy to judge #5794 by: its PR (#5825) took each tick's minimum over
eight alternating runs a side.

## The ranking bench

`pnpm run bench:ranking` (#3571) rates 10 000 2v2 receipts among 400
keys over 100 days with `rate` (ADR-0055) and prints how long it took.
Signatures are checked by a stand-in hash, not BIP-340, so it measures
the rating, not the curve. Without `BENCH_RANKING` the test file runs
and the bench is skipped. On a dev machine it takes about 6 s; the hourly
leaderboard job can afford far more.

## The map balance bench

`BENCH_MAP=<id> BENCH_SIZE=<n> company heavy pnpm run bench:balance` (#3065) plays
all-bot matches on one real map: its walls, gates, switches, layers,
zones and objectives, and its mode's own rules and time limit. Both
teams field the same built-in builds, so the only difference between
them is their spawn side. Each seed is played twice, the second time
with the builds rotated by one, so no build keeps one spawn.
`BENCH_MAP=all` (the default) runs every map, and without `BENCH_SIZE`
every size a map seats is its own row. `BENCH_SEEDS` sets how many
seeds, 100 by default; a 4v4 row of 100 seeds takes about twenty
minutes. Fewer than 100 are spread evenly over seeds 0 to 99 (20 seeds
are 0, 5, …, 95), so a short run samples what a full one plays; the
table's `matches` header names the count and the stride (#3694).

Pull requests that touch a map, the bot rules or the bench run it on
GitHub-hosted runners (`balance-bench.yml`, #3356): 48 seeds, at most 12
rows, each touched map at every size it seats, or `arena-canyon` and
`arena-crossroads` 2v2 for a rule change. Read the table in the run's job
summary, or copy it from `hub run view <id> --log` between
`--- balance table ---` and `--- end ---`. On a pull request it is a gate
(#3711): the job goes red when a row's verdict is FAIL, and the table is
still in the summary. 48 seeds (96 matches) keep a fair two-team map from
failing by chance more than about 5 % of the time. A run you dispatch is a
survey and never fails on a verdict. Run it locally only after asking on Telegram: it loads the host.

A row gives the matches run, the wins of each team (by spawn side), the
draws, the mean match length in simulated seconds, the share of
bot time spent stuck, the share of that when the nearest foe was on
another layer, and a verdict (#3354). A bot is stuck when, over 5 seconds,
it stayed within 64 units, took part in no damage or heal and started no
skill while a foe lived: _stuck %_ is those seconds over all living-bot
seconds, _apart %_ the share of them with the nearest foe on another
layer. A bot holding an objective, on a capture point its team does
not fully own or on the altar its team holds, is never stuck (#3689);
Relic Run escorts waiting at the altar still count. Creatures are not
counted. `BENCH_STUCK=1` also prints, per row,
the cells (64 units, with their layer) where bots were stuck longest. A
match the mode does not decide by its time limit is a draw; a mode
without a wipe is won by whoever its own outcome names. The verdict is
PASS when every team's share of the decided matches is within
max(10 points, 3σ) of fair, σ = √(fair·(1−fair)/decided), and draws are
at most a quarter of the matches. At 96 decided matches the band is
±15 points with two teams and ±14 with three; fewer decided matches widen
it, more narrow it to the 10-point floor. A fair map strays out of 3σ
about 0.3 % of the time, so a FAIL is a lopsided map, not bad luck
(#3739). Otherwise it is FAIL, naming the favoured team and the band, or
the share of draws, or "no contact" when no match was decided at all.

PASS is necessary, not sufficient. Bots take high ground only with a bow
or a spear (#3141), and duck behind walls, decks and tunnels only once
focused (#3369); they never hold a choke or a height for its own sake.
So a map whose heights favour one side can still pass.
The operator's playtest is the final word on every map.

### The host tick on a whole map

`BENCH_TICKS=600 BENCH_HOST=arena-canyon,arena-crossroads pnpm run
bench:ticks` (#3240) times the host's step of a 4v4 of bots on each map
named: every layer, structure and objective, as a match plays it;
`BENCH_SIZE=8` makes it an 8v8 (#3599). It prints p50, p95 and max per
map. Report-only; CI runs only a short smoke
of it.

## The render bench

`pnpm run bench:render` (#3157, #3240) builds the client and times its
frames in headless Chromium at 1280 × 720, as ratios to a frozen
reference map drawn the same way in the same browser. CI runs it on pull
requests that touch the renderer or the maps, and fails a map whose p50
is over `BENCH_MAX_RATIO` times the reference's. It measures two cases:

- **The menu background** on every layered map: the bots' fight, the
  camera still, at the menu's 30 fps cap.
- **Follow** (`--follow` runs only this one) on every layered map and
  one flat map, the baseline: `bench-flat`, the frozen
  `packages/game-maps/bench/flat-map.json` (#3444), as no player map stays
  flat. A Hosted match there at the smallest size it seats, its
  body walking a fixed loop by left clicks: over the transition nearest
  its spawn, to the map's centre, and back. The camera follows, the
  pointer sweeps the ground every 50 ms so hover runs, and nothing caps
  the frame rate. Its own table gives each map's frame p50 and p95,
  its update and render p50 (the frame's JS: the game's step, the match view and
  `ArenaScene.update`, then Phaser's render of the scene), the update's
  share of the frame time, the time between two frames that drew a
  new snapshot (its p50, p95 and standard deviation, the jitter), and
  each map's p50 over the baseline's. The baseline is bracketed, as the
  still maps are (#4879): the flat is walked first and last, and again (twice
  at most) while the last two differ by over the calibration's spread; the
  baseline is the median of the flat p50s taken, printed as one
  `bench-flat (follow)` row beside a `flat samples:` line. A flat that
  never holds still is too noisy to judge against: exit 75, no map judged
  against it. The `BENCH_MAX_RATIO` gate does not judge these
  rows: walking costs a frame about twice what standing does.
  `BENCH_MAX_FOLLOW_RATIO` fails a map walked that is over that many
  times the baseline walked. CI gates it at 3 (#3488, #5205): a cost every layered
  map shares cancels out of the `BENCH_MAX_RATIO` ratio, but not out of this
  one. 10 is the highest value in a green pull-request run against the
  `hollow-deep` baseline (7.87, sandstone-steps, #3436) times 1.15, rounded
  up. The baseline moved to `bench-flat` with #3444: an edit to
  `flat-map.json` re-derives the gate in the same pull request, as an edit
  to the reference map does. Against `bench-flat`, in CI's green run on
  #3444, the highest was 8.60 (sandstone-steps), so 8.60 x 1.15 rounds up
  to 10 again. #4824 gave `bench-flat` 2.5D walls (walked p50 82 to 106 ms),
  which dropped every ratio by about a quarter: in CI's green run on #4855
  the highest was 2.54 (brazen-causeway), so 2.54 x 1.15 = 2.92 rounds up to 3. Re-derive
  on an edit to `flat-map.json` or on any change to how `bench-flat` draws
  (a renderer change that alters the flat baseline). A breach is a perf card,
  not a raise.

The crowd case (`--crowd` runs only it, #4171) is not part of CI's
run and no gate judges it. It draws the bench scene `creature-crowd`
(`apps/web/src/dev/diagram-scenes.ts`, which the bench's build serves):
16 bodies, 8 spirits and 16 bone minions on `ember-pits`, the minions
discs until they get figures (#4172). It draws the
scene eight times, for `BENCH_SECONDS` each, on a fresh page whose query
adds the row's own:

| Row                       | Adds                       | What it draws                                                                  |
| ------------------------- | -------------------------- | ------------------------------------------------------------------------------ |
| `figures`                 | nothing                    | the creatures as baked figures                                                 |
| `discs`                   | `&discs`                   | the flat discs the figures replaced                                            |
| `figures, sparks`         | `&sparks`                  | a hit's sparks off one body every frame (#4659)                                |
| `figures, fire`           | `&fire`                    | a Fire Magic signature strike every frame (#5279)                              |
| `figures, areas`          | `&fireareas`               | a signature area, pulse or ward, under every body (#5280, #5299)               |
| `figures, statuses`       | `&statuses`                | three signature statuses on every body (#5293)                                 |
| `figures, spirits`        | `&spirits`                 | twelve Ritualist spirits, a payment and every payoff each frame (#5511, #5512) |
| `figures, all signatures` | `&fire&fireareas&statuses` | the strike, the areas and the statuses together (#5791)                        |

It prints a line for each, under this head:

```text
| crowd | frames | p50 ms | p95 ms | p50 / discs | update p50 ms | render p50 ms |
```

`p50 / discs` is the row's own p50 over the `discs` row's, on every row and
not only the figures'. The last two columns are the update and render JS of
a frame: where fill bounds the frames, a cost in JS shows only there.

Stacked creatures must not draw slower than discs: a `figures` ratio
clearly over 1 is a perf card. In a loaded agent sandbox on software GL
(`BENCH_SECONDS=15`), the figures drew at 0.97 times the discs' p50 (302 ms against 310 ms) on #4171, and 1.05 in a 5 s run: the same, within the noise.

The follow case measures the page through `?frametiming`
(`render/frame-timing.ts`), which any client takes: open a match with
it and `window.__frameTiming` holds those times.

In software GL the update and render JS are a small share of a frame:
most of it is the GPU process filling pixels, which no JS timer sees.

The bench build also times the per-frame passes that grow with 2.5D
geometry (#3368, `render/pass-timing.ts`): `cutAwayTunnels`,
`drawHiddenOutlines`, `fadeOverhangs` and the lighting update. Each
case prints their mean ms a frame and their sum as a share of the frame
p50. Only the bench's build measures; a player build folds the timing to
nothing.

### The still gate

A layered map's frame cost in software GL, as a ratio to a frozen
reference map drawn the same way on the same run. CI gates it at
`BENCH_MAX_RATIO=3.1` on pull requests that touch the renderer, the
maps or the menus it drives to reach a match (#3157, #3190, #3243, #3255, #4956),
in its own `render bench` job of `ci.yml` (#3382).

**The reference map.** `packages/game-maps/bench/reference-map.json` is a
synthetic medium arena in the real map schema: three layers, walls, three decks
and a ramp, a pit with a tunnel, lights and a zone. Only the bench's build
(`VIBEWARS_BENCH_REFERENCE=1`) offers it, and `bench-flat`, in the Hosted
lobby, never in a draw; the e2e build sets it too, for the tutorial spec's
flat map. It is
drawn through the menu background like any map, so whatever bounds a
runner (fill, geometry, JS) bounds the reference and the maps alike. It
is frozen: a pull request that edits it re-derives the gate below in the
same pull request.

**Drawn bare (#4129).** The reference map is drawn with no whole-screen pass:
none of the vignette (#4057) and its deck tops' (#4070), or whatever else
`apps/web/src/render/whole-screen-passes.ts` lists. Drawn with them, a cost
every map pays landed in the calibration as well: #4057 and #4070 raised the
maps' p50 by 35-50 % and the ratio by 14 %. The bench's build sets
`VIBEWARS_BENCH_BARE_REFERENCE=1`, and only `bench-reference` is drawn bare.
`bench-flat`, the follow case's baseline, keeps them: its gate (10×, maps walk
at 2.4-3.1×) is a guard against a map gone wrong, not a +15 % gate, and
would not become one.

On scarred-earth, locally, before #4057 (`5cae38b0c^`) and with it
(`5cae38b0c`), each with the switch: 1.30, 1.30 → 1.68, 1.65, +28 %. A
cap of 1.30 + 15 % fails it.

**The gate** was 3.5 against a reference that measured 38 to 82 ms; on a
fast runner the calibration landed on the 30 fps beat (31.7-34.3 ms) and the
cap guard failed the job (#3285). The reference now has 3 decks with their
stairs, 14 walls, 10 lights and 3 zones of different kinds: it grew mostly in
walls, decks and transitions, so the lights and zones stay in the maps' mix.
(Six decks were tried: its calibration windows oscillated 92 / 103 ms on the
slower runners and the warm-up failed once, so there are three.) It measures
68 to 87 ms on the CI runners; every calibration window of five runs on one
head is over 65 ms, well over the guard. Five runs (reference p50 in ms: 68,
69, 87, 68, 70):

| map              | ratios                       | median | before (median) | factor |
| ---------------- | ---------------------------- | ------ | --------------- | ------ |
| arena-canyon     | 1.14, 1.26, 1.20, 1.12, 1.25 | 1.20   | 1.67            | 0.72   |
| arena-crossroads | 1.51, 1.50, 1.59, 1.54, 1.49 | 1.51   | 2.29            | 0.66   |
| arena-long-hall  | 2.05, 2.07, 2.40, 2.05, 2.24 | 2.07   | 3.12            | 0.66   |

Medians throughout; "before" is the old five-run table. Each new median is the
old one × the factor, 0.66-0.72 (old × 0.68 gives 1.14, 1.56, 2.12). Within a
map the runs stay within -7 % / +5 % of the median, except long-hall's 2.40,
+16 %, on the slowest runner (reference 87 ms).

**The gate since #4129** is each map's worst ratio of three CI runs on the bare
reference, plus 15 %: 2.65 for the 23 maps up to broken-tower (2.29), and a
ceiling of its own for the five heavier ones. Across the three runs a map moved
by up to 11 % (tutorial-canyon by 26 %, far under the gate).

The gate before kept the headroom of long-hall, the map nearest it: after #3254 it
measured 2.71 against 3.5, a factor of 1.29, and 2.07 × 1.29 = 2.67, so 2.7.
Its worst run, 2.40, is 11 % under. The old rule (1.5 × the highest of canyon
and crossroads, 1.59 → 2.4) would put that run on the gate.

The runner is slow for its first 20-40 s, so the run warms up first: it
loads the first map, then calibrates for at least 45 s and until two
windows in a row agree within 5 % (cap 75 s, else it fails). None of
that is measured. Each map is then judged against the mean of the two
calibration windows around it, and fails as too noisy if those two
differ by over 20 %.

**Ceilings.** `scripts/bench/ceilings.mjs` lists maps that are over or
near the gate for a known reason, each gated at its own ratio and tied to the perf
issue that will cut it. It is empty since #4130 made the whole-screen
passes cheaper. A listed map that measures at or under the gate ÷ 1.25
(2.48 at 3.1) fails as stale, so its entry is deleted when its issue
lands. The margin keeps a map just under the gate from flaking: long-hall
measured 2.99-3.45 before #3254.

### Map Rendering 2.0 (env2)

Every map is drawn by env2, the only map renderer (#5206), and measured
once, still and walked, `bench-reference` and `bench-flat` included
(#5205), so the calibration and the flat baseline are the same renderer as
the maps. There is no legacy run to judge a map against, and no
`BENCH_RENDERER`. Each map gets a discarded
window and a fresh calibration to open its bracket, and its first walk is
thrown away: the first window had a p95 well above the later ones (spread 36 %
-> 17 %, run 48307221393, #5042), and the first walk an early hitch of over
600 ms, enough on its own to be the p95 of a 12 s walk. Cause not found:
the slow frames, logged per window, are spread out, not a load tail. A still
window of a map lasts `MAP_STILL_SECONDS` (15 s) instead of 5: at about 40
frames p95 was the 2nd-slowest frame; at about 120 it is the 6th (#5042).

`MAP_CEILINGS` in `scripts/bench/ceilings.mjs` judges every map on its own
screens and load-frame ceilings, absolute, in the ordinary bench. The p95
ratios are gated too, the run's own so a runner's speed cancels out:

- `BENCH_MAX_P95_RATIO`: a map's still p95 over the calibration's p50, the
  same base as `BENCH_MAX_RATIO`;
- `BENCH_MAX_FOLLOW_P95_RATIO`: a map's walked p95 over the flat baseline's
  walked p95 (the median of its walks' p95s), the base of
  `BENCH_MAX_FOLLOW_RATIO`.

Both are gated beside their p50 twins and are off while unset. CI sets the
still one to 6 and the follow one to 5.1. The follow one is derived as the p50
ones are: the worst map of three CI runs plus 15 %. The still p95 is two frames
of 46, too noisy for one reading: a map over the ceiling is measured twice more
and judged on the median of the three (only the p95 is swapped; the first
row's p50 stays). They replace the
band that compared env2's p95 to legacy's (#5215), so a hitch after the load
has a gate. A map with a load-frame stall is
measured again in the same job, twice at most, and only while nothing
fails and the run so far plus what the map's last round cost (its still and
follow runs, timed) ends within 17.5 minutes (`REMEASURE_DEADLINE_MS`: the
job's 20 less its steps before the bench and a margin); the flat baseline's
re-measure follows the same rule. A skipped re-measure logs both times. Every still run and
follow walk logs a `[time]` line with the seconds of each stage (goto, lobby,
first frame, bake, settle, the window itself, close): a window costs about
20 s beyond its own measuring, and a stage that grows shows there first (#5108). A map
still noisy after that exits 75, rerun (#5022, #5072, #5097).

In CI a shard that exits 75 runs the bench once more, in the same job
(`scripts/ci/bench-retry.mjs`, #5169), when the job has time for a full
attempt: the job's 40 min less its setup and a margin, less the first attempt,
is the second attempt's `BENCH_DEADLINE_MS`, and at least 17.5 min of it. Exit 1
is never retried, and the second attempt's code is the result. Without the
time the shard prints `noisy, no time left to retry: rerun the failed job` and
exits 75.

- **p95 ratio**: still over the calibration's and walked over the flat baseline's, `BENCH_MAX_P95_RATIO` and `BENCH_MAX_FOLLOW_P95_RATIO`, above;
- **textures**: at their peak, at most 10 screens (Q314: Frozen
  Crossing's tiles in view at Close are 9.26 alone), a screen being the
  bench viewport's RGBA bytes. The peak, not the end of the run: the walk
  zooms in and back out, and a closer zoom's tiles are dropped by then.
  env2 keeps a window of tiles, not one floor texture, so the gate is in
  screens;
- **load frames**: at most 50 ms at the 95th percentile, and none over
  100 ms. Compose and the first bakes are spread over frames for this.
  The worst frame is the budget plus one step that spikes on SwiftShader:
  a tile's upload (`texImage2D`) took 8 ms at the median and up to 28 ms,
  whatever its size, and the same compose step took 8 ms in one run and
  36 ms in the next. So the worst frame is only a backstop against a real
  stall, at twice the worst seen. A map over it is measured again (as for
  noise) and fails if the stall repeats, with no third try: a real one
  comes from the work, a runner hiccup does not (#5084).

env2 is measured once its first view is drawn, so the loading frames are
in the load frame column and not in the p95. The first paint / view
column gives two times from the map's load: first paint, once no tile in
view is left without a texture (a stale tile standing in for its rebake
counts, #5096); first view, once every tile in view is baked at the
settled scale and level, and the view is sharp (#5114). The run waits for
first view.

The numbers below, up to the tile-size table, were taken while legacy still
drew the maps and compare env2 to it. That comparison is retired (#5205); they
are the record of why env2's ceilings are where they are.

One run on the company host, 2026-12-08, `TILE` 256, `KEPT_TILES` 48:

| map             | still p95, legacy → env2 | follow p95, legacy → env2 | peak screens | compose ms | first view s | load frame p95 / max ms |
| --------------- | ------------------------ | ------------------------- | ------------ | ---------- | ------------ | ----------------------- |
| jungle-ruins    | 1.85 → 1.27              | 5.96 → 1.05               | 4.30         | 347        | 43           | 21.2 / 32.2             |
| wardens-gallery | 1.32 → 1.40              | 1.46 → 1.43               | 5.05         | 225        | 24           | 25.7 / 33.5             |
| frozen-crossing | 1.50 → 1.34              | 1.89 → 1.32               | 7.26         | 284        | 33           | 41.1 / 49.5             |

frozen-crossing on CI with `KEPT_BYTES` (#5037, run 48363957478): still
1.39 (legacy 1.51), follow 2.02 (legacy 2.40), peak 10.57 screens on the
follow walk at bake scale 1.75, of which 66 tiles in view are 9.26 screens
alone. That is why the ceiling is 10, not 8.5 (Q314).

arena-long-hall on CI (#5051, run 48428225861): still 2.15 (legacy
2.49), follow 2.00 (legacy 2.45), peak 6.02 screens on the follow walk
at bake scale 1.75, compose 189 ms, first view 7 s, load frame 27.3 /
36.5 ms. Its narrow hall leaves most tiles unpainted, so it peaks well
under Frozen Crossing.

ember-pits on CI (#5064, run 48521344818): still 1.48 (legacy 1.69 /
1.72), follow 1.79 (legacy 2.23 / 2.10), peak 3.37 screens on the follow
walk at bake scale 1.25, compose 36 ms, first view 3.5 s, load frame
16.5 / 19.0 ms. Its first view takes longer than the menu background's
2 s reveal cap, so under reduced motion the menu shows it before it is
drawn and holds it once it is.

moss-vale on CI (#5074, run 48572673575): still 1.69 (legacy 1.53 /
1.53), follow 1.97 (legacy 1.96 / 1.87), peak 4.99 screens on the follow
walk at bake scale 1.75, compose 122 ms, first view 3.2 s, load frame
16.9 / 20.4 ms. Its still camera is 0.16 ms over legacy; with
wardens-gallery it is the only map where env2 is slower standing still.
The bench gate passes it.

elonian-plateau on CI (#5093, run 48676405062): still 1.89 (legacy 2.02 /
3.40), follow 2.07 (legacy 8.42 / 8.87), peak 4.75 screens on the follow
walk at bake scale 1.25, compose 157 ms, first view 3.4 s, load frame
19.6 / 21.2 ms. The largest map on env2 so far, it peaks under Moss Vale:
its open sand leaves 10 of the 65 baked tiles out of view. That run
legacy disagreed with itself by 51 % standing still, so the bench could
not judge it (exit 75); env2 was under both legacy runs.

canthan-terraces on CI (#5091, run 48708700014): still 1.25 (legacy 1.29 /
1.40), follow 1.89 (legacy 1.99 / 2.00), peak 4.23 screens on the still
camera at bake scale 0.875 (118 tiles), compose 172 ms, first
view 2.0 s, load frame 25.4 / 28.1 ms. Every baked tile is in view, so its
peak is the still camera, not the follow walk.

sunken-bastion on CI (#5095, run 48759378506): still 1.67 (legacy 1.88 /
2.01), follow 2.06 (legacy 2.65 / 2.81), peak 6.33 screens on the follow
walk at bake scale 1.75 (57 tiles, 34 in view), compose 153 ms, first
view 4.3 s, load frame 20.0 / 24.0 ms. The first hall map, it is under
legacy on both cameras.

barrow-field on CI (#5104, run 48759745136): still 1.10 (legacy 1.21 /
1.53), follow 1.74 (legacy 2.21 / 8.81), peak 8.55 screens on the follow
walk at bake scale 1.75 (79 tiles, 49 in view), compose 158 ms, first
view 3.5 s, load frame 16.8 / 18.9 ms. The first act map on env2; its
legacy runs disagreed standing still, and env2 passed under the lower.

scarred-earth on CI (#5125, run 48795383027): still 1.41 (legacy 1.43 /
1.53), follow 2.10 (legacy 2.12 / 2.03), peak 4.71 screens on the follow
walk at bake scale 1.75 (33 tiles, 15 in view), compose 124 ms, first
view 2.7 s, load frame 19.0 / 20.0 ms. The second volcanic map; env2 is
within legacy's noise on both cameras.

shiverpeak-pass on CI (#5094, run 48765165514): still 1.13 (legacy 1.53 /
1.36), follow 1.90 (legacy 2.79 / 3.70), peak 7.78 screens on the follow
walk at bake scale 1.75 (62 tiles, 31 in view for 5.26 screens), compose
223 ms, first view 3.0 s, load frame 16.8 / 29.1 ms, texture 27.3 MB at
peak against legacy's 6.0. The second snow map peaks beside Frozen
Crossing's 7.26 on the host and under its 10.57 on CI: both are open ice
that paints most tiles. That run legacy's follow ratios disagreed by a
third (2.79, 3.70), so env2's 1.90 passed by the lowest-window rule, whose
limit was 3.21.

blackwater-ford on CI (#5120, run 48805017127): still 1.47 (legacy 4.23 /
2.16), follow 1.33 (legacy 5.86 / 6.73), peak 6.85 screens on the follow
walk at bake scale 1.75 (47 tiles, 29 in view for 3.87 screens), compose
282 ms, first view 6.3 s, load frame 17.4 / 43.4 ms, texture 24.1 MB at
peak against legacy's 5.5. The first marsh and second underworld map.
Its legacy runs were slow and noisy on that shard, still ratios 4.23 and
2.16, so env2's 1.47 passed by the lowest-window rule, whose limit was
2.49.

mosslit-cairns on CI (#5129, run 48811416596): still 1.12 (legacy 1.35 /
2.26), follow 1.61 (legacy 7.51 / 1.57), peak 6.40 screens on the follow
walk at bake scale 1.75 (47 tiles, 29 in view for 4.29 screens), compose
270 ms, first view 3.3 s, load frame 27.8 / 85.7 ms, texture 22.5 MB at
peak against legacy's 6.9. The third underworld map; legacy disagreed
with itself on both cameras that run, so env2 passed by the lowest-window
rule (limits 1.55 still, 1.80 follow), under both legacy runs standing
still and 0.04 over the lower one walking.

sandstone-steps on CI (#5140, run 48875149829): still 1.32 (legacy 1.22 /
1.48), follow 1.52 (legacy 1.98 / 1.69), peak 6.72 screens on the follow
walk at bake scale 1.75 (63 tiles, 49 in view for 5.22 screens), compose
257 ms, first view 4.3 s, load frame 41.9 / 64.0 ms, texture 23.6 MB at
peak against legacy's 2.3. The second desert map. Its first run failed on
a 216 ms load frame: compose laid the whole cobbled street, thousands of
small setts, in one step. A slab floor now yields every 64 slabs.

hollow-deep on CI (#5136, run 48854266516): still 1.76 (legacy 2.11 /
2.73), follow 1.81 (legacy 6.74 / 6.60), peak 4.96 screens on the follow
walk at bake scale 1.25 (60 tiles, 44 in view for 3.23 screens), compose
281 ms, first paint and first view 5.6 s, load frame 25.2 / 35.3 ms,
texture 17.4 MB at peak against legacy's 6.3. The first cavern and first
sunless map, and at 6200x2400 the widest on env2; it baked at 1.25
where Mosslit Cairns baked at 1.75. Legacy disagreed with itself standing
still, so env2's 1.76 passed by the lowest-window rule, whose limit was
2.42; walking, it ran under both legacy runs.

arena-crossroads on CI (#5146, run 48891716346): still 1.14 (legacy 1.50 /
1.50), follow 1.40 (legacy 5.09 / 5.05), peak 5.86 screens on the follow
walk at bake scale 1.75 (54 tiles, 32 in view for 4.27 screens), compose
391 ms, first paint 4.6 s and first view 4.7 s, load frame 35.2 / 53.6
ms, texture 20.6 MB at peak against legacy's 5.7. The first wilds town
and first full roofline; its cobbled streets put the load frame over 50
ms until the high street was paved in flagstones and only the north lane
kept its cobbles. It ran under both legacy runs on both cameras.

arena-canyon on CI (#5144, run 48921047177): still 1.52 (legacy 1.55 /
1.60), follow 2.13 (legacy 2.49 / 2.73), peak 9.18 screens on the follow
walk at bake scale 1.75 (83 tiles, 60 in view for 7.94 screens), compose
158 ms, first paint and first view 3.6 s, load frame 24.6 / 27.5 ms,
texture 32.3 MB at peak against legacy's 2.2; 123 tiles baked, 23 cover
tiles copied (#5128). The third desert map and the arena for every team
size, so the follow case is its 8v8. Its five gallery covers did not slow
first view; its 9.18 peak screens sit just under the ceiling of 10. It
ran under both legacy runs on both cameras.

ashen-courtyard on CI (#5152, run 48907414360): still 1.13 (legacy 1.14 /
2.16 / 1.06 / 3.79), follow 1.44 (legacy 4.01 / 3.01 / 3.36 / 3.96), peak
7.89 screens on the follow walk at bake scale 1.75 (55 tiles, 29 in view
for 5.45 screens), compose 343 ms, first paint and first view 3.4 s, load
frame 32.9 / 40.8 ms, texture 27.7 MB at peak against legacy's 6.4. The
second hall map, with five pits, a tunnel and the first pavings below the
ground (the well court's flags, under the well); its 24 lights are
`MAX_MAP_LIGHTS`, the most on any env2 map, and the lighting pass cost
0.44 ms a frame standing still against legacy's 0.47 to 0.56. Legacy
disagreed with itself standing still, so env2's 1.13 passed by the
lowest-window rule; walking, it ran under every legacy run.

brazen-causeway on CI (#5200, run 49066452111): still 1.74 (legacy 2.55 /
2.92), follow 2.42 (legacy 4.14 / 3.59), peak 6.13 screens on the follow
walk at bake scale 0.875 (91 tiles, 54 in view for 3.37 screens), compose
430 ms, first paint and first view 3.2 s, load frame 22.8 / 73.7 ms,
texture 21.5 MB at peak against legacy's 5.6; 108 tiles baked, 11 cover
tiles copied. The third heavenly map and the first marsh under an act, its
tracks and pool banks in the act's own earth; the lighting pass cost 0.39
ms a frame standing still against legacy's 0.41 to 0.52. It ran under both
legacy runs on both cameras.

cinder-sanctum on CI (#5153, run 48914390123): still 1.70 (legacy 3.11 /
2.00), follow 2.17 (legacy 7.79 / 6.53), peak 6.68 screens on the follow
walk at bake scale 1.75 (59 tiles, 32 in view for 4.82 screens), compose
203 ms, first paint and first view 5.5 s, load frame 20.7 / 26.6 ms,
texture 23.5 MB at peak against legacy's 13.3. The first volcanic map
under the underworld act, and with six bridges over two lava rivers the
most bridged on env2. Legacy disagreed with itself standing still, so
env2's 1.70 passed by the lowest-window rule, whose limit was 2.30;
walking, it ran under both legacy runs.

broken-tower on CI (#5158, run 48929980158): still 1.39 (legacy 2.02 /
2.24), follow 1.50 (legacy 5.01 / 4.88), peak 6.19 screens on the follow
walk at bake scale 1.25 (74 tiles, 46 in view for 3.25 screens), compose
208 ms, first paint and first view 6.1 s, load frame 20.4 / 37.4 ms,
texture 21.8 MB at peak against legacy's 5.5. The first heights map, on
weathered slab with gravel camps. It ran under both legacy runs on both
cameras.

elite-zaishen-battle locally (#5164; local, not CI-gated): still 1.38
(legacy 2.56 / 2.14), follow 2.43 (legacy 2.65 / 2.83), peak 3.40 screens
on the follow walk at bake scale 1.75 (38 tiles, 18 in view for 1.82
screens), compose 578 ms, first paint and first view 11.7 s, load frame
35.0 / 58.8 ms, texture 11.9 MB at peak against legacy's 5.5; 94 tiles
baked, 6 cover tiles copied. CI never measures it: the Hosted lobby never
offers it (ELITE_ZAISHEN_MAP, #3589), so `perf-plan.mjs` skips it as
unhosted, and this run had the lobby gate lifted in a working copy. Its
load frame was 51.2 ms at p95 until a deck composed its faces and top in
steps of stones and slabs, not a step a face and one a top: its long
faces and the high tier's top were 50-100 ms frames. Sandstone Steps
measured 22.2 ms on the same machine, against CI's 27, so these run
no slower than CI's.

guild-hall-isle on CI (#5165, run 48973818387): still 1.38 (legacy 1.55 /
1.68), follow 2.85 (legacy 3.69 / 2.62), peak 6.44 screens on the follow
walk at bake scale 1.75 (57 tiles, 34 in view for 4.75 screens), compose
323 ms, first paint and first view 3.0 s, load frame 24.3 / 33.3 ms,
texture 22.6 MB at peak against legacy's 6.3; 110 tiles baked, 15 cover
tiles copied. The first coast map and the widest on env2 (6000), whose
8v8 is the follow case. Legacy disagreed with itself walking, so env2's
2.85 passed by the lowest-window rule, whose limit was 3.01; an earlier
run on a noisy runner (calibration spread 23 %) measured 3.61 against
legacy's 2.99 and failed. Standing still it ran under both legacy runs.

wardens-gallery on CI (#5174, run 48997274784): still 1.60 (legacy 2.03 /
1.92), follow 1.86 (legacy 2.66 / 2.46), peak 5.38 screens on the follow
walk at bake scale 1.75 (46 tiles, 25 in view for 4.43 screens), compose
154 ms, first paint and first view 4.3 s, load frame 17.0 / 24.8 ms,
texture 18.9 MB at peak against legacy's 5.3; 124 tiles baked, 24 cover
tiles copied. The first heavenly map, with two undercrofts whose covers
are env2 ground. It ran under both legacy runs on both cameras.

threefold-keep on CI (#5175, run 49023236505): still 1.59 (legacy 2.00 /
2.06), follow 2.18 (legacy 2.31 / 2.01), peak 7.79 screens standing
still at bake scale 0.875 (170 tiles, all in view), compose 343 ms,
first paint and first view 5.4 s, load frame 39.9 / 54.1 ms, texture
27.4 MB at peak against legacy's 6.1; 170 tiles baked, 2 cover tiles
copied. The first heights keep under an act. Its curtain walls top out
in thousands of stones, and laid in one compose step they held a load
frame for 144 ms; a wall's face and top now build in steps, as a deck's
do. Walking, env2 ran under the first legacy run and over the second,
inside the noise band.

hall-of-heroes-capture on CI (#5202, run 49143443648): still 1.95 (legacy
1.95 / 1.83), follow 3.17 (legacy 2.89 / 3.00), peak 5.86 screens standing
still at bake scale 0.875 (166 tiles, all in view), compose 200 ms, first
paint and first view 4.4 s, load frame 25.6 / 33.5 ms, texture 20.6 MB at
peak against legacy's 5.5; 166 tiles baked, 10 cover tiles copied. The
last map on env2, and one floor in three modes: king measured still 1.57
(legacy 2.27 / 2.68) and follow 2.02 (3.14 / 3.15), relic 1.92 (2.17 /
2.52) and 2.92 (3.65 / 3.40), each on the same 166 tiles. Capture's first
round in the job peaked at 7.66 screens on the follow walk (84 tiles, 65
in view) and was measured again. Its still p95 went over legacy's on two
of four earlier runs (2.49, 2.24) with the same 166 tiles and 10 cover
copies in every still window, so that is runner noise, not a bake cost;
since #5215 the ratio is printed, not judged.

jungle-ruins' legacy follow, 5.96, is a noisy run: an earlier one
measured 1.88. env2 is within legacy's noise band on every map and under
it on all but wardens-gallery's still camera, which is ADR-0054's bar. The tile size was chosen on the same maps (screens /
first view s / load frame ms):

| `TILE` | jungle-ruins   | wardens-gallery | frozen-crossing |
| ------ | -------------- | --------------- | --------------- |
| 128    | 4.36 / 51 / 61 | 3.40 / 27 / 27  | 5.62 / 59 / 39  |
| 256    | 4.30 / 36 / 48 | 3.88 / 23 / 40  | 7.04 / 32 / 51  |
| 512    | 5.60 / 42 / 80 | 5.61 / 20 / 41  | 10.33 / 23 / 87 |

128 loads slowly and 512 breaks the memory gate and stalls a frame 87 ms,
so 256. frozen-crossing is the memory outlier: its open ice paints most
tiles, so little is trimmed. First view is long because SwiftShader
rasterises the bake on the CPU; it is information, not gated.

`MOTION_BUDGET` (150 moving elements animated a frame) is kept: with it,
env2's follow p95 is at or under legacy's on all three maps.

## The hosted perf bench

`.github/workflows/perf-bench.yml` (#3368) runs the render bench and the
host tick (a 4v4 of bots, 400 ticks, `BENCH_HOST`) on GitHub-hosted
runners, so nobody loads the company host for it. Dispatch it with a list
of map ids, or `layered` (the default) for every map of more than one
layer. A pull request touching the renderer, the layer rules, pathing or
a map runs it on the touched maps plus `arena-canyon` and
`sandstone-steps`. It is information, never a gate: the 2.7 ceiling stays
enforced by `ci.yml`. Read the table in the run's job summary, or in the
log between `--- perf table ---` and `--- end ---`. Raw ms on a hosted
runner are for orientation; the ratios are against the calibration map
run on the same runner.

### 2.5D maps

Every layered map, one dispatch run of the workflow on 2026-11-15
([run 43712803219](https://github.com/Enteee/VibeWars/actions/runs/43712803219),
hosted runner, so raw ms are for orientation). The ratio ceiling stays 2.7.
The three passes the card named cost about 1 % of a frame between them; the
frames are dominated by software-GL pixel filling, not by these passes.

| map              | frames | p50 ms | p95 ms | base ms | p50 / calibration |
| ---------------- | ------ | ------ | ------ | ------- | ----------------- |
| arena-canyon     | 99     | 103.4  | 121.7  | 69.8    | 1.48              |
| arena-crossroads | 99     | 103.7  | 121.6  | 69.7    | 1.49              |
| arena-long-hall  | 69     | 156.4  | 161.3  | 69.3    | 2.26              |
| ember-pits       | 93     | 121.0  | 123.6  | 69.6    | 1.74              |
| frozen-crossing  | 96     | 104.2  | 122.1  | 69.6    | 1.50              |
| sandstone-steps  | 97     | 104.9  | 123.1  | 69.5    | 1.51              |

| passes (still)   | cutAwayTunnels ms/frame | drawHiddenOutlines ms/frame | fadeOverhangs ms/frame | lighting ms/frame | passes % of p50 |
| ---------------- | ----------------------- | --------------------------- | ---------------------- | ----------------- | --------------- |
| arena-canyon     | 0.01                    | 0.88                        | 0.02                   | 0.46              | 1 %             |
| arena-crossroads | 0.02                    | 0.43                        | 0.01                   | 0.57              | 1 %             |
| arena-long-hall  | 0.01                    | 0.43                        | 0.00                   | 0.55              | 1 %             |
| ember-pits       | 0.01                    | 0.32                        | 0.00                   | 0.52              | 1 %             |
| frozen-crossing  | 0.00                    | 0.29                        | 0.01                   | 0.42              | 1 %             |
| sandstone-steps  | 0.02                    | 0.12                        | 0.00                   | 0.59              | 1 %             |

| follow                     | frames | p50 ms | p95 ms | update p50 ms | render p50 ms | update share | snapshot p50 ms | snapshot p95 ms | snapshot jitter ms | waypoints | p50 / flat |
| -------------------------- | ------ | ------ | ------ | ------------- | ------------- | ------------ | --------------- | --------------- | ------------------ | --------- | ---------- |
| arena-canyon (follow)      | 119    | 103.7  | 130.5  | 2.6           | 1.9           | 3 %          | 105.3           | 169.6           | 22.1               | 3         | 9.26       |
| arena-crossroads (follow)  | 136    | 92.4   | 121.8  | 2.1           | 1.5           | 2 %          | 93.5            | 186.8           | 25.1               | 3         | 8.25       |
| arena-long-hall (follow)   | 107    | 116.3  | 154.5  | 2.1           | 2.1           | 2 %          | 117.8           | 181.8           | 25.7               | 2         | 10.38      |
| ashen-courtyard (follow)   | 121    | 102.3  | 123.0  | 3.3           | 1.7           | 3 %          | 103.2           | 206.2           | 30.2               | 2         | 9.13       |
| barrow-field (follow)      | 117    | 101.5  | 129.3  | 2.7           | 2.5           | 3 %          | 101.7           | 133.8           | 11.9               | 1         | 9.06       |
| canthan-terraces (follow)  | 114    | 108.3  | 126.0  | 2.3           | 1.6           | 2 %          | 110.5           | 208.0           | 26.2               | 3         | 9.67       |
| elonian-plateau (follow)   | 136    | 89.9   | 124.7  | 2.3           | 2.1           | 3 %          | 88.0            | 128.5           | 12.4               | 0         | 8.03       |
| ember-pits (follow)        | 120    | 102.0  | 130.3  | 3.2           | 1.8           | 3 %          | 101.1           | 201.9           | 23.5               | 3         | 9.11       |
| frozen-crossing (follow)   | 133    | 94.1   | 112.7  | 2.4           | 2.7           | 3 %          | 93.9            | 185.6           | 25.4               | 3         | 8.40       |
| moss-vale (follow)         | 121    | 100.9  | 136.8  | 3.2           | 2.9           | 3 %          | 98.6            | 147.6           | 20.2               | 2         | 9.01       |
| sandstone-steps (follow)   | 109    | 114.1  | 135.7  | 2.2           | 1.4           | 2 %          | 114.6           | 238.7           | 30.3               | 3         | 10.19      |
| shiverpeak-pass (follow)   | 142    | 83.8   | 117.8  | 2.2           | 2.5           | 3 %          | 86.8            | 169.5           | 24.5               | 2         | 7.48       |
| sunken-bastion (follow)    | 126    | 97.9   | 116.2  | 2.1           | 1.6           | 2 %          | 99.0            | 208.9           | 34.1               | 3         | 8.74       |
| tutorial-canyon (follow)\* | 95     | 120.2  | 202.5  | 80.6          | 1.5           | 11 %         | 122.6           | 218.3           | 33.2               | 0         | 4.71       |
| jungle-ruins (follow)      | 1053   | 11.2   | 28.4   | 0.9           | 0.8           | 9 %          | 52.6            | 157.2           | 31.5               | 1         | 1.00       |

\* `tutorial-canyon`, the one canyon of #3792, from its PR's run
([run 45026725061](https://github.com/Enteee/VibeWars/actions/runs/45026725061)),
where the maps beside it read p50 / flat 5.3 to 6.2 (arena-canyon 5.88), so
compare its ratio with theirs, not its ms with this table's.

| passes (follow)           | cutAwayTunnels ms/frame | drawHiddenOutlines ms/frame | fadeOverhangs ms/frame | lighting ms/frame | passes % of p50 |
| ------------------------- | ----------------------- | --------------------------- | ---------------------- | ----------------- | --------------- |
| arena-canyon (follow)     | 0.01                    | 0.77                        | 0.01                   | 0.38              | 1 %             |
| arena-crossroads (follow) | 0.01                    | 0.26                        | 0.00                   | 0.44              | 1 %             |
| arena-long-hall (follow)  | 0.01                    | 0.18                        | 0.00                   | 0.49              | 0 %             |
| ember-pits (follow)       | 0.01                    | 0.17                        | 0.00                   | 0.45              | 1 %             |
| frozen-crossing (follow)  | 0.00                    | 0.15                        | 0.00                   | 0.36              | 0 %             |
| sandstone-steps (follow)  | 0.02                    | 0.08                        | 0.00                   | 0.58              | 1 %             |
| jungle-ruins (follow)     | 0.00                    | 0.00                        | 0.00                   | 0.01              | 0 %             |

| host tick (4v4, 400 ticks) | p50 ms | p95 ms | max ms |
| -------------------------- | ------ | ------ | ------ |
| arena-canyon               | 1.071  | 2.552  | 5.751  |
| arena-crossroads           | 0.851  | 1.616  | 6.191  |
| arena-long-hall            | 0.896  | 1.808  | 3.964  |
| ember-pits                 | 0.668  | 2.550  | 5.536  |
| frozen-crossing            | 0.542  | 1.152  | 2.106  |
| sandstone-steps            | 0.691  | 1.202  | 2.089  |

## The character bench

`pnpm bench:character` (the `character` job of `perf-bench.yml`) bakes a
16-player roster into the stack atlas and draws a 16-body match scene.
`characterVerdict` judges it against `CHARACTER_CEILINGS`, separate from
`BENCH_CEILINGS`, as multiples of a **reference roster** baked first in
the same run by the same pipeline (#5182): 16 unarmed Warriors with no
cape, no emblem and the default body, 8 in each team colour
(`referenceLooks`). A hosted runner's speed varies too much for frozen
milliseconds (#5169), and a plain, fixed look's cost tracks only the
machine and the pipeline's core. A throwaway bake first starts the bake
workers, so neither roster pays a cold start the other does not.

- The reference is 2 distinct atlas looks, so memory and the longest
  bake step are far above 1× by construction.
- Since #5071 a look drawn by a character definition bakes in a worker,
  and the main thread only copies its frames onto the atlas. A look's
  bake time, the one `bake` and `lookBake` judge, is therefore
  main-thread time. The roster bake is printed twice: main-thread time,
  and wall clock until every look is on the atlas.
- That copy runs in no task of a bake in steps, so neither roster times
  a step: since #5183 no body is drawn by the stacker's slices, and the
  step is judged only when the reference times one.
  `STACK_BAKE_STEP_MS` is printed, not judged.
- A change to the Warrior's definition moves the reference: its PR names
  that in its bench numbers.

Three runs on the hosted runner (perf-bench run 49030595583, attempts
1 to 3, #5182, with the Paragon on Character 2.0), reference / roster.
`CHARACTER_CEILINGS` is the worst of each ratio plus 15 %:

| measure                      | run 1         | run 2         | run 3         | worst ratio |
| ---------------------------- | ------------- | ------------- | ------------- | ----------- |
| looks                        | 2 / 16        | 2 / 16        | 2 / 16        |             |
| texture memory MB            | 9.72 / 56.94  | 9.72 / 56.94  | 9.72 / 56.94  | 5.86×       |
| bake per look (p50) ms       | 4.1 / 5.4     | 3.4 / 4.1     | 3.0 / 3.2     | 1.32×       |
| definition look (p50) ms     | 4.1 / 5.4     | 3.4 / 4.1     | 3.0 / 3.2     | 1.32×       |
| roster bake ms (main / wall) | 59 / 4097     | 57 / 2842     | 45 / 2203     |             |
| max step ms (bound 4)        | – / –         | – / –         | – / –         | not judged  |
| frame p50 / p95 ms           | 206.5 / 550.3 | 127.1 / 206.7 | 199.6 / 225.4 |             |
| texture switches per frame   | 28.7          | 63.0          | 63.3          |             |

## Perf hunts

Profiles that rank where the time goes, with a proposed fix per hot spot:
[December 2026](perf-hunt-2026-12.md) (#5236). The December 2026 lag
report, which looks for the commit that made play feel slower:
[perf-lag-2026-12.md](perf-lag-2026-12.md) (#5263).

## What is not measured

**Client FPS on a real GPU.** The render bench draws in headless
Chromium's software GL, where filling pixels costs far more than on a
graphics card: there it measures regressions against its calibration,
not what a player's machine shows.

**A real network, and sync latency.** Every peer shares a process with
the host, and the in-memory transport delivers a microtask later, so a
target sent shows up the next tick, every time. The old server bench
timed that round trip over a socket; here it would measure nothing. On a
real network, add the WebRTC round trip between the two browsers.

**Memory.** The host's heap is a browser tab's, which a Node process does
not stand for.

## The startup bench

`company heavy pnpm run bench:startup` (#5798) builds the client and opens
it `BENCH_LOADS` (10) times with nothing cached. It prints when each load
drew its first menu and how much JavaScript arrived before it, then the
medians. `--url <url>` measures a client served already. It gates nothing:
compare two builds on one machine, back to back.

The menu must not wait for what it does not show. The arenas' files and the
player docs are chunks of their own, loaded when they are wanted
(`loadFileMap`, `loadPlayerDocs`).
