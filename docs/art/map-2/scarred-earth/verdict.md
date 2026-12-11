# Map Rendering 2.0, Phase 8.11: Scarred Earth in play, the verdict (#5125)

The second **volcanic** map on env2, after Ember Pits
([../ember-pits/verdict.md](../ember-pits/verdict.md)), and the first
capture-point map on it. The developer's half switches the map to env2
in play and holds the bench; this is the asset-designer's half: the
ruin read of the five hulks, the shots, and the rubric read against
Ember Pits' verdict. No new biome, act or deck look: the `volcanic` row
of `materials/biomes.ts` draws it, with one new material.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground; on this map it happens on the great
hulk, under the great deck's capture point.

```sh
company heavy node scripts/assets/map-shot.mjs scarred-earth <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs scarred-earth <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs scarred-earth <dir> --compare --at <x>,<y> --zoom close
```

| Zoom          | The fight                                                                                    |
| ------------- | -------------------------------------------------------------------------------------------- |
| `close`       | [scarred-earth-combat-compare-close.webp](scarred-earth-combat-compare-close.webp)           |
| `near`        | [scarred-earth-combat-compare-near.webp](scarred-earth-combat-compare-near.webp)             |
| `wide`        | [scarred-earth-combat-compare-wide.webp](scarred-earth-combat-compare-wide.webp)             |
| `near`, still | [scarred-earth-combat-compare-near-still.webp](scarred-earth-combat-compare-near-still.webp) |

The hulks, the craters, the trenches and the ways up:

| What                                       | Where (`--at`) | Shot                                                                                                   |
| ------------------------------------------ | -------------- | ------------------------------------------------------------------------------------------------------ |
| the great hulk and the great deck on it    | 2700,1400      | [scarred-earth-great-deck-compare-close.webp](scarred-earth-great-deck-compare-close.webp)             |
| the great hulk's west stairs, both flights | 2280,1400      | [scarred-earth-great-stair-west-compare-close.webp](scarred-earth-great-stair-west-compare-close.webp) |
| the north-west hulk, its point and lever   | 1750,640       | [scarred-earth-hulk-nw-compare-close.webp](scarred-earth-hulk-nw-compare-close.webp)                   |
| the west crater and its slope              | 1900,1230      | [scarred-earth-crater-west-compare-close.webp](scarred-earth-crater-west-compare-close.webp)           |
| the north-west crater                      | 2420,520       | [scarred-earth-crater-nw-compare-close.webp](scarred-earth-crater-nw-compare-close.webp)               |
| over the north trench                      | 2700,1020      | [scarred-earth-trench-north-compare-close.webp](scarred-earth-trench-north-compare-close.webp)         |
| the north trench's west mouth and its gate | 1500,1020      | [scarred-earth-gate-nw-compare-close.webp](scarred-earth-gate-nw-compare-close.webp)                   |
| the toppled beam                           | 1610,242       | [scarred-earth-overhang-beam-compare-close.webp](scarred-earth-overhang-beam-compare-close.webp)       |

## Zone readability

The four zones are legacy-painted, and the rule is Ember Pits': they
stay the loudest ground, over anything env2 draws.

| Zone        | Kind     | Where (`--at`) | Close                                                                                                  |
| ----------- | -------- | -------------- | ------------------------------------------------------------------------------------------------------ |
| west-mire   | `mire`   | 1340,1612      | [scarred-earth-zone-mire-west-compare-close.webp](scarred-earth-zone-mire-west-compare-close.webp)     |
| west-spring | `spring` | 1000,1243      | [scarred-earth-zone-spring-west-compare-close.webp](scarred-earth-zone-spring-west-compare-close.webp) |

The mire is a sheet of olive slime with pale rings, the spring a pool of
lit teal water; the crust under them is a brown-black that env2 keeps a
step darker than legacy's, so both are louder on env2 than today, not
quieter. Nothing env2 draws comes near them: the crust's seams are a
dark red-brown, its cracks a hairline, and the cinders' grains three
dull points. The east pair is the same art mirrored.

## Capture-point readability

The five points sit on the five hulks, the centre one on the great deck.
Their rings are legacy's, drawn over env2's floor: `hulk-nw-compare-close`
has the north-west ring on the ruin stone and `combat-compare-near` the
centre ring under the fight on the great deck. On both the ring is the
only saturated line on a grey-brown surface, as it was on legacy's
cracked slabs. The lever beside the north-west point keeps its post and
its lit head.

## Ruins, not platforms

The card's one art question: the volcanic row resolved every deck look
to `basalt-deck`, so the first env2 shot drew the five hulks as the same
tidy ashlar as the great deck, lit and whole, where legacy draws them as
a dark, cracked wreck
([scarred-earth-hulk-before-after.webp](scarred-earth-hulk-before-after.webp),
env2 before on the left, after on the right). A hulk that reads as a
clean platform is a wrong read of the map: the great deck is the one
intact thing on it.

`materials/library.ts` gets **`basalt-ruin`**: the volcanic deck stone
taken more than half-way toward the biome's rock, laid as a broken
pavement rather than a deck. Its slabs are little more than half the
great deck's size, one in five scorched dark, parted by seams near black
and wider than the deck's; a square, chipped lip where the deck's is
rounded, most slabs cracked or chipped, no moss, and a dull sheen. A
first cut kept the deck's slab size and only darkened the tone, and under
the braziers' light it read as the same clean ashlar: the size of the
pieces, not their shade, is what says broken. The `volcanic`
row of `materials/biomes.ts` points its `ruin` look at it, as the jungle
row points its at `ruin-stone`; no other biome's ruins change, and no
map is special-cased. `materials.test.ts` holds the hulk between the
crust and the deck in tone, twice as cracked as the deck, its slabs
under two thirds the deck's size, moss-free and square-lipped.

