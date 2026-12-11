# Character 2.0, Phase 6.4: the verdict on the live Necromancer

The Necromancer built from components (#5083,
`apps/web/src/render/character/definitions/necromancer.ts`), the second
caster on the pipeline and the Monk's opposite, scored against today's
stacked Necromancer in [`../baseline/`](../baseline/), with the rubric
from [`../README.md`](../README.md).

```sh
company heavy node scripts/assets/character-sheet.mjs necromancer,necromancer/monk+cape,necromancer+staff docs/art/character-2/necromancer
company heavy node scripts/assets/character-sheet.mjs necromancer+wand+shield docs/art/character-2/necromancer
company heavy node scripts/assets/character-sheet.mjs necromancer out/ember --dark ember-pits && cp out/ember/necromancer/zoom-dark.png docs/art/character-2/necromancer/necromancer/zoom-basalt.png
```

| Image                                                        | What it shows                                                             |
| ------------------------------------------------------------ | ------------------------------------------------------------------------- |
| [`before-after.png`](before-after.png)                       | Today's Necromancer (`baseline/necromancer/four.png`) above the live one  |
| [`necromancer/`](necromancer/)                               | The live Necromancer's full sheet: wand and focus baked in                |
| [`necromancer/zoom-basalt.png`](necromancer/zoom-basalt.png) | The dark-floor zoom shot on the Ember Pits' basalt instead of Hollow Deep |
| [`necromancer-monk-cape/`](necromancer-monk-cape/)           | With a Monk secondary and a cape over the tunic                           |
| [`necromancer-staff/`](necromancer-staff/)                   | Holding a staff upright in the wand hand (the `mark` path)                |
| [`necromancer-wand-shield/`](necromancer-wand-shield/)       | The wand kept and a shield on the focus arm                               |
| [`compare.png`](compare.png)                                 | The four runs' four views side by side                                    |

## The shape

A gaunt, hunched column that is widest at the spikes, not the shoulders:
bony shoulders of 0.46 radii (`NECROMANCER_MEASURE.shoulder`, inside the
Monk's 0.56), a waist of 0.3, the narrowest on the roster, and a
knee-length tunic that flares to 0.5 at a hem torn into points, with
wrapped shins and heavy boots showing under it. The upper body leans in
from the waist in every standing pose. The tunic is plum-black
(`#2b2536`, a shade cooler than the legacy outfit's so it parts from
basalt and warm shadow by hue), open at the throat to grey skin; two
leather straps in the team's colour cross the chest with bone trinkets
strung on the one over the heart, and a belt in the team's colour closes
at a bone buckle. On each shoulder a leather cap carries three bone
spikes, the outer one longest and leaning out, so the spikes make the
width and the silhouette from every heading. Long black gloves with
flared cuffs, a bare, slightly tall grey head with hollow cheeks and a
ritual scar from the right brow across the cheekbone; no cowl, because
against the darkest body on the roster the pale head is the read. The
signature loadout bakes in: the library's wand, its shaft bleached like
old bone, in the right hand, and the focus in the left, lit in the
sickly green of its magic. The attack pair is a cast held unlike the
Monk's: `attack-a` draws the wand back and low behind the hip, the body
straightening; `attack-b` thrusts it forward and flat, palm down, the
body leaning hard after it. The frame stays 68 × 88: the tightest
margins are 3.9 px on the right at the thrust (attack-b) at h090 and
4.1 px on the left at the draw (attack-a) at h045, with the outline's
pixel counted.

## The rubric

| Category    | What we want                                | Score       | Evidence                                                                                                                                                                                                                                                                                      |
| ----------- | ------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | much better | `before-after.png`: a pale bare head between two spiked shoulders over a narrow, torn-hemmed column, the Monk's opposite; today's is the same rounded token as every other profession                                                                                                         |
| Anatomy     | Natural body proportions                    | better      | `before-after.png`: a hunched back, bony shoulders, a pinched waist and two booted feet under the hem, instead of stacked ovals in one colour                                                                                                                                                 |
| Clothing    | Believable construction and folds           | much better | `necromancer/four.png`: the crossed straps and their trinkets, the buckled belt, glove cuffs, shin wraps, the hem's teeth; the Monk-secondary cape hangs over the tunic and the spikes draw over the cape from behind                                                                         |
| Equipment   | Properly integrated with the body           | better      | `necromancer/four.png`: the wand stays in the right hand and the focus in the left through every heading; `necromancer-staff/four.png`: the staff upright in the same hand; `necromancer-wand-shield/four.png`: the shield rides the focus arm                                                |
| Materials   | Clear visual separation                     | better      | `necromancer/zoom-basalt.png`: on the Ember Pits' basalt the plum tunic parts from the floor by hue, and bone, grey skin, the green focus and the cool rim carry the edge; `zoom-light.png`: on snow the dark body is the easiest read on the roster                                          |
| Direction   | Consistent across all headings              | same        | `necromancer/sheet.png`: turns smoothly through the 16 headings; the wand hand stays on the same side at mirrored headings (#4916), the spikes keep their lean                                                                                                                                |
| Animation   | Components move naturally                   | better      | `necromancer/sheet.png`: the stalk swings the arms little and sways the torn hem over the boots; the draw-and-thrust pair (#4920) moves the hunch with the wand, the second caster attack that is not a swing                                                                                 |
| Readability | Clear at actual game zoom                   | better      | `necromancer/zoom-light.png`, `zoom-dark.png`: the darkest body with the palest head reads as a Necromancer beside the Warrior at game zoom; the team shows in the straps and belt from the front and in the drape over the back from behind, smaller than today's full tint                  |
| Performance | Within the existing rendering budget        | same        | One baked texture drawn like a stack frame; #4917's bench stays within its ceilings in CI                                                                                                                                                                                                     |
| Reusability | Components can support multiple professions | better      | The wand and the focus moved out of `monk.ts` into the component library (`components/held.ts`) and the boot out of `ranger.ts` (`components/garments.ts`) for this figure, which is their second user; `necromancer.ts` draws only its own leg wraps, tunic, straps, spikes, gloves and head |

## Overall

Much better on silhouette and clothing, which weigh most: the second
caster is the first figure built as another's opposite, and reads as
dark, thin, spiky and bone before the badge or the wand is found. The
darkest body on the roster was the risk, and the basalt sheet is the
check: the plum tunic holds against the Ember Pits' floor by hue, and
the bone, the grey head and the green focus carry the edge where the
cloth does not. The team reads smaller than today's full tint, as with
the Monk; from behind, the drape over the back carries it: since #4918 a
definition with a cape-slot component always bakes a cape row, and the
cosmetic sets only its colours, so the plain Monk shows the same (whether
a capeless figure should hide it is a separate card). The pipeline's
second shared held pair came out of
a profession and into the library, so the next caster takes the wand and
the focus from `held.ts` and draws nothing of them.
