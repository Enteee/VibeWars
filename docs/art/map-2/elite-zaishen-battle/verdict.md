# Map Rendering 2.0, Phase 8.20: the Elite Zaishen Battle in play, the verdict (#5164)

The first map on env2 under the **volcanic** act, and the third map on
the biome's materials after Ember Pits
([../ember-pits/verdict.md](../ember-pits/verdict.md)) and Scarred
Earth; its biome is **hall**, like Sunken Bastion and Ashen Courtyard,
so the act lays its basalt floor, its deck stone and, new on this card,
its pavings over a hall. The developer's half switches the map to env2
in play, gives the volcanic act a `paving` row so the processional way
is the act's crust and not the hall's pale flags, adds the
`act-basalt-floor` × `basalt-crust` transition and holds the bench;
this is the asset-designer's half: the act's floor and deck stone tuned
until they read as a dark hall under a bright sun and not as Ember
Pits' caldera, the shots and the rubric read against Cinder Sanctum's
([../cinder-sanctum/verdict.md](../cinder-sanctum/verdict.md)), the
biome's last map, and Ember Pits', its first.

## The act's floor, before and after

`act-basalt-floor` was Ember Pits' crust copied: small slabs at
`detailScale 0.8`, cracks 0.5, specks 0.6, on the act palette's
`0x2b2320`. Under this map's sun, 0.9 at 70° and warm, over a warm 0.75
ambient, the brightest light on any act map so far, that came out a
mid brown with pale blotches, lighter than legacy's floor and louder
than any floor §9 allows under 8v8. Volcanic light tints grey: the
same material that is a cooled crust under Ember Pits' dim red sky is
mud under this one. The fix is the one Ruin and the Hollow Deep's slate
taught: not a tone, a cut.

- **Dressed basalt flags.** `detailScale 1.7`, so a slab is a stride
  wide, not a cobble; four dealt shades a hair apart; a seam a step
  under the stone; cracks 0.2, chips 0.15, specks 0.25, no moss, no
  warm wear.
- **Pre-cooled.** The base is `0x1f2226`, a blue-black, so the warm sun
  brings it to a dark neutral grey. Mean over the north tiers shot:
  legacy `0x464743`, env2 before `0x4b4338`, after `0x373631`: a step
  under legacy, neutral where it was brown.
- **The deck stone cooled too.** `act-basalt-deck` came out a pale tan
  lighter than legacy's tiers; on `0x5c6068` it is a cool grey, mean
  `0x5f5f59` against legacy's `0x6c6556`, and still two steps lighter
  than the floor it stands on, as §1b asks.

