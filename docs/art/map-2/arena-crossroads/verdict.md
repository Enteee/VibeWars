# Map Rendering 2.0, Phase 8.16: Crossroads in play, the verdict (#5146)

The fifth `wilds` map on env2, after Moss Vale
([../moss-vale/verdict.md](../moss-vale/verdict.md)), Canthan Terraces,
Barrow Field and Mosslit Cairns, and the first with no Ascent act and a
whole roofline: four house roofs, a gatehouse roof and a belfry, all on
layer 2 and 3 over a town on layer 1. It reuses the wilds row as it is:
no new material, component or transition. The developer's half switches
the map to env2 in play, checks the scatter and the clearance, reports
the bench and adds the tests; this is the asset-designer's half: the
roofs, the gatehouse, the belfry and the bridges, the decor on meadow
and cobbles, the shots, and the rubric read against Moss Vale's verdict,
the map with the same biome and the same three pavings.

All shots are `map-shot --compare`, legacy left and env2 right, through
`scripts/assets/map-shot.mjs` on the bench build. `--compare` draws
both renderers whatever `ENV2_MAPS` says, so the shots are the map as
env2 draws it, taken before the switch. Combat is the seeded bot fight
from `--tick 400`.

```sh
company heavy node scripts/assets/map-shot.mjs arena-crossroads <dir> --compare --combat --zoom all
company heavy node scripts/assets/map-shot.mjs arena-crossroads <dir> --compare --combat --zoom near --reduced-motion
company heavy node scripts/assets/map-shot.mjs arena-crossroads <dir> --compare --at <x>,<y> --zoom close
```

The fight on the square, at each zoom:

| Zoom          | The fight                                                                                          |
| ------------- | -------------------------------------------------------------------------------------------------- |
| `close`       | [arena-crossroads-combat-compare-close.webp](arena-crossroads-combat-compare-close.webp)           |
| `near`        | [arena-crossroads-combat-compare-near.webp](arena-crossroads-combat-compare-near.webp)             |
| `wide`        | [arena-crossroads-combat-compare-wide.webp](arena-crossroads-combat-compare-wide.webp)             |
| `near`, still | [arena-crossroads-combat-compare-near-still.webp](arena-crossroads-combat-compare-near-still.webp) |

The roofs, the gatehouse, the belfry, the bridges, the pavings, the
wells and the zones:

| What                                      | Where (`--at`) | Shot                                                                                                       |
| ----------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------- |
| the west row's roof                       | 1100,1155      | [arena-crossroads-roof-west-row-compare-close.webp](arena-crossroads-roof-west-row-compare-close.webp)     |
| the inn's roof, the belfry's foot         | 3060,1090      | [arena-crossroads-roof-inn-compare-close.webp](arena-crossroads-roof-inn-compare-close.webp)               |
| the tannery's roof, a chamfered eave      | 1130,1910      | [arena-crossroads-roof-tannery-compare-close.webp](arena-crossroads-roof-tannery-compare-close.webp)       |
| the warehouse's roof                      | 3290,1915      | [arena-crossroads-roof-warehouse-compare-close.webp](arena-crossroads-roof-warehouse-compare-close.webp)   |
| the west row and the plank bridge, near   | 1100,1300      | [arena-crossroads-roofs-west-near-compare-near.webp](arena-crossroads-roofs-west-near-compare-near.webp)   |
| the gatehouse, its brazier and the gate   | 2200,480       | [arena-crossroads-gatehouse-compare-close.webp](arena-crossroads-gatehouse-compare-close.webp)             |
| the same, near                            | 2200,520       | [arena-crossroads-gatehouse-near-compare-near.webp](arena-crossroads-gatehouse-near-compare-near.webp)     |
| the belfry and its ladder                 | 3240,1015      | [arena-crossroads-belfry-compare-close.webp](arena-crossroads-belfry-compare-close.webp)                   |
| the west plank bridge over the street     | 1285,1510      | [arena-crossroads-bridge-plank-compare-close.webp](arena-crossroads-bridge-plank-compare-close.webp)       |
| the east stone bridge over the street     | 3095,1510      | [arena-crossroads-bridge-stone-compare-close.webp](arena-crossroads-bridge-stone-compare-close.webp)       |
| the fountain on the square                | 2200,1330      | [arena-crossroads-fountain-compare-close.webp](arena-crossroads-fountain-compare-close.webp)               |
| cobbles against the meadow, west street   | 1700,1400      | [arena-crossroads-cobbles-edge-compare-close.webp](arena-crossroads-cobbles-edge-compare-close.webp)       |
| flagstones, cobbles and track, south-west | 1880,1720      | [arena-crossroads-flagstones-edge-compare-close.webp](arena-crossroads-flagstones-edge-compare-close.webp) |
| the south track                           | 2210,2000      | [arena-crossroads-track-edge-compare-close.webp](arena-crossroads-track-edge-compare-close.webp)           |
| the north well                            | 1815,1165      | [arena-crossroads-well-north-compare-close.webp](arena-crossroads-well-north-compare-close.webp)           |
| the south well                            | 2570,1845      | [arena-crossroads-well-south-compare-close.webp](arena-crossroads-well-south-compare-close.webp)           |
| the fountain spring                       | 2200,1330      | [arena-crossroads-zone-spring-compare-close.webp](arena-crossroads-zone-spring-compare-close.webp)         |
| the cellar drain, from the surface        | 1930,1855      | [arena-crossroads-zone-drain-compare-close.webp](arena-crossroads-zone-drain-compare-close.webp)           |
| the north gardens                         | 1697,260       | [arena-crossroads-zone-grove-compare-close.webp](arena-crossroads-zone-grove-compare-close.webp)           |
| the same, wide                            | 1697,400       | [arena-crossroads-zone-grove-wide-compare-wide.webp](arena-crossroads-zone-grove-wide-compare-wide.webp)   |

