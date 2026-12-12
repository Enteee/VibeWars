# Map Rendering 2.0, Phase 8.13: The Hollow Deep in play, the verdict (#5136)

The third map of the **underworld** act on env2, after Barrow Field
([../barrow-field/verdict.md](../barrow-field/verdict.md)) and Mosslit
Cairns ([../mosslit-cairns/verdict.md](../mosslit-cairns/verdict.md)),
the first cavern, and the first map without a sun. The developer's
half switches the map to env2 in play, pins that a sunless map composes
with no cast shadow, keeps the scatter off its stairs and pit mouths,
and holds the bench; this is the asset-designer's half: the elevation
read without a sun, the crown on the dais, the pavings, the shots and
the rubric read against Barrow Field's verdict. No new material, no new
row and no new component: the act's row of `materials/biomes.ts`
resolved every look on this map before the card was opened, through the
pavings of #5104, the camp rows of #5120 and the `decks` of #5129.
The glow pools came after, in #5149: a `glow` flag on a water row, a
self-lit plane for its surface, and the look under "Zone and water
readability" below.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground; on this map it happens at 2660,580,
on the west end of the north rope bridge.

```sh
company heavy node scripts/assets/map-shot.mjs hollow-deep <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs hollow-deep <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs hollow-deep <dir> --compare --at <x>,<y> --zoom close
```

| Zoom          | The fight                                                                                |
| ------------- | ---------------------------------------------------------------------------------------- |
| `close`       | [hollow-deep-combat-compare-close.webp](hollow-deep-combat-compare-close.webp)           |
| `near`        | [hollow-deep-combat-compare-near.webp](hollow-deep-combat-compare-near.webp)             |
| `wide`        | [hollow-deep-combat-compare-wide.webp](hollow-deep-combat-compare-wide.webp)             |
| `near`, still | [hollow-deep-combat-compare-near-still.webp](hollow-deep-combat-compare-near-still.webp) |

The dais, the shelves, the bridges and the ways down:

| What                                                 | Where (`--at`) | Shot                                                                                                   |
| ---------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------ |
| the dais and the crown on it                         | 3100,1200      | [hollow-deep-dais-crown-compare-close.webp](hollow-deep-dais-crown-compare-close.webp)                 |
| the dais at `near`                                   | 3100,1200      | [hollow-deep-dais-near-compare-near.webp](hollow-deep-dais-near-compare-near.webp)                     |
| the dais' west stair, the inner mouth, chamber flags | 2800,1230      | [hollow-deep-dais-west-compare-close.webp](hollow-deep-dais-west-compare-close.webp)                   |
| the north-west shelf's west end and its rough steps  | 1600,640       | [hollow-deep-shelf-nw-compare-close.webp](hollow-deep-shelf-nw-compare-close.webp)                     |
| the north-west shelf at `near`, its mire on it       | 2000,525       | [hollow-deep-shelf-nw-near-compare-near.webp](hollow-deep-shelf-nw-near-compare-near.webp)             |
| the west mid ledge's outer stair and the outer mouth | 1900,1100      | [hollow-deep-ledge-west-outer-compare-close.webp](hollow-deep-ledge-west-outer-compare-close.webp)     |
| the east mid ledge's inner stair and the inner mouth | 3600,1300      | [hollow-deep-ledge-east-inner-compare-close.webp](hollow-deep-ledge-east-inner-compare-close.webp)     |
| the north rope bridge, mid-span                      | 3100,560       | [hollow-deep-bridge-north-compare-close.webp](hollow-deep-bridge-north-compare-close.webp)             |
| the north rope bridge's west end and its rough steps | 2600,640       | [hollow-deep-bridge-west-stair-compare-close.webp](hollow-deep-bridge-west-stair-compare-close.webp)   |
| the west glow pool                                   | 603,1521       | [hollow-deep-glow-pool-west-compare-close.webp](hollow-deep-glow-pool-west-compare-close.webp)         |
| the east glow pool                                   | 5582,880       | [hollow-deep-glow-pool-east-compare-close.webp](hollow-deep-glow-pool-east-compare-close.webp)         |
| the west glow pool at `near`                         | 603,1521       | [hollow-deep-glow-pool-west-near-compare-near.webp](hollow-deep-glow-pool-west-near-compare-near.webp) |
| the west camp's cobbles                              | 560,1195       | [hollow-deep-cobbles-camp-west-compare-close.webp](hollow-deep-cobbles-camp-west-compare-close.webp)   |
| the west ghost path and the north outcrop's flags    | 530,750        | [hollow-deep-ghost-path-west-compare-close.webp](hollow-deep-ghost-path-west-compare-close.webp)       |
| the west mid outcrop's flags, the pool's edge        | 1051,1359      | [hollow-deep-flags-outcrop-mid-compare-close.webp](hollow-deep-flags-outcrop-mid-compare-close.webp)   |

