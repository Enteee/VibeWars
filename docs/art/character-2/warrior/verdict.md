# Character 2.0, Phase 6.1: the verdict on the live Warrior

The Warrior built from components (#5035, `apps/web/src/render/character/definitions/warrior.ts`)
scored against today's stacked Warrior in [`../baseline/`](../baseline/),
with the rubric from [`../README.md`](../README.md).

```sh
company heavy node scripts/assets/character-sheet.mjs warrior,warrior/monk+cape,warrior+axe docs/art/character-2/warrior
```

| Image                                      | What it shows                                                        |
| ------------------------------------------ | -------------------------------------------------------------------- |
| [`before-after.png`](before-after.png)     | Today's Warrior (`baseline/warrior/four.png`) above the live one     |
| [`warrior/`](warrior/)                     | The live Warrior's full sheet: sword and heater shield baked in      |
| [`warrior-monk-cape/`](warrior-monk-cape/) | With a Monk secondary and a cape                                     |
| [`warrior-axe/`](warrior-axe/)             | Holding an axe at the sword's grip; the shield stays on the left arm |
| [`compare.png`](compare.png)               | The three runs' four views side by side                              |
| [`rear-swing.png`](rear-swing.png)         | The sword and shield in the attack pair, seen from behind            |

## The shape

A block with a head and a shield, the opposite of the Dervish's bell:
widest at the pauldrons (`WARRIOR_MEASURE.reach` 0.92 radii, the legacy
Warrior's 0.86) and narrowest at the feet. Square shoulders under domed
steel pauldrons, a plate cuirass in the team's colour over short tassets
(hem 0.56 radii, so the greaved legs show), a closed helm with a T-visor
and a nasal, steel vambraces and gauntlets. The signature loadout is
part of the figure: a sword upright in the right hand and a heater
shield on the left forearm, so the shield reads as silhouette from the
front and the left. Lying, the shield lies over the chest inside the
body's outline; the lying body is 1.82 times as long as it is wide. The
frame stays 68 × 88: the tightest standing margin is 2.5 px, at the top
of the cast at h022, with the outline's pixel counted.

## The rubric

| Category    | What we want                                | Score       | Evidence                                                                                                                                                                                                             |
| ----------- | ------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | much better | `before-after.png`: a square-shouldered block with a shield on one side and a sword on the other; today's is a rounded token with a strap                                                                            |
| Anatomy     | Natural body proportions                    | better      | `before-after.png`: shoulders wider than the hips, a belted waist, two legs standing close, instead of stacked ovals                                                                                                 |
| Clothing    | Believable construction and folds           | much better | `warrior/four.png`: pauldron ridges, a cuirass over tassets, greaves and boots; the back shows the backplate and the sword's scabbard line                                                                           |
| Equipment   | Properly integrated with the body           | much better | `warrior/four.png`, `rear-swing.png`: the sword sits at the hand anchor in every view and swings from it; the shield rides the left forearm and turns with it; `warrior-axe/four.png`: an axe takes the sword's grip |
| Materials   | Clear visual separation                     | better      | `warrior/zoom-dark.png`: steel, team-coloured plate and leather straps stay apart on the dark floor                                                                                                                  |
| Direction   | Consistent across all headings              | same        | `warrior/sheet.png`: turns smoothly through the 16 headings; mirrored ones swap the shield's side as the Dervish's scythe swaps (#4916)                                                                              |
| Animation   | Components move naturally                   | better      | `warrior/sheet.png`, `rear-swing.png`: walk, cast and the baked attack pair (#4920) move arms, sword and shield together                                                                                             |
| Readability | Clear at actual game zoom                   | better      | `warrior/zoom-light.png`, `zoom-dark.png`: the shield's pale block and the helm read beside today's Warrior; team colour dominates; the badge still covers the head top                                              |
| Performance | Within the existing rendering budget        | same        | One baked texture drawn like a stack frame; #4917's bench stays within its ceilings in CI                                                                                                                            |
| Reusability | Components can support multiple professions | better      | The rig, views and pose machinery are the Dervish's, marked `shared with dervish.ts`, and move into `character/components/` in this card                                                                             |

## Overall

Better on the rows that weigh most: the figure reads as a Warrior at a
glance, with the shield doing the work the scythe does for the Dervish.
Readability at game zoom improves and is held back by the badge over the
head as before. The second profession also proves the rig: nothing in
`warrior.ts` below the components is the Warrior's alone.
