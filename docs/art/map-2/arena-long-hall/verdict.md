# Map Rendering 2.0, Phase 8.2: Arena Long Hall in play, the verdict (#5051)

The third production map on env2 and the first of the six `wilds` maps
(Q316: after Frozen Crossing, Long Hall). The developer's half switches
the map to env2 in play, registers the new components and holds the
floor's contrast in tests; this is the asset-designer's half: a wild hall
that stays calm under the fights, the art pass that gives the hall its
landmarks, the ladder, the shots, and the rubric read against Frozen
Crossing's verdict ([../frozen-crossing/verdict.md](../frozen-crossing/verdict.md)).

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground.

```sh
company heavy node scripts/assets/map-shot.mjs arena-long-hall <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs arena-long-hall <dir> --compare --combat --zoom near --reduced-motion
```

| Zoom          | The fight                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `close`       | [arena-long-hall-combat-compare-close.webp](arena-long-hall-combat-compare-close.webp)           |
| `near`        | [arena-long-hall-combat-compare-near.webp](arena-long-hall-combat-compare-near.webp)             |
| `wide`        | [arena-long-hall-combat-compare-wide.webp](arena-long-hall-combat-compare-wide.webp)             |
| `near`, still | [arena-long-hall-combat-compare-near-still.webp](arena-long-hall-combat-compare-near-still.webp) |

The new props and the ladder, each shot close at one of its places, and
one shot over each crypt. The camera sees layer 1's floor over the
vaults, since the tunnel cut-away opens for a player below it and
`map-shot` has none: those two shots show that nothing on layer 0 shows
through env2's floor, and the crypt interiors go to the QA playthrough.

| What            | Where (`--at`) | Shot                                                                                           |
| --------------- | -------------- | ---------------------------------------------------------------------------------------------- |
| cairn           | 2726,290       | [arena-long-hall-cairn-compare-close.webp](arena-long-hall-cairn-compare-close.webp)           |
| rock            | 1746,738       | [arena-long-hall-rock-compare-close.webp](arena-long-hall-rock-compare-close.webp)             |
| moss-run        | 1312,540       | [arena-long-hall-moss-compare-close.webp](arena-long-hall-moss-compare-close.webp)             |
| creeping-vines  | 3601,540       | [arena-long-hall-vines-compare-close.webp](arena-long-hall-vines-compare-close.webp)           |
| ladder          | 4100,982       | [arena-long-hall-ladder-compare-close.webp](arena-long-hall-ladder-compare-close.webp)         |
| over west crypt | 1850,1310      | [arena-long-hall-crypt-west-compare-close.webp](arena-long-hall-crypt-west-compare-close.webp) |
| over east crypt | 2950,1290      | [arena-long-hall-crypt-east-compare-close.webp](arena-long-hall-crypt-east-compare-close.webp) |

## A wild hall, not a lawn

The `wilds` row of `materials/biomes.ts` draws it: `meadow` ground,
`mossy-wall-stone` walls, `hall-deck-stone` decks, `hall-earth` along the
routes and `hall-flagstone` where the hall is paved. Two of those are
held to Frozen Crossing's rule in `materials.test.ts`: no lit tone rises
further over the base than Jungle Ruins' floor's does, a WCAG spread of
1.13.

- **`meadow`** keeps its soft grass patches; its highlight comes down
  from `#484d33` to `#42472f`, within the ceiling. The scatter stays the
  wilds one: fern clumps, tufts and the odd twig, thinned at wide zoom.
- **`hall-flagstone`** spread 3.31 before, 1.12 now. Its flags are parted
  by their dark seams, cracks and chipped corners, not by brightness: the
  secondary tones and the highlight sit within the ceiling and the slab
  edge's lit rim is thinner (0.16 instead of 0.24). `crypt-west-compare-close`
  and `rock-compare-close` show the paving as calm dark slabs beside the
  worn earth of the routes.

Friend blue and foe red are the strongest contrast on the hall floor in
every combat shot.

## The art pass

`components/props.ts` and `components/nature.ts` draw four of Long
Hall's decor kinds as env2 components, so `ENV2_DECOR` now also holds
`cairn`, `moss-run` and `creeping-vines` beside Frozen Crossing's `rock`:

- **rock** (16): Frozen Crossing's boulders, now in the biome's stone:
  the rock and the cairn take the scene's biome as their spec, so the
  same component is frost-split granite under a snow cap there and
  moss-capped wilds stone here.
- **cairn** (9): three, four or five stacked stones of the biome's rock on
  legacy's footprint, the largest at the bottom, each with its lit face
  toward the light and an inked underside, the sun's throw and a contact
  shadow under the pile, and a cap of moss on the top stone.
- **moss-run** (2): the damp's streak down a face from its top, narrow
  there and widest at the foot, in the dark wet tone, moss in clumps
  along it, bigger lower down, and a patch spilling onto the floor. The
  first draft was a thin strand beside legacy's patch; the streak is now
  half again as wide at the foot and denser, so it reads on a deck face.
- **creeping-vines** (1): two stems climbing a face from the foot, one
  nearly its height and one shorter, leaning apart, with alternate
  leaves, those facing the light lit, and dark ground cover at the root.

