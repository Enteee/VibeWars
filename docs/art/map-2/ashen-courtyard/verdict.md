# Map Rendering 2.0, Phase 8.17: Ashen Courtyard in play, the verdict (#5152)

The second **hall** map on env2, after Sunken Bastion (#5095, tracker #4934):
a burnt keep courtyard with wall walks on every side, four
corner towers, a gatehouse over a passage, and a sunken well court. The
developer's half switches the map to env2 in play, checks the scatter
clearances, holds the bench and writes the tests; this is the
asset-designer's half: the walks, towers, gatehouse and well court
checked under the hall row as it is, the decor on the flags, the shots,
and the rubric read against Sunken Bastion's verdict
([../sunken-bastion/verdict.md](../sunken-bastion/verdict.md)), the
map whose row this one reuses without a new material or transition.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground: it lands on the court north of the
gatehouse.

```sh
company heavy node scripts/assets/map-shot.mjs ashen-courtyard <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs ashen-courtyard <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs ashen-courtyard <dir> --compare --at <x>,<y> --zoom close
```

| Zoom          | The fight                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `close`       | [ashen-courtyard-combat-compare-close.webp](ashen-courtyard-combat-compare-close.webp)           |
| `near`        | [ashen-courtyard-combat-compare-near.webp](ashen-courtyard-combat-compare-near.webp)             |
| `wide`        | [ashen-courtyard-combat-compare-wide.webp](ashen-courtyard-combat-compare-wide.webp)             |
| `near`, still | [ashen-courtyard-combat-compare-near-still.webp](ashen-courtyard-combat-compare-near-still.webp) |

The towers, the gatehouse, the walks, the ways up and the floors, close:

| What                                       | Where (`--at`) | Shot                                                                                                             |
| ------------------------------------------ | -------------- | ---------------------------------------------------------------------------------------------------------------- |
| tower-nw (L3) with its steps               | 640,520        | [ashen-courtyard-tower-nw-compare-close.webp](ashen-courtyard-tower-nw-compare-close.webp)                       |
| tower-ne, the `ruin` (L3)                  | 4560,470       | [ashen-courtyard-tower-ne-ruin-compare-close.webp](ashen-courtyard-tower-ne-ruin-compare-close.webp)             |
| the gatehouse roof (L3) and its steps      | 2440,3300      | [ashen-courtyard-gatehouse-compare-close.webp](ashen-courtyard-gatehouse-compare-close.webp)                     |
| the north walk (L2) under lean-to-west     | 1700,760       | [ashen-courtyard-north-walk-lean-to-compare-close.webp](ashen-courtyard-north-walk-lean-to-compare-close.webp)   |
| the east walk, stair-e and a torch         | 4504,2032      | [ashen-courtyard-east-walk-stair-compare-close.webp](ashen-courtyard-east-walk-stair-compare-close.webp)         |
| rubble-south-west (L2) and its rough steps | 1330,2860      | [ashen-courtyard-rubble-sw-compare-close.webp](ashen-courtyard-rubble-sw-compare-close.webp)                     |
| the well court (L0): well and flags        | 2320,2000      | [ashen-courtyard-well-court-compare-close.webp](ashen-courtyard-well-court-compare-close.webp)                   |
| the well court from near, with pit-ramp-e  | 2560,1900      | [ashen-courtyard-court-near-compare-near.webp](ashen-courtyard-court-near-compare-near.webp)                     |
| pit-ramp-w, down to the well court         | 1712,2000      | [ashen-courtyard-well-ramp-w-compare-close.webp](ashen-courtyard-well-ramp-w-compare-close.webp)                 |
| the passage's north steps                  | 2560,3048      | [ashen-courtyard-passage-north-stair-compare-close.webp](ashen-courtyard-passage-north-stair-compare-close.webp) |
| the barbican flags and the south steps     | 2560,3600      | [ashen-courtyard-barbican-flags-compare-close.webp](ashen-courtyard-barbican-flags-compare-close.webp)           |
| the gate road, cobbles                     | 2560,2640      | [ashen-courtyard-gate-road-cobbles-compare-close.webp](ashen-courtyard-gate-road-cobbles-compare-close.webp)     |
| the west yard, dirt                        | 967,1873       | [ashen-courtyard-west-yard-dirt-compare-close.webp](ashen-courtyard-west-yard-dirt-compare-close.webp)           |

## Zone readability

The six zones are legacy-painted and stay the loudest ground. The one
`water` body, the well, is env2's shallow `pool` on the L0 flags.

| Zone      | Kind       | Where (`--at`) | Close                                                                            |
| --------- | ---------- | -------------- | -------------------------------------------------------------------------------- |
| char-nw   | `scorched` | 1119,1126      | [scorched-nw-compare-close.webp](ashen-courtyard-scorched-nw-compare-close.webp) |
| vent-west | `vent`     | 1218,2499      | [vent-west-compare-close.webp](ashen-courtyard-vent-west-compare-close.webp)     |
| the well  | shallow    | 2320,2000      | [well-court-compare-close.webp](ashen-courtyard-well-court-compare-close.webp)   |

The scorched patch's embers are the only orange on the map's ground and
read over env2's flags as they read over legacy's: the char itself is a
touch quieter, since env2's flags are as dark as the char ring, but the
embers and the glow are what the player watches, and they are
unchanged. The vent's ring and eye read the same on both sides, and the
`hall-earth` of the west yard beside it is a clear material change, not
a hazard. The well is `pool`'s shallow tone, a murky green-teal with a
dark rim, lit by the torch over it; legacy's is a pale cyan tile. Both
read as water in a stone floor, env2's as water in a hole.

## The hall row holds, and what the shots say

- **No new material.** Every look resolves as the card says: the walks,
  the two `platform` towers, the two `ruin` decks and every stair, rough
  step and ramp above ground are `hall-deck-stone`; the gatehouse is
  `roof-slate`; the court is `hall-flagstone`, the gate road
  `cobblestone`, the two yards `hall-earth`; the walls `hall-ashlar`.
  Nothing threw and nothing fell back to a default.
- **Pavings below ground draw.** The card's first edge case: the well
  court's L0 flags and the passage's L0 flags draw in the floor-only
  plane, under the well's water and over the pit floor
  (`well-court-compare-close`, `court-near-compare-near`). The
  well sits in flags with a lit rim; nothing of layer 1 shows over it.
- **The sunken court is a hole.** Under #5137 the two ramps and the two
  passage stairs are legacy art with the pit palette: dark treads from
  the rim to the floor and a lit lip along the rim. `well-ramp-w` and
  the east ramp in `court-near` are a dark slab with a pale rim at the
  top and chevrons in a thin dark ink; legacy's ramp is a pale lit slab
  with the same chevrons. The hole reads as a hole, which is the rule;
  the chevrons are faint, see the gaps.
- **The gatehouse** is slate over a coursed `hall-ashlar` face with the
  portcullis and gratings (legacy) under it, its steps `hall-deck-stone`
  treads from the south-west walk (`gatehouse-compare-close`). The
  passage's north steps show as #5137's dark steps between the gate
  road's cobbles and the gatehouse face (`passage-north-stair`). At the
  south mouth, inside the barbican flags, the steps do not show on
  either side: legacy draws plain flags over them, env2 a lit patch of
  the passage's L0 flags, see the gaps.
- **The walks and towers** are the pale deck stone over a dark coursed
  face with moss at its foot, Sunken Bastion's walk exactly
  (`north-walk-lean-to`, `east-walk-stair`, `tower-nw`). The lean-to
  (legacy planks, L2) sits on the walk and its post stands on the court
  without cutting the deck. tower-sw stands over the env2 rocks of the
  south-west corner, the moss on its foot against them.
- **The two `ruin` towers and mounds** resolve to `hall-deck-stone`,
  so tower-ne and the two rubble mounds are clean pale platforms with
  rough steps, not the cracked dark roofs with rubble legacy paints
  (`tower-ne-ruin`, `rubble-sw`). They read as platforms, which they
  are to the game; they do not read as ruins. A hall ruin stone is a
  material the row does not have, and the card allows none, see the
  gaps.
- **The floors.** The court is the calm dark flag floor the card asks
  for: `combat-compare-near` has team colour, bars and the shot as the
  strongest contrast on it, and the torches warm the flags without
  lightening them past the embers. The gate road is `cobblestone`'s tan
  setts in a strip from the gate to the passage, lighter and warmer
  than the flags, a road through the court; the west yard is
  `hall-earth`'s brown with its blotches, a yard. Legacy's road is a
  grid of dark blue setts and its yard a flat grey-brown.
- **The decor on the flags.** Of the 87 pieces, env2 draws 49 in its own
  components: tree 4, fern 6, rock 2, floor-crack 7, fallen-masonry 5,
  rubble-heap 11, crates 11, grave-slab 3. The other 38 keep the legacy
  art over env2's ground: ash-drift 7, bone-scatter 5, brazier 4, and 1
  or 2 each of banner-torn, broken-sword, broken-urn, carved-relief,
  chain-pile, cobweb, hanging-chain, iron-grating, rune-circle,
  shield-plaque, skull, torch-bracket-unlit and wall-crack. The crates
  and skulls in `vent-west` and `rubble-sw` sit on the flags with their
  shadows; the gratings and plaques hang on the walk faces as on Sunken
  Bastion.

## The rubric

Read against Sunken Bastion's verdict: **better**, **same** or
**worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                         |
| --- | -------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Floors look like materials, not flat colour? | same    | `combat-compare-close`: dark flags parted by seams and chips under a torch's warmth; `gate-road-cobbles`: setts; `west-yard-dirt`: trodden earth |
| 2   | Walls have thickness and depth?              | same    | `gatehouse-compare-close`, `east-walk-stair`: a coursed face with moss at its foot under a lit top; the stairs as treads                         |
| 3   | Edges and transitions more natural?          | same    | `gate-road-cobbles`, `west-yard-dirt`: the setts and the earth meet the flags along a broken edge, no cut line; legacy cuts both out of the grid |
| 4   | A coherent location?                         | same    | `combat-compare-wide`: one dark keep court between pale walks, a slated gatehouse, a well in a hole; legacy is the same court, flatter           |
| 5   | Decorative components more convincing?       | same    | The 49 env2 pieces sit on the flags as on Sunken Bastion; the 38 legacy pieces are mixed art beside them                                         |
| 6   | A stronger identity?                         | same    | `scorched-nw`, `vent-west`: the burnt keep is its embers and vents, legacy's and env2's alike; the `ruin` decks lose their rubble (gaps)         |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light as Sunken Bastion's; `north-walk-lean-to`: the deck stone and the coursed face are its                           |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-near`: team colour and bars are the strongest contrast on the flags, the deck stone and the cobbles                                     |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-close`: the shot and the telegraphs read on the flags                                                                                   |
| 3   | Objectives easy to recognise?       | same    | Annihilation: none on the ground                                                                                                                        |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`: the court is as dark and as calm as legacy's; the embers and the vents are the loudest ground                                    |
| 5   | Elevation changes understandable?   | same    | `tower-nw`, `east-walk-stair`: pale walks over the dark court, towers over the walks, stairs as treads; the well court is a hole with a lit rim (#5137) |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                    |
| --- | ---------------------------------------------- | ------- | --------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Materials are data; the same seed bakes the same tile                       |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                           |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Sunken Bastion                                       |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for ashen-courtyard in CI's render bench (developer's half) |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` and the env2 cap (developer's half)                 |
| 6   | Works with the existing map format?            | same    | Reads the map as it is: four layers, a tunnel, five pits, 24 lights         |
| 7   | New components and materials without the core? | same    | Nothing new: one row in `ENV2_MAPS`                                         |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                             |
| --- | ----------------------------------- | ------- | -------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | Nothing new to author                                                |
| 2   | Materials reused?                   | better  | The hall row's six materials draw a second map with no edit          |
| 3   | A new biome without a new renderer? | same    | `hall` is a row of materials; this map changed none of its cells     |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                     |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 ground
- [ ] the six zones line up with env2's flags and read as before; a vent's plume rises from its ring
- [ ] the well court from below: the L0 flags under the well, both ramps' chevrons from inside the hole, nothing of layer 1 over it
- [ ] the passage: both stairs from inside, the cut-away with #5068's zone fade, the two mouths; the south mouth's steps, which the shots do not show
- [ ] the two lean-tos (legacy, L2) do not cut into the walks, and the gatehouse's lit edges do not double-draw over them
- [ ] the 24 lights, the cap, warm the stone without blowing out the deck stone under a walk torch (`east-walk-stair`); torches keep their flicker
- [ ] characters over the map at every elevation (ADR-0061)
- [ ] reduced motion: the well follows env2's water rule
- [ ] `ENV2_CEILINGS` pass for this map in CI (developer's half)

## Known gaps

- **The `ruin` decks read as platforms.** The hall row resolves `ruin`
  to `hall-deck-stone`, so tower-ne and the two rubble mounds are the
  same clean pale stone as the other towers and walks. Legacy paints
  them as cracked dark roofs with rubble. Nothing in play depends on
  it, but it is the one place env2 says less than legacy about what a
  thing is. The step is a `hall-ruin` material on the row, broken
  slabs with a scorched shade, laid on `ruin` as the volcanic row's
  `basalt-ruin` is; a card of its own, since this one allows no new
  material.
- **The south passage steps do not show from above.** The pit
  `passage-south-stair` lies inside the `barbican-flags` paving. On both
  sides the steps are hidden: legacy draws its plain flags over them,
  env2 draws a lit patch of the passage's L0 flags there, the passage
  torch under it, so the mouth reads as a lit opening with no treads.
  The north mouth, in no paving, shows its dark steps on both sides.
  Reported to the developer with this card; from inside the passage the
  steps are QA's.
- **The ramps' chevrons are faint.** #5137's pit palette draws the
  chevrons in a dark ink on dark treads. At `close` they read; at `near`
  the ramp is a dark slab with a lit rim. If play misses the way down,
  the step is the chevron ink in `pitRampPalette`, for every env2 pit.
- **The gate road is tan.** `cobblestone` is the shared sett material,
  warm against the cool flags; on a burnt keep a grey sett would sit
  closer. It is one patch, and a hall sett is a row cell for the next
  hall map that needs it.
- The 38 legacy decor kinds are mixed art beside env2's stone; the
  braziers and the ash drifts on the court are the most visible of it.

No **worse** in gameplay readability. Under the operator's standing
order of 12-10, QA merges once the gates pass.
