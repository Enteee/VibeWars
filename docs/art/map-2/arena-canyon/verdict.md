# Map Rendering 2.0, Phase 8.15: Canyon in play, the verdict (#5144)

The third **desert** map on env2, after Elonian Plateau (#5093) and
Sandstone Steps (#5140), on the tracker #4934: a sandstone canyon
between two long rim terraces, a watchtower and a watch-house on the
north rim, a stone arch and two plank bridges across, two streams on
the floor, and five galleries under it, each with its shaft. The
developer's half switches the map to env2 in play, sweeps the deck
shadow (below), tests the decor split and the shaft and cover
clearances, holds the bench and writes the tests; this is the
asset-designer's half: the tower, arch and bridges checked under the
desert row as it is, the decor on the sand, the shots, and the rubric
read against Elonian Plateau's verdict
([../elonian-plateau/verdict.md](../elonian-plateau/verdict.md)), the
map whose row this one reuses without a new material or transition.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground: it lands at the rope bridge's south
foot, on the floor by the bed-stream.

```sh
company heavy node scripts/assets/map-shot.mjs arena-canyon <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs arena-canyon <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs arena-canyon <dir> --compare --at <x>,<y> --zoom close
```

| Zoom          | The fight                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------ |
| `close`       | [arena-canyon-combat-compare-close.webp](arena-canyon-combat-compare-close.webp)           |
| `near`        | [arena-canyon-combat-compare-near.webp](arena-canyon-combat-compare-near.webp)             |
| `wide`        | [arena-canyon-combat-compare-wide.webp](arena-canyon-combat-compare-wide.webp)             |
| `near`, still | [arena-canyon-combat-compare-near-still.webp](arena-canyon-combat-compare-near-still.webp) |

The tower, the arch, the bridges, the ways up and down, close:

| What                                        | Where (`--at`) | Shot                                                                                                         |
| ------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------ |
| the watchtower (L3) on the north rim        | 1955,315       | [arena-canyon-watchtower-compare-close.webp](arena-canyon-watchtower-compare-close.webp)                     |
| the ladder (L2 to L3)                       | 1955,425       | [arena-canyon-ladder-compare-close.webp](arena-canyon-ladder-compare-close.webp)                             |
| the watch-house roof (L3) and its stairs    | 1765,315       | [arena-canyon-watch-house-roof-compare-close.webp](arena-canyon-watch-house-roof-compare-close.webp)         |
| the watch-walk, the L3 bridge               | 1870,315       | [arena-canyon-watch-walk-bridge-l3-compare-close.webp](arena-canyon-watch-walk-bridge-l3-compare-close.webp) |
| the rope bridge, the L2 bridge              | 1420,815       | [arena-canyon-rope-bridge-l2-compare-close.webp](arena-canyon-rope-bridge-l2-compare-close.webp)             |
| the stone arch (L2) and its two ramps       | 1000,955       | [arena-canyon-arch-compare-close.webp](arena-canyon-arch-compare-close.webp)                                 |
| the north rim's rough steps, the east shaft | 2340,805       | [arena-canyon-terrace-rough-steps-compare-close.webp](arena-canyon-terrace-rough-steps-compare-close.webp)   |
| the stairs-landing up to the south rim      | 2360,1090      | [arena-canyon-stairs-landing-compare-close.webp](arena-canyon-stairs-landing-compare-close.webp)             |
| the junction shaft                          | 1170,793       | [arena-canyon-junction-shaft-compare-close.webp](arena-canyon-junction-shaft-compare-close.webp)             |
| the west shaft and the west ledges' steps   | 758,990        | [arena-canyon-west-shaft-compare-close.webp](arena-canyon-west-shaft-compare-close.webp)                     |
| the floor from near: bridge, stream, rim    | 1400,900       | [arena-canyon-floor-near-compare-near.webp](arena-canyon-floor-near-compare-near.webp)                       |

## Zone and water readability

The two hazards are legacy-painted zones, one on the north rim's deck
stone and one on the floor; the two streams are env2's shallow water
on the floor.

| Zone or water  | Kind       | Where (`--at`) | Close                                                                       |
| -------------- | ---------- | -------------- | --------------------------------------------------------------------------- |
| sunbaked-flats | `scorched` | 839,401        | [scorched-compare-close.webp](arena-canyon-scorched-compare-close.webp)     |
| river-mire     | `mire`     | 1928,1282      | [seep-mire-compare-close.webp](arena-canyon-seep-mire-compare-close.webp)   |
| seep           | shallow    | 1938,1286      | [seep-mire-compare-close.webp](arena-canyon-seep-mire-compare-close.webp)   |
| bed-stream     | shallow    | 850,1070       | [bed-stream-compare-close.webp](arena-canyon-bed-stream-compare-close.webp) |

**The zones hold.** `scorched-compare-close`: the crust with its lava
seams and sparks is the only hot orange on the map, and on the north
rim's pale `sandstone-deck` it is darker against its ground than on
legacy's grey gravel. `seep-mire-compare-close`: the mire's olive is a
clear step greener and lighter than the floor beside the seep, at the
foot of the south rim's face, the same patch over either ground.
Neither zone was tuned.

**The streams are water in a canyon.** The seep and the bed-stream are
env2's shallow tone, a deep teal a step darker than legacy's pale
cellular cyan, in a dark shore band with pebbles and a few reeds, the
only green on the floor (`bed-stream-compare-close`,
`floor-near-compare-near`). The shore stays off every shaft rim: the
junction shaft and the west shaft sit beside the bed-stream with their
dark steps clear of it (`junction-shaft`, `west-shaft`).

## The desert row holds, and the deck shadow

- **No new material.** The rims, the arch, the stairs-landing and the
  tower's top are `sandstone-deck`, the watch-house roof the desert's
  own flat sandstone (#5140), the rims' faces `sandstone-ashlar`, the
  floor `desert-sand`; the two bridges are planks. Nothing threw and
  nothing fell back.
- **The deck shadow sweeps each side** (the developer's fix in this
  card, `deck-shadow-elonian-plateau-before-after.webp`). Canyon's rims
  are long concave bands, and the convex hull of each covered the whole
  floor: the developer's first shoot had the canyon black between the
  rims. The
  shadow is now the outline moved and each side swept, as the lighting
  pass's sun shadow already did, so the rims' shadow is a band along
  their faces (`floor-near-compare-near`, `terrace-rough-steps`) and
  the floor keeps its own tone. On Elonian Plateau's convex mesas the
  before/after shows no change a player would see.
- **The floor is as dark as legacy's.** Under this map's dim cool
  ambient the sand is a shaded brown, not Elonian Plateau's lit tan:
  in the `floor-near` window the two sides' means are 84/85/78 against
  80/80/71, legacy and env2. It reads as the floor of a canyon in
  shadow, which is the map; the pale rims above it are what say "up".
- **The watchtower and the watch-house.** The tower's top is the
  terrace's stone with a lit edge all round and the brazier's warmth on
  it, over a coursed face toward the ladder; legacy's is a lit room with
  a lantern. The watch-house is a pale flat roof over its dark coursed
  south face, where legacy has a scaled roof and a brick wall
  (`watchtower-compare-close`, `watch-house-roof-compare-close`). The
  ladder is legacy's, now a wooden ladder with rungs against the face,
  where legacy drew a plank strip. The two hanging cages cast their
  shadow on the deck.
- **The bridges.** The rope bridge (L2) is planks across the floor and
  the bed-stream, its north foot on the rim's steps and its south foot
  on the ledge's rough steps (`rope-bridge-l2`, `floor-near`); the
  watch-walk (L3) is a short plank span from the watch-house roof to
  the tower, with its own lit edge (`watch-walk-bridge-l3`). Each is at
  its own deck depth; whether the L3 span's shadow lands on the L2
  ground alone is QA's, no shot has both bridges under one sun line.
- **The arch** is a pale stone span across the floor with its face
  along the west side and `ramp` treads at either end
  (`arch-compare-close`); legacy's is a brick strip with chevron ramps.
- **The shafts** are legacy pit art with #5137's palette: dark steps
  from the rim to the gallery, a lit lip along the rim. The five read
  as holes in the floor beside the pale ways up (`junction-shaft`,
  `west-shaft`, `terrace-rough-steps`); legacy's shaft steps are pale
  slabs that read as ramps up.
- **The decor on the sand.** Of the 47 pieces, env2 draws 8 in its own
  components: rubble-heap 3, floor-crack 3, rock 1, fallen-masonry 1.
  The other 39 keep the legacy art: bone-scatter 6,
  torch-bracket-unlit 6, broken-sword 5, ash-drift 3, iron-grating 3,
  and 1 or 2 each of skull, chain-pile, broken-urn, banner-torn,
  wall-crack, cobweb, bones, rune-circle, hanging-chain and
  shield-plaque. They sit on the sand and the deck with their shadows
  as on Elonian Plateau; the cages and plaques hang on the faces.

## The rubric

Read against Elonian Plateau's verdict: **better**, **same** or
**worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                       |
| --- | -------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | same    | `combat-compare-close`: the rim is dressed slabs with chips and seams, the floor grained sand under them; legacy is a gravel stipple           |
| 2   | Walls have thickness and depth?              | same    | `terrace-rough-steps`, `watch-house-roof`: a coursed face under a lit top, the sun shadow along its foot; the stairs as treads                 |
| 3   | Edges and transitions more natural?          | same    | `bed-stream`, `floor-near`: the streams in a dark shore with pebbles and reeds; legacy's water has a soft edge on gravel                       |
| 4   | A coherent location?                         | same    | `combat-compare-wide`: one canyon between two pale rims, a tower on the north, teal water on a shaded floor; legacy is the same canyon in grey |
| 5   | Decorative components more convincing?       | same    | The 8 env2 pieces sit on the sand as on Elonian Plateau; the 39 legacy pieces are mixed art beside them                                        |
| 6   | A stronger identity?                         | same    | `watchtower`, `arch`: a sandstone canyon with a watch on its rim, legacy's and env2's alike; the shaded floor is the map's, not the row's      |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light as Elonian Plateau's; `stairs-landing`: the deck stone and the courses are its                                 |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                               |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Characters still easy to identify?  | same    | `combat-compare-near`: team colour and bars are the strongest contrast on the sand, the planks and the deck stone                                      |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-close`: the shot and the three telegraphs read on the floor and the bridge's foot                                                      |
| 3   | Objectives easy to recognise?       | same    | Annihilation: none on the ground                                                                                                                       |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`: the floor is as dark and as calm as legacy's; the streams and the pale rims frame it                                            |
| 5   | Elevation changes understandable?   | better  | `floor-near`, `junction-shaft`: pale rims over a shaded floor, their shadow at their feet, stairs as treads; the shafts are dark holes, not pale ramps |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                  |
| --- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Materials are data; the same seed bakes the same tile                     |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                         |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Elonian Plateau                                    |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for arena-canyon in CI's render bench (developer's half)  |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` and the env2 cap (developer's half)               |
| 6   | Works with the existing map format?            | same    | Reads the map as it is: four layers, five tunnels, five pits, two bridges |
| 7   | New components and materials without the core? | same    | Nothing new: one row in `ENV2_MAPS` and the deck shadow's sweep           |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                         |
| --- | ----------------------------------- | ------- | -------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | Nothing new to author                                                            |
| 2   | Materials reused?                   | better  | The desert row's materials draw a third map with no edit                         |
| 3   | A new biome without a new renderer? | same    | `desert` is a row of materials; this map changed none of its cells               |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                 |
| 5   | Responsibilities separated?         | same    | The shadow fix is in the deck component alone; interpretation and rows untouched |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 ground
- [ ] the two zones line up with env2's ground and read as before; the mire slows as it did
- [ ] the five galleries from inside: #5137's dark steps from below, the cut-away with #5068's zone fade, every cover env2 ground (#5094, #5128)
- [ ] the two bridges: the L3 watch-walk's shadow falls past the L2 rope bridge's top, not on it; figures on each at their own depth
- [ ] the ladder and the watch-house stairs: a climb reads at both ends
- [ ] 8v8: friend blue and foe red at Wide on the shaded floor
- [ ] the ten lights warm the deck stone without blowing out the tower's top under its brazier
- [ ] characters over the map at every elevation (ADR-0061)
- [ ] reduced motion: the streams follow env2's water rule
- [ ] `ENV2_CEILINGS` pass for this map in CI (developer's half)

## Known gaps

- **The rims' faces are grey under a warm top**, as on Elonian Plateau:
  `sandstone-ashlar`'s small cool courses beside the pale deck
  (`terrace-rough-steps`, `watch-house-roof`). The desert wall material
  that verdict asked for is still the step; Canyon has more face than
  either map before it, so it is the map that will show it most.
- **The watchtower's top is the terrace's stone.** `tower` resolves to
  `sandstone-deck`, so the tower is a lit square on the same stone as
  the rim, parted from it by its edge and its face; legacy's lit room
  with a lantern said "tower" louder. The brazier's glow carries it at
  `close`; at `near` it is the ladder and the cages that mark it. A
  tower cap, flagged or crenellated, is a component, out of this card.
- **The floor is shaded brown, not sand.** It matches legacy's tone to
  within a few units, and the map's ambient makes it so; if the desert
  wants its canyon lit, the step is the map's lighting, not the row.
- **The shafts' chevrons are faint.** #5137's palette draws the pit
  steps dark; at `near` a shaft is a dark rectangle with a lit lip. The
  holes read as holes, which is the rule; the step, if play misses one,
  is `pitRampPalette`'s ink, for every env2 pit.
- The 39 legacy decor kinds are mixed art beside env2's stone; the
  bone scatters and swords on the deck are the most visible of it.

No **worse** in gameplay readability. Under the operator's standing
order of 12-10, QA merges once the gates pass.
