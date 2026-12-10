# Map Rendering 2.0, Phase 8.4: Moss Vale in play, the verdict (#5074)

The fifth production map on env2, the first big open **wilds** map and,
at 5000 by 2600 with four layers, the largest so far (Q321: after Ember
Pits, Moss Vale). The developer's half switches the map to env2 in play,
registers the new components, adds the tests and holds the bench; this
is the asset-designer's half: the `cobblestone` material no biome had, so
env2 could draw the map at all, its `brokenPaving` row against the
meadow, a calmer track, the art pass that gives the vale its dead trees
and its grave, the shots, and the rubric read against Long Hall's
verdict ([../arena-long-hall/verdict.md](../arena-long-hall/verdict.md)),
the other `wilds` map, whose materials this one shares.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground.

```sh
company heavy node scripts/assets/map-shot.mjs moss-vale <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs moss-vale <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs moss-vale <dir> --compare --at <x>,<y> --zoom close
```

The fight on the drawbridge, at each zoom, and Long Hall's fight once
more at `near`: it shares `hall-deck-stone`, which this card toned down.

| Zoom              | The fight                                                                            |
| ----------------- | ------------------------------------------------------------------------------------ |
| `close`           | [moss-vale-combat-compare-close.webp](moss-vale-combat-compare-close.webp)           |
| `near`            | [moss-vale-combat-compare-near.webp](moss-vale-combat-compare-near.webp)             |
| `wide`            | [moss-vale-combat-compare-wide.webp](moss-vale-combat-compare-wide.webp)             |
| `near`, still     | [moss-vale-combat-compare-near-still.webp](moss-vale-combat-compare-near-still.webp) |
| Long Hall, `near` | [arena-long-hall-combat-compare-near.webp](arena-long-hall-combat-compare-near.webp) |

Each new component close, and the ground and structures it stands among:

| What                          | Where (`--at`) | Shot                                                                                 |
| ----------------------------- | -------------- | ------------------------------------------------------------------------------------ |
| dead-tree, west meadow        | 374,1958       | [moss-vale-dead-tree-1-compare-close.webp](moss-vale-dead-tree-1-compare-close.webp) |
| dead-tree, south-east meadow  | 3196,2123      | [moss-vale-dead-tree-2-compare-close.webp](moss-vale-dead-tree-2-compare-close.webp) |
| grave-slab, by the east crypt | 4275,2272      | [moss-vale-grave-slab-compare-close.webp](moss-vale-grave-slab-compare-close.webp)   |
| cobbles, west bridge landing  | 2275,1185      | [moss-vale-cobbles-compare-close.webp](moss-vale-cobbles-compare-close.webp)         |
| flagstones, the mill yard     | 2310,1610      | [moss-vale-flagstones-compare-close.webp](moss-vale-flagstones-compare-close.webp)   |
| the west track                | 1333,1299      | [moss-vale-track-compare-close.webp](moss-vale-track-compare-close.webp)             |
| the mill                      | 2500,1880      | [moss-vale-mill-compare-close.webp](moss-vale-mill-compare-close.webp)               |
| the arch under the west tower | 1780,1080      | [moss-vale-arch-compare-close.webp](moss-vale-arch-compare-close.webp)               |
| the north terrace             | 1420,422       | [moss-vale-terrace-compare-close.webp](moss-vale-terrace-compare-close.webp)         |
| the drawbridge, up            | 2500,1300      | [moss-vale-drawbridge-compare-close.webp](moss-vale-drawbridge-compare-close.webp)   |

What the shots settled, against the first pass: the dead trees stand
taller with a heavier trunk, so the smallest still reads as a tree and
not a twig at `close`; the grave slab is wider, a shade lighter on top
and turned with the map, where it had lain axis-aligned and lost in the
terrace's shadow; the cobbles' setts are cobble-sized, where the first
build laid them ashlar-sized and the landing read as a second deck; and
`hall-deck-stone` went a quarter toward the rock, since the tower tops
glared near-white under the torches (the arch shot), as the basalt deck
had on Ember Pits. Long Hall's decks go the same way, a little calmer,
and its figures and telegraphs read as before.

## Zone and water readability

The four zones are legacy-painted and stay the loudest ground. The ten
`water` bodies are env2's, through `pool` in `components/water.ts`.

