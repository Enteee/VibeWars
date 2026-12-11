# Map Rendering 2.0, Phase 8.5: Canthan Terraces in play, the verdict (#5091)

The sixth production map on env2 and the second `wilds` map after Moss
Vale: a 1v1 hillside of flooded rice paddies on three levels, 2400 by
2100 with four layers, and the first map with water above the ground
floor (Q322). The developer's half switches the map to env2 in play,
makes the terrace paddies draw on their decks, adds the tests and holds
the bench; this is the asset-designer's half: the two transition rows
for tracks laid on a stone deck, the `wilds` material check against
Moss Vale and Long Hall, the shots, and the rubric read against Moss
Vale's verdict ([../moss-vale/verdict.md](../moss-vale/verdict.md)),
whose materials this map shares.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground. A 1v1 map is small, so the camera
sits close most of the time: judge `close` first.

```sh
company heavy node scripts/assets/map-shot.mjs canthan-terraces <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs canthan-terraces <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs canthan-terraces <dir> --compare --at <x>,<y> --zoom close
```

The fight on the valley floor, at each zoom, and the two other `wilds`
maps once more at `near`, since the rows added here lay bands on Moss
Vale's deck tracks too.

| Zoom              | The fight                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| `close`           | [canthan-terraces-combat-compare-close.webp](canthan-terraces-combat-compare-close.webp)           |
| `near`            | [canthan-terraces-combat-compare-near.webp](canthan-terraces-combat-compare-near.webp)             |
| `wide`            | [canthan-terraces-combat-compare-wide.webp](canthan-terraces-combat-compare-wide.webp)             |
| `near`, still     | [canthan-terraces-combat-compare-near-still.webp](canthan-terraces-combat-compare-near-still.webp) |
| Moss Vale, `near` | [moss-vale-combat-compare-near.webp](moss-vale-combat-compare-near.webp)                           |
| Long Hall, `near` | [arena-long-hall-combat-compare-near.webp](arena-long-hall-combat-compare-near.webp)               |

The terraces and their ways up and down, each at `close`:

| What                                | Where (`--at`) | Shot                                                                                                     |
| ----------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------- |
| the west terrace (L2) and its bund  | 761,882        | [canthan-terraces-paddy-l2-compare-close.webp](canthan-terraces-paddy-l2-compare-close.webp)             |
| the same, `near`                    | 761,882        | [canthan-terraces-paddy-l2-compare-near.webp](canthan-terraces-paddy-l2-compare-near.webp)               |
| the paddy-terrace (L3) and its bund | 641,456        | [canthan-terraces-paddy-l3-compare-close.webp](canthan-terraces-paddy-l3-compare-close.webp)             |
| the pagoda-terrace (L3)             | 1938,415       | [canthan-terraces-pagoda-terrace-compare-close.webp](canthan-terraces-pagoda-terrace-compare-close.webp) |
| the lantern-bridge (L3) and ladder  | 1335,445       | [canthan-terraces-lantern-bridge-compare-close.webp](canthan-terraces-lantern-bridge-compare-close.webp) |
| the paddy steps and their apron     | 1280,1385      | [canthan-terraces-paddy-steps-compare-close.webp](canthan-terraces-paddy-steps-compare-close.webp)       |
| the north court, lever and drain    | 1280,980       | [canthan-terraces-court-north-compare-close.webp](canthan-terraces-court-north-compare-close.webp)       |
| the drain-shaft ramp                | 1280,1070      | [canthan-terraces-drain-shaft-compare-close.webp](canthan-terraces-drain-shaft-compare-close.webp)       |
| the west culvert mouth              | 700,1545       | [canthan-terraces-culvert-west-compare-close.webp](canthan-terraces-culvert-west-compare-close.webp)     |

## Zone and water readability

The two hazards are legacy-painted zones over env2's meadow, and must
stay the loudest ground. The eight paddies are on env2's water path,
two per layer.

| Zone or water      | Kind           | Where (`--at`) | Close                                                                                     | Wide                                                                        |
| ------------------ | -------------- | -------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| paddy-mud          | `mire`         | 877,1891       | [paddy-mud-compare-close.webp](canthan-terraces-paddy-mud-compare-close.webp)             | [paddy-mud-compare-wide.webp](canthan-terraces-paddy-mud-compare-wide.webp) |
| hillside-spring    | `spring`       | 1661,1893      | [hillside-spring-compare-close.webp](canthan-terraces-hillside-spring-compare-close.webp) |                                                                             |
| paddy-floor-west   | water, layer 1 | 597,1824       | [paddy-l1-compare-close.webp](canthan-terraces-paddy-l1-compare-close.webp)               |                                                                             |
| paddy-terrace-west | water, layer 2 | 761,882        | [paddy-l2-compare-close.webp](canthan-terraces-paddy-l2-compare-close.webp)               |                                                                             |
| paddy-high-west    | water, layer 3 | 641,456        | [paddy-l3-compare-close.webp](canthan-terraces-paddy-l3-compare-close.webp)               |                                                                             |
| culvert-flood-west | water, layer 0 | 700,1545       | [culvert-west-compare-close.webp](canthan-terraces-culvert-west-compare-close.webp)       |                                                                             |

