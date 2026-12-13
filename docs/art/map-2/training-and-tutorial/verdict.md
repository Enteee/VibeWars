# Map Rendering 2.0, Phase 8.26: the five training maps and the tutorial on env2, the verdict (#5204)

The six maps Phase 8 missed, because they are not in
`packages/game-maps/maps/`: the five training maps in
`packages/game-maps/training/` and the tutorial in
`packages/game-maps/tutorial/`. The developer's half switches the six
to env2 in play, teaches the tools the two folders, adds the tests and
reports the tutorial's load numbers; this is the asset-designer's half:
the check of training-wilds' zone gallery and of the tutorial, the
shots, and the rubric read against each biome's production verdict:
training-field and training-wilds against Moss Vale
([../moss-vale/verdict.md](../moss-vale/verdict.md)), the two halls
against Sunken Bastion
([../sunken-bastion/verdict.md](../sunken-bastion/verdict.md)),
training-heights against Broken Tower
([../broken-tower/verdict.md](../broken-tower/verdict.md)) and the
tutorial against Ember Pits
([../ember-pits/verdict.md](../ember-pits/verdict.md)).

No new material, component or transition row: the six draw with their
biome's rows as the production maps do. `map.json` is untouched.

## The shots

All by `scripts/assets/map-shot.mjs <id> <dir> --compare`, legacy left
and env2 right, `VIBEWARS_BENCH_REFERENCE=1`, no splash. Every file is
webp at quality 80; the 33 files are 1.0 MB together.

```sh
company heavy node scripts/assets/map-shot.mjs <id> <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs <id> <dir> --compare --at <x>,<y> --zoom close
```

The fight, `--combat --zoom all` on each id:

| Id                 | `close`                                                                                  | `near`                                                                                 | `wide`                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `training-field`   | [training-field-combat-compare-close.webp](training-field-combat-compare-close.webp)     | [training-field-combat-compare-near.webp](training-field-combat-compare-near.webp)     | [training-field-combat-compare-wide.webp](training-field-combat-compare-wide.webp)     |
| `training-hall`    | [training-hall-combat-compare-close.webp](training-hall-combat-compare-close.webp)       | [training-hall-combat-compare-near.webp](training-hall-combat-compare-near.webp)       | [training-hall-combat-compare-wide.webp](training-hall-combat-compare-wide.webp)       |
| `training-pillars` | [training-pillars-combat-compare-close.webp](training-pillars-combat-compare-close.webp) | [training-pillars-combat-compare-near.webp](training-pillars-combat-compare-near.webp) | [training-pillars-combat-compare-wide.webp](training-pillars-combat-compare-wide.webp) |
| `training-heights` | [training-heights-combat-compare-close.webp](training-heights-combat-compare-close.webp) | [training-heights-combat-compare-near.webp](training-heights-combat-compare-near.webp) | [training-heights-combat-compare-wide.webp](training-heights-combat-compare-wide.webp) |
| `training-wilds`   | [training-wilds-combat-compare-close.webp](training-wilds-combat-compare-close.webp)     | [training-wilds-combat-compare-near.webp](training-wilds-combat-compare-near.webp)     | [training-wilds-combat-compare-wide.webp](training-wilds-combat-compare-wide.webp)     |
| `tutorial-canyon`  | [tutorial-canyon-combat-compare-close.webp](tutorial-canyon-combat-compare-close.webp)   | [tutorial-canyon-combat-compare-near.webp](tutorial-canyon-combat-compare-near.webp)   | [tutorial-canyon-combat-compare-wide.webp](tutorial-canyon-combat-compare-wide.webp)   |

The places the card asks for, and the ones the check needed:

| What                                                            | Id                 | Where (`--at`) | Zoom    | Shot                                                                                                                       |
| --------------------------------------------------------------- | ------------------ | -------------- | ------- | -------------------------------------------------------------------------------------------------------------------------- |
| the north row: vent, gas spout, two rockfalls, lava, fog, steps | `training-wilds`   | 260,110        | `close` | [training-wilds-wilds-north-row-compare-close.webp](training-wilds-wilds-north-row-compare-close.webp)                     |
| the west column: spring, stream, grove                          | `training-wilds`   | 130,355        | `close` | [training-wilds-wilds-west-column-compare-close.webp](training-wilds-wilds-west-column-compare-close.webp)                 |
| the south hazards: mire, foul water, tainted water, basin pool  | `training-wilds`   | 540,600        | `close` | [training-wilds-wilds-south-hazards-compare-close.webp](training-wilds-wilds-south-hazards-compare-close.webp)             |
| the ridge: scorched lane, draining spire, the terrace           | `training-wilds`   | 640,300        | `close` | [training-wilds-wilds-ridge-compare-close.webp](training-wilds-wilds-ridge-compare-close.webp)                             |
| the whole gallery                                               | `training-wilds`   | 600,400        | `near`  | [training-wilds-wilds-near-compare-near.webp](training-wilds-wilds-near-compare-near.webp)                                 |
| the bridge, stairs 1>2 west, stairs 2>3, the platform           | `training-heights` | 540,380        | `close` | [training-heights-heights-bridge-stairs-compare-close.webp](training-heights-heights-bridge-stairs-compare-close.webp)     |
| the west pit and its rough steps 0>1                            | `training-heights` | 560,560        | `close` | [training-heights-heights-pits-steps-compare-close.webp](training-heights-heights-pits-steps-compare-close.webp)           |
| the whole of training-heights                                   | `training-heights` | 600,400        | `near`  | [training-heights-heights-near-compare-near.webp](training-heights-heights-near-compare-near.webp)                         |
| the first landing, where the tutorial starts                    | `tutorial-canyon`  | 1100,3480      | `close` | [tutorial-canyon-tutorial-first-landing-compare-close.webp](tutorial-canyon-tutorial-first-landing-compare-close.webp)     |
| the first boulder run                                           | `tutorial-canyon`  | 1860,3420      | `close` | [tutorial-canyon-tutorial-rockfall-compare-close.webp](tutorial-canyon-tutorial-rockfall-compare-close.webp)               |
| the lower gorge: pit edge and lava                              | `tutorial-canyon`  | 1200,3100      | `close` | [tutorial-canyon-tutorial-gorge-lava-edge-compare-close.webp](tutorial-canyon-tutorial-gorge-lava-edge-compare-close.webp) |
| the north lava's edge and the wash pool                         | `tutorial-canyon`  | 2600,1800      | `close` | [tutorial-canyon-tutorial-north-lava-pool-compare-close.webp](tutorial-canyon-tutorial-north-lava-pool-compare-close.webp) |
| the bad ground: molten and mire                                 | `tutorial-canyon`  | 6700,2800      | `close` | [tutorial-canyon-tutorial-bad-ground-compare-close.webp](tutorial-canyon-tutorial-bad-ground-compare-close.webp)           |
| the hall and its teleport                                       | `tutorial-canyon`  | 1650,2000      | `near`  | [tutorial-canyon-tutorial-hall-near-compare-near.webp](tutorial-canyon-tutorial-hall-near-compare-near.webp)               |
| the canyon at `wide`                                            | `tutorial-canyon`  | 4200,2500      | `wide`  | [tutorial-canyon-tutorial-wide-compare-wide.webp](tutorial-canyon-tutorial-wide-compare-wide.webp)                         |

The fight is the seeded bot fight from `--tick 400`, on the first frame
with a shot in the air and a telegraph on the ground; the tutorial's
lands at 6510,3101, between the hall's east door and the bad ground.
No `--reduced-motion` still: none of the six has motes or a light
shaft.

## Six maps, four biomes, nothing new

Each of the six draws with its biome's row of `materials/biomes.ts`
and with the transition rows the production maps of that biome already
use. Nothing was added for them, and the check below is whether that
is enough.