No other map uses either material, so no other map moves
(`materials.test.ts`' spread). The crop
[elite-zaishen-battle-floor-before-after.webp](elite-zaishen-battle-floor-before-after.webp)
is the same window of the south-west crates shot before and after.

The three volcanic floors side by side, Ember Pits' crust, Cinder
Sanctum's slate and this hall's flags, each the env2 half of a `close`
shot:
[elite-zaishen-battle-volcanic-floors.webp](elite-zaishen-battle-volcanic-floors.webp).
They read apart: a dim red-brown crust under a red sky, a black slate parted by
seams, and large grey flags with few cracks.

## The shots

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. The combat shots are
the seeded bot fight; the map's only objective is annihilation, so no
frame holds an objective and the finder's full-frame rule can not be
met (see "Known gaps"). The finder settled on its best frame, at
2374,1034 on tick 433: a plinth and its stair, the processional way
crossing under it and the north spring above, with two shots in the
air and a telegraph on the ground.

```sh
company heavy node scripts/assets/map-shot.mjs elite-zaishen-battle <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs elite-zaishen-battle <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs elite-zaishen-battle <dir> --compare --at <x>,<y> --zoom close
```

| Zoom          | The fight                                                                                                  |
| ------------- | ---------------------------------------------------------------------------------------------------------- |
| `close`       | [elite-zaishen-battle-combat-compare-close.webp](elite-zaishen-battle-combat-compare-close.webp)           |
| `near`        | [elite-zaishen-battle-combat-compare-near.webp](elite-zaishen-battle-combat-compare-near.webp)             |
| `wide`        | [elite-zaishen-battle-combat-compare-wide.webp](elite-zaishen-battle-combat-compare-wide.webp)             |
| `near`, still | [elite-zaishen-battle-combat-compare-near-still.webp](elite-zaishen-battle-combat-compare-near-still.webp) |

The hall, the tiers, the plinths and the ways up and down:

| What                                                    | Where (`--at`) | Shot                                                                                                                         |
| ------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| the hall at `near`: the processional way, both plinths  | 2700,1200      | [elite-zaishen-battle-hall-near-compare-near.webp](elite-zaishen-battle-hall-near-compare-near.webp)                         |
| the north tier pair, its 1>2 and 2>3 stairs             | 2240,620       | [elite-zaishen-battle-north-tiers-middle-compare-close.webp](elite-zaishen-battle-north-tiers-middle-compare-close.webp)     |
| the south tier pair's east end and stairs               | 4180,1760      | [elite-zaishen-battle-south-tiers-east-compare-close.webp](elite-zaishen-battle-south-tiers-east-compare-close.webp)         |
| the west plinth and its brazier                         | 1410,1110      | [elite-zaishen-battle-west-plinth-compare-close.webp](elite-zaishen-battle-west-plinth-compare-close.webp)                   |
| the south plinth and its brazier                        | 3040,1480      | [elite-zaishen-battle-south-plinth-compare-close.webp](elite-zaishen-battle-south-plinth-compare-close.webp)                 |
| the processional way's edge, crust into flags           | 2560,1300      | [elite-zaishen-battle-processional-edge-compare-close.webp](elite-zaishen-battle-processional-edge-compare-close.webp)       |
| a north undercroft pit, its stair down and a portcullis | 1600,790       | [elite-zaishen-battle-north-pit-portcullis-compare-close.webp](elite-zaishen-battle-north-pit-portcullis-compare-close.webp) |
| a south undercroft pit under the south tier             | 3800,1640      | [elite-zaishen-battle-south-pit-east-compare-close.webp](elite-zaishen-battle-south-pit-east-compare-close.webp)             |
| the west mire by a wall and a pit cover                 | 810,1490       | [elite-zaishen-battle-mire-west-compare-close.webp](elite-zaishen-battle-mire-west-compare-close.webp)                       |
| the north spring under the north tier's torch           | 2687,789       | [elite-zaishen-battle-spring-north-compare-close.webp](elite-zaishen-battle-spring-north-compare-close.webp)                 |
| the north statue screen on the open floor               | 3388,860       | [elite-zaishen-battle-statue-screen-north-compare-close.webp](elite-zaishen-battle-statue-screen-north-compare-close.webp)   |
| the west corner: a tree and a brazier inside the rim    | 450,320        | [elite-zaishen-battle-west-corner-tree-compare-close.webp](elite-zaishen-battle-west-corner-tree-compare-close.webp)         |
| the south-west crates on the floor by the rim           | 560,2020       | [elite-zaishen-battle-crates-south-west-compare-close.webp](elite-zaishen-battle-crates-south-west-compare-close.webp)       |

## The floor, the tiers and the plinths

The hall floor is one material from rim to rim, and the first thing
the eye should pass over. On env2 it is large grey flags parted by a
dark seam, each a slab of four shades, with a crack or a chip every
few slabs and nothing growing; legacy's is a hand-drawn cobble of
small dark stones with a warm brown grain between them, busier at
`close` and the same at `wide`. Under the bright sun both halves are
lighter than Cinder Sanctum's slate, and env2's stays a step under
legacy's at every zoom (`north-tiers-middle-compare-close`,
`combat-compare-wide`).

The tiers and plinths are `act-basalt-deck`: coursed blocks a stride
long in a cool grey, two steps lighter than the floor, under the sun's
long shadow on the flags below (`south-tiers-east-compare-close`,
`west-plinth-compare-close`). Legacy's tiers are a pale speckled
ashlar with a thin bevel, and legacy's shadow is the same soft blur.
The 1>2 and 2>3 stairs are the hall's stair component on both halves
and read as ways up on both; on env2 the step the stair lands on is a
lit lip, so a stair up to a tier reads as such from the floor, not
only from above.

