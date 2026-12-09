# Map Rendering 2.0, Phase 7: Jungle Ruins in play, the verdict (#4933)

The first production map on env2. Developer's half (PR #5026) draws
Jungle Ruins through env2 in live play; this is the asset-designer's
half: the art pass that makes the map one art rather than env2 ground
under legacy props, the shots, and the §13 rubric read against the
PoC's verdict ([poc/verdict.md](../poc/verdict.md)).

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight at tick 592, where a shot is in the air and a telegraph is on
the ground.

| Zoom    | The fight                                                                        |
| ------- | -------------------------------------------------------------------------------- |
| `close` | [jungle-ruins-combat-compare-close.webp](jungle-ruins-combat-compare-close.webp) |
| `near`  | [jungle-ruins-combat-compare-near.webp](jungle-ruins-combat-compare-near.webp)   |
| `wide`  | [jungle-ruins-combat-compare-wide.webp](jungle-ruins-combat-compare-wide.webp)   |

The props this pass added, each at `close` where the map places one:

| Prop   | Where (`--at`) | Shot                                                                             |
| ------ | -------------- | -------------------------------------------------------------------------------- |
| crates | 1298,757       | [jungle-ruins-crates-compare-close.webp](jungle-ruins-crates-compare-close.webp) |
| tree   | 2711,2569      | [jungle-ruins-tree-compare-close.webp](jungle-ruins-tree-compare-close.webp)     |
| puddle | 2986,776       | [jungle-ruins-puddle-compare-close.webp](jungle-ruins-puddle-compare-close.webp) |

## The art pass

`components/props.ts` draws Jungle Ruins' three commonest made things
after the plants as env2 components, so `ENV2_DECOR` now holds `fern`,
`roots`, `moss-patch`, `reed`, `crates`, `tree` and `puddle`:

- **crates** (16 on the map): a box with its lid the lightest plane, two
  faces toward the camera lit or shaded by which way they look, planks,
  the sun's throw and a contact shadow, ink round the silhouette. The
  map's variants give one, a pair, a stack of four, or one beside a
  barrel. The footprint turns a little by seed, never so far that a lid
  loses its north-west lip.
