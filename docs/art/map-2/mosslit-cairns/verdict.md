# Map Rendering 2.0, Phase 8.12: Mosslit Cairns in play, the verdict (#5129)

The second `wilds` map under `ascentAct: "underworld"`, after Barrow
Field ([../barrow-field/verdict.md](../barrow-field/verdict.md)), whose
materials, rows and act rules it reuses whole. The developer's half
switches the map to env2 in play, checks the scatter, adds the tests
and holds the bench; this is the asset-designer's half: the cairn and
moss read the card asked for, one new material the architect approved
for it, the shots, and the rubric read against Barrow Field's verdict.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`.

```sh
company heavy node scripts/assets/map-shot.mjs mosslit-cairns <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs mosslit-cairns <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs mosslit-cairns <dir> --compare --at <x>,<y> --zoom close
```

The fight on the great cairn, at each zoom:

| Zoom          | The fight                                                                                      |
| ------------- | ---------------------------------------------------------------------------------------------- |
| `close`       | [mosslit-cairns-combat-compare-close.webp](mosslit-cairns-combat-compare-close.webp)           |
| `near`        | [mosslit-cairns-combat-compare-near.webp](mosslit-cairns-combat-compare-near.webp)             |
| `wide`        | [mosslit-cairns-combat-compare-wide.webp](mosslit-cairns-combat-compare-wide.webp)             |
| `near`, still | [mosslit-cairns-combat-compare-near-still.webp](mosslit-cairns-combat-compare-near-still.webp) |

The cairns, the banks, the ways up, the zones and the camps:

| What                                        | Where (`--at`) | Shot                                                                                                                         |
| ------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| the great cairn's west stairs, both levels  | 2200,1500      | [mosslit-cairns-great-cairn-west-compare-close.webp](mosslit-cairns-great-cairn-west-compare-close.webp)                     |
| `cairn-top` on the great cairn              | 2700,1500      | [mosslit-cairns-cairn-top-compare-close.webp](mosslit-cairns-cairn-top-compare-close.webp)                                   |
| the great cairn's north stair               | 2700,1230      | [mosslit-cairns-great-cairn-north-stair-compare-close.webp](mosslit-cairns-great-cairn-north-stair-compare-close.webp)       |
| the north-west cairn, its capture point     | 1600,760       | [mosslit-cairns-nw-cairn-point-compare-close.webp](mosslit-cairns-nw-cairn-point-compare-close.webp)                         |
| the same, before `underworld-cairn`         | 1600,760       | [mosslit-cairns-nw-cairn-point-before-compare-close.webp](mosslit-cairns-nw-cairn-point-before-compare-close.webp)           |
| the north-west cairn's outer stair          | 1145,760       | [mosslit-cairns-nw-cairn-outer-stair-compare-close.webp](mosslit-cairns-nw-cairn-outer-stair-compare-close.webp)             |
| the north-west cairn's lane stair, moss-run | 1600,940       | [mosslit-cairns-nw-cairn-lane-stair-compare-close.webp](mosslit-cairns-nw-cairn-lane-stair-compare-close.webp)               |
| the west moss bank                          | 1700,1280      | [mosslit-cairns-west-moss-bank-compare-close.webp](mosslit-cairns-west-moss-bank-compare-close.webp)                         |
| the west moss bank's rough steps            | 1700,1375      | [mosslit-cairns-west-moss-bank-rough-steps-compare-close.webp](mosslit-cairns-west-moss-bank-rough-steps-compare-close.webp) |
| the south-west crown and its point          | 1600,2240      | [mosslit-cairns-sw-crown-compare-close.webp](mosslit-cairns-sw-crown-compare-close.webp)                                     |
| the south-west crown's inner stair          | 1845,2240      | [mosslit-cairns-sw-crown-inner-stair-compare-close.webp](mosslit-cairns-sw-crown-inner-stair-compare-close.webp)             |
| the root tunnel's west mouth and pit        | 2290,2150      | [mosslit-cairns-tunnel-west-mouth-compare-close.webp](mosslit-cairns-tunnel-west-mouth-compare-close.webp)                   |
| the west mire                               | 610,2001       | [mosslit-cairns-zone-west-mire-compare-close.webp](mosslit-cairns-zone-west-mire-compare-close.webp)                         |
| the west spring                             | 834,2566       | [mosslit-cairns-zone-west-spring-compare-close.webp](mosslit-cairns-zone-west-spring-compare-close.webp)                     |
| the west camp's paving                      | 540,1500       | [mosslit-cairns-west-camp-compare-close.webp](mosslit-cairns-west-camp-compare-close.webp)                                   |
| the west shrine's light                     | 600,2290       | [mosslit-cairns-west-shrine-compare-close.webp](mosslit-cairns-west-shrine-compare-close.webp)                               |
| the moss pool                               | 2700,400       | [mosslit-cairns-moss-pool-compare-close.webp](mosslit-cairns-moss-pool-compare-close.webp)                                   |
| live trees by the west camp                 | 480,900        | [mosslit-cairns-west-trees-compare-close.webp](mosslit-cairns-west-trees-compare-close.webp)                                 |
| a live and a dead tree, north               | 1350,340       | [mosslit-cairns-north-trees-compare-close.webp](mosslit-cairns-north-trees-compare-close.webp)                               |
| a moss patch at the great cairn's foot      | 2176,1364      | [mosslit-cairns-moss-patch-great-cairn-compare-close.webp](mosslit-cairns-moss-patch-great-cairn-compare-close.webp)         |

