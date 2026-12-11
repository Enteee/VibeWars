# Map Rendering 2.0, Phase 8.6: Elonian Plateau in play, the verdict (#5093)

The seventh production map on env2, the first **desert** map and, at
5520 by 3360 with four layers, the largest yet (Q324: one of three
parallel map cards). The developer's half switches the map to env2 in
play, checks the scatter, adds the tests and holds the bench; this is
the asset-designer's half: the `desert` row's three materials, which no
map had drawn before, tuned for a floor under a 50 degree sun; the two
transition rows the map needed, at the seep and at the mesas' feet; the
shots; and the rubric read against Moss Vale's verdict
([../moss-vale/verdict.md](../moss-vale/verdict.md)), the last big open
map, and Ember Pits' ([../ember-pits/verdict.md](../ember-pits/verdict.md)),
the last map whose biome row was new.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground.

```sh
company heavy node scripts/assets/map-shot.mjs elonian-plateau <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs elonian-plateau <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs elonian-plateau <dir> --compare --at <x>,<y> --zoom close
```

The fight on the sand, at each zoom:

| Zoom          | The fight                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `close`       | [elonian-plateau-combat-compare-close.webp](elonian-plateau-combat-compare-close.webp)           |
| `near`        | [elonian-plateau-combat-compare-near.webp](elonian-plateau-combat-compare-near.webp)             |
| `wide`        | [elonian-plateau-combat-compare-wide.webp](elonian-plateau-combat-compare-wide.webp)             |
| `near`, still | [elonian-plateau-combat-compare-near-still.webp](elonian-plateau-combat-compare-near-still.webp) |

The structures close, and the ground they stand on:

| What                              | Where (`--at`) | Shot                                                                                                             |
| --------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------- |
| the natural arch                  | 2270,820       | [elonian-plateau-natural-arch-compare-close.webp](elonian-plateau-natural-arch-compare-close.webp)               |
| the west mesa's foot              | 1600,1330      | [elonian-plateau-west-mesa-foot-compare-close.webp](elonian-plateau-west-mesa-foot-compare-close.webp)           |
| the west mesa, `wide`             | 1531,1007      | [elonian-plateau-west-mesa-compare-wide.webp](elonian-plateau-west-mesa-compare-wide.webp)                       |
| the west lift                     | 1860,1360      | [elonian-plateau-west-lift-compare-close.webp](elonian-plateau-west-lift-compare-close.webp)                     |
| the north-east lift               | 3440,1260      | [elonian-plateau-north-east-lift-compare-close.webp](elonian-plateau-north-east-lift-compare-close.webp)         |
| the fin stair                     | 2500,1850      | [elonian-plateau-fin-stair-compare-close.webp](elonian-plateau-fin-stair-compare-close.webp)                     |
| inside the passage                | 2820,1632      | [elonian-plateau-passage-inside-compare-close.webp](elonian-plateau-passage-inside-compare-close.webp)           |
| the passage's south mouth         | 2705,1865      | [elonian-plateau-passage-mouth-south-compare-close.webp](elonian-plateau-passage-mouth-south-compare-close.webp) |
| bones on the sand, west           | 963,2308       | [elonian-plateau-bones-west-compare-close.webp](elonian-plateau-bones-west-compare-close.webp)                   |
| a banner under the arch           | 2218,620       | [elonian-plateau-banner-north-compare-close.webp](elonian-plateau-banner-north-compare-close.webp)               |
| the rune circles by the west lift | 2004,1345      | [elonian-plateau-rune-circle-compare-close.webp](elonian-plateau-rune-circle-compare-close.webp)                 |