The growth draws into the plane of the face it stands at: a wall's,
`WALL_HEIGHT` tall, or a deck's side, `ELEVATION_STEP` tall, when the
prop stands at a deck's foot. Long Hall's three all stand under the wall
walks, which are decks, and `moss-compare-close` and
`vines-compare-close` show them on the deck's coursed face, not hidden
behind it.

**The ladder.** `broken-stair-ladder`, Long Hall's climb from the floor
to the east dais, has the `ladder` look, which env2 had no material for.
`looks()` gives it the biome's plank timber and `components/elevation.ts`
draws it as a ladder variant of the stairs: two timber rails from the foot
of the climb to its head, lifted with it, a rung at each tread's downhill
edge between them, every piece with its shadow on the ground and its lit
upper edge, and the ground showing between the rungs, which is what makes
it a ladder and not a narrow stair. The same covers the ladders of
Canthan Terraces and Ember Pits when they move.

Each follows `visual-style.md` §3 and is drawn under the figures
(ADR-0061). The cairn and the rock are in `placement.ts`'s
`STANDING_FEET`, so the scatter keeps off them; the growth lies flat.

The remaining decor keeps the legacy art: bones and bone scatter, skulls,
grave slabs, broken urns, broken swords, ash drift, the chain pile and
hanging chains, iron gratings, cobwebs and the unlit torch bracket, plus
the toxic fog and the two groves, both portcullises and their levers, the
fog and the four smoke plumes.

## The rubric

Read against Frozen Crossing's verdict: **better**, **same** or **worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                              |
| --- | -------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | same    | `combat-compare-close`: meadow with soft patches and worn earth on the routes; flags parted by seams  |
| 2   | Walls have thickness and depth?              | same    | `moss-compare-close`: the wall walk is a lit deck with a coursed face standing over the floor         |
| 3   | Edges and transitions more natural?          | better  | `ladder-compare-close`: the climb to the dais reads as a ladder with the ground between its rungs     |
| 4   | A coherent location?                         | same    | `combat-compare-wide`: one overgrown hall, pale walks over dark floors, the crypts darkest            |
| 5   | Decorative components more convincing?       | better  | `cairn-compare-close`, `vines-compare-close`: lit stone with a moss cap; vines that climb, not smudge |
| 6   | A stronger identity?                         | same    | `cairn-compare-close`: cairns and mossed walls say which map this is, as the drifts did there         |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light as Frozen Crossing's props                                            |

### Gameplay readability

| #   | Question                                  | Verdict | Evidence                                                                                              |
| --- | ----------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?        | same    | `combat-compare-near`: team colour is the strongest contrast on meadow and flagstone alike            |
| 2   | Projectiles and telegraphs visible?       | same    | `combat-compare-close`: the shot and the telegraph read on the dark floor                             |
| 3   | Objectives easy to recognise?             | same    | `combat-compare-wide`: the objective art is the legacy renderer's, unchanged                          |
| 4   | Readable at normal gameplay zoom?         | same    | `combat-compare-near`: the scatter is soft and low-contrast; no prop reads as a figure                |
| 5   | Elevation changes understandable?         | same    | `combat-compare-near`: walks, balcony and dais are lit decks with faces; stairs and ladder read as up |
| 6   | Decoration avoids confusing the geometry? | same    | No prop reads as a wall; the growth stays on the faces it climbs                                      |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                             |
| --- | ---------------------------------------------- | ------- | ------------------------------------------------------------------------------------ |
| 1   | Deterministic?                                 | same    | `props.test.ts`, `elevation.test.ts`: each prop and the ladder by seed               |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                    |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Frozen Crossing                                               |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for arena-long-hall in CI's render bench (developer's half)          |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` and the env2 cap of 10 (developer's half)                    |
| 6   | Works with the existing map format?            | same    | Reads the map as it is; the `ladder` look it already carried                         |
| 7   | New components and materials without the core? | same    | Three props, a stairs variant and two material edits; the composition learned a face |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                            |
| --- | ----------------------------------- | ------- | --------------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | `props.test.ts` builds each prop over a seed and a biome, no map                                    |
| 2   | Materials reused?                   | better  | Rock and cairn are the biome's stone, so one component serves every biome; the ladder is its timber |
| 3   | A new biome without a new renderer? | same    | `wilds` is a row of materials; five more maps share it                                              |
| 4   | Map designers control composition?  | same    | Through the existing fields only; the `look` picks the ladder                                       |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 ground
- [ ] objective art, effect zones and ground telegraphs line up with env2 floors
- [ ] both portcullises open and close without a hitch, their levers drawn and working
- [ ] the crypts: nothing on layer 0 shows through the floor; the tunnel cut-away and the deck covers hold
- [ ] torches, lamps, the three light shafts and the braziers light the stone warmly without blowing the floor out
- [ ] the toxic fog still reads as danger; the groves still read as groves
- [ ] characters over the map at every elevation (ADR-0061)
- [ ] reduced motion: nothing moves beyond env2's budgeted atmosphere
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- The thirteen decor kinds listed above are mixed art beside the new
  props; the bones and the hanging chains in the crypts are the most
  visible of it.
- The wall walks are 56 tall, so a moss run or a vine on their face is
  short: the growth is sized to the face, and it reads at close zoom only.
- No scatter change: the wilds scatter under the fights is the one
  Jungle Ruins has had since #4933.

No **worse** in gameplay readability. The gate is the operator's: is the
improvement obvious in play, and is the hall calm under a fight?
