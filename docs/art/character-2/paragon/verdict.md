# Character 2.0, Phase 6.9: the verdict on the live Paragon

The Paragon built from components (#5178,
`apps/web/src/render/character/definitions/paragon.ts`), the second
spear-and-shield-arm figure after the Warrior and the last of the ten
professions, scored against today's stacked Paragon in
[`../baseline/`](../baseline/), with the rubric from
[`../README.md`](../README.md).

```sh
company heavy node scripts/assets/character-sheet.mjs paragon,paragon/warrior+cape,paragon+sword docs/art/character-2/paragon
company heavy node scripts/assets/character-sheet.mjs paragon+bow docs/art/character-2/paragon
magick docs/art/character-2/{baseline/paragon,paragon/paragon}/four.png -gravity west -append docs/art/character-2/paragon/before-after.png
magick docs/art/character-2/{warrior/warrior,ranger/ranger,monk/monk,necromancer/necromancer,mesmer/mesmer}/four.png -background none -gravity South +append -resize 1000x out/row1.png
magick docs/art/character-2/{elementalist/elementalist,assassin/assassin,ritualist/ritualist,dervish/dervish,paragon/paragon}/four.png -background none -gravity South +append -resize 1000x out/row2.png
magick out/row1.png out/row2.png -background none -gravity West -append docs/art/character-2/paragon/professions.png
```

| Image                                            | What it shows                                                                                                                              |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| [`before-after.png`](before-after.png)           | Today's Paragon (`baseline/paragon/four.png`) above the live one                                                                           |
| [`paragon/`](paragon/)                           | The live Paragon's full sheet: spear and shield baked in                                                                                   |
| [`paragon-warrior-cape/`](paragon-warrior-cape/) | With a Warrior secondary and a cape over the tabard                                                                                        |
| [`paragon-sword/`](paragon-sword/)               | A sword in the spear hand, the shield kept                                                                                                 |
| [`paragon-bow/`](paragon-bow/)                   | A bow in the spear hand, the shield kept                                                                                                   |
| [`professions.png`](professions.png)             | All ten live professions' four views: Warrior, Ranger, Monk, Necromancer, Mesmer above Elementalist, Assassin, Ritualist, Dervish, Paragon |
| [`compare.png`](compare.png)                     | The first three runs' four views side by side                                                                                              |

## The shape

