# Map Rendering 2.0, Phase 8.6: Elonian Plateau in play, the verdict (#5093)

The seventh production map on env2, the first **desert** map and, at
5520 by 3360 with four layers, the largest yet (Q324: one of three
parallel map cards). The developer's half switches the map to env2 in
play, checks the scatter, adds the tests and holds the bench; this is
the asset-designer's half: the `desert` row's three materials, which no
map had drawn before, tuned for a floor under a 50 degree sun; the two
transition rows the map needed, at the seep and at the mesas' feet; the
shots; and the rubric read against Moss Vale's verdict
([../moss-vale/verdict.md](../moss-vale/verdict.md)), the last big open
map, and Ember Pits' ([../ember-pits/verdict.md](../ember-pits/verdict.md)),
the last map whose biome row was new.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground.

```sh
company heavy node scripts/assets/map-shot.mjs elonian-plateau <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs elonian-plateau <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs elonian-plateau <dir> --compare --at <x>,<y> --zoom close
```

The fight on the sand, at each zoom:

| Zoom          | The fight                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `close`       | [elonian-plateau-combat-compare-close.webp](elonian-plateau-combat-compare-close.webp)           |
| `near`        | [elonian-plateau-combat-compare-near.webp](elonian-plateau-combat-compare-near.webp)             |
| `wide`        | [elonian-plateau-combat-compare-wide.webp](elonian-plateau-combat-compare-wide.webp)             |
| `near`, still | [elonian-plateau-combat-compare-near-still.webp](elonian-plateau-combat-compare-near-still.webp) |

The structures close, and the ground they stand on:

| What                              | Where (`--at`) | Shot                                                                                                             |
| --------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------- |
| the natural arch                  | 2270,820       | [elonian-plateau-natural-arch-compare-close.webp](elonian-plateau-natural-arch-compare-close.webp)               |
| the west mesa's foot              | 1600,1330      | [elonian-plateau-west-mesa-foot-compare-close.webp](elonian-plateau-west-mesa-foot-compare-close.webp)           |
| the west mesa, `wide`             | 1531,1007      | [elonian-plateau-west-mesa-compare-wide.webp](elonian-plateau-west-mesa-compare-wide.webp)                       |
| the west lift                     | 1860,1360      | [elonian-plateau-west-lift-compare-close.webp](elonian-plateau-west-lift-compare-close.webp)                     |
| the north-east lift               | 3440,1260      | [elonian-plateau-north-east-lift-compare-close.webp](elonian-plateau-north-east-lift-compare-close.webp)         |
| the fin stair                     | 2500,1850      | [elonian-plateau-fin-stair-compare-close.webp](elonian-plateau-fin-stair-compare-close.webp)                     |
| inside the passage                | 2820,1632      | [elonian-plateau-passage-inside-compare-close.webp](elonian-plateau-passage-inside-compare-close.webp)           |
| the passage's south mouth         | 2705,1865      | [elonian-plateau-passage-mouth-south-compare-close.webp](elonian-plateau-passage-mouth-south-compare-close.webp) |
| bones on the sand, west           | 963,2308       | [elonian-plateau-bones-west-compare-close.webp](elonian-plateau-bones-west-compare-close.webp)                   |
| a banner under the arch           | 2218,620       | [elonian-plateau-banner-north-compare-close.webp](elonian-plateau-banner-north-compare-close.webp)               |
| the rune circles by the west lift | 2004,1345      | [elonian-plateau-rune-circle-compare-close.webp](elonian-plateau-rune-circle-compare-close.webp)                 |

TODO-SETTLED

## Zone and water readability

The two hazards are legacy-painted zones over env2's sand, and must
stay the loudest ground; `scorched` on warm sand is the hard case. The
seep is the one water, on env2's water path.

| Zone or water  | Kind       | Where (`--at`) | Close                                                                                | Near or wide                                                                       |
| -------------- | ---------- | -------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| sun-baked-rock | `scorched` | 1201,2329      | [zone-scorched-compare-close.webp](elonian-plateau-zone-scorched-compare-close.webp) | [zone-scorched-compare-near.webp](elonian-plateau-zone-scorched-compare-near.webp) |
| loose-scree    | `rockfall` | 1401,1420      | [zone-rockfall-compare-close.webp](elonian-plateau-zone-rockfall-compare-close.webp) |                                                                                    |
| seep           | water      | 1803,2715      | [seep-compare-close.webp](elonian-plateau-seep-compare-close.webp)                   |                                                                                    |

TODO-ZONES

## The desert row's materials

