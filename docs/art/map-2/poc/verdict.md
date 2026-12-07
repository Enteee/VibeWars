# Map Rendering 2.0, Phase 1: the proof of concept's verdict (#4925)

env2 draws Jungle Ruins (Q300) from the same `MapData` as the legacy
renderer, through the bench build's `?map-shot=…&renderer=env2` hook only.
No map, game-core or simulation file changed. The shots are
[`README.md`](../README.md)'s, legacy left, env2 right, all at the Storm
Beacon's deck (2709, 1370):

| Zoom    | Without the fight                                                | With it (tick 592)                                                             |
| ------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `close` | [jungle-ruins-compare-close.png](jungle-ruins-compare-close.png) | [jungle-ruins-combat-compare-close.png](jungle-ruins-combat-compare-close.png) |
| `near`  | [jungle-ruins-compare-near.png](jungle-ruins-compare-near.png)   | [jungle-ruins-combat-compare-near.png](jungle-ruins-combat-compare-near.png)   |
| `wide`  | [jungle-ruins-compare-wide.png](jungle-ruins-compare-wide.png)   | [jungle-ruins-combat-compare-wide.png](jungle-ruins-combat-compare-wide.png)   |

## What env2 is

- `render/environment/composition/map-interpretation.ts` reads `MapData` into a scene
  description: floors with materials, paving boundaries, walls (footprint,
  lifted top, a face per side, corners, sun shadow), decks with cliff
  edges, stairs with treads and risers, pits, water, props, lights. Pure,
  no DOM, and it throws on a map it cannot read.
- Appearance is inferred from existing fields (Option A): `biome`,
  `paving`, `decor`, `lighting`, a deck's `look`. No schema change.
- `render/vector/` holds the shared geometry (`PathCommand` paths, shape
  groups, clips) and the display list the tiles are painted from.
- `materials.ts`, `surface.ts`, `structure.ts`, `plants.ts`, `water.ts`
  are #4924's elements as authored vector components; `compose.ts` places
  them in planes; `environment-layer.ts` bakes the planes in 256-unit
  tiles at the camera's scale, within a 12 ms a frame budget, at each
  plane's depth in the scene's layer order (ADR-0051, ADR-0052).

## Not read yet

The `MapData` fields env2 leaves to the legacy renderer
(`LEGACY_FIELDS`): `zones`, `overhangs`, `dropOffs`, `gates`, `switches`,
`teleports`, `breakables`, `atmosphere`, the tunnels' covers and `lifts`.
Props other than `fern`, `roots`, `moss-patch` and `reed` keep their
legacy art.

## The rubric

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                        |
| --- | -------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | better  | `compare-close`: laid slabs, each lit north-west, with cracks, chips and moss, where legacy has a grey speckled plane.          |
| 2   | Walls have thickness and depth?              | better  | `compare-close`, the inner deck's south-west and south-east sides: coursed stone faces graded to a mossy foot, under a lit lip. |
| 3   | Edges and transitions more natural?          | better  | `compare-near`: the deck meets its face at a lit lip and an ink line, not a colour step; roots hang down the faces.             |
| 4   | A coherent location?                         | better  | `compare-wide`: one stone material for the ruin's decks, stairs and walls, the jungle floor's cover round it.                   |
| 5   | Decorative components more convincing?       | same    | Only fern, roots, moss and reed are env2's; the rest is legacy art, so the props are mixed.                                     |
| 6   | A stronger identity?                         | better  | `compare-wide`: reads as a ruined temple in a jungle; legacy reads as grey platforms.                                           |
| 7   | Art style consistent?                        | same    | Same top-down tilt, ink weight and light direction as the legacy art left beside it.                                            |

### Gameplay readability

| #   | Question                                  | Verdict | Evidence                                                                                                             |
| --- | ----------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?        | same    | `combat-compare-near`: all six figures, their rings and bars as clear as on the left; slab edges are kept soft (§9). |
| 2   | Projectiles and telegraphs visible?       | same    | `combat-compare-close`: the shot in the air and the telegraph draw over the floor as before.                         |
| 3   | Objectives easy to recognise?             | same    | `combat-compare-near`: the Storm Beacon and its ring are the legacy art, unchanged.                                  |
| 4   | Readable at normal gameplay zoom?         | same    | `compare-near`: decks, stairs and edges read; the slab pattern is busier than legacy's grain but low in contrast.    |
| 5   | Elevation changes understandable?         | better  | `compare-near`: each deck level is a step brighter, with faces and a lit lip, where legacy has a brown band.         |
| 6   | Decoration avoids confusing the geometry? | same    | Ground cover keeps off the fight's floors and the stairs; no prop reads as a wall.                                   |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                                                                  |
| --- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | `map-interpretation.test.ts` interprets twice and compares; every random draw is seeded by element id.                    |
| 2   | Gameplay systems unchanged?                    | same    | No file in game-core, game-maps or the server changed; env2 is reachable only through the bench hook.                     |
| 3   | Static rendering efficient?                    | same    | Baked once per tile and scale, then an image per tile. Not benched yet: bake time is #4932's.                             |
| 4   | Dynamic rendering bounded?                     | same    | 12 ms of baking a frame at most, the rest waits; no animation (#4931).                                                    |
| 5   | Memory acceptable?                             | same    | At most 160 tiles kept, least recently seen dropped: 168 MB at the largest scale, 42 MB at 1x. Not measured; #4932.       |
| 6   | Works with the existing map format?            | better  | Reads Jungle Ruins' `map.json` as it is; the fields it leaves to legacy are listed above.                                 |
| 7   | New components and materials without the core? | better  | A material is a row in `materials.ts`, a component a function in its module that `compose.ts` places; the layer is fixed. |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                      |
| --- | ----------------------------------- | ------- | --------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | better  | Each element is its own function over a display list, testable with no Phaser.                |
| 2   | Materials reused?                   | better  | The ruin's stone is one material for deck tops, faces, walls and stairs.                      |
| 3   | A new biome without a new renderer? | same    | Only the jungle's materials exist; a biome is a new material row and choice, not proven yet.  |
| 4   | Map designers control composition?  | same    | Through the existing fields only (Option A); no new control.                                  |
| 5   | Responsibilities separated?         | better  | Interpretation (pure), components, composition and the tiled layer are four separate modules. |

## Known gaps

- The tunnel's roof and its fade are still the legacy renderer's.
- Whether side faces should take the per-layer tint or the light map is
  not settled; the shots show the tint.
- Bake time and memory are not benched (#4932).
- Side stairs are still ribbed ramps: no treads, no cheeks.
- The inner deck top is not laid in larger, paler slabs, and its north
  and west edges have no lit lip.

No **worse** in gameplay readability. The gate is the operator's: is the
improvement immediately obvious?
