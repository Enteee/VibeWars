# Arcane: Domination Magic strikes and shatters: signature study

Mesmer slice 1 of the signature skill visuals ([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)) and the first **Arcane**
family board: the Domination Magic strikes that deal direct damage, burn
Energy or interrupt with damage, and the four shatters that turn a removed
enchantment or hex into damage. Row 0 is the family language. Each skill
then has a row of four beats: cast, the instant (no Mesmer spell travels),
impact, and the end beat. Row 14 puts the kit on the three palest shipped
floors without and with the plum edge, because lilac glass on pale stone is
this family's risk. Row 15 puts it on the two darkest floors, with an
overlap and a 4v4 at game zoom. Row 16 puts the #3191 hex halo, the Dark
family's smoke, Water's ice shards and Air's fork beside the Arcane shapes
to prove they read apart. The board shares `skill-signature-study-lib.mjs`
with the other family boards; the Arcane shapes are in
`arcane-study-vocab.mjs` so the later Arcane boards (Domination interrupts
and hexes, Illusion, Inspiration, Fast Casting) draw the same glass.

![Arcane domination study](5273-arcane-domination-study.png)

`node scripts/assets/5273-arcane-domination-study.mjs` regenerates the
board. 1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), caster left in
the friend blue ring, target right in the foe red ring, adjacent foes 40
units off. Every shape is a flat fill, a polyline or a stepped-alpha disc,
which is all `SignaturePainter` has.

## Family language

Arcane is **the mind under attack**. Everything happens at the target's
head, at head height, in the instant: a Mesmer spell has no projectile and
no travel, so the beat that is travel elsewhere is a straight thread from
the caster's hand to the target's head, and the impact is a pane of glass
that forms round the head and shatters. Nothing is drawn on the ground but
the dust a shatter leaves for a moment. That is the family's place in the
set: Holy strikes down from above onto the feet, Earth and Fire come up
from the ground, Arcane floats at the head.

| Role   | Hex       | Where                                                             |
| ------ | --------- | ----------------------------------------------------------------- |
| glass  | `#f7ecff` | the highlight bar on every pane, the sparkle, the core of a spark |
| pane   | `#d9a9ff` | the see-through lilac fill of a pane, a shard, an echo ring       |
| violet | `#b35fe0` | a pane's inner frame, the glyph ring's line, the thread's squares |
| pink   | `#ff8fd4` | the prism frame of a pane, a shard's glint, a spark: strokes only |
| plum   | `#4e2466` | the dark outline on every pane, shard, ring, thread and mote      |
| mote   | `#e6c8ff` | an Energy mote                                                    |
| dust   | `#b9a4cc` | the settled shard dust at the feet                                |
| weary  | `#a99ab8` | Signet of Weariness' sagging drops and a spent signet seal        |

The pink is forty degrees from the foe red, so it is never a fill: a frame,
a glint on one side of a shard, a four-point spark. Nothing is blue. The
plum edge is what carries the family on pale floors (row 14): without it the
lilac sinks into snow and only the pink survives.

## The pane

A sheet of glass round a head point: a parallelogram leaning a touch, with
one translucent lilac fill and three frames round it, plum outside, then
pink, then violet, and a white highlight bar along the upper left. Glass is
see-through, so the body shows through it. The standard pane is 20 units
wide; Power Spike's is 24, a signet's 18, Spiritual Pain's foe gets 16. The
beat parameter forms it from a sliver, and past 1 cracks it: thin white
hairlines over plum run from the centre to the edge, more as it goes.

## The rest of the kit

- **The glyph ring** floats round the head: a flat ellipse, violet over
  plum, with five small diamond glyphs on it. It is the mark of a mind being
  targeted and forms during the cast. It is whole and round the head; the
  #3191 hex halo is a broken hexagon above it (row 16).
- **The hand ring** is the cast: a small upright glyph ring standing at the
  caster's hand toward the target, with two motes above it.
- **The seal** is a signet's cast: a square glass seal at the caster's
  chest, plum-edged, with a diamond glyph, and no ring at the hand, because
  a signet costs no Energy. The thread runs from the seal. A seal that
  disables the caster's own skills (Unnatural Signet) stays, grey.
- **The thread** is the instant: a dead straight double hairline from hand
  or seal to the target's head, glass over plum, with three tiny violet
  squares along it. Straight on purpose: Air's fork is jagged (row 16).
- **The shatter**: a flash (a stepped glass-white disc in a thin pink ring)
  and eight to fourteen shards, thin lilac triangles pointed outward with a
  plum edge, a pink glint on one side, and a sparkle on every third. They
  fly out at the impact and fall by the end beat. The standard shatter is
  20 units; Power Spike's 26.
- **Motes** are Energy: glass squares that leave the head in a column, one
  per point lost (Energy Burn draws ten). **The burn** is every mote become a
  pink four-point spark in the same column. Motes rising mean Energy lost;
  motes falling into the head (Aneurysm) mean Energy gained, and the board
  keeps that reading everywhere.
- **The echo** is how damage spreads: two or three ghosts of the struck
  body, lilac open rings with a faint head, stepping toward each neighbour
  and fading. Energy Surge, Cry of Frustration's neighbours, Unnatural
  Signet when the foe is hexed, and the shatters' adjacent damage all use it.
- **The snap** is the interrupt mark: two pink hairlines crossed over the
  foe's cast glow at their hand, and the glow gone grey. Power Spike, Signet
  of Disruption and Cry of Frustration draw it; nothing else does.
