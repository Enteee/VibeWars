# Character 2.0, Phase 6.3: the verdict on the live Monk

The Monk built from components (#5066, `apps/web/src/render/character/definitions/monk.ts`),
the first caster on the pipeline, scored against today's stacked Monk in
[`../baseline/`](../baseline/), with the rubric from [`../README.md`](../README.md).

```sh
company heavy node scripts/assets/character-sheet.mjs monk,monk/warrior+cape,monk+staff docs/art/character-2/monk
company heavy node scripts/assets/character-sheet.mjs monk+wand+shield docs/art/character-2/monk
```

| Image                                      | What it shows                                              |
| ------------------------------------------ | ---------------------------------------------------------- |
| [`before-after.png`](before-after.png)     | Today's Monk (`baseline/monk/four.png`) above the live one |
| [`monk/`](monk/)                           | The live Monk's full sheet: wand and focus baked in        |
| [`monk-warrior-cape/`](monk-warrior-cape/) | With a Warrior secondary and a cape over the robe          |
| [`monk-staff/`](monk-staff/)               | Holding a staff upright in the wand hand (the `mark` path) |
| [`monk-wand-shield/`](monk-wand-shield/)   | The wand kept and a shield on the focus arm                |
| [`compare.png`](compare.png)               | The four runs' four views side by side                     |

## The shape

A narrow column that flares a little at the hem, the slightest of the
four figures so far: sloping shoulders of 0.56 radii
(`MONK_MEASURE.shoulder`, inside the Ranger's 0.6 mantle), a sashed
waist of 0.38 and a hem of 0.62 (the Dervish's bell is 0.86), with
sandalled feet 0.2 from the axis showing under it. The robe is the
garment library's bell and wide sleeves, the Dervish's cut in undyed
linen (`#e4ddc9`, the palest body on the roster but not white, so it
holds on snow), with soft folds falling from the waist and a hem band in
the team's colour. The team's colour otherwise comes from a wide sash
knotted at the waist with two ends hanging, and, from the front, from
the robe's lining (#5092): the bodice's crossed-over edge turned out as
a facing strip edged with a dark ridge on each side, so even the third team's yellow parts from the linen, and a ring of lining inside each sleeve's mouth. From
behind, the hem band is what identifies the team. A shaved head with nothing on it,
prayer beads at the neck with an ochre tassel, cloth wraps at the
wrists. The signature loadout bakes in: a wand in the right hand with a
gold collar, a focus stone in the left that is lit in the magic tone,
and the attack pair is a cast, not a swing: the wand rises, then flicks
forward. The frame stays 68 × 88: the tightest margin is 4.9 px, on the
right at the flick (attack-b) at h090, with the outline's pixel counted.

## The rubric

| Category    | What we want                                | Score       | Evidence                                                                                                                                                                                                                                                                                                       |
| ----------- | ------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | better      | `before-after.png`: a bare round head over a narrow, flaring robe with a wand held out to one side; today's is the same rounded token as every other profession with a staff laid across it                                                                                                                    |
| Anatomy     | Natural body proportions                    | better      | `before-after.png`: sloping shoulders, a waist, two sandalled feet under the hem, instead of stacked ovals in one colour                                                                                                                                                                                       |
| Clothing    | Believable construction and folds           | much better | `monk/four.png`: the sash's knot and hanging ends, the beads, the wrist wraps, folds from the waist to a banded hem; the Warrior-secondary cape hangs over the robe and the hem band still shows under it                                                                                                      |
| Equipment   | Properly integrated with the body           | better      | `monk/four.png`: the wand stays in the right hand and the focus in the left through every heading; `monk-staff/four.png`: the staff upright in the same hand; `monk-wand-shield/four.png`: the shield rides the focus arm                                                                                      |
| Materials   | Clear visual separation                     | better      | `monk/zoom-dark.png`: pale linen, team cloth, the skin of the head and the stone's glow stay apart on the dark floor; `zoom-light.png`: the linen is near the snow's value and the outline carries the edge                                                                                                    |
| Direction   | Consistent across all headings              | same        | `monk/sheet.png`: turns smoothly through the 16 headings; the wand hand stays on the same side at mirrored headings (#4916)                                                                                                                                                                                    |
| Animation   | Components move naturally                   | better      | `monk/sheet.png`: walk, cast and the baked raise-and-flick pair (#4920) move the arms, the wand and the sash ends together; the first attack pair that is not a swing                                                                                                                                          |
| Readability | Clear at actual game zoom                   | same        | `monk/zoom-light.png`, `zoom-dark.png`: the pale robe is the roster's lightest body and reads as a Monk beside the Warrior; the team shows in the sash, the hem, the front facing and the sleeve linings (#5092) rather than the whole body, so it reads from the front, though smaller than today's full tint |
| Performance | Within the existing rendering budget        | same        | One baked texture drawn like a stack frame; #4917's bench stays within its ceilings in CI                                                                                                                                                                                                                      |
| Reusability | Components can support multiple professions | much better | The robe's bell and wide sleeves moved out of `dervish.ts` into the garment library for this figure; the Monk is their second wearer, and `monk.ts` draws only the sash, beads, wraps, sandals and the hands' loadout                                                                                          |

## Overall

Better on the rows that weigh most: the first caster reads as one from
the bare head, the pale robe and the wand before the badge is read, and
the cast pair gives casters an attack that is not a borrowed swing.
Readability at game zoom holds rather than improves: the figure is the
easiest to pick out as a Monk, but with the team on a sash, a hem band and the robe's lining (#5092) instead
of the whole body, the team reads smaller than today's, which the
readability sheets show beside the Warrior. The lining's facing and
sleeve mouths carry it from the front, where the sash alone was thin.
The fourth profession is the first to wear a garment from the library,
so the Dervish's robe is now a component and not a profession's own.
