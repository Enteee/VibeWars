# Map Rendering 2.0, Phase 8.21: Guild Hall Isle in play, the verdict (#5165)

The first **coast** map on env2 and, at 6000 by 2600, the widest yet
(Q324: one of three parallel map cards). The developer's half switches
the map to env2 in play, adds the two transition rows the inlets and
the courtyards needed, checks the scatter and its clearances, adds the
tests and holds the bench; this is the asset-designer's half: the
`coast` row's materials, which no map had drawn before, tuned for a
pale shore under a 28 degree sun; water, piers and decor checked on
wet sand; the shots; and the rubric read against Elonian Plateau's
verdict ([../elonian-plateau/verdict.md](../elonian-plateau/verdict.md)),
the first sand floor and the map this one must not be mistaken for.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground.

```sh
company heavy node scripts/assets/map-shot.mjs guild-hall-isle <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs guild-hall-isle <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs guild-hall-isle <dir> --compare --at <x>,<y> --zoom close
```

The fight on the shore, at each zoom:

| Zoom          | The fight                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------ |
| `close`       | [guild-hall-isle-combat-compare-close.webp](guild-hall-isle-combat-compare-close.webp)           |
| `near`        | [guild-hall-isle-combat-compare-near.webp](guild-hall-isle-combat-compare-near.webp)             |
| `wide`        | [guild-hall-isle-combat-compare-wide.webp](guild-hall-isle-combat-compare-wide.webp)             |
| `near`, still | [guild-hall-isle-combat-compare-near-still.webp](guild-hall-isle-combat-compare-near-still.webp) |

The structures close, and the ground they stand on:

| What                                    | Where (`--at`) | Shot                                                                                                             |
| --------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------- |
| the west hall, its stair and roof stair | 1550,1300      | [guild-hall-isle-west-hall-stairs-compare-close.webp](guild-hall-isle-west-hall-stairs-compare-close.webp)       |
| the west hall, `near`                   | 1350,1300      | [guild-hall-isle-hall-near-compare-near.webp](guild-hall-isle-hall-near-compare-near.webp)                       |
| the west half of the island, `wide`     | 1500,1300      | [guild-hall-isle-island-west-wide-compare-wide.webp](guild-hall-isle-island-west-wide-compare-wide.webp)         |
| the north-west pier over its inlet      | 2300,430       | [guild-hall-isle-pier-nw-inlet-compare-close.webp](guild-hall-isle-pier-nw-inlet-compare-close.webp)             |
| the south-west pier over its inlet      | 2300,2160      | [guild-hall-isle-pier-sw-inlet-compare-close.webp](guild-hall-isle-pier-sw-inlet-compare-close.webp)             |
| the west courtyard's edge               | 1900,1180      | [guild-hall-isle-courtyard-west-edge-compare-close.webp](guild-hall-isle-courtyard-west-edge-compare-close.webp) |
| the west camp's edge                    | 420,1120       | [guild-hall-isle-camp-west-edge-compare-close.webp](guild-hall-isle-camp-west-edge-compare-close.webp)           |
| the west gatehouse's pits and door      | 2340,1300      | [guild-hall-isle-gatehouse-west-pits-compare-close.webp](guild-hall-isle-gatehouse-west-pits-compare-close.webp) |
| the flag dais                           | 3000,1300      | [guild-hall-isle-flag-dais-compare-close.webp](guild-hall-isle-flag-dais-compare-close.webp)                     |
| the west rampart's north end            | 2450,800       | [guild-hall-isle-rampart-west-north-compare-close.webp](guild-hall-isle-rampart-west-north-compare-close.webp)   |
| the west shrine                         | 650,800        | [guild-hall-isle-shrine-west-compare-close.webp](guild-hall-isle-shrine-west-compare-close.webp)                 |
| a sea rock north of the dais            | 3160,710       | [guild-hall-isle-sea-rock-north-compare-close.webp](guild-hall-isle-sea-rock-north-compare-close.webp)           |
| a torn banner south of the west hall    | 1038,1750      | [guild-hall-isle-banner-south-west-compare-close.webp](guild-hall-isle-banner-south-west-compare-close.webp)     |
| bones on the sand, north-east           | 5018,716       | [guild-hall-isle-bones-north-east-compare-close.webp](guild-hall-isle-bones-north-east-compare-close.webp)       |

