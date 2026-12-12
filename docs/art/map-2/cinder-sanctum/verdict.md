# Map Rendering 2.0, Phase 8.18: Cinder Sanctum in play, the verdict (#5153)

The first **volcanic** map under the **underworld** act on env2, after
Barrow Field ([../barrow-field/verdict.md](../barrow-field/verdict.md)),
Mosslit Cairns, Blackwater Ford and The Hollow Deep
([../hollow-deep/verdict.md](../hollow-deep/verdict.md)) for the act,
and Ember Pits ([../ember-pits/verdict.md](../ember-pits/verdict.md))
and Scarred Earth for the biome. The act lays its slate, deck stone and
pavings over the biome; the biome keeps its charred timber and its lava.
It is the map with the most bridges on env2 so far: two stone causeways
and four plank bridges over two lava rivers, on one layer. The
developer's half switches the map to env2 in play, keeps the scatter
off the stairs, the lifts, the pit rims and the passage cover and out
of the lava, and holds the bench; this is the asset-designer's half:
the sanctum and its stairs, the decks and bridges over lava, the decor
on the slate, the shots and the rubric read against Hollow Deep's and
Ember Pits' verdicts. No new material, no new row, no new component
and no new transition: `ACT_DEFINITIONS.underworld` over
`BIOME_DEFINITIONS.volcanic` resolved every look before the card was
opened.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. The combat shots are
the seeded bot fight, pinned with `--tick` and `--at`: the map's
only drawn objectives are its two resurrection shrines, in the far
corners at 700,1940 and 4924,860, so no frame of the fight ever holds a
shot in the air, a telegraph and an objective at once, and the
finder's full-frame rule can not be met on this map (see "Known gaps").
The match the finder plays is won by tick 3378; a sweep of its last
thousand ticks put the fight at 3556,627 at tick 3340 (`--tick 940`),
on the open slate between the north dais and the east lava river, by a
free-standing wall, with two telegraphs on the ground and a bolt in
the air at `near`; a second `close` frame at tick 3240 (`--tick 840`,
3630,591) has the bolt in frame.

```sh
company heavy node scripts/assets/map-shot.mjs cinder-sanctum <dir> --compare --combat --zoom all --tick 940 --at 3556,627
company heavy node scripts/assets/map-shot.mjs cinder-sanctum <dir> --compare --combat --zoom near --reduced-motion --tick 940 --at 3556,627
company heavy node scripts/assets/map-shot.mjs cinder-sanctum <dir> --compare --at <x>,<y> --zoom close
```

| Zoom                         | The fight                                                                                      |
| ---------------------------- | ---------------------------------------------------------------------------------------------- |
| `close`                      | [cinder-sanctum-combat-compare-close.webp](cinder-sanctum-combat-compare-close.webp)           |
| `near`                       | [cinder-sanctum-combat-compare-near.webp](cinder-sanctum-combat-compare-near.webp)             |
| `wide`                       | [cinder-sanctum-combat-compare-wide.webp](cinder-sanctum-combat-compare-wide.webp)             |
| `near`, still                | [cinder-sanctum-combat-compare-near-still.webp](cinder-sanctum-combat-compare-near-still.webp) |
| `close`, tick 3240, the bolt | [cinder-sanctum-combat-bolt-compare-close.webp](cinder-sanctum-combat-bolt-compare-close.webp) |

The sanctum, the decks, the bridges and the ways up:

