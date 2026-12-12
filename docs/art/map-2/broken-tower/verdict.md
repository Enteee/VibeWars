# Map Rendering 2.0, Phase 8.19: Broken Tower in play, the verdict (#5158)

The first **heights** map on env2 (tracker #4934). Its walls, decks,
stairs and beams are Sunken Bastion's
([../sunken-bastion/verdict.md](../sunken-bastion/verdict.md)):
`hall-ashlar`, `hall-deck-stone` and the oak. What is new on screen is
the ground: `weathered-slab`, a plateau of cracked slate, and `gravel`
at the two camps. Both had a material row and no map had drawn them.
The developer's half switches the map to env2 in play, adds the
`weathered-slab` × `shore` and `weathered-slab` × `gravel` rows at the
edges picked here, keeps the scatter off the stairs, the pit rims, the
covers, the gates, the rubble walls and the levers, and holds the
bench; this is the asset-designer's half: the slab and the gravel
retuned until they read as high broken ground and not as a hall's
floor, the heights row's `flagstones`, the shots, and the rubric read
against Sunken Bastion's verdict.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground: it lands on the stump top, at the
altar.

```sh
company heavy node scripts/assets/map-shot.mjs broken-tower <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs broken-tower <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs broken-tower <dir> --compare --at <x>,<y> --zoom close
```

| Zoom          | The fight                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------ |
| `close`       | [broken-tower-combat-compare-close.webp](broken-tower-combat-compare-close.webp)           |
| `near`        | [broken-tower-combat-compare-near.webp](broken-tower-combat-compare-near.webp)             |
| `wide`        | [broken-tower-combat-compare-wide.webp](broken-tower-combat-compare-wide.webp)             |
| `near`, still | [broken-tower-combat-compare-near-still.webp](broken-tower-combat-compare-near-still.webp) |

The card's close shots:

| What                                              | Where (`--at`)       | Shot                                                                                                     |
| ------------------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------- |
| the stump top (L3), the altar                     | 2712,1392            | [broken-tower-stump-top-compare-close.webp](broken-tower-stump-top-compare-close.webp)                   |
| the stump's south stair (2>3)                     | 2712,1560            | [broken-tower-stump-south-stair-compare-close.webp](broken-tower-stump-south-stair-compare-close.webp)   |
| the hill terrace's south-west stair (1>2)         | 2370,1839            | [broken-tower-hill-sw-stair-compare-close.webp](broken-tower-hill-sw-stair-compare-close.webp)           |
| the north spill and its rough steps               | 2560,560             | [broken-tower-north-spill-steps-compare-close.webp](broken-tower-north-spill-steps-compare-close.webp)   |
| the west rubble terrace's steps                   | 1800,1200            | [broken-tower-west-terrace-steps-compare-close.webp](broken-tower-west-terrace-steps-compare-close.webp) |
| the south ledge (L2)                              | 1830,2180            | [broken-tower-south-ledge-compare-close.webp](broken-tower-south-ledge-compare-close.webp)               |
| the fallen beam over the west lane                | 740,2015             | [broken-tower-fallen-beam-compare-close.webp](broken-tower-fallen-beam-compare-close.webp)               |
| the west camp's gravel edge                       | 700,1425             | [broken-tower-west-camp-edge-compare-close.webp](broken-tower-west-camp-edge-compare-close.webp)         |
| the west cellar pit                               | 1460,1392            | [broken-tower-cellar-west-pit-compare-close.webp](broken-tower-cellar-west-pit-compare-close.webp)       |
| the west lane's portcullis                        | 1942,1435            | [broken-tower-portcullis-west-compare-close.webp](broken-tower-portcullis-west-compare-close.webp)       |
| the west rubble wall (breakable)                  | 1942,1670            | [broken-tower-rubble-wall-west-compare-close.webp](broken-tower-rubble-wall-west-compare-close.webp)     |
| the open slab, north-east of the hill             | 2712,750             | [broken-tower-slab-plain-compare-close.webp](broken-tower-slab-plain-compare-close.webp)                 |
| the same, at `near`                               | 2712,750             | [broken-tower-floor-near-compare-near.webp](broken-tower-floor-near-compare-near.webp)                   |
| Broken Tower's slab beside Sunken Bastion's court | 2712,750 and 700,900 | [broken-tower-vs-sunken-bastion-ground.webp](broken-tower-vs-sunken-bastion-ground.webp)                 |

## Zone and water readability

The hazards and the water, legacy-painted zones over env2's slab:

| Zone or water        | Kind     | Where (`--at`) | Close                                                                                        |
| -------------------- | -------- | -------------- | -------------------------------------------------------------------------------------------- |
| west-mire            | `mire`   | 1101,2304      | [broken-tower-west-mire-compare-close.webp](broken-tower-west-mire-compare-close.webp)       |
| west-spring          | `spring` | 1097,703       | [broken-tower-west-spring-compare-close.webp](broken-tower-west-spring-compare-close.webp)   |
| north-west-meltwater | shallow  | 1724,433       | [broken-tower-meltwater-nw-compare-close.webp](broken-tower-meltwater-nw-compare-close.webp) |

Both zones are the loudest ground in their shots: the mire's olive is
the only warm, saturated patch on a cold blue-grey slab, and the
spring's pale cyan caustics are the brightest thing in frame. Legacy
lays them over its grass and grid; env2 lays the same art over slate
that is darker and cooler than either, so both gain contrast rather
than lose it. The meltwater is `pool`'s shallow tone under a dusk sun,
a dark teal with rings, inside the `weathered-slab` × `shore` row's
rocky lip: wet grit, pebbles and a few sedge tufts. It is darker than
legacy's pale cyan sheet and it reads as water, not as ice; see the
gaps.

## The slab and the gravel, retuned

- **`weathered-slab` has its own tone.** The row borrowed
  `BIOME_TONES.hall.ground`, so Broken Tower's plateau was Sunken
  Bastion's courtyard with bigger cells. It is now `WEATHERED_SLAB`
  (`0x363e4b`), a cold slate a step lighter and greyer than the hall's
  flags, held to the §9 light spread like every walked-on stone. The
  tone is the material's, not a biome tone: the legacy renderer still
  draws the heights in the hall's palette and `BIOME_TONES` is its
  table too, so Sunken Bastion's and Ashen Courtyard's sheets are
  unchanged.
- **The ground patches were the problem, not the cells.** Every floor
  gets its ground patches drawn in `highlight` and `shadow`; at
  `stone()`'s defaults they laid pale and near-black blobs over half
  the plateau, the first pass's camouflage look. Both now sit near the
  base, as `hall-flagstone`'s do, and the slabs are parted by their
  seams (0.62 darker), their cracks and chipped corners and their lit
  rims instead. `slab-plain-compare-close` and `floor-near-compare-near`
  are the result: large cold slabs, broken, with moss in a few cracks,
  calm under a fight. The voronoi at `scale: 448` shows no repeat at
  Wide (`combat-compare-wide`).
- **`gravel` is grit, not camouflage.** The same fault: a pale highlight
  and a near-black shadow made the camps a blotched tan. Both now sit a
  shade off the base, and the camp's identity is its specks and the
  fire's warmth on it (`west-camp-edge-compare-close`). The
  `weathered-slab` × `gravel` row is `grassIntoDirt` at width 40, with
  pebbles and a few tufts: the camp bleeds into the slab the way a
  trodden camp does, instead of ending at a cut line.
- **The heights' `flagstones` are the hall's flags.** The `tower-base`
  paving under the stump resolved to `hall-deck-stone`, the pale deck
  stone, so the stump's top and the ground at its foot were one pale
  slab and nothing said "up" (the pass-2 shot; the same fault Sunken
  Bastion's court had). The heights row now lays a `flagstones` paving
  in `hall-flagstone`, as the hall and wilds rows do:
  `stump-south-stair-compare-close` has the ring of dark flags at the
  stair's foot, broken into the pale terrace at its edge, and the pale
  deck above the coursed face; in `combat-compare-close` the ring is
  what marks the stump off from the terrace, where legacy has its grey
  cobble ring.
- **The shore.** `weathered-slab` × `shore` is the rocky edge at width
  22, as `hall-flagstone`'s, with fewer tufts (0.4): meltwater on a
  high plateau has grit and a little sedge, not reeds. No
  `weathered-slab` × `deck-foot` row: the deck feet in
  `hill-sw-stair-compare-close`, `south-ledge-compare-close` and
  `fallen-beam-compare-close` sit on the slab with their moss foot and
  shadow, as on Sunken Bastion.

## The decor on the slab

Of the 78 decor pieces, env2 draws 51: the 19 rocks, 10 cairns, 6 floor
cracks, 5 rubble heaps, 3 dead trees, 2 fallen masonry, and one each of
grave slab, moss patch, roots, puddle, moss run and creeping vines. The
cairns and rubble heaps are stacked stone in the slab's own greys with
moss, and sit on the slate as its own rubble
(`slab-plain-compare-close`, `rubble-wall-west-compare-close`). The 27
legacy pieces, 5 banners, 3 braziers, 3 bone scatters, 2 skulls, 2 chain
piles and one each of the rest, are mixed art beside them: the banners
on the terraces are the most visible. All sit on the slab without a
halo; none is on a stair or a pit rim.

## The rubric

Read against Sunken Bastion's verdict. **same** is Sunken Bastion's
level, **better** or **worse** a step from it, with the shot that shows
it.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                                   |
| --- | -------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Floors look like materials, not flat colour? | better  | `slab-plain-compare-close`, `floor-near-compare-near`: large cold slabs parted by seams, cracks and chips, moss in a few; legacy is a flat grass-and-grid                                  |
| 2   | Walls have thickness and depth?              | same    | `south-ledge-compare-close`, `fallen-beam-compare-close`: coursed faces with a moss foot under lit tops; the beam's piers are coursed stone and its shadow lands on the slab               |
| 3   | Edges and transitions more natural?          | same    | `west-camp-edge-compare-close`: the camp bleeds into the slab with pebbles and tufts; `meltwater-nw-compare-close`: a rocky lip, not a cut                                                 |
| 4   | A coherent location?                         | better  | `combat-compare-wide`: one cold slate plateau under a broken hill of pale stone, two warm camps; legacy is grass, dirt and grid under the same hill                                        |
| 5   | Decorative components more convincing?       | same    | 51 of 78 pieces are env2's stone, moss and dead wood on the slab; the 27 legacy pieces are mixed art beside them                                                                           |
| 6   | A stronger identity?                         | better  | `vs-sunken-bastion-ground`: Broken Tower's slab beside Sunken Bastion's court, env2 both; a cold blue slate in large broken cells against warm brown flags in courses, and they read apart |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light as Sunken Bastion's; the deck stone, the ashlar and the oak are the same materials                                                                         |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                                       |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Characters still easy to identify?  | same    | `combat-compare-near`: team colour is the strongest contrast on the slab and the deck stone alike                                                                              |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-close`: the shot and the telegraph read on the pale stump top                                                                                                  |
| 3   | Objectives easy to recognise?       | same    | Relic run: the altar and the relic rings are the legacy renderer's, unchanged, on the stump top                                                                                |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`: the slab is calmer than legacy's grass; the mires and springs are the loudest ground                                                                    |
| 5   | Elevation changes understandable?   | better  | `stump-south-stair-compare-close`, `hill-sw-stair-compare-close`: pale deck over a coursed face over dark flags or slab, stairs as treads; legacy's hill is a brown paper edge |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                  |
| --- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Materials are data; the same seed bakes the same tile                     |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                         |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Sunken Bastion                                     |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for broken-tower in CI's render bench (developer's half)  |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` and the env2 cap (developer's half)               |
| 6   | Works with the existing map format?            | same    | Reads the map as it is, four layers, overhangs, pits and all              |
| 7   | New components and materials without the core? | same    | No material, one tone, two transition rows, two row retunes, no component |

### Maintainability

| #   | Question                           | Verdict | Evidence                                                                                                   |
| --- | ---------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------- |
| 1   | Components authored independently? | same    | Nothing new to author                                                                                      |
| 2   | Materials reused?                  | same    | The hall's walls, decks, flags and oak carry the hill; only the ground is the heights' own                 |
| 3   | Palette and lighting coherent?     | same    | One cold slate under the hall's warm torches; the camp fires warm the gravel as the torches warm the flags |
| 4   | Map designers control composition? | same    | Through the existing fields only                                                                           |
| 5   | Responsibilities separated?        | same    | Interpretation, components, placement rules and materials stay apart                                       |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 ground
- [ ] the four zones line up with env2's slab and read as before, the mires over the slab and the springs beside the camps
- [ ] the cellar: nothing on layer 0 shows through the plateau; the cut-away, the three pits' mouths and the gallery hold from inside
- [ ] the two fallen beams: players under them stay readable, and the beam's shadow lands on the slab, not on a deck
- [ ] the meltwater's shore covers no pit rim and no gate
- [ ] the four gates, two rubble walls and two levers, legacy art on env2 slab, in play
- [ ] the twenty lights warm the stone without blowing out the stump top; torches keep their flicker
- [ ] characters over the map at every elevation (ADR-0061), the stump at L3 included
- [ ] reduced motion: the water follows env2's water rule
- [ ] 8v8: still and follow p95 against legacy (developer's numbers)
- [ ] `ENV2_CEILINGS` pass for this map in CI (developer's half)

## Known gaps

- The meltwater is darker than legacy's: `pool`'s shallow tone under a
  dusk sun, a dark teal where legacy is a pale cyan sheet. It is water
  at every zoom; if play wants it paler, the step is `SHARED.shallow`,
  for every env2 map.
- The four ruin decks, the spills and the rubble terraces, are plain
  `hall-deck-stone`: large pale blocks with a coursed face, the same
  stone as the hill terrace. Nothing in a `ruin` deck's look says
  broken; a cracked or tumbled deck top is a material or a component,
  out of this card.
- The hill terrace and the stump top are pale under their torches, the
  brightest ground on the map. It is the raised stone saying "up", as
  on Sunken Bastion, and the fight on it stays readable
  (`combat-compare-close`); if play finds it glaring, the step is a
  darker `hall-deck-stone`, for every hall and heights map.
- The shore's sedge tufts are the `rocky` edge's; a frozen plateau
  would have none, and a tuftless rocky edge is a transition kind, out
  of this card.
- The cellar is shot from above only: `--at` moves the camera, and the
  cut-away opens for a player below, so the gallery and the shafts are
  QA's. The pit stairs are legacy art.
- The 27 legacy decor kinds (banner, brazier, bone scatter, skull and
  the rest) are mixed art beside env2's stone; the banners on the
  terraces are the most visible of it.

No **worse** in gameplay readability. Under the operator's standing
order of 12-10, QA merges once the gates pass.
