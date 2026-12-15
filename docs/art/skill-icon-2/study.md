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

## D extended (#5254)

The operator liked D and asked for more of it, with depth, and for an
honest price. This section adds 21 skills to the set (47 in all, every
profession at four or more; the common pool has one implemented skill with
an icon row, `resurrection-signet`, so it stays at one), a second way of
making a D icon, and **D2**, D standing on C's slab with 2.5D depth. The
script is `scripts/assets/5254-skill-icon-d-study.mjs`, run with

```sh
node scripts/assets/5254-skill-icon-d-study.mjs    # writes the d-* and zoom-d* sheets
```

It shares its helpers with #5235's script through
`skill-icon-2-study-lib.mjs` (the #5235 sheets re-render pixel-identical
from the split).

### The images

| Image                                      | What it shows                                                                                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| [`d-set.png`](d-set.png)                   | All 47, D (left) beside D2 (right) at 48 px, grouped by profession. After each name, **K** for kit-composed, **B** for bespoke. |
| [`d-sizes.png`](d-sizes.png)               | D and D2 at 24 px and 16 px, real size, 24 icons a line.                                                                        |
| [`zoom-d2.png`](zoom-d2.png)               | D2 at 24 px, 4× zoom.                                                                                                           |
| [`zoom-d2-16.png`](zoom-d2-16.png)         | D2 at 16 px, 4× zoom.                                                                                                           |
| [`zoom-d-16.png`](zoom-d-16.png)           | D at 16 px, 4× zoom, to set beside the D2 one.                                                                                  |
| [`d-bar.png`](d-bar.png)                   | The #5235 HUD bar mock (same eight skills and states, real overlays) with D and with D2.                                        |
| [`d-colour-blind.png`](d-colour-blind.png) | The D and D2 bars under the deuteranopia and protanopia matrices.                                                               |

### The 21 added skills

`warrior.decapitate` ★ (attack), `warrior.you-will-die` (shout),
`monk.martyr` ★ (spell), `monk.shield-guardian` (enchantment),
`monk.reversal-of-damage` (enchantment), `necromancer.jaundiced-gaze`
(enchantment), `necromancer.soul-leech` ★ (hex), `mesmer.distortion`
(stance), `mesmer.signet-of-midnight` ★ (signet),
`elementalist.invoke-lightning` ★ (spell), `elementalist.obsidian-flame`
(spell), `assassin.entangling-asp` (spell), `assassin.deadly-paradox`
(stance), `ritualist.ancestors-rage` (skill), `ritualist.doom` (spell),
`paragon.angelic-bond` ★ (skill), `paragon.song-of-power` (chant),
`dervish.radiant-scythe` (attack), `dervish.vow-of-silence` ★
(enchantment), `dervish.mystic-healing` (spell), `dervish.twin-moon-sweep`
(attack). With #5235's eight that is 15 elites.

### Two ways to make a D icon

**K, the kit (35 of 47).** Nothing is drawn per skill. The icon is composed
from the table row and the catalog, exactly the data today's icon uses:

- the **object** is the row's glyph, rendered as a lit material thing: a
  profession material (steel, ash wood, ivory, bone, violet silk, ember,
  dark steel, jade, bronze, sandgold, grey) as a sun gradient, a dark edge
  half a unit south-east, a white rim north-west, a hard shadow;
- the **family dressing** comes from the skill type: glass dome
  (enchantment), broken violet ring (hex), slate seal (signet), sound arcs
  (shout, chant, echo; echo also ghosts the object twice), a floor ring
  (stance, ward, nature ritual; the binding ritual adds wisps), a dark pool
  (well), a glow and rays (spell), a slash arc (attack, pet attack), drips
  (preparation), a rune circle (glyph), an aura with motes (weapon spell),
  ash puffs (item spell), a spike row (trap), a halo (form), nothing (skill);
- the modifier stays B's raised button, in the same material.

