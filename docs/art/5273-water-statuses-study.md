# Water Magic hexes and enchantments: onBody study (#5305)

Slice 9 of the signature skill visuals (#5273, ADR-0070): the ten
Elementalist Water Magic statuses on the `onBody` hook from #5283, one
row per skill, four beats per row. It uses the Water vocabulary of the
strikes and areas boards
([5273-water-strikes-study.md](5273-water-strikes-study.md),
[5273-water-areas-study.md](5273-water-areas-study.md)) through
`scripts/assets/water-study-vocab.mjs`, and the bands and the feet
ellipse of the Fire and Air statuses boards
([5273-fire-statuses-study.md](5273-fire-statuses-study.md),
[5273-air-statuses-study.md](5273-air-statuses-study.md)), so a body
carrying statuses of three families still reads.

![Water statuses study](5273-water-statuses-study.png)

`node scripts/assets/5273-water-statuses-study.mjs` regenerates the
board. Rows 1 to 10 are at 1.4 px per unit, near the 1080p game zoom, on
bodies of ACTOR_RADIUS 14 that also wear what the renderer already
draws: the brass enchantment ring, the violet hex halo, the health bar
and the cast bar. The four beats are: it is applied (the `impact` or
the cast), on the body early (the reduced-motion still), on the body
late or moving, and the end. Row 11 puts all twelve Water slows side by
side. Row 12 is the engineering row: the bands at 3x, a hexed foe and
an enchanted caster each carrying three signature statuses, and a 4v4
at game zoom on the hall's flagstone. Row 13 puts the slice on the two
palest shipped floors, row 14 its mist and wet marks on the two darkest,
dark-only and then rimmed.

The marks are built through `kit(waterVocab(scale))`, every size in
units, so the 3x and 2.4x stacks draw the same shapes as the 1.4 rows.
Three #5299 slow reads (Deep Freeze's rounded rime, Frozen Burst's
needles, Mirror of Ice's panes) and the ice pane moved from the areas
script into the vocabulary for this board; the areas board is unchanged.

## Family language

The palette is the strikes board's: core `#ffffff`, ice `#eef7f8`, pale
`#c4e3e6`, teal shadow `#3f8a94`, deep `#1e4a53`, mist `#dbe6e8` with
its rim `#9fd6d8`, wet `#17282c`. The one saturated blue, `#5a8dff`, is
a glint stroke under one unit wide and nothing else: blue marks friends
(`FRIEND_COLOUR`), so no Water status has a blue area. The glint is the
renderer's `SATURATED_BLUE` from #5296, under the same colour guard.

As on the Fire and Air boards, a status look is small and lasts: one
shape a player learns, held in a band that nothing else uses, so three
of them on one body still read (row 12, panels 2 and 3). The apply and
end moments play through `impact` and may be as large as a strike. The
brass ring and the violet halo are the renderer's and are never redrawn.
Nothing is drawn over the head above the eyes band, and nothing covers
the bars.

## The bands

The bands are the Fire board's (body-rings.ts, cast-badge.ts): stance
band r+0.5..r+2, brass ring r+2.5..r+4, the bodies' outer limit r+6,
health bar r+8..r+12, hex halo floor r+13, cast bar r+15..r+19. The ten
marks take six places (row 12, panel 1):

- **The feet ellipse** (`feetAt`: rx 1.15 r, ry 0.9 r, centred 0.4 r
  south of the body): the four slows, drawn after the body like every
  Water slow since #5296, over the `deep` 3.2 and `teal` 1.6 underline
  that keeps white ice visible on pale stone. Teinai's cage goes all the
  way round, so its back bars and back hoop are `paintUnder`.
- **The eyes band, over the body** (`paintOver`): y -0.61..-0.29 r,
  x ±0.78 r. Blurred Vision's veil. New to this slice; it is kept for
  marks that sit on the face. It is inside the disc and does not touch
  the shoulder slots (x 0.7..1.45 r) or the north rim where Mind
  Freeze's rime lives.
- **The shoulders and the chest, over the body**: Armor of Frost's three
  plates at 0.6 r (angles 0.62 and 0.88 TAU) and 0.42 r south.
- **The body skin at 0.84 r and the south half**: Frigid Armor's rim and
  frost wash; Mist Form's mist, clipped to r. Both are over the body and
  stay inside the team ring.
- **The shell, 0.86 r to r+0.5**: Armor of Mist's puffs straddle the
  body's edge inside the team ring; its wisps leave past the rings only
  while moving, and they are thin.
- **The waist orbit, r+1 u, ry 0.42**: Swirling Aura's drops, the back
  half `paintUnder` and the front half `paintOver`. It stays inside the
  brass ring at r+2.5.

## The ten

Units are game units.

1. **Ice Prison** (hex, 66 % slower). A solid block of ice round both
   feet up to the shins, 9 u tall: an ice front face along the south
   half of the feet ellipse, a pale top, the east third in teal shadow,
   a deep outline, one smooth seam and a glint along the top-west edge.
   No cracks. Beside Shatterstone it is low, wide and smooth across both
   feet, where the stone is tall, one-sided and cracking (row 1, panel
   3). Apply: the block grows from the feet over 300 ms with mist and
   glitter. End: six flat slabs fly with mist and glitter, a wet mark
   stays one second.
2. **Teinai's Prison** (hex, 66 % slower; degeneration with Cracked
   Armor). A cage: twelve thin ice bars, 10 u tall, all round the feet
   ellipse, each an ice face with a teal side, joined by a pale hoop at
   their tops over the deep and teal hoop on the ground. Beside Frozen
   Burst's needles the cage is evenly spaced, hooped and goes all round;
   the needles crowd the south rim only. The degeneration is not read
   from the frame: one look. Apply: the bars shoot up over 300 ms. End:
   they drop into glitter and two flakes.