| What                                                   | Where (`--at`) | Shot                                                                                                                   |
| ------------------------------------------------------ | -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| the sanctum at `near`, both stairs and the forecourt   | 2812,1400      | [cinder-sanctum-sanctum-near-compare-near.webp](cinder-sanctum-sanctum-near-compare-near.webp)                         |
| the sanctum's west stair, L3 down to the flagstones    | 2560,1400      | [cinder-sanctum-sanctum-west-stair-compare-close.webp](cinder-sanctum-sanctum-west-stair-compare-close.webp)           |
| the forecourt's west end, its stair and torch          | 2360,1100      | [cinder-sanctum-forecourt-west-compare-close.webp](cinder-sanctum-forecourt-west-compare-close.webp)                   |
| the forecourt's north-east stair and lift              | 3230,990       | [cinder-sanctum-forecourt-ne-stair-lift-compare-close.webp](cinder-sanctum-forecourt-ne-stair-lift-compare-close.webp) |
| the south-west lift and the stair beside it            | 2390,1860      | [cinder-sanctum-lift-sw-compare-close.webp](cinder-sanctum-lift-sw-compare-close.webp)                                 |
| the north dais' west stair and a hanging chain         | 2650,520       | [cinder-sanctum-north-dais-west-stair-compare-close.webp](cinder-sanctum-north-dais-west-stair-compare-close.webp)     |
| the north brazier on the open slate                    | 3318,240       | [cinder-sanctum-brazier-north-compare-close.webp](cinder-sanctum-brazier-north-compare-close.webp)                     |
| the west relic knoll, its stair and the dirt track     | 950,1120       | [cinder-sanctum-knoll-west-compare-close.webp](cinder-sanctum-knoll-west-compare-close.webp)                           |
| the west causeway's bank, its stair, the lava under it | 1500,1400      | [cinder-sanctum-causeway-west-bank-compare-close.webp](cinder-sanctum-causeway-west-bank-compare-close.webp)           |
| the west causeway mid-span over the lava               | 1740,1400      | [cinder-sanctum-causeway-west-mid-compare-close.webp](cinder-sanctum-causeway-west-mid-compare-close.webp)             |
| the north-west plank bridge over the lava              | 1650,900       | [cinder-sanctum-bridge-north-west-compare-close.webp](cinder-sanctum-bridge-north-west-compare-close.webp)             |
| the south-east plank bridge over the lava              | 3974,1900      | [cinder-sanctum-bridge-south-east-compare-close.webp](cinder-sanctum-bridge-south-east-compare-close.webp)             |
| the north passage mouth, its cover and grave slabs     | 2870,780       | [cinder-sanctum-passage-north-mouth-compare-close.webp](cinder-sanctum-passage-north-mouth-compare-close.webp)         |
| the west dirt track by the camp fire                   | 563,1406       | [cinder-sanctum-track-west-camp-compare-close.webp](cinder-sanctum-track-west-camp-compare-close.webp)                 |
| the east lava river's edge, slate and a causeway       | 3760,1250      | [cinder-sanctum-lava-east-edge-compare-close.webp](cinder-sanctum-lava-east-edge-compare-close.webp)                   |
| the west spring                                        | 901,2352       | [cinder-sanctum-spring-west-compare-close.webp](cinder-sanctum-spring-west-compare-close.webp)                         |
| the west mire                                          | 898,475        | [cinder-sanctum-mire-west-compare-close.webp](cinder-sanctum-mire-west-compare-close.webp)                             |
| the rune circles south of the sanctum                  | 2040,2300      | [cinder-sanctum-rune-circles-compare-close.webp](cinder-sanctum-rune-circles-compare-close.webp)                       |
| the ash drifts in the south-east                       | 4500,2100      | [cinder-sanctum-ash-drifts-compare-close.webp](cinder-sanctum-ash-drifts-compare-close.webp)                           |

**The fight on the slate** (`combat-compare-close`, `-near`, `-wide`):
the two teams meet on the open floor north-east of the sanctum, with
the north dais' face behind them, a free-standing `underworld-wall`
beside them and the east river and its plank bridge at the frame's
edge at `wide`. Team colour, bars, the telegraph rings and the bolt
read the same on env2's slate plates as on legacy's grain, and the
figures stand off the darker floor better; the legacy frame has a
hexagon-stamped wall block and a brown speckle where env2 has a coursed
wall with a long shadow and plates parted by seams. At `wide` the lava
is the loudest thing in frame on both halves, and the figures the
second; nothing of env2's floor comes between them.

## The sanctum and the ways up

