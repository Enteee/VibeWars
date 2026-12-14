# Skill icons 2.0: can the composed icon take the Character 2.0 / Map 2.0 light?

Study for #5235, operator request. The question: can the skill icons reach
the bar of Character 2.0 and Map 2.0 (code-drawn, layered, lit from the
north-west, `visual-style.md`) without losing what the composed system
gives us: one table row per skill, a closed glyph vocabulary, whole-pixel
strokes sharp at 16, 24 and 48 px, colours baked in for Phaser. Nothing
here ships. The script is `scripts/assets/5235-skill-icon-2-study.mjs`,
run with

```sh
company heavy node scripts/assets/5235-skill-icon-2-study.mjs   # writes docs/art/skill-icon-2/
```

It reads `icon-kit.mjs`, `glyph-table.mjs` and `skill-icon-table.mjs`
read-only and changes no shipped icon.

## The images

All at most 800 px a side.

| Image                                  | What it shows                                                                                                                                                                                                                                             |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`variants.png`](variants.png)         | The 26 skills, one row each, A B C D side by side at 48 px (the skill bar's size).                                                                                                                                                                        |
| [`sizes.png`](sizes.png)               | Every variant at 24 px and 16 px, real size, no smoothing tricks, the whole set in a row.                                                                                                                                                                 |
| [`zoom-a.png`](zoom-a.png) … `zoom-d`  | One sheet per variant: the 24 px and the 16 px raster at 4× zoom, so the pixels are visible.                                                                                                                                                              |
| [`bar.png`](bar.png)                   | Eight HUD slots per variant with the real overlays from `styles.css` / `hud.ts`: hotkey, elite double frame, cooldown sweep with seconds, no energy, casting, hover, recharging elite, adrenaline. D fills its four skills into slots 1 to 4, A the rest. |
| [`colour-blind.png`](colour-blind.png) | The A, B and C bars under a deuteranopia and a protanopia matrix (the matrices of #2811).                                                                                                                                                                 |

## The set

26 skills: every profession, the common pool, every `SkillType` in
`packages/game-core/src/skills/types.ts` at least once (21 types), eight
elites (marked ★). The same ids in every variant.

| Profession   | Skills (type)                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Warrior      | `frenzy` (stance), `hundred-blades` ★ (skill), `charge` ★ (shout)                                                      |
| Ranger       | `brutal-strike` (pet-attack), `barbed-trap` (trap), `edge-of-extinction` (nature-ritual), `apply-poison` (preparation) |
| Monk         | `orison-of-healing` (spell), `protective-spirit` (enchantment)                                                         |
| Necromancer  | `well-of-suffering` (well), `plague-signet` ★ (signet)                                                                 |
| Mesmer       | `empathy` (hex), `energy-surge` ★ (spell)                                                                              |
| Elementalist | `fireball` (spell), `glyph-of-lesser-energy` (glyph), `ward-against-melee` (ward)                                      |
| Assassin     | `death-blossom` (attack), `way-of-the-assassin` ★ (stance)                                                             |
| Ritualist    | `splinter-weapon` (weapon-spell), `union` (binding-ritual), `protective-was-kaolai` (item-spell)                       |
| Paragon      | `go-for-the-eyes` (shout), `aggressive-refrain` (echo), `defensive-anthem` ★ (chant)                                   |
| Dervish      | `avatar-of-grenth` ★ (form)                                                                                            |
| Common       | `resurrection-signet` (signet)                                                                                         |

D draws four of them: `hundred-blades`, `protective-spirit`, `empathy`,
`fireball`.

## The variants

The sun is the world's: from the north-west, so every gradient runs light
top-left to dark bottom-right and every shadow falls south-east, hard-edged,
55 % of `#080b10`. Nothing uses an SVG filter: B and C are built from
linear and radial gradients, clip paths and stacked copies, all of which
the browser's SVG rasteriser bakes, so Phaser gets the same pixels as the
DOM. No GW1 art is copied or traced; every glyph is the vocabulary's own.

### A, today

The committed SVG, untouched: flat profession tile, one glyph from the
table in casing ink, optional modifier disc, type badge, elite double
frame. Baseline for every comparison.

### B, lit layers

Same composition, same table row, same glyph markup. Each layer is given
form:

- **plate**: a sun gradient (1.4× light to 0.66× dark of today's tint), a
  one-unit bright lip top-left and a dark lip bottom-right, made of two
  clipped copies of the plate itself;
- **profession mark**: stamped into the plate (a shadow copy and a faint
  lit copy), so the owner reads even where the hue is ambiguous;
- **glyph**: a hard cast shadow one unit south-east, a white rim half a
  unit north-west, and the ink becomes a white-to-steel sun gradient;
- **modifier disc**: a raised lit button with its own shadow.

The glyph path is unchanged, so every stroke stays on today's whole-pixel
grid and the 16 px raster is the same shape as A's with a shadow under it.

### C, 2.5D glyph

The plate is a slab seen from the game's view: a lit top, a bright lip
along the north edge, a three-unit darker front face along the south
edge (`visual-style.md` §3: lip > top > face). The glyph is a small
extruded object standing on the slab: 2.4 units of side wall (copies of
the glyph stepped south in a dark profession-tinted ink) under a lit top
copy, and a hard shadow thrown south-east by the 50° sun. The modifier
disc is a raised button on the slab. Same table row, same glyph markup.

### D, illustrated

One richer, hand-drawn picture per skill, on B's lit plate, for four
skills only: a fan of blades, a figure under a dome, a figure inside a
broken ring, an orb with a tail. Each is its own drawing: no vocabulary,
no table row beyond the type and the elite flag. It is here to price what
hand work buys, not as a candidate for all 1237.

## The numbers

Bytes are the SVG as written, raw and gzipped, measured on the set and
multiplied out to the 1237 committed icons. Today's folder is 5.0 MB on
disk because of the file-system block size; the sum of the files is the
`A` line.

| Variant             | per icon raw | per icon gzip | all 1237 raw | all 1237 gzip | vs A (gzip) |
| ------------------- | -----------: | ------------: | -----------: | ------------: | ----------: |
| A · today           |        863 B |         395 B |      1043 KB |        477 KB |          1× |
| B · lit layers      |       2889 B |         717 B |      3490 KB |        866 KB |        1.8× |
| C · 2.5D glyph      |       5626 B |         837 B |      6796 KB |       1012 KB |        2.1× |
| D · illustrated (4) |       2180 B |         675 B |      2634 KB |        815 KB |        1.7× |

C's raw size is the extrusion: six stepped copies of the glyph markup.
Both B and C would shrink by a third if `icons.mjs` emitted the shadow and
the sides as `<use>` of one `<symbol>` instead of copies; the study keeps
copies so the numbers are the honest upper bound.

Cost, in hours of agent work, to take the variant to all 1237:

| Variant | How                                                                                                                                                                 | Hours                                              |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| B       | Change the plate, glyph and modifier emitters in `icons.mjs`; regenerate; review the 1237 on contact sheets at 16 and 48 px.                                        | 8 to 12, procedural                                |
| C       | As B, plus the slab and the extrusion; then a thin-stroke glyph variant for every glyph whose counters fill at 16 px (about a fifth of the vocabulary, by the set). | 16 to 24 procedural, plus 20 to 30 glyph fixes     |
| D       | A drawing per skill at roughly half an hour each, with no vocabulary to lean on; reviewed one by one.                                                               | 500 to 650 for all; 120 to 160 for the elites only |

How a new skill gets an icon:

- **A and B**: one row in `skill-icon-table.mjs` (profession, glyph,
  modifier, type, elite). Nothing else changes.
- **C**: the same row, plus a check that the glyph's extrusion keeps its
  counters at 16 px; a glyph that fails needs a thin-stroke sibling in
  `glyph-table.mjs`.
- **D**: a hand drawing per skill, and a reviewer who knows the vocabulary
  to keep it from drifting.

## Legibility and colour

Read these off `zoom-*.png` and `sizes.png`.

- **A, 16 px**: the baseline every glyph was tuned for. Reads.
- **B, 16 px**: reads as A does. The shadow becomes a one-pixel dark edge
  south-east of each stroke, which if anything separates the glyph from the
  plate better on the light plates (Monk, Ritualist). The plate relief
  survives as a lighter top-left corner. The profession stamp disappears,
  which is fine: it is a 48 px cue.
- **C, 16 px**: fails on the glyphs with small counters. `union`'s rings,
  `resurrection-signet`'s ankh, `splinter-weapon`'s shards and
  `protective-was-kaolai`'s urn fill in, because 2.4 units of side wall are
  nearly two pixels at that size. Open glyphs (sword, cross, shield, flask,
  chevrons) still read. At 24 px every glyph reads and the extrusion is
  visible; at 48 px it is the best-looking of the three.
- **D, 16 px**: the orb and the dome read; the fan of blades and the broken
  ring become texture. Hand art does not escape the grid.
- **Colour-blind**: identical across A, B and C. Under both simulations the
  red, orange and green plates (Elementalist, Paragon, Ranger, Necromancer)
  collapse toward gold and olive in every variant, as they did in #2811; the
  profession is then carried by the type badge shape, the elite double
  frame, the hotkey and the glyph itself, none of which lean on hue. B and
  C add nothing that depends on colour, and take nothing away. B's relief
  is a small extra non-colour cue for the plate edge.

Profession and type stay distinct without colour alone in every variant:
the type badge is a shape, the elite frame is a double line, and the glyph
vocabulary is per profession.

## Recommendation

**B, lit layers.** It is the only variant that reaches the 2.0 look at 48
px (the bar, the build editor, the tooltip) while leaving the 16 px raster
the shape the glyphs were tuned for, and it costs one day of pipeline work
and no new art: every one of the 1237 rows regenerates, and a new skill is
still one table row. The bundle grows to 1.8× gzipped, which is 390 KB
across all icons, and a `<symbol>` for the shadow copy takes a third of
that back.

C is the better-looking icon at 48 px and the worse one at 16 px, and the
fix for 16 px is a second glyph vocabulary. If the operator wants C, the
honest version is C at 48 px and B below, which is two generated sets and
double the bytes, so the study does not recommend it. D is priced, not
proposed: at half an hour a skill it is a quarter-year of work for icons
that are not more legible than B.

**The one most likely risk of B**: the gain is real at 48 px and small at
24 px, the size the skill library, the party window and most lists use.
Seen there, B is A with a shadow. If the operator's bar is "every view
looks 2.0", B clears it on the skill bar and the tooltip and only just
elsewhere, and no variant on a 24-unit grid will do much better: the
light needs pixels to live in.

Phaser: nothing in B or C needs a filter or a blur, so there is no
fallback to design. If a later pass wants a soft shadow, it is a second
offset copy at lower opacity, never `feGaussianBlur`.