- **The shout** (Cry of Frustration) is a ring of small panes leaving the
  target's head at head height, a pink rim on it, passing every foe in the
  area.
- **Sag** (Signet of Weariness) is motes that never burn: grey-lilac drops
  sliding down round each head. No shards, no dust, no pink: the one strike
  on the board that does no damage looks like it.
- **Dust** is the end beat: a faint lilac ellipse of specks at the feet
  where a shatter fell. It is the only thing Arcane ever puts on the ground,
  and it lasts a beat.

## The thirteen

| Skill id                          | The beats                                                                                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `mesmer.power-spike`              | foe mid-cast; thread; a 24 u pane; the snap and a 26 u shatter with a pink spike; the snap lingers grey half a beat                                          |
| `mesmer.energy-burn`              | glyph ring; ten motes leave the head; all burn at once into a column of sparks and a small pane cracks; the top sparks fade, a few shards drop               |
| `mesmer.energy-surge` (elite)     | #5274 sigil under the caster; glyph rings on the nearby foes too, fainter; the burn column and the echo to each nearby foe, who sprout half a column each    |
| `mesmer.cry-of-frustration`       | two foes casting; the shout ring leaves the target's head; it passes every foe, every casting hand gets the snap, the target shatters big, the rest small    |
| `mesmer.spiritual-pain`           | two spirits in the area; a small pane at the foe, glyph rings snap onto the spirits; a small shatter at the foe and a big one at each spirit; dust under all |
| `mesmer.unnatural-signet`         | seal, foe hexed; thread from the seal; the shatter and, because hexed, the echo to both adjacent foes; the seal stays grey on the caster                     |
| `mesmer.signet-of-disruption`     | seal, foe mid-cast; thread from the seal, an 18 u pane; the snap and the shatter, smaller than Power Spike's; the seal fades, it disables nothing            |
| `mesmer.signet-of-weariness`      | seal; motes leave three heads at once; nothing burns, drops sag round each head; the drops slide down and go                                                 |
| `mesmer.shatter-enchantment`      | foe wears a brass ring at the feet; the thread runs to the ring, which lifts and cracks; the ring bursts up round the body; a wide dust ring where it was    |
| `mesmer.shatter-hex`              | ally wears a hex halo, no glyph ring; the thread runs to the halo, which cracks; it bursts outward and the echo carries it to the foes near the ally         |
| `mesmer.shatter-delusions`        | foe wears a hex halo under the glyph ring; the halo cracks; it bursts above the head with a pink spike, the echo reaches the adjacent foe                    |
| `mesmer.hex-eater-vortex` (elite) | sigil; the ally's halo cracks and spins up into a vortex of small panes; it opens wide over every foe in the area, who shatter and whose brass rings crack   |
| `mesmer.aneurysm`                 | a column of motes falls into the head; the head cannot hold it, a pane cracks hard and sparks burst down the body; the adjacent foe's motes rise             |

The thing removed is the thing that shatters: Shatter Enchantment's shards
come up from the feet where the brass ring was, Shatter Hex's and Shatter
Delusions' come down from above the head where the halo was. The two are
told apart by where the glass comes from.

Energy Burn, Energy Surge, Signet of Weariness and Aneurysm share the mote
column, and differ in what becomes of it: it burns, it burns and echoes, it
sags, it falls in and bursts. Power Spike, Signet of Disruption and Cry of
Frustration share the snap, and differ in the cast (hand ring, seal) and in
how far the shatter reaches.

## Apart from the rest

Row 16: the #3191 hex halo is a broken hexagon, `#a77bff`, above the head;
the glyph ring is whole, plum-edged and round the head, and a hexed foe can
wear both (rows 6 and 11). Dark is soft, dim smoke curling down a body;
Arcane is hard-edged glass bursting from the head with pink glints. Water's
shards are white-teal slivers falling from above; Arcane's are lilac
triangles flying out of the head with plum edges. Air's fork is jagged and
hits the body; the thread is straight and ends at a ring.

Nothing Arcane is ever on the ground, so the #5274 elite sigil under an
elite caster (rows 3 and 12) never meets it.

## Pale floors

Row 14: on snow without the plum edge the pane and shards sink into the
grey and only the pink and the sparks survive. With the edge every pane,
shard and ring has its dark line and reads on snow, on wet sand and on the
heavenly cream, the palest shipped floor.

## Dark floors

Row 15: lilac on Training Ground's olive and the Hall's warm grey is the
easy case; the pink reads as hot. The overlap panel stacks a shatter inside
a glyph ring under a hex halo beside an Energy Burn on a foe with a brass
ring, and head height keeps the glass off both rings. The 4v4 at game zoom
lands a Power Spike and an Energy Burn at once: two heads sprout glass, and
no body ring, health bar or feet is covered for longer than the burst.

## Reduced motion

Everything holds still at its impact frame: the pane whole with its cracks,
the shards hanging where they burst, the motes and sparks in their column,
the glyph ring not turning, the echo's ghosts in place. The snap stays pink
until the cast glow would have ended. Nothing shakes in this family at all.

## Out of scope

The Domination interrupts and disables that do no damage (Power Leak, Power
Block, Power Lock, Complicate, Blackout, the thieveries), the Domination
hexes (Backfire, Empathy, Diversion, the Wastrel's, Panic, Mind Wrack and
the rest), Chaos Storm, and the Illusion, Inspiration and Fast Casting lines
are later slices; each gets its own board on this vocabulary. Elite
cinematics are #5274.
