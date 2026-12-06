# #4905: the Dervish improved with the code-drawn stacker

A study, the operator's counterpart to [#4891](4891-pixellab-dervish.md): the same
question, a better Dervish, answered without Pixellab. Nothing in the game changes.
Every variant is the current figure's slices (`stackSlices`) with some replaced or
added, placed by `stackLayers`, the atlas's own bake path, so each one is a
candidate for an outfit change, not a hand-painted picture. Art follows
[visual-style.md](visual-style.md) §4.

Script: `node scripts/assets/4905-dervish-code-study.mjs` (no network, no Pixellab,
about 10 s). Sheet: [4905-dervish-code-sheet.png](4905-dervish-code-sheet.png).
At game size: [4905-dervish-code-match.png](4905-dervish-code-match.png).

## Recommendation

**V4, with the frame widened for the Dervish.** The scythe is what makes a Dervish
read as one from above, and a scythe does not fit a 44x75 frame drawn for an unarmed
body: V4 needs 54x85 across all 9 headings and 5 poses. `stackFrameSize`
(`stack-atlas.ts`) already widens the frame per body; widening it per outfit is the
one code change the integration card needs. Without that change, V3 (flared, folded
robe with hem trim and bracers) is the best Dervish that fits, and V2 (hood) is not
worth doing alone: at 16 px it is the turban with a face.

Compared with Pixellab's best (#4891 A7, Pro Flash chibi): V4 is our own figure,
top-down, team-coloured on the robe, badge on top, 16 headings by mirroring, every
pose for free, and costs nothing per profession. A7 is prettier at 64 px and reads
as a different game next to our Warrior.

## What each variant changes

The current Dervish (`profession-outfits.ts:126`): robe torso and legs, turban, sash
accent, no weapon. Its slices, feet up: boots 0-1, robe legs 2-5, cloth under-hem 5,
skirt 6-9 (team), rope belt 10, hands 11-12, torso 13-17 (team, sash, cloth
sleeves), neck 18, turban 19-25 (cloth, skin at 22, gold jewel on 25). One lift is
1/12 radius, 1.75 px at the bake's radius 21.

| Variant                 | Replaced or added slices                                                                                                                                                                                                                            | Tones                                      |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| **V1a** scythe, across  | Hands removed and re-placed on a shaft of 0.085-radius discs from the right hand at the belt (lift 10) to over the left shoulder (lift 26); rope grip; gold ferrule; a crescent blade of two slices at lifts 26-27, radius 0.42, thickest mid-sweep | `leather`, `rope`, `gold`, `metal`, `skin` |
| **V1b** scythe, upright | Same shaft standing at the right side, lifts 10-27; the left hand reaches across to it at chest height; blade sweeps forward and in at lifts 27-28                                                                                                  | same                                       |
| **V2** hood             | Turban's 7 lifts replaced by a cowl: radii 0.56 to 0.16 leaning back 0.07 per lift to a peak; a dark (`visor`) opening with a `skin` face at lifts 2-3; a thin `gold` brow band at lift 2                                                           | `cloth`, `visor`, `skin`, `gold`           |
| **V3** flared robe      | Skirt rings 6-9 and the under-hem replaced by radii 1.0, 0.93, 0.85, 0.76 with 8 folds (rim ±5 %), 8 ridge highlights per ring (+0.09 light), an `accent` hem trim ring under the hem; the two lowest sleeve rings become 1.2x `metal` bracers      | `team`, `accent`, `metal`                  |
| **V4**                  | V2 + V3 + V1b                                                                                                                                                                                                                                       |                                            |

The scythe is anchored to the pose's actual right hand, so it leans with the cast
and swings with the stride ([4905-dervish-code-poses.png](4905-dervish-code-poses.png),
V4 in stand, breath, contact, pass and cast at headings 6 and 10, 2x).

## Four-point compare

Heading 6 at game size, 3x, on a Default-zoom floor
([match](4905-dervish-code-match.png), left to right: current Warrior, current
Dervish, V4 ally, V4 foe, current foe, Pixellab A7 at 75 %). At a 16 px body
([small](4905-dervish-code-small.png), 4x point: current, V4, current foe, V4 foe,
each at headings 6 and 10).

|                   | Current                                     | V4 (this study)                                                                                                                                                                                                                    | #4891 A7 (Pixellab)                                                  |
| ----------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Silhouette        | A robe with a brown dome: the Monk's cousin | Hooked blade over the right shoulder, bell-shaped robe with a trimmed hem: a Dervish at a glance                                                                                                                                   | Scythe wider than the body, big hood; side-on 3/4 view               |
| Team colour       | Torso and skirt                             | Torso and skirt, the hem trim in the accent, bracers neutral                                                                                                                                                                       | Robe, by hue recolour of a generated image                           |
| Readable at 16 px | Dome and sash                               | Hook over the head (1-2 px line, reads as "armed"), flared hem, face dot in the hood                                                                                                                                               | Not tested at our size; 64 px chibi                                  |
| Cost to ship      | 0                                           | Outfit tables: `head: "hood-deep"`, a `weapon` slot on the outfit, flared skirt radii + folds, bracer sleeves; frame 54x85 for the Dervish; ~1 developer card. Other professions: the weapon slot is reusable (staff, bow, hammer) | 1 call per profession and pose, plus an ADR replacing stacked bodies |
| Frame             | 44x75                                       | 54x85 (V1a 44x77, V1b 48x83, V3 50x75)                                                                                                                                                                                             | 64x64                                                                |

