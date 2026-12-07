# Character 2.0, Phase 1: the verdict on the PoC Dervish

The authored-vector Dervish (#4912, design in [`design.md`](design.md))
scored against today's Dervish in [`../baseline/`](../baseline/), with
the rubric from [`../README.md`](../README.md).

The images come from one sheet run, the current look and the PoC side
by side:

```sh
company heavy node scripts/assets/character-sheet.mjs dervish,dervish+poc docs/art/character-2/poc
```

| Image                          | What it shows                                                     |
| ------------------------------ | ----------------------------------------------------------------- |
| [`compare.png`](compare.png)   | Today's Dervish and the PoC, four views, ally and foe             |
| [`dervish-poc/`](dervish-poc/) | The PoC's full sheet: 16 headings, four views, silhouettes, zooms |
| [`dervish/`](dervish/)         | The same run of today's Dervish                                   |
| [`design/`](design/)           | The design's own renders, before it went through the sheet tool   |

## The rubric

| Category    | What we want                                | Score       | Evidence                                                                                                                                                                                                        |
| ----------- | ------------------------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | much better | `dervish-poc/silhouette.png`: a hooded, flared robe under a scythe's crescent in every view; today's (`dervish/silhouette.png`) is a blob with a stick, and the stick is the only thing telling front from back |
| Anatomy     | Natural body proportions                    | better      | `compare.png`: shoulders, a waist at the belt and a robe falling to the feet, instead of stacked ovals with no neck or waist                                                                                    |
| Clothing    | Believable construction and folds           | much better | `dervish-poc/four.png`: hood with a face opening, belt with a sash end, trimmed hem, darker folds and a lining at the back's split; today's robe is one gradient with a band                                    |
| Equipment   | Properly integrated with the body           | better      | `dervish-poc/four.png`: the scythe is held in front in the front view and swept ahead in the side cast; at game size (`zoom-light.png`) the shaft reads but the blade is a few pixels                           |
| Materials   | Clear visual separation                     | better      | `dervish-poc/zoom-dark.png`: cloth, brown leather and the gold trim stay apart on the dark floor; today's reads as one team-coloured mass                                                                       |
| Direction   | Consistent across all headings              | worse       | `dervish-poc/sheet.png`: three drawn views snap between headings (the three-quarter in `four.png` is the front); the stacker turns smoothly. The direction system is #4916                                      |
| Animation   | Components move naturally                   | same        | `dervish-poc/sheet.png`: stand, a walk pair and a cast, as many poses as today; the robe does not swing yet                                                                                                     |
| Readability | Clear at actual game zoom                   | better      | `zoom-light.png`, `zoom-dark.png`: the hood, belt and hem trim are legible beside the Warrior on both floors, and the team colour still dominates; the head is mostly under the team badge, as today's is       |
| Performance | Within the existing rendering budget        | same        | Not measured in a match. It bakes once into one texture (24 frames of 62×80), drawn like a stack frame: one image per body per frame, as today                                                                  |
| Reusability | Components can support multiple professions | same        | Hand-authored per view, no components or anchors yet; those are #4913. The geometry and renderer (`apps/web/src/render/character/`) are generic                                                                 |

## Findings

- **The frame is too small.** The PoC needs 62×80 at the bake's 21 px
  per body radius: the side cast sweeps the crescent 29.4 px ahead of
  the feet. The stacker's frame is 44×75. Sizing is #4918.
- **The badge hides the head.** At game size the team badge covers the
  hood's top and face on both looks, so the head, which the design put
  most work into, barely counts. Worth settling before Phase 2.
- **Three views are not enough.** The jump between front and side is
  visible while turning. #4916 decides whether more drawn views or a
  derived direction system closes it.

## Overall

The difference is substantial on the rows that weigh most: the
silhouette is recognisable as a Dervish where today's is not, and the
clothing reads as cloth that was made. Readability at game zoom
improves less than the close-ups do, because the figure is about 40 px
tall and the badge covers its head. Direction is the one row that got
worse, and it is the row #4916 exists for.

Recommendation: proceed with #4913 onward. The operator's verdict is
the gate.

## Camera (Q303)

The operator liked the look but asked for the map's camera. Before,
all three views were eye-level elevations: the hem dipped about 0.14
units at the front where the stacker's view dips 0.82. Now every
horizontal ring (hem, belt, sash, cuffs, collar, hood rim) is the
ellipse `apps/web/src/render/camera.ts` projects, the hood and
shoulder tops show as lit surfaces, the contact shadow is the hem's
own ellipse, and heights stay 1:1. The back view is the same camera
turned round. `compare.png` shows the result next to the stacked
Dervish: the hem ellipses now match.

The deeper hem grew the PoC frame from 62×80 to 62×88. Game sizing
stays with #4918.

The visible hood top does not change the badge finding: the badge
still covers the head, as it did before.

For the operator to judge on the sheet: from the high camera, the
mantle and hood read much larger, because their tops now show. In the
front views the scythe blade is mostly hidden under the badge. This
card re-projects the figure and redesigns nothing, so both are left as
they are.
