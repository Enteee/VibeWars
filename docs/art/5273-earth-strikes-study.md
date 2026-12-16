# Earth Magic strikes and projectiles: signature study (#5310)

Slice 10 of the signature skill visuals ([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)): the nine Elementalist
Earth Magic strikes and projectiles, and the three statuses they put on a
body. Each skill has a row of four beats: cast, travel or the instant,
impact, and the aftermath, the status it leaves, its bonus or its end
beat. Row 10 puts the family on the desert's sandstone and the coast's wet
sand, because ochre dust and granite on sandstone is this family's risk.
Row 11 puts its dust, ash and cracks on the two darkest shipped floors,
Training Ground grass and the hall flagstone, with and without the lit
rim. The board shares `skill-signature-study-lib.mjs` with the Fire, Air
and Water boards; the Earth shapes are in `earth-study-vocab.mjs` so the
later Earth boards (areas, wards, enchantments) draw the same stone.

![Earth strikes study](5273-earth-strikes-study.png)

`node scripts/assets/5273-earth-strikes-study.mjs` regenerates the board.
1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), caster left in the
friend blue ring, target right in the foe red ring, adjacent foes 40 units
off. Every shape is a flat fill, a polyline or a stepped-alpha disc, which
is all `SignaturePainter` has.

## Family language

Earth is **blunt and weighty**: chunks that drop and bounce, dust that
rises and settles, cracks left in the ground. Water shatters, Fire licks,
Air flickers, Earth thuds. Everything is granite over ochre dust, and
every stone keeps a dark edge.

| Role         | Hex       | Where                                                            |
| ------------ | --------- | ---------------------------------------------------------------- |
| granite      | `#8e877a` | the lit north-west face of every stone, chunk, boulder, manacle  |
| facet        | `#4a453c` | the face away from the light                                     |
| edge         | `#1f1c18` | the 0.9-unit line round every stone; what carries it on sand     |
| ochre        | `#c98d3c` | dust cores, the vein on a boulder, the dust in a crack, flecks   |
| ochre pale   | `#d9b27a` | the fleck on a lit face, the trail's lighter discs               |
| dust         | `#cbb897` | the puff, the ring, the scuff, the trail                         |
| rim          | `#e8d8b8` | the lit rim on dust and ash discs over dark floors               |
| crack        | `#1a1410` | the ground decal and the cracks in a manacle                     |
| obsidian     | `#15121a` | Ebon Hawk's body and shards, Obsidian Flame's licks              |
| glass        | `#3a2f48` | the obsidian facet                                               |
| violet glint | `#d8c8f0` | a stroke under a unit along the lit edge of obsidian             |
| amber        | `#ffb545` | Glowstone's veins (strokes under 1.5 units) and its one mote     |
| ash          | `#8e8a84` | Ash Blast's discs, flakes and the film; `#5c5955` its dark third |
| cinder       | `#d8552a` | 1-unit dots among the ash, four per burst                        |
| iron         | `#2e3034` | Magnetic Surge's filings, lit `#aab2bc`                          |
| crystal      | `#e4e0d6` | Teinai's granite-white faces, facet `#8a857a`                    |

**No red, no blue.** Earth needs neither, and both mark teams. The amber
is the one warm tone near the danger pair (`#ffd23d`): it is strokes
under 1.5 units, a faint disc at 0.12 to 0.3 alpha behind a 6-unit stone
and one 3-unit mote, never a fill at a radius over 6 px. Cinders are
1-unit dots. No camera shake.

## The stone

A chunk is a six-sided lump, the lit north-west face in `granite`, the
south-east third in `facet`, the `edge` line all round and an ochre fleck
on the face. The renderer's `stoneChunks(...)` scatters them: on an impact
they fly to `R` and drop with one bounce, each over its own small ground
shadow, so a chunk in the air sits above its shadow and a settled one on
it. Chunks are 2.6 to 5.6 units across; smaller ones vanish at game zoom.

**The dark edge is not optional.** Row 10, left two panels: on sandstone
`#5e5441` the granite face is a few values from the floor, and without
the edge the chunks, the manacles and the boulder go. With it everything
reads. The crystals carry a thick `edge` line at their base for the same
reason.

## Dust and its rim

Dust is not mist. `dustPuff` is seven ellipses wider than tall, leaning
south as they age, an ochre core, a pale fleck. Fresh it is tight (k 0.2),
settled it is spread and half as dense (k 0.9) over 500 ms. On a floor
darker than the dust (row 11: Training Ground grass `#353926`, the hall
flagstone `#3a3834`) every disc gets the lit rim `#e8d8b8` at 0.7 units
and 0.45 to 0.5 alpha, the #5289 rule, and the ash discs the same. The
crack decal gets a pale 1.5-unit line along the lit side of each crack
there; without it the crack is the floor. The renderer decides from the
floor's luma, as Fire, Air and Water do.

## The nine

Units are game units, times are what the captions show.

1. **Ebon Hawk** (projectile, Weakness). Travel: a 16-unit obsidian
   hawk heading along the shot, two swept wings beating at 6 Hz with a
   2-unit granite edge, a granite outline round the body, a violet glint
   on the lit side, an ochre eye, 22 units of ochre dust behind, its
   shadow on the ground under it. Impact: it bursts on the chest into
   nine black shards (5 to 10 units) flung to 17 units with ochre flecks,
   a dust puff at the feet; the shards lie on the ground and the dust
   settles over 500 ms. Weakness is the condition's own look.