- **tree** (6): a bole with three root strokes, a crown lifted up the
  screen by the trunk's height, four inked lobes over a dark base, the
  lobes toward the sun in the plant tone and the rest in the dark one,
  a lit cap, leaf ticks at the fine level, the crown's throw on the
  ground moved by the sun. A pine variant rises in three tiers. The
  crown sways slow and little as a moving look (#4931).
- **puddle** (3): a ring of wet earth, the still water dark with a paler
  sky toward the light and two glints. Flat, so no shadow.

Each follows `visual-style.md` §3 and is drawn into the floor plane,
under the figures (ADR-0061): a crown never hides a fight.

**Standing things are clear ground for the scatter.** `placement.ts`
now keeps scattered roots and moss off a crate's footprint and two trunk
radii round a tree, as it already did off walls and stairs, so the roots
the jungle gathers round a tree are a ring and not a second crown. Before this the jungle's
ground roots, which gather round trees by rule, were drawn over the
crates beside `tree-4` and over its own foot, and the tree read as a
tangle with a pale cap. `placement.test.ts` asserts it for every crate
and tree on the map.

The remaining decor keeps the legacy art: bone scatter, skulls, grave
slabs, broken urns and swords, chain piles, cobwebs, torch brackets,
vines, moss runs, ash drift, iron grating, the hanging chain, the
springs and the Storm Beacon, plus everything with gameplay (switches,
shrines, spawns).

## The rubric

Read against legacy in the same shot. **better**, **same** or **worse**;
the PoC's row is repeated where nothing changed since, so this table
stands on its own.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                         |
| --- | -------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Floors look like materials, not flat colour? | better  | `combat-compare-close`: laid slabs, each lit north-west, cracked and chipped; the jungle floor is patched earth with cover, not a grain.         |
| 2   | Walls have thickness and depth?              | better  | `crates-compare-close`, the wall across the bottom: coursed stone with a lit top course, where legacy has a grid of tiles.                       |
| 3   | Edges and transitions more natural?          | better  | `tree-compare-close`: the jungle floor meets the rubble bank at a dark lip with stones spilling over it, not a line.                             |
| 4   | A coherent location?                         | better  | `combat-compare-wide`: one stone for decks, stairs and walls, the jungle's cover round it, the crates and trees in the same ink.                 |
| 5   | Decorative components more convincing?       | better  | `crates-compare-close`: boxes with lids, faces and a throw, where legacy has flat brown squares. `puddle`: wet earth and water, not a grey slab. |
| 6   | A stronger identity?                         | better  | `combat-compare-wide`: a ruined temple in a jungle; legacy reads as grey platforms on green.                                                     |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light direction as the legacy props still drawn beside the new ones; the crown's tones are the plants'.                |

### Gameplay readability

| #   | Question                                  | Verdict | Evidence                                                                                                                         |
| --- | ----------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?        | same    | `combat-compare-near`: all six figures, their rings and bars read as on the left; the slabs stay low in contrast under them.     |
| 2   | Projectiles and telegraphs visible?       | same    | `combat-compare-close`: the shot in the air and the telegraph's glow draw over the slabs as before.                              |
| 3   | Objectives easy to recognise?             | same    | `combat-compare-wide`: the Storm Beacon is the legacy art, unchanged (#4985's squash applies to both sides).                     |
| 4   | Readable at normal gameplay zoom?         | same    | `combat-compare-near`: decks, stairs and edges read at the zoom every match starts at.                                           |
| 5   | Elevation changes understandable?         | better  | `combat-compare-near`: each deck is a step brighter under a lit lip, the stairs have treads and cheeks, where legacy has a band. |
| 6   | Decoration avoids confusing the geometry? | same    | No prop reads as a wall; cover keeps off the fight's floors and the stairs, and now off the crates and trunks too.               |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                                                                                    |
| --- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | `map-interpretation.test.ts` interprets twice and compares; every prop's draws are seeded by its id, a crown's by its look.                 |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; no file in game-core, game-maps or the server changed in either PR.                                           |
| 3   | Static rendering efficient?                    | same    | Baked once per 256-unit tile and scale (#4932): jungle-ruins' still p95 went 1.85 → 1.27 against legacy, compose 347 ms spread over frames. |
| 4   | Dynamic rendering bounded?                     | same    | Load frames 21 ms at p95 and 32 ms at worst against `ENV2_CEILINGS` 50 / 100; crowns sway within `MAX_SWAY_RAD` as the ferns do.            |
| 5   | Memory acceptable?                             | same    | Peak 4.30 screens of texture against the 8.5 ceiling, 48 tiles kept; freed on leaving the map (#4932's `textureBytes → 0`).                 |
| 6   | Works with the existing map format?            | better  | Reads the map as it is; variants, scale and rotation come from the fields legacy used.                                                      |
| 7   | New components and materials without the core? | better  | The three props are functions in `props.ts` and three rows in `ENV2_DECOR`; no change to the layer, compose or the tiles.                   |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                              |
| --- | ----------------------------------- | ------- | ----------------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | better  | `props.test.ts` builds each prop over a display list with no Phaser and checks its planes and shadow. |
| 2   | Materials reused?                   | better  | The crates and the trunk share `log-timber`; the crown shares the plants' tones.                      |
| 3   | A new biome without a new renderer? | same    | Biomes are combinations since #4927; only the jungle is in play, so still not proven on a map.        |
| 4   | Map designers control composition?  | same    | Through the existing fields only (Option A); no new control.                                          |
| 5   | Responsibilities separated?         | better  | Interpretation, components, placement rules, composition and the tiled layer are separate modules.    |

## The playthrough checklist (QA)

The card asks that each of these is checked in a full match on the map,
once more with `prefers-reduced-motion`. The shots cover the first
three only in part; the rest is the playthrough's. Result recorded from
qa-tester@2's QA pass on #5026 (@d9ab682 with #5027 @78d9376): two live
hosted matches on the built client, normal and `prefers-reduced-motion`,
no page errors. Item 8 is perf-sec-qa's re-review of the same heads.

- [x] minimap, fog of war and line-of-sight shading over env2 ground
- [x] objective art, effect zones and ground telegraphs line up with env2 floors (#4931)
- [x] decor with gameplay (switches, shrines, gates) still drawn and working
- [x] characters over the map at every elevation (ADR-0061)
- [x] legacy ripples, zones and atmosphere line up with env2 water and ground
- [x] leaving the match, or moving to a legacy map, frees env2's textures
      (not checked live; covered by #4932's `textureBytes → 0` test)
- [x] reduced motion: no crown or fern sways, nothing else changes
- [x] `ENV2_CEILINGS` pass for this map in CI (shard 3 at d9ab682: legacy/env2/legacy
      2.02/1.25/2.18 ms, follow 6.86/5.97/6.82 ms, spread 8 %/1 %, 95 tiles)

## Known gaps

- The tunnel's roof and its fade are still the legacy renderer's.
- The decor listed above as legacy's is mixed art beside the new props;
  the bone scatter and urns are the most visible of it and are the next
  pass (#4934's scope decides whether per map or per kind).
- A pine tree has no sway tiers of its own; it sways as one.

No **worse** in gameplay readability. The gate is the operator's: is the
improvement obvious in play?