| Zone or water | Kind           | Where (`--at`) | Close                                                                      | Wide                                                                     |
| ------------- | -------------- | -------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| bog-west      | `mire`         | 904,1494       | [bog-west-compare-close.webp](moss-vale-bog-west-compare-close.webp)       | [bog-west-compare-wide.webp](moss-vale-bog-west-compare-wide.webp)       |
| bog-east      | `mire`         | 4096,1494      | [bog-east-compare-close.webp](moss-vale-bog-east-compare-close.webp)       |                                                                          |
| spring-west   | `spring`       | 1877,1864      | [spring-west-compare-close.webp](moss-vale-spring-west-compare-close.webp) | [spring-west-compare-wide.webp](moss-vale-spring-west-compare-wide.webp) |
| spring-east   | `spring`       | 3123,1864      | [spring-east-compare-close.webp](moss-vale-spring-east-compare-close.webp) |                                                                          |
| waterfall     | water, layer 1 | 2501,166       | [waterfall-compare-close.webp](moss-vale-waterfall-compare-close.webp)     |                                                                          |
| falls-pool    | water, layer 0 | 2500,540       | [falls-pool-compare-close.webp](moss-vale-falls-pool-compare-close.webp)   |                                                                          |

**Zones.** Both mires and both springs sit on env2's meadow without a
seam and read as before: the mire is the one yellow-green ground, louder
than any moss patch, and the springs are the only teal at `wide`.

**Water.** The first bench build drew none of the ten bodies' fill: the
layer-0 falls pool and race showed the bare pit floor with the legacy
ripple overlay on it, and the river under the drawbridge was a black
band at every zoom. The developer's half fixed it in the same PR (a
floor with no deck below the ground gets a plane of its own, at
legacy's water depth), and the shots above are from the fixed build:
the race is `pool`'s deep water with its lap and shallow bands along
the shore, the falls pool the same under the falls' foam, both darker
than legacy's bright teal, as Frozen Crossing's deep water is. The
layer-1 waterfall and currents draw their bands; the two rills, a few
units wide, are mostly lap and shore, a dark channel with a lit lip
where legacy paints a teal ribbon (`spring-west-compare-close`).

## A calm meadow, and the cobbles that were missing

The `wilds` row of `materials/biomes.ts` draws it, shared with Arena
Long Hall: `meadow` ground, `mossy-wall-stone` walls, `hall-deck-stone`
decks and stairs, `oak-plank` and `oak-log` timber, `hall-earth` along
the dirt tracks and `hall-flagstone` in the mill yard. Two things
changed in `materials/library.ts`:

- **`cobblestone`** is new: the map's two bridge landings are `cobbles`
  pavings, and no biome mapped that look, so `pavingMaterial` threw and
  env2 returned nothing for the whole map. It is a worn grey-brown sett
  (`#5c554b`, between the wilds' rock and its earth) laid in small
  courses by `stone()`, parted by joints half a step darker, chipped and
  mossed where the grass reaches it, with a sheen and a highlight held
  low so a landing stays as calm under a fight as the flagstones do.
  `looks()` lays every biome's `cobbles` in it, next to `lava`, so
  arena-crossroads' cobbles resolve too when its card comes.
- **`hall-earth`**, the trodden track, had `dirt()`'s default highlight,
  the one that made Ember Pits' first ash track a bright band; its
  lighter patches now rise no further over the earth than Jungle Ruins'
  floor's do, the spread ceiling the other fight floors hold. Long Hall
  shares the material; its tracks go the same way, a touch calmer.

**The row.** `materials/transitions.ts` gets `brokenPaving("meadow",
"cobblestone")` at width 20, half the flagstone row's: a landing is a
narrow thing, and a wide skirt of loose setts would have reached the
bridge. Where the meadow meets the landing the cobbles break up into a
few loose stones in the grass, as the flags do in the mill yard.

`materials.test.ts` holds `meadow`, `hall-earth` and `cobblestone`
within Jungle Ruins' light spread, as #5037 did, asserts the row and
that every biome lays cobbles in cobblestone.

## The art pass

`components/props.ts` draws two of Moss Vale's decor kinds as env2
components, so `ENV2_DECOR` now also holds `dead-tree` and `grave-slab`:

- **dead-tree** (3): a bare, bleached trunk that tapers and leans,
  flaring into roots at the foot, with crooked limbs that creak a
  little in the wind, the only motion. Its shadow is the trunk's and
  the limbs' thrown by the sun, thin, not a crown's blob. The east
  limbs are drawn in their own shade and the west ones lit, so the tree
  keeps a lit side under the map's 50° sun. Variants: `gaunt` (three
  limbs), `leaning` (shorter, leaning hard), `forked` (the trunk splits
  into two tips) and `snag` (snapped short, one limb). It stands in
  `placement.ts`'s `STANDING_FEET`, so the scatter keeps off its roots.
- **grave-slab** (1): a stone lid lying flat, a hand thick, one corner
  sunk, in the biome's rock with its cap of moss (snow, on a snow map)
  gathered in the lee corner. Its top takes the sun on its north-west
  edges and its side shows along the south and east. Low and grey, with
  none of an objective's rings, so nothing mistakes it for one.
  Variants: `cross` (a cross cut into it), `plain` (a crack across it)
  and `broken` (split in two). It is kept clear of the scatter like the
  fallen masonry.

Each follows `visual-style.md` §3 and is drawn under the figures
(ADR-0061). The nine kinds already on env2 here (rock, moss-patch,
roots, cairn, tree, fern, creeping-vines, moss-run, puddle) needed no
new work; the close shots check they sit on the meadow.

