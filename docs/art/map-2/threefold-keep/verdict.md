# Map Rendering 2.0, Phase 8.23: Threefold Keep in play, the verdict (#5175)

The second map on env2 under the **heavenly** act after the Warden's
Gallery ([../wardens-gallery/verdict.md](../wardens-gallery/verdict.md)),
and the first **heights** map under an act; Broken Tower
([../broken-tower/verdict.md](../broken-tower/verdict.md)) is the only
other heights map on env2. Nothing is new in the renderer: the act's
rows as #5174 tuned them on a hall are laid over the heights biome, so
the floor is `heavenly-marble`, the five walls `heavenly-wall`, and
every deck, every stair and the `cobbles` court roads and `flagstones`
tower floor resolve to `heavenly-deck`. The developer's half switches
the map to env2 in play, adds the material test for that resolution,
checks the act's scatter against the clearances and measures the map
on the CI bench; this is the asset-designer's half: the heavenly rows
read on open heights instead of a hall, the three levels of the keep,
the nine dropOff edges, the 18 stairs and the 86 decor on marble
checked, the shots made and the rubric read against the Warden's
Gallery's and Broken Tower's.

The verdict: the heavenly rows hold on open heights. The marble, the
wall-walks, the hill and the stairs read **better** than legacy's grass,
grey dirt and slat bars; the fight reads the **same** on the tan deck
and the cream. Two things strained and went to the architect with the
shots. The 22 rocks and 13 cairns env2 drew in the wilds' mossy stone
were fixed in this card: a heavenly rock is the act's bare wall stone
now, no moss cap (before and after below). The tower's top being the
hill's stone, deck on deck, is accepted as it is: a north edge faces
away from the camera and is a lit lip on every deck-on-deck stack. No
row is worse.

## The shots

`node scripts/assets/map-shot.mjs threefold-keep <dir> --compare ...`
against a build with `VIBEWARS_BENCH_REFERENCE=1` and the splash off,
legacy on the left half, env2 on the right. Combat shots are the
reference fight at every zoom; `--at` shots are the empty map with the
camera moved; `--reduced-motion` is the still fight at `near`. Every
file is WebP at quality 80.

| Zoom          | The fight                                                                                      |
| ------------- | ---------------------------------------------------------------------------------------------- |
| `close`       | [threefold-keep-combat-compare-close.webp](threefold-keep-combat-compare-close.webp)           |
| `near`        | [threefold-keep-combat-compare-near.webp](threefold-keep-combat-compare-near.webp)             |
| `wide`        | [threefold-keep-combat-compare-wide.webp](threefold-keep-combat-compare-wide.webp)             |
| `near`, still | [threefold-keep-combat-compare-near-still.webp](threefold-keep-combat-compare-near-still.webp) |

The places the card asked for, and the ones the first pass needed:

