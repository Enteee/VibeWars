# Fire Magic hexes, enchantments and the glyph: onBody study (#5283)

Slice 3 of the signature skill visuals (#5273, ADR-0070): the eight
Elementalist Fire Magic statuses, the first `onBody` looks, one row per
skill, four beats per row. It uses the fire vocabulary of the strikes
and areas boards ([5273-fire-strikes-study.md](5273-fire-strikes-study.md),
[5273-fire-areas-study.md](5273-fire-areas-study.md)) through
`scripts/assets/fire-study-vocab.mjs`, so the three slices read as one
family.

![Fire statuses study](5273-fire-statuses-study.png)

`node scripts/assets/5273-fire-statuses-study.mjs` regenerates the
board. Rows 1 to 8 are at 1.4 px per unit, near the 1080p game zoom, on
bodies of ACTOR_RADIUS 14 that also wear what the renderer already
draws: the brass enchantment ring, the violet hex halo, the health bar,
the cast bar and the Burning cue. The four beats are: it is applied (the
`impact`), on the body early (the reduced-motion still), on the body
late or moving, and the end (an end `impact` where the skill has one,
otherwise the mark going out). Row 9 is the engineering row: the bands
at 3x, a hexed foe and an enchanted caster each carrying three signature
statuses, and a 4v4 at game zoom on the hall's flagstone, the darkest
shipped floor.

## Family language

As slices 1 and 2: ember orange `#ff8a3d`, hot `#ffd23d`, white-hot
`#ffe890`, flame base `#d8401a`, soot `#140e0a`, smoke `#3a332e`.
Licks are two stacked triangles, embers 1 to 2.5 unit dots, everything
flat fills, polygons and stepped alpha rings. The brass ring `#e8c27a`
and the violet halo `#a77bff` are the renderer's and are never
redrawn: a signature adds on top of the category mark, it does not
replace it.

What is new is that a status look is small and lasts. It is a
signature mark, never a cloud: one shape a player learns, held in a
band that nothing else uses, so three of them on one body still read
(row 9, panels 2 and 3). The big moments, apply and end, play through
`impact` and may be as large as a strike.

## The bands

Everything a body wears sits in a band above its centre, past its
radius r (body-rings.ts, cast-badge.ts): stance band r+0.5..r+2, brass
ring r+2.5..r+4, the bodies' outer limit r+6, health bar r+8..r+12,
hex halo floor r+13, cast bar r+15..r+19. The Burning cue is three
licks on the rim at the top, within 8 units of the centre line. A
signature mark takes one of three places and stays out of the others:

- **The feet ellipse, under the body** (`paintUnder`): centred 0.35 r
  below the centre, 1.38 r wide (r+5.3 units, past the brass ring and
  inside the outer limit), 0.8 as tall as wide. A body covers most of
  its own feet, so only the sides and the lower rim show, 6 units of
  it below the body; the mark's read has to live in that crescent.
  Glyph of Immolation, Smoldering Embers and Flame Djinn's Haste use
  it, Burning Speed's trail leaves it backwards.
- **The shoulder slot, over the body** (`paintOver`): x 0.7..1.45 r,
  y -0.55..-1.35 r from the centre, over the right shoulder. It is
  clear of the Burning cue to its left and under the health bar. Mark
  of Rodgort's rune lives there.
- **On the body itself** (`paintOver`), never past r+6 and never over
  the bars: Incendiary Bonds' chains, Elemental Flame's hand licks.
- **The adjacent circuit**, 40 units round the feet, 0.55 as tall as
  wide, for Double Dragon alone: its top passes 15 units over the
  centre, under the health bar, and its far half goes under the body.

## The eight

1. **Mark of Rodgort** (hex, 10 to 30 s). Applied: a glyph ring flashes
   at each nearby foe's feet, 0.3 s. On body: a smouldering rune over
   the right shoulder, a diamond with a bar, ember on a faint glow. The
   frame the body takes fire damage, it flashes white and grows a unit;
   if that cannot be read from the frame it pulses steadily. End: the
   rune gutters and four embers fall, 0.3 s.
2. **Incendiary Bonds** (hex, 3 s). Applied: three dotted ember chains
   clamp round the body, loose, 1.35 r wide, the back halves under the
   body, the front over. They draw in to 1.05 r over the 3 s and a
   glow under the body lifts with them; in the last second the links
   go white-hot. The countdown is the read. The blast, on its
   `CombatMessage`: the chains snap, ten rays to 0.7 nearby, embers,
   every nearby foe burns.
3. **Smoldering Embers** (hex while Overcast, 3 s). Impact: a smoky
   ember burst at the foe, 0.35 s. On body: an ember ring on the feet
   ellipse over a soot patch, eleven embers, two thin soot wisps rising
   at the sides. End: the ring dims to ember spots, 0.5 s.
4. **Elemental Flame** (enchantment, self, 17 s). Cast: a glow on each
   hand. On body: a calm lick on each hand, at the body's sides, over
   the brass ring. When a hex lands they flare for a frame. End: two
   wisps of smoke, 0.5 s.
5. **Burning Speed** (enchantment, self, 7 s). Cast: the feet ignite, a
   ring of licks on the feet ellipse; the caster is Burning too, so the
   cue draws as well. Moving: five licks stream 2 r behind the feet,
   embers off the end; still: the trail fades to embers at the feet.
   End: a ring of fire at adjacent, 40 units, adjacent foes catch.
6. **Flame Djinn's Haste** (enchantment, self, 8 to 12.8 s). Impact: a
   djinn flare, a streak that widens from the legs out to adjacent over
   a turn and a quarter, licks growing along it, a hot head with a
   white eye. On body: a low flame wisp circles the legs on the feet
   ellipse, in front then behind. End: it thins to smoke, 0.5 s.
7. **Glyph of Immolation** (glyph, 15 s). Cast: the ring draws itself
   under the feet, 0.4 s. On body: a fire glyph ring on the feet
   ellipse, an inner ring and six rune ticks with hot beads, a sixth of
   a turn in 8 s. A spell cast does not change it (charges are not in
   the snapshot). End: it fades with the status.
8. **Double Dragon** (elite enchantment, you and an ally, 8 s). Cast:
   two hatchlings leave the hands and climb, 0.4 s. On body: two flame
   dragons head to tail on the adjacent circuit round each enchanted
   body, a hot wedge head with a white eye, a tapering body, an ember
   tail; the far one passes under the body. End: both dive into the
   floor, two ember splashes, 0.4 s.

## Reduced motion

Column 2 is the held frame for every row: the rune does not pulse, the
chains sit full-tight, the wisp, the dragons and the glyph's ticks stop
where `startedAt` put them, the trail does not draw. Apply and end
impacts hold their first frame as on the strikes board.

## Dark floors

QA found the soot and scorch aftermaths of #5272 and #5280 near
invisible on the hall's flagstone `#3a3834`. Row 9's fourth panel is
on that floor: every mark here is ember or hot on a lit rim, and soot
only ever backs an ember (Smoldering Embers' patch, the trail's
scorch spots), never carries a read on its own.
