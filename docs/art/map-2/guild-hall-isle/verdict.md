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

**An island, not a desert.** `combat-compare-wide`, `island-west-wide`:
on the rows as written the island was a dark olive mud flat in
quarter-dark blotches between tan dressed-block decks, and could have
been Elonian Plateau at dusk. Tuned, the floor is a pale grey-taupe
shore with wet and dry patches three hundredths apart and a sheen, the
decks are chalky grey flags a size under the mesas' blocks, and every
wall and face is grey fieldstone; the only warmth on the map is the
sun's and the torches'. The side-by-side of this floor with Elonian
Plateau's, the same 320 by 220 window of each at 150 percent, is
[guild-hall-isle-vs-elonian-plateau-floor.webp](guild-hall-isle-vs-elonian-plateau-floor.webp):
the shore is paler, cooler and flatter than the desert's warm sand.

**The halls stand.** `west-hall-stairs-compare-close`, `hall-near`:
legacy's hall is a speckled sand-coloured top with a flat dark band for
a wall; env2's is a deck of pale flags under a roof of dark fieldstone
with a lip, the roof's shadow across the deck, and under the deck a
coursed grey sea-rock face with weed at its foot
(`banner-south-west-compare-close`). The roof stair and the hall stairs
are legacy components and draw against env2's faces without a seam.
The hall's own shadow at 28 degrees runs east of the west hall over a
third of the courtyard (`courtyard-west-edge-compare-close`,
`spring-west-compare-close`); the flags and the sand under it keep
their pattern and the torch lights the courtyard's south edge through
it. QA fights in it (checklist below).

**The ramparts and the dais.** `rampart-west-north-compare-close`,
`flag-dais-compare-close`: legacy tops the ramparts with large dark
cobbles and the dais with speckled sand; env2 tops both with the same
pale flags as the halls, the dais lit from its brazier, and the pit
mouths and gratings at the ramparts' feet are legacy and unchanged
(`gatehouse-west-pits-compare-close`). The levers and the crate on the
rampart are legacy drawings and sit on the flags as on the cobbles.

**The piers are over the water.** `pier-nw-inlet-compare-close`,
`pier-sw-inlet-compare-close`: a pier is a driftwood deck of
salt-bleached boards, wide and split along the grain, warmed by its
torch; its south face is coursed sea rock with weed at the tide line,
and its shadow lands on the inlet, not under it. Legacy's pier was a
new-pine plank deck over a cellular teal pool; the first env2 cut's
driftwood came out the same pine under the torch, in boards too narrow
to read as boards at `near`, and was bleached and widened twice.

**Decor on wet sand.** `sea-rock-north-compare-close`,
`bones-north-east-compare-close`, `shrine-west-compare-close`: the
rocks are the component library's boulders in shade, the crates and
barrels its wood, with their shadows on the sand; the chain piles,
bones, banners on the sand, broken swords and the shrines are legacy
drawings on both halves and sit on the pale shore as they sat on the
dark one, if lighter against it. One banner kind is missing, see the
gaps.

## Zone and water readability

The two mires and the two springs are legacy-painted zones over env2's
sand, and must stay the loudest ground. The four inlets are the water,
on env2's water path, under the piers.

| Zone or water | Kind     | Where (`--at`) | Close                                                                                |
| ------------- | -------- | -------------- | ------------------------------------------------------------------------------------ |
| west mire     | `mire`   | 1200,502       | [mire-west-compare-close.webp](guild-hall-isle-mire-west-compare-close.webp)         |
| west spring   | `spring` | 1949,1000      | [spring-west-compare-close.webp](guild-hall-isle-spring-west-compare-close.webp)     |
| the inlets    | water    | 2300,430       | [pier-nw-inlet-compare-close.webp](guild-hall-isle-pier-nw-inlet-compare-close.webp) |

**The zones hold, louder than before.** `mire-west-compare-close`: the
mire's dark green-olive pool with its bubbles was all but lost on the
baseline's olive mud, a dark on a dark; on the tuned pale shore it is
the darkest thing in view and reads as the hazard it is.
`spring-west-compare-close`: the spring's bright turquoise ripples are
the one saturated blue on the sand on either half, and the hall's
shadow across it leaves it the loudest ground. Neither zone was tuned.

**Water reads as water.** `pier-nw-inlet-compare-close`,
`camp-west-edge-compare-close`: legacy's inlets are pale cellular
teal; env2's are still dark sea water by the shared pool tones, darker
by design, with ripple rings, and the developer's `wet-sand` × `shore`
row runs the sand down to it in a narrow rocky wash with pebbles, so
the inlet is a body below the shore and never a darker sand. The open
sea past the island's outline is the same water and its edge the same
wash. `reduced-motion` (`combat-compare-near-still`) stills the rings
and the sheen; the torches keep their glow.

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

