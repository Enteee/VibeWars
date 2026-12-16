# Air Magic strikes and projectiles: signature study (#5287)

Slice 4 of the signature skill visuals (#5273, ADR-0070): the twelve
Elementalist Air Magic strikes and projectiles, one row per skill, four
beats per row, and a thirteenth row that puts the family's dark ground
marks on the two darkest shipped floors. It shares its pieces with the
Fire studies through `scripts/assets/skill-signature-study-lib.mjs`.

![Air strikes study](5273-air-strikes-study.png)

`node scripts/assets/5273-air-strikes-study.mjs` regenerates the board.
It is drawn at 1.4 px per unit, near the 1080p game zoom, with the
caster (friend ring, left) and the target (foe ring, right) at 79 units,
so every bolt is at its real size against real bodies of ACTOR_RADIUS 14.
Shock's caster stands adjacent (30 units), since it is a touch skill.

## Family language

Pale violet-white. The palette, all flat fills, polylines and stepped
alpha discs, as `SignaturePainter` paints them:

| Role            | Hex       | Where                                                                            |
| --------------- | --------- | -------------------------------------------------------------------------------- |
| core            | `#ffffff` | the bolt's core, flash hearts, the brightest sparks                              |
| pale            | `#e9e2ff` | the bolt's band, rays, sparks, the family's own tone                             |
| glow            | `#a77bff` | the bolt's halo, orb halo, crackle under-stroke (the style guide's magic violet) |
| afterimage      | `#6f55c4` | what a bolt fades to over 0.2 s                                                  |
| weakness static | `#6a5f8a` | Enervating Charge only, never bright                                             |
| gust            | `#dcd9e6` | Gale's streaks, at 0.3 to 0.5 alpha                                              |
| scorch          | `#17131f` | ground marks, always under a lit rim                                             |
| rim             | `#a996dd` | the lit rim and crack seams of every ground mark                                 |

No red and no blue anywhere in the family: the violet sits at hue 260,
a hand's width from the friend blue `#59c2ff` at 200. No camera shake:
lightning reads through light.

### The bolt

`lightningPath(seed, from, to, jag)`: a jagged polyline of 7 segments
(8 from the sky), each interior vertex pushed sideways by up to `jag`
(6 to 7 units; less near the ends, `sqrt(sin(pi t))`), with the
endpoints exactly `from` and `to`. It is drawn three times: glow 3.4
core-widths at 0.3 alpha, pale 1.8 at 0.75, white core 1.2 units at
0.95. Two or three side forks leave interior vertices at 40 to 70
degrees, 5 to 12 units long, 3 segments, drawn the same way thinner.

A bolt is **instant**: it is on screen in full for at most 100 ms,
re-jittered two or three times in its first 150 ms, then it is an
afterimage (no core, glow at 0.22, afterimage violet at 0.55) that fades
out by 200 ms. That is what makes Air read differently from Fire's
travel. A sky bolt enters the view above the target's head, 6 to 18
units east of it, and lands on the head point (18 units above the body
centre). Lightning Hammer's core is 2.4 units, its fall 150 ms.

### The impact

Shared by every lightning strike: a white chest flash (heart 2.5 units,
pale disc 5, halo 8.5, six thin rays to 12 units; Hammer 8 / 13 / 20),
sparks scattering at the feet (1-unit dots with 3-unit tails, 12 to 26
units out), and a brief crackle on the body: three to five jagged arcs
on its rim, pale over glow, 150 ms.

**Brightness.** A full-white area is never larger than a body. Blinding
Flash is the brightest frame in the family: a 14-unit white disc at the
head with twelve rays to 50 units, 80 ms, fading by 200 ms. The screen
never flashes.

### Dark ground marks