The dressing colours are the type colours of `icon-kit.mjs`, so they agree
with the type badges. A glyph the vocabulary already has is enough: the
glyph table has 1070 distinct glyphs for 1236 rows, so this is not a closed
vocabulary of motifs but the same per-skill glyph, lit.

**B, bespoke (12 of 47).** A one-off drawing: #5235's four (fireball,
protective spirit, empathy, hundred blades) and eight new (barbed trap,
well of suffering, invoke lightning, death blossom, union, defensive
anthem, avatar of grenth, resurrection signet), one per remaining
profession. Each is its own original from the same vocabulary, nothing
copied. A bespoke icon declares the silhouette that stands up in D2
separately from its picture, so the glass dome of protective spirit stays
glass while its figure takes depth.

Does the kit reach D's quality? **At 48 px, nearly.** Set the kit's
`shield-guardian`, `signet-of-midnight`, `martyr` or `twin-moon-sweep`
beside the bespoke `union` or `defensive-anthem` on `d-set.png`: the kit
icons are lit objects with a family and a material, and they read as one
family with the bespoke ones. What the kit cannot do is tell a story the
glyph does not already tell: `well-of-suffering` as a kit icon is a skull
on a pool, as a bespoke one it is a skull rising out of the pool;
`invoke-lightning` as a kit icon is a lit bolt, as a bespoke one a bolt
leaving a cloud. The gap is composition, not finish. Where the glyph is
already a picture (a flask, a cross, a shield, chevrons, an eye, an
hourglass) the kit is as good as a drawing; where the glyph is a diagram
of an effect (`martyr-gather`, `ritual-cycle`, `bone-minions`) the kit
makes a lit diagram, and only a drawing would make a picture.

### D2, the depth

D2 puts the picture on C's slab (lit top, bright north lip, three-unit
darker south face, `visual-style.md` §3) and extrudes the object by 2.2
units: stepped copies of its silhouette south in a dark profession-tinted
side colour, under the lit top, with a hard shadow south-east by the 50°
sun (0.84 of the height, so the shadow clears the front face). The family
dressing stays flat on the slab, the dome stays glass over it, the modifier
becomes C's raised button. No filter, no blur: linear and radial gradients,
clip paths and copies only.

Read it off `zoom-d2.png`: at 24 px the extrusion is a visible dark lip
under every object and the slab reads as a slab. At 48 px (`d-set.png`) it
is the best-looking of the icons in this folder.

### The numbers

Measured on the 47, raw and gzipped SVG as written, times 1237. Today's
`A` line is the committed files for the same 47.

| Variant      | icons | per icon raw | per icon gzip | all 1237 raw | all 1237 gzip | vs A (gzip) |
| ------------ | ----: | -----------: | ------------: | -----------: | ------------: | ----------: |
| A · today    |    47 |        896 B |         403 B |      1083 KB |        487 KB |          1× |
| D · kit      |    35 |       3606 B |         797 B |      4357 KB |        963 KB |        2.0× |
| D · bespoke  |    12 |       2421 B |         712 B |      2924 KB |        860 KB |        1.8× |
| D2 · kit     |    35 |       6290 B |         870 B |      7598 KB |       1051 KB |        2.2× |
| D2 · bespoke |    12 |       4600 B |         815 B |      5557 KB |        985 KB |        2.0× |

The kit's raw size is three copies of the glyph markup in D and nine in
D2; a `<symbol>` with `<use>` in `icons.mjs` halves the raw numbers and
leaves gzip about where it is. Gzip is what the wire carries.

Hours of agent work to cover the catalog:

| Path                                | All 1237                          | Elites only (about 300)            | What it is                                                                                                                                                          |
| ----------------------------------- | --------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D kit                               | 12 to 16                          | same (it is one pipeline)          | Materials, 20 family dressings and the object emitter in `icons.mjs`; one contact-sheet review of all 1237 at 48 and 16.                                            |
| D kit + bespoke where the kit fails | 12 to 16, plus 0.5 h per drawing  | plus 20 to 40 drawings: 10 to 20 h | The study's ratio is 12 bespoke in 47, but those were chosen to be drawn; a real pass would draw the elites and the diagram glyphs, 150 to 250 skills, 75 to 125 h. |
| D bespoke for all                   | 500 to 650 (#5235's number holds) | 120 to 160                         | A drawing per skill, reviewed one by one.                                                                                                                           |
| D2 on top of any of the above       | +4 to 6                           | same                               | The slab and the extrusion are generic; a bespoke drawing adds its stand-up silhouette, five minutes each.                                                          |

How a new skill gets an icon:

- **kit**: one row in `skill-icon-table.mjs`, as today; the type comes
  from the catalog. Nothing else.
- **bespoke**: a drawing, plus its silhouette for D2, plus a row anyway
  (the pipeline needs the glyph for the places the kit still serves).
- **D2** adds nothing per skill beyond the bespoke silhouette.

### Legibility

- **48 px (the bar, the tooltip, the build editor).** D and D2 both read,
  D2 better: the slab and the lip give every icon the same ground, and the
  kit and the bespoke icons sit together as one set.
- **24 px.** D reads throughout. D2 reads throughout, with the side wall
  visible as a dark edge; the dome, the ring and the seal survive.
- **16 px.** `zoom-d-16.png` and `zoom-d2-16.png` side by side. D at 16 px
  holds for the open glyphs (sword, cross, flask, chevrons, eye, hourglass,
  shield, orb) and for the bespoke icons with one big shape (fireball,
  resurrection signet, barbed trap, avatar of grenth); it turns to texture
  on the diagram glyphs (`martyr`, `edge-of-extinction`,
  `way-of-the-assassin`, `splinter-weapon`, `aggressive-refrain`). **D2 at
  16 px does not hold** for about a third of the set: 2.2 units of wall is
  nearly two pixels, it fills the counters of `union`, `protective-was-
kaolai`, `energy-surge`, `plague-signet` and every diagram glyph, and the
  dome icons become a teal arch over a dark lump. What is shown there
  instead is the question for the follow-up card: plain D (its 16 px
  raster is D without the wall, legible on two thirds) or B (legible on all,
  #5235). A second generated set costs no art, one more pass of
  `icons.mjs` and a second folder: about +0.9 MB gzipped if it is D, +0.4 MB
  if it is B, and the UI picks the folder by the size it draws at.
- **Colour-blind** (`d-colour-blind.png`): no worse than A, B or C. The
  profession still rides on the plate hue, which collapses the same way
  under both simulations in every variant; the type dressing is shape
  (dome, ring, seal, arcs), the elite frame is a double line, the hotkey is
  a numeral. The depth adds nothing that depends on hue.
- **Overlays** (`d-bar.png`): the hotkey sits on the lit top, the cooldown
  sweep and its number cover the whole slot, the disabled dim is a whole-
  slot opacity, so none of them meet D2's darker face at a disadvantage.
  The adrenaline modifier button sits on the face and still reads.

### Recommendation

**D kit, with D2 depth, bespoke only for the elites and the diagram
glyphs; a plain-D (or B) 16 px set for the small views.** The kit gets the
whole catalog to the illustrated look for the price of B's pipeline work
plus a week, with a new skill still one table row. D2 is the version that
earns the "2.0" at the sizes where a player looks at an icon, and it is
generic, so it costs nothing per skill. The bespoke drawings go where they
buy the most: the ~300 elites, which a player reads as the headline of a
build, and the diagram glyphs the kit cannot turn into a picture.

**The one most likely risk:** the small views. D2 fails at 16 px and D is
only two-thirds there, so this path commits the UI to two sets of icons
(one by size), where A, B and C are one. If the operator wants one set
everywhere, the answer is B, as #5235 said; D in any form is a 48 px
decision.