| What                                                          | Where (`--at`) | Shot                                                                                                                                                   |
| ------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| the tower at `near`: its three stairs, the altar, the hill    | 2500,2200      | [threefold-keep-tower-near-compare-near.webp](threefold-keep-tower-near-compare-near.webp)                                                             |
| the hill's north half at `near`: ward stairs, north wall-walk | 2500,1600      | [threefold-keep-hill-north-near-compare-near.webp](threefold-keep-hill-north-near-compare-near.webp)                                                   |
| the keep at `wide`                                            | 2500,2200      | [threefold-keep-keep-wide-compare-wide.webp](threefold-keep-keep-wide-compare-wide.webp)                                                               |
| the tower's north stair, 2>3, over the hill                   | 2500,1900      | [threefold-keep-tower-north-stair-altar-compare-close.webp](threefold-keep-tower-north-stair-altar-compare-close.webp)                                 |
| the tower's south-west stair 2>3, the ward stair 1>2 below    | 2145,2370      | [threefold-keep-tower-south-west-stair-compare-close.webp](threefold-keep-tower-south-west-stair-compare-close.webp)                                   |
| the north wall-walk's right stair 1>2 and the gate portcullis | 2730,980       | [threefold-keep-north-wall-walk-right-stair-compare-close.webp](threefold-keep-north-wall-walk-right-stair-compare-close.webp)                         |
| the north wall-walk's west end, a banner, its edge            | 1819,1236      | [threefold-keep-north-wall-walk-banner-edge-compare-close.webp](threefold-keep-north-wall-walk-banner-edge-compare-close.webp)                         |
| the north ward stair 1>2 onto the hill                        | 2620,1584      | [threefold-keep-hill-north-ward-stair-compare-close.webp](threefold-keep-hill-north-ward-stair-compare-close.webp)                                     |
| the hill's west dropOff edges                                 | 1800,1560      | [threefold-keep-hill-west-dropoff-compare-close.webp](threefold-keep-hill-west-dropoff-compare-close.webp)                                             |
| the hill's south-west corner, its rubble, a dropOff           | 1740,2000      | [threefold-keep-hill-south-west-rubble-compare-close.webp](threefold-keep-hill-south-west-rubble-compare-close.webp)                                   |
| the south-east wall-walk's left stair and a dropOff           | 3520,2300      | [threefold-keep-south-east-wall-walk-left-stair-dropoff-compare-close.webp](threefold-keep-south-east-wall-walk-left-stair-dropoff-compare-close.webp) |
| the south wall-walks' south edge, two dropOffs                | 2450,3050      | [threefold-keep-south-wall-walk-south-edge-compare-close.webp](threefold-keep-south-wall-walk-south-edge-compare-close.webp)                           |
| the north court road's edge into the marble                   | 2500,760       | [threefold-keep-north-court-road-edge-compare-close.webp](threefold-keep-north-court-road-edge-compare-close.webp)                                     |
| the north gate's pit pair and portcullis                      | 2500,1100      | [threefold-keep-north-gate-pits-portcullis-compare-close.webp](threefold-keep-north-gate-pits-portcullis-compare-close.webp)                           |
| the south-west gate's pit pair and portcullis                 | 1549,2748      | [threefold-keep-south-west-gate-pits-portcullis-compare-close.webp](threefold-keep-south-west-gate-pits-portcullis-compare-close.webp)                 |
| the north court's lever                                       | 2250,880       | [threefold-keep-north-court-lever-compare-close.webp](threefold-keep-north-court-lever-compare-close.webp)                                             |
| the north palisade                                            | 3100,560       | [threefold-keep-north-palisade-compare-close.webp](threefold-keep-north-palisade-compare-close.webp)                                                   |
| the north mire                                                | 3589,636       | [threefold-keep-north-mire-compare-close.webp](threefold-keep-north-mire-compare-close.webp)                                                           |
| the north spring                                              | 1424,659       | [threefold-keep-north-spring-compare-close.webp](threefold-keep-north-spring-compare-close.webp)                                                       |
| the north-east court's decor on the marble                    | 3000,1030      | [threefold-keep-north-east-court-decor-compare-close.webp](threefold-keep-north-east-court-decor-compare-close.webp)                                   |
| the east brazier and a cairn                                  | 4040,1180      | [threefold-keep-east-brazier-cairn-compare-close.webp](threefold-keep-east-brazier-cairn-compare-close.webp)                                           |
| the south-west spring and a dead tree                         | 1705,3906      | [threefold-keep-south-west-spring-tree-compare-close.webp](threefold-keep-south-west-spring-tree-compare-close.webp)                                   |
| the south-east mire and its rocks                             | 3308,3850      | [threefold-keep-south-east-mire-rocks-compare-close.webp](threefold-keep-south-east-mire-rocks-compare-close.webp)                                     |

Before and after the rock fix, env2 on both halves: the mossy stone on
the left, the heavenly wall stone on the right.

| Spot                               | `--at`    | Before and after                                                                                                             |
| ---------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------- |
| the north ward stair onto the hill | 2620,1584 | [threefold-keep-hill-north-ward-stair-before-after-close.webp](threefold-keep-hill-north-ward-stair-before-after-close.webp) |
| the east brazier and a cairn       | 4040,1180 | [threefold-keep-east-brazier-cairn-before-after-close.webp](threefold-keep-east-brazier-cairn-before-after-close.webp)       |

## Three floors: the Keep, the Gallery and Broken Tower

[threefold-keep-three-floors.webp](threefold-keep-three-floors.webp):
the same 320 by 220 window of this floor at `close` (the north-east
court, from `north-east-court-decor`) beside the Warden's Gallery's
(`tree-south-west`) and Broken Tower's (`slab-plain`). The Keep's floor
is the Gallery's row untouched, and it looks it: the same cream plates
parted by grey hairlines, a vein in one plate in three. The two
heavenly maps tell apart by what stands on the floor, not by the floor:
the Gallery's carries plinths, naves and pools under a roof of
balconies; the Keep's carries three wall-walks, a hill and a tower with
their coursed faces, three gate cuts and three palisades, and nothing
on it says hall. Broken Tower's cold slate is another ground entirely:
the Keep shares the heights biome with it and not one material in play,
because the act overrides every one of them.

