# PoC Dervish: the design (#4912)

The first character of epic #4910, drawn as authored vector geometry.
This page is the asset half of the card: what the figure is made of,
how it is lit, and what the developer's renderer has to do with it. The
definition itself is `apps/web/src/render/character/definitions/dervish.ts`
(the PoC's `poc-dervish.ts` until #4919), on
the types in `../geometry.ts`. The images here come from the
reference SVG renderer in `scripts/assets/4912-dervish-design.mjs`; the
rubric's images (`four.png`, `zoom-*.png`, `compare.png`) come from
`character-sheet.mjs` once the renderer is wired, and the verdict is
scored from those, never from these.

```sh
node scripts/assets/4912-dervish-design.mjs   # ~10 s, writes design/
```

| Image                                         | What it shows                                                                                                                   |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| [`views.png`](design/views.png)               | Front, side and rear, standing, ally then foe, at 3× the bake                                                                   |
| [`poses.png`](design/poses.png)               | Front stand, walk-a, walk-b, cast; side walk-a, cast; rear cast                                                                 |
| [`silhouette.png`](design/silhouette.png)     | The same, flat black: the shape alone                                                                                           |
| [`game-size.png`](design/game-size.png)       | Actual game size (14 px per body radius): every view in stand, walk-a, cast, ally and foe, on a snow floor and on Hollow Deep's |
| [`game-size-3x.png`](design/game-size-3x.png) | The same, magnified 3× by point sampling                                                                                        |
| [`frame.png`](design/frame.png)               | The figure at the bake's scale over the stacker's 44×75 frame, 4×: front and side, stand and cast                               |

## Shape language: a bell with a hook

Read in black ([`silhouette.png`](design/silhouette.png)) the Dervish
is three shapes: a **bell** (the robe, hem a full two body radii wide),
a **cowl** on top of it (a tall dome whose peak leans back, no neck), and
a **hook** floating above the cowl (the scythe's crescent on its upright
shaft). The Warrior is a block with a head and a shield; the Monk and
the other casters are narrower columns. None of them has the hook, and
none has the bell's width at the hem.

The crescent always sweeps **the way the figure faces**: across the
front of the dome from the viewer's left in the front view, forward in
the side view. That is a facing cue the stacker's figure does not have,
visible at game size.

The face is **dark under the cowl**: a lining-coloured opening with the
skin low in it and a brow shadow over the eyes. At game size it reads
as a shadowed face, not a flesh blob, and tells front from rear.

## Parts and layer order

Seven parts, each a designed outline (concept §4 Stage 1), in draw
order from the back. `depth` in the definition is this order.

| Depth | Group        | What it is                                                                                                                                                                                                                                                                                            | Material, tone                                            |
| ----- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| 0     | `cape`       | A short cape from the shoulders to a wavy hem at 0.34 r, team colour a shade darker than the robe, its lining showing along the bottom from behind. In front it is a dark band between shoulders and cowl; from behind it carries the team colour.                                                    | cloth `team` ×0.88, lining in `cloth`                     |
| 1     | `skirt`      | The bell: waist 0.42 r at 1.05 r up, hem 0.86 r (#5034: no wider than the legacy Warrior or Monk), a concave flare, a hem that hangs lowest at the centre front with four scallops, an accent band 0.1 r high above it, four folds and two ridges from the waist, a lit rim down the upper-left edge. | cloth `team`, band `accent`                               |
| 2     | `torso`      | Waist to sloping shoulders (0.72 r at 1.7 r), a chest ridge and a side fold, a leather belt dipping at the front.                                                                                                                                                                                     | cloth `team`, belt `leather`                              |
| 3     | `sash`       | An accent band from the left shoulder to the right hip, under the cowl's mantle. Front view only.                                                                                                                                                                                                     | cloth `accent`                                            |
| 5     | `arms`       | Wide sleeves to the elbow, bare forearms, a leather bracer at each wrist, hands as discs. The scythe hand holds the shaft at hip height; the free hand hangs, or is held out palm up for the cast.                                                                                                    | sleeve `cloth`, forearm `skin`, bracer `leather`          |
| 6     | `hood`       | The cowl: a pointed mantle over the shoulders, the dome (back, top contour leaning back, cheek coverage), a fold from the peak, a ridge on the lit side; in front, the opening, the face and the brow shadow; from behind, a seam.                                                                    | cloth `cloth`, opening `lining`, face `skin`              |
| 8     | `scythe`     | A leaning shaft from 0.46 r to 2.74 r, a leather grip at the hand, a steel ferrule, the crescent: outer edge a long cubic over the cowl, thickest a third of the way from the shaft, a bright edge along its back.                                                                                    | shaft `wood`, grip `leather`, blade `steel`, edge `light` |
| 9     | `cast-light` | Two translucent discs over the open palm. Not outlined: it is light, not cloth.                                                                                                                                                                                                                       | flat `light`                                              |

Measurements are in **character units**: feet at the origin, y up,
1 = body radius. At the bake that is 21 px, on screen at the default
zoom 14 px. `DERVISH_MEASURE` holds the few that other parts depend on.

## Tones

`DERVISH_TONES` in the definition. They are the stacker's where one
exists, so the vector Dervish and the stacked Warrior stand in one
palette (`sprite-stack.ts`, `profession-outfits.ts`); `team` is the
side's colour, friend blue `#59c2ff` or foe red `#ff7b72`.

| Tone      | Value     | Where                                            |
| --------- | --------- | ------------------------------------------------ |
| `team`    | the side  | robe, torso, cape                                |
| `cloth`   | `#7a4a2a` | cowl, sleeves, cape lining (the Dervish's brown) |
| `lining`  | `#2e1a12` | inside the cowl's opening                        |
| `accent`  | `#e0a040` | sash, hem band                                   |
| `skin`    | `#b89a84` | face, forearms, hands                            |
| `steel`   | `#9aa0a8` | blade, ferrule                                   |
| `wood`    | `#4a3220` | shaft                                            |
| `leather` | `#3a2a20` | belt, bracers, grip                              |
| `ink`     | `#08080a` | outline, folds, shadows                          |
| `light`   | `#fff4e0` | ridges, the blade's edge, the cast's light       |

Team colour covers the largest surfaces in every view, including the
rear, where the cape carries it. The cowl is deliberately not team
coloured: a brown cowl over a blue or red robe is the Dervish's
two-tone, where the Monk is one colour top to bottom.

## Light and shading

One light from 315°, the upper left (visual-style.md §2), the same the
maps use. Shading has two layers, and a renderer needs both:

1. **Material gradient.** Every filled shape takes a linear gradient
   along the light direction over its own bounds, from the tone
   lightened by `lit` to the tone darkened by `dark`, with the plain tone
   in the middle. Phase 3 (#4914) replaced these stand-in factors with
   the material system: the values and the model are
   [`materials.md`](../materials.md). `flat` is a plain fill.
2. **Authored folds, ridges and highlights.** Translucent paths in the
   definition: `ink` at 0.18 to 0.3 for a fold or a brow shadow, `light`
   at 0.14 to 0.35 for a ridge or a lit rim, 0.55 for the blade's edge.
   These are part of the design, drawn like any other shape; they are
   not derived.

Two strokes finish the figure, both the renderer's: an **outline** 2
device px wide in `ink` under all the fills (every outlined shape is
stroked once, so the union gets a 1 px rim), and a **seam** 0.6 px in
`ink` at 0.3 round every solid part, which separates cowl from torso and
sleeve from robe at game size. A contact shadow, an `ink` ellipse at
0.28 under the feet, is the renderer's too, as it is the stacker's.

## Poses

A pose is a parameter set, not a second drawing: `bob` (whole-figure
rise), `sway` (the hem's bottom shifts, the waist stays), `swing` (the
free arm about its shoulder), `tilt` and `raise` (the scythe about the
hand), `flare` (the hem), and `casting`, which swaps in the raised scythe
arm and the open palm with the light. The cape sways with the hem at
0.6 of its shift.

| Pose     | What moves                                                                                                               |
| -------- | ------------------------------------------------------------------------------------------------------------------------ |
| `stand`  | Nothing                                                                                                                  |
| `walk-a` | Bob 0.04, hem swings 0.08 to the figure's left, free arm forward 8°, scythe tilts 6°                                     |
| `walk-b` | The same the other way                                                                                                   |
| `cast`   | Scythe hand raised 0.28 and tilted 14°, so the crescent lifts; the free hand held out with the light; the hem flares 6 % |

These were Phase 1's poses. Since #4999 the figure has the stacker's
eight poses by name, plus `lying` and the attack pair `attack-a` and
`attack-b` (#4920), as joint motions that
the parts follow, with no swapped arms. See
[the poses](../README.md#poses).

## Findings

**The scythe does not fit the frame in motion.** Bounds at the bake's
scale against the stacker's 44×75 frame with the feet at y 63
(`frame.png`, and the script prints this table):

| View  | Pose   | Width px | Height px | Left | Right | Top | Fits 44×75 |
| ----- | ------ | -------- | --------- | ---- | ----- | --- | ---------- |
| front | stand  | 42       | 61        | 1    | 43    | 2   | yes        |
| front | walk-a | 44       | 61        | 1    | 45    | 2   | no         |
| front | walk-b | 44       | 63        | -1   | 43    | 0   | no         |
| front | cast   | 46       | 64        | -1   | 45    | -1  | no         |
| side  | stand  | 42       | 61        | 2    | 44    | 2   | yes        |
| side  | walk-a | 47       | 61        | 1    | 48    | 2   | no         |
| side  | walk-b | 40       | 62        | 1    | 41    | 1   | yes        |
| side  | cast   | 51       | 64        | 1    | 52    | -1  | no         |
| rear  | stand  | 42       | 61        | 1    | 43    | 2   | yes        |
| rear  | walk-a | 44       | 61        | -1   | 43    | 2   | no         |
| rear  | walk-b | 44       | 63        | 1    | 45    | 0   | no         |
| rear  | cast   | 46       | 64        | -1   | 45    | -1  | no         |

Standing, the figure fits with a pixel to spare each side and two on
top. Walking, the hem's sway and the tilted crescent cross an edge by 1
to 4 px; casting, the lifted crescent crosses the top by 1 px and the
side view's forward sweep crosses the right edge by 8 px. The #4905
study found the same with the stacked scythe and asked for 54×85. This
design wants **54×80** for the Dervish: 5 px each side for the sweep and
the sway, 5 px more on top for the lifted blade. Frame sizing is #4918;
nothing here was shrunk to fit, since the sweep is the identity.

**The cape is team colour, not brown.** The first pass had a brown cape
and the rear view was a brown blob with a blue hem: the team could not
be told from behind at game size. The figure's largest surface in every
view is now team colour; the cowl stays brown so the Dervish keeps a
two-tone.

**The head is big and the neck is gone,** on purpose. From the game's
high angle the cowl's dome is the top of the figure and the biggest
thing the eye lands on; a natural head would be a dot behind the
shoulders. The stacker's turban is the same size for the same reason.

**What the developer's renderer needs** that the stacker's
`BakeContext` does not have: `bezierCurveTo`, `quadraticCurveTo`,
`createLinearGradient` with `addColorStop`, `globalAlpha` per shape
(already there) and `lineWidth` in device px for the outline and the
seam. Nothing else; no clipping, no filters, no images. The reference
renderer in the script draws exactly the sequence above, so a canvas
port can be checked against its PNGs.

## What this is not

A modular character or an editor (concept §12). Three views were drawn
by hand; the 16-heading sheet needs the direction system of #4916, and
until then the sheet hook can show the front view for the headings
nearest south (towards the camera), the rear for north, and the side
for east, mirrored for west. Materials beyond the gradient table belong
to #4914; anchors and components to #4913.