## Elevation without a sun

The card's main risk. `envLight` gives a sunless map `shadowPerHeight:
0`, so no deck casts a shadow and nothing on the floor says where a
shelf ends but the deck's own drawing. Barrow Field's mounds stood by
three things, a lit lip, a coursed face in shade and a shadow on the
slate; here the third is gone.

**The decks stand.** `shelf-nw-compare-close`,
`ledge-west-outer-compare-close`, `ledge-east-inner-compare-close`: a
shelf is a top of large `underworld-deck` blocks with a lit lip all
round and a coursed `underworld-wall` face under its south edge, lit
from the lip down and darker toward the floor, and the floor under the
face is the darkest slate on the map. Legacy's shelf is a flat slab of
hatched blocks over a thin pale bevel. At `close` the face says the
height; at `near` (`shelf-nw-near-compare-near`,
`dais-near-compare-near`) the lit lip and the face band are what part
the shelf from the floor, and they do: the shelf's top is a lighter,
larger-coursed stone than the floor, and the band under it is the one
long light line in the frame. At `wide` (`combat-compare-wide`) the
shelves read as lighter plates on a black floor with a bright south
edge, which is the right read for a hall lit by torches: the eye takes
the lit edge for the edge of a step.

**What is lost without the sun** is the shadow that told a player how
far a shelf stood off the floor; here every shelf stands the same
height, and the face band says so. The ways up read:
`shelf-nw-compare-close`'s rough steps are pale treads cut narrower
than a stair, in the lip, where legacy drew a grey ramp;
`dais-west-compare-close`'s dais stair is the full `underworld-deck`
tread between two lit faces. No change to the indoor branch of the
lighting is needed, and none was made: the architect's fallback, a
short fixed contact shade for sunless maps, stays unbuilt until a
sunless map needs it.

**The rope bridges** are the first `cave-plank` on env2:
`bridge-north-compare-close`, `bridge-west-stair-compare-close`,
`combat-compare-close`. Dark wet boards across the chasm, grain along
the span, a thin lit lip on the north edge and a lit, moss-tinged edge
on the south, at the bridge's own deck depth over the floor. Legacy's
bridge is a flat light-grey strip with a white line under it. Env2's is
darker, by design for a cavern's timber, and still the one long
straight thing between the two shelves at every zoom; the fight on it
(below) says whether it is dark enough to lose figures. It is not.

## The crown on the dais

The card's check: does a drystone crown (`ruin`, L3) on a dressed dais
(`platform`, L2) read right? `dais-crown-compare-close`,
`dais-near-compare-near`: the dais is `underworld-deck`'s large blocks
with a coursed face on its south edge and its two stairs cut into the
east and west lips; the crown on it is `underworld-cairn`, the same
tone laid as small undressed stones, a square heap with its own lit lip
and the crown stairs cut into its north and south sides. The two part
by their cut, not their light, as Mosslit Cairns' rule says: at `close`
the crown is plainly a heap of smaller stones on a floor of larger ones,
at `near` it is a darker square with a lit rim at the dais' centre.
Legacy drew the crown as the same hatched blocks as the dais with a
broken-rune floor inside. The act's `decks: { ruin: "underworld-cairn" }`
is the right answer here too; no act entry for this case is needed.

## Zone and water readability

| Zone or water         | Kind     | Where (`--at`) | Close                                                                                              |
| --------------------- | -------- | -------------- | -------------------------------------------------------------------------------------------------- |
| north-west-shelf-mire | `mire`   | 2135,638       | [hollow-deep-zone-mire-nw-compare-close.webp](hollow-deep-zone-mire-nw-compare-close.webp)         |
| west-glow-spring      | `spring` | 1105,807       | [hollow-deep-zone-spring-west-compare-close.webp](hollow-deep-zone-spring-west-compare-close.webp) |
| west-glow-pool        | water    | 603,1521       | [hollow-deep-glow-pool-west-compare-close.webp](hollow-deep-glow-pool-west-compare-close.webp)     |
| east-glow-pool        | water    | 5582,880       | [hollow-deep-glow-pool-east-compare-close.webp](hollow-deep-glow-pool-east-compare-close.webp)     |

**The zones hold.** `zone-mire-nw-compare-close`: the mire is a sheet
of olive slime with pale rings on the shelf's blocks, the one warm
olive thing on a cold deck, and it is the same drawing over env2's
larger blocks as over legacy's hatched slabs, louder on env2 since the
deck under it is quieter. `zone-spring-west-compare-close`: the spring
is a pool of lit teal water, and on env2's near-black floor it is the
brightest thing in the frame; on legacy it shared the frame with a
speckled grey floor. Neither zone was tuned; the east pair is the same
art mirrored.

**The glow pools glow, and dimly** (#5149). `glow-pool-west-compare-close`,
`glow-pool-east-compare-close`: legacy's pool is a sheet of bright
cellular cyan that lights its own shore. Env2's is an opaque sheet of
pale teal, stepped from the mid water toward the glow tone from rim to
heart, under a packed net of paler caustic cells, lifted to its own
unlit plane so the torches neither brighten nor dim it; its shore and
its lip of wet stones stay in the lit plane, as `pool`'s did. On screen
the pool sits between the slate round it and the spring zone, inside
the architect's band; the means below are L* over a 160 by 120 patch of
the env2 half at `close` (160 by 60 for the spring, which is smaller):

| Patch                                               | Mean L* |
| --------------------------------------------------- | ------- |
| west glow pool, heart                               | 28      |
| east glow pool, heart                               | 29      |
| slate beside the west pool                          | 5       |
| west spring zone (`zone-spring-west-compare-close`) | 31      |

Quieter than the spring, so a glow pool reads as scenery, never as a
heal, and a hand's width from the friend blue in hue. From the far side
of the hall it is found by its net and its tone, not by brightness
(`glow-pool-west-near-compare-near`, `combat-compare-wide`).

## The pavings

The map has 19 pavings, more than any env2 map so far: the two
undercroft tracks are `underworld-earth`, the eleven flagstone patches
`underworld-flags`, the six cobbled paths and camps `underworld-cobbles`,
all through the act's own `paving` row, and all three have their
`brokenPaving` row against the slate since #5104 and #5120. The
card's open question, whether flagstones under the act should be the
act's own or the cavern's `slate-deck`, was answered before it was
asked: the act's own, and the shots say that was right.

`flags-outcrop-mid-compare-close`, `dais-west-compare-close`: a
flagstone patch is a few courses of mid-grey dressed stone with a
broken ragged edge of loose slabs on the slate, lit where a torch
reaches it; legacy's was a dark bevelled hexagon of hatched slabs.
`cobbles-camp-west-compare-close`, `ghost-path-west-compare-close`: the
camps and the ghost paths are fields and ribbons of small dark setts,
a step lighter than the slate and broken at their edges, where legacy
drew a flat honeycomb a step darker than its floor. Away from the
torches the cobbled paths are faint on env2, fainter than on legacy;
they are decoration, and a calm floor is the rule, so that stands.

## The decor and the legacy fields

Env2 draws the rocks, the cairns, the floor cracks, the fallen masonry,
the moss run, the vines and the grave slab; the bones, braziers, rubble
heaps, urns, chains and the rest are legacy drawings. The shots show
them where they fall: the rubble and bones in `flags-outcrop-mid` and
`ledge-west-outer` sit on the slate with no seam, and the braziers and
torches are what light the map at all, warming the slate and the
ashlar in a radius and leaving the rest black. The four pit mouths and
their covers, the two portcullis gates, the two stalagmite breakables
(`ghost-path-west`'s dark bar), the ghost-spawn objectives and the six
fog areas stay legacy and sit on env2's slate as they did on Barrow
Field. `#5137`'s pit rims are not merged; the mouths keep legacy's art.

