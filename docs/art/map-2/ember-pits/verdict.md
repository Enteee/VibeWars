# Map Rendering 2.0, Phase 8.3: Ember Pits in play, the verdict (#5064)

The fourth production map on env2 and the first **volcanic** one (Q320:
after Long Hall, Ember Pits). The developer's half switches the map to
env2 in play, registers the new components, adds the tests and holds the
bench; this is the asset-designer's half: a crust that stays calm under
the fights and under its own lava, the first `crack` transition row, the
art pass that gives the caldera its landmarks, the shots, and the rubric
read against Long Hall's verdict
([../arena-long-hall/verdict.md](../arena-long-hall/verdict.md)).

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. Combat is the seeded
bot fight from `--tick 400`, shot on the first frame with a shot in the
air and a telegraph on the ground.

```sh
company heavy node scripts/assets/map-shot.mjs ember-pits <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs ember-pits <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs ember-pits <dir> --compare --at <x>,<y> --zoom close
```

| Zoom          | The fight                                                                              |
| ------------- | -------------------------------------------------------------------------------------- |
| `close`       | [ember-pits-combat-compare-close.webp](ember-pits-combat-compare-close.webp)           |
| `near`        | [ember-pits-combat-compare-near.webp](ember-pits-combat-compare-near.webp)             |
| `wide`        | [ember-pits-combat-compare-wide.webp](ember-pits-combat-compare-wide.webp)             |
| `near`, still | [ember-pits-combat-compare-near-still.webp](ember-pits-combat-compare-near-still.webp) |

The new props and the reused rubble heap, each shot close at one of its
places, the ash track where it meets the crust, and one shot over the
tube's west mouth: the camera sees layer 1's floor and the mouth's cover,
since the tunnel cut-away opens for a player below it and `map-shot` has
none, so it shows that nothing on layer 0 shows through env2's floor; the
tube's inside goes to the QA playthrough.

| What                | Where (`--at`) | Shot                                                                           |
| ------------------- | -------------- | ------------------------------------------------------------------------------ |
| cinders             | 1450,1731      | [ember-pits-cinders-compare-close.webp](ember-pits-cinders-compare-close.webp) |
| floor-crack (three) | 1150,1650      | [ember-pits-crack-compare-close.webp](ember-pits-crack-compare-close.webp)     |
| fallen-masonry      | 1985,899       | [ember-pits-masonry-compare-close.webp](ember-pits-masonry-compare-close.webp) |
| rubble-heap         | 1804,1004      | [ember-pits-rubble-compare-close.webp](ember-pits-rubble-compare-close.webp)   |
| west ash track      | 1000,1220      | [ember-pits-track-compare-close.webp](ember-pits-track-compare-close.webp)     |
| over the west mouth | 2050,1460      | [ember-pits-tube-compare-close.webp](ember-pits-tube-compare-close.webp)       |

## Zone readability

The eight zones are still legacy-painted, and the rule is that they stay
the loudest ground: brighter and hotter than any seam, crack or cinder
env2 draws. Each one close, and one of each kind at `wide`.

| Zone         | Kind       | Where (`--at`) | Close                                                                         | Wide                                                                      |
| ------------ | ---------- | -------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| cinder-rill  | `molten`   | 1030,209       | [cinder-rill-compare-close.webp](ember-pits-cinder-rill-compare-close.webp)   | [cinder-rill-compare-wide.webp](ember-pits-cinder-rill-compare-wide.webp) |
| caldera-flow | `molten`   | 2279,749       | [caldera-flow-compare-close.webp](ember-pits-caldera-flow-compare-close.webp) |                                                                           |
| ember-pit    | `molten`   | 869,1493       | [ember-pit-compare-close.webp](ember-pits-ember-pit-compare-close.webp)       |                                                                           |
| caldera-pool | `molten`   | 2162,560       | [caldera-pool-compare-close.webp](ember-pits-caldera-pool-compare-close.webp) |                                                                           |
| south-crust  | `scorched` | 1583,1472      | [south-crust-compare-close.webp](ember-pits-south-crust-compare-close.webp)   | [south-crust-compare-wide.webp](ember-pits-south-crust-compare-wide.webp) |
| north-crust  | `scorched` | 1422,425       | [north-crust-compare-close.webp](ember-pits-north-crust-compare-close.webp)   |                                                                           |
| south-vent   | `vent`     | 1642,1527      | [south-vent-compare-close.webp](ember-pits-south-vent-compare-close.webp)     | [south-vent-compare-wide.webp](ember-pits-south-vent-compare-wide.webp)   |
| north-vent   | `vent`     | 1541,463       | [north-vent-compare-close.webp](ember-pits-north-vent-compare-close.webp)     |                                                                           |

