# Character 2.0: the PoC Dervish as low-poly 3D, against the vector backend

Study for #4921 (epic #4910 §5 and §14): the same character as #4913's
PoC, built as actual 3D geometry from its own `CharacterDefinition`,
rendered offline through the game's camera and sun, and judged on the
[rubric](README.md#the-rubric) beside the vector PoC. Nothing here ships:
the script is `scripts/assets/character-3d-study.mjs`, and it is run with

```sh
node scripts/assets/character-3d-study.mjs    # writes 3d-study/
```

It needs no dependency. The TypeScript definition is loaded through the
study's own resolve hook, the rasteriser is a software one in plain JS,
and the PNGs are written with node's zlib.

## The images

All in [`3d-study/`](3d-study/). The vector PoC's run is
[`poc/dervish-poc/`](poc/dervish-poc/) (#4971, #4913).

| Image                                       | What it shows                                                                                                                                 |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [`compare.png`](3d-study/compare.png)       | The vector `four` (left) beside the 3D one (right): front, three-quarter, side, back at 3×, ally and foe.                                     |
| [`four.png`](3d-study/four.png)             | The 3D four alone.                                                                                                                            |
| [`sheet.png`](3d-study/sheet.png)           | All 16 headings (rows: h0..h7 in the left block, h8..h15 in the right) by ally stand, walk-a, cast and foe stand, walk-a, cast, at game size. |
| [`silhouette.png`](3d-study/silhouette.png) | The four, flat black.                                                                                                                         |
| [`floors.png`](3d-study/floors.png)         | Standing, walking and casting on a light and a dark floor, at 2× and at game size.                                                            |
| [`study.json`](3d-study/study.json)         | The numbers below.                                                                                                                            |

![compare](3d-study/compare.png)

## How the 3D figure was built

**From the definition, where the paths allow it.** Every part that is
round in life is a **lathe** of its own front-view path: the path's
half-width at each height is the radius there. That gives the robe's
bell and hem band, the torso, the belt, and the hood's mantle and dome
their exact drawn proportions without a second source of truth. Flat
parts (cape, sash, scythe blade) are **extruded** from their path. Limbs
and the scythe's shaft are **tubes between ADR-0068's anchors**, with
radii read from the path bounds. The skeleton is the definition's
attachments, posed by the same `posedAnchors`; the pose transforms (robe
sway and flare, arm swing, scythe tilt) are applied as 3D deformations
with the definition's own numbers. The three directions become one mesh
turned by `turned()`.

**What the definition cannot say.** Two things had to be added by hand,
and a 3D backend would need them in the data:

1. **Which ends of a shape are open.** Every horizontal ring is drawn as
   the ellipse the camera sees (camera.ts), so a hem's near rim hangs
   `0.82 × r` below its side points and a neck's far rim rises as much
   above. The lathe has to trim those rims, but a round cap (the hood's
   peak) is the same curve on paper as a far rim. One bit per end,
   `open | closed`, decides it; the study passes it per part.
2. **Which shapes are surfaces and which are marks.** 21 of the PoC's
   shapes are authored shading: folds, ridges, seams, the blade's glint,
   all `flat` ink or light at an alpha. They are dropped; in 3D the light
   does that work, and it does less of it (see Clothing below).

Also by hand, because the 2D views do not say: the mantle and dome are
open at the front so the face shows, the cast's left hand comes in front
of the chest, and the hood's face is a sphere at the head anchor.

**Camera and light.** The projection is `camera.ts`: floor in plan,
heights 1:1, round sections squashed by `VIEW_SQUASH`. Depth for hidden
surfaces is the distance along the view the squash implies (asin 0.82,
about 55° down). The sun is visual-style.md §2's: from the north-west at
315°, 50° up, ambient 0.45 and sun 0.55, quantised to the vector
backend's three bands per material (`MATERIAL_SHADING`'s `lit` and `dark`
tints). The ink outline is the vector backend's: one ring round the
silhouette, plus creases where one part ends in front of another.

**The frame.** 62×88 at 21 px per body radius, feet at (31, 68), the PoC
frame of #4971. Nothing in the 3D render pushes past it: the deepest
hem dips the same `0.82 × r` as the drawing, because it is the same
camera. The per-team bake and the frame anchor are untouched: a team is
one tone in the palette, a frame is one PNG with the feet where the atlas
expects them. The output could feed `StackAtlas` unchanged.

## The numbers

Measured by the script on the asset-designer box (JS, one thread).

| Number                                                       | Value                  |
| ------------------------------------------------------------ | ---------------------- |
| Triangles, stand / cast                                      | 2 524 / 2 620          |
| Shading marks dropped                                        | 21                     |
| Mesh build, all four poses                                   | 51 ms                  |
| Render, the atlas set (9 headings × 4 poses), 4× supersample | 0.9 to 1.1 s per look  |
| Render, the atlas set, no supersample                        | 180 to 250 ms per look |
| Render, all 64 frames of a look, 4× supersample              | 1.5 to 2.0 s           |

For comparison, #4917's legacy baseline for the stack is **35 ms per
look** and **1.36 s for a 16-player roster**, measured in the browser
on a canvas. A software 3D rasteriser is 5× to 30× over that per look
before the roster is multiplied in. A 3D backend that meets the ceiling
needs the GPU: a WebGL pass that draws the mesh into the atlas texture.
That is not hard, but it is the infrastructure the epic's §5 lists as
the first disadvantage, and it is a second renderer to keep alive next
to the canvas one.

## The rubric

Scores are the 3D figure against the vector PoC (`poc/verdict.md`), not
against today's stack.

| Category    | What we want                                | Score       | Evidence                                                                                                                                                                                             |
| ----------- | ------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | worse       | `silhouette.png`: a rounded two-lobe shape, head on body. The scythe is a hairline; the drawing's crescent and hood peak are gone, because a true cowl and blade are thin from above.                |
| Anatomy     | Natural body proportions                    | worse       | `compare.png`: the drawn numbers lathed give a short, wide figure. From 55° up the top of the hood is a disc that covers the shoulders; the elevation the artist drew shows chest and face instead.  |
| Clothing    | Believable construction and folds           | worse       | `four.png`: the mantle, belt and hem band are there, but the robe is a faceted cone. The 21 authored folds and ridges were most of what read as cloth, and the light does not replace them at 62 px. |
| Equipment   | Properly integrated with the body           | better      | `sheet.png`: the scythe sits in the right hand at every heading, swings with the arm and lifts for the cast, from one definition. The vector draws it three times and mirrors.                       |
| Materials   | Clear visual separation                     | same        | `floors.png`: team cloth, brown hood, gold band, leather belt, steel blade, with the same tints.                                                                                                     |
| Direction   | Consistent across all headings              | much better | `sheet.png`: sixteen headings from one mesh, no snap between views, the scythe and cape on the right side at each. This is what the vector PoC was marked worse on.                                  |
| Animation   | Components move naturally                   | better      | The walk swings the arms about the shoulders in 3D and the robe sways by the pose's number; the cast raises the hand and the scythe follows. Any new pose is joint angles, not three drawings.       |
| Readability | Clear at actual game zoom                   | worse       | `floors.png`, bottom row: the team colour and the hood read, but the figure is a blob with a lid. The vector PoC's hood opening, hands and hem trim are each a mark; here they are shaded facets.    |
| Performance | Within the existing rendering budget        | worse       | Software: about 1 s per look against a 35 ms ceiling. A GPU path would pass but has to be built.                                                                                                     |
| Reusability | Components can support multiple professions | same        | The same slots and anchors drive it (it is built from them). A new profession is new paths either way, plus the open/closed bits.                                                                    |

## Weighing §5

What 3D delivers, it delivers completely: **direction** and **equipment
placement** are solved by construction, and **animation** gets a real
basis (joint angles on ADR-0068's anchors). Light and shadow are
physically right. These are exactly the rows the vector PoC was marked
worse or same on in `poc/verdict.md`.

What it loses is what the operator liked: the **silhouette** and the
**hand-drawn read**. At 62×88 the figure is about 40 px wide; the
drawing spends those pixels on a hood opening, a face, a crescent, hands
and a trim line, and the lathe spends them on shaded facets of a cone.
Three bands of light cannot say "cloth" at that size the way four
authored folds do. And the game's camera is steep: a true 3D hood is a
lid from 55° up, where the drawing cheats and shows an elevation. The
cheat is the style. "Low-poly looking generic" (§5) is not a risk, it is
the result, and more polygons would not fix it, because the problem is
the absence of marks, not the facets.

The rubric weighs silhouette, readability and overall quality most.
On those, 3D loses to the vector PoC. On direction and animation it wins,
and those are real problems the vector backend still has to solve
(#4916).

## Recommendation

**Vector, with the hybrid door kept open at the data level.**

- Ship the vector backend (#4913 onward). It is the look the operator
  approved, and the 3D render says the look is in the authored marks,
  which a mesh does not carry.
- Solve direction the way #4916 already plans, with derived geometry,
  not with a 3D backend. The study shows the two things that would make
  derived views possible from the current data: the lathe profile is
  already in the paths, and the rings already carry the camera's squash.
  A `revolve` hint on round components (and the `open | closed` bit per
  end) would let #4916 turn a front path through sixteen headings
  without a renderer change.
- Keep a hybrid as a possibility for later, not a plan: 3D for the
  parts that suffer most from view snapping (a held weapon, a cape) over
  a vector body. Nothing in `CharacterDefinition` prevents it: the
  anchors are 3D already, and a component could carry a mesh instead of
  paths. Do not build it until a profession's weapon actually fails the
  turn test in #4916.
- Do not pursue a full 3D backend. It would cost a WebGL atlas pass and
  a second renderer, to arrive at a figure the rubric scores below the
  one we have.

The architect records the decision as an amendment to ADR-0068.
