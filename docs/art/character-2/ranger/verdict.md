# Character 2.0, Phase 6.2: the verdict on the live Ranger

The Ranger built from components (#5050, `apps/web/src/render/character/definitions/ranger.ts`)
scored against today's stacked Ranger in [`../baseline/`](../baseline/),
with the rubric from [`../README.md`](../README.md).

```sh
company heavy node scripts/assets/character-sheet.mjs ranger,ranger/monk+cape,ranger+sword docs/art/character-2/ranger
```

| Image                                    | What it shows                                                          |
| ---------------------------------------- | ---------------------------------------------------------------------- |
| [`before-after.png`](before-after.png)   | Today's Ranger (`baseline/ranger/four.png`) above the live one         |
| [`ranger/`](ranger/)                     | The live Ranger's full sheet: recurve bow and quiver baked in          |
| [`ranger-monk-cape/`](ranger-monk-cape/) | With a Monk secondary and a cape over the quiver                       |
| [`ranger-sword/`](ranger-sword/)         | Holding a sword at the bow's grip (the `mark` path); the quiver stays  |
| [`compare.png`](compare.png)             | The three runs' four views side by side                                |
| [`rear-draw.png`](rear-draw.png)         | The draw and the loose at the back-facing headings, with the bake size |

## The shape

A lean wedge between the Dervish's bell and the Warrior's block: widest
at the mantle over the shoulders (`RANGER_MEASURE.mantle` 0.6 radii,
inside the Warrior's 0.92 and the Dervish's 0.86), narrowing to a belted
waist of 0.36 and feet that stand close (0.24 from the axis). A hooded
cowl in the profession's green closes over the head and peaks at 2.42
radii, a laced leather jerkin in the team's colour ends in a short skirt
(hem 0.44 radii at 0.74, so the trousered legs and boots show), with
bracers on both forearms. The signature loadout is part of the figure:
the recurve bow upright in the left hand, its tips at 1.9 and 0.32
radii, and a quiver slung on the right shoulder blade whose green
fletching shows over the shoulder from the front and the whole tube
from behind. The attack pair is a draw and a loose: the bow turns across
the body, the string hand comes to the cheek, then the bow springs back.
Lying, the bow lies along the body and the quiver stays flat under the
back. The frame stays 68 × 88: the tightest margin is 1.9 px, at the
bow's upper tip in the draw at h112, with the outline's pixel counted.

## The rubric

| Category    | What we want                                | Score       | Evidence                                                                                                                                                                                                    |
| ----------- | ------------------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Silhouette  | Recognisable and distinctive                | better      | `before-after.png`: a hooded wedge with a bow tip over one shoulder and a quiver over the other; today's is a rounded token with a bow laid across it                                                       |
| Anatomy     | Natural body proportions                    | better      | `before-after.png`: narrow shoulders over a belted waist, two legs under a short skirt, instead of stacked ovals                                                                                            |
| Clothing    | Believable construction and folds           | much better | `ranger/four.png`: the cowl's opening and point, the jerkin's lacing, belt and hem band, bracers and boots; the back shows the quiver's strap crossing the mantle                                           |
| Equipment   | Properly integrated with the body           | much better | `ranger/four.png`, `rear-draw.png`: the bow sits at the left hand in every view and the draw pulls the string hand to the face; the quiver rides the shoulder; `ranger-sword/four.png`: a sword at the grip |
| Materials   | Clear visual separation                     | better      | `ranger/zoom-dark.png`: green wool, team-coloured leather, wood and the pale string stay apart on the dark floor                                                                                            |
| Direction   | Consistent across all headings              | same        | `ranger/sheet.png`: turns smoothly through the 16 headings; the bow stays in the left hand and the quiver on the same shoulder at mirrored headings (#4916)                                                 |
| Animation   | Components move naturally                   | better      | `ranger/sheet.png`, `rear-draw.png`: walk, cast and the baked draw-and-loose pair (#4920) move arms, bow and string together                                                                                |
| Readability | Clear at actual game zoom                   | same        | `ranger/zoom-light.png`, `zoom-dark.png`: the hood and quiver read beside the Warrior, but the bow is a thinner line than today's; team colour dominates; the badge still covers the hood's top             |
| Performance | Within the existing rendering budget        | same        | One baked texture drawn like a stack frame; #4917's bench stays within its ceilings in CI                                                                                                                   |
| Reusability | Components can support multiple professions | better      | The rig, views, poses and shapes are the shared `character/components/`; `ranger.ts` adds nothing below the garments, and the hood and quiver are the next candidates for the library                       |

## Overall

Better on the rows that weigh most: the figure reads as a Ranger from
the hood and the quiver before the bow is found, and the draw reads
from behind. Readability at game zoom holds rather than improves: the
upright bow is a thinner mark than the legacy's bow laid across the
body, which the quiver's fletching over the shoulder makes up for, and
the badge over the head limits it as before. The third profession
confirms the rig: nothing in `ranger.ts` below the garments is the
Ranger's alone.
