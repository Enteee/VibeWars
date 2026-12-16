# Water Magic strikes and projectiles: signature study (#5296)

Slice 7 of the signature skill visuals ([#5273](https://github.com/Enteee/VibeWars/issues/5273),
[ADR-0070](../adr/0070-signature-skill-visuals.md)): the twelve Elementalist
Water Magic strikes and projectiles, and the slowing hex five of them leave.
Each skill has a row of four beats: cast, travel or the instant, impact, and
the aftermath, the status it leaves or its bonus. Row 13 puts the family on
the two palest shipped floors, the snow biome's river ice and the coast's
wet sand, because white ice on pale stone is this family's risk. Row 14 puts
its mist and wet marks on the two darkest, Training Ground grass and the
hall flagstone, with and without the lit rim. The board shares
`skill-signature-study-lib.mjs` with the Fire and Air boards; the Water
shapes are in `water-study-vocab.mjs` so the areas and wards board (#5299)
draws the same ice.

![Water strikes study](5273-water-strikes-study.png)

`node scripts/assets/5273-water-strikes-study.mjs` regenerates the board.
1.4 px per unit, bodies of radius 14 (`ACTOR_RADIUS`), caster left in the
friend blue ring, target right in the foe red ring, adjacent foes 40 units
off. Every shape is a flat fill, a polyline or a stepped-alpha disc, which
is all `SignaturePainter` has.

## Family language

Water is **crystalline and heavy**: hard edges, facets, and it shatters.
Fire licks, Air flickers, Water breaks. Everything is white ice with a
teal shadow; the saturated blue the epic names appears only as a glint.

| Role        | Hex       | Where                                                           |
| ----------- | --------- | --------------------------------------------------------------- |
| core        | `#ffffff` | shard edges, glints, snowflakes, droplet cores, foam            |
| ice         | `#eef7f8` | the lit face of every crystal, the frost line, the block's face |
| pale        | `#c4e3e6` | mist cores, motes, droplets, the glow under Glowing Ice         |
| teal shadow | `#3f8a94` | the facet away from the light, every band's edge, ripples       |
| deep        | `#1e4a53` | cracks, the block's rim, the shadow line under a band           |
| glint       | `#5a8dff` | strokes under 1 unit wide along a lit edge, never a fill        |
| mist        | `#dbe6e8` | mist discs, the vapour arc's body, gust streamers               |
| rim         | `#9fd6d8` | the lit rim on mist discs and wet marks over dark floors        |
| wet         | `#17282c` | the wet mark a splash leaves                                    |
| steam       | `#f4f7f7` | Steam's cloud, whiter and bigger than mist                      |

**No saturated blue fill.** Blue marks friends (the friend ring is `#59c2ff`,
hue 200). The only blue here is the glint `#5a8dff` (hue 222), and it is a
stroke no wider than a unit along the lit edge of a shard, the prism and
the slick. The colour guard the card asks for (no fill at alpha over 0.3
and radius over 6 px with hue 210 to 250 at saturation over 0.6) passes
with this palette; the teal shadow is hue 187 and the pale `#c4e3e6` has
saturation 0.4. Nothing is red. No camera shake.

### The shard

`shard(back, len, w, angle)` is one crystal: a kite of `len` along `angle`
and `w` across, its waist 38 % from the back. The face is `ice`; the facet
that faces south-east (away from the north-west light) is `teal`; a white
hairline runs the lit edge and, on every other shard, a glint stroke in
`hi`. Shards are 4 to 12 units long in a shatter, 7 to 12 in Shard Storm's
band, 3 to 6 in Ice Spikes' band, 13 as Shard Storm's shot, 16 as the ice
spear's head.

`shatter(p, n, rIn, rOut, len)` is the impact every Water strike shares: a
cold flash first (a `pale` disc at half `rOut`, a white core no bigger than
0.7 `len`, both 150 ms), then `n` shards with their backs between `rIn` and
`rOut` out, pointing away, flung a further 0.5 `rOut` and fading over 300
ms, with glitter (white dots of 0.7 to 1.5 units) left where they fell.
This is what the renderer's shared `iceShards(...)` helper draws.

### Mist and its rim

Mist is six `mist` discs of 0.45 to 0.8 the puff radius at 0.42 alpha, a
`pale` core at 0.45 and a white spot at 0.4. Over a dark floor each disc
gets a `rim` ring 0.7 units wide at 0.5 alpha, and a wet mark gets the same
ring around its pool: without it both sink into Training Ground grass (row
14, first panel). On the pale floors the rim is not needed and not drawn;
there the teal shadow does the work (row 13).

### The slow read

Every slow hex in this slice puts **frost creeping up the lower legs**: a
band on the south half of the feet ellipse (rx 1.15 r, ry 0.9 r, centred
0.4 r south of the body, so the band lies just outside the body disc and
nothing hides under it), drawn after the body. Under the crystals runs a
`deep` line 3.2 units wide at 0.75 alpha and a `teal` line 1.6 wide: that
edge is what makes white ice read on river ice. The band grows over the
hex's first 300 ms and mist curls off both ends. Each hex has its own
crystal shape:

| Hex           | Crystals                                                       |
| ------------- | -------------------------------------------------------------- |
| Shard Storm   | seven tall jagged shards, 7 to 12 units, leaning outward       |
| Ice Spikes    | nine short stubby spikes, 4 to 6 units, nearly as wide as long |
| Freezing Gust | a thin frost line and six snowflakes drifting 1 to 7 units up  |

The generic hex halo stays. With several statuses each keeps its own band
(the #5283 rules): the frost band is a feet mark and takes nothing from the
shoulder slots or the body skin.

## The twelve

Units are game units, times are what the captions show.

1. **Shard Storm** (hex projectile). A 13-unit shard spins as it flies, a
   four-point glint when it turns to the light, specks behind. It shatters
   on the chest (nine shards to 17 units). On body: the jagged band.
2. **Water Trident** (elite). A three-pronged spear of hard water, the
   middle prong 3 units longer, a spray of droplets trailing; fast. A
   splash on each foe it passes through, up to three: a ripple at the
   feet (15 units, teal with a dashed white crest), eleven droplets thrown
   up 10 units, mist, a wet mark. On a knockdown (`knocked`), a 20-unit
   wave crest rises on the shot's side and breaks over the body as it
   falls: a `deep` and `teal` crescent with a pale face and white foam.
3. **Ice Spear.** A 22-unit frosted spear, teal shaft under white frost,
   three pairs of barbs, a 6-unit shard head, a mist wake of five puffs.
   It lodges in the chest and the head shatters. Bonus: an Overcast
   caster's regeneration is not carried; if it ever is, seven small pale
   motes rise on the caster, else the base look.
4. **Ice Spikes** (hex). Seven spikes to 12 units erupt from the feet
   ellipse under each hit, pointing up with a lean, teal shadow faces,
   mist; 200 ms later they snap and the tops fall beside them. On body:
   the stubby band on every foe hit.
5. **Shatterstone** (elite hex). The body is half encased in a faceted
   19-unit block on its south-west: a `deep` rim, an `ice` face, a `pale`
   and a `teal` facet, a glint on the lit edge. As `endsAt` nears, cracks
   spread from the middle (0 to 7 of them, thickening, a white seam past
   60 %). On the burst message, or at `endsAt` if none comes, the block
   explodes into ten shards to 22 units with mist and glitter.
6. **Mind Freeze** (elite hex). Frost blooms at the head: a rime arc over
   the north rim (teal 2.4 under ice 1.3 units) with five small crystals,
   mist and glitter at the head. On the bonus (two damage events) a frozen
   crown of five spikes to 7 units flashes off the top of the head and the
   rime thickens to eight crystals and a second arc for 200 ms. On body:
   one look, since the 90 % slow is not carried.
7. **Steam.** A cold hit: mist bursts on the body and at the feet. On a
   `burned` hit against a burning target, a 16-unit steam cloud of nine
   `steam` puffs boils off the body and rises 1.8 radii, with six hiss
   streaks leaving sideways; it drifts up and east and thins over 600 ms.
   This is fire meeting water, the counterpart of Teinai's Wind.
8. **Icy Prism.** A 17-unit prism stands over the head (ice face, teal
   facet, white edges, a glint); five thin beams (teal 2 under ice 0.8
   units) refract out of it. On the splash (`hits.length` over one), one
   beam from the prism to each splashed foe and a small shatter where it
   lands. It breaks into glitter.
9. **Glowing Ice.** Five crystals of 5 to 8 units grow on the body, each
   over its own pale disc of inner light, a pale wash under them. On
   `energy`, a pale mote with a white core and a 5-unit tail leaves the
   body and returns to the caster over 400 ms, arriving as a faint wash.
10. **Vapor Blade.** A 16-unit slicing arc: `teal` 5 units wide under
    `mist` 3.2 under a white edge 1.2, cutting through the body along the
    shot, spray flung forward. On a halved hit (the foe is enchanted, if
    that can be read) the arc stops at the body, spans 55 degrees instead
    of 90, and the spray flies back with mist where it broke. Else the
    base look.
11. **Freezing Gust** (hex). An icy gust: four mist streamers and eleven
    snowflakes stream across the body along the shot. If the foe already
    wears a Water hex (damage), the gust plus a small shatter and no new
    band. Otherwise (slow) the flakes band.
12. **Slippery Ground.** A 22-unit slick spreads under the feet: a `pale`
    ellipse at 0.35 alpha with a `teal` edge, four white glint streaks and
    one `hi` stroke. If the foe is blind or moving it goes flat on the
    slick with a splash; the sheen fades over 500 ms and a wet mark stays.

## Light floors

River ice `#7d8a8e` and wet sand `#878472` (row 13). Mist is the weakest
thing there: a `mist` disc at 0.42 over river ice is a few values lighter
than the floor. What carries the family on pale stone is the teal: the
shadow facet on every shard, the `deep` and `teal` lines under every band,
the `teal` edge of the slick, the ripple's teal ring and the wet mark.
Never drop them to save draw calls. The rime and the block read by their
`deep` rims. On wet sand the ice looks cooler than on river ice, which
helps.

## Dark floors

Training Ground grass `#353926` and the hall flagstone `#3a3834` (row 14).
Mist and wet marks get the lit rim (`#9fd6d8`, 0.7 units, 0.35 to 0.55
alpha) on any floor darker than the mist, which the renderer can decide
from the floor's luma, as the Fire and Air slices do. The shards, bands,
block and prism need no rim: their white faces carry them.

## Reduced motion

Still frames: the projectile at the midpoint of its flight, the shatter's
shards in place without the fling, Shatterstone's block fully cracked from
the start, no crown flash, no glint turning, one still steam cloud, the
slick without the slip animation (the fallen body is the engine's).

## Out of scope

Slice 8 (Maelstrom, Ward Against Harm, Deep Freeze, Frozen Burst, Mirror
of Ice, Rust), slice 9 (the Water hexes and enchantments), the Blind
condition look, mechanics and sound.
