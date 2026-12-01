# Canyon hall study (#4583, for #4579)

Images: `4579-canyon-hall-plan.png` (800×437, 14 KB, the layout in map units) and
`4579-canyon-hall-details.png` (800×580, 39 KB, pool, statue door, hall, draw order). Regenerate
with `node scripts/assets/4583-canyon-hall-study.mjs docs/art` (inkscape and imagemagick). They
are a guide, not coordinates. Coordinates below are canyon map units (tile 32 u). Where this
conflicts with `4517-canyon-chamber-study.md`, this wins: the chamber alcove (§3 and §4 there) is
replaced by the hall; §1, §2 (bridge, target), §5 (divine favor) stand.

## 1. Water patch

- A shallow pool (`waterSchema` shallow), an ellipse **140 × 110** centred **(2560, 2060)** in the
  mid row west of the bridge (`BRIDGE.beyond`, wall x3180). The tutor stands at about (3040, 2120)
  after crossing: **480 u** away, so the player must guide them.
- Ground layer (1), plain walking depth, no hazard. Look: clear teal (`#4ea6b8`, pale rim
  `#bfe9f0`, slow dashed ripple) on dusty grey ground, with 3 reed tufts. The volcanic ground has
  no other teal, so it reads as water at a glance. Light: none.

## 2. Statue door

- **Door:** gate look `shrine-door` (pale stone, gold inlay: not the drawbridge's oak), wall
  rect **(2800, 2388) 80 × 24**, in the mid row's south wall. Shut: slab with the gold cross-in-ring;
  open: slab sinks 0.5 s, dark doorway to the hall.
- **Statues:** two, at **(2740, 2340)** and **(2960, 2340)**, **220 u apart** (door between), each a
  40×40 u plinth with a stone figure 1.6 H tall: A with a shield, B with a spear. Stone `#9a958c`,
  right face darker, lit top. No team colours or gold: gold belongs to the door.
- **Feedback for the 2 s window:** a hit lights that statue's rune above the door (gold dot, dark
  grey when off) and a gold ground ring under the statue, both fading over `withinSeconds`; stone
  chips fly on each hit. Both lit at once opens the door. Statues never crack, never fall.
- **Cost:** ~6 KB atlas (2 figures, plinth), 0 lights. Reduced motion: lights switch, no chips.

## 3. The holy hall

- **Floor 700 × 400** at **x 2200..2900, y 2412..2812** (south of the mid row, entered through the
  door at its north-east). The **south wall is 98 u thick** to the lower-gorge pit (y 2910): do not
  grow the hall south. Long axis east-west: relic and ghost near the door
  (**relic (2810, 2520)**, **ghost (2770, 2560)**), **shrine (2300, 2650)** at the far end, 600 u away.
- Warm sandstone floor `#6a5a44`, canyon rock walls, two pale-gold roof shafts (`#fff1cc` at 0.16),
  soft gold pool on the floor. **Dressing:** six pillars (stone `#6b675f`, 24 u square, wall pass) in
  two rows at x 2380/2540/2700, y 2490 and 2740, leaving a **160 u aisle**; eight `fallen-body`
  decors scattered in the aisle and between pillars (non-signal tones, as 4517 §3).
- **Light budget:** two lights: hall `#ffcc4d` 0.6, r320 at (2550, 2610), no flicker; shrine glow
  `#ffcc4d` r200 at (2260, 2640). The old chamber light goes. The tunnel, junction, exit and
  lava lights are freed (the build card counts them; the map stays under `MAX_MAP_LIGHTS` 24).
- **Layers:** everything on layer 1, **no new layer** (map has 3; tunnel layer 0 goes away).
- **Ghost:** the in-game `ghostly-hero` stacked figure, as in Hall of Heroes.

## 4. Hidden lever and teleporter

- **Lever:** at **(2300, 2790)**, behind the shrine's pedestal against the south wall, the existing
  lever look. Hidden (`hidden: true`) until revealed; the rise-from-floor is 0.4 s (static with
  reduced motion).
- **Teleporter:** at the far end's north corner, **56 × 56 at (2232, 2452)**, in view from the
  entrance down the aisle. **Dormant:** a dark stone ring with a black bowl, no glow, no swirl.
  **Active:** the existing teleport look (blue `#6fa0ff` swirl, bright core), pair colour per #4393.
  Destination: the front fight at **(1640, 700)**, as the old portal.
- **Cost:** 0 atlas beyond the existing teleport sheet, 0 new lights.

## 5. What is removed, and the edge

- **Deleted:** the tunnel (`tunnel`, walls (2080,380), pits `tunnel-west-mouth`/`-east-mouth`,
  `tunnel-*-steps`, `tunnel-lava`, `site-11`); the junction (`track-north-arm`, `track-south-arm`,
  `site-12`, `site-13*`, `bad-ground-*` there, the island wall polygon, `site-13b` and its wall);
  the east leg (`site-14`, `exit`, outline x > 3300, the lights there). The old chamber alcove and
  back door (`chamber-*`, `back-door*`, `fallen-*`) are replaced by §2 to §4.
- **Closing the north row:** the fight is still in the north row's west end. The outline steps in at
  **x 3300** with a ragged basalt rim (the same roughened edge as the canyon's other cut-offs) and a
  rockfall (two boulders, `clearing-rockfall`'s look) at the end of the passage, so it reads as a dead
  end of the canyon, not a cut. The first-person view never sees past it: the row is 600 wide and
  the camera half view is 550.

## 6. High ground (#4591)

Image: `4579-canyon-high-ground.png` (800×660, 17 KB): plan and a section from the south.

- **Deck:** the `ledge` widens to **x 3290..3910, y 1800..2400**, wall to wall in the 600 u corridor,
  layer 2. Top: lit pale stone `#a8977c`, the lightest large thing in the frame, with a lighter lip;
  its south face is a dark retaining wall `#3a2f26`. The deck's west edge meets the bridge's wall
  (x 3180), where the target is shot over.
- **Ramp:** at the east (approach) end, north half: **x 3910..4050, y 1800..2080**, rising westward
  onto the deck. Brighter stone `#c4b190` with a pale-gold edge line and 4 tread lines, so it reads
  as walkable up.
- **Low entry:** beside the ramp, the south half **y 2140..2400** stays open on layer 1 and runs
  west _under_ the deck: an arch in the retaining wall, 260 u wide, dark inside, with a pale-gold
  lintel mark so it reads as a way in. Under the deck the passage ends at the bridge gate (x 3180);
  once the bridge lowers it joins the west side. The north half under the deck is solid.
- **Tutor** waits under the deck's middle at **(3600, 2270)**, never on the ramp or in the entry.
- **Up versus under:** the deck is the lightest big shape, the arch the darkest, and the ramp the
  bright slope between them. **Light:** none new (the arch is dark by shadow, not a light).
- **Cost:** ~4 KB atlas (deck top, ramp, arch), 0 lights, no new layer (layers stay 1 and 2).

## Totals

~6 KB new atlas (statues), 2 lights replace several, 0 layers added. No schema change beyond what
issue 4581 already adds (statue, hidden switch, `fallen-body` exists).