Every mark that is darker than the floor carries a lit rim (#5289's
rule): the scorch blob is stroked in rim violet at 0.3 to 0.7 alpha
(fresher is brighter), and every crack or ground fork is a dark line
with a pale seam over it. Row 13 shows the marks dark-only on Training
Ground's grass `#353926`, then rimmed, then rimmed on the hall flagstone
`#3a3834`, then a 4v4 at game zoom. The middle of a mark stays darker
than the floor on every floor.

## Draw order and the over-body cap

Ground art (scorch, ground forks, spark rings, dust) goes under bodies.
Air art (bolts, orbs, flashes, crackle, gusts, static) goes over, and
nothing over a body lives longer than 600 ms (ADR-0070). Every beat's
life is in its caption; the longest over-body thing is Enervating
Charge's static at 600 ms, and the projectiles live exactly their
flight.

## The twelve

| Skill              | Hooks               | Signature                                                                                                                                                                   | Over-body life     |
| ------------------ | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Lightning Orb      | projectile + impact | A 5-unit crackling sphere, arcs on its skin, two lashes, spark tail. Impact: starburst of seven short forks.                                                                | 120 ms             |
| Shock Arrow        | projectile + impact | A thin white streak 22 units in a 30-unit pale tail. Impact: a four-point spark. On `energy`: a 1.6-unit mote flies back to the caster.                                     | 80 ms, mote 400 ms |
| Lightning Javelin  | projectile + impact | A 44-unit straight shaft of light with current rippling along it. Impact: it pins the body, a 16-unit ring at the feet runs to 24.                                          | 250 ms             |
| Lightning Bolt     | projectile + impact | A forked bolt writhing along the flight path, re-jittered each frame. Impact: it branches into the ground, five forks 16 to 24 units.                                       | 100 ms             |
| Lightning Strike   | impact              | The baseline: the sky bolt, the shared impact, a 6-unit scorch.                                                                                                             | 150 ms             |
| Lightning Hammer   | impact              | A thick slow bolt (2.4-unit core), a deeper 8-unit flash, a 20-unit crack ring at the feet that stays.                                                                      | 200 ms             |
| Enervating Charge  | impact              | The bolt, then dim violet static that clings 600 ms and droops down the body as it sags.                                                                                    | 600 ms             |
| Mind Shock (elite) | impact              | A bolt to the head. On two damage events: a twin bolt, a 7-unit blast and a 26-unit spark ring flattening outward as the foe goes down.                                     | 250 ms             |
| Blinding Flash     | impact              | No bolt. The flare at the head, the family's brightest and smallest frame. Reduced motion: a soft static 11-unit glow, no rays.                                             | 200 ms             |
| Gale               | impact              | Wind, no lightning: eight pale gust streaks 26 to 52 units sweep from the caster's side across the body; dust at the feet as it falls.                                      | 250 ms             |
| Shock              | cast + impact       | Cast: the hand fizzes hard. Impact: a point-blank discharge hand to body (2-unit core), an 18-unit spark ring as the foe drops.                                             | 150 ms             |
| Shell Shock        | impact              | The bolt, then a cracked-glass pattern of light over the body: seven cracks from the chest with linking rings. On more than one hit: small bolts jump to each adjacent hit. | 200 ms             |

The cast beat of every strike is the hand fizzing with current: a pale
glint and three tiny bolts off it, 250 to 500 ms, bigger for Bolt,
Hammer and Shock, with a dim haze for Enervating Charge, an energy
glint at the brow for Mind Shock, and a plain white brightening for
Blinding Flash.

## Reduced motion

A single still bolt frame: no re-jitter, no flicker, no afterglow fade.
A still impact. Blinding Flash never flashes: it is the soft static
glow of row 9's last panel, the same alpha at every age. Gale's streaks
are one still frame. This is a photosensitivity requirement, not a
preference.

## Out of scope

Slice 5 (Air chains and areas), slice 6 (Air statuses on `onBody`), the
Blind, Weakness and Cracked Armor condition cues themselves, mechanics
and sound.
