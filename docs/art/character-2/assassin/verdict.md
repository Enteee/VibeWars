# Character 2.0, Phase 6.7: the verdict on the live Assassin

The Assassin built from components (#5171,
`apps/web/src/render/character/definitions/assassin.ts`), the first
dual-wield figure and the one that stands low, scored against today's
stacked Assassin in [`../baseline/`](../baseline/), with the rubric from
[`../README.md`](../README.md).

```sh
company heavy node scripts/assets/character-sheet.mjs assassin,assassin/warrior+cape,assassin+sword docs/art/character-2/assassin
company heavy node scripts/assets/character-sheet.mjs assassin+spear docs/art/character-2/assassin
magick docs/art/character-2/{baseline/assassin,assassin/assassin}/four.png -gravity west -append docs/art/character-2/assassin/before-after.png
magick docs/art/character-2/{warrior/warrior,dervish/dervish,assassin/assassin}/four.png -background none -gravity South +append -resize 1000x docs/art/character-2/assassin/melee.png
magick docs/art/character-2/{necromancer/necromancer,assassin/assassin}/four.png -background none -gravity South +append -resize 800x docs/art/character-2/assassin/dark.png
```

| Image                                              | What it shows                                                                |
| -------------------------------------------------- | ---------------------------------------------------------------------------- |
| [`before-after.png`](before-after.png)             | Today's Assassin (`baseline/assassin/four.png`) above the live one           |
| [`assassin/`](assassin/)                           | The live Assassin's full sheet: a dagger in each hand baked in               |
| [`assassin-warrior-cape/`](assassin-warrior-cape/) | With a Warrior secondary and a cape over the guise                           |
| [`assassin-sword/`](assassin-sword/)               | A sword in the main hand, no off-hand dagger                                 |
| [`assassin-spear/`](assassin-spear/)               | A spear in the main hand                                                     |
| [`melee.png`](melee.png)                           | The three melee figures' four views side by side: Warrior, Dervish, Assassin |
| [`dark.png`](dark.png)                             | The two dark figures side by side: Necromancer, Assassin                     |
| [`compare.png`](compare.png)                       | Earlier runs' four views side by side                                        |

## The shape

A compact, close-fitted, forward-leaning figure on which nothing flaps,
the fourth answer among the melee professions: the Warrior is broad and
planted, the Ranger lean and outdoorsy, the Dervish wrapped and
swirling, and the Assassin is low and tight. Tight shoulders of 0.42
radii (`ASSASSIN_MEASURE.shoulder`), no mantle and no puff, over a
waist of 0.3, on a planted, slightly open stance of 0.2 a side, and
every standing pose leans 5 degrees forward (`STILL.lean`): weight on
the front of the feet, coiled, not slack. The head is carried a touch
low, its centre at 1.96 under a tight cowl that tops out at 2.3 with no
point. A wrapped charcoal guise is crossed by two straps in the team's colour
under a high collar; bare upper arms run into wrapped forearms and
fingerless hand wraps; fitted leggings are bound at the knee and the
shin into soft wrapped shoes; a cloth half-mask covers the nose and the
mouth under the cowl, so only the eyes show between them. GW1's
Assassin headgear is the mask, and it is the mask here, framed by the
cowl, not a hood with a face in it.

