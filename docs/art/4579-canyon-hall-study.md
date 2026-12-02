# Canyon hall study (#4583, for #4579)

Three images: `4579-canyon-hall-plan.png` (800×366, ~14 KB, the layout in map units) and
`4579-canyon-hall-details.png` (800×580, 39 KB, pool, statue door, hall, draw order) and `4579-canyon-high-ground.png` (800×660, §6). Regenerate
with `node scripts/assets/4583-canyon-hall-study.mjs docs/art` (inkscape and imagemagick). They
are a guide, not coordinates. Coordinates below are canyon map units (tile 32 u). Where this
conflicts with `4517-canyon-chamber-study.md`, this wins: the chamber alcove (§3 and §4 there) is
replaced by the hall; §1, §2 (bridge, target), §5 (divine favor) stand.

## 1. Water patch

- A shallow pool (`waterSchema` shallow), an ellipse **140 × 110** centred **(2700, 2060)** in the
  mid row between the bridge (wall x3180) and the statue door (x2400). The tutor stands at about
  (3040, 2120) after crossing: **340 u** away, so the player must guide them.
- Ground layer (1), plain walking depth, no hazard. Look: clear teal (`#4ea6b8`, pale rim
  `#bfe9f0`, slow dashed ripple) on dusty grey ground, with 3 reed tufts. The volcanic ground has
  no other teal, so it reads as water at a glance. Light: none.

## 2. Statue door

- **Door:** gate look `shrine-door` (pale stone, gold inlay: not the drawbridge's oak), wall rect
  **(2400, 1940) 24 × 120**, centred on the hall's axis (y 2000), in a **cross-wall at x 2400** that
  closes the corridor (rock above and below the door, y1800..1940 and 2060..2400). Shut: slab with the gold cross-in-ring; open: slab
  sinks 0.5 s, dark doorway into the hall, 120 u wide.
- **Statues:** two, east of the cross-wall at **(2480, 1860)** and **(2480, 2140)**, **280 u apart**,
  each a 40×40 u plinth with a stone figure 1.6 H tall: A with a shield, B with a spear. Stone
  `#9a958c`, right face darker, lit top. No team colours or gold: gold belongs to the door.
- **Feedback for the 2 s window:** a hit lights that statue's rune above the door (gold dot, dark
  grey when off) and a gold ground ring under the statue, both fading over `withinSeconds`; stone
  chips fly on each hit. Both lit at once opens the door. Statues never crack, never fall.
- **Cost:** ~6 KB atlas (2 figures, plinth), 0 lights. Reduced motion: lights switch, no chips.

## 3. The holy hall (operator: west of the door, huge)

- **Floor 1500 × 800** at **x 900..2400, y 1600..2400**, straight on along the corridor's axis
  behind the door: the mid row's west end plus the deleted north column's ground (y 1600..1800).
  Over 4× the first idea and 8× the old alcove. Long axis east-west: relic and ghost at
  the door end (**relic (2260, 1990)**, **ghost (2220, 2040)**), **shrine (1100, 2000)** at the far end,
  **1200 u** away. The outline grows 200 north at x 900..2400: roughened basalt rim, as the other edges.
- Warm sandstone floor `#6a5a44`, canyon rock walls, pale-gold roof shafts (`#fff1cc` at 0.16) over
  the aisle, soft gold floor pools. **Dressing:** eight pillars (stone `#6b675f`, 24 u square, wall
  pass) in two rows at x 1300/1600/1900/2200, y 1760 and 2240, leaving a **456 u clear aisle**; twelve
  `fallen-body` decors scattered in the aisle (non-signal tones, as 4517 §3); two braziers by the
  door.
- **Light budget:** four lights: three hall lights `#ffcc4d` 0.6, r400, no flicker, at (1400, 2000),
  (1850, 2000), (2250, 2000); a shrine glow `#ffcc4d` r200 at (1100, 2000). The map has no tunnel,
  junction, exit or lava lights, only stream glows. These go: `chamber-light`, `north-stream-glow-1..3`,
  `upper-stream-glow-1` and `-3` (deleted ground), 6 of the 16 (`upper-stream-glow-4` lights the kept east end and stays).
  10 stay, 4 are added: **14**, under `MAX_MAP_LIGHTS` 24.
