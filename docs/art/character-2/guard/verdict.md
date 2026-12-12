# Character 2.0, Phase 7.1: the verdict on the live Guard

The Guard built from components (#5191,
`apps/web/src/render/character/definitions/guard.ts`), the first
creature on the new pipeline, scored against the legacy sliced Guard,
with the rubric from [`../README.md`](../README.md).

The character-sheet tool stands bodies only, so these shots come from
the game's own renderer through a local, uncommitted dev scene: 16
Guards on the Ember Pits at zoom 3, creature headings 0 to 7 left to
right, ally above foe, a player Warrior on the left, and each creature
pose pinned. The same scene on the parent commit gives the legacy row.

| Image                                  | What it shows                                                                              |
| -------------------------------------- | ------------------------------------------------------------------------------------------ |
| [`before-after.png`](before-after.png) | The legacy Guard's 8 headings standing, above the live one's, each beside a player Warrior |
| [`poses.png`](poses.png)               | The live Guard's 8 headings in `stand`, `stride-a` and `stride-b`, top to bottom (ally)    |
| [`poses-legacy.png`](poses-legacy.png) | The same for the legacy Guard                                                              |

## The rubric

| Category    | What we want                                | Score  | Evidence                                                                                                                                                                                                                                                                                                                                   |
| ----------- | ------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Silhouette  | Recognisable and distinctive                | better | `before-after.png`: a square-shouldered plated block under a closed helm, a spear upright on its right and a kite shield on its left, from every heading; the legacy one is a rounded steel token whose tells are the shaft and a grey lozenge                                                                                             |
| Anatomy     | Natural body proportions                    | better | `poses.png`: domed pauldrons over arms that bend into gauntlets, a waist under the belt, two greaved legs standing close, where the legacy one stacks ovals                                                                                                                                                                                |
| Clothing    | Believable construction and folds           | better | `poses.png`: cuirass over short tassets, gold rivets at the shoulders and the belt; the back views show the cuirass's backplate and no cape                                                                                                                                                                                                |
| Equipment   | Properly integrated with the body           | better | `poses.png`: the spear stays in the right hand, upright, its tip at the badge, through the turn and the stride; the kite shield rides the left forearm with its gold boss to the front (headings 1 to 3) and its back from behind; mirrored headings 5 to 7 carry it on the right, as players' mirrored headings do (accepted on the card) |
| Materials   | Clear visual separation                     | better | `before-after.png`: steel plate, a gold boss and rivets, a brown belt and spear shaft; the legacy one is one grey with a brown sash                                                                                                                                                                                                        |
| Direction   | Consistent across all headings              | same   | `poses.png`: the 8 creature headings turn without a seam; 5 to 7 are the bake-time mirror of 3 to 1                                                                                                                                                                                                                                        |
| Animation   | Components move naturally                   | same   | `poses.png`: the two stride contacts part the legs and swing the shield arm a little, the spear stays near upright; the legacy stride only rocks the spear                                                                                                                                                                                 |
| Readability | Clear at actual game zoom                   | better | `before-after.png`: steel where the Warrior beside it wears the team's colour, a spear and a kite shield where it holds a sword and a heater: not a player at a glance; the team shows on the plate under it, unchanged                                                                                                                    |
| Performance | Within the existing rendering budget        | worse  | One row of 24 frames, baked in a worker: 60 × 77 px a frame, 443,520 bytes, against the legacy 50 × 72 and 345,600 bytes (+28 %); about 175 ms of worker time (335 ms cold) against the legacy main-thread 55 ms; nothing bakes on the main thread from it                                                                                 |
| Reusability | Components can support multiple professions | better | The Warrior's rig and plate build and the Paragon's upright spear; the kite shield is a library component (`components/held.ts`, `kiteShieldComponent`) beside the heater, for the next creatures and any profession that wants one                                                                                                        |

## Overall

Better, and ready to replace the legacy Guard. It reads as a guard,
not a Warrior: steel and its two weapons do the telling, as the card
asks. It costs a quarter more texture and its bake moves off the main
thread into a worker, where the time is three times the legacy slices'
and nobody waits on it.

Seen in the client, the first run stood the Guard 0 tall: its height
came from its legacy slices, which are gone, so its badge sat on the
figure. A creature drawn by its definition now stands as tall as a body
(`figureTall`, `arena-snapshot.ts`), and these shots are after the fix.
