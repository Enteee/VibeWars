# Map 2.0 visual research: Jungle Ruins' key elements as authored vectors (#4924)

Phase 1 of epic #4915 (§12), the study every later map-look card of the epic
is measured against. Seven elements of the proof-of-concept map, Jungle Ruins,
drawn as authored vector art: Bézier and irregular closed paths, layered fills,
clip-path edge shading, hard sun shadows from 315°
([visual-style.md](../visual-style.md) §2–§4). Nothing here is a renderer:
`apps/` is untouched, the scripts live in `scripts/assets/`.

- `4924-map2-research-sheet.png` (800×450): the seven together in one scene at
  1× (the default camera, 640 units high in 720 px), overgrown as a jungle is,
  a Dervish swinging at a foe and a strike telegraph over the floor.
  Readability check per §9.
- `4924-map2-research-compare.png` (461×1251): one row per element, today's
  rendering of the same spot on Jungle Ruins on the left, the design on the
  right, both 196×140 world units at 1×, **both under the map's outdoor
  light**. map-shot renders the map lit, and there is no unlit mode, so the
  design column is multiplied by the same light the renderer multiplies an
  outdoor point by: the ambient (`#B0BCD4` at 0.45) plus the sun (`#FFF1D6`
  at 0.55, elevation 50°), per `lightAt()`, read from the map's `lighting`
  block by the script. For Jungle Ruins that is a near-neutral 0.73. What the
  compare shows is therefore art, not exposure. The jungle's floor is dark by
  design (visual-style.md: "a dark wet floor"), and stays dark on both sides.
- The sheet is at full value, as the art is authored: the renderer lights it
  as it lights today's art. Nothing in the designs needs full brightness to
  work; the slab, wall and shore reads come from shape and shadow, which the
  multiply preserves. No renderer constraint follows for Stage 4.

Regenerate with

```sh
company heavy node scripts/assets/map-shot.mjs jungle-ruins .scratch/shot
node scripts/assets/4924-map2-research.mjs docs/art/map-2 --shots .scratch/shot
```

(inkscape and imagemagick; without `--shots` the left column is a placeholder).

## Shape language

Four rules hold across all seven, and they are what makes the designs read
better than today's at a glance:

1. **Large forms first.** A slab, a stone course, a shore band, a lobe of a
   bush is 20 to 60 units: one feature per body (§14.3). Cracks, chips,
   flecks, glints come after and never exceed a hairline or a 3-unit mark.
2. **Edges are authored, not stroked.** A slab is a quad with chiselled corners
   and one or two nicks per side; a shore is a Catmull-Rom curve, each depth
   band the same curve pushed south-east; a wall top loses stones in bites.
   Nothing is a rectangle with a texture in it.
3. **Light tells the height.** Every raised plane clips two copies of its own
   outline, one pushed south-east and drawn lit (the north-west edge lights
   up), one pushed north-west and drawn dark (the south-east edge falls into
   shade). Faces darken to their foot; a contact shadow sits under everything
   that stands; the sun's shadow is the footprint moved south-east by
   0.84 × height, hard-edged, 55 % `#080b10`.
4. **Materials meet, they do not abut.** Dirt laps over the sunk outer slabs
   of a paving; the paving breaks into loose bits in the dirt; the bank is wet
   ground, then a lap, then shallow, mid and deep water; rubble gathers where a
   wall broke; moss grows in the seam a neighbour shades.

Palette: the biome's §1 tones (ground `#232c26`, rock `#5a5c52`, clay
`#5a4a30`, vine `#545a38`), each spread into a lit and a dark shade; limestone
slabs in four greys around `#6d7362`; water the map-wide `#0e2228` family. No
hue near friend blue (200°), foe red (5°) or nature green (110°): the plants
are olive at about 70°.

## The seven elements

### 1. Stone floor

Slabs in running bond, 34 to 60 units wide, one in six a double; four shades
dealt at random with one warm slab in eight, each slab mottled by two patches a
shade apart. The bed shows in 2.6-unit seams. The north-west edge of every slab
is lit and the south-east edge dark, so each reads as a plate with thickness
rather than a tile in a grid. A third of the slabs carry one crack (a wandering
hairline with a faint lit twin south-east of it), a third lose a corner chip to
the bed, moss sits in the seams on the shaded side, and one slab is gone:
packed earth, pebbles and a tuft in its place. Today the forecourt is a baked
stone grain with seams at an even pitch; nothing in it has a shape of its own.

### 2. Dirt and grass into stone

Clay with low-contrast patches (two shades at 65 %), trodden dark marks, small
stones that get denser toward the paving. Grass is a patch at 30 % olive with
tufts of four to six blades on it, thinning toward the stone. The paving's
dirt side is not a line: its boundary wanders, the outer slabs are drawn sunk
(dirt tongues at 55 % lap over their edges), and loose flagstone bits lie half
buried a further 30 units out. Today the camp's dirt is a rectangle of a
different grain; the transition is its edge.

### 3. Water on a rocky shore

The shore is one curve; the water is five fills of that curve each pushed
further south-east: wet ground 9 units outside it, a lap tone, shallow,
mid at 16, deep at 40. No shore line is drawn (visual-style §4), yet the edge
is distinct because the tone steps, the bed's pebbles show through the shallow
at 40 %, and boulders stand on it half in the water with foam flecks where
they meet it and two ripple rings leeward. Highlights are short pale dashes on
the open water, tilted toward the sun. Reeds grow on the bank. Today the ford
is a flat teal polygon with rings.

