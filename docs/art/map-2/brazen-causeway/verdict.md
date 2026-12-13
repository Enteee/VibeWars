# Map Rendering 2.0, Phase 8.24: Brazen Causeway in play, the verdict (#5200)

The third map on env2 under the **heavenly** act after the Warden's
Gallery ([../wardens-gallery/verdict.md](../wardens-gallery/verdict.md))
and Threefold Keep ([../threefold-keep/verdict.md](../threefold-keep/verdict.md)),
the first **marsh** map under an act, and the only heavenly map with
`dirt` paving. Blackwater Ford
([../blackwater-ford/verdict.md](../blackwater-ford/verdict.md)) is the
marsh biome on env2 without an act. The act's rows as #5174 tuned them
are laid over the marsh: the floor is `heavenly-marble`, the nine walls
`heavenly-wall`, and the causeway, the twelve 1>2 and two 2>3 stairs
and the two `flagstones` camps resolve to `heavenly-deck`. The two
piers stay `bog-plank`, because an act never re-tints wood, and the two
gatehouse roofs stay `roof-slate`, because every roof is slate (#5095).
One material is new, **`heavenly-earth`**, for the 18 tracks and banks
that would otherwise fall through to the marsh's bog mud, and one
transition row with it, the marble fraying into the earth. The
developer's half switches the map, adds the material and the row at
the asset-designer's starting values, the tests, the roof rule, the
scatter clearances and the bench numbers; this is the asset-designer's
half: the earth tuned on the shots, the rows read on a ford instead of
a hall or a height, the six dropOff edges, the piers, the culverts and
the 70 decor on marble checked, and the rubric read against the
Gallery's, the Keep's and the Ford's.

The verdict: the heavenly rows hold on a ford. The causeway, the camps,
the pools and the tracks read **better** than legacy's cobbles, grass
and caustic water; the fight reads the **same** on the tan deck and the
cream. The earth took two passes: at the card's first tone, between the
wall and the deck stone, a track went tan at `close` and smeared into
the cream at `near`, and a 40-wide fray ate the 50-px pool banks whole.
A step darker than the deck and a 24-wide fray, a track is a track and
a bank is a bank at every zoom. Two things go to the architect in the
known gaps: the two piers' dark bog timber on cream, and the marsh
greenery, which reads as a ford gone holy and not as a bug. No row is
worse.

## The shots

`node scripts/assets/map-shot.mjs brazen-causeway <dir> --compare ...`
against a build with `VIBEWARS_BENCH_REFERENCE=1` and the splash off,
legacy on the left half, env2 on the right. Combat shots are the
reference fight at every zoom; `--at` shots are the empty map with the
camera moved; `--reduced-motion` is the still fight at `near`. Every
file is WebP at quality 80; the 23 files are 1.2 MB together.

| Zoom          | The fight                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `close`       | [brazen-causeway-combat-compare-close.webp](brazen-causeway-combat-compare-close.webp)           |
| `near`        | [brazen-causeway-combat-compare-near.webp](brazen-causeway-combat-compare-near.webp)             |
| `wide`        | [brazen-causeway-combat-compare-wide.webp](brazen-causeway-combat-compare-wide.webp)             |
| `near`, still | [brazen-causeway-combat-compare-near-still.webp](brazen-causeway-combat-compare-near-still.webp) |

The places the card asked for, and the ones the earth's tuning needed:

| What                                                      | Where (`--at`) | Shot                                                                                                                   |
| --------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------- |
| the causeway at `wide`: both culverts, the four pits      | 2800,1400      | [brazen-causeway-causeway-wide-compare-wide.webp](brazen-causeway-causeway-wide-compare-wide.webp)                     |
| the west end at `near`: tracks, camp, mire, jetty, stairs | 1500,1700      | [brazen-causeway-west-end-near-compare-near.webp](brazen-causeway-west-end-near-compare-near.webp)                     |
| the culvert pair at `near`: both mouths, the covers       | 2400,1400      | [brazen-causeway-culvert-pair-near-compare-near.webp](brazen-causeway-culvert-pair-near-compare-near.webp)             |
| the west gatehouse at `near` with the causeway ring       | 2060,1400      | [brazen-causeway-deep-pool-and-mire-near-compare-near.webp](brazen-causeway-deep-pool-and-mire-near-compare-near.webp) |
| the causeway's middle with the causeway ring              | 2800,1400      | [brazen-causeway-causeway-middle-ring-compare-close.webp](brazen-causeway-causeway-middle-ring-compare-close.webp)     |
| the causeway's west end, its south 1>2 stairs, a track    | 1690,1680      | [brazen-causeway-west-end-south-stair-compare-close.webp](brazen-causeway-west-end-south-stair-compare-close.webp)     |
| the west gatehouse: 2>3 stair, slate roof, bronze gate    | 2080,1300      | [brazen-causeway-west-gatehouse-compare-close.webp](brazen-causeway-west-gatehouse-compare-close.webp)                 |
| the east gatehouse over its deep pool                     | 3484,1560      | [brazen-causeway-east-gatehouse-compare-close.webp](brazen-causeway-east-gatehouse-compare-close.webp)                 |
| the west jetty over a pool                                | 1180,2080      | [brazen-causeway-west-jetty-pool-compare-close.webp](brazen-causeway-west-jetty-pool-compare-close.webp)               |
| the east jetty, its stair and a shallow pool              | 4424,684       | [brazen-causeway-east-jetty-pool-compare-close.webp](brazen-causeway-east-jetty-pool-compare-close.webp)               |
| the west culvert's north pit, the causeway's north face   | 2400,1090      | [brazen-causeway-west-culvert-north-pit-compare-close.webp](brazen-causeway-west-culvert-north-pit-compare-close.webp) |
| the causeway's north edge: a dropOff over pits and pools  | 3024,1160      | [brazen-causeway-causeway-north-dropoff-compare-close.webp](brazen-causeway-causeway-north-dropoff-compare-close.webp) |
| a dirt track's edge on marble                             | 1000,1745      | [brazen-causeway-dirt-track-edge-compare-close.webp](brazen-causeway-dirt-track-edge-compare-close.webp)               |
| the north banks: two earth lips between pools             | 2610,830       | [brazen-causeway-north-bank-lips-compare-close.webp](brazen-causeway-north-bank-lips-compare-close.webp)               |
| a deep pool's north lobe between the pits                 | 2112,996       | [brazen-causeway-north-deep-lobe-compare-close.webp](brazen-causeway-north-deep-lobe-compare-close.webp)               |
| the south-west mire beside a deep pool                    | 2004,1815      | [brazen-causeway-south-west-mire-compare-close.webp](brazen-causeway-south-west-mire-compare-close.webp)               |
| the west camp with its brazier                            | 500,1790       | [brazen-causeway-west-camp-brazier-compare-close.webp](brazen-causeway-west-camp-brazier-compare-close.webp)           |
| the marsh greenery on the marble                          | 1120,1250      | [brazen-causeway-greenery-on-marble-compare-close.webp](brazen-causeway-greenery-on-marble-compare-close.webp)         |

## Four floors: the Causeway, the Gallery, the Keep and the Ford

[brazen-causeway-four-floors.webp](brazen-causeway-four-floors.webp):
the same 320 by 220 window of this floor at `close` (a track's edge,
from `dirt-track-edge`) beside the Warden's Gallery's
(`tree-south-west`), Threefold Keep's (`north-east-court-decor`) and
Blackwater Ford's. The Causeway's marble is the Gallery's and the
Keep's row untouched: the same cream plates parted by grey hairlines.
What tells it apart is the earth across it, a tan band a step under
the plates with grit at its edge, and what stands on it: water, banks,
jetties and a bridge, where the Gallery has plinths under balconies
and the Keep wall-walks round a hill. The Ford's floor is the other
end of the marsh biome: black silt and bog planks under a low sky, and
not one material of it is in play here, because the act overrides all
of them but the wood.

## The heavenly rows on a ford

- **The marble everywhere.** Legacy drew the ford as dark grass with
  pale dirt tracks, cobble camps and a cobble bridge over caustic
  teal pools; env2 lays the act's marble over every bit of ground that
  is not a track, a bank or a camp (`greenery-on-marble`,
  `west-end-near`). Under the 65° sun at 0.9 and the 0.8 ambient the
  open marble measures `0xc8bd9c`; within a torch's or a brazier's
  light it clips toward white (`west-camp-brazier`, `west-gatehouse`),
  as on the Keep.
- **The earth** (`dirt-track-edge`, `west-end-near`, `north-bank-lips`)
  is the one new row, and it was tuned on these shots. The card asked
  for a tone between the wall `#b9ad92` and the deck `#b0a58a`; at
  `#b7ab90` the track went tan at `close` and at `near` smeared into
  the cream, a stain rather than a way. It is now `#afa388`, a step
  under the deck stone, and measures `0x9e9164` lit beside the
  marble's `0xc8bd9c`: a track a player can follow at `wide`. The
  fray is 24 wide, not 40: the pool banks are earth lips about 50 px
  across, and at 40 a lip was two frays meeting with no earth between
  (`north-bank-lips`). The fray is pebbles and grit only, no tuft. The earth itself still grows a few: the `dirtFloor` pattern (`components/ground.ts`) lays a faint grass blob on the north-west side of every `dirt` paving and a tuft or two near it, whatever the material, on cinder and underworld earth too. On a track here they are three or four green blades at `close` and nothing at `near` (`dirt-track-edge`); a follow-up, below.
- **The causeway** (`causeway-middle-ring`, `causeway-wide`,
  `combat-compare-close`): big dealt slabs of tan deck stone,
  `0xad9c74`, the ring's light on the middle, a dark coursed face
  along the south edge with the two culvert mouths cut in it, the
  shadow long across the water. Legacy's is grey cobbles with a thin
  brick face. The deck is the darker plane under the marble, as §1b
  says a heavenly deck is, and the fight on it is on a bridge.
- **The camps** (`west-camp-brazier`): `flagstones` resolve to the deck
  stone, so each camp is a pad of tan slabs with the broken-paving
  edge from #5174 breaking into the marble, the earth track running
  through it, the brazier clipping its middle to white. Legacy's is a
  cobble pad on grass.
- **The stairs.** The two 2>3 stairs onto the gatehouse roofs
  (`west-gatehouse`, `east-gatehouse`) are tan treads in a slate
  frame, a stair in a cut, **better** than legacy's grey slat bars.
  The twelve 1>2 stairs onto the causeway and the jetties climb north
  or south and show their treads only, a ladder of tan against the
  deck's face or the planks (`west-end-south-stair`,
  `east-jetty-pool`), as legacy's show a ladder of grey: **same**.
  The four 0>1 steps down the pits are tan treads inside the pit
  (`west-culvert-north-pit`).
