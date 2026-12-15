# Lag report, December 2026 (#5263)

The operator reported on 2026-12-15 that play feels laggier, then
narrowed it to the fight screen, and to Moss Vale in a fight. This page is
what was measured, what it found, and the fix proposed for each finding.
Each fix is a child card.

Short answer: **no recent commit made a fight slower.** Two things cost
frame time: the D2 skill icons are re-rasterized under the recharge wipe
(#5257), and the per-frame map passes are not culled to the camera, which
hits Moss Vale hardest.

## How it was measured

- **Machine:** the perf-sec-qa sandbox, headless Chromium, **SwiftShader**
  (no GPU), 1280×720, under `company heavy`. Nothing here was measured on a
  real GPU. SwiftShader draws a fight at 5–8 frames a second, so the
  absolute numbers are no player's. The ratios between runs are the finding.
- **Real page, not the render bench.** The render bench draws the Phaser
  scene without the DOM HUD, so it cannot see an icon regression. A
  Playwright probe plays a real match on the built client with the HUD up:
  - **solo**: a 1v1 on ember-pits, 15 s idle, then 15 s pressing Tab and
    skills 1–8 every 250 ms (`cast`);
  - **8v8**: a hosted 8v8 with a saved Team Build against the house team,
    20 s to let the bots meet, then 20 s measured.
- **Numbers:** rAF intervals (p50 / p95 / max ms), frames drawn in the
  window, and CDP `Performance.getMetrics` deltas (script, layout, style
  recalc). One CDP `Profiler` trace per 8v8 run. Two rounds per cell,
  alternated. Frame times come out in steps of 16.7 ms under SwiftShader,
  so for the 8v8 runs **frames drawn in 20 s** is the finer measure.

## Findings

| #   | commit             | scene              | before                             | after                                | cause                                                                                | fix card                          |
| --- | ------------------ | ------------------ | ---------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------ | --------------------------------- |
| 1   | #5242–#5247, #5245 | solo idle and cast | idle p50 100–133, cast p95 183–200 | idle p50 100–117, cast p95 150–167   | none: no slower                                                                      | none                              |
| 2   | `e7fe1b5` #5257    | solo cast          | style 112–115 ms / 15 s            | style 148–190 ms / 15 s, p95 183–233 | recharge wipe repaints the slot; Chrome re-rasterizes the D2 SVG `<img>` every frame | recharge overlay on its own layer |
| 3   | none (structural)  | 8v8 on Moss Vale   | —                                  | 115–120 frames / 20 s                | ripples, zones, atmosphere and lighting draw the whole map every frame               | cull per-frame passes to the view |
| 4   | `#5205`            | CI render bench    | ratio ~1.38                        | ratio ~1.80                          | the yardstick changed, not the maps                                                  | none                              |

### 1. The sim cards are not the cause

A = `0b55a01` (before #5242–#5247), B = `8949c79` (after them), C =
`cc6560f` (main, with the icon cards). Solo match, two rounds:

| ref | idle p50 / p95   | cast p50 / p95   | cast style recalc |
| --- | ---------------- | ---------------- | ----------------- |
| A   | 133/183, 100/117 | 133/200, 133/183 | 112, 115 ms       |
| B   | 100/117, 117/133 | 133/167, 117/150 | 105, 140 ms       |
| C   | 117/150, 100/117 | 150/233, 117/183 | 148, 190 ms       |

Idle frame time is flat across the three. The host's 8v8 tick benches from
the reviews of #5242–#5247 were 0 to 19 % faster.

### 2. D2 skill icons re-rasterize under the recharge wipe (#5257)

**Cause.** `.recharge-overlay` draws a `conic-gradient` driven by the
`--recharge` CSS variable, set every animation frame. That invalidates the
skill slot, and Chrome re-rasterizes the slot's SVG `<img>` under it every
frame. A D2 icon (gradients, clip paths, nine copies of the glyph) costs
2.3× an old icon to raster.

**Numbers** (asset-designer's micro-bench, eight recharging slots,
measured at `8980f41`, before #5264, on SwiftShader;
`node scripts/assets/5263-icon-raster-bench.mjs` under `company heavy`
reproduces it, its header says what it measures):
frame p50 33 ms with the old icons, 83 ms with D2, 67 ms with the small
set. With `will-change: transform` on `.recharge-overlay`, all three sets
run at 16.7 ms with no long frame. The real-page probe agrees: C has more
style-recalc time while casting, and the worst cast p95.

**Fix.** Give `.recharge-overlay` its own compositor layer
(`will-change: transform`), and `.party-armed::after` too, for the same
reason. Add a budget test: paint count per frame of the skill bar while
eight slots recharge.

**Risk to the look:** none. The layer composites the same pixels.

### 3. Moss Vale: the per-frame map passes draw the whole map

**Map against map** (8v8, main `cc6560f`, frames in 20 s / p50 ms):

| map              | round 1   | round 2   |
| ---------------- | --------- | --------- |
| moss-vale        | 119 / 167 | 115 / 167 |
| arena-crossroads | 133 / 150 | 140 / 133 |
| ember-pits       | 144 / 133 | 142 / 133 |

Moss Vale is 15–20 % slower than the other 8v8 maps.

**Not a regression.** Moss Vale moved to env2 in `2a26875` (#5081, 12-10):

| ref                     | round 1 | round 2 |
| ----------------------- | ------- | ------- |
| `4332231` (before env2) | 108     | 99      |
| `2a26875` (env2)        | 117     | 116     |
| `cc6560f` (main)        | 116     | 120     |

env2 made it faster, and nothing since has made it slower.

**Where the time goes.** About 85 % of the main thread's samples are
`(program)`, waiting on the GPU process. JS is 3.5–5 s of the 20 s on every
map. Phaser's render JS is 2.1 s on Moss Vale and 1.3 s on Crossroads.
Switching one pass off at a time in `ArenaScene.update`
(`apps/web/src/render/arena-scene.ts`), main, Moss Vale, base 103 / 121
frames (115 / 119 in the runs above):

| pass off         | frames in 20 s | gain   |
| ---------------- | -------------- | ------ |
| `drawRipples`    | 129, 132       | ~+14 % |
| `drawZones`      | 128, 130       | ~+13 % |
| `drawAtmosphere` | 123, 128       | ~+10 % |
| `updateLighting` | 127, 123       | ~+9 %  |

No single pass is the culprit. `drawRipples` and `drawZones` clear and
redraw **every water body and every zone on the map, every frame**, on
screen or not. Moss Vale has ten water bodies, five of them deep with the
ring pulse, and four zones over a 5000×2600 map. The ripples' JS alone is
about 190 ms in 20 s on Moss Vale, against 15 ms on Crossroads.

**Fix.** Skip a piece whose box is outside the camera view plus a margin,
in the ripples, water effects, zones and atmosphere passes. Each piece
already has its outline, so its box costs nothing per frame. Add a budget
test: a piece outside the view queues no Graphics command.

**Risk to the look:** none if the margin covers the widest ring pulse and
fog edge. A piece that pops in at the screen edge would mean the margin is
too small.

### 4. The CI render ratio jump is the yardstick

The CI render bench's geomean p50 over calibration went from about 1.38 to
about 1.80 at #5205. That PR swapped the calibration map. The absolute
geomean p50 fell, 280 → 207 ms, at the same PR. Compare render ratios only
across runs after PR 5228.

## Not measured

- **A real GPU.** Every number is SwiftShader. Finding 2 is a raster cost
  and should hold on a GPU. Finding 3 is mostly fill and command count, so
  a GPU will hide more of it. The operator gave no host or GPU details.
- **Main menu and lobby.** Only matches were probed: the report is about
  the fight screen.
- **Low-end settings.** There is no graphics-quality setting. Reduced
  motion still draws every ripple, only held still, so it would not help
  finding 3.
- **One renderer on both sides of #5081.** The "before env2" run draws
  Moss Vale with the legacy renderer, since deleted (#5232).

The probe specs and scripts are kept outside the repository, in the
perf-sec-qa sandbox (`node_modules/.psq/lag/` and `node_modules/.psq/moss/`).
