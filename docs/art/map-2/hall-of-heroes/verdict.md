# Map Rendering 2.0, Phase 8.25: the Hall of Heroes in play, the verdict (#5202)

The last map on legacy, and the fourth under the **heavenly** act after
the Warden's Gallery
([../wardens-gallery/verdict.md](../wardens-gallery/verdict.md)),
Threefold Keep ([../threefold-keep/verdict.md](../threefold-keep/verdict.md))
and the Brazen Causeway
([../brazen-causeway/verdict.md](../brazen-causeway/verdict.md)). It is
one floor in three modes, `hall-of-heroes-capture`, `hall-of-heroes-king`
and `hall-of-heroes-relic`: the walls, decks, pavings, transitions, pits,
tunnels, water and dropOffs are the same bytes in the three `map.json`s,
so one verdict covers them and the spot shots are on `king` unless the
table says otherwise. It is the hall biome under the heavenly act, the
Warden's Gallery's pairing, so nothing is new in the renderer: the floor
is `heavenly-marble`, the nine walls `heavenly-wall`, and the three
`flagstones` courts, the plinth, the dais and the 21 stairs resolve to
`heavenly-deck`. The developer's half switches the three ids to env2 in
play, adds the tests, checks the act's scatter against the clearances on
all three modes and measures the maps on the CI bench; this is the
asset-designer's half: the heavenly rows checked on the summit floor,
the nine dropOff edges, the three crypts' wells and mouths and the 63
decor on marble looked at, the shots made and the rubric read against
the Warden's Gallery's.

The verdict: the heavenly rows hold on the summit. The marble, the
courts, the plinth, the dais and the stairs read **better** than legacy's
grey dirt, slat stairs and flat slabs; the fight reads the **same** on
the tan deck and the cream in all three modes, with the third team's
yellow as clear as blue and red. No row looked wrong on this floor and
nothing went to the architect. It reads as the summit of the climb: the
plinth carries the dais a level higher than anything on the Warden's
Gallery, each step up has a coursed face and a sun shadow, and the
altar sits in the light shaft on the one floor in the act with two
levels of deck above the marble. Two things are as on the earlier
heavenly maps and are not raised again: the dais on the plinth is deck
on deck, told apart by its face and shadow and not by a floor change,
the pattern accepted on Threefold Keep; the three pools are env2's dark
shared water, the Warden's Gallery's known gap. No row is worse.

## The shots

All by `scripts/assets/map-shot.mjs <id> <dir> --compare`, legacy left
and env2 right, `VIBEWARS_BENCH_REFERENCE=1`, no splash. Every file is
webp at quality 80; the 33 files are 1.8 MB together.

The fight, `--combat --zoom all` on each id, `--reduced-motion` for the
still:

| Zoom          | `king`                                                                                                   | `capture`                                                                                            | `relic`                                                                                          |
| ------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `close`       | [hall-of-heroes-king-combat-compare-close.webp](hall-of-heroes-king-combat-compare-close.webp)           | [hall-of-heroes-capture-combat-compare-close.webp](hall-of-heroes-capture-combat-compare-close.webp) | [hall-of-heroes-relic-combat-compare-close.webp](hall-of-heroes-relic-combat-compare-close.webp) |
| `near`        | [hall-of-heroes-king-combat-compare-near.webp](hall-of-heroes-king-combat-compare-near.webp)             | [hall-of-heroes-capture-combat-compare-near.webp](hall-of-heroes-capture-combat-compare-near.webp)   | [hall-of-heroes-relic-combat-compare-near.webp](hall-of-heroes-relic-combat-compare-near.webp)   |
| `wide`        | [hall-of-heroes-king-combat-compare-wide.webp](hall-of-heroes-king-combat-compare-wide.webp)             | [hall-of-heroes-capture-combat-compare-wide.webp](hall-of-heroes-capture-combat-compare-wide.webp)   | [hall-of-heroes-relic-combat-compare-wide.webp](hall-of-heroes-relic-combat-compare-wide.webp)   |
| `near`, still | [hall-of-heroes-king-combat-compare-near-still.webp](hall-of-heroes-king-combat-compare-near-still.webp) |                                                                                                      |                                                                                                  |

The spots, `--at x,y`:

| What                                                            | Id        | Where (`--at`) | Zoom    | Shot                                                                                                                                         |
| --------------------------------------------------------------- | --------- | -------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| the dais on the plinth: six 2>3 stairs, the altar's light shaft | `king`    | 2500,2200      | `near`  | [hall-of-heroes-king-dais-near-compare-near.webp](hall-of-heroes-king-dais-near-compare-near.webp)                                           |
| the north court and the north colonnade                         | `king`    | 2500,800       | `near`  | [hall-of-heroes-king-north-court-near-compare-near.webp](hall-of-heroes-king-north-court-near-compare-near.webp)                             |
| the south-east mire                                             | `king`    | 4330,1530      | `close` | [hall-of-heroes-king-south-east-mire-compare-close.webp](hall-of-heroes-king-south-east-mire-compare-close.webp)                             |
| the south-east spring                                           | `king`    | 4340,2460      | `close` | [hall-of-heroes-king-south-east-spring-compare-close.webp](hall-of-heroes-king-south-east-spring-compare-close.webp)                         |
| the hall at `wide`                                              | `king`    | 2500,2200      | `wide`  | [hall-of-heroes-king-hall-wide-compare-wide.webp](hall-of-heroes-king-hall-wide-compare-wide.webp)                                           |
| the dais' north half, its north stair 2>3, two L3 wall pillars  | `king`    | 2500,2000      | `close` | [hall-of-heroes-king-dais-north-stair-altar-compare-close.webp](hall-of-heroes-king-dais-north-stair-altar-compare-close.webp)               |
| the dais' east stairs 2>3 and the plinth's east dropOff         | `king`    | 3000,2250      | `close` | [hall-of-heroes-king-dais-east-stairs-dropoff-compare-close.webp](hall-of-heroes-king-dais-east-stairs-dropoff-compare-close.webp)           |
| the north-east crypt well, its 0>1 stair, the 1>2 plinth stair  | `king`    | 2860,1710      | `close` | [hall-of-heroes-king-north-east-plinth-stair-well-compare-close.webp](hall-of-heroes-king-north-east-plinth-stair-well-compare-close.webp)   |
| the plinth's north-west dropOff edge onto the marble            | `king`    | 2320,1528      | `close` | [hall-of-heroes-king-north-plinth-dropoff-compare-close.webp](hall-of-heroes-king-north-plinth-dropoff-compare-close.webp)                   |
| the east gallery stair 1>2 and a brazier                        | `king`    | 3800,1450      | `close` | [hall-of-heroes-king-east-gallery-stair-compare-close.webp](hall-of-heroes-king-east-gallery-stair-compare-close.webp)                       |
| the north court's edge into the marble, and its lever           | `king`    | 2400,880       | `close` | [hall-of-heroes-king-north-court-edge-lever-compare-close.webp](hall-of-heroes-king-north-court-edge-lever-compare-close.webp)               |
| the north-east crypt mouth and its brazier; the gate is on L0   | `king`    | 3400,841       | `close` | [hall-of-heroes-king-north-east-crypt-mouth-gate-compare-close.webp](hall-of-heroes-king-north-east-crypt-mouth-gate-compare-close.webp)     |
| the west crypt mouth and its brazier; the gate is on L0         | `king`    | 637,2060       | `close` | [hall-of-heroes-king-west-crypt-mouth-gate-compare-close.webp](hall-of-heroes-king-west-crypt-mouth-gate-compare-close.webp)                 |
| the north pool                                                  | `king`    | 3111,332       | `close` | [hall-of-heroes-king-north-pool-compare-close.webp](hall-of-heroes-king-north-pool-compare-close.webp)                                       |
| the north spring                                                | `king`    | 1792,433       | `close` | [hall-of-heroes-king-north-spring-compare-close.webp](hall-of-heroes-king-north-spring-compare-close.webp)                                   |
| the north mire                                                  | `king`    | 1009,949       | `close` | [hall-of-heroes-king-north-mire-compare-close.webp](hall-of-heroes-king-north-mire-compare-close.webp)                                       |
| the south-east colonnade, the court's edge and its lever        | `king`    | 3540,2650      | `close` | [hall-of-heroes-king-south-east-colonnade-lever-compare-close.webp](hall-of-heroes-king-south-east-colonnade-lever-compare-close.webp)       |
| the south gallery's west stair 1>2 and the south-west mire      | `king`    | 2250,3950      | `close` | [hall-of-heroes-king-south-gallery-west-stair-mire-compare-close.webp](hall-of-heroes-king-south-gallery-west-stair-mire-compare-close.webp) |
| the east tree, two crates, a fern and a chain pile on marble    | `king`    | 3997,1027      | `close` | [hall-of-heroes-king-east-tree-crates-compare-close.webp](hall-of-heroes-king-east-tree-crates-compare-close.webp)                           |
| the west tree and crates by the west wall                       | `king`    | 650,1500       | `close` | [hall-of-heroes-king-west-crates-tree-compare-close.webp](hall-of-heroes-king-west-crates-tree-compare-close.webp)                           |
| the east capture point on the gallery, its dropOff below        | `capture` | 3495,1625      | `close` | [hall-of-heroes-capture-east-capture-point-dropoff-compare-close.webp](hall-of-heroes-capture-east-capture-point-dropoff-compare-close.webp) |
| the north relic spawn, a wall stub and the north pool           | `relic`   | 2990,330       | `close` | [hall-of-heroes-relic-north-relic-spawn-pool-compare-close.webp](hall-of-heroes-relic-north-relic-spawn-pool-compare-close.webp)             |