The `desert` row (`materials/biomes.ts`) resolves every look on this
map to three materials, `desert-sand`, `sandstone-ashlar` and
`sandstone-deck`, written with the library and never drawn on a map
until now. Measured as the material spread test measures (#5037), the
WCAG contrast of a material's lightest body tone over its base:

| Material           | Role                  | Before                                      | After                                                                                                |
| ------------------ | --------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `desert-sand`      | the floor             | 1.34, over the jungle floor's 1.13          | 1.10: patches 0.03 and lit grain 0.04 over the base                                                  |
| `sandstone-deck`   | the mesa tops, stairs | base luminance 0.46, the library's lightest | pulled 0.35 toward the biome's rock: 0.31, under the hall deck's 0.32; lit edges 1.40 under its 1.52 |
| `sandstone-ashlar` | the walls             | 2.23                                        | unchanged: a wall, not a floor; the shots decide (below)                                             |

The two ceilings are tested in `materials.test.ts`: the sand lights no
harder than Jungle Ruins' ground, the deck no harder than the hall deck.

## The seep and the mesas' feet

The map has no pavings, so the only soft-hard pairs are the sand against
the seep and the sand against the six mesas. Two rows in
`materials/transitions.ts`:

| Soft          | Hard        | Band                                                                                                  |
| ------------- | ----------- | ----------------------------------------------------------------------------------------------------- |
| `desert-sand` | `shore`     | `rocky`, 28 units: dry stones at the waterhole (pebbles 2.5) and a few reeds (0.25), the only green   |
| `desert-sand` | `deck-foot` | `drift`, 44 units, of `desert-sand`: heaps of the floor's own sand against the rock, their lee darker |

TODO-ROWS

`composition/transitions.test.ts` holds that the map's bands are those
two hards only, that every mesa sheds a drift onto the ground layer,
and that no drift lies up on a mesa. The transitions snapshot gains the
map's bands.

## The rubric

Read against Moss Vale's verdict, the last open map, and Ember Pits',
the last new biome row.

### Visual quality

| #   | Question                                     | Verdict | Evidence |
| --- | -------------------------------------------- | ------- | -------- |
| 1   | Floors look like materials, not flat colour? | TODO    | TODO     |
| 2   | Walls have thickness and depth?              | TODO    | TODO     |
| 3   | Edges and transitions more natural?          | TODO    | TODO     |
| 4   | A coherent location?                         | TODO    | TODO     |
| 5   | Decorative components more convincing?       | TODO    | TODO     |
| 6   | A stronger identity?                         | TODO    | TODO     |
| 7   | Art style consistent?                        | TODO    | TODO     |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                      |
| --- | ----------------------------------- | ------- | --------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | TODO    | TODO                                                                                          |
| 2   | Projectiles and telegraphs visible? | TODO    | TODO                                                                                          |
| 3   | Objectives easy to recognise?       | same    | No objective art on an annihilation map; the lever and the passage gate are legacy, unchanged |
| 4   | Readable at normal gameplay zoom?   | TODO    | TODO                                                                                          |
| 5   | Elevation changes understandable?   | TODO    | TODO                                                                                          |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                                 |
| --- | ---------------------------------------------- | ------- | ---------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Rows and tones are data; the transitions snapshot is byte-stable across runs             |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                        |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Moss Vale                                                         |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for elonian-plateau in CI's render bench (developer's half)              |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` (developer's half; the largest env2 map, 5520 by 3360, 4 layers) |
| 6   | Works with the existing map format?            | same    | Reads the map as it is                                                                   |
| 7   | New components and materials without the core? | same    | Two transition rows and two tone changes, nothing else                                   |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                |
| --- | ----------------------------------- | ------- | --------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | Nothing new; the rows are two table entries                                             |
| 2   | Materials reused?                   | same    | The `desert` row's three, already in the library; two of them tuned in place            |
| 3   | A new biome without a new renderer? | better  | The first desert map is three tone edits and two rows: the biome row did what it is for |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                        |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                    |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 sand
- [ ] `scorched` and `rockfall` read as hazards over the sand at the fight's zoom, in play, with the sun on them
- [ ] the passage lever: throwing it rebuilds only what changes (#5047), no hitch, and the gate draws right at either state (`map-shot` has no lever)
- [ ] the passage: nothing on layer 0 shows through the floor except through the three pit mouths; the cut-away, with #5068's zone fade, and the tunnel covers hold from inside
- [ ] the three lifts sit on env2's sandstone without a seam at either level
- [ ] the fog areas over env2 sand
- [ ] the `sandstone-wall` breakable, whole and broken, on env2 sand
- [ ] the 15 torches and the forge glow warm the sand without blowing it out
- [ ] characters over the map at every elevation (ADR-0061), on the mesa tops and under the arch
- [ ] reduced motion: the seep follows env2's water rule
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

TODO-GAPS