3. **Winter's Embrace** (hex, 66 % slower; damage while moving). Three
   frost tendrils wound along the south rim band, teal 3 u under ice 1.5
   u, climbing 6 u, with small thorn crystals. Still, they are calm.
   While `moving`, six ice flecks chip off the trailing side with glitter
   on each step: a moving frame paints more chip fills than a still one.
   End: they crumble into glitter and a few falling flecks.
4. **Icy Shackles** (elite hex, 66 % slower, 90 % while enchanted). Two
   ice manacles south-east and south-west on the feet ellipse (4.8 by
   2.6 u, deep outline under ice, a pale fill, a glint), joined by a
   chain of six ice links sagging 3 u. While `moving` the chain swings
   3.5 u behind the body. The 90 % case is not read: one look. Apply: the
   manacles snap shut with a white flash and glitter on each. End: the
   chain snaps and its links scatter under the body.
5. **Blurred Vision** (hex, target and adjacent foes miss 50 %). A thin
   wavering mist veil across the eyes: 1.5 r wide, 0.3 r tall, a mist
   fill at 0.55 with pale wavy edges, a teal hairline below, three small
   refraction glints that move with the wave's phase. Each hexed foe
   wears its own. It is not the Blind condition look, which stays out of
   scope. Apply: the hand's mist blows across the face and settles. End:
   it thins to 0.35 and blows off east as two wisps.
6. **Armor of Mist** (self enchantment, armour and 33 % faster). A soft
   shell of eleven mist puffs straddling the body's edge, at 0.4: faint
   while still, with two small curls. While `moving`, five wisps 9 to 16
   u stream back off the trailing half: the speed read. It is never a
   cloud. Cast: mist gathers from the feet up. End: the shell lifts off
   and thins above the body.
7. **Armor of Frost** (self enchantment, +40 armour against physical).
   Three hard angular plates: 5.6 u on each shoulder, 4.6 u on the
   chest, a deep edge, an ice face, a teal facet, a glint whose edge
   moves with time. Crisp and heavy, never a cloud. With a slow hex on
   the same body, the plates keep the body and the band keeps the feet
   (row 7, panel 3). Cast: they form with a white flash and glitter.
   End: they crack off as small shards.