- **The six dropOff edges.** Four lie on the causeway's and the
  jetties' L2 edges, two on the roofs' L3 edges, and the dashed rim
  legacy draws for them is a legacy field on both halves. The
  causeway's north edge (`causeway-north-dropoff`) faces away from the
  camera and is a lit lip on env2, a line on the tan; its south edge
  has the coursed face and the shadow under it (`culvert-pair-near`).
  The roofs' edges stand off the deck by the slate's tone alone and
  read at `close` (`east-gatehouse`). All six read as edges on both
  halves.
- **The gatehouse roofs** (`west-gatehouse`, `east-gatehouse`) are
  `roof-slate`, dark grey-blue on the tan causeway, where the first
  pass of the developer's half had them in the deck stone and the
  roof vanished into the bridge. A roof is never re-tinted by an act
  now. The slate is the one cold thing on the map besides the water,
  and the two roofs are found at `wide` by it (`causeway-wide`).

## Zone and water readability

The two mires are legacy on both halves; the twelve pools are env2's
water on the right.

| Zone         | Legacy                                  | env2                                                                                                                                                                                                             |
| ------------ | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mire`       | olive blotch on dark grass              | the same blotch on cream marble with an earth bank round it: the darkest warm ground on the map and far louder than on legacy, where it sat on grass of nearly its own tone (`south-west-mire`, `west-end-near`) |
| deep pool    | bright caustic teal, lighter than grass | still dark water, `0x0f2122`, with a paler shelf at its rim and the marble's reflection in it: the darkest thing on the map, and the one place the cream stops (`north-deep-lobe`, `east-gatehouse`)             |
| shallow pool | the same caustic teal                   | a lighter teal shelf, the shore row's pebbles at its edge; shallower than the deep pools by tone, where legacy drew both alike (`north-bank-lips`, `east-jetty-pool`)                                            |

The pools lose legacy's caustics and gain depth: a deep pool is a hole
in the cream and a shallow one a shelf, and the hazard order the card
asks for holds. The mires and the four deep pools are the loudest
ground at every zoom; the earth is quieter than either and louder than
the marble.

## The culverts, the piers and the decor on marble

- **The culverts and the pits** (`west-culvert-north-pit`,
  `culvert-pair-near`, `causeway-wide`): each culvert runs under the
  causeway from a north pit to a south mouth. env2 draws the south
  mouths as arches in the coursed face under the deck, and the pit
  interiors as dark coursed stone under the indoor ambient with the
  torch on the floor inside; the covers are the causeway's deck stone
  (#5094), so no bald strip marks a tunnel on the bridge. The grates
  and the 0>1 steps are legacy.
- **The piers** (`west-jetty-pool`, `east-jetty-pool`) are `bog-plank`,
  because wood is never re-tinted by an act, and on this map that
  shows: the timber measures `0x4e402d` on marble of `0xc8bd9c`, where
  legacy's planks were `0x96876c` on grass. Each jetty is the darkest
  standing thing on the map after the water, a tarred dock on a pale
  quay. It reads as a jetty, with its coursed footing in the water
  and its tan stair, and the contrast is not a readability problem:
  a figure on it stands off it as it stands off the pools. It is a
  look problem, and it is reported below; a re-tint of wood under an
  act is a new card, not this one.
- **The marsh greenery.** The 70 decor are map content and stay: 9
  reeds, 5 moss patches, 5 roots, 4 ferns, 3 trees, 2 moss runs, a
  creeping vine and 2 puddles among the crates, bones, urns, chains,
  grave slabs and gratings. On env2's marble the greenery is sparse,
  a root here and a fern there on the cream (`greenery-on-marble`,
  `west-end-near`), and the reeds stand at the pools' earth banks
  where reeds would. It reads as **a ford gone holy**: a marsh the
  act has paved, with what grew there left standing. It does not read
  as a bug. Two patches are odd rather than wrong: a moss patch sits
  on the east gatehouse's slate roof (`east-gatehouse`) and another on
  the west jetty's planks (`west-jetty-pool`); both are legacy
  drawings on both halves and were odd on legacy's tile and timber
  too.
- **The rest of the decor.** The crates, bones, urns, chains, grave
  slabs, gratings and the three trees are legacy drawings on both
  halves and sit on the cream with their contact shadows. The grit
  env2 scatters itself lies in the earth's tone and thin at `wide`
  (#4996); the clearances hold at the stairs, the four pit mouths, the
  gates, the switches, the breakables, the shrines, the beacon and the
  spawns (the developer's test).

## The rubric

Read against the Warden's Gallery's and Threefold Keep's rubrics (the
same act) and Blackwater Ford's (the same biome). **better**, **same**
or **worse** is env2 against legacy on this map.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                                                    |
| --- | -------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | better  | `dirt-track-edge`, `west-camp-brazier`: pale marble plates with hairline joints, a gritty earth track across them, tan dealt slabs on the camp and the causeway. Legacy's floor is a grass fill and cobbles |
| 2   | Walls have thickness and depth?              | better  | `culvert-pair-near`, `west-culvert-north-pit`: a coursed face under the causeway's lip with the culvert mouths cut as arches; legacy's bridge has a thin brick face                                         |
| 3   | Edges and transitions more natural?          | better  | `dirt-track-edge`, `north-bank-lips`: the marble frays into the earth as grit and pebbles; `north-deep-lobe`: the shore row at the water. Legacy cuts the track hard and the water harder                   |
| 4   | A coherent location?                         | better  | `causeway-wide`, `west-end-near`: one pale ford, dark water in it, tan tracks to a tan bridge, the sun from the north-west: a crossing in a holy marsh                                                      |
| 5   | Decorative components more convincing?       | same    | Crates, bones, urns, trees and reeds are legacy on both halves; the piers are env2's planks and darker than legacy's, a look reported below                                                                 |
| 6   | A stronger identity?                         | same    | Cream marble and tan deck say heavenly at a glance, and water, banks and a long bridge say ford, not the Gallery's hall or the Keep's hill; what is lost is legacy's grass and caustics that said marsh     |
| 7   | Art style consistent?                        | same    | The legacy props, mires, gates, switches, dropOff rims and markers sit on env2's marble in the house line, as on every act map                                                                              |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                                                                      |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-close`, `-near`, `-wide`: team colour, bars and icons read the same on the tan deck as on legacy's cobbles; a figure's ink outline stands off the cream, the earth and the planks alike       |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-near`: the ring and the shots in the air read on either half; the deck under the fight is calmer than legacy's cobble grain                                                                   |
| 3   | Objectives easy to recognise?       | same    | The ring's light pools on the causeway's middle at every zoom (`causeway-wide`, `causeway-middle-ring`); the beacon, the shrines, the spawns and the markers are legacy, unchanged                            |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`, `-near-still`: the causeway is a calm tan plane under the fight, and the pools under it are dark, not caustic                                                                          |
| 5   | Elevation changes understandable?   | same    | Better at the causeway's south face, the culvert mouths and the roofs' slate; the same at the twelve 1>2 ladders; the causeway's north edge is a lip only, as the Keep's tower top (`causeway-north-dropoff`) |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                               |
| --- | ---------------------------------------------- | ------- | -------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Rows and looks are data; the sheets and the transitions snapshot are byte-stable       |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                      |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as the Warden's Gallery                                            |
| 4   | Dynamic rendering bounded?                     | same    | The developer's half: `ENV2_CEILINGS` on the CI bench, numbers in `benchmarks.md`      |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` (developer's half; 5600 by 2800, 4 layers, the widest map yet) |
| 6   | Works with the existing map format?            | same    | Reads the map as it is; no field added                                                 |
| 7   | New components and materials without the core? | same    | One material row and one transition row in data; no component, no renderer change      |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                                            |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | Nothing new                                                                                                         |
| 2   | Materials reused?                   | better  | The act's three rows as the Gallery tuned them, on a third biome, with no retune; the earth is the act's fourth row |
| 3   | A new biome without a new renderer? | better  | The first marsh map under an act needed one material and one transition row, both data, and a one-line roof rule    |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                                                    |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                                |

