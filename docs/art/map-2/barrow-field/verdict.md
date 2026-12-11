# Map Rendering 2.0, Phase 8.9: Barrow Field in play, the verdict (#5104)

The tenth production map on env2 and the first with an **Ascent act**:
Barrow Field is `wilds` under `ascentAct: "underworld"`, so it is the
first real use of the act override in `materials/biomes.ts`, and the
first time `underworld-slate`, `underworld-wall` and `underworld-deck`
are drawn at all. The developer's half switches the map to env2 in
play, lets a stone stair take the act's deck, scatters an act's floor
by the act's rules, adds the tests and holds the bench; this is the
asset-designer's half: the three underworld materials tuned for a floor
under a 0.4 ambient, the act's own earth for its roads, the three
transition rows the map needed, the shots, and the rubric read against
Moss Vale's verdict ([../moss-vale/verdict.md](../moss-vale/verdict.md)),
the last `wilds` map, and Elonian Plateau's
([../elonian-plateau/verdict.md](../elonian-plateau/verdict.md)), the
last map whose ground row was new.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground.

```sh
company heavy node scripts/assets/map-shot.mjs barrow-field <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs barrow-field <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs barrow-field <dir> --compare --at <x>,<y> --zoom close
```

The fight on the moor, at each zoom:

| Zoom          | The fight                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------ |
| `close`       | [barrow-field-combat-compare-close.webp](barrow-field-combat-compare-close.webp)           |
| `near`        | [barrow-field-combat-compare-near.webp](barrow-field-combat-compare-near.webp)             |
| `wide`        | [barrow-field-combat-compare-wide.webp](barrow-field-combat-compare-wide.webp)             |
| `near`, still | [barrow-field-combat-compare-near-still.webp](barrow-field-combat-compare-near-still.webp) |

The ground, the water, the mounds and the ways up and down:

| What                                  | Where (`--at`) | Shot                                                                                                           |
| ------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------- |
| the south mire                        | 1096,2002      | [barrow-field-zone-south-compare-close.webp](barrow-field-zone-south-compare-close.webp)                       |
| the north mire                        | 4304,598       | [barrow-field-zone-north-compare-close.webp](barrow-field-zone-north-compare-close.webp)                       |
| the south bog pool                    | 2694,2259      | [barrow-field-pool-south-compare-close.webp](barrow-field-pool-south-compare-close.webp)                       |
| the north bog pool                    | 2749,345       | [barrow-field-pool-north-compare-close.webp](barrow-field-pool-north-compare-close.webp)                       |
| the west barrow's stair               | 1520,1175      | [barrow-field-west-barrow-stair-compare-close.webp](barrow-field-west-barrow-stair-compare-close.webp)         |
| the south barrow's stair              | 2220,1645      | [barrow-field-south-barrow-stair-compare-close.webp](barrow-field-south-barrow-stair-compare-close.webp)       |
| the west cairn ledge                  | 1607,800       | [barrow-field-west-cairn-compare-close.webp](barrow-field-west-cairn-compare-close.webp)                       |
| the east cairn ledge                  | 3787,1870      | [barrow-field-east-cairn-compare-close.webp](barrow-field-east-cairn-compare-close.webp)                       |
| over the west barrow-way              | 1561,760       | [barrow-field-west-barrow-way-compare-close.webp](barrow-field-west-barrow-way-compare-close.webp)             |
| the rough steps to the east pit mouth | 3350,1840      | [barrow-field-east-barrow-way-steps-compare-close.webp](barrow-field-east-barrow-way-steps-compare-close.webp) |
| the west road                         | 1480,1368      | [barrow-field-west-road-compare-close.webp](barrow-field-west-road-compare-close.webp)                         |
| the beacon in its ring of rocks       | 2700,1300      | [barrow-field-beacon-compare-close.webp](barrow-field-beacon-compare-close.webp)                               |
| the west shrine's light on the moor   | 700,980        | [barrow-field-west-shrine-compare-close.webp](barrow-field-west-shrine-compare-close.webp)                     |