## The heavenly rows on heights

- **The marble everywhere.** Legacy drew the keep on dark grass with
  cobble roads and marble courts inside the walls; env2 lays the act's
  marble over all of it, as the card asks (`north-court-road-edge`,
  `north-mire`). It is the biggest change on any act map so far: the
  open court's mean brightness goes from 159 to 216 of 255 between the
  halves. Under the 0.9 sun and 0.8 ambient the open marble is
  `0xd7cca7` (the Gallery's brightest open marble was `0xc5baa1`);
  within a brazier's light it clips to `0xffffe5`, a white pool the
  size of the light (`east-brazier-cairn`). The altar's light on the
  tower top stays at `0xe4d8b9`.
- **The wall-walks and the hill** (`north-wall-walk-right-stair`,
  `north-east-court-decor`, `north-wall-walk-banner-edge`,
  `hill-west-dropoff`): big dealt slabs of tan deck stone, a lit lip
  on the sunward edges, a dark coursed face on the others, the shadow
  long across the marble to the south-east. The deck top measures
  `0xa5936e` against the marble's `0xd7cca7`: the deck is the darker
  plane, as §1b says a heavenly deck is, and the edge carries the
  height. Legacy's hill is grey dirt without a face and its wall-walks
  tan flagstone with a thin brick face.
- **The tower on the hill** is the one place the rows strain. L2 and
  L3 are both `heavenly-deck`, so the tower top and the hill are the
  same stone (`tower-near`, `tower-north-stair-altar`). The tower
  stands off the hill by a lit lip on its north and west edges, a dark
  coursed face and a shadow on its south edges, and the altar's light
  pooled on its top. At `close` and `near` that is enough: the three
  2>3 stairs each sit in a notch with a face beside them, and the fight
  on the top reads as a fight on a platform (`combat-compare-close`).
  At `wide` the tower is the lit oval and the dark V of its south faces
  (`keep-wide`), and its north edge is a line on the tan. Legacy had
  three tones for three levels, grey dirt under tan flagstone on cream
  marble, and its tower reads at every zoom without a face. This is
  the card's "one map's rows, two maps' looks" case, and it is the
  architect's: a deck a level above a deck wants a tone of its own, or
  a top material, and either is a material or renderer decision.
- **The stairs.** The 2>3 stairs (`tower-south-west-stair`,
  `tower-north-stair-altar`) and the 1>2 ward and wall-walk stairs that
  climb east or west (`tower-south-west-stair`'s ward stair,
  `south-east-wall-walk-left-stair-dropoff`) are env2 treads with a lit
  nosing beside a coursed face: a stair in a cut, **better** than
  legacy's grey slat bars. The stairs that climb south from the north
  (`north-wall-walk-right-stair`, `north-court-lever`,
  `hill-north-ward-stair`) show their treads only, a flat ladder of
  tan, as legacy's show a flat ladder of grey: **same**. The six 0>1
  steps down the pits are legacy on both halves.
- **The nine dropOff edges.** All nine lie on deck edges; the dashed
  rim legacy draws for them is a legacy field and draws on env2's lip
  (`south-east-wall-walk-left-stair-dropoff`,
  `south-wall-walk-south-edge`, `hill-west-dropoff`). Under each on
  env2 is the coursed face and the marble, or a narrow marble slot in
  two decks' shadow. They read as edges on both halves; env2's have a
  face under them.
- **The slots.** The narrow L1 gaps between the north wall-walk and
  the hill, and between the hill and the two south wall-walks, are on
  env2 a strip of marble in the shadow of a coursed face
  (`hill-west-dropoff`, `south-wall-walk-south-edge`,
  `hill-south-west-rubble`); legacy's are grey gravel. The shaded
  marble is darker than any deck top, which is the sun's doing: a
  player in a slot stands between two walls.
- **The court roads and the tower floor.** `cobbles` resolve to the
  deck stone, so each court road is a pad of big tan slabs with grit at
  its edge from #5174's transition row (`north-court-road-edge`,
  `north-court-lever`), where legacy had a cobble strip on grass. At
  120 by 220 the north road is two slabs wide and reads as a laid
  landing before the gate, not as a road; it is the same stone as the
  wall-walk above it. The tower's `flagstones` vanish into the tower's
  deck: the top is one stone (`tower-near`).

## Zone and water readability

The six zones are legacy on both halves; the map has no water.

