# Character Rendering 2.0: how a look is judged

Every card of epic #4910 is judged here, from the same images taken the
same way (#4911, from the epic's §11). The aim is to settle whether a new
look is better with evidence, not to argue over which preview is nicer.
The principles behind the scores are in
[`visual-style.md` §9](../visual-style.md#9-characters).

## The images

One command shoots them from the game's own renderer, with the same
bake, mirroring, light and zoom a match uses:

```sh
company heavy node scripts/assets/character-sheet.mjs <look>[,<look>[,<look>]] <out-dir>
```

A look id is `<primary>[/<secondary>]`, then any of `+<height>`,
`+<build>`, `+cape`, `+emblem` (a guild emblem and a trim frame on that
cape, #5121), and a weapon id with an off-hand if any, held
instead of the starter build's (`+sword+shield`, #4919), for example
`dervish`, `warrior/monk+tall+heavy+cape` or `dervish+sword+shield`. The body colour is the team's in every
shot. For each look it writes, into `<out-dir>/<look-id>/`:

| Image            | What it shows                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------ |
| `sheet.png`      | All 16 headings (rows) × stand, contact-a, pass-a, cast (columns), ally then foe, at game zoom   |
| `four.png`       | Front, three-quarter, side and back, ally and foe, at 3×                                         |
| `silhouette.png` | The same four directions, flat black, without the badge and glyph                                |
| `zoom-light.png` | At game zoom beside today's Warrior, ally and foe, walking then casting, on a light floor (snow) |
| `zoom-dark.png`  | The same on a dark floor (Hollow Deep)                                                           |

Given two or three looks, it also writes `<out-dir>/compare.png`:
their `four` images side by side. Every image is at most 800 px on a
side. Of the 16 headings, 9 are baked and the rest drawn mirrored, as in
the game: the sheet shows them that way on purpose.

## The rubric

Score every row against the current look: **worse**, **same**,
**better** or **much better**, with one line of evidence that names the
image it comes from.

| Category    | What we want                                | Score | Evidence |
| ----------- | ------------------------------------------- | ----- | -------- |
| Silhouette  | Recognisable and distinctive                |       |          |
| Anatomy     | Natural body proportions                    |       |          |
| Clothing    | Believable construction and folds           |       |          |
| Equipment   | Properly integrated with the body           |       |          |
| Materials   | Clear visual separation                     |       |          |
| Direction   | Consistent across all headings              |       |          |
| Animation   | Components move naturally                   |       |          |
| Readability | Clear at actual game zoom                   |       |          |
| Performance | Within the existing rendering budget        |       |          |
| Reusability | Components can support multiple professions |       |          |

**Silhouette, readability and overall character quality weigh most.** A
technically impressive result whose characters still look poor fails,
whatever the other rows say. Judge readability from `zoom-light.png` and
`zoom-dark.png`, never from `four.png`.

## Materials

[`materials.md`](materials.md) holds the shading values of every
`MaterialKind` (#4914), the reference tones and the rules for the team
slot, with the swatch sheet that shows them under the game's light.

## Poses

[`poses/`](poses/) shows the PoC Dervish's component poses (#4999),
drawn straight from its definition at the bake's 21 px a radius:
`sheet.png` has the 16 headings (rows) × the stacker's 8 poses, mirrored
as the game mirrors them; `poses.png` has front, side and back in the
walk, the cast and the attack pair, `attack-a` the wind-up and `attack-b`
the strike (#4920), from `scripts/assets/4920-attack-poses.mjs`, which also
prints how far each pose stays inside the bake frame at every heading; `lying.png` the knockdown at all 16
headings (#5013): on its back it always lies across the screen, head
behind it, and shows its front, so it reads as down from every side; and
`cape-states.png` the five cape states (columns) in four directions.

## Baseline

[`baseline/`](baseline/) holds the run for today's Dervish, Warrior, Ranger,
Monk, Necromancer, Mesmer, Elementalist, Assassin, Ritualist and Paragon, the
looks the epic has to beat:

```sh
company heavy node scripts/assets/character-sheet.mjs dervish,warrior,ranger docs/art/character-2/baseline
company heavy node scripts/assets/character-sheet.mjs monk,necromancer docs/art/character-2/baseline
company heavy node scripts/assets/character-sheet.mjs mesmer docs/art/character-2/baseline
company heavy node scripts/assets/character-sheet.mjs elementalist docs/art/character-2/baseline
company heavy node scripts/assets/character-sheet.mjs assassin docs/art/character-2/baseline
company heavy node scripts/assets/character-sheet.mjs ritualist docs/art/character-2/baseline
company heavy node scripts/assets/character-sheet.mjs paragon docs/art/character-2/baseline
```

## The live Dervish

[`dervish/`](dervish/) holds the run of the Dervish as it ships (#4919),
drawn from `apps/web/src/render/character/definitions/dervish.ts`, with
a Monk-secondary, caped variant and one holding a sword and shield, drawn
at its grips without its scythe; [`dervish/verdict.md`](dervish/verdict.md)
scores it against the baseline and the #4905 and #4891 studies:

```sh
company heavy node scripts/assets/character-sheet.mjs dervish,dervish/monk+cape,dervish+sword+shield docs/art/character-2/dervish
```

## The live Warrior

[`warrior/`](warrior/) holds the run of the Warrior on the new pipeline
(#5035), drawn from `apps/web/src/render/character/definitions/warrior.ts`,
with a Monk-secondary, caped variant and one holding an axe at the
sword's grip; [`warrior/verdict.md`](warrior/verdict.md) scores it
against the baseline:

```sh
company heavy node scripts/assets/character-sheet.mjs warrior,warrior/monk+cape,warrior+axe docs/art/character-2/warrior
```

## The live Ranger

[`ranger/`](ranger/) holds the run of the Ranger on the new pipeline
(#5050), drawn from `apps/web/src/render/character/definitions/ranger.ts`,
with a Monk-secondary, caped variant and one holding a sword at the
bow's grip, the quiver kept; [`ranger/verdict.md`](ranger/verdict.md)
scores it against the baseline, and `ranger/rear-draw.png` shows the
draw and the loose from behind:

```sh
company heavy node scripts/assets/character-sheet.mjs ranger,ranger/monk+cape,ranger+sword docs/art/character-2/ranger
```

## The live Monk

[`monk/`](monk/) holds the run of the Monk on the new pipeline (#5066),
the first caster, drawn from
`apps/web/src/render/character/definitions/monk.ts`, with a
Warrior-secondary, caped variant, one holding a staff upright and one
with a wand and a shield; [`monk/verdict.md`](monk/verdict.md)
scores it against the baseline:

```sh
company heavy node scripts/assets/character-sheet.mjs monk,monk/warrior+cape,monk+staff docs/art/character-2/monk
company heavy node scripts/assets/character-sheet.mjs monk+wand+shield docs/art/character-2/monk
```

## The live Necromancer

[`necromancer/`](necromancer/) holds the run of the Necromancer on the new
pipeline (#5083), the second caster and the Monk's opposite, drawn from
`apps/web/src/render/character/definitions/necromancer.ts`, with a
Monk-secondary, caped variant, one holding a staff upright, one with a
wand and a shield, and the dark-floor zoom shot again on the Ember Pits'
basalt; [`necromancer/verdict.md`](necromancer/verdict.md) scores it
against the baseline:

```sh
company heavy node scripts/assets/character-sheet.mjs necromancer,necromancer/monk+cape,necromancer+staff docs/art/character-2/necromancer
company heavy node scripts/assets/character-sheet.mjs necromancer+wand+shield docs/art/character-2/necromancer
company heavy node scripts/assets/character-sheet.mjs necromancer out/ember --dark ember-pits && cp out/ember/necromancer/zoom-dark.png docs/art/character-2/necromancer/necromancer/zoom-basalt.png
```

## The live Mesmer

[`mesmer/`](mesmer/) holds the run of the Mesmer on the new pipeline
(#5088), the third wand-and-focus caster, a masked courtier between the
Monk's white and the Necromancer's black, drawn from
`apps/web/src/render/character/definitions/mesmer.ts`, with a
Necromancer-secondary, caped variant, one holding a staff upright, one
with a sword, and a sheet of the three casters side by side;
[`mesmer/verdict.md`](mesmer/verdict.md) scores it against the baseline:

```sh
company heavy node scripts/assets/character-sheet.mjs mesmer,mesmer/necromancer+cape,mesmer+staff docs/art/character-2/mesmer
company heavy node scripts/assets/character-sheet.mjs mesmer+sword docs/art/character-2/mesmer
company heavy node scripts/assets/character-sheet.mjs mesmer,necromancer,monk out/casters && cp out/casters/compare.png docs/art/character-2/mesmer/casters.png
```

## The live Elementalist

[`elementalist/`](elementalist/) holds the run of the Elementalist on the
new pipeline (#5156), the fourth wand-and-focus caster, open and upright
in crimson and gold with a gem floating above its brow, drawn from
`apps/web/src/render/character/definitions/elementalist.ts`, with a
Monk-secondary, caped variant, one holding a staff upright, one with a
sword, and a sheet of the four casters side by side;
[`elementalist/verdict.md`](elementalist/verdict.md) scores it against
the baseline:

```sh
company heavy node scripts/assets/character-sheet.mjs elementalist,elementalist/monk+cape,elementalist+staff docs/art/character-2/elementalist
company heavy node scripts/assets/character-sheet.mjs elementalist+sword docs/art/character-2/elementalist
magick docs/art/character-2/{baseline/elementalist,elementalist/elementalist}/four.png -gravity west -append docs/art/character-2/elementalist/before-after.png
magick docs/art/character-2/{monk/monk,necromancer/necromancer,mesmer/mesmer,elementalist/elementalist}/four.png -background none -gravity South +append -resize 1000x docs/art/character-2/elementalist/casters.png
```

## The live Assassin

[`assassin/`](assassin/) holds the run of the Assassin on the new
pipeline (#5171), the first dual-wield figure, low and close-fitted in
charcoal and red-black with a cowl, a half-mask and a dagger reversed in
each hand, drawn from
`apps/web/src/render/character/definitions/assassin.ts`, with a
Warrior-secondary, caped variant, one with a sword, one with a spear, a
sheet of the three melee figures side by side and one beside the
Necromancer; [`assassin/verdict.md`](assassin/verdict.md) scores it
against the baseline:

```sh
company heavy node scripts/assets/character-sheet.mjs assassin,assassin/warrior+cape,assassin+sword docs/art/character-2/assassin
company heavy node scripts/assets/character-sheet.mjs assassin+spear docs/art/character-2/assassin
magick docs/art/character-2/{baseline/assassin,assassin/assassin}/four.png -gravity west -append docs/art/character-2/assassin/before-after.png
magick docs/art/character-2/{warrior/warrior,dervish/dervish,assassin/assassin}/four.png -background none -gravity South +append -resize 1000x docs/art/character-2/assassin/melee.png
magick docs/art/character-2/{necromancer/necromancer,assassin/assassin}/four.png -background none -gravity South +append -resize 800x docs/art/character-2/assassin/dark.png
```

## The live Ritualist

[`ritualist/`](ritualist/) holds the run of the Ritualist on the new
pipeline (#5176), the fifth wand-and-focus caster and the one that
stands still, a knotted headwrap over a wrap-front raiment in the team's
colour, bare bangled forearms, a bone sash and apron over a straight
deep-teal skirt, drawn from
`apps/web/src/render/character/definitions/ritualist.ts`, with a
Monk-secondary, caped variant, one with a staff, one with a sword and a
sheet of the five casters side by side;
[`ritualist/verdict.md`](ritualist/verdict.md) scores it against the
baseline:

```sh
company heavy node scripts/assets/character-sheet.mjs ritualist,ritualist/monk+cape,ritualist+sword docs/art/character-2/ritualist
company heavy node scripts/assets/character-sheet.mjs ritualist+staff docs/art/character-2/ritualist
magick docs/art/character-2/{baseline/ritualist,ritualist/ritualist}/four.png -gravity west -append docs/art/character-2/ritualist/before-after.png
magick docs/art/character-2/{monk/monk,necromancer/necromancer,mesmer/mesmer,elementalist/elementalist,ritualist/ritualist}/four.png -background none -gravity South +append -resize 1000x docs/art/character-2/ritualist/casters.png
```

## The live Paragon

[`paragon/`](paragon/) holds the run of the Paragon on the new pipeline
(#5178), the second spear-and-shield-arm figure and the last of the
ten professions, a cream plume and gold wings over a bronze circlet, a
tunic in the team's colour under a gold-rimmed bronze breastplate, a
short gold-hemmed tabard, bronze armguards and sandals, its own spear
upright beside the body and the library's shield on the arm, drawn
from `apps/web/src/render/character/definitions/paragon.ts`, with a
Warrior-secondary, caped variant, one with a sword, one with a bow and
a sheet of all ten live professions in two rows;
[`paragon/verdict.md`](paragon/verdict.md) scores it against the
baseline:

```sh
company heavy node scripts/assets/character-sheet.mjs paragon,paragon/warrior+cape,paragon+sword docs/art/character-2/paragon
company heavy node scripts/assets/character-sheet.mjs paragon+recurve-bow docs/art/character-2/paragon
magick docs/art/character-2/{baseline/paragon,paragon/paragon}/four.png -gravity west -append docs/art/character-2/paragon/before-after.png
magick docs/art/character-2/{warrior/warrior,ranger/ranger,monk/monk,necromancer/necromancer,mesmer/mesmer}/four.png -background none -gravity South +append -resize 1000x out/row1.png
magick docs/art/character-2/{elementalist/elementalist,assassin/assassin,ritualist/ritualist,dervish/dervish,paragon/paragon}/four.png -background none -gravity South +append -resize 1000x out/row2.png
magick out/row1.png out/row2.png -background none -gravity West -append docs/art/character-2/paragon/professions.png
```

## The 3D study

[`3d-study.md`](3d-study.md) (#4921) builds the PoC Dervish as low-poly
3D from its own definition and renders it through the game's camera, to
weigh a 3D backend against the vector one on the rubric above:

```sh
node scripts/assets/character-3d-study.mjs
```