Against the Warden's Gallery, env2 only, the same `near` zoom: the Hall
of Heroes' dais on its plinth (left) beside the Warden's Gallery's great
plinth (right), the #5174 shot:
[hall-of-heroes-and-wardens-gallery-plinths-near.webp](hall-of-heroes-and-wardens-gallery-plinths-near.webp).

`--at` moves the camera only, so a shot over a crypt shows the L1 floor
over it; the cut-away opens for a player below. The three gates, their
levers' effect, the ghost, the relics and the objective markers at rest
are in play only, so the checklist leaves them to QA.

## One floor, three modes

The three `map.json`s differ in `mode`, `objectives`, `spawnPoints` and
`ghostLevel` only. The combat shots show the modes' own things on the
one floor: `king`'s altar in the dais' light shaft and its ghost spawns
on the marble; `capture`'s four points, two on the galleries, one on the
south court and the altar's own on the dais, and its three shrines by
the courts; `relic`'s three spawns by the pools and its altar. All of
them are legacy markers on both halves, and they sit on the same
grounds under both renderers, so a reader of one mode's verdict has
read the three.

## The heavenly rows on the summit floor

- **The marble** (`north-east-crypt-mouth-gate`, `east-tree-crates`,
  `north-plinth-dropoff`): the Warden's Gallery's cream plates with
  hairline joints, the act's scatter on it, a sun shadow under every
  prop. The same floor as the three heavenly maps before it, at every
  zoom; at `close` it is the plate web and not cut slabs, the Warden's
  Gallery's known gap.
- **The courts** (`north-court-edge-lever`, `north-court-near`,
  `south-east-colonnade-lever`): the three `flagstones` courts are the
  act's deck stone laid as a floor, a step darker than the marble, and
  edged into it by #5174's broken-paving row: split slabs and grit along
  the court's edge, where legacy drew a hard line between grey dirt and
  square slabs. The north court's lever stands on it with its own
  contact shadow.
- **The plinth** (`dais-near`, `north-plinth-dropoff`,
  `dais-east-stairs-dropoff`, `east-capture-point-dropoff`): the
  `terrace` on L2 is the deck stone with its slab pattern. Its south and
  diagonal edges have a coursed face under a lit lip and a long sun
  shadow onto the marble, the nine dropOffs among them. A north edge
  faces away from the camera and is the lip alone, the thin pale line
  the dropOff rim draws, as accepted on Threefold Keep's tower; the sun
  at 65° cannot put a face there. Legacy's plinth is grey dirt with
  no face at all.
- **The dais** (`dais-near`, `dais-north-stair-altar`,
  `combat-compare-wide`): the `platform` on L3 is the same deck stone on
  the plinth's deck stone. It is told apart by its octagon's coursed
  faces and shadows on the south edges and by the six 2>3 stairs, not by
  a floor change; at `near` and `wide` the dais is read at once, at
  `close` its north edge is a line, as on the plinth. The six L3
  `heavenly-wall` pillars round the altar are coursed stone blocks with
  a lit top, where legacy had tan boxes. The altar's light shaft is the
  brightest thing on the map on both halves.
- **The stairs** (`east-gallery-stair`, `south-gallery-west-stair-mire`,
  `north-east-plinth-stair-well`, `dais-east-stairs-dropoff`): all 21
  are the act's tan deck-stone steps over a coursed riser face, the six
  2>3 and the nine 1>2 read as ways up from the floor below, and the
  six 0>1 down the crypt wells are the same steps falling into a pit.
  Legacy's are grey slat bars.
- **The walls** (`north-relic-spawn-pool`, `west-crates-tree`): the two
  L1 walls and the L2 wall are the act's coursed tan stone; the rock
  field outside the east wall is the same on both halves and is not a
  heavenly row.

## Zone and water readability

The three `mire`s and the three `spring`s are legacy-painted on both
halves; the three pools are env2's water.