## The playthrough checklist (QA)

To be checked in a full 2-team lobby at both team sizes, once more
with `prefers-reduced-motion`. The shots cover the first three only in
part.

- [ ] minimap, fog of war and the four fog areas over env2's cream marble
- [ ] the two `mire`s and the four deep pools read as hazards at the fight's zoom, in play; the eight shallow pools read as shallower
- [ ] the two culverts: nothing on L0 shows through the causeway except through the four pits; the covers hold from inside
- [ ] the two bronze gates and their switches draw right at either state, and the two breakables before and after (`map-shot` has no switch)
- [ ] characters at every elevation (ADR-0061): culvert, marble, earth, camp, causeway, jetty and gatehouse roof
- [ ] the 16 stairs at `wide` in play: none of the twelve 1>2 ladders reads as a hole under the causeway's shadow; the two 2>3 stairs found on the slate
- [ ] the piers: a figure and a telegraph on the dark planks in a full lobby
- [ ] the 15 lights: a brazier or a torch clips the marble to white within its radius on the shots; check it does not hide a figure or a telegraph
- [ ] the three light shafts and the motes stay visible over the cream at `wide`
- [ ] friend blue and foe red at `wide` on the open marble, on the earth and on the causeway, in a full lobby
- [ ] reduced motion: the motes stop; the pools follow env2's water rule
- [ ] the storm beacon, the two shrines and the four spawns found from `wide`

