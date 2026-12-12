# Map Rendering 2.0, Phase 8.14: Sandstone Steps in play, the verdict (#5140)

The second **desert** map on env2, after Elonian Plateau
([../elonian-plateau/verdict.md](../elonian-plateau/verdict.md)), and
the first env2 map with roofs, a ladder and a forge plume in the
desert. The developer's half switches the map to env2 in play, keeps
the scatter off its stairs, ladder, ramp and pit mouths, and holds the
bench; this is the asset-designer's half: the roofs on a sandstone
town, the two street transitions, the decor on the sand, the shots and
the rubric read against Elonian Plateau's verdict. No new material and
no new component: the `desert` row of `materials/biomes.ts` draws it,
with one look of that row changed and two transition rows added.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground; on this map it happens at 1351,1257,
on the plaza at the head of the grand steps.

```sh
company heavy node scripts/assets/map-shot.mjs sandstone-steps <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs sandstone-steps <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs sandstone-steps <dir> --compare --at <x>,<y> --zoom close
```

| Zoom          | The fight                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `close`       | [sandstone-steps-combat-compare-close.webp](sandstone-steps-combat-compare-close.webp)           |
| `near`        | [sandstone-steps-combat-compare-near.webp](sandstone-steps-combat-compare-near.webp)             |
| `wide`        | [sandstone-steps-combat-compare-wide.webp](sandstone-steps-combat-compare-wide.webp)             |
| `near`, still | [sandstone-steps-combat-compare-near-still.webp](sandstone-steps-combat-compare-near-still.webp) |

The terraces, the roofs, the ways up and the ways down:

| What                                           | Where (`--at`) | Shot                                                                                                     |
| ---------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------- |
| the grand steps, street to plaza               | 1280,1300      | [sandstone-steps-grand-steps-compare-close.webp](sandstone-steps-grand-steps-compare-close.webp)         |
| the west terrace's stairs and the west pit     | 630,1280       | [sandstone-steps-stair-west-compare-close.webp](sandstone-steps-stair-west-compare-close.webp)           |
| the west rooftops, their stair up              | 880,845        | [sandstone-steps-roof-stair-west-compare-close.webp](sandstone-steps-roof-stair-west-compare-close.webp) |
| the ladder to the bridge, the north pit under  | 1300,745       | [sandstone-steps-roof-ladder-compare-close.webp](sandstone-steps-roof-ladder-compare-close.webp)         |
| the plank bridge                               | 1320,645       | [sandstone-steps-plank-bridge-compare-close.webp](sandstone-steps-plank-bridge-compare-close.webp)       |
| the granary roof and its stair                 | 1940,700       | [sandstone-steps-granary-roof-compare-close.webp](sandstone-steps-granary-roof-compare-close.webp)       |
| the well shaft and the well-foot               | 1225,960       | [sandstone-steps-well-shaft-compare-close.webp](sandstone-steps-well-shaft-compare-close.webp)           |
| the west pit mouth, rubble and a rock on sand  | 800,1445       | [sandstone-steps-pit-west-compare-close.webp](sandstone-steps-pit-west-compare-close.webp)               |
| the east pit mouth in the street               | 1800,1320      | [sandstone-steps-pit-east-compare-close.webp](sandstone-steps-pit-east-compare-close.webp)               |
| the cobbled street under the terraces          | 1600,1300      | [sandstone-steps-cobble-street-compare-close.webp](sandstone-steps-cobble-street-compare-close.webp)     |
| the dirt alley's west end, sand against earth  | 1000,1750      | [sandstone-steps-dirt-edge-west-compare-close.webp](sandstone-steps-dirt-edge-west-compare-close.webp)   |
| the dirt alley, the mud-brick wall, the forge  | 1490,1775      | [sandstone-steps-dirt-alley-compare-close.webp](sandstone-steps-dirt-alley-compare-close.webp)           |
| the south-west corner: rubble heap, rock, seep | 1000,1630      | [sandstone-steps-south-decor-compare-close.webp](sandstone-steps-south-decor-compare-close.webp)         |
| the east wall's lane and its chain piles       | 2370,1000      | [sandstone-steps-east-chains-compare-close.webp](sandstone-steps-east-chains-compare-close.webp)         |

