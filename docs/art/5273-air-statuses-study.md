# Air Magic enchantments, hexes and the glyph: onBody study (#5293)

Slice 6 of the signature skill visuals (#5273, ADR-0070): the seven
Elementalist Air Magic statuses on the `onBody` hook from #5283, one
row per skill, four beats per row. It uses the Air vocabulary of the
strikes and areas boards ([5273-air-strikes-study.md](5273-air-strikes-study.md),
[5273-air-areas-study.md](5273-air-areas-study.md)) through
`scripts/assets/air-study-vocab.mjs`, and the bands and the feet
ellipse of the Fire statuses board
([5273-fire-statuses-study.md](5273-fire-statuses-study.md)), so a body
carrying a Fire status and an Air status still reads.

![Air statuses study](5273-air-statuses-study.png)

`node scripts/assets/5273-air-statuses-study.mjs` regenerates the
board. Rows 1 to 7 are at 1.4 px per unit, near the 1080p game zoom, on
bodies of ACTOR_RADIUS 14 that also wear what the renderer already
draws: the brass enchantment ring, the violet hex halo, the health bar
and the cast bar. The four beats are: it is applied (the `impact` or
the cast), on the body early (the reduced-motion still), on the body
late or moving, and the end (an end `impact` where the skill has one,
otherwise the mark going out). Row 8 is the engineering row: the bands
at 3x, a hexed foe and an enchanted caster each carrying three
signature statuses, and a 4v4 at game zoom on the hall's flagstone. Row
9 puts the slice's dark marks on the two darkest shipped floors,
dark-only and then rimmed.

## Family language

The palette is the strikes board's: white core, pale `#e9e2ff`, glow
`#a77bff`, afterimage `#6f55c4`, static `#6a5f8a`, gust `#dcd9e6`, dust
`#6b6450` under a lit rim `#a996dd`, and the areas board's cold white
`#e4eef2` for Chilling Winds. Nothing new is added. Wind statuses
(Windborne Speed, Gust, Storm Djinn's Haste, Chilling Winds, Glyph of
Swiftness) are ribbons, slivers and puffs of pale air and never
lightning; the two hexes that strike (Glimmering Mark, Lightning Surge)
own the family's forks and sparks. No blue area anywhere: Chilling
Winds is cool white, so it is not read as Water.

As on the Fire board, a status look is small and lasts: one shape a
player learns, held in a band that nothing else uses, so three of them
on one body still read (row 8, panels 2 and 3). Apply and end moments
play through `impact` and may be as large as a strike. The brass ring
and the violet halo are the renderer's and are never redrawn.

## The bands

The bands are the Fire board's (body-rings.ts, cast-badge.ts): stance
band r+0.5..r+2, brass ring r+2.5..r+4, the bodies' outer limit r+6,
health bar r+8..r+12, hex halo floor r+13, cast bar r+15..r+19. The
seven marks take four places (row 8, panel 1):

- **The feet ellipse, under the body** (`paintUnder`): centred 0.35 r
  below the centre, 1.38 r wide, 0.8 as tall as wide. Windborne Speed's
  and Gust's ribbons start on it and stream off it, Storm Djinn's wisp
  rides it, Glyph of Swiftness is drawn on it. A ribbon trail toward
  the viewer passes in front of the feet (`paintOver`); any other
  behind.
- **The right shoulder slot, over the body** (`paintOver`): x
  0.7..1.45 r, y -0.55..-1.35 r. Glimmering Mark's sigil lives there,
  where Mark of Rodgort's rune does: the two are different families'
  hexes and the slot is the hex's place.
- **The left shoulder slot, over the body**, the right one mirrored:
  Chilling Winds' frost breath. It is new to this slice and is kept for
  breath and vapour marks.
- **The body skin** (`paintOver`), r × 0.5 .. r+1, never over the bars:
  Lightning Surge's static.

## The seven

1. **Windborne Speed** (enchantment, ally, 5 to 13 s). Applied: the
   brass ring lands, a pale snap at the feet (the feet ellipse × 1.2,
   lit) and one gust across the ally, 200 ms. On body, still: a faint
   swirl on the feet ellipse, a back arc under the body and a short
   front arc over the feet, 1.8 units wide, `#dcd9e6` at 0.85. Moving:
   five ribbons stream opposite to `OnBodyFrame.moving`, flattened to
   the ground plane (y × 0.55), 14 to 26 units long, 2 to 2.6 units
   wide at the root tapering to a point, wobbling 2.2 units; two loose
   wisps break off 18 to 26 units back. End: the ribbons thin to 0.45
   alpha and break up over 250 ms.
2. **Gust** (elite enchantment, you and an ally, 5 to 11 s). Impact: a
   gust ring bursts out from each enchanted body to adjacent, 40 units
   over 250 ms: a pale ring with a thinner inner ring, fourteen radial
   slivers of air and ten rimmed dust puffs at the edge. A knocked-down
   hit tumbles: five puffs and a gust sliver from where it stood to
   where it lies, and the fallen figure. On body: Windborne Speed's
   ribbons and swirl with a violet `#a77bff` edge, 0.5 units, on every
   ribbon and arc. Row 2, panel 3 has the two side by side: the edge is
   the only difference and it reads at game zoom. Each body draws its
   own look from its own `startedAt`; nothing is shared.
3. **Storm Djinn's Haste** (enchantment, self, 8 to 12.8 s). Cast: the
   wisp gathers behind the legs from a little dust and a pale snap at
   the feet, 200 ms. On body, still: a small storm cloud on the feet
   ellipse, a 2.8 unit head in afterimage violet `#6f55c4` with a pale
   rim and a lit pale top, a tail of dim `#6a5f8a` discs along the
   ellipse; in front of the body on the near half, behind it on the
   far. Moving: the tail lengthens and three to six tiny white sparks
   crackle off the head, 2 to 7 units: the energy going out. End: it
   thins to 0.4 and drifts off as two dim puffs, 250 ms.
4. **Glimmering Mark** (elite hex, 10 s). Applied: the sigil snaps on
   bright with the halo, sparks at the feet, 200 ms. On body: a
   four-point glimmer in the right shoulder slot, two thin crossed
   diamonds, 8.5 units tall, pale `#e9e2ff` with a white centre inside
   a 0.6 unit violet ring on a soft violet disc. Each damage second it
   flickers for 150 ms: 11 units, white, four short diagonal rays, and
   thin forks (0.8 unit core, one fork) jump from the sigil to each
   adjacent hit, which crackles. If the second cannot be read from the
   frame it flickers on a 1 s beat from `startedAt`. End: the halo
   goes and the sigil fades over 300 ms, no end impact.
5. **Lightning Surge** (elite hex, 3 s). Applied: the halo lands and
   two dim arcs crawl on the body, a faint violet glow inside it. The
   static builds toward `endsAt`: the arc count goes from two to nine,
   their colour from dim to pale and glow, their length from 4 to 12
   units, the glow inside the body from 0.12 to 0.42 alpha plus a glow
   core past the half, white sparkles at the arc tips in the last
   third. Column 2 is 1.2 s, column 3 is 2.9 s: the still at any moment
   tells how far along it is. End impact: a heavy sky bolt (1.8 unit
   core, four forks), a chest flash, the body down under cracked glass
   on a 17 unit crack ring with a lit rim, ten sparks, 300 ms.
6. **Chilling Winds** (hex, 10 s). Impact: cold-white slivers sweep
   clockwise round the target at adjacent, six on the outer ring and
   four on an inner swirl at 0.55 of it, seven rimmed dust puffs, a
   faint cold tint on the ground at 0.1 alpha, a single cold puff on
   each adjacent foe, 300 ms. On body: frost breath in the left
   shoulder slot, four cold puffs growing from 1.8 to 3.8 units and
   thinning from 0.9 to 0.45 as they curl up and out along a thin cold
   streak, riding a 1 s loop. End: the halo goes and the breath thins
   to 0.4 and drifts off, no end impact.
7. **Glyph of Swiftness** (glyph, 15 s). Cast: the ring snaps on under
   the feet, a pale flash and a gust across, 200 ms. On body: the Fire
   glyph's pale twin, so the two read as a set: the same two rings on
   the feet ellipse (pale, 1.8 units, and glow, 1.1 units at 0.74) and
   six marks, but tangential commas instead of radial spokes: a 2 unit
   white bead with a swept pale sliver behind it. Spinning fast: the
   commas stretch from 0.3 to 0.7 rad, one turn per 0.6 s. Charges are
   not shown. End: it thins to 0.4 and breaks into gust slivers, 250
   ms.

## Three on one body

Row 8, panel 2: a hexed foe with Glimmering Mark (right slot),
Lightning Surge at 2 s (the skin) and Chilling Winds (left slot). Panel
3: a caster moving east with Glyph of Swiftness (the feet ellipse),
Gust's violet-edged ribbons (streaming off it) and Storm Djinn's wisp
(riding it, sparking). The three feet marks share the ellipse without
colliding because the ring is a line, the ribbons leave it, and the
wisp is a point on it.

## Reduced motion

Column 2 is the held frame for every row: no ribbons stream (the still
swirl draws instead, whatever `moving` says), the wisp does not spark,
the sigil does not flicker, the breath holds, the glyph does not turn.
Lightning Surge shows full static from `startedAt`, so the hex is not
missed. Apply and end impacts hold their first frame as on the strikes
board. Nothing flashes.

## Dark floors

Row 9 follows the #5289 rule: every dark mark keeps a lit rim. The
dust puffs of Gust's burst, the tumbles and Chilling Winds' swirl carry
a `#a996dd` rim at 0.4 alpha; Lightning Surge's crack ring has the
areas board's rim and pale crack seams; the storm wisp's lit pale top
is its rim. Panel 1 is the same marks without them on Training Ground
grass `#353926`: the ring and the wisp go. Panels 2 and 3 are rimmed on
the grass and on the hall flagstone `#3a3834`. The pale ribbons, the
cold white and the glyph need nothing: they are lighter than any floor.

## For the renderer

Movement comes from `OnBodyFrame.moving` (a unit vector while walking,
`undefined` standing still): the ribbons and the wisp's tail stream
opposite to it. Everything else is `startedAt`, `endsAt` and the age.
The seven entries go in an air statuses module next to the Fire one;
the gust burst, the tumble and the crack ring use the `lightningPath`
family's helpers from #5287 and #5291. The Lightning Surge test the
card asks for holds on this board: nine arcs at 2.9 s against two at
0 s.

## Out of scope

Water, Earth and Energy Storage lines, the Blind, Weakness and Cracked
Armor condition cues, glyph charge display, mechanics and sound.
