# ADR-0069: Map Rendering 2.0: gameplay data, appearance, composition and rendering are four systems

## Status

Accepted (2026-12-07). Issue #4926, epic #4915, after the env2 proof of
concept passed (#4925, Q302). Amends ADR-0010, ADR-0054 and ADR-0060
for the env2 renderer.

## Context

Maps were drawn two ways, and neither held up close. The legacy renderer
draws code-defined primitives: polygons, ellipses, fills and outlines
(ADR-0010). A ford is a flat teal polygon with rings. The per-biome floor
bake (#4309, `render/texture-pack/`) put a stone grain under it, with
"seams at an even pitch; nothing in it has a shape of its own"
(`docs/art/map-2/research.md`). ADR-0054 kept the map's static art live,
not cached, because baked band chunks cost more than they saved on
SwiftShader.

The env2 proof of concept (#4925, `docs/art/map-2/poc/verdict.md`)
redrew Jungle Ruins from authored vector paths: walls with thickness and
faces, decks, stairs, paving, water and plants, lit from one north-west
sun and baked into tiles. The operator passed it. Its art was a set of
hand-written functions that one file, `compose.ts`, called by name.
Every next map would have added more of them.

## Decision

**Four systems, kept apart** (#4915 §3.1):

- **A. Gameplay map data** (`packages/game-maps`, `game-core`): walkable
  areas, walls, layers, ramps, pits, tunnels, gates and objectives,
  navigation and line of sight. It never depends on rendering. Nothing
  in `game-core` imports `render/environment/`, and a test holds that.
  Decor and components never feed collision, navigation, line of sight,
  targeting, movement or combat (§9).
- **B. Environment appearance** (`render/environment/materials/`):
  visual intent only. A material is a set of tones, a surface pattern,
  edge, wear, detail scale and lighting (#4927); a biome is a row of
  materials (`biomes.ts`), never a renderer of its own. Which material a
  wall, deck, paving or stair takes is read from the map's existing data
  (biome, Ascent act, deck look, paving look).
- **C. Procedural composition** (`render/environment/composition/`):
  `map-interpretation.ts` reads `MapData` into a scene, and `compose.ts`
  places components into planes. The same scene always composes to the
  same paints. Each placement is seeded by the map and the element's id,
  and each ground cell by its own coordinates.
- **D. Rendering pipeline** (`render/environment/{env2,environment-layer}.ts`,
  `render/vector/`): paths, the display list, the bake into tiles, light
  and culling, in the existing layer order (ADR-0051). The path geometry
  in `render/vector/` is shared with Character 2.0, and the environment
  keeps no copy of it.

**Art is a library of components** (`render/environment/components/`,
shelved as ground, structures, elevation, nature, details and water).
A component is `{ id, category, material, origin, dimensions, variants,
rotation, scale, layers, build }`. It draws into a raised element's
floor, side and top planes, in local space. It is placed by a controlled
transform: only the rotations, scales and variants its definition
allows. A fern lit from the north-west is never turned. Map data meets a
component through `within()`, which holds what the map asks for inside
those ranges. A definition naming an unknown material, no variants or an
empty range throws when its module loads, because that is an authoring
error. A placement out of range, or art drawn into a plane the
definition does not declare, throws too.

**Components compose.** `composite()` draws its parts in order on one
spec, each seeded by its own id, so a composite draws exactly what its
parts would. The parts must be in layer order. A ruined wall is
foundation, debris and growth on the floor, then face and cracks, then
top. A new look combines existing parts. Nobody hand-authors every
combination.

**Option A first, Option B only on evidence** (#4915 §6). Appearance is
inferred from the map data that exists today, and the map schema gains
no visual fields. A `SurfaceAppearance` or `WallAppearance` in the map
format comes only when a map shows that inference cannot express what
it needs.

**Biomes are combinations, never renderers** (§7). A biome picks
materials, components and lighting conventions. A new biome adds
definitions and components, never a second rendering system.

**The library grows only as a map needs it.** A small library of
high-quality components beats a large library of mediocre ones.

## Considered

- **More primitive polygons** (ADR-0010's legacy renderer). These are
  cheap, and every map looks like a diagram. Faces, lit edges and
  contact shadows cannot be added to a flat polygon without becoming
  this library.
- **A per-biome tile bake** (#4309). This is a texture of grain under
  primitives. It gives a surface no shapes of its own, and every map in
  a biome looks the same. It stays as the legacy renderer's floor while
  maps move to env2.
- **Keep all static map art live** (ADR-0054). Authored vector art at
  this density is too many paths to redraw every frame. env2 bakes it
  into tiles instead. ADR-0054's bar still applies:
  the bake has to beat live drawing on SwiftShader. #4932 measured
  it: on the three env2 maps, env2's p95 was within legacy's noise band
  and under it on all but one camera (`docs/development/benchmarks.md`). That
  band is retired (#5215): the question is settled and it failed unrelated PRs.
- **Bake tiles of 128 or 512 px** (#4932). 128 loads slowest; 512
  holds up to 10.3 screens of texture and spends 87 ms in one load
  frame. Tiles are 256 px.
- **Keep env2's art in cached Phaser `Graphics`** (option B, #4932),
  not tiles. Ruled out without a bench: a `Graphics` re-triangulates
  every filled path with Earcut each render
  (`renderNodes/FillPath.js:91` in Phaser 4.2), so caching it saves
  nothing per frame, and it has no clip, even-odd fill or gradient,
  which env2's components paint with.
- **Keep more or fewer baked tiles.** The proof of concept kept 160
  tiles beyond those in view, then 48. A count let the textures' peak
  depend on the zoom the kept tiles were baked at: a tile baked at 2
  holds 4× one at 1, so Frozen Crossing's peaked between 6.6 and 10.7
  screens with no change to the map (#5037). `KEPT_BYTES`, three
  screens of a 1280 × 720 view, caps the bytes instead, the least
  recently seen dropped first, and before the frame's bake, so tiles
  left behind never add to a new view's peak. A camera that turns back
  over ground it just left still finds it baked; less would bake that
  ground again on every turn. Those kept also fit `TEXTURE_BUDGET`, ten
  screens of the current view with the tiles in view, which are never
  dropped (#5037).
- **Split a bake into a paint step and an upload step, and start a step
  only if its recent cost fits the frame's budget** (#4932), to get the
  worst load frame (47-51 ms on frozen-crossing) under a 50 ms gate. It
  measured 43 ms worst and made the first view 50-75 % slower, so it
  was rejected. The worst frame is the budget plus one step that spikes
  on SwiftShader. A tile's upload (`texImage2D`) took 8 ms at the
  median and up to 28 ms, whatever its size, and the same compose step
  took 8 ms in one run and 36 ms in the next. That is noise, not one
  step to split, so load frames are gated at the 95th percentile (50 ms)
  and the worst frame only as a backstop against a real stall (100 ms,
  twice the worst seen).
- **Low-poly 3D with an orthographic camera** (§10). It is kept for
  later, and evaluated only if this hybrid pipeline reaches a visual
  ceiling. Gameplay would still run on the deterministic 2D map model,
  as it does now.

## Consequences

- ADR-0010's "geometry only, no texture pipeline" stays true of
  characters and effects. Map art drawn by env2 is authored vector paths
  baked into tiles.
- ADR-0054's "static map art stays live" no longer covers env2's tiles.
  They answer to its benchmark instead (#4932): every map of the render
  bench, gated by `MAP_CEILINGS` and the p95 ratios (#5205). A map pays
  in texture memory (up to 10 screens: Frozen Crossing's Close view alone
  is 9.26, Q314) for its cheaper frames, and
  composes and bakes over several frames as it loads. On SwiftShader
  compose takes 0.2-0.3 s and the first full view 24-42 s. Both are
  reported, not gated (#4933).
- Superseded by #5205: the bench judged env2 against a bracketed legacy run (#5022) until every
  map, the bench's two included, was drawn by env2 (#5205). It now measures
  each map once, and a hitch is gated by absolute p95 ratios to the
  calibration and the flat baseline (`BENCH_MAX_P95_RATIO`,
  `BENCH_MAX_FOLLOW_P95_RATIO`), as the p50 is.
- ADR-0060's decor kinds that env2 draws (`fern`, `roots`, `moss-patch`
  and `reed`, since #4933 `crates`, `tree` and `puddle`, and since #5037
  `snowdrift`, `rock` and `rubble-heap`, and since #5051 `cairn`,
  `moss-run` and `creeping-vines`, and since #5064 `cinders`,
  `floor-crack` and `fallen-masonry`) are components, placed through
  `within()`. The legacy renderer draws the
  rest, as before. Its rule that only the renderer
  reads decor holds for both.
- `compose.ts` places components and decides nothing about how they
  look. Material work (#4927), transitions (#4928) and scattering rules
  (#4929) add components and composition rules, not renderers.
- 2026-12-14: Legacy map renderer removed (#5206). env2 is the only map
  renderer; `LEGACY_FIELDS` are still painted by their own painters until
  a later card moves them. `?renderer=` and the map-shot tool's
  `--renderer` and `--compare` went with it; the legacy decor the arena
  scene draws (`drawnBy: "legacy"`) stays, a prop path, not a renderer.
