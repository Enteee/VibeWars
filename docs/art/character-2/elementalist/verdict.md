# Character 2.0, Phase 6.6: the verdict on the live Elementalist

The Elementalist built from components (#5156,
`apps/web/src/render/character/definitions/elementalist.ts`), the fourth
wand-and-focus caster and the one that stands open, scored against
today's stacked Elementalist in [`../baseline/`](../baseline/), with the
rubric from [`../README.md`](../README.md).

```sh
company heavy node scripts/assets/character-sheet.mjs elementalist,elementalist/monk+cape,elementalist+staff docs/art/character-2/elementalist
company heavy node scripts/assets/character-sheet.mjs elementalist+sword docs/art/character-2/elementalist
magick docs/art/character-2/{baseline/elementalist,elementalist/elementalist}/four.png -gravity west -append docs/art/character-2/elementalist/before-after.png
magick docs/art/character-2/{monk/monk,necromancer/necromancer,mesmer/mesmer,elementalist/elementalist}/four.png -background none -gravity South +append -resize 1000x docs/art/character-2/elementalist/casters.png
```

| Image                                                | What it shows                                                                      |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [`before-after.png`](before-after.png)               | Today's Elementalist (`baseline/elementalist/four.png`) above the live one         |
| [`elementalist/`](elementalist/)                     | The live Elementalist's full sheet: wand and focus baked in                        |
| [`elementalist-monk-cape/`](elementalist-monk-cape/) | With a Monk secondary and a cape over the robe                                     |
| [`elementalist-staff/`](elementalist-staff/)         | Holding a staff upright in the wand hand (the `mark` path)                         |
| [`elementalist-sword/`](elementalist-sword/)         | A sword in the wand hand, the focus kept                                           |
| [`casters.png`](casters.png)                         | The four casters' four views side by side: Monk, Necromancer, Mesmer, Elementalist |
| [`compare.png`](compare.png)                         | The first three runs' four views side by side                                      |

## The shape