## The roofline

Four house roofs and the gatehouse roof share layer 2 with the two
bridges; the belfry is the only thing on layer 3. All five roofs are
`rooftop` decks and draw in the wilds row's deck material: a top of
dark blue-grey coursed slabs with moss in the joints, a lit edge along
the south eave and a wall face below it, with hairline cracks down the
face. Legacy's roof was a sheet of hexagonal scales over a flat grey
wall band.

- **Each roof reads as a standable block**, not a texture on the ground:
  `roof-west-row-compare-close` and `roof-warehouse-compare-close` show
  the lit eave, the face and the shadow thrown on the meadow. The
  tannery and the warehouse are polygons, and their chamfered corners
  get a face per edge (`roof-tannery-compare-close`).
- **No roof shades a neighbour.** The four roofs stand apart with
  meadow or a paving between them; every sun shadow falls on layer 1.
  The belfry, on layer 3, stands on the inn's roof and throws its face
  and shadow onto that roof top (`roof-inn-compare-close`), which is
  its ground, so that is right.
- **The top is slab, not slate.** `roof-slate` as the wilds row has it
  reads as a dressed stone platform. That is a roof you can fight on,
  which is what the map asks for; it is not a roof you would recognise
  as one without the stairs, the ladder and the eave. The card said to
  stop if a roof could not read as standable; it can, so no new material
  is asked for. A roof material with a scale or shingle deal is the
  step if a later card wants the town to look roofed from `wide`.
- **Roofs against the square.** From `wide` the inn's roof top (26,27,32)
  and the square's flagstones (37,42,50) are the same cold family. The
  eave, the face and the shadow separate them at `near`; at `wide` the
  square is the larger and lighter of the two and the roofs sit at the
  edges of the fight (`combat-compare-wide`).

## The gatehouse, the gate and the belfry

The gatehouse roof spans the north street with its steps on either
side, and the brazier stands on it as a legacy light
(`gatehouse-compare-close`). On env2 the brazier is a torch on the slabs
with a faint warmth under it (94,88,80 beside the lever against 70,70,77
along the eave). Legacy's brazier washed the whole roof top to 172,182,188;
env2's does not blow the slabs out, and does not light them much either.

**The gate shows as the gatehouse's passage.** The gate wall is on layer 1
at y 450–474, inside the gatehouse roof's footprint (y 380–540), under
the roof in both renderers. What a player sees of it is the passage
through the gatehouse's south face, with an iron grid across it, which
legacy drew as the deck's own art and env2 did not draw at all when
first shot. The developer ported the passage to env2 in this card
(`gatehouse-compare-close`, `gatehouse-near-compare-near`): a dark arch
between the two stairs with vertical bars across it, which reads as a
gate at `close` and `near`. As in legacy, the grid does not change with
the lever; whether the gate is open is the portcullis itself, legacy's
and unchanged. Sunken Bastion's gatehouse gets the same passage.

The belfry is a `tower` deck on layer 3 and draws as a paler, smaller
block on the inn's roof, with its own face and shadow down the roof's
slabs and the wooden ladder up from the roof (`belfry-compare-close`).
It reads as the highest thing in town, which it is.

## The bridges