### 4. A wall with thickness

A run with an outside corner. The top is fieldstone in courses with larger
quoins down the corner; its north and west edges carry a 2-line lit lip, the
south and east a hairline. The 28-unit face below is fieldstone in its own
darker tone, graded to half light at its foot, with moss at the damp bottom
and a 3.5-unit contact shadow on the ground. The sun's shadow of the whole L
falls east and south, which is what makes the corner read as a corner. A vine
hangs over it and a fern grows at its foot, so it belongs to its ground. Today
a wall is a top texture and a face texture with the same even courses.

Today's crop is a field of grey discs, and that is the wall: the two camp
walls are the only walls with a top and a face on Jungle Ruins (the other
wall footprints are the colonnade pillars, the court and pyramid edges, and
the bridges' timber), and each sits under a vine canopy overhang
(`west-vines`, `east-vines`, look "canopy"). The renderer draws the overhang
at its layer's height, so its leaf clumps cover the wall top and the face
and the wall is never seen. That is a finding for the next cards as much as a
comparison: an overgrown wall should show its top and its face through the
growth, as the design's vine and ferns do, not vanish under a roof of clumps.

### 5. A ruined wall

Four parts of one wall, 28, 22, 13 and 7 units high, then the foundation only:
a course wider than the wall, mostly buried, earth lapping its edges. Each
part has its own top (its tone falling toward the face's as it gets lower),
its own face, lip and shadow, and loses stones in bites along its broken side
and top. Cracks run down the tall face; moss sits in the lee of the top and at
the foot. Rubble gathers south-east of the break, where it rolled: one fallen
block with its own small face, loose stones on the exposed foundation, pebbles
thinning with distance. Today the colonnade is square posts and a vine wall of
the same even stone.

### 6. Deck edge and stair

The deck top is larger, paler slabs (the top is the lightest plane); its south
edge carries a 2-line lip over the ink edge, then a 28-unit face in stone
courses graded dark to the foot, then the deck's hard shadow offset
(+32, +32) on the ground, cut away under the stair. The stair is six treads of
11 units, each lit along its north edge and ending in a dark riser, slab seams
staggered, moss on the lower treads, grading a shade darker toward the ground;
cheek walls either side with their own lip, face and shadow; a worn pale patch
of trodden dirt at the foot. Today the stair is panel lines on a flat ramp
tone.

### 7. Rock, root, fern, bush, ground cover

Each has a silhouette you could cut from paper. The boulder is an irregular
outline with two upright facets below a lit crown and a moss patch on its
south-east shoulder, a contact shadow and a sun shadow for its height. The root
is a tapered spine with a branch, four nested strokes (shadow, dark underside,
body, lit crest), dipping under a tongue of dirt once. The fern is seven
fronds from one crown, each a midrib with five leaflets shrinking to the tip,
the sunward fronds a shade lighter. The bush is six lobes on a dark base, the
north-west lobes lit, one glint each, outlined in ink. They are grouped as
they grow: the fern in the boulder's lee. Today each is one sprite.

**The vegetation pass.** The four components alone leave the map a dry
courtyard; what makes it read as jungle is what grows between and into the
ruins, and it is one pass with three layers, large forms first. _Ground
cover_: broad low-contrast patches a shade darker and greener than the earth,
then clumps (leaf rosettes, five to eight flat leaves round a dark heart, and
tall tufts), then single blades. Its density is a weight per point: zero on
the court and its surround, one at the sheet's edges, so the cover frames the
arena and never sits under a body (§9). _Plants into the ruins_: moss and
ferns at every wall foot and in the face's shade; vines (a swaying dark stem
with alternating leaves, the sunward ones lit) over the camp wall's face, the
ruin's break and the deck edge; a hanging root in earth tones down the deck
face, so it reads as wood and not as another vine; rosettes and tufts rooted
in the bare foundation's joints; small tufts and moss in the floor's seams at
the court's rim only. _A canopy_: one tree crown hanging in from the west
edge at height 40, the sun's double shade on the ground first, a thin darker
eave along its south-east, lobes with the north-west ones lit, an ink outline,
as the overhang rule in visual-style.md has it. Every tone is the biome's
olive and clay: nothing green enough to be mistaken for a nature skill.

## Readability (§9), checked on the sheet

- The figures keep their 1.5 px ink outline and team colour; the floor under
  them varies by at most two slab shades, no highlight larger than 1.3 units.
- The telegraph (danger orange, 5 px ring, 14 % fill) is the most saturated
  thing on the sheet; no element uses its hue, nor friend blue or foe red.
- Nothing stands taller than a wall; the nature components are below body
  height and cast shadows a body can be read against.
- At a more distant zoom the hairline cracks, flecks and glints vanish first,
  the slab shapes and shadows last: the detail levels fall out of the layer
  order.

## What this means for the renderer (for the next cards)

- The whole study is about 1 200 lines of path generation seeded per element;
  the same functions, given gameplay geometry (a paving rect, a wall polygon,
  a water polygon, a deck and its transition), produce these shapes. That is
  Stage 2 (authored geometry) and Stage 4 (materials) of the epic.
- Edge shading by clipping an offset outline, graded faces, contact and sun
  shadows are four operations every raised element shares: one component
  base, not seven.
- The soft transitions all take the form "a wandering boundary, then tongues
  of the softer material over the harder one, then loose bits of the harder
  one in the softer": Stage 5 is one rule with three materials.