| Mode      | Zone or water                       | Legacy                     | env2                                                                                                                                       |
| --------- | ----------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `king`    | `mire` (`north-mire`)               | olive blotch on dark grass | the same blotch on cream marble: the darkest ground on the map, louder than on legacy (`south-gallery-west-stair-mire`, `south-east-mire`) |
| `king`    | `spring` (`north-spring`)           | cyan pool on grass         | the same cyan pool on the cream, the most saturated thing in frame; the floor is neither (`south-east-spring`)                             |
| `king`    | pools (`north-pool`)                | pale cyan sheet            | env2's teal in a dark hollow: water on marble at every zoom, darker than legacy's, the shared water look                                   |
| `capture` | the same six zones, the three pools | as `king`                  | as `king`: the capture rings and shrines are legacy on both halves (`capture-combat-compare-wide`, on the south court)                     |
| `relic`   | the same six zones, the three pools | as `king`                  | as `king`: the relic spawns by the pools and the altar are legacy on both halves (`north-relic-spawn-pool`, `relic-combat-compare-wide`)   |

## The crypts, the gates and the decor on marble

- **The six pits** (`north-east-plinth-stair-well`,
  `north-east-crypt-mouth-gate`, `west-crypt-mouth-gate`): the wells and
  mouths are legacy's framed hatches with their slat stairs on both
  halves. Through a well env2 shows the crypt's cream marble under the
  indoor ambient, where legacy showed its dark; the crypt covers are env2
  ground with the floor's scatter on them (#5094).
- **The three gates and their levers** are on L0 inside the crypts, under
  the covers, so no spot shot shows a door; the levers on L1 are legacy
  on both halves with a contact shadow on the deck.
- **The three colonnades** (`south-east-colonnade-lever`): legacy's tan
  bar on both halves, over the court's edge.
- **The decor.** The 18 crates, 3 braziers, bones, urns, chains, the
  grave slab, the skull and the broken sword are legacy on both halves
  and sit on the cream with their own contact shadows, as on the
  Warden's Gallery. The 3 trees and 6 ferns are env2's: a round green
  canopy on a trunk with a sun shadow, a fern tuft beside it, where
  legacy's tree was a flat disc over an ellipse. A tree on white marble
  at the summit reads as odd, not wrong, exactly as the Warden's
  Gallery's four did; nothing here is out of place enough to move.
- **The lights.** The 3 braziers clip the marble to near white within
  their radius on both halves (`west-crypt-mouth-gate`); the light
  shafts over the altar and the courts and the motes are legacy on both.

## Against the Warden's Gallery

`hall-of-heroes-and-wardens-gallery-plinths-near`: the same deck stone,
the same coursed face and shadow, the same cream round them. The Hall of
Heroes' plinth is wider and carries the dais on top; the Gallery's is one
level with its two stairs and four torches. Side by side the Hall reads
as the grander floor of the two by the second level and the octagon, and
as the same act by everything else.

## The rubric