## The act's look against legacy

Legacy draws Barrow Field as the `wilds` meadow with the underworld's
`ACT_TONES` washed over it: `combat-compare-wide` left is a dark green
field with brighter grass under every torch, dark boulders, and a
hatched-slab terrace. Env2 right is the same place with the green gone:
one cold split slate, parted by cracks and seams rather than by
brightness, dark earth roads across it, and the mounds as pale decks of
dressed blocks over coursed faces in shade. It reads as one dead, cold
place at every zoom, which is what the card asked and what legacy's
palette only hinted at through the grass. The mean of the open floor
stays beside legacy's (pool-south window: env2 10,13,15 against legacy
15,18,18), so nothing the fight paints on it, friend blue, foe red, the
priest's marker or a telegraph, loses the contrast it had.

**The mounds stand.** `west-cairn-compare-close`,
`west-barrow-stair-compare-close`: legacy's ledge is a flat top of
hatched slabs over a flat dark band; env2's is a deck of large blocks
with a lit lip all round, a coursed `underworld-wall` face under it,
and its shadow on the slate. The stairs are `underworld-deck` treads
now that a stone stair honours the act (developer's half): the first
cut would have laid `hall-deck-stone`, a warm hall stone, on a cold
moor. `south-barrow-stair-compare-close`: the stair sits in the lip
and reads as the way up from the floor at `close`; at `wide` the
deck's lit edge is what says the mound is higher.
`east-barrow-way-steps-compare-close`: the rough steps down to the
pit mouth are the same treads cut narrower, between the legacy pit
cover and the ledge's foot, with the ragged-skirt row below them.

**The ways underground are legacy's.** `west-barrow-way-compare-close`
shows the ledge over the west barrow-way; the way itself is under the
cut-away, which `map-shot` does not open. The gates, the pit mouths and
their covers stay legacy and sit on env2's slate without a seam.
`west-pit-before-after-close` and `east-pit-before-after-close` (#5137,
before left, after right): under env2 a pit's steps darken from the rim
to its floor, and its rim carries a lit lip, the ground lifted in its
own hue, on the north and west edges the light falls on.

## Zone and water readability

**Zones.** Both mires are legacy-painted over env2's slate and must
stay the loudest ground. `zone-south-compare-close`,
`zone-north-compare-close`: a dark-green, bubbling bog with its pale
rim, on the slate as it was on the grass, and louder for it, since the
grass was the same hue. Nothing of the zone changed (zone-south window:
env2 23,26,19 against legacy 28,32,21, the slate under its edge a
little darker). It is not the slush of #4813: that is `snow` only.

**Water.** The two bog pools are env2's `pool`, still: a dark deep
tone with a lap and the `rocky` lip of the new `underworld-slate` /
`shore` row, wet stone and no reeds. `pool-south-compare-close`,
`pool-north-compare-close`: legacy's pools are a bright rippled teal;
env2's are dark water that reads as water by its lip and its still
sheen (pool-south window: env2 14,34,42 against legacy 24,48,53). It
is the darker of the two by design, a still pool on a dead moor, and
it is the one body of water on the map that is not a hazard.

## A calm floor: the underworld row tuned

The three underworld materials were in `library.ts` since #3618,
drawn by no map. Under a `MaterialSpread` read (#5037) they were far
from a fight floor:

| Material           | Spread as found | Now  | Jungle Ruins' ground |
| ------------------ | --------------- | ---- | -------------------- |
| `underworld-slate` | 3.54            | 1.13 | 1.13                 |
| `underworld-deck`  | 1.88            | 1.13 | 1.13                 |
| `underworld-wall`  | unchanged       |      |                      |

Both the slate and the deck are walked on, so both take
`hall-flagstone`'s calm tones: secondary within 4 % of the base, the
highlight 4 % up, a thin lit rim on the slabs. The wall stays as it
was: walls are not under characters (architect, 12-11, #5095). The
slate's cracks are turned up (`cracks: 0.45`) and its moss off, so it
is parted by its seams and not by brightness: on a floor whose ambient
is 0x2a3a44 at 0.4, a paler tone would be the one thing that glows.

**The deck, a step down.** The first shots put the env2 deck top a
third brighter than legacy's terrace top over a darker floor
(west-cairn window: 36,47,55 against legacy 27,35,39): at `near` the
ledges were pale cyan plates. The deck material now stands on
`ACT_DECK_STONE.underworld` darkened by 0.18, the palette constant
untouched since legacy draws from it too; the shot window reads
31,40,47, and the lit lip still separates the mound from the floor
at `wide`.

**The roads, the act's own earth.** The two `dirt` pavings took
`hall-earth`, the hall's warm trodden earth, and under the dark
ambient they were two bright brown bands across the moor
(west-road window: 28,30,22 against legacy's 16,18,17), the loudest
ground after the mires. The card allowed one act paving row for this
case: `ActDefinition` gains an optional `paving`, the underworld lays
`dirt: "underworld-earth"`, and `pavingMaterial` asks the act before
the biome, as the deck and the stair do. `underworld-earth` is a cold
dark earth (0x2e2b27), a breath lighter and warmer than the slate,
with `hall-earth`'s calm spread; `west-road-compare-close` now shows
a trodden band the slate breaks into with half-buried split slabs,
and the window reads 18,22,19. Blackwater Ford and Brazen Causeway,
still legacy, will get the same earth when they move to env2.

**The ground cover.** The first shots also had yellow-green tufts and
rosettes scattered over the slate, a meadow's cover on a dead moor.
Those shots predate the developer's act scatter rules by minutes
(the build ran across the merge); the second pass, with
`ACT_SCATTER.underworld` in the build, has `stoneFloor`'s worn
patches, hair cracks and chips only. `pool-south-compare-close` is
the before and after in one window: nothing grows on the slate.

**The three rows.** `materials/transitions.ts`:

- `underworld-slate` / `underworld-earth`: `brokenPaving`, width 36,
  split slabs half buried in the earth, pebbles and a little rubble,
  no grass.
- `underworld-slate` / `shore`: a `rocky` lip of wet stone, no decor,
  no reeds.
- `underworld-slate` / `deck-foot`: a `ragged` skirt of dark earth and
  fallen stone, so a mound is a heap on the moor and not a slab set on
  it.

`materials.test.ts` holds the spread of all three walkable underworld
materials under Jungle Ruins' ground, the three rows' kinds and that
none of them scatters a tuft, and the act paving (`dirt` to the
underworld's earth, `cobbles` to the biome's). The transitions
snapshot updates for Barrow Field and for the four other
underworld-act maps, still legacy, whose bands it digests too.

## The art pass

The shots cost 392 KB together, seventeen webp at quality 80, 23 KB
each on average.

What changed between the first and the second pass, in order of how
loud it was: the roads (a new material and the override), the deck
(one `darker`), the cover (the developer's rules, already on the
branch). What was weighed and left: the rocks. Env2's rock prop in the
underworld's rock tone is a pale hex drum with its slab lines reading
as courses; the ring round the beacon in `beacon-compare-close` is six
of them where legacy had six dark boulders. They are obstacles either
way and they read as obstacles; they do not read as rock. That is the
prop's drawing and the act's rock tone together, not this map's, and
it is listed under the gaps.

## The rubric

Read against Moss Vale's verdict: **better**, **same** or **worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                |
| --- | -------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | better  | `combat-compare-close`: split slate parted by seams and cracks, worn patches, a trodden earth road with broken slabs at its edge; legacy is one dark green with scatter |
| 2   | Walls have thickness and depth?              | same    | `west-cairn-compare-close`, `west-barrow-stair-compare-close`: coursed faces in shade under lit deck lips; stairs as treads                                             |
| 3   | Edges and transitions more natural?          | better  | `west-road-compare-close`: the slate breaks into the earth; `pool-south-compare-close`: a rocky lip; the mounds stand in a ragged skirt                                 |
| 4   | A coherent location?                         | better  | `combat-compare-wide`: one cold dead moor, slate, dark roads, pale mounds, still pools; legacy is a meadow with a cold wash over it                                     |
| 5   | Decorative components more convincing?       | same    | The dead trees, grave slabs and cairns are env2's as on Moss Vale; the bones, chains, urns and banners stay legacy                                                      |
| 6   | A stronger identity?                         | better  | The first act map looks like an act: no other env2 map is this dark or this grey, and the mires are the only green left                                                 |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light as Moss Vale's and Elonian's; the deck is the shared block deck at the act's tone                                                       |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-near`: team colour is the strongest contrast on slate, road and deck alike; the floor's mean is within a few values of legacy's         |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-close`: the shot and the telegraph read on the slate as on the grass                                                                    |
| 3   | Objectives easy to recognise?       | same    | The priest, the shrines and the beacon are the legacy renderer's, unchanged; the beacon's ring is as before, in env2's rocks                            |
| 4   | Readable at normal gameplay zoom?   | better  | `combat-compare-near`: the floor is calmer than legacy's torch-lit grass; the roads are paths, not bands; the mires are the loudest ground              |
| 5   | Elevation changes understandable?   | same    | `west-barrow-stair-compare-close`, `east-barrow-way-steps-compare-close`: mounds and ledges are lit decks with faces; stairs and rough steps are treads |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                      |
| --- | ---------------------------------------------- | ------- | ----------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Materials and rows are data; the props are the tested ones                    |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                             |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Moss Vale                                              |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for barrow-field in CI's render bench (developer's half)      |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` and the env2 cap (developer's half)                   |
| 6   | Works with the existing map format?            | same    | Reads `ascentAct` as the map already declares it                              |
| 7   | New components and materials without the core? | same    | One material, one optional field on the act definition, three rows, two edits |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                                         |
| --- | ----------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | No new component                                                                                                 |
| 2   | Materials reused?                   | better  | The act's ground, wall, deck, stair and paving are one override row every underworld map shares                  |
| 3   | A new biome without a new renderer? | better  | An act is a row over a biome's row; Blackwater Ford and Brazen Causeway get this look by their `ascentAct` alone |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                                                 |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                             |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 slate
- [ ] the two mires line up with env2's slate and read as a bog, not slush
- [ ] the priest's marker at `wide` on the dark floor
- [ ] the barrow-ways: either lever opens its gate without a hitch in env2; inside, nothing on layer 0 shows through, and the cut-away with #5068's zone fade holds from the pit mouths
- [ ] the fifteen lights warm the slate without blowing it out; torches keep their flicker
- [ ] characters over the map at every elevation (ADR-0061)
- [ ] reduced motion: the pools follow env2's water rule, the dead trees stand still
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- Env2's rock prop in the underworld's rock tone reads as a coursed
  stone drum, not a boulder (`beacon-compare-close`). The next step is
  a boulder drawing for the act, or a darker act rock tone for props,
  for every underworld map at once, not a per-map special case.
- The pools are darker than legacy's bright teal: `pool`'s shared deep
  tone against slate. They are water at every zoom; if play wants them
  louder, the step is `SHARED.deep`, for every env2 map.
- The barrow-ways are shot from above only: `map-shot` has no lever and
  does not open the cut-away.
- The legacy decor on the slate, bones, chains, urns, banners, cobwebs
  and gratings, is mixed art beside env2's dead trees and cairns; the
  bone scatter and the ash drift are the most visible of it.
- The floor is a few values darker than legacy's open grass at every
  zoom; the fight's colours keep their contrast, but a player used to
  legacy will find the map darker.
