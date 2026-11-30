# Spirits: ritualist ghosts and ranger holy animals (#4428, #4430, study #4429)

Three variants per family on one sheet, so the two read as one set. The
operator picks one per family.

![the six variants](4428-spirits-mock.png)

## What every variant shares

- **One look, two palettes.** Ritualist: ritual green `#76c96f` to `#eaffe4` (`SPIRIT_GREEN`,
  `SPIRIT_CORE`). Ranger: holy gold `#ffd96b` to `#fff8dc`. The family reads from the colour
  before the shape, and from the shape (human or animal) at a second glance. Not colour alone.
- **Stacked figure** built from slices as the companions are (#4170, #4173, ADR-0057), 0.9 body
  heights, translucent toward the bottom, hem or feet floating about 5 px over a ground shadow.
  No new rendering technique.
- **Team:** a 1.6 px team-colour rim outside the dark `#101418` outline, plus the team ground ring
  (blue `#59c2ff`, red `#ff7b72`): the same strength as other creatures.
- **Gothic:** dark outline, hollow or void faces, light as the one bright thing.

## Ritualist: three ghosts

|                   | Lever                                          | Reads at true size                   | Cost                       |
| ----------------- | ---------------------------------------------- | ------------------------------------ | -------------------------- |
| **A Sheet**       | scalloped hem, hollow eyes                     | the cliché, instantly                | one heading, a column      |
| **B Half-figure** | human head and reaching arm, legs fade to mist | most "dead person", widest (the arm) | 16 headings, the arm turns |
| **C Mourner**     | hood, void face, glowing eyes, held flame      | most distinct: dark face, lit chest  | one heading, a column      |

Recommendation: **C**. **B** if "human" matters more than "ghost".

## Ranger: three holy spirit animals

|                     | Lever                                      | Reads at true size                        | Cost                               |
| ------------------- | ------------------------------------------ | ----------------------------------------- | ---------------------------------- |
| **D Stag**          | antlers, a halo ring                       | a tall, antlered side silhouette          | 16 headings                        |
| **E Radiant hound** | the companion beast (#4173) ringed by rays | clearly a beast, glows                    | 16 headings, reuses the beast body |
| **F Hawk**          | spread wings, falling motes                | the widest, horizontal; unlike every body | 16 headings                        |

Recommendation: **F** for distinctness at 1x (nothing else on the field has wings), or **D** for
"holy" (the halo). Hound is the cheapest to build and the least distinct from the beast companion.

## Which animal: one, or one per kind

Today **all spirits share one `spirit` look** (`arena-atlas.ts:71`, `creature-shape.ts:209`): a
spirit's kind is told by its look icon and range ring, not its body. I keep that for the
ritualist: **one ghost for every ritualist spirit.**

For rangers, the three animals can be used together instead of picked between: **stag for
wilderness survival, hound for beast mastery, hawk for marksmanship and expertise.** A player
then reads a ranger spirit's attribute from its animal, which no spirit does today. It costs three
looks instead of one (below). If the operator wants one animal, the pick stands for every ranger
spirit.

## What the render needs

The client snapshot has one `spirit` look. Game-core knows the attribute
(`spiritBody("ranger.wilderness-survival", …)`). The builds add a field to the look:

- `family`: `"ritual" | "ranger"` (picks the palette and the figure);
- for `ranger`, `animal`: `"stag" | "hound" | "hawk"`, if per-kind is chosen (from the attribute).

## Cost against ADR-0057's budget

Frames are tight-cropped, 4 B a pixel. A look is baked once and shared by every spirit that wears
it, so 6 or more spirits on screen cost one bake each, not one each.

- A, C: about 24 × 32 px, one heading: **3 KB** a look.
- B: about 34 × 34 px × 16 headings: **74 KB**.
- D, E: about 36 × 32 px × 16 headings: **74 KB** each; F: about 40 × 34 px × 16: **87 KB**.
- All three rangers together: about **235 KB**. Everything stays inside the 2 MB creature allowance
  with the 14 looks of the creature study.

## Motion

The idle bob (`SPIRIT_BOB`, 2 px over 2 s) stays for every variant; the ghosts sway the hem with
it, the hawk beats its wings between two baked poses at the same period, and mote drift (D, F) is
a drawn overlay. **Reduced motion:** no bob, no mote drift, no wing beat: the static form is the
first pose.

Script: `scripts/assets/4428-spirits-study.mjs docs/art` (needs inkscape).