| Id                 | Biome      | Floor on env2                                                             | Reads like                            |
| ------------------ | ---------- | ------------------------------------------------------------------------- | ------------------------------------- |
| `training-field`   | `wilds`    | `meadow`: mossy earth, dark blotches, a few tufts; a coursed wall north   | Moss Vale's meadow, by night          |
| `training-hall`    | `hall`     | `hall-flagstone`: warm brown flags between coursed walls with torches     | Sunken Bastion's hall                 |
| `training-pillars` | `hall`     | as `training-hall`, with the eight pillars as coursed stone blocks        | Sunken Bastion's hall                 |
| `training-heights` | `heights`  | `weathered-slab`: dark slate, the bridge and platform as lit stone decks  | Broken Tower's slate                  |
| `training-wilds`   | `wilds`    | `meadow`, with the terrace as a coursed deck and the rocks as stone piers | Moss Vale, with every zone kind on it |
| `tutorial-canyon`  | `volcanic` | `lava-crust` and `cinder-earth`, the hall in `hall-flagstone`             | Ember Pits, darker                    |

- **`training-field`** (`combat-compare-near`, `combat-compare-wide`):
  legacy's flat dirt becomes the meadow. The 33 decor stay where they
  are; the dummies, the figures and their bars are the highest contrast
  on the frame on both halves. The north wall is a coursed face with a
  shadow under it where legacy drew a slat bar.
- **The two halls** (`training-hall-combat-compare-close`,
  `training-pillars-combat-compare-near`): warm flags under the torches,
  the walls coursed with a lit top, the iron gratings and the plaques
  where they were. The pillars are square coursed blocks with a shadow
  to the south-east, where legacy drew flat grey boxes. See the gaps:
  env2 draws boulders outside the east wall of each hall.
- **`training-heights`** (`heights-near`, `heights-bridge-stairs`,
  `heights-pits-steps`): the slate floor is darker than legacy's grey
  and reads as stone, the `bridge-stone` deck is large slabs with a
  coursed south face, the `platform` a lit top on a coursed face, and
  the five transitions are stairs with treads. The four pools lose
  legacy's hexagon and caustics for env2's teal with a shelf at the rim.
  The two pits are dark hollows with their rough steps lit.
- **`training-wilds`**: the zone gallery, below.
- **`tutorial-canyon`**: below.

## The zone gallery: training-wilds

One of every zone kind, all legacy-painted, on env2's meadow and
terrace. Each must still read as itself. The map is lit by night with
rain on both halves, so every zone is read against a dark ground on
both.

| Zone                                    | Where     | Legacy                                 | env2                                                                                                                 |
| --------------------------------------- | --------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `vent`, `gas-spout`, `rockfall` (two)   | north row | ring, orb, rock pile, rolling rocks    | the same paints on the mossy earth; the rolling rocks' ring and the vent's frame are the brightest things in the row |
| `molten` (north lava)                   | north row | orange plate on brown                  | the same orange plate; the earth's blotches do not touch its edge                                                    |
| `toxic-fog` (north fog)                 | north row | green haze                             | the same green haze; it reads against the darker meadow at least as well                                             |
| `spring`, `grove`                       | west      | cyan and green blobs on the stream     | the same blobs; the stream between them is env2's shore track, a lighter band on the earth                           |
| `mire`, `foul-water`, `tainted-water`   | south     | olive, green and teal blocks           | the same blocks; the olive mire is the darkest of the three on both halves, as on every wilds map                    |
| `scorched` (the lane), `draining-spire` | the ridge | charred lane with a crack, a grey ring | the same, on the coursed terrace deck; the crack's orange is the only warm thing on the ridge                        |
| the two pools (`stream`, `basin-pool`)  | west, pit | hexagon with caustics                  | env2's teal in a dark hollow, soft-edged; the basin pool sits in its pit with no rim and no cut-out, see below       |