Read against Elonian Plateau's verdict, the first sand floor and the
last new biome row.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                                                                                                     |
| --- | -------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Floors look like materials, not flat colour? | better  | `shrine-west-compare-close`, `bones-north-east-compare-close`: legacy's sand is grey gravel with pebbles; env2's is a pale shore with wet and dry patches, grit and a sheen, the camps a darker trodden sand |
| 2   | Walls have thickness and depth?              | better  | `banner-south-west-compare-close`, `pier-sw-inlet-compare-close`: every hall, rampart, dais and pier has a coursed sea-rock face in shade and a shadow on the sand or the water                              |
| 3   | Edges and transitions more natural?          | better  | `courtyard-west-edge-compare-close`: flags come loose into the sand with lime chips round them; `camp-west-edge-compare-close`: the camp's tide sand drifts into the shore; the inlets' rocky wash           |
| 4   | A coherent location?                         | better  | `combat-compare-wide`, `island-west-wide`: one pale shore, grey fieldstone faces, pale flagged decks, bleached piers over dark water, under one low golden sun                                               |
| 5   | Decorative components more convincing?       | same    | rocks, crates and barrels are the library's and cast shadows; banners, bones, chains, swords, shrines and torches are legacy drawings on both halves                                                         |
| 6   | A stronger identity?                         | better  | the pale shore against grey fieldstone and dark sea says island at `wide`; legacy's ground was the same gravel as every other map; see the Elonian Plateau side-by-side                                      |
| 7   | Art style consistent?                        | same    | the legacy props are drawn in the house line and sit on env2's shore without a seam; the hall-face banners are missing (gaps)                                                                                |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                                                                                      |
| --- | ----------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?  | same    | `combat-compare-close`, `-near`: the fight is on the dais and the sand before it; team colour, bars and skill icons read the same on either half, the pale floor is calm (§9) |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-near`, `-wide`: the bolt in the air and the ring on the flags are as visible on either half                                                                   |
| 3   | Objectives easy to recognise?       | same    | the flag stand, the guild lords and the shrines are legacy drawings, unchanged, and as easy to find at `wide`                                                                 |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`: env2's shore is quieter than legacy's gravel, and its flags quieter than legacy's cobbles; the long hall shadows are the one thing to play (QA)        |
| 5   | Elevation changes understandable?   | better  | `west-hall-stairs-compare-close`, `island-west-wide`: faces, lips and cast shadows say the halls, ramparts, dais and piers stand up; the stairs are legacy and read as before |
| 6   | Hazards and water read?             | better  | the mire and the spring are the loudest ground on the pale shore; the inlets are a body below it, not a darker sand                                                           |

### Technical quality

| #   | Question                           | Verdict | Evidence                                                                                                                                               |
| --- | ---------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Performance at the widest map yet? | see PR  | first view, first paint, the load frame p95 and the 8v8 still and follow p95 are the developer's report against `ENV2_CEILINGS` in the CI render bench |
| 2   | Reduced motion?                    | same    | `combat-compare-near-still`: rings and sheen still, torches and braziers keep their glow                                                               |
| 3   | Legacy renderer?                   | same    | `?renderer=legacy` draws the left half of every shot                                                                                                   |

### Maintainability

| #   | Question                       | Verdict | Evidence                                                                                                                                              |
| --- | ------------------------------ | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | No map-specific art?           | yes     | the `coast` row is tuned in `materials/library.ts` and reaches every future coast map; `map.json` is unchanged                                        |
| 2   | Transitions as rows, not code? | yes     | three rows in `materials/transitions.ts`: `wet-sand` × `shore`, × `shell-lime` (broken paving) and × `coast-earth` (drift), mirroring the desert rows |
| 3   | The tuning is measurable?      | yes     | the spread numbers above; the sand lights no harder than Jungle Ruins' ground                                                                         |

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

- **The hall-face banners are missing on env2.**
  `banner-south-west-compare-close`: legacy hangs two red banners on
  the west hall's south face; env2 draws the face and no banner. The
  banners on the sand and the torn banners show. Six banners on this
  map hang on hall faces; reported to the developer on the card.
- **The halls' long shadows.** At 28 degrees the west hall's shadow
  covers the west third of the west courtyard and the east hall's the
  east third of the east courtyard; the flags and the sand keep their
  pattern under it, and the fight there is QA's to play. A higher sun
  is a `map.json` change and out of scope.
- **The driftwood under the torches.** The boards are bleached grey
  and read so in the shade; under a pier torch they warm to the
  torch's colour, as any grey does. They read as a deck, not as
  silver driftwood, within a torch's reach.
- **The north-east decor** at 5018,716 is a chain pile on env2 and
  legacy alike; the map's bone scatters are elsewhere and were not
  shot close.
- **The roofs** (L3, `roof-slate` on the coast row) draw as dark
  fieldstone towers with a lip, which stands them up but reads as a
  tower rather than a slate roof at `wide`. A roof look is a row for
  every hall map, not this card.
