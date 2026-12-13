# Character 2.0, Phase 7.2: the verdict on the live Guild Lord

The Guild Lord built from components (#5192,
`apps/web/src/render/character/definitions/guild-lord.ts`), the second
creature on the new pipeline and the first with a cape, scored against
the legacy sliced Guild Lord, with the rubric from
[`../README.md`](../README.md).

As for the Guard, these shots come from the game's own renderer through
a local, uncommitted dev scene: 16 Guild Lords on the Ember Pits at zoom
2.2, creature headings 0 to 7 left to right, a player Warrior on the
left, and each pose pinned. Only the ally row is kept. The same scene on
the parent commit gives the legacy row.

| Image                                  | What it shows                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------- |
| [`before-after.png`](before-after.png) | The legacy Guild Lord's 8 headings standing, above the live one's                     |
| [`poses.png`](poses.png)               | The live Guild Lord's 8 headings in `stand`, `stride-a` and `stride-b`, top to bottom |
| [`poses-legacy.png`](poses-legacy.png) | The same for the legacy Guild Lord                                                    |

## The rubric

| Category    | What we want                                | Score  | Evidence                                                                                                                                                                                                                                                                                                    |
| ----------- | ------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | better | `before-after.png`: a tall plated knight under a closed gold helm with a red crest, a sword upright in its right hand and a red cape behind, from every heading; the legacy one is a round dark token with gold bands                                                                                       |
| Anatomy     | Natural body proportions                    | better | `poses.png`: the Warrior's rig at 1.25 of a body: domed pauldrons, arms into gauntlets, a waist under the belt, two greaved legs; the legacy one stacks ovals                                                                                                                                               |
| Clothing    | Believable construction and folds           | better | `poses.png`: a dark cuirass over tassets hemmed in gold, a cape hung from the shoulders that drapes over the back views (headings 5 to 7)                                                                                                                                                                   |
| Equipment   | Properly integrated with the body           | better | `poses.png`: the Warrior's sword stays in the right hand, its bright blade and gold guard upright through the turn and the stride                                                                                                                                                                           |
| Materials   | Clear visual separation                     | same   | `before-after.png`: dark plate, gold metal, a red cape and a bright blade, as the legacy one; the gold covers the arms and greaves too, where the legacy one kept them dark, so it reads gold first                                                                                                         |
| Direction   | Consistent across all headings              | same   | `poses.png`: the 8 creature headings turn without a seam; 5 to 7 are the bake-time mirror of 3 to 1                                                                                                                                                                                                         |
| Animation   | Components move naturally                   | better | `poses.png`: the two stride contacts part the legs, swing the sword arm and swing the cape left and right (`CREATURE_CAPE_STATES`); the legacy stride only rocks the sword                                                                                                                                  |
| Readability | Clear at actual game zoom                   | better | `before-after.png`: a head taller than the Warrior beside it, gold and red where players wear the team's colour: the objective at a glance; the team shows on the plate under it, unchanged                                                                                                                 |
| Performance | Within the existing rendering budget        | same   | One row of 24 frames baked in a worker, at 60 × 90 px a frame (the frame cut to what it paints, 48 × 72 before its 1.25 scale): 524,160 bytes against the legacy 517,824 (+1.2 %); every creature 3.986 MB of the 4 MB allowance. The 8v8 pages pack 0.2 to 0.8 MB more (budgets raised with the architect) |
| Reusability | Components can support multiple professions | better | The Warrior's rig, plate and sword; the plate's cape (`plateCapeComponent`, `PLATE_CAPE_CUT`) and its lying pose without a shield are library pieces for the next caped or shieldless creature                                                                                                              |

## Overall

Better, and ready to replace the legacy Guild Lord. It reads as the
hall's lord, not a big Warrior: gold plate, a crest, a cape and its size
do the telling. It costs about the same texture as the legacy slices,
and its bake moves into a worker.

Its trim takes the dark plate's cloth tone (`creatureTones`), not the
legacy `#5a1a1a`.
