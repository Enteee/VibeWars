# Map Rendering 2.0, Phase 8.1: Frozen Crossing in play, the verdict (#5037)

The second production map on env2, and the first cold one (Q310: maps
move one by one, Frozen Crossing first). The developer's half switches
the map to env2 in play and holds the snow's contrast in a test; this is
the asset-designer's half: calm snow under the fights, the art pass that
gives the map its own landmarks, the shots, and the rubric read against
Jungle Ruins' verdict ([../jungle-ruins/verdict.md](../jungle-ruins/verdict.md)).

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight at `--tick 600`, which lands on frame 602, where a shot is in the air and a telegraph is on
the ground.

```sh
company heavy node scripts/assets/map-shot.mjs frozen-crossing <dir> --compare --combat --zoom all --tick 600
```

| Zoom    | The fight                                                                              |
| ------- | -------------------------------------------------------------------------------------- |
| `close` | [frozen-crossing-combat-compare-close.webp](frozen-crossing-combat-compare-close.webp) |
| `near`  | [frozen-crossing-combat-compare-near.webp](frozen-crossing-combat-compare-near.webp)   |
| `wide`  | [frozen-crossing-combat-compare-wide.webp](frozen-crossing-combat-compare-wide.webp)   |

The three new props, each shot close at one of its places on the map:

| Prop        | Where (`--at`) | Shot                                                                                   |
| ----------- | -------------- | -------------------------------------------------------------------------------------- |
| snowdrift   | 1280,1610      | [frozen-crossing-drift-compare-close.webp](frozen-crossing-drift-compare-close.webp)   |
| rock        | 1174,1753      | [frozen-crossing-rock-compare-close.webp](frozen-crossing-rock-compare-close.webp)     |
| rubble-heap | 1041,659       | [frozen-crossing-rubble-compare-close.webp](frozen-crossing-rubble-compare-close.webp) |

## Calm snow

The complaint on #4934 was large hard-edged near-white patches on the
drift decks, where the fights stand. `materials/library.ts` now holds
every snow to one rule: its lit tones rise no further over its base than
Jungle Ruins' floor's do, a WCAG spread of 1.13, which the developer's
`materials.test.ts` reads from the library and asserts for `packed-snow`
and `river-ice`. Before, `packed-snow` spread 1.32 and `river-ice` 3.33.

- **`packed-snow`** (the drift decks) keeps its variation in the hollows:
  the shadow tone is a blue-grey under the base, the highlight is within
  the ceiling, the sheen is 0.15 instead of 0.4 and the detail scale is
  larger, so the patches are fewer and bigger. `ground.ts` draws a snow
  patch as two soft steps of half alpha, a wide faint one and a smaller
  core, instead of one hard-edged blob at 0.7.
- **`wind-frost`** loses its near-white highlight (`#f4f7fa`) for one
  inside the ceiling; it stays paler and bluer than the drift it patches.
- **`river-ice`** parts its plates by pale hairline cracks, not by
  brightness: no plate tone is lighter than the ceiling allows, and its
  sheen specks are fewer and dull (sheen 0.2 instead of 0.7). How the
  plates are laid is the next section's.

Friend blue and foe red are the strongest contrast on the drift decks in
every combat shot.

## The art pass

`components/props.ts` draws three of Frozen Crossing's decor kinds as
env2 components, so `ENV2_DECOR` now also holds `snowdrift`, `rock` and
`rubble-heap`:

- **snowdrift** (2 on the map): snow heaped into a low ridge as one or
  two mounds. Each mound has the sun's throw and a contact shadow, a body
  in the drift snow's base, and a shaded lee face below a crest that runs
  along the ridge, inked where it falls away, with a cap along the crest's
  lit side no lighter than the snow's ceiling and the wind's scour as a
  faint hollow beyond. The shade is what makes it a mound on the snow and
  not a bright patch of it, which is what the first draft, a flat inked
  lens like legacy's, still was. Upright like every env2 component: the
  map's rotation is not applied.
- **rock** (1): one to four boulders of frost-split granite, the largest
  in front, on legacy's footprint. Each has the sun's throw and a contact
  shadow, an inked lumpy body in the shade tone, a lit face toward the
  light, a crack, and a cap of snow on top, which is what marks it as
  this map's rock.
- **rubble-heap** (3): four to seven angular chunks of the fallen deck
  stone in a low pile, each a five-sided block inked and lit by the way it
  faces, snow drifted against the pile's lee and dusted on the top
  chunks.

Each follows `visual-style.md` §3 and is drawn into the floor plane,
under the figures (ADR-0061). All three are in `placement.ts`'s
`STANDING_FEET`, so the scatter keeps off them.

The remaining decor keeps the legacy art: torch brackets, broken swords,
ash drift, floor cracks, torn banners, carved reliefs, skulls, grave
slabs, wall cracks, bones and bone scatter, the rune circle and the
shield plaque, plus the thaw-slush and hearth zones, the ice wall, the
plank lever, fog and smoke.

## The rubric