**The zones hold.** `paddy-mud-compare-close`: the mire is a dark olive
shape with its own rim on env2's meadow, as on legacy's; at `wide`
it is the dull patch on the floor it was. `hillside-spring-compare-close`:
the spring is the loudest thing in the frame on both sides. The meadow
under them is busier than legacy's flat green at `close`, in tufts and
fern clumps, but every tuft is darker than the spring and duller than
the mire's rim. Nothing was tuned: the meadow is Moss Vale's.

**The paddies draw.** The 1v1 map's water is on env2's path and L2's
and L3's bodies draw on their decks, at their height, which was the
open question of the card. The first shoot showed each paddy as a brown
disc with a ring of water round it: each paddy's `bund` paving (a
`dirt` look) lies _inside_ its water polygon, and `compose.ts` painted
water first and paving over it, where the legacy renderer paints water
last. The developer's half paints water over paving, for every map
(cf0d31d), and the paddy shots here are from after it.
`paddy-l1-compare-close`: a full body of still water on the meadow,
deep teal by env2's shared pool tones, darker than legacy's cyan by
design, a dark shore round it with a stone at either end and reeds at
the rim. `paddy-l2-compare-close`, `paddy-l3-compare-close`: the water
reaches over the terrace's ashlar to a dark shore line, the bund's
earth tongues at its break; on L3 the deck's face runs under the paddy
with the water above it, the height read legacy never gave. Legacy's
pale cellular water is gone with the renderer; env2's paddies are
stiller and darker, and the reeds are the one green on them. The
culvert flood reads as before: `culvert-west-compare-close` shows it
dark through the pit, under the treads down.

**The order is global, so Frozen Crossing changes too.** Outside
Canthan's bunds, the only env2 paving that same-layer water overlaps is
Frozen Crossing's north stepping stones: stone-6, between the two north
fords, loses about 43 % to them, stone-2 17 %, the others 2 % or less.
At its fords, `close` (`--at 1160,1200`), before and after:

| Order                     | Shot                                                                                               |
| ------------------------- | -------------------------------------------------------------------------------------------------- |
| paving over water, before | [frozen-crossing-fords-before-compare-close.webp](frozen-crossing-fords-before-compare-close.webp) |
| water over paving, after  | [frozen-crossing-fords-compare-close.webp](frozen-crossing-fords-compare-close.webp)               |

Before, stone-6 stood as a square block on the deep fords, where no one
can walk. After, the fords bite into it and leave a neck of stone
between them, the shape legacy (left in both) draws and the walkable
area has. The crossing still reads as one: the paved band east to west
between the north fords and the south stream is whole, and only the
part over deep water is gone. No map data changes.

## Tracks on a stone deck

Four of the nine pavings lie on the L2 and L3 decks: the bunds, earth
on `hall-deck-stone`. Without a row the earth ended in a hard cut on
the stone. Two rows in `materials/transitions.ts`, both narrower than
their meadow counterparts, since a stone deck takes no erosion:

| Soft              | Hard             | Band                                                                                                         |
| ----------------- | ---------------- | ------------------------------------------------------------------------------------------------------------ |
| `hall-deck-stone` | `hall-earth`     | `ragged`, 24 units: tongues of the earth's own tone over the stone, grit (pebbles 2) and a weed (tufts 0.75) |
| `hall-deck-stone` | `hall-flagstone` | `broken-slab`, 20 units: flags set into the deck break out in loose bits (pebbles 1.5), no grass             |

`paddy-l2-compare-close` and `paddy-l3-compare-close` show the first:
the bund's edge on the terrace is a soft reach of earth with grit at
its break, not a stamped outline. The second has no user on this map;
it is there so a flagstone path on a terrace, here or on Moss Vale,
does not get the cut back. The transitions snapshot changes for this
map and for Moss Vale, whose north-terrace tracks are earth on the same
deck stone: those bands are the row doing on Moss Vale what its verdict
asked for. Both rows are unit-tested in `materials.test.ts`.

The shared materials are untouched. `moss-vale-combat-compare-near`
and `arena-long-hall-combat-compare-near` are as they were in their
own verdicts: Moss Vale's bridge, race and track, Long Hall's deck,
flags and stairs, none of it worse, none of it changed.

## The art pass

No new component and no material edit: the card forbids both, and the
52 env2 decor kinds already in the map cover its dressing. What the
shots show of the existing library on this map:

- **The decks.** `lantern-bridge-compare-close`: the bridge is `OAK`
  planks across the gap with a drawn ladder up to it, over the two
  terraces' lit ashlar tops; legacy has a flat plank strip and a ladder
  of lines. `court-north-compare-close`: the court is sunk between
  mossy wall faces under the deck lips, the lever and the drain legacy
  on a dark flagstone floor.