2. **Stoning** (projectile, knockdown on a weakened foe). Cast: a
   16-unit boulder tears out of the ground beside the caster, leaving a
   crack and dust. Travel: it tumbles at 1 turn/s in a slight arc, 18
   units across, lit face north-west, an ochre vein, its shadow running
   along the ground under it. Impact: a thud, seven chunks flung and
   dropping, a 16-unit crack decal, dust, 200 ms. On `knocked`: a 26-unit
   crack, a 30-unit dust ring of fourteen discs running outward over
   300 ms, more chunks settling. The fallen body is the engine's.
3. **Glowstone** (projectile, energy on a weakened foe). Travel: a
   6-unit stone, three amber veins pulsing at 4 Hz with a faint amber
   disc behind, a short dust trail. Impact: the veins flare for one frame
   and the stone cracks into five chunks under a 9-unit amber disc at
   0.22. On `energy`: a 3-unit amber mote with a four-dot trail flies
   back to the caster's hand over 400 ms.
4. **Stone Daggers** (two projectiles). Travel: two 14-unit flint
   blades spinning at 3 turns/s, 5 units either side of the line, the
   second 120 ms behind, a short dust trail on each. Impact: each makes
   its own chip spray, eight flint chips of 3 to 5 units to 12 units and
   a small dust puff; two flights, two impacts, nothing shared. Overcast
   Bleeding is not read, so there is one look.
5. **Obsidian Flame** (instant). Five black glass licks burst up the body
   to 26 units, 5 units wide at the base, each with a violet-white glint
   along its lit edge and a glass facet, five shards flung among them.
   Over 450 ms the licks shrink to three at half alpha and the shards
   turn and fall. It is obsidian, not fire: nothing orange; the glint is
   the only light.
6. **Teinai's Crystals** (instant, splash with a Water hex). Six 16-unit
   granite-white crystals jut up around the target's feet in 120 ms,
   white faces, granite facets, the dark edge at the base; dust. They
   snap at 200 ms, tops gone, chunks dropping off them. On more than one
   hit (the target wore a Water hex): one 12-unit crystal juts under each
   splashed foe, and under them only. The target gets the six 16-unit
   crystals and nothing more: its base and bonus damage are one hit, one
   look, never a 12-unit crystal on top. Earth meeting water, Icy
   Prism's counterpart. Cracked Armor is the condition's own look.
7. **Magnetic Surge** (instant, Overcast enchants allies). Impact: eight
   curved lines from 30 units snap in to the chest with filings along
   them and a grey disc at the core, 150 ms; then the curves reverse and
   the filings scatter back out, 250 ms. On body (the block enchantment,
   on allies): five filings orbiting the chest in a 10-unit loop at
   1 turn/s, the loop a faint lit line. The brass ring is the renderer's.
8. **Ash Blast** (instant on the target and adjacent foes, hex on burning
   ones). Impact: nine ash discs across each hit with four 1-unit cinders
   and six flakes drifting down, 150 ms. On `burned` or `marked`: twice
   the ash on that foe, settling low over 300 ms as the hex lands. On
   body (the hex, 5 s): a thin grey film over the eyes and two arcs on
   the shoulders, five flakes falling at 10 units/s. It is smaller than
   Blurred Vision's mist and grey, not white.
9. **Earthen Shackles** (hex on the target and nearby foes). Impact:
   granite bands grind up out of the ground around each hit's ankles over
   300 ms, dust. On body (the hex, 3 s): heavy stone manacles at the
   ankles, 7.5 units tall, the dark edge, an ochre dust line under them,
   and while `moving` a 14-unit dust scuff dragged behind. In the last
   600 ms three cracks open in each band. End beat (#5313, 500 ms): the
   manacles crumble, seven chunks dropping and bouncing around the feet
   and a low dust puff settling. Weakness is the condition's own look.

## Sand floors

Sandstone `#5e5441` and wet sand `#878472` (row 10). The granite face is
the floor's own value on sandstone; what carries the family there is the
`edge` on every stone and the `crack` decal, the darkest thing on the
board. On wet sand the granite reads darker than the floor and the dust
puff is the weakest thing; its ochre core and fleck carry it. Obsidian,
iron, ash and the crystals are safe on any floor.

## Dark floors

Training Ground grass `#353926` and the hall flagstone `#3a3834` (row
11). Dust, the dust ring, the scuff and ash get the lit rim; the crack
decal its pale line. Chunks, manacles, crystals, obsidian and the hawk
need no rim: their lit faces and glints carry them.

## Reduced motion

Still frames: the projectile at the midpoint of its flight with no
tumble, spin or wing beat, chunks in place without the drop, no vein
pulse, no filing orbit (the five filings stand on the loop), no flakes
falling, Earthen Shackles shown cracked from the start, and its end beat
the last still frame fading over the beat as #5313 says.

## Out of scope

Slice 11 (the Earth areas: Aftershock, Earthquake, Unsteady Ground,
Dragon's Stomp, Eruption, Shockwave, Grasping Earth, Crystal Wave,
Churning Earth, Sandstorm), slice 12 (the wards), slice 13 (the Earth
enchantments), the Weakness, Bleeding and Cracked Armor condition looks,
mechanics and sound.