An upright, open figure whose cloth flows up and out, the fourth answer
among the casters: the Monk is a soft closed column, the Necromancer
leans in, the Mesmer is narrow and flared at its edges, and the
Elementalist stands level and open at the chest and the arms. Light,
bare shoulders of 0.46 radii (`ELEMENTALIST_MEASURE.shoulder`), no
mantle and no puff, over a waist of 0.32, and a long robe to the shin
whose hem at 0.58 is the widest line on it. The robe is split up the
front to the hip into two panels that part over an open stance of 0.2
and swing after the legs at each stride. Bare pale shoulders and upper
arms carry long gloves from the elbow down, with gold cuffs and armlets;
a deep open neck sits under a thin gold torc. The robe and the gloves
are the team's colour, the one caster whose body carries it: fire is in
the trim, a deep crimson (`#8e2630`) chest sash, waist wrap, hem band,
sash ends and shoulder caps, with a gold-cream lining that shows where
the panels part and gold metal. The first cut had a crimson robe with
the team on the sash alone, and QA sent it back (PR 5167): an allied
Elementalist read as a red figure, and a foe's red sash vanished into
the crimson. Body in the team's colour, fire in the trim, is the fix.
The head is carried level over the bare neck, and GW1's Elementalist
headgear, the eye, floats above it: a small gold-set gem
0.06 radii across, its centre at 2.59 (`eyeZ`), a clear gap above the
hair that stays at least one screen pixel at match zoom in every
standing pose and heading (the #5156 test). The gem is drawn in the
magic's colour as a flat, not a light source. The signature loadout
bakes in: the library's wand in the right hand and the focus in the
left, lit in the gold of its magic. A cast is a two-handed channel, both
raised together before the chest; the attack pair is the channel held:
`attack-a` lifts the wand and the focus together overhead, and
`attack-b` pushes both hands forward, palms out, the panels flaring
back. The frame stays 68 × 88: the tightest margins are 2.2 px on the
right at the push (attack-b) at h135 and 2.6 px at the top of the lift
(attack-a) at h135, with the outline's pixel counted
(`scripts/assets/4920-attack-poses.mjs --character elementalist`).

## The rubric

| Category    | What we want                                | Score       | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------- | ------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | much better | `before-after.png`, `elementalist/silhouette.png`: a level head over a bare neck and open shoulders, a waist, two panels parting over an open stance to a wide hem, both arms out from the body with the wand and the focus held off it, and a separate dot floating above the head from every heading; today's is the same rounded token as every other profession under a hat                                                                                                                               |
| Anatomy     | Natural body proportions                    | better      | `before-after.png`: light shoulders, a waist, a neck the head sits on, bare upper arms that bend at the elbow into the gloves, and two shoes in an open stance under the hem, instead of stacked ovals in one colour                                                                                                                                                                                                                                                                                          |
| Clothing    | Believable construction and folds           | much better | `elementalist/four.png`: the split robe shows its gold-cream lining where the panels part at the front, the sash crosses the chest, the waist wrap and the hem band circle the figure, the gloves end in gold cuffs at the elbow; the panels swing after the legs in `sheet.png`; today's robe is one tinted bell                                                                                                                                                                                             |
| Equipment   | Properly integrated with the body           | better      | `elementalist/four.png`: the wand stays in the right hand and the focus in the left through the turn; `elementalist-staff/`: the staff stands upright in the wand hand with the focus kept; `elementalist-sword/`: the sword rides in the wand hand; `elementalist-monk-cape/`: the cape hangs from the bare shoulders behind the panels without hiding the sash                                                                                                                                              |
| Materials   | Clear visual separation                     | better      | `elementalist/zoom-dark.png`: on the Hollow Deep's slate the team-coloured cloth parts from the pale skin, the crimson trim, the gold metal and the lit gem; the gem is a flat in the magic's colour so it stays a dot and not a glow at game zoom                                                                                                                                                                                                                                                            |
| Direction   | Consistent across all headings              | same        | `elementalist/sheet.png`: turns smoothly through the 16 headings; the wand hand stays on the right, the gem stays centred over the head and the hem band circles without a seam                                                                                                                                                                                                                                                                                                                               |
| Animation   | Components move naturally                   | better      | `elementalist/sheet.png`: the stride swings the arms and parts the panels after the legs; the cast raises both hands together before the chest; the lift (`attack-a`) carries the wand and the focus overhead and the push (`attack-b`) sends both hands forward with the panels flaring back; the frame holds 68 × 88 with 2.2 px to spare at the tightest heading                                                                                                                                           |
| Readability | Clear at actual game zoom                   | better      | `elementalist/zoom-light.png`, `zoom-dark.png`: an upright, open figure in the team's colour with crimson-and-gold trim and a dot above its head reads as an Elementalist beside the Warrior at game zoom, and ally parts from foe without the badge (the #5156 QA acceptance); `casters.png`: the four casters part at a glance, white bell, black spikes, purple flare, open blue robe with crimson trim; the team is the robe and the gloves from every side, the trim the sash, the wrap and the hem band |
| Performance | Within the existing rendering budget        | same        | One baked texture drawn like a stack frame; #4917's bench on the dev branch: character-2 54.34 MB against legacy 41.08 (1.32×, ceiling 1.5×), 9.3 ms a look on the main thread against legacy 127.5                                                                                                                                                                                                                                                                                                           |
| Reusability | Components can support multiple professions | better      | The wand, the focus and the cape come from the library (`components/held.ts`, `garments.ts`, their fourth user); the split skirt's outline moved into the library as `splitSkirt` in `garments.ts`, where the Mesmer's tails now come from too, with both layer hashes unchanged                                                                                                                                                                                                                              |

## Overall

Much better on silhouette and clothing, which weigh most: the fourth
caster is built to part from the first three before the badge or the
wand is found, open and upright where the Monk is soft, the Necromancer
hunched and the Mesmer narrow, and team-coloured with crimson-and-gold
trim where they are white, black and purple; `casters.png` is the check. The risk was the eye: a
gem floating above the head must stay separate from the hair at game
zoom or it reads as a hat ornament, so `eyeZ` went from 2.56 to 2.59
after developer@3 measured the gap at 0.8 px in the lift, and the test
now holds every standing pose and heading at or above one screen pixel.
The gem is a flat in the magic's colour and not a light source, so it
stays a dot beside the badge and does not bloom into the head. The team
reads as big as today's full tint, unlike the other three casters: the
robe and the gloves carry it from every side, and the crimson trim is
the profession's mark on top of it, not a rival to it.
The cape on the Monk-secondary look hangs behind the panels as the
pipeline draws it for every profession. One part moved into the library
this time: the split skirt's outline, which the Mesmer's tails now
share.
