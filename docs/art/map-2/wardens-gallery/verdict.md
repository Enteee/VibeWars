# Map Rendering 2.0, Phase 8.22: The Warden's Gallery in play, the verdict (#5174)

The first map on env2 under the **heavenly** act, and the fourth map on
the hall biome's materials after Sunken Bastion, Ashen Courtyard and
the Elite Zaishen Battle
([../elite-zaishen-battle/verdict.md](../elite-zaishen-battle/verdict.md)),
the first hall under an act. The act lays its marble floor, its wall
and its deck stone over the hall; the hall's `flagstones` pavings
resolve to the act's deck stone, the architect's decision, so the naves
are a laid floor a step darker than the marble, not a paving of their
own. The developer's half switches the map to env2 in play, adds the
`heavenly-marble` × `shore` and `heavenly-marble` × `heavenly-deck`
transition rows, the act's scatter and the clearances, and measures it
on the CI bench; this is the asset-designer's half: the act's floor
retuned until it reads as pale marble and not as sand, the pools, the
naves and the decor checked on it, the shots and the rubric read
against the Elite Zaishen Battle's, the last hall map, and Sunken
Bastion's, the first.

## The act's floor, before and after

`heavenly-marble` had never been drawn. As written it was a `slabs`
stone on the act palette's `0xe8dfc8`, with the act's rock tone
`0xb9ad92` as its shadow. Two things made that sand, not marble:

- **A ground in `slabs` has no slabs.** env2 lays a ground floor's
  `slabs` material as a flat fill of its base under soft blobs of its
  highlight and shadow, at alpha 0.7; the slab pattern is drawn only
  for pavings and deck tops. With the rock tone as shadow, the floor
  was a cream sheet under tan blotches a third darker: a camouflage, at
  every zoom, and the first thing a bench reviewer would call a hazard.
- **The act's light takes a fifth off.** The 0.9 sun and the 0.8
  ambient are warm (`0xfff3d6`, `0xfff0cc`), and the light map
  multiplies them over the bake: the palette's cream baked to a tan,
  mean `0xbcb089` over the near shot's open floor, with the blue
  channel a third down. The palest floor in the game came out the
  colour of Elonian Plateau's sand.

The fix is a cut and a tone, as on the Elite Zaishen Battle:

- **Plates, not slabs.** The marble is laid in the `plates` pattern,
  river ice's: wide pieces in four tones a hair apart on a bed that
  shows as hairline joints, with their cracks as veins. On a ground
  floor that is the one pattern that draws pieces at all. `detailScale`
  1.8, so a plate is a stride and a half wide; cracks 0.3, no chip, no
  moss, no warm cast, few specks.
- **Pre-cooled ivory.** The base is `0xf0ece2`, a cooler, paler ivory
  than the palette's cream, so the warm light brings it to the cream
  the style table names and not past it to tan. Mean over the near
  shot's open floor, clean windows: `0xada388` to `0xc5baa1`, depending
  on the shafts; the baseline's `0xbcb089` had the blobs in it. Legacy's
  floor on the same windows is `0x69644b`: env2's is two steps lighter,
  the one act map whose floor is lighter than legacy's, as the act
  asks.
- **Mottles a step off, never the rock.** Highlight and shadow sit 5%
  and 10% off the base, the bed 16% under it: the floor's loudest mark
  is a hairline, and nothing on it reads as a shape under a fight.
- **The deck stone and the wall are as the palette has them.** The
  act's deck stone `0xb0a58a` bakes to a warm tan, `0x9c9174` to
  `0xac9c74` on the plinth tops; the marble is a step and a half
  lighter, so the deck is the darker plane (visual-style §1b, Q292) and
  its lit lip is still the lightest line in the frame. The 1>2 and 2>3
  stairs part from both.

