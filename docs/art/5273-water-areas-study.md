# Water Magic areas and wards: signature study (#5299)

Slice 8 of the signature epic (#5273): the six Water Magic areas and
wards plus Teinai's Heat, the Fire ward held back from #5283, and the
first slice to use the `groundAura` hook for a continuous ground effect
without pulses. The board is `5273-water-areas-study.png`, drawn by
`scripts/assets/5273-water-areas-study.mjs` from the shared Water
vocabulary in `scripts/assets/water-study-vocab.mjs` (#5296). Rows 1 to
7 are the skills, four beats each; row 8 puts bodies on the wards'
edges and overlaps two wards; rows 9 and 10 are the light-floor and
dark-floor checks.

Two scales. The areas are drawn at 0.9 px per unit, so a 109 u ward (98
px to its edge) fits a panel whole with a body standing on its edge.
Rust, Maelstrom (adjacent, 40 u) and every onBody read are at 1.4 px per
unit, the strikes board's scale, so the feet marks match #5296 side by
side. The row title names the scale.

## Family language

The ice is #5296's: white (`#eef7f8`) with a teal shadow facet
(`#3f8a94`), a `deep` line (`#1e4a53`) under anything that has to read
on pale stone, mist (`#dbe6e8`) with a lit rim (`#9fd6d8`) on dark
floors, wet marks in `#17282c`, and the one saturated blue, the glint
`#5a8dff`, as a stroke under a unit wide and never a fill. Blue marks
friends (the friend ring is `#59c2ff`); the Water colour guard from #5296
holds on every art here, Teinai's Heat included.

**A ward is a boundary.** It sits on the ground for ten seconds or more
in the middle of a fight, and the one thing a player needs from it is
_where its edge is_: who is inside. So every ward here spends its
contrast on the edge and keeps its inside calm: nothing inside is
brighter than a body's team ring, and the only motion inside is a few
slow motes or shimmer ticks. The generic pool and its edge
(`ground-effect-look.ts`: the pale `#78c8ff` ward pool at 0.15 under a
solid `#aae1ff` edge at 0.6; the hex violet `#a77bff` at 0.1 under a
dashed edge for a harmful area) stay under the art, so a ward reads as a
ward from across the arena and as _this_ ward up close.

### The ward edge

`paintEdge` draws, over the generic edge, a `deep` ring 3.2 units wide
at 0.75, a `teal` ring 1.6 wide at 0.9 and an `ice` hairline 0.8 wide:
the same deep / teal / ice stack that carries the #5296 frost bands on
river ice. Ward Against Harm stands crystals on it: one every 11 units
round the circumference, 8 to 14 units tall, leaning a little outward,
each the #5296 shard (ice face, teal facet, a glint on every other).
They are drawn far side first so the near ones overlap the pool, and
they are ground: a body standing on the edge hides the one or two under
it and the ring goes on either side (row 8). Teinai's Heat has no
crystals; its edge is Searing Heat's heat-dome rim (#5283).

### The three new slow reads

Deep Freeze, Frozen Burst and Mirror of Ice are slow hexes and take the feet band of
the strikes slice (south half of the feet ellipse, after the body, the
feet shadow and an `ice` line on the rim), each with its own crystal
shape, so three stacked Water slows still read apart from Shard Storm's
jagged shards, Ice Spikes' stubby spikes and Freezing Gust's flakes:

| Hex           | Crystals                                                                               |
| ------------- | -------------------------------------------------------------------------------------- |
| Deep Freeze   | thick rounded rime: eight ice lumps 3 to 4.6 units on a 4 unit band, a second thin arc |
| Frozen Burst  | needle crystals: twelve shards 1.3 units wide, 6 to 10 tall, straight up               |
| Mirror of Ice | flat glassy panes: five, 7 to 9 units tall, 5 to 6 wide, skewed, a glint along the top |

Rust is a hex but not frost: its onBody is four flaky teal-brown
(`#4e5a44`) patches at each hand with a pale green (`#7fcfae`) rim and
brown (`#8c6a3c`) flakes lifting off them, the signet hands.

## The seven

Sizes in units; `R` is the radius (40 adjacent, 81 nearby, 109 in the
area), `c` the centre. The generic pool's alpha share is the art's
`poolShare`.

| Skill                     | Cast                                                                                                    | It lands / impact                                                                                                                                                                                                                                   | Pulse / mid-life / the hit                                                                                                                                                | Aftermath / onBody                                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Maelstrom                 | Cold mist at the hand; two pale ripples at 0.5 R and 0.3 R where it will stand.                         | Vortex: teal water (0.22) darkening to 0.6 R (0.3), three foam arms (`deep` 3.2 under `pale` 2.4 and a white core 1) spiralling 0.75 turns inward, a `deep` eye 0.22 R with a `rim` ring, ripples at 0.86 R and R; pool share 0.5.                  | Pulse, 200 ms: the arms' white cores brighten, 14 spray streaks 5 to 12 u fly off the arms along the tangent and up; a splash on each foe hit.                            | Wet sheen 1.5 s: a `wet` disc 0.95 R at 0.4 under a `rim` ring and two pale ripples, drying.                              |
| Ward Against Harm (elite) | The glyph sketches itself to 0.55 R; the crystal ring grows out from the feet.                          | The pool (share 1), the glyph (two hexagons at 0.58 R and 0.36 R, six spokes and a hub, `pale` at 0.16 or less), the edge, the crystals, eight motes rising 4 to 26 u.                                                                              | The same, calm. The motes are the only motion.                                                                                                                            | 1 s: the crystals sink to 0.4 of their height and fade to 0.6, a wet mark under each, mist off the ring, the pool to 0.4. |
| Teinai's Heat             | A warm glow r 7 at the hand with embers; an orange ring 2 wide at 0.45 R at 0.3.                        | The heat dome over the dashed harmful edge (share 0.5): a `#ffe890` fill at 0.06, a haze band 0.2 R wide at 0.9 R (0.12), the rim `#ff8a3d` 4 wide at 0.35, `#ffd23d` 1.8 at 0.7, a pale hairline; 14 shimmer ticks; 10 embers drifting to 24 u up. | Shimmer rises off each foe inside (five ticks). The rim is warm orange, never red; a friend inside is unmarked.                                                           | 1 s: the hot line goes, the haze band fades, the rim cools to `#8a4a22`, four last embers.                                |
| Deep Freeze               | Cold mist at the hand; a pale ring at 0.5 R and glitter at the target's feet.                           | 200 ms: 22 crystals flung from 0.2 R to 0.92 R (12 u), an `ice` ring 2.4 at R over a `teal` one, mist at the heart.                                                                                                                                 | The rime floor, 2 s: an `ice` disc at 0.22 with a `pale` heart 0.6 R, a `teal` ring 1.4, 18 flat shards 4 to 7 u round the fringe, 8 flakes, glitter; fading.             | OnBody: thick rounded rime (above).                                                                                       |
| Frozen Burst              | Cold mist at both hands; a `pale` ring r 22 and a `teal` ring r 16 at the feet.                         | 150 ms: the nova at 0.5 R: 16 shards 11 to 15 u pointing outward on an `ice` ring 2.2 over a `teal` ring 2.6, mist at the feet, glitter.                                                                                                            | 150 ms: the shards reach R, the rings fade to 0.5, a small shatter (six shards) on each foe inside.                                                                       | OnBody: needle crystals (above).                                                                                          |
| Mirror of Ice (elite)     | Cold mist at the hand; a pane of ice 16 u tall, 11 wide, before the caster and before the ally at once. | 150 ms: both panes shatter outward together, a white flash 0.35 R at 0.35 with an 0.14 R core, twelve shards to 0.5 R, an `ice` ring at 0.5 R round each.                                                                                           | 150 ms: the shards reach R round both centres (`ice` 1.6 and `teal` 2 rings); a foe inside both is struck once (the splash dedupes) and gets one shatter, like any other. | OnBody: flat glassy panes (above). If the ally is not among the hits, the caster's flash alone.                           |
| Rust                      | The hand mist in teal-green (`#3f9a7a`) with a brown fleck: this is not frost.                          | 300 ms: the #5296 splash in corrosion colours on the target (r 12) and smaller (r 7) on each adjacent foe: a `#3f9a7a` ring at the feet, a crown of `#7fcfae` drops, seven brown flecks.                                                            | A pit-green (`#2f4436`) mark r 11 under the target and r 8 under each adjacent foe, with a `#7fcfae` rim and a `#3f9a7a` inner ring; 1 s.                                 | OnBody: corrosion patches at the hands (above).                                                                           |

## Wards and bodies

Row 8. A body standing on the ward's edge hides what is under its disc
and nothing more: the ring and its crystals continue on both sides,
because the edge is a full circle of ground art, not a single stroke
that a body could cover. Two overlapping wards each draw their own pool,
glyph or dome, edge and crystals, with no shared state; the lens between
them shows both edges and both pools, and a body in the lens is in both.
Maelstrom's foes are "adjacent to the area": the foe in the eye and the
foe on the dashed edge are splashed, the one a body's width outside is
not.

## Light floors

River ice `#7d8a8e` and wet sand `#878472` (row 9). The pale ward pool
is the weakest thing on river ice; the crystals read by their teal facet
and the `deep` line under them, which is why the edge is a deep / teal /
ice stack and not a white line. Deep Freeze's rime floor is a few values
lighter than river ice; its `teal` ring and the flat shards carry it.
Rust's teal-green is its own on sand. Never drop the teal to save draw
calls.

## Dark floors

Training Ground grass `#353926` and the hall flagstone `#3a3834` (row
10). The crystals need no rim: their white faces carry them. The glyph at
0.16 and the motes still read. The Maelstrom's wet sheen gets the lit rim
(`#9fd6d8`, 0.9 units, 0.45 alpha) on any floor darker than it, the #5289
rule, which the renderer decides from the floor's luma as the Fire and
Air slices do. The heat dome's pale fill at 0.06 is enough to warm the
inside on flagstone; the hot line stays the brightest thing. The crowd
panel (4v4, a ward, a Teinai's Heat and a Maelstrom up) keeps every edge
a line you can stand on.

## Reduced motion

A ward is its ring and floor, still: no motes, no shimmer, no drifting
embers. The vortex is a still spiral with no spray. Impacts hold their
impact column still (the nova at half its radius, the panes' shards in
place without the fling). The aftermath columns draw as they are.

## Out of scope

Slice 9 (the Water hexes and enchantments: Ice Prison, Blurred Vision,
Teinai's Prison, Winter's Embrace, Icy Shackles, Armor of Mist, Mist
Form, Swirling Aura, Armor of Frost, Frigid Armor), the wards of other
professions (they reuse `groundAura` later), the Weakness mark on a foe
in Teinai's Heat (it is #5283's), mechanics and sound.