The remaining decor keeps the legacy art: the crypt dressing (bones,
bone scatter, skulls, broken urns and swords, the chain pile, the
cobwebs, the hanging chains, the unlit torch brackets and the ash
drift), plus all four zones, both levers, the two overhangs, the two
breakable field walls, the fourteen drop-offs, the three fogs and four
plumes, and the tunnel's cover.

## The rubric

Read against Long Hall's verdict: **better**, **same** or **worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                            |
| --- | -------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | better  | `combat-compare-close`: meadow in grass patches with moss, a trodden earth track, cobbles in courses with joints; legacy is one green with scatter on it            |
| 2   | Walls have thickness and depth?              | same    | `arch-compare-close`, `cobbles-compare-close`: coursed mossy wall faces under lit deck tops, stairs as treads; as Long Hall                                         |
| 3   | Edges and transitions more natural?          | better  | `cobbles-compare-close`, `flagstones-compare-close`: the setts and flags break into the grass; `track-compare-close`: earth blends into meadow, no hard line        |
| 4   | A coherent location?                         | same    | `combat-compare-wide`: one damp green vale between mossy walls, the race through it dark deep water with a lit shore; legacy is the same vale with a brighter river |
| 5   | Decorative components more convincing?       | better  | `dead-tree-*-compare-close`: a bleached trunk with lit and shaded limbs and a thrown shadow, where legacy has a brown stick; `grave-slab`: a lid with a sunk corner |
| 6   | A stronger identity?                         | same    | `bog-west-compare-wide`: the mires and springs say which map this is, as they did; the dead trees and the grave add the crypt's side of it                          |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light as Long Hall's and Ember Pits' props; `arena-long-hall-combat-compare-near`: the shared deck stone no longer glares                 |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                              |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-near`: team colour is the strongest contrast on meadow, planks, cobbles and deck                                      |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-close`: the shot and the telegraph read on the planks and on the meadow                                               |
| 3   | Objectives easy to recognise?       | same    | The objective art is the legacy renderer's, unchanged                                                                                 |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`: the meadow is calmer than legacy's; the river is dark water with a shore band, so the drop into it still reads |
| 5   | Elevation changes understandable?   | same    | `terrace-compare-close`, `cobbles-compare-close`: towers, terrace and bridge are lit decks with faces; the stairs read as treads      |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                              |
| --- | ---------------------------------------------- | ------- | --------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | `props.test.ts`: each new prop built twice by seed is equal           |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                     |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Long Hall                                      |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for moss-vale in CI's render bench (developer's half) |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` and the env2 cap (developer's half)           |
| 6   | Works with the existing map format?            | same    | Reads the map as it is, rotation and scale included                   |
| 7   | New components and materials without the core? | same    | Two props, one material, one transition row and one material edit     |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                                  |
| --- | ----------------------------------- | ------- | --------------------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | `props.test.ts` builds each prop over a seed and a biome, no map                                          |
| 2   | Materials reused?                   | better  | `cobblestone` is one material every biome lays; the dead tree and the slab take the biome's rock and moss |
| 3   | A new biome without a new renderer? | same    | `wilds` is a row of materials; Long Hall shares it                                                        |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                                          |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                      |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 ground
- [ ] the two mires and the two springs line up with env2's meadow and read as before
- [ ] the drawbridge: either lever throws it without a hitch in env2, and both up and down draw right (`map-shot` has no lever, so only up is shot)
- [ ] the under-pass: nothing on layer 0 shows through the floor; the cut-away, with #5068's zone fade, and the mouths' covers hold from inside
- [ ] the seventeen lights warm the meadow without blowing it out; torches keep their flicker
- [ ] characters over the map at every elevation (ADR-0061)
- [ ] reduced motion: the water follows env2's water rule, the dead trees stand still
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- The river is darker than legacy's: `pool`'s shared deep tone, read
  against the meadow, not a bright teal. It is water at every zoom; if
  play wants it louder, the step is `SHARED.deep`, for every env2 map.
- The two rills read as a dark channel with a lit lip, not a ribbon of
  water: at their width `pool` has room for the lap and the shore only.
- The arch under each tower is a shadow band below the wall, not a
  drawn vault; the passage reads, the arch does not.
- The north terrace is `hall-deck-stone` courses with the earth tracks
  laid across them, where legacy paints earth steps. It reads as
  elevation; it reads less as a garden terrace. If play minds, the next
  step is a terrace material in the `wilds` row, not a new component.
- The crypt dressing and the other legacy decor kinds listed above are
  mixed art beside the new props; the ash drift and the bone scatter
  are the most visible of it.
- The drawbridge is shot up only: `map-shot` has no lever.

No **worse** in gameplay readability. Under the operator's standing
order of 12-10, QA merges once the gates pass.