The molten zones are a sheet of hot orange with floating embers over a
crust that is brown-black at every zoom, so the four of them are the
first thing the eye finds in every shot. The vents keep their orange
outline and spark cloud. The two scorched zones read as the darkest
ground on the map, char over the brown plates, and stay apart from the
plain crust beside them. Nothing env2 draws comes near them: the seams
of the crust are a dark red-brown, the cinders' warm grains are three
dull points a hand across, and the cracks' heat is a hairline.

## Hot ground, calm floor

The `volcanic` row of `materials/biomes.ts` draws it: `lava-crust`
ground, `basalt-wall` walls, `basalt-deck` decks, `charred-plank` and
`charred-log` timber, `cinder-earth` along the ash tracks and
`basalt-crust` where the caldera is paved. The first env2 shot of the
map put a hot plate under the fight: wide warm seams between pale
plates, a sheen on them and a lit rim on every plate, far brighter and
busier than today's near-black crust. Four of the shared materials
changed, in `materials/library.ts`; the other two volcanic maps that
will stand on them inherit the change.

- **`lava-crust`** keeps its plates (`slabs` over the voronoi floor),
  but their shades sit closer to the base (`0x2e2522`, `0x27201d`,
  `0x322826` beside `#2b2421`), the highlight comes down from `#4a3f3a`
  to `#342b28`, the seam from `#5a2c1c` to a darker `#4e2a1c`, the
  plates' lit edge from 0.14 to 0.08, the sheen from 0.25 to 0.12, and
  the crack and speck wear thins. The heat is in the seams, which is
  where the card wants it; the plates under a fight are dark and
  low-contrast. `combat-compare-near` shows the result beside legacy:
  more surface than today's crust, no brighter.
- **`basalt-deck`** was the biome's ash-grey stone (`#8c827a`) straight,
  the brightest ground on the map under the torches. It is now that
  stone a third of the way toward the biome's rock, still lighter than
  the floor, so a deck reads raised, but no longer the thing the eye
  lands on in `combat-compare-wide`.
- **`cinder-earth`** was `dirt()` over the biome's earth (`#4a3426`). The
  map's orange light turned that into a bright, hard-edged band across the
  floor, the one thing the eye landed on in the first run's wide shot, and
  `dirt()`'s default highlight spread 1.42 over the base. It is now a trodden
  grey-brown a step above the crust (`#3a302a`, highlight `#423731`, 1.11).
- **`ash`**, the dust on fallen things and the cinders' body, was a warm
  grey that came out tan under the same light; its greys are now cool
  (`#5f676c` at the crown), so ash reads as ash beside the crust.
- `basalt-wall` and `basalt-crust` are unchanged.
- `materials.test.ts` holds both the crust and the ash tracks within
  Jungle Ruins' light spread (1.13), as #5037 and #5051 did for theirs,
  and asserts the crack row below.

**The crack row.** `materials/transitions.ts` gets its first volcanic
row: `lava-crust` meeting `cinder-earth`, edge `crack`, width 40. Where
an ash track crosses the crust the plates break into three cracks per
stretch of band, running out of the edge into the crust, each cut over a
short stub in the crust's seam tone: a hairline alone vanished on the
near-black crust in the first run, and that stub is the "little heat"
the card asks for and nothing more. The header comment now lists the
`crack` row and #5052's `drift`.