No other map uses the three rows, so no other map moves
(`materials.test.ts`' spread and light-spread checks pass unchanged).
The crop
[wardens-gallery-floor-before-after.webp](wardens-gallery-floor-before-after.webp)
has the great plinth's north stair on the baseline and after.

## The shots

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. The combat shots are
the seeded bot fight; the finder framed a capture point, a shot in the
air and a telegraph on the great plinth, at 2595,1222 on tick 959.

```sh
company heavy node scripts/assets/map-shot.mjs wardens-gallery <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs wardens-gallery <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs wardens-gallery <dir> --compare --at <x>,<y> --zoom close
```

| Zoom          | The fight                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `close`       | [wardens-gallery-combat-compare-close.webp](wardens-gallery-combat-compare-close.webp)           |
| `near`        | [wardens-gallery-combat-compare-near.webp](wardens-gallery-combat-compare-near.webp)             |
| `wide`        | [wardens-gallery-combat-compare-wide.webp](wardens-gallery-combat-compare-wide.webp)             |
| `near`, still | [wardens-gallery-combat-compare-near-still.webp](wardens-gallery-combat-compare-near-still.webp) |

The gallery, the plinths, the balconies and the ways up and down:

| What                                                       | Where (`--at`) | Shot                                                                                                                         |
| ---------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| the great plinth at `near`: both tiers, the four stairs    | 2600,1250      | [wardens-gallery-great-plinth-near-compare-near.webp](wardens-gallery-great-plinth-near-compare-near.webp)                   |
| the west half of the gallery at `wide`                     | 1500,1250      | [wardens-gallery-gallery-west-wide-compare-wide.webp](wardens-gallery-gallery-west-wide-compare-wide.webp)                   |
| the great plinth's north stairs, 1>2 and 2>3               | 2550,980       | [wardens-gallery-great-plinth-north-stairs-compare-close.webp](wardens-gallery-great-plinth-north-stairs-compare-close.webp) |
| the great plinth's south stairs, 1>2 and 2>3, a face crack | 2550,1420      | [wardens-gallery-great-plinth-south-stairs-compare-close.webp](wardens-gallery-great-plinth-south-stairs-compare-close.webp) |
| the west levers on the great plinth's base                 | 2330,1250      | [wardens-gallery-levers-west-compare-close.webp](wardens-gallery-levers-west-compare-close.webp)                             |
| the west plinth's west stair and its foot                  | 1450,1250      | [wardens-gallery-west-plinth-west-stair-compare-close.webp](wardens-gallery-west-plinth-west-stair-compare-close.webp)       |
| the north-east balcony's east stair                        | 3830,330       | [wardens-gallery-balcony-ne-east-stair-compare-close.webp](wardens-gallery-balcony-ne-east-stair-compare-close.webp)         |
| the north-west balcony's crates under its overhang         | 2200,260       | [wardens-gallery-balcony-nw-crates-compare-close.webp](wardens-gallery-balcony-nw-crates-compare-close.webp)                 |
| the west nave's end: the act's flags into the marble       | 1480,1250      | [wardens-gallery-nave-west-end-compare-close.webp](wardens-gallery-nave-west-end-compare-close.webp)                         |
| the north-west pool and a fern                             | 2100,1060      | [wardens-gallery-pool-north-west-compare-close.webp](wardens-gallery-pool-north-west-compare-close.webp)                     |
| the south-east pool under a brazier                        | 3090,1510      | [wardens-gallery-pool-south-east-compare-close.webp](wardens-gallery-pool-south-east-compare-close.webp)                     |
| a north-west undercroft pit, its stair and portcullis      | 1200,800       | [wardens-gallery-pit-nw-portcullis-compare-close.webp](wardens-gallery-pit-nw-portcullis-compare-close.webp)                 |
| the west shrine's wall under a light shaft                 | 620,1250       | [wardens-gallery-shrine-west-shaft-compare-close.webp](wardens-gallery-shrine-west-shaft-compare-close.webp)                 |
| the hanging banner's overhang over the marble              | 2600,200       | [wardens-gallery-hanging-banner-compare-close.webp](wardens-gallery-hanging-banner-compare-close.webp)                       |
| the north-east mire, a crate and a brazier                 | 4400,420       | [wardens-gallery-mire-north-east-compare-close.webp](wardens-gallery-mire-north-east-compare-close.webp)                     |
| the north-west spring                                      | 800,420        | [wardens-gallery-spring-north-west-compare-close.webp](wardens-gallery-spring-north-west-compare-close.webp)                 |
| the south-west brazier and the south-west pool             | 2020,1420      | [wardens-gallery-brazier-south-west-compare-close.webp](wardens-gallery-brazier-south-west-compare-close.webp)               |
| the west breakable statue on the open floor                | 1000,1090      | [wardens-gallery-statue-west-compare-close.webp](wardens-gallery-statue-west-compare-close.webp)                             |
| the south-west tree on the marble                          | 1180,2060      | [wardens-gallery-tree-south-west-compare-close.webp](wardens-gallery-tree-south-west-compare-close.webp)                     |
| the south-west camp's floor by the rim                     | 420,1960       | [wardens-gallery-camp-south-west-crates-compare-close.webp](wardens-gallery-camp-south-west-crates-compare-close.webp)       |

## Three hall floors

[wardens-gallery-hall-floors.webp](wardens-gallery-hall-floors.webp):
the same 320 by 220 window of this floor at `close` beside Sunken
Bastion's and Arena Long Hall's. The Gallery is the pale one with
hairline joints and no mortar; Sunken Bastion is grey flags in dark
mortar; Arena Long Hall is the hall's own flagstone, a step darker
again. They read apart at a glance, and none says Ashen Courtyard's
sunken well court.

## The floor, the plinths and the balconies

- **The marble at `close`** (`tree-south-west`, `statue-west`,
  `camp-south-west-crates`): wide pale plates a hair apart, parted by
  grey hairlines, a vein in one plate in three, a faint cloud in some;
  legacy's floor is square slabs in a dark mortar web with a dark
  vignette. At `near` the joints thin to a texture; at `wide` the floor
  is one calm cream (`combat-compare-wide`).
- **The plinths** (`great-plinth-north-stairs`, `-south-stairs`,
  `levers-west`): big dealt slabs of tan deck stone, a lit lip all
  round, a dark coursed face under it, the sun's shadow long across the
  marble. The 2>3 stairs onto the great plinth top and the 1>2 stairs
  off the floor both read as ways up: tread shading, a lit top step,
  and a deck face either side. Legacy's plinths are the same tan in
  flat slabs without a face, and its stairs are grey bars.
- **The balconies** (`balcony-ne-east-stair`, `balcony-nw-crates`): a
  terrace on the deck stone with its stair down to the marble; the
  overhang's shadow band over the balcony is legacy's, as on Canthan
  Terraces, and sits right on the deck.
- **The naves** (`nave-west-end`): the act's deck stone laid as flags on
  the marble, broken into it as split slabs and grit at the edge, as
  the new transition row asks. They are a step darker than the marble
  and read as a laid way, not a paving that vanished (the risk the card
  named); they are the same stone as the plinths, which is the
  architect's intent.
- **The sun and the shafts.** The 0.9 sun throws a long shadow off
  every plinth and balcony onto the marble; the five legacy light
  shafts are brighter ovals on the cream and on the deck tops
  (`great-plinth-near`, `shrine-west-shaft`), still visible, as are the
  motes. Nothing blows out: the brightest open marble measured is
  `0xc5baa1`, the plinth top under a shaft `0xd4c9af`.

## Zone and water readability

| Zone     | Legacy                       | env2                                                                                                                                                                                                                                     |
| -------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mire`   | olive blotch on dark slabs   | the same legacy blotch on cream marble: the one dark green thing on the floor, louder than on legacy's dark slabs, at `close` and at the fight's zoom (`mire-north-east`)                                                                |
| `spring` | cyan pool on dark slabs      | the same cyan pool on cream marble; the coolest and most saturated thing in frame, and the floor is neither (`spring-north-west`)                                                                                                        |
| pools    | pale cyan sheet with ripples | env2's `pool`: a dark teal sheet with ripples, a wet dark rim on a shore band of grit, reeds at the edge; darker than legacy's by design, and it reads as water in a hollow, not as a darker tile (`pool-north-west`, `pool-south-east`) |

The zones are legacy drawings on both halves (`LEGACY_FIELDS`); the
floor under them is what changed, and a calm cream floor leaves them
louder than dark slabs did. The pools are the one water the hall maps
had not drawn on env2; they are the shared water look, so a heavenly
pool and a Canthan paddy are the same water on different floors.

## The pits, the undercrofts and the decor

- **The pits** (`pit-nw-portcullis`): a cut in the marble with the
  stair down and the portcullis in it; the undercroft covers are env2
  ground (#5094) and carry the marble's plates and its scatter, so no
  bald strip marks a tunnel. The portcullis and the levers are legacy.
- **The decor on marble.** The crates, the braziers, the chain piles,
  the bone scatter and the statues are legacy drawings and sit on the
  cream with their own contact shadows (`balcony-nw-crates`,
  `brazier-south-west`, `statue-west`). The rubble heaps and fallen
  masonry env2 draws itself lie at the plinth feet in the deck's tone
  (`west-plinth-west-stair`). The four trees and six ferns are map
  content: a dark pine with a long sun shadow on white marble reads as
  odd, not as wrong (`tree-south-west`, `pool-north-west`).
- **The hanging banner** (`hanging-banner`): legacy's overhang band over
  the marble, as on Canthan Terraces.

## The rubric

Read against the Elite Zaishen Battle's verdict, the last hall map, and
Sunken Bastion's, the first.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                      |
| --- | -------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | better  | `tree-south-west`, `nave-west-end`: pale marble plates with hairline joints and veins; the act's flags laid on them. Legacy's floor is one tiled slab under a vignette        |
| 2   | Walls have thickness and depth?              | better  | `great-plinth-south-stairs`, `balcony-ne-east-stair`: a coursed face under a lit lip and a long sun shadow on the marble; legacy's plinths have no face                       |
| 3   | Edges and transitions more natural?          | better  | `nave-west-end`: the flags break into the marble as split slabs and grit; `pool-south-east`: a wet rim and a shore band round the water. Legacy cuts both hard                |
| 4   | A coherent location?                         | better  | `combat-compare-wide`, `great-plinth-near`: one pale floor, tan plinths and balconies, dark pools and olive mires, a warm sun: a marble gallery under a high sky              |
| 5   | Decorative components more convincing?       | same    | Crates, braziers, statues and chains are legacy on both halves; env2's rubble and cracks are the act's, as on the Elite Zaishen Battle                                        |
| 6   | A stronger identity?                         | better  | pale marble under a strong sun with tan plinths says heavenly at a glance, and says neither Arena Long Hall's grey flags, Sunken Bastion's mortar nor Ashen Courtyard's court |
| 7   | Art style consistent?                        | same    | the legacy props, zones, pits, gates and the banner sit on env2's marble in the house line, as on every hall map                                                              |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                                          |
| --- | ----------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-close`, `-near`, `-wide`: team colour, bars and icons read the same on the marble and on the deck; a figure's ink outline stands off a cream as it does off a tan |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-near`: the shot in the air and the ring on the plinth read on either half; the ring sits a step cleaner on env2's quiet deck                                      |
| 3   | Objectives easy to recognise?       | same    | the capture-point markers, the start line and the shrines are legacy, unchanged; the great plinth's point is in frame on every combat shot                                        |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`, `-near-still`: nothing on env2's floor competes with the figures; the floor is calmer than legacy's web of mortar and lighter than it                      |
| 5   | Elevation changes understandable?   | better  | `great-plinth-north-stairs`, `balcony-ne-east-stair`: lit lip, coursed face and the sun's shadow on the marble say which way is up on a floor paler than the deck                 |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                                            |
| --- | ---------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Rows and looks are data; the transitions snapshot is byte-stable across runs                        |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                                   |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as the Elite Zaishen Battle                                                     |
| 4   | Dynamic rendering bounded?                     | same    | the developer's half: `ENV2_CEILINGS` on the CI bench, numbers in `benchmarks.md`                   |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` (developer's half; 5200 by 2500, 4 layers)                                  |
| 6   | Works with the existing map format?            | same    | Reads the map as it is; the transition rows are act data, no field added                            |
| 7   | New components and materials without the core? | same    | None added: one act material retuned, its pattern one the ground already draws, two transition rows |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                                       |
| --- | ----------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | Nothing new                                                                                                    |
| 2   | Materials reused?                   | better  | The floor is the act's row retuned for its first user; the naves and plinths are the act's deck stone as it is |
| 3   | A new biome without a new renderer? | better  | The first heavenly map needed no component and no material, two transition rows                                |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                                               |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                           |

