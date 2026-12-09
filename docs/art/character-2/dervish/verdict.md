# Character 2.0, Phase 5: the verdict on the live Dervish

The Dervish built from components (#4919, `apps/web/src/render/character/definitions/dervish.ts`)
scored against today's stacked Dervish in [`../baseline/`](../baseline/),
with the rubric from [`../README.md`](../README.md).

```sh
company heavy node scripts/assets/character-sheet.mjs dervish,dervish/monk+cape,dervish+sword+shield docs/art/character-2/dervish
```

| Image                                            | What it shows                                                         |
| ------------------------------------------------ | --------------------------------------------------------------------- |
| [`before-after.png`](before-after.png)           | Today's Dervish (`baseline/dervish/four.png`) above the live one      |
| [`dervish/`](dervish/)                           | The live Dervish's full sheet                                         |
| [`dervish-monk-cape/`](dervish-monk-cape/)       | With a Monk secondary and a cape                                      |
| [`dervish-sword-shield/`](dervish-sword-shield/) | Holding a sword and shield: no scythe, both held at its grips (#4919) |
| [`compare.png`](compare.png)                     | The three runs' four views side by side                               |
| [`rear-swing.png`](rear-swing.png)               | The scythe in the attack pair, seen from behind                       |

## The rubric

| Category    | What we want                                | Score       | Evidence                                                                                                                                                                                                                                                             |
| ----------- | ------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | much better | `before-after.png`: hood, mantle and flared robe under the scythe's crescent; today's is a turbaned token with a stick                                                                                                                                               |
| Anatomy     | Natural body proportions                    | better      | `before-after.png`: shoulders, a belted waist and a robe falling to the feet, instead of stacked ovals                                                                                                                                                               |
| Clothing    | Believable construction and folds           | much better | `dervish/four.png`: hood with a face opening, sash, folds and a trimmed hem; the back shows the hood's fall and a lined split                                                                                                                                        |
| Equipment   | Properly integrated with the body           | better      | `dervish/four.png`, `rear-swing.png`: the scythe sits at the hand anchors in every view and swings from them; at game zoom the blade is a few pixels; `dervish-sword-shield/four.png`: any other weapon and its off-hand are held at the same grips, the scythe gone |
| Materials   | Clear visual separation                     | better      | `dervish/zoom-dark.png`: cloth, leather and gold trim stay apart on the dark floor                                                                                                                                                                                   |
| Direction   | Consistent across all headings              | same        | `dervish/sheet.png`: turns smoothly through the 16 headings, mirrored ones included (#4916)                                                                                                                                                                          |
| Animation   | Components move naturally                   | better      | `dervish/sheet.png`, `rear-swing.png`: walk, cast and the baked attack pair (#4920) move arms and scythe together                                                                                                                                                    |
| Readability | Clear at actual game zoom                   | better      | `dervish/zoom-light.png`, `zoom-dark.png`: hood and hem trim read beside the Warrior, team colour dominates; the badge still covers the head top                                                                                                                     |
| Performance | Within the existing rendering budget        | same        | One baked texture drawn like a stack frame; #4917's bench stays within its ceilings in CI                                                                                                                                                                            |
| Reusability | Components can support multiple professions | better      | Shapes and joints live in `character/components/`, ready for #4922                                                                                                                                                                                                   |

## Against the studies

- **#4905 (code-drawn stacker, V4)**: same ingredients, a hood, a flared
  robe and a scythe, but its hood was a stacked dome and its scythe
  floated beside the hand. Here the hood is a drawn component and the
  scythe is held at the hand anchors.
- **#4891 A7 (Pixellab)**: a richer close-up, but its views disagreed
  with each other and team colour had to be masked in afterwards. The
  live Dervish is built from code, consistent across headings, and team
  coloured by its material slot.

## Overall

Better on the rows that weigh most: silhouette and clothing read as a
Dervish, and readability at game zoom improves, held back by the badge
over the head as in Phase 1. The operator's go on this sheet is the gate.

## Follow-up #5034: the blade and the hem

QA on the live Dervish found the scythe's blade a thin dark sliver lost
against the robe at game zoom, and the bell's hem wider than the
Warrior's or the Monk's. `scythe-hem.webp` has before (left) and after
(right): stand, attack-a, attack-b and cast at h000 and h022, at 3× and
at the bake's 21 px a radius.

- **Blade.** The crescent is deeper in its curve (0.48 radii across
  instead of 0.34), its tip reaches 0.72 radii, the steel tone is lifted
  from `#9aa0a8` to `#c4ccd6` and the lit edge is drawn at 0.8 alpha
  instead of 0.55. The steel tone is the scythe's alone (blade and
  ferrule), so nothing else changes colour. The frame stays 68 × 88: the
  tightest margin is now 1.7 px at the top of attack-a h045 and 2.4 px at
  the right of attack-b h067, with the outline's pixel counted.
- **Hem.** `DERVISH_MEASURE.hem` goes from 1.0 to 0.86 radii, the legacy
  Warrior's pauldrons; the Monk's hem is 0.893 as drawn. The bell's
  control points move out at mid-height so it still flares as a bell and
  not a cone. Lying, the cape collapses by its own reach (hem 0.72 plus
  a 0.3 swing) instead of the robe's, so a swung cape still stays inside
  the lying body's outline.

At game zoom, beside its peers, from one sheet run:

```sh
company heavy node scripts/assets/character-sheet.mjs dervish,warrior,monk docs/art/character-2/dervish/readability
```

`readability/compare.png` has the Dervish, Warrior and Monk in four
views; `readability/dervish/zoom-light.png` and `zoom-dark.png` the
Dervish beside the Warrior on snow and on Hollow Deep. Only the
Dervish's images are kept: the Warrior's and Monk's are in
[`../baseline/`](../baseline/) and unchanged. `atlas.test.ts` holds the
hem to the rule: its on-screen half-width at h000 may be no wider than
the Warrior's or the Monk's, both read from their own stack data.
