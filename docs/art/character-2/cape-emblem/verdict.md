# Character 2.0: the guild emblem on a worn cape

Character 2.0 capes (#5121) draw the guild emblem on the cape's back, in a
trim-coloured frame, where `stack-atlas.ts` used to bake it only for legacy
figures. The placement constants live in
`apps/web/src/render/character/components/garments.ts`: `EMBLEM_SPAN` (how
much of the back's width the emblem takes) and `EMBLEM_DROP` (how far under
the shoulder line it starts). The shots below are the developer's branch at
`c6d82c3`, scored against the legacy Elementalist's baked emblem.

```sh
company heavy node scripts/assets/character-sheet.mjs \
  elementalist+cape+emblem,warrior+cape+emblem,monk+cape+emblem out/5121/<tag>
```

| Image                                    | What it shows                                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [`before-after.webp`](before-after.webp) | Straight back view (h180), before above, after below: legacy Elementalist, Warrior, Monk         |
| [`back-zoom.webp`](back-zoom.webp)       | One back figure of each, enlarged: the legacy reference on the left, the two Character 2.0 capes |
| [`away-views.webp`](away-views.webp)     | The three facing-away rows (h135, h180, h157) for all three looks                                |

## Verdict: ship at `EMBLEM_SPAN = 0.6`, `EMBLEM_DROP = 0.16`

| Check                    | Legacy reference             | Warrior                             | Monk                                |
| ------------------------ | ---------------------------- | ----------------------------------- | ----------------------------------- |
| Width of the cape's back | about 58 %                   | about 55 %                          | about 55 %                          |
| Top edge                 | just under the shoulder line | same                                | same                                |
| Frame                    | trim gold, square            | trim gold, follows the cape's curve | trim gold, follows the cape's curve |
| Reads at native size     | a gold square on the cape    | the same                            | the same, slightly smaller          |
| Three-quarter away views | n/a (baked)                  | inside the cape with margin         | inside the cape with margin         |

The Monk's emblem is narrower than the Warrior's because the field is
clamped to the cape's waist width, which is right: a wider emblem would run
off the Monk's slimmer cape in the three-quarter views. Character 2.0 capes
are longer than legacy ones, so the square leaves cloth below it where the
legacy emblem ran to the hem. That blank band carries the trim band and the
folds, and reads as cape rather than as a missing emblem.

No tuning needed. If a later cape is much narrower than the Monk's, raise
`EMBLEM_SPAN` for the whole family rather than special-casing it.