| Zone     | Legacy                       | env2                                                                                                                                                                                          |
| -------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mire`   | olive blotch on dark grass   | the same blotch on cream marble: the darkest ground on the map, and louder than on legacy by a long way, where it sat on grass of nearly its own tone (`north-mire`, `south-east-mire-rocks`) |
| `spring` | cyan pool on grass or marble | the same cyan pool on marble; the coolest and most saturated thing in frame, and the floor is neither (`north-spring`, `south-west-spring-tree`)                                              |

## The pits, the gates and the decor on marble

- **The pits and the gates** (`north-gate-pits-portcullis`,
  `south-west-gate-pits-portcullis`): each gate passage runs under a
  wall-walk, and env2 draws its mouth as a coursed arch face under the
  deck with the portcullis in it and torchlight on the floor inside;
  the covers are the wall-walk's deck stone (#5094), so no bald strip
  marks a tunnel. The portcullises, the levers and the 0>1 steps are
  legacy.
- **The rocks and the cairns.** The 22 rocks and 13 cairns are env2
  components, and the first pass drew both in the wilds' mossy stone,
  `0x636251` under a moss cap, because `stoneLook`
  (`components/props.ts`) knew snow and everything else: 35 dark mossy
  lumps, the darkest things on the keep after the mires. This card
  fixed it. The decor components now see the act as well as the biome,
  and under the heavenly act a rock or cairn is the act's bare wall
  stone, `heavenly-wall`, with no cap at all. In the before-and-after
  pairs the two rocks by the north ward stair go from dark green lumps
  on the tan deck to pale stones a shade lighter than the deck, their
  shadow and their outline doing the work the moss did; the cairn by
  the east brazier is a stack of pale discs in the brazier's light,
  where before it was the one dark thing in the pool. Both still read
  as rocks at `close`, and now as this act's. The 11 rocks in the
  south-east mire sit on dark mud and were never the problem; they are
  pale on it now, which reads as stones in a bog.
- **The rest of the decor on marble.** The banners, braziers, dead
  trees, bone scatter, chain piles and skulls are legacy drawings on
  both halves and sit on the cream with their contact shadows
  (`north-east-court-decor`, `east-brazier-cairn`); the three palisades
  are legacy wood (`north-palisade`). A dead tree on marble with a
  long sun shadow reads as odd, not as wrong (`south-west-spring-tree`),
  as the Gallery's pines do. The floor cracks, rubble heaps and fallen
  masonry env2 draws itself lie in the deck's tone
  (`hill-south-west-rubble`).

## The rubric

Read against the Warden's Gallery's rubric (the same rows) and Broken
Tower's (the same biome). **better**, **same** or **worse** is env2
against legacy on this map.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                                      |
| --- | -------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | better  | `north-east-court-decor`, `north-court-road-edge`: pale marble plates with hairline joints; tan dealt slabs on the decks. Legacy's floor is a grass fill with motes and one tiled court       |
| 2   | Walls have thickness and depth?              | better  | `hill-west-dropoff`, `north-gate-pits-portcullis`: a coursed face under a lit lip on every deck edge, the gate mouth an arch in it; legacy's hill has no face and its wall-walks a thin brick |
| 3   | Edges and transitions more natural?          | better  | `north-court-road-edge`: the road pad breaks into the marble as split slabs and grit; `south-east-wall-walk-left-stair-dropoff`: the stair sits in a cut. Legacy cuts both hard               |
| 4   | A coherent location?                         | better  | `keep-wide`, `combat-compare-wide`: one pale plain, a tan keep on it with its faces to the south, the sun from the north-west: a fortress on a height under a high sky                        |
| 5   | Decorative components more convincing?       | better  | Banners, braziers, palisades, trees and bones are legacy on both halves; env2's 35 rocks and cairns are drawn, shaded stone in the act's own wall tone, where legacy's are flat tan blobs     |
| 6   | A stronger identity?                         | same    | Cream marble and tan deck stone say heavenly at a glance, and three wall-walks round a hill and a tower say keep, not the Gallery's hall; what is lost is legacy's grass that said hill fort  |
| 7   | Art style consistent?                        | same    | The legacy props, zones, pits, gates, dropOff rims and palisades sit on env2's marble in the house line, as on every act map                                                                  |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                                                          |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-close`, `-near`, `-wide`: team colour, bars and icons read the same on the tan deck as on legacy's flagstone; a figure's ink outline stands off the cream as it does off grass    |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-near`: the shot in the air and the ring on the deck read on either half; nothing on env2's deck competes with them                                                                |
| 3   | Objectives easy to recognise?       | same    | The altar's light pools on the tower top at every zoom (`keep-wide`, `tower-near`); the ghost spawns, the palisades and the markers are legacy, unchanged                                         |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`, `-near-still`: the deck under the fight is calmer than legacy's dirt grain, and the lit oval does not wash the figures                                                     |
| 5   | Elevation changes understandable?   | same    | Better at the hill's and wall-walks' edges and at the 2>3 stairs, where a face and a shadow replace legacy's bare line; weaker at the tower's north edge, deck on deck, a lip only (`tower-near`) |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                                |
| --- | ---------------------------------------------- | ------- | --------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Rows and looks are data; the sheets and the transitions snapshot are byte-stable        |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                       |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as the Warden's Gallery                                             |
| 4   | Dynamic rendering bounded?                     | same    | The developer's half: `ENV2_CEILINGS` on the CI bench, numbers in `benchmarks.md`       |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` (developer's half; 5000 by 4400, 4 layers, the tallest map yet) |
| 6   | Works with the existing map format?            | same    | Reads the map as it is; no field added                                                  |
| 7   | New components and materials without the core? | same    | None added, none tuned: one row in `ENV2_MAPS` and a material test                      |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                  |
| --- | ----------------------------------- | ------- | ----------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | Nothing new                                                                               |
| 2   | Materials reused?                   | better  | The act's three rows as the Gallery tuned them, on a second biome, with no retune         |
| 3   | A new biome without a new renderer? | better  | The first heights map under an act needed no component, no material and no transition row |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                          |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                      |