- **The ways up.** `combat-compare-close`, `paddy-steps-compare-close`:
  the stairs are the legacy treads on both sides (transitions stay
  legacy), but on env2 they land on a coursed deck face with moss at its
  foot, where legacy has a row of dark blocks.
- **The floor.** `combat-compare-wide`: the valley is warm trodden earth
  (`hall-earth`, the `valley-track`) running into meadow, calmer than
  legacy's grey gravel and cool green. The fight sits on it in blue and
  red.
- **The crypt dressing** (skulls, chains, swords, ash) is legacy art on
  env2 ground, as on Moss Vale: it sits right, it is mixed art.

## The rubric

Read against Moss Vale's verdict, the other `wilds` map.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                                   |
| --- | -------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Floors look like materials, not flat colour? | better  | `combat-compare-wide`: trodden earth into meadow, deck tops in courses; legacy is grey gravel and one green                                                                                |
| 2   | Walls have thickness and depth?              | better  | `court-north-compare-close`, `combat-compare-close`: coursed mossy faces under lit deck lips; legacy has flat dark blocks                                                                  |
| 3   | Edges and transitions more natural?          | better  | `paddy-l2-compare-close`: the bund reaches over the terrace in earth tongues with grit, the new row; legacy stamps the paving                                                              |
| 4   | A coherent location?                         | same    | `combat-compare-wide`: one terraced hillside; but the terraces are pale ashlar, not earth, which is the `wilds` row's deck (see gaps)                                                      |
| 5   | Decorative components more convincing?       | same    | The 52 env2 kinds are Moss Vale's rocks, reeds, roots and moss; no new prop here                                                                                                           |
| 6   | A stronger identity?                         | better  | `paddy-l1/l2/l3-compare-close`: eight bodies of still dark water with reeds, each at its own height, where legacy had one cyan texture at every level; the paddies are what names this map |
| 7   | Art style consistent?                        | same    | Same tilt, ink and light as Moss Vale's and Long Hall's; `arena-long-hall-combat-compare-near` unchanged                                                                                   |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                |
| --- | ----------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-near`: team colour is the strongest contrast on earth, meadow, treads and deck                                          |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-close`: the shot and the telegraphs read on the treads and the earth                                                    |
| 3   | Objectives easy to recognise?       | same    | No objective art on an annihilation map; the lever and gates are legacy, unchanged                                                      |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-close` (the 1v1 zoom): a calm floor; the deck tops are brighter than legacy's gravel but flat, nothing on them competes |
| 5   | Elevation changes understandable?   | better  | `lantern-bridge-compare-close`, `court-north-compare-close`: lit deck tops over faces, a drawn ladder; the terraces step, not tile      |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                     |
| --- | ---------------------------------------------- | ------- | ---------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Rows are data; the transitions snapshot is byte-stable across runs           |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                            |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Moss Vale                                             |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for canthan-terraces in CI's render bench (developer's half) |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` (developer's half; a 2400 by 2100 map)               |
| 6   | Works with the existing map format?            | same    | Reads the map as it is; the upper-layer water needed no map change           |
| 7   | New components and materials without the core? | same    | Two transition rows, nothing else                                            |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                            |
| --- | ----------------------------------- | ------- | ----------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | Nothing new; the rows are two table entries                                         |
| 2   | Materials reused?                   | same    | Every material is the `wilds` row's; the rows pair two of them that already existed |
| 3   | A new biome without a new renderer? | same    | Second map on the `wilds` row, no renderer change                                   |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                    |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 ground
- [ ] the paddy-mud mire and the hillside spring line up with env2's meadow and read as before
- [ ] the sluice lever: throwing it rebuilds only what changes (#5047), no hitch, and both gates draw right at either state (`map-shot` has no lever)
- [ ] the culverts: nothing on layer 0 shows through the floor except through the three pits and the paddy water; the cut-away, with #5068's zone fade, and the covers hold from inside
- [ ] the eight paddies: each draws on its own level, the terrace ones never on the floor below
- [ ] the thirteen lanterns warm the meadow without blowing it out, and draw no flame
- [ ] characters over the map at every elevation (ADR-0061), on the lantern-bridge and up the ladder
- [ ] reduced motion: the water follows env2's water rule
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- **The terraces are pale ashlar.** Every `terrace` deck in the `wilds`
  row is `hall-deck-stone`, Long Hall's deck, and on a map whose decks
  are rice terraces that reads as a stone fort more than a hillside. It
  is the gap Moss Vale's verdict named for its north terrace, four
  times over here. The step is a terrace deck material in the `wilds`
  row (earth top, stone face), not a new component: a later art card.
- The meadow at `close` is busier than legacy's in tufts and fern
  clumps. It stays under the zones; if play wants it calmer, the dial
  is the `wilds` scatter row, shared with Moss Vale.
- The stairs, the landing, the ladder's legacy twin, the lever, the
  gates, the awnings, the covers and the crypt dressing are legacy art
  on env2 ground: mixed, as on Moss Vale.
- The sluice is shot in one state only: `map-shot` has no lever.