**The mesas stand.** `west-mesa-compare-wide`: legacy's west mesa is a
top of hatched slabs with a flat dark band for a side; env2's is one
pale deck of large dressed blocks with a lip all the way round, a
coursed face under it in shade, and its shadow on the sand. The three
lifts, the fin stair and the passage gate are legacy components and
draw as before on both halves; `west-lift-compare-close` and
`north-east-lift-compare-close` show them against env2's face without
a seam. `natural-arch-compare-close`: the arch's top is the same deck,
its face the same courses with the same dark round mouth under it (as legacy, #3312), the torch under it the same torch.
`passage-inside-compare-close`: inside, env2 lays the deck's blocks
where legacy laid hatched slabs, under the same indoor light; the pale
blocks make the passage read as a cut through the rock rather than a
corridor of its own. The props on the sand, `bones-west`,
`banner-north` and `rune-circle`, are legacy drawings and unchanged;
what changes under them is the ground. `bones-west-compare-close` and `rune-circle-compare-close` show that change best: legacy's sand is a grey gravel, pebble rings scattered over a speckled grain, so the bones and the circles sit in clutter of their own size; env2's `desert-sand` is a fine warm grain with broad soft patches a breath darker than the base, and the props sit on it as the only drawn things. The mean tone of the open sand stays within a few values of legacy's (bones-west window: env2 80,70,57 against legacy 71,65,58 under the same light), so the hazards and the figures keep their contrast; what moved is the texture, from pebbles to grain.

## Zone and water readability

The two hazards are legacy-painted zones over env2's sand, and must
stay the loudest ground; `scorched` on warm sand is the hard case. The
seep is the one water, on env2's water path.

| Zone or water  | Kind       | Where (`--at`) | Close                                                                                | Near or wide                                                                       |
| -------------- | ---------- | -------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| sun-baked-rock | `scorched` | 1201,2329      | [zone-scorched-compare-close.webp](elonian-plateau-zone-scorched-compare-close.webp) | [zone-scorched-compare-near.webp](elonian-plateau-zone-scorched-compare-near.webp) |
| loose-scree    | `rockfall` | 1401,1420      | [zone-rockfall-compare-close.webp](elonian-plateau-zone-rockfall-compare-close.webp) |                                                                                    |
| seep           | water      | 1803,2715      | [seep-compare-close.webp](elonian-plateau-seep-compare-close.webp)                   |                                                                                    |

**The zones hold.** `zone-scorched-compare-close` and `-near`: the
dark crust with its lava seams and sparks is painted the same over
both grounds, and over env2's sand it is darker against its
surroundings than over legacy's grey; the sparks and seams are the
only hot orange on the map and stay so at `near`.
`zone-rockfall-compare-close`: the scree's pale rubble and its dark
pit read the same over either sand. Neither zone was tuned.

**The seep is a waterhole.** `seep-compare-close`: legacy's seep is
pale cellular water with a soft edge on grey sand; env2's is a body of
still dark water, deep teal by env2's shared pool tones and darker by
design, in a hard dark shore with a rim of light, dry stones at its
edge and a few reeds, the only green on the map. It reads as the one
water in a desert, which is what it is; `reduced-motion` is for QA.

## The desert row's materials

The `desert` row (`materials/biomes.ts`) resolves every look on this
map to three materials, `desert-sand`, `sandstone-ashlar` and
`sandstone-deck`, written with the library and never drawn on a map
until now. Measured as the material spread test measures (#5037), the
WCAG contrast of a material's lightest body tone over its base:

| Material           | Role                  | Before                                      | After                                                                                                |
| ------------------ | --------------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `desert-sand`      | the floor             | 1.34, over the jungle floor's 1.13          | 1.10: patches 0.03 and lit grain 0.04 over the base                                                  |
| `sandstone-deck`   | the mesa tops, stairs | base luminance 0.46, the library's lightest | pulled 0.35 toward the biome's rock: 0.31, under the hall deck's 0.32; lit edges 1.40 under its 1.52 |
| `sandstone-ashlar` | the walls             | 2.23                                        | unchanged: a wall, not a floor; the shots decide (below)                                             |

The two ceilings are tested in `materials.test.ts`: the sand lights no
harder than Jungle Ruins' ground, the deck no harder than the hall deck.

## The seep and the mesas' feet

The map has no pavings, so the only soft-hard pairs are the sand against
the seep and the sand against the six mesas. Two rows in
`materials/transitions.ts`:

| Soft          | Hard        | Band                                                                                                  |
| ------------- | ----------- | ----------------------------------------------------------------------------------------------------- |
| `desert-sand` | `shore`     | `rocky`, 28 units: dry stones at the waterhole (pebbles 2.5) and a few reeds (0.25), the only green   |
| `desert-sand` | `deck-foot` | `drift`, 44 units, of `desert-sand`: heaps of the floor's own sand against the rock, their lee darker |

`seep-compare-close` shows the first row: the stones and the reeds are
the `rocky` band, and without it the shore would be a bare line on the
sand. The second row cannot be read from the shots: every mesa's foot
is in that mesa's own cast shadow at `close`, `west-mesa-foot-compare-close`
included, and the drift's heaps and their lee are shadow on shadow
there. The test holds that the band is laid; whether it reads is on the
playthrough list.

`composition/transitions.test.ts` holds that the map's bands are those
two hards only, that every mesa sheds a drift onto the ground layer,
and that no drift lies up on a mesa. The transitions snapshot gains the
map's bands.

## The rubric

Read against Moss Vale's verdict, the last open map, and Ember Pits',
the last new biome row.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                                                                                                                      |
| --- | -------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | better  | `bones-west-compare-close`, `rune-circle-compare-close`: legacy's sand is grey gravel with pebble rings; env2's is a fine warm grain with soft darker patches that reads as sand at `close` and settles to one warm floor at `wide`, which is what sand does                  |
| 2   | Walls have thickness and depth?              | better  | `west-mesa-compare-wide`, `natural-arch-compare-close`: every mesa has a coursed face in shade under a lipped top and a shadow on the sand; legacy drew a flat dark band                                                                                                      |
| 3   | Edges and transitions more natural?          | better  | `seep-compare-close`: a shore of dry stones and reeds instead of a soft blur; the drift at the mesas' feet is laid but lies in shadow in every shot                                                                                                                           |
| 4   | A coherent location?                         | better  | `west-mesa-compare-wide`, `combat-compare-wide`: one warm sand floor, coursed mesa faces in shade, pale decks on top and the seep's dry stones share one light; legacy's grey gravel under grey slabs read as a quarry, not a desert                                          |
| 5   | Decorative components more convincing?       | same    | Bones, banners, rune circles, torches and the lifts are legacy drawings on both halves; only the ground under them changes                                                                                                                                                    |
| 6   | A stronger identity?                         | better  | the warm sand against shaded mesa faces says desert plateau at a glance; legacy's ground was the same grey as the other maps' stone                                                                                                                                           |
| 7   | Art style consistent?                        | same    | the legacy props (bones, banners, rune circles, torches, lifts) are drawn in the house line and sit on env2's sand without a style gap (`bones-west-compare-close`); the fin stair's slabs are the one legacy texture still next to env2's blocks (`fin-stair-compare-close`) |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                                              |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-close`, `-near`: the fight is on the central mesa top, and team colour, bars and skill icons read the same on env2's plainer blocks as on legacy's hatched slabs      |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-near`, `-wide`: the bolt in the air and the ring on the deck are as visible on either half; the deck's lit edges stay under the 3:1 a signal needs                    |
| 3   | Objectives easy to recognise?       | same    | No objective art on an annihilation map; the lever and the passage gate are legacy, unchanged                                                                                         |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`: at the fight's zoom env2's deck is quieter than legacy's crack-strewn slabs, and nothing on the sand competes with the figures                                 |
| 5   | Elevation changes understandable?   | better  | `west-mesa-compare-wide`, `fin-stair-compare-close`: the mesa's face, lip and cast shadow say how high it stands where legacy's flat band did not; the lifts and stairs are unchanged |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                                 |
| --- | ---------------------------------------------- | ------- | ---------------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Rows and tones are data; the transitions snapshot is byte-stable across runs             |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                        |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Moss Vale                                                         |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for elonian-plateau in CI's render bench (developer's half)              |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` (developer's half; the largest env2 map, 5520 by 3360, 4 layers) |
| 6   | Works with the existing map format?            | same    | Reads the map as it is                                                                   |
| 7   | New components and materials without the core? | same    | Two transition rows and two tone changes, nothing else                                   |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                |
| --- | ----------------------------------- | ------- | --------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | Nothing new; the rows are two table entries                                             |
| 2   | Materials reused?                   | same    | The `desert` row's three, already in the library; two of them tuned in place            |
| 3   | A new biome without a new renderer? | better  | The first desert map is three tone edits and two rows: the biome row did what it is for |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                        |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                    |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 sand
- [ ] `scorched` and `rockfall` read as hazards over the sand at the fight's zoom, in play, with the sun on them
- [ ] the passage lever: throwing it rebuilds only what changes (#5047), no hitch, and the gate draws right at either state (`map-shot` has no lever)
- [ ] the passage: nothing on layer 0 shows through the floor except through the three pit mouths; the cut-away, with #5068's zone fade, and the tunnel covers hold from inside
- [ ] the three lifts sit on env2's sandstone without a seam at either level
- [ ] the fog areas over env2 sand
- [ ] the `sandstone-wall` breakable, whole and broken, on env2 sand
- [ ] the 15 torches and the forge glow warm the sand without blowing it out
- [ ] characters over the map at every elevation (ADR-0061), on the mesa tops and under the arch
- [ ] reduced motion: the seep follows env2's water rule
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- **The natural arch has no mouth (QA, PR 5103).** env2 gives the `arch`
  deck look a face from its top to the ground, like any deck, where
  legacy draws a thin lintel over a black opening
  (`natural-arch-compare-close`). From the south the arch reads as a
  wall with a stair, and a hero on the layer-1 corridor under it stands
  in that wall. The target, mocked in
  [natural-arch-mouth-mock.webp](natural-arch-mouth-mock.webp) with the
  lintel outlined in red: the `arch` look is open underneath, its foot
  two slabs (24) under its top, a rock band in the deck's own stone,
  with no foot shade and no roots; under it nothing is drawn, so the
  corridor shows through inside the deck's cast shadow, as the ground
  does under the bridges. If that shade is too light to say "under",
  an underside gradient from the lintel's foot down 40 units, the
  shadow tone fading out, is the knob. The stair stays in front of the
  mouth, and the top must still fade when a hero walks under it, as
  legacy's covers do. A renderer change, in the developer's PR; this
  verdict reshoots `natural-arch-compare-close` after it.

- **The mesa faces are cool grey under a warm top.** `sandstone-ashlar`
  is the biome's rock through `stone()`'s shading, and its small courses
  come out a grey cobble beside the pale warm deck above them
  (`natural-arch-compare-close`). A desert wall wants larger, warmer
  courses: a wall material of its own in the `desert` row, a later art
  card, as Moss Vale's and Canthan Terraces' verdicts asked for their
  terraces.
- **The drift is unproven.** Every mesa foot lies in its mesa's cast
  shadow at `close`, so the `drift` band at the feet cannot be read
  from the shots; it is on QA's list, in play, at the lit feet on the
  south sides.
- **Inside the passage the floor is the mesa top.** The passage's floor
  and the deck above it are the same `sandstone-deck`, and under the
  indoor light the cut reads as pale as the open top
  (`passage-inside-compare-close`). A darker floor inside is a
  composition question for the tunnel covers, not a material one.
- **The sand's grain is softer than legacy's gravel.** env2's patches sit a
  breath under the base (shadow 0.04), so at `near` the sand reads as
  grain with less contrast than legacy's pebbles (bones-west window,
  grey standard deviation 5.4 against 7.6). That is deliberate, sand is
  not gravel; if figures or hazards ever need a busier floor, the patch
  shadow is the one knob.
