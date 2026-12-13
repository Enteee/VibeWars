# Character 2.0, Phase 7.4: the verdict on the live Ghostly Hero

The Ghostly Hero built from components (#5194,
`apps/web/src/render/character/definitions/ghostly-hero.ts`), the last
humanoid creature on the new pipeline, scored against the legacy sliced
ghost with the rubric from [`../README.md`](../README.md).

The shots come from the game's own renderer through
`scripts/assets/character-sheet.mjs`, whose stage only stands
professions. To shoot a creature, stand a Ghostly Hero wherever the sheet
stands a Ranger: in `apps/web/src/dev/scene.ts`, in the stage's `draw`,
just before `// A look naming a weapon (#4919) …`, add

```ts
if (look.primary === "ranger") {
  return {
    ...body,
    profession: undefined,
    secondaryProfession: undefined,
    creatureLook: "ghostly-hero" as const,
    radius: CREATURE_DRAWN_RADIUS["ghostly-hero"],
    cape: undefined,
    weaponId: undefined,
    offhandId: undefined,
    castProgress: undefined,
  };
}
```

and run `company heavy node scripts/assets/character-sheet.mjs ranger,warrior <out>`.
The same run on the parent commit gives the legacy ghost. The light floor is
`frozen-crossing` and the dark one is `hollow-deep`, as for every
profession's sheet.

| Image                                              | What it shows                                                                                                                         |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| [`before-after-light.png`](before-after-light.png) | At game zoom beside a player Warrior, ally and foe, walking and then casting: the legacy ghost above the live one, on the light floor |
| [`before-after-dark.png`](before-after-dark.png)   | The same on the dark floor                                                                                                            |
| [`four.png`](four.png)                             | Front, three-quarter, side and back at 3 ×, ally and foe: legacy above, live below                                                    |
| [`sheet.png`](sheet.png)                           | The live ghost's 16 headings by stand, contact-a, pass-a and cast, ally then foe                                                      |
| [`sheet-legacy.png`](sheet-legacy.png)             | The same for the legacy ghost                                                                                                         |

## The rubric

| Category    | What we want                                | Score  | Evidence                                                                                                                                                                                                                                                                               |
| ----------- | ------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | better | `four.png`: a plated warrior with pauldrons, a helm and an axe with a wedge head over its shoulder; the legacy one is a stack of grey ovals with a short haft                                                                                                                          |
| Anatomy     | Natural body proportions                    | better | `four.png`: the Warrior's rig, shoulders, arms to the hands and legs under the plate skirt; the legacy one stacks ovals                                                                                                                                                                |
| Clothing    | Believable construction and folds           | better | `four.png`: the Warrior's plate shapes in one cold blue-grey (`GHOST_TONES`), never a team colour                                                                                                                                                                                      |
| Equipment   | Properly integrated with the body           | better | `four.png`, `sheet.png`: the axe stays in the hand through the turn and the stride; the legacy haft floats at the hip                                                                                                                                                                  |
| Materials   | Clear visual separation                     | same   | `four.png`: one colourless palette, on purpose: a ghost, as the legacy one                                                                                                                                                                                                             |
| Direction   | Consistent across all headings              | same   | `sheet.png`: the 8 creature headings turn without a seam and never flip                                                                                                                                                                                                                |
| Animation   | Components move naturally                   | better | `sheet.png`: the Warrior's stride, the axe swinging with the arm; the legacy stride barely moves                                                                                                                                                                                       |
| Readability | Clear at actual game zoom                   | better | `before-after-light.png`, `before-after-dark.png`: one see-through body on both floors. The legacy ghost composites every slice at 0.75, so its overlaps double up into dark blotches; the live one paints the figure opaque and composites the whole frame, outline included, at 0.75 |
| Performance | Within the existing rendering budget        | same   | One row of 24 frames baked in a worker, at 58 × 64 px a frame (356,352 bytes), within the 4 MB creature allowance (`stack-atlas.test.ts`)                                                                                                                                              |
| Reusability | Components can support multiple professions | better | The axe is a held component (`held.ts`), and `CharacterDefinition.alpha` lets any later definition be translucent without touching the painter                                                                                                                                         |

## Overall

Better, and ready to replace the legacy ghost. It reads as a ghost of a
warrior: an axe, plate, and a body you see the floor through, cold on
both floors and never in a team colour. With it, nothing draws a legacy
humanoid any more, and that path is deleted.