A tall, upright, chest-out figure, winged at the head, the second
answer to "spear and shield" after the Warrior: the Warrior is a broad
block planted in plate, the Paragon is narrower, open-armed, lighter on
its feet and taller at the head than at the shield. Shoulders of 0.56
radii (`PARAGON_MEASURE.shoulder`) under bronze shoulder caps that
reach 0.7, the widest the body gets, over a waist of 0.36, and a short
tabard whose hem at 0.5 stops above the knee so the leggings and the
sandals show. The head is round under a bronze circlet, and above it
the crest: a cream plume on a gold socket, with a gold wing sweeping up
from each temple, the tallest head on the roster at 2.72 radii
(`crestTop`), which replaces legacy's helm. The raiment is a tunic in
the team's colour from the belt to the shoulders, with a bronze
breastplate rimmed in gold on its chest and a gold gorget at the neck;
below the belt the tabard is the team's colour again, with a gold hem
and a gold stripe down its front. The upper arms are bare under the
shoulder caps, the forearms in bronze armguards banded in gold, the
legs in cream leggings, the feet bare in sandals whose leather straps
cross the shin, in a stance of 0.22. The team's colour is the tunic,
the tabard and the shield's face, the dominant read from every side;
the bronze, the gold and the warm brown skin are the only other pixels
of any brightness. The signature loadout bakes in: the spear, the
Paragon's own and the longest held item, upright beside the body with
its tip at 2.66 radii just under the plume, and the shield, the
Warrior's pixel for pixel, moved to this figure's hand by one constant
so the library move can take a hand position (`shieldComponent` on the
developer's half). A cast is a shout, the spear arm thrown up and out
and the shield brought forward; the attack pair is a thrust and a
throw, not a swing: `attack-a` raises the spear hand and brings it
forward with the tip leaning over the shield before the body, and
`attack-b` is the throw's wind-up, the hand drawn back and up beside
the head with the tip cocked back. The spear stays in the hand: the
figure never shows a thrown one. The frame stays 68 × 88: the tightest
margin is 3.8 px at the top at the thrust (attack-a) at h135, where the
cocked tip rises past the plume, then 4.5 px at h157 and 5.0 px on the
right at the side; every standing pose keeps at least that at every
heading, with the outline's pixel counted
(`scripts/assets/4920-attack-poses.mjs --character paragon`). The
spear's tilt never passes 90°, so the Ritualist's long-way-round swing
(#5176) cannot happen, but the definition turns the rear quarters the
short way round (`acrossTurn`) all the same.

## The rubric

| Category    | What we want                                | Score       | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------- | ------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | much better | `before-after.png`, `paragon/silhouette.png`: a winged, plumed head over narrow shoulders, a spear upright on one side and a kite shield on the other, a short hem over two legs, from every heading; the side view shows the plume curling forward over the crown; today's is a rounded token under a dome helm whose only tell is the spear                                                                                                                                                                                                         |
| Anatomy     | Natural body proportions                    | better      | `before-after.png`: a neck under the circlet, shoulders capped in bronze with bare upper arms below them, forearms that bend at the elbow into the armguards, a waist the belt closes, and two legs in leggings ending in sandalled feet, instead of stacked ovals in one colour with a sash                                                                                                                                                                                                                                                          |
| Clothing    | Believable construction and folds           | much better | `paragon/four.png`: the breastplate sits on the tunic's chest with its gold rim and the gorget above it, the belt closes the tunic over the tabard, the tabard's gold hem and stripe hang straight, the sandal straps cross the shin above the bare foot; today's is one tinted bell with a diagonal sash                                                                                                                                                                                                                                             |
| Equipment   | Properly integrated with the body           | better      | `paragon/four.png`: the spear stays in the right hand, upright, through the turn, and the shield on the left arm, its team face to the front and its grey back from behind; `paragon-sword/`: the sword rides in the spear hand with the shield kept, drawn at the pipeline's held-sword size (the Ritualist's is the same); `paragon-warrior-cape/`: the cape hangs from the shoulders behind the tabard; at h135 the shield rides about 0.4 radii outboard of the hand, as the Warrior's does, a trait of the rig's `across` and not of this figure |
| Materials   | Clear visual separation                     | better      | `paragon/zoom-dark.png`: on the Hollow Deep's slate the team-coloured tunic parts from the bronze plate and caps, the gold trim, the cream leggings and the brown skin; at match zoom the gold rim on the bronze breastplate is a close-up detail and the chest reads as one bronze patch on a team top, which is the intended read                                                                                                                                                                                                                   |
| Direction   | Consistent across all headings              | same        | `paragon/sheet.png`: turns smoothly through the 16 headings; the spear stays on the right, the shield on the left, the wings stay at the temples and the plume at the crown, the belt and the tabard's hem circle without a seam, and the breastplate is on the front and gone from the back                                                                                                                                                                                                                                                          |
| Animation   | Components move naturally                   | better      | `paragon/sheet.png`: the stride swings the arms a little against the feet with the spear near upright; the cast throws the spear arm up and out and brings the shield forward; the thrust (`attack-a`) brings the spear forward over the raised shield from every heading, and the wind-up (`attack-b`) draws the hand back beside the head with the tip cocked; the frame holds 68 × 88 with 3.8 px to spare at the tightest heading                                                                                                                 |
| Readability | Clear at actual game zoom                   | better      | `paragon/zoom-light.png`, `zoom-dark.png`: a crested head over a team top with a bronze chest, a shield on one side and a spear's tip above the other reads as a Paragon beside the Warrior at game zoom, and ally parts from foe without the badge; `professions.png`: the ten part at a glance, and the Paragon is the one plated figure that is narrow, short-hemmed and crested where the Warrior is broad and helmed                                                                                                                             |
| Performance | Within the existing rendering budget        | same        | One baked texture drawn like a stack frame; the CI character bench (developer@4 reports it on the PR) is the number                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Reusability | Components can support multiple professions | better      | The shield becomes the library's (`components/held.ts`, `shieldComponent`, the Warrior and the Paragon its users) on the developer's half; the cape comes from `garments.ts`; the crest, the breastplate, the tabard, the armguards, the sandals and the spear are the Paragon's own, drawn with the library's `shapes.ts` helpers and revolves, and nothing else in `components/` changed                                                                                                                                                            |

## Overall

Much better on silhouette and clothing, which weigh most: the tenth
profession is built to part from the Warrior, the other shield arm,
before the badge is found, narrow, crested and short-hemmed where the
Warrior is broad, helmed and plated to the shin, and from the Dervish,
the other desert figure, by being plated and upright where the Dervish
is wrapped and swirling; `professions.png` is the check, with all ten
live professions in two rows. The risk was the head: a plume and two
wings above a 0.25-radius head spend frame the spear also wants, and
the thrust's cocked tip comes within 3.8 px of the top at h135, the
tightest margin on the roster so far but still a whole outline's width
inside the frame. The shield shows the rig's held-item trait at the rear
quarters, riding outboard of the hand by about 0.4 radii at h135
exactly as the Warrior's does, so it is the pipeline's to fix for both
and not this figure's. The cape on the Warrior-secondary look hangs
behind the tabard as the pipeline draws it for every profession. The
shield moves into the library this time, as `shieldComponent` taking a
hand position, with the Paragon its second user; the spear stays the
Paragon's own, its only user.
