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
in the Warrior's place the comparison with the Monk. The same scene at
zoom 6.6, 3 × the game's, without the plate, badge and glyph, gives the
four views.

| Image                                  | What it shows                                                                                        |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [`before-after.png`](before-after.png) | The legacy Priest's 8 headings standing, above the live one's                                        |
| [`beside-monk.png`](beside-monk.png)   | The live Priest's 8 headings standing beside a player Monk                                           |
| [`poses.png`](poses.png)               | The live Priest's 8 headings in `stand`, `stride-a` and `stride-b`, top to bottom                    |
| [`poses-legacy.png`](poses-legacy.png) | The same for the legacy Priest                                                                       |
| [`four.png`](four.png)                 | Front, three-quarter, side and back at 3 ×, without the plate, in `stand`, `stride-a` and `stride-b` |

## The rubric

| Category    | What we want                                | Score  | Evidence                                                                                                                                                                                                                                                         |
| ----------- | ------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | better | `before-after.png`: a hooded figure in a robe to the ground, a staff taller than it with a gold orb, from every heading; the legacy one is a stack of pale cones with a short gold-tipped rod                                                                    |
| Anatomy     | Natural body proportions                    | better | `poses.png`: the Monk's rig: shoulders, sleeves to hands, a waist under the belt, a head inside the hood; the legacy one stacks ovals                                                                                                                            |
| Clothing    | Believable construction and folds           | better | `four.png`: the Monk's robe in undyed linen, its hem to the feet, a rope belt with hanging ends and a hood drawn to a soft point over the head                                                                                                                   |
| Equipment   | Properly integrated with the body           | better | `four.png`: the staff stays in the right hand through the turn and the stride, its orb at the hood's height beside the head, clear of the badge in game; the legacy rod floats beside the body                                                                   |
| Materials   | Clear visual separation                     | same   | `before-after.png`: pale linen, a brown rope and staff, a gold orb, as the legacy one                                                                                                                                                                            |
| Direction   | Consistent across all headings              | same   | `poses.png`: the 8 creature headings turn without a seam; 5 to 7 are the bake-time mirror of 3 to 1                                                                                                                                                              |
| Animation   | Components move naturally                   | better | `poses.png`, `four.png`: the robe takes twice the Monk's walk (`stride`): the hem sways over the stepping feet and the staff leans forward and back with the swinging arm, which reads at game zoom; the legacy stride barely moves                              |
| Readability | Clear at actual game zoom                   | better | `beside-monk.png`: the Monk's height, but hooded, belted and holding a staff, where the player Monk is bare-headed in white: an NPC, not a player, at a glance; the team shows on the plate under it, unchanged                                                  |
| Performance | Within the existing rendering budget        | same   | One row of 24 frames baked in a worker, at 48 × 58 px a frame (the frame cut to what it paints, 54 × 66, the staff's swing inside it): 267,264 bytes against the legacy 257,664 (+3.7 %); every creature 3.996 MB of the 4 MB allowance; the 8v8 pages unchanged |
| Reusability | Components can support multiple professions | better | The Monk's robe moves into `components/robe.ts` (the Monk's figure unchanged), with a wearer's `stride`, and the staff into `held.ts` (`staffComponent`): library pieces for the next robed or staff-holding creature                                            |

## Overall

Better, and ready to replace the legacy Priest. It reads as the hall's
priest beside the lord and its guards: a hooded robe and a staff, not a
player Monk. It costs about the same texture as the legacy slices, and its
bake moves into a worker.