The card's first check: a `platform` on L3 over a `terrace` on L2 over
the slate, and 22 transitions under a low red sun.
`sanctum-near-compare-near`: the sanctum is `underworld-deck`'s large
dressed blocks, a coursed face under its south edge, its two stairs cut
into the east and west lips as pale treads between two lit cobble
cheeks, and the forecourt below it the same stone laid a step darker
under the sanctum's shadow; the flagstone paving on the forecourt is
`underworld-flags`, a tighter cut of the same family. Legacy's sanctum
is a flat hexagon-stamped slab with a hatched apron. The three heights
part by three things, as Barrow Field's mounds did: a lit lip, a
coursed face and a long shadow on the next floor down. At `near` the
sanctum is the one lit plate in the frame with the stairs as light
ladders on its sides, and the forecourt and the slate step down in tone
from it; the elevation reads without a label.

**The stairs are not holes.** The card's edge case for a 25° sun: a
deck's shadow must not cover a stair it serves.
`sanctum-west-stair-compare-close`, `north-dais-west-stair-compare-close`,
`knoll-west-compare-close`, `forecourt-ne-stair-lift-compare-close`:
every stair is a run of pale treads between two cobble cheeks that
stand lit above the floor, and the shadow of the deck it serves falls
down and to the side of it, over the slate, never across the treads.
The stair's foot ends in the darkest slate on the map, under the deck's
shadow, and that is the right read: the stair goes down into the
deck's shade. Legacy's stair is a flat grey ramp.

**The lifts stay legacy**, as on Ember Pits: `lift-sw-compare-close`,
`forecourt-ne-stair-lift-compare-close`. The plank cage sits on env2's
slate at the deck's edge as it did on legacy's grain, the stair beside
it is env2's; the two ways up read as two kinds of thing, which is what
they are.

## Bridges over lava

The card's main check: six bridges on one layer over two `molten`
zones, each at its deck depth, each with its shadow on the lava, and
the lava never darkened. The lava is legacy-painted, a zone above
lighting, and it stays the loudest warm thing on the map.

**The stone causeways** (`causeway-west-bank-compare-close`,
`causeway-west-mid-compare-close`, `lava-east-edge-compare-close`) are
`bridge-stone` resolved to `underworld-deck`: the same dressed blocks
as the decks, a coursed face under the south edge and a lip of loose
stones along it, over open air. Env2 draws no piers; legacy's dark
posts under the span are gone, and the span reads by its face and its
lip instead. At mid-span the lava below is the same orange on both
halves, under the bridge's edge as well as away from it: the shadow
falls on the slate bank, where it is the blackest patch on the map, and
stops at the lava's line. That is the edge case, checked and held.

**The plank bridges** (`bridge-north-west-compare-close`,
`bridge-south-east-compare-close`) are the first `charred-plank` over
lava on env2: dark brown boards, grain along the span, a lit north
lip, and the same loose-stone lip along the south edge, at the bridge's
deck depth. Legacy's bridge is a lighter grey plank strip with a thin
white line under it. Env2's is darker and warmer, the biome's timber
over the biome's lava, and still the one straight thing across the
river at every zoom. The stone lip under a plank span is the deck's
foot, drawn the same for every bridge look; on a plank bridge it reads
as a kerb, which a bridge over lava can have, and it is not the thing
to change in this card (see "Known gaps").

## Zone and water readability

The six zones are legacy on both halves, and the slate under them is
the act's: every zone keeps its family over env2's darker floor.

| Zone     | Family                          | On env2's slate                                                                                                                                                                  | Shot                           |
| -------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `molten` | reserved warm, orange and black | the loudest thing on the map; the slate beside it is darker than legacy's grain, so the river's line is harder, and nothing of the act's or the biome's competes with its orange | `lava-east-edge-compare-close` |
| `spring` | cool cyan                       | the same sheet on a darker floor, its edge the same soft line; reads as water                                                                                                    | `spring-west-compare-close`    |
| `mire`   | yellow-green                    | the same pool, its bubbles and its edge as on legacy, standing off the black slate a step better than off legacy's brown grain                                                   | `mire-west-compare-close`      |

## The pavings and the tracks

