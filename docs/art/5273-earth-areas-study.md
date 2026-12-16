# Earth Magic areas: signature study (#5318)

Slice 11 of the signature visuals epic (#5273): the ten Earth Magic
areas. Six are instant (`impact`): Earthquake, Dragon's Stomp,
Aftershock, Shockwave, Crystal Wave and Grasping Earth, which also draws
its hex (`onBody`). Four are pulse ground effects (`groundPulse`, one
pulse a second): Unsteady Ground, Eruption, Churning Earth and
Sandstorm. The board is `5273-earth-areas-study.png`, drawn by
`scripts/assets/5273-earth-areas-study.mjs` on the strikes slice's Earth vocabulary (#5310, `earth-study-vocab.mjs`), which this slice extends with soil,
quartz, sand, slabs, vents and furrows. The renderer's `earth-areas.ts`
reuses `earth-strikes.ts` the same way.

Four beats per skill: cast, it lands or the impact, the pulse or the
hit, and aftermath, onBody, the last seconds or reduced motion. Then a
sand-floor row, a dark-floor row and a row of overlaps and edges. Areas
are drawn at 0.9 px per unit, so a nearby area (81 u) is 73 px to its
edge and fits a panel whole and Shockwave's 109 u outer ring is 98 px;
Crystal Wave (adjacent, 40 u) and Grasping Earth's onBody at 1.4, as the
strikes board drew bodies.

## Family language

Earth is blunt and weighty. In the strikes it was stone that drops and
bounces; here it is the ground itself that moves: it heaves, cracks,
tilts, turns, opens and blows. The air holds only dust, ash and sand,
never flame or light. Each area is a different thing the ground does, so
the ten read apart at game zoom and apart from Fire's pools (#5280) and
Water's ice (#5299).

| role      | hex                 | where                                                                     |
| --------- | ------------------- | ------------------------------------------------------------------------- |
| granite   | `#8e877a`           | chunks, plates, Shockwave's segments, clods' lit faces                    |
| facet     | `#4a453c`           | the shaded face of every stone; the dark face under a lifted slab         |
| edge      | `#1f1c18`           | the line round every stone, the base of every crystal                     |
| ochre     | `#c98d3c`           | dust cores, vent crusts, root hairs, furrow crests (pale)                 |
| pale      | `#d9b27a`           | Aftershock's crest, grit, furrow crests                                   |
| dust      | `#cbb897`           | every puff and ring; rim `#e8d8b8` on dark floors                         |
| crack     | `#1a1410`           | crack webs, slab cracks, vent holes, the footprint, hand holes            |
| ash       | `#8e8a84` `#5c5955` | Eruption's columns and haze                                               |
| soil      | `#6b5338` `#3f2f20` | Grasping Earth's hands and clods, Churning Earth's furrows; lit `#8a6d4a` |
| quartz    | `#e6cf9c` `#a8864c` | Crystal Wave; glint `#fff1cc` as 0.8 u lines only                         |
| sand      | `#d4b784` `#ead8ad` | Sandstorm's wall, streaks and haze                                        |
| harm pool | `#a77bff`           | the renderer's own pool under every hostile area, at its share            |

No red and no blue. No orange: Eruption is ash, not fire, and Crystal
Wave is quartz, not Water's ice. The only violet is the renderer's harm
pool, at pool share 0.3 to 0.5 so it sits under the ochre.

### The ground moves

Three new slow reads, each on the ground for five to ten seconds:

- **Slabs** (Unsteady Ground): the floor cut into thirteen plates along
  dark cracks. A slab is the floor's value a shade up (granite at 0.22),
  so it reads by its edges: a lit line on its high side and the facet
  face that opens on its low side as it tilts. The edges are the whole
  read; a fill would be a pool.
- **Furrows** (Churning Earth): four concentric bands of turned soil, a
  dark trough with a lit ochre crest each, turning alternately, clods
  rolling on them and three half sunk. It is the only Earth area that is
  round bands, so it is not slabs and not a wall.
- **The wall** (Sandstorm): three courses of heavy sand discs between
  0.78 and 1.02 R with tangential streaks across them and a haze inside.
  The only Earth area that stands in the air: the streaks cross bodies.

Shockwave's rings are a fourth shape, instant: a ring of flat granite
segments on a solid dark line with a lit inner line, the brightness
rising inward.

## The ten

Units are GW1 units; the body is 14 u.

1. **Earthquake** (3 s cast, at the target's location, nearby 81 u,
   knockdown). Cast: dust and three chunks at the hand, and a faint web
   of hairline cracks at the location. Impact, 200 ms: the ground heaves:
   nine radial cracks with branches and two broken ring cracks open to
   81 u, seven floor plates jolt up 3 to 7 u showing their dark faces,
   chunks fly, a dust ring rolls out; every foe near is knocked flat; a
   light shake. 150 ms on: the plates drop, the chunks land, a dust spurt
   at each knocked foe's feet. The web fades over 2 s.
2. **Dragon's Stomp** (3 s cast, as Earthquake). Cast: the shadow of a
   foot the size of the area darkens and grows on the ground, pad and
   three toes. Impact, 200 ms: the print slams in: a sunken pad 58 u
   across and three clawed toes, dark, with a lit lip on the south-east
   inner edge and cracks off the pad; a ring of grit and dust, chunks
   fly; a light shake. The footprint, not a crack web, tells it from
   Earthquake. The print stays 2 s at half alpha.
3. **Aftershock** (0.75 s, round the caster, nearby). Cast: a stamp and a
   dust puff. Impact: a wave runs out through the soil over 250 ms, a
   dark 8 u trough under a lit ochre crest with grit hopping on it, the
   first ripple behind. A standing foe gets a dust puff. A knocked-down
   foe takes the bonus (`damage === 2`): a sharper jolt under the body, a
   crack and five chunks popping up. A faint dust ring at 81 u fades
   over 1 s.
4. **Shockwave** (elite, 1 s, round the caster, 109 / 81 / 40 u). Impact:
   the outer ring (in the area) bursts out first, 0 to 120 ms, a ring of
   flat granite segments seen edge on along a dark line, grit flung
   outward, with a faint lit ring where the next will stand; then nearby
   at brightness 0.6, then adjacent brightest with its lit inner line,
   120 to 360 ms; a dust puff on each foe a ring reaches. The three
   conditions are not drawn. Three dust rings and the inner ring's chunks
   fade over 1 s. The ring radii are fixed fractions of `radius`.
5. **Crystal Wave** (0.75 s, round the caster, adjacent 40 u). Cast: a
   tight dust ring and seven quartz stubs breaking the ground at 20 u.
   Impact, 120 ms: the crystals stand 12 to 20 u, pale quartz with a
   shaded face and a dark base line, a glint down each lit edge and a
   pale flash on the ring. The hit, 250 ms: they shatter outward to
   40 u, and off each adjacent foe five shards fly up and away, which is
   the cleansing, one per condition removed. Stubs and shards lie 1 s.
6. **Grasping Earth** (0.75 s, hex, round the caster, nearby). Impact,
   150 ms: a hand of dark soil claws up out of a hole toward each nearby
   foe, three fingers with root hairs, from 45 u in; the grab, 300 ms:
   the fingers close on the feet, a dust puff, and clods are left
   clinging as the hex lands, then the hands sink back. OnBody: five
   clods of soil at the feet with an ochre fleck each; while `moving`
   one clod drops off behind. End beat: the clods crumble to grit over
   300 ms. Soil, not stone: smaller and browner than Earthen Shackles'
   manacles (#5310).
7. **Unsteady Ground** (elite, 2 s cast, 5 s pulse, nearby). It lands:
   the slabs, each tilted a little; pool share 0.5. Pulse, 250 ms: every
   slab rocks the other way, the dark faces open to 3 u, grit jumps off
   them. There is no `knocked` reaction on a pulse, so a foe knocked for
   attacking gets the knockdown's own dust. Aftermath: the slabs settle
   flat and the cracks fade over 1 s.
8. **Eruption** (2 s cast, 5 s pulse, nearby). Cast: five vents crack
   open at the location, dark holes with an ochre crust and a lit lip.
   It lands: the vents smoke, grey-ochre ash hanging low. Pulse, 400 ms:
   every vent spits a column of ash and grit 25 u up that leans with the
   drift, granite grit in it, the haze thick, four flakes in the air. No
   orange core, no cinders. The Blindness is not drawn. The haze thins
   over 1.5 s.
9. **Churning Earth** (2 s cast, 5 s pulse, nearby). It lands: the
   furrows to 81 u turning at 0.15 turn/s, clods rolling, three half
   sunk. Pulse, 300 ms: a heavier turn, the furrows jump a quarter
   segment and a thud of dust rises at the centre. A foe knocked for
   moving fast gets the knockdown's own dust. The furrows stop and fade
   over 1.5 s.
10. **Sandstorm** (elite, 2 s cast, 10 s pulse, nearby). Cast: sand
    lifts and the first streaks curl round the location. It lands: the
    wall between 63 and 83 u, pale streaks blowing across it and over the
    bodies inside, a sandy haze within; pool share 0.5. Pulse, 300 ms: a
    gust: the streaks brighten and thicken, the grains in the air double,
    the wall lifts a shade. The extra damage on attackers is not drawn.
    Last 2 s: the wall thins to a third of its discs and streaks and the
    haze fades; then a ring of settled sand.

## Sand floors

Sandstorm and Eruption on sandstone (`#5e5441`) were the risk. Sandstorm
holds: the wall is the floor a shade up, so the pale course, the lit
streaks and the dashed pool edge carry it; it is the weakest case on the
board and still reads. Eruption's dark vents and grey columns are safe;
the ochre crust goes to the floor, which is fine. Churning Earth's dark
troughs read and the clods with their dark edge are the pulse. On wet
sand (`#878472`) Earthquake's web is dark crack on pale sand and
Dragon's print is the darkest thing on the panel.

## Dark floors

On Training Ground grass (`#353926`) and the hall flagstone (`#3a3834`)
the #5289 rule holds for every Earth area: dust and ash discs get the
lit rim `#e8d8b8`, cracks a pale line along their lit side, and slabs
their lit edge at 0.3 to 0.75 alpha. Without the rim the slab cracks sink
into the grass and the slabs read by their dark faces alone; with it
they read as slabs. The soil hands are lighter than the grass and need
nothing. Eruption's haze gets a faint rim ring and each ash disc a rim
line, so the grey is not the flagstone. Shockwave's granite carries its
own lit line and Crystal Wave's quartz is bright on any floor.

## Overlaps and edges

Two of the same area overlapping differ by seed and share no state: two
Eruptions' vents do not line up, the haze adds to 0.28 at most, the
columns stay countable. Slabs over furrows read as two things because
one is lines and faces and the other is bands. On an area's edge the
dashed pool edge decides who is inside; Sandstorm's streaks cross a body
standing in the wall, and nothing covers a name or a bar (ADR-0070). In
an 8v8 with three Earth areas up, 16 bodies still read: the areas are
ground and the only air is the fourteen sand streaks. Shake is allowed
only on Earthquake and Dragon's Stomp, and lightly; every pulse area has
shake zero.

## Reduced motion

One still frame per area or impact: Earthquake's web with the plates
flat and the chunks settled, Dragon's print, Aftershock's wave at mid
run, Shockwave's three rings at once, Crystal Wave's crystals standing
without the flash, Grasping Earth's clods still, the slabs tilted and
still, the vents and haze without columns, the furrows still, the wall
and haze with no streak moving. No shake.

## Out of scope

Slice 12, the Earth wards (`groundAura`), and slice 13, the Earth
enchantments. The looks of Weakness, Blindness, Cracked Armor and
knockdown, which are the conditions' own. Mechanics and sound.
