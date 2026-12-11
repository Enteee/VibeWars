# Map Rendering 2.0, Phase 8.10: Blackwater Ford in play, the verdict (#5120)

The eleventh production map on env2, the second under the **underworld
act** and the first `marsh`: Blackwater Ford is `marsh` under
`ascentAct: "underworld"`, so it draws Barrow Field's slate, wall and
deck over a biome env2 had never laid in play, with a mill, two piers,
two stone quays, two fords through black water, four mires and a walled
camp on each bank. The developer's half switches the map to env2 in
play, lets an act lay its deck over its biome's stone pavings as its
stairs already take it, adds the tests and holds the bench; this is the
asset-designer's half: the marsh's timber gone black in the ford's
water, the act's own laid floors for its camps, the transition rows the
map needed, the shots, and the rubric read against Barrow Field's
verdict ([../barrow-field/verdict.md](../barrow-field/verdict.md)), the
first act map, and Moss Vale's
([../moss-vale/verdict.md](../moss-vale/verdict.md)), the last map whose
ground was green.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground.

```sh
company heavy node scripts/assets/map-shot.mjs blackwater-ford <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs blackwater-ford <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs blackwater-ford <dir> --compare --at <x>,<y> --zoom close
company heavy node scripts/assets/map-shot.mjs hollow-deep <dir> --compare --at <x>,<y> --zoom close
```

The fight on the mill deck, at each zoom:

| Zoom          | The fight                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `close`       | [blackwater-ford-combat-compare-close.webp](blackwater-ford-combat-compare-close.webp)           |
| `near`        | [blackwater-ford-combat-compare-near.webp](blackwater-ford-combat-compare-near.webp)             |
| `wide`        | [blackwater-ford-combat-compare-wide.webp](blackwater-ford-combat-compare-wide.webp)             |
| `near`, still | [blackwater-ford-combat-compare-near-still.webp](blackwater-ford-combat-compare-near-still.webp) |

The water, the fords, the timber, the stone and the ways up and down:

| What                                 | Where (`--at`) | Shot                                                                                                                         |
| ------------------------------------ | -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| the north ford                       | 2590,845       | [blackwater-ford-north-ford-compare-close.webp](blackwater-ford-north-ford-compare-close.webp)                               |
| the north ford's deep edge           | 2590,690       | [blackwater-ford-north-ford-edge-compare-close.webp](blackwater-ford-north-ford-edge-compare-close.webp)                     |
| the south ford                       | 2615,1985      | [blackwater-ford-south-ford-compare-close.webp](blackwater-ford-south-ford-compare-close.webp)                               |
| the south ford's deep edge           | 2615,2130      | [blackwater-ford-south-ford-edge-compare-close.webp](blackwater-ford-south-ford-edge-compare-close.webp)                     |
| the mill deck and loft               | 2600,1400      | [blackwater-ford-mill-compare-close.webp](blackwater-ford-mill-compare-close.webp)                                           |
| the mill's west stair                | 2382,1605      | [blackwater-ford-mill-west-stair-compare-close.webp](blackwater-ford-mill-west-stair-compare-close.webp)                     |
| the west approach over the mill race | 2330,1410      | [blackwater-ford-west-approach-over-race-compare-close.webp](blackwater-ford-west-approach-over-race-compare-close.webp)     |
| the west approach's north stair      | 2150,1235      | [blackwater-ford-west-approach-north-stair-compare-close.webp](blackwater-ford-west-approach-north-stair-compare-close.webp) |
| the quay stair                       | 1770,855       | [blackwater-ford-quay-stair-compare-close.webp](blackwater-ford-quay-stair-compare-close.webp)                               |
| the north-west quay                  | 1850,660       | [blackwater-ford-quay-compare-close.webp](blackwater-ford-quay-compare-close.webp)                                           |
| the south-east wharf                 | 3540,2015      | [blackwater-ford-wharf-compare-close.webp](blackwater-ford-wharf-compare-close.webp)                                         |
| the south reed mire                  | 1500,2245      | [blackwater-ford-zone-south-reed-mire-compare-close.webp](blackwater-ford-zone-south-reed-mire-compare-close.webp)           |
| the north ford mire                  | 2069,960       | [blackwater-ford-zone-north-ford-mire-compare-close.webp](blackwater-ford-zone-north-ford-mire-compare-close.webp)           |
| the west culvert and its gate        | 1750,1410      | [blackwater-ford-west-culvert-compare-close.webp](blackwater-ford-west-culvert-compare-close.webp)                           |
| the west bank road                   | 1230,1715      | [blackwater-ford-west-bank-road-compare-close.webp](blackwater-ford-west-bank-road-compare-close.webp)                       |
| the west camp's flags                | 500,1790       | [blackwater-ford-west-camp-compare-close.webp](blackwater-ford-west-camp-compare-close.webp)                                 |
| the west shrine's light on the silt  | 800,1000       | [blackwater-ford-west-shrine-compare-close.webp](blackwater-ford-west-shrine-compare-close.webp)                             |

