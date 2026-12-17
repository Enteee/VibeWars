# Earth Magic enchantments: signature study (#5327)

Slice 13 of the signature visuals epic (#5273), the last Earth slice:
the nine Earth Magic enchantments, all on the `onBody` hook, plus Stone
Sheath's `impact`. Armor of Earth, Obsidian Flesh, Kinetic Armor,
Magnetic Aura, Sliver Armor, Iron Mist, Stone Sheath, Stoneflesh Aura
and Stone Striker. Each is worn 5 to 30 s on a body in the middle of a
fight. The board is `5273-earth-statuses-study.png`, drawn by
`scripts/assets/5273-earth-statuses-study.mjs` on
`earth-status-vocab.mjs`, which builds the nine marks on the Earth
vocabulary (`earth-study-vocab.mjs`, #5310's stone, dust, obsidian shard
and iron filings). The renderer's `earth-statuses.ts` reuses
`earth-strikes.ts` the same way.

Four beats per skill: the cast as the material forms (first 400 ms),
the still at 5 s, a later moment (moving, renewed, a block, a hit) and
the end beat (last 600 ms), where reduced motion is also described. Then
the stack the card asks for and the four "tougher" materials side by
side, a sand-floor row, a dark-floor row, and a row of neighbours and
crowds. Bodies are r 14 u at 1.4 px per unit, the water statuses board's
scale (#5305), with the renderer's bands drawn in: the enchantment ring
at r+2.5..r+4, the health bar at r+8..r+12, the cast bar at r+15..r+19.

## Family language

Earth is blunt and weighty. An Earth enchantment is a material put on a
body: earth, glass, iron, granite, dust. It is crusted on, it stays
where it was put, and it comes off in pieces. Water's enchantments
glitter and drift; Fire's lick; Air's flicker. Earth's sit still and are
heavy. Nothing here floats above the body except Magnetic Aura's
filings, and those are iron on a loop, not motes.

**One material each.** Four of the nine mean "you are tougher", so the
material is the whole read and nothing else is allowed to tell them
apart. Armor of Earth is rough ochre earth (lumpy plates, the only
orange-brown on a body). Obsidian Flesh is black volcanic glass (the
only black body, with the family's only white). Kinetic Armor is a
force shell (the only thing that is not a material: a faint ochre tint
with grit on it, and the only pulse). Iron Mist is grey iron dust (the
only haze, low on the legs). Stoneflesh Aura is matte stone skin (a
texture on the body, no plates). Stone Sheath is smooth granite plates
(the only smooth shapes). Sliver Armor is sharp granite (the only
spikes, standing off the body). Magnetic Aura is iron filings (the only
loops). Stone Striker is dust at the hands (the only mark that is not
on the torso at all).

**Height tells them apart too.** Slivers stand out past the rim on the
shoulders. Plates sit on the shoulders and chest. Loops sit at the
waist. Haze sits on the legs and spills past the feet. Dust sits at the
hands. So a body wearing three still reads as three.

**Nothing above r+6.** Every mark stays under the brass enchantment
ring's outer limit, so the health bar at r+8 and the name above it are
never touched. Sliver Armor's longest sliver, 8 u from 0.85 r, ends at
r+6 exactly, and the board's stack at 2.4x shows the bar clear.
Magnetic Aura's loops reach 1.15 r sideways and 0.6 r down, never up.

**Red and blue are never large.** The friend and foe colours are the
body rings. Obsidian Flesh's glint is white, not blue; Magnetic Aura's
iron is `#2e3034` with a `#aab2bc` edge, not steel blue.

## The nine

**Armor of Earth** (row 1). Four rough earth plates crusted on the
shoulders (0.6 r at 0.62 and 0.88 TAU), the chest (0.42 r south) and
the nape (0.3 r north): seven-sided lumps in `#b67a34` with the dark
granite edge, a `#6e4a22` facet to the south-east, a `#dba86a` lit rim
and two grit flecks. Rough is the point, against Stone Sheath. While
`moving`, grit trickles from under every plate and a low dust puff
drags behind the feet: the slowness, read without a number. The end:
the plates shrink and crumble, their earth drops as small chunks round
the feet under a settling puff (#5310's `stoneChunks` and `dustPuff`).

**Obsidian Flesh**, elite (row 2). The whole body glazed in black glass:
a 0.92 r disc of `#15121a`, three dim `#3a2f48` facets, a glass rim,
and one sharp white edge glint, a 0.14 TAU arc at 0.8 r that slides
round once per 4 s. It is the strongest look of the nine because it
changes how foes may play (no spells on it), so it is the one black
body and the one white stroke in the family. The cast: the glaze climbs
from the feet (alpha) with glass shards standing up at the shins; the
gold edge of #5274 and camera punch belong to the elite moment, not
here. The end: the glint goes out, pale cracks run from the centre and
the glaze flakes off as glass. No dust: glass, not earth.

**Kinetic Armor** (row 3). A faint ochre force shell close on the body:
a 1.8 u `#d9b27a` stroke at 0.9 r over a 0.2 ochre fill, with seven
grit specks sitting on its surface. It sits inside the team ring, so it
reads as the body tinted, not as another ring. The quietest of the
nine. A renewal (a new `startedAt`) brightens the shell and swells a
ring off it from r+1 to r+5.5 that fades in 300 ms: that pulse is the
read of "renewed on cast", and it is the only pulse on this board. The
end: the shell fades, nothing drops.

**Magnetic Aura** (row 4). Iron filings orbiting the waist in two
crossing loops, 32 u across and 11 u tall, 3 u below the centre, tilted
±18° so they cross at the front and back. Each loop is a lit `#aab2bc`
line with a dark iron line beside it (the sheen) and five filings on
it, dark dashes with a lit edge, going round once per 3 s. It is bigger,
lower and two-looped against Magnetic Surge's one chest loop of 20 u
(#5310), shown side by side in row 13. The Overcast party copies are
the same status with the same look. The end: the loops fade and the
filings drop to the feet, landing flat in a small puff. A block spends
it the same way.

**Sliver Armor** (row 5). Nine sharp granite slivers standing out from
the shoulders and back, the north half of the rim from 0.55 to 0.95
TAU, 5 to 8 u long from 0.85 r, each a dark-edged granite needle with a facet half
and a pale tip, with two shorter ones at the sides. The ridge quivers:
a 5° lean at 6 Hz. When a foe targets the wearer a nearby foe is struck,
and that strike is #5310's stone chunks landing on it. The end: the
slivers sink back and fade.

**Iron Mist** (row 6). A low grey iron-dust haze clinging to the legs
and lower torso: two rows of heavy `#767c84` discs across the south
half of the body, the lower row spilling to 1.2 r past the feet, grainy
with dark iron specks and eight `#aab2bc` flecks catching light. It
never reaches the shoulders, so the bar and name are never near it. It
is darker and grainier than Armor of Mist's white water mist (#5305),
shown side by side in row 13. The end: the haze thins and settles as
iron specks round the feet.

**Stone Sheath** (row 7). Impact: stone shards burst out from two
centres, the caster and the target ally (as Mirror of Ice does in
slice #5299), and strike the foes near each: `dustPuff`, `stoneChunks` to 22 u
and a chip spray to 26 u at each. If the ally is not among the hits the
caster burst alone is drawn. On body: thin smooth granite plates fitted
along the forearms (the east and west rim at mid height, 9 by 3.2 u,
upright) and the shins (the south rim at 0.19 and 0.31 TAU, 7 by 3 u):
rounded bars with the dark edge, a facet strip and one pale line each.
No jitter: smooth is what tells them from Armor of Earth. They do not
move, trail or shed. The end: they slide off and drop as four chunks.

**Stoneflesh Aura** (row 8). The skin turned to matte grey-ochre stone:
a 0.9 r disc of `#7e7667` with a stipple of granite and facet specks
and five fine crack lines, a facet-coloured rim, and no highlight at
all. A texture, not plates. A foe's hit chips it (the chip spray, no
crit); the skin itself does not change for its whole life. The end: the
stone lifts off in thin flakes that fall round the feet in dust.

**Stone Striker** (row 9). Small ochre dust swirls round both hands,
the east and west rim a touch high: three arcs of dust spiralling round
each hand (once per 2 s), two low dust discs and grit drifting off.
While attacking, grit flies off toward the foe. The damage conversion
itself is not drawn. The end: the swirls loosen and the dust drifts off.

## The stack

Row 10 is the card's three on one body: Obsidian Flesh, Magnetic Aura
and Stone Striker, at 1.4 and at 2.4x. The three sit at three heights
and are three materials, so none hides another: the glint at 0.8 r on
the glaze, the loops across the waist to 1.15 r, the dust at 1.0 r by
the hands. The enchantment ring at r+3 and the bar at r+8 stay clear.
The two other panels put the "tougher" materials side by side: earth,
glass and shell; haze, skin and slivers.

## Floors

**Sand floors** (row 11, Elonian sandstone `#5e5441` and wet sand
`#878472`). Earth and granite keep their dark `#1f1c18` edge, which is
what holds plates, slivers and sheath on an ochre floor (#5310's rule).
Kinetic Armor's shell, Stoneflesh's skin and Obsidian's glaze are on the
body, not the floor, so they do not change. The dark materials, glass,
iron and grey haze, are at home on wet sand. Dust on sand is the
family's hardest read; Stone Striker's and Armor of Earth's dust carry
their ochre core and the grit.

**Dark floors** (row 12, Training Ground grass `#353926` and the hall
flagstone `#3a3834`). The `rimmed` flag puts #5289's lit rim on
everything that is dust or haze: Armor of Earth's trailing puff, Iron
Mist's discs, Stone Striker's low discs, Magnetic Aura's landing puff.
The second panel shows the same two bodies without it, for comparison.
Black glass on a dark body on a dark floor is carried by the glint and
the glass rim; the filings by their lit edges; the skin by its cracks.

## Reduced motion

One still per status for its whole life: no glint slide, no lap, no
quiver, no swirl, no trickle, no renewal pulse. The cast and the end
are fades. Row 13's third panel is the nine stills at 0.9: the material
alone names each.

## For the renderer

- The nine entries are `onBody`; Stone Sheath also `impact`. No new
  hook, no wire fields: movement from `OnBodyFrame.moving`, timing and
  renewal from `startedAt` and `endsAt`, Stone Sheath's two centres from
  `ImpactFrame.casterFeet` (the caster's feet; `.caster` is the hand) and
  the ally among `hits`.
- Marks are flat fills, polylines and stepped-alpha discs. The dust and
  haze discs take the lit rim on dark floors; the stone and earth keep
  the dark edge everywhere.
- Kinetic Armor's pulse is 300 ms from `startedAt`; a frame 2 s later
  draws the shell without it. Armor of Earth's trickle is `moving`
  only. Obsidian Flesh's glint phase, Magnetic Aura's lap and Stone
  Striker's swirl come from time since `startedAt`.
- Nothing is drawn on a dead body. Nothing above r+6.

## Out of scope

Energy Storage skills, the Weakness look Stone Sheath applies, other
professions' armour enchantments, mechanics and sound.