## The art pass

`components/props.ts` draws three of Ember Pits' decor kinds as env2
components, so `ENV2_DECOR` now also holds `cinders`, `floor-crack` and
`fallen-masonry` beside #5039's `rubble-heap`:

- **cinders** (26): a low drift of ash along the axis the map gives it,
  on legacy's footprint (60 radii at scale 1), flattened by the view:
  two foot heaps in the ash's dark grey, a body in its pale grey with a
  paler crown toward the light, and a scatter of dark clinker over them,
  three grains of which hold the crust's seam warmth. No glow and
  nothing that moves. Variants: `drift`, `trodden` (longer, fewer
  grains) and `heaped`. The first draft was the ash's dark body only,
  and read as a lump of the crust; the grey is what makes it cinders.
- **floor-crack** (3, and Frozen Crossing's 3): the floor split along a
  main fissure that wanders from one end to the other, inked wide at its
  middle third and tapering to hairlines, with a lit lip on the side
  toward the light and one or two hairline branches off it. On volcanic
  ground the middle shows the seam's heat; on any other map it is the
  biome's own ground tone darkened, which is how Frozen Crossing's three
  came along as cracks in the ice
  ([frozen-crossing-crack-compare-close.webp](frozen-crossing-crack-compare-close.webp)).
  Variants: `split`, `forked`, `hair`.
- **fallen-masonry** (1): two or three dressed blocks of the biome's
  wall stone that came down together and lie where they landed, one
  across another: each a tilted slab with an inked outline, a lit top
  and a dark front, under the sun's throw and a contact shadow, the
  biome's dust in the pile's lee and on the tops. Basalt here, granite
  on a snow map, the wilds' stone elsewhere. Variants: `pair`, `three`,
  `split`.
- **rubble-heap** (2, reused): its drifted snow was hard-coded, so on
  Ember Pits it would have had snow against it. The dust is now the
  biome's: snow on snow, pale ash on volcanic, nothing elsewhere.

Three more volcanic fixes fell out of the close shots, all in shared
code and all gated by the material, so no other biome changes:

- the stairs' lowest treads carried moss on every map (`elevation.ts`);
  they carry it only on a stone whose wear takes moss, which the basalt
  does not;
- a wall's foot carried the same moss on every map (`structures.ts`); it
  follows the same rule now, and the basalt walls stand bare;
- the ruins scatter's rubble and pebbles were pale grey rock around
  every structure (`scatter.ts`); the volcanic row now deals them in the
  floor's own tone, so a basalt wall sheds basalt.

Each follows `visual-style.md` §3 and is drawn under the figures
(ADR-0061). The fallen masonry is in `placement.ts`'s `STANDING_FEET`,
so the scatter keeps off it; the cinders and the cracks lie flat and
turn with the map's rotation, as legacy's did.

The remaining decor keeps the legacy art: the unlit torch brackets, the
broken urns and swords, bone scatter and skulls, the iron gratings, the
chain pile, the shield plaque, the wall crack, the rune circles and the
ash drift, plus all eight zones, both switches, the lift, the drop-offs,
the tube's cover, the fog and the four plumes.

## The rubric

Read against Long Hall's verdict: **better**, **same** or **worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                     |
| --- | -------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | Floors look like materials, not flat colour? | same    | `combat-compare-close`: a crust of dark plates with warm seams; the ash track is trodden earth               |
| 2   | Walls have thickness and depth?              | same    | `masonry-compare-close`: the shelf is a lit deck with a coursed basalt face standing over the floor          |
| 3   | Edges and transitions more natural?          | same    | `track-compare-close`: the crust breaks into cracks where the track meets it, the earth's warmth in them     |
| 4   | A coherent location?                         | same    | `combat-compare-wide`: one caldera, brown-black crust between basalt walls, the lava the only bright thing   |
| 5   | Decorative components more convincing?       | better  | `cinders-compare-close`, `masonry-compare-close`: grey ash with clinker; blocks with lit tops and shadows    |
| 6   | A stronger identity?                         | same    | `combat-compare-wide`: the lava and the vents say which map this is, as they did; the cinders mark its camps |
| 7   | Art style consistent?                        | same    | Same tilt, ink weight and light as Long Hall's and Frozen Crossing's props                                   |

### Gameplay readability

| #   | Question                                  | Verdict | Evidence                                                                                                        |
| --- | ----------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------- |
| 1   | Characters still easy to identify?        | same    | `combat-compare-near`: team colour is the strongest contrast on crust, track and deck alike                     |
| 2   | Projectiles and telegraphs visible?       | same    | `combat-compare-close`: the shot and the telegraph read on the dark plates                                      |
| 3   | Objectives easy to recognise?             | same    | `combat-compare-wide`: the objective art is the legacy renderer's, unchanged                                    |
| 4   | Readable at normal gameplay zoom?         | same    | `combat-compare-near`: the plates are low-contrast; the molten zones are the loudest ground (`ember-pit-close`) |
| 5   | Elevation changes understandable?         | same    | `combat-compare-near`: ridge, shelf and bridges are lit decks with faces; the stairs read as up                 |
| 6   | Decoration avoids confusing the geometry? | same    | No prop reads as a wall or a zone: the cinders are grey, the cracks dark, the masonry a knee-high pile          |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                         |
| --- | ---------------------------------------------- | ------- | -------------------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | `props.test.ts`: each new prop built twice by seed is equal                      |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical; interpretation only                                |
| 3   | Static rendering efficient?                    | same    | Baked once per tile as Long Hall                                                 |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for ember-pits in CI's render bench (developer's half)           |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` and the env2 cap of 10 (developer's half)                |
| 6   | Works with the existing map format?            | same    | Reads the map as it is, rotation and scale included                              |
| 7   | New components and materials without the core? | same    | Three props, one transition row and two material edits; two material-gated fixes |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                                                              |
| --- | ----------------------------------- | ------- | ----------------------------------------------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | `props.test.ts` builds each prop over a seed and a biome, no map                                      |
| 2   | Materials reused?                   | better  | The crack takes the biome's ground, the masonry its wall stone, the dust its biome: one prop per kind |
| 3   | A new biome without a new renderer? | same    | `volcanic` is a row of materials; Cinder Sanctum and Scarred Earth share it                           |
| 4   | Map designers control composition?  | same    | Through the existing fields only                                                                      |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials stay apart                                  |

## The playthrough checklist (QA)

To be checked in a full match on the map, once more with
`prefers-reduced-motion`. The shots cover the first three only in part.

- [ ] minimap, fog of war and line-of-sight shading over env2 ground
- [ ] the four molten zones, the two vents and the two scorched zones line up with env2's floor and read as before
- [ ] the lift and the lever (layer 2 to 3) move without a hitch in env2
- [ ] the tube: nothing on layer 0 shows through the floor; the cut-away and the mouths' covers hold from inside
- [ ] the seven lights warm the crust without blowing it out; torches keep their flicker
- [ ] characters over the map at every elevation (ADR-0061)
- [ ] reduced motion: nothing moves beyond env2's budgeted atmosphere
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- The eleven legacy decor kinds listed above are mixed art beside the
  new props; the ash drift and the rune circles are the most visible of
  it.
- The crust has more visible surface than today's near-black floor at
  every zoom. It is held to the calm-floor rule by tone, not by removing
  the plates; if play shows it still competes, the next step is the
  plate shades, not the zones.
- `molten-lava` and `ember-crust` stay unused: the zones are legacy
  here, and the env2 zone card wires them.

No **worse** in gameplay readability. Under the operator's standing
order of 12-10, QA merges once the gates pass.