Both bridges run north to south on layer 2 from one roof to the next,
over the east-west street. The west one is `bridge-plank`: warm boards
across the deck with a dark shadow line along its west side on the
cobbles below (`bridge-plank-compare-close`). The east one is
`bridge-stone`: pale dressed slabs, the same shadow
(`bridge-stone-compare-close`). Each sits at its own deck depth over
the street, with steps at both ends on layer 1; neither reads as part
of the street it crosses. Legacy's stone bridge was the same bright
cracked-slab deck as its roofs; env2's is a lighter stone than the
roofs, so bridge and roof read as two things.

## The pavings and the square

Four pavings: the high street and the square in `flagstones`, the north
lane in `cobbles`, the south track in `dirt`. The high street was cobbles
until a town's worth of setts overran env2's load-frame ceiling (#5146);
the lane keeps them. The cobbles are small mossy
setts in courses with a lit kerb line where they meet the meadow
(`cobbles-edge-compare-close`); the square is large dark slabs that
break into the meadow and the track along a ragged strip
(`flagstones-edge-compare-close`); the track is bare earth that blends
into the grass (`track-edge-compare-close`). Where cobbles meet
flagstones the edge is a straight seam between two scales of stone,
and reads as a change of paving, not a step (`combat-compare-close`).

The fountain is deep water on the square with a soft dark shore
(`fountain-compare-close`). Its shore sits on flagstones only: the
nearest paving edge is 185 units from its shore and both wells are on meadow, so
nothing is covered.

## The wells

Both wells are pits with legacy steps, after #5137: the treads darken
into the hole and a thin lit rim runs along the footprint
(`well-north-compare-close`, `well-south-compare-close`). Legacy's
bright ramp is gone. At `close` the well reads as a dark hatch with
stairs in it more than as a shaft; that is env2's pit art, out of
scope here.

## Zone readability

| Zone            | Kind         | Where (`--at`) | Legacy      | env2        | Shot                                                                              |
| --------------- | ------------ | -------------- | ----------- | ----------- | --------------------------------------------------------------------------------- |
| fountain-spring | `spring`     | 2200,1330      | 36,88,92    | 37,92,98    | [zone-spring-compare-close.webp](arena-crossroads-zone-spring-compare-close.webp) |
| north-gardens   | `grove`      | 1697,260       | 46,75,36    | 46,77,36    | [zone-grove-compare-close.webp](arena-crossroads-zone-grove-compare-close.webp)   |
| cellar-drain    | `foul-water` | 1930,1855      | not visible | not visible | [zone-drain-compare-close.webp](arena-crossroads-zone-drain-compare-close.webp)   |

The zones are legacy-painted over env2's ground and are the same
colour they were. The spring is the fountain's own water; the grove is
a green over the meadow (42,44,29 beside it on env2 against legacy's
38,34,28), louder on env2's cooler grass than on legacy's brown. The
cellar drain is on layer 0 and shows from neither renderer at the
surface; it is the cellar's business.

**The floor under the fight.** The square's slabs are cooler and a
step lighter than legacy's (37,42,50 against 34,36,33 at `wide`), the
meadow the same value (34,36,24 against 37,34,26), the street's setts
the same (39,41,32 against 42,36,31). Friend blue, foe red, the shot
and the telegraph keep their contrast on all three
(`combat-compare-near`, `combat-compare-close`).

## The decor

Of the 89 decor items, env2 draws 58: the rocks, ferns, cairns, moss
patches, roots, the moss run, the vines, the puddles and the grave
slab with its own components; the roots and the vines show as thrown
branches on the meadow around the gatehouse (`gatehouse-compare-close`),
the grave slab lies under the warehouse eave
(`roof-warehouse-compare-close`). The rest stay legacy: the bones and
bone scatter on the meadow, a broken urn north of the gatehouse; the small heap by the gatehouse's east steps is
env2's cairn. They sit on the meadow and the cobbles at the right
place; they are legacy's drawing style beside env2's, as on every wilds
map so far.

## The rubric

Read against Moss Vale's verdict: **better**, **same** or **worse**.

### Visual quality

| #   | Question                                     | Verdict | Evidence                                                                                                                   |
| --- | -------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------- |
| 1   | Floors look like materials, not flat colour? | same    | Moss Vale's meadow, setts, flags and earth: `cobbles-edge-compare-close`, `flagstones-edge-compare-close`                  |
| 2   | Walls have thickness and depth?              | same    | Faces under lit eaves on every roof, the belfry's face on the roof: `roof-west-row-compare-close`, `belfry-compare-close`  |
| 3   | Edges and transitions more natural?          | same    | The same three rows: kerb, broken flags, blended earth                                                                     |
| 4   | A coherent location?                         | better  | `combat-compare-wide`: one dim stone town, roofs, bridges and square in one family; legacy's roofs were a different art    |
| 5   | Decorative components more convincing?       | same    | The same env2 props; the legacy bones and urns beside them                                                                 |
| 6   | A stronger identity?                         | same    | The roofline and the bridges over the streets say which map this is, as they did; the slab roof is no louder than legacy's |
| 7   | Art style consistent?                        | same    | Deck, bridge and paving are the wilds row's tones, ink and light                                                           |

### Gameplay readability

| #   | Question                            | Verdict | Evidence                                                                                                           |
| --- | ----------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------ |
| 1   | Characters still easy to identify?  | same    | `combat-compare-near`: team colour is the strongest contrast on flags, setts and meadow                            |
| 2   | Projectiles and telegraphs visible? | same    | `combat-compare-close`: the shot and the telegraph read on the slabs                                               |
| 3   | Objectives easy to recognise?       | same    | `gatehouse-near-compare-near`: the gatehouse passage and its grid draw on env2 as on legacy; the lever is legacy's |
| 4   | Readable at normal gameplay zoom?   | same    | `combat-compare-near`: calm floor, the water loudest, roofs at the edges                                           |
| 5   | Elevation changes understandable?   | same    | `roofs-west-near-compare-near`: eave, face, shadow and stairs; the bridges' shadows on the street                  |
| 6   | Zones read over the ground?         | same    | The spring and the grove are unchanged on a cooler floor                                                           |
| 7   | Decks read as standable at `wide`?  | same    | `combat-compare-wide`: roofs and bridges with faces; their tops are the square's family, see the roofline          |

### Technical quality

| #   | Question                                       | Verdict | Evidence                                                                |
| --- | ---------------------------------------------- | ------- | ----------------------------------------------------------------------- |
| 1   | Deterministic?                                 | same    | Materials and the row are data                                          |
| 2   | Gameplay systems unchanged?                    | same    | `map.json` is byte-identical                                            |
| 3   | Static rendering efficient?                    | same    | Five slab decks, two bridges, three pavings; nothing new to draw        |
| 4   | Dynamic rendering bounded?                     | same    | `ENV2_CEILINGS` for arena-crossroads in CI's render bench (developer's) |
| 5   | Memory acceptable?                             | same    | Within `TEXTURE_BUDGET` and the env2 cap (developer's half)             |
| 6   | Works with the existing map format?            | same    | Reads the deck `look`s and pavings the map already declares             |
| 7   | New components and materials without the core? | same    | None needed                                                             |

### Maintainability

| #   | Question                            | Verdict | Evidence                                                        |
| --- | ----------------------------------- | ------- | --------------------------------------------------------------- |
| 1   | Components authored independently?  | same    | No new component                                                |
| 2   | Materials reused?                   | same    | The wilds row covers the map whole                              |
| 3   | A new biome without a new renderer? | same    | Not a new biome; the first roofline on an existing one          |
| 4   | Map designers control composition?  | same    | Deck `look`s choose roof, bridge and tower; no new field        |
| 5   | Responsibilities separated?         | same    | Interpretation, components, placement rules and materials apart |

## The playthrough checklist (QA)

- [ ] minimap, fog of war and line-of-sight shading over env2's town
- [ ] the gatehouse lever: the passage and its grid draw on env2; the north street is blocked while the portcullis is down and open after the pull
- [ ] the four roofs, the gatehouse and the belfry: characters stand on their tops, not under them (ADR-0061)
- [ ] both bridges: a character on the bridge draws over the street and the fight below
- [ ] the two cellars: inside, nothing of layer 1 shows through; the drain reads as foul water
- [ ] the nine lights warm the slabs without blowing them out
- [ ] reduced motion: the fountain follows env2's water rule; the plumes stand still
- [ ] `ENV2_CEILINGS` pass for this map in CI

## Known gaps

- The gatehouse grid is deck art and does not follow the lever, in
  either renderer; the open gate is the portcullis's own legacy drawing.
- The roof top is a dressed-slab platform, not slate. It is standable
  and lit; it does not read as a roof from `wide` without its stairs.
  A shingle deal for `roof-slate` is a later card.
- The brazier and the lanterns light the env2 slabs faintly. Lighting
  is the map's and env2's, unchanged here.
- The wells read as dark hatches with steps, env2's pit art after
  #5137; env2-native pit art is out of scope.
- The legacy decor on the meadow, bones, urns and gratings, is mixed
  art beside env2's props, as on every wilds map.