## The playthrough checklist (QA)

To be checked in a full 1v1 and an 8v8 on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and the three fog areas over env2's cream marble
- [ ] the two `mire`s and the two `spring`s read as hazards at the fight's zoom, in play
- [ ] the four pools read as water at the fight's zoom, not as a hole
- [ ] the two undercrofts: nothing on L0 shows through the floor except through the four pits; the covers hold from inside
- [ ] the four portcullises and their levers draw right at either state (`map-shot` has no lever)
- [ ] the two breakable statues, before and after they break
- [ ] characters at every elevation (ADR-0061): undercroft, marble, plinth, balcony and the great plinth top
- [ ] the 26 stairs at `wide` in play: none reads as a hole under a plinth's shadow
- [ ] the 19 lights: the torches and braziers warm the marble without blowing it out under the 0.9 sun
- [ ] the five light shafts and the motes stay visible over the cream at `wide`
- [ ] friend blue and foe red at `wide` on the open marble, both teams, in a full lobby
- [ ] reduced motion: the motes stop; the springs and pools follow env2's zone rule

## Known gaps

- **The joints are a cracked-plate web, not square slabs.** `plates`
  is river ice's pattern: irregular pieces. Legacy's gallery is square
  slabs in mortar. At `near` and `wide` the difference is gone; at
  `close` the marble reads as crazy-paved pale stone, which is a fair
  marble floor but not a cut one. A `slabs` ground that draws its slabs
  is a renderer change, not this card's.
- **The pools are darker than legacy's.** env2's shared water is a
  teal in a hollow; legacy's pools are a pale cyan sheet. They read as
  water on the marble; they do not read as the shallow bright pools
  legacy drew. A paler shallow tone for a pool on a pale floor is a
  water-look question for the whole renderer, not a row here.
- **The floor is lighter than legacy's**, two steps at every zoom, the
  one act map where it is; the fight's colours keep their contrast on
  the shots, and the QA checklist asks for it in a full lobby.
- **Four trees and six ferns on white marble.** Map content on both
  halves; a pine on marble reads as odd, not as wrong, and is left as
  the card asked.
- **The pits, the gates, the levers, the statues and the banner are
  legacy.** As on every tunnel and hall map.