## The cairns: piled stone, on the act's own rule

The card's check: do the five cairns (`ruin` decks) read as piled
stone, distinct from the two moss banks and the three crowns
(`terrace` decks), on one deck material? **They did not.** On the
underworld both looks resolved to `underworld-deck`, and a `ruin` deck
differs from a `terrace` only by one slab gone to the bed:
`nw-cairn-point-before-compare-close` is a capture point on a dressed
block platform, the same platform as `cairn-top-compare-close`'s cap,
and the cairn props that could have said "heap" all stand on the floor,
not on the decks. Nothing on the map was a cairn.

The architect's decision (12-11, on the issue): `ActDefinition` gains
`decks?: Partial<Record<DeckLook, MaterialId>>`, as `paving` already
was, `deckMaterial` asks it before the act's one deck, and the
underworld lays `ruin: "underworld-cairn"`. Only `ruin` changes:
`terrace` and `ledge` stay `underworld-deck`, so Barrow Field's two
cairn ledges are as they were, and `stairMaterial` is untouched.

`underworld-cairn` (`library.ts`) is `underworld-deck`'s tone and calm
deal, laid as small undressed stones: `detailScale 0.55` against the
deck's 1.4, seams a step darker (0.65), chips 0.4, roughness 0.12. It
is the slab drawer, not `fieldstone`: fieldstone's courses are a fixed
ten units deep with a lit and a dark side of 35 to 40 % on every stone,
which would make a capture-point floor the loudest thing in the fight
and lay some ten thousand stones over the five cairns. The small slabs
keep the §9 spread (the test pins it under Jungle Ruins' ground), and
a cairn parts from a bank by its cut, not its light: the off-glow deck
window reads 33,37,36 against the dressed deck's 35,40,39 and legacy's
38,43,41.

`nw-cairn-point-compare-close`, `combat-compare-near`,
`combat-compare-wide`: the great cairn is now a heap of small stones
with a dressed `cairn-top` on it, the four corner cairns are heaps
with a stair cut into the lip, and the moss banks are the dressed
deck with moss on it. Five of the seven mounds are cairns and read
as such at every zoom; the two that are not, do not.

## Moss, glow and trees

**The moss takes no meadow green.** `moss-patch`, `moss-run` and
`fern` are env2's own props in the shared moss tone, fixed and never
tinted by the act (`nature.ts`); on the slate under a 0.35 ambient they
are dark olive marks, almost gone off the lights
(`moss-patch-great-cairn-compare-close`, `nw-cairn-lane-stair-compare-close`).
Nothing on the moor is a spring meadow, and the cover is the act's:
stone wear and rubble only.

**The glow is the lights'.** Ten `0x80ffe0` lights sit on the mounds.
On env2 they are the one thing that says "mosslit": a cold green sheen
over each cairn and bank, strongest at the capture points
(`nw-cairn-point-compare-close`: 73,93,96 under the glow against
legacy's 65,83,82), dealt a little differently slab by slab so it lies
on the stones instead of over them. Off the lights the decks are grey.
That is the card's rule, glow through lights only, met.

**The trees.** The card lists the five live `tree`s as legacy art; they
are env2's `treeProp`, as `ENV2_DECOR` has had them since Moss Vale, and
beside env2's grey dead trees they are dull olive conifers in the same
ink (`north-trees-compare-close`, `west-trees-compare-close`). No clash.

## Zone and capture-point readability

**Zones.** Both mires and both springs are legacy-painted over env2's
slate and stay the loudest ground: `zone-west-mire-compare-close` is
the same bog (43,46,25 legacy, 42,45,25 env2) on a darker floor, so
louder than it was on grass; `zone-west-spring-compare-close` the same
pale cyan water (47,93,96 against 41,88,95). Nothing of a zone changed.

**Capture points.** The five points stand on the cairns and crowns
under the glow lights, the brightest ground on the map at `wide`
(`combat-compare-wide`). The ring, the priest and the shrines are the
legacy renderer's; on the small-stone cairn the ring is drawn over a
calmer and darker floor than legacy's hatched slabs, and keeps its
contrast (`nw-cairn-point-compare-close`, `sw-crown-compare-close`).

**The floor under the fight.** The slate is darker than legacy's grass
at every zoom, more so than on Barrow Field, since this map's ambient
is 0.35: the open floor reads 5,6,9 against legacy's 15,17,13 at
`wide`, 6,6,7 against 16,12,10 at `near`. Friend blue, foe red, the
shot and the telegraph keep more contrast than they had
(`combat-compare-close`, `combat-compare-near`); the price is that the
seams of the slate show only near the lights, and the moor off them
is close to black. Listed under the gaps; `underworld-slate` is Barrow
Field's and tuned there, and this map's lighting is the map's.

**Ways up, pavings, water.** The twenty stairs and the two rough steps
are `underworld-deck` treads in the lips (`great-cairn-west-compare-close`
shows both levels, `west-moss-bank-rough-steps-compare-close` the
narrower cut); the tunnel's pit mouths and their steps are legacy's warm
ramp below ground, as on Barrow Field (`tunnel-west-mouth-compare-close`).
The two camps are `underworld-earth` through the act paving row
(`west-camp-compare-close`: 21,18,16 against legacy's 22,18,14), and the
moss pool is env2's dark `pool` with the slate's rocky lip
(`moss-pool-compare-close`: 19,33,36 against 30,42,45). No hard edge
needed a row: Barrow Field's three cover this map.

## The art pass

Twenty-four webp at quality 80, 736 KB together, one of them the
before shot that carries the decision. One pass of nineteen spots and
the fight, then a second of the cairn spots and the fight with
`underworld-cairn` in the build. `materials-sheet.png` is regenerated
with the new material, and the family table in `materials.md` with it.

## The rubric

Read against Barrow Field's verdict: **better**, **same** or **worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                         |
| --- | -------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | same    | The same slate, earth and deck; `west-camp-compare-close`, `nw-cairn-outer-stair-compare-close`                                  |
| 2   | Walls have thickness and depth?              | same    | Coursed faces under lit lips, stairs as treads: `great-cairn-west-compare-close`                                                 |
| 3   | Edges and transitions more natural?          | same    | Barrow Field's three rows, nothing new needed: `west-camp-compare-close`, `moss-pool-compare-close`                              |
| 4   | A coherent location?                         | same    | `combat-compare-wide`: the same cold moor as Barrow Field, with its mounds lit green                                             |
| 5   | Decorative components more convincing?       | same    | The same env2 props; the moss is dark and the trees dull olive by the dead ones                                                  |
| 6   | A stronger identity?                         | better  | `nw-cairn-point-compare-close`: the cairns are heaps of stone under a green glow, which Barrow Field's dressed ledges never were |
| 7   | Art style consistent?                        | same    | The new material is the deck's tone and deal at a smaller cut, the same ink and light                                            |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                             |
| --- | ----------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-near`: team colour is the strongest contrast on slate, cairn and deck alike                          |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-close`: the shot and the telegraph read on the dressed cap and the small stones                      |
| 3   | Objectives easy to recognise?       | same    | Rings, priest and shrines are legacy's; the points sit under the brightest lights on the map                         |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`: calm floor, mires loudest, the cairn body a texture a step below the cap                      |
| 5   | Elevation changes understandable?   | same    | `great-cairn-west-compare-close`, `west-moss-bank-rough-steps-compare-close`: lit lips, faces, treads at both levels |
| 6   | Zones read over the ground?         | same    | `zone-west-mire-compare-close`, `zone-west-spring-compare-close`: unchanged zones on a darker floor                  |
| 7   | Capture points read at `wide`?      | same    | `combat-compare-wide`: five glowing mounds; the rings are legacy's over a calmer floor                               |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                |
| --- | ---------------------------------------------- | ------- | ----------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Materials and the override are data                                     |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical                                            |
| 3   | Static rendering efficient?                    | same    | Small slabs on five decks, not fieldstone's ten thousand stones         |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for mosslit-cairns in CI's render bench (developer's)   |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` and the env2 cap (developer's half)             |
| 6   | Works with the existing map format?            | same    | Reads `ascentAct` and the deck `look` the map already declares          |
| 7   | New components and materials without the core? | same    | One material, one optional field on the act definition, one lookup edit |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                               |
| --- | ----------------------------------- | ------- | -------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | No new component                                                                       |
| 2   | Materials reused?                   | same    | The cairn is the deck's tone and deal; Barrow Field's rows cover the map               |
| 3   | A new biome without a new renderer? | same    | An act rule, not a map rule: every underworld `ruin` deck is a cairn from now on       |
| 4   | Map designers control composition?  | better  | A deck's `look` now chooses between the act's heap and its platform, with no new field |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                   |

## The playthrough checklist (QA)

- [ ] minimap, fog of war and line-of-sight shading over env2 slate
- [ ] the four zones line up with env2's slate; the mires read as bog
- [ ] the five capture rings at `wide` on the glowing cairns
- [ ] the root tunnel: both gates open; inside, nothing on layer 0 shows through; the breakable root walls fall
- [ ] the sixteen lights, cairn glows and torches, warm the slate without blowing it out
- [ ] characters over the map at every elevation (ADR-0061)
- [ ] reduced motion: the pool follows env2's water rule, the trees stand still
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- The moor off the lights is close to black (5,6,9 at `wide` against
  legacy's 15,17,13): this map's 0.35 ambient on Barrow Field's slate.
  Readability gains, materiality loses; the step, if play wants it,
  is the map's lighting or an ambient floor in env2, for every map.
- Env2's rock prop on the underworld is still a pale drum, not a
  boulder (`moss-pool-compare-close`), as on Barrow Field.
- The pit mouths and their steps are legacy's warm ramp below ground.
- The legacy decor on the slate, bones, urns, chains and gratings, is
  mixed art beside env2's props.
