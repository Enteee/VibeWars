# Fire Magic ground areas and caster bursts: signature study (#5280)

Slice 2 of the signature skill visuals (#5273, ADR-0070): the six
Elementalist Fire Magic pulse areas and the three caster bursts, one
row per skill, four beats per row. It uses the strikes board's fire
vocabulary ([5273-fire-strikes-study.md](5273-fire-strikes-study.md)),
now shared through `scripts/assets/fire-study-vocab.mjs`, so the two
slices read as one family.

![Fire areas study](5273-fire-areas-study.png)

`node scripts/assets/5273-fire-areas-study.mjs` regenerates the board.
It is drawn at 1.4 px per unit, near the 1080p game zoom, with bodies
of ACTOR_RADIUS 14 standing in the area, so every effect is at its real
size: adjacent is 40 units, nearby 81. Every panel is a still of one
moment; the row's four beats are, for a pulse area, the moment it
lands, one pulse, a later moment (the peak or the end) and the
aftermath, and for an instant, cast, the instant, impact, aftermath.

## Family language

As slice 1: ember orange `#ff8a3d`, hot `#ffd23d`, white-hot `#ffe890`
and white hearts, flame base `#d8401a`, soot `#140e0a`, smoke
`#3a332e`. Licks are two stacked triangles. Embers are 1 to 2.5 unit
dots. Everything is flat fills, polygons and stepped alpha rings.
Red and blue are never large.

What is new here is the ground: each area has its own floor, and that
floor is the read. Fire Storm rains, Lava Font cracks, Bed of Coals is
nuggets, Breath of Fire sweeps, Searing Heat is a dome, Savannah Heat
grows. None of them is Meteor Shower's telegraph and rock, and none is
a recoloured pool.

## Draw order and the pool

The generic harmful pool keeps its **dashed edge** at full strength in
every panel; a player must still see where the harm stops. The pool's
fill is dimmed to what each art's `poolShare` leaves (given per row
below), because the art lays its own floor.

Ground art goes under bodies. The over-body cap from slice 1 holds:
nothing in the air lies over a body longer than **600 ms**. Air parts
here are particles (flecks, drops, embers, shimmer ticks, droplets) or
beats of 500 ms and under; the table gives each its life. Anything
that must last (coals, cracks, the dome, the blaze, soot) is ground.

Shake: only Lava Font's geyser, and lightly (60 ms, half Meteor's
intensity). Every other area and burst has none.

## The nine

Sizes in units; `R` is the area's radius (40 adjacent, 81 nearby), `c`
the centre, `tip` the staff tip. "Pulse" is a `pulses` beat; every pulse
look lasts the ms given, then the between-pulse look returns.