8. **Frigid Armor** (self enchantment, armour against physical, cannot
   be set on fire). A faint ice wash over the body with a bright rim at
   0.84 r, teal 2 u under ice 1.1, a pale rime of fourteen beads with
   four tiny crystals, and five cold motes rising above the body: the
   fire-proof read. No plates: beside Armor of Frost it is a rim with
   motes, the other is plates with no rim (row 8, panel 3). Cast: the
   ring creeps out from the centre. End: it thaws, six drops fall and a
   wet mark stays.
9. **Mist Form** (elite self enchantment). The body's lower half
   dissolves into eight puffs of slow mist and three thin swirl arcs,
   clipped inside r, with a pale top edge and a lit rim along the body's
   south edge. The swirl turns with time. It is the most visible
   enchantment here and still stays inside the body's radius; the team
   ring is never covered. Cast: mist rises from the feet and the lower
   body sinks into it. End: the mist drops to the feet and thins.
10. **Swirling Aura** (self enchantment, party if Overcast). Seven water
    drops (pale with a core highlight and a teal shade) on a flat orbit
    at r+1 u round the waist, back half under the body and front half
    over, each with a short tail. An ally who got it from an Overcast
    cast wears the same look. Cast: a splash at the feet, drops rise and
    fall into orbit. End: the drops fall, splash, and a wet mark stays.

## The twelve slows

Row 11 lines up every Water slow on the feet ellipse at 1.4, three per
panel: Shard Storm's jagged shards, Ice Spikes' stubby ring, Freezing
Gust's frost line and flakes (#5296); Shatterstone's tall one-sided
cracking block, Mind Freeze's rime at the head, Deep Freeze's rounded
rime lumps (#5296, #5299); Frozen Burst's needles, Mirror of Ice's glass
panes, Ice Prison's low smooth block across both feet; Teinai's hooped
cage all round, Winter's Embrace's wound tendrils, Icy Shackles'
manacles and chain. No two share a silhouette: the closest pairs are
Ice Prison and Shatterstone (low and two-footed against tall and
one-sided) and Teinai's cage and Frozen Burst (hooped and all round
against crowded on the south rim), and each pair is drawn side by side
in its skill's row.

## Floors

**Light floors** (row 13, river ice `#7d8a8e` and wet sand `#878472`):
white ice holds through the deep and teal underline and the teal facets;
Icy Shackles' deep outlines, Blurred Vision's teal hairline, Armor of
Frost's deep plate edges, Frigid Armor's teal rim and Swirling Aura's
teal-shaded drops all read. Mist Form swaps its lit rim for a pale edge
on a pale floor; Armor of Mist's wisps carry a pale edge.

**Dark floors** (row 14, Training Ground `#353926` and the hall
`#3a3834`): the slice's dark marks are mist and wet marks. Dark-only,
the shell's puffs and Mist Form's cloud sink into the grass; with the
lit rim `#9fd6d8` on every puff, wisp and wet mark and on the veil's
hairline (the #5289 rule) they all read. The ice itself needs nothing.

## For the renderer

- Ten entries in `skill-signatures.ts`, the arts in a Water statuses
  module reusing `iceShards(...)` and `SATURATED_BLUE` from #5296. No new
  hook: `onBody` with `moving`, `startedAt` and `endsAt`.
- Growth over the first 300 ms (`startedAt`): Ice Prison's height,
  Teinai's bars, the veil's width, the shell's gathering, Frigid Armor's
  ring, Mist Form's rise, the orbit's flattening. The ends are 300 ms
  impacts at `endsAt`.
- Reduced motion: the stills of column 2. No chips, no chain sway, no
  wisps, no swirl turn, no glint movement, no orbit (the drops stand).
- Movement reads: Winter's Embrace chips and Icy Shackles sways from
  `moving`; Armor of Mist streams wisps opposite to it.
- The colour guard from #5296 covers all ten arts: ice, pale, teal, deep,
  mist, rim, wet, and the glint under one unit.
- Nothing is drawn above the eyes band or on the bars. Dead bodies draw
  nothing.

## Out of scope

The Blind condition look, Earth and Energy Storage lines, mechanics and
sound.