Read against the Warden's Gallery's rubric (the same rows and the same
biome). **better**, **same** or **worse** is env2 against legacy on this
map.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                   |
| --- | -------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | better  | `east-tree-crates`, `north-court-edge-lever`: pale marble plates with hairline joints; the courts a laid deck stone; legacy's floor is a grey dirt noise                   |
| 2   | Walls have thickness and depth?              | better  | `dais-east-stairs-dropoff`, `south-gallery-west-stair-mire`: a coursed face under a lit lip and a sun shadow on every south edge of the plinth, the dais and the galleries |
| 3   | Edges and transitions more natural?          | better  | `south-east-colonnade-lever`, `north-court-near`: the courts break into the marble as split slabs and grit; the pools sit in a dark hollow; legacy's are hard lines        |
| 4   | A coherent location?                         | better  | `hall-wide`, `combat-compare-wide`: one cream floor, three tan courts, a tan plinth with a dais on it, under one high sun; legacy mixes dirt, grass, slabs and slat bars   |
| 5   | Decorative components more convincing?       | same    | Crates, braziers, bones, urns and chains are legacy on both halves; env2's trees and ferns carry a sun shadow where legacy's did not                                       |
| 6   | A stronger identity?                         | same    | Cream marble and tan deck stone say heavenly at a glance, and a dais on a plinth in a light shaft says the Hall of Heroes on both halves                                   |
| 7   | Art style consistent?                        | same    | The legacy props, zones, pits, markers and shafts sit on env2's marble as they do on the Warden's Gallery                                                                  |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                            |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `king-combat-compare-close`, `-near`, `-wide`: blue, red and the third team's yellow, bars and icons read the same on the tan deck and the cream in all three modes |
| 2   | Projectiles and telegraphs visible? | same    | `king-combat-compare-close`: the telegraph rings and the block or dodge text read the same on both halves                                                           |
| 3   | Objectives easy to recognise?       | same    | `capture-combat-compare-wide`: the capture ring on the south court; `relic-combat-compare-wide`: the altar on the dais; both legacy markers, found at once          |
| 4   | Readable at normal gameplay zoom?   | same    | `king-combat-compare-near`: the dais, its stairs, the pillars and the fight read as on legacy                                                                       |
| 5   | Elevation changes understandable?   | same    | `dais-near`, `east-gallery-stair`: the 21 stairs are steps over a riser, the plinth and the dais have faces and shadows; legacy's slat bars were as clear           |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                                          |
| --- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Two passes of the same spot gave the same bytes                                                   |
| 2   | Gameplay systems unchanged?                    | same    | The switch adds three ids to `ENV2_MAPS`; no `map.json` changed                                   |
| 3   | Static rendering efficient?                    | same    | The CI bench's hall-of-heroes paragraph in `docs/development/benchmarks.md`, the developer's half |
| 4   | Dynamic rendering bounded?                     | same    | The same paragraph: still and follow p95 against legacy                                           |
| 5   | Memory acceptable?                             | same    | The same paragraph: texture MB at peak                                                            |
| 6   | Works with the existing map format?            | same    | Nothing in the three `map.json`s changed                                                          |
| 7   | New components and materials without the core? | same    | No new component and no new material                                                              |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                     |
| --- | ----------------------------------- | ------- | -------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | As on the Warden's Gallery                                                                   |
| 2   | Materials reused?                   | better  | Three rows carry the fifth heavenly map; nothing was tuned                                   |
| 3   | A new biome without a new renderer? | better  | The hall under the act was done once in #5174; this map and its three modes cost three lines |
| 4   | Map designers control composition?  | same    | The act and the biome in `map.json` decide the rows                                          |
| 5   | Responsibilities separated?         | same    | As on the Warden's Gallery                                                                   |

## The playthrough checklist (QA)

To be checked in a full 3-team lobby at both team sizes on each of the
three modes, once more with `prefers-reduced-motion`. The shots cover
the first three only in part.

- [ ] minimap, fog of war and the three fog areas over env2's cream marble, per mode
- [ ] the three `mire`s and the three `spring`s read as hazards at the fight's zoom, in play
- [ ] the three crypts: nothing on L0 shows through the floor except through the six pits; the covers hold from inside; the indoor ambient dims the passages
- [ ] the three gates and their three levers draw right at either state (no spot shot sees a gate)
- [ ] the three colonnades, before and after they break
- [ ] characters at every elevation (ADR-0061): crypt, marble, court, plinth and dais
- [ ] the 21 stairs at `wide` in play: none reads as a hole under a deck's shadow; the six 2>3 stairs found from the plinth
- [ ] the dais found from the marble at `wide` in play, with three teams on the plinth
- [ ] `capture`: the four points and the three shrines found at `wide`; `king`: the altar and the three ghost spawns; `relic`: the altar and the three relic spawns
- [ ] the 16 lights: a brazier clips the marble to white within its radius on the shots; check it does not hide a figure or a telegraph
- [ ] the four light shafts and the motes stay visible over the cream at `wide`
- [ ] friend blue, foe red and the third team's colour at `wide` on the open marble and on the tan deck, in a full lobby of 24
- [ ] reduced motion: the motes stop; the springs follow env2's zone rule

## Known gaps

- **The dais on the plinth is deck on deck.** The `platform` and the
  `terrace` are both `heavenly-deck`, so the dais is told from the
  plinth by its faces, its shadows and its stairs, not by a floor
  change; from the north at `close` its edge is a line. The same stack
  as Threefold Keep's tower on its hill, accepted there as a property of
  every deck-on-deck stack under a 65° sun. A lighter or darker top for
  a deck on a deck would be a materials change for all five heavenly
  maps, not this card's.
- **The pools are darker than legacy's.** env2's shared water is a teal
  in a dark hollow; legacy's pools are a pale cyan sheet. The Warden's
  Gallery's gap, unchanged.
- **The joints are a cracked-plate web, not square slabs.** The Warden's
  Gallery's gap, unchanged.
- **Three trees and six ferns on white marble.** Map content on both
  halves, left as the card asked.
- **The pits, the gates, the levers, the colonnades, the markers, the
  shafts and the motes are legacy.** As on every hall map; the gates
  and the ghost and relic visuals are the next cards under #4934.