The paving rule reaches every underworld map at once, so Hollow Deep's
laid floors are shot too, forced onto env2 though the map still plays on
legacy:

| What                               | Where (`--at`) | Shot                                                                                                   |
| ---------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------ |
| Hollow Deep's dais flags and stair | 3100,1200      | [hollow-deep-hd-dais-flags-compare-close.webp](hollow-deep-hd-dais-flags-compare-close.webp)           |
| Hollow Deep's west camp cobbles    | 560,1195       | [hollow-deep-hd-west-camp-flags-compare-close.webp](hollow-deep-hd-west-camp-flags-compare-close.webp) |

## The marsh under the act

Legacy draws Blackwater Ford as the marsh with the underworld's
`ACT_TONES` washed over it: `combat-compare-wide` left is a dark green
field, pale blue-grey planks on the mill and piers, pale cracked slabs
on the quays, bright teal water with a caustic net, and the camps as
dark flagstones. Env2 right is Barrow Field's split slate under the
silt, black water, the mill and piers in black timber, the quays and
wharf in the act's lit deck stone, and the camps in a laid floor a shade
up from the slate.

The ford is the map's one piece of gameplay art: its deep water is
impassable and its shallows are walked. `north-ford-edge-compare-close`
is that edge. Legacy parts them by brightness, pale shallows under a
dark pool, one hard line. Env2's `pool` parts them by a stone lip with
rings on the water on both sides, the shallows a step lighter and a reed
standing in them. The lip is lower-contrast than legacy's line and reads
as a bank; the deep water stays the darkest thing on the map, as it is
on Barrow Field, so where the ford ends is never in doubt.

The timber was the first decision. The marsh's planks and logs are the
hall's oak, and under the act's 0.4 ambient the mill was a pale blue
board floor over a black river, the brightest thing in the fight
(`combat-compare-close`, left). `bog-plank` and `bog-log` are the hall's
oak mixed half-way to the act's ground tone: black-green, wet-sheened,
moss in the seams, no bright grain, and the first timber held to the §9
light spread like a floor, because a pier under this ambient is walked
on, not read. On the right of `mill-compare-close` the boards are a dark
deck the stair treads and the loft stand out from; in
`combat-compare-near` team colour and the bars over it are the strongest
contrast on the deck.

The camps were the second. The developer's rule lays an act's deck over
a biome's stone paving, so the west camp's flags took `underworld-deck`,
and a deck tone that is right on a lit mound was wrong on the floor: the
camp was a pale rectangle on a black field, louder than a telegraph, and
Hollow Deep's cobbled yards became the same giant pale slabs
(`hd-west-camp-flags`, before). `underworld-flags` and
`underworld-cobbles` are the act's own pavings, the deck stone a third
of the way up from the slate and no further: a laid floor on the fight
floor reads laid by its seams and slab size, never by brightness. In
`west-camp-compare-close` right the camp is a floor with a brazier on
it, its slabs parting from the slate at the edge as split slabs and
loose stone, nothing green in the seams. The developer's rule stays for
the acts that name no paving of their own.

## Zone and water readability

The mires are the legacy zone drawing in both halves
(`zone-south-reed-mire-compare-close`): the same olive bog with its
bubbles, over silt on the right where legacy had bone scatter over green.
They are the only warm-green thing left on the map and read as the
hazard they are from `wide`. The mill race under the west approach
(`west-approach-over-race-compare-close`) is black water under a dark
span with a lit stone rail where legacy had a flat grey band; the water
is `pool`'s shared deep tone, darker than legacy's teal by design.

The culvert gates (`west-culvert-compare-close`) are the legacy
portcullis under env2's deck: the approach deck's slabs end at a lit
stone lip and the gate hangs below it. The gate reads as a gate and the
deck above it as a bridge over the culvert, which legacy's flat floor
did not say.

## The art pass

The shots cost 512 KB together, twenty-three webp at quality 80, 22 KB
each on average.

