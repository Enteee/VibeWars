# Earth Magic wards: signature study (#5320)

Slice 12 of the signature visuals epic (#5273): the five Earth Magic
wards, all on the `groundAura` hook: Ward Against Melee, Ward Against
Elements, Ward Against Foes, Ward of Stability and Ward of Weakness.
Each is a ground effect of 109 u (in the area) with no pulses that sits
10 to 25 s in the middle of a fight. The board is
`5273-earth-wards-study.png`, drawn by
`scripts/assets/5273-earth-wards-study.mjs` on the Earth vocabulary
(`earth-study-vocab.mjs`, #5310's stone and dust, #5318's soil and
slabs), which this slice extends with the kerb, the uprights, the mud
band, the paving and the teeth. The renderer's `earth-wards.ts` reuses
`earth-strikes.ts` and `earth-areas.ts` the same way.

Four beats per ward: the cast as the stones rise (first 400 ms),
standing at 5 s, a mid-life moment (the rune cycle's next step, a block
inside, the ripples a step on, the sheen moved, the grit sifting) and the
end as the stones sink in dust (last 800 ms), where reduced motion is
also described. Then a sand-floor row, a dark-floor row and a row of
edges and overlaps. Wards are drawn at 0.9 px per unit, so a ward is
98 px to its edge and fills a panel with the caster in the middle; the
five-by-shape panel is at 0.42 and the 8v8 at 0.5.

## Family language

Earth is blunt and weighty. A ward is the ground made into a place: it
is built, it stands, it is taken down. The two things a ward must do in
a fight are show exactly where its edge is, since that decides who is
inside, and stay calm inside, so the bodies carry the frame. So every
Earth ward is an edge with almost nothing inside it.

**One kerb for all five.** The shared base is a low granite kerb, 5 to
6 u wide, sitting on the edge: the lit granite ring, a dark joint every
12 u, the `facet` line on its inside and, outside it, the dark `edge`
line with a black shadow a unit south. That shadow line is what keeps a
granite ward on a sandstone floor. Ward Against Foes alone has no kerb:
its edge is mud.

**What stands on the kerb is the skill.** The five differ by edge
shape, never by colour: a shield wall of slabs, four standing stones,
a band of churned mud, broad fitted paving, a fringe of crumbling
teeth. At 0.42 px per unit, with the same colours and the same bodies,
they are still five different things (board row 8, panel 3).

**The inside is calm.** A floor glyph carved in `crack` with the pale
lip beside it, at 0.4 alpha or less, and nothing else: no motes, no
pulse, no light. The one slow motion each ward has (a glint moving
stone to stone, ripples sinking, a sheen crossing the pavers, grit
sifting) is on the edge or under it, never on the bodies.

| role      | hex                                     | where                                                                    |
| --------- | --------------------------------------- | ------------------------------------------------------------------------ |
| granite   | `#8e877a`                               | the kerb, every slab, stone and tooth; pavers also `#837c6f` / `#978f82` |
| facet     | `#4a453c`                               | the shaded right third of every upright, the kerb's inner line           |
| edge      | `#1f1c18`                               | the line round every stone and outside every kerb                        |
| ochre     | `#c98d3c` / pale `#d9b27a`              | the lit top of every upright, grit, flecks on the kerb                   |
| dust      | `#cbb897`, rim `#e8d8b8`                | the rise and the sink; the lip beside every carved line                  |
| crack     | `#1a1410`                               | the carved glyphs, the cracks down the teeth and across the floor        |
| soil      | `#6b5338` / `#3f2f20` / `#8a6d4a`       | Ward Against Foes' mud, clods and ripples                                |
| runes     | `#b5603a` `#4e8a96` `#9aa6b0` `#c98d3c` | Ward Against Elements, 1 u strokes and one 6 u glint disc at 0.35        |
| ward pool | `#78c8ff` / `#aae1ff`                   | the renderer's own pale pool under every ward, at its share              |

No red. The only blue is the renderer's ward pool, which every ward of
every profession gets, and the bodies' own team rings. An ally ward and
a foe ward differ by shape (stone stands on the ally wards, mud and
broken teeth mark the foe wards); the friend and foe colours stay on the
bodies.

## The five

Units are GW1 units; the body is 14 u. Every ward rises over its first
400 ms (the kerb comes up from the floor, the uprights grow from a
third, a dust puff under each) and sinks over its last 800 ms the same
way back, the dust again. Under reduced motion the standing frame is
drawn for the whole life and the end is a fade.

1. **Ward Against Melee** (allies block 50% of melee). A shield wall:
   upright granite slabs 10 u wide and 13 u tall every 12 u on the
   kerb, each face lit on top, shaded on its right third, a boss on
   every other one. The crossed blades are carved faint across the
   floor, two blades of 1.1 R with crossguards. It is static once up:
   when a body inside blocks, the body's own block look is the block and
   the ward draws nothing extra. The slab wall says melee from across
   the arena.
2. **Ward Against Elements** (allies gain armour against elemental
   damage). Four standing stones at the quarter points, 12 u wide and
   26 u tall, tapering, joined by a carved groove on the kerb, and a
   four-way sigil (a diamond at 0.42 R with four spokes to the stones)
   carved faint on the floor. Each stone carries a tiny three-stroke
   rune in a muted element tint: fire, water, air, earth. One stone
   glints at a time, its rune in `rim` over a 6 u disc of its tint at
   0.35, and the glint steps to the next stone every 2 s: two clocks a
   step apart paint a different lit rune. Reduced motion: no glint
   anywhere.
3. **Ward Against Foes** (foes move 50% slower). The only one without an
   upright. A 13 u band of churned mud and clods at the edge, every clod
   edged dark, a stone in every fourth, the dark line outside the band;
   inside, the floor darkens to damp soil and three ripples sink slowly
   toward the centre, one being born at the edge as one dies at the
   middle (a third of the way round every 3 s). It reads as heavy
   ground. Its end is not a sink: the mud dries pale and fades over 1 s
   with a dotted crack line round the edge.
4. **Ward of Stability** (allies cannot be knocked down). A broad flat
   ring of fitted paving stones from 0.8 R to the edge, two courses of
   trapezoid pavers with dark joints and three dark joint rings, 22 u
   wide, and a pillar glyph carved in the centre. The most solid and
   still of the five: no motes, no grit, only a pale sheen 1 rad wide
   crossing the pavers once in 20 s. A knockdown landing on an ally
   inside draws nothing: the ally stays up.
5. **Ward of Weakness** (foes taking elemental damage are Weakened).
   A fringe of cracked, crumbling teeth: thin uprights 4 u wide and
   6 to 15 u tall every 11 u on the kerb, leaning at random, every
   fourth broken, each with a dark crack down its face. Grit sifts off
   every other tooth, a grain or two a second, and eleven fine cracks
   run inward from the edge to 0.45 R. It reads as wearing down. The
   Weakness a foe gets inside is the condition's own look, not the
   ward's.

## Sand floors

Granite on the desert's sandstone (`#5e5441`) is this slice's risk: the
granite is a shade off the floor. The kerb's dark shadow line outside and
the `edge` line round every upright carry Ward Against Melee and Ward of
Weakness there. Ward of Stability is the weakest case: flat pavers near
the floor's value read by their three dark joint rings and the outer
shadow line, and the sheen is lost, which is fine. Ward Against Foes on
wet sand (`#878472`) is the strongest edge on the board: dark mud on pale
sand. Grit vanishes on sandstone (pale on pale), which is acceptable;
nothing that decides who is inside depends on it.

## Dark floors

On Training Ground grass (`#353926`) and the hall flagstone (`#3a3834`)
the #5289 rule holds for every carved glyph and crack: the pale lip
beside each carved line goes from 0.55 to 0.9 of its alpha, the kerb
gets a lit line along its inner edge, and the uprights' tops are drawn
in `rim`. Without the rim Ward of Weakness' inward cracks sink into the
grass and the kerb's facet line is lost, though the teeth still read by
their lit tops. Soil is near the flagstone's value, so on the hall
Ward Against Foes' band is made by the clods' dark edges and a rim dot
on every other clod. The standing stones carry their own lit tops on any
floor.

## Edges and overlaps

Four bodies in, on and round a Ward Against Melee: the slabs pass behind
a body on the kerb and go on, and the kerb's line under the body still
says which side it stands on. Names and bars sit above everything
(ADR-0070). An ally's Ward Against Melee over a foe's Ward Against Foes,
60 u apart, never confuses: slabs and mud are two things, the pools add
to 0.3 where they cross, and each draws from its own seed with no shared
state. In an 8v8 with three wards up (Melee, Stability and a foe's
Foes) sixteen bodies still read: the wards are ground, the only air is
the cast's dust. No ward shakes, pulses or draws on a body.

## Reduced motion

One still frame per ward for its whole life: the shield wall, the four
stones with no glint, the mud band with its ripples still, the pavers
with no sheen, the teeth with no grit falling. The rise and the sink are
fades.

## Out of scope

Slice 13, the Earth enchantments. On-body looks for the aura statuses
the wards give (`ward-against-melee` and the rest): the ground shows
the ward. Other professions' wards. Mechanics and sound.