TODO-STRUCTURES

## Zone and water readability

The two mires and the two springs are legacy-painted zones over env2's
sand, and must stay the loudest ground. The four inlets are the water,
on env2's water path, under the piers.

| Zone or water | Kind     | Where (`--at`) | Close                                                                                |
| ------------- | -------- | -------------- | ------------------------------------------------------------------------------------ |
| west mire     | `mire`   | 1200,502       | [mire-west-compare-close.webp](guild-hall-isle-mire-west-compare-close.webp)         |
| west spring   | `spring` | 1949,1000      | [spring-west-compare-close.webp](guild-hall-isle-spring-west-compare-close.webp)     |
| the inlets    | water    | 2300,430       | [pier-nw-inlet-compare-close.webp](guild-hall-isle-pier-nw-inlet-compare-close.webp) |

TODO-ZONES

## The coast row's materials

The `coast` row (`materials/biomes.ts`) resolves every look on this
map to seven materials written with the library and never drawn on a
map until now: `wet-sand` (the island), `coast-earth` (the camps),
`shell-lime` (halls, ramparts, dais, courtyards), `sea-rock` (the
walls), `driftwood` and `driftwood-log` (the piers) and `coast-olive`
(the scatter). The baseline shots, on the rows as written, read as a
mud flat between sandstone mesas: the sand's patches were the dirt
helper's default, a quarter darker than its base, and the low golden
sun turned the biome's warm stone into Elonian Plateau's dressed blocks
and the brown driftwood into new pine. Measured as the material spread
test measures (#5037), the WCAG contrast of a material's lightest body
tone over its base:

| Material      | Role                     | Before                                                          | After                                                                                                     |
| ------------- | ------------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `wet-sand`    | the island               | 1.25, over the jungle floor's 1.13; hollows 0.25 under the base | 1.08: a pale grey-taupe (`0x878472`), patches 0.03 and hollows 0.05 under the base, the tide's sheen kept |
| `coast-earth` | the camps                | 1.34; hollows 0.25 under                                        | 1.22: the biome's dark tide sand with hollows 0.12 under, so a camp is a darker trodden patch, not a pit  |
| `shell-lime`  | the decks and courtyards | base luminance 0.33, warm; flags 1.5 the hall deck's            | a chalky grey (`0x9aa09c`, 0.34) pre-cooled against the golden sun; flags 1.1, corners chipped, no warmth |
| `driftwood`   | the piers                | 1.76; a brown board 0.8 the hall plank's width                  | 1.49: salt-bleached silver grey (`0x8f8a7c`); boards 1.3 wide, split along the grain                      |
| `sea-rock`    | the walls                | unchanged                                                       | unchanged: grey fieldstone, see the faces below                                                           |

The sand lights no harder than Jungle Ruins' ground, the measure
`materials.test.ts` holds for every new floor; no ceiling is raised.

## The rubric

TODO-RUBRIC

## The playthrough checklist (QA)

Shots are camera moves over a scene without a player; the playthrough
(`?map=guild-hall-isle`, 8v8 bots) checks what only play shows:

- **Under a hall's shadow:** at 28 degrees the halls throw the longest
  shadows on env2 so far, east of the west hall and west of the east
  hall, over a third of each courtyard. Fight in it: team colour, bars
  and telegraphs must read as well as on the lit flags.
- **The piers:** walk every pier end to end and off its end into the
  inlet; the deck must draw over the water and its shore band, never
  under it, and the pier torch must light the driftwood, not the sea.
- **The gatehouses:** down a pit, through the tunnel, up the far pit,
  on both sides. The cut-away over the tunnel is for a player inside.
- **The two levers and the two doors:** reach each lever on its rampart
  and open the far door; the lever and the door are legacy and must sit
  on env2's deck and in env2's face without a seam.
- **Mire and spring:** step into each; the zones are legacy-painted and
  must stay the loudest ground on the pale sand at `wide`.
- **The flag stand, the two shrines and the two guild lords:** as easy
  to find at `wide` as today; they are legacy drawings on both halves.
- **`reduced-motion`:** the inlets' ripples and the sand's sheen are
  still, the torches and braziers keep their glow.
- **`?renderer=legacy`:** still draws the map the old way.

## Known gaps

TODO-GAPS
