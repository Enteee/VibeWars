# Map Rendering 2.0, Phase 8.7: Shiverpeak Pass in play, the verdict (#5094)

The second `snow` map on env2, after Frozen Crossing (#5037, #5052), and
the first env2 map with a tunnel under bare ground, a switched rope
bridge and four layers. The developer's half switches the map to env2,
gives a tunnel's cover an env2 underlay and adds the tests; this is the
asset-designer's half: the snow row checked under this map's fights, the
wall's foot on ice, the shots, Frozen Crossing shot again on the shared
row, and the rubric read against Frozen Crossing's verdict
([../frozen-crossing/verdict.md](../frozen-crossing/verdict.md)).

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground: here tick 400 itself, at 2803,1977
over the cave east of the ice wall, two shots in the air and two
telegraphs down.

```sh
company heavy node scripts/assets/map-shot.mjs shiverpeak-pass <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs shiverpeak-pass <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs shiverpeak-pass <dir> --compare --at <x>,<y> --zoom close
```

The fight at the ice wall, at each zoom:

| Zoom          | The fight                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `close`       | [shiverpeak-pass-combat-compare-close.webp](shiverpeak-pass-combat-compare-close.webp)           |
| `near`        | [shiverpeak-pass-combat-compare-near.webp](shiverpeak-pass-combat-compare-near.webp)             |
| `wide`        | [shiverpeak-pass-combat-compare-wide.webp](shiverpeak-pass-combat-compare-wide.webp)             |
| `near`, still | [shiverpeak-pass-combat-compare-near-still.webp](shiverpeak-pass-combat-compare-near-still.webp) |

The zones, the cave, the bridge, the ledges and peaks and the ways up:

| What                                   | Where (`--at`) | Shot                                                                                                                 |
| -------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------- |
| the deep-drift mire                    | 1295,2695      | [shiverpeak-pass-zone-mire-compare-close.webp](shiverpeak-pass-zone-mire-compare-close.webp)                         |
| the rockfall                           | 3790,2760      | [shiverpeak-pass-zone-rockfall-compare-close.webp](shiverpeak-pass-zone-rockfall-compare-close.webp)                 |
| the rope bridge, up                    | 2625,1260      | [shiverpeak-pass-bridge-compare-close.webp](shiverpeak-pass-bridge-compare-close.webp)                               |
| the west lever on its ledge            | 2070,1290      | [shiverpeak-pass-lever-west-compare-close.webp](shiverpeak-pass-lever-west-compare-close.webp)                       |
| the west peak                          | 1370,890       | [shiverpeak-pass-peak-west-compare-close.webp](shiverpeak-pass-peak-west-compare-close.webp)                         |
| over the cave, at the ice wall         | 2615,1995      | [shiverpeak-pass-cave-compare-close.webp](shiverpeak-pass-cave-compare-close.webp)                                   |
| the west cave mouth and its ramp       | 1735,1995      | [shiverpeak-pass-cave-mouth-west-compare-close.webp](shiverpeak-pass-cave-mouth-west-compare-close.webp)             |
| the ice wall                           | 2550,2115      | [shiverpeak-pass-ice-wall-compare-close.webp](shiverpeak-pass-ice-wall-compare-close.webp)                           |
| the east drift under the ledge         | 4118,1665      | [shiverpeak-pass-drift-compare-close.webp](shiverpeak-pass-drift-compare-close.webp)                                 |
| the west ledge's stair                 | 1240,1585      | [shiverpeak-pass-ledge-stair-west-compare-close.webp](shiverpeak-pass-ledge-stair-west-compare-close.webp)           |
| the west bridgehead's stair            | 2305,1355      | [shiverpeak-pass-bridgehead-stair-west-compare-close.webp](shiverpeak-pass-bridgehead-stair-west-compare-close.webp) |
| the west ledge, the peak's stair above | 1480,1110      | [shiverpeak-pass-ledge-west-compare-close.webp](shiverpeak-pass-ledge-west-compare-close.webp)                       |

The bridge down is not in a shot: `map-shot` throws no lever. It is on
the playthrough checklist, as the cut-away was for every map with a
tunnel.

## The snow row, checked

Shiverpeak Pass resolves everything through the `snow` row of
`materials/biomes.ts`, shared with Frozen Crossing: ground `river-ice`,
walls `frost-granite`, ledges and peaks `packed-snow`, stairs and ramps
`frosted-deck-stone`, the bridge `frost-plank`. The question of the card
was whether the row, tuned on Frozen Crossing's river between two banks,
holds on a map that is ice from wall to wall with the fights on it, under
snow weather at 0.55 and thirteen torches and braziers. It does, without
an edit to the library:

- **The floor is calmer and darker than legacy's.** Legacy's pass floor
  is a pale snow with hard wind ridges; env2's is the floe sheet of
  #5052, mid grey leaning to ice blue, with the soft drift patches where
  the banks and ledges shed snow. The mean under the fight in
  `combat-compare-near` is luminance 43 on legacy and 32 on env2, and
  the spread across the sheet is the hairline cracks and the patches,
  not plate against plate. Friend blue and foe red are the strongest
  contrast in every combat shot; the snowfall's specks are the next, as
  on legacy.
- **The hazards stay the loudest ground.** Both zones are legacy-painted
  and sit on the ice unchanged: the deep-drift mire's pale slush
  (luminance 53 against 32 around it) and the rockfall's brown scree
  (26 against 32, and the only warm patch on the map) read over the
  floes in `zone-mire-compare-close` and `zone-rockfall-compare-close`
  as they did over legacy's snow. Nothing was done to the zones.
- **The ledges and peaks stand above the floor.** A `packed-snow` deck
  on env2 is a pale, flat top (luminance 41 against the ice's 32) with
  a lit edge and a dark frost-granite face falling to the ice, in
  `ledge-west-compare-close` and `peak-west-compare-close`; legacy drew
  them as the same ashlar as its walls, so the top read as more wall.
  The eight transitions keep their legacy art and sit on the env2
  decks: `ledge-stair-west-compare-close`,
  `bridgehead-stair-west-compare-close`, `cave-mouth-west-compare-close`.
- **The snow weather does not wash the floor out.** The still shot
  (`combat-compare-near-still`) is the same frame without the fall's
  motion, and the floor under it reads the same; the specks are small
  and sparse against a mid-grey sheet, where on legacy's pale snow they
  were nearly lost.
- **The cave is under the ice, not through it.** The developer's tunnel
  cover underlay (#5094) bakes the ground plane again under the cover,
  so in `cave-compare-close` the floes run over the cave unbroken, and
  the ice wall stands on them. A pit's near lip, the strip south of
  each cave mouth, is env2's ground the same way: the first shot of
  `cave-mouth-west-compare-close` had a flat pale square there, the
  legacy snow, and the shot here is after the fix.

## The wall's foot on ice

Shiverpeak Pass has nineteen `frost-granite` walls where Frozen Crossing
has five, most of them standing in the open pass, so the wall's foot on
ice is this map's edge. The card left two options to the asset-designer:
a `river-ice`/`wall-foot` transition row (snow drifted at the wall's
foot) if the shots show a hard cut, or nothing.

The shots show no hard cut: the wall's cast shadow and contact shade
cover the foot, and the floor's own drift patches lie against the walls
as they do everywhere (`zone-rockfall-compare-close`). **No row.** The
comment in `materials/transitions.ts` still holds: a wall's foot needs
no band.

What the shots did show was jungle growth. `components/structures.ts`
drew a fern at every long seen foot and a vine over every wide top,
whatever the stone, so nineteen granite walls stood on the ice in a ring
of ferns, with ivy on top
([shiverpeak-pass-wall-foot-before-after.webp](shiverpeak-pass-wall-foot-before-after.webp),
before left, after right). The face already kept its moss to a stone
whose wear takes it (#5064, basalt); the foot and the top now follow the
same rule, so frost-granite, basalt, sandstone and slate walls stand
bare and the mossy stones draw as before. `component.test.ts` holds it:
a long jungle wall grows a fern and a vine, the same wall in
frost-granite grows neither. This also takes the ferns off Frozen
Crossing's five walls and Ember Pits' basalt, where nobody had yet
looked for them.

## Frozen Crossing, shot again

The row is shared, so Frozen Crossing was shot again on this branch,
the same four shots as its verdict, and the images there are replaced:
the drift, the rock, the rubble heap and the fight at tick 600. The
river, the banks, the three props and the fight are as in #5052; the
only change is the growth gone from the feet of its five walls.

## The rubric

Read against Frozen Crossing's verdict: **better**, **same** or **worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                             |
| --- | -------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | same    | `combat-compare-close`: the floe sheet of #5052, cracks and drift patches, over the whole pass                       |
| 2   | Walls have thickness and depth?              | better  | `zone-rockfall-compare-close`, `drift-compare-close`: fieldstone faces graded to the foot, a lit lip, a cast shadow  |
| 3   | Edges and transitions more natural?          | same    | `ledge-stair-west-compare-close`: snow drifts off the ledge's foot onto the ice (`river-ice`/`deck-foot`)            |
| 4   | A coherent location?                         | better  | `combat-compare-wide`: one grey-blue pass between granite, the cave under it, no green on it                         |
| 5   | Decorative components more convincing?       | same    | The env2 props are Frozen Crossing's (rock, snowdrift, rubble-heap) and the shared cairn, dead tree and grave slab   |
| 6   | A stronger identity?                         | same    | `bridge-compare-close`, `peak-west-compare-close`: the chasm, the bridge and the peaks are the map's, legacy's shape |
| 7   | Art style consistent?                        | same    | Same ink weight, tilt and light as Frozen Crossing                                                                   |

### Gameplay readability

| #   | Question                                  | Verdict | Evidence                                                                                                       |
| --- | ----------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?        | better  | `combat-compare-near`: team colour over a mid-grey sheet, luminance 32 against legacy's 43                     |
| 2   | Projectiles and telegraphs visible?       | same    | `combat-compare-close`: the shot and the two telegraphs read on the floes as on the snow                       |
| 3   | Objectives easy to recognise?             | same    | Annihilation: no objective art; the levers and the ice wall are the legacy renderer's, unchanged               |
| 4   | Readable at normal gameplay zoom?         | better  | `combat-compare-near`: no wind ridges under the fight                                                          |
| 5   | Elevation changes understandable?         | better  | `ledge-west-compare-close`, `bridgehead-stair-west-compare-close`: pale tops, dark faces, stairs between them  |
| 6   | Decoration avoids confusing the geometry? | better  | No fern ring around a wall; the walls' footprints are their shadows                                            |
| 7   | Hazard zones read over the ice?           | same    | `zone-mire-compare-close`, `zone-rockfall-compare-close`: the mire pale, the scree brown, both louder than ice |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                       |
| --- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------ |
| 1   | Deterministic?                                 | same    | The same seeds; the shots are the same frame                                   |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                              |
| 3   | Static rendering efficient?                    | same    | Baked once per tile; the tunnel cover's tiles are trimmed to the cover's strip |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for shiverpeak-pass in CI's render bench (developer's half)    |
| 5   | Memory acceptable?                             | same    | The same ceilings; the row in `docs/development/benchmarks.md`                 |
| 6   | Works with the existing map format?            | same    | Reads the map as it is                                                         |
| 7   | New components and materials without the core? | same    | No new material, no new row, one rule on an existing component                 |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                    |
| --- | ----------------------------------- | ------- | ----------------------------------------------------------- |
| 1   | Components authored independently?  | same    | `component.test.ts` builds the wall over a seed, no map     |
| 2   | Materials reused?                   | better  | The whole map from Frozen Crossing's row, nothing added     |
| 3   | A new biome without a new renderer? | same    | The second map of the snow biome, no renderer change        |
| 4   | Map designers control composition?  | same    | Through the existing fields only                            |
| 5   | Responsibilities separated?         | same    | The growth rule reads the material's wear, as the face does |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 ground
- [ ] the two zones, the ground telegraphs and the ice wall line up with the env2 floor
- [ ] the rope bridge, up and down: both levers rebuild it without a hitch, and both states draw right over the chasm
- [ ] the cave: the cut-away under a player inside, the env2 cover fading with it, and nothing of L0 showing except through the two mouths
- [ ] the four drop-offs and the eight transitions at the right depth against the env2 decks
- [ ] torches and braziers light the ice warmly without blowing it out
- [ ] characters over the map at every elevation (ADR-0061)
- [ ] reduced motion: nothing moves beyond env2's budgeted atmosphere; the snowfall as legacy handles it
- [ ] `ENV2_CEILINGS` pass for this map and still for frozen-crossing in CI

## Known gaps

- Under each cave mouth's ramp, the pit shows a flat pale square where
  legacy showed the dark pit: the L0 floor seen through the mouth
  (`cave-mouth-west-compare-close`). Raised with the developer; it is
  the pit's floor, not the ice's, and a hundred units wide.
- The eleven legacy decor kinds (bones, unlit brackets, ash drift,
  broken swords, rune circles, torn banners, reliefs, plaques, wall
  cracks, bone scatter, a skull) are mixed art beside the env2 props, as
  on Frozen Crossing.
- A wall's top is the shared `rockTop` olive-grey on every biome; on the
  ice it is the warmest grey in frame. Not wrong, but a snow top would
  sit better. Not this card.
- The packed-snow ledges and peaks are plain: calm by #5037's rule, and
  the plainest ground on the map at `close`.

No **worse** anywhere. The gate is the operator's: is the improvement
obvious in play, and does the pass stay calm under a fight?