## The playthrough checklist (QA)

To be checked in a full 3-team lobby at both team sizes, once more
with `prefers-reduced-motion`. The shots cover the first three only in
part.

- [ ] minimap, fog of war and the three fog areas over env2's cream marble
- [ ] the three `mire`s and the three `spring`s read as hazards at the fight's zoom, in play
- [ ] the three gate passages: nothing on L0 shows through the floor except through the six pits; the covers hold from inside
- [ ] the three portcullises and their levers draw right at either state (`map-shot` has no lever)
- [ ] the three palisades, before and after they break
- [ ] characters at every elevation (ADR-0061): passage, marble, wall-walk, hill and tower top
- [ ] the 18 stairs at `wide` in play: none reads as a hole under a deck's shadow; the tower's three 2>3 stairs found from the hill
- [ ] the tower top found from the marble at `wide` in play, with three teams on the hill
- [ ] the 14 lights: a brazier clips the marble to white within its radius on the shots; check it does not hide a figure or a telegraph
- [ ] the four light shafts and the motes stay visible over the cream at `wide`
- [ ] friend blue, foe red and the third team's colour at `wide` on the open marble and on the tan deck, in a full lobby
- [ ] reduced motion: the motes stop; the springs follow env2's zone rule

## Known gaps

- **The tower top is the hill's stone.** Deck on deck under one act
  row: the tower's L3 top and the hill's L2 top are both
  `heavenly-deck`, and the tower stands off the hill by its lip, its
  south faces, its shadow and the altar's light. It reads at `close`
  and `near`; at `wide` its north edge is a line. Legacy's three tones
  read at every zoom. Reported to the architect with `tower-near` and
  `keep-wide`, and accepted as it is: a north edge faces away from the
  camera and is a lit lip, not a riser, on every deck-on-deck stack;
  the tower's height reads from its south riser and its shadow, and
  one deck material per act stays.
- **A brazier clips the marble to white.** `0xffffe5` within the
  light's radius under the 0.9 sun and 0.8 ambient; the Gallery's
  lights on the same row did not clip. The lights are `map.json`'s and
  stay; the QA checklist asks whether a figure or a telegraph is lost
  in it.
- **The floor is far lighter than legacy's.** Legacy's keep stood on
  dark grass; env2's stands on cream marble, a mean of 216 against 159.
  The fight's colours keep their contrast on the shots, and the QA
  checklist asks for it in a full 3-team lobby.
- **The court roads are pads, not roads.** `cobbles` resolve to the
  deck stone, as the architect decided, and a 120-wide road is two
  slabs across; the tower's `flagstones` vanish into its deck. A road
  of its own under the act is a material row, out of this card.
- **The stairs that climb away from the sun are flat ladders**, on
  both halves. The six pit steps are legacy art.
- **The zones, gates, switches, palisades, dropOff rims, fogs, shafts,
  keep and ghost visuals are legacy.** As on every heights and hall map.

No **worse** in gameplay readability. Under the operator's standing
order of 12-10, QA merges once the gates pass.
