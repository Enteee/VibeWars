# Character 2.0, Phase 6.8: the verdict on the live Ritualist

The Ritualist built from components (#5176,
`apps/web/src/render/character/definitions/ritualist.ts`), the fifth
wand-and-focus caster and the one that stands still, scored against
today's stacked Ritualist in [`../baseline/`](../baseline/), with the
rubric from [`../README.md`](../README.md).

```sh
company heavy node scripts/assets/character-sheet.mjs ritualist,ritualist/monk+cape,ritualist+sword docs/art/character-2/ritualist
company heavy node scripts/assets/character-sheet.mjs ritualist+staff docs/art/character-2/ritualist
magick docs/art/character-2/{baseline/ritualist,ritualist/ritualist}/four.png -gravity west -append docs/art/character-2/ritualist/before-after.png
magick docs/art/character-2/{monk/monk,necromancer/necromancer,mesmer/mesmer,elementalist/elementalist,ritualist/ritualist}/four.png -background none -gravity South +append -resize 1000x docs/art/character-2/ritualist/casters.png
```

| Image                                          | What it shows                                                                                 |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------- |
| [`before-after.png`](before-after.png)         | Today's Ritualist (`baseline/ritualist/four.png`) above the live one                          |
| [`ritualist/`](ritualist/)                     | The live Ritualist's full sheet: wand and focus baked in                                      |
| [`ritualist-monk-cape/`](ritualist-monk-cape/) | With a Monk secondary and a cape over the raiment                                             |
| [`ritualist-staff/`](ritualist-staff/)         | Holding a staff upright in the wand hand (the `mark` path)                                    |
| [`ritualist-sword/`](ritualist-sword/)         | A sword in the wand hand, the focus kept                                                      |
| [`casters.png`](casters.png)                   | The five casters' four views side by side: Monk, Necromancer, Mesmer, Elementalist, Ritualist |
| [`compare.png`](compare.png)                   | The first three runs' four views side by side                                                 |

## The shape

An upright, grounded, ceremonial figure whose cloth lies in layers, the
fifth answer among the casters: the Monk is a soft closed column, the
Necromancer leans in, the Mesmer is narrow and flared at its edges, the
Elementalist stands open with its panels flying, and the Ritualist
stands still. Shoulders of 0.43 radii (`RITUALIST_MEASURE.shoulder`), a
hand narrower than the Elementalist's open frame, over a waist of 0.3,
and a straight skirt to the shin whose hem at 0.46 is no wider than a
stride: it neither bells, flares nor parts into panels. The head is
round under a wound cloth headwrap with a knot at the crown, the one
caster whose head is wider wrapped than bare, and the wrap replaces
legacy's feathered headdress. The raiment is a wrap-front robe in the
team's colour, crossing left over right over a bone under-robe that
shows in a second, narrower V inside it, with short wide sleeves that
end above the elbow; the forearms are bare, the most bare arm on the
caster roster, under stacked pale-brass bangles. A broad bone sash
closes the raiment at the waist, its hem lies in a horizontal tier over
a deep teal-green skirt (`#1c4f48`, legacy's teal a step deeper so it
never reads as a team), a bone apron panel hangs down the skirt's front
over ash leggings, and low soft wrapped shoes stand in a calm stance of
0.18. The team's colour is the raiment and a band through the headwrap,
the dominant read from every side; the metal of the bangles and the
skin of the forearms are the only bright pixels on it. The signature
loadout bakes in: the library's wand in the right hand, its dark
lacquered shaft showing against the bare hand, and the focus in the
left, both lit in one pale spirit-green drawn as a flat and not a light
source. A cast is the rite's calm channel, the focus raised at the waist
and the wand turned up before it; the attack pair is the rite performed:
`attack-a` sweeps the wand low and outward, tip to the ground, laying a
spirit down, and `attack-b` raises the focus in both hands before the
chest, from where it is drawn down to the rest. The frame stays 68 × 88:
the tightest margins are 5.4 px on the left at the sweep (attack-a) at
h000 and 7.8 px on the right at h180, with the outline's pixel counted
(`scripts/assets/4920-attack-poses.mjs --character ritualist`). The
sweep found a rig limit on the way: the rig's `across` lerps the held
item's rotation numerically from the side value to the rear's, and a
wand laid near tip-down has those two opposite in sign, so between them
it swung the long way round through horizontal and its tip left the
frame by 0.3 px at h157. The definition now turns that angle the short
way round (`acrossTurn`), so a wand that points down at the side and
down at the rear points down in between.

## The rubric