Dark, but not the Necromancer's dark: the guise is a cool charcoal, the
bindings a deep red-black, and the only bright pixels are
the daggers' steel and the warm skin, where the Necromancer is pale and
gaunt in violet-black; `dark.png` is the check. The team's colour is on
the two chest straps, the waist sash and both forearm wraps, which show
from every heading, and the charcoal sits far from both team colours by hue and value, so
an ally never reads red and a foe's red wraps never vanish into the
guise (the lesson of the Elementalist's first cut, PR 5167).

The signature loadout bakes in: the library's pair of daggers, one
drawing in both hands (`components/held.ts` `daggerComponent`), the
main hand's in the `main-weapon` slot and the off hand's in the
`off-hand` slot as its pair, each reversed, point down along the
forearm at the hip. From the side the main hand's is in the near hand,
forward of the hip, and the off hand's in the far one, behind the body
and under its arm, as the casters' focus is. A walk is a short, quick
stride with the arms swinging little and the daggers staying reversed.
A cast is one hand raised, palm up, the other dagger still at the hip.
The attack pair (#4920) is a fast alternating strike, not a swing:
`attack-a` stabs the main hand forward and low, blade along the
forearm, while the off hand stays reversed at the hip; `attack-b`
slashes the off hand across the body, blade turned flat, while the main
hand draws back. The frame stays 68 × 88: the tightest margins are
8.7 px on the right at the stab (attack-a) at h135, 10.4 px on the
right at the cast at h135 and 11.8 px at the bottom of the stab at
h045, with the outline's pixel counted
(`scripts/assets/4920-attack-poses.mjs --character assassin`).

## The rubric

| Category    | What we want                                | Score       | Evidence                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------- | ------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | much better | `before-after.png`, `assassin/silhouette.png`: a low, tight, forward-leaning figure with a capped head, no shoulders to speak of, two short blades hanging point-down at the hips and a planted stance from every heading; today's is the same rounded token as every other profession, fully team-tinted, with two slivers of blade at its sides                                                                                                                                                                                                                                               |
| Anatomy     | Natural body proportions                    | better      | `before-after.png`: a neck under the cowl, tight shoulders, a waist, bare upper arms that bend at the elbow into the wrapped forearms, and two feet in an open stance, instead of stacked ovals in one colour                                                                                                                                                                                                                                                                                                                                                                                   |
| Clothing    | Believable construction and folds           | much better | `assassin/four.png`: the guise wraps the chest and the two team-coloured straps cross it under a high collar, the sash binds the waist, the forearms and the shins are bound in turns of cloth, and the cowl and the half-mask are two pieces of cloth with the eyes between them; nothing on it swings, as the brief asks                                                                                                                                                                                                                                                                      |
| Equipment   | Properly integrated with the body           | better      | `assassin/four.png`, `assassin/sheet.png`: each dagger hangs reversed from the fist that holds it and moves with that arm through the stride, the cast and both strikes; from the side the near hand's is forward of the hip and the far hand's behind the body; `assassin-sword/` and `assassin-spear/` swap the main hand's weapon and drop the off hand's dagger, the hand staying wrapped                                                                                                                                                                                                   |
| Materials   | Clear visual separation                     | better      | `assassin/zoom-dark.png`: on the Hollow Deep's slate the charcoal cloth parts from the team straps and wraps, the red-black bindings, the warm skin and the steel; the steel is the brightest tone and stays a line, not a glow                                                                                                                                                                                                                                                                                                                                                                 |
| Direction   | Consistent across all headings              | same        | `assassin/sheet.png`: turns smoothly through 16 headings as every revolved figure does; the daggers swap hands correctly across the side views                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Animation   | Components move naturally                   | better      | `assassin/sheet.png`: a short, quick stride, the lean held; the cast raises one hand palm up while the other dagger stays at the hip; `attack-a` and `attack-b` alternate hands, a stab and a flat slash, and the body stays inside the frame at every heading (margins above)                                                                                                                                                                                                                                                                                                                  |
| Readability | Clear at actual game zoom                   | better      | `assassin/zoom-light.png`, `zoom-dark.png`: a low, dark, capped figure with a blade line at each hip reads as an Assassin beside the Warrior at game zoom; the team shows as a cross on the chest and the back, the sash and both forearms, smaller than today's full tint but on a body that reads as neither team's colour; the straps went to the team after the first sheets, where the sash and the wraps alone read small beside the Warrior and the Dervish in `melee.png`; `melee.png`: the three melee figures part at a glance, broad and plated, wrapped and swirling, low and tight |
| Performance | Within the existing rendering budget        | same        | One baked texture drawn like a stack frame; the CI character bench (developer@3 reports it on the PR) is the number                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Reusability | Components can support multiple professions | better      | The daggers went into the library as one drawing both hands hold, with the main and off hands as two slots any profession's dagger loadout can take; the rig, the arms' swing, the hand wraps' grip (`HeldHands`) and the cape are shared                                                                                                                                                                                                                                                                                                                                                       |

## Overall

Much better on silhouette and clothing, which weigh most: the fourth
melee figure is built to part from the first three before the badge or
the daggers are found, low and tight where the Warrior is broad, the
Dervish wrapped and the Ranger lean, and charcoal with two steel lines
where they are plate, cream and green; `melee.png` is the check, and
`dark.png` the other one, that it is not a second Necromancer. The risk
was the pair of daggers: the first figure to hold a weapon in each hand
needed the main and the off hand to be two slots of one drawing, not
two drawings, so that the side views put the near hand's blade forward
of the hip and the far hand's behind the body, and so that a sword or a
spear in the main hand drops the off hand's dagger cleanly;
developer@3's `daggerComponent` does that, and the sword and spear
sheets show the swap. The team reads smaller than today's full tint, as
with the dark casters, and the crossed straps, the sash and both forearm
wraps carry it from every side on a body whose charcoal collides with
neither team colour.
The cape on the Warrior-secondary look hangs behind the guise as the
pipeline draws it for every profession.