## Known gaps

- **The piers are dark timber on cream.** `bog-plank` at `0x4e402d` on
  marble of `0xc8bd9c`; legacy's planks were `0x96876c` on grass. An
  act never re-tints wood, by the rule every act map follows, and
  this is the first act map with wood on water. They read as jetties
  and the fight reads on them; they are the heaviest thing on the map
  after the water. Reported to the architect with `west-jetty-pool` and `east-jetty-pool`, and accepted as it is: the piers read and the fight reads on them, and no other heavenly map has wood (the Hall of Heroes maps are stone platforms and terraces), so a re-tint under the act would serve one map.
- **The marsh greenery is sparse on marble.** Reeds, ferns, roots and
  moss on the cream read as a ford the act has paved, not as a bug;
  a moss patch on the east gatehouse's slate and one on the west
  jetty's planks are odd on both halves. Decor is map content and
  stays.
- **The causeway's north edge is a lip.** As the Keep's tower top: a
  north edge faces away from the camera and is a lit line on every
  deck; the causeway's height reads from its south face, its shadow
  and the water on both sides.
- **A torch or a brazier clips the marble to white** within its
  radius under the 0.9 sun and 0.8 ambient, as on the Keep. The
  lights are `map.json`'s and stay; the QA checklist asks whether a
  figure or a telegraph is lost in it.
- **The pools lose legacy's caustics.** env2's water is still and
  dark with a shelf at its rim; it reads as deeper and as the hazard,
  and nothing on the shots is lost by it. A caustic layer is a water
  decision, out of this card.
- **A heavenly track grows a tuft.** The `dirt` pattern puts a faint grass blob and a few tufts on the north-west side of every dirt paving, whatever the earth; on `heavenly-earth` that is three or four green blades per track at `close`, gone at `near`. Gating it by the material changes the volcanic and underworld maps too, so it is a follow-up card, not this one.
- **The twelve 1>2 stairs are flat ladders**, on both halves. The
  four pit steps are tan treads inside a legacy pit.
- **The mires, gates, switches, breakables, dropOff rims, fogs,
  shafts, markers, ghost visuals and motes are legacy.** As on every
  act map.

No **worse** in gameplay readability. Under the operator's standing
order of 12-10, QA merges once the gates pass.
