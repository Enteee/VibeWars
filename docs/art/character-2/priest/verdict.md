# Character 2.0, Phase 7.3: the verdict on the live Priest

The Priest built from components (#5193,
`apps/web/src/render/character/definitions/priest.ts`), the third
creature on the new pipeline and the first in a robe, scored against the
legacy sliced Priest, with the rubric from [`../README.md`](../README.md).

As for the Guild Lord, these shots come from the game's own renderer
through a local, uncommitted dev scene: 8 Priests on the Ember Pits at
zoom 2.2, creature headings 0 to 7 left to right, a player Warrior on
the left, and each pose pinned. Only the ally row is kept. The same
scene on the parent commit gives the legacy row, and with a player Monk
in the Warrior's place the comparison with the Monk.

| Image                                  | What it shows                                                                     |
| -------------------------------------- | --------------------------------------------------------------------------------- |
| [`before-after.png`](before-after.png) | The legacy Priest's 8 headings standing, above the live one's                     |
| [`beside-monk.png`](beside-monk.png)   | The live Priest's 8 headings standing beside a player Monk                        |
| [`poses.png`](poses.png)               | The live Priest's 8 headings in `stand`, `stride-a` and `stride-b`, top to bottom |
| [`poses-legacy.png`](poses-legacy.png) | The same for the legacy Priest                                                    |

## The rubric

| Category    | What we want                                | Score  | Evidence                                                                                                                                                                                                                            |
| ----------- | ------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | better | `before-after.png`: a hooded figure in a robe to the ground, a staff taller than it with a gold orb, from every heading; the legacy one is a stack of pale cones with a short gold-tipped rod                                       |
| Anatomy     | Natural body proportions                    | better | `poses.png`: the Monk's rig: shoulders, sleeves to hands, a waist under the belt, a head inside the hood; the legacy one stacks ovals                                                                                               |
| Clothing    | Believable construction and folds           | better | `poses.png`: the Monk's robe in undyed linen, its hem to the feet, a rope belt with hanging ends and a hood over the head                                                                                                           |
| Equipment   | Properly integrated with the body           | better | `poses.png`: the staff stays in the right hand, upright, through the turn and the stride; the legacy rod floats beside the body                                                                                                     |
| Materials   | Clear visual separation                     | same   | `before-after.png`: pale linen, a brown rope and staff, a gold orb, as the legacy one                                                                                                                                               |
| Direction   | Consistent across all headings              | same   | `poses.png`: the 8 creature headings turn without a seam; 5 to 7 are the bake-time mirror of 3 to 1                                                                                                                                 |
| Animation   | Components move naturally                   | same   | `poses.png`: the two stride contacts shift the hem and the arms a little, the staff upright: a robe to the ground hides the legs, as on the Monk, so the walk reads faintly; the legacy stride barely moves either                  |
| Readability | Clear at actual game zoom                   | better | `beside-monk.png`: the Monk's height, but hooded, belted and holding a staff, where the player Monk is bare-headed in white: an NPC, not a player, at a glance; the team shows on the plate under it, unchanged                     |
| Performance | Within the existing rendering budget        | better | One row of 24 frames baked in a worker, at 42 × 61 px a frame (the frame cut to what it paints, 48 × 70): 245,952 bytes against the legacy 257,664 (−4.5 %); every creature 3.975 MB of the 4 MB allowance; the 8v8 pages unchanged |
| Reusability | Components can support multiple professions | better | The Monk's robe moves into `components/robe.ts` (the Monk's figure unchanged) and the staff into `held.ts` (`staffComponent`): library pieces for the next robed or staff-holding creature                                          |

## Overall

Better, and ready to replace the legacy Priest. It reads as the hall's
priest beside the lord and its guards: a hooded robe and a staff, not a
player Monk. It costs a little less texture than the legacy slices, and
its bake moves into a worker.
