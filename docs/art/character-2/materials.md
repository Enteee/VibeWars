# Character 2.0 materials: the values

The shading numbers of Character 2.0 Phase 3 (#4914, epic #4910 §7.5):
one row per `MaterialKind`, a reference tone each, and the rules a
renderer follows to turn them into a surface. `character/materials/
library.ts` copies the first table; `character/lighting.ts` reproduces
the model in "How a number becomes a shade". Nothing here is derived from
the code, so when a value changes, change it here first and regenerate:

```sh
node scripts/assets/4914-character-materials-sheet.mjs           # swatches.png
node scripts/assets/4914-character-materials-sheet.mjs --table   # the tables below
```

The light is the world's: from the north-west, `LIGHT_AZIMUTH_DEG` 315
([`visual-style.md` §2](../visual-style.md#2-light)). Nothing in a
material changes its direction.

![Swatch sheet](materials/swatches.png)

Rows: dome and cylinder at 3×, both at game zoom on a light floor (snow)
and a dark one (Hollow Deep), the tone darkened, plain and lit. The last
two rows put cloth in both team colours beside the four materials that
could compete with them.

## The values

| Material | `lit` | `dark` | `highlight` at / width / gain | `rim` | `emissive` |
| -------- | ----: | -----: | ----------------------------- | ----: | ---------: |
| cloth    |  1.14 |   0.78 | none                          |   0.1 |          0 |
| leather  |  1.12 |    0.7 | 0.2 / 0.18 / 0.12             |   0.1 |          0 |
| metal    |   1.4 |   0.55 | 0.22 / 0.16 / 0.5             |   0.3 |          0 |
| skin     |   1.1 |   0.84 | 0.32 / 0.3 / 0.06             |  0.04 |          0 |
| wood     |   1.1 |   0.72 | none                          |  0.08 |          0 |
| flat     |     1 |      1 | none                          |     0 |          0 |
| gold     |  1.35 |   0.62 | 0.26 / 0.2 / 0.45             |  0.35 |          0 |
| bone     |  1.12 |   0.72 | 0.3 / 0.26 / 0.18             |   0.2 |          0 |
| magic    |   1.2 |    0.9 | 0.5 / 0.5 / 0.25              |   0.4 |        0.7 |

Every number is a lightness multiplier in `tint`'s terms
(`vector-render.ts`): below 1 scales the channels, above 1 mixes toward
white by `k - 1`. So `lit` 1.4 is 40 % of the way to white, and `dark`
0.55 is the tone at 55 %.

- **`lit`, `dark`**: the ends of the run, at the lit contour and the
  shadow contour. Cloth, skin and wood keep the stand-in values of
  #4913; leather is lifted on the lit side so it does not vanish on a
  dark floor, and metal's hard band is replaced by a highlight.
- **`highlight`**: a specular band across the run. `at` is where it
  peaks (0 the lit contour, 1 the shadow contour), `width` its full
  extent, `gain` the lightness it adds at the peak. Metal and gold are
  the only materials where it is the loudest thing on the surface.
- **`rim`**: the alpha of a `light` stroke on the lit outer contour,
  0.12 of the shape's radius wide, at least 0.6 px, _inside_ the outline
  and never over it. It is what tells metal from pale cloth at 14 px.
- **`emissive`**: how much of the shading the surface ignores. At 0.7,
  70 % of the way from the shaded value back to the plain tone, plus a
  glow (below). Magic only.

## How a number becomes a shade

`t` runs along the light from the lit contour (0) to the shadow contour
(1). For a cylinder that is a line across it; for a dome it is the
distance from the point nearest the light. A `flat` normal takes one
value at `t` 0.5.

1. Base: `lit` to 1 over the first half, 1 to `dark` over the second,
   both linear.
2. Highlight, if any: a raised cosine of half-width `width / 2` around
   `at`, times `gain`, added.
3. Emissive: `k = k + (1 - k) * emissive`.
4. Occlusion (`shadows.ts`): multiply by `1 - (1 - 0.8) * occlusion`.
   The floor is 0.8: a crease is darker, never a different hue. Emissive
   surfaces skip this step.
5. Colour: `tint(tone, k)`. The renderer samples 16 stops and hands them
   to a canvas gradient; nothing else is computed per pixel.

Then, on top of the fill, in this order: the cast shadows that fall on
the shape, the rim stroke, the authored folds and ridges of the
definition. The 2 px `ink` outline and the 0.6 px seam stay exactly as
[`poc/design.md`](poc/design.md) has them: one treatment for every
character.

## Cast shadows and occlusion

| Value               | Number      | What it is                                                          |
| ------------------- | ----------- | ------------------------------------------------------------------- |
| cast shadow alpha   | 0.22        | flat `ink`, clipped to the receiver; the spec's ceiling is 0.35     |
| cast shadow offset  | 1.2 bake px | away from the light, so it falls south-east                         |
| cast shadow feather | 1 bake px   | its edge; 0 below 0.75 game zoom, where a blurred edge reads as mud |
| occlusion floor     | 0.8         | the darkest a fully occluded point may get, as a multiplier         |

Head on torso, arm on torso, cape under body are the three that matter;
a shadow a player cannot see at game zoom on `zoom-light.png` is not
worth its draw.

## Magic

Magic is an aura, not a strobe. Its resting `emissive` is 0.7, the
table's value, on every frame that is not a breath frame: stand, walk,
cast, all of them. Only the two breath frames of `poc-frames.ts` differ,
and that is the whole pulse:

| Frame      | `emissive` |
| ---------- | ---------: |
| `breath-a` |       0.45 |
| `breath-b` |        0.9 |

The glow is a halo of the tone past the contour, 0.3 body radii wide,
alpha 0.5 × `emissive` at the contour falling to 0, drawn under the
shape. It is clipped to the frame box: a glow that leaves the frame
bleeds into the neighbour on the atlas.

## Tones

| Material | Tone      | Swatch    | Dark      | Lit       | Sat. | Hue gap ally / foe | Rule                                                       |
| -------- | --------- | --------- | --------- | --------- | ---: | ------------------ | ---------------------------------------------------------- |
| cloth    | `cloth`   | `#7a4a2a` | `#5f3a21` | `#8d6348` | 0.49 | 178° / 20°         | n/a: no band                                               |
| leather  | `leather` | `#3a2a20` | `#291d16` | `#52443b` | 0.29 | 179° / 19°         | n/a: soft band                                             |
| metal    | `steel`   | `#9aa0a8` | `#55585c` | `#c2c6cb` | 0.07 | 12° / 150°         | n/a: grey                                                  |
| skin     | `skin`    | `#b89a84` | `#9b816f` | `#bfa490` | 0.27 | 177° / 22°         | n/a: soft band                                             |
| wood     | `wood`    | `#4a3220` | `#352417` | `#5c4736` | 0.40 | 176° / 22°         | n/a: no band                                               |
| flat     | `ink`     | `#08080a` | `#08080a` | `#08080a` | 0.11 | —                  | n/a: ink                                                   |
| gold     | `accent`  | `#e0a040` | `#8b6328` | `#ebc183` | 0.72 | 166° / 32°         | exception: trim only, never a surface wider than 2 bake px |
| bone     | `bone`    | `#e8dcc0` | `#a79e8a` | `#ebe0c8` | 0.47 | 160° / 38°         | n/a: soft band                                             |
| magic    | `magic`   | `#a8f0c0` | `#97d8ad` | `#b9f3cd` | 0.71 | 62° / 136°         | passes                                                     |

The swatches are the PoC Dervish's `DERVISH_TONES` where one exists;
they are the reference, not a rule: a character picks its own tones. Two
are new, and `ToneId` wants them: `bone` for horn, tooth and ivory, and
`magic` for whatever a profession's school glows in. Gold is the
existing `accent` tone under the `gold` material; metal is `steel` under
`metal`. A material is how a surface takes light, a tone is what colour
it is, and the two are chosen separately.

The **hue-gap rule** is the readability check, and the `Rule` column
is the script applying it (`hueCheck`; it throws on a violation that is
not a listed exception, so the table cannot drift from the rule). It
applies to a tone of HSL saturation 0.25 or more under a _loud_
material: one whose highlight `gain` is 0.25 or more, or whose
`emissive` is above 0. Such a tone keeps at least 50° of hue from both
team colours (`#59c2ff` ally, `#ff7b72` foe,
[`visual-style.md` §1](../visual-style.md#1-palette)), or its bright
patch reads as the wrong team. So:

- Cloth and wood have no band, leather, skin and bone a soft one (gain
  below 0.25): their hue is free. Bone's 38° to foe is fine because
  nothing on bone is bright enough to be mistaken for a team patch.
- Steel is grey (saturation 0.07): saturation, not hue, tells it apart,
  and the swatch sheet's team row shows it.
- Gold, 32° to foe under a loud material, is the one exception, and it
  is allowed only as trim: never a surface wider than 2 bake px. A gold
  breastplate is a foe's chest at game zoom.
- Magic passes at 62° / 136°. A profession that picks another `magic`
  tone runs the script: the table says whether it passes.
- Ink has no meaningful hue at that lightness and is left out.

If `library.ts` or a test encodes this rule, it is this rule, with these
three numbers (`HUE_RULE` in the script), and gold as the one exception.

## The team slot

`team` is still the one tone baked per side, never tinted at runtime.
Under a material it follows three rules:

- It is **cloth only**. No highlight band and no emissive on a team
  surface: a white band through the team patch reads as a third colour.
- Its `dark` never goes below 0.7. On Hollow Deep's floor an ally blue
  at 0.55 is a navy that passes for a foe's shadow.
- At least one team surface per character is a `flat` normal or a
  cylinder seen broadside, so a region of the plain tone survives at
  game zoom. A dome alone leaves no flat patch.

## What each material must read as

Checked on `zoom-light.png` and `zoom-dark.png`, never on `four.png`:

- **Cloth**: soft, matte, a slow gradient. Folds are authored (`ink` at
  0.18 to 0.3), not derived. It must not shine.
- **Leather**: darker and flatter than cloth with one restrained band;
  straps and seams are authored. It must not pass for skin.
- **Metal**: the brightest highlight and the darkest shadow of any
  material, one band and a clear rim. Two plates side by side are told
  apart by their seam, not by two highlights.
- **Skin**: the gentlest run. No visible band at game zoom; the band
  only keeps a face from reading flat at 3×.
- **Wood**: like leather without the band, warmer.
- **Gold**: metal's structure in a warm tone, with the strongest rim.
  It must read as trim, not as a second team colour (hue gap to foe 32°,
  so it is never used on a surface larger than a trim line).
- **Bone**: pale, matte, a soft band and a firm rim; told from pale cloth
  by the rim alone.
- **Magic**: flat and bright, with a halo that breathes. It is the only
  surface allowed to be lighter in shadow than the floor around it.
- **Flat**: no shading at all: folds, shadows, highlights, the badge.
