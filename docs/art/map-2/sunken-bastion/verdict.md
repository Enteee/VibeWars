# Map Rendering 2.0, Phase 8.8: Sunken Bastion in play, the verdict (#5095)

The first **hall** map on env2, and the first with roof decks (tracker #4934).
The developer's half switches the map to env2 in play, maps
`rooftop` and `gatehouse-roof` to one material as a `looks()` default,
adds the transition rows' tests and holds the bench; this is the
asset-designer's half: the `roof-slate` material no biome had, so env2
could draw the map at all, the hall row's first real use and what it
needed, the shots, and the rubric read against Moss Vale's verdict
([../moss-vale/verdict.md](../moss-vale/verdict.md)), the latest map,
whose deck stone and oak this one shares.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground: it lands on the drawbridge.

```sh
company heavy node scripts/assets/map-shot.mjs sunken-bastion <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs sunken-bastion <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs sunken-bastion <dir> --compare --at <x>,<y> --zoom close
```

| Zoom          | The fight                                                                                      |
| ------------- | ---------------------------------------------------------------------------------------------- |
| `close`       | [sunken-bastion-combat-compare-close.webp](sunken-bastion-combat-compare-close.webp)           |
| `near`        | [sunken-bastion-combat-compare-near.webp](sunken-bastion-combat-compare-near.webp)             |
| `wide`        | [sunken-bastion-combat-compare-wide.webp](sunken-bastion-combat-compare-wide.webp)             |
| `near`, still | [sunken-bastion-combat-compare-near-still.webp](sunken-bastion-combat-compare-near-still.webp) |

The roofs, the walks, the ways up and the courtyard, close:

| What                          | Where (`--at`) | Shot                                                                                                 |
| ----------------------------- | -------------- | ---------------------------------------------------------------------------------------------------- |
| the keep roof (L3)            | 2110,285       | [sunken-bastion-keep-roof-compare-close.webp](sunken-bastion-keep-roof-compare-close.webp)           |
| the gatehouse roof (L3)       | 600,285        | [sunken-bastion-gatehouse-roof-compare-close.webp](sunken-bastion-gatehouse-roof-compare-close.webp) |
| the north walk (L2)           | 1350,354       | [sunken-bastion-north-walk-compare-close.webp](sunken-bastion-north-walk-compare-close.webp)         |
| the east bank walk and stair  | 1935,1480      | [sunken-bastion-bank-walk-east-compare-close.webp](sunken-bastion-bank-walk-east-compare-close.webp) |
| the drawbridge, up, and ramps | 1350,905       | [sunken-bastion-drawbridge-compare-close.webp](sunken-bastion-drawbridge-compare-close.webp)         |
| the west courtyard            | 700,900        | [sunken-bastion-courtyard-compare-close.webp](sunken-bastion-courtyard-compare-close.webp)           |
| over the cellar               | 1350,1280      | [sunken-bastion-cellar-compare-close.webp](sunken-bastion-cellar-compare-close.webp)                 |

## Zone and water readability

The two zones are legacy-painted and stay the loudest ground. The six
`water` bodies are env2's, through `pool` in `components/water.ts`: two
deep moats and four shallow bodies.

| Zone or water   | Kind         | Where (`--at`) | Close                                                                          |
| --------------- | ------------ | -------------- | ------------------------------------------------------------------------------ |
| stagnant-corner | `foul-water` | 640,1313       | [zone-foul-compare-close.webp](sunken-bastion-zone-foul-compare-close.webp)    |
| moat-silt       | `mire`       | 1888,766       | [zone-mire-compare-close.webp](sunken-bastion-zone-mire-compare-close.webp)    |
| moat-north      | deep         | 1345,716       | [moat-north-compare-close.webp](sunken-bastion-moat-north-compare-close.webp)  |
| sluice-channel  | shallow      | 1352,1060      | [sluice-compare-close.webp](sunken-bastion-sluice-compare-close.webp)          |
| pool-west       | shallow      | 640,790        | [pool-west-compare-close.webp](sunken-bastion-pool-west-compare-close.webp)    |
| cellar-flood    | shallow, L0  | 1350,1280      | `cellar-compare-close`: the camera shows layer 1's floor over it, see the gaps |

Both zones read over env2's stone: the foul water's yellow-green and the
mire's olive are the brightest and the most saturated ground in their
shots, on dark flags a torch warms but never lightens past them. The
moats are `pool`'s deep tone, near black with its teal lap band and
rings; the sluice channel and the pools are the shallow tone, a murky
green-teal a clear step lighter, so deep and shallow never read as one
(`drawbridge-compare-close` has both in frame). The foul water beside
the sluice channel reads as foul: the zone is yellow and lit, the
channel dull and dark.

## A calm courtyard, and the roof material that was missing

- **`roof-slate`**, the material every roof deck now resolves to: slate
  courses, a cool blue-violet (`0x484c5b`) a shade darker and cooler
  than the hall's ashlar, with moss in the courses. Walkable, so it is
  held to the §9 light spread like a floor: 1.11 against the jungle
  floor's 1.13. Its lift over the walks below comes from the level wash
  and its lit rim, not from its own tones. The first pass was neutral
  grey at `detailScale` 0.4 and read as a cobbled yard; the courses are
  now a half size larger, cooler, and the roofs of
  `keep-roof-compare-close` and `gatehouse-roof-compare-close` read as a
  slated top with a dark coursed face under it.
- **The hall row's paving.** The row resolved a `flagstones` paving to
  `hall-deck-stone`, the pale deck stone. On the first pass the whole
  courtyard, which is paved, glared near-white under the fifteen torches
  (the fight floor, the opposite of the card's calm floor), and the
  walks above it were the same pale stone, so nothing marked them as
  raised. The row now lays a paved court in `hall-flagstone`, the same
  dark flags as the floor, as the `wilds` row already did:
  `courtyard-compare-close` is legacy's dusk again, and the pale stone
  is now what says "up" (`north-walk-compare-close`,
  `bank-walk-east-compare-close`). Sunken Bastion is the only hall map
  on env2; the six others meet the row when their cards come.
- **`hall-ashlar` and the spread test.** The card held the wall to the
  #5037 light-spread test; it fails at 2.41, and so would every wall in
  the library (2.2 to 2.9): a wall's highlight is its cap and its lit
  edge, and no wall lies under a character. With the architect (12-11)
  the test holds the walkable stone, `hall-flagstone` and `roof-slate`,
  and says why.
- **Transitions.** The developer's `hall-flagstone`/`shore` (rocky, a
  narrow lip of wet grit) and `hall-flagstone`/`cobblestone` (broken
  slab) rows stand: `moat-north-compare-close` and
  `pool-west-compare-close` show the flags stop at a pale rocky lip with
  pebbles, no reeds. No `hall-flagstone`/`hall-deck-stone` row was
  needed: the deck foot handles every meeting of the two, and the court
  no longer changes material at the paving's edge.

## The rubric

Read against Moss Vale's verdict: **better**, **same** or **worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                |
| --- | -------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | same    | `courtyard-compare-close`: large dark flags parted by seams, cracks and chipped corners, a torch's warmth across them; legacy is a flat grid            |
| 2   | Walls have thickness and depth?              | same    | `bank-walk-east-compare-close`, `north-walk-compare-close`: a dark coursed face with moss at its foot under a lit deck top; the stairs as treads        |
| 3   | Edges and transitions more natural?          | same    | `moat-north-compare-close`, `pool-west-compare-close`: the flags end at a rocky lip and the water's own lap band; legacy cuts the water out of the grid |
| 4   | A coherent location?                         | same    | `combat-compare-wide`: one dusky stone fort, dark courts between pale walks, black moats and a drawbridge of oak; legacy is the same fort, flatter      |
| 5   | Decorative components more convincing?       | same    | No new props; the 34 env2 decor pieces sit on the flags as on Moss Vale, the 17 legacy pieces are mixed art beside them                                 |
| 6   | A stronger identity?                         | better  | `keep-roof-compare-close`, `gatehouse-roof-compare-close`: slated roofs over coursed faces say keep and gatehouse where legacy has two more pale decks  |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light as Moss Vale's; `drawbridge-compare-close`: the oak and the deck stone are Moss Vale's                                  |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                                     |
| --- | ----------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-near`: team colour is the strongest contrast on the planks, the flags and the deck stone                                                                     |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-close`: the shot and the telegraph read on the planks and the flags                                                                                          |
| 3   | Objectives easy to recognise?       | same    | Annihilation: none on the ground; the objective art is the legacy renderer's, unchanged                                                                                      |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`: the court is as dark and as calm as legacy's; the moats are black water with a lap band, so the drop still reads                                      |
| 5   | Elevation changes understandable?   | same    | `north-walk-compare-close`, `gatehouse-roof-compare-close`: pale walks over dark courts, slated roofs with a coursed face over the walks; stairs as treads, ramps with a lip |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                   |
| --- | ---------------------------------------------- | ------- | -------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Materials are data; the same seed bakes the same tile                      |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                          |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Moss Vale                                           |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for sunken-bastion in CI's render bench (developer's half) |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` and the env2 cap (developer's half)                |
| 6   | Works with the existing map format?            | same    | Reads the map as it is, roofs, switched bridge and all                     |
| 7   | New components and materials without the core? | same    | One material, two transition rows, two row edits, no component             |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                                               |
| --- | ----------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | Nothing new to author                                                                                                  |
| 2   | Materials reused?                   | better  | `roof-slate` is one `looks()` default every biome lays on both roof looks; arena-canyon and sandstone-steps inherit it |
| 3   | A new biome without a new renderer? | same    | `hall` is a row of materials; its paving fix was one cell                                                              |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                                                       |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                                   |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 ground
- [ ] the two zones line up with env2's flags and read as before, the foul water as foul beside the moat
- [ ] the drawbridge: either lever throws it without a hitch in env2, and both up and down draw right (`map-shot` has no lever, so only up is shot)
- [ ] the cellar: nothing on layer 0 shows through the floor; the cut-away, with #5068's zone fade, the two mouths and the shallow flood hold from inside
- [ ] the hoardings (legacy lean-tos, L2) do not cut into the L3 roofs, and the roofs' lit edges do not double-draw over them
- [ ] the seventeen lights warm the stone without blowing it out; torches keep their flicker
- [ ] characters over the map at every elevation (ADR-0061)
- [ ] reduced motion: the water follows env2's water rule
- [x] `ENV2_CEILINGS` pass for this map in CI (shard 8 at 23eb434, run 48759378506)

## Known gaps

- The moats are darker than legacy's: `pool`'s shared deep tone, near
  black under a dusk sun, read against dark flags. They are water at
  every zoom; if play wants them louder, the step is `SHARED.deep`, for
  every env2 map.
- The shore lip is a pale band of wet grit and pebbles, the `rocky`
  edge: a dressed fort would cut its moat in stone, but no transition
  kind draws a quay, and a new one is a component, out of this card.
- The roofs are darker than the walks below them, slate over pale deck
  stone; the coursed face and the lit rim carry the step up, the tones
  do not. If play reads a roof as lower, the step is a lighter `SLATE`,
  within the spread.
- The cellar is shot from above only: `--at` moves the camera, and the
  cut-away opens for a player below, so the flood and the two mouths are
  QA's.
- The drawbridge is shot up only: `map-shot` has no lever.
- The 17 legacy decor kinds (brazier, cobweb, iron grating, shield
  plaque and the rest) are mixed art beside env2's stone; the gratings
  and plaques on the roof faces are the most visible of it.

No **worse** in gameplay readability. Under the operator's standing
order of 12-10, QA merges once the gates pass.