- **Layers:** everything on layer 1, **no new layer**.
- **Ghost:** the in-game `ghostly-hero` stacked figure, as in Hall of Heroes.

## 4. Hidden lever and teleporter

- **Lever:** at **(1010, 1640)**, against the north wall near the shrine end, the
  existing lever look. Hidden (`hidden: true`) until revealed; rise-from-floor 0.4 s (static with
  reduced motion).
- **Teleporter:** at the far end's south-west corner, **56 × 56 at (932, 2292)**, in view from the
  entrance down the aisle. **Dormant:** a dark stone ring with a black bowl, no glow, no swirl.
  **Active:** the existing teleport look (blue `#6fa0ff` swirl, bright core), pair colour per #4393.
  Destination is the front fight; the session swaps worlds as soon as the player is through.
- **Cost:** 0 atlas beyond the existing teleport sheet, 0 new lights.

## 5. What is removed, and the edge

- **Deleted:** everything north of the mid row: the north column (x 900..1500, y 400..1800), the north
  row, the tunnel (`tunnel`, walls, `tunnel-*-mouth` pits, `tunnel-*-steps`, `tunnel-lava`,
  `site-11`), the junction and its arms (`site-12`, `site-13*`, islands, `bad-ground-*`), the east
  leg (`site-14`, `exit`, the north row's east end of the outline, x > 3300 and north of the corridor; the ledge and the bridge approach stay) and the lights there. **Team 1's spawn (7600, 700) is in that deleted row:** it moves to the east end of the kept corridor beyond the ledge, or the card drops it if the tutorial needs only team 0 (the build card decides with #4581). The old chamber alcove
  and back door (`chamber-*`, `back-door*`, `fallen-*`) are replaced by §2 to §4.
- **Closing the corridor:** the hall's north side (y 1600) and the corridor's old north exit closes with the
  roughened basalt rim as the canyon's other edges. East of the bridge the corridor and the
  ledge stay as they are. The camera view is 1100 u tall (`camera-rig.test.ts`) and the hall is 800, so
  both rims (y 1600 and 2400) and about 150 u of rock beyond each are on screen together. The new
  north edge at x 900..1500 (the old column mouth) is therefore dressed, not just closed: the same
  roughened basalt rim, with 150 u of rock face behind it in the canyon's wall tone, so it reads as
  the canyon's wall and not as a cut-off.

## 6. High ground (#4591)

Image: `4579-canyon-high-ground.png` (800×660, 17 KB): plan and a section from the south.

- **Deck:** the `ledge` widens to **x 3290..3910, y 1800..2400**, wall to wall in the 600 u corridor,
  layer 2. Top: lit pale stone `#a8977c`, the lightest large thing in the frame, with a lighter lip;
  its south face is a dark retaining wall `#3a2f26`. The deck's west edge meets the bridge's wall
  (x 3180), where the target is shot over.
- **Ramp:** at the east (approach) end, north half: **x 3910..4050, y 1800..2040**, rising westward
  onto the deck. Brighter stone `#c4b190` with a pale-gold edge line and 4 tread lines, so it reads
  as walkable up.
- **Low entry:** beside the ramp, the south half **y 2040..2400** (360 u, so the canyon's 340 u
  pinch rule holds) stays open on layer 1 and runs
  west _under_ the deck: an arch in the retaining wall, 260 u wide, dark inside, with a pale-gold
  lintel mark so it reads as a way in. Under the deck the passage ends at the bridge gate (x 3180);
  once the bridge lowers it joins the west side. Nothing under the deck is solid: a solid north
  half would pinch the way below 340 u.
- **Tutor** waits under the deck's middle at **(3600, 2270)**, never on the ramp or in the entry.
- **Up versus under:** the deck is the lightest big shape, the arch the darkest, and the ramp the
  bright slope between them. **Light:** none new (the arch is dark by shadow, not a light).
- **Cost:** ~4 KB atlas (deck top, ramp, arch), 0 lights, no new layer (layers stay 1 and 2).

## Totals

~6 KB new atlas (statues), 4 lights replace 6 (16 become 14), 0 layers added. No schema change beyond what
issue 4581 already adds (statue, hidden switch, `fallen-body` exists).
