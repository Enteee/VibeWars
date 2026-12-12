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

## Third round: three Dervishes in the game's own view (operator, 2026-12-06 22:01)

The operator found the second round bad and in the wrong perspective: side-on chibi
drawings where VibeWars is 2.5D, a stacked figure under a camera 55° over the ground.
These three are stacks of slices placed by the stacker's exact projection, taken from
`sprite-stack.ts` (`STACK_STEP`, `STACK_SQUASH`, `bucketFacing`, the feet-dark to
cap-lit `STACK_CONTRAST`), scaled to the current figure's size (34x56 at the bake's
radius; a Dervish a little taller and slimmer than the Warrior). What they add over
the atlas bake, as a proposal for it: every slice is lit across its width from the
north-west sun (visual-style §3) so each column reads as a cylinder, the 1 px outline
is the silhouette's only, and a slice is any polygon (a pleated ring, a horseshoe
hood, a crescent blade), not only an ellipse. Code only, no Pixellab:
`node scripts/assets/4905-dervish-stack3.mjs`, about 6 s.

- Sheet, the 9 baked headings, ally and foe rows per option:
  [4905-dervish-stack3-sheet.png](4905-dervish-stack3-sheet.png).
- Big, headings 4, 6, 8, 12 at 3x: [4905-dervish-stack3-big.png](4905-dervish-stack3-big.png).
- On two real floors (the pale hall, the Hollow Deep chamber) at 2x, with the ground
  shadow the game draws, left to right: current Warrior, current Dervish, then A, B,
  C ally and A, B, C foe: [4905-dervish-stack3-match.png](4905-dervish-stack3-match.png).
- A 16 px body, 4x point, current then A, B, C per team:
  [4905-dervish-stack3-small.png](4905-dervish-stack3-small.png).

| Option         | What it is                                                                                                                                                                                                                                                                                                                                 | Reads as, at match size                                                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A Sunspear** | GW1's Elonian Dervish: bare arms, a round hood open on a lit face with two eyes, a team robe with ten pleats and a gold hem trailing 0.2 radii behind, a gold sash from the right hip to the left shoulder (half-lift steps, so it is a band, not a ladder), a tall scythe upright in the right hand, its blade curling back over the head | The closest to the game's Dervish; the pole and blade say "armed" from every heading; the face dot is the one new thing a player sees first       |
| **B Veiled**   | A dark team wrap under a wide team mantle whose front point shows the facing, a face veil under a round hood with a gold brow band, steel bracers, the scythe slung across the back with the blade over the left shoulder                                                                                                                  | The mantle's point is the strongest heading cue of the three; the blade reads at 4 and 12 and hides behind the hood at 8, as a slung weapon would |
| **C Reaper**   | Grim gothic (visual-style §1): a tattered team robe darkest at its nine-point hem, a chain belt with a bone clasp, a spiked steel pauldron on the left shoulder, a deep hood with a black hollow and two team-lit eyes, the great scythe held low in both hands across the front, blade forward right                                      | The most distinct silhouette at 16 px: a dark head over a team body with a hook in front; the eyes carry the team at Close zoom                   |

**Honest judgement against the real floors** (the match sheet, before posting): all
three sit in the world like the Warrior next to them, same size, same camera, same
shadow, and all three are read as a hooded, armed, team-coloured figure where the
current Dervish is a brown dome on a blue bell. The across-the-width light is what
makes the difference: the current figure's flat slices look like a vase, these look
like a body. What is still not good: the hoods are large for the body (0.5 radii,
the game's own head size; a 0.45 head would look less like a doll), a stacked hood
from this camera is always a smooth bulb, and A's blade is small next to its pole
because a wider blade covers the badge spot on the head. None of the three is a
hand-painted picture and none will be: this is what the stacker can do.

**Recommendation: C for the art direction, A if the Dervish must stay GW1's.** C is
the only one a player names from across the map. A's sash and pole are the cheapest
to carry over to the live outfit tables. B's mantle is the idea worth stealing for
every profession (a pointed shoulder layer tells the facing better than any tick).
To ship any of them the atlas bake needs the per-slice gradient (one `linearGradient`
per tone and light step, or a two-tone fill of each slice's left and right halves)
and polygon slices; the frame stays 44x75 for B and C, A needs 48x80 for its pole.

## Bytes, third round

sheet 51 KB (648x600), big 89 KB (1728x900, 3x; the one big file, for judging),
match 44 KB, small 5 KB; the six single frames under `4905-dervish-code/` 27 KB.
