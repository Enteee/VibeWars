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

ZOOMTABLE

PROPTABLE

## Zone and water readability

ZONES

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

RUBRIC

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

GAPS

No **worse** in gameplay readability. Under the operator's standing
order of 12-10, QA merges once the gates pass.