The four plinths carry a brazier each, legacy on both halves; its warm
pool over the cool grey deck is the one warm thing on the open floor
away from the torches, and the act's accent, a light and never a
surface, as §1b asks.

## The processional way

The `flagstones` paving down the middle resolves, through the act's
new `paving` row, to `basalt-crust`: Ember Pits' broken crust, laid as
flags. It is a darker, bluer cobble band down the middle of the grey
floor, breaking into the flags at its edges through the new
`brokenPaving` transition as split plates and grit
(`processional-edge-compare-close`, `hall-near-compare-near`). It
reads as a different paving, which is what a processional way is; at
`wide` it is a warm brown band across a grey hall, the loudest ground
in the frame after the springs (`combat-compare-wide`).
Before the row it fell through to the hall's pale `hall-flagstone`, a
near-white band that did not belong under this sun. See "Known gaps":
it is louder than the floor it crosses.

## Zone and water readability

| Zone     | Legacy                       | env2                                                                                                                                                                    |
| -------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mire`   | olive blotch on brown cobble | the same legacy blotch on grey flags; it is the one green thing on the open floor, and reads as a hazard at `close` and at the fight's zoom (`mire-west-compare-close`) |
| `spring` | cyan pool on brown cobble    | the same cyan pool on grey flags under a torch; the warmest and the coolest thing in frame sit side by side and neither is the floor (`spring-north-compare-close`)     |

The zones are legacy drawings on both halves (`LEGACY_FIELDS`); the
floor under them is what changed, and a calm grey floor leaves them
louder than a brown cobble did.

## The pits, the undercrofts and the decor

The four pits and their covers, the portcullises, the statue screens,
the levers and the stair torches are legacy on both halves. On env2
the pit's rim sits in the flags without a seam running through it, and
its cover is env2 ground, as on every tunnel map since #5094
(`north-pit-portcullis-compare-close`, `south-pit-east-compare-close`).

Of the 83 decor, env2 draws the cracks, rubble, masonry and ash drifts
as the act's and the biome's components; the crates, urns, braziers,
chains, bones, slabs and rune circles stay legacy and sit right on the
flags (`crates-south-west-compare-close`). The two trees and six ferns
are map content, left where they are; a tree inside a volcanic hall's
rim reads as odd on both halves and is not made worse by env2
(`west-corner-tree-compare-close`).

The embers fall over env2 as over legacy, as on Cinder Sanctum, and
stop under reduced motion with the rest (`combat-compare-near-still`).

## The rubric

Read against Cinder Sanctum's verdict, the biome's last map, and Ember
Pits', its first.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                                                                 |
| --- | -------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Floors look like materials, not flat colour? | better  | `north-tiers-middle-compare-close`, `west-plinth-compare-close`: dressed basalt flags with a seam, a crack and a chip, the crust band split into plates at its edge; legacy's floor is one cobble pattern at every scale |
| 2   | Walls have thickness and depth?              | better  | `south-tiers-east-compare-close`, `west-plinth-compare-close`: coursed deck faces under a lit lip, a long sun shadow on the flags; legacy's tier edge is a bevel over a speckle                                          |
| 3   | Edges and transitions more natural?          | better  | `processional-edge-compare-close`: the crust breaks into the flags as plates and grit; legacy cuts the band hard. The tier feet sit in the flags without a pasted edge, so no `deck-foot` row was needed                 |
| 4   | A coherent location?                         | better  | `combat-compare-wide`, `hall-near-compare-near`: one dark grey floor, a darker way down the middle, lit grey tiers and plinths with warm braziers; legacy's brown cobble and pale tiers read as two maps' materials      |
| 5   | Decorative components more convincing?       | same    | The braziers, crates, urns, screens and statues are legacy on both halves; env2's cracks and rubble are the act's, as on Cinder Sanctum                                                                                  |
| 6   | A stronger identity?                         | better  | a dark basalt hall under a hard sun with warm braziers on grey plinths says a volcanic hall at a glance, and does not say Ember Pits or Cinder Sanctum (`volcanic-floors`)                                               |
| 7   | Art style consistent?                        | same    | the legacy props, zones, pits and gates sit on env2's flags in the house line, as on every hall map                                                                                                                      |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                                                                                                    |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-close`, `-near`: team colour, bars and icons read the same on the flags as on the cobble; the figures stand off a calmer floor on env2                                                                                      |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-near`: the shots in the air and the ring on the ground read on either half; the ring sits a step cleaner on env2's quiet flags                                                                                              |
| 3   | Objectives easy to recognise?       | same    | Annihilation: there are none to draw. The start line, the spawn rings and the shrines are legacy, unchanged                                                                                                                                 |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`, `-near-still`: nothing on env2's floor competes with the figures; the floor is a step darker than legacy's and the fight's colours keep their contrast                                                               |
| 5   | Elevation changes understandable?   | better  | `south-tiers-east-compare-close`, `north-tiers-middle-compare-close`: lit lip, coursed face and the sun's shadow on the flags say which way is up and by how much, for L2 and again for L3; legacy's bevel said only that there was an edge |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                                          |
| --- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Rows and looks are data; the transitions snapshot is byte-stable across runs                      |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                                 |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Cinder Sanctum                                                             |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for elite-zaishen-battle in CI's render bench (developer's half, `benchmarks.md`) |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` (developer's half; 5400 by 2400, 4 layers)                                |
| 6   | Works with the existing map format?            | same    | Reads the map as it is; the paving row and the transition row are act data, no field added        |
| 7   | New components and materials without the core? | same    | None added: two act materials retuned, one act paving row and one transition row, all data        |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                                                         |
| --- | ----------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | Nothing new                                                                                                                      |
| 2   | Materials reused?                   | better  | The floor and deck are the act's rows retuned for their first user; the paving is Ember Pits' crust and cinder earth as they are |
| 3   | A new biome without a new renderer? | better  | The first volcanic-act map needed no component and no material, one paving row and one transition row                            |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                                                                 |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                                             |

## The playthrough checklist (QA)

To be checked in a full 8v8 match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and the two fog patches over env2's grey flags
- [ ] the two `mire`s and the two `spring`s read as hazards at the fight's zoom, in play
- [ ] the two undercrofts: nothing on L0 shows through the floor except through the four pits; the covers hold from inside
- [ ] the two portcullises and their levers draw right at either state (`map-shot` has no lever)
- [ ] the two breakables, the statue screens, before and after they break
- [ ] characters at every elevation (ADR-0061): undercroft, flags, low tier, plinth and high tier
- [ ] the 18 stairs at `wide` in play: none reads as a hole under a tier's shadow
- [ ] the 19 lights: the braziers and torches warm the flags without blowing out the deck lips under the 0.9 sun
- [ ] the processional way under a fight: a band, not a wall, at the fight's zoom
- [ ] reduced motion: the embers stop; the springs follow env2's zone rule
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- **The processional way is louder than its floor.** The act's
  `flagstones` paving is `basalt-crust`, Ember Pits' broken crust, and
  under this sun it is a dark blue cobble band busier than the flags
  either side (`processional-edge-compare-close`). It reads as a way;
  it also reads as the one piece of the caldera left in the hall. A
  dressed basalt paving for the act, a quieter cut of the same stone,
  is one material and one row; it is the next thing to tune if a
  fight on the way proves it loud, and it is not this card's.
- **Two trees and six ferns in a volcanic hall.** Map content on both
  halves; green on grey reads as odd, not as wrong, and is left as the
  card asked.
- **The fight finder can not pin this map.** Annihilation draws no
  objective, so `map-shot --combat`'s full-frame rule has nothing to
  frame; the combat shots are the finder's best frame, with shots in
  the air and a telegraph but no objective.
- **The pits, the gates and the screens are legacy.** As on every
  tunnel and hall map.
- **The floor is darker than legacy's** at every zoom, as on every act
  map; the fight's colours keep their contrast, and under this map's
  sun the gap is a step, not Cinder Sanctum's two.
