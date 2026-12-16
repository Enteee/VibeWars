# Air Magic chains and areas: signature study (#5291)

Slice 5 of the signature skill visuals (#5273, ADR-0070): the nine
Elementalist Air Magic chains and areas, one row per skill, four beats
per row, and a tenth row that puts the slice's dark ground marks on the
two darkest shipped floors. It draws the same lightning as the strikes
board (#5287): the bolt, flashes, sparks, scorches, gusts and dust come
from `scripts/assets/air-study-vocab.mjs`, shared by both scripts.

![Air chains and areas study](5273-air-areas-study.png)

`node scripts/assets/5273-air-areas-study.mjs` regenerates the board.
It is drawn at 1.4 px per unit, near the 1080p game zoom, so every hop
is at its real length against real bodies of ACTOR_RADIUS 14: adjacent
is 40 units, nearby 81. The dashed rings in a few panels are the study's
own guides at those radii, not drawn in game.

## Family language

The palette is the strikes board's (`5273-air-strikes-study.md`): white
core, pale `#e9e2ff`, glow `#a77bff`, afterimage `#6f55c4`, weakness
static `#6a5f8a`, gust `#dcd9e6`, scorch `#17131f` under a lit rim
`#a996dd`. This slice adds:

| Role       | Hex                 | Where                                                            |
| ---------- | ------------------- | ---------------------------------------------------------------- |
| cold white | `#e4eef2`           | Teinai's Wind's streaks and its faint ground tint, 0.1 alpha     |
| steam      | `#e8e6e2`           | the puffs off a burning body hit by Teinai's Wind                |
| leaves     | `#7f8a4a` `#9a8a5c` | Whirlwind's flung leaves and grit, Training Ground's brush tones |

No red and no blue. Wind skills (Teinai's Wind, Whirlwind) use gust
streaks and cold-white swirls, never lightning. Thunderclap's light
shake is the family's one shake; nothing else in Air moves the camera.

### The hop

A chain must show the hop: the eye follows the bolt from body to body
in `hits` order (combat-event order). Each hop is a `lightningPath`
arc at chest height (6 units above the body centre), 6 segments, jag 5
units, two short forks, 0.06 s apart. The sky bolt is already an
afterimage when the first arc leaps, and the first arc is an afterimage
when the second leaps, so at any instant one arc is bright. The last
hop fizzles: seven tiny bolts and sparks off the last chest. A chain
with one hit plays as a plain strike.

### Ground marks on dark floors

Every dark mark keeps a lit rim (#5289's rule): Invoke Lightning's
crack rings have a `#a996dd` rim and pale crack seams, the storm-cloud
shadow a faint lit edge, every dust puff a thin rim stroke. Row 10
shows the marks dark-only and rimmed on Training Ground grass
`#353926`, rimmed on the hall flagstone `#3a3834`, and a 4v4 at game
zoom with Invoke Lightning hopping through three foes while a
Thunderclap ring crosses the fourth.

## Per skill

| Skill              | Hook          | Signature                                                                                                                                                                                                   | Length                      |
| ------------------ | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| Chain Lightning    | impact        | A sky bolt onto the first hit, then chest-high arcs hop body to body in `hits` order, 60 ms per hop; the last hop fizzles into sparks.                                                                      | 120 ms + 200 ms afterimage  |
| Invoke Lightning   | impact        | The same hops, heavier: a storm-cloud shadow (24 u) under the first target as it lands, a 1.8 u core sky bolt with four forks, twin-strand arcs (two 1.1 u cores 2.2 u apart), a 17 u crack ring per body.  | 120 ms + 300 ms aftermath   |
| Arc Lightning      | impact        | A sky bolt. On Overcast (more than one hit) thin arcs (0.9 u core) leap sideways from the target's chest to the others at once, as a fan. One hit: a plain strike.                                          | 60 ms + 200 ms afterimage   |
| Ride the Lightning | cast + impact | Cast: the caster crackles, a glint at the brow. Impact: a bolt streak (2.2 u core, 7 u pale band) from the old spot, left as a dashed ghost ring, to the new; a white discharge ring at adjacent (40 u).    | streak 0 ms, ring 80 ms     |
| Lightning Touch    | impact        | A point-blank hand-to-chest discharge (2 u core), then a small bolt to each adjacent hit and cracked glass over every struck body; blind glows at the heads as it fades.                                    | 80 ms + 300 ms aftermath    |
| Thunderclap        | impact        | A crack of light at the centre (chest flash, five short forks), a white-violet ring expanding to nearby (81 u) with a pale double-ring pressure band 5 and 9 u behind its edge, lit-rimmed dust at the rim. | 250 ms, a light shake       |
| Blinding Surge     | impact        | A sky bolt, then a blinding flare at the head with a pale ring at adjacent (40 u) and a smaller flare on each adjacent foe. Against an attacker the flare is bigger, with a spark ring and sparks.          | 80 ms                       |
| Teinai's Wind      | impact        | Cold-white streaks sweep clockwise round the target at adjacent, an inner swirl at 24 u, dust at the feet, a faint cold tint on the ground. A burning hit bursts into steam off a last ember.               | 150 ms + 350 ms aftermath   |
| Whirlwind          | impact        | Gust streaks spiral out from the caster, 1.6 turns to adjacent, a rim of streaks at the edge; leaves, grit and dust flung outward; knocked-down attackers tumble 12 u outward along a dust streak.          | 250 ms; Overcast: to nearby |

## Reduced motion

Chains are drawn all at once as still arcs, no hop timing. No flash:
Blinding Surge and Ride the Lightning's blind are the soft static glow
from the strikes board. No shake: Thunderclap's ring is drawn at full
size, still, dust settled. Spirals and wind rings are one still frame;
nobody tumbles and nothing is flung. This is a photosensitivity
requirement, not a preference.

## Out of scope

Slice 6 (Air statuses on `onBody`), the Blind, Weakness and Cracked
Armor condition cues themselves, mechanics and sound.