| Category    | What we want                                | Score       | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------- | ------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | much better | `before-after.png`, `ritualist/silhouette.png`: a wrapped head with a knot at the crown, wider than a bare one, a horizontal tier where the raiment's hem lies over the skirt, bare forearms held a little out from the hips, and a straight skirt to the shin that neither bells nor flares, from every heading; today's is the same rounded token as every other profession under a headdress                                                                                                 |
| Anatomy     | Natural body proportions                    | better      | `before-after.png`: light shoulders, a waist the sash closes, a neck the head sits on, bare forearms that bend at the elbow out of the short sleeves, and two shoes in a calm stance under the hem, instead of stacked ovals in one colour                                                                                                                                                                                                                                                      |
| Clothing    | Believable construction and folds           | much better | `ritualist/four.png`: the raiment crosses left over right and the bone under-robe shows in a second V inside it, the short sleeves end in a bone edge above the elbow, the sash circles the waist and the raiment's hem lies in a tier over the skirt, the apron hangs straight down the skirt's front; today's robe is one tinted bell with a band                                                                                                                                             |
| Equipment   | Properly integrated with the body           | better      | `ritualist/four.png`: the wand stays in the right hand and the focus in the left through the turn, each a flat spirit-green dot at the hand; `ritualist-staff/`: the staff stands upright in the wand hand with the focus kept; `ritualist-sword/`: the sword rides in the wand hand; `ritualist-monk-cape/`: the cape hangs from the shoulders behind the raiment to above the knee, the apron and the skirt showing below it from the front and the skirt from the back                       |
| Materials   | Clear visual separation                     | better      | `ritualist/zoom-dark.png`: on the Hollow Deep's slate the team-coloured raiment parts from the bone sash and apron, the deep-teal skirt and the tan skin; the pale-brass bangles are close in value to the skin, so at match zoom the forearm reads as one warm bar and the rings are a close-up detail, which is the intended read (bare warm arms on a caster) and not a loss                                                                                                                 |
| Direction   | Consistent across all headings              | same        | `ritualist/sheet.png`: turns smoothly through the 16 headings; the wand hand stays on the right, the knot stays at the crown, the sash and the raiment's hem circle without a seam, and the apron is on the front and gone from the back                                                                                                                                                                                                                                                        |
| Animation   | Components move naturally                   | better      | `ritualist/sheet.png`: the stride swings the arms a little and the skirt barely, as a straight skirt should; the cast raises the focus at the waist and turns the wand up before it; the sweep (`attack-a`) lays the wand low with its tip to the ground from every heading, now that its rotation turns the short way round at the rear quarters, and the raise (`attack-b`) brings both hands together before the chest; the frame holds 68 × 88 with 5.4 px to spare at the tightest heading |
| Readability | Clear at actual game zoom                   | better      | `ritualist/zoom-light.png`, `zoom-dark.png`: a wrapped head over a team-coloured top, a pale sash, a dark skirt and two green lights at the hands reads as a Ritualist beside the Warrior at game zoom, and ally parts from foe without the badge; `casters.png`: the five casters part at a glance, white bell, black spikes, purple flare, open team robe with crimson trim, and the one two-tone figure whose team top sits on a dark skirt under a wrapped head                             |
| Performance | Within the existing rendering budget        | same        | One baked texture drawn like a stack frame; the CI character bench (developer@4 reports it on the PR) is the number                                                                                                                                                                                                                                                                                                                                                                             |
| Reusability | Components can support multiple professions | better      | The wand, the focus and the cape come from the library (`components/held.ts`, `garments.ts`, their fifth user); the headwrap, the wrap-front raiment, the bangles and the apron are the Ritualist's own, drawn with the library's `shapes.ts` helpers (`cloth`, `cuff`, `fold`, `ridge`) and revolves, and nothing in `components/` changed                                                                                                                                                     |

## Overall

Much better on silhouette and clothing, which weigh most: the fifth
caster is built to part from the first four before the badge or the
wand is found, still and tiered where the Monk is soft, the Necromancer
hunched, the Mesmer narrow and the Elementalist open, and the one caster
whose team colour stops at the waist, so beside the Elementalist's
team-coloured column it is a two-tone figure on a dark skirt;
`casters.png` is the check. The risk was the arms: bare tan forearms
under pale-brass bangles are the roster's brightest skin, and at match
zoom the rings and the skin merge into one warm bar, which still says
"bare arms" against every other caster's sleeves and gloves, so the
read survives even where the detail does not. The sweep found a rig
limit: a held item laid near tip-down has its side and rear rotations
opposite in sign, and the rig's numeric lerp between them swung the wand
the long way round through horizontal, clipping the frame by 0.3 px at
h157. The definition turns that angle the short way round, and every
standing pose keeps at least 5.4 px at every heading. The cape on the
Monk-secondary look hangs behind the raiment as the pipeline draws it
for every profession, and the skirt and the apron show below it.
Nothing moved into the library this time: the headwrap, the wrap-front
raiment, the bangles and the apron are the Ritualist's own, and the soft
shoe went to `garments.ts` on the developer's half (PR 5179).