What changed between the first and the second pass, in order of how
loud it was: the camps (two materials and the act's own paving row), the
timber (two materials), the transition rows (slate into flags, slate
into cobbles). What was weighed and left: the piers' feet. Every deck's
foot takes the act's rubble skirt from Barrow Field's row, the timber
piers too (`mill-compare-close`, bottom); a pier standing in a river
would rather show its piles. That is the deck-foot row's drawing for
every material, not this map's, and it is listed under the gaps.

## The rubric

Read against Barrow Field's verdict: **better**, **same** or **worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                       |
| --- | -------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | same    | `combat-compare-close`: split slate under silt, black boards with split planks, a laid camp floor; legacy is green with scatter and pale planks                |
| 2   | Walls have thickness and depth?              | same    | `wharf-compare-close`, `west-culvert-compare-close`: coursed faces in shade under lit deck lips; stairs as treads                                              |
| 3   | Edges and transitions more natural?          | better  | `west-camp-compare-close`: the camp's slabs break into the slate; `north-ford-edge-compare-close`: a stone lip with rings, not a line; roads trodden into silt |
| 4   | A coherent location?                         | better  | `combat-compare-wide`: one black river crossing, dark timber, dark stone, still water; legacy mixes pale planks and bright teal into the act's wash            |
| 5   | Decorative components more convincing?       | same    | The reeds, ferns, roots and trees are env2's; the crates, bones and braziers stay legacy                                                                       |
| 6   | A stronger identity?                         | better  | No other env2 map has black timber over black water; the mires are the only green left and the fords the only pale water                                       |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light as Barrow Field's; the deck is the shared deck at the act's tone, the timber the shared planks and logs at the ford's          |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-near`: team colour is the strongest contrast on boards, slate and deck alike; the mill deck is darker than legacy's, the bodies are not |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-close`: the shot and the telegraph read on the black boards as on legacy's pale ones                                                    |
| 3   | Objectives easy to recognise?       | same    | The priest, the shrines and the beacon are the legacy renderer's, unchanged                                                                             |
| 4   | Readable at normal gameplay zoom?   | better  | `combat-compare-near`: the mill is no longer the brightest thing in the fight; the camps are floors, not lit podiums; the mires are the loudest ground  |
| 5   | Elevation changes understandable?   | same    | `mill-west-stair-compare-close`, `quay-stair-compare-close`: decks are lit tops with faces; stairs are treads; the ford's deep edge is a lip            |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                    |
| --- | ---------------------------------------------- | ------- | --------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Materials and rows are data; the props are the tested ones                  |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                           |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Barrow Field                                         |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for blackwater-ford in CI's render bench (developer's half) |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` and the env2 cap (developer's half)                 |
| 6   | Works with the existing map format?            | same    | Reads `biome` and `ascentAct` as the map already declares them              |
| 7   | New components and materials without the core? | same    | Four materials, two entries in the act's paving row, two transition rows    |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                                                 |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| 1   | Components authored independently?  | same    | No new component                                                                                                         |
| 2   | Materials reused?                   | better  | The act's flags and cobbles are one row every underworld map shares; Hollow Deep's seventeen pavings take them unchanged |
| 3   | A new biome without a new renderer? | better  | The marsh under the act is the marsh's row under the act's row; the timber is the marsh's one override                   |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                                                         |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                                     |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 slate and black water
- [ ] the fords: the deep edge is where the collision is, on both banks, at `near`
- [ ] the four mires line up with env2's silt and read as a bog, not slush
- [ ] the culverts: either switch opens its gate without a hitch in env2; inside, nothing on layer 0 shows through
- [ ] the braziers and shrines warm the slate and the camps without blowing them out
- [ ] characters over the map at every elevation, on timber and on stone (ADR-0061)
- [ ] reduced motion: the black water follows env2's water rule, the reeds stand still
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- Every deck's foot takes the act's rubble skirt, the timber piers too
  (`mill-compare-close`, bottom). A pier in a river would show piles.
  The step is a deck-foot drawing per material family, for every env2
  map at once, not a per-map special case.
- The quays and the wharf are the act's deck stone, and the deck's
  slabs at `close` are large enough to read as a wall seen from above
  (`wharf-compare-close`). They are raised, lit and walked on, and read
  as decks at `near`; a smaller slab for a deck used as a floor is the
  same question Barrow Field's mounds left open.
- The water is darker than legacy's bright teal: `pool`'s shared deep
  tone against slate. The fords are water at every zoom; if play wants
  them louder, the step is `SHARED.deep`, for every env2 map.
- The culverts are shot from above only: `map-shot` has no switch and
  does not open the cut-away.
- The legacy decor on the slate, crates, bones, braziers and torch
  brackets, is mixed art beside env2's reeds, ferns and roots; the
  crates stacked on black timber are the most visible of it.
- Hollow Deep's pavings now take the act's flags and cobbles, but the
  map still plays on legacy; the two Hollow Deep shots are the rule's
  evidence, not that map's verdict.
