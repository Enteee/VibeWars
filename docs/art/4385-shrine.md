# Shrine study (#4385)

Mock: `4385-shrine-mock.png` (800×440): the four states on a hall floor (top) and a wilds
floor (bottom), with two bodies for scale. Regenerate with
`node scripts/assets/4385-shrine-study.mjs docs/art` (needs inkscape). The mock is a guide for
`shrine-art.ts`, not coordinates. Original look: no GW1 shrine shape or name.

## The shrine

- **Plinth:** a lit stone drum, 0.5 body heights, in the biome's rock (`#4b5a70` hall, `#5b5f58`
  wilds, graded like every world material): a lighter top face, a darker right face, a dark
  `#101418` outline (§4). It is baked once per point at load.
- **Vessel:** a faceted crystal bowl on the plinth, 0.9 body heights, so the whole shrine is
  **1.4 body heights**. Neutral it is unlit grey `#2a2e34`.
- **Footprint:** radius 18 u, inside 0.35 × `CAPTURE_REACH_UNITS` (21 u). Bodies draw over the shrine (ADR-0061, #4323): a
  body in front is drawn in full; one whose feet the plinth covers (just behind it, the shrine
  is 36 u wide and 64 px tall, a body 12x46 px) draws as its team-colour silhouette at 0.8
  alpha, so it stays readable. The mock shows one behind the shrine in states 2 and 4.
- **Team shape** on the plinth's front: ● your side, ◆ foe, ▲ third, none when neutral. The shape
  is the team colour with a dark outline, 11 px across at zoom 1.

## The four states (and the burst)

1. **Neutral:** unlit vessel; the ground ring is a faint stone circle (`#8a96a8` at 0.35).
2. **Capturing:** the vessel fills from the bottom with the capturer's colour up to `progress`,
   with a bright 2 px waterline. The ring becomes a 5 px arc clockwise from the top, the
   unfilled part dim, over a dark 7 px backing. A 4 px light column (0.35) rises from the
   vessel. The capturer's shape floats above the vessel. A drain empties the vessel from the top
   and the arc shows the drain.
3. **Contested:** the vessel's fill and rim and the ring are diagonal stripes in the present
   teams' colours; a ✕ (crossed swords, white over dark) sits over the vessel. Nothing moves.
4. **Owned:** the vessel is full and rim-lit in the owner's colour with a specular streak, the
   light column stays, and a soft glow disc plus ring in the owner's colour sits just inside the
   presence ring (0.22 fill, 0.6 edge). It breathes at 2 s: vessel glow ±15 %, disc ±10 %.
5. **Captured just now:** a 0.6 s ring expands from the plinth to the presence radius, in the new
   owner's colour, fading out.

Reduced motion: steady glow, no burst, static stripes and column, exactly the state frames above.

## Readability

- Zoom 1: the shrine is ~64 px tall, the shape ~11 px, the arc 5 px: each reads without the
  others. Colour is never alone: shape, arc, stripes and ✕ carry state in a greyscale.
- Colours are `teamColour` (friend `#59c2ff`, foe `#ff7b72`, third `#f0ff40`); the neutral and
  stone tones are far from all three. Contested stripes alternate exactly the present teams.
- Over a hall or a wilds floor the arc and column contrast with the ground (the wilds' green
  `#2a3328` is far from friend blue, foe red and yellow).

## Open for the OK

- The mock draws one capturer. With three teams present the stripes cycle all three colours.
- The ✕ is drawn, not a glyph, so it needs no `t()` string.