In `great-deck-compare-close` the hulk is now a shade between the crust
and the deck, a tight pavement of small, scorched and chipped slabs,
and the great deck stands on it in large whole blocks, the one intact
stone, lit by its brazier. In `combat-compare-wide` the five hulks read as five wrecks on
a dark field, the great deck as the prize in the middle.

## The art pass

None. Scarred Earth stands on Ember Pits' materials: `lava-crust`
ground, `basalt-wall` walls, `basalt-deck` decks and stairs,
`cinder-earth` under the ash tracks, and the `crack` transition row
where a track crosses the crust. Its cinders, floor crack, fallen masonry
and grave slabs are env2's props from #5064 and #5074; the rest of its
decor stays legacy, as on Ember Pits, and sits on the crust without a
seam. No new transition row: the shots show no hard edge at a deck foot
or a stair foot that the existing rows do not already soften, and the
craters' slopes are legacy's on both halves.

## The rubric

Read against Ember Pits' verdict, the biome's first.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                          |
| --- | -------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | same    | `combat-compare-near`: Ember Pits' crust, dark plates with warm seams, under the fight                            |
| 2   | Walls have thickness and depth?              | same    | `great-deck-compare-close`: the hulk's face and the deck's face are courses in shadow, their tops lit             |
| 3   | Edges and transitions more natural?          | same    | `great-stair-west-compare-close`: the two flights step from crust to hulk to deck without a cut                   |
| 4   | A coherent location?                         | better  | `combat-compare-wide`: five wrecks on a scorched field around one whole deck; legacy's hulks are one flat pattern |
| 5   | Decorative components more convincing?       | same    | The props are Ember Pits'; `hulk-nw-compare-close`: cinders as grey drifts, no change                             |
| 6   | A stronger identity?                         | better  | The ruin stone: broken basalt is the map's own thing beside Ember Pits' caldera                                   |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light as Ember Pits'; `combat-compare-wide` beside its wide reads as one world          |

### Gameplay readability

| #   | Question                                  | Verdict | Evidence                                                                                                      |
| --- | ----------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?        | same    | `combat-compare-near`: team colour is the strongest colour on the hulk, as on legacy's slabs                  |
| 2   | Projectiles and telegraphs visible?       | same    | `combat-compare-close`: the shot and the telegraph read on the deck stone as on legacy's                      |
| 3   | Objectives easy to recognise?             | same    | `hulk-nw-compare-close`, `combat-compare-near`: the capture rings are the only saturated lines on their hulks |
| 4   | Readable at normal gameplay zoom?         | same    | `combat-compare-near`: the hulk is low-contrast slabs; the fight and the ring sit on top of it                |
| 5   | Elevation changes understandable?         | better  | `great-deck-compare-close`: crust, hulk, deck are three tones with lit edges and dark faces; legacy's are two |
| 6   | Decoration avoids confusing the geometry? | same    | No prop reads as a wall or a zone; the toppled beams keep their legacy art and shadow                         |
| 7   | Hazard zones read over the crust?         | same    | `zone-mire-west-compare-close`, `zone-spring-west-compare-close`: both louder than anything env2 draws        |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                                          |
| --- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | A material row, no new prop; the bake is seeded as before                                         |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                                 |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Ember Pits                                                                 |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for scarred-earth in CI's render bench; the numbers are the developer's row       |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` and the env2 cap; four layers over 5400x2800, the PR's bench says how far |
| 6   | Works with the existing map format?            | same    | Reads the map as it is; 14 pits, 2 tunnels, 4 gates, 2 overhangs all legacy fields                |
| 7   | New components and materials without the core? | same    | One material and one look in a biome row                                                          |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                              |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | No new component                                                                      |
| 2   | Materials reused?                   | same    | Everything but the ruin stone is Ember Pits'; the ruin stone is the biome's own tones |
| 3   | A new biome without a new renderer? | same    | `volcanic` is a row of materials; Cinder Sanctum will inherit the ruin look           |
| 4   | Map designers control composition?  | same    | Through the existing fields only: a deck's `look` picks the stone                     |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                  |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 ground
- [ ] the two mires and the two springs line up with env2's floor and read as before
- [ ] the five capture points and their rings over env2's hulks
- [ ] the four levers open their gates; a gate sits on env2's ground without a seam from either side
- [ ] the trenches: the cut-away under a player inside, nothing of layer 0 through the floor except through the 14 mouths
- [ ] the two toppled beams cover what they covered (ADR-0061)
- [ ] the 24 lights warm the crust and the hulks without blowing out the great deck; the low sun keeps the hulks' long shadows
- [ ] characters over the map at every elevation
- [ ] reduced motion: nothing moves beyond env2's budgeted atmosphere
- [x] `ENV2_CEILINGS` pass for this map in CI (shard 9 at 6089f9a, run 48795383027)

## Known gaps

- The legacy decor kinds listed on the card (braziers, rune circles,
  bone scatter, urns, skulls, swords, reliefs, plaques, unlit brackets
  and the singles) are mixed art beside the env2 props, as on Ember
  Pits.
- The craters' slopes (`crater-west-compare-close`,
  `crater-nw-compare-close`) are legacy's flat chevron slabs on both
  halves; a pit's ramp is not env2's yet on any map.
- The tunnel covers are legacy's speckled ground over env2's crust
  (`trench-north-compare-close`); the covers are a `LEGACY_FIELDS` item
  and read the same on both halves.