`knoll-west-compare-close`, `track-west-camp-compare-close`: the two
`dirt` tracks are `underworld-earth`, a warm brown parted by darker
seams with a few pale tufts and grains on it, running from the camps
to the knolls and darkening under the knoll's shadow; legacy's track is
one brown grain. The forecourt's `flagstones` are `underworld-flags`
(`sanctum-near-compare-near`): a tighter dressed cut than the deck's,
the same tone. The slate itself (`brazier-north-compare-close`,
`rune-circles-compare-close`) is `underworld-slate` as on Hollow Deep:
large dark plates parted by seams, lit to a warm grey under the
braziers and nearly black away from them, where legacy's floor was one
speckled grain under every light.

## The decor on the slate

Of the map's 80 props, env2 draws 54 itself: the 47 `cinders`, the 2
`rubble-heap`s, the `floor-crack`, the `fallen-masonry` and the 3
`grave-slab`s. **The cinders do not speckle.** `cinderFlecks` draws
four grains in the slate's own seam and shadow tones, no glow, so on
`underworld-slate` a cinder patch is a few darker grains on a dark
plate (`brazier-north-compare-close`, `rune-circles-compare-close`): at
`close` it is there if looked for, at `near` and `wide` it is part of
the floor. The calm floor holds. The 26 legacy props sit right on the
slate: the four braziers (`brazier-north-compare-close`) pool their
warm light on the plates and cast their small shadow; the ash drifts
(`ash-drifts-compare-close`) are pale heaps on a dark floor, better
set off than on legacy's grain; the rune circles are faint grey rings
on both halves, no fainter on env2 than on legacy; the grave slabs by
the pit mouths (`passage-north-mouth-compare-close`) and the hanging
chain on the dais face (`north-dais-west-stair-compare-close`) sit on
and against env2's stone as they did on legacy's.

## The rubric