## The rubric

Read against Barrow Field's verdict, the first underworld map, and
Mosslit Cairns', the act's second.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                                                                                         |
| --- | -------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Floors look like materials, not flat colour? | better  | `flags-outcrop-mid-compare-close`, `cobbles-camp-west-compare-close`: slate parted by seams, dressed flag patches, fields of setts and earth tracks, each by its cut; legacy's floor is one speckled grain with darker hexagons stamped on it    |
| 2   | Walls have thickness and depth?              | better  | `shelf-nw-compare-close`, `dais-crown-compare-close`: coursed faces under lit lips on every shelf and the dais; legacy's shelf edge is a thin bevel                                                                                              |
| 3   | Edges and transitions more natural?          | better  | `flags-outcrop-mid-compare-close`, `glow-pool-west-compare-close`: loose slabs at a paving's edge and a lip of wet stones at a pool's, the glow sheet softening in tone from the lip in, where legacy cut both hard and ended its cyan at a line |
| 4   | A coherent location?                         | better  | `combat-compare-wide`: one black slate floor, lighter shelf plates with bright south edges, dark timber across the chasm and torch pools of warm light; legacy's grey speckle and light-grey bridge read as a lit yard                           |
| 5   | Decorative components more convincing?       | same    | Bones, braziers, chains and urns are legacy drawings on both halves; env2's cairns and rocks are the act's, as on Barrow Field                                                                                                                   |
| 6   | A stronger identity?                         | better  | a black hall with lit shelf edges, torch pools and two self-lit teal pools says cavern at a glance, and the glow pools say which cavern; legacy's floor was the same speckled grey at every distance from a torch                                |
| 7   | Art style consistent?                        | same    | the legacy props sit on env2's slate in the house line; the pit mouths' covers are the one legacy texture still next to env2's blocks, as on every tunnel map, until #5137                                                                       |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                                                                                  |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-close`, `-near`: the fight is on the north rope bridge, and team colour, bars and skill icons read the same on env2's dark boards as on legacy's light ones; the figures stand off the dark timber better |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-near`, `-wide`: the bolt in the air and the three rings on the bridge are as visible on either half                                                                                                       |
| 3   | Objectives easy to recognise?       | same    | The ghost spawns, the gates and the switches are legacy, unchanged                                                                                                                                                        |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`, `-near-still`: at the fight's zoom nothing on env2's floor competes with the figures; the map is darker than legacy away from the torches, and the fight's colours keep their contrast             |
| 5   | Elevation changes understandable?   | same    | `shelf-nw-near-compare-near`, `dais-near-compare-near`: the lit lip and the face band say a shelf is higher where legacy's bevel did; without a sun neither half says how much higher                                     |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                                                                                                                     |
| --- | ---------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Rows and looks are data; the transitions snapshot is byte-stable across runs                                                                                                 |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                                                                                                            |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Barrow Field                                                                                                                                          |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for hollow-deep in CI's render bench (developer's half, `benchmarks.md`)                                                                                     |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` (developer's half; the widest env2 map, 6200 by 2400, 4 layers)                                                                                      |
| 6   | Works with the existing map format?            | same    | Reads the map as it is; a map without `lighting.sun` composes with no cast shadow (developer's test)                                                                         |
| 7   | New components and materials without the core? | same    | #5149's glow surface is `water.ts`'s, but the unlit plane it sits on is a new `glow-<layer>` in `compose.ts` and `render-order.ts`: the core grew a plane (developer's half) |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                                                             |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Components authored independently?  | same    | The glow surface is `water.ts`'s alone; the plane it sits on is composition's                                                        |
| 2   | Materials reused?                   | better  | Every material on the map is the act's or the cavern's, written for earlier maps; the first use of `cave-plank` on env2 cost nothing |
| 3   | A new biome without a new renderer? | better  | The first sunless map needed no lighting change: the indoor branch as written stands                                                 |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                                                                     |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                                                 |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and the six fog areas over env2's black slate
- [ ] `mire` and `spring` read as hazards at the fight's zoom, in play, on the shelves and by the pools
- [ ] the glow pools in play: a steady self-lit sheet, the torch flicker on their shore only; water, and findable from the far side of the hall
- [ ] the two undercrofts: nothing on layer 0 shows through the floor except through the four mouths; the covers hold from inside
- [ ] the two switches and their portcullises draw right at either state (`map-shot` has no lever)
- [ ] the two stalagmite breakables, whole and broken, on the slate
- [ ] the ghost spawns and the ghosts over env2's slate and on the shelves
- [ ] characters at every elevation (ADR-0061): floor, shelf, dais, crown and rope bridge, and on the floor under a bridge
- [ ] the shelves' edges at `wide` in play, panning: a player must know where a shelf ends without a shadow
- [ ] the 23 lights: the braziers and torches warm the slate without blowing out the deck lips
- [ ] reduced motion: the pools follow env2's water rule
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- **Height is a step, not a distance.** Without a sun every shelf, the
  dais and the crown stand by lip and face alone, and the face is one
  band whatever the deck's height. If play finds the shelves flat at
  `wide`, the architect's fallback is a short fixed contact shade in the
  indoor branch of env2's lighting, for every sunless map; the shots do
  not ask for it.
- **The cobbled paths are faint away from the torches.** `underworld-cobbles`
  is a step lighter than the slate, and at ambient 0.4 that step is
  small (`ghost-path-west-compare-close`). They are decoration; the
  knob, if wanted, is the act's cobble tone, not a per-map one.
- **The pits are legacy.** Mouths, steps and covers wait for #5137.
- **The floor is darker than legacy's** at every zoom, as Barrow
  Field's was; the fight's colours keep their contrast, and the torches
  do more of the work of saying where things are.
