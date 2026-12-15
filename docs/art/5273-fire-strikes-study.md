# Fire Magic strikes and projectiles: signature study (#5279)

Slice 1 of the signature skill visuals (#5273, ADR-0070): the twelve
Elementalist Fire Magic strikes and projectiles, one row per skill,
four beats per row. It builds on the Meteor Shower study
([5272-meteor-study.md](5272-meteor-study.md)) and shares its pieces
through `scripts/assets/skill-signature-study-lib.mjs`.

![Fire strikes study](5273-fire-strikes-study.png)

`node scripts/assets/5273-fire-strikes-study.mjs` regenerates the
board. It is drawn at 1.4 px per unit, near the 1080p game zoom, with
the caster (friend ring, left) and the target (foe ring, right) at 79
units, so every burst is at its real size against real bodies of
ACTOR_RADIUS 14. Area radii are the catalog's: adjacent 40, nearby 81,
in the area 109. A burst that leaves the panel does so in the game.

## Family language

Ember orange `#ff8a3d`, hot `#ffd23d`, white-hot `#ffe890` and white
hearts, flame base `#d8401a`, soot and scorch `#140e0a`, smoke
`#3a332e`. Flame licks are two stacked triangles, base colour under a
hot tip. Embers are 1 to 2.5 unit dots. Everything is flat fills,
polygons and stepped alpha rings, as `SignaturePainter` paints them.
Red and blue are never large: Mind Burn's violet `#a77bff` point is
about 2 units, Mind Blast's energy motes `#9fdcff` are 1 to 2 units.

## Draw order

Ground art (soot, telegraph, glyph, rings, the big area bursts, licks
at the feet) goes under bodies; the body, its ring, health bar and
name stay on top. Air art (projectiles, head bursts, embers, motes,
beams) goes over, and only particle-sized things cross a body.

**Over-body cap** (ADR-0070: nothing lies over a body, health bar or
hazard longer than a shot in flight). A full-range Fireball flies 1.0 s
(`projectile.speed` is `RANGE_SPELL` per second); a bow shot flies 0.4
to 0.88 s. The cap is **600 ms**: every air beat in the table carries
its life in ms, none above 600, and a projectile lives exactly its
flight. Anything that must outlast that (Burning, soot, rings, the
Searing Flames halo) is ground art and goes under the body. Embers
"rise" means they leave the body upward and die at their life; a glow
"fades" means linear alpha to zero over its life.

## The twelve

Sizes in units; `t` is the target, `c` the caster, `tip` the staff tip
(the weapon-mark tip, `cast-beats.ts`), `head` 18 units above a body.

| Skill                  | Cast                                                                      | Travel / the instant                                                                                                           | Impact                                                                                                                                                          | Aftermath                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Fireball               | Glow at `tip` r 9, 7 motes gather from r 26 over the cast.                | Ball r 5.5, highlight NW, 5 smoke puffs behind (r 2.4 → 4.8, alpha 0.55 → 0.17), 5 embers; all live the flight.                | Lit sphere r 81 on the ground under bodies, 400 ms; shock ring at 1.12 r, 300 ms; 14 embers in the air, 450 ms.                                                 | 12 embers rise 35 over 500 ms, 4 smoke puffs 600 ms, soot r 34 on the ground 3 s.                                                                |
| Flare                  | A spark r 4 at `tip`, a short motion arc.                                 | Dart 18 long, 2.2 wide, white over hot; streak 48 long at alpha 0.5; the flight.                                               | Six-point pop r 10 at the chest, white heart, 250 ms.                                                                                                           | Overcast: the pop at r 12, 250 ms; the 40 u ring on the ground 400 ms; 8 sparks on it 400 ms.                                                    |
| Lava Arrows            | Three molten beads r 2.2 around a small glow.                             | 3 arrowheads 10 long on arcs lifting 22, 3 drops each falling behind; the flight.                                              | Splat under each foe, ground art: blob r 19 at the feet, core r 10 hot; 5 drops at 20 to 28 in the air, 350 ms.                                                 | The same splats in soot with an ember rim, cooled over 0.8 s.                                                                                    |
| Meteor                 | Glow at `tip`, the #5272 telegraph grows over the last 0.5 s of the cast. | The #5272 rock falls on the full shadow.                                                                                       | #5272 flash, debris, 140 ms shake.                                                                                                                              | #5272 scorch held 3 s, then fades.                                                                                                               |
| Immolate               | Heat ring r 15 under the target's feet, alpha 0.45.                       | 0.4 s: 8 licks on r 18 (h 16), two side licks at ±13 and a centre lick, all under the body, rising to h 34.                    | Peak h 55 under the body, 300 ms; white core; 9 embers rise 500 ms; soot r 16.                                                                                  | Burning: 6 licks h 7 at the feet under the body, embers, soot r 17.                                                                              |
| Searing Flames (elite) | Glow r 11 at `tip`, a faint ring at r 81 (alpha 0.3).                     | 9 licks h 16 on r 19 around every foe hit.                                                                                     | A foe already Burning flares white-hot, ground art under the body: discs r 30/22/14 and a white ring at 32, 300 ms; a fresh burn is licks h 20 on r 20, 400 ms. | Every foe burns; soot r 26 under the flare, r 14 under the rest.                                                                                 |
| Rodgort's Invocation   | Glyph under the caster: ring r 22, dashed ring r 16, 6 runes, glow 0.12.  | Vortex over the target: 3 tiers of licks at r 30/21/12 lifted 0/16/32, each tier turned 0.6 rad, 600 ms (the cap).             | Collapses into a ring of 16 licks at r 81 on the ground with a disc at alpha 0.14, 400 ms; a sphere r 14 at the heart, 300 ms; 10 embers, 500 ms.               | Ring at alpha 0.55 dies, soot ring 8 wide at r 81, soot r 26, Burning.                                                                           |
| Mind Burn (elite)      | Glow r 7 at the caster's `head` with a violet point r 1.8.                | Glow r 8 at the target's `head`, 200 ms.                                                                                       | Sphere r 14 at `head` plus 6 rays to 1.9 r, 350 ms; 8 embers rise 450 ms; a 40 u ring on the ground 400 ms.                                                     | Two damage events, each: sphere r 22 and rays 350 ms, violet point 0.11 r at the heart 300 ms, 12 embers rise 450 ms.                            |
| Mind Blast (elite)     | Glow r 7 at the caster's `head`, white core r 3.                          | White point r 6 at the target's `head`, 150 ms.                                                                                | Concussion at `head`: hot disc r 12, white r 7, 250 ms; rings at 1.4/1.9/2.4 r grow and die by 350 ms; no licks.                                                | Energy gain: 9 motes `#9fdcff` r 1 to 2 from the target's head to the caster's, 500 ms from 150 ms, so they overlap the rings' tail (the panel). |
| Glowing Gaze           | Two eye dots r 1.5 at the caster's `head`.                                | Beam eyes → `head`: outer 3.3 wide alpha 0.45, inner 1.5 hot, 6 shimmer ticks, 250 ms.                                         | Burning target: inner 2.6 white for the beam's last 100 ms; glow r 8 at the target's head fades over 350 ms.                                                    | Energy: 10 hot motes return along the beam at alpha 0.35, 400 ms; eye dots fade 300 ms.                                                          |
| Phoenix                | Glow r 8 at `tip` with two wing hints 14 long.                            | Bird: body r 4.5, hot core, head 9 ahead, wings 26 swept back 0.45, 3 tail feathers, 7 ember trail. Wings beat swept ↔ spread. | Bursts at the target: wings 60 spread 300 ms (they open then thin to nothing), sphere r 16 300 ms, 12 embers rise 450 ms, soot r 20 on the ground.              | Overcast heals: 10 gold embers drift onto each ally in range, 6 on the caster, 500 ms.                                                           |
| Star Burst (elite)     | Glow r 8 at the hand (12 ahead, 6 up), 4 short rays.                      | The touch point ignites: glow r 10, 8 rays to 18, 200 ms.                                                                      | 8 flame rays on the ground to r 109, 4 wide with a hot core line, 400 ms; sphere r 12 in the air at the heart, 300 ms; 16 embers rise 450 ms.                   | 8 soot rays to r 100 fading, soot r 14, every foe in the area burns.                                                                             |

## Reduced motion

Each row's impact column is the held frame: no travel, no trail, no
rising embers, no shake, no beam shimmer, no wing beat. The aftermath
column draws as is, static.