**No `meadow` × `shore` row, and none is needed.** The card allowed one
if the pools looked cut out. On `wilds-south-hazards` the basin pool
sits inside the pit, on the pit's earth, with a soft dark halo; on
`wilds-west-column` the stream is a band a step lighter than the earth
with a feathered edge. Neither is a hard cut, so the row stays
unwritten, as the architect asked.

## The tutorial

The largest map in the game, drawn at night under a low ambient, on
both halves. What the player must find:

- **The first landing** (`tutorial-first-landing`): the start's `dirt`
  pad is `cinder-earth`, a step lighter than the crust around it, and
  the guide markers are rings of light on it on both halves. Nothing
  env2 draws competes with the rings.
- **The boulder runs** (`tutorial-rockfall`): the three `rockfall`
  zones and the clearing's are legacy-painted, the same on both halves,
  on a crust that is darker than legacy's dirt. They are as loud as they
  were.
- **The bad ground** (`tutorial-bad-ground`): the `molten` plate is the
  brightest thing in its frame on both halves and the `mire` beside it
  the darkest; "Mud slows you. Lava burns." reads on env2 as on legacy.
- **The hall** (`tutorial-hall-near`): warm flags between coursed walls
  where legacy had dark grey cobbles. The teleport pad is legacy art on
  both.
- **The gorges** (`tutorial-gorge-lava-edge`, `combat-compare-wide`):
  the two pits are dark hollows on both halves. Their floors are `lava`
  paving, which the `volcanic` row maps to `lava-crust`: on env2 the
  gorge floor is a band of dark plates with a red seam, where legacy
  painted a band of glowing lava. The pit's edge is as sharp as it was
  and its hollow as dark; what is lost is the reason the drop kills.
  The tutorial is the only map with `lava` paving. Filed as #5211, a glowing stream a step below the molten zone; not
  changed here, since the card adds no material.
- **The wide shot** (`tutorial-wide`, `combat-compare-wide`): at `wide`
  the canyon is wall mass and three cinder tracks on both halves; the
  tracks are a step lighter on env2 and the wall tops are the biome's
  voronoi crust instead of legacy's hex rubble.

## The rubric

Read against each biome's production verdict: **better**, **same** or
**worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                      |
| --- | -------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | better  | `training-field-combat-compare-near`, `training-hall-combat-compare-close`: meadow and flags where legacy had flat dirt and flat grey cobbles |
| 2   | Walls have thickness and depth?              | better  | `training-hall-combat-compare-close`, `heights-bridge-stairs`: coursed faces with a lit top; the bridge and the terrace have a south face     |
| 3   | Edges and transitions more natural?          | same    | `wilds-south-hazards`: the pools sit in soft hollows; the pit edges are as hard as legacy's. No new row                                       |
| 4   | A coherent location?                         | same    | Each of the six reads as its biome's production map; the tutorial's hall reads as a hall in a canyon                                          |
| 5   | Decorative components more convincing?       | same    | The decor is unchanged and reused; the pillars and the terrace's rocks are coursed stone instead of flat boxes                                |
| 6   | A stronger identity?                         | same    | They are training rooms and a tutorial; they look like their biomes, which is all they should                                                 |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light as the four reference verdicts                                                                                |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                     |
| --- | ----------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | Every `combat-compare-near`: team colour and the bars are the strongest contrast on all six                                                  |
| 2   | Projectiles and telegraphs visible? | same    | `training-wilds-combat-compare-close`, `tutorial-canyon-combat-compare-close`: the shot and the telegraph read on the earth and on the crust |
| 3   | Objectives easy to recognise?       | same    | The dummies, the guide rings and the targets are legacy art on both halves                                                                   |
| 4   | Readable at normal gameplay zoom?   | same    | Every `combat-compare-near`; the one loss is the gorge floor, below                                                                          |
| 5   | Elevation changes understandable?   | better  | `heights-near`, `wilds-ridge`: a deck has a face and a shadow; stairs have treads; the pits are hollows                                      |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                               |
| --- | ---------------------------------------------- | ------- | -------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | The bench build; the developer's half holds the sheet tests                            |
| 2   | Gameplay systems unchanged?                    | same    | No `map.json` edit; zones, pits, decks and water are the same bytes                    |
| 3   | Static rendering efficient?                    | same    | The developer's half reports the tutorial's first view, first paint and load frame p95 |
| 4   | Dynamic rendering bounded?                     | same    | Nothing animated was added                                                             |
| 5   | Memory acceptable?                             | same    | The developer's half; the tutorial is 8400 wide and the number is theirs to report     |
| 6   | Works with the existing map format?            | same    | Six maps outside `maps/`, drawn with no change to their files                          |
| 7   | New components and materials without the core? | same    | None added                                                                             |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                             |
| --- | ----------------------------------- | ------- | -------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | Nothing new                                                          |
| 2   | Materials reused?                   | better  | Six maps on four existing biome rows and nothing else                |
| 3   | A new biome without a new renderer? | same    | No new biome                                                         |
| 4   | Map designers control composition?  | same    | The maps are untouched                                               |
| 5   | Responsibilities separated?         | same    | The developer's half switches and tests; this half checks and shoots |