Read against Hollow Deep's verdict, the act's last map, and Ember
Pits', the biome's first.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                                                                            |
| --- | -------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | better  | `brazier-north-compare-close`, `knoll-west-compare-close`: slate plates parted by seams, dressed flags, earth tracks with grains and tufts, each by its cut; legacy's floor is one speckled grain                                   |
| 2   | Walls have thickness and depth?              | better  | `sanctum-near-compare-near`, `causeway-west-bank-compare-close`: coursed faces under lit lips on the sanctum, the decks and the causeways, with long shadows under a 25° sun; legacy's deck edge is a thin bevel over flat hexagons |
| 3   | Edges and transitions more natural?          | better  | `causeway-west-mid-compare-close`, `knoll-west-compare-close`: a lip of loose stones along every deck and bridge edge, a track darkening under a knoll's shadow, where legacy cut both hard                                         |
| 4   | A coherent location?                         | better  | `combat-compare-wide`: one dark slate floor, lit dressed decks and a lit sanctum at the centre, dark timber and pale stone across two orange rivers, brazier pools of warm light; legacy's grain and hexagons read as a tiled yard  |
| 5   | Decorative components more convincing?       | same    | Braziers, ash drifts, rune circles, chains and urns are legacy drawings on both halves; env2's cinders, rubble and slabs are the act's and the biome's, as on Hollow Deep and Ember Pits                                            |
| 6   | A stronger identity?                         | better  | a black slate sanctum between two lava rivers, lit decks and dark bridges over the orange, says a volcanic underworld at a glance; legacy's grain is the same at every distance from a brazier                                      |
| 7   | Art style consistent?                        | same    | the legacy props, lifts, zones and pit art sit on env2's slate in the house line; the pit covers are the one legacy texture next to env2's blocks, as on every tunnel map                                                           |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                                                                                        |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-close`, `-near`: the fight is on the slate by the north dais, and team colour, bars and skill icons read the same on env2's plates as on legacy's grain; the figures stand off the darker floor better          |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-near`, `combat-bolt-compare-close`: the two rings on the slate and the bolt in the air are as visible on either half; the rings read a step better on env2's plates than on legacy's speckle                    |
| 3   | Objectives easy to recognise?       | same    | The relic spawns, the ghost spawns and the shrines are legacy, unchanged                                                                                                                                                        |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`, `-near-still`: at the fight's zoom nothing on env2's floor competes with the figures or with the lava; the map is darker than legacy away from the braziers, and the fight's colours keep their contrast |
| 5   | Elevation changes understandable?   | better  | `sanctum-near-compare-near`, `causeway-west-bank-compare-close`: lit lip, coursed face and a long shadow on the next floor say which way is up and by how much; legacy's bevel said only that there was an edge                 |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                                                     |
| --- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | Deterministic?                                 | same    | Rows and looks are data; the transitions snapshot is byte-stable across runs                                 |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                                            |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Hollow Deep                                                                           |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for cinder-sanctum in CI's render bench (developer's half, `benchmarks.md`)                  |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` (developer's half; 5600 by 2800, 4 layers)                                           |
| 6   | Works with the existing map format?            | same    | Reads the map as it is; six bridges on one layer over a zone compose at their deck depth with no field added |
| 7   | New components and materials without the core? | same    | None added: the act's and the biome's rows and the existing components resolved the map                      |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                                                                                               |
| --- | ----------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | Nothing new                                                                                                                                                            |
| 2   | Materials reused?                   | better  | Every material on the map is the act's or the biome's, written for earlier maps; the first act-over-biome pairing and the first `charred-plank` over lava cost nothing |
| 3   | A new biome without a new renderer? | better  | The first underworld-over-volcanic map needed no row, no material and no transition                                                                                    |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                                                                                                       |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                                                                                   |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and the three L1 fog banks over env2's dark slate
- [ ] `mire` and `spring` read as hazards at the fight's zoom, in play, by the knolls and the camps
- [ ] the two lava rivers in play: the loudest warm thing on screen at every zoom; a bridge's shadow never darkens them
- [ ] the six bridges in play, 8v8 crossing them: figures on dark planks over orange, and friend and foe still apart
- [ ] the hidden passage: nothing on L0 shows through the floor except through the two mouths; the covers hold from inside
- [ ] the two lifts and the two gates and switches draw right at either state (`map-shot` has no lever)
- [ ] the relic spawns, the relics carried, the ghost spawns and the shrines over env2's slate
- [ ] characters at every elevation (ADR-0061): slate, deck, sanctum, causeway and plank bridge
- [ ] the 14 stairs and 2 rough steps at `wide` in play: none reads as a hole under a deck's shadow
- [ ] the 19 lights: the braziers, torches and camp fires warm the slate without blowing out the deck lips
- [ ] reduced motion: the lava and the springs follow env2's zone rule
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- **The slate beside the lava is black, not warm.** The `lava-glow-*`
  lights are the same on both halves, and on neither does the shore
  take the river's orange: `underworld-slate` is darker than the
  biome's ash, so env2's bank next to the lava is the blackest ground
  on the map (`lava-east-edge-compare-close`, `causeway-west-bank-compare-close`).
  The river reads harder for it, which the fight wants; a volcanic
  sanctum whose floor took a little of the glow would read warmer. That
  is an act-by-biome tone, out of this card's scope by the card's own
  words, and the first evidence for whether the table is wanted.
- **It reads as Barrow Field's underworld over Ember Pits' lava**, by
  design: the decks, the flags and the slate are the act's and only the
  timber and the rivers are the biome's. Side by side with Ember Pits
  the floor is the same family as Hollow Deep's, not a cooled crust.
  The card asked for the act's rows as they are; the gap is noted, not
  fixed.
- **A stone kerb under the plank bridges.** Every bridge look gets the
  deck's loose-stone foot along its south edge, planks included
  (`bridge-south-east-compare-close`). It reads as a kerb and does no
  harm; a plank-only foot, if wanted, is a `BRIDGES` rule in
  composition, not a per-map one.
- **The fight finder can not pin this map.** `map-shot --combat`'s
  full-frame rule wants a drawn objective in frame, and the only drawn
  objectives here are the two shrines in the far corners, so the combat
  shots are pinned with `--at` at the fight the search ended on. The
  rule is right for maps whose objective is where the fight is; relic
  run's is not.
- **The lifts and the pits are legacy.** As on Ember Pits and every
  tunnel map.
- **The floor is darker than legacy's** at every zoom, as on every act
  map; the fight's colours keep their contrast, and the braziers do more
  of the work of saying where things are.