## Findings

- **The frame is the only blocker.** Every held weapon that rises above the head
  leaves the 44x75 box at the headings that point it up the screen. Measured over 9
  headings and 5 poses by the script (it prints the box each variant needs). The
  current frame already clips nothing because no stacked body holds anything.
- **Mirrored headings swap the hand.** The atlas bakes 9 headings and mirrors the
  rest, so V1b's scythe is in the right hand facing one way and in the left facing
  the other. Nobody can tell on a turning figure; a centred weapon (V1a's across hold)
  avoids it but hides the chest and the sash. Acceptable.
- **The hood alone is not a change.** The turban and the cowl are both a brown dome
  with a gold ring at 16 px; what tells them apart is the dark opening with the face,
  and the profile at headings 8-12 (the peak leans back). Keep the hood only as part
  of V4, or keep the turban if the operator prefers it: the scythe and the robe do
  the work.
- **Fold ridges read as spokes** when seen straight from above (heading 4). They give
  the robe its weight at the three-quarter headings, which are most of play. Fewer
  (6) or shallower ridges are a one-number change in the script.
- **The badge still fits**: nothing in V4 covers the head's top slice; the blade
  sits to the side at the head's height.
- **§4 holds**: 1 px `#08080a` outline, lit from the feet up (the shaft goes from
  0.55 to 1.0 light along its length), robe and skirt in team colour, no Pixellab
  shading.

## Bytes

sheet 82 KB (796x450, 255-colour PNG), match 19 KB, poses 18 KB, small 8 KB, the
13 single frames and the A7 reference under `4905-dervish-code/` 54 KB together.

## Second round: three Dervishes from scratch (operator, 2026-12-06 21:49)

The operator found V1-V4 as bad as the current figure. These three are not the
stacker: each is an SVG drawing parametrised by the facing, code only, one function
per option giving all 16 headings. `node scripts/assets/4905-dervish-rethink.mjs`,
about 8 s. Frame 56x88, feet at y=78.

- Sheet, 9 headings, ally and foe rows per option:
  [4905-dervish-rethink-sheet.png](4905-dervish-rethink-sheet.png) (53 KB).
- Big, headings 4, 6, 8, 12 at 1.75x:
  [4905-dervish-rethink-big.png](4905-dervish-rethink-big.png) (44 KB).
- On a map floor at 3x, left to right: current Warrior, current Dervish, then A, B,
  C ally and A, B, C foe:
  [4905-dervish-rethink-match.png](4905-dervish-rethink-match.png) (30 KB).

| Option          | What it is                                                                                                                                                                                                                                                                                                                                                         | Headings                                                                                                                                                           | Reads as                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| **A "ink"**     | A true top-down figure: a wide teardrop hood with its dark opening at the front, lit shoulders with a gold sash, sleeves and hands holding the scythe across the chest, the blade forward of the right shoulder, the robe trailing behind in a smooth teardrop with a gold hem and three folds. 2 px ink, cel bands.                                               | One drawing rotated: any of the 16 for free, no mirroring                                                                                                          | A hooded figure seen from above, as the camera is; the robe always trails away from the facing |
| **B "lantern"** | A chibi three-quarter figure: a bell robe with a gold hem trim and front folds, a sash from the right shoulder, sleeves with steel bracers, a big hood whose peak leans back and whose hollow holds a lit face with team-coloured eyes, feet under the hem, an upright scythe in the right hand with a large blade curling toward the facing. Soft radial shading. | Features placed by azimuth on the body: face, sash, folds and scythe swing round with the facing; the scythe passes behind the body when the right side turns away | The nearest to Pixellab's A7, drawn by us: friendly, round, very readable                      |
| **C "gothic"**  | Tall and pointed: a long hood with a black hollow and two team-coloured eyes, a ragged dark mantle with a bone clasp, a slim robe flaring into a tattered nine-point hem, long pointed sleeves, a great scythe held high across the body, the blade over the left shoulder. Darkness pools at the hem; a team-coloured rim light along the hood.                   | Same azimuth placement as B                                                                                                                                        | Grim gothic (visual-style §1): a reaper, unmistakably armed                                    |

All three keep §4's rules that matter: 1.5-2 px `#08080a` outline, the robe in team
colour and dark at the feet, no texture noise (not needed at this size). None has
the glyph badge drawn; it sits over the head as today.

**Recommendation of the three: B for play, C for the art direction.** B is the one
a player reads fastest at Default zoom (hood, face, blade, team) and is the only
one that stays friendly next to the current Warrior; C is the strongest picture
and the one that says "VibeWars" rather than "any chibi game", but its slim body
is a smaller click target and its black hollow loses the face. A is honest to the
camera and the cheapest to rotate, but a hood seen from above is a brown drop and
the robe behind it reads as a shell at 16 px. If one is chosen, the other nine
professions follow the same parametric scheme (hood, mantle, weapon, hem are
parameters), roughly one asset-designer day each.