Read against Jungle Ruins' verdict: **better**, **same** or **worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                              |
| --- | -------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | better  | `combat-compare-close`: a cracked ice sheet, blue-grey with pale cracks; drift snow with soft hollows |
| 2   | Walls have thickness and depth?              | better  | `combat-compare-near`: the banks and ridge stand over the river with lit edges and faces              |
| 3   | Edges and transitions more natural?          | better  | `rock-compare-close`: snow meets ice at the bank's foot without a hard line                           |
| 4   | A coherent location?                         | better  | `combat-compare-wide`: one cold place, ice between snow banks, dark water darkest                     |
| 5   | Decorative components more convincing?       | better  | `rock-compare-close`, `rubble-compare-close`: lit and shaded stone with snow on it, not flat ovals    |
| 6   | A stronger identity?                         | better  | `drift-compare-close`: drifts, snow-capped rocks and rubble say which map this is                     |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light as Jungle Ruins' props                                                |

### Gameplay readability

| #   | Question                                  | Verdict | Evidence                                                                                           |
| --- | ----------------------------------------- | ------- | -------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?        | better  | `combat-compare-near`: team colour is the strongest contrast on the snow; no bright patch competes |
| 2   | Projectiles and telegraphs visible?       | same    | `combat-compare-close`: the shot and the telegraph read on ice and snow alike                      |
| 3   | Objectives easy to recognise?             | same    | `combat-compare-wide`: the objective art is the legacy renderer's, unchanged                       |
| 4   | Readable at normal gameplay zoom?         | better  | `combat-compare-near`: calmer drift decks than legacy's                                            |
| 5   | Elevation changes understandable?         | better  | `combat-compare-near`: banks and ridge are lit decks with faces; stairs and ramps read as ways up  |
| 6   | Decoration avoids confusing the geometry? | same    | No prop reads as a wall; the drifts lie flat                                                       |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                           |
| --- | ---------------------------------------------- | ------- | ---------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | `props.test.ts`: each prop by seed; the shots are the same frame                   |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                  |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Jungle Ruins                                                |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for frozen-crossing in CI's render bench                           |
| 5   | Memory acceptable?                             | same    | The same ceilings                                                                  |
| 6   | Works with the existing map format?            | same    | Reads the map as it is                                                             |
| 7   | New components and materials without the core? | same    | Three props and four material edits, no renderer change beyond snow's soft patches |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                                   |
| --- | ----------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | `props.test.ts` builds each prop over a seed, no map                                                       |
| 2   | Materials reused?                   | better  | The rock is `frost-granite`, the heap `frosted-deck-stone`, the drift `packed-snow`, all walls' and decks' |
| 3   | A new biome without a new renderer? | same    | The snow biome is a combination of materials since #4927                                                   |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                                           |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                       |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 ground
- [ ] objective art, effect zones and ground telegraphs line up with env2 floors
- [ ] decor with gameplay (the plank lever, the ice wall, spawns) still drawn and working
- [ ] the bridge log on layer 1 and the ledge draw over the river at the right depth
- [ ] the thaw-slush zone still reads as slush (#4813); deep water stays darkest, no ice on it
- [ ] torches and camp fires light the snow warmly without blowing it out
- [ ] characters over the map at every elevation (ADR-0061)
- [ ] reduced motion: nothing moves beyond env2's budgeted atmosphere; no snowfall
- [ ] `ENV2_CEILINGS` pass for this map in CI

## River ice (#5052)

The first env2 river was a running bond of grey slabs: a stone paving's
pattern in the snow's grey. #5052 lays it as floes instead, a Voronoi
diagram over a jittered grid (`components/ground.ts`, `platesOver`) with
no rows and no courses, each cell of the ground laying the plates whose
sites fall in it, so two cells meet on shared joints. The plates are
laid at scale 1 whatever the material's detail scale: a plate's reach is
fixed, and coarser plates overran it and left holes in the sheet (review
of #5052), so the floes are about a character wide.

The floes' first cut still read as cobbles: a dark mortar bed, a bevel
lit on one side and shaded on the other, and four tones dealt plate
against plate. The cut in `combat-compare-close` holds the plates to how
ice looks instead:

- the bed between plates is a hair darker than the sheet, with a frost
  rim the same on every side, not a lit and a shaded one: a sheet is
  flat;
- the four tones sit a hair apart and all lean to ice blue, so no plate
  is a flagstone against its neighbour;
- each plate carries a soft translucent heart towards its shadow tone,
  where the water shows through;
- the hairline cracks are pale with a faint dark twin, longer and on
  seven plates in ten: an ice crack is a white line, not a dark one.

The banks drift onto the ice: the snow biome's ground-like decks are
`packed-snow`, and `driftPatch` scatters soft snow onto open ice near
them. The decks that are built stone stay stone.

## Known gaps

- The thirteen decor kinds listed above are mixed art beside the new
  props; the torch brackets and torn banners are the most visible of it.
- A snowdrift does not take the map's rotation; both drifts lie across the
  screen.
- No snow-biome scatter of its own, by decision: the drift decks already
  carry the soft snow patches, and `drift-compare-close` shows the bare
  floor reading as snow between the landmarks. Frost tufts or small stones
  would put back the noise under the fights that this card takes out.

No **worse** in gameplay readability. The gate is the operator's: is the
improvement obvious in play, and is the snow calm under a fight?