| Skill                 | It lands / cast                                                                                                                                      | A pulse / the instant                                                                                                                                                                                | Later / the peak                                                                                                                                                                   | Aftermath                                                                                                    |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Fire Storm            | Telegraph grows over the cast's last 0.5 s; pool share 0.8; 6 flecks fall from 40 to 70 u up; glow at `tip`.                                         | Rain-burst, 450 ms: 22 flecks (streaks 8 to 14 u, hot head at the bottom) fall through the column, 9 six-point splashes r 3 to 5.5 on the ground where they hit, ground flash hot at 0.22; 6 embers. | Between pulses a steady 14 flecks fall (each lives 400 ms); pool share 0.4; scorch builds from 0.3 R at pulse 1 to 0.75 R at 7 s.                                                  | Soot 0.85 R, 7 ember spots, two smoke puffs; 2 s.                                                            |
| Lava Font             | Six cracks (dark 3 wide, hot seam 1.8, white seam at heat > 0.5) open from the caster's feet to 0.6 R; a molten core 0.38 R at 0.35; pool share 0.7. | Geyser, 400 ms: a white-cored lick h 26 at the feet, 12 lava drops (r 1.6 to 3) arc out to 0.95 R and 34 u up in the air; ground flash 0.5 R at 0.3; cracks at full heat; shake 60 ms, light.        | Between pulses: six beads r 4 to 6.5 well at the crack ends (0.55 to 0.85 R), core 0.4, cracks at 0.9 heat, 5 embers; pool share 0.6.                                              | Black crust: soot 0.95 R, cracks as orange seams at 0.45 heat, beads at 0.6 size, cooling; 2 s.              |
| Bed of Coals          | 30 coals (dark 5-point nuggets r 2.6 to 4.4) fill 0.86 R; hearts at 0.45; 4 shimmer ticks in the air; pool share 0.3.                                | Breath, 500 ms: hearts to 1.0 (a third white-hot), ground glow at 0.22, 9 shimmer ticks, 6 embers rise 16 u lazily (600 ms).                                                                         | A foe knocked down on it burns (the Burning licks, slice 1); coals at 0.7 between breaths, 4 embers. No tall flame ever: it is low and hot.                                        | Coals go dark (hearts 0.12), soot 0.8 R, 4 ember spots; 2 s.                                                 |
| Breath of Fire        | Telegraph and pool (share 0.8); the staff tip breathes a glow r 8.                                                                                   | A gout, 500 ms: a cone from a seeded side of the rim across the area, 1.9 R long, nested base 34 / orange 22 / hot 11 / white 4 wide, 4 licks h 9 to 15 at its front; 4 smoke puffs behind; ground.  | The next pulse comes from another seeded side; the last gout's smoke lingers (5 puffs, 0.6) and its soot streak stays; 5 embers; pool share 0.4.                                   | Smoke drifts up along both lines (4 puffs each, 600 ms), soot streaked both ways; 2 s.                       |
| Searing Heat          | Heat dome: pale fill 0.06 rising to a rim (orange 4 wide at 0.35, hot 1.8 at 0.7, pale 0.6); 14 shimmer ticks over it; pool share 0.4.               | Flash, 150 ms: the dome fills pale at 0.3, the rim goes white 2.4 wide, the shimmer doubles.                                                                                                         | At `endsAt`, 400 ms: the rim collapses to 0.42 R, a burst at `c`: disc 0.4 R, 10 licks h 18 on 0.3 R, sphere r 14, 14 embers rise 24 u; every foe in R gets Burning (the `atEnd`). | Soot 0.5 R, 5 ember spots; the foes burn; 2 s.                                                               |
| Savannah Heat (elite) | Pulse 1: a ring of 22 licks h 7 at 0.97 R, glow 0.12; pool share 0.44.                                                                               | Pulse 3: the edge ring h 12, a second ring of 14 licks h 13 at 0.64 R, glow 0.26, 6 embers.                                                                                                          | Pulse 5: three rings (h 16 / 19 / 22 at 0.97 / 0.64 / 0.32 R), a white-cored lick h 28 at `c`, soot 0.55 R under it, glow 0.4, 18 embers rise 26 u. The growth is the read.        | Soot 0.95 R, the edge ring dying at h 3 and 0.6, 10 ember spots, 5 embers rise; 2 s.                         |
| Inferno               | Cast 0.75 s: heat glow r 11 at the feet, a faint ring 0.45 R at 0.3, 4 shimmer ticks.                                                                | 150 ms: a ring of fire 0.55 R out from the feet, base 6 wide and hot 3, 10 licks h 8 on it, flash inside at 0.25.                                                                                    | 350 ms: the wall at R: ring base 7 / hot 3 / pale 1, 18 licks h 14 on R, the inside clear but a glow 0.1; 10 embers out to 1.2 R. Flat: nothing fills the ring.                    | Soot ring 8 u wide at R, 8 embers rise 22 u (500 ms); 1.5 s.                                                 |
| Flame Burst           | Cast 0.75 s: glow r 14 at the feet; at the chest a hot disc r 7 with a white point r 3 (air, the caster's own body).                                 | 150 ms: a lit sphere 0.45 R blooms from the body: discs 1 / 0.74 / 0.42 / 0.18 r, highlight north-west, no ring yet.                                                                                 | 400 ms: the sphere at R 81 with its shock ring at 1.12 R, 18 embers sprayed to 1.25 R. Bigger and rounder than Inferno's ring.                                                     | Soot 0.5 R, 10 embers rise 30 u, two smoke puffs; 1.5 s.                                                     |
| Liquid Flame          | Glow r 8 at `tip`, three drips (r 1 to 1.6) falling 9 to 20 u under it.                                                                              | The instant, 400 ms: a splat at the target's chest: molten blob r 8, hot blob 0.62 r, white point, three drips running 8 to 16 u down (air, on the body).                                            | Splash hit, 300 ms: 5 burning droplets r 2 fly on an arc 16 u high from the target to each splashed foe (every hit after the first) and splat there at r 4.5 with short drips.     | Puddles at each hit foe's feet, ground: soot blob r 11 (r 7 on the splashed) with molten seams cooling; 1 s. |

## Reduced motion

A pulse area holds one still: its landed look (column 1) with the pool
and the dashed edge, no falling, flying or rising parts, no shimmer,
no flash and no shake. Savannah Heat holds its pulse 3 look, so the
area still reads as a grass-fire. An instant holds its impact column,
still. The aftermath column draws as is.

## In game

![The nine in training](5280-fire-areas.gif)

The renderer (#5280) in training, each skill cast in turn on the armor
ladder: Fire Storm, Lava Font, Bed of Coals, Searing Heat, Inferno,
Flame Burst, Liquid Flame, Breath of Fire, then Savannah Heat's five
pulses. `?scene=creature-crowd&fireareas` lays all six pulse areas under
a crowd at once, the `figures, fire areas` row of `pnpm bench:render
--crowd`.