## Roofs on a sandstone town

The `desert` row roofed its rooftops in `roof-slate`, as every row does
(#5095). On a sandstone town the first shots said no: slate is a
wet-country roof, navy with moss in its courses, and over pale ashlar
walls under a desert sun the two roofs read as another map's buildings
set down here. The fix is the one the card allowed, a `deck.rooftop`
entry in the desert row, never a per-map one: the desert's roofs are
`sandstone-deck`, the flat stone of its terraces and stairs. The
gatehouse roof stays slate on every biome, and `materials.test.ts`
holds both.

`granary-roof-compare-close` and `roof-stair-west-compare-close` show
the result: a flat pale roof of the town's own stone, a shaded parapet
course at its edge, the roof stair cut into it as the terrace stairs
are cut into the terraces, and the roof's sun shadow on the terrace
below. Legacy drew a dark hatched slab with a grey rim and no shadow.
Flat sandstone roofs are what a sun-baked town has, and they are one
world with Elonian Plateau's mesa tops, which are the same material.

`plank-bridge-compare-close` and `roof-ladder-compare-close`: the
bridge is `oak-plank` at its deck depth, warm boards with a lit edge
and its shadow on the terrace, as Shiverpeak's bridge; the ladder is
the first env2 ladder in the desert, a thin oak ladder from the terrace
to the bridge, lit on its rungs. Both read as ways up at `close`, and
neither casts through the other.

## The streets: two transition rows

The map has three pavings. The plaza's flagstones are the walls'
`sandstone-ashlar`, whose row against the sand exists from Elonian
Plateau. The two new rows in `materials/transitions.ts` are the dirt
alley and the cobbled street against the sand:

| Soft          | Hard           | Band                                                                                                                           |
| ------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `desert-sand` | `desert-earth` | `drift`, 36 units, of `desert-sand`, no details: the sand lies over the trodden earth in low heaps of its own                  |
| `desert-sand` | `cobblestone`  | `broken-slab`, 24 units, pebbles 1.5, no tufts: the setts come loose at the edge and lie half buried in the sand, grit between |

**The dirt track is a drift, not a ragged edge.** Dirt and sand are
one ground at two wearings, and a torn line between them would say two
materials where a player should see one floor. `dirt-edge-west-compare-close`
and `zone-mire`'s shot (below) show it: legacy's alley ends in a hard
line on the sand; env2's earth fades under heaps of sand with a darker
lee, and the eye finds no edge to stop on. Nothing lies in the drift
that the wind would not bury, so the row has no details.

**The cobbles break out.** `cobble-street-compare-close`: the street's
setts come loose into the sand in a band narrower than the plaza's
flagstones (24 against 32), with grit between them and no tufts in a
dry town. Where the street meets the terrace's foot the band lies in
the terrace's shadow, as the mesa drifts did on Elonian Plateau.

`composition/transitions.test.ts` holds that every band of both hards
on this map is laid against the sand on the ground layer; the
transitions snapshot carries the map's rows.

## Zone readability

The two hazards are legacy-painted zones and must stay the loudest
ground. Both lie on the south alley, so they sit on the earth, the
sand and the drift between the two.

| Zone         | Kind       | Where (`--at`) | Close                                                                                                |
| ------------ | ---------- | -------------- | ---------------------------------------------------------------------------------------------------- |
| cistern-seep | `mire`     | 902,1760       | [sandstone-steps-zone-mire-compare-close.webp](sandstone-steps-zone-mire-compare-close.webp)         |
| forge-ash    | `scorched` | 1753,1771      | [sandstone-steps-zone-scorched-compare-close.webp](sandstone-steps-zone-scorched-compare-close.webp) |

**Both hold.** `zone-mire-compare-close`: the seep is a sheet of olive
slime with pale rings, the only green on the floor, and it is the same
over env2's warm sand and drifted earth as over legacy's grey gravel;
env2's ground under it is a step quieter, so the mire is louder on env2
than today. `zone-scorched-compare-close` and `dirt-alley-compare-close`:
the forge-ash's dark crust with its lava seams and sparks is the only
hot orange on the map, on either half; env2's earth under it is a
mid-brown with no orange in it, and the drifted sand beside it is
paler than the crust, not warmer. Neither zone was tuned.

## The decor on the sand

The card's count is 45 decor, of which env2 draws the rock, the floor
cracks, the fallen masonry and the wall crack; the rest are legacy
drawings. `south-decor-compare-close` and `pit-west-compare-close`
show the ones a player meets first: the rubble heaps and the rock sit
on env2's sand with their own soft shadow and nothing under them but
grain, where legacy set them in pebble clutter of their own size. The
bone scatters and skulls are the same pale drawings on both halves.
`east-chains-compare-close`: the chain piles along the east wall are
small dark drawings and read as such on the sand; the east wall itself
is the first long run of `sandstone-ashlar` in sun on an env2 map,
large pale warm blocks with a shaded course line, where legacy's wall
was the same grey slab as every other map's.

## The pits and the well

`#5137` (env2 pit rims and dark steps) is in progress and not merged,
so the three pit mouths keep legacy's art: the dark mouth, the pale
chevron steps and the ramp. `pit-west-compare-close`,
`pit-east-compare-close` and `roof-ladder-compare-close` show them
unchanged on env2's ground, with the ground's covers env2's own
(#5094). `well-shaft-compare-close`: the well is a pit in the plaza,
and the well-foot's shallow water lies at the bottom of the shaft in
the shaft's own shade, under the mouth, never over the plaza's rim;
it is dark and still at `close`, and reads as a floor rather than as
water. That is on QA's list, in play, with the well torch lit.

## The rubric

Read against Elonian Plateau's verdict, the first desert map, and
Scarred Earth's, the last map verdict.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                                                                                                                                                  |
| --- | -------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | better  | `well-shaft-compare-close`, `cobble-street-compare-close`: the plaza is coursed ashlar with worn edges, the street is rounded setts in sun and in shade, the alley is trodden earth with the sand drifted over it; legacy drew one hatched slab pattern for the plaza and an embossed grid for the street |
| 2   | Walls have thickness and depth?              | better  | `grand-steps-compare-close`, `stair-west-compare-close`: every terrace has a coursed face in shade under a lipped top and a shadow on the street; legacy's terrace edge was a flat brown band                                                                                                             |
| 3   | Edges and transitions more natural?          | better  | `dirt-edge-west-compare-close`: the sand drifts over the earth where legacy cut a line; `cobble-street-compare-close`: loose setts in the sand where legacy's grid stopped dead                                                                                                                           |
| 4   | A coherent location?                         | better  | `combat-compare-wide`, `granary-roof-compare-close`: pale ashlar, flat sandstone roofs, warm oak and a shaded street share one sun; legacy's slate roofs and grey slabs were a northern town on a desert floor                                                                                            |
| 5   | Decorative components more convincing?       | same    | Bones, skulls, chains, banners, torches and the forge are legacy drawings on both halves; only the ground under them changes (`south-decor-compare-close`)                                                                                                                                                |
| 6   | A stronger identity?                         | better  | flat roofs of the town's own stone over a sunken street in their shadow say sandstone town at a glance; on legacy the roofs said slate and the street said flagstones                                                                                                                                     |
| 7   | Art style consistent?                        | same    | the legacy props sit on env2's sand in the house line without a style gap; the pit mouths' chevron steps are the one legacy texture still next to env2's blocks, as on Elonian Plateau's fin stair, until #5137                                                                                           |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                                                                        |
| --- | ----------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-close`, `-near`: the fight is on the plaza at the head of the grand steps, and team colour, bars and skill icons read the same on env2's pale ashlar as on legacy's hatched slabs               |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-near`, `-wide`: the bolt in the air and the two rings on the plaza are as visible on either half; the street below is darker on env2, which leaves the signals more room, not less              |
| 3   | Objectives easy to recognise?       | same    | No objective art on an annihilation map; the switch, the two gates and the mud-brick breakable are legacy, unchanged                                                                                            |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`, `-near-still`: at the fight's zoom env2's plaza is quieter than legacy's crack-strewn slabs, and the shaded street under the terraces frames the lit plaza instead of competing with it  |
| 5   | Elevation changes understandable?   | better  | `grand-steps-compare-close`, `roof-stair-west-compare-close`, `plank-bridge-compare-close`: the three heights are told by faces, lips and cast shadows; legacy's flat bands left the roofs level with the plaza |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                                     |
| --- | ---------------------------------------------- | ------- | -------------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Rows and looks are data; the transitions snapshot is byte-stable across runs                 |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                            |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Elonian Plateau                                                       |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for sandstone-steps in CI's render bench (developer's half, `benchmarks.md`) |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` (developer's half; a small map, 2600 by 1940, 4 layers)              |
| 6   | Works with the existing map format?            | same    | Reads the map as it is                                                                       |
| 7   | New components and materials without the core? | same    | One look in the desert row and two transition rows, nothing else                             |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                                     |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | Components authored independently?  | same    | Nothing new; the rows are two table entries, the roof one key                                                |
| 2   | Materials reused?                   | better  | The desert row's three, plus `oak-plank` and `cobblestone` from other rows; the roof reuses `sandstone-deck` |
| 3   | A new biome without a new renderer? | same    | The second map on the row needed one look changed: the row did what it is for                                |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                                             |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                         |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 sand and the shaded street
- [ ] `mire` and `scorched` read as hazards over the alley at the fight's zoom, in play, with the forge lit
- [ ] the well-foot reads as water at the bottom of the shaft with the well torch lit, and never over the plaza's rim
- [ ] the three tunnels: nothing on layer 0 shows through the floor except through the three mouths; the covers hold from inside
- [ ] the switch and the two gates draw right at either state on env2 ground (`map-shot` has no lever)
- [ ] the mud-brick breakable, whole and broken, on the alley's earth
- [ ] the forge plume and the 11 lights warm the sand and the ashlar without blowing them out
- [ ] characters at every elevation (ADR-0061): street, plaza, roof and bridge, and under the bridge
- [ ] the roofs' sun shadow lands on the terrace and the street, not through the bridge
- [ ] reduced motion: the well-foot follows env2's water rule
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- **The cobbled street is mossy in the shade.** `cobblestone` is the
  one cobble material in the library, written for wet maps, and it
  carries moss in its seams. In sun it is a warm brown
  (`well-shaft-compare-close`, bottom); under the terraces' shadow and
  the map's cool ambient the moss comes forward and the street reads
  grey-green (`grand-steps-compare-close`, `cobble-street-compare-close`).
  The street is still darker and quieter than the plaza, so nothing in
  the fight suffers, but a desert street wants a dry cobble of its own
  in the `desert` row: a later art card, with the desert wall material
  Elonian Plateau's verdict asked for.
- **The terrace and roof faces are small dark courses.** Elonian
  Plateau's gap, unchanged: `sandstone-ashlar` through `stone()`'s
  shading comes out a dark cobble on the faces beside the pale top
  (`granary-roof-compare-close`). Same later card.
- **The pits are legacy.** Mouths, steps and ramp wait for #5137; the
  shots show them unchanged on env2 ground.
- **The well-foot is dark.** At `close` the water at the bottom of the
  shaft is a dark floor in shade; whether it reads as water in play,
  lit by the well torch, is on QA's list.