## The playthrough checklist (QA)

To be checked in the training lobby for each of the five, and in the
tutorial from its start, once more with `prefers-reduced-motion`. The
shots cover the first three only in part.

- [ ] the training panel's targets and the dummies on every training map, found and hit at the fight's zoom
- [ ] training-wilds: every zone kind reads as itself in play, with its effect, on the meadow and on the terrace
- [ ] training-wilds: the basin pool and the stream read as water in play (no `meadow` × `shore` row)
- [ ] training-heights: the bridge, the platform and the five stairs climbed; nothing on L0 shows through the decks except in the two pits
- [ ] the tutorial from the start: every guide marker, prompt and objective found as fast as on legacy
- [ ] the tutorial's gorges: a player sees the drop before stepping into it, with the floor now dark crust (see gaps)
- [ ] the tutorial's boulder runs and bad ground: the rockfall and the molten plate are the loudest ground in play
- [ ] the tutorial's drawbridge and teleport at either state
- [ ] friend blue and foe red at `wide` on the meadow, the flags, the slate and the crust
- [ ] the two halls: the boulders outside the east wall (see gaps) do not show in play through the fog of war
- [ ] reduced motion: nothing on the six animates except water, which follows env2's water rule

## Known gaps

- **The tutorial's gorge floors lose their glow: #5211, studied and fixed in [lava-streams.md](lava-streams.md).** The two pits'
  floors are `lava` paving, which the `volcanic` row of
  `materials/biomes.ts` maps to `lava-crust`, so env2 draws them as
  dark plates with a red seam where legacy painted glowing lava
  (`tutorial-gorge-lava-edge`, `combat-compare-wide`). The pits read as
  pits; the fall reads as a fall and not as a burn. The tutorial is the
  only map with `lava` paving. Not accepted as it is: the architect
  filed #5211 for a glowing stream, a step below the molten zone, with
  the study on the asset-designer. Out of this card.
- **Boulders outside the halls' east wall.** On `training-hall` and
  `training-pillars` env2 draws a run of grey boulders against the void
  along the east wall and under the south-east corner
  (`training-hall-combat-compare-wide`). The maps' decor is all inside
  the walls, so these are the renderer's; legacy drew nothing there.
  Harmless in the shots, since nothing is played there. developer@2
  found them: scatter cells running past the map edge; PR 5210 refuses
  placements past the map rect.
- **The night.** Five of the six are lit by night with a low ambient on
  both halves; env2's meadow and slate are darker than legacy's dirt and
  grey under it, and the training panel's targets are the thing to
  check in play, not on the shots.
- **The pools lose legacy's caustics.** As on every env2 map: still
  teal with a shelf at the rim. A water decision, out of this card.
