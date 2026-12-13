# Map Rendering 2.0: tutorial-canyon's lava streams on env2, the study (#5211)

Found in the #5204 verdict ([verdict.md](verdict.md), Known gaps):
`tutorial-canyon`'s three `look: "lava"` pavings (`lower-stream`,
`south-stream` on layer 0, `upper-stream` on layer 1) are the only lava
paving in the game, and env2 draws them with the volcanic biome's paving
row, `lava-crust`: dark plates with a dull red seam. Legacy painted them
with the molten zone's painter, unlit. The pits still read as pits; the
burn is gone. This is the asset-designer's study before the developer's
`lavaStream` component, and after it the verdict on the same frames.

## The shots

All by `scripts/assets/map-shot.mjs tutorial-canyon <dir> --compare --at
<x,y> --zoom <close|wide>`, legacy left and env2 right,
`VIBEWARS_BENCH_REFERENCE=1`, no splash, webp at quality 80.

| shot                   | --at      | zoom  | what it frames                                                                                  |
| ---------------------- | --------- | ----- | ----------------------------------------------------------------------------------------------- |
| `lower-gorge`          | 1200,3020 | close | `lower-stream` in its gorge, west of the first landing                                          |
| `lower-gorge-wide`     | 1200,3020 | wide  | the same, at the widest camera                                                                  |
| `upper-gorge`          | 4400,1525 | close | `upper-stream` on layer 1, under the north hall                                                 |
| `upper-gorge-wide`     | 4400,1525 | wide  | the same, at the widest camera                                                                  |
| `south-gorge`          | 4400,3977 | close | `south-stream`, the thin southern cut                                                           |
| `molten-beside-stream` | 6380,2900 | close | the `bad-ground-molten` zone with the east end of `lower-stream` beside it: the loudness ladder |

Before shots are `before-*`, after shots `after-*`.

## Before: what env2 loses

Legacy, left in every frame, paints the three streams with the molten
zone's painter but no zone light: a `#2a1410` body with `#7a2a10`
mottling and `#ffb03d` cracks, seen unlit. At the close camera it is a
ribbon of dim orange veins in dark crust
(`before-lower-gorge-compare-close`, `before-upper-gorge-compare-close`,
`before-south-gorge-compare-close`); at the wide camera it is the one
warm line on the floor, and the gorge reads as a burn from across the
map (`before-lower-gorge-wide-compare-wide`,
`before-upper-gorge-wide-compare-wide`).

env2, right, draws `lava-crust`: dark plates in the volcanic ground
tone with a `#4e2a1c` seam. The plates are a good crust, and they are
the right thing for the stream's banks, but as the whole stream they
read as a paved road at the bottom of the pit. At the close camera the
seams are the only warmth; at the wide camera the stream vanishes into
the boulder field, and nothing says the pit burns.

The mean colour of the same bands, from the full-size frames:

| band                                           | legacy    | env2      |
| ---------------------------------------------- | --------- | --------- |
| `lower-stream`, 800 x 50 px across the stream  | `#321409` | `#130e0d` |
| `bad-ground-molten`, 70 x 300 px down the zone | `#935424` | `#905222` |
| boulder rock above the stream, 800 x 60 px     | `#0a0707` | `#0a0807` |

Legacy's stream averages a third of the zone's channels and five times
the rock's red; env2's stream is within a few steps of the rock. The
molten zone is the same on both sides because env2 still leaves zones
to the zone painter: `before-molten-beside-stream-compare-close` has
it at right with the east end of `lower-stream` at bottom left, the
ladder the fix has to keep: rock, then stream, then zone.

## Direction for the `lavaStream` component

Written down from the Telegram answer to the developer, so it does not
drift.

- **Heart tone** in the `molten-lava.base` class, `#c8401a` to
  `#d9481c`, not `molten-lava`'s `#ff5a1f` body. The sheet is lava seen
  cooling, a step below the zone.
- **Crust net** over it: cells in `lava-crust.base` and `#2e2522`,
  shadowed `#5a1c0a`, so the orange shows as a net of seams and
  scattered open cells, not a flat fill. The cells are what keep it
  reading as lava, not as orange paint.
- **Cracks** top out at about `#f06a28`. `#ffb03d` and `#ffd23d` stay
  the zone's: the stream's brightest pixel must be darker than the
  zone's mid.
- **Rim** of `lava-crust`, about one cell wide, where the stream meets
  the rock: the current paving stays as the banks.
- **Self-lit**, in the layer's glow plane like a glow pool (#5149), so
  it holds in the dark gorge; no light cast, no animation.
- **Target read**: at the wide camera the stream is a dim red-orange
  ribbon and the zone a bright orange blob; the band mean should land
  near legacy's `#321409`, between the rock and the zone, never nearer
  the zone.

## After: the verdict

Pending the developer's branch: the same six frames, `after-*`, with
the ladder measured again.
